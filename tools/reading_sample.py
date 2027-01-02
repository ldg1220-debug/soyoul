"""Create a three-story sampler from the same reader, assets and timings."""
import json
from pathlib import Path
import re
import subprocess
import sys

from export import ASSETS,embed
from market_sample import part

BOOKS=['race','axe','swallow']


def build(sequence=None):
    # Reuse both editions and their illustrations, without the activity hub.
    data=part('library.js','const classics','const playSets')+part('editions.js')
    data+='\n'+part('reading-cues.js')+'''
    const ids=SET;
    const entries=Object.entries(readingCues).filter(([key])=>ids.includes(key.split('-')[0]));
    console.log(JSON.stringify({
      classics:ids.map(id=>classics.find(s=>s.id===id)),
      pictureBooks:Object.fromEntries(ids.map(id=>[id,pictureBooks[id]])),
      readingCues:Object.fromEntries(entries)
    }));'''.replace('SET',json.dumps(BOOKS))
    lib=json.loads(subprocess.check_output(['node','-'],input=data,text=True))
    keys=['leaf-pick']+[f'{story}{version}-{i}' for story in BOOKS
                        for version,n in [('',4),('-book',12)] for i in range(n)]
    extra,dialog,lines=sequence or ('','',[])
    keys.extend(lines)
    lib['clips']={k:embed(ASSETS/'voice'/(k+'.mp3')) for k in keys}
    # All links ending a story lead back to this local shelf.
    reader=part('reader.js','','    if (!resumeGame && readingPlace?.story===story')
    reader+="""
    if(resumeGame)return resumeGame();
    render(`<section class="shelf-finish"><h1 tabindex="-1">끝까지 읽었어요!</h1>
      ${artwork(story,index,expanded)}<button class="primary again">다시 읽기</button>
      <button class="secondary more">다른 동화</button></section>`);
    app.querySelector('.again').onclick=()=>readBook(age,story,expanded);
    app.querySelector('.more').onclick=showHome;
  };
  display(returnTo?.index ?? 0,!!scenes,!!returnTo && !returnTo.read);
}
"""
    scripts='\n'.join([
        'const {classics,pictureBooks,readingCues,clips}='+json.dumps(lib,ensure_ascii=False,separators=(',',':'))+';',
        part('app.js','const paths =','home.innerHTML ='),
        part('app.js','const player =','function updateSound('),
        part('app.js','function stopAudio(', 'function picture('),
        part('app.js','function render(', 'const stickerIds'),
        part('talk.js','','// The follow-up'),
        part('library.js','function artCell('),part('bookmarks.js'),part('read-along.js'),reader,extra,
    ])
    files={'Jua.woff2','logo.svg','meadow.webp','young.webp','middle.webp','older.webp',
           *(n+'.webp' for n in BOOKS)}
    if sequence:
        files.update({'stickers.webp','duck.webp'})
    css=['style','play','activities','levels','guides','bookmarks','read-along']
    styles='\n'.join(part(f+'.css') for f in css if sequence or f!='levels')
    def asset(m):
        name=m[1]
        return 'url("'+embed(ASSETS/name)+'")' if name in files else 'none'
    styles=re.sub(r"""url\(['"]assets/([\w.-]+)['"]\)""",asset,styles)
    template=Path(__file__).with_suffix('.html').read_text()
    title='동화 순서 놀이' if sequence else '함께 읽는 동화책'
    hint=('먼저 일어난 일부터 그림을 눌러요.<br>다 맞히면 ‘이어 보기’로 들어 봐요.' if sequence else
          '동화를 고르고 ‘크게’를 눌러 보세요.<br>듣고 싶은 글을 짚으면 그 부분을 읽어 줘요.')
    return (template.replace('@@CSS@@',styles).replace('@@SCRIPT@@',scripts)
            .replace('@@TITLE@@',title).replace('@@HINT@@',hint).replace('@@DIALOG@@',dialog)
            .replace('@@LOGO@@',embed(ASSETS/'logo.svg')).replace('@@OFL@@',(ASSETS/'OFL.txt').read_text()))


if __name__=='__main__':
    out=Path(sys.argv[1])
    out.write_text(build())
    print(out.stat().st_size,'bytes')
