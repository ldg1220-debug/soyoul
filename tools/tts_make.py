"""Create clean Supertonic 3 takes for the app, then process each take once.

Usage: python tools/tts_make.py --model MODEL --output OUTPUT [--lines JSON] [--only ID ...]
The caller provides a local sherpa-onnx Supertonic 3 int8 directory. Nothing
is downloaded or sent. The original and the processed audio stay separate.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess

import numpy as np

if __package__:
    from .young_voices import role, render, directions
else:
    from young_voices import role, render, directions


MODEL_FILES = ('duration_predictor.int8.onnx', 'text_encoder.int8.onnx',
               'vector_estimator.int8.onnx', 'vocoder.int8.onnx',
               'tts.json', 'unicode_indexer.bin', 'voice.bin')


def load_engine(folder, threads):
    import sherpa_onnx as sherpa
    paths=[folder/name for name in MODEL_FILES]
    missing=[p.name for p in paths if not p.is_file()]
    if missing:
        raise FileNotFoundError('Missing model files: '+', '.join(missing))
    config=sherpa.OfflineTtsSupertonicModelConfig(*(str(p) for p in paths))
    model=sherpa.OfflineTtsModelConfig(supertonic=config,num_threads=threads)
    return sherpa.OfflineTts(sherpa.OfflineTtsConfig(model=model))


def synthesize(engine, line, destination):
    import sherpa_onnx as sherpa
    voice=sherpa.GenerationConfig()
    voice.sid=line['sid']
    voice.speed=line.get('speed',.88)
    voice.num_steps=line.get('steps',4)
    voice.extra={'lang':line.get('lang','ko'),'seed':str(line.get('seed',55))}
    if not 0<=voice.sid<engine.num_speakers:
        raise ValueError('Invalid speaker index')
    audio=engine.generate(line['text'],voice)
    x=np.asarray(audio.samples,dtype='<f4')
    if len(x)<=audio.sample_rate*.35 or not np.isfinite(x).all() or np.max(np.abs(x))<=.03:
        raise ValueError('Silent, invalid or incomplete take')
    subprocess.run(['ffmpeg','-loglevel','error','-nostdin','-n','-threads','1',
        '-f','f32le','-ar',str(audio.sample_rate),'-ac','1','-i','pipe:0',
        '-af','loudnorm=I=-19:TP=-2:LRA=7','-ar','24000','-b:a','80k',str(destination)],
        input=x.tobytes(),check=True)


def read_lines(path, only=None):
    items=json.loads(path.read_text(encoding='utf-8'))
    if not isinstance(items,list) or not items:
        raise ValueError('Expected a nonempty list')
    lines={}
    for row in items:
        key=row['id']
        if not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9_-]{0,98}',key) or key in lines:
            raise ValueError('Duplicate or unsafe clip id')
        if not isinstance(row['text'],str) or not row['text'].strip() or not isinstance(row['sid'],int):
            raise ValueError('Each line needs text and a speaker number')
        if row.get('lang','ko') not in ('ko','en') or not .5<=row.get('speed',.88)<=1.5:
            raise ValueError('Check language or speech rate')
        if not 1<=row.get('steps',4)<=32:
            raise ValueError('Check generation steps')
        lines[key]=row
    if only:
        return {k:lines[k] for k in only}
    return lines


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--model',type=Path,required=True)
    parser.add_argument('--lines',type=Path,default=Path(__file__).with_name('tts_lines.json'))
    parser.add_argument('--output',type=Path,required=True)
    parser.add_argument('--threads',type=int,default=1)
    parser.add_argument('--only',nargs='+')
    args=parser.parse_args()
    lines=read_lines(args.lines,args.only)
    if args.threads<1 or args.threads>32:
        parser.error('Choose 1 to 32 CPU threads')
    if args.output.exists() and (not args.output.is_dir() or any(args.output.iterdir())):
        parser.error('Choose a new or empty output directory.')
    engine=load_engine(args.model,args.threads)
    takes,final=args.output/'takes',args.output/'voice'
    for folder in [takes,final]:
        folder.mkdir(parents=True)
    for key,row in lines.items():
        original=takes/(key+'.mp3')
        synthesize(engine,row,original)
        render((original,final/original.name))
        print(key,role(key),directions().get(key,'original contour'),flush=True)


if __name__=='__main__':
    main()
