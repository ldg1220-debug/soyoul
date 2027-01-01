// Original cutout characters. Both are drawn facing inward. Change the
// position of paws and the head, not the proportions of the character.
function forestAnimal(bunny,pose,down,calm=false) {
  const fur=bunny?'#fff9e8':'#d99457', ink=bunny?'#af7250':'#8d4e31';
  const high=pose==='five';
  const wave=pose==='wave'||(bunny&&pose==='hand')||(!bunny && pose==='no');
  const covered=pose==='cover'&&bunny;
  const nap=(pose==='rest' && bunny)||(!bunny && ['apart','solo'].includes(pose));
  const happy=!calm && ['five','bubbles','build','flower','sun','boats','boat','wave','close','soar','ride','fitted','spin','wear','packed','yellow','colorsFlag','stamp','glow','ballBook','gardenBook'].includes(pose);
  const dark='#4e302b';
  const paw=(side)=>{
    const tip=side===1 && high ? [85,-27] : side===1 && wave ? [88,-37] : covered ? [56,-98] : [56,40];
    const [x,y]=tip;
    const shape=covered ? 'M38 4 Q90 20 71 -55 L56 -98' : `M38 4 Q${y<0?70:57} ${y<0?14:12} ${x} ${y}`;
    return `<g transform="scale(${side} 1)"><g class="paw ${side===1 && wave?'waving':side===1 && high?'clapping':''}">
      <path d="${shape}" fill="none" stroke="${ink}" stroke-width="31" stroke-linecap="round"/>
      <path d="${shape}" fill="none" stroke="${fur}" stroke-width="25" stroke-linecap="round"/>
      <circle cx="${x}" cy="${y}" r="10" fill="${fur}"/>
      ${wave&&side===1?`<ellipse cx="${x}" cy="${y}" rx="6" ry="5" fill="#f48f7f"/>`:''}</g></g>`;
  };
  const eye=(x)=>nap?`<path d="M${x-7}-47q7 6 14 0" stroke="${dark}" stroke-width="4" fill="none" stroke-linecap="round"/>`:
    `<g class="forest-eye"><ellipse cx="${x}" cy="-48" rx="6.5" ry="9" fill="${dark}"/>
     <circle cx="${x+2}" cy="-52" r="2.6" fill="white"/></g>`;
  const ears=bunny?`<g fill="${fur}" stroke="${ink}" stroke-width="3">
      <path d="M-45-88C-87-170-32-222-15-101"/><path d="M12-102C27-200 79-198 40-87"/></g>
      <path fill="#ffbbad" d="M-39-97C-64-150-40-186-25-99M21-98C33-171 62-181 35-94"/>`:
    [-1,1].map(d=>`<circle cx="${d*55}" cy="-91" r="25" fill="${fur}" stroke="${ink}" stroke-width="3"/>
      <circle cx="${d*55}" cy="-91" r="15" fill="#b96649"/>`).join('');
  const face=`<g class="forest-head ${bunny && pose==='no'?'shake':pose==='nod'||(!bunny && pose==='wait')?'nodding':''}">
    ${ears}
    <path d="M-69-52C-68-93-42-109 0-109S68-94 70-51C83-5 40 7 1 7S-79-6-69-52"
       fill="${fur}" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M-53-80Q-37-103-5-101" fill="none" stroke="white" opacity=".35" stroke-linecap="round" stroke-width="7"/>
    ${bunny?`<g transform="translate(-50 -88)" stroke="#aa6d30" stroke-width="2">
      <path d="M0-17 5-6 18-3 9 6 11 17 0 12-12 17-10 4-18-4-5-6Z" fill="#ffcb47"/><circle cx="-4" cy="-3" r="3" fill="#fff4bf" stroke="none"/></g>`:
      `<ellipse cx="11" cy="-29" rx="27" ry="21" fill="#ffdfb6"/>`}
    <g fill="#f57c71" opacity="${bunny ? .52 : .67}">
      <ellipse cx="-40" cy="-30" rx="14" ry="8"/><ellipse cx="52" cy="-30" rx="12" ry="8"/></g>
    ${eye(-18)}${eye(39)}
    ${down?`<path d="M-26-63l13-6m45 0 13 6" fill="none" stroke="${dark}" stroke-width="3.5" stroke-linecap="round"/>`:''}
    <ellipse cx="11" cy="-38" rx="${bunny?5:9}" ry="${bunny?3.8:6}" fill="${bunny?'#b46258':dark}"/>
    ${happy?`<path d="M0-28Q11-24 22-28C21-11 2-11 0-28" stroke="${dark}" fill="#c7594b" stroke-width="2.8"/>`:
      `<path d="M2-25q9 ${down?-7:nap?3:10} 18 0" fill="none" stroke="${dark}" stroke-linecap="round" stroke-width="3.4"/>`}
  </g>`;
  return `<ellipse rx="76" ry="12" cy="78" fill="#5f553d" opacity=".17"/>
    <g fill="${fur}" stroke="${ink}" stroke-width="3">
      <ellipse cx="-26" cy="67" rx="23" ry="13"/><ellipse cx="26" cy="67" rx="23" ry="13"/>
      <path d="M-37-8Q-56 24-45 57Q0 73 45 57Q56 24 37-8Z" fill="${bunny?'#66c5b3':'#ffcd61'}" stroke="${bunny?'#397e77':'#ae6333'}"/>
    </g>
    ${bunny?`<path d="M-28 1V24H28V1M-18 35H18V44Q0 60-18 44Z" fill="#3f9a94" stroke="#357e78" stroke-width="2"/>
       <g fill="#ffdb69"><circle cx="-25" cy="18" r="4"/><circle cx="25" cy="18" r="4"/></g>`:
       `<path d="M-45 31Q0 38 45 31M-45 47Q0 54 45 47" stroke="#fff1cd" stroke-width="7" fill="none"/>
        <path fill="#e05546" stroke="#a84537" stroke-width="2" d="M-42-2Q-39 16 3 19L-25 42L-28 27L-46 28L-30 14Q-46 12-42-2M-40-5H44Q47 12 0 20Q-41 14-40-5"/>`}
    ${covered?face+paw(-1)+paw(1):paw(-1)+paw(1)+face}`;
}

