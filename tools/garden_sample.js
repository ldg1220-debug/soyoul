function showHome(){
  setScreen(true);
  opened('','꽃이나 장식을 끌어 보세요. 두 번 나누어 눌러도 좋아요.');
  render(`<section class="garden-menu">
    <h1 tabindex="-1">무엇을 꾸며 볼까요?</h1>
    <div class="levels" role="group" aria-label="반 고르기">
      ${['자두반','사과반','포도반'].map((label,i)=>`<button class="level" data-group="${i}">${label}</button>`).join('')}
    </div>
    <nav>${activities.map(({id,title})=>`<button data-kit="${id}">
      <span class="kit-art" aria-hidden="true"></span><span>${title}<small></small></span>${icon('next')}
    </button>`).join('')}</nav>
  </section>`);
  const group=[...app.querySelectorAll('[data-group]')];
  const games=[...app.querySelectorAll('[data-kit]')];
  function pick(i){
    filters.age=i;
    group.forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
    const [flowers,cake]=games.map(b=>b.querySelector('.kit-art'));
    flowers.dataset.light=i;
    flowers.innerHTML=gardenSky(i)+[0,1,4].map(flowerArt).join('');
    cake.innerHTML=cakeBase(i)+[i,4,(i+3)%6].map(bakeryPiece).join('');
    games[0].querySelector('small').textContent=['아침 햇살','무지개','달과 별'][i]+' · 나비 산책';
    games[1].querySelector('small').textContent=cakeFlavours[i][0]+' · 촛불 놀이';
  }
  group.forEach((b,i)=>b.onclick=()=>pick(i));
  games.forEach((b,i)=>b.onclick=()=>startActivity(activities[i],filters.age,filters.age));
  pick(filters.age);
}
