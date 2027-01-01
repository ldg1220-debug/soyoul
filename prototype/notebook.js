// The word bank reuses the pictures and recordings from the questions.
const notebookLines={
  'paper-stars':'노란 별을 하나씩 눌러요. 다음 별 버튼을 눌러도 돼요.',
  'paper-more':'다음 별을 찾아볼까요?',
  'paper-joined':'별을 이었어요! 종이에서도 해 볼까요?',
  'paper-point':'별 한 개를 지웠어요.',
  'paper-again':'별 한 개를 되살렸어요.',
  'paper-start':'그림을 보고 한 글자씩 써 봐요.',
  'paper-next':'다 썼어요. 다음 글자를 눌러 봐요.',
  'paper-done':'낱말을 완성했어요!',
  'paper-resume':'초록 화살표부터 이어서 써요.',
  'paper-hint':'화살표가 가는 길을 살펴봐요.',
  'paper-undo':'마지막 선을 지웠어요.',
  'paper-redo':'지운 선을 다시 그렸어요.',
  'paper-look':'초록 화살표를 눌러 한 획을 그려요.',
  'paper-try':'이제 이 획을 직접 따라 써 볼까요?',
  'paper-pen':'펜으로만 써요. 손가락으로 쓰려면 펜만을 꺼 주세요.',
};

// Fit only the absolute commands used by the Hangul models. An arc's radii
// scale with its box, but its flags, rotation and direction stay unchanged.
function fitJamo(letter,left,top,right,bottom) {
  const [x0,y0,x1,y1]=jamoBounds[letter];
  const sx=(right-left)/(x1-x0), sy=(bottom-top)/(y1-y0);
  const x=v=>left+(v-x0)*sx, y=v=>top+(v-y0)*sy;
  return sketchPaths[letter].map(d=>d.replace(/([MLHVQA])([\d. ]+)/g,(_,type,values)=>{
    const a=values.trim().split(' ').map(Number);
    if(type==='A') {
      a[0]*=sx; a[1]*=sy;
      a[5]=x(a[5]); a[6]=y(a[6]);
    } else if(type==='V') a[0]=y(a[0]);
    else for(let i=0;i<a.length;i++)a[i]=(i%2?y:x)(a[i]);
    return type+a.map(n=>Number(n.toFixed(3))).join(' ');
  }));
}
const jamoBounds={
  ㄱ:[58,62,181,182], ㄴ:[58,62,181,182], ㄷ:[58,62,181,182], ㄹ:[58,51,181,187],
  ㅁ:[57,57,183,183], ㅂ:[57,50,183,185], ㅅ:[46,51,194,183], ㅇ:[50,50,190,190],
  ㅈ:[46,61,194,184], ㅊ:[46,39,194,191], ㅋ:[58,56,181,184], ㅌ:[55,54,185,186],
  ㅍ:[45,55,195,185], ㅎ:[49,39,191,196],
  ㅏ:[95,36,168,204], ㅑ:[95,36,168,204], ㅓ:[72,36,145,204], ㅕ:[72,36,145,204],
  ㅗ:[36,74,204,145], ㅛ:[36,74,204,145], ㅜ:[36,95,204,166], ㅠ:[36,95,204,166],
  ㅡ:[36,119,204,121], ㅣ:[119,36,121,204],
};
for(const [twin,single] of Object.entries({ㄲ:'ㄱ',ㄸ:'ㄷ',ㅃ:'ㅂ',ㅆ:'ㅅ',ㅉ:'ㅈ'})) {
  sketchPaths[twin]=[...fitJamo(single,30,54,106,186),...fitJamo(single,134,54,210,186)];
  jamoBounds[twin]=[30,54,210,186];
}
for(const [pair,single] of Object.entries({ㅐ:'ㅏ',ㅒ:'ㅑ',ㅔ:'ㅓ',ㅖ:'ㅕ'})) {
  const right=single==='ㅏ'||single==='ㅑ';
  sketchPaths[pair]=[...fitJamo(single,66,42,right?137:124,198),'M174 35V205'];
  jamoBounds[pair]=[66,35,174,205];
}
const splitVowels={ㅘ:'ㅗㅏ',ㅙ:'ㅗㅐ',ㅚ:'ㅗㅣ',ㅝ:'ㅜㅓ',ㅞ:'ㅜㅔ',ㅟ:'ㅜㅣ',ㅢ:'ㅡㅣ'};
for(const [pair,[a,b]] of Object.entries(splitVowels)) {
  sketchPaths[pair]=[...fitJamo(a,26,79,129,161),...fitJamo(b,153,35,213,205)];
}
// Keep the familiar ㄱ, ㄴ, ㄷ sequence before introducing the extra shapes.
const basicJamo=sketchGroups.letters[1];
sketchGroups.letters[1]=[...basicJamo,...[...consonants,...vowels].filter(c=>!basicJamo.includes(c))];

