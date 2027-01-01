"""Offline play bag, including playback, shared audio controls and 4 paths."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from shutil import which
import sys


def run(path):
    assert path.stat().st_size<20_000_000
    with sync_playwright() as sw:
        b=sw.chromium.launch(executable_path=which('chromium'))
        p=b.new_page(offline=True,has_touch=True,viewport=dict(width=390,height=844),reduced_motion='reduce')
        errors=[]
        p.set_default_timeout(9000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda r:errors.append(r.url[:130]) if r.url.startswith('http') else None)
        p.on('console',lambda m:errors.append(m.text[:140]) if m.type=='error' else None)
        p.set_content(path.read_text(),timeout=45000)
        p.evaluate('document.fonts.ready')
        assert not errors,errors
        for w,h in [(320,568),(568,320),(768,1024),(390,844)]:
            p.set_viewport_size(dict(width=w,height=h))
            assert p.evaluate('''()=>{
                const buttons=[...document.querySelectorAll('.trip button')];
                return document.documentElement.scrollWidth<=innerWidth && buttons.length===4 &&
                    buttons.every(b=>{const r=b.getBoundingClientRect();
                       return r.width>=44 && r.height>=44 && r.bottom<=innerHeight && b.scrollWidth<=b.clientWidth+1;});
            }'''),(w,h)
        print('Four illustrated menu tiles visible in 4 viewports')
        p.tap('.trip-juice')
        assert not errors,errors
        p.locator('.juice-fruit').first.tap()
        p.wait_for_function("!player.paused && player.src===clips['bakery-0']")
        p.tap('.juice-blend')
        p.tap('.pal-1')
        assert p.is_visible('.sipping')
        p.tap('#sound')
        p.tap('.juice-end')
        p.tap('.juice-leave')
        assert p.is_visible('.trip')
        p.tap('.trip-fruit')
        assert not errors,errors
        p.tap('.little-size button:last-child')
        p.tap('.try-how')
        p.tap('#tutorial .harvest')
        p.tap('#tutorial .unpack')
        p.tap('.use-demo')
        p.locator('.harvest').first.tap()
        assert p.is_visible('.unpack')
        p.tap('.unpack')
        p.tap('.more')
        p.tap('.trip-peek')
        assert not errors,errors
        p.tap('.cabin')
        assert p.is_visible('.found') and p.evaluate('player.paused && !tapsOn && !effectsOn')
        p.tap('#home')
        p.tap('.trip-post')
        assert not errors,errors
        p.tap('#sound')
        p.tap('.post-levels button:last-child')
        p.tap('.post-levels button:first-child')
        p.wait_for_selector('.route-0')
        p.tap('.try-how')
        p.tap('#tutorial [data-pick]')
        p.tap('.use-demo')
        right=p.evaluate("""()=>[...document.querySelectorAll('.tile-letter')].findIndex(b=>
          b.textContent===document.querySelector('.here').dataset.char)""")
        tile=p.locator('.tile-letter').nth(right)
        assert right>=0
        tile.drag_to(p.locator('.post-sky'))
        p.wait_for_selector('.send-more')
        p.tap('.stamp-write')
        p.tap('.tap-stroke')
        # Straight horizontal/vertical paths can have a zero-area fill box.
        # Check the actual painted stroke, including its length and width.
        assert p.locator('.ink path').count()==1
        assert p.locator('.ink path').evaluate('''el=>el.getTotalLength()>0 &&
            getComputedStyle(el).stroke!=='none' && parseFloat(getComputedStyle(el).strokeWidth)>0''')
        p.tap('.finish-sketch')
        p.tap('#home')
        assert p.is_visible('.trip') and not errors,errors
        print('Voice, mute, reduced motion, mixer, basket, peekaboo, letters, writing and home offline')
        b.close()


if __name__=='__main__':
    run(Path(sys.argv[1]))
