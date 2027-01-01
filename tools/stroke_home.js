// The standalone practice shelf uses the same bank, pen and step-by-step
// example as the main app. No profile or writing data survives a refresh.
function showHome(){
  setScreen(true);
  opened('','쓰는 순서를 보고 초록 화살표부터 이어 써요.');
  render(`<section class="writing-home"><h1 tabindex="-1">또박또박 글자 연습</h1>
    <div class="practice-groups" role="group" aria-label="반 고르기">
    ${classrooms.slice(1).map(({id,fruit,name})=>`<button class="pill" data-group="${id}">${fruitIcon(fruit)}${name}</button>`).join('')}</div>
    <p>‘별 콕콕’을 켜면 별을 짚으며 쓸 수 있어요.</p>
    <nav aria-label="쓰기 연습"></nav></section>`);
  function pick(age){
    filters.age=age;
    app.querySelectorAll('[data-group]').forEach((b,i)=>b.setAttribute('aria-pressed',age===i));
    const ko=writingBank(age,'ko').find(row=>row.word===['나비','공책','로켓'][age]);
    const en=firstNotebookWord(age,'en');
    const paper=`<svg viewBox="0 0 104 94" aria-hidden="true"><rect x="10" y="8" width="80" height="79" rx="9" fill="#fff9dd" stroke="#eccb82" stroke-width="3"/>
      <path d="M20 19V74M47 19V74M74 19V74M16 46H83" fill="none" stroke="#d2dac4" stroke-dasharray="4 4"/>
      <path d="M28 29H53V64M65 23V72M65 45H78" fill="none" stroke="#158372" stroke-linecap="round" stroke-width="6"/>
      <g transform="translate(60 67) rotate(32)" stroke="#6e4837" stroke-width="2">
        <path d="M0 0L-7 -13V-53H7V-13Z" fill="#ffe6ab"/><rect x="-7" y="-59" width="14" height="46" rx="3" fill="#ffbe4f"/>
        <rect x="-7" y="-61" width="14" height="10" rx="2" fill="#e7796f"/><path d="M0 0L-2 -4H2Z" fill="#6e4837"/>
      </g></svg>`;
    const rows=[['한글 낱말',ko.word,studyImage(ko.image)],['영어 낱말',en.word,studyImage(en.image)],['따라 쓰기','가 · A · 1',paper]];
    app.querySelector('nav').innerHTML=rows.map(([label,text,image],i)=>`<button data-write="${i}">${image}
      <span><small>${label}</small>${text}</span>${icon('next')}</button>`).join('');
    app.querySelector('[data-write="0"]').onclick=()=>openNotebook(age,'ko',ko.word);
    app.querySelector('[data-write="1"]').onclick=()=>openNotebook(age,'en',en.word);
    app.querySelector('[data-write="2"]').onclick=()=>openSketch(age,'syllables');
  }
  app.querySelectorAll('[data-group]').forEach((b,i)=>b.onclick=()=>pick(i));
  pick(filters.age);
}
function pondPicture(page){
  const n=[1,6,9,10].indexOf(page);
  return studyImage([11,5,24,62+12][Math.max(0,n)]);
}
