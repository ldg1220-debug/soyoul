"""Exercise an actual basket, two friends, and the independent practice scene."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
from shutil import which
import sys
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SIZES=[(320,568),(360,640),(390,844),(545,320),(568,320),(667,375),(844,390),(768,1024),(1024,768)]


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass


def exercise(browser,target,source=False):
    offline=isinstance(target,Path)
    page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,offline=offline)
    page.set_default_timeout(9000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
    if offline:
        page.on('request',lambda r:errors.append(r.url[:90]) if r.url.startswith('http') else None)
        # Load the same document bytes without file URL permissions. Chunk
        # the full single-file edition, including its embedded audio library.
        page.evaluate("window.contents=[]")
        with target.open(encoding='utf-8') as f:
            while chunk:=f.read(512*1024):
                page.evaluate("s=>window.contents.push(s)",chunk)
        page.evaluate("""()=>{
          const html=window.contents.join('');
          delete window.contents;
          document.open();document.write(html);document.close();
        }""")
    else:
        page.goto(target,timeout=45000)
    if page.locator('#age-little').count():
        page.tap('#age-little')
        page.tap('.card.fruit')
    else:
        page.tap('.trip-fruit,.trail .fruit')
    page.evaluate('document.fonts.ready')
    page.tap('.little-size button:last-child')
    assert page.is_hidden('.share-snack')
    page.evaluate("document.querySelectorAll('.harvest').forEach(b=>b.click())")
    names=page.locator('.unpack [role=img]').evaluate_all("bs=>bs.map(b=>b.getAttribute('aria-label'))")
    assert len(set(names))==3
    page.tap('.share-snack')
    field='#app .snack-board'
    def plate(i):
        return field+' .snack-plate:nth-child('+str(i)+')'
    def pal(n):
        return field+' .snack-pal:nth-child('+str(n)+')'
    def count():
        return page.locator(field+' .snack-plate.empty').count()
    def cue(key):
        assert page.get_attribute('.little-line .prompt','data-line')=='little-'+key
        if offline or source:
            src="clips['little-"+key+"']" if offline else "new URL('prototype/assets/voice/little-"+key+".mp3',location.href).href"
            page.wait_for_function('!player.paused && player.src==='+src)
    cue('offer')
    assert page.locator(field+' .snack-plate [role=img]').evaluate_all("bs=>bs.map(b=>b.getAttribute('aria-label'))")==names
    page.tap(plate(3))
    assert names[2] in page.get_attribute(pal(2),'aria-label')
    page.tap(pal(2))
    cue('thanks-bori')
    assert '보리' in page.get_attribute(plate(3),'aria-label') and count()==1
    page.tap('.little-line .listen')
    cue('thanks-bori')
    page.tap('.try-how')
    page.tap('#tutorial .snack-plate')
    assert '누구한테' in page.inner_text('.demo-line p')
    page.tap('#tutorial .snack-pal')
    assert '고마워' in page.inner_text('.demo-line p')
    page.tap('.repeat-demo')
    page.tap('#tutorial .snack-pal:nth-child(2)')
    assert '맛있다' in page.inner_text('.demo-line p')
    page.tap('.use-demo')
    assert count()==1 and page.is_visible(pal(2)+' .snack-heart')
    page.tap(plate(3))
    cue('refill')
    assert count()==0 and page.is_hidden(pal(2)+' .snack-heart')
    page.tap(pal(2))
    cue('yum-bori')
    assert names[0] in page.get_attribute(plate(1),'aria-label') and count()==1
    page.tap('.again')
    assert count()==0
    page.tap('#sound')
    if source:
        inputs(page,plate,pal,count)
        assert page.evaluate("player.paused && !localStorage.length && !earned.size && !stars.size")
    page.locator(plate(2)).press('Enter')
    page.locator(pal(1)).press('Space')
    assert count()==1 and '토리' in page.get_attribute(plate(2),'aria-label')
    page.locator(pal(1)).press('Enter')
    page.locator(pal(1)).press('Enter')
    assert count()==3 and page.locator(plate(3)).evaluate('b=>b===document.activeElement')
    page.locator('.again').press('Enter')
    assert count()==0 and page.locator(pal(1)).evaluate('b=>b===document.activeElement')
    page.tap(pal(1))
    page.tap('.share-snack')
    assert page.locator('.unpack').count()==3
    page.locator('.unpack').last.tap()
    assert page.is_hidden('.share-snack')
    page.tap('.harvest:enabled')
    page.tap('.share-snack')
    assert count()==0
    page.tap(pal(2))
    assert count()==1
    page.tap('.share-snack')
    page.tap('.again')
    assert page.is_hidden('.share-snack') and page.locator('.unpack').count()==0
    page.tap('.more')
    if source:
        layout(page)
        combinations(page)
    assert not errors,errors
    page.close()
    print(target,'passed basket, voice, one-tap, choose, practice, undo, share again and keyboard focus',flush=True)


def inputs(p,plate,pal,count):
    c=p.context.new_cdp_session(p)
    def center(s):
        b=p.locator(s).bounding_box()
        return b['x']+b['width']/2,b['y']+b['height']/2
    def gesture(src,dst,kind='touch',stop='',near=False):
        x,y=center(src)
        u,v=center(dst)
        if near:
            u+=p.locator(dst).bounding_box()['width']/2+9
        def dispatch(event,x,y):
            if kind=='touch':
                pts=[] if event in ('End','Cancel') else [dict(x=x,y=y)]
                c.send('Input.dispatchTouchEvent',dict(type='touch'+event,touchPoints=pts))
            else:
                code={'Start':'mousePressed','Move':'mouseMoved','End':'mouseReleased'}[event]
                c.send('Input.dispatchMouseEvent',dict(type=code,pointerType=kind,x=x,y=y,
                       button='left',buttons=int(event!='End'),clickCount=int(event!='Move')))
        dispatch('Start',x,y)
        dispatch('Move',(x+u)/2,(y+v)/2)
        dispatch('Move',u,v)
        p.wait_for_selector('.snack-board .carry-fruit:not(:empty)')
        if stop in ('blur','resize'):
            p.evaluate('name=>window.dispatchEvent(new Event(name))',stop)
        elif stop=='pause':
            p.evaluate("document.querySelector('#rest').click()")
        elif stop=='palm':
            p.evaluate("document.querySelector('.snack-pal').click()")
            assert count()==0
        dispatch('Cancel' if stop=='cancel' else 'End',u,v)
        if stop=='pause':
            p.locator('#rest-panel .primary').press('Enter')
        assert not p.is_visible('.carry-fruit:not(:empty),.snack-pal.receiving')
    def touch(kind,*pts):
        c.send('Input.dispatchTouchEvent',dict(type='touch'+kind,
            touchPoints=[dict(id=i+1,x=x,y=y) for i,(x,y) in enumerate(pts)]))
    edge=(3,350)
    bunny,bear,piece=center(pal(1)),center(pal(2)),center(plate(3))
    for mode in ('edge','wobble','two friends','plate then friend','cancelled'):
        if mode=='edge':
            touch('Start',edge)
            touch('Start',edge,bunny)
        elif mode=='plate then friend':
            touch('Start',piece)
            touch('Start',piece,bear)
            touch('Move',bunny,bear)
        else:
            touch('Start',bunny)
            if mode=='two friends':
                touch('Start',bunny,bear)
            if mode=='wobble':
                touch('Move',(bunny[0]+16,bunny[1]+3))
        touch('Cancel' if mode=='cancelled' else 'End')
        p.wait_for_timeout(60)
        expected=0 if mode=='cancelled' else 1
        assert count()==expected,(mode,count(),expected)
        if expected:
            assert '토리' in p.get_attribute(plate(3 if mode=='plate then friend' else 1),'aria-label'),mode
            p.tap('.again')
    print('A resting palm, wobble, simultaneous friends, contact during drag and friend cancellation passed',flush=True)
    for reason in ('blur','resize','pause','cancel'):
        gesture(plate(1),pal(2),stop=reason)
        assert count()==0,reason
    gesture(plate(1),'h1')
    assert count()==0
    gesture(plate(2),pal(2),stop='palm',near=True)
    assert count()==1 and '보리' in p.get_attribute(plate(2),'aria-label')
    gesture(plate(1),pal(1),'pen')
    gesture(plate(3),pal(2),'mouse')
    assert count()==3
    p.tap('.try-how')
    gesture('#tutorial .snack-plate','#tutorial .snack-pal:first-child')
    p.tap('.use-demo')
    assert count()==3
    p.tap('.again')
    assert count()==0
    print('Touch, pen, mouse, +9px snap, second action, miss, pause, blur, resize, cancel and practice drag passed',flush=True)


def combinations(page):
    # Exercise all ordered, non-repeating baskets and both possible recipients
    # of each item. No active binding to a menu and no deal from the real deck.
    count=page.evaluate("""()=>{
      const host=document.createElement('div'),pool=littleMenu.fun[1].pool;
      let total=0;
      const check=(ok,info)=>{if(!ok)throw Error('distribution '+info)};
      function visit(ids){
        host.innerHTML=snackBoard(ids);
        const field=host.firstElementChild;
        const plates=[...field.querySelectorAll('.snack-plate')];
        const pals=[...field.querySelectorAll('.snack-pal')];
        let answers=0;
        const restore=bindSnackTable(field,ids,()=>{},(any,n)=>{if(any&&n!==undefined)answers++});
        for(let mask=0;mask<2**ids.length;mask++){
          answers=0;
          for(let i=ids.length-1;i>=0;i--){
            const buddy=mask>>i&1;
            plates[i].click();
            const word=picnicWord(ids[i]).word;
            check(pals[buddy].ariaLabel.includes(word),word);
            pals[buddy].click();
            check(plates[i].ariaLabel.includes(snackFriends[buddy]) && plates[i].ariaLabel.includes(word),ids);
          }
          check(answers===ids.length && pals.every(b=>b.disabled),mask);
          plates[0].click();
          check(!plates[0].classList.contains('empty') && pals.every(b=>!b.disabled),ids);
          restore();
          check(!field.querySelector('.empty,.snack-heart,[aria-pressed=true]'),ids);
          total++;
        }
        if(ids.length<3)for(const id of pool)if(!ids.includes(id))visit([...ids,id]);
      }
      for(const id of pool)visit([id]);
      return total;
    }""")
    assert count==1862,count
    print(count,'ordered basket and recipient combinations with individual undo and refill passed',flush=True)


def layout(page):
    lines=[r for r in json.loads((ROOT/'tools/tts_lines.json').read_text()) if r['id'].startswith('little-')]
    assert len(lines)==8 and page.evaluate("rows=>rows.every(row=>littleLines[row.id]===row.text)",lines)
    for mode in ('system','app'):
        page.emulate_media(reduced_motion='reduce' if mode=='system' else 'no-preference')
        page.evaluate("appMode=>document.body.classList.toggle('calm',appMode)",mode=='app')
        for w,h in SIZES:
            page.set_viewport_size(dict(width=w,height=h))
            page.evaluate("""()=>{
              const one=s=>document.querySelector(s);
              const click=s=>one(s).click();
              const check=(ok,s)=>{if(!ok)throw Error([innerWidth,innerHeight,s].join(' '))};
              function fit(scope){
                check(document.documentElement.scrollWidth<=innerWidth,'overflow');
                check(!scope.getAnimations({subtree:true}).length,'motion');
                for(const b of scope.querySelectorAll('button')){
                  if(!b.offsetWidth)continue;
                  const r=b.getBoundingClientRect();
                  check(r.left>=-1 && r.right<innerWidth+1 && r.top>=-1 && r.bottom<=innerHeight+1 &&
                    Math.min(r.width,r.height)>=44 && b.scrollWidth<=b.clientWidth+2,
                    [b.className,r.width,r.height,r.top,r.bottom,b.scrollWidth,b.clientWidth].join(' '));
                }
              }
              for(let n=1;n<=3;n++){
                playLittle(littleMenu.fun[1],n);
                app.querySelectorAll('.harvest').forEach(b=>b.click());
                click('.share-snack');
                fit(app);
                if(n===1){
                  click('.try-how');
                  fit(tutorial);
                  click('#tutorial .snack-pal');
                  fit(tutorial);
                  click('.use-demo');
                }
                click('.snack-plate');
                fit(app);
                for(let i=0;i<n;i++){
                  click('.snack-pal:nth-child(2)');
                  fit(app);
                }
                check(one('.shared-all') && app.querySelectorAll('.empty.snack-plate').length===n,'full');
                click('.again');
                check(player.paused && messagePlayer.paused && !tapsOn && !soundOn,'mute');
                check(!localStorage.length && !earned.size && !stars.size,'storage');
              }
            }""")
    print('9 sizes × 2 reduced motion settings × 3 basket sizes, muted, controls ≥44px and no saved results',flush=True)


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        b=pw.chromium.launch(executable_path=which('chromium'))
        url='http://127.0.0.1:%d/'%server.server_port
        for arg in sys.argv[1:] or ['source']:
            exercise(b,url if arg=='source' else url+arg+'/' if arg in ('dist','dist-compact') else Path(arg),arg=='source')
        b.close()
