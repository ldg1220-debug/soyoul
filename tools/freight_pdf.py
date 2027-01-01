"""Print the six offline tickets and a matching practice set from the app's artwork."""
from pathlib import Path
from shutil import which
import sys

import fitz
from playwright.sync_api import sync_playwright

from freight_sample import build

STYLE="""
@page { size:A4 portrait; margin:0; }
:root {background:white;}
body::before,body::after {display:none;}
body { margin:0;min-height:0; padding:0; background:white; color:#183e53; }
.sheet { --line:#176e66; --pale:#e6f8f3; break-after:page; break-inside:avoid; padding:13mm 15mm 10mm;
  width:210mm; height:293mm; font-size:15pt; text-align:left; }
.sheet.t1 { --line:#2c669f; --pale:#e8f5ff; }
.sheet.t2 { --line:#67539c; --pale:#f1edff; }
.sheet .heading,.sheet footer,.sheet .sum,.sheet .lineup,.sheet .pair {display:flex;align-items:center;justify-content:space-between;}
.sheet .heading {color:var(--line);font-size:14pt;}
.heading img {width:10mm;vertical-align:middle;}
.sheet:last-child {break-after:auto;}
.sheet h1 {font-size:26pt;text-align:left;margin:4mm 0;}
.banner {display:block;width:180mm;height:32mm;background:var(--pale);border-radius:5mm;}
.banner .vehicle {transform:translate(186px,36px);}
.sheet article {border:2px solid var(--line);border-radius:6mm;margin:6mm 0 0;padding:5mm 6mm 4mm;}
.sheet .sum {justify-content:flex-start;gap:5mm;font-size:24pt; color:var(--line);}
.sheet .sum b {font-size:16pt;background:var(--pale);font-weight:400;padding:2mm 5mm;border-radius:6mm;}
.sheet i {display:inline-block;width:21mm;height:14mm;border:2px dashed var(--line);border-radius:4mm;vertical-align:middle;}
.sheet .instruction {margin:3mm 0 4mm;}
.lineup {gap:5mm;justify-content:center!important;}
.print-frame {display:grid;grid-template-columns:repeat(5,13.7mm);gap:1.2mm;
  border:1.5mm solid var(--line);padding:2mm;background:var(--pale);border-radius:4mm;}
.print-frame span {display:block;aspect-ratio:1;}
.print-frame>span {border:1px dashed var(--line);border-radius:2.4mm;background:white;}
.print-frame>span:has(.sticker) {border:1px solid var(--line);}
.print-frame .sticker {width:100%;}
.sheet .clue-text {color:var(--line);text-align:center;margin:3.5mm 0 0;font-size:14pt;}
.sheet footer {border-top:1px solid #9faeaf;margin:7mm 0 0;padding:4mm 0 0;color:#375969;font-size:13pt;}
.sheet .pair {margin:2mm 0;gap:5mm;background:var(--pale);padding:2.6mm 5mm;border-radius:4mm;}
.sheet .pair b {font-weight:400;color:var(--line);}
.sheet h2 {color:var(--line);font-size:19pt;margin:5mm 0 3mm;}
.sheet p {font-size:15pt;line-height:1.5;}
"""
SCENES="""()=>{
  const logo=document.querySelector('.brand img').src;
  const examples=[...tickets,[1,3,9],[4,-4,11],[4,6,22],[9,-5,12],[9,7,33],[16,-7,34]];
  const frame=(size,n,image)=>`<div class="print-frame">${rangeOf(size).map(i=>
    `<span>${i<n?studyImage(image):''}</span>`).join('')}</div>`;
  const line=(level,n,image)=>`<div class="lineup">${frame(level?10:5,n,image)}
    ${level===2?frame(10,n-10,image):''}</div>`;
  const total=([a,b])=>a+(b>0?' + ':' − ')+Math.abs(b);
  const task=([a,b,image],level)=>{
    const act=b>0?'빈자리에 동그라미를 '+b+'개 그려요.':'그림 '+(-b)+'개에 빗금을 그어요.';
    const clue=level===2?(b>0?'먼저 왼쪽 칸에 열 개를 모아 봐요.':'먼저 오른쪽 칸을 비워 봐요.'):
      (b>0?'그림과 동그라미를 함께 세어 봐요.':'빗금 없는 그림만 세어 봐요.');
    return `<article data-start="${a}"><div class="sum"><b>${b>0?'싣기':'내리기'}</b>
      ${total([a,b])} = <i></i></div>
      <div class="instruction">${vocabulary.flat()[image]} 그림이 ${a}개 있어요. ${act}</div>
      ${line(level,a,image)}<div class="clue-text">${clue}</div></article>`;
  };
  function sheet(i,title,body){
    return `<section class="sheet t${i%3}"><div class="heading"><span><img src="${logo}"> 소율이랑 · 그림 기차</span>
      ${i===6?'함께하는 어른께':i<3?'화면에서 본 문제':'새로운 문제'}</div>
      <h1>${title}</h1><svg class="banner" viewBox="0 0 360 64" preserveAspectRatio="xMidYMid slice">${railScene()}</svg>
      ${body}<footer>${i===6?'앱과 종이에서 같은 식을 다시 풀어도 좋아요.':'답은 쓰거나 말하거나 손가락으로 보여 줘도 좋아요.'}
      <span>${i+1} / 7</span></footer></section>`;
  }
  const sheets=rangeOf(6).map(i=>sheet(i,['다섯 자리 기차','열 자리 기차','열 개씩 두 칸'][i%3],
    examples.slice(2*i,2*i+2).map(q=>task(q,i%3)).join('')));
  sheets.push(sheet(6,'함께 짚고 다시 풀어요',`<h2>열 개씩 모아 보기</h2>
     <p>8 + 5에서는 먼저 두 개를 실어 열 개를 채워요. 남은 세 개는 오른쪽에 실어요.<br>13 − 5에서는 오른쪽 세 개를 먼저 내리고 왼쪽 두 개를 더 내려요.</p>
     <h2>숫자를 바꿔서 해 봐요</h2>${line(2,0,0)}
     <h2>함께 확인하는 답</h2>${rangeOf(6).map(i=>`<div class="pair"><b>${i+1}쪽</b>
       ${examples.slice(i*2,i*2+2).map(q=>`<span>${total(q)} = ${q[0]+q[1]}</span>`).join('')}</div>`).join('')}`));
  document.body.innerHTML=sheets.join('');
}"""


