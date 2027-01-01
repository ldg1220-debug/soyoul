"""Check alignment, loudness, peak headroom and outliers. No listening score.
Requires soundfile with MP3/Opus, scipy, pyloudnorm and pystoi.
"""
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import json
import sys
import warnings

import numpy as np
import pyloudnorm as pyln
from pystoi import stoi
from scipy.signal import resample_poly
import soundfile as sf

source=Path(__file__).resolve().parents[1]/'prototype/assets/voice'


def compare(pair):
    a,b=pair
    x,rate=sf.read(a)
    y,out=sf.read(b)
    assert rate==out==24000 and x.shape==y.shape and x.ndim==1, a.name
    meter=pyln.Meter(rate,block_size=min(.4,len(x)/rate))
    change=meter.integrated_loudness(y)-meter.integrated_loudness(x)
    peak=np.max(np.abs(resample_poly(y,4,1)))
    with warnings.catch_warnings(record=True) as issues:
        similarity=stoi(x,y,rate)
        if issues:
            assert all('Not enough' in str(w.message) for w in issues), issues
            similarity=None
    assert np.isfinite(change) and np.isfinite(peak),a.name
    return dict(id=a.stem,samples=len(y),delta=change,peak=peak,stoi=similarity)


if __name__=='__main__':
    target=Path(sys.argv[1])/'voice'
    pairs=[(a,target/(a.stem+'.ogg')) for a in sorted(source.glob('*.mp3'))]
    assert pairs
    with ProcessPoolExecutor(max_workers=3) as pool:
        data=list(pool.map(compare,pairs,chunksize=12))
    if len(sys.argv)>2:
        Path(sys.argv[2]).write_text(json.dumps(data,indent=1)+'\n')
    print(len(data),'matched, seconds',sum(r['samples'] for r in data)/24000)
    for metric in ('delta','peak','stoi'):
        rows=[r for r in data if r[metric] is not None]
        if metric=='delta':
            rows=[dict(r,delta=abs(r['delta'])) for r in rows]
        rows.sort(key=lambda r:r[metric],reverse=metric!='stoi')
        print(metric,len(rows),'median',np.median([r[metric] for r in rows]))
        for r in rows[:5]:print(r['id'],r[metric])
    assert all(abs(r['delta'])<1 and r['peak']<1 for r in data)
