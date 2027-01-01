"""Verify BANK-14 Korean and English scripts, choice playback and answers."""
from functools import partial
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import sys
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


def check(browser,url):
    page=browser.new_page(has_touch=True,viewport=dict(width=320,height=568))
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(6000)
    if url.endswith('.html'):
        page.context.set_offline(True)
        page.evaluate('window.parts=[]')
        with Path(url).open() as f:
            while chunk:=f.read(512*1024):
                page.evaluate('s=>parts.push(s)',chunk)
        page.evaluate("()=>{const s=parts.join('');delete window.parts;document.open();document.write(s);document.close()}")
    else:
        page.goto(url)
    page.tap('#mode-learn')
    page.evaluate("bankDraw=()=>[window.selected]")
    lines=json.loads((root/'tools/bank_language_lines.json').read_text())
    scripts={r['id']:r['text'] for r in lines}

    def listen(clip,selector,text):
        if clip not in scripts:
            return
        script=scripts.pop(clip)
        assert text.replace('“','').replace('”','').replace('\n',' ').rstrip('.')==script.rstrip('.'),clip
        page.tap(selector)
        page.wait_for_function("id=>(typeof clips==='undefined'?player.src.endsWith('/'+id+'.mp3'):player.src===clips[id]) && player.currentTime>0 && !player.paused",arg=clip)

    for key,answer in [('reading-0-8','엄마'),('usage-1-14','길어졌어요'),('usage-2-13','앉으세요'),
                       ('usage-2-14','푸르다'),('talkEn-1-6','Yellow'),('talkEn-1-10','A green pencil'),
                       ('talkEn-2-3',"My sister's")]:
        topic,level,index=key.split('-')
        page.evaluate("""([id,level,i])=>{
          window.selected=i;
          startActivity(courses.find(c=>c.id===id),2,level);
        }""",[topic,int(level),int(index)])
        if topic=='usage':
            listen(key,'.prompt .listen',page.text_content('.prompt span'))
        else:
            listen(key+'-text','.passage .listen',page.text_content('.passage span'))
            if key in scripts:
                page.evaluate('stopAudio()')
                listen(key,'.prompt .listen',page.text_content('.prompt span'))
        if key=='usage-2-14':
            sentence=page.text_content('.prompt span').split('”')[0]
            for button in page.locator('.answer-wrap').all():
                option=button.locator('.answer').text_content()
                clip=button.get_attribute('data-line')
                assert option in sentence
                listen(clip,f'.answer-wrap[data-line="{clip}"] .listen',option)
        page.tap('.clue')
        listen(key+'-why','.explain .listen',page.text_content('.explain span'))
        page.get_by_role('button',name=answer,exact=True).tap()
        assert page.is_visible('.advance'),key
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.tap('#home')
    assert not scripts and not errors,(scripts,errors)
    page.close()
    print('7 questions, 11 scripts and clips, in-text distractors, correct answers and 320px layout passed')


if __name__=='__main__':
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=root)) as server,sync_playwright() as pw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=which('chromium'))
        check(browser,sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:%s/'%server.server_port)
        browser.close()
