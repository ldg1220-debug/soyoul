"""Play the three class-specific games with real browser events and local audio."""
from functools import partial
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet, root


def check_selection(p,index=None):
    cards=p.locator('.reef-card')
    expected=[i==index for i in range(cards.count())]
    assert cards.evaluate_all("bs=>bs.map(b=>b.ariaPressed)")==[str(v).lower() for v in expected]
    assert cards.evaluate_all("""bs=>bs.map(b=>!!b.querySelector('.reef-jewel').getClientRects().length)""")==expected
    if index is not None:
        assert '[pressed]' in cards.nth(index).aria_snapshot()
    for card in p.locator('.reef-card:not(.revealed)').all():
        assert ',' not in card.get_attribute('aria-label').replace(', 같은 짝','')


def check_hint(p,kind=None):
    board=p.locator('.reef-board')
    cue=board.locator('.reef-cue')
    current=board.locator('[aria-current="step"]')
    status=p.locator('.reef-status [role=status]')
    if kind is None:
        assert not cue.count() and not current.count()
        assert not status.locator('.reef-announcement').text_content()
        return
    assert cue.count()==current.count()==1 and cue.get_attribute('aria-current')=='step'
    name=cue.get_attribute('aria-label')
    assert name.endswith(', '+kind),name
    assert board.get_by_role('button',name=name,exact=True).count()==1
    assert name in status.aria_snapshot()
    if kind=='같은 짝':
        for card in board.locator('.reef-card:not(.revealed)').all():
            number=card.evaluate("b=>[...b.parentElement.children].indexOf(b)+1")
            expected=f'{number}번 조개'+(', 같은 짝' if card.get_attribute('aria-current') else '')
            assert card.get_attribute('aria-label')==expected


def crown_drag(p,kind='touch',action='snap'):
    """The last jewel goes to its own seat even when aimed at the left edge."""
    source=p.locator('.reef-shells button').last
    start=source.bounding_box()
    end=p.locator('.reef-gold').bounding_box()
    a=(start['x']+start['width']/2,start['y']+start['height']/2)
    b=(end['x']-7,end['y']+end['height']/2)
    if action=='away':
        b=(end['x'],end['y']+end['height']+52)
    c=p.context.new_cdp_session(p)
    def send(phase,pt):
        x,y=pt
        if kind=='touch':
            c.send('Input.dispatchTouchEvent',dict(type='touch'+phase,
                touchPoints=[] if phase in ('Cancel','End') else [dict(id=1,x=x,y=y)]))
        else:
            event={'Start':'Pressed','Move':'Moved','End':'Released'}[phase]
            c.send('Input.dispatchMouseEvent',dict(type='mouse'+event,x=x,y=y,button='left',
                buttons=int(phase!='End'),pointerType=kind,clickCount=int(phase!='Move')))
    def drag():
        send('Start',a)
        send('Move',((a[0]+b[0])/2,(a[1]+b[1])/2))
        send('Move',b)
    drag()
    p.wait_for_selector('.reef-ghost .reef-jewel')
    assert p.locator('.reef-ghost .reef-jewel').inner_html()==source.locator('.reef-jewel').inner_html()
    if action!='away':
        p.wait_for_selector('.reef-gold.receiving')
    else:
        assert not p.locator('.receiving').count()
    if action in ('resize','blur'):
        p.evaluate('name=>window.dispatchEvent(new Event(name))',action)
    if action in ('pause','practice','level'):
        p.evaluate('s=>document.querySelector(s).click()',dict(
            pause='#rest',practice='.reef-try',level='.reef-levels button:last-child')[action])
    send('Cancel' if action=='cancel' else 'End',b)
    if action=='pause':
        p.keyboard.press('Escape')
    elif action=='practice':
        p.tap('.reef-return')
    elif action=='level':
        p.locator('.reef-levels button').first.tap()
    def clean():
        assert not p.locator('.reef-ghost:not([hidden]),.carrying,.piece-held,.receiving').count(),action
    clean()
    if action=='snap':
        assert p.locator('.reef-gold .set').count()==1
        assert p.locator('.reef-gold span').last.evaluate("el=>el.matches('.set')")
        assert source.get_attribute('aria-pressed')=='true'
        drag()
        send('End',b)
        clean()
        assert source.get_attribute('aria-pressed')=='true'
        source.press('Enter')
    assert p.locator('.reef-gold .set').count()==0
    assert not p.locator('.reef-shells [aria-pressed=true]').count()
    c.detach()


