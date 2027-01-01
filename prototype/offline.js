// The optional web download is local to this address and browser. The HTML
// export already includes everything and never contacts a release server.
(() => {
  const box=document.querySelector('#offline');
  const pick=s=>box.querySelector('.'+s);
  const note=pick('offline-note'),status=pick('offline-message');
  const save=pick('save-pack'),remove=pick('remove-pack'),cancel=pick('cancel-pack');
  const confirm=pick('ask-remove'),progress=box.querySelector('progress');
  if(typeof clips!=='undefined'){
    note.textContent='이 파일에는 그림과 목소리가 모두 들어 있어요. 인터넷 없이도 쓸 수 있어요.';
    return;
  }
  if(!window.isSecureContext || !('serviceWorker' in navigator) || !('caches' in window)){
    note.textContent='이 환경에서는 웹 저장을 쓸 수 없어요. 보안 연결을 사용하는 브라우저에서 열어 주세요.';
    return;
  }

  const base=new URL('./',location.href).href;
  const cacheName='soyoul.offline.v1:'+base;
  const entry=base+'index.html';
  const asset=([path,,hash])=>base+path+'?sha256='+hash;
  const catalog=id=>entry+'?pack='+id;
  const edition=home=>home?.headers.get('X-Soyoul-Release') || (home?'legacy':'');
  const size=n=>n<1000000?Math.ceil(n/1000)+'KB':Math.ceil(n/100000)/10+'MB';
  const network={cache:'no-store',mode:'same-origin',redirect:'error'};
  let busy=false,controller,version=0,plan;
  function controls(state){
    save.hidden=state!=='ready' && state!=='update';
    save.textContent=state==='update'?'새 내용만 받기':'이 기기에 저장';
    cancel.hidden=progress.hidden=state!=='busy';
    remove.hidden=!['saved','partial','update'].includes(state);
    confirm.hidden=state!=='remove';
  }
  async function digest(bytes){
    const hash=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function valid(rows){
    const paths=new Set();
    return Array.isArray(rows) && rows.length>1 && rows[0][0]==='index.html' &&
      rows.every(([path,length,hash])=>{
        if(typeof path!=='string' || paths.has(path) ||
           !/^(index\.html|manifest\.webmanifest|prototype\/[\w./-]+)$/.test(path) ||
           path.includes('..') || !Number.isSafeInteger(length) || length<=0 ||
           !/^[a-f0-9]{64}$/.test(hash))return false;
        paths.add(path);
        return true;
      });
  }

  // A catalog check is allowed only while looking at the caregiver's panel.
  // The actual transfer still needs an explicit tap, including for updates.
  async function inspect(message=''){
    if(busy)return;
    const token=++version;
    plan=null;
    controls('idle');
    status.textContent=message;
    note.textContent='저장 상태를 확인하고 있어요.';
    let prior='';
    try{
      const exists=await caches.has(cacheName);
      const home=exists?await caches.match(entry,{cacheName}):null;
      if(token!==version)return;
      prior=edition(home);
      if(prior){
        note.textContent='저장한 놀이와 동화를 쓸 수 있어요. 새 내용을 확인하고 있어요.';
        controls('saved');
      }else if(exists){
        note.textContent='저장이 끝나지 않았어요. 남은 저장본을 지운 뒤 다시 시도해 주세요.';
        controls('partial');
        return;
      }
      const response=await fetch('offline-list.json',network);
      if(!response.ok)throw Error('inventory');
      const rows=await response.json();
      if(!valid(rows))throw Error('inventory');
      const json=JSON.stringify(rows);
      const id=await digest(new TextEncoder().encode(json));
      const cache=prior && await caches.open(cacheName);
      const keys=new Set(cache?(await cache.keys()).map(k=>k.url):[]);
      const previous=prior && prior!=='legacy' && await cache.match(catalog(prior));
      const sameIndex=previous && (await previous.json())[0][2]===rows[0][2];
      const changes=rows.filter((r,i)=>i?!keys.has(asset(r)):!sameIndex);
      if(token!==version)return;
      if(prior===id && !changes.length){
        note.textContent='최신판을 저장했어요. 인터넷 없이도 같은 주소에서 열 수 있어요.';
        return;
      }
      plan={id,prior,rows,json,sameIndex};
      const bytes=changes.reduce((sum,r)=>sum+r[1],0);
      if(prior){
        note.textContent=(prior==='legacy'?'기존 파일을 확인해 필요한 것만 받아요. 최대 '+size(bytes)+'예요.':
          changes.length?'새로 받을 파일 '+changes.length+'개 · 약 '+size(bytes):'저장 목록만 달라졌어요.')+
          ' 지금 쓰는 판은 새 판이 준비될 때까지 그대로 유지돼요.';
        controls('update');
      }else{
        note.textContent='그림과 목소리 등 약 '+size(bytes)+'를 이 브라우저에 저장해요. 와이파이에 연결하고 끝날 때까지 이 창을 열어 두세요. 기기 공간이 부족하면 저장본이 사라질 수 있어요.';
        controls('ready');
      }
    }catch{
      if(token===version)note.textContent=prior?'저장한 놀이와 동화를 쓸 수 있어요. 새 내용은 연결 후 다시 확인해 주세요.':
        '저장 상태를 확인할 수 없어요. 인터넷 연결과 기기 저장 설정을 확인한 뒤 이 메뉴를 다시 열어 주세요.';
    }
  }

  async function exclusive(action){
    if(busy)return;
    ++version;
    busy=true;
    let result;
    try{
      result=navigator.locks?await navigator.locks.request(cacheName,{ifAvailable:true},
        lock=>lock?action():'다른 창에서 저장 중이에요.'):await action();
    }catch{
      result='지금은 저장 공간을 쓸 수 없어요. 기기 설정을 확인해 주세요.';
    }finally{
      busy=false;
      await inspect(result);
    }
  }

  async function download(){
    if(!plan)return;
    const {id,prior,rows,json,sameIndex}=plan;
    const home=await caches.match(entry,{cacheName});
    if(edition(home)!==prior)return '다른 창에서 저장 상태가 바뀌었어요.';
    const cache=await caches.open(cacheName);
    const existing=new Set((await cache.keys()).map(k=>k.url));
    const pending=rows.slice(1).filter(r=>!existing.has(asset(r)));
    const tasks=[],staged=[];
    let completed=0,cursor=0;
    controller=new AbortController();
    const {signal}=controller;
    progress.value=0;
    progress.max=pending.length+1;
    status.textContent='저장을 준비하고 있어요.';
    note.textContent='창을 닫지 말고 기다려 주세요. 저장이 끝나면 알려 드릴게요.';
    controls('busy');
    async function checked(row){
      const [path,length,expected]=row;
      const url=base+path;
      const matches=async r=>{
        if(!r?.ok || r.status!==200)return false;
        const bytes=await r.clone().arrayBuffer();
        return bytes.byteLength===length && await digest(bytes)===expected;
      };
      // Pre-catalog installs can reuse verified media, too.
      if(prior==='legacy'){
        const local=await cache.match(url);
        if(await matches(local))return local;
      }
      const response=await fetch(url,{...network,signal});
      if(!await matches(response))throw Error('asset');
      return response;
    }
    async function worker(){
      while(cursor<pending.length){
        if(signal.aborted)throw Error('abort');
        const row=pending[cursor++];
        const key=asset(row);
        const response=await checked(row);
        await cache.put(key,response);
        staged.push(key);
        progress.value=++completed;
        if(completed%20===0)status.textContent='저장 중 · '+Math.floor(100*completed/progress.max)+'%';
      }
    }
    try{
      // Re-registering an active worker can block on the network right
      // after reconnect. Browsers check for worker updates on navigation.
      const sw=navigator.serviceWorker;
      const workerURL=base+'offline-worker.js';
      if(sw.controller?.scriptURL!==workerURL){
        const registration=await sw.register(workerURL,{scope:base});
        if(registration.scope!==base)throw Error('scope');
        const ready=await sw.ready;
        if(ready.scope!==base || ready.active?.scriptURL!==workerURL)throw Error('scope');
      }
      if(signal.aborted)throw Error('abort');
      for(let i=0;i<6;i++)tasks.push(worker());
      await Promise.all(tasks);
      const page=sameIndex?home:await checked(rows[0]);
      const headers=new Headers(page.headers);
      headers.set('X-Soyoul-Release',id);
      // Response.body is already decoded when served with gzip or Brotli.
      for(const name of ['Content-Encoding','Content-Length','Vary'])headers.delete(name);
      const manifest=catalog(id);
      await cache.put(manifest,new Response(json));
      if(!existing.has(manifest))staged.push(manifest);
      if(signal.aborted || edition(await cache.match(entry))!==prior)throw Error('interrupted');
      cancel.hidden=true;
      // This single replacement publishes the complete set. Never overwrite
      // a file the current edition still needs before this point.
      await cache.put(entry,new Response(page.body,{headers}));
      progress.value=progress.max;
    }catch{
      const cancelled=signal.aborted;
      controller.abort();
      await Promise.allSettled(tasks);
      if(!prior)await caches.delete(cacheName);
      else await Promise.allSettled(staged.map(key=>cache.delete(key)));
      return (cancelled?'저장을 취소했어요.':'저장을 마치지 못했어요. 연결과 빈 공간을 확인해 주세요.')+
        (prior?' 기존 저장본은 그대로예요.':'');
    }finally{
      controller=null;
    }
    const keep=new Set([entry,catalog(id),...rows.slice(1).map(asset)]);
    // Garbage collection is best effort, never roll back a committed pack.
    const stale=[...existing].filter(key=>!keep.has(key));
    for(let i=0;i<stale.length;i+=16)await Promise.allSettled(stale.slice(i,i+16).map(key=>cache.delete(key)));
    return prior?'새 내용을 저장했어요. 다시 열면 새 판을 쓸 수 있어요.':'오프라인 준비를 마쳤어요.';
  }
  save.onclick=()=>exclusive(download);
  cancel.onclick=()=>{
    if(!controller)return;
    controller.abort();
    status.textContent='취소하고 있어요.';
  };
  remove.onclick=()=>{++version;controls('remove');};
  pick('keep-pack').onclick=()=>inspect();
  pick('confirm-remove').onclick=()=>exclusive(async()=>{
    await caches.delete(cacheName);
    return '오프라인 저장본을 지웠어요. 별과 스티커는 그대로예요.';
  });
  box.ontoggle=()=>{if(box.open)inspect();};
})();
