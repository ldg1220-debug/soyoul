// All amounts are play money. No purchase, account or persistent balance.
const walletLines={
  'wallet-add':'동전이나 지폐를 눌러서 돈을 모아 봐요. 잘못 골라도 하나씩 되돌릴 수 있어요.',
  'wallet-change':'물건값에 돈을 더해서 낸 돈과 똑같이 맞춰 봐요. 더한 만큼이 거스름돈이에요.',
  'wallet-50':'오십 원','wallet-100':'백 원','wallet-600':'육백 원','wallet-650':'육백오십 원',
  'wallet-1500':'천오백 원','wallet-2000':'이천 원',
  'wallet-undo':'마지막에 놓은 돈을 뺐어요.',
  'wallet-clear':'처음부터 다시 세어 봐요.',
  'wallet-match':'딱 맞았어요. 더한 돈이 얼마인지 살펴봐요.',
  'wallet-price':'물건값은','wallet-paid':'낸 돈은','wallet-coins':'동전을 눌러 가격표와 똑같이 모아 봐요.',
  'wallet-shop':'아래에서 돈을 눌러 물건값을 맞춰 봐요. 여러 가지 방법이 있어요.',
  'wallet-many':'더 많이 놓았어요. 하나씩 빼 봐요.',
  'wallet-next':'장바구니에 쏙! 다음 물건도 만나 봐요.',
  'wallet-done':'세 가지 물건을 다 담았어요. 오늘의 장바구니를 살펴봐요.',
  'wallet-hint':'반짝이는 돈을 한 번 눌러 봐요.',
  'wallet-enough':'목표만큼 모았어요. 장바구니에 담아 볼까요?',
};

const stalls=[
  {name:'동전 모으기',goods:[0,3,9,37,42,50],prices:[200,300,400,500,600,700,800,900]},
  {name:'물건 사기',goods:[12,13,14,15,18,21],prices:[250,350,450,550,650,800,1000,1200,1400,1500]},
  {name:'거스름돈',goods:[20,34,45,57,59,60],prices:[250,350,450,550,650,700,800,900,1200,1400,1500]}
];
const walletAmounts=[50,100,500,1000];
const won=n=>n.toLocaleString('ko-KR')+'원';
const priceClip=n=>choiceAudio.get(n+'원') || 'wallet-'+n;
function shopRound(level){
  const stall=stalls[level];
  const goods=takeQuestions('shop-goods-'+level,stall.goods,3);
  const prices=takeQuestions('shop-price-'+level,stall.prices,3);
  return goods.map((image,i)=>{
    const price=prices[i];
    const paid=level===2?(price>=1000?2000:1000):0;
    const product=pictureWords.flat().find(p=>p.image===image);
    return {product,price,paid};
  });
}
function purseArt(){
  return `<svg class="purse" viewBox="0 0 72 64" aria-hidden="true">
    <g stroke="#853e2e" stroke-width="2.5" stroke-linejoin="round">
      <rect x="5" y="16" width="60" height="40" rx="9" fill="#ad4d42"/>
      <path d="M19 27 14 11 49 3l6 21" fill="#8ee7c7" stroke="#188470"/>
      <circle cx="37" cy="17" r="7" fill="#efffc6" stroke="#188470"/>
      <circle cx="52" cy="19" r="12" fill="#ffcd4d"/><circle cx="52" cy="19" r="8" fill="#ffe787" stroke="#f4a936"/>
      <rect x="4" y="21" width="62" height="38" rx="8" fill="#f58861"/>
      <path fill="none" stroke="#fff1bc" d="M10 28h48M11 52h47" stroke-dasharray="4 3"/>
      <path fill="#ffcf67" d="M68 33H52a7 7 0 0 0 0 14h16z"/>
      <circle cx="53" cy="40" r="2" fill="#914a3e"/>
    </g>
    <path fill="#fff3d7" d="M25 47 17 39C12 32 21 28 25 34 30 28 38 33 33 39Z"/>
  </svg>`;
}

