"""Audit synthetic voice assets, optionally against the previous release."""
import argparse
from collections import defaultdict
from concurrent.futures import ProcessPoolExecutor
import json
from pathlib import Path
import sys

import numpy as np
import parselmouth as pm
from scipy.signal import resample_poly
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from tools.young_voices import METER, RATE, VOICES, role


def pitch(x):
    f = pm.Sound(x,RATE).to_pitch(.01,85,560).selected_array['frequency']
    assert (f>0).any()
    return float(np.median(f[f>0]))


def envelope(x):
    # 40 ms windows. An energy comparison is a smoke check for dropouts,
    # never evidence of pronunciation or language comprehension.
    n = RATE//25
    windows = x[:len(x)//n*n].reshape(-1,n)
    return np.linalg.norm(windows,axis=1)**.5


def measure(job):
    file,previous = job
    key = file.stem
    x,sr = sf.read(file)
    assert sr==RATE and x.ndim==1 and len(x)>.35*RATE, key
    peak = np.max(np.abs(resample_poly(x,4,1)))
    loudness = METER.integrated_loudness(x)
    assert .03 < peak < 1 and -23 < loudness < -17, (key,peak,loudness)
    data = dict(role=role(key),seconds=round(len(x)/sr,5),pitch=pitch(x),
                peak_db=float(20*np.log10(peak)),lufs=float(loudness))
    if previous:
        old,rate = sf.read(previous/file.name)
        assert rate==sr and old.shape==x.shape and not np.array_equal(old,x), key
        data.update(before=pitch(old), envelope=float(np.corrcoef(envelope(x),envelope(old))[0,1]))
    return key,data


def run():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--voice', type=Path, default=ROOT/'prototype/assets/voice')
    ap.add_argument('--previous',type=Path)
    ap.add_argument('--report',type=Path)
    args = ap.parse_args()
    files = sorted(args.voice.glob('*.mp3'))
    if args.previous:
        assert [p.name for p in files]==sorted(p.name for p in args.previous.glob('*.mp3'))
    assert len(files)>=2556
    assert role('forest-roll-start-0')=='tori' and role('forest-roll-start-0-bear')=='bori'
    assert role('forest-bye-start-0')==role('pond-talk-0-0-2')=='guide'
    for group in range(3):
        for turn,first in enumerate(['duck','turtle']):
            key = f'pond-talk-{group}-{turn}'
            assert role(key)==role(key+'-0-reply')==first
            assert role(key+'-0')!=first and role(key+'-0-tip')=='guide'
    with ProcessPoolExecutor(3) as pool:
        rows = dict(pool.map(measure,((f,args.previous) for f in files),chunksize=6))
    if args.report:
        args.report.write_text(json.dumps(rows,indent=1))
    by_voice = defaultdict(list)
    for row in rows.values():
        by_voice[row['role']].append(row)
    assert set(by_voice)==set(VOICES)
    for name,group in sorted(by_voice.items()):
        midpoint = np.median([row['pitch'] for row in group])
        before = ''
        if args.previous:
            old = np.median([row['before'] for row in group])
            before = f'{old:.1f} to '
            assert midpoint > old, name
        print(f'{name} ({len(group)} clips) {before}{midpoint:.1f} Hz')
    levels = [row['lufs'] for row in rows.values()]
    print(f'{len(rows)} MP3 files, {sum(r["seconds"] for r in rows.values()):.2f} seconds')
    print('LUFS',round(min(levels),2),round(max(levels),2),
          'highest 4x peak',round(max(r['peak_db'] for r in rows.values()),2),'dB')
    if args.previous:
        print('Lowest envelope correlation',min((r['envelope'],k) for k,r in rows.items()))


if __name__=='__main__':
    run()
