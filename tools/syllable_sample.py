"""Assemble a small, offline listening board from the app's actual pictures and speech."""
from pathlib import Path
import json
import re
import subprocess
import sys

from export import ASSETS, embed
from market_sample import part


def build(reference, output):
    source='\n'.join([
        part('word-art.js'),part('review.js','const alphabet'), part('courses.js'), part('editions.js'),
        "const book={id:'pond'};",
        part('library.js','function artCell(', 'function artwork('),
        part('pond.js','const pondWords','const pondLines'),part('pond.js','function pondPicture','function pondEntry('),
        part('app.js','const stickerNames','const stickerIds'),
        part('app.js','function sticker(', 'function updateAlbum('),
        part('study.js','function studyImage(', 'function optionsFor('),
        part('boards.js','function letterImage(', 'function letterChart('),
        """const cards=pictureWords.flat().filter(w=>w.word.length>1).map(w=>[w.word,w.sound,studyImage(w.image)]);
        pondWords.forEach((group,i)=>group.forEach(([word,scene],j)=>cards.push([word,'pond-word-'+i+'-'+j,pondPicture(scene)])));
        console.log(JSON.stringify([cards,courseLines['ask-load']]));"""
    ])
    rows, prompt=json.loads(subprocess.check_output(['node','-'],text=True,input=source))
    clips={}
    for word,sound,_ in rows:
        clips[sound]=word
        for c in word:
            clips['syllable-'+str(ord(c))]=c
    clips['ask-load']=prompt
    audio={}
    for key in clips:
        file=key+'.mp3'
        current=ASSETS/'voice'/file
        original=reference/file
        if current.read_bytes()==original.read_bytes():
            raise ValueError('Need the unprocessed recording for '+file)
        audio[key]=[embed(current),embed(original)]
    css='\n'.join([part('play.css','.sticker, .empty','.reward {'),
                   part('study.css','.sticker.school','.hangul-card'),
                   part('boards.css','.abc-picture { background:url','.letter-nav { margin:'),
                   part('carriages.css','','.lifted-letter:not'),part('word-art.css')])
    template=Path(__file__).with_suffix('.html').read_text().replace('@@CSS@@',css)
    template=re.sub(r'assets/([\w.-]+)',lambda m:embed(ASSETS/m[1]),template)
    data=json.dumps([rows,prompt,audio],ensure_ascii=False,separators=(',',':'))
    output.write_text(template.replace('@@DATA@@',data).replace('@@LICENSE@@',(ASSETS/'OFL.txt').read_text()))
    print(len(rows),'cards,',len(clips),'pairs,',output.stat().st_size,'bytes')


if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