function stageFlower(x,y,k=1,color='#ff998d'){
  return `<g transform="translate(${x} ${y}) scale(${k})">
    <path d="M0 31V0M0 24Q-20 24-18 10Q-6 7 0 24M0 23Q13 6 19 13Q19 25 0 23" fill="#4ba46d" stroke="#438855" stroke-width="3"/>
    ${rangeOf(5).map(i=>`<circle transform="rotate(${i*72})" cy="-12" r="9.7" fill="${color}"/>`).join('')}
    <circle r="8" fill="#ffcf47"/></g>`;
}
function forestSun() {
  return `<g stroke="#f4a522" stroke-width="4" stroke-linecap="round">${rangeOf(10).map(i=>`<path transform="rotate(${36*i})" d="M0-25V-33"/>`).join('')}
    <circle r="19" fill="#ffda54" stroke-width="2"/>
    <path d="M-8-3v2m16-2v2M-4 6q4 4 8 0" stroke="#9a5015" stroke-width="3" fill="none"/></g>`;
}
function forestHeart(){
  return '<path fill="#ff6d78" stroke="#c53c59" stroke-width="2.5" d="M0 20C-52-9-15-38 0-16C14-38 50-9 0 20Z"/>';
}
function forestBall(){
  return `<circle r="28" fill="#fff6db" stroke="#904e2f" stroke-width="2.5"/>
    <path fill="#eb7355" d="M-4-5Q-6-18 3-27Q19-25 25-11Q8-12 4-4M-6 2Q-17-4-26-1Q-27 16-12 23Q-14 10-3 5"/>
    <path fill="#399ea8" d="M-6-4Q-18-9-23-13Q-18-24-3-27Q-11-16-6-4M5 2Q20 4 27-7Q28 16 7 26Q13 15 5 2"/>
    <circle r="7.5" fill="#ffcc5e" stroke="#96542d" stroke-width="2"/>`;
}
function forestBoat(){
  return `<path d="M-29 3 0-27 28 3" fill="#fffae9" stroke="#74899c" stroke-width="2"/>
    <path d="M-43-6-23 19H23L43-6 0 4Z" fill="#58beda" stroke="#36758f" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M-40-5 0 5 23 18H-22Z" fill="#90dcea"/>`;
}
function forestBlock(x,y,color) {
  return `<g transform="translate(${x} ${y})"><rect width="31" height="30" x="-15" y="-15" rx="4" fill="${color}" stroke="#8a6140" stroke-width="2"/>
    <path d="M-10 6V-9H8" stroke="white" opacity=".56" stroke-width="3" stroke-linecap="round" fill="none"/></g>`;
}
function forestBubble(x,y,r) {
  return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="white" fill-opacity=".33" stroke="#fff" stroke-width="3"/>
   <circle r="${r-3}" fill="none" stroke="#8adaf8" stroke-width="2.5"/>
   <circle r="${r*.18}" cx="${-r*.37}" cy="${-r*.43}" fill="white"/></g>`;
}

function forestBackground(place,id) {
  const indoor=['room','sunroom','rain'].includes(place);
  const dusk=place==='dusk',rain=place==='rain';
  const sky=rain?['#b0bfd9','#e9f3fd']:dusk?['#b2abef','#ffcd9f']:['#a3e4f3','#fff9cd'];
  const fade=(key,start,end)=>`<linearGradient id="${id+key}" x2="0" y2="1">
    <stop stop-color="${start}"/><stop offset="1" stop-color="${end}"/></linearGradient>`;
  const hills=`<path d="M-14 177Q110 73 286 163Q454 55 617 169V245H-14Z" fill="${dusk?'#ad95b7':'#83cbc1'}"/>
     <path d="M-6 185Q191 107 346 178T615 181V270H-6Z" fill="${dusk?'#7b9586':'#7dc88e'}"/>`;
  const light=dusk?'<path fill="#fff5bc" d="M310 25a25 25 0 1 0 25 35q-28 7-25-35"/>':
    '<g transform="translate(318 62)">'+forestSun()+'</g>';
  const clouds=`<g fill="#fff" opacity=".79">
    <path d="M10 70q0-24 24-20q16-38 51-10q24-10 29 18q23 0 21 12Z"/>
    <path d="M384 57q0-20 26-18q15-25 44-7q22-4 23 11q29 0 28 14Z"/></g>`;
  function tree(x,y,k) {
    return `<g transform="translate(${x} ${y}) scale(${k})">
      <path d="M-7 3-4-56H4L8 3" fill="#af7441"/><g fill="${dusk?'#52796d':'#469978'}">
      <circle cy="-78" r="39"/><circle cx="-9" cy="-57" r="37"/><circle cx="13" cy="-52" r="32"/></g>
      <path d="M-38-83Q-31-121 5-109M-38-68l-6 10" stroke="#c2e585" stroke-width="9" opacity=".55" fill="none" stroke-linecap="round"/></g>`;
  }
  const defs=`<defs>${fade('sky',...sky)}${fade('grass',dusk?'#91ad7a':'#b5de82',dusk?'#b6d795':'#eff4a9')}
    ${fade('wall',place==='sunroom'?'#ffe0a9':'#fcdfcb','#fff2db')}</defs>`;
  if(indoor) return defs+`<rect width="600" height="320" fill="url(#${id}wall)"/>
    <g stroke="#eda67b" stroke-width="2" opacity=".2">${rangeOf(16).map(i=>`<path d="M${i*40} 0v210"/>`).join('')}</g>
    <rect x="216" y="20" width="168" height="155" rx="30" fill="url(#${id}sky)" stroke="#ba815c" stroke-width="6"/>
    <g transform="translate(227 39) scale(.24 .44)">${hills}${clouds}</g>
    ${rain?`<g stroke="#688ea7" stroke-width="3" stroke-linecap="round">${rangeOf(16).map(i=>
      `<path d="M${239+18*(i%8)} ${42+41*Math.floor(i/8)+i%3*9}l-4 10"/>`).join('')}</g>`:light}
    <path d="M300 22V170M218 92H382M211 177H389" stroke="#ffd8a7" stroke-width="10" stroke-linecap="round"/>
    <path d="M0 211H600" stroke="#c78956" stroke-width="30"/>
    <path d="M0 213H600V320H0Z" fill="#f1c088"/>
    <path d="M0 252H600M0 302H600M75 252 62 302M387 252 390 302M248 215 242 252" stroke="#dba171" stroke-width="3" fill="none"/>
    <ellipse cx="300" cy="266" rx="266" ry="49" fill="${rain?'#89c4d0':'#83c7ab'}" stroke="#f8edd4" stroke-width="9"/>
    <ellipse cx="300" cy="266" rx="250" ry="39" fill="none" stroke="#f9f8d9" stroke-width="2.8" stroke-dasharray="8 6"/>
    <g transform="translate(533 71)"><rect x="-32" y="-37" width="64" height="74" rx="6" fill="#fff9e6" stroke="#c98d55" stroke-width="5"/>
      ${stageFlower(0,-4,.83)}</g>${stageFlower(39,148,1.1,'#ea6876')}
    <path d="M12 175H65L60 214H20Z" fill="#e4875c"/>`;
  const water=place==='lake'?`<path d="M0 172H600V225H0Z" fill="#82d6eb"/>
    <path d="M4 190h96m113-6h48m15 9h71m10-15h42m130 12h87" stroke="white" opacity=".8" stroke-width="4" stroke-linecap="round"/>`:'';
  return defs+`<rect width="600" height="320" fill="url(#${id}sky)"/>${light}${clouds}${hills}
    ${tree(21,190,1.43)}${tree(80,189,.7)}${tree(534,180,.82)}${tree(588,180,1.45)}
    ${water}<path d="M0 184Q140 196 266 207T600 179V320H0Z" fill="url(#${id}grass)"/>
    ${place==='garden'?`<g stroke="#fffae8" stroke-width="12" stroke-linecap="round"><path d="M0 180H600"/>
      ${rangeOf(19).map(n=>`<path d="M${n*34} 150v54"/>`).join('')}</g>`:''}
    <ellipse cx="300" cy="282" rx="249" ry="34" fill="#ffe6ac" opacity=".8"/>
    ${[12,49,80,532,565,600,250,361].map((x,i)=>stageFlower(x,[246,270,302,297,255,279,313,321][i],i%2?.9:.63,['#fa9299','#fff','#ffbe45'][i%3])).join('')}`;
}

function forestObject(story,pose) {
  const at=(x,y,inner,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">${inner}</g>`;
  const center=inner=>at(300,258,inner);
  const prop=story.prop;
  const toy=theaterProps(prop,pose,at);
  if(toy)return toy;
  if(pose==='five')return at(300,147,`<g class="clap-rays" fill="none" stroke="#eca02a" stroke-width="7" stroke-linecap="round">
    <path d="M0-24V0M-34-11-21 4M34-11 21 4"/></g>`);
  if(['close','together'].includes(pose))return at(300,80,`<g class="heart-up">${forestHeart()}</g>`,.73);
  if(pose==='solo')return at(109,278,forestBall(),.78);
  if(prop==='ball')return at(pose==='roll'?212:310,265,`<g class="${pose==='roll'?'rolling':''}">${forestBall()}</g>`);
  if(prop==='soap') return center(`<rect x="-18" y="-23" rx="7" width="36" height="48" fill="#5da1dd" stroke="#4472a6" stroke-width="3"/>
    <rect x="-21" y="-30" rx="4" width="42" height="12" fill="#fc8c6a"/>
    <circle r="10" fill="#fff8c7"/>`)+(pose==='still'?'':at(272,202,`<g stroke="#e05776" stroke-width="6" fill="none" transform="rotate(-22)">
      <circle r="16"/><path d="M0 16v42"/></g>`))+
    (pose==='bubbles'?`<g class="floating">${forestBubble(273,120,30)}${forestBubble(331,154,22)}${forestBubble(352,60,17)}</g>`:'');
  if(prop==='flowers')return stageFlower(300,242,.9);
  if(prop==='drum')return center(`<path d="M-40-19V15Q0 32 40 15V-19" fill="#ea6651" stroke="#904834" stroke-width="3"/>
    <path d="M-37-9-24 17-12-5 0 20 14-5 24 17 37-9" stroke="#fff3a2" stroke-width="4" fill="none"/>
    <ellipse cy="-21" rx="40" ry="13" fill="#ffebb8" stroke="#924433" stroke-width="4"/>
    ${pose?'<path d="M-20-16L24-25M-20-25L24-16" stroke="#955f26" stroke-width="5" stroke-linecap="round"/>':
      `<path d="M-46-77L-13-46M46-77L13-46" stroke="#955f26" stroke-width="6" stroke-linecap="round"/>
      <g fill="#df6042"><circle cx="-13" cy="-46" r="8"/><circle cx="13" cy="-46" r="8"/></g>
      <path d="M-12-78l-5-14M12-78l5-14M0-82v-21" stroke="#e19434" stroke-width="5" stroke-linecap="round"/>`}`);
  if(prop==='blocks') {
    const tall=pose==='build';
    return center(forestBlock(-17,8,'#f88678')+forestBlock(17,8,'#65abd5')+
      `<g class="${tall?'stacked':''}">${forestBlock(tall?0:53,tall?-24:8,'#ffcc50')}</g>`+
      `<g class="${tall?'roof-block':''}"><path d="M-20 0 0-24 20 0Z" transform="translate(${tall?'0 -41':'-52 22'})" fill="#65bd89" stroke="#4d8463" stroke-width="2"/></g>`);
  }
  if(prop==='kite')return `<path d="M387 218Q${pose==='soar'?'330 163 263 80':'366 182 276 155'}" fill="none" stroke="#775735" stroke-width="2"/>
    ${at(pose==='soar'?263:276,pose==='soar'?80:155,`<g class="kite-sail">
      <path d="M0-43 38-6 0 50-38-6Z" fill="#f86766" stroke="#9c4545" stroke-width="3"/>
      <path d="M0-43V-6H38ZM0 50V-6H-38Z" fill="#ffdd72"/>
      <path d="M0 50q18 14-5 24" stroke="#a65732" fill="none" stroke-width="3"/>
      <path d="M-9 56 16 69 19 55-8 70Z" fill="#478eb5"/></g>`)}`;
  if(['sun','flower','note','ready'].includes(pose)||prop==='canvas'){
    const inside=pose==='sun'?forestSun():pose==='flower'?stageFlower(0,-6,1.12):pose==='note'?
      '<path stroke="#588e9d" stroke-width="4" stroke-linecap="round" d="M-23-15H22M-23 0H7M-23 15H14"/>':'';
    return center(`<path stroke="#ad7646" stroke-width="7" d="M-27-40-34 25M27-40 34 25"/>`+
      at(0,-30,'<rect x="-45" y="-45" width="90" height="90" rx="4" fill="#fffcf2" stroke="#c18a56" stroke-width="5"/>'+`<g class="on-paper">${inside}</g>`));
  }
  if(prop==='photo')return center(pose==='hide'?
    '<path d="M-40-27H40V23H-40Z" fill="#ffe980" stroke="#b37731" stroke-width="3"/><path d="M-40-27 0 0 40-27" fill="#fff4bb" stroke="#b37731" stroke-width="3"/>':
    `<g transform="rotate(-8)"><rect x="-46" y="-61" rx="5" width="92" height="86" fill="white" stroke="#a36f47" stroke-width="3"/>
      <rect x="-39" y="-54" width="78" height="60" fill="#b0e5ee"/>
      <path d="M-39-3-17-23 0-14 18-23 39-7V6H-39Z" fill="#7ab875"/>
      <g transform="translate(-18 -12) scale(.215)">${forestAnimal(true,'',false)}</g>
      <g transform="translate(18 -12) scale(-.215 .215)">${forestAnimal(false,'',false)}</g></g>`);
  if(prop==='boat')return pose==='paper'?center('<path d="M-36-21H36V19H-36Z" fill="#70cbe8" stroke="#3b86ae" stroke-width="3"/>'):
    pose==='boats'?at(265,264,forestBoat(),.72)+at(335,264,forestBoat(),.72):center(forestBoat());
  return center(`<g stroke="#845533" stroke-width="2">${['#8ed8ca','#f9b47a','#d8acdf'].map((c,i)=>
    `<rect x="${-38+i*4}" y="${10-i*16}" width="70" height="15" rx="4" fill="${c}"/>`).join('')}</g>`);
}

