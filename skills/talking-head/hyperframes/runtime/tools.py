"""Reuse read-only ReadyAgent tools or install project-local dependencies; run the pinned CLI without npx."""
import argparse
import gzip
import hashlib
import json
import os
from pathlib import Path
import platform
import shutil
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request

HERE = Path(__file__).resolve().parent
NPM = "https://registry.npmmirror.com/"
OSS = "https://file.zbwork.cn/readyagent/skills/runtime/faster-whisper-small/536b0662742c/"
MIRROR = "https://mirrors.huaweicloud.com/repository/pypi/simple"
WIN = sys.platform == "win32"


def sha(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 512), b""):
            h.update(chunk)
    return h.hexdigest()


class DomesticRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        u = urllib.parse.urlsplit(newurl)
        if u.scheme != "https" or u.netloc not in ("registry.npmmirror.com", "cdn.npmmirror.com"):
            raise ValueError("Unexpected mirror redirect")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(path, url, meta, offline, binary=False):
    expected = meta["binary" if binary else "sha256"]
    if path.is_symlink():
        raise ValueError("Unsafe cache path " + str(path))
    if path.exists():
        if sha(path) != expected:
            raise ValueError("Cached file differs, not overwritten: " + str(path))
        return
    if offline:
        raise FileNotFoundError("Not cached: " + str(path))
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        src = Path(tmp) / "data"
        with urllib.request.build_opener(DomesticRedirect()).open(url, timeout=90) as response, src.open("xb") as f:
            for chunk in iter(lambda: response.read(1024 * 512), b""):
                if f.tell() + len(chunk) > meta["size"]:
                    raise ValueError("Unexpected download size")
                f.write(chunk)
        if src.stat().st_size != meta["size"] or sha(src) != meta["sha256"]:
            raise ValueError("Download failed verification: " + path.name)
        if binary:
            dest = Path(tmp) / "tool"
            with gzip.open(src) as inp, dest.open("xb") as out:
                shutil.copyfileobj(inp, out)
            if sha(dest) != expected:
                raise ValueError("FFmpeg failed verification")
            dest.chmod(0o755)
            src = dest
        src.replace(path)


def npm_tools(root, offline):
    node = shutil.which("node")
    if not node:
        raise RuntimeError("Node.js >=22.19.0 required")
    node = Path(node).resolve()
    version = subprocess.check_output([node, "--version"], text=True).strip()
    if tuple(map(int, version.lstrip("v").split("."))) < (22, 19, 0):
        raise RuntimeError("Node.js >=22.19.0 required, found " + version)
    lock = HERE / "package-lock.json"
    shared = os.environ.get("READYAGENT_HYPERFRAMES_MODULES")
    if shared:
        modules = Path(shared)
        if sha(modules.parent / lock.name) != sha(lock):
            raise ValueError("HyperFrames lock mismatch. Update the skill or the desktop runtime.")
        return node, modules / "hyperframes/bin/hyperframes.mjs", modules
    tool = root / ("npm-" + sha(lock)[:16])
    if not tool.exists():
        if offline:
            raise FileNotFoundError("Missing locked npm tools")
        npm = node.parent / ("node_modules/npm/bin/npm-cli.js" if WIN else "../lib/node_modules/npm/bin/npm-cli.js")
        if not npm.is_file() and not WIN and shutil.which("npm"):
            npm = Path(shutil.which("npm")).resolve()
        if not npm.is_file():
            raise FileNotFoundError("Missing npm-cli.js for " + str(node))
        with tempfile.TemporaryDirectory(dir=root) as temp:
            stage = Path(temp) / "project"
            stage.mkdir()
            for file in ("package.json", "package-lock.json"):
                shutil.copyfile(HERE / file, stage / file)
            subprocess.run([node, npm, "ci", "--registry=" + NPM, "--ignore-scripts", "--no-audit",
                            "--no-fund", "--no-update-notifier", "--include=optional", "--cache", root / "cache"],
                           cwd=stage, check=True)
            stage.rename(tool)
    modules = tool / "node_modules"
    cli = modules / "hyperframes/bin/hyperframes.mjs"
    if sha(tool / lock.name) != sha(lock) or not cli.is_file():
        raise ValueError("Incomplete npm cache: " + str(tool))
    return node, cli, modules


