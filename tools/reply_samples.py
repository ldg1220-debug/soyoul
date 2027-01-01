"""Make a self-contained family listening sheet from the app's actual lines, art and voice files."""
from pathlib import Path
from subprocess import check_output
import json
import re
import sys

from export import ROOT, ASSETS, embed


def part(file, start, end):
    source=(ROOT/'prototype'/file).read_text()
    i=source.index(start)
    return source[i:source.index(end,i)]


def build(reference, destination):
    # Keep frame assignments, wording and narration of gestures in sync with the activities.
    source='\n'.join([(ROOT/'prototype/stories.js').read_text(),
        part('catalog.js','const earlyStories','const laterStories'),
        part('talk.js','const replyDescriptions','function replyImage'),
        """const rows=[];
        for(const story of [stories.find(s=>s.id==='no'),earlyStories.find(s=>s.id==='pass')]){
          story.turns.forEach((turn,step)=>turn.choices.forEach((lines,choice)=>{
            const id=[story.id,step,choice].join('-');
            rows.push({title:story.title,question:turn.question,lines,ids:[id,id+'-friend'],
              frames:replyFrames(story,step,choice).map(f=>[f,replyDescriptions[f]])});
          }));
        }
        console.log(JSON.stringify(rows));"""])
    rows=json.loads(check_output(['node'],text=True,input=source))
    for row in rows:
        ids=row.pop('ids')
        files=[Path(key+'.mp3') for key in ids]
        for file in files:
            if (reference/file).read_bytes()==(ASSETS/'voice'/file).read_bytes():
                raise ValueError('Both versions use the same take for '+file.name)
        row['audio']=[[embed(folder/f) for f in files] for folder in [ASSETS/'voice',reference]]
    css=part('express.css','.reply-frame {','.scene .reply-pair')
    css=re.sub(r'assets/([\w.-]+)',lambda m:embed(ASSETS/m[1]),css)
    template=Path(__file__).with_suffix('.html').read_text()
    for key,value in [('SHEET',css),('FONT',embed(ASSETS/'Jua.woff2')),('ICON',embed(ASSETS/'logo.svg')),
                      ('LICENSE',(ASSETS/'OFL.txt').read_text()),('DATA',json.dumps(rows,ensure_ascii=False))]:
        template=template.replace('@@'+key+'@@',value)
    assert '@@' not in template
    destination.write_text(template)
    print(len(rows),'pairs in two voice settings,',destination.stat().st_size,'bytes')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