// A horizontal vowel sits below the initial, a vertical one to its right.
// Reserve a separate strip below both for the final consonant, when present.
function wordSyllable(letter) {
  const [initial,vowel,final]=decompose(letter);
  const low=final?132:207;
  const parts=[];
  const add=(key,paths)=>parts.push({key,paths});
  if(splitVowels[vowel]) {
    const [lower,side]=splitVowels[vowel],edge='ㅐㅔ'.includes(side)?127:143;
    add(initial,fitJamo(initial,47,33,edge-9,final?73:106));
    add(vowel,[...fitJamo(lower,30,final?94:130,edge,low-5),
      ...fitJamo(side,edge+22,25,214,low)]);
  } else if ('ㅗㅛㅜㅠㅡ'.includes(vowel)) {
    const end=final?76:119;
    add(initial,fitJamo(initial,61,30,179,end));
    add(vowel,fitJamo(vowel,33,end+18,207,low-4));
  } else {
    const side='ㅓㅕㅔㅖ'.includes(vowel);
    const edge=side?115:'ㅣ'.includes(vowel)?142:130;
    add(initial,fitJamo(initial,34,final?39:56,edge,low-(final?10:25)));
    add(vowel,fitJamo(vowel,edge+20,27,211,low));
  }
  if(final)add(final,fitJamo(final,56,154,182,212));
  return parts;
}

const wordSheets=new Map();
function writingBank(age,lang) {
  if(lang==='en')return alphabet.map(([,name,word,meaning],index)=>({
    word,meaning,image:36+index,sound:'english-'+index
  }));
  return pictureWords[age];
}
function letterPlan(id) {
  if(romanStrokes[id])return [{key:id,paths:romanStrokes[id]}];
  if(!wordSheets.has(id))wordSheets.set(id,wordSyllable(id));
  return wordSheets.get(id);
}
function firstNotebookWord(age,lang){
  return writingBank(age,lang)[lang==='en'?[2,12,23][age]:[6,4,9][age]];
}
function notebookEntry(age,support) {
  if(age==='little' || !['both','hangul','english'].includes(support)) return '';
  const english=support==='english';
  const sample=firstNotebookWord(age,english?'en':'ko');
  return `<button class="notebook-entry" data-lang="${english?'en':'ko'}">
    ${studyImage(sample.image)}<span>그림 낱말 쓰기<small>${sample.word} · 한 글자씩 따라 써요</small></span>
    ${icon('next')}</button>`;
}
function openNotebook(age,lang,word,trigger) {
  const back=trigger?writingReturn(trigger):null;
  openSketch(age,lang,back,word,true);
}

function spellingCard(entry,offset,completed) {
  return `<div class="spelling-card">
    <div class="spelling-title">${studyImage(entry.image)}
      <span>${entry.word}${entry.meaning?`<small>${entry.meaning}</small>`:''}</span>
      ${listen(entry.sound,entry.word)}</div>
    <div class="spelling-steps" role="group" aria-label="쓸 글자 고르기">
      ${[...entry.word].map((c,i)=>`<button type="button" aria-pressed="${i===offset}"
        class="${completed(i)?'written':''}" aria-label="${i+1}번째 ${c}${completed(i)?' 완성':''}">${c}</button>`).join('')}
    </div>
  </div>`;
}

