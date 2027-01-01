"""Use the three-book demo offline with touch and browser storage disabled."""
from pathlib import Path
from shutil import which
import sys
from playwright.sync_api import sync_playwright


def check(file,folder=None):
    with sync_playwright() as sw:
        browser=sw.chromium.launch(executable_path=which('chromium'))
        page=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,offline=True)
        page.set_default_timeout(11000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        page.set_content(file.read_text(),timeout=45000)
        page.evaluate('document.fonts.ready')
        def snap(name):
            assert not errors,errors
            if folder:
                page.screenshot(path=folder/('mini-'+name+'.png'))
        snap('home')
        assert page.locator('[data-story]').count()==3
        for i,story in enumerate(['race','axe','swallow']):
            page.tap(f'[data-story={story}]')
            snap(story)
            page.wait_for_function('s=>!player.paused && player.src===clips[s]',arg=story)
            if i:
                page.tap(f'.level[data-level="{i}"]')
            order=page.eval_on_selector_all('.order-pick','bs=>bs.map(b=>+b.dataset.page).sort((a,b)=>a-b)')
            assert len(order)==2+i
            page.tap('[data-page="11"]')
            assert page.inner_text('.goal-count')==f'0 / {2+i}'
            assert '앞에 나온' in page.inner_text('.sequence-answer')
            page.tap('.hint')
            page.tap('.suggested')
            if not i:
                page.tap('[data-level="2"]')
                page.tap('[value="stay"]')
                page.tap('.reread')
                page.tap('.short')
                page.tap('.resume-game')
                assert page.is_disabled('[data-page="0"]')
            for n in order[1:]:
                page.tap(f'[data-page="{n}"]')
            page.tap('.play-scenes')
            page.wait_for_function('s=>!player.paused && player.src===clips[s]',arg=story+'-book-0')
            snap(story+'reel')
            page.tap('#pause')
            assert page.evaluate('player.paused')
            page.tap('[data-scene="11"]')
            page.tap('.reading-zoom')
            assert page.inner_text('#along-title small')=='12장'
            page.tap('.close-along')
            page.tap('.resume-game')
            page.tap('.advance')
            snap(story+'win')
            page.tap('.again')
            assert page.evaluate('before=>[...app.querySelectorAll(".order-pick")].every(b=>!before.includes(+b.dataset.page))',order)
            page.tap('#home')
        assert page.evaluate('earned.size===3 && stars.size===3')
        page.tap('#sound')
        page.tap('[data-story=race]')
        assert page.evaluate('player.paused && !messagePlayer.src')
        assert not page.is_visible('.sequence-choice .listen')
        assert 'localStorage' not in file.read_text()
        n=page.evaluate('''async()=>{
          const ctx=new AudioContext();
          for(const [key,src] of Object.entries(clips)){
            const data=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0));
            const clip=await ctx.decodeAudioData(data.buffer);
            if(clip.duration<.35)throw Error(key);
          }
          await ctx.close();
          return Object.keys(clips).length;
        }''')
        assert not errors,errors
        print('Offline sampler, three books, three levels, replay, mute and temporary awards passed.',n,'voice files decoded.')
        browser.close()


if __name__=='__main__':
    check(Path(sys.argv[1]),Path(sys.argv[2]) if len(sys.argv)>2 else None)
