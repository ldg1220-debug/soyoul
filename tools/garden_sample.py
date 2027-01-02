"""Make a small offline garden and bakery with the real boards and practice."""
import json
from pathlib import Path
import re
import sys

from export import ASSETS,ROOT,embed
from market_sample import part


def build():
    voices={p.stem:embed(p) for p in sorted((ASSETS/'voice').glob('*.mp3'))
            if p.stem.startswith(('level-','goal-cake-','goal-bloom-','star-','garden-','bakery-'))
            or p.stem in ('cake-hint','how-space','how-done','how-topping','how-flower','say-finish')}
    styles='\n'.join([
        part('style.css').replace('url("assets/scenes.webp")','none'),
        part('activities.css','.play-room {','.bounce-room .playfield {'),
        part('levels.css'),part('arcade.css','','/* Keep the game world'),
        part('arcade.css','/* The same two gestures'),part('bakery.css'),
        part('pond.css','','/* The portal'),part('pond.css','.guide-head {','#order-settings {'),
        part('guides.css','','.demo-boats {'),Path(__file__).with_suffix('.css').read_text()])
    tutorial=part('tutorial.js','','  function menuExample(')+"""
  function sample(kind){decorationExample(kind,stage,done);}
  restart();
}"""
    # Keep the stars in this tab. A demo must not award or clear real stars.
    levels=part('levels.js','const missions','function openCollection(')
    levels=levels[:levels.index('    queueAward')] + levels[levels.index('    updateAlbum();'):]
    scripts='\n'.join([
        'const clips='+json.dumps(voices)+';let tapsOn=true;',
        part('app.js','const paths =','home.innerHTML ='),part('app.js','const playIdeas','const talkIdea'),
        part('app.js','const player =','function updateSound('),part('app.js','function stopAudio(','function picture('),
        part('app.js','function render(','const stickerNames'),part('app.js','function lineRow(','updateSound();'),
        part('talk.js','function replacementTapGuard','// Focus moves'),
        part('games.js','','function utterance('),part('study.js','let activeOrder','// Four sets'),
        part('forest-art.js','','function forestBackground('),part('piece-input.js'),part('bakery.js'),
        part('garden.js'),part('playground.js'),part('tutorial-lines.js'),tutorial,
        part('library.js','const playSets','// Each illustrated strip'),
        """const activities=playground.flat().filter(a=>a.id==='bloom'||a.id==='cake');
           const courses=[];
           function reward(){return '';}
           function updateAlbum(){}""",
        part('levels.js','','const activities'),part('levels.js','const stars','let temporaryStars'),levels,
        Path(__file__).with_suffix('.js').read_text()])
    index=(ROOT/'index.html').read_text()
    dialogs=''
    for name in ('change-level','tutorial'):
        start=index.index('<dialog id="'+name+'"')
        dialogs+=index[start:index.index('</dialog>',start)+9]
    doc=Path(__file__).with_name('post_sample.html').read_text()
    doc=doc[:doc.index('.trail {')]+doc[doc.index('@media(max-width:365px)'):doc.index('@media(max-height:475px)')]+doc[doc.index('</style>'):]
    doc=doc[:doc.index('function showHome(){')]+doc[doc.index("home.innerHTML=icon('home')"):]
    doc=doc.replace('소율이랑 · 알파벳 우체국','소율이랑 · 꽃밭과 케이크')
    doc=doc.replace('function popSound(){}','').replace('function updateSound(){','function updateSound(){tapsOn=soundOn;')
    doc=doc.replace('const filters={age:0},tutorialLines={};','const filters={age:1};')
    doc=doc.replace('@@CSS@@',styles).replace('@@DIALOG@@',dialogs)
    doc=re.sub(r'assets/([\w.-]+)',lambda m:embed(ASSETS/m[1]),doc)
    return doc.replace('@@SCRIPT@@',scripts).replace('@@OFL@@',(ASSETS/'OFL.txt').read_text())


if __name__=='__main__':
    out=Path(sys.argv[1])
    out.write_text(build())
    print(out.stat().st_size,'bytes')
