"""Cover-to-game rehearsal and home activity suggestions in all three classrooms."""
from functools import partial
from http.server import ThreadingHTTPServer
from shutil import which
from threading import Thread
import sys

from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


def drag_demo_pearl(page,cancel=False):
    c=page.context.new_cdp_session(page)
    def touch(action,box=None):
        points=[] if not box else [dict(id=1,x=box['x']+box['width']/2,y=box['y']+box['height']/2)]
        c.send('Input.dispatchTouchEvent',dict(type='touch'+action,touchPoints=points))
    touch('Start',page.locator('.reef-demo [data-pick]').last.bounding_box())
    touch('Move',page.locator('.reef-mini-gold').bounding_box())
    page.wait_for_selector('.reef-mini-gold.receiving')
    assert page.is_visible('.reef-demo .reef-ghost .reef-jewel')
    touch('Cancel' if cancel else 'End')
    page.wait_for_selector('.reef-demo .receiving,.reef-demo .carrying',state='detached')
    c.detach()


def route_drag(page,action):
    """A miss, cancelled contact or closing a held drag never advances the map."""
    c=page.context.new_cdp_session(page)
    def send(phase,el):
        r=el.bounding_box()
        x,y=r['x']+r['width']/2,r['y']+r['height']/2
        if action=='pen':
            kind={'Start':'Pressed','Move':'Moved','End':'Released'}[phase]
            c.send('Input.dispatchMouseEvent',dict(type='mouse'+kind,x=x,y=y,
                pointerType='pen',button='left',buttons=int(phase!='End'),clickCount=int(phase!='Move')))
        else:
            c.send('Input.dispatchTouchEvent',dict(type='touch'+phase,
                touchPoints=[dict(id=1,x=x,y=y)] if phase in ('Start','Move') else []))
    pilot=page.locator('.reef-mini-pilot')
    port=page.locator('.reef-demo [data-pick]')
    before=page.locator('#tutorial [role=status]').aria_snapshot()
    send('Start',pilot)
    send('Move',page.locator('.reef-row:nth-child(2) > .reef-tile') if action=='miss' else port)
    page.wait_for_selector('.reef-ghost .reef-sub')
    assert port.evaluate("b=>b.matches('.receiving')")==(action!='miss')
    if action=='close':
        page.keyboard.press('Escape')
        assert not page.is_visible('#tutorial')
        c.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
    else:
        send('Cancel' if action=='cancel' else 'End',port)
        if action in ('miss','cancel'):
            assert page.locator('#tutorial [role=status]').aria_snapshot()==before
    assert not page.locator('.reef-demo .receiving,.reef-demo .carrying,.reef-demo .reef-ghost:not([hidden])').count()
    c.detach()


def check_landscape(page):
    page.set_viewport_size(dict(width=568,height=320))
    assert page.evaluate("""()=>{
        const d=document.querySelector('#tutorial');
        return d.scrollWidth<=d.clientWidth+1 && d.scrollHeight<=d.clientHeight+1 &&
            [...d.querySelectorAll('button:not([hidden]),.reef-mini-pilot')].every(b=>{
                const r=b.getBoundingClientRect();
                return r.top>=0 && r.bottom<=innerHeight && r.width>=44 && r.height>=44
            })
    }"""),page.locator('#tutorial').aria_snapshot()
    page.set_viewport_size(dict(width=320,height=568))