def contacts(p,age):
    c=p.context.new_cdp_session(p)
    def center(el):
        r=el.bounding_box()
        return (r['x']+r['width']/2,r['y']+r['height']/2)
    def touch(action,*points):
        c.send('Input.dispatchTouchEvent',dict(type='touch'+action,
            touchPoints=[dict(id=i+1,x=x,y=y) for i,(x,y) in enumerate(points)]))
    if age==0:
        for action in ['away','cancel','resize','blur','pause','practice','level']:
            crown_drag(p,action=action)
        buttons=p.locator('.reef-shells button')
        a,b=map(center,[buttons.first,buttons.last])
        for action in ['edge','two','wobble','cancel']:
            if action=='edge':
                edge=(3,a[1])
                touch('Start',edge)
                touch('Start',edge,a)
            else:
                touch('Start',a)
                if action=='two':
                    touch('Start',a,b)
                if action=='wobble':
                    touch('Move',(a[0]+15,a[1]+3))
            touch('Cancel' if action=='cancel' else 'End')
            p.wait_for_timeout(70)
            assert p.locator('.reef-gold .set').count()==int(action!='cancel'),action
            if action!='cancel':
                buttons.first.press('Enter')
                assert p.locator('.reef-gold .set').count()==0
    if age!=2:
        return
    p.tap('.reef-help')
    pilot=p.locator('.reef-pilot')
    port=p.locator('.reef-port.reef-cue')
    for reason in ['cancel','resize','blur','pause','level','practice','away','snap','pen','mouse']:
        a,b=center(pilot),center(port)
        if reason=='snap':
            b=(b[0]+port.bounding_box()['width']/2+6,b[1])
        if reason=='away':
            b=(5,40)
        if reason in ('pen','mouse'):
            def send(action,pt):
                c.send('Input.dispatchMouseEvent',dict(type='mouse'+action,x=pt[0],y=pt[1],
                    button='left',buttons=int(action!='Released'),pointerType=reason,clickCount=int(action!='Moved')))
            send('Pressed',a)
            send('Moved',b)
            send('Released',b)
        else:
            touch('Start',a)
            touch('Move',((a[0]+b[0])/2,(a[1]+b[1])/2))
            touch('Move',b)
            p.wait_for_selector('.reef-ghost:not([hidden])')
            if reason in ('resize','blur'):
                p.evaluate('s=>window.dispatchEvent(new Event(s))',reason)
            elif reason=='pause':
                p.evaluate("document.querySelector('#rest').click()")
            elif reason=='level':
                p.evaluate("document.querySelector('.reef-levels button').click()")
            elif reason=='practice':
                p.evaluate("document.querySelector('.reef-try').click()")
            touch('Cancel' if reason=='cancel' else 'End')
            if reason=='pause':
                p.keyboard.press('Escape')
            elif reason=='level':
                p.locator('.reef-levels button').last.tap()
            elif reason=='practice':
                p.tap('.reef-return')
        assert not p.locator('.reef-ghost:not([hidden]),.receiving,.piece-held').count(),reason
        assert p.locator('.reef-port.visited').count()=={'snap':1,'pen':2,'mouse':3}.get(reason,0),reason
    p.tap('.reef-help')


def layout(p,age,level):
    for width,height in [(320,568),(390,844),(545,320),(844,390),(768,1024),(1024,768)]:
        p.set_viewport_size(dict(width=width,height=height))
        result=p.evaluate("""()=>{
          const board=document.querySelector('.reef-board');
          const bounds=board.getBoundingClientRect();
          const bottom=document.querySelector('.reef-actions').getBoundingClientRect().bottom;
          const bad=[...board.querySelectorAll('button:not([hidden]):not(.visited)')].filter(b=>{
            const r=b.getBoundingClientRect();
            return r.width<43.9 || r.height<43.9 || r.left<bounds.left-.1 || r.right>bounds.right+.1 ||
              r.top<bounds.top-.1 || r.bottom>bounds.bottom+.1 ||
              !b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
          }).map(b=>b.className);
          return [document.documentElement.scrollWidth,bottom,bad]
        }""")
        assert result[0]<=width and result[1]<=height+1 and not result[2],(age,level,width,height,result)
    p.set_viewport_size(dict(width=390,height=844))


