"""Print each stroke separately using the app's actual path and star locations."""
from pathlib import Path
from shutil import which
import sys

import fitz
from playwright.sync_api import sync_playwright
from stroke_sample import build


STYLE="""
@page {size:A4; margin:0;}
:root,body {background:white; color:#23423e; margin:0; padding:0; print-color-adjust:exact;}
body::before,body::after {display:none;}
.sheet {
  width:210mm; height:296mm; padding:12mm 15mm; margin:auto; break-after:page;
  display:flex; flex-direction:column; gap:4mm; text-align:left;
}
.sheet:last-child {break-after:auto;}
.sheet h1,.sheet h2,.sheet p {margin:0; padding:0; text-align:left; line-height:1.18; font-weight:400;}
.sheet h1 {font-size:27pt;color:#0c5d51;}
.sheet h2 {color:#125d52;font-size:17pt;}
.sheet p {font-size:15pt; margin-top:2mm;}
.sheet .top, .sheet footer,.intro,.cards {display:flex; justify-content:space-between; align-items:center;}
.sheet .top,.sheet footer {font-size:12pt; color:#38655c;}
.sheet .top strong {color:#71451a; font-weight:400; background:#fff3c8;border-radius:8mm;padding:1.3mm 4mm;}
.sheet footer {border-top:1px solid #a1bfb6; padding-top:3mm; margin-top:auto;}
.intro {border-radius:5mm; padding:3mm 7mm;background:#edf9f4;}
.intro :is(.sticker,.abc-picture) {display:block; width:29mm; height:29mm;}
.numbers {display:flex;gap:1mm;flex-wrap:wrap;max-width:49mm;justify-content:center;}
.numbers .sticker {width:10mm;height:10mm;}
.numbers:has(:nth-child(2):last-child) .sticker,.numbers:has(:only-child) .sticker {width:21mm;height:21mm;}
.sheet .cards {justify-content:center;gap:3mm;}
.sheet .cards>div {text-align:center;font-size:14pt;color:#6e4816;}
.sheet .cards svg {display:block;width:56mm;height:56mm;border:1px solid #8eb6ae;border-radius:4mm;margin-top:2mm;}
.sheet .cards>div:only-child svg,.sheet .cards>div:nth-last-child(2):first-child svg,
.sheet .cards>div:nth-child(2):last-child svg {width:65mm;height:65mm;}
.sheet .cards.large {gap:6mm;}
.sheet .cards.large svg {width:85mm!important; height:85mm!important;border-style:dashed;}
.sheet .talk {background:#fff6db; border-radius:4mm; padding:3mm 5mm; font-size:14pt;}
"""
PAGES=r"""()=>{
  const rows=[
    ['hill','무지개 언덕',33,'무지개처럼 위로 올라갔다가 내려와요.','무지개에 어떤 색을 더하고 싶은지 골라 봐요.'],
    ['water','고래와 물결',2,'고래가 헤엄치는 길을 따라가요.','손으로 파도를 만들어 볼까요? 보고 싶은 사람에게 보여 줘요.'],
    ['zig','토끼의 뜀뛰기',23,'토끼처럼 깡충깡충! 위아래로 움직여요.','내가 그린 길 위로 손가락 두 개를 토끼처럼 움직여 봐요.'],
    ['ㄱ','고래의 ㄱ',2,'오른쪽으로 가다가 아래로 꺾어요.','고래와 같은 ㄱ으로 시작하는 동물을 찾아볼까요?'],
    ['ㄴ','나비의 ㄴ',6,'아래로 내려왔다가 오른쪽으로 가요.','손으로 나비가 날아가는 모습을 만들어 봐요.'],
    ['가','가방의 가',12,'먼저 ㄱ을 쓰고 옆에 ㅏ를 써요.','가방에 넣고 싶은 물건을 말하거나 그려 봐요.'],
    ['나','나비의 나',6,'먼저 ㄴ을 쓰고 옆에 ㅏ를 써요.','나비가 쉬고 싶은 꽃을 한 송이 그려 줘요.'],
    ['A','Apple의 A',36,'위에서 왼쪽 아래로, 다시 위에서 오른쪽 아래로 가요.','가운데 가로선을 짚어 봐요. 작은 다리처럼 보이나요?'],
    ['a','apple의 a',36,'둥글게 돌고 오른쪽에 짧은 선을 내려 그어요.','큰 A와 작은 a의 다른 점을 찾아서 짚어 봐요.'],
    ['1','별 하나와 숫자 1',null,'위에서 아래로 곧게 내려와요.','손가락 한 개를 펴거나 별 하나를 가리켜 봐요.'],
    ['2','별 둘과 숫자 2',null,'둥글게 돌고 비스듬히 내려가서 오른쪽으로 가요.','별을 하나씩 짚어 봐요. 둘 중 한 개를 가리면 몇 개가 보일까요?'],
    ['7','별 일곱과 숫자 7',null,'오른쪽으로 간 다음 비스듬히 내려와요.','위에 있는 별 네 개와 아래 세 개를 함께 세어 봐요.']
  ];
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  let points=0,strokes=0;
  function cell(id,active){
    const lines=sketchPaths[id];
    let marks='';
    if(active>=0){
      strokes++;
      path.setAttribute('d',lines[active]);
      const track=measureStroke(path);
      let pos=0,prev;
      for(const [i,n] of writingStops(track).entries()){
        const {x,y}=writingStar(track,pos);
        if(prev && Math.hypot(prev.x-x,prev.y-y)<35)throw Error('overlap '+id);
        marks+=`<g class="printed-stop" transform="translate(${x} ${y})">
          <path d="M0 -18 5 -7 18 -5 9 4 11 16 0 11 -11 16 -9 4 -18 -5 -5 -7Z"
            stroke="#655120" stroke-linejoin="round" stroke-width="1.6" fill="#ffe478"/>
          <text x="0" y="6" text-anchor="middle" fill="#2e382d" font-size="18">${i+1}</text></g>`;
        prev={x,y};pos=n;points++;
      }
    }
    return `<svg viewBox="0 0 240 240" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="${/^[aA]$/.test(id)?'M7 42H233M7 86H233M7 177H233M7 208H233':'M120 7V233M7 120H233'}"
        stroke="#c5d3d0" stroke-width="1.3" stroke-dasharray="4 6"/>
      ${active===-2?'':lines.map((d,i)=>`<path d="${d}" stroke="${i===active?'#176559':i<active?'#84a49a':active<0?'#bed0ca':'#dce6e0'}"
        stroke-width="${i===active?5:10}" ${i===active?'stroke-dasharray="4 7"':''}/>`).join('')}
      ${marks}</svg>`;
  }
  document.body.className='';
  document.body.innerHTML=rows.map(([id,title,img,prompt,talk],i)=>`<section class="sheet">
    <div class="top"><span>소율이랑　·　별 콕콕</span><strong>${['선 그리기','한글','알파벳','숫자'][i<3?0:i<7?1:i<9?2:3]}</strong></div>
    <div class="intro"><div><h1>${title}</h1><p>${prompt}</p></div>
      ${img===null?`<div class="numbers">${studyImage(7).repeat(+id)}</div>`:studyImage(img)}</div>
    <h2>손가락으로 1번 별부터 차례로 짚어요.</h2>
    <div class="cards">${sketchPaths[id].map((_,k)=>`<div>${k+1}번째 획${cell(id,k)}</div>`).join('')}</div>
    <h2>연한 선을 따라 그리거나 빈칸에 그려 봐요.</h2>
    <div class="cards large"><div>따라 그려요${cell(id,-1)}</div><div>내가 그려요${cell(id,-2)}</div></div>
    <div class="talk">${talk}</div>
    <footer><span>손을 잠깐 쉬어도 좋아요.</span><span>${i+1} / ${rows.length}</span></footer></section>`).join('');
  return {titles:rows.map(row=>row[1]),strokes,points};
}"""


