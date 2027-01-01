// Use the handwriting models so that the diagram and the practice pad agree.
// Select by position: the first and last consonants in 공 and 강 can differ,
// while each ㅇ in 양 has a separate job even though the clip is the same.
function letterDiagram(char,selected) {
  const parts=wordSyllable(char);
  return `<svg viewBox="0 0 240 240" aria-hidden="true" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" fill="none">
    ${parts.map(({paths},i)=>`<g class="jamo-strokes${i===selected?' lit':''}">
      ${paths.map(d=>`<path d="${d}"/>`).join('')}</g>`).join('')}
  </svg>`;
}

function showLetterParts(note,row,level) {
  const char=row.focusChar;
  const parts=decompose(char).filter(Boolean);
  const names=['첫 자음','모음','받침'];
  const sound=row.label.length===1?row.intro[0]:syllableClips([char])[char];
  const panel=document.createElement('div');
  panel.className='jamo-lens';
  panel.innerHTML=`<button class="glass" aria-label="${char} 한 글자 보기" aria-pressed="false">
    ${letterDiagram(char,level)}</button>
    <div class="letter-parts" role="group" aria-label="${char} 글자에서 자리 찾기">
      ${parts.map((letter,i)=>`<button aria-pressed="${level===i}" aria-label="${names[i]} ${letter}">
          <small>${names[i]}</small>${letter}</button>`).join('')}
    </div>`;
  note.querySelector('.jamo-lens')?.remove();
  note.append(panel);
  const groups=panel.querySelectorAll('.jamo-strokes');
  const buttons=panel.querySelectorAll('button');
  buttons.forEach((button,n)=>{
    button.onclick=()=>{
      buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      groups.forEach((group,j)=>group.classList.toggle('lit',n===0||n===j+1));
      speak([n?row.clips[parts[n-1]]:sound]);
    };
  });
}

// The gold frame always marks the question. The sound follows a separate
// position so that listening to a different syllable never changes the task.
function soundWordButton() {
  return `<button class="pill sound-word" data-label="한 글자씩"
    data-listen="한 글자씩 듣기" aria-label="한 글자씩 듣기">${icon('sound')}한 글자씩</button>`;
}

function syllableStrip(row) {
  return `<div class="focus-word syllable-strip" role="group" aria-label="${row.focusLabel}">
    ${[...row.label].map((char,i)=>{
      const focus=i===row.focusIndex;
      return `<button class="syllable-tap" ${soundOn?'':'disabled'}
        aria-label="${i+1}번째 글자 ${char}${focus?', 네모 안 글자':''} 듣기">${focus?'<mark>'+char+'</mark>':char}</button>`;
    }).join('')}
  </div>`;
}

function bindSyllableStrip(area,row) {
  const buttons=[...area.querySelectorAll('.syllable-tap')];
  const word=row.intro[0];
  const clips=syllableClips([...row.label]);
  const sounds=buttons.map((button,i)=>{
    const clip=buttons.length===1?word:clips[row.label[i]];
    button.onclick=()=>speak([clip],null,false,[button]);
    return clip;
  });
  const play=area.querySelector('.sound-word');
  if(play)play.onclick=()=>speak([...sounds,word],play,false,[...buttons,area.querySelector('.objects,.demo-image')]);
}
