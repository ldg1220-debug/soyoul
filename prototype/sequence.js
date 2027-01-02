// In the learning menu, let children pick any story. The reader launches
// this same game with the exact edition and narration they just experienced.
function chooseSequenceBook(age) {
  setScreen(false);
  const recommended = classics.filter(b => b.age === age);
  const others = classics.filter(b => b.age !== age);
  const books = [...recommended, book, ...others];
  render(`<section class="library order-picker">
    <h1 tabindex="-1">어떤 동화로 놀까요?</h1>
    ${cardGroup([...recommended, book], classroom(age).name + ' 추천 동화')}
    ${cardGroup(others, '다른 동화')}
  </section>`);
  bindCardGroups([[...recommended,book],others]);
  attachTutorial('order-picker');
  app.querySelectorAll('.card').forEach((button, i) => {
    button.onclick = () => {
      const story = books[i];
      startActivity({ ...sequenceGame, story, expanded: !!pictureBooks[story.id] }, age, age);
    };
  });
  speak(['sequence']);
}

// Keep only the current book and edition in memory. Deliberately
// replaying an identical problem never advances a queue.
let sequenceRounds=null;
function clearSequenceRounds(){ sequenceRounds=null; }

function sceneOrders(length,target,last){
  const ids=rangeOf(length);
  if(length===target)return [ids];
  if(length===4 && target===3){
    // There are exactly four ways to leave out a single scene.
    const orders=shuffled(ids).map(skip=>ids.filter(i=>i!==skip));
    const first=orders.findIndex(row=>last?!last.every(n=>row.includes(n)):row.includes(0)&&row.includes(3));
    orders.unshift(orders.splice(first,1)[0]);
    return orders;
  }
  // Divide the book into equal sections and take one scene per section.
  // Each block uses every page once. Shifting the sections independently
  // in successive blocks visits every such combination exactly once.
  const size=length/target;
  const bands=rangeOf(target).map(i=>{
    const band=shuffled(rangeOf(size,i*size));
    // On a refill line up the previous draw in a single row, so a
    // different row can always open the new deck with no shared scene.
    if(last)band.unshift(band.splice(band.indexOf(last[i]),1)[0]);
    else if(i===0 || i===target-1){
      band.unshift(band.splice(band.indexOf(i===0?0:length-1),1)[0]);
    }
    return band;
  });
  const orders=[];
  for(let block=0;block<size**(target-1);block++){
    const offsets=bands.map((_,i)=>i===0?0:Math.floor(block/size**(i-1))%size);
    const rows=shuffled(rangeOf(size)).map(n=>bands.map((band,i)=>band[(n+offsets[i])%size]));
    const prior=orders.at(-1)||last;
    const cost=row=>prior?row.filter(n=>prior.includes(n)).length:Number(row[0]!==0);
    rows.sort((a,b)=>cost(a)-cost(b));
    orders.push(...rows);
  }
  return orders;
}

function scenePositions(count){
  if(!count)return [[]];
  return scenePositions(count-1).flatMap(row=>rangeOf(count).map(i=>
    [...row.slice(0,i),count-1,...row.slice(i)]));
}

function sequenceChoices(length,target,key) {
  if(!key || key!==sequenceRounds?.key)sequenceRounds={key,levels:new Map()};
  const rounds=sequenceRounds.levels;
  if(!rounds.has(target))rounds.set(target,{orders:[],positions:[],starts:[]});
  const state=rounds.get(target);
  if(!state.orders.length)state.orders=sceneOrders(length,target,state.last);
  const order=state.orders.shift();
  state.last=order;
  // With two cards, both layouts are valid. Avoid teaching an alternating
  // left/right response. With more cards, rotate all unsolved layouts.
  const starts=state.starts;
  const repeated=starts.length===2 && starts[0]===starts[1];
  if(target===2)state.positions=shuffled([[0,1],[1,0]]);
  else if(!state.positions.length){
    state.positions=shuffled(scenePositions(target).filter(row=>row.some((n,i)=>i!==n)));
  }
  const rank=row=>Number(row.join()===state.pattern)+2*Number(repeated && row[0]===starts[1]);
  if(target>2 || repeated)state.positions.sort((a,b)=>rank(a)-rank(b));
  const layout=state.positions.shift();
  state.pattern=layout.join();
  state.starts=[...starts,layout[0]].slice(-2);
  return {order,choices:layout.map(i=>order[i])};
}