const poseDescriptions={
  ride:'장난감 기차가 오른쪽으로 달려요.',park:'기차가 멈춰 있어요.',
  glow:'등에 환한 별빛이 들어왔어요.',dark:'별빛 등이 꺼졌어요.',
  gardenBook:'책에 꽃 그림이 보여요.',ballBook:'책에 공 그림이 보여요.',
  spin:'바람개비가 빙글빙글 돌아요.',wear:'보리가 모자를 썼어요.',shown:'빨간 모자를 보여 줘요.',
  pour:'왼쪽에서 꽃 위로 물방울이 떨어져요.',sprinkle:'오른쪽에서 꽃 위로 물방울이 떨어져요.',
  clue:'노란 별 주위에 동그라미가 있어요.',point:'화살표가 파란 퍼즐 조각을 가리켜요.',fitted:'별 옆에 파란 조각이 들어갔어요.',
  gap:'우산과 보리 사이가 멀어졌어요.',spaced:'우산을 펴고 서로 떨어져 있어요.',shut:'우산을 접었어요.',lead:'우산을 든 토리와 보리가 떨어져 있어요.',
  pear:'노란 배가 위로 올라왔어요.',packed:'바구니에 노란 배 두 개를 담았어요.',more:'바구니에 배 한 개를 담고 기다려요.',
  flag:'토리 옆에 깃발 하나가 있어요.',poster:'종이에 노란 별을 그렸어요.',yellow:'노란 깃발이 두 개예요.',colorsFlag:'노란 깃발과 초록 깃발이 있어요.',
  sealed:'편지는 닫힌 채로 있어요.',fresh:'새 편지지가 있어요.',stamp:'꽃 모양 우표를 그렸어요.',
  turn:'보리 앞에 시계가 있어요.',duet:'친구들 사이에 하트가 떠요.',memo:'종이에 할 말을 적었어요.',
  green:'토리 옆에 초록색 카드가 있어요.',hand:'토리가 손을 들어요.',
  five:'두 친구가 손을 마주쳐요.',no:'토리가 고개를 젓고 보리가 손을 흔들어요.',
  wave:'두 친구가 손을 흔들어요.',nod:'두 친구가 고개를 끄덕여요.',
  cover:'토리가 귀를 가리고 보리가 북을 멈췄어요.',still:'두 친구가 놀이를 멈췄어요.',
  bubbles:'비눗방울이 둥실 떠올랐어요.',roll:'공이 토리 앞에 왔어요.',
  build:'다시 블록 탑이 생겼어요.',close:'나란히 함께 있어요.',together:'두 친구가 함께해요.',
  fly:'보리의 연이 떠 있어요.',soar:'연이 구름 가까이 올라갔어요.',
  solo:'토리가 따로 공놀이를 해요.',apart:'두 친구가 서로 거리를 뒀어요.',rest:'토리가 눈을 감고 쉬어요.',
  sun:'종이에 해가 나타났어요.',flower:'종이에 분홍 꽃이 나타났어요.',ready:'그릴 종이를 꺼냈어요.',
  hide:'사진을 봉투에 넣었어요.',paper:'색종이 한 장이 있어요.',note:'도움을 청하는 쪽지를 썼어요.',
  boat:'커다란 종이배 한 척이 있어요.',boats:'종이배 두 척이 있어요.',wait:'잠시 기다려요.'
};
let forestPictureId=0;
function forestPicture(story,pose='',small=false,animate=false) {
  const id='wood'+(++forestPictureId);
  const apart=['apart','solo','spaced','lead','gap'].includes(pose);
  const offset=pose==='five'?201:pose==='close'||pose==='together'?218:apart?109:154;
  const down=!pose && ['tower','help','rain'].includes(story.id);
  const desc='왼쪽 토끼는 나, 토리예요. 오른쪽 곰은 친구 보리예요. '+(poseDescriptions[pose]||story.title);
  // The two mirrored characters move by equal amounts. A prompt after a reply
  // keeps the same final pose, without replaying the previous reaction.
  const actor=bunny=>`<g class="${offset!==154?'forest-step':''}" style="--start-x:${154-offset}px">
    ${forestAnimal(bunny,pose,bunny?story.id==='help'&&down:down,story.id==='help')}</g>`;
  return `<svg class="forest-art ${animate?'reacted':''}" viewBox="0 0 600 320"
    ${small?'aria-hidden="true"':`role="img" aria-label="${desc}"`} xmlns="http://www.w3.org/2000/svg">
    <rect width="600" height="320" fill="#fff6d7"/>
    <g class="backdrop-art">${forestBackground(story.place,id)}</g>
    <g transform="translate(${offset} 201)">${actor(true)}</g>
    <g transform="translate(${600-offset} 201) scale(-1 1)">${actor(false)}</g>
    ${forestObject(story,pose)}</svg>`;
}

