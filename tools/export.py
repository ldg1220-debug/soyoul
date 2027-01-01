"""Build a self-contained HTML edition using only the Python standard library."""

from base64 import b64encode
import json
from pathlib import Path
import re
import sys


ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'prototype/assets'


def embed(file):
    mime = {'.woff2': 'font/woff2', '.webp': 'image/webp',
            '.avif': 'image/avif', '.ogg': 'audio/ogg',
            '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml'}[file.suffix]
    return f'data:{mime};base64,' + b64encode(file.read_bytes()).decode('ascii')


def export(compact=None):
    html = (ROOT / 'index.html').read_text()
    html = re.sub(r'  <link rel="(?:manifest|apple-touch-icon)".*\n', '', html)
    html = html.replace('prototype/assets/logo.svg', embed(ASSETS / 'logo.svg'))
    html = re.sub(r'  <link rel="preload".*\n', '', html)

    def styles(match):
        css = (ROOT / match[1]).read_text()
        for resource in set(re.findall(r"""assets/([\w.-]+)""", css)):
            path = ASSETS / resource
            if compact and path.suffix == '.webp':
                path = compact / path.with_suffix('.avif').name
            css = css.replace('assets/' + resource, embed(path))
        return '<style>' + css + '</style>'

    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', styles, html)
    pattern = r'<script defer src="([^"]+)"></script>'
    scripts = '\n'.join((ROOT / path).read_text() for path in re.findall(pattern, html))
    html = re.sub(pattern, '', html)
    # The opening menu, all illustrations and starting cues arrive before the
    # narration library. Small independent scripts free the parser between groups.
    def priority(name):
        return (name.startswith(('class-', 'start-', 'level-', 'goal-', 'star-',
                                  'cake-', 'bakery-', 'garden-', 'sky-', 'sea-name-', 'mosaic-ink-', 'gentle-', 'choose-'))
                or name.endswith('-hint') or '-' not in name)

    early, later = {}, {}
    for path in sorted((ASSETS / 'voice').glob('*.mp3')):
        if compact:
            path = compact / 'voice' / path.with_suffix('.ogg').name
        dest = early if priority(path.stem) else later
        dest[path.stem] = embed(path)
    scripts = 'const clips = ' + json.dumps(early) + ';\n' + scripts
    groups = []
    batch = {}
    size = 0
    for key, data in later.items():
        batch[key] = data
        size += len(data)
        if size >= 1024 * 1024:
            groups.append(batch)
            batch = {}
            size = 0
    if batch:
        groups.append(batch)
    packed = ''.join('<script>receiveVoices(' + json.dumps(part)
                      + ');document.currentScript.remove()</script>\n' for part in groups)
    license_text = (ASSETS / 'OFL.txt').read_text()
    return html.replace('</body>', f'''<script>{scripts}</script>\n{packed}
<!--
한국어 합성 음성 Supertone Supertonic 3
{license_text}
-->
</body>''')


if __name__ == '__main__':
    Path(sys.argv[1]).write_text(export())
