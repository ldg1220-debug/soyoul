// Only local play scenes, shared controls and voices. No saved child profile.
function showHome(){
  setScreen(true);
  opened('','그림을 골라 함께 놀아요. 소리를 끄거나 움직임을 줄여도 돼요.');
  const [peek,fruit]=littleMenu.fun;
  render(`<section class="trip"><h1 tabindex="-1">오늘은 뭐 하고 놀까?</h1>
    <nav aria-label="놀이 고르기">
      <button class="trip-juice">${juiceCover(0)}<span>별빛 주스 가게</span></button>
      <button class="trip-peek">${picnicCover(peek)}<span>누구게? 까꿍!</span></button>
      <button class="trip-fruit">${picnicCover(fruit)}<span>과일 쏙쏙</span></button>
      <button class="trip-post"><span aria-hidden="true" class="post-art">${postScene(0)}${mailBox()}
        <span class="stamp">${letterImage(0)}</span></span><span>알파벳 우체국</span></button>
    </nav></section>`);
  function play(which,age,start){
    app.querySelector('.trip-'+which).onclick=()=>{
      filters.age=age;
      setScreen(false);
      start();
    };
  }
  play('juice',0,()=>openJuice(0));
  play('peek','little',()=>playLittle(peek));
  play('fruit','little',()=>playLittle(fruit));
  play('post',0,()=>openPost(0,showHome));
}