def export_stars(out):
    with sync_playwright() as sw:
        b=sw.chromium.launch(executable_path=which('chromium'))
        p=b.new_page(offline=True)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.emulate_media(media='print')
        p.set_content(build(),timeout=60000)
        p.add_style_tag(content=STYLE)
        data=p.evaluate(PAGES)
        p.evaluate('document.fonts.ready')
        p.wait_for_load_state('networkidle')
        assert not errors,errors
        assert p.locator('.printed-stop').count()==data['points']
        assert p.locator('.cards svg').count()==data['strokes']+24
        assert p.locator('.intro [role=img]').count()==19
        for count,box in zip([1,2,7],p.locator('.numbers').all()):
            assert box.locator('[role=img]').count()==count
        # SVG numbers have a centred text anchor. Check their painted bounds
        # against the paper, since scrollWidth starts at the middle of a number.
        assert p.locator('.printed-stop').evaluate_all("""spots=>spots.every(el=>{
          const box=el.getBoundingClientRect(),paper=el.ownerSVGElement.getBoundingClientRect();
          return box.left>paper.left && box.right<paper.right && box.top>paper.top && box.bottom<paper.bottom;
        })""")
        gaps=p.locator('.sheet').evaluate_all("""s=>s.map(el=>[
          el.getBoundingClientRect().bottom-el.querySelector('footer').getBoundingClientRect().bottom,
          [...el.querySelectorAll('*')].filter(k=>!k.ownerSVGElement && k.clientWidth && k.scrollWidth>k.clientWidth+1).length])""")
        assert all(g>32 and n==0 for g,n in gaps),gaps
        pdf=p.pdf(print_background=True,prefer_css_page_size=True,tagged=True)
        b.close()
    with fitz.open(stream=pdf,filetype='pdf') as doc:
        assert len(doc)==12
        for page,title in zip(doc,data['titles']):
            assert abs(page.rect.width-595)<2 and abs(page.rect.height-842)<2
            assert ''.join(title.split()) in ''.join(page.get_text().split()),title
    out.write_bytes(pdf)
    print('12 pages,',data['strokes'],'strokes,',data['points'],'numbered stars, 24 practice cells, pictures, text and A4 margins passed')


if __name__=='__main__':
    export_stars(Path(sys.argv[1]))