function forestCue(name) {
  let art=forestToy(name);
  switch(name) {
    case 'wave':case 'stop':
      art=`<g transform="rotate(${name==='wave'?-21:0})"><path d="M-8 23Q-22 16-22-4Q-22-10-16-5L-11 2V-15Q-11-21-5-17V-21Q0-28 3-19V-16Q8-21 10-14V-11Q16-17 17-8V6Q18 28-8 23Z" fill="#ffda8d" stroke="#aa6423" stroke-width="2.6" stroke-linejoin="round"/><path d="M-5-17V-4M3-16V-4M10-11V-2" stroke="#aa6423" stroke-width="2"/></g>`;
      break;
    case 'no':case 'nod':case 'quiet':
      art=`<circle r="19" fill="#fadd8a" stroke="#a96c23" stroke-width="2"/>
        <path d="M-8-4v2m16-2v2M-5 7q5 ${name==='nod'?6:0} 10 0" fill="none" stroke="#533123" stroke-width="3.5" stroke-linecap="round"/>`+
        (name==='quiet'?'<path d="M-21 0a21 21 0 0 1 42 0M-21-4v13m42-13v13" stroke="#437e9d" stroke-width="8" fill="none" stroke-linecap="round"/>':
        `<g transform="rotate(${name==='nod'?90:0})"><path d="M-21 0H-33l6-6m-6 6 6 6M21 0H33l-6-6m6 6-6 6" stroke="#226582" stroke-width="3.8" fill="none" stroke-linecap="round"/></g>`);
      break;
    case 'teacher':
      art='<rect x="-23" y="-26" width="54" height="36" fill="#438077" stroke="#975627" stroke-width="3" rx="3"/><path d="M4-14h15M5-7h9" stroke="white" stroke-width="3"/><path d="M-29 24V11Q-18-8-5 11L14 0" fill="#f1a048" stroke="#b9602b" stroke-width="6" stroke-linecap="round"/><circle cx="-18" cy="-8" r="13" fill="#ffd18f" stroke="#95542f" stroke-width="3"/>';
      break;
    case 'red':case 'colors':case 'give':
      art=name==='colors'?talkCrayon(-15,-4,'#4678db')+talkCrayon(0,-4,'#459663')+talkCrayon(15,-4,'#ffc145'):
        `<g transform="rotate(40) scale(1.25)">${talkCrayon(0,-3,'#ed5751')}</g>`;
      if(name==='give') art+='<path d="M-7 25Q30 27 26-4l-8 9m8-9 7 8" fill="none" stroke="#268274" stroke-linecap="round" stroke-width="4"/>';
      break;
    case 'mine':case 'yours':case 'kick':case 'soccer':
      art=football(name==='soccer'?0:13,0,name==='soccer'?1:.73);
      if(name==='kick') art+='<path d="M-30-11h15M-34 0h18M-27 11h12" stroke="#197974" stroke-width="5" stroke-linecap="round"/>';
      if(name==='mine'||name==='yours') art+=`<path transform="translate(-18) scale(1 ${name==='mine'?1:-1})" d="M0-17v34l-10-11m10 11L10 6" stroke="#186688" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      break;
    case 'once':case 'twice':
      art=`<circle r="25" fill="#e5f7f5"/><path d="M-26 4A26 26 0 0 1 21-15l-1-10m1 10-10-1M26-4A26 26 0 0 1-21 15l1 10m-1-10 10 1" fill="none" stroke="#108278" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="${name==='once'?'M-6-7 2-12V13':'M-8-6C-8-18 13-15 7-4L-8 12H9'}" stroke="#194568" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
      break;
    case 'game':
      art='<path d="M3-6H29V23H3Z" fill="#fff6c8" stroke="#ce852c" stroke-width="3"/><path d="M-32 19Q-33-10-15-7Q1-6 1 19Z" fill="#86afc2" stroke="#406c89" stroke-width="3"/><g transform="translate(0 -10) rotate(90)" fill="none" stroke="#a63358" stroke-width="4"><circle cx="-12" cy="6" r="6"/><circle cx="-12" cy="-6" r="6"/><path d="M-7 4 19-9M-7-4 19 9"/></g>';
      break;
    case 'water':
      art='<path d="M0-28Q-20-4-20 6A20 20 0 1 0 20 6Q20-4 0-28Z" fill="#68c6ee" stroke="#336e93" stroke-width="3"/><path d="M-11 3q-1 9 7 12" fill="none" stroke="white" stroke-width="5" stroke-linecap="round"/>';
      break;
    case 'ball':art=forestBall();break;
    case 'boat':art='<g transform="scale(.75)">'+forestBoat()+'</g>';break;
    case 'boats':art=[-1,1].map(side=>`<g transform="translate(${side*15} 0) scale(.36)">${forestBoat()}</g>`).join('');break;
    case 'sun':art=forestSun();break;
    case 'flower':art=stageFlower(0,-5);break;
    case 'heart':art=forestHeart();break;
    case 'bubble':art='<circle r="30" fill="#67c8df"/>'+forestBubble(-7,6,15)+forestBubble(10,-10,10);break;
    case 'blocks':art='<g transform="scale(.82)">'+forestBlock(-16,12,'#61bda9')+forestBlock(16,12,'#ff9d66')+forestBlock(0,-20,'#f9cc54')+'</g>';break;
    case 'rest':art='<path d="M3-25A25 25 0 1 0 23 12Q-5 11 3-25Z" fill="#ffd562" stroke="#c18733" stroke-width="3"/><path d="M11-17h11L11-4h11" stroke="#645ea9" fill="none" stroke-width="4" stroke-linejoin="round"/>';break;
    case 'pencil':art='<g transform="rotate(36)"><path d="M-9 13V-26H9V13L0 29Z" fill="#ffbf4f" stroke="#955924" stroke-width="3"/><path d="M-9-15V-25H9V-15" fill="#ff887b"/><path d="M-4 22H4L0 29Z" fill="#453127"/></g>';break;
    case 'wait':art='<circle r="24" fill="white" stroke="#48a9a2" stroke-width="5"/><path d="M0-15V0l12 7" stroke="#355f74" stroke-width="5" fill="none" stroke-linecap="round"/>';break;
    case 'ask':art='<circle r="26" fill="#548cb4"/><path d="M-8-8C-6-24 17-15 6-4L0 2V4M0 14v1" fill="none" stroke="white" stroke-width="6" stroke-linecap="round"/>';break;
    case 'help':art='<circle cx="8" cy="-13" r="12" fill="#e39758"/><path d="M-6 23V12Q7-14 22 12V23Z" fill="#357795"/><circle cx="-13" cy="-3" r="9" fill="#f0bf82"/><path d="M-24 23V15Q-13 0-2 15V23Z" fill="#489e6f"/>';break;
  }
  return `<svg class="forest-cue" viewBox="-36 -36 72 72" aria-hidden="true">${art}</svg>`;
}

