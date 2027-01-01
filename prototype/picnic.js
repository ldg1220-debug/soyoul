// The practice dialog, menu and play room share the same drawings. No clocks,
// scores or persistent history. Only the play room draws from the picture deck.
function picnicWord(id) {
  return pictureWords.flat().find(row=>row.image===id);
}

function picnicLawn(fruit) {
  const blooms=[[24,256,.74],[56,270,.42],[453,242,.6],[421,265,.43],[388,274,.32]];
  return `<svg class="picnic-lawn" viewBox="0 0 480 290" preserveAspectRatio="none" aria-hidden="true">
    <path fill="#fffefa" d="M90 56Q70 52 83 35Q91 25 104 30C114 2 147 7 155 28Q186 20 179 49Q165 63 90 56M310 49C284 49 289 30 306 29Q316 5 342 23Q365 19 361 37Q363 54 310 49"/>
    ${fruit?'':`<g transform="translate(240 31) scale(.72)">${forestSun()}</g>`}
    <path fill="#acd986" d="M0 148Q78 85 216 158Q386 81 480 132V290H0"/>
    <path fill="#84c18c" d="M0 138Q82 113 240 178Q374 108 480 165V290H0"/>
    ${[-1,1].map(d=>`<g transform="translate(${d<0?480:0} 0) scale(${d} 1)">
      <path fill="#b77948" d="M7 36Q35 132 6 193H47Q29 146 46 56Z"/>
      <path fill="#63ad72" d="M0 106Q36 128 49 88Q91 92 84 49Q117 44 112 0H0Z"/>
      <path fill="#8ecc65" d="M0 89Q29 103 39 63Q73 73 74 33Q106 29 97 0H0Z"/>
      <path stroke="#cae886" stroke-width="6" stroke-linecap="round" d="M16 35l4 7m9-23-4 6m33-7-4 7"/>
    </g>`).join('')}
    <path fill="${fruit?'#cae996':'#d8edad'}" d="M0 178Q212 154 480 185V290H0Z"/>
    <path fill="#a8dc83" d="M0 227Q57 185 147 221T480 202V290H0Z"/>
    <ellipse cx="240" cy="250" rx="167" ry="16" fill="#59883e" opacity=".2"/>
    ${blooms.map(([x,y,k],i)=>stageFlower(x,y,k,i%2?'#fffdf0':'#ff8e8c')).join('')}
  </svg>`;
}

function picnicDoor(i) {
  const badge=[
    forestHeart(),
    '<path fill="#ffd64c" stroke="#af6c24" stroke-width="2" d="M0-26 8-9 26-7 13 7 16 24 0 15-17 24-13 6-26-7-8-10Z"/>',
    rangeOf(5).map(n=>`<circle transform="rotate(${72*n})" cy="-15" r="11" fill="#ff997f"/>`).join('')+'<circle r="10" fill="#ffdc45"/>',
  ][i];
  return `<span class="porch" aria-hidden="true"><span class="wood-door">
      <svg viewBox="-45 -45 90 90"><circle r="35" fill="#fff9dd" stroke="#84472160" stroke-width="5"/>${badge}</svg>
    </span></span>`;
}

function picnicUnpack(id,demo=false) {
  return `<button class="unpack" ${demo?'data-pick="0"':''} aria-label="${picnicWord(id).word} 꺼내기">${studyImage(id)}</button>`;
}

function picnicBasket(ids, mode) {
  return `<span class="basket" role="group" aria-label="과일 바구니">
    <span class="weave" aria-hidden="true"></span>
    <span class="basket-row">${ids.map(id=>`<span class="basket-seat">${mode==='cover'?studyImage(id):mode==='back'?picnicUnpack(id,true):''}</span>`).join('')}</span>
    <span class="basket-band" aria-hidden="true"></span>
  </span>`;
}

function picnicCover(item) {
  const fruit=item.id==='fruit';
  const drawing=fruit?picnicBasket(item.cover,'cover'):item.cover.map((id,i)=>
    `<span class="cabin ${i?'':'hiding'}">${i?studyImage(id):''}${picnicDoor(i)}</span>`).join('');
  return `<span class="little-cover art-${item.id} picnic" aria-hidden="true">${picnicLawn(fruit)}${drawing}</span>`;
}

