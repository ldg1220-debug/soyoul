"""Build all three reef games with local audio and the shared sample controls."""
from pathlib import Path
import json
import re
import sys

from export import ASSETS, embed
from market_sample import part

MENU = """
function showHome(){
  setScreen(true);
  const names=['자두반','사과반','포도반'];
  const ideas=['조개 속 진주를 톡톡 눌러 복어의 왕관을 꾸며요.',
    '조개 속에 숨은 바다 친구들의 짝을 찾아요. 살짝 보기를 눌러도 좋아요.',
    '지도에 나온 모양을 차례로 눌러요. 노란 잠수함을 직접 끌어도 돼요.'];
  opened('','같이 놀고 싶은 그림을 골라요.');
  render(`<section class="trail bubbles-room"><h1 tabindex="-1">바다 놀이터</h1>
    <nav aria-label="바다 놀이 고르기">${reefGames.map((game,i)=>`<button data-sea="${i}">
      <span class="lagoon">${seaFloor(i,'sample-'+i)}${[oceanArt(3),oceanArt(10),reefSub()][i]}</span>
      <span>${game.title}<small>${names[i]}</small></span></button>`).join('')}</nav>
    <p>같이 놀고 싶은 그림을 골라요.</p></section>`);
  app.querySelectorAll('[data-sea]').forEach((trigger,age)=>{
    trigger.addEventListener('click',()=>{
      setScreen(false);
      opened(reefGames[age].title,ideas[age]);
    });
    bindReef(trigger,{age,level:age},{leaveRoom:showHome});
  });
}
"""
STYLE = """
.lagoon {position:relative;isolation:isolate;display:grid;place-items:center;height:clamp(88px,16svh,155px);
         border-radius:18px;overflow:hidden;}
.lagoon :is(.sea-animal,.reef-sub) {width:88%;height:90%;position:absolute;filter:drop-shadow(0 4px 2px #14266836);}
.trail h1 {margin:3svh auto 2svh;}
.trail nav {gap:10px;}
.trail p {margin:2svh auto;}
@media(min-width:545px){.trail nav {grid-template-columns:repeat(3,minmax(0,1fr));}}
@media(max-height:480px){.lagoon {height:26svh;} .trail h1 {margin:6px auto;} .trail p {margin:8px auto;}}
"""


def build():
    clips={f.stem:embed(f) for f in sorted((ASSETS/'voice').glob('*.mp3'))
           if f.stem.startswith(('reef-', 'sea-name-'))}
    scripts='\n'.join([
        'const clips='+json.dumps(clips)+';',
        part('levels.js','const levelNames','const voyage'),
        part('app.js','const paths =','home.innerHTML ='),
        part('app.js','function listen(', 'function picture('),
        part('app.js','function render(', 'const stickerNames'),
        part('app.js','function lineRow(', 'updateSound();'),
        part('games.js','function shuffled(', 'function utterance('),
        part('study.js','let activeOrder','// Four sets'),
        part('ocean-art.js'), part('ocean.js','','function bubblePlay('),
        part('piece-input.js'),part('playground.js','let popContext;'),part('reef.js')
    ])
    css='\n'.join([part('style.css').replace('url("assets/scenes.webp")','none'),
                   part('ocean.css'),part('reef.css')])
    doc=Path(__file__).with_name('picnic_sample.html').read_text()
    doc=doc[:doc.index('function showHome()')]+MENU+doc[doc.index("home.innerHTML=icon('home')"):]
    doc=doc.replace('숲속 소풍','바다 놀이터').replace('@@DIALOG@@','')
    doc=doc.replace('@@CSS@@',css).replace('</style>',STYLE+'</style>')
    doc=re.sub(r'assets/([\w.-]+)',lambda m:embed(ASSETS/m[1]),doc)
    return doc.replace('@@SCRIPT@@',scripts).replace('@@OFL@@',(ASSETS/'OFL.txt').read_text())


if __name__=='__main__':
    out=Path(sys.argv[1])
    out.write_text(build())
    print(out.stat().st_size,'bytes')
