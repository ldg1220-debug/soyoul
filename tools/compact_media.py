"""Build optional Ogg Opus + AVIF assets. Never write to the source asset tree.

FFmpeg 7 with libopus and libaom-av1, one video frame per original sheet.
The output directory is a scratch media cache, never the served site.
"""
from argparse import ArgumentParser
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from hashlib import sha256
import json
from pathlib import Path
from subprocess import check_output, run
from tempfile import TemporaryDirectory

ROOT=Path(__file__).resolve().parents[1]
ASSETS=ROOT/'prototype/assets'
WORDS=('word-','alphabet-','english-','letter-','syllable-','count-','num-',
       'op-','picture-','write-','choice-','talkEn-')
# Exceptions measured against the mono masters. Re-check after changing takes.
# Retain extra detail on the five lowest signal matches from the initial pass.
DETAIL=frozenset("alphabet-21 alphabet-4 bakery-5 num-52 syllable-51060".split())
# These first-pass encodes dropped by at least 0.8 LU. Shorter frames and
# a small pre-encode trim preserve the quiet endings without peak clipping.
QUIET=frozenset("""
bundle-answer choice-ko-157 choice-ko-208 choice-ko-216 choice-ko-46 count-9 english-5
fact-2-6 fact-6-2 juice-2-tori num-10 num-8 num-85 reading-0-5-a1 reading-2-4-a3
reading-2-9-a2 syllable-44221 syllable-48708 syllable-49345 syllable-49884 syllable-51104
syllable-52629 syllable-53468 syllable-54644 talkEn-0-0-a0 talkEn-1-11-a1 talkEn-1-15-a1
write-10
""".split())
CMD=['ffmpeg','-loglevel','error','-nostdin','-n','-filter_threads','1']
COMMON=['-map_metadata','-1','-fflags','+bitexact','-bitexact']


def rate(path):
    # The source set is mono 80 kb/s. Reserve extra space for short sounds.
    if path.stem in DETAIL or path.stem in QUIET:
        return 48
    if path.stem.startswith(WORDS):
        return 32
    return 27 if path.stat().st_size<24500 else 22


def quality(path):
    if path.stem in ('abc','stickers','world','school','courses','talk-refusal','talk-playground'):
        return 30
    return 34


def transcode(batch,cache):
    # Batch several short utterances into one process. Each file has its own
    # stream, starts at zero, and retains its own seek and replay boundaries.
    with TemporaryDirectory(dir=cache) as tmp:
        args=CMD.copy()
        for source,_,_ in batch:
            args+=['-threads','1','-i',str(source)]
        for i,(source,dest,value) in enumerate(batch):
            args+=['-map',str(i)+(':a:0' if source.suffix=='.mp3' else ':v:0'),*COMMON]
            if source.suffix=='.mp3':
                mode,frame=('audio','20') if value==48 else ('voip','40')
                args+=['-c:a','libopus','-application',mode,'-vbr','constrained',
                       '-ar','24000','-b:a',str(value)+'k','-frame_duration',frame,'-compression_level','9']
                if source.stem in QUIET:
                    args+=['-af','volume=0.6dB']
            else:
                args+=['-frames:v','1','-c:v','libaom-av1','-still-picture','1',
                       '-cpu-used','7','-threads','1','-crf',str(value)]
            args.append(str(Path(tmp)/dest.name))
        run(args,check=True)
        for _,dest,_ in batch:
            (Path(tmp)/dest.name).replace(dest)


def file_hash(path):
    return sha256(path.read_bytes()).hexdigest()


def build(cache,jobs=3):
    if cache.resolve().is_relative_to(ASSETS):
        raise ValueError('Use a separate working directory')
    version=check_output(['ffmpeg','-version'],text=True).splitlines()[0]
    stamp=cache/'inputs.json'
    old=json.loads(stamp.read_text()) if stamp.is_file() else {}
    meta={'encoder':version,'recipe':file_hash(Path(__file__)),'files':{}}
    (cache/'voice').mkdir(parents=True,exist_ok=True)
    for source,target,option,batch in [('*.webp','.avif',quality,1),('voice/*.mp3','.ogg',rate,12)]:
        pending=[]
        outputs=[]
        for path in sorted(ASSETS.glob(source)):
            rel=path.relative_to(ASSETS)
            dest=cache/rel.with_suffix(target)
            tag=[file_hash(path),option(path)]
            if (old.get('encoder')!=version or old.get('recipe')!=meta['recipe'] or
                    not dest.is_file() or old.get('files',{}).get(rel.as_posix())!=tag+[file_hash(dest)]):
                pending.append((path,dest,tag[1]))
            outputs.append((rel,dest,tag))
        print('Encoding',len(pending),'of',len(outputs),target,flush=True)
        batches=[pending[i:i+batch] for i in range(0,len(pending),batch)]
        with ThreadPoolExecutor(max_workers=jobs) as pool:
            for i,_ in enumerate(pool.map(partial(transcode,cache=cache),batches),1):
                if i%20==0:print(i,'of',len(batches),'batches',flush=True)
        for rel,dest,tag in outputs:
            meta['files'][rel.as_posix()]=tag+[file_hash(dest)]
        print(target,sum(f.stat().st_size for _,f,_ in outputs),'bytes',flush=True)
        (cache/'inputs.tmp').write_text(json.dumps(meta,indent=1)+'\n')
        (cache/'inputs.tmp').replace(stamp)


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('cache',type=Path)
    parser.add_argument('--jobs',type=int,default=3,choices=range(1,9))
    args=parser.parse_args()
    build(args.cache,args.jobs)
