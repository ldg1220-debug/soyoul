// Only the table order can be remembered, never a child's answers or hint use.
const groupingLines={
  'bundle-start':'어떤 방법으로 해 볼까요? 그림을 보면서 세 문제를 함께 풀어 봐요.',
  'bundle-product':'같은 수를 여러 번 더해요. 모두 몇 개일까요?',
  'bundle-blank':'빈칸에 들어갈 수를 찾아요.',
  'bundle-blank-word':'빈칸',
  'bundle-divide':'한 줄에 똑같이 담아요. 몇 줄이 될까요?',
  'bundle-answer':'답은',
  'bundle-help':'그림으로 풀기를 눌러 한 줄씩 세어 봐요.',
  'bundle-full':'세 문제를 모두 풀었어요. 다른 방법으로도 해 볼까요?',
  'bundle-add':'한 줄씩 더해 보세요. 모두 몇 개인지 세어 봐요.',
  'bundle-ten':'십이라고 쓰인 상자 하나에 열 개가 들어 있어요. 한 줄씩 더해 보세요.',
  'bundle-take':'한 줄씩 묶어 보세요. 묶은 줄 수와 남은 개수를 살펴봐요.',
  'bundle-remains':'나머지',
  'bundle-lines':'묶은 줄 수',
  'bundle-total':'모두',
  'bundle-left':'남은 개수',
};

// In all three modes, a is the selected table, b is the number of lines.
// Three rounds use each multiplier once, even if the child changes modes.
function tableRound(a,mode){
  const factors=questionOrder.draw(()=>takeQuestions('table-'+a,rangeOf(9,1),3));
  const num=n=>'num-'+n;
  return spreadChoices(factors.map(b=>{
    const total=a*b;
    const product=mode==='product';
    const blank=mode==='blank';
    const expression=product?`${a} × ${b} = ?`:blank?`${a} × □ = ${total}`:`${total} ÷ ${a} = ?`;
    const audio=product?[num(a),'op-times',num(b)]:blank?
      [num(a),'op-times','bundle-blank-word','bundle-answer',num(total)]:[num(total),'op-share',num(a)];
    const answer=product?total:b;
    const options=rangeOf(9,1).map(n=>product?n*a:n);
    return {a,b,total,answer,choices:optionsFor(answer,options,3),expression,audio,
      solution:mode==='divide'?`${total} ÷ ${a} = ${b}`:`${a} × ${b} = ${total}`};
  }));
}

