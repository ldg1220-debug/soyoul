"""Test newly built samples when the shared render function changes."""
from pathlib import Path
from shutil import which
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
import picnic_sample
import post_sample
import reading_sample
import sequence_sample
import stroke_sample
import forest_sample
import freight_sample


def check(browser, builder, title, choices):
    errors=[]
    page=browser.new_page(has_touch=True,offline=True,viewport={'width':390,'height':844})
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    page.set_default_timeout(10000)
    # Sending the entire standalone book to Chromium can take longer
    # than an interaction. Keep the 10 s timeout for taps and navigation.
    page.set_content(builder.build(),timeout=45000)
    page.evaluate('document.fonts.ready')
    assert not errors,(title,errors)
    assert page.inner_text('main h1')==title
    assert page.locator(choices).count()>=2
    page.locator(choices).first.tap()
    assert not errors and page.is_visible('#home'),(title,errors)
    page.tap('#home')
    assert page.inner_text('main h1')==title and not errors,(title,errors)
    page.close()
    print(title,'fresh offline build, entry and return passed')


if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=which('chromium'))
        check(browser,sequence_sample,'동화 순서 놀이','.shelf-list button')
        check(browser,reading_sample,'함께 읽는 동화책','.shelf-list button')
        check(browser,picnic_sample,'숲속 소풍','.trail nav button')
        check(browser,post_sample,'알파벳 우체국','[data-office]')
        check(browser,stroke_sample,'또박또박 글자 연습','[data-write]')
        check(browser,forest_sample,'숲속 친구 극장','[data-friend]')
        check(browser,freight_sample,'그림 기차','[data-batch]')
        browser.close()