function bindSequenceReplay(run){
  const again=app.querySelector('.again');
  const fixed=!run.item.expanded && run.target===4;
  again.innerHTML=icon('replay')+(fixed?'자리 바꾸기':'다른 그림으로');
  const same=document.createElement('button');
  same.className='secondary same-scenes';
  same.innerHTML=icon('picture')+'같은 문제로';
  same.onclick=()=>playSequence({...run,count:0,started:false,won:false,fresh:false});
  again.after(same);
}

function playSequence(run) {
  const { age, item, level, target } = run;
  const { story, expanded } = item;
  const { pages, audioKey } = storyContent(story, age, expanded);
  run.layout ??= sequenceChoices(pages.length,target,age+'-'+audioKey);
  const { choices, order } = run.layout;
  render(`<section class="game sequence-game">
    ${levelHeading(run)}
    <div class="sequence-title">${story.title} · ${expanded ? '그림책' : '짧게'}</div>
    ${lineRow('sequence-order','먼저 일어난 일부터 그림을 눌러요.','prompt')}
    <div class="sequence-picks size-${target}">
      ${choices.map(n => {
        const cell = artCell(story, n, expanded);
        return `<div class="sequence-choice" data-line="${audioKey}-${n}">
          <button class="order-pick" aria-label="${pages[n]}" data-page="${n}">
            <span class="picture ${cell.className}" style="${cell.style}" aria-hidden="true"></span>
            <span class="order-number" aria-hidden="true"></span>
          </button>
          ${listen(audioKey+'-'+n, pages[n])}
        </div>`;
      }).join('')}
    </div>
    <div class="sequence-answer" role="status"></div>
    <div class="sequence-actions">
      <button class="pill hint">${icon('help')}힌트 보기</button>
      <button class="pill reread">${icon('tale')}동화 읽기</button>
      <button class="pill play-scenes" hidden>${icon('play')}이어 보기</button>
      <button class="primary advance" hidden>놀이 마치기 ${icon('next')}</button>
    </div>
  </section>`);
  attachTutorial('sequence');
  bindLevels(run);
  const buttons = [...app.querySelectorAll('.order-pick')];
  const hint = app.querySelector('.hint');
  const status = app.querySelector('.sequence-answer');
  const next = app.querySelector('.advance');
  const reread = app.querySelector('.reread');
  reread.onclick = () => readBook(age, story, expanded, () => playSequence(run));
  next.onclick = () => finishActivity(run);
  const watch=app.querySelector('.play-scenes');
  // Completing the order reflows the pictures and moves focus to playback.
  bindQuestionAdvance(run,app.querySelector('.sequence-game'),watch);
  watch.onclick=()=>readBook(age,story,expanded,()=>playSequence(run),{scenes:order,read:true});

  function complete(){
    status.textContent='이야기 순서를 모두 맞췄어요!';
    const grid=app.querySelector('.sequence-picks');
    order.forEach(n=>grid.append(buttons[choices.indexOf(n)].parentElement));
    hint.hidden=reread.hidden=true;
    watch.hidden=next.hidden=false;
    watch.focus({preventScroll:true});
    watch.scrollIntoView({block:'nearest'});
  }

  function markPlaced(button, page, position) {
    button.classList.remove('suggested');
    button.classList.add('placed');
    button.querySelector('.order-number').textContent = position;
    button.disabled = true;
    button.setAttribute('aria-label', position + '번째, ' + pages[page]);
  }

  function indicate() {
    const expected = buttons[choices.indexOf(order[run.count])];
    expected.classList.add('suggested');
    status.textContent = '노란 테두리 그림을 눌러요.';
    speak(['sequence-help']);
  }
  hint.onclick = indicate;
  buttons.forEach((button, i) => {
    const placed = order.indexOf(choices[i]) + 1;
    if (placed <= run.count) markPlaced(button, choices[i], placed);
    button.onclick = () => {
      if (button.disabled || run.won) return;
      run.started = true;
      if (choices[i] !== order[run.count]) {
        status.textContent = '조금 더 앞에 나온 그림을 찾아봐요.';
        speak(['say-retry']);
        return;
      }
      const position = run.count + 1;
      markPlaced(button, choices[i], position);
      const win = showProgress(run, position);
      if (!win) {
        status.textContent = '맞았어요! 다음 그림은 뭘까요?';
        speak(['say-correct']);
        return;
      }
      complete();
      speak(['sequence-done',win]);
    };
  });
  if(run.won){
    app.querySelector('.mission').classList.add('achieved');
    app.querySelector('.goal-label').textContent=run.fresh?'별 받았어요!':'또 해냈어요!';
    complete();
  } else speak([story.id, 'level-' + level, 'sequence-order']);
}
