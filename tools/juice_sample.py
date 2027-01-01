"""Make the shop usable without the full 25-book library or a server."""
from pathlib import Path
import json
import re
import sys

from export import ASSETS, ROOT, embed
from market_sample import part


def juice_voices():
    return {p.stem:embed(p) for p in sorted((ASSETS/'voice').glob('*.mp3'))
            if p.stem.startswith('juice') or p.stem in ('bakery-0','bakery-1','bakery-2','bakery-5')}


def build():
    voices=juice_voices()
    styles='\n'.join([part('style.css').replace('url("assets/scenes.webp")','none'),
                      part('pond.css','','/* The portal'),part('pond.css','.guide-head {','#order-settings {'),
                      part('guides.css','','.demo-boats {'),part('juice.css'),
                      '.juice-home h1{font-size:1.65rem}.juice-home{max-width:490px;margin:auto}'
                      '.juice-home .juice-entry{width:100%;font-size:1.28rem;margin:10px auto}'
                      '.juice-home .juice-cover{height:clamp(55px,11svh,83px)}'])
    tutorial=part('tutorial.js','','  function menuExample(')+"""
  function sample(){juiceDemo(stage,done);}
  restart();
}"""
    scripts='\n'.join([
        'const clips='+json.dumps(voices)+';let tapsOn=true;',
        part('app.js','const paths =','home.innerHTML ='),
        part('app.js','const player =','function updateSound('),part('app.js','function stopAudio(', 'function picture('),
        part('app.js','function render(', 'const stickerNames'),part('app.js','function interruptContact()', "window.addEventListener('pagehide',suspendActivity);"),
        "window.addEventListener('pagehide',suspendActivity);",
        next(s for s in part('study.js').splitlines() if s.startswith('const rangeOf =')),
        part('games.js','','function utterance('),part('playground.js','let popContext;'),
        part('forest-art.js','','function forestBackground('),part('bakery.js','','// The class chooses'),
        part('piece-input.js'),part('juice.js'),tutorial,"""
function showHome(){
  setScreen(true);
  opened('별빛 주스 가게','주스를 만들어 토리와 보리에게 건네 보세요.');
  const rooms=['little',0,1,2];
  render(`<section class="juice-home"><h1 tabindex="-1">별빛 주스 가게</h1>
    ${rooms.map(juiceEntry).join('')}</section>`);
  app.querySelectorAll('.juice-entry').forEach((b,i)=>b.onclick=()=>{
    filters.age=rooms[i];openJuice(rooms[i]);
  });
}"""])
    index=(ROOT/'index.html').read_text()
    start=index.index('<dialog id="tutorial"')
    dialog=index[start:index.index('</dialog>',start)+9]
    doc=Path(__file__).with_name('post_sample.html').read_text()
    doc=doc[:doc.index('.trail {')]+doc[doc.index('@media(max-width:365px)'):doc.index('@media(max-height:475px)')]+doc[doc.index('</style>'):]
    doc=doc[:doc.index('function showHome(){')]+doc[doc.index("home.innerHTML=icon('home')"):]
    doc=doc.replace('소율이랑 · 알파벳 우체국','소율이랑 · 별빛 주스 가게')
    doc=doc.replace('function popSound(){}','').replace('function updateSound(){','function updateSound(){tapsOn=soundOn;')
    doc=doc.replace('@@CSS@@',styles).replace('@@DIALOG@@',dialog)
    doc=re.sub(r'assets/([\w.-]+)',lambda m:embed(ASSETS/m[1]),doc)
    return doc.replace('@@SCRIPT@@',scripts).replace('@@OFL@@',(ASSETS/'OFL.txt').read_text())


if __name__=='__main__':
    out=Path(sys.argv[1])
    out.write_text(build())
    print(out.stat().st_size,'bytes')