// Small pictures share the same silhouettes in the scene and the choices.
function forestToy(name) {
  const star=(fill='#ffcf52')=>`<path fill="${fill}" stroke="#a86b25" stroke-width="2.3" stroke-linejoin="round" d="M0-27 8-10 27-8 14 6 17 24 0 15-17 24-14 6-27-8-8-10Z"/>`;
  const wrap=body=>`<g stroke-linecap="round" stroke-linejoin="round">${body}</g>`;
  switch(name){
    case 'train':return wrap(`<g stroke="#774134" stroke-width="2.2">
      <path d="M-28-16H-4V6H-28Z" fill="#e55646"/><rect x="-32" y="-21" width="32" height="6" rx="3" fill="#923c34"/>
      <rect x="-23" y="-11" width="13" height="13" rx="2" fill="#c8f2f4"/>
      <path d="M11-4L8-19H21L18-4Z" fill="#feba48"/><path d="M-6-5H17Q27-5 27 7V12H-6Z" fill="#13a49c"/>
      <rect x="-32" y="7" width="63" height="8" rx="3" fill="#ffd454"/>
      ${[-19,2,21].map(x=>`<circle cx="${x}" cy="16" r="8" fill="#394b6e"/><circle cx="${x}" cy="16" r="3" fill="#fffbcc" stroke="none"/>`).join('')}</g>`);
    case 'lamp':case 'glow':case 'dark':return wrap(`<rect x="-23" y="20" width="46" height="8" rx="4" fill="#e98474" stroke="#a45338" stroke-width="2.5"/>
      <g transform="translate(0 -4)">${star(name==='dark'?'#cec3d6':name==='lamp'?'#ffdc97':'#fff461')}
        <path d="M-7-1v1m14-1v1m-11 5q4 4 8 0" fill="none" stroke="#885236" stroke-width="2.7"/></g>`);
    case 'wind':return wrap(`<path d="M0-9V30" stroke="#925132" stroke-width="5"/>
      <g transform="translate(0 -7)"><g class="pin-blades">${['#ed6869','#edb137','#46bc9c','#6b8ce5'].map((c,n)=>`<g transform="rotate(${n*90})">
        <path d="M0 0L-9-24H16Q17-7 0 0Z" fill="${c}" stroke="#76554c" stroke-width="1.6"/>
        <path d="M0 0L-9-24L5-13Z" fill="#fff" opacity=".45"/></g>`).join('')}<circle r="5.5" fill="#fff1a5" stroke="#995d28" stroke-width="2"/></g></g>`);
    case 'cap':return wrap(`<g stroke="#714435" stroke-width="2.3"><path d="M-23 9Q-26-19-2-19Q19-19 20 9Z" fill="#ed7560"/>
      <path d="M-22 7Q0-2 21 7L32 15Q28 21 18 18L-20 12Z" fill="#ffb558"/>
      <circle cx="-2" cy="-19" r="3" fill="#ffd475"/></g><g transform="translate(-3 -6) scale(.32)">${star()}</g>`);
    case 'puzzle':return wrap('<path d="M-25-20H-8C-18-38 18-38 8-20H24V-6C6-17 7 16 24 6V22H8C19 5-19 5-8 22H-25V7C-39 17-39-16-25-6Z" fill="#60bacf" stroke="#236d92" stroke-width="2.6"/><path d="M-18-13h7" stroke="#c4f5ff" stroke-width="4"/>');
    case 'umbrella':return wrap('<path d="M0-28V19Q0 33 12 23" fill="none" stroke="#634143" stroke-width="4"/><path d="M-32 4Q-27-24 0-24Q28-24 32 4Q23-2 16 4Q0-4-16 4Q-24-2-32 4Z" fill="#f07572" stroke="#994642" stroke-width="2"/><path d="M-15 2Q-13-19 0-23Q14-18 15 2Q0-4-15 2" fill="#ffdc81"/>');
    case 'fruit':case 'apple':return wrap(`<path d="M0-4Q-1-17-6-26" stroke="#855131" stroke-width="4"/><path d="M0-14Q1-29 20-27Q18-13 0-14" fill="#378755"/>
      ${name==='fruit'?'<path d="M-11-5C-10-17 10-17 11-5C13 6 24 6 22 17C19 32-19 32-22 17C-24 6-13 6-11-5Z" fill="#ffd75d" stroke="#ad6c2c" stroke-width="2.5"/>':
      '<path d="M0-7C-34-25-28 26-10 26L0 24 10 26C27 25 36-25 0-7Z" fill="#ed6161" stroke="#9c3c40" stroke-width="2.4"/>'}
      <path d="M-12 9q-4 4-2 8" stroke="#fff5c8" stroke-width="4" fill="none"/>`);
    case 'flags':case 'mintFlag':return wrap(`<path d="M-19-28V28" stroke="#764932" stroke-width="4"/><path d="M-18-24Q-9-29 5-23T29-22V5Q17 11 4 5T-18 4Z" fill="${name==='flags'?'#ffd24c':'#33ab84'}" stroke="#715138" stroke-width="2"/>
      <g transform="translate(4 -10) scale(.31)">${star('#fff6d6')}</g>`);
    case 'colorsFlag':return `<g transform="translate(-13) scale(.58)">${forestToy('flags')}</g><g transform="translate(14) scale(.58)">${forestToy('mintFlag')}</g>`;
    case 'letter':return wrap(`<rect x="-30" y="-20" width="60" height="42" rx="5" fill="#ffe3bc" stroke="#9a5734" stroke-width="2.2"/><path d="M-28-17L0 4 28-17M-26 18-7 0M26 18 7 0" fill="none" stroke="#bb754d" stroke-width="2"/><g transform="scale(.42)">${forestHeart()}</g>`);
    case 'green':return wrap('<rect x="-22" y="-27" width="44" height="54" rx="5" fill="#159663" stroke="#076344" stroke-width="2"/><path d="M-9 0L-2 7 11-9" fill="none" stroke="#f6fff8" stroke-width="5"/>');
    case 'star':return star();
  }
  return '';
}

