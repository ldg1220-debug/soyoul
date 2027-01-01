"""Pack client sources in load order for reading, or a runnable static app.

No raw recordings, private attachments, version history or build caches.
"""
import argparse
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile
from offline import ROOT,inventory


def package(out):
    if inventory()!=(ROOT/'offline-list.json').read_text():
        raise SystemExit('Refresh the offline inventory first')
    out.mkdir(parents=True,exist_ok=True)
    entry=(ROOT/'index.html').read_text()
    order=re.findall('(?:href|src)="(prototype/[^"/]+[.](?:js|css))"',entry)
    assert len(order)==len(set(order))
    other=sorted(p.relative_to(ROOT).as_posix() for p in (ROOT/'prototype').glob('*')
                 if p.suffix in {'.js','.css'} and p.relative_to(ROOT).as_posix() not in order)
    base=['.gitignore','package.json','package-lock.json','GAME_CODE.md','TTS.md','RESEARCH_MEDIA.md','GAME_RELEASE.md','README.md','DEVELOPMENT_PLAN.md','prototype/README.md','prototype/RELEASE.md',
          'index.html','manifest.webmanifest','offline-worker.js','offline-list.json','prototype/assets/OFL.txt']
    sources=base+order+other
    for folder in ('tests','tools'):
        sources.extend(p.relative_to(ROOT).as_posix() for p in sorted((ROOT/folder).glob('*'))
                       if p.is_file() and p.suffix in ('.py','.js','.mjs','.html','.css','.json','.md','.txt'))
    media=sorted(p.relative_to(ROOT).as_posix() for p in (ROOT/'prototype/assets').rglob('*')
                 if p.is_file() and p.suffix in {'.png','.webp','.svg','.mp3','.woff2'})
    assert not set(sources).intersection(media)
    readable=['index.html',*order,*other,'offline-worker.js','manifest.webmanifest']
    book=out/'soyoul-games.md'
    with book.open('w') as target:
        target.write((ROOT/'GAME_CODE.md').read_text()+'\n\n## 파일 원문\n\n')
        for name in readable:
            source=(ROOT/name).read_text()
            assert '````' not in source
            target.write('### '+name+'\n\n````'+Path(name).suffix[1:]+'\n'+source+'\n````\n\n')
    for stem,files in [('code',sources),('full',sources+media)]:
        dest=out/('soyoul-games-'+stem+'.zip')
        with ZipFile(dest,'w',ZIP_DEFLATED,compresslevel=3) as z:
            for name in files:
                z.write(ROOT/name,name,compress_type=ZIP_STORED if name in media else ZIP_DEFLATED)
        with ZipFile(dest) as z:
            assert z.testzip() is None
            assert len(z.namelist())==len(set(files))==len(files)
            for name in files:
                assert z.read(name)==(ROOT/name).read_bytes(), name
        print(dest.name,len(files),'files',dest.stat().st_size,'bytes')
    print('Browser files in the reading copy',len(readable),book.stat().st_size,'bytes')
    print('Active scripts/styles',len(order),'extra scripts/styles',other)


def package_web(out):
    folder=ROOT/'dist'
    files=['offline-list.json','offline-worker.js','trip.html']
    import json
    if inventory(folder)!=(folder/'offline-list.json').read_text():
        raise SystemExit('Rebuild the web edition first')
    files+=[row[0] for row in json.loads((folder/'offline-list.json').read_text())]
    dest=out/'soyoul-web.zip'
    with ZipFile(dest,'w',ZIP_DEFLATED,compresslevel=3) as z:
        for name in files:
            z.write(folder/name,name)
    with ZipFile(dest) as z:
        assert z.testzip() is None and len(z.namelist())==len(set(files))
        for name in files:
            assert z.read(name)==(folder/name).read_bytes(),name
    print(dest.name,len(files),'files',dest.stat().st_size,'bytes')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('out',type=Path)
    parser.add_argument('--web',action='store_true')
    args=parser.parse_args()
    package(args.out)
    if args.web:
        package_web(args.out)