function picnicField(fruit,ids,demo) {
  return `<div class="picnic ${fruit?'orchard':'hideout'}" role="group" aria-label="${fruit?'과일 담기':'동물 찾기'}">
    ${picnicLawn(fruit)}
    <div class="picnic-row">${ids.map((id,i)=>`<button class="little-token ${fruit?'harvest':'cabin hiding'}${demo==='back'?' picked':''}"
      ${demo==='start'?'data-pick="0"':demo==='back'?'disabled':''} aria-label="${fruit?picnicWord(id).word+' 담기':['하트','별','꽃'][i]+' 문 열기'}">
      ${fruit?studyImage(id):picnicDoor(i)}
    </button>`).join('')}</div>
    ${fruit?picnicBasket(ids,demo):''}
  </div>`;
}

// Keep the drag proxy inside the active dialog when rehearsing. Hit testing
// uses the finger/pen position, independent of the picture floating above it.
function bindBasketDrag(field,ids) {
  bindPictureDrop(field,'.harvest','.basket',i=>studyImage(ids[i]));
}

function bindPictureDrop(field,source,destination,draw) {
  const basket=field.querySelector(destination);
  const ghost=document.createElement('span');
  ghost.className='carry-fruit';
  ghost.setAttribute('aria-hidden','true');
  field.append(ghost);
  bindPieceInput(field,{
    buttons:field.querySelectorAll(source),ghost,targets:()=>[basket],
    draw:(_,i)=>draw(i),drop:button=>button.click(),lift:stopAudio
  });
}

function openCabin(button,id) {
  const {word}=picnicWord(id);
  button.classList.remove('hiding');
  button.insertAdjacentHTML('afterbegin',studyImage(id));
  button.setAttribute('aria-label',word+' 다시 듣기');
}

// Keep the two friends' proportions, clothes and pointing direction from
// the forest and juice shop. The child can give every fruit to either one.
const snackFriends=['토리','보리'];
function snackFriend(i,happy=false){
  return `<svg class="snack-friend" viewBox="-111 -184 222 280" aria-hidden="true">
    <g transform="scale(${i?-1:1} 1)">${forestAnimal(!i,happy?'wave':'',false)}
    ${happy?`<g class="snack-heart" transform="translate(84 -140) scale(.9)">${forestHeart()}</g>`:''}</g>
  </svg>`;
}

function snackBoard(ids,demo=false){
  return `<div class="picnic snack-board" role="group" aria-label="과일 나눠 먹기">
    ${picnicLawn(true)}
    <div class="snack-pals">${snackFriends.map((name,i)=>`<button class="snack-pal" ${demo?`data-pick="${i}"`:''}
      aria-label="${name}에게 주기">${snackFriend(i)}</button>`).join('')}</div>
    <div class="snack-cloth">${ids.map(id=>`<button class="snack-plate" aria-label="${picnicWord(id).word} 고르기" aria-pressed="false">
      ${studyImage(id)}${icon('replay')}</button>`).join('')}</div>
    <span class="carry-fruit" aria-hidden="true"></span>
  </div>`;
}

