"""Extract the local, versioned source selection into a new project folder."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import zipfile


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("dest", type=Path, help="new folder inside the editing project")
    parser.add_argument("labels", nargs="+", help="component IDs from index.json")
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
    dest = args.dest.resolve()
    dest.mkdir(parents=True, exist_ok=False)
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
    for name, info in zip(args.labels, wanted):
        path = dest / info["folder"] / info["entry"]
        if not path.is_file():
            raise FileNotFoundError(path)
        print(name, path)
        if info.get("missing"):
            print("External inputs:", ", ".join(info["missing"]))


if __name__ == "__main__":
    main()
