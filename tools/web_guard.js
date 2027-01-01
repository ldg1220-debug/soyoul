// Install ahead of the built module. No user data, error text, telemetry,
// persistent counters or automatic reload loop.
(()=>{
  let showing=false;
  function recover(){
    if(showing)return;
    showing=true;
    const display=()=>{
      const box=document.createElement('dialog');
      box.id='play-recovery';
      box.setAttribute('aria-labelledby','recovery-title');
      const title=document.createElement('h2');
      title.id='recovery-title';
      title.textContent='잠깐 쉬었다 다시 해 볼까요?';
      const message=document.createElement('p');
      message.textContent='처음으로 돌아가요. 지금 하던 놀이는 처음부터 시작해요.';
      const reload=document.createElement('button');
      reload.textContent='다시 열기';
      reload.className='primary';
      reload.onclick=()=>location.reload();
      box.append(title,message,reload);
      box.oncancel=e=>e.preventDefault();
      document.body.append(box);
      box.showModal();
      window.dispatchEvent(new Event('soyoul-recovery'));
    };
    if(document.body)display();
    else document.addEventListener('DOMContentLoaded',display,{once:true});
  }
  window.addEventListener('error',event=>{
    if(event.target===window || event.target?.matches?.('script[type=module]'))recover();
  },true);
  window.addEventListener('unhandledrejection',recover);
})();
