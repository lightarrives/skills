"""Prepare only the requested models. Standard library, no pip or remote code."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import tempfile
import urllib.request

ROOT = Path(__file__).resolve().parent
CACHE = Path.home() / '.cache' / 'video-studio'
BASE = 'https://file.zbwork.cn/readyagent/skills/runtime/faster-whisper-small/536b0662742c/'


class Direct(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        raise ValueError('Unexpected model redirect')


def checksum(path):
    h = hashlib.sha256()
    with path.open('rb') as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def install(path, sha, size, source, offline):
    if path.is_symlink():
        raise ValueError('Refusing a symbolic link: ' + path.name)
    if path.is_file():
        if path.stat().st_size == size and checksum(path) == sha:
            return
        raise ValueError('Existing model differs, not overwritten: ' + path.name)
    if offline and isinstance(source, str):
        raise FileNotFoundError('Model not cached: ' + path.name)
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=path.parent) as tmp:
        stage = Path(tmp) / 'data'
        src = (source.open('rb') if isinstance(source, Path)
               else urllib.request.build_opener(Direct()).open(source, timeout=120))
        with src, stage.open('xb') as dest:
            for block in iter(lambda: src.read(1024 * 1024), b''):
                if dest.tell() + len(block) > size:
                    raise ValueError(path.name)
                dest.write(block)
        if stage.stat().st_size != size or checksum(stage) != sha:
            raise ValueError('Model verification failed: ' + path.name)
        if not path.exists():
            os.replace(stage, path)
        elif checksum(path) != sha:
            raise ValueError(path.name)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('model', choices=('asr', 'face', 'matte'))
    parser.add_argument('--offline', action='store_true')
    args = parser.parse_args()
    if args.model == 'asr':
        folder = Path(os.environ.get('READYAGENT_WHISPER_MODEL', CACHE / 'faster-whisper-small-536b0662742c'))
        files = json.loads((ROOT / 'asr.json').read_text())
        for row in files:
            name = row['name']
            if Path(name).name != name or row['url'] != BASE + name:
                raise ValueError(name)
            install(folder / name, row['sha256'], row['size'], row['url'], args.offline or 'READYAGENT_WHISPER_MODEL' in os.environ)
        print(folder)
    else:
        name = ('blaze_face_short_range.tflite' if args.model == 'face'
                else 'selfie_multiclass_256x256.tflite')
        file = ROOT / 'mediapipe' / name
        sha = json.loads((file.parent / 'index.json').read_text())[name]
        install(CACHE / name, sha, file.stat().st_size, file, args.offline)
        print(CACHE / name)


if __name__ == '__main__':
    main()
