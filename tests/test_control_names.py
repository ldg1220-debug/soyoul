"""Audit Chromium's computed names at activity entry and on one tutorial path.

The optional baseline directory holds the earlier files changed for this audit.
The controls counted are occurrences across screens, not unique parts of the UI.
"""
import argparse
from collections import Counter
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
ROLES={'button','checkbox','switch','tab','textbox','slider','combobox','radio','link','dialog','DisclosureTriangle'}
ROUTES="""()=>{
 const options=[];
 window.steps=[];
 window.tap=q=>document.querySelector(q).click();
 function add(name,fn){options.push(name);steps.push(fn);}
 soundOn=true;tapsOn=false;updateSound();
 for(const {id:age} of classrooms){
   const at=(name,fn)=>add(age+' '+name,()=>{filters.age=age;fn()});
   for(const mode of Object.keys(modes)){
     at(mode,()=>{filters.mode=mode; showHome()});
   }
   if(age==='little'){
     for(const item of Object.values(littleMenu).flat())at(item.id,()=>playLittle(item));
   }else {
     for(const item of activities)at(item.id,()=>startActivity(item.id==='sequence'?{...item,story:book,expanded:true}:item,age,age));
     for(const item of conversations[age])at(item.id,()=>practice(item));
     at('pond',()=>openPond(age));
     at('talk-pond',()=>pondConversation(age,0));
     at('abc-board',()=>openLearningBoard('abcBoard',age));
     at('times-board',()=>openLearningBoard('table',age));
     at('post',()=>openPost(age,showHome));
     for(const tab of ['free','letters','roman','lines','digits','syllables']) at('pad-'+tab,()=>openSketch(age,tab));
     for(const tab of ['ko','en']) at('notebook-'+tab,()=>openNotebook(age,tab));
     for(const story of [...classics.filter(s=>s.age===age),book])at('book '+story.id,()=>readBook(age,story,true));
   }
   for(let n=0;n<forestStories[age].length;n++)at('forest'+n,()=>visitForest(age,n));
 }
 return options;
}"""


def check(browser,url,baseline):
    page=browser.new_page(has_touch=True,viewport={'width':390,'height':844},reduced_motion='reduce')
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.add_init_script("""let seedForNames=27183;Math.random=()=>((seedForNames=(Math.imul(seedForNames,1664525)+1013904223)>>>0)/4294967296);""")
    page.goto(url)
    page.evaluate('document.fonts.ready')
    session=page.context.new_cdp_session(page)
    session.send('Accessibility.enable')
    labels=page.evaluate(ROUTES)
    screens=controls=unnamed=duplicates=0
    for i,label in enumerate(labels):
        page.evaluate('i=>{steps[i]();stopAudio()}',i)
        for step in range(9):
            entries=session.send('Accessibility.getFullAXTree')['nodes']
            buttons=[]
            count=0
            for node in entries:
                role=node['role']['value']
                if node['ignored'] or role not in ROLES:
                    continue
                count+=1
                name=node.get('name',{}).get('value','').strip()
                if not name:
                    print('Unnamed',label,step,role)
                    unnamed+=1
                if role in ('button','link'):
                    buttons.append(name)
            assert count>0,label
            screens+=1
            controls+=count
            repeated=[key for key,n in Counter(buttons).items() if n>1]
            if repeated:
                print('Repeated',label,step,repeated[:6])
                duplicates+=1
            if not step:
                if not page.evaluate("!!app.querySelector('.try-how')"):
                    break
                page.evaluate("tap('.try-how');stopAudio()")
            elif page.evaluate("!!tutorial.querySelector('.use-demo')"):
                page.evaluate("tap('.close-how')")
                break
            else:
                page.evaluate("tutorial.querySelector('[data-pick]').click();stopAudio()")
        else:
            raise AssertionError('Tutorial not finished '+label)
        assert not errors,(label,errors)
    print('Entries',len(labels),'screens',screens,'controls',controls,'unnamed',unnamed,'screens with repeats',duplicates)
    assert len(labels)>=209 and screens>=760 and controls>6500
    assert not unnamed
    if not baseline:
        assert not duplicates
    page.close()


def run(baseline):
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*args):
            pass

        def translate_path(self,path):
            original=Path(super().translate_path(path))
            if baseline and original.parent==ROOT/'prototype' and (baseline/original.name).is_file():
                return str(baseline/original.name)
            return str(original)

    handler=partial(Handler,directory=str(ROOT))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        check(browser,'http://127.0.0.1:%d/'%server.server_port,baseline)
        browser.close()
        server.shutdown()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--baseline',type=Path)
    run(parser.parse_args().baseline)
