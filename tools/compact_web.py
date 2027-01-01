"""Produce an independent web edition after npm run build and compact_media.py."""
from argparse import ArgumentParser
from pathlib import Path
from shutil import copyfile
from zipfile import ZipFile, ZIP_DEFLATED
import json
import re

import compact_media
from export import embed,export
from offline import ROOT, inventory

BASE=ROOT/'dist'
SITE=ROOT/'dist-compact'
LIMIT=40_000_000


def mark(html,media):
    probe=embed(media/'meadow.avif')
    guard=(ROOT/'tools/compact_guard.js').read_text().replace('__AVIF__',probe)
    return html.replace('</title>',' · 경량판</title>').replace('</body>',f'<script>{guard}</script>\n</body>')


def assemble(cache):
    # Only use the current Vite output and the media that belong to that build.
    manifest=inventory(BASE)
    if manifest!=(BASE/'offline-list.json').read_text():
        raise ValueError('Rebuild dist before converting')
    recipe=json.loads((cache/'inputs.json').read_text())
    if recipe['recipe']!=compact_media.file_hash(Path(compact_media.__file__)):
        raise ValueError('Run compact_media.py again')
    queue=[]
    for name,_,digest in json.loads(manifest):
        src=BASE/name
        dest=SITE/name
        if src.suffix in ('.mp3','.webp'):
            sub=src.relative_to(BASE/'prototype/assets')
            enc=recipe['files'][sub.as_posix()]
            ext='.ogg' if src.suffix=='.mp3' else '.avif'
            src=cache/sub.with_suffix(ext)
            dest=dest.with_suffix(ext)
            if enc[0]!=digest or compact_media.file_hash(src)!=enc[2]:
                raise ValueError('Rebuild changed asset '+name)
        queue.append((src,dest))
    for src,dest in queue:
        dest.parent.mkdir(exist_ok=True,parents=True)
        if src==BASE/'index.html':
            # All four activities are present. Omit only the duplicate standalone file.
            html,n=re.subn(r'<a class="trip-download".*?</a>\s*<p>.*?</p>',
                           '<p>경량판은 그림과 목소리를 포함한 전체 앱을 저장해요.</p>',src.read_text())
            if n!=1 or 'trip.html' in html:raise ValueError('Check download links')
            dest.write_text(mark(html,cache))
        elif src==BASE/'prototype/start.js':
            script=src.read_text()
            if script.count('.mp3')!=1:raise ValueError('Check narration paths')
            dest.write_text(script.replace('.mp3','.ogg'))
        elif src==BASE/'prototype/screen.css':
            dest.write_text(src.read_text().replace('.webp','.avif'))
        else:
            copyfile(src,dest)
    copyfile(BASE/'offline-worker.js',SITE/'offline-worker.js')
    data=inventory(SITE)
    (SITE/'offline-list.json').write_text(data)
    items=json.loads(data)
    names=[name for name,_,_ in items]+['offline-worker.js','offline-list.json']
    if {p for p in SITE.rglob('*') if p.is_file()}!={SITE/name for name in names} or len(items)!=len(queue):
        raise ValueError('Unexpected or obsolete files in dist-compact. Use a clean build directory.')
    total=sum((SITE/name).stat().st_size for name in names)
    print(len(items),'offline files,',sum(size for _,size,_ in items),'bytes, entire site',total,'bytes')
    if total>LIMIT:raise ValueError('Exceeds 40 MB before compression')
    return names


def package(out,files):
    with ZipFile(out,'w',ZIP_DEFLATED,compresslevel=5) as z:
        for name,path in files:
            z.write(path,name)
    with ZipFile(out) as z:
        if z.namelist()!=[n for n,_ in files] or any(z.read(n)!=p.read_bytes() for n,p in files):
            raise ValueError('Archive test failed')
    print(out,out.stat().st_size,'verified bytes')


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('cache',type=Path)
    parser.add_argument('--downloads',type=Path)
    args=parser.parse_args()
    names=assemble(args.cache)
    if args.downloads:
        out=args.downloads
        out.mkdir(parents=True,exist_ok=True)
        package(out/'soyoul-compact-web.zip',[(name,SITE/name) for name in names])
        html=out/'soyoul-compact.html'
        html.write_text(mark(export(SITE/'prototype/assets'),SITE/'prototype/assets'))
        print(html,html.stat().st_size,'bytes')
        package(out/'soyoul-compact.zip',[(html.name,html)])
