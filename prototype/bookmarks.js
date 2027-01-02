// The last position belongs to the open tab's recent activities. It is
// discarded with the summary. Never store reading history or a profile.
const leafLines = {
  'leaf-pick':'보고 싶은 장면을 눌러요. 그 장부터 읽을 수 있어요.',
  'leaf-resume':'읽던 장면부터 이어서 봐요.',
  'leaf-find':'그림 목차를 눌러 볼까요?',
};
let readingPlace = null;

function chapterPicture(story,index,expanded) {
  const cell = artCell(story,index,expanded);
  return `<span class="picture ${cell.className}" aria-hidden="true" style="${cell.style}"></span>`;
}

function clearReadingPlace() {
  readingPlace = null;
  app.querySelector('.book-return')?.remove();
}

function readingLink(age,mode) {
  if(mode!=='tale' || readingPlace?.age!==age)return '';
  const {story,expanded,index} = readingPlace;
  const total=expanded ? pictureBooks[story.id].length : storyContent(story,age,false).shortCount;
  const version=expanded?'그림책':'짧게';
  return `<div class="book-return">
    <button class="resume-book" aria-label="${story.title} ${version}, ${total}장 중 ${index+1}장부터 이어 읽기">
      <span class="return-scene">${chapterPicture(story,index,expanded)}
        <svg viewBox="0 0 20 29" aria-hidden="true"><path fill="#ffc744" stroke="#ad5c0b" d="M1 1H19V27L10 20 1 27Z"/></svg>
      </span>
      <span class="return-copy"><small>${icon('play')}이어 읽기</small>${story.title}
        <span class="ribbon-progress">${version} · ${index+1} / ${total}장</span></span>
    </button>
    ${listen(story.id+' leaf-resume',story.title+' 이어 읽기 안내')}
  </div>`;
}

// A separate modal keeps the book, the pause point and any game that led to
// it in place. Its help clip uses the secondary player, like a message card.
function showChapters(story,expanded,pages,index,onPick,trigger) {
  pauseReader();
  stopAudio();
  const panel=document.createElement('dialog');
  panel.className='chapters';
  panel.setAttribute('aria-labelledby','chapter-title');
  panel.innerHTML=`<div class="guide-head"><h2 id="chapter-title">그림 목차</h2>
      <button class="pill close-chapters" autofocus>닫기</button></div>
    <div class="chapter-hint"><p>${leafLines['leaf-pick']}</p>${listen('leaf-pick','그림 목차 사용법')}</div>
    <div class="chapter-sheets" role="group" aria-label="${story.title}, ${pages.length}장">
      ${pages.map((text,i)=>`<button data-sheet="${i}" aria-label="${i+1}장. ${text.replaceAll('"','&quot;')}"
        ${i===index?'aria-current="page"':''}>
        ${chapterPicture(story,i,expanded)}<span>${i===index?icon('tale'):''}${i+1}</span></button>`).join('')}
    </div>`;
  app.append(panel);
  const hear=panel.querySelector('.listen');
  hear.onclick=()=>speak(['leaf-pick'],hear);
  function close(){
    stopAudio();
    panel.close();
    panel.remove();
    syncReaderEffects();
    restoreControl(trigger);
  }
  panel.oncancel=e=>{e.preventDefault();close();};
  panel.querySelector('.close-chapters').onclick=close;
  const cells=Array.from(panel.querySelectorAll('[data-sheet]'));
  cells.forEach((button,i)=>{
    button.onclick=()=>{
      close();
      onPick(i);
    };
    button.onkeydown=e=>{
      const row=cells.findIndex(el=>el.offsetTop!==cells[0].offsetTop);
      const step=row>0?row:cells.length;
      const j={ArrowRight:i+1,ArrowLeft:i-1,ArrowDown:i+step,ArrowUp:i-step,Home:0,End:cells.length-1}[e.key];
      if(j===undefined)return;
      e.preventDefault();
      cells[j]?.focus();
    };
  });
  panel.showModal();
  cells[index].focus({preventScroll:true});
  const list=panel.querySelector('.chapter-sheets');
  list.scrollTop=cells[index].offsetTop-(list.clientHeight-cells[index].offsetHeight)/2;
}
