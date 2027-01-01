"""Smoke-test the voice bundle from packaged source takes. No model required."""
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from tools.young_voices import RATE, METER, VOICES, directions, render, role
from tools.tts_make import read_lines


def compare(path, master):
    x,rate=sf.read(path)
    y,sr=sf.read(master)
    assert rate==sr==RATE and x.shape==y.shape and x.ndim==1, path.name
    loud=METER.integrated_loudness(x)
    assert -23<loud<-17 and np.max(np.abs(resample_poly(x,4,1)))<1, path.name
    def env(a):
        return np.abs(a[:len(a)//240*240]).reshape(-1,240).mean(1)
    similarity=np.corrcoef(env(x),env(y))[0,1]
    assert similarity>.92,(path.name,similarity)
    return similarity


def run(takes,reference):
    examples=read_lines(root/'tools/tts_lines.json')
    assert len(examples)==70 and len(VOICES)==12 and len(directions())==666
    assert role('juice-0-tori')=='tori' and role('juice-0-bori')=='bori'
    assert role('little-yum-tori')=='tori' and role('little-thanks-bori')=='bori'
    assert directions()['little-together']=='invite' and directions()['little-pick']=='curious'
    reef=read_lines(root/'tools/reef_lines.json')
    assert len(reef)==9 and all(directions().get(k) for k in reef)
    assert directions()['juice-pick']=='invite'
    assert directions()['garden-place']=='invite' and directions()['garden-home']=='greet'
    assert directions()['paper-done']=='cheer'
    assert examples['paper-resume']['text']=='초록 화살표부터 이어서 써요.'
    scores=[]
    with TemporaryDirectory() as tmp:
        for k in examples:
            name=k+'.mp3'
            if not (takes/name).is_file():
                continue
            output=Path(tmp)/name
            render((takes/name,output))
            scores.append(compare(output,reference/name))
    assert len(scores)>=4
    print(len(scores),'same lengths, 24k mono, levels and peaks passed. Lowest 10 ms envelope correlation',round(min(scores),4))


if __name__=='__main__':
    run(Path(sys.argv[1]) if len(sys.argv)>1 else root/'examples/takes',root/'prototype/assets/voice')
