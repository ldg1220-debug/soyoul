// The same buttons work by tap, keyboard or a drag to the next carriage.
// An interrupted lift has no effect on the word, the review list or stars.
function bindCarriages(area,buttons) {
  const slots=[...area.querySelectorAll('.carriages span')];
  const ghost=document.createElement('div');
  ghost.className='lifted-letter';
  ghost.setAttribute('aria-hidden','true');
  ghost.hidden=true;
  area.append(ghost);
  let drag=null;
  function current() {
    return slots.find(s=>!s.classList.contains('filled'));
  }
  function mark() {
    const next=current();
    slots.forEach((s,i)=>{
      const filled=s.classList.contains('filled');
      s.classList.toggle('ready',s===next);
      const model=s.textContent==='·'?'':s.textContent+' ';
      const text=filled?model+'완성':model+(s===next?'여기에 놓아요':'빈칸');
      s.setAttribute('aria-label',(i+1)+'번째 칸, '+text);
    });
  }
  function hit(e) {
    const slot=current();
    if(!slot)return false;
    const r=slot.getBoundingClientRect();
    return e.clientX>=r.left-10 && e.clientX<=r.right+10 && e.clientY>=r.top-12 && e.clientY<=r.bottom+12;
  }
  function release(e) {
    if(!drag || e.pointerId!==drag.id)return;
    const {active,button}=drag;
    drag=null;
    ghost.hidden=true;
    button.classList.remove('lifted');
    current()?.classList.remove('over-letter');
    if(active || e.type!=='pointerup') {
      // Suppress the native click following a captured drag, including misses.
      // A new pointerdown resets this marker. Keyboard activation has detail 0.
      button.dataset.skipDrop='1';
      if(active && e.type==='pointerup' && hit(e))button.click();
    }
  }
  for(const button of buttons){
    button.addEventListener('click',e=>{
      if(e.detail && button.dataset.skipDrop)e.stopImmediatePropagation();
    },true);
    button.onpointerdown=e=>{
      if(button.disabled || e.button!==0 || !e.isPrimary || drag)return;
      delete button.dataset.skipDrop;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,button,active:false};
      button.setPointerCapture(e.pointerId);
    };
    // Chromium can consume the next tap as a scroll stop after a quick
    // drag. Cancel native movement only for the piece already being lifted.
    button.addEventListener('touchmove',e=>{
      if(e.cancelable && e.touches.length===1 && drag?.active && drag.button===button)e.preventDefault();
    },{passive:false});
    button.onpointermove=e=>{
      if(e.pointerId!==drag?.id)return;
      if(!drag.active){
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return;
        drag.active=true;
        ghost.textContent=button.textContent;
        ghost.hidden=false;
        button.classList.add('lifted');
        stopAudio();
      }
      ghost.style.left=e.clientX+'px';
      ghost.style.top=e.clientY+'px';
      current()?.classList.toggle('over-letter',hit(e));
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=release;
  }
  area.querySelector('.carriages').addEventListener('interrupt',()=>{
    if(drag)release({pointerId:drag.id,type:'interrupt'});
  });
  mark();
  return mark;
}
