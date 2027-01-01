// Spell with letter names. This is separate from the way a whole word sounds.
const abcSound=c=>'alphabet-'+(c.toUpperCase().charCodeAt(0)-65);

function spellControl(){
  return `<button class="pill spell-it" data-listen="철자 듣기" aria-label="철자 듣기" data-label="철자 듣기">${icon('sound')}철자 듣기</button>`;
}

function saySpelling(index,button,letters,picture){
  const names=[...alphabet[index][2]].map(abcSound);
  speak([...names,'english-'+index],button,false,[...letters,picture]);
}

function postEntry(){
  return `<button class="open-post">${mailPlane()}<span>알파벳 우체국<small>편지 보내기</small></span>${icon('next')}</button>`;
}

function mailPlane(){
  return `<svg viewBox="0 0 110 73" aria-hidden="true" fill="none" stroke="#833635" stroke-width="3" stroke-linejoin="round">
    <path d="M8 39 99 6 77 63 47 50 30 66 27 47Z" fill="#fff8d5"/>
    <path d="M27 47 99 6 42 48 30 66Z" fill="#f7b840"/><path d="M42 48 77 63 99 6Z" fill="#ff7567"/>
    <path fill="#fff9e9" stroke="none" d="M70 51Q54 38 66 36Q71 36 71 42Q77 34 81 40T70 51"/>
    <path d="m4 50 11-4M10 61l10-5" stroke="#de822c" stroke-linecap="round"/></svg>`;
}

const postTypes=['짝꿍 찾기','보고 쓰기','빈칸 찾기'];
const postGuides=['post-pair','post-copy','post-find'];

// Pick all questions up front. Replaying a clip, opening the tutorial or
// practising a letter must not consume a word or reshuffle the choices.
function postBatch(level){
  const key='post-'+level;
  const draw=()=>drawQuestions(key,postPool(level),3,{defer:recentEnglish(key)});
  // The standalone trip file intentionally has no saved-order settings.
  const indices=typeof questionOrder==='undefined'?draw():questionOrder.draw(draw);
  let place=-1,previous=-1;
  return indices.map(index=>{
    const word=alphabet[index][2],n=word.length;
    const slots=level===0?[0]:level===1?rangeOf(n):
      takeQuestions('holes-'+index,rangeOf(n-1,1),n<7?2:3).sort((a,b)=>a-b);
    const steps=slots.map(pos=>{
      const answer=word[pos];
      const rest=shuffled([...'abcdefghijklmnopqrstuvwxyz'].filter(c=>c!==answer));
      const choices=rest.slice(0,1+level);
      const possible=rangeOf(2+level).filter(i=>place!==previous||i!==place);
      previous=place;
      place=shuffled(possible)[0];
      choices.splice(place,0,answer);
      return {pos,answer,choices};
    });
    return {index,word,steps};
  });
}

// Each post route keeps a fixed mailbox. The hills, orbit and school behind
// it are independent of the word illustration on the stamp.
function postScene(level){
  const sky=['#bde6ff','#ffe2b7','#354f91'][level];
  const clouds=`<path fill="#fff" opacity=".88" d="M14 30q-6-12 8-12c4-19 29-14 28 0q15-6 19 12ZM206 20q-4-10 10-10c7-14 26-10 30 1q13-5 15 9Z"/>`;
  const field=`<path fill="#a3dba3" d="M0 85Q45 57 130 85T300 71V122H0Z"/>
    <path fill="#76c5a0" d="M0 94q61-10 140 4T300 88V122H0Z"/>`;
  const view=[
    `${clouds}${field}<g stroke="#fff8da" stroke-width="5"><path d="M6 70v31m16-31v31m16-31v31M0 81h43M0 92h43"/></g>
      <path d="M265 106v-55m0 33 18-15" stroke="#935237" stroke-width="7"/>
      <path fill="#5eaf69" d="M242 68q-13-23 3-30c-7-22 20-32 30-19q24-3 20 23c17 22-7 43-24 32q-19 10-29-6"/>
      <g fill="#e94649"><circle cx="258" cy="56" r="6"/><circle cx="283" cy="42" r="6"/><circle cx="260" cy="28" r="5"/></g>`,
    `${clouds}<circle cx="81" cy="30" r="18" fill="#ffb748"/>${field}
      <path d="M224 93V42h67v51Z" fill="#fff6dc"/><path d="M216 43l41-31 42 31Z" fill="#e78b55"/>
      <g fill="#5999c3"><path d="M233 52h12v12h-12Zm35 0h12v12h-12Zm-17 40V73h13v19Z"/><circle cx="257" cy="32" r="8"/></g>
      <path d="M257 26v6l4 2" fill="none" stroke="white" stroke-width="2"/>`,
    `<path d="M0 88 Q150 58 300 99V122H0Z" fill="#849cdc"/>
      <path d="M0 111Q157 80 300 114V123H0Z" fill="#a8c8ed"/>
      <g fill="#ffe684"><path d="m72 11 2 7 7 2-7 2-2 7-2-7-7-2 7-2Zm161 34 2 7 7 2-7 2-2 7-2-7-7-2 7-2Z"/>
      <circle cx="205" cy="17" r="2"/><circle cx="21" cy="17" r="2"/><circle cx="281" cy="78" r="2"/></g>
      <g transform="rotate(-23 264 29)"><circle cx="264" cy="29" r="17" fill="#ff9f83"/>
      <path d="M247 25a30 6 0 1 0 34 0" stroke-width="4" fill="none" stroke="#ffdf9c"/></g>`
  ][level];
  return `<svg class="post-land" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true">
    <rect width="300" height="120" fill="${sky}"/>${view}
    <path d="M12 112q36-13 73 0t66-1" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="5 6"/>
  </svg>`;
}

