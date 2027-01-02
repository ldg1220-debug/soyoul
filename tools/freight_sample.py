"""Standalone guided tickets and fresh problems from the production sums deck."""
from pathlib import Path
import json
import re
import sys

from export import ASSETS, embed
from market_sample import part


def build():
    sounds={p.stem:embed(p) for p in sorted((ASSETS/'voice').glob('*.mp3'))
            if re.fullmatch(r'freight-.+|num-([0-9]|1[0-9]|20)|count-([1-9]|1[0-9]|20)|'
                            r'(op|ask|hint)-(plus|minus)|level-[012]|say-(correct|retry)|star-(new|again)',p.stem)}
    styles='\n'.join([part('style.css').replace('url("assets/scenes.webp")','none'),
        part('play.css','.sticker, .empty','.deck { grid-template-columns:'),
        part('study.css','.sticker.school'),part('boards.css','.study-ride {'),
        part('grouping.css'),part('freight.css'),Path(__file__).with_name('freight_home.css').read_text()])
    scripts='\n'.join([
        'const clips='+json.dumps(sounds)+';',
        'const tutorial={open:false},reviewBank={};function attachTutorial(){}function bindLevels(){}',
        part('app.js','const paths =','home.innerHTML ='),
        part('app.js','const player =','function updateSound('),part('app.js','function stopAudio(', 'function picture('),
        part('app.js','function render(', 'const stickerIds'),
        part('app.js','function sticker(', 'function updateAlbum('),
        part('app.js','function lineRow(','updateSound();'),
        part('catalog.js','const instructions','// The scene'),
        part('courses.js','const vocabulary','// Keep the original'),part('courses.js','const courseLines','const consonants'),
        part('games.js','function shuffled(', 'function utterance('),
        part('talk.js','','// The follow-up'),
        part('games.js','function gameBoard(','function findMatch('),
        part('study.js','let activeOrder','// Four sets'),part('study.js','function studyImage(','function syllableClips('),
        part('study.js','function drawSums(','function courseQuestions('),
        part('study.js','function counterMarkup(','// Describe only actions'),
        part('rides.js'),part('freight.js'),Path(__file__).with_name('freight_home.js').read_text()])
    doc=Path(__file__).with_name('post_sample.html').read_text()
    doc=doc[:doc.index('.trail {')]+doc[doc.index('@media(max-width:365px)'):doc.index('@media(max-height:475px)')]+doc[doc.index('</style>'):]
    doc=doc[:doc.index('function showHome(){')]+doc[doc.index("home.innerHTML=icon('home')"):]
    doc=doc.replace('소율이랑 · 알파벳 우체국','소율이랑 · 그림 기차')
    doc=doc.replace('@@CSS@@',styles).replace('@@DIALOG@@','')
    doc=re.sub(r'assets/([\w.-]+)',lambda m:embed(ASSETS/m[1]),doc)
    return doc.replace('@@SCRIPT@@',scripts).replace('@@OFL@@',(ASSETS/'OFL.txt').read_text())


if __name__=='__main__':
    out=Path(sys.argv[1])
    out.write_text(build())
    print(out.stat().st_size,'bytes')
