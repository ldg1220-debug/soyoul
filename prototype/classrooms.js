// Keep the existing content keys stable, including the shared-play collection.
// Names and artwork are the same in navigation, speech and the caregiver guide.
const classrooms = [
  { id:'little', fruit:'cherry', name:'앵두반',
    tip:'어른과 그림을 짚고 까꿍 놀이를 하거나 셋까지 세요. 점수와 문제 풀이는 없어요.' },
  { id:0, fruit:'plum', name:'자두반',
    tip:'그림과 낱말을 짝짓고 다섯까지 세요. 알파벳 판에서 그림과 이름을 함께 들어요.' },
  { id:1, fruit:'apple', name:'사과반',
    tip:'문장의 순서와 까닭, 구구단과 몫, 짧은 영어 대화를 연습해요.' },
  { id:2, fruit:'grape', name:'포도반',
    tip:'글의 중심 생각과 단서, 두 자리 수의 곱셈과 나머지, 영어로 된 짧은 글을 살펴봐요.' },
];
const classroom = id => classrooms.find(room => room.id === id);

// Different silhouettes as well as colours. Text on the tab supplies its name.
const fruitArt = {
  cherry: `<path d="M16 35Q31 26 32 7Q45 17 46 39" stroke="#784934" stroke-width="4" fill="none"/>
    <path fill="#419449" d="M33 10Q20 -2 5 11Q14 23 33 10Z"/>
    <path fill="#92ce49" d="M32 10Q21 6 5 11Q19 -1 32 10"/>
    <circle cx="17" cy="41" r="14.5" fill="#ce324a"/>
    <circle cx="16" cy="38.5" r="12.4" fill="#ff5a58"/>
    <circle cx="46" cy="45" r="14.5" fill="#b52d47"/>
    <circle cx="45" cy="42.5" r="12.4" fill="#f54058"/>
    <path d="M9 37q1-4 5-5m24 9q1-4 5-5" stroke="#fff3cf" fill="none" stroke-width="4"/>`,
  plum: `<path d="M31 21Q25 10 30 5" stroke="#864e2d" fill="none" stroke-width="4"/>
    <path fill="#398844" d="M30 15Q37 -2 57 8Q46 21 30 15"/>
    <path fill="#96ca41" d="M30 15Q37 -2 57 8Q40 8 30 15"/>
    <path fill="#c84438" d="M29 17C51 11 62 32 51 48Q43 60 31 61C14 59 2 41 10 26Q16 14 29 17Z"/>
    <path fill="#ff8150" d="M29 17C44 13 56 24 53 36C46 56 25 61 12 45C2 31 14 14 29 17Z"/>
    <path fill="#ffbd4e" d="M29 17C17 39 36 49 34 55C22 56 4 46 9 31Q13 15 29 17"/>
    <path d="M31 20Q23 32 35 45" stroke="#d85834" fill="none" stroke-width="2.5"/>
    <path d="M15 32q1-5 6-8" fill="none" stroke="#fff4ca" stroke-width="4"/>`,
  apple: `<path d="M33 25Q35 12 27 6" fill="none" stroke="#72422b" stroke-width="4.5"/>
    <path fill="#32814e" d="M33 16Q34 1 55 4Q50 18 33 16Z"/>
    <path fill="#65ba5b" d="M33 16Q34 1 55 4Q43 7 33 16"/>
    <path fill="#38834a" d="M32 21C8 8 -2 34 15 55Q21 63 32 58Q45 64 53 50C65 28 53 10 32 21Z"/>
    <path fill="#8dcf3e" d="M32 21C11 10 1 29 12 47Q19 58 31 54Q49 58 54 37C58 20 46 14 32 21Z"/>
    <path fill="#b9e551" d="M26 22Q7 19 11 39Q14 51 25 52Q21 37 33 24Z"/>
    <path d="M16 35q0-6 6-8" fill="none" stroke="#fffce4" stroke-width="4.5"/>`,
  grape: `<path d="M32 24Q35 9 27 4M31 15Q18 5 10 17" fill="none" stroke="#724832" stroke-width="4"/>
    <path fill="#339258" d="M32 14Q41 -3 60 10L54 14L56 20Q39 23 32 14"/>
    <path fill="#97cf4b" d="M32 14Q41 -3 60 10Q42 8 32 14"/>
    ${[[32,52],[23,40],[41,40],[15,26],[49,26],[32,25],[32,37]].map(([x,y],i)=>
      `<g transform="translate(${x} ${y})"><circle r="10" fill="#6239a0"/><circle cx="-1" cy="-2" r="8" fill="${i%2?'#a780ed':'#9262d9'}"/><circle cx="-4" cy="-5" r="2.1" fill="#efe2ff"/></g>`).join('')}`,
};
function fruitIcon(fruit) {
  return `<svg class="fruit-icon" aria-hidden="true" focusable="false" viewBox="0 0 64 64" stroke-linecap="round" stroke-linejoin="round">${fruitArt[fruit]}</svg>`;
}

function classroomGuide() {
  return classrooms.map(({id,fruit,name,tip}) => `<div class="class-example">
    ${fruitIcon(fruit)}
    <div><strong>${name}</strong><span>${id==='little'?'별 없이 함께':'처음 난이도 · '+levelNames[id]}</span>
      <p>${tip}</p>
    </div></div>`).join('');
}