def check(browser,url,path,shots=None):
    page=browser.new_page(has_touch=True,viewport=dict(width=320,height=568),reduced_motion='reduce')
    page.set_default_timeout(8000)
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    if path.endswith('.html'):
        page.context.set_offline(True)
        page.evaluate('window.parts=[]')
        with open(path) as f:
            while chunk:=f.read(512*1024):
                page.evaluate('s=>parts.push(s)',chunk)
        page.evaluate("()=>{const s=parts.join('');delete window.parts;document.open();document.write(s);document.close()}")
    else:
        page.goto(url+('' if path=='source' else path+'/'))
    page.tap('.change-shelf')
    for age,(title,idea) in enumerate([('진주 왕관','왕관'),('산호 짝꿍','양말'),('보물 항로','잠수함')]):
        page.tap('#age-'+str(age))
        page.tap('.find-grid')
        page.get_by_role('button',name=title,exact=True).tap()
        box=page.locator('.cover-pick:has(.located)')
        assert box.locator('.start-pick').inner_text().endswith(title)
        box.locator('.listen').tap()
        assert box.locator('.listen').get_attribute('aria-label')=='멈추기'
        if path=='source':
            page.evaluate("""window.snapshot=()=>JSON.stringify([recent,suggestion,[...courseDecks],
                [...stars],[...earned],localStorage]);window.initial=snapshot()""")
        box.locator('.rehearse').press('Enter')
        prompt=page.locator('#tutorial [role=status]')
        initial=prompt.aria_snapshot()
        assert ['별 진주와 하트 진주','조개 두 개','별 다음은 하트'][age] in initial,initial
        for step in range(2):
            page.wait_for_selector('.reef-demo')
            if step:
                message=prompt.aria_snapshot()
                assert ['하트 진주를 넣었어','2번 조개에서 문어','별에 도착'][age] in message,message
                assert ['별 진주를 눌러','1번 조개를 눌러','하트를 눌러'][age] in message,message
            check_landscape(page)
            if shots:page.screenshot(path=shots/f'pair-{age}-{step}.png')
            assert page.evaluate("""()=>{
                const root=document.querySelector('#tutorial');
                return root.scrollWidth<=root.clientWidth+1 && [...root.querySelectorAll('[data-pick]')].every(b=>
                    b.offsetHeight>=44 && b.offsetWidth>=44);
            }""")
            if age==0:
                if not step:
                    drag_demo_pearl(page,cancel=True)
                    assert prompt.aria_snapshot()==initial
                drag_demo_pearl(page)
            elif age==2:
                if not step:
                    route_drag(page,'miss')
                    route_drag(page,'cancel')
                route_drag(page,'pen' if step else 'touch')
            else:
                page.locator('.reef-demo [data-pick]').last.tap()
        page.wait_for_selector('.use-demo')
        check_landscape(page)
        if shots:page.screenshot(path=shots/f'pair-{age}-done.png')
        assert ['복어','문어 두 마리','보물 상자'][age] in prompt.aria_snapshot()
        if age==2:
            chest=page.locator('.reef-demo .reef-chest')
            assert chest.is_visible()
            assert chest.evaluate("""el=>{
                const style=part=>getComputedStyle(el.querySelector('.reef-'+part));
                return !el.getAnimations({subtree:true}).length &&
                    style('shut').visibility==='hidden' && style('lid').transform==='none' &&
                    style('loot').opacity==='1' && style('loot').visibility==='visible';
            }""")
        page.tap('.repeat-demo')
        assert prompt.aria_snapshot()==initial
        page.locator('.reef-demo [data-pick]').first.press('Enter')
        assert ['별 진주를 넣었어','1번 조개에서 문어','별에 도착'][age] in prompt.aria_snapshot()
        if age==2:
            route_drag(page,'close')
            box.locator('.rehearse').tap()
            assert prompt.aria_snapshot()==initial
            page.locator('.reef-demo [data-pick]').tap()
            page.locator('.reef-demo [data-pick]').press('Space')
            page.wait_for_selector('.use-demo')
        page.keyboard.press('Escape')
        assert not prompt.text_content()
        assert page.evaluate("document.activeElement.matches('.rehearse')")
        if path=='source':assert page.evaluate('snapshot()===initial')
        def deck():
            return page.evaluate("JSON.stringify(courseDecks.get('ocean')??null)")
        if path=='source':before=deck()
        box.locator('.start-pick').tap()
        page.wait_for_selector('.reef-head')
        assert page.inner_text('.reef-head h1')==title
        if path=='source':
            assert page.evaluate('([t,i])=>recent[0]===t && suggestion.includes(i)',[title,idea])
            assert deck()==before,'unseen bubble game drew friends'
        assert page.locator('.bubble').count()==0
        page.tap('.reef-return')
        if path=='source':
            after=deck()
            assert after!=before
        bubbles=page.locator('.bubble')
        assert bubbles.count()==[4,6,9][age]
        page.tap('.sea-seek')
        bubbles.first.tap()
        assert bubbles.first.is_disabled()
        def board():
            return bubbles.evaluate_all('bs=>bs.map(b=>[b.dataset.friend,b.disabled])')
        original=board()
        clue=page.locator('.sea-hint .listen').get_attribute('data-play')
        if path=='source':assert page.evaluate("recent[0]==='바닷속 톡톡' && suggestion===playIdeas.bubbles")
        page.tap('.reef-enter')
        if path=='source':assert page.evaluate('([t,i])=>recent[0]===t && suggestion.includes(i)',[title,idea])
        page.tap('.reef-return')
        assert board()==original
        assert page.get_attribute('.sea-seek','aria-pressed')=='true'
        assert page.locator('.sea-hint .listen').get_attribute('data-play')==clue
        if path=='source':assert deck()==after
        page.tap('.reef-enter')
        page.tap('#home')
        assert page.evaluate("document.activeElement.matches('.start-pick')")
        assert not errors,errors
    page.close()
    print(path,'reef grid, audio, two steps, reset, direct launch, return passed')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        for arg in sys.argv[1:] or ['source']:
            check(browser,'http://127.0.0.1:%s/'%server.server_port,arg)
        browser.close()
