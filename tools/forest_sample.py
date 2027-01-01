"""Package all four groups of forest stories, prompts, speech and art offline."""
from pathlib import Path
import json
import re
import sys

from export import ASSETS, ROOT, embed
from market_sample import part


def build():
    sounds={p.stem:embed(p) for p in sorted((ASSETS/'voice').glob('*.mp3'))
            if p.stem.startswith(('forest-','express-')) or p.stem=='how-reply'}
    styles='\n'.join([
        part('style.css').replace('url("assets/scenes.webp")','none'),
        part('pond.css','.guide-head {','#order-settings {'),
        part('guides.css','','.demo-boats {'),part('forest.css'),
        part('express.css','','.pond-actions .end-talk'),part('express.css','/* Keep a direct','/* The question'),
        part('express.css','/* Cards can be shown'),
        Path(__file__).with_name('forest_home.css').read_text()])
    tutorial=part('tutorial.js','','  function menuExample(')+'''
  function sample(id,data) {
    '''+part('tutorial.js',"    if(id==='forest')","    if (id==='roleplay'")+'''
  }
  restart();
}'''
    scripts='\n'.join([
        'const clips='+json.dumps(sounds)+';',
        'const boardLines={},courseLines={},notebookLines={};',
        part('app.js','const paths =','home.innerHTML ='),
        part('app.js','const player =','function updateSound('), part('app.js','function stopAudio(', 'function picture('),
        part('app.js','function render(', 'const stickerNames'),
        part('classrooms.js','const classrooms','function classroomGuide'),
        next(line for line in part('study.js').splitlines() if line.startswith('const rangeOf =')),
        part('talk.js','','// The follow-up'),part('forest-lines.js'),part('forest-art.js'),part('forest.js'),part('express.js'),
        part('app.js','const quickMessage=',"restPanel.querySelector('.rest-express')"),
        part('tutorial-lines.js'),tutorial,Path(__file__).with_name('forest_home.js').read_text(),
        "window.addEventListener('pagehide',stopAudio);",
        "document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAudio();});"])
    index=(ROOT/'index.html').read_text()
    start=index.index('<dialog id="tutorial"')
    dialog=index[start:index.index('</dialog>',start)+9]
    start=index.index('<dialog id="express"')
    dialog+=index[start:index.index('</dialog>',start)+9]
    shortcut=next(line for line in index.splitlines() if 'id="quick-message"' in line)
    # Reuse the standalone sound, rest and tutorial controls.
    doc=Path(__file__).with_name('post_sample.html').read_text()
    doc=doc[:doc.index('.trail {')]+doc[doc.index('@media(max-width:365px)'):doc.index('@media(max-height:475px)')]+doc[doc.index('</style>'):]
    doc=doc[:doc.index('function showHome(){')]+doc[doc.index("home.innerHTML=icon('home')"):]
    doc=doc.replace('<button class="pill" id="rest"',shortcut+'<button class="pill" id="rest"')
    doc=doc.replace('소율이랑 · 알파벳 우체국','소율이랑 · 숲속 친구 극장')
    doc=doc.replace('const filters={age:0},tutorialLines={};','const filters={age:0};')
    doc=doc.replace('@@CSS@@',styles).replace('@@DIALOG@@',dialog)
    doc=re.sub(r'assets/([\w.-]+)',lambda m:embed(ASSETS/m[1]),doc)
    return doc.replace('@@SCRIPT@@',scripts).replace('@@OFL@@',(ASSETS/'OFL.txt').read_text())


if __name__=='__main__':
    out=Path(sys.argv[1])
    out.write_text(build())
    print(out.stat().st_size,'bytes')
