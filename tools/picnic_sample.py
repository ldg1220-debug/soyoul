"""Build the two untimed shared-play scenes with only their pictures and voices."""
from pathlib import Path
import json
import re
import subprocess
import sys

from export import ROOT, ASSETS, embed
from market_sample import part


def picnic_data():
    data=json.loads(subprocess.check_output(['node','-'],text=True,input='\n'.join([
        part('review.js','const alphabet'),part('courses.js'),part('little.js'),
        """const items=pictureWords.flat().filter(row=>littleMenu.fun.some(game=>game.pool.includes(row.image)));
        const sounds=[...items.map(row=>row.sound),...littleMenu.fun.map(g=>g.id),
          ...Object.keys(littleLines).filter(id=>id.startsWith('little-'))];
        console.log(JSON.stringify({items,sounds,vocabulary,alphabet,wordThemes}));"""
    ])))
    return data


def build():
    data=picnic_data()
    clips={key:embed(ASSETS/'voice'/(key+'.mp3')) for key in data['sounds']}
    scripts='\n'.join([
        'const clips='+json.dumps(clips)+';',
        'const wordThemes='+json.dumps(data['wordThemes'])+';',
        'const pictureWords='+json.dumps([data['items']])+';',
        'const vocabulary='+json.dumps(data['vocabulary'])+';',
        'const alphabet='+json.dumps(data['alphabet'])+';',
        part('app.js','const paths =','home.innerHTML ='),
        part('app.js','function listen(', 'function picture('),
        part('app.js','function render(', 'const stickerIds'),
        part('app.js','function sticker(', 'function updateAlbum('),
        part('app.js','function lineRow(', 'updateSound();'),
        part('games.js','function shuffled(', 'function utterance('),
        part('study.js','let activeOrder','// Four sets'),
        part('study.js','function studyImage(', 'function optionsFor('),
        part('boards.js','function letterImage(', 'function letterChart('),
        part('forest-art.js','', 'function forestBall('),
        part('playground.js','let popContext;'),
        part('word-art.js'),part('little.js'),part('piece-input.js'),part('picnic.js'),
        part('tutorial.js','','  function menuExample('),
        """  function sample(id){picnicDemo(id==='fruit',board,stage,done);}
          restart();
        }"""
    ])
    css='\n'.join([part('style.css').replace('url("assets/scenes.webp")','none'),
                   part('play.css','.sticker, .empty','.reward {'),
                   part('study.css','.sticker.school','.hangul-card'),
                   part('boards.css','.abc-picture { background:url','.letter-nav { margin:'),
                   part('little.css'),part('pond.css','','/* The portal'),
                   part('pond.css','.guide-head {','#order-settings {'),
                   part('guides.css','','.demo-boats {'),part('word-art.css'),part('picnic.css')])
    index=(ROOT/'index.html').read_text()
    start=index.index('<dialog id="tutorial"')
    dialog=index[start:index.index('</dialog>',start)+9]
    doc=Path(__file__).with_suffix('.html').read_text()
    doc=doc.replace('@@CSS@@',css).replace('@@DIALOG@@',dialog)
    doc=re.sub(r'assets/([\w.-]+)',lambda m:embed(ASSETS/m[1]),doc)
    return doc.replace('@@SCRIPT@@',scripts).replace('@@OFL@@',(ASSETS/'OFL.txt').read_text())


if __name__=='__main__':
    out=Path(sys.argv[1])
    out.write_text(build())
    print(out.stat().st_size,'bytes')