function mailBox(){
  return `<svg class="post-box" viewBox="0 0 108 110" aria-hidden="true" stroke-linejoin="round" stroke-width="3" stroke="#8d3d38">
    <ellipse cx="51" cy="102" rx="40" ry="6" fill="#3e3662" opacity=".18" stroke="none"/>
    <path fill="#c77935" d="M43 61h15v37H43Z"/><path fill="#ffc372" d="M31 96h40v6H31Z"/>
    <path d="M41 20H73Q95 20 95 44V76H39Z" fill="#cb3d4d"/>
    <path d="M7 74V46a28 28 0 1 1 56 0v28Q35 81 7 74Z" fill="#ff6756"/>
    <path d="M14 44Q17 23 37 25" fill="none" stroke-linecap="round" stroke-width="4" stroke="#ffac87"/>
    <rect x="16" y="39" width="38" height="8" rx="4" fill="#552c41" stroke="#ffb68c"/>
    <path d="M34 68Q15 56 27 53Q32 52 34 57Q40 48 44 56Q48 61 34 68" stroke="none" fill="#fff8d7"/>
    <g class="flag" stroke="#744133"><path fill="#ffce44" d="M73 55V5h25l-4 8 4 8H80v34Z"/>
    <circle fill="#fff2b1" cx="77" cy="55" r="6"/></g></svg>`;
}

function postExample({level},stage,done){
  const example=['apple','cat','tiger'][level],pos=[0,2,2][level],index=example.charCodeAt(0)-97;
  const mask=example.slice(0,pos)+'□'+example.slice(pos+1);
  const above=['A','cat','호랑이'][level];
  const answer=example[pos];
  const stamp=`<div class="post-sample">${letterImage(index)}<b>${above}</b></div>`;
  stage(postGuides[level],stamp+`<b lang="en">${mask}</b><button data-pick="1" lang="en">${answer}</button>`,()=>{
    done(stamp+`<b lang="en">${example}</b>`+mailPlane(),'post-stamp',[abcSound(answer),'english-'+index]);
  },['english-'+index]);
  if(level===2 && !soundOn)tutorial.querySelector('.demo-line p').textContent='빈칸에 들어갈 글자를 찾아요.';
}

function quietPrompt(el,text){
  const silent=document.createElement('span');
  silent.className='silent-guide';
  silent.textContent=text;
  el.classList.add('spoken-guide');
  el.after(silent);
}

