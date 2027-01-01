// The paper has its own coordinate system, independent of screen pixels.
// One path represents one continuous pen stroke, in writing order.
const sketchPaths = {
  line:['M43 120H197'],
  hill:['M38 160Q120 -30 202 160'],
  water:['M34 120C86 10 150 230 206 120'],
  zig:['M36 169L78 71L120 169L162 71L204 169'],
  ring:['M120 47A73 73 0 1 0 120.1 47'],
  heart:['M120 198C88 170 39 132 39 94C39 43 95 32 120 76C145 32 201 43 201 94C201 132 151 170 120 198'],
  ㄱ:['M58 62H181V182'],
  ㄴ:['M58 62V182H181'],
  ㄷ:['M58 62H181','M58 62V182H181'],
  ㄹ:['M58 51H181V117','M58 117H181','M58 117V187H181'],
  ㅁ:['M57 57V183','M57 57H183V183','M57 183H183'],
  ㅂ:['M57 50V185','M183 50V185','M57 115H183','M57 185H183'],
  ㅅ:['M125 51Q121 132 46 183','M116 98Q137 147 194 183'],
  ㅇ:['M120 50A70 70 0 1 0 120.1 50'],
  ㅈ:['M51 61H176Q141 136 46 184','M137 116Q156 149 194 184'],
  ㅊ:['M93 39H147','M52 78H176Q144 148 46 191','M137 128Q156 162 194 191'],
  ㅋ:['M58 56H181V184','M58 116H181'],
  ㅌ:['M55 54H185','M55 117H185','M55 54V186H185'],
  ㅍ:['M45 55H195','M83 55V185','M157 55V185','M45 185H195'],
  ㅎ:['M90 39H150','M49 78H191','M120 110A48 43 0 1 0 120.1 110'],
  ㅏ:['M95 36V204','M95 119H168'],
  ㅑ:['M95 36V204','M95 84H168','M95 155H168'],
  ㅓ:['M72 119H145','M145 36V204'],
  ㅕ:['M72 84H145','M72 155H145','M145 36V204'],
  ㅗ:['M120 74V145','M36 145H204'],
  ㅛ:['M85 74V145','M155 74V145','M36 145H204'],
  ㅜ:['M36 95H204','M120 95V166'],
  ㅠ:['M36 95H204','M85 95V166','M155 95V166'],
  ㅡ:['M36 120H204'], ㅣ:['M120 36V204'],
  0:['M120 41C48 41 48 199 120 199C192 199 192 41 120 41'],
  1:['M120 41V199'],
  2:['M68 86C68 21 181 28 169 93C162 124 106 158 64 193H178'],
  3:['M73 60C137 2 225 99 114 116C224 125 155 236 65 181'],
  4:['M135 44L53 151H190','M153 90V198'],
  5:['M81 46L73 115C142 68 194 125 159 177Q120 219 66 183','M81 46H166'],
  6:['M154 41C93 62 50 145 81 181C110 216 173 193 171 151C169 98 98 91 72 139'],
  7:['M61 47H178L96 198'],
  8:['M120 114C38 71 104 19 151 51C194 80 143 102 120 114C37 153 66 198 120 198C173 198 205 153 120 114'],
  9:['M166 89C166 25 66 26 68 92C70 154 166 148 166 89','M166 89Q160 163 100 199'],
};
const sketchGroups = {
  free:['자유',[]],
  lines:['선',['line','hill','water','zig','ring','heart']],
  letters:['한글',[...'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ']],
  digits:['숫자',[...'1234567890']],
};
const crayons = [
  ['초록','#08796c'],['분홍','#d43a64'],['주황','#f28123'],['파랑','#285bbe'],['보라','#884cb7'],['밤색','#633f33'],
];
function sketchKey(id) {
  if (romanStrokes[id]) return 'alphabet-'+(id.toUpperCase().charCodeAt(0)-65);
  if (practiceSyllables.includes(id)) return 'write-'+practiceSyllables.indexOf(id);
  const letter = (consonants+vowels).indexOf(id);
  if (letter>=0) return 'letter-'+letter;
  return /^\d$/.test(id)?'num-'+id:'draw-'+id;
}
function sketchLabel(id) {
  return shoreLines['draw-'+id] || id;
}