// The same money tray is used for open counting, exact amounts and change.
// The child still chooses an answer on the original question.
function openWallet(trigger,initial,problem){
  const panel=document.createElement('dialog');
  panel.className='wallet-panel';
  panel.setAttribute('aria-labelledby','wallet-title');
  const shop=!problem;
  let level=initial,goods,ticket=0;
  const trays=[null,null,null];
  const one=s=>panel.querySelector(s);
  const close=()=>{
    stopAudio();
    panel.close();
    panel.remove();
    trigger.focus({preventScroll:true});
  };
  panel.oncancel=e=>{e.preventDefault();close();};
  document.body.append(panel);

  function draw(announce=true){
    if(shop){
      // Changing the challenge and back preserves this basket and its money.
      const tray=trays[level]??={items:shopRound(level),position:0};
      goods=tray.items;
      ticket=tray.position;
    }
    panel.dataset.shop=level;
    const row=shop?goods[ticket]:problem;
    const done=!row;
    const change=!!row?.paid;
    const guide=done?'wallet-done':change?'wallet-change':!shop?'wallet-add':level?'wallet-shop':'wallet-coins';
    panel.innerHTML=`
      <div class="wallet-head"><h2 id="wallet-title">${purseArt()}${shop?'가게 놀이':'놀이 지갑'}</h2>
        ${listen(guide,'놀이 방법')}<button class="pill wallet-exit" autofocus>돌아가기</button>
      </div>
      ${shop?`<div class="wallet-level" role="group" aria-label="가게 놀이 난이도">
        ${stalls.map((s,i)=>`<button aria-pressed="${level===i}">${s.name}</button>`).join('')}
      </div>`:''}
      <div class="wallet-work"></div>`;
    one('.wallet-exit').onclick=close;
    panel.querySelectorAll('.wallet-level button').forEach((b,i)=>b.onclick=()=>{
      if(i===level)return;
      level=i;
      draw();
      one('.wallet-level [aria-pressed=true]').focus({preventScroll:true});
    });
    const work=one('.wallet-work');
    const tell=one('.wallet-head .listen');
    tell.onclick=()=>speak([guide],tell);
    if(done){
      work.innerHTML=`<div class="wallet-finish">
        <h3 tabindex="-1">${icon('star')} 나의 장바구니</h3>
        <div class="bag-picks">${goods.map(({product,price})=>
          `<div>${studyImage(product.image)}<span>${product.word}</span>${won(price)}</div>`).join('')}</div>
        <p>세 가지를 다 담았어요!</p>
        <button class="primary shop-again">${icon('replay')}한 번 더</button></div>`;
      one('.shop-again').onclick=()=>{
        trays[level]=null;
        draw();
        one('.wallet-level [aria-pressed=true]').focus();
      };
      one('h3').focus();
      if(announce)speak([guide]);
      return;
    }
    const coins=level===0 && shop?[100,500]:walletAmounts;
    const target=change?row.paid-row.price:shop?row.price:null;
    // Stored only in this window's in-progress puzzle, never in the bank.
    const pile=row.pile??=[];
    const prompts=shop?[row.product.sound,'wallet-price',priceClip(row.price),
      ...(change?['wallet-paid',priceClip(row.paid)]:[]),guide]:[problem.voice,guide];
    tell.onclick=()=>speak(prompts,tell);
    work.innerHTML=`
      <div class="wallet-goal">
        ${shop?`<div class="wallet-product">
            ${studyImage(row.product.image)}<span>${row.product.word}<b>${won(row.price)}</b></span>
            ${change?`<span>낸 돈<b>${won(row.paid)}</b></span>`:''}</div>`:
          `<div class="wallet-label">${row.caption}</div>`}
        ${shop?`<div class="bag-track" role="img" aria-label="세 가지 중 ${ticket}개 담음">
          ${goods.map((q,i)=>`<span aria-hidden="true">${i<ticket?studyImage(q.product.image):i+1}</span>`).join('')}</div>`:''}
        <div class="wallet-note">${change?'물건값에 거스름돈을 더해요':shop?'가격표만큼 돈을 놓아요':'놀이 돈을 눌러 세어 봐요'}</div>
      </div>
      <div class="wallet-tray">
        <div class="wallet-sum" role="status" aria-atomic="true"></div>
        <div class="wallet-money">
          ${coins.map(n=>`<button class="cash" data-value="${n}" aria-label="${won(n)} 놓기">
            <span class="piece">${n}</span><small>${won(n)}</small><b></b></button>`).join('')}
        </div>
        <div class="wallet-tools">
          <button class="take-back">${icon('replay')}하나 빼기</button>
          <button class="reset-wallet">다시 세기</button>
          ${target?'<button class="suggest">힌트</button>':''}
        </div>
        ${shop?`<button class="shop-next" disabled>장바구니에 담기 ${icon('next')}</button>`:''}
      </div>`;
    const undo=one('.take-back'),reset=one('.reset-wallet'),next=one('.shop-next'),hint=one('.suggest');
    const money=[...panel.querySelectorAll('.cash')];
    const total=()=>pile.reduce((a,b)=>a+b,0);
    function update(){
      const amount=total();
      const exact=amount===target,over=target && amount>target;
      work.classList.toggle('balanced',exact);
      const sum=one('.wallet-sum');
      sum.innerHTML=`<span>${change?'거스름돈':'놓은 돈'} <b>${won(amount)}</b></span>`+
        (change?`<small>${won(row.price)} ＋ ${won(amount)} ＝ ${won(row.price+amount)}</small>`:'')+
        (target?`<span class="wallet-result">${exact?'딱 맞아요!':over?'하나씩 빼 봐요':'더 놓아 봐요'}</span>`:'');
      for(const b of money){
        const n=Number(b.dataset.value),count=pile.filter(v=>v===n).length;
        b.querySelector('b').textContent=count?'×'+count:'';
        b.setAttribute('aria-label',won(n)+' 놓기, 지금 '+count+(n===1000?'장':'개'));
      }
      panel.querySelectorAll('.suggested-money').forEach(el=>el.classList.remove('suggested-money'));
      undo.disabled=reset.disabled=!pile.length;
      if(next)next.disabled=!exact;
      if(hint)hint.disabled=exact;
    }
    for(const b of money)b.onclick=()=>{
      const n=Number(b.dataset.value);
      pile.push(n);
      update();
      const amount=total();
      speak([priceClip(n),...(amount===target?[shop?'wallet-enough':'wallet-match']:
        target && amount>target?['wallet-many']:[])]);
    };
    undo.onclick=()=>{pile.pop();update();speak(['wallet-undo']);};
    reset.onclick=()=>{pile.length=0;update();speak(['wallet-clear']);};
    if(hint)hint.onclick=()=>{
      const left=target-total();
      const action=left<0?undo:money.filter(b=>Number(b.dataset.value)<=left).at(-1);
      action.classList.add('suggested-money');
      action.focus({preventScroll:true});
      speak(left<0?['wallet-many']:['wallet-hint',priceClip(+action.dataset.value)]);
    };
    if(next)next.onclick=()=>{
      if(total()!==target)return;
      ++trays[level].position;
      draw(false);
      if(ticket===goods.length)speak(['wallet-done']);
      else {
        one('.cash').focus({preventScroll:true});
        speak(['wallet-next',goods[ticket].product.sound,'wallet-price',priceClip(goods[ticket].price),
          ...(change?['wallet-paid',priceClip(goods[ticket].paid)]:[])]);
      }
    };
    update();
    if(announce)speak(prompts);
  }
  draw(false);
  panel.showModal();
  one('.wallet-head .listen').click();
}
