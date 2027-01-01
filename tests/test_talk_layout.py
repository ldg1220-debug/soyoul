"""Compare the same questions and exit controls on compact and wide displays."""
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread
import sys

from playwright.sync_api import sync_playwright
from test_web_build import Quiet

ROOT=Path(__file__).resolve().parents[1]
SIZES=[(320,568),(375,667),(390,844),(568,320),(667,375),(844,390),(768,1024),(1024,768),
       (360,640),(360,701),(412,823),(430,932),(640,360),(740,360),(915,412),(932,430),(689,550)]
LAYOUT="""()=>{
  const one=s=>document.querySelector(s);
  const visible=b=>{const r=b.getBoundingClientRect();return r.top>=-.5 && r.bottom<=innerHeight+.5 &&
    r.left>=-.5 && r.right<=innerWidth+.5 && r.width>=43.99 && r.height>=43.99;};
  const counts={friend:[0,0,0],pond:[0,0,0],forest:[0,0,0],little:[0,0,0],'little-reply':[0,0,0]};
  const issues=[];
  function check(name,id,last,leave){
    const result=counts[name];
    result[0]++;
    const buttons=[...app.querySelectorAll(last)];
    if(!buttons.length || !buttons.every(visible))result[1]++;
    if(!visible(one(leave)))result[2]++;
    let controls=[...document.querySelectorAll('header button,main button')].filter(b=>b.offsetWidth);
    const failed=controls.filter(b=>!visible(b) || b.scrollWidth>b.clientWidth+1);
    if(!one('#quick-message')?.offsetWidth)failed.push(one('header'));
    if(![...app.querySelectorAll('.pond-dialogue.young .choice')].every(b=>b.offsetHeight>=72))
      failed.push(one('.choice'));
    if(failed.length || document.documentElement.scrollWidth>innerWidth)
      issues.push([id,...failed.map(b=>(b.id||b.className)+' '+Math.round(b.getBoundingClientRect().bottom))]);
  }
  // Preserve actual volume control dimensions without starting hundreds of clips.
  for (const age of [0,1,2]){
    filters.age=age;
    for (const story of conversations[age]){
      practice(story);
      check('friend',story.id,'.choice','.end-talk');
      if(story.turns.length===1)continue;
      for(let n=0;n<2;n++){
        practice(story);app.querySelectorAll('.choice')[n].click();
        check('friend',story.id+n,'.choice','.end-talk');
      }
    }
  }
  for(const age of ['little',0,1,2]){
    filters.age=age;
    for(const role of [0,1]){
      pondConversation(age,role);
      check('pond','pond'+age+role,'.choice','.leave-pond');
    }
    for(const [n,story] of forestStories[age].entries()){
      visitForest(age,n);
      check('forest',story.id,'.choice','.forest-end');
    }
  }
  filters.age='little';
  for (const item of littleMenu.chat){
    playLittle(item);
    check('little',item.id,'.little-choice,.skip','.more');
    for(const action of [...app.querySelectorAll('.little-choice,.skip')]){
      action.click();
      check('little-reply',item.id+' reply','.little-choice,.skip,.again','.more');
    }
  }
  return {counts,issues};
}"""


def check(browser,url,baseline):
    page=browser.new_page(has_touch=True,reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    page.evaluate('document.fonts.ready')
    page.evaluate("()=>{speak=()=>{};}")
    problems=0
    for index,(w,h) in enumerate(SIZES):
        page.set_viewport_size(dict(width=w,height=h))
        if index in (0,8):
            totals={}
        for on in (True,False):
            page.evaluate("on=>{soundOn=on;updateSound()}",on)
            result=page.evaluate(LAYOUT)
            if on:
                for name,row in result['counts'].items():
                    t=totals.setdefault(name,[0,0,0])
                    for i,n in enumerate(row):
                        t[i]+=n
            if result['issues'] and not baseline:
                problems+=len(result['issues'])
                print(w,h,'voice',on,result['issues'][:8],flush=True)
        if index in (7,len(SIZES)-1):
            print('Voice on. Screens, options outside, exits outside',totals,flush=True)
    page.close()
    assert not errors,errors
    assert not problems,problems


if __name__=='__main__':
    base=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT
    with sync_playwright() as sw,ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(base))) as server:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        check(browser,'http://127.0.0.1:%d/'%server.server_port,base!=ROOT)
        browser.close()
        server.shutdown()
