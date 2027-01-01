"""Build a small offline version of the three shop activities with the real game code."""
import json
import re
import subprocess
import sys
from pathlib import Path

from export import ROOT, ASSETS, embed


def part(file, start='', end=''):
    src=(ROOT/'prototype'/file).read_text()
    a=src.index(start)
    return src[a:src.index(end,a) if end else len(src)]


def build():
    # Extract just the data needed for the shop, including spoken price keys.
    wallet=part('wallet.js')
    data=json.loads(subprocess.check_output(['node','-'],text=True,input='\n'.join([
        part('review.js','const alphabet'),part('courses.js'),part('option-lines.js'),wallet,
        """const items=stalls.flatMap(s=>s.goods.map(id=>pictureWords.flat().find(w=>w.image===id)));
        const amounts=new Set([...walletAmounts,...stalls.flatMap(s=>s.prices),2000]);
        const keys=new Set([...Object.keys(walletLines),...items.map(p=>p.sound),...[...amounts].map(priceClip)]);
        console.log(JSON.stringify({alphabet,vocabulary,items,prices:[...amounts].map(n=>[n+'원',priceClip(n)]),keys:[...keys]}));"""
    ])))
    clips={key:embed(ASSETS/'voice'/(key+'.mp3')) for key in data['keys']}
    bindings='\n'.join([
        'const alphabet='+json.dumps(data['alphabet'])+';',
        'const vocabulary='+json.dumps(data['vocabulary'])+';',
        'const pictureWords='+json.dumps(data['items'])+';',
        'const choiceAudio=new Map('+json.dumps(data['prices'])+');',
        'const clips='+json.dumps(clips)+';',
        part('app.js','const paths =','home.innerHTML ='),
        part('app.js','function listen(', 'function picture('),
        part('app.js','const stickerNames','const stickerIds'),
        part('app.js','function sticker(', 'function updateAlbum('),
        part('games.js','function shuffled(', 'function utterance('),
        part('study.js','let activeOrder','// Four sets'),
        part('study.js','function studyImage(', 'function optionsFor('),
        part('boards.js','function letterImage(', 'function letterChart('),
        wallet
    ])
    css='\n'.join([part('style.css','','main { text-align:'),
                   part('play.css','.sticker, .empty','.sticker.duck'),
                   part('study.css','.sticker.school','.hangul-card'),
                   part('boards.css','.abc-picture { background:url','.letter-nav { margin:'),
                   part('wallet.css')])
    css=re.sub(r'assets/([\w.-]+)',lambda m:embed(ASSETS/m[1]),css)
    template=Path(__file__).with_name('market_sample.html').read_text()
    return (template.replace('@@CSS@@',css).replace('@@LOGO@@',embed(ASSETS/'logo.svg'))
            .replace('@@SCRIPT@@',bindings).replace('@@OFL@@',(ASSETS/'OFL.txt').read_text()))


if __name__=='__main__':
    Path(sys.argv[1]).write_text(build())
