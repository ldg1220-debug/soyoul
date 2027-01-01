// Stars follow the same sampled path as the pen. Preserve sharp corners,
// and put extra stops along long curves, including closed loops.
function writingStops(track) {
  const {size,points,turns}=track;
  const last=points.length-1;
  if(size<25)return [last];
  const stops=[1];
  let from=0;
  for(const end of [...turns.map(t=>t.i),last]){
    const span=end-from;
    const a=points[from],b=points[end];
    const distance=size*span/last;
    const pieces=Math.min(span,Math.max(Math.ceil(distance/135),
      Math.hypot(a.x-b.x,a.y-b.y)<distance*.5 ? 4 : 1));
    for(let i=1;i<=pieces;i++){
      const n=from+Math.round(span*i/pieces);
      if(n>stops.at(-1))stops.push(n);
    }
    from=end;
  }
  return stops;
}

function writingStar(track,progress) {
  const stops=writingStops(track);
  const index=stops.findIndex(n=>n>progress);
  if(index<0)return null;
  const next=stops[index];
  const pos=track.points[index===0?0:next];
  const label=`별 ${index+1} / ${stops.length}`;
  // Keep the whole target on paper, even close to an ascender or descender.
  const clamp=v=>Math.min(220,Math.max(20,v));
  const x=clamp(pos.x),y=clamp(pos.y);
  const image=`<g class="star-point" transform="translate(${x} ${y})">
    <circle r="19" fill="#126553" stroke="white" stroke-width="2"/>
    <path d="M0-14L4-5 14-4 7 3 9 13 0 8-9 13-7 3-14-4-4-5Z"
      fill="#ffde43" stroke="#ffef9c" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M-4-1V1M4-1V1M-1 3Q0 4 1 3" stroke="#503b1c" stroke-width="1.8" fill="none"/>
  </g>`;
  return {x,y,next,label,image};
}

// A tutorial has its own cursor. Replaying it must not change the actual sheet.
function rehearseStars({strokes,sheet,width,id},stage,target,done) {
  const n=sheet.complete?0:sheet.marks.length;
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('d',strokes[n]);
  const track=measureStroke(path);
  function step(pos,first){
    const point=writingStar(track,pos);
    const d=track.size*pos/(track.points.length-1);
    const demo=`<svg class="demo-stroke" viewBox="0 0 240 240" aria-hidden="true" fill="none"
      stroke-linecap="round" stroke-linejoin="round">
      ${strokes.map((s,i)=>`<path stroke="${i<n?sheet.marks[i].c:'#dce4e1'}" stroke-width="${width}" d="${s}"/>`).join('')}
      <path d="${strokes[n]}" stroke-width="3" stroke="#126553" stroke-dasharray="3 6"/>
      <path d="${strokes[n]}" stroke="#147c68" stroke-width="${width}" stroke-dasharray="${d} ${track.size+1}"/>
      ${point?.image||''}</svg>`;
    if(!point)return done(demo,'paper-joined');
    stage(first?'paper-stars':'paper-more',target(demo+`<span>${point.label}</span>`,0,id+' '+point.label),
      ()=>step(point.next,false));
  }
  step(sheet.complete?0:sheet.progress,true);
}