// Work in small steps along the curve. Limiting the search to the next
// section keeps a closed shape or crossing from jumping to its endpoint.
function measureStroke(path) {
  const size = path.getTotalLength();
  const steps = Math.ceil(size/3);
  const points = Array.from({length:steps+1},(_,n)=>path.getPointAtLength(size*n/steps));
  // A tolerance wide enough for fingers can cover both arms of a small
  // ㄱ. Find sharp turns in the sampled path, even between two samples.
  // Smooth curves, short marks and straight strokes need no extra gate.
  const turns=[];
  for(let i=2;i<=steps-2;i++){
    const a=points[i-2],b=points[i],c=points[i+2];
    const cosine=((b.x-a.x)*(c.x-b.x)+(b.y-a.y)*(c.y-b.y))/
      (Math.hypot(b.x-a.x,b.y-a.y)*Math.hypot(c.x-b.x,c.y-b.y));
    if(cosine<.5){
      const prev=turns.at(-1);
      if(!prev || i-prev.i>2)turns.push({i,cosine});
      else if(prev.cosine>cosine)Object.assign(prev,{i,cosine});
    }
  }
  turns.forEach((turn,n)=>{
    const incoming=turn.i-(turns[n-1]?.i??0),outgoing=(turns[n+1]?.i??steps)-turn.i;
    // A small ㄹ above a vowel may be only 20 units high. The ending
    // segment must extend past the area counted as touching its corner.
    turn.radius=Math.min(incoming,outgoing)*size/steps*.65;
  });
  return {
    size, points, turns,
    nearEnd(index,p,radius) {
      // Only shorten the very last part of a traced stroke. A nearby end
      // on a loop or beyond a short corner must not skip the remaining path.
      const step=size/steps;
      const lastTurn=turns.at(-1)?.i??0;
      const reach=Math.min(radius,size*.2,(steps-lastTurn)*step*.3);
      const end=points[steps];
      return index>lastTurn && (steps-index)*step<=reach+step/2 &&
        Math.hypot(end.x-p.x,end.y-p.y)<=reach;
    },
    advance(index,p,tolerance) {
      const here=points[index];
      let best=index, distance=Math.min(tolerance,Math.hypot(here.x-p.x,here.y-p.y));
      for (let i=index+1;i<=Math.min(steps,index+17);i++) {
        const d=Math.hypot(points[i].x-p.x,points[i].y-p.y);
        if (d<distance) {best=i;distance=d;}
      }
      for(const {i,radius} of turns){
        if(i<=index || i>best)continue;
        const corner=points[i];
        if(Math.hypot(corner.x-p.x,corner.y-p.y)>Math.min(tolerance*.65,radius))return i-1;
      }
      return best;
    }
  };
}
function penPosition(p,q) {
  return `translate(${p.x} ${p.y}) rotate(${Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI})`;
}
function sketchPaper(roman,width) {
  return `<svg class="sketch-sheet" viewBox="0 0 240 240" aria-hidden="true" fill="none"
    stroke-linecap="round" stroke-linejoin="round">
    <path d="${roman?'M9 42H231M9 86H231M9 177H231M9 208H231':'M12 120H228M120 12V228'}"
      stroke="#d5e2dc" stroke-width="1" stroke-dasharray="4 5"/>
    <g class="trace-model" stroke="#e1e7e4" stroke-width="17"></g>
    <g class="ink" stroke-width="${width}"></g>
    <path class="guide-stroke" stroke-width="4" stroke-dasharray="3 7"/>
    <path class="partial" stroke-width="${width}" />
    <circle class="stroke-end" r="6" stroke="#086756" stroke-width="3" fill="white" visibility="hidden"/>
    <path class="show-stroke" stroke="#ed9c28" stroke-width="${width*.86}"/>
    <g class="stroke-arrows"></g>\n    <g class="pen-head"><circle r="13" fill="#086756" stroke="white" stroke-width="2"/>
      <path d="M-5 0H5M1 -5L6 0L1 5" stroke="#fff" stroke-width="2.8"/></g>
  </svg>`;
}

function firstSketchIndex(age,tab){
  return tab==='lines' && age!=='little'?[0,2,5][age]:0;
}

