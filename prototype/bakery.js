// Each topping uses the same drawing on the tray, cake, ticket and tutorial.
const bakeryNames=['딸기','블루베리','귤','초콜릿','별 과자','키위'];
const bakeryShapes=[
  `<path fill="#bd3542" d="M16 37C15 13 53 7 73 18C101 33 77 72 60 88Q49 97 38 86Q14 66 16 37"/>
    <path fill="#fa5253" d="M16 35C22 12 58 10 75 25Q90 43 56 80Q49 89 37 80Q11 56 16 35"/>
    <path fill="#ff8a6a" d="M22 50C15 33 31 23 40 28Q24 40 31 60Z"/>
    <path fill="#349864" stroke="#277345" stroke-width="2" d="M47 17L41 4Q48 1 53 15Q70 3 77 16L61 21L72 34Q58 35 51 26Q45 37 31 35L39 21L21 20Q27 8 47 17Z"/>
    <path fill="#90d36b" d="M46 19L33 15L27 17L40 20L36 29L45 24L50 20L63 28L58 20L69 15L55 17Z"/>
    ${[[35,43],[51,39],[69,41],[44,57],[59,55],[51,71],[30,56],[65,65]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="2.2" ry="3.3" fill="#fff3ad"/>`).join('')}`,
  `<path fill="#529362" d="M52 45Q51 8 86 10Q82 45 52 45"/><path fill="#8cc575" d="M54 42L84 13Q57 12 54 42"/>
    ${[[35,36],[67,53],[35,65]].map(([x,y])=>`<g transform="translate(${x} ${y})">
    <circle r="25" fill="#424071"/><circle r="21.5" cx="-2" cy="-2" fill="#6260b5"/>
    <circle r="15" cx="-5" cy="-5" fill="#8186d6"/>
    <path d="M-16-7Q-13-16-6-16" fill="none" stroke="white" stroke-width="4" stroke-linecap="round" opacity=".76"/>
    <path fill="#35356c" d="M0-10L5-5 13-6 10 2 14 8 5 7 -1 12 -2 4 -9 1 -2-3Z"/></g>`).join('')}`,
  `<g transform="rotate(-22 50 50)">
    <path fill="#ff9935" stroke="#d36d27" stroke-width="3" d="M5 38Q7 30 13 30H87Q95 30 95 38A45 46 0 0 1 5 38Z"/>
    <path fill="#fff5c8" d="M9 36H91A41 41 0 0 1 9 36Z"/>
    ${rangeOf(5).map(i=>`<path fill="${i%2?'#ffa21e':'#ffbc36'}" d="M55 39L85 39Q86 49 80 56L54 41Z" transform="rotate(${36*i} 50 36)"/>`).join('')}
    <path stroke="white" opacity=".62" d="M20 46l3 6M34 57l5 5M50 62v5M69 55l-4 6" stroke-width="4" stroke-linecap="round"/></g>`,
  `<g transform="rotate(-19 50 50)">
    <rect x="14" y="14" width="72" height="77" rx="9" fill="#542e30"/>
    ${rangeOf(4).map(i=>`<g transform="translate(${16+i%2*35} ${13+Math.floor(i/2)*35})">
      <rect width="33" height="33" rx="4" fill="#7e4334"/>
      <rect x="5" y="5" width="21" height="20" rx="3" fill="#ac6550"/>
      <path fill="#d8936d" d="M1 2H32L26 7H7L6 25L1 31Z"/></g>`).join('')}</g>`,
  `<path fill="#de8533" stroke="#af5d32" stroke-width="3" d="M43 16Q50 3 57 16L68 34L87 37Q96 40 89 50L73 67L74 86Q72 96 63 90L49 82L30 91Q21 92 23 81L25 66L10 49Q2 37 16 34L34 31Z"/>
    <path fill="#ffcf5a" stroke="#ffed9a" stroke-linejoin="round" stroke-width="6" d="M50 15L65 36L87 40L68 58L69 82L49 72L28 82L31 58L13 40L37 36Z"/>
    <path stroke="#774028" stroke-width="5" stroke-linecap="round" fill="none" d="M37 46v4M61 46v4M44 58q6 6 12 0"/>`,
  `<circle cx="50" cy="52" r="42" fill="#8c572a"/><circle cx="50" cy="47" r="41" fill="#91c54b"/>
    <circle cx="50" cy="47" r="32" fill="#c7df61"/>
    ${rangeOf(12).map(i=>`<g transform="rotate(${i*30} 50 47)"><path fill="#e2ec86" d="M45 47L49 13L54 47Z"/>
      <ellipse cx="50" cy="28" rx="1.9" ry="3.3" fill="#4c402a"/></g>`).join('')}
    <ellipse cx="50" cy="47" rx="11" ry="14" fill="#fff7ce"/>`
];
function bakeryPiece(i) {
  return `<svg class="topping" viewBox="0 0 100 100" aria-hidden="true">${bakeryShapes[i]}</svg>`;
}

// The class chooses the cake. A child can change the number of spaces
// independently, without losing their theme or their choice of hero.
const cakeFlavours=[
  ['딸기 꽃밭','#fff2de','#ffdde0','#ff969c','#be4862','#fff7d5','#c3eede'],
  ['햇살 소풍','#fffef3','#ffefcc','#ffd389','#e48159','#fff0bf','#b1e1ed'],
  ['달빛 초코','#b56f55','#995846','#673641','#492136','#f7c285','#bdb7ea']
];
function cakeBase(age) {
  const [,icing,shade,glaze,jam,crumb,plate]=cakeFlavours[age];
  const piping=(x,y)=>`<g transform="translate(${x} ${y})">
    <ellipse rx="14" ry="13" cy="4" fill="${jam}" opacity=".35"/>
    <path d="M-13 3Q-13-8-6-8Q-2-16 7-12Q6-8 11-6C24 13-12 20-13 3" fill="${age===2?'#edba8e':'#fff8e7'}"/>
    <path d="M-11 1Q-3 1 0-11M-5 9Q8 4 7-6" stroke="white" stroke-width="3" stroke-linecap="round" fill="none"/>
  </g>`;
  // Match the playable grid in the play area and party preview.
  return `<svg class="sponge" viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true">
    <rect x="6" y="75" width="588" height="518" rx="98" fill="#533825" opacity=".16"/>
    <rect x="6" y="60" width="588" height="512" rx="94" fill="${plate}" stroke="#fffdf3" stroke-width="9"/>
    <rect x="18" y="55" width="564" height="482" rx="76" fill="#8e3534" opacity=".24"/>
    <rect x="26" y="46" width="548" height="491" rx="72" fill="${jam}"/>
    <rect x="26" y="44" width="548" height="479" rx="70" fill="${crumb}"/>
    <rect x="26" y="40" width="548" height="454" rx="64" fill="${jam}"/>
    <rect x="26" y="32" width="548" height="449" rx="64" fill="${icing}"/>
    <rect x="26" y="26" width="548" height="437" rx="63" fill="${glaze}"/>
    ${rangeOf(14).map(i=>`<rect x="${56+35*i}" y="400" width="35" height="${i%3===0?90:i%2?65:75}" rx="17" fill="${glaze}"/>`).join('')}
    <rect x="26" y="23" width="548" height="416" rx="63" fill="${shade}"/>
    <rect x="34" y="29" width="532" height="400" rx="61" fill="${icing}"/>
    ${rangeOf(16).map(i=>piping(75+i*30,29)+piping(75+i*30,439)).join('')}
    ${rangeOf(11).map(i=>piping(34,79+i*31)+piping(566,79+i*31)).join('')}
    ${[0,1].map(i=>`<g transform="translate(${i*600} 0) scale(${i?-1:1} 1)">${piping(46,47)+piping(46,414)}</g>`).join('')}
    ${rangeOf(18).map(i=>`<ellipse cx="${95+i*24}" cy="505" rx="3" ry="2.5" fill="#d79049"/>`).join('')}
    ${rangeOf(7).map(i=>`<g transform="translate(${108+i*64} 549) scale(.47)">
      ${age===2?'<path fill="#fff4a0" d="M0-20L6-6 22-5 10 6 13 22 0 11 -14 22 -10 5 -22-6 -6-7Z"/>':
    age===0?'<path fill="#ff6978" d="M0 16C-49-12-12-32 0-14C15-32 44-12 0 16"/>':
    '<circle r="16" fill="#ffda4b" stroke="#fff0bc" stroke-width="5"/>'}</g>`).join('')}
  </svg>`;
}

function bakeryPlay(area,update,run) {
  const {age,level}=run;
  const cols=level+3,rows=level+2;
  const pieces=Array(cols*rows).fill(null);
  const art=bakeryNames.map((_,i)=>bakeryPiece(i));
  const actions=app.querySelector('.play-actions');
  const tray=app.querySelector('.palette');
  const history=[];
  area.dataset.taste=age;
  area.setAttribute('role','group');
  area.setAttribute('aria-label',cakeFlavours[age][0]+' 케이크');
  area.style.setProperty('--columns',cols);
  area.style.setProperty('--rows',rows);
  area.innerHTML=cakeBase(age)+`<div class="topping-spaces">${pieces.map(()=>'<button></button>').join('')}</div>
    <span class="drag-bloom" hidden></span>`;
  const cells=[...area.querySelectorAll('button')];
  tray.innerHTML=art.map((svg,i)=>`<button aria-label="${bakeryNames[i]}" aria-pressed="${i===0}">${svg}</button>`).join('');
  area.after(tray);
  const tools=document.createElement('div');
  tools.className='cake-tools';
  tools.innerHTML=`<button class="pill request-cake" aria-expanded="false">
    <svg class="chef" viewBox="-101 -126 200 164" aria-hidden="true">${forestAnimal(false,'wave',false)}</svg>보리의 주문</button>
    <button class="pill light-cake" disabled>${candle()}촛불 놀이</button>
    <div class="ticket" hidden><div class="cake-list" role="status"></div>
      <button class="pill new-ticket" aria-label="다른 주문">${icon('replay')}다른 주문</button>
    </div>`;
  tray.after(tools);
  const party=tools.querySelector('.light-cake');
  const offer=tools.querySelector('.request-cake');
  const ticket=tools.querySelector('.ticket');
  const list=tools.querySelector('.cake-list');
  const undo=document.createElement('button');
  undo.className='pill undo';
  undo.textContent='되돌리기';
  undo.disabled=true;
  actions.querySelector('.done').before(undo);
  let order=null;
  function request() {
    const amounts=[[2,1],[3,2,1],[4,3,2,1]][level];
    // Six possible main toppings. Shuffle the other toppings independently.
    const main=takeQuestions('bakery-main-'+level,rangeOf(6),1)[0];
    const others=shuffled(rangeOf(6).filter(i=>i!==main));
    order=amounts.map((n,i)=>[i?others[i-1]:main,n]);
    showOrder();
    speak([ticket.classList.contains('served')?'bakery-yes':'bakery-open']);
  }
  function showOrder() {
    ticket.hidden=!order;
    offer.setAttribute('aria-expanded',!!order);
    if (!order) return;
    let met=true;
    list.innerHTML=order.map(([k,n])=>{
      const got=pieces.filter(v=>v===k).length;
      if(got<n) met=false;
      return `<span role="img" class="ticket-item ${got>=n?'served':''}"
        aria-label="${bakeryNames[k]} ${n}개 중 ${Math.min(n,got)}개">
        ${art[k]}<b>${got>=n?'✓':got+'/'+n}</b>
        <span class="portion">${rangeOf(n).map(i=>`<i class="${i<got?'filled':''}"></i>`).join('')}</span></span>`;
    }).join('');
    ticket.classList.toggle('served',met);
    if(met)list.insertAdjacentHTML('beforeend','<span class="ticket-end">다 모았어요!</span>');
  }
  offer.onclick=()=>{
    if(!order)return request();
    order=null;
    showOrder();
    speak(['bakery-free']);
  };
  tools.querySelector('.new-ticket').onclick=request;
  tools.after(ticket);
  party.onclick=()=>showCakeParty(pieces,age,cols,rows,party);
  function draw(i) {
    const value=pieces[i];
    const cell=cells[i];
    cell.dataset.value=value===null?'':String(value);
    cell.innerHTML=value===null?'':art[value];
    cell.setAttribute('aria-label',(i+1)+'번 '+(value===null?'올릴 자리':bakeryNames[value]));
  }
  function change(moves,save=true) {
    const served=ticket.classList.contains('served');
    if(save)history.push(moves.map(([i])=>[i,pieces[i]]));
    for(const [i,v] of moves) {
      pieces[i]=v;
      draw(i);
    }
    undo.disabled=!history.length;
    const count=pieces.filter(v=>v!==null).length;
    party.disabled=!count;
    const awarded=run.won;
    showOrder();
    const freshlyServed=order && !served && ticket.classList.contains('served');
    update(count);
    if(freshlyServed && awarded===run.won)speak(['bakery-yes']);
    if(save)popSound();
  }
  undo.onclick=()=>{if(history.length)change(history.pop(),false);};
  cells.forEach((_,i)=>draw(i));
  bindDecorations({brushes:[...tray.children],cells,art,values:pieces,voice:'bakery',change,
    ghost:area.querySelector('.drag-bloom')});
}

function candle() {
  return `<svg class="cake-candle" viewBox="0 0 64 148" aria-hidden="true">
    <ellipse cx="32" cy="135" rx="30" ry="9" fill="#582e3a38"/>
    <rect x="15" y="55" width="34" height="81" rx="8" fill="#ff6a7f" stroke="#aa494a" stroke-width="3"/>
    <path d="M16 86L48 62M16 116L48 92M32 134L48 122" stroke="#fff6f4" stroke-width="11"/>
    <path d="M32 55V40" stroke="#532e23" stroke-width="5"/>
    <g class="flame" fill="#ff853c">
      <path d="M33 3C30 17 10 22 15 38C23 57 53 50 49 30Q48 23 33 3Z" stroke="#ffe4a0" stroke-width="4"/>
      <path fill="#ffed88" d="M32 22Q12 47 32 47C41 47 44 38 32 22"/>
    </g></svg>`;
}
function showCakeParty(pieces,age,cols,rows,trigger) {
  // The cake shown at the table is a static copy. Blowing out the candle is
  // a button press. It uses no microphone and never changes the play score.
  const modal=document.createElement('dialog');
  modal.className='cake-party';
  modal.setAttribute('aria-labelledby','party-title');
  const confetti=rangeOf(16).map(i=>`<i style="left:${(i*37+2)%98}%;top:${i*19%35+3}%;--tilt:${i*43}deg;--delay:${i%5*.08}s"></i>`).join('');
  modal.innerHTML=`<div class="party-head">
      <h2 id="party-title" role="status">촛불을 꺼 볼까요?</h2>
      ${listen('bakery-light','촛불 놀이')}
      <button class="pill leave-table">닫기</button></div>
    <div class="party-table" aria-hidden="true">
      <svg viewBox="0 0 500 280" class="party-friends">
        <g transform="translate(126 182)">${forestAnimal(true,'wave',false)}</g>
        <g transform="translate(387 182) scale(-1 1)">${forestAnimal(false,'wave',false)}</g>
      </svg>
      <div class="party-cake" style="--columns:${cols};--rows:${rows}">
        ${cakeBase(age)}
        <div class="topping-spaces">${pieces.map(v=>`<span>${v===null?'':bakeryPiece(v)}</span>`).join('')}</div>
      </div>${candle()}<div class="sprinkles">${confetti}</div>
    </div>
    <div class="party-actions"><button class="primary puff" autofocus>후 불기</button>
      <button class="secondary decorate-more">더 꾸미기</button></div>`;
  document.body.append(modal);
  const puff=modal.querySelector('.puff');
  const speaker=modal.querySelector('.listen');
  const narrate=()=>speak([modal.classList.contains('wished')?'bakery-party':'bakery-light'],speaker);
  speaker.onclick=narrate;
  puff.onclick=()=>{
    const out=modal.classList.toggle('wished');
    modal.querySelector('h2').textContent=out?'함께 먹자!':'촛불을 꺼 볼까요?';
    puff.textContent=out?'다시 켜기':'후 불기';
    if(out)popSound();
    stopAudio();
    narrate();
  };
  function leave() {
    stopAudio();
    modal.close();
    modal.remove();
    trigger.focus({preventScroll:true});
  }
  modal.oncancel=e=>{e.preventDefault();leave();};
  modal.querySelector('.leave-table').onclick=leave;
  modal.querySelector('.decorate-more').onclick=leave;
  modal.showModal();
  stopAudio();
  narrate();
}
