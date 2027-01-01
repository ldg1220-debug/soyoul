// The moving pieces are separate vector parts. Translation and wheel turns
// share a distance, so a short syllable step never sends the train backwards.
function ridePilot() {
  return `<circle r="9" fill="#285479"/><circle r="7" fill="#9de8f8"/>
    <path fill="#ffd43b" d="M-6 3Q-7-5-2-5Q5-6 4 3Q0 8-6 3"/>
    <circle cx="1.5" cy="-1" r="1" fill="#48202c"/><circle cx="-2" cy="2" r="1.5" fill="#ff9774"/>
    <path fill="#ee6727" d="M3 0Q8 0 7 2L3 3Z"/>`;
}
function railScene() {
  const wheels=[-24,-11,8,24].map(x=>`<g transform="translate(${x} 12)">
    <g class="axle"><circle r="6" fill="#243e59"/><circle r="4" fill="#d54e38"/>
    <path d="M-3 0H3M0-3V3" stroke="#fff4b3" stroke-width="1.4"/><circle r="1.6" fill="#573447"/></g></g>`).join('');
  return `<rect width="360" height="64" fill="#b9edff"/><circle cx="294" cy="17" r="13" fill="#fff09e"/>
    <path fill="#68b7a0" d="M0 50Q50 3 89 30T167 27T245 28T360 18V64H0Z"/>
    <path fill="#9dd567" d="M0 43Q65 25 130 42T255 37T360 43V64H0Z"/>
    ${[17,118,146,240,338].map(x=>`<g transform="translate(${x} 46)"><path stroke="#925334" stroke-width="3" d="M0 0V-18"/>
      <path fill="#198264" d="M0-32L-10-8H10Z"/><path fill="#40b56c" d="M0-33L-8-16H8Z"/></g>`).join('')}
    <path stroke="#895638" stroke-dasharray="7 6" stroke-width="6" d="M0 59H360"/>
    <path stroke="#454d55" stroke-width="3" d="M0 55H360"/>
    <g class="vehicle">
      <path d="M-31 9H30L35 14H-32" fill="#254a5b"/>
      <rect x="-32" y="-12" width="29" height="22" rx="4" fill="#ed9330"/>
      <rect x="-30" y="-10" width="25" height="17" rx="2" fill="#fff7d9"/>
      <text class="ride-letter" text-anchor="middle" x="-17.5" y="1" font-size="12" fill="#653619"></text>
      <rect x="16" y="-16" width="8" height="14" rx="2" fill="#285479"/>
      <path fill="#316890" d="M14-20H26V-15H14Z"/>
      <rect x="7" y="-8" width="24" height="18" rx="7" fill="#ec6047"/>
      <rect x="-1" y="-17" width="18" height="26" rx="2" fill="#2186a8"/>
      <rect x="-4" y="-20" width="23" height="5" rx="2" fill="#f04d36"/>
      <g transform="translate(8 -8) scale(.85)">${ridePilot()}</g>
      <circle cx="30" r="3" fill="#ffdf62"/><path stroke="#ffda52" stroke-width="3" d="M-1 6H31"/>
      ${wheels}
      <g class="puff" fill="white"><circle cx="19" cy="-23" r="3"/><circle cx="14" cy="-26" r="4"/></g>
    </g>`;
}
function pilotRocket() {
  return `<g class="rocket-body">
      <path fill="#f85f43" d="M-4-9Q-10-21-23-19L-18-8V8L-23 19Q-10 21-4 9"/>
      <path fill="#b7cfdb" d="M-22-9H-13V9H-22Z"/>
      <g class="thrust"><path d="M-22-6L-39 0L-22 6" fill="#ff8b38"/><path d="M-22-4L-34 0L-22 4" fill="#ffea64"/></g>
      <path d="M-18-10Q10-18 29 0Q10 18-18 10Z" fill="#fff7e8"/>
      <path d="M-18 6Q0 12 24 1Q7 17-18 10" fill="#a9d4ee"/>
      <path d="M13-10Q23-7 30 0Q21 8 13 10Z" fill="#fa574a"/>
      ${ridePilot()}<path stroke="#e94035" stroke-width="4" stroke-linecap="round" d="M-21 0H-11"/>
    </g>`;
}
function spaceScene(age) {
  return `<defs><linearGradient id="night-sky" x2="1" y2=".6">
    <stop stop-color="${['#2061a6','#264793','#261d5e'][age]}"/><stop offset="1" stop-color="#8452a8"/>
    </linearGradient></defs><rect width="360" height="64" fill="url(#night-sky)"/>
    ${rangeOf(35).map(n=>`<circle cx="${7+n*83%351}" cy="${2+n*37%58}" r="${.55+n%3*.35}" fill="#e2f7ff"/>`).join('')}
    <g transform="translate(263 8) rotate(-24)"><circle r="16" fill="#e79da4"/>
      <ellipse rx="25" ry="5" fill="none" stroke="#ffe1a3" stroke-width="3"/></g>
    <circle cx="55" cy="76" r="25" fill="#73badd"/><circle cx="47" cy="59" r="5" fill="#448ed1"/>
    ${[97,168,224,314].map((x,n)=>`<path transform="translate(${x} ${n%2?48:17})" d="M0-7L2-2L7-1L3 2L4 7L0 4L-5 7L-4 2L-7-1L-2-2Z" fill="#ffdf55"/>`).join('')}
    <g class="vehicle">${pilotRocket()}</g>`;
}
function mountRide(run,area) {
  const rail=['train','sums'].includes(run.item.id);
  area.insertAdjacentHTML('beforebegin',`<svg class="study-ride" aria-hidden="true" viewBox="0 0 360 64">
    ${rail?railScene():spaceScene(run.age)}</svg>`);
  run.ride=area.previousElementSibling;
  moveRide(run,0);
}
function moveRide(run,fraction) {
  if(!run.ride?.isConnected)return;
  const ride=run.ride;
  const progress=(run.count+fraction)/run.target;
  const label=ride.querySelector('.ride-letter');
  if(label) {
    const tiles=[...app.querySelectorAll('.carriages .filled')];
    label.textContent=run.item.id==='train'?tiles.at(-1)?.textContent||'★':run.count+fraction+'/'+run.target;
  }
  const distance=282*progress;
  ride.style.setProperty('--ride-x',(39+distance)+'px');
  ride.style.setProperty('--turn',(distance/6)+'rad');
  if(fraction && effectsOn){
    ride.classList.remove('going');
    ride.getBoundingClientRect();
    ride.classList.add('going');
  }
}
