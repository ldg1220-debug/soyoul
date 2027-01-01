"""Compare a prior app voice folder with this edit. This is not a listening test."""
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import sys

import numpy as np
import parselmouth as pm
import soundfile as sf

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from tools.intonation import directions


def ending(file):
    x,sr=sf.read(file)
    assert sr==24000 and x.ndim==1
    pitch=pm.Sound(x,sr).to_pitch(time_step=.01,pitch_floor=110,pitch_ceiling=510)
    f=pitch.selected_array['frequency']
    f=f[f>0]
    assert len(f)>=12,file.name
    ref=f[-24:-12] if len(f)>17 else f[:6]
    return x.size,round(float(12*np.log2(np.median(f[-6:])/np.median(ref))),2)


def compare(pair):
    old,new=pair
    n,a=ending(old)
    m,b=ending(new)
    assert n==m and old.read_bytes()!=new.read_bytes(),old.name
    return old.stem,a,b


if __name__=='__main__':
    before=Path(sys.argv[1])
    current=ROOT/'prototype/assets/voice'
    pairs=[(p,current/p.name) for p in sorted(before.glob('*.mp3')) if p.stem in directions()]
    assert len(pairs)==607,'Pass the voice folder from the release just before the shop'
    groups=defaultdict(list)
    with ProcessPoolExecutor(2) as jobs:
        for k,a,b in jobs.map(compare,pairs,chunksize=4):
            groups[directions()[k]].append((a,b))
    for g,rows in groups.items():
        data=np.asarray(rows)
        print(g,len(rows),'medians',np.median(data,axis=0).round(2),'drops >2',np.sum(data < -2,axis=0),
              'rises >8',np.sum(data > 8,axis=0))
    for g in ['invite','curious']:
        a,b=np.asarray(groups[g]).T
        assert 0<np.median(b)<np.median(a) and np.sum(b>8)<np.sum(a>8)
    for g in ['prompt','greet','reply','cheer']:
        a,b=np.asarray(groups[g]).T
        assert np.sum(b < -2)<np.sum(a < -2)
    print('607 changed files retain the exact sample count of the previous app release')
