// Use the same page and recording in both views. A cue always falls inside
// a quiet interval. If a page has no safe break, it stays in one piece.
function readingPieces(line,text) {
  let from=0,start=0;
  const pieces=[];
  for(const [to,ms] of [...(readingCues[line] || []),[text.length,Infinity]]){
    pieces.push({start,end:ms/1000,text:text.slice(from,to)});
    start=ms/1000;
    from=to;
  }
  return pieces;
}

function readAlong(narration,story,expanded,page){
  const open=narration.querySelector('.reading-zoom');
  const body=narration.querySelector('span');
  let pieces=[],current=-1;
  function set(text) {
    current=-1;
    pieces=readingPieces(narration.dataset.line,text);
    body.replaceChildren(...pieces.map(piece=>{
      const mark=document.createElement('mark');
      mark.textContent=piece.text;
      return mark;
    }));
  }
  function follow(seconds){
    const next=pieces.findIndex(part=>seconds<part.end);
    if(next===current)return;
    body.children[current]?.classList.remove('reading-now');
    current=next;
    body.children[current]?.classList.add('reading-now');
  }
  open.innerHTML='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M10 6.7v6.6M6.7 10h6.6"/></svg>';
  open.onclick=()=>{
    const selected=narration.classList.contains('speaking')?current:-1;
    pauseReader();
    stopAudio();
    const sheet=document.createElement('dialog');
    sheet.className='read-along';
    sheet.setAttribute('aria-labelledby','along-title');
    sheet.innerHTML=`<div class="guide-head"><h2 id="along-title">크게 읽기 <small>${page()+1}장</small></h2>
      <button class="pill close-along" autofocus>닫기</button></div>
      <div class="along-view">
        <div class="along-scene">${chapterPicture(story,page(),expanded)}<p role="status"></p></div>
        <div class="along-copy"><div class="along-lines"></div></div>
      </div>`;
    app.append(sheet);
    const lines=sheet.querySelector('.along-lines');
    const status=sheet.querySelector('p');
    const hint=soundOn?'눌러서 들어요. 또 누르면 멈춰요.':'읽고 싶은 글을 짚어 봐요.';
    status.textContent=hint;
    const notices=new MutationObserver(()=>{status.textContent=notice.textContent || hint;});
    notices.observe(notice,{childList:true});
    function select(i){
      for(const [j,row] of [...lines.children].entries()){
        row.setAttribute('aria-pressed',String(i===j));
      }
    }
    pieces.forEach((part,i)=>{
      const row=document.createElement('button');
      row.innerHTML=`<span class="along-index" aria-hidden="true">${i+1}</span>
        <span class="along-text"></span><span class="along-sound" aria-hidden="true" data-listen="">${icon('sound')}</span>`;
      row.querySelector('.along-text').textContent=part.text.trim();
      const control=row.querySelector('.along-sound');
      row.onclick=()=>{
        select(i);
        if(soundOn)speak([narration.dataset.line],control,false,[row],part);
      };
      lines.append(row);
    });
    select(selected);
    // Portrait scrolls the whole view, landscape only the text column.
    function revealPhrase(){
      const active=document.activeElement;
      if(lines.contains(active))active.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});
    }
    window.addEventListener('resize',revealPhrase);
    function close(){
      window.removeEventListener('resize',revealPhrase);
      notices.disconnect();
      stopAudio();
      sheet.close();
      sheet.remove();
      syncReaderEffects();
      restoreControl(open);
    }
    sheet.oncancel=e=>{e.preventDefault();close();};
    sheet.querySelector('.close-along').onclick=close;
    sheet.showModal();
    if(selected>=0)lines.children[selected].scrollIntoView({block:'nearest'});
  };
  return {set,follow};
}

// Only the overlay player seeks. Closing this sheet never seeks the page
// player or changes which page is shown. Time follows audio, including stalls
// and rate changes. Deactivate callbacks before a new selection can start.
function playExcerpt(target,part,token,failed){
  let frame=0;
  function check(){
    if(token!==playback || target.seeking)return;
    if(target.currentTime>=part.end)stopAudio();
  }
  function watch(){
    check();
    if(token===playback && isFinite(part.end))frame=requestAnimationFrame(watch);
  }
  target.onloadedmetadata=()=>{
    if(token!==playback || !part.start)return;
    if(target.currentTime<part.start-.05)target.currentTime=part.start;
  };
  target.onplaying=()=>{
    if(token!==playback || target.seeking)return;
    if(target.currentTime<part.start-.08)return failed();
    cancelAnimationFrame(frame);
    watch();
  };
  target.ontimeupdate=check;
  if(part.start)target.currentTime=part.start;
  return ()=>{
    cancelAnimationFrame(frame);
    target.onplaying=target.onloadedmetadata=target.ontimeupdate=null;
  };
}