// Source indices follow the actual basket. Returning or rehearsing never
// draws from the deck. An empty plate is itself a large undo button.
function bindSnackTable(field,ids,sayLine,change){
  const plates=[...field.querySelectorAll('.snack-plate')];
  const pals=[...field.querySelectorAll('.snack-pal')];
  const owner=ids.map(()=>null),turns=[0,0];
  let selected=-1;
  const next=()=>selected<0?owner.indexOf(null):selected;
  function refresh(){
    const first=next();
    field.classList.toggle('shared-all',first<0);
    plates.forEach((plate,i)=>{
      const given=owner[i]!==null;
      plate.classList.toggle('empty',given);
      const word=picnicWord(ids[i]).word;
      plate.setAttribute('aria-label',given?snackFriends[owner[i]]+'에게 준 '+word+' 다시 놓기':word+' 고르기');
      if(given)plate.removeAttribute('aria-pressed');
      else plate.setAttribute('aria-pressed',selected===i);
    });
    pals.forEach((pal,i)=>{
      pal.disabled=first<0;
      pal.setAttribute('aria-label',first<0?snackFriends[i]:snackFriends[i]+'에게 '+picnicWord(ids[first]).word+' 주기');
      if(!owner.includes(i) && pal.querySelector('.snack-heart'))pal.innerHTML=snackFriend(i);
    });
  }
  function give(i,friend){
    if(i<0 || owner[i]!==null)return;
    const pal=pals[friend], keyboard=document.activeElement?.matches(':focus-visible') && field.contains(document.activeElement);
    owner[i]=friend;
    selected=-1;
    const clip='little-'+(turns[friend]++%2?'yum':'thanks')+'-'+(friend?'bori':'tori');
    pal.innerHTML=snackFriend(friend,true)+`<span class="snack-bite" aria-hidden="true">${studyImage(ids[i])}</span>`;
    refresh();
    if(keyboard)(next()<0?plates[i]:pal).focus({preventScroll:true});
    sayLine(clip,snackFriends[friend]+' · '+littleLines[clip]);
    change(true,friend,clip);
    popSound();
  }
  function restore(i,quiet=false){
    field.dispatchEvent(new Event('interrupt'));
    if(i===undefined)owner.fill(null);
    else owner[i]=null;
    selected=-1;
    refresh();
    if(!quiet)sayLine('little-refill');
    change(owner.some(n=>n!==null));
  }
  bindPieceInput(field,{
    // A friend is also a tap source. Native clicks alone lose the child's
    // second finger when a resting palm already owns the primary pointer.
    buttons:[...plates,...pals],ghost:field.querySelector('.carry-fruit'),
    targets:b=>b.matches('.snack-plate:not(.empty)')?pals:[],
    draw:(_,i)=>studyImage(ids[i]),lift:stopAudio,
    drop:(button,target)=>give(plates.indexOf(button),pals.indexOf(target))
  });
  plates.forEach((plate,i)=>plate.onclick=()=>{
    if(field.querySelector('.piece-held'))return;
    if(owner[i]!==null)return restore(i);
    selected=selected===i?-1:i;
    refresh();
    if(selected<0)sayLine('little-offer');
    else sayLine('little-pick',undefined,picnicWord(ids[i]).sound);
  });
  pals.forEach((pal,i)=>pal.onclick=()=>{
    if(!field.querySelector('.piece-held'))give(next(),i);
  });
  refresh();
  return restore;
}

// Keep both boards mounted and register pointer handlers just once. Returning
// to the basket restores the collected fruit without dealing a new round.
function bindSnackPlay(room,ids,sayLine){
  const orchard=room.querySelector('.orchard');
  const share=room.querySelector('.share-snack');
  const again=room.querySelector('.again');
  const heading=room.querySelector('h1');
  const size=room.querySelector('.little-size');
  const restart=again.onclick, title=heading.textContent;
  let table,restore;
  share.onclick=()=>{
    const keyboard=share.matches(':focus-visible');
    const opening=!orchard.hidden;
    (opening?orchard:table).dispatchEvent(new Event('interrupt'));
    if(!table){
      orchard.insertAdjacentHTML('afterend',snackBoard(ids));
      table=room.querySelector('.snack-board');
      restore=bindSnackTable(table,ids,sayLine,any=>{again.hidden=!any;});
    }
    orchard.hidden=size.hidden=opening;
    table.hidden=!opening;
    heading.textContent=opening?'같이 먹자':title;
    share.innerHTML=opening?icon('basket')+'바구니':icon('tap')+'같이 먹자';
    again.innerHTML=icon('replay')+(opening?'다시 놓기':'한 번 더');
    again.onclick=opening?()=>{
      const focus=again.matches(':focus-visible');
      restore();
      if(focus)table.querySelector('.snack-pal').focus({preventScroll:true});
    }:restart;
    again.hidden=opening;
    if(opening)restore(undefined,true);
    if(keyboard)room.querySelector(opening?'.snack-pal':'.unpack').focus({preventScroll:true});
    sayLine(opening?'little-offer':'little-basket');
  };
}

