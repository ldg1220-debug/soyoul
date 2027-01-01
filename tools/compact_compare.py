"""Offline caregiver review sheet for WEB-07. No telemetry or recordings."""
import json
from pathlib import Path
import sys
from export import ASSETS, ROOT, embed
from voice_samples import SAMPLES, writing_samples


def make(target):
    compact=ROOT/'dist-compact/prototype/assets'
    lines=writing_samples()
    rows=[*lines[:2],*lines[3:5],('num-10','숫자 이름','10'),lines[6],
          ('english-5','영어 낱말 · 물고기','fish'),*lines[8:10],SAMPLES[5],SAMPLES[8],lines[-1]]
    pairs=[]
    for key,name,words in rows:
        pairs.append(dict(id=key,label=name,text=words,
                          src=[embed(ASSETS/'voice'/(key+'.mp3')),embed(compact/'voice'/(key+'.ogg'))]))
    for key,label,words,box in [
        ('talk-refusal','친구에게 말하기','얼굴과 손의 선을 살펴보세요.',[2,2,0,0]),
        ('abc','영어 그림 카드','물고기의 지느러미와 꼬리를 살펴보세요.',[1774/305,887/305,582/305,0]),
        ('folio-i','아기 돼지 삼 형제','인물의 표정과 작은 배경을 살펴보세요.',[4,4,0,2])
    ]:
        pairs.append(dict(id=key,label=label,text=words,box=box,
                          src=[embed(ASSETS/(key+'.webp')),embed(compact/(key+'.avif'))]))
    assert len({p['id'] for p in pairs})==len(pairs)
    page=(ROOT/'tools/compact_compare.html').read_text()
    data=json.dumps(pairs,ensure_ascii=False).replace('<',r'\u003c')
    target.write_text(page.replace('/*PAIRS*/',data).replace('/*FONT*/',embed(ASSETS/'Jua.woff2'))
                      .replace('/*LICENSE*/',(ASSETS/'OFL.txt').read_text()))
    print(target,target.stat().st_size,len(pairs),[r['id'] for r in pairs])


if __name__=='__main__':
    make(Path(sys.argv[1]))