function openSketch(age,initial,back,first,notebook=false) {
  setScreen(false);
  const title=notebook?'그림 낱말 쓰기':shoreLines['draw-title'];
  opened(title,notebook?'방금 쓴 낱말을 집에서 찾아보고 손가락으로 공중에 한 글자씩 써 보세요.':
    '손바닥에 손가락으로 물결이나 글자 하나를 그려 주세요. 번갈아 따라 그려 보세요.');
  const little=age==='little';
  const sections=notebook?['ko','en']:little?['free','lines']:['free','lines','letters','syllables','roman','digits'];
  let tab=sections.includes(initial)?initial:sections[0];
  const tabs=notebook?{ko:['한글',writingBank(age,'ko')],en:['영어',writingBank(age,'en')]}:sketchGroups;
  const offsets={lines:firstSketchIndex(age,'lines'),letters:0,digits:0,syllables:0,roman:0,ko:[6,4,9][age],en:[2,12,23][age]};
  const keysFor=()=>notebook?tabs[tab][1].map(row=>row.word):tabs[tab][1];
  if(first)offsets[tab]=Math.max(0,keysFor().indexOf(first));
  const positions=new Map(),sheets=new Map();
  const stamps=[11,5,3,7,9,6];
  let large=false,penOnly=false,starsOn=false,level=little?0:age,color=0,stamp=null;

  // Paper belongs to a position, not just a character. Both p's in apple
  // need independent paper, even when the child returns via another word.
  function open(focus) {
    const keys=keysFor();
    const key=keys[offsets[tab]]||'free';
    const entry=notebook?tabs[tab][1][offsets[tab]]:null;
    const offset=positions.get(key)||0;
    const id=notebook?key[offset]:key;
    const sheetKey=(word,n)=>notebook?word+'-'+n:word;
    const paperKey=sheetKey(key,offset);
    if(!sheets.has(paperKey))sheets.set(paperKey,{marks:[],progress:0,steps:[],redo:[],complete:false});
    const sheet=sheets.get(paperKey);
    const finished=(word,n)=>!!sheets.get(sheetKey(word,n))?.complete;
    const complete=word=>notebook?[...word].every((_,i)=>finished(word,i)):finished(word,0);
    const parts=notebook?letterPlan(id):null;
    const strokes=notebook?parts.flatMap(part=>part.paths):sketchPaths[id];
    const labels=parts?.flatMap(part=>part.paths.map(()=>part.key));
    const free=tab==='free';
    const starsActive=()=>starsOn&&!free;
    const done=()=>!free && sheet.marks.length===strokes.length;
    const writing=notebook||['letters','roman','syllables'].includes(tab);
    const roman=tab==='roman'||tab==='en';
    const prompt=notebook?'paper-start':free?'draw-free':writing?'write-touch':'draw-start';
    const lead=notebook?entry.sound+' ':free?'':sketchKey(id)+' ';
    const promptKey=()=>done()?(notebook?(complete(key)?'paper-done':'paper-next'):'draw-done'):
      starsActive()?'paper-stars':sheet.progress?'paper-resume':penOnly?'paper-pen':prompt;
    const voice=lead+promptKey();
    const instruction=()=>notebookLines[promptKey()] || (done() || free ?shoreLines[promptKey()]:
      writing?writingLines[prompt]:'점부터 따라가요. 톡 눌러도 돼요.');
    const width=notebook && tab==='ko'?8:12;
    const edits=`<button class="pill undo-mark">${icon('replay')}되돌리기</button>
      <button class="pill redo-mark">${icon('replay')}되살리기</button>`;
    const name=notebook?'낱말':'그림';
    render(`<section class="sketch-room ${little?'tiny':''} ${free?'blank':''} ${notebook?'notebook':''} ${large?'large-paper':''}">
      <h1 tabindex="-1">${notebook?title:writing?'따라 쓰기':title}</h1>
      <div class="art-tabs" role="group" aria-label="${notebook?'낱말 종류':'그리기 종류'}">
        ${sections.map(k=>`<button class="pill" data-tab="${k}" aria-pressed="${tab===k}">${tabs[k][0]}</button>`).join('')}
      </div>
      <div class="sketch-layout">
        <div class="sketch-main">
          ${free?'':`<div class="sketch-pager">
            <button class="pill sketch-prev" aria-label="이전 ${name}">${icon('next')}</button>
            <select class="pill sketch-select" aria-label="${name} 고르기">
              ${keys.map(k=>`<option value="${k}" ${k===key?'selected':''}>${sketchLabel(k)}</option>`).join('')}
            </select>
            <button class="pill sketch-next" aria-label="다음 ${name}">${icon('next')}</button>
          </div>`}
          ${entry?spellingCard(entry,offset,i=>finished(key,i)):''}
          ${free?'':'<div class="paper-work">'}
          ${little?'':`<div class="write-tools">
            <button class="pill zoom-paper" aria-pressed="${large}">${large?'줄이기':'크게 쓰기'}</button>
            <span class="focus-symbol">${free?'자유':sketchLabel(id)}</span>
            <button class="pill pen-only" aria-pressed="${penOnly}">${icon('edit')}펜만</button>
            ${tab==='roman'?`<button class="pill switch-case">${id===id.toUpperCase()?'소문자':'대문자'} ${keys[offsets.roman^1]}</button>`:''}
          </div>`}
          <div class="sketch-frame">
            <div class="sketch-pad" ${free?'role="img" aria-label="손가락으로 그리는 종이"':'role="button" tabindex="0" aria-label="한 획 그리기" aria-describedby="paper-status"'}>
              ${sketchPaper(roman,width)}
            </div>
          </div>
          <div class="sketch-caption" id="paper-status" role="status"></div>
          ${free?'':`<div class="stroke-tools">
            <div class="stroke-actions">
              <button class="pill study-stroke" aria-haspopup="dialog">${icon('edit')}순서 보기</button>
              <button class="pill hint-stroke">${icon('play')}획 보기</button>
              <button class="pill tap-stroke">${icon('tap')}한 획 그리기</button>
            </div>
            <div class="stroke-history">
              <button class="pill star-mode" aria-pressed="${starsOn}">${icon('star')}별 콕콕</button>
              ${edits}</div>
          </div></div>`}
          ${notebook?`<div class="word-actions">
            <button class="pill show-word" aria-haspopup="dialog" hidden>${icon('picture')}내 낱말</button>
            <button class="primary next-symbol" hidden></button></div>`:''}
        </div>
        <div class="sketch-tools">
          <div class="sketch-note">${notebook?'':pondPicture([1,6,9,10][little?0:age+1])}
            ${lineRow(voice,instruction(),'draw-line')}
          </div>
          <div class="crayons" role="group" aria-label="그림 색">
            ${crayons.map(([label,c],i)=>`<button style="--crayon:${c}" aria-label="${label}" aria-pressed="${color===i && (!free || stamp===null)}"></button>`).join('')}
          </div>
          ${free?`<div class="crayons stamps" role="group" aria-label="그림 도장">${stamps.map(n=>
            `<button aria-pressed="${n===stamp}" aria-label="${vocabulary[0][n]} 도장">${sticker(n)}</button>`).join('')}</div>`:''}
          ${free || little?'':`<div class="sketch-levels" role="group" aria-label="난이도">
            ${levelNames.map((label,i)=>`<button class="pill" aria-pressed="${level===i}">${label}</button>`).join('')}
          </div>`}
          <div class="sketch-actions">
            ${free?edits:''}
            <button class="pill wipe">${notebook?'이 글자 지우기':'다시 그리기'}</button>
          </div>
          <button class="primary finish-sketch">${icon('home')}${first?'공부로 돌아가기':'여기까지'}</button>
          <small>그림판을 나가면 그림이 사라져요.</small>
        </div>
      </div>
    </section>`, !focus);
    const find=q=>app.querySelector(q);
    const all=q=>app.querySelectorAll(q);
    const pad=find('.sketch-pad');
    const ink=find('.ink');
    const guidePath=find('.guide-stroke');
    const partial=find('.partial');
    const ghost=find('.show-stroke');
    const head=find('.pen-head');
    const endRing=find('.stroke-end');
    const caption=find('.sketch-caption');
    const undo=find('.undo-mark');
    const redo=find('.redo-mark');
    const wipe=find('.wipe');
    const tap=find('.tap-stroke');
    const hint=find('.hint-stroke');
    const next=find('.next-symbol');
    const brush=()=>crayons[color][1];
    let track,pointer,pointStar,penContact=null;
    attachTutorial('sketch',free?'free':{id,strokes,sheet,width,get stars(){return starsOn;}});
    const starMode=find('.star-mode');
    const drawStar=()=>{
      pad.querySelector('.star-point')?.remove();
      pointStar=starsActive()&&!done()?writingStar(track,sheet.progress):null;
      head.style.visibility=pointStar||done()?'hidden':'visible';
      if(pointStar)head.insertAdjacentHTML('afterend',pointStar.image);
      pad.setAttribute('aria-label',sketchLabel(id)+' 쓰기 칸, '+(done()?'완성':pointStar?'다음 별 · '+pointStar.label:'한 획 그리기'));
      const status=find('.star-count');
      if(status)status.textContent=pointStar?.label||'';
    };
    const stopPreview=()=>{
      ghost.classList.remove('show-trail');
      ghost.removeAttribute('d');
      find('.stroke-arrows').replaceChildren();
    };
    function placeHead() {
      const {size,points}=track;
      const n=sheet.progress;
      const p=points[n],q=points[Math.min(n+5,points.length-1)];
      head.setAttribute('transform',penPosition(p,q));
      const end=points.at(-1);
      // Keep the arrow legible on tiny strokes and at the start of a loop.
      endRing.style.visibility=!starsOn && level<2 && Math.hypot(end.x-p.x,end.y-p.y)>22?'visible':'hidden';
      partial.setAttribute('stroke-dasharray',`${n*size/(points.length-1)} ${size+1}`);
      partial.style.visibility=n?'visible':'hidden';
      undo.disabled=wipe.disabled=!n && !sheet.marks.length;
      redo.disabled=!sheet.redo.length;
      if(starsActive())drawStar();
    }
    function updatePrompt(){
      // Update the replay button in place, without speaking on each lift.
      const row=find('.draw-line');
      const cue=lead+promptKey();
      if(row.dataset.line===cue)return;
      const control=row.querySelector('.listen');
      const text=instruction();
      row.querySelector('span').textContent=text;
      row.dataset.line=control.dataset.play=cue;
      control.dataset.listen=text+' 듣기';
      control.setAttribute('aria-label',control.dataset.listen);
    }
    function showProgress(){
      const n=sheet.marks.length;
      if(free){
        caption.textContent=n?'내가 그린 그림이에요.':'손가락으로 쓱쓱 그려 봐요.';
        return;
      }
      const tally=keys.filter(complete).length;
      caption.classList.toggle('complete',done());
      const label=notebook?labels[n]||id:sketchLabel(id);
      const step=`${n+1} / ${strokes.length} 획`;
      caption.textContent=done()?`✓ ${notebook && complete(key)?key:sketchLabel(id)} 완성!`:
        little?'초록 점부터 따라가요.':notebook?`${label} · ${step}`:`${step} · ${['굵은 길','점선','시작점'][level]}`;
      if(starsActive()&&!done()){
        caption.textContent=(notebook?label+' · ':'')+(n+1)+' / '+strokes.length+' 획';
        caption.insertAdjacentHTML('beforeend','<span class="star-count"></span>');
        if(pointStar)find('.star-count').textContent=pointStar.label;
      }else if(!little) {
        const badge=document.createElement('span');
        badge.textContent=`완성 ${tally} / ${keys.length}${notebook?' 낱말':''}`;
        caption.append(badge);
      }
      if(notebook){
        all('.spelling-steps button').forEach((b,i)=>{
          b.classList.toggle('written',finished(key,i));
          b.setAttribute('aria-label',`${i+1}번째 ${key[i]}${finished(key,i)?' 완성':''}`);
        });
        find('.show-word').hidden=!complete(key);
        next.hidden=!done();
        if(done())next.innerHTML=(complete(key)?'다음 낱말':'다음 글자')+icon('next');
      }
    }
    function refresh() {
      stopPreview();
      sheet.complete=done();
      updatePrompt();
      pad.querySelectorAll('.print-mark').forEach(node=>node.remove());
      for(const mark of sheet.marks) {
        if(mark.stamp!=null)pad.insertAdjacentHTML('beforeend',
          `<span class="print-mark" style="left:${mark.x/2.4}%;top:${mark.y/2.4}%">${sticker(mark.stamp)}</span>`);
      }
      ink.innerHTML=sheet.marks.filter(m=>m.d).map(({d,c})=>`<path stroke="${c}" d="${d}"/>`).join('');
      undo.disabled=wipe.disabled=!sheet.marks.length && !sheet.progress;
      redo.disabled=!sheet.redo.length;
      showProgress();
      if(free)return;
      tap.innerHTML=icon('tap')+(starsOn?'다음 별':'한 획 그리기');
      hint.disabled=tap.disabled=done();
      pad.setAttribute('aria-disabled',String(done()));
      const i=sheet.marks.length;
      for(const opt of find('.sketch-select').options) {
        opt.textContent=(complete(opt.value)?'✓ ':'')+sketchLabel(opt.value);
      }
      const model=find('.trace-model');
      model.setAttribute('stroke-width',level===0?width+4:4);
      model.innerHTML=level===0 || (writing && level===1)?strokes.map(d=>`<path d="${d}"/>`).join(''):'';
      guidePath.style.visibility=(!starsOn && level===2) || done()?'hidden':'visible';
      head.style.visibility=done()?'hidden':'visible';
      endRing.style.visibility='hidden';
      partial.style.visibility='hidden';
      if(done()){drawStar();return;}
      guidePath.setAttribute('d',strokes[i]);
      guidePath.setAttribute('stroke',brush());
      partial.setAttribute('d',strokes[i]);
      partial.setAttribute('stroke',brush());
      track=measureStroke(guidePath);
      endRing.setAttribute('cx',track.points.at(-1).x);
      endRing.setAttribute('cy',track.points.at(-1).y);
      placeHead();
      if(!starsOn)drawStar();
    }
    function starStep(){
      if(!pointStar || done())return;
      stopPreview();
      stopAudio();
      pointer=null;
      sheet.redo.length=0;
      sheet.steps.push(sheet.progress);
      if(pointStar.next===track.points.length-1)return mark();
      sheet.progress=pointStar.next;
      showProgress();
      placeHead();
      popSound();
    }
    function assist(){
      if(starsActive())starStep();
      else mark();
    }
    function mark() {
      if(free || done())return;
      pointer=null;
      sheet.redo.length=0;
      sheet.marks.push({d:strokes[sheet.marks.length],c:brush(),steps:starsActive()?sheet.steps:[]});
      sheet.steps=[];
      sheet.progress=0;
      refresh();
      popSound();
      if(notebook){
        if(done())speak(complete(key)?[entry.sound,'paper-done']:['paper-next']);
        else stopAudio();
      }else speak(done()?[sketchKey(id),'draw-done']:[starsActive()?'paper-more':'draw-next']);
    }
    function point(e,box) {
      const coord=v=>Math.max(5,Math.min(235,Math.round(240*v/box.width)));
      return {x:coord(e.clientX-box.left),y:coord(e.clientY-box.top)};
    }
    function trace(p) {
      const before=sheet.progress;
      sheet.progress=track.advance(before,p,[39,34,30][level]);
      if(before!==sheet.progress){
        sheet.steps=[];
        sheet.redo.length=0;
        placeHead();
      }
      if(sheet.progress>=track.points.length-2 && sheet.progress>0)mark();
    }
    function resumePrompt(){
      caption.textContent=notebookLines['paper-resume'];
      updatePrompt();
    }
    function interrupt(){
      penContact=null;
      if(!pointer)return;
      pointer=null;
      if(!free && !starsActive() && sheet.progress)resumePrompt();
    }
    pad.addEventListener('interrupt',interrupt);
    // The pen can finish a stroke before it actually lifts. Ignore a palm
    // landing on a control even if it lifts after the pen. Keep rest,
    // sound, keyboard and the first intentional tap after a lift available.
    document.addEventListener('touchstart',e=>{
      if(penContact!==null && e.cancelable &&
          e.target.closest('#home,.sketch-room button,.sketch-room select'))e.preventDefault();
    },{capture:true,passive:false,signal:render.session.signal});
    if(!little)find('.zoom-paper').onclick=e=>{
      interrupt();
      stopPreview();
      large=!large;
      find('.sketch-room').classList.toggle('large-paper',large);
      e.currentTarget.setAttribute('aria-pressed',large);
      e.currentTarget.textContent=large?'줄이기':'크게 쓰기';
      framePaper();
    };
    if(!little)find('.pen-only').onclick=e=>{
      penOnly=!penOnly;
      interrupt();
      updatePrompt();
      showProgress();
      e.currentTarget.setAttribute('aria-pressed',penOnly);
      if(penOnly && !done())caption.textContent='지금은 펜만 쓸 수 있어요.';
      speak([penOnly?'paper-pen':promptKey()]);
    };
    function capture(e,contact){
      pad.setPointerCapture(e.pointerId);
      pointer=contact;
      if(e.pointerType==='pen')penContact=e.pointerId;
    }
    pad.onpointerdown=e=>{
      // A finger outside the paper may own the browser's primary touch.
      // Accept the first contact on the paper and keep one writer at a time.
      if(done() || e.button!==0 || ((pointer || penContact!==null) && e.pointerType!=='pen'))return;
      if(penOnly && e.pointerType!=='pen'){
        caption.textContent='펜만을 끄면 손가락으로 쓸 수 있어요.';
        return;
      }
      stopPreview();
      const box=pad.getBoundingClientRect();
      const p=point(e,box);
      if(starsActive()){
        if(!overStar(e,box)){
          caption.textContent=notebookLines['paper-more'];
          speak(['paper-more']);
          return;
        }
        capture(e,{id:e.pointerId,box,star:true});
        return;
      }
      const origin=free?p:track.points[sheet.progress];
      if(Math.hypot(p.x-origin.x,p.y-origin.y)>[45,38,33][level]){
        caption.textContent=sheet.progress?notebookLines['paper-resume']:'초록 점에서 시작해요.';
        return;
      }
      stopAudio();
      showProgress();
      capture(e,{id:e.pointerId,start:p,last:p,box,moved:false});
      if(free){
        sheet.redo.length=0;
        if(stamp!==null){
          sheet.marks.push({...p,stamp});
          pointer=null;
          refresh();
          popSound();
          return;
        }
        sheet.marks.push({c:brush(),d:`M${p.x} ${p.y}l.1 .1`});
        refresh();
      }
    };
    function overStar(e,box){
      const scale=box.width/240;
      const x=e.clientX-box.left,y=e.clientY-box.top;
      return pointStar && x>=0 && x<=box.width && y>=0 && y<=box.height &&
        Math.hypot(x-pointStar.x*scale,y-pointStar.y*scale)<=Math.max(24,24*scale);
    }
    function move(e){
      if(pointer?.id!==e.pointerId || pointer.star)return;
      const {start,last,box}=pointer;
      const p=point(e,box);
      const length=Math.hypot(p.x-last.x,p.y-last.y);
      if(length<1)return;
      pointer.moved ||= Math.hypot(p.x-start.x,p.y-start.y)>6;
      pointer.last=p;
      if(free){
        const current=sheet.marks.at(-1);
        current.d+=`L${p.x} ${p.y}`;
        ink.lastElementChild.setAttribute('d',current.d);
      }else if(pointer.moved){
        // Interpolate sparse events. Search only the current piece of the path.
        const steps=Math.ceil(length/5);
        for(let n=1;n<=steps && pointer;n++)trace({x:last.x+(p.x-last.x)*n/steps,y:last.y+(p.y-last.y)*n/steps});
      }
    }
    // A fast finger lift can start inertial scrolling even after the pen
    // finished a stroke. Keep the following tap usable, including with a
    // resting finger in pen mode. Leave multi-finger gestures alone.
    pad.addEventListener('touchmove',e=>{
      if(e.cancelable && e.touches.length===1)e.preventDefault();
    },{passive:false});
    pad.onpointermove=e=>{
      if(pointer?.id!==e.pointerId)return;
      for(const sample of e.getCoalescedEvents?.()||[])move(sample);
      move(e);
    };
    pad.onpointerup=e=>{
      if(penContact===e.pointerId)penContact=null;
      // The last sample can arrive only on release, e.g. a quick flick.
      move(e);
      if(pointer?.id!==e.pointerId)return;
      if(pointer.star){
        const hit=overStar(e,pointer.box);
        pointer=null;
        if(hit)starStep();
        return;
      }
      const {moved,box}=pointer;
      pointer=null;
      if(free)return;
      const dot=track.size<7;
      // Only a real lift gets end assistance, never cancel or capture loss.
      const radius=Math.min([18,15,12][level],(e.pointerType==='touch'?16:12)*240/box.width);
      if(!moved && (dot || (!sheet.progress && e.pointerType!=='pen')))mark();
      else if(moved && track.nearEnd(sheet.progress,point(e,box),radius))mark();
      else if(sheet.progress)resumePrompt();
      else if(!dot)caption.textContent='초록 화살표를 따라가요.';
    };
    pad.onpointercancel=pad.onlostpointercapture=e=>{
      if(penContact===e.pointerId)penContact=null;
      if(pointer?.id===e.pointerId)interrupt();
    };
    if(!free){
      pad.onkeydown=e=>{
        if(e.key===' ' || e.key==='Enter'){e.preventDefault();if(!e.repeat)assist();}
      };
      pad.onclick=e=>{if(e.detail===0)assist();};
      tap.onclick=assist;
      starMode.onclick=()=>{
        interrupt();
        starsOn=!starsOn;
        starMode.setAttribute('aria-pressed',starsOn);
        stopAudio();
        refresh();
        framePaper();
        speak([promptKey()]);
      };
      find('.study-stroke').onclick=()=>{
        interrupt();
        stopPreview();
        const sound=notebook && !roman ?
          (key.length===1?entry.sound:syllableClips([id])[id]) : sketchKey(id);
        openStrokeGuide({id,strokes,width,labels,roman,sound,start:done()?0:sheet.marks.length},framePaper);
      };
      hint.onclick=()=>{
        interrupt();
        stopPreview();
        framePaper();
        ghost.setAttribute('d',guidePath.getAttribute('d'));
        ghost.style.setProperty('--length',track.size+1);
        ghost.style.setProperty('--start',track.size*sheet.progress/(track.points.length-1));
        if(effectsOn){
          ghost.getBoundingClientRect();
          ghost.classList.add('show-trail');
        }
        find('.stroke-arrows').innerHTML=strokeDirections(track,sheet.progress);
        speak([notebook?entry.sound:sketchKey(id),'paper-hint']);
      };
      const choose=(n,focus)=>{
        offsets[tab]=(n+keys.length)%keys.length;
        open(focus);
      };
      find('.sketch-prev').onclick=()=>choose(offsets[tab]-1,'.sketch-prev');
      find('.sketch-next').onclick=()=>choose(offsets[tab]+1,'.sketch-next');
      if(tab==='roman')find('.switch-case').onclick=()=>choose(offsets.roman^1,'.switch-case');
      find('.sketch-select').onchange=e=>choose(keys.indexOf(e.target.value),'.sketch-select');
      if(notebook){
        find('.show-word').onclick=()=>showWordCard(entry,width,[...key].map((c,n)=>sheets.get(sheetKey(key,n)).marks));
        const letterAt=i=>{
          positions.set(key,i);
          open('.spelling-steps [aria-pressed=true]');
        };
        all('.spelling-steps button').forEach((b,i)=>b.onclick=()=>letterAt(i));
        next.onclick=()=>{
          if(complete(key)){
            const remaining=rangeOf(keys.length,1).map(i=>(offsets[tab]+i)%keys.length)
              .find(i=>!complete(keys[i]));
            return choose(remaining??offsets[tab]+1,'.sketch-select');
          }
          for(let i=1;i<=key.length;i++){
            const n=(offset+i)%key.length;
            if(!finished(key,n))return letterAt(n);
          }
        };
      }
    }
    function erase(allMarks) {
      pointer=null;
      const n=allMarks?0:sheet.progress?sheet.marks.length:sheet.marks.length-1;
      const marks=sheet.marks.splice(n);
      // Each confirmed star has a reversible position, including the one
      // that completed a stroke. Clearing the paper is still one action.
      const prior=sheet.progress?sheet.steps:marks[0]?.steps;
      const single=!allMarks && !!prior?.length;
      sheet.redo.push({marks,progress:sheet.progress,steps:sheet.steps,single});
      sheet.progress=single?prior.at(-1):0;
      sheet.steps=single?prior.slice(0,-1):[];
      refresh();
      speak([allMarks?'draw-clear':single?'paper-point':'paper-undo']);
    }
    undo.onclick=()=>erase(false);
    wipe.onclick=()=>erase(true);
    redo.onclick=()=>{
      pointer=null;
      const prior=sheet.redo.pop();
      if(!prior)return;
      sheet.marks.push(...prior.marks);
      sheet.progress=prior.progress;
      sheet.steps=prior.steps;
      refresh();
      speak([prior.single?'paper-again':'paper-redo']);
    };
    all('.art-tabs button').forEach(button=>button.onclick=()=>{
      tab=button.dataset.tab;
      open(`[data-tab="${tab}"]`);
    });
    all('.stamps button').forEach((b,i)=>b.onclick=()=>{
      stamp=stamps[i];
      all('.crayons button').forEach(btn=>btn.setAttribute('aria-pressed',btn===b));
    });
    all('.crayons:not(.stamps) button').forEach((b,i)=>b.onclick=()=>{
      color=i;
      stamp=null;
      all('.crayons button').forEach(btn=>btn.setAttribute('aria-pressed',btn===b));
      guidePath.setAttribute('stroke',brush());
      partial.setAttribute('stroke',brush());
    });
    all('.sketch-levels button').forEach((b,i)=>b.onclick=()=>{
      level=i;
      all('.sketch-levels button').forEach(btn=>btn.setAttribute('aria-pressed',btn===b));
      refresh();
      speak(['level-'+level]);
    });
    find('.finish-sketch').onclick=back || (()=>showHome());
    function framePaper(){
      if(!pad.isConnected || document.querySelector('dialog[open]'))return;
      const work=pad.closest('.paper-work')||pad;
      const box=work.getBoundingClientRect();
      if(large)window.scrollTo(0,0);
      else if(box.bottom>innerHeight-5 || box.top<0){
        const y=Math.max(0,scrollY+box.top-(innerHeight-box.height)/2);
        const extra=box.bottom-innerHeight;
        window.scrollTo(0,extra>0 && extra<55?scrollY+extra+7:y);
      }
    }
    if(!free)pad.addEventListener('reframe',()=>requestAnimationFrame(framePaper));
    refresh();
    if(focus)find(focus).focus({preventScroll:true});
    if(!little && !free)framePaper();
    if(notebook){
      speak(focus?.includes('spelling-steps')?[sketchKey(labels[sheet.marks.length]||labels[0])]:voice.split(' '));
    }else speak(voice.split(' '));
  }
  open();
}