def check(browser,url,target):
    errors=[]
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,reduced_motion='reduce')
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('response',lambda r:errors.append(r.url[:150]) if r.status>=400 else None)
    p.set_default_timeout(6500)
    if target.endswith('.html'):
        p.context.set_offline(True)
        p.on('request',lambda r:errors.append(r.url[:150]) if r.url.startswith('http') else None)
        p.evaluate('window.parts=[]')
        with Path(target).open() as f:
            while chunk:=f.read(512*1024):
                p.evaluate('chunk=>parts.push(chunk)',chunk)
        p.evaluate("()=>{const s=parts.join('');delete window.parts;document.open();document.write(s);document.close()}")
    else:
        p.goto(url+('' if target=='source' else target+'/'))
    p.evaluate('document.fonts.ready')
    sample=bool(p.locator('[data-sea]').count())
    if target=='source':
        rows=json.loads((root/'tools/reef_lines.json').read_text())
        assert {r['id']:r['text'] for r in rows}==p.evaluate('reefLines')
        saved=p.evaluate('JSON.stringify(localStorage)')
    assert not errors,errors
    for age,title in enumerate(['진주 왕관','산호 짝꿍','보물 항로']):
        if sample:
            p.tap(f'[data-sea="{age}"]')
        else:
            p.tap('#age-'+str(age))
            p.tap('.card.bubbles')
            p.locator('.bubble').first.tap()
            bubble_state=p.inner_text('.goal-count')
            assert p.inner_text('.reef-enter')==title
            p.tap('.reef-enter')
        assert not errors,errors
        assert p.inner_text('.reef-head h1')==title
        assert p.locator('.reef-levels button').nth(age).get_attribute('aria-pressed')=='true'
        assert p.get_attribute('.reef-prompt .listen','aria-label')=='멈추기'
        if target=='source' or sample:
            p.wait_for_function('!player.paused && player.currentTime>0')
        if target=='source' and age==2:
            p.tap('.reef-help')
            p.wait_for_function("player.src.endsWith('reef-light.mp3') && !player.paused && player.currentTime>0.1")
            p.tap('#rest')
            assert p.is_visible('.rest-continue')
            assert '처음부터' in p.inner_text('#rest-panel p')
            assert p.evaluate('player.paused')
            paused_at=p.evaluate('player.currentTime')
            p.tap('.rest-continue')
            p.wait_for_function('t=>!player.paused && player.currentTime>t',arg=paused_at)
            p.tap('.reef-help')
            assert p.evaluate('player.paused && !activeSpeech')
            check_hint(p)
            p.tap('#rest')
            assert not p.is_visible('.rest-continue')
            p.tap('#rest-panel [value=resume]')
        p.tap('#sound')
        assert p.get_attribute('#sound','aria-pressed')=='false'
        if age==2 and not sample:
            p.tap('#rest')
            assert '처음부터' in p.inner_text('#rest-panel p')
            p.tap('#rest-panel [value=resume]')
        if target=='source' or sample:
            contacts(p,age)
        for level in range(3):
            p.locator('.reef-levels button').nth(level).tap()
            n=(2 if age==1 else 3)+level
            if target=='source' or sample:
                layout(p,age,level)
            if age==0:
                assert p.locator('.reef-shells button').count()==n
                crown_drag(p,('touch','pen','mouse')[level])
                p.tap('.reef-help')
                check_hint(p,'다음 진주')
                p.tap('.reef-help')
                check_hint(p)
                p.tap('.reef-help')
                p.tap('.reef-shells button')
            elif age==1:
                assert p.locator('.reef-card').count()==2*n
                assert not p.locator('.reef-card.revealed').count()
                p.tap('.reef-help')
                cards=p.locator('.reef-card')
                check_selection(p)
                names=cards.evaluate_all("a=>a.map(b=>b.ariaLabel.split(', ')[1])")
                assert len(set(names))==n and all(names.count(k)==2 for k in names)
                p.tap('.reef-help')
                cards.first.press('Space')
                check_selection(p,0)
                p.tap('.reef-help')
                assert p.locator('.reef-card.revealed').count()==2*n
                check_selection(p,0)
                p.tap('.reef-help')
                assert p.locator('.reef-card.revealed').count()==1
                check_selection(p,0)
                other=next(i for i,name in enumerate(names) if name!=names[0])
                for _ in range(2):
                    cards.first.tap()
                    cards.nth(other).tap()
                    check_selection(p)
                    assert p.locator('.revealed').count()==2 and not p.locator('.paired').count()
                cards.first.tap()
                assert p.locator('.reef-card.reef-cue').count()==1
                check_hint(p,'같은 짝')
                assert '짝꿍' not in cards.first.get_attribute('aria-label')
            else:
                assert p.locator('.reef-port').count()==n+1
                if not p.locator('.reef-port.visited').count():
                    p.tap('.reef-help')
                    other=p.locator('.reef-port:not(.reef-cue)').first
                    label=other.get_attribute('aria-label')
                    p.tap('.reef-help')
                    for _ in range(2):
                        p.tap(f'.reef-port[aria-label="{label}"]')
                    assert p.locator('.reef-port.reef-cue').count()==1
                    check_hint(p,'다음 길')
                    p.tap('.reef-help')
                    p.tap('.reef-help')
                    assert p.get_attribute('.reef-help','aria-pressed')=='false'
                    check_hint(p)
                    assert not p.locator('.reef-remind').count()
                    p.tap(f'.reef-port[aria-label="{label}"]')
                    check_hint(p)
                    p.tap(f'.reef-port[aria-label="{label}"]')
                    check_hint(p,'다음 길')
                    assert not p.locator('.reef-port.visited').count()
                    p.tap('.reef-port.reef-cue')
            check_hint(p,['다음 진주','같은 짝',None][age])
            before=p.inner_html('.reef-board')
            p.tap('.reef-try')
            assert p.inner_text('.reef-head h1')=='따라 해 보기'
            assert not p.locator('.reef-levels').count()
            if age==0:
                crown_drag(p)
            p.tap(['.reef-shells button','.reef-card','.reef-port.reef-cue'][age])
            if age==2:
                p.tap('.reef-port.reef-cue')
                assert p.is_visible('.reef-chest')
                assert not p.locator('.reef-port:enabled').count()
                p.tap('.reef-redo')
                assert p.locator('.reef-port:enabled').count()==2
                assert not p.is_visible('.reef-chest')
            p.tap('.reef-return')
            p.locator('.reef-levels button').nth((level+1)%3).tap()
            p.locator('.reef-levels button').nth(level).tap()
            assert p.inner_html('.reef-board')==before
            assert p.locator('.reef-redo').is_disabled()
            if age==0:
                for b in p.locator('.reef-shells button').all()[1:]:
                    b.press('Space')
            elif age==1:
                check_selection(p,0)
                p.tap('.reef-card.reef-cue')
                check_selection(p)
                p.tap('.reef-help')
                for name in dict.fromkeys(names[1:]):
                    if name!=names[0]:
                        for i,k in enumerate(names):
                            if k==name:
                                cards.nth(i).tap()
                assert p.locator('.paired').count()==n*2
                check_selection(p)
            else:
                p.tap('.reef-help')
                remaining=n-p.locator('.reef-port.visited').count()
                assert remaining>0
                for _ in range(remaining-1):
                    p.tap('.reef-port.reef-cue')
                p.locator('.reef-port.reef-cue').press('Enter')
                board=p.locator('.reef-board')
                assert board.get_attribute('aria-label')=='보물 상자가 열렸어요'
                assert board.evaluate('el=>el===document.activeElement')
                assert not board.locator('.reef-port:enabled').count()
                p.keyboard.press('Tab')
                assert p.locator('.reef-return:focus').count()==1
                chest=p.locator('.reef-board .reef-chest')
                assert chest.evaluate("""el=>{
                    const r=el.getBoundingClientRect();
                    return r.width>=44 && r.height>=44 &&
                        [...el.closest('.reef-board').querySelectorAll('.reef-port')].every(port=>{
                            const q=port.getBoundingClientRect();
                            return q.right<=r.left || r.right<=q.left || q.bottom<=r.top || r.bottom<=q.top;
                        });
                }""")
                assert p.is_visible('.reef-chest') and not p.is_visible('.reef-pilot')
                assert p.locator('.reef-help').is_disabled()
                assert p.get_attribute('.reef-help','aria-pressed')=='false'
            check_hint(p)
            assert p.inner_text('.reef-status span')=='다 했어요!'
            assert p.get_attribute('.reef-prompt .listen','aria-label')!='멈추기'
            assert p.locator('.reef-redo').is_enabled()
            if age==0:
                p.tap('.reef-shells button')
                assert p.locator('.reef-redo').is_disabled()
                p.tap('.reef-shells button')
            p.tap('.reef-redo')
            if age==2:
                assert p.locator('.reef-board .reef-chest').is_hidden()
                assert p.locator('.reef-port:enabled').count()==n+1
            assert p.locator('.reef-redo').is_disabled()
            assert not p.locator('.reef-board .set,.reef-card.revealed,.reef-port.visited').count()
        p.tap('#sound')
        p.tap('.reef-return')
        if not sample:
            assert p.inner_text('.goal-count')==bubble_state
            p.tap('.reef-enter')
            assert p.inner_text('.reef-head h1')==title
            p.tap('#home')
        assert not errors,errors
    if target=='source':
        assert p.evaluate('JSON.stringify(localStorage)')==saved
    p.close()
    print(target,'three games, nine levels, practice, replay, speech controls passed',flush=True)


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        for target in sys.argv[1:] or ['source']:
            check(browser,'http://127.0.0.1:%s/'%server.server_port,target)
        browser.close()