// A demonstration borrows only the model and its current position. It never
// dispatches a pointer event to the real paper or changes the child's work.
function demoStroke({id,strokes,sheet,width},after) {
  const n=sheet.complete?0:sheet.marks.length;
  const progress=sheet.complete?0:sheet.progress;
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',strokes[n]);
  const {points,size}=measureStroke(path);
  const start=points[progress],dir=points[Math.min(progress+4,points.length-1)];
  return `<svg class="demo-stroke" viewBox="0 0 240 240" aria-hidden="true" fill="none"
    stroke-linecap="round" stroke-linejoin="round" data-step="${n}">
    ${strokes.map((d,i)=>`<path stroke="${i<n?sheet.marks[i].c:'#d7e3df'}" stroke-width="${width}" d="${d}"/>`).join('')}
    <path stroke="#147c68" stroke-width="4" stroke-dasharray="3 6" d="${strokes[n]}"/>
    <path class="${after?'show-trail':''}" stroke="${after?'#d67823':'#147c68'}" stroke-width="${width}" d="${strokes[n]}"
      style="--length:${size+1};--start:${size*progress/(points.length-1)}"
      ${after?'':`stroke-dasharray="${size*progress/(points.length-1)} ${size+1}"`}/>
    ${after?'':`<g transform="${penPosition(start,dir)}"><circle r="16" fill="#086756" stroke="white" stroke-width="2"/>
       <path d="M-7 0H7M1-6L7 0 1 6" stroke="white" stroke-width="3"/></g>`}</svg>
    <span>${sketchLabel(id)} · ${n+1} / ${strokes.length} 획</span>`;
}

// Play the finished paths in writing order. Use the selected colors, never
// store coordinates, and keep the whole word together even on a narrow phone.
function showWordCard(entry,width,pages) {
  stopAudio();
  const panel=document.createElement('dialog');
  panel.className='word-card';
  panel.setAttribute('aria-labelledby','my-word-title');
  const letters=pages.length;
  const count=pages.reduce((n,marks)=>n+marks.length,0);
  let n=0;
  const drawing=pages.map((marks,i)=>`<g transform="translate(${240*i} 0)">
    ${marks.map(({d,c})=>`<path d="${d}" stroke="${c}" pathLength="1" style="--order:${n++}"/>`).join('')}
    </g>`).join('');
  panel.innerHTML=`<div class="guide-head"><h2 id="my-word-title">내가 쓴 낱말</h2>
      <button class="pill close-word" autofocus>닫기</button></div>
    <div class="finished-page">
      <div class="word-art">${icon('star')}${studyImage(entry.image)}${icon('star')}</div>
      <svg class="finished-ink" viewBox="0 0 ${240*letters} 240" fill="none" role="img"
        aria-label="${entry.word}" stroke-width="${width+2}" stroke-linecap="round" stroke-linejoin="round"
        style="--speed:${Math.min(430,3600/count)}ms;max-width:${letters*105}px">${drawing}</svg>
      <div>${entry.word} ${entry.meaning||''}</div>
    </div>
    <div class="word-card-tools">
      <button class="pill play-word">${icon('replay')}획 다시 보기</button>
      <button class="pill read" data-label="낱말 듣기" data-listen="낱말 듣기">${icon('sound')}낱말 듣기</button>
    </div>`;
  app.append(panel);
  const art=panel.querySelector('.finished-ink');
  const hear=panel.querySelector('.read');
  hear.onclick=()=>speak([entry.sound],hear);
  panel.querySelector('.play-word').onclick=()=>{
    art.classList.remove('redraw');
    art.getBoundingClientRect();
    art.classList.add('redraw');
  };
  const leave=()=>{
    stopAudio();
    panel.close();
    panel.remove();
  };
  panel.oncancel=e=>{e.preventDefault();leave();};
  panel.querySelector('.close-word').onclick=leave;
  panel.showModal();
}