def browser():
    candidates = [os.environ.get("HYPERFRAMES_BROWSER_PATH")]
    cache = os.environ.get("PLAYWRIGHT_BROWSERS_PATH")
    if cache:
        candidates.extend(Path(cache).glob("chromium_headless_shell-*/chrome-headless-shell-*/chrome-headless-shell" + (".exe" if WIN else "")))
    if WIN:
        for base in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"):
            if base in os.environ:
                for exe in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe"):
                    candidates.append(Path(os.environ[base]) / exe)
    else:
        candidates.extend(["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
                           "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"])
    for file in candidates:
        if file and Path(file).is_file():
            return str(Path(file).resolve())
    raise FileNotFoundError("No local Chrome/Edge. Request ReadyAgent browser or set HYPERFRAMES_BROWSER_PATH.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("project", type=Path)
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--asr", action="store_true", help="prepare local speech recognition")
    argv = sys.argv[1:]
    split = argv.index("--") if "--" in argv else len(argv)
    args = parser.parse_args(argv[:split])
    cli_args = argv[split + 1:]
    root = args.project.resolve() / ".readyagent-hf"
    if root.is_symlink():
        parser.error("Invalid project cache")
    if not os.environ.get("READYAGENT_SHARED_CACHE"):
        root.mkdir(parents=True, exist_ok=True)
    elif args.asr and not (os.environ.get("READYAGENT_WHISPER_MODEL") and os.environ.get("READYAGENT_ASR_PACKAGES")):
        parser.error("Request the asr component in local_shell")
    elif not args.asr and not (os.environ.get("READYAGENT_FFMPEG_DIR") and os.environ.get("READYAGENT_HYPERFRAMES_MODULES")):
        parser.error("Request hyperframes and ffmpeg in local_shell")
    target = sys.platform + "-" + {"arm64": "arm64", "aarch64": "arm64", "amd64": "x64", "x86_64": "x64"}.get(platform.machine().lower(), "unknown")
    files = json.loads((HERE / "ffmpeg.json").read_text())
    if "ffmpeg-" + target not in files:
        parser.error("Unsupported platform: " + target)
    if args.asr:
        if sys.version_info[:2] != (3, 12):
            parser.error("Use the ReadyAgent Python 3.12 interpreter for the locked ASR wheels")
        lock = HERE / ("asr-" + target + ".txt")
        packages = root / ("asr-" + sha(lock)[:16])
        if os.environ.get("READYAGENT_ASR_PACKAGES"):
            packages = Path(os.environ["READYAGENT_ASR_PACKAGES"])
        elif not packages.exists():
            if args.offline:
                parser.error("ASR engine is not cached")
            with tempfile.TemporaryDirectory(dir=root) as tmp:
                stage = Path(tmp) / "engine"
                subprocess.run([sys.executable, "-I", "-m", "pip", "--isolated", "--disable-pip-version-check",
                                "install", "--index-url", MIRROR, "--only-binary=:all:", "--no-deps",
                                "--require-hashes", "--no-compile", "--target", stage, "--cache-dir",
                                root / "pip-cache", "-r", lock], check=True)
                stage.rename(packages)
        print("ASR packages", packages)
        model = Path(os.environ.get("READYAGENT_WHISPER_MODEL", root / "whisper-small"))
        for row in json.loads((HERE / "asr.json").read_text()):
            name = row["name"]
            if Path(name).name != name or row["url"] != OSS + name:
                parser.error("Invalid ASR manifest")
            fetch(model / name, row["url"], row, args.offline or "READYAGENT_WHISPER_MODEL" in os.environ)
        subprocess.run([sys.executable, "-I", "-c",
                        "import sys; sys.path.insert(0,sys.argv[1]); from faster_whisper import WhisperModel",
                        packages], check=True, env=dict(os.environ, HF_HUB_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1"))
        print("ASR model", model)
        return
    chrome = browser()
    node, cli, modules = npm_tools(root, args.offline)
    tools = Path(os.environ.get("READYAGENT_FFMPEG_DIR", root / target))
    for name in ("ffmpeg", "ffprobe"):
        file = tools / (name + (".exe" if WIN else ""))
        key = name + "-" + target
        fetch(file, NPM + "-/binary/ffmpeg-static/b6.1.1/" + key + ".gz", files[key], args.offline or "READYAGENT_FFMPEG_DIR" in os.environ, True)
    env = dict(os.environ, PATH=str(tools) + os.pathsep + os.environ.get("PATH", ""),
               HYPERFRAMES_BROWSER_PATH=chrome, HYPERFRAMES_NO_TELEMETRY="1", HYPERFRAMES_NO_UPDATE_CHECK="1",
               HYPERFRAMES_NO_AUTO_INSTALL="1", DO_NOT_TRACK="1")
    if cli_args:
        if cli_args[0] not in ("--version", "lint", "inspect", "validate", "render", "snapshot"):
            parser.error("Use only local inspection or rendering commands")
        sys.exit(subprocess.call([node, cli, *cli_args], env=env, cwd=root.parent))
    print("node_modules", modules)
    print("browser", chrome)
    print("bin", tools)
    for command in ([node, cli, "--version"], [tools / ("ffmpeg.exe" if WIN else "ffmpeg"), "-version"],
                    [tools / ("ffprobe.exe" if WIN else "ffprobe"), "-version"]):
        print(subprocess.check_output(command, text=True, env=env).splitlines()[0])


if __name__ == "__main__":
    main()