function tableExample(age,a){
  const friend=bunny=>`<svg class="drill-pal" viewBox="-102 -185 208 286" aria-hidden="true">
    <g transform="scale(${bunny?1:-1} 1)">${forestAnimal(bunny,'wave',false)}</g>
  </svg>`;
  return `<figure class="table-example">
    <div class="example-picture theme-${age}" role="img" aria-label="${['사과','조개','별'][age]} ${a}개씩 세 줄">
      ${friend(true)}
      <div>${rangeOf(3).map(()=>`<div class="sample-line">${groupUnit(age).repeat(a)}</div>`).join('')}</div>
      ${friend(false)}
    </div>
    <figcaption>${a}개씩 세 줄 · ${a} × 3 = ${a*3} ${listen('fact-'+a+'-3',a+'단 예시')}</figcaption>
  </figure>`;
}
function tablePractice(age,table,mode,guardTap) {
  const {a}=table;
  const methods={product:'곱셈',blank:'빈칸 찾기',divide:'나눗셈'};
  const back=()=>{
    openLearningBoard('table',age,table);
    app.querySelector('.practice-table').focus();
  };
  const heading=title=>`<div class="drill-title"><h1 tabindex="-1">${a}단 · ${title}</h1>
    <button class="pill back-table">판으로</button></div>`;
  if(!mode){
    render(`<section class="table-practice choose-drill">${heading('연습')}
      ${lineRow('bundle-start',groupingLines['bundle-start'],'prompt')}
      ${tableExample(age,a)}
      <div class="drill-methods">${Object.keys(methods).map((key,i)=>`
        <button data-method="${key}"><b>${methods[key]}</b>
          <span>${[a+' × 3 = ?',a+' × □ = '+(3*a),3*a+' ÷ '+a+' = ?'][i]}</span>
          ${icon('next')}</button>`).join('')}</div>
    </section>`);
    app.querySelector('.back-table').onclick=back;
    app.querySelectorAll('[data-method]').forEach(b=>b.onclick=()=>tablePractice(age,table,b.dataset.method));
    speak(['bundle-start']);
    return;
  }
  const rows=tableRound(a,mode);
  const run={age,item:{id:age===0?'train':'times'},count:0,target:rows.length,guardTap};
  function show(){
    const q=rows[run.count],ask='bundle-'+mode;
    const audio=[ask,...q.audio];
    render(`<section class="table-practice study">
      ${heading(methods[mode])}
      <div class="drill-meter" role="status">${run.count+1} / ${run.target}</div>
      ${lineRow(audio.join(' '),groupingLines[ask],'prompt')}
      <div class="board">
        <div class="equation">${q.expression}</div>
        <div class="answers compact">${q.choices.map(n=>`<div class="answer-wrap" data-line="num-${n}">
          <button class="pick answer">${n}</button>${listen('num-'+n,String(n))}</div>`).join('')}</div>
        ${groupButton()}
        <div class="drill-result" role="status"></div>
        <button class="primary drill-next" hidden>다음 문제 ${icon('next')}</button>
      </div>
      <button class="pill drill-method" hidden>다른 방법</button></section>`);
    const select=s=>app.querySelector(s);
    const area=select('.board'),result=select('.drill-result'),next=select('.drill-next');
    bindQuestionAdvance(run,select('.table-practice'),next);
    mountRide(run,area);
    select('.back-table').onclick=back;
    const help=select('.show-bundles');
    help.onclick=()=>openGroups(help,{age,width:a,lines:q.b,divide:mode!=='product',expression:q.expression});
    const buttons=[...app.querySelectorAll('.answer')];
    const reading=['fact-'+a+'-'+q.b];
    if(mode==='divide')reading.unshift('num-'+q.answer);
    buttons.forEach((el,i)=>el.onclick=()=>{
      if(el.disabled)return;
      buttons.forEach(b=>b.classList.remove('try'));
      if(q.choices[i]!==q.answer){
        el.classList.add('try');
        result.textContent=groupingLines['bundle-help'];
        help.classList.add('suggest-help');
        speak(['bundle-help']);
        return;
      }
      buttons.forEach(b=>b.disabled=true);
      el.classList.add('found');
      help.classList.remove('suggest-help');
      select('.equation').textContent=q.solution;
      select('.prompt .listen').onclick=e=>speak(audio,e.currentTarget);
      moveRide(run,1);
      next.hidden=false;
      const last=run.count+1===run.target;
      result.textContent=last?'세 문제를 다 풀었어요!':instructions.correct;
      if(last){
        next.textContent='세 문제 더 풀기';
        select('.drill-method').hidden=false;
        select('.drill-method').onclick=()=>tablePractice(age,table);
      }
      next.onclick=()=>{
        if(last)return tablePractice(age,table,mode,run.guardTap);
        run.count++;
        show();
      };
      next.focus({preventScroll:true});
      next.scrollIntoView({block:'nearest'});
      speak([...reading,last?'bundle-full':'say-correct']);
    });
    speak(audio);
  }
  show();
}

function groupButton(){
  return `<button class="pill show-bundles" aria-haspopup="dialog">${icon('picture')}그림으로 풀기</button>`;
}

// Symbol shape and fill both distinguish the three classes. A sealed crate
// is ten individual items, with the value printed on every crate.
function groupUnit(age){
  const shape=[
    '<path d="M16 12Q12 4 5 6Q8 12 16 12" fill="#318458"/><path d="M15 15Q19 7 24 5" stroke="#694225" fill="none" stroke-width="3"/><path d="M15 12C-2 5 3 32 15 27C28 32 34 5 15 12Z" fill="#fa6251" stroke="#983645" stroke-width="1.8"/><path d="M8 18Q8 15 11 15" stroke="white" stroke-width="2" stroke-linecap="round"/>',
    '<path d="M3 15Q1 11 7 10Q6 4 12 6Q16 0 20 6Q26 4 25 10Q31 11 29 15L22 27Q16 31 10 27Z" stroke="#8842a2" stroke-width="2" fill="#ecabff"/><path d="M8 13L13 25M16 9V25M24 13L19 25" stroke="#a056bd" stroke-width="2" stroke-linecap="round"/>',
    '<path d="M16 2L20 11L30 13L23 20L24 29L16 25L7 29L9 20L2 13L12 11Z" fill="#ffd441" stroke="#a85e1b" stroke-width="2" stroke-linejoin="round"/><path d="M10 15L14 14L16 10" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"/>'
  ][age];
  return `<svg class="group-unit" viewBox="0 0 32 32" aria-hidden="true">${shape}</svg>`;
}

