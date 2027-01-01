// No writes. Six fixed tickets let two people try the same examples.
// Further rounds use the application's rotating question deck.
const stamps=new Set();
const tickets=[[2,3,0],[5,-2,6],[6,3,20],[10,-4,13],[8,5,35],[13,-5,31]];
const item={id:'sums',mode:'math',title:'더하고 빼기'};
function showHome(){
  setScreen(true);
  opened('','그림 기차에 짐을 싣거나 내려요. 눌러도 되고 끌어 놓아도 돼요.');
  render(`<section class="trip"><h1 tabindex="-1">그림 기차</h1>
    <svg viewBox="0 0 360 64" aria-hidden="true">${railScene()}</svg>
    <p>기차에 짐을 실어 볼까요? 내려 볼까요?</p>
    <nav aria-label="식 고르기">${tickets.map(([a,b,image],i)=>
      `<button data-trip="${i}" class="route${Math.floor(i/2)}">
        ${studyImage(image)}
        <span>${a} ${b>0?'+':'−'} ${Math.abs(b)}
        <small>${b>0?'싣기':'내리기'}${stamps.has(i)?' · 해냈어요':''}</small></span>
      </button>`).join('')}</nav>
    <h2>새 문제 풀기</h2>
    <div class="choose-trip">${[5,10,20].map((n,i)=>`<button class="pill" data-batch="${i}">${n}까지</button>`).join('')}</div>
    </section>`);
  app.querySelectorAll('[data-trip]').forEach((button,i)=>button.onclick=()=>{
    const [a,n,image]=tickets[i], level=Math.floor(i/2);
    const ask=n>0?'plus':'minus', b=Math.abs(n), answer=a+n;
    const clips=Object.fromEntries(rangeOf(21).map(k=>[k,'num-'+k]));
    const expr=a+(n>0?' + ':' − ')+b;
    const row={ask,answer,clips,icon:image,columns:5,counters:Math.max(a,answer),divide:a,crossed:Math.max(0,-n),
      intro:[clips[a],'op-'+ask,clips[b]],sample:[clips[answer]],equation:expr+' = ?',
      hint:courseLines['hint-'+ask],explain:expr+' = '+answer};
    trip(level,variedOptions([row],rangeOf([6,11,21][level]),level+2),i);
  });
  app.querySelectorAll('[data-batch]').forEach((button,level)=>button.onclick=()=>{
    trip(level,spreadChoices(studyNumbers('sums',level,level,level+3)));
  });
}
function trip(level,rows,ticket){
  setScreen(false);
  playCourse({item,level,age:level,target:rows.length,count:0,ticket},rows);
  if(ticket!==undefined)app.querySelector('.open-freight').click();
}
function levelHeading(run){
  return `<h1 tabindex="-1">더하고 빼기</h1><div role="status" class="progress">${run.count} / ${run.target}</div>`;
}
function showProgress(run,count){
  run.count=count;
  app.querySelector('.progress').textContent=count+' / '+run.target;
  if(count!==run.target)return;
  run.won=true;
  run.fresh=run.ticket!==undefined && !stamps.has(run.ticket);
  if(run.ticket!==undefined)stamps.add(run.ticket);
}
function finishActivity(){
  showHome();
}
