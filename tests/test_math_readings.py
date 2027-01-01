"""Exercise the revised math questions, help and answer audio at phone width."""
from functools import partial
from http.server import ThreadingHTTPServer
import json
import re
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


# Normalize only these reviewed readings. Unrecognized words must fail the
# comparison instead of being stripped out as if they were punctuation.
def check_ten_reading(screen,spoken):
    for word,value in [('삼백오십사','354'),('오십','50'),('사십','40'),
                       ('십 센티미터','10cm'),('센티미터','cm'),('열','10'),
                       ('다섯','5'),('오가','5가'),('네 조각','4조각'),('넷으로','4로')]:
        spoken=spoken.replace(word,value)
    assert ''.join(screen.split())==''.join(spoken.split()),(screen,spoken)


def check(browser,url):
    page=browser.new_page(has_touch=True,viewport=dict(width=320,height=568))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url)
    page.set_default_timeout(5000)
    page.tap('#mode-learn')
    lines=json.loads((root/'tools/bank_math_lines.json').read_text())
    scripts={row['id']:row['text'] for row in lines}
    keys=set(scripts)
    for key in scripts:
        assert not re.search(r'(?<![가-힣])십이(?:에요|\s)',scripts[key]),key
    assert '열씩 다섯 묶음' in scripts['why-quiz-2-8']
    assert '나누면 열이에요' in scripts['why-quiz-2-19']
    page.evaluate("""()=>{ bankDraw=()=>[window.selected] }""")
    for key,answer in [('quiz-1-7','5'),('quiz-2-8','50'),('quiz-2-11','20cm'),
                       ('quiz-2-19','10cm'),('problem-2-3','26m'),('quiz-2-13','4')]:
        topic,level,index=key.split('-')
        question,why=page.evaluate("""([id,level,i])=>{
          window.selected=i;
          const row=reviewBank[id][level][i];
          startActivity(courses.find(c=>c.id===id),2,level);
          return [row.question,row.explanation];
        }""",[topic,int(level),int(index)])
        if key in ('quiz-2-8','quiz-2-19'):
            check_ten_reading(question,scripts[key])
            check_ten_reading(why,scripts['why-'+key])
        assert question.replace('\n',' ') in page.text_content('.prompt').replace('\n',' ')
        for clip,button in [(key,'.prompt .listen'),('why-'+key,'.explain .listen')]:
            if clip!=key:
                page.tap('.clue')
                assert page.text_content('.explain span')==why
            page.tap(button)
            page.wait_for_function("id=>player.src.endsWith('/'+id+'.mp3') && player.currentTime>0 && !player.paused",arg=clip)
            keys.discard(clip)
        page.locator('.answer').filter(has_text=re.compile('^'+answer+'$')).tap()
        assert not page.is_hidden('.advance') and page.text_content('.explain span')==why
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.tap('#home')
    assert not keys and not errors,(keys,errors)
    page.close()
    print('Six math questions, help, replay, keys and 320px layout passed')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        check(browser,'http://127.0.0.1:%s/'%server.server_port)
        browser.close()