function playPicnic(room,fruit,ids,sayLine) {
  const field=room.querySelector('.picnic');
  const buttons=[...field.querySelectorAll('.little-token')];
  const seats=field.querySelectorAll('.basket-seat');
  const again=room.querySelector('.again');
  const share=room.querySelector('.share-snack');
  if(fruit){
    bindBasketDrag(field,ids);
    bindSnackPlay(room,ids,sayLine);
  }
  const seek=room.querySelector('.seek');
  let wanted,remaining=[];
  function progress(){
    const done=buttons.every(b=>b.disabled || b.classList.contains('found'));
    again.hidden=!done;
    if(seek)seek.hidden=!done;
    if(share)share.hidden=!done;
    field.classList.toggle('complete',done);
    return done;
  }
  function showFriend() {
    const {word,sound}=picnicWord(wanted);
    sayLine('little-where',word+' 어디 있지?',['little-again',sound]);
    room.querySelector('.prompt').insertAdjacentHTML('afterbegin',studyImage(wanted));
  }
  if(seek)seek.onclick=()=>{
    if(!remaining.length)remaining=shuffled(ids);
    wanted=remaining.pop();
    buttons.forEach((b,i)=>{
      b.querySelector('[role=img]').remove();
      b.classList.remove('found');
      b.classList.add('hiding');
      b.setAttribute('aria-label',['하트','별','꽃'][i]+' 문 열기');
    });
    if(seek.matches(':focus-visible'))buttons[0].focus({preventScroll:true});
    progress();
    showFriend();
  };
  buttons.forEach((button,i)=>{
    const id=ids[i],{word,sound}=picnicWord(id);
    button.onclick=()=>{
      if(fruit){
        const keyboard=button.matches(':focus-visible');
        button.disabled=true;
        button.classList.add('picked');
        seats[i].innerHTML=picnicUnpack(id);
        const undo=seats[i].firstChild;
        undo.onclick=()=>{
          const returnFocus=undo.matches(':focus-visible');
          undo.remove();
          button.disabled=false;
          button.classList.remove('picked');
          progress();
          if(returnFocus)button.focus({preventScroll:true});
          sayLine('little-return',undefined,sound);
        };
        if(keyboard)(buttons.find(b=>!b.disabled)||undo).focus({preventScroll:true});
      } else if(button.classList.contains('hiding')){
        openCabin(button,id);
        button.classList.add('found');
      } else {
        if(wanted!==undefined)speak([sound]);
        else sayLine(sound,word);
        return;
      }
      // The picture and its replay stay available while the child explores
      // other doors. No wrong-answer sounds or automatic closing.
      const done=progress();
      if(wanted!==undefined) {
        if(id!==wanted){speak([sound]);return;}
        wanted=undefined;
        sayLine('little-here',word+'! 여기 있구나!',sound);
      } else if(done)sayLine(fruit?'little-together':'little-found',undefined,sound);
      else sayLine(sound,word);
    };
  });
}

function picnicDemo(fruit,board,stage,done) {
  if(fruit && app.querySelector('.snack-board:not([hidden])')){
    stage('little-offer',snackBoard([0],true),null);
    const cue=(key,text=littleLines[key],first)=>{
      const replay=tutorial.querySelector('.listen');
      tutorial.querySelector('.demo-line p').textContent=text;
      const clips=first?[first,key]:[key];
      replay.onclick=()=>speak(clips,replay);
      speak(clips);
    };
    bindSnackTable(board.querySelector('.snack-board'),[0],(key,...rest)=>{
      if(key==='little-pick'||key==='little-offer')cue(key,...rest);
    },(_,friend,clip)=>done(`<div class="picnic snack-toast">${picnicLawn(true)}${snackFriend(friend,true)}</div>`,clip));
    return;
  }
  const id=fruit?0:4;
  const field=step=>picnicField(fruit,[id],step);
  if(!fruit){
    stage('little-door',field('start'),()=>{
      done(field(),'little-found',['word-0-4']);
      const door=board.querySelector('.cabin');
      openCabin(door,id);
      door.onclick=()=>speak(['word-0-4']);
    });
    return;
  }
  stage('little-carry',field('start'),()=>{
    stage('little-back',field('back'),()=>{
      done(studyImage(id),'little-return',['word-0-0']);
    });
  });
  bindBasketDrag(board.querySelector('.orchard'),[id]);
}
