"""Find conservative breakpoints in the app's own Korean page recordings.

Split at punctuation only when a corresponding quiet interval can be located.
Keep adjacent phrases together if there is doubt. The app ships only a small
table of character offsets and milliseconds. Never process audio on a device.
"""
import argparse
import json
from pathlib import Path
import re
from subprocess import check_output

import numpy as np
import soundfile as sf

ROOT=Path(__file__).resolve().parents[1]
WEB=ROOT/'prototype'


def pages():
    js='\n'.join((WEB/f'{file}.js').read_text() for file in ['stories','catalog','library','editions'])
    reader=(WEB/'reader.js').read_text()
    js='const courses=[];\n'+js+'\n'+reader[reader.index('function storyContent'):reader.index('function readBook')]
    js+="""
    const rows={};
    for (const [story,age] of [...classics.map(s=>[s,s.age]),...[0,1,2].map(n=>[book,n])]) {
      for(const full of [true,false]){
        const {pages,audioKey}=storyContent(story,age,full);
        pages.forEach((text,i)=>rows[audioKey+'-'+i]=text);
      }
    }
    console.log(JSON.stringify(rows));
    """
    result=json.loads(check_output(['node','-'],input=js,text=True))
    assert len(result)==432
    return result


def measure(key):
    data,sr=sf.read(WEB/'assets'/'voice'/(key+'.mp3'))
    assert sr==24000 and data.ndim==1
    samples=data[:len(data)//240*240].reshape(-1,240)
    rms=np.sqrt(np.mean(samples**2,axis=1))
    return rms


def align(text,amp):
    # Compare syllables with voiced time, not with the duration of long
    # pauses. A syllable before a comma or full stop is often lengthened.
    track=(amp>.006).astype(float)
    spans=np.flatnonzero(np.diff(np.r_[False,track==0,False])).reshape(-1,2)
    for a,b in spans:
        if b-a<12:
            track[a:b]=1
    voiced=np.cumsum(track)
    scale=voiced[-1]
    assert scale>0
    pauses=[((a+b)*5,b-a,voiced[a]/scale) for a,b in spans if b-a>=24 and a and b<len(track)]
    def length(s):
        return len(re.findall('[가-힣]',s))+.75*len(re.findall('[,.!?…]',s))
    total=length(text)
    points=[]
    for m in re.finditer(r'[.!?…]+[”’]?\s+(?=\S)',text):
        cut=m.end()
        # Keep one speaker's quoted speech together, including exclamations.
        if text[:cut].count('“')!=text[:cut].count('”'):
            continue
        est=length(text[:cut])/total
        candidates=sorted((round(abs(est-f)*total,2),int(t),int(d)) for t,d,f in pauses)
        if not candidates:
            continue
        error,time,width=candidates[0]
        if error>min(2.3,1+total*.036) or len(candidates)>1 and candidates[1][0]-error<.92:
            continue
        if points and time<=points[-1][1]:
            continue
        points.append((cut,time))
    return points


# Listening review. "두 줄" runs straight into the next sentence, "똑똑"
# stays with "개미야", and "톡" belongs to "또르르". Pin cuts to the actual
# pauses rather than the confusing comma or the similar adjacent syllables.
REVIEWED={
    'ox-book-6':[('한 줄, 두 줄.',4030)],
    'ants-book-7':[('똑똑!',2585)],
    'pond-1-book-7':[('또르르, 톡!',3120),('어디로',4615)],
}


def build(report=None):
    table={}
    cases=[]
    for key,text in pages().items():
        amp=measure(key)
        points=align(text,amp)
        if key in REVIEWED:
            points=[(text.index(beginning),time) for beginning,time in REVIEWED[key]]
        for cut,ms in points:
            at=ms//10
            assert text[cut-1]==' ' and text[cut]!=' ',(key,cut)
            assert np.all(amp[at-11:at+11]<.006),(key,ms)
        assert points==sorted(points) and all(a[1]<b[1] for a,b in zip(points,points[1:]))
        if points:
            table[key]=points
        groups=[]
        last=0
        for i,t in points:
            groups.append(text[last:i].rstrip()+f' [{t}]')
            last=i
        groups.append(text[last:])
        cases.append(key+' '+' '.join(groups))
    if report:
        report.write_text('\n'.join(cases)+'\n')
    print(len(cases),'recordings,',len(table),'pages split,',sum(map(len,table.values())),'breaks')
    return ('// Generated with tools/reading_cues.py. Each pair is a text offset and elapsed milliseconds.\n'
            'const readingCues = {\n'+''.join('  '+json.dumps(key)+':'+json.dumps(row,separators=(',',':'))+',\n'
                                            for key,row in table.items())+'};\n')


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--check',action='store_true')
    parser.add_argument('--report',type=Path)
    args=parser.parse_args()
    path=WEB/'reading-cues.js'
    output=build(args.report)
    if args.check:
        assert path.read_text()==output,'stale reading cues'
    else:
        path.write_text(output)
