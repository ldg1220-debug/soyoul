// Render the same word outlines and source illustrations as the app, without
// reusing a child's writing, sticker collection or custom classroom names.
() => {
  document.body.className='';
  const pages=[];
  const topics=['동물과 먹거리','우리 주변과 교실','자연과 탐험','영어 낱말'];
  for(let i=0;i<4;i++){
    const rows=writingBank(i,i===3?'en':'ko');
    for(let start=0;start<rows.length;start+=3)
      pages.push({group:i,rows:rows.slice(start,start+3)});
  }
  const cell=(letter,en,trace)=>{
    const paths=letterPlan(letter).flatMap(p=>p.paths);
    const d=paths[0].match(/^M([\d.]+) ([\d.]+)/);
    return `<svg viewBox="0 0 240 240" fill="none" aria-hidden="true">
      <path stroke="#b6c7cd" stroke-width="1.6" stroke-dasharray="6 5"
        d="${en?'M0 42H240M0 86H240M0 177H240M0 208H240':'M120 0V240M0 120H240'}"/>
      ${trace?`<g stroke="#acbdbd" stroke-width="${en?11:8}" stroke-linejoin="round" stroke-linecap="round">
        ${paths.map(d=>`<path d="${d}"/>`).join('')}</g>
        <circle cx="${d[1]}" cy="${d[2]}" r="8" fill="#1d7767"/>`:''}
    </svg>`;
  };
  const header=topic=>`<div class="banner"><span>소율이랑</span><span>${topic}</span></div>`;
  const footer=n=>`<footer>${n===1?'골라서 한 장씩 인쇄해요.':'<a href="#page1">목차로 돌아가기</a>'}
    <span>${n} / ${pages.length+1}</span></footer>`;
  const cover=`<section class="sheet" id="page1">${header('한글과 영어')}
    <h1>그림 낱말 쓰기</h1><p>먼저 그림의 이름을 말하거나 가리켜요. 연습하고 싶은 낱말을 눌러 보세요.</p>
    <div class="topics">${topics.map((topic,i)=>`<div class="topic"><h2>${topic}</h2>
      ${pages.map(({group,rows},n)=>group===i?`<a href="#page${n+2}"><span>${rows.map(row=>row.word).join(' · ')}</span><b>${n+2}쪽</b></a>`:'').join('')}</div>`).join('')}
    </div>${footer(1)}</section>`;
  document.body.innerHTML=cover+pages.map(({group,rows},index)=>`<section class="sheet" id="page${index+2}">
    ${header(topics[group])}<h1>그림 낱말 쓰기</h1>
    <p>초록 점에서 시작해 연한 선을 따라 써요. 아래 빈칸에도 써 볼까요?</p>
    ${rows.map(({image,word,meaning})=>`<article>
      <div class="sample">${studyImage(image)}<h2>${word}</h2>${meaning?`<small>${meaning}</small>`:''}</div>
      <div class="paper">${[true,false].map(trace=>`<div class="practice-line">${[...word].map(letter=>cell(letter,!!meaning,trace)).join('')}</div>`).join('')}</div>
    </article>`).join('')}
    ${rows.length===2?`<aside>좋아하는 낱말을 그림으로 그려 봐요.</aside>`:''}
    ${footer(index+2)}</section>`).join('');
  return pages.map(p=>p.rows.map(r=>r.word));
}