def export(out):
    with sync_playwright() as sw:
        browser=sw.chromium.launch(executable_path=which('chromium'))
        page=browser.new_page(offline=True)
        page.set_content(build(),timeout=45000)
        page.emulate_media(media='print')
        page.add_style_tag(content=STYLE)
        page.evaluate(SCENES)
        page.evaluate('document.fonts.ready')
        rows=page.locator('.sheet').evaluate_all("""items=>items.map(s=>({
          title:s.querySelector('h1').innerText,text:s.innerText,
          bottom:s.getBoundingClientRect().bottom-s.querySelector('footer').getBoundingClientRect().bottom,
          overflow:s.scrollWidth-s.clientWidth,
          counts:[...s.querySelectorAll('article')].map(a=>[Number(a.dataset.start),a.querySelectorAll('.sticker').length])
        }))""")
        print('Bottom margins in pixels', [round(r['bottom']) for r in rows])
        assert len(rows)==7 and all(r['bottom']>=34 and r['overflow']==0 for r in rows)
        counts=[pair for row in rows for pair in row['counts']]
        assert len(counts)==12 and all(a==b for a,b in counts)
        pdf=page.pdf(print_background=True,prefer_css_page_size=True,tagged=True)
        browser.close()
    with fitz.open(stream=pdf,filetype='pdf') as doc:
        assert len(doc)==len(rows),[s.get_text()[:35] for s in doc]
        doc.set_metadata(dict(title='소율이랑 · 그림 기차',subject='그림을 더하고 빼는 연습'))
        doc.set_toc([[1,('처음 · ' if i<3 else '다시 · ' if i<6 else '')+r['title'],i+1] for i,r in enumerate(rows)])
        data=doc.tobytes(garbage=3,deflate=True)
    with fitz.open(stream=data,filetype='pdf') as doc:
        for r,sheet in zip(rows,doc):
            assert abs(sheet.rect.width-595)<2 and abs(sheet.rect.height-842)<3
            text=''.join(sheet.get_text().split())
            for line in r['text'].splitlines():
                assert ''.join(line.split()) in text,(sheet.number,line)
    out.write_bytes(data)
    print('7 pages, 12 tasks, starting counts, Korean text and A4 page geometry passed')


if __name__=='__main__':
    export(Path(sys.argv[1]))
