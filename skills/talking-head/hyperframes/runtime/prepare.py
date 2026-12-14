"""Extract the local, versioned source selection into a new project folder."""
import argparse
import os
import hashlib
import json
from pathlib import Path
import shutil
import tempfile
import re
import zipfile


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("dest", type=Path, help="new folder inside the editing project")
    parser.add_argument("labels", nargs="+", help="component IDs from index.json")
    parser.add_argument("--npm-root", type=Path, help="optional project node_modules")
    args = parser.parse_args()
    base = Path(__file__).resolve().parent
    meta = json.loads((base / "index.json").read_text(encoding="utf-8"))
    unknown = sorted(set(args.labels).difference(meta["items"]))
    if unknown:
        parser.error("No local source for " + ", ".join(unknown))
    src = base / "sources.zip"
    if hashlib.sha256(src.read_bytes()).hexdigest() != meta["sha256"]:
        parser.error("Invalid source archive")
    wanted = [meta["items"][n] for n in args.labels]
    roots = tuple(i["folder"] + "/" for i in wanted)
    target = args.dest.resolve()
    if target.exists():
        parser.error("Destination already exists: " + str(target))
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target.parent) as tmp:
        dest = Path(tmp) / "out"
        dest.mkdir()
        extract(parser, src, roots, dest, args.npm_root or default_modules(target.parent, base))
        for info in wanted:
            if not (dest / info["folder"] / info["entry"]).is_file():
                parser.error("Missing entry for " + info["folder"])
        dest.rename(target)
    for name, info in zip(args.labels, wanted):
        print(name, target / info["folder"] / info["entry"])
        if info.get("missing"):
            print("External inputs:", ", ".join(info["missing"]))


def default_modules(project, base):
    if os.environ.get("READYAGENT_HYPERFRAMES_MODULES"):
        return Path(os.environ["READYAGENT_HYPERFRAMES_MODULES"])
    lock_id = hashlib.sha256((base / "package-lock.json").read_bytes()).hexdigest()[:16]
    return project / ".readyagent-hf" / ("npm-" + lock_id) / "node_modules"


def extract(parser, src, roots, dest, modules):
    with zipfile.ZipFile(src) as pack:
        for name in pack.namelist():
            if "/" in name and not name.startswith(roots + ("docs/", "library/fonts/", "skills/")):
                continue
            path = (dest / name).resolve()
            if dest not in path.parents:
                raise ValueError(name)
            path.parent.mkdir(parents=True, exist_ok=True)
            with pack.open(name) as inp, path.open("xb") as out:
                shutil.copyfileobj(inp, out)
    # Work only from verified local dependencies. Never fetch URLs found in HTML.
    modules = modules.resolve()
    scripts = re.compile(r"https://cdn\.jsdelivr\.net/npm/([a-z0-9-]+)@([0-9.]+)/([a-zA-Z0-9_./-]+\.js\b)")
    # Ignore XML namespace identifiers. External resources must be supplied locally.
    remote = re.compile(r"""https?://(?!www\.w3\.org/)|(?:src=|href=|url\()\s*["']?//""", re.I)
    unresolved = []
    for html in list(dest.rglob("*.html")):
        def local(match):
            package, version, rel = match.groups()
            alias = "three184" if (package, version) == ("three", "0.184.0") else package
            folder = (modules / alias).resolve()
            source = (folder / rel).resolve()
            if folder.parent != modules or folder not in source.parents or not source.is_file():
                return match[0]
            actual = json.loads((folder / "package.json").read_text(encoding="utf-8"))
            if actual["version"] != version or actual["name"] != package:
                return match[0]
            vendor = html.parent / "_local" / package / rel
            if html.parent not in vendor.resolve().parents:
                raise ValueError(rel)
            if package == "three":
                # ES modules import siblings. Keep the build and addon module layout.
                root = html.parent / "_local" / package
                for directory in ("build", "examples/jsm"):
                    if any(f.is_symlink() for f in (folder / directory).rglob("*")):
                        raise ValueError("Unexpected symlink in dependency")
                    shutil.copytree(folder / directory, root / directory, dirs_exist_ok=True)
            else:
                vendor.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(source, vendor)
            return "./" + vendor.relative_to(html.parent).as_posix()
        before = html.read_text(encoding="utf-8")
        after = scripts.sub(local, before)
        if (html.parent / "_local/three/examples/jsm").is_dir():
            after = after.replace("https://cdn.jsdelivr.net/npm/three@0.181.2/examples/jsm/", "./_local/three/examples/jsm/")
        after = re.sub(r"""<link\b[^>]*href=["']https://fonts\.(?:googleapis|gstatic)\.com[^>]*>""", "", after, flags=re.I)
        after = re.sub(r"""@import\s+(?:url\()?["']?https://fonts\.googleapis\.com/[^"')]*["']?\)?\s*;""", "", after, flags=re.I)
        if after != before:
            html.write_text("<!-- ReadyAgent: project-local dependencies -->\n" + after, encoding="utf-8")
        if remote.search(after):
            unresolved.append(str(html.relative_to(dest)))
    if unresolved:
        parser.error("External resources remain. Check tools.py and --npm-root, then extract to a NEW directory: " + ", ".join(unresolved))


if __name__ == "__main__":
    main()
