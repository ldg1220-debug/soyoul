"""Standalone shop. Test gesture tolerance and action-to-frame latency."""
import sys
from pathlib import Path
from shutil import which
from statistics import median
from playwright.sync_api import sync_playwright


def run(path):
    with sync_playwright() as sw:
        b=sw.chromium.launch(executable_path=which('chromium'))
        p=b.new_page(has_touch=True,offline=True,viewport={'width':390,'height':844})
        p.set_default_timeout(9000)
        issues=[]
        p.on('pageerror',lambda e:issues.append(str(e)))
        p.on('request',lambda r:issues.append(r.url) if r.url.startswith('http') else None)
        p.set_content(path.read_text(),timeout=45000)
        p.evaluate('document.fonts.ready')
        assert not issues,issues
        p.tap('#sound')
        for i in range(4):
            p.locator('.juice-entry').nth(i).tap()
            assert p.is_visible('.juice-shop.theme-'+str(i)),issues
            p.tap('.try-how')
            for _ in range(3):p.tap('.demo-board [data-pick]')
            p.tap('.use-demo')
            p.locator('.juice-fruit').first.tap()
            p.tap('.juice-blend')
            p.tap('.pal-1')
            p.tap('.juice-end')
            p.tap('.juice-leave')
        print('All four shop entrances, tutorials, mix, serve and exit offline')
        p.locator('.juice-entry').first.tap()
        p.tap('#sound')
        p.locator('.juice-fruit').last.tap()
        p.wait_for_function("!player.paused && player.src===clips['bakery-2']")
        p.tap('.juice-blend')
        p.tap('.pal-0')
        p.wait_for_function("!player.paused && player.src===clips['juice-2-tori']")
        p.tap('.juice-blend')
        p.tap('#sound')
        p.evaluate("""()=>{
          window.latencies=[];
          const b=document.querySelector('.juice-fruit');
          b.addEventListener('click',()=>{
            const start=performance.now();
            requestAnimationFrame(()=>latencies.push(performance.now()-start));
          },true);
        }""")
        for i in range(12):
            p.locator('.juice-fruit').first.tap()
            p.wait_for_function('n=>latencies.length===n',arg=i+1)
            assert p.inner_text('.juice-description')=='딸기'
            p.tap('.juice-undo')
        times=p.evaluate('latencies')
        print('12 muted click to next animation frame intervals in ms',round(median(times),1),'median',round(max(times),1),'max')
        print('Not hardware touch to display or speaker latency')
        c=p.context.new_cdp_session(p)
        x,y=p.locator('.juice-fruit').first.evaluate("b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}")
        one={'x':x,'y':y,'id':1}
        two={'x':x+105,'y':y,'id':2}
        for kind,points in [('touchStart',[one]),('touchStart',[one,two]),('touchEnd',[one]),('touchEnd',[])]:
            c.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=points))
        p.wait_for_timeout(150)
        assert p.inner_text('.juice-description') =='딸기'
        assert not p.is_visible('.juice-carry:not(:empty)') and not issues,issues
        print('Second simultaneous finger did not add a second fruit or leave a drag proxy.')
        b.close()


if __name__=='__main__':
    run(Path(sys.argv[1]))
