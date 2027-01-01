"""Export the picture words, their actual recordings and letter diagrams for free play."""
import json
from pathlib import Path
import re
import subprocess
import sys

from export import ASSETS, embed
from market_sample import part


def build():
    data='\n'.join([part('review.js','const alphabet'), part('courses.js')])
    ids=json.loads(subprocess.check_output(['node','-'],text=True,input=data+"""
    const sounds=pictureWords.flat().flatMap(({word,sound})=>
      [sound,...(word.length===1?[]:[...word].map(c=>'syllable-'+c.charCodeAt(0)))]);
    console.log(JSON.stringify([...new Set([...sounds,...[...consonants,...vowels].map((_,i)=>'letter-'+i)])]));
    """))
    clips={k:embed(ASSETS/'voice'/(k+'.mp3')) for k in ids}
    scripts='\n'.join([
        'const clips='+json.dumps(clips)+';',data,
        part('app.js','const paths =','home.innerHTML ='),
        part('app.js','const player =','function updateSound('),
        part('app.js','function stopAudio(', 'function listen('),
        part('app.js','const stickerNames =','const stickerIds'),
        part('app.js','function sticker(', 'function updateAlbum('),
        part('study.js','function studyImage(', 'function optionsFor('),
        part('study.js','function syllableClips(', '// Keep the entire'),
        part('boards.js','function letterImage(', 'function letterChart('),
        part('word-art.js'),part('sketch.js','const sketchPaths','const crayons'),
        part('notebook.js','function fitJamo','const wordSheets'),part('letter-lens.js'),
    ])
    css='\n'.join([part('style.css','','h1 {'),
                   part('play.css','.sticker, .empty','.reward {'),
                   part('study.css','.sticker.school','.hangul-card'),
                   part('boards.css','.abc-picture { background:url','.letter-nav { margin:'),
                   part('study.css','.focus-word mark {','.answers {'),
                   part('letter-lens.css','.jamo-lens {','.sample-lens {'),
                   part('letter-lens.css','.game-letters .syllable-strip'),
                   part('word-art.css')])
    html=Path(__file__).with_suffix('.html').read_text().replace('@@CSS@@',css)
    html=re.sub(r'assets/([\w.-]+)',lambda m:embed(ASSETS/m[1]),html)
    return html.replace('@@SCRIPT@@',scripts).replace('@@LICENSE@@',(ASSETS/'OFL.txt').read_text())


if __name__=='__main__':
    Path(sys.argv[1]).write_text(build())
