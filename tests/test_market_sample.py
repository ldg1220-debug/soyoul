"""Play all three activities in the small download while disconnected."""
from pathlib import Path
from shutil import which
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as sw:
    b=sw.chromium.launch(executable_path=which('chromium'))
    p=b.new_page(has_touch=True,offline=True)
    p.set_default_timeout(7000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    data=Path(sys.argv[1]).read_text()
    assert not ('@@' in data or 'assets/' in data)
    p.set_content(data)
    p.evaluate('document.fonts.ready')
    assert p.locator('nav button').count()==3,errors
    n=p.evaluate('''async()=>{
      const ac=new AudioContext();
      for(const url of Object.values(clips)){
        const sample=await ac.decodeAudioData(await (await fetch(url)).arrayBuffer());
        if(sample.duration<.35)throw Error('short clip');
      }
      await ac.close();
      return Object.keys(clips).length;
    }''')
    for w,h in [(320,568),(390,844),(568,320),(768,1024),(1024,768)]:
        p.set_viewport_size(dict(width=w,height=h))
        assert p.evaluate('''()=>document.documentElement.scrollWidth<=innerWidth &&
          [...document.querySelectorAll('button')].every(b=>b.offsetWidth>=44 && b.offsetHeight>=44)''')
        if len(sys.argv)>2 and w in [320,390,768]:
            p.screenshot(path=str(Path(sys.argv[2])/('mini'+str(w)+'.png')))
        p.tap('nav button:last-child')
        p.wait_for_function('!player.paused && player.currentTime>0')
        p.tap('.wallet-head .listen')
        assert p.evaluate('player.paused')
        p.tap('.cash[data-value="50"]')
        p.wait_for_function("player.src===clips['wallet-50'] && !player.paused")
        p.keyboard.press('Escape')
        p.tap('#sound')
        for level in range(3):
            p.locator('nav button').nth(level).tap()
            assert not p.is_visible('.wallet-head .listen')
            p.evaluate('''()=>{
              const el=s=>document.querySelector(s);
              for(let k=0;k<3;k++){
                for(let i=0;i<12 && el('.shop-next').disabled;i++){
                  el('.suggest').click();
                  el('.cash.suggested-money').click();
                }
                el('.shop-next').click();
              }
              if(!el('.wallet-finish') || !player.paused)throw Error('not finished');
            }''')
            if len(sys.argv)>2 and w==390 and level==2:
                p.screenshot(path=str(Path(sys.argv[2])/'receipt.png'))
            p.tap('.wallet-exit')
        p.tap('#sound')
    assert not errors,errors
    print(n,'recordings decoded, 5 sizes, 45 items, stop, mute, offline, no HTTP requests passed')
    b.close()
