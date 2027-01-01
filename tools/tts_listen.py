"""Offline A/B sheet with pitch measured from each MP3. No inference model needed."""
import argparse
from base64 import b64encode
import json
from pathlib import Path

import numpy as np
import parselmouth as pm
import soundfile as sf

if __package__:
    from .tts_make import read_lines
    from .young_voices import role, directions
else:
    from tts_make import read_lines
    from young_voices import role, directions

ROOT=Path(__file__).resolve().parents[1]


def analyse(path):
    samples,rate=sf.read(path)
    if samples.ndim!=1 or rate!=24000 or not np.isfinite(samples).all():
        raise ValueError('Expected 24 kHz mono speech in '+str(path))
    pitch=pm.Sound(samples,rate).to_pitch(time_step=.01,pitch_floor=85,pitch_ceiling=560)
    times=pitch.xs()
    hz=pitch.selected_array['frequency']
    if not np.any(hz>0):
        raise ValueError('No voiced frames in '+str(path))
    # A missing estimate is a break in the graph, never a fall to zero.
    return len(samples),{
        'audio':'data:audio/mpeg;base64,'+b64encode(path.read_bytes()).decode('ascii'),
        'start':round(float(times[0]),5),
        'hz':[round(v) if v>0 else None for v in hz],
    }


def build(takes,voices,lines):
    pairs=[]
    for key,row in read_lines(lines).items():
        size,before=analyse(takes/(key+'.mp3'))
        after_size,after=analyse(voices/(key+'.mp3'))
        if size!=after_size:
            raise ValueError('Length changed for '+key)
        pairs.append(dict(key=key,text=row['text'],speaker=role(key),
                          curve=directions().get(key),duration=size/24000,
                          clips=[before,after]))
    template=Path(__file__).with_suffix('.html').read_text(encoding='utf-8')
    data=json.dumps(pairs,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    return template.replace('@@PAIRS@@',data)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output',type=Path)
    parser.add_argument('--takes',type=Path,default=ROOT/'examples/takes')
    parser.add_argument('--voices',type=Path,default=ROOT/'prototype/assets/voice')
    parser.add_argument('--lines',type=Path,default=ROOT/'tools/tts_lines.json')
    args=parser.parse_args()
    if args.output.suffix.lower()!='.html':
        parser.error('Choose an HTML output file.')
    args.output.write_text(build(args.takes,args.voices,args.lines),encoding='utf-8')
    print(args.output,args.output.stat().st_size,'bytes')