function openPost(age,back,level=age,rooms=new Map()){
  opened('알파벳 우체국','종이 한 장에 영어 낱말을 적고 한 글자를 가려요. 가린 글자를 짚어 보거나 손가락으로 써도 좋아요.');
  const rows=postBatch(level);
  let page=0;
  function turn(){
    const {index,word,steps}=rows[page];
    const [big,,,meaning]=alphabet[index];
    const line=postGuides[level];
    const slots=steps.map(s=>s.pos);
    const paired=level===0;
    let step=0,wrong=0;
    const intro=[line,paired?abcSound(big):'english-'+index];
    render(`<section class="post-game route-${level}">
      <h1 tabindex="-1">알파벳 우체국</h1>
      <div class="post-levels" role="group" aria-label="편지 놀이 고르기">
        ${postTypes.map((label,i)=>`<button class="pill" aria-pressed="${i===level}">${label}</button>`).join('')}
      </div>
      <div class="post-guide">
        ${lineRow(intro.join(' '),boardLines[line],'prompt')}
      </div>
      <div class="post-sky">
        <div class="post-art">
          ${postScene(level)}${mailBox()}
          <span class="stamp">${letterImage(index)}</span>
          <div class="lost-plane">${mailPlane()}</div>
        </div>
        <div class="post-caption"><span>${meaning}</span>
          <b lang="en">${paired?big:level===1?word:''}</b>
          <button class="listen mail-hear" aria-label="영어 낱말 듣기" data-listen="영어 낱말 듣기">${icon('sound')}</button>
        </div>
        <div class="mail-word" lang="en" style="--length:${word.length}">
          ${[...word].map((c,i)=>`<span data-char="${c}">${slots.includes(i)?'':c}</span>`).join('')}
        </div>
      </div>
      <div class="post-work">
        <div class="post-tiles" lang="en">${steps[0].choices.map(()=>'<button class="tile-letter"></button>').join('')}</div>
        <div class="post-result" role="status"></div>
        <div class="post-aids">
          <button class="pill mail-help" aria-pressed="false">${icon('help')}힌트 보기</button>
          ${spellControl()}
        </div>
        <div class="post-reward" hidden>
          <button class="pill send-more"></button>
          <button class="pill stamp-write">${icon('edit')}낱말 쓰기</button>
        </div>
      </div>
      <footer class="post-foot"><button class="pill post-back">${icon('next')}돌아가기</button>
        <div class="post-stamps" role="group">${rows.map((r,i)=>`<span>${i<page?letterImage(r.index):i+1}</span>`).join('')}</div>
      </footer></section>`);
    attachTutorial('post',{level});
    const root=app.querySelector('.post-game');
    const get=s=>root.querySelector(s);
    const dots=[...root.querySelectorAll('.mail-word span')];
    const choices=[...root.querySelectorAll('.tile-letter')];
    const sky=get('.post-sky'),result=get('.post-result'),help=get('.mail-help');
    const progress=get('.post-stamps'),spell=get('.spell-it'),read=get('.mail-hear');
    const mark=n=>progress.setAttribute('aria-label',`편지 세 통 중 ${n}통 보냈어요`);
    mark(page);
    if(level===2)quietPrompt(get('.post-guide .prompt span'),'빈칸에 들어갈 글자를 찾아요.');
    root.querySelectorAll('.post-levels button').forEach((b,i)=>{
      b.onclick=()=>{
        if(i===level)return;
        root.dispatchEvent(new Event('interrupt'));
        stopAudio();
        rooms.set(level,root);
        // The three routes share one visit. Keep even a half-filled
        // letter and its focus target when the child changes routes.
        if(!rooms.has(i))return openPost(age,back,i,rooms);
        app.replaceChildren(rooms.get(i));
        rooms.get(i).querySelector('h1').focus();
      };
    });
    get('.post-back').onclick=()=>{root.dispatchEvent(new Event('interrupt'));back();};
    const write=get('.stamp-write');
    write.onclick=()=>openNotebook(age,'en',word,write);
    read.onclick=()=>speak(['english-'+index],read,false,[get('.stamp')]);
    const picture=get('.stamp');
    spell.onclick=()=>saySpelling(index,spell,dots,picture);
    function hint(show){
      help.setAttribute('aria-pressed',show);
      help.innerHTML=icon('help')+(show?'힌트 닫기':'힌트 보기');
      dots.forEach((dot,i)=>{
        if(!dot.classList.contains('waiting'))return;
        dot.textContent=show?word[i]:'';
        dot.classList.toggle('outline-letter',show);
      });
    }
    help.onclick=()=>{
      stopAudio();
      const show=help.getAttribute('aria-pressed')!=='true';
      hint(show);
      if(show)speak(['post-help',abcSound(steps[step].answer)]);
    };
    function update(){
      const {pos,choices:options}=steps[step];
      dots.forEach((dot,i)=>{
        dot.classList.toggle('here',i===pos);
        dot.classList.toggle('waiting',slots.slice(step).includes(i));
      });
      choices.forEach((b,i)=>{
        b.textContent=options[i];
        b.classList.remove('guess');
      });
      result.textContent=`${pos+1}번째 칸에 놓아요.`;
      wrong=0;
      hint(false);
    }
    update();
    function deliver(){
      const last=page===rows.length-1;
      const line=last?'post-done':'post-stamp';
      sky.classList.add('sent');
      get('.post-tiles').hidden=help.hidden=true;
      progress.children[page].innerHTML=letterImage(index);
      mark(page+1);
      const next=get('.send-more');
      result.textContent=boardLines[line];
      get('.post-reward').hidden=false;
      next.innerHTML=(last?'또 보내기':'다음 편지')+icon(last?'replay':'next');
      next.onclick=()=>{
        if(last)return openPost(age,back,level,rooms);
        page++;
        turn();
      };
      next.focus({preventScroll:true});
      speak(['english-'+index,line]);
    }
    function choose(b){
      if(step>=steps.length)return;
      stopAudio();
      const {pos,answer}=steps[step];
      const c=b.textContent;
      if(c!==answer){
        b.classList.add('guess');
        result.textContent=`${pos+1}번째 칸에 다른 글자를 놓아 봐요.`;
        if(++wrong>=2)hint(true);
        speak([abcSound(c),'english-'+index]);
        return;
      }
      const dot=dots[pos];
      dot.textContent=c;
      dot.className='arrived';
      step++;
      if(step===steps.length)return deliver();
      update();
      speak([abcSound(c)],null,false,[dot]);
    }
    choices.forEach(b=>b.onclick=()=>choose(b));
    bindPictureDrop(root,'.tile-letter','.post-sky',i=>choices[i].textContent);
    speak(intro);
  }
  turn();
}