// Story-specific props keep their final arrangement between turns. Only a
// chosen reply plays the movement, never a thumbnail or a printed page.
function theaterProps(prop,pose,at) {
  const toy=(name,x=300,y=239,k=1.65,cls='')=>at(x,y,`<g class="${cls}">${forestToy(name)}</g>`,k);
  const paper=`<rect x="-58" y="-37" width="116" height="74" rx="5" fill="#fffbee" stroke="#976f56" stroke-width="3"/>`;
  const write='<path d="M-36-16h65m-65 15h70m-70 15h40" fill="none" stroke="#5397ac" stroke-width="6" stroke-linecap="round"/>';
  switch(prop) {
    case 'train':return `<path d="M215 285H392M206 298H404" stroke="#9b7149" stroke-width="5" stroke-linecap="round"/>
      ${rangeOf(8).map(i=>`<path d="M${221+i*23} 282v18" stroke="#c69366" stroke-width="6"/>`).join('')}`+
      toy('train',pose==='ride'?355:253,251,1.47,pose==='ride'?'chug':'')+
      (pose==='ride'?'<g class="puff" fill="#fffdf4" stroke="#9cc9c7" stroke-width="2"><circle cx="372" cy="195" r="9"/><circle cx="351" cy="171" r="14"/></g>':'');
    case 'lamp':return (pose==='glow'?'<circle class="lamplight" cx="300" cy="221" r="73" fill="#fff497" opacity=".73"/>':'')+toy(pose||'lamp',300,227,2.1);
    case 'pages':return at(300,240,`<path d="M-73-36Q-42-47 0-31Q40-47 73-36V48Q36 38 0 54Q-32 38-73 48Z" fill="#70b1ab" stroke="#346862" stroke-width="3"/>
      <path d="M0-34Q-37-52-67-41V39Q-31 26 0 44Q29 26 67 39V-41Q33-52 0-34V43" fill="#fffaf1" stroke="#c68858" stroke-width="2.7"/>
      <g class="page-ink">${pose!=='ballBook'?stageFlower(-33,-5,.91):''}${pose!=='gardenBook'?at(34,-6,forestBall(),.82):''}</g>`);
    case 'wind':return toy('wind',300,211,2.5,pose==='spin'?'spinning':'');
    case 'cap':return pose==='wear'?toy('cap',441,92,1.84,'hat-drop'):toy('cap',300,pose==='shown'?198:251,1.86,pose==='shown'?'hat-up':'');
    case 'seed':{
      const sign=pose==='pour'?-1:1;
      return stageFlower(300,215,1.55)+
        '<path d="M269 244H331L322 283H278Z" fill="#e47f64" stroke="#9a4632" stroke-width="3"/><rect x="265" y="237" rx="5" width="70" height="13" fill="#ffad76" stroke="#9a4632" stroke-width="3"/>'+
        (pose?`<g transform="translate(${300+sign*31} 152)"><g class="sprinkling" fill="#57b7e5" stroke="#307eae" stroke-width="1.5">
          <path d="M0-29Q-19-6 0-4Q19-6 0-29Z"/><path d="M-29-9Q-41 9-29 10Q-18 9-29-9ZM26-14Q14 3 26 4Q38 4 26-14Z"/></g></g>`:
          '<path d="M292 148Q272 181 292 182Q312 181 292 148Z" fill="#79cdee" stroke="#367b9e" stroke-width="3"/>');
    }
    case 'puzzle':return at(300,247,paper+`<rect x="-55" y="-34" width="110" height="68" rx="4" fill="#fcd897"/>
        <g transform="translate(-26) scale(.85)">${forestToy('star')}</g>
        <g transform="translate(26) scale(.76)" opacity=".18">${forestToy('puzzle')}</g>`)+
      toy('puzzle',326,pose==='fitted'?247:164,.76,pose==='fitted'?'fit-piece':'')+
      (pose==='point'?'<path d="M326 81V127l-16-16m16 16 16-16" stroke="#a22b58" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>':
       pose==='clue'?'<circle cx="274" cy="247" r="26" stroke="#157867" fill="none" stroke-width="4" stroke-dasharray="8 5"/>':'');
    case 'umbrella':{
      const x=pose==='lead'?240:pose==='shut'?254:pose?250:306;
      return pose==='shut'?at(x,201,'<path d="M0-90V51q2 26 19 8" stroke="#634143" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M0-82L-19 31 19 31Z" fill="#ef7a6c" stroke="#963f39" stroke-width="3"/><path d="M-14 8H14" stroke="#ffe486" stroke-width="10"/>'):
        toy('umbrella',x,165,2.05,pose==='gap'?'move-shade':'');
    }
    case 'fruit':return (pose==='packed'||pose==='more'?'<path d="M232 235Q300 126 368 235" fill="none" stroke="#a76135" stroke-width="9"/>':'')+
      (pose==='packed'||pose==='more'?toy('fruit',266,217,1.28)+ (pose==='packed'?toy('fruit',329,217,1.28,'fruit-fall'):'')+
      '<path d="M221 238H379L361 287H239Z" fill="#e49b51" stroke="#995421" stroke-width="4"/><path d="M230 255H370M237 271H363" stroke="#ffd683" stroke-width="6"/>':
      toy('apple',261,249,1.1)+toy('fruit',339,pose==='pear'?209:249,1.29,pose==='pear'?'pear-up':''));
    case 'flags':return pose==='poster'?at(300,237,paper+`<g class="on-paper">${forestToy('star')}</g>`):
      pose==='yellow'||pose==='colorsFlag'?toy('flags',253,224,1.31,'cheer')+toy(pose==='yellow'?'flags':'mintFlag',330,224,1.31,'cheer'):
      toy('flags',pose==='flag'?253:302,215,1.88,pose==='flag'?'cheer':'');
    case 'letter':return ['fresh','stamp'].includes(pose)?at(300,238,paper+(pose==='stamp'?`<g class="on-paper"><rect x="9" y="-31" width="41" height="49" stroke="#986342" stroke-width="3" stroke-dasharray="4 3" fill="#f8e3af"/>${stageFlower(29,-11,.68)}</g>`:'')):
      at(300,266,'<rect x="-80" y="-15" width="160" height="21" rx="6" fill="#dc9954" stroke="#90502f" stroke-width="3"/><path d="M-61 6V29M61 6V29" stroke="#986334" stroke-width="13"/>')+
      toy('letter',300,220,1.46);
    case 'timer':return pose==='memo'?at(300,239,paper+'<g class="on-paper">'+write+'</g>'):
      pose==='green'?toy('green',252,193,1.65,'hat-up'):
      pose==='duet'?at(300,119,forestHeart(),1.17):
      at(pose==='turn'?354:300,234,`<circle r="41" fill="#fffdf3" stroke="#237f84" stroke-width="7"/>
        <path d="M0-31v3M31 0h-3M0 31v-3M-31 0h3" stroke="#b85b4d" stroke-width="4"/>
        <path d="M0 0H22" stroke="#464666" stroke-width="6" stroke-linecap="round"/>
        <g class="minute"><path d="M0 0V-22" stroke="#464666" stroke-width="6" stroke-linecap="round"/></g><circle r="5" fill="#ec7b65"/>`);
  }
}
