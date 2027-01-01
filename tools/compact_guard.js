// Probe a real, embedded sheet. No autoplay, preference changes or network.
(()=>{
  const picture=new Image();
  function warn(message){
    const box=document.createElement('dialog');
    box.id='format-note';
    box.setAttribute('aria-labelledby','format-title');
    const title=document.createElement('h2');
    title.id='format-title';
    title.textContent='기본판으로 열어 주세요';
    const text=document.createElement('p');
    text.textContent=message+' 보호자와 함께 소율이랑 기본판을 열어 주세요.';
    const button=document.createElement('button');
    button.className='primary';
    button.textContent='안내 닫기';
    button.onclick=()=>box.remove();
    box.append(title,text,button);
    document.body.append(box);
    if(box.showModal)box.showModal();
    else box.setAttribute('open','');
  }
  picture.onerror=()=>warn('여기서는 경량판의 그림을 볼 수 없어요.');
  picture.onload=()=>{
    if(!new Audio().canPlayType('audio/ogg; codecs="opus"')){
      warn('여기서는 경량판의 목소리를 들을 수 없어요.');
    }
  };
  picture.src='__AVIF__';
})();