// Use the same allowlist when loading untrusted storage and when editing.
// Only these short labels can enter navigation and guide markup.
const namesKey = 'soyoul.class-names.v1';
const originalNames = classrooms.map(room=>room.name);
const classSettings = document.querySelector('#class-settings');
const nameForm = classSettings.querySelector('form');
const statusNames = nameForm.querySelector('.name-status');

function invalidName(names) {
  return names.findIndex((name,i) => typeof name!=='string' ||
    !/^[가-힣a-zA-Z ]{1,6}$/.test(name) || name.trim()!==name ||
    names.slice(0,i).some(previous=>previous.replaceAll(' ','').toLowerCase()===name.replaceAll(' ','').toLowerCase()));
}

function applyNames(names) {
  classrooms.forEach((room,i)=>{ room.name = names[i]; });
  document.querySelector('[data-room="cherry"]').textContent = classroom('little').name;
  document.querySelector('.class-examples').innerHTML = classroomGuide();
}

function fillNames(values) {
  nameForm.querySelectorAll('input').forEach((field,i)=>{
    field.value = values[i];
    field.removeAttribute('aria-invalid');
  });
  statusNames.textContent = '';
}

// null means storage could not be read. It is not an empty set of names.
function readClassNames() {
  let raw;
  try { raw=localStorage.getItem(namesKey); }
  catch { return null; }
  try {
    const saved=JSON.parse(raw);
    if(Array.isArray(saved) && saved.length===originalNames.length && invalidName(saved)===-1)return saved;
  } catch { /* Ignore malformed labels, as on first use. */ }
  return originalNames;
}

let editingNames,temporaryNameBase;
function initClassSettings() {
  applyNames(readClassNames() || originalNames);
  const fruits = ['앵두','자두','사과','포도'];
  nameForm.querySelector('.name-list').innerHTML = classrooms.map(({fruit},i)=>`
    <label>${fruitIcon(fruit)}<span>${fruits[i]}</span>
      <input type="text" aria-label="${fruits[i]} 그림의 반 이름" aria-describedby="name-help"
        maxlength="6" spellcheck="false" autocomplete="off" autocapitalize="off">
    </label>`).join('');
  nameForm.querySelector('.cancel').onclick = ()=>classSettings.close();
  nameForm.querySelector('.defaults').onclick = ()=>{
    fillNames(originalNames);
    statusNames.textContent = '저장을 누르면 기본 이름으로 돌아가요.';
  };
  nameForm.oninput = e=>{
    e.target.removeAttribute('aria-invalid');
    statusNames.textContent = '';
  };
  nameForm.onsubmit = saveClassNames;
  guide.querySelector('.edit-classes').onclick = editClassNames;
}

function editClassNames() {
  stopAudio();
  editingNames=readClassNames();
  // Keep temporary edits after a quota failure only while the stored
  // names have not been changed or cleared elsewhere.
  const useLocal=!editingNames || temporaryNameBase?.every((name,i)=>name===editingNames[i]);
  fillNames(useLocal ? classrooms.map(room=>room.name) : editingNames);
  classSettings.showModal();
  classSettings.scrollTop = 0;
}

function saveClassNames(event) {
  event.preventDefault();
  const fields = [...nameForm.querySelectorAll('input')];
  const next = fields.map(field=>field.value.trim().replace(/ +/g,' '));
  const bad = invalidName(next);
  if (bad!==-1) {
    const field = fields[bad];
    field.setAttribute('aria-invalid','true');
    field.focus();
    statusNames.textContent = '서로 다른 이름을 한글이나 영문으로 1~6글자씩 적어 주세요.';
    return;
  }
  const latest=readClassNames();
  if(latest && latest.some((name,i)=>name!==editingNames?.[i])){
    // Keep edits to unaffected rooms, but never silently restore deleted
    // nicknames. Revalidate all four together on the next submission.
    const changed=latest.findIndex((name,i)=>name!==editingNames?.[i]);
    fillNames(latest.map((name,i)=>name===editingNames?.[i]?next[i]:name));
    statusNames.textContent=editingNames
      ? '다른 창에서 바꾼 반 이름을 불러왔어요. 확인한 뒤 다시 저장해 주세요.'
      : '저장된 반 이름을 다시 읽었어요. 확인한 뒤 다시 저장해 주세요.';
    editingNames=latest;
    fields[changed].focus();
    return;
  }
  let saved=false;
  if(latest)try {
    if (next.every((name,i)=>name===originalNames[i])) localStorage.removeItem(namesKey);
    else localStorage.setItem(namesKey, JSON.stringify(next));
    saved=true;
  } catch { /* Apply to this tab only. */ }
  temporaryNameBase=saved?null:latest;
  applyNames(next);
  classSettings.close();
  if (!home.hidden) {
    if (app.querySelector('.order-picker')) chooseSequenceBook(filters.age);
  } else {
    showHome(false);
    if (!guide.open) app.querySelector('.edit-classes').focus({preventScroll:true});
  }
  const message = saved ? '반 이름을 저장했어요.' : '저장이 안 돼서 이 화면에서만 이름이 바뀌어요.';
  const output = guide.open ? guide.querySelector('.save-note') : document.querySelector('#save-notice');
  output.textContent = message;
  clearTimeout(output.hideTimer);
  output.hideTimer = setTimeout(()=>{ output.textContent=''; },saved?2600:6000);
}
