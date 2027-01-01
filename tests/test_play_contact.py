"""Real Chromium touch events for the first active object on a multi-touch board."""
from pathlib import Path
from shutil import which
from statistics import median
import sys

from playwright.sync_api import sync_playwright


def run(path):
    with sync_playwright() as sw:
        b=sw.chromium.launch(executable_path=which('chromium'))
        p=b.new_page(has_touch=True,offline=True,viewport={'width':390,'height':844})
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('console',lambda m:errors.append(m.text[:120]) if m.type=='error' else None)
        p.set_content(path.read_text(),timeout=45000)
        p.evaluate('document.fonts.ready')
        p.tap('#sound')
        p.evaluate("""()=>{
            window.pressTimes=[];
            document.addEventListener('pointerdown',e=>{
              if(!e.target.closest('.juice-fruit'))return;
              const start=performance.now();
              requestAnimationFrame(()=>pressTimes.push(performance.now()-start));
            },true);
        }""")
        c=p.context.new_cdp_session(p)
        def send(kind,*pts):
            c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,
                touchPoints=[dict(id=i+1,x=x,y=y) for i,(x,y) in enumerate(pts)]))
        def center(selector):
            return tuple(p.locator(selector).first.evaluate(
                "b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}"))
        for mode in ['simple','wobble','palmfirst','tapinterfere','holdthenpalm','dragwithpalm',
                     'holdoutside','interrupted','drag','reverse','jittertap','planted','dragreturn','cancel']:
            p.evaluate("openJuice('little')")
            fruit=center('.juice-fruit')
            orange=center('[data-fruit="2"]')
            jug=center('.juice-blend')
            edge=(2,350)
            alt=(fruit[0]+15,fruit[1]+2)
            if mode in ('palmfirst','dragwithpalm'):
                send('Start',edge)
                send('Start',edge,fruit)
            elif mode=='reverse':
                send('Start',orange)
                send('Start',orange,fruit)
            else:
                send('Start',fruit)
            if mode in ['tapinterfere','planted']:send('Start',fruit,orange)
            if mode=='holdthenpalm':send('Start',fruit,edge)
            assert p.locator('.piece-held').count()==1 and not p.inner_text('.juice-description'),mode
            assert p.locator('.piece-held').get_attribute('data-fruit')==('2' if mode=='reverse' else '0')
            if mode in ['wobble','jittertap']:send('Move',alt)
            if mode=='jittertap':send('Move',fruit)
            if mode=='dragwithpalm':send('Move',edge,jug)
            if mode=='holdoutside':send('Move',(2,2))
            if mode=='interrupted':p.evaluate("window.dispatchEvent(new Event('resize'))")
            if mode in ['drag','dragreturn']:send('Move',jug)
            if mode=='planted':send('Move',jug,orange)
            if mode=='dragreturn':send('Move',fruit)
            send('Cancel' if mode=='cancel' else 'End')
            p.wait_for_timeout(50)
            result=p.inner_text('.juice-description')
            expected='' if mode in ['holdoutside','interrupted','dragreturn','cancel'] else '귤' if mode=='reverse' else '딸기'
            assert result==expected,(mode,result,expected)
            assert not p.locator('.piece-held,.juice-over,.juice-carry:not(:empty)').count()
            print(mode,result or 'unchanged')
        times=p.evaluate('pressTimes')
        print(len(times),'pointerdowns to next frame callback in ms, median',round(median(times),1),'max',round(max(times),1))
        p.evaluate("""()=>{
          openJuice(2);
          const pick=i=>document.querySelector('[data-fruit="'+i+'"]').click();
          const guest=document.querySelector('.juice-guest');
          pick(0);
          const first=document.querySelector('.juice-contents g');
          const ticket=document.querySelector('.juice-recipe');
          pick(2);
          if(!first.isConnected || !guest.isConnected || !ticket.isConnected)throw Error('redrew unchanged art');
          const slices=()=>Array.from(document.querySelector('.juice-contents').children,x=>x.dataset.slice).join('');
          if(slices()!=='02' || !ticket.querySelector('b'))throw Error('incorrect order');
          document.querySelector('.juice-undo').click();
          if(slices()!=='0' || !first.isConnected)throw Error('undo replaced initial slice');
          showHome();
          if(guest.isConnected)throw Error('old shop visible');
        }""")
        assert not errors,errors
        print('Stable guests and slices, hidden ticket, undo and return passed')
        b.close()


if __name__=='__main__':
    run(Path(sys.argv[1]))
