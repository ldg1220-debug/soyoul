"""Package the three mail routes with the app's English tracing pad for offline play."""
from pathlib import Path
import json
import re
import sys

from export import ASSETS,ROOT,embed
from market_sample import part


def build(writing=False,trip=False):
    sounds={p.stem:embed(p) for p in sorted((ASSETS/'voice').glob('*.mp3'))
            if p.name.startswith(('english-','alphabet-','post-','paper-','level-'))
            or p.stem in ('draw-clear','write-touch','abc-start')
            or (writing and p.stem.startswith(('syllable-','word-','picture-ko-','picture-theme-',
                                              'num-','letter-','write-','draw-')))}
    styles='\n'.join([
        part('style.css').replace('url("assets/scenes.webp")','none'),
        part('play.css','.sticker, .empty','.reward {'),part('study.css','.sticker.school','.hangul-card'),
        part('boards.css','.board-links,.board-links button','.study-ride {'),part('post.css'),
        part('picnic.css','.carry-fruit {','.carry-fruit:empty')+'.carry-fruit:empty {display:none;}',
        part('pond.css','','/* The portal'),part('pond.css','.guide-head {','#order-settings {'),
        part('guides.css','','.demo-boats {'),part('shore.css'),part('notebook.css')])
    tutorial=part('tutorial.js','','  function menuExample(')+"""
  function sample(id,data) {
    if(id==='post')return postExample(data,stage,done);
    """+part('tutorial.js',"    if (id==='sketch')","    if (id==='reader' || data?.pages)")+'\n  }\n  restart();\n}'
    sketch=part('sketch.js')
    extra=''
    if writing:
        styles+='\n'+part('word-art.css')+'\n'+Path(__file__).with_name('stroke_home.css').read_text()
        extra='\n'.join([
            part('word-art.js'),part('study.js','function syllableClips','// Keep the entire'),
            part('classrooms.js','const classrooms','function classroomGuide'),
            part('shore.js','const shoreLines','for (const [word,'),
            Path(__file__).with_name('stroke_home.js').read_text(),
        ])
    else:
        # The mail activity has only one language tab.
        sketch=sketch.replace("notebook?['ko','en']","notebook?['en']")
    if trip:
        from picnic_sample import picnic_data
        from juice_sample import juice_voices
        sounds.update(juice_voices())
        for key in picnic_data()['sounds']:
            sounds[key]=embed(ASSETS/'voice'/(key+'.mp3'))
        styles+='\n'+'\n'.join([part('little.css'),part('word-art.css'),part('picnic.css'),
            part('juice.css'),Path(__file__).with_name('trip_home.css').read_text()])
        extra='\n'.join(['let tapsOn=true;',part('word-art.js'),
            part('forest-art.js','','function forestBackground('),
            part('bakery.js','','// The class chooses'),part('playground.js','let popContext;'),
            part('little.js'),part('picnic.js','','function bindPictureDrop('),
            part('picnic.js','function openCabin('),part('juice.js'),
            Path(__file__).with_name('trip_home.js').read_text()])
        tutorial=tutorial.replace("    if(id==='post')","""    if(id==='juice')return juiceDemo(stage,done);
    if(id==='fruit'||id==='peek')return picnicDemo(id==='fruit',board,stage,done);
    if(id==='post')""")
    scripts='\n'.join([
        'const clips='+json.dumps(sounds)+';',part('review.js','const alphabet'),part('courses.js'),
        part('app.js','const paths =','home.innerHTML ='),
        part('app.js','const player =','function updateSound('),part('app.js','function stopAudio(', 'function picture('),
        part('app.js','function render(', 'const stickerIds'),part('app.js','function sticker(', 'function updateAlbum('),
        part('app.js','function lineRow(', 'updateSound();'),
        part('games.js','function shuffled(', 'function utterance('),
        part('study.js','let activeOrder','// Four sets'),part('study.js','function studyImage(', 'function optionsFor('),
        part('boards.js','','function boardLinks('),part('boards.js','function letterImage('),
        part('piece-input.js'),part('picnic.js','function bindPictureDrop(', 'function openCabin('),part('post.js'),
        part('levels.js','const levelNames','const voyage'),part('star-trace.js'),sketch,part('stroke-guide.js'),part('handwriting.js'),part('notebook.js'),tutorial,extra])
    index=(ROOT/'index.html').read_text()
    start=index.index('<dialog id="tutorial"')
    dialog=index[start:index.index('</dialog>',start)+9]
    doc=Path(__file__).with_suffix('.html').read_text().replace('@@CSS@@',styles).replace('@@DIALOG@@',dialog)
    # Only mail and writing need this fallback for the shared tutorial.
    # The theatre reuses the HTML shell but supplies its own forestLines.
    doc=doc.replace('arcadeLines={},','arcadeLines={},forestLines={},')
    if trip:
        doc=doc.replace('소율이랑 · 알파벳 우체국','소율이랑 · 외출 놀이 가방')
        doc=doc.replace('littleLines={},','').replace('function popSound(){}','')
        doc=doc.replace('function updateSound(){','function updateSound(){tapsOn=soundOn;')
        doc=doc[:doc.index('function showHome(){')]+doc[doc.index("home.innerHTML=icon('home')"):]
    if writing:
        doc=doc.replace('소율이랑 · 알파벳 우체국','소율이랑 · 또박또박 글자 연습')
        doc=doc.replace('.notebook .art-tabs,','').replace(',shoreLines={};',';')
        doc=doc[:doc.index('function showHome(){')]+doc[doc.index("home.innerHTML=icon('home')"):]
    doc=re.sub(r'assets/([\w.-]+)',lambda m:embed(ASSETS/m[1]),doc)
    return doc.replace('@@SCRIPT@@',scripts).replace('@@OFL@@',(ASSETS/'OFL.txt').read_text())


if __name__=='__main__':
    out=Path(sys.argv[1])
    out.write_text(build(trip='--trip' in sys.argv[2:]))
    print(out.stat().st_size,'bytes')