function openGroups(trigger,{age,width,lines,divide,remainder=0,expression}) {
  const panel=document.createElement('dialog');
  panel.className='group-panel';
  panel.setAttribute('aria-labelledby','group-title');
  const total=width*lines+remainder;
  const unit=groupUnit(age);
  const tens=Math.floor(width/10);
  const each='<b class="ten-box">10</b>'.repeat(tens)+unit.repeat(width%10);
  const demo=divide?'bundle-take':tens?'bundle-ten':'bundle-add';
  const capacity=tens+width%10;
  const symbol=['사과','조개','별'][age];
  const label=`${symbol} ${width}개씩`;
  panel.innerHTML=`<div class="group-head">
      <h2 id="group-title">그림으로 풀기</h2>${listen(demo,'그림 설명')}
      <button autofocus class="pill group-close">돌아가기</button></div>
    <div class="group-task">
      <div class="group-formula">${expression}</div>
      <div>${label} ${divide?'묶어요.':lines+'줄을 만들어요.'}</div>
      ${tens?'<small>10 상자 하나에 열 개가 들어 있어요.</small>':''}
    </div>
    <div class="group-art theme-${age}" role="img" style="--units:${capacity};--rows:${lines+(remainder?1:0)}">
      ${rangeOf(lines).map(()=>`<div class="unit-strip">${each}</div>`).join('')}
      ${remainder?`<div class="unit-strip extras">${unit.repeat(remainder)}</div>`:''}
    </div>
    <div class="group-count" role="status"></div>
    <div class="group-buttons">
      <button class="pill group-back">한 줄 빼기</button>
      <button class="pill group-next">${divide?'한 줄 묶기':'한 줄 더하기'}</button>
    </div>`;
  const el=s=>panel.querySelector(s);
  const art=el('.group-art'),speaker=el('.listen');
  const strips=[...panel.querySelectorAll('.unit-strip')];
  const plus=el('.group-next'),minus=el('.group-back');
  let count=0;
  function descriptions(){
    const n=count*width,left=total-n,complete=count===lines;
    const part=divide?`묶은 줄 ${count}줄 · ${complete?'나머지':'남은 수'} ${left}개`:
      `${width} × ${count} = ${n}`;
    const speech=divide?['bundle-lines','num-'+count,complete?'bundle-remains':'bundle-left','num-'+left]:
      ['bundle-total','num-'+n];
    return {part,speech};
  }
  function change(n,read=true){
    count=n;
    const complete=count===lines;
    for(const [i,strip] of strips.entries()){
      strip.classList.toggle('packed',i<count);
      strip.classList.toggle('pending',i>=count&&!divide);
      strip.classList.toggle('left-over',complete&&i===lines);
    }
    const {part,speech}=descriptions();
    art.setAttribute('aria-label',label+' · '+part);
    el('.group-count').textContent=part;
    plus.disabled=complete; minus.disabled=!count;
    if(read){
      if(complete)minus.focus({preventScroll:true});
      if(!count)plus.focus({preventScroll:true});
      speak(speech);
    }
  }
  minus.onclick=()=>{if(count)change(count-1);};
  plus.onclick=()=>{if(count<lines)change(count+1);};
  speaker.onclick=()=>speak([demo,...descriptions().speech],speaker);
  function close(){
    stopAudio();
    panel.close();
    panel.remove();
    restoreControl(trigger);
  }
  panel.oncancel=e=>{e.preventDefault();close();};
  el('.group-close').onclick=close;
  document.body.append(panel);
  panel.showModal();
  change(0,false);
  speak([demo],speaker);
}
