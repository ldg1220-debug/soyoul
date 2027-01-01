"""Short listening check. Each line plays before and after the voice edit."""
from array import array
from pathlib import Path
import subprocess
import sys

from export import ASSETS

SAMPLES = [
    ('play-0-0','공놀이를 권하는 나'),
    ('play-0-0-friend','공놀이를 하는 친구'),
    ('pond-talk-0-0','연못의 오리'),
    ('pond-talk-0-0-0','연못의 거북이'),
    ('sequence-order','동화 순서 놀이 안내'),
    ('race-book-0','토끼와 거북이 첫 장'),
]
FOREST = [
    ('forest-train-start-bear','기차 출발을 묻는 보리'),
    ('forest-train-start-1','멈추고 싶은 토리'),
    ('forest-train-start-1-bear','멈춰 주는 보리'),
    ('forest-wind-start-0','함께 바람개비를 불자는 토리'),
    ('forest-puzzle-start-0-bear','힌트를 주는 보리'),
    ('forest-timer-start-1','같이 발표하자고 부탁하는 토리'),
]
FREIGHT = [
    ('freight-in','기차에 싣는 방법'),
    ('freight-ten','열 개를 모았을 때'),
    ('freight-left','열 개가 남았을 때'),
    ('freight-done','짐을 모두 옮겼을 때'),
]
RATE = 24000
FORMAT = ['-ar',str(RATE),'-ac','1','-f','s16le']


def decode(src):
    return subprocess.check_output(['ffmpeg','-v','error','-i',str(src),*FORMAT,'-'])


def build(reference, output, samples=SAMPLES):
    folder=ASSETS/'voice'
    track=bytearray()
    starts=[]
    spans=[]
    for i,(key,role) in enumerate(samples):
        if i:
            track.extend(bytes(2*RATE))
        parts=[decode(f/(key+'.mp3')) for f in (reference,folder)]
        if parts[0]==parts[1] or abs(len(parts[0])-len(parts[1]))>2*RATE*.05:
            raise ValueError(key)
        for n,part in enumerate(parts):
            if n:
                track.extend(bytes(int(2*RATE*.4)))
            a=len(track)
            track.extend(part)
            spans.append((a,len(track)))
            starts.append(a/(2*RATE))
        print(key,role,'%.2f s → %.2f s'%tuple(starts[-2:]))
    subprocess.run(['ffmpeg','-v','error','-y',*FORMAT,'-i','-','-c:a','libmp3lame','-b:a','112k',
                    '-metadata','title=소율이랑 · 같은 대사를 조정 전, 조정 후 순서로 들어요',
                    str(output)],input=track,check=True)
    result=decode(output)
    assert len(result)==len(track)
    # The encoded copy at each timestamp should closely follow that source.
    for a,b in spans:
        x,y=array('h',track[a:b]),array('h',result[a:b])
        assert sum((s-t)**2 for s,t in zip(x,y))<.05*sum(s*s for s in x)
    print(len(spans),'segments checked, %.2f seconds'%(len(track)/(2*RATE)))


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]),FREIGHT if '--freight' in sys.argv else FOREST if '--forest' in sys.argv else SAMPLES)
