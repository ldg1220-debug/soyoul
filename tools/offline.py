"""Refresh or check the release inventory for the optional offline download."""
from hashlib import sha256
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]


def inventory(root=ROOT):
    files = [root / 'index.html', root / 'manifest.webmanifest']
    for pattern in ('*.js', '*.css', 'assets/*.woff2', 'assets/*.svg', 'assets/*.webp',
                    'assets/*.png', 'assets/OFL.txt', 'assets/voice/*.mp3',
                    'assets/*.avif', 'assets/voice/*.ogg'):
        files.extend(sorted((root / 'prototype').glob(pattern),key=lambda p:p.as_posix()))
    rows = []
    for path in files:
        data = path.read_bytes()
        row = [path.relative_to(root).as_posix(), len(data), sha256(data).hexdigest()]
        rows.append(json.dumps(row, separators=(',', ':')))
    return '[\n' + ',\n'.join(rows) + '\n]\n'


if __name__ == '__main__':
    root = ROOT / 'dist-compact' if '--compact' in sys.argv else ROOT / 'dist' if '--dist' in sys.argv else ROOT
    dest = root / 'offline-list.json'
    data = inventory(root)
    if '--check' in sys.argv:
        if not dest.exists() or dest.read_text() != data:
            raise SystemExit('Run python3 tools/offline.py to refresh offline-list.json')
    else:
        dest.write_text(data,newline="\n")
    rows = json.loads(data)
    print(len(rows), 'files,', sum(row[1] for row in rows), 'bytes')
