// One active piece per board. A resting finger outside a piece may already
// own the browser's primary pointer when the child starts playing.
function bindPieceInput(field,{buttons,ghost,targets,draw,over='receiving',drop,miss,lift,ignoreTap}) {
  let hold=null;
  const hideWhenEmpty=ghost.hidden;
  // Practice buttons belong to their dialog. Mail routes park and restore
  // the same DOM nodes with the child's partially completed letter. Their
  // listeners belong to those nodes, not to the temporary screen.
  const signal=field.closest('#app') && !field.matches('.post-game')?render.session?.signal:undefined;
  function nearest(e){
    let best,dist=Infinity;
    for(const target of hold.targets){
      const r=target.getBoundingClientRect();
      const dx=Math.max(r.left-e.clientX,e.clientX-r.right,0);
      const dy=Math.max(r.top-e.clientY,e.clientY-r.bottom,0);
      const score=Math.hypot(dx,dy);
      if(score<dist && score<=Math.min(30,.2*Math.min(r.width,r.height))){
        dist=score;
        best=target;
      }
    }
    return best;
  }
  const moved=e=>Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>hold.slop;
  function end(e){
    if(!hold || e.pointerId!==hold.id)return;
    const {button,moving,targets,manual}=hold;
    const up=e.type==='pointerup';
    const drag=moving || (up && moved(e));
    const target=up && drag && nearest(e);
    hold=null;
    button.classList.remove('piece-held','carrying');
    if(hideWhenEmpty)ghost.hidden=true;
    ghost.replaceChildren();
    targets.forEach(b=>b.classList.remove(over));
    if(!up || drag)button.dataset.skipNative='1';
    if(!up || button.disabled)return;
    if(!drag){
      if(ignoreTap?.(button,e)){
        button.dataset.skipNative='1';
        return;
      }
      if(manual)button.click();
    }else if(target)drop(button,target);
    else if(targets.length)miss?.(targets);
  }
  buttons.forEach((button,i)=>{
    // A touch with a little wobble or a second finger may never get a
    // browser click. Commit it on release and swallow only pointer clicks.
    // Keyboard, switches and button.click() use detail 0.
    button.addEventListener('click',e=>{
      if(e.detail && button.dataset.skipNative)e.stopImmediatePropagation();
    },{capture:true,signal});
    // A held Enter must not undo the selection it just made.
    button.addEventListener('keydown',e=>{
      if(e.repeat && e.key==='Enter')e.preventDefault();
    },{signal});
    button.addEventListener('pointerdown',e=>{
      if(button.disabled || e.button!==0)return;
      if(hold){
        if(button!==hold.button)button.dataset.skipNative='1';
        return;
      }
      const manual=e.pointerType==='touch'||e.pointerType==='pen';
      if(manual)button.dataset.skipNative='1';
      else delete button.dataset.skipNative;
      hold={button,manual,targets:targets(button),id:e.pointerId,x:e.clientX,y:e.clientY,
            moving:false,slop:e.pointerType==='touch'?20:manual?16:9};
      button.setPointerCapture(e.pointerId);
      button.classList.add('piece-held');
    },{signal});
    // A tap can replace this button with the next tutorial step before
    // Chromium fires its compatibility click. Cancel it at the source so
    // the *new* button cannot be pressed by the same finger release.
    button.addEventListener('touchstart',e=>{
      if(hold?.manual && e.cancelable && getComputedStyle(button).touchAction==='none')e.preventDefault();
    },{passive:false,signal});
    // Prevent a quick drag from consuming the next tap as a scroll stop.
    button.addEventListener('touchmove',e=>{
      if(e.cancelable && e.touches.length===1 && hold?.button===button && hold.targets.length)e.preventDefault();
    },{passive:false,signal});
    button.addEventListener('pointermove',e=>{
      if(e.pointerId!==hold?.id)return;
      if(!hold.moving){
        if(!moved(e))return;
        hold.moving=true;
        if(!hold.targets.length)return;
        ghost.innerHTML=draw(button,i);
        if(hideWhenEmpty)ghost.hidden=false;
        button.classList.add('carrying');
        lift?.();
      }
      if(!hold.targets.length)return;
      ghost.style.left=e.clientX+'px';
      ghost.style.top=e.clientY+'px';
      const target=nearest(e);
      hold.targets.forEach(b=>b.classList.toggle(over,b===target));
    },{signal});
    for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,end,{signal});
  });
  const reset=()=>{
    if(hold)end({pointerId:hold.id,type:'interrupt'});
  };
  field.addEventListener('interrupt',reset,{signal});
  signal?.addEventListener('abort',reset,{once:true});
}
