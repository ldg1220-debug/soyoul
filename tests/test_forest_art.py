"""Verify that the props leave both characters' eyes, noses and mouths visible."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]


def check(page):
    page.set_content('<!doctype html><style>body{margin:0}</style><main></main>')
    page.evaluate('window.rangeOf=n=>Array.from({length:n},(_,i)=>i)')
    for path in ['forest-lines.js','forest-art.js']:
        page.add_script_tag(content=(ROOT/'prototype'/path).read_text())
    result=page.evaluate("""()=>{
      const views=[],bad=[];
      let points=0;
      for(const story of Object.values(forestStories).flat()){
        const turns=Object.values(story).filter(Array.isArray);
        const poses=['',...turns.flatMap(turn=>turn[1].map(row=>row[3]))];
        for(const pose of poses){
          const id=story.id+'/'+(pose||'start');
          views.push(id);
          document.querySelector('main').innerHTML=forestPicture(story,pose);
          const svg=document.querySelector('.forest-art');
          svg.style='display:block;width:600px;height:320px;';
          const cast=svg.querySelectorAll('.forest-head');
          const photo=story.prop==='photo' && (pose===''||pose==='wait');
          if(cast.length!==(photo?4:2)||/undefined|NaN/.test(svg.outerHTML))throw Error(id);
          cast.forEach((head,index)=>{
            const outline=head.querySelector('path[d^="M-69-52"]');
            const color=index%2===0?'#fff9e8':'#d99457';
            if(outline?.getAttribute('fill')!==color)throw Error(id+' face');
            const transform=head.getScreenCTM();
            for(const [x,y] of [[-18,-48],[39,-48],[11,-38],[11,-25]]){
              const point=new DOMPoint(x,y).matrixTransform(transform);
              const top=document.elementFromPoint(point.x,point.y);
              if(!head.contains(top))bad.push([id,index,x,y,top?.outerHTML.slice(0,50)]);
              points++;
            }
          });
        }
      }
      return [views.length,points,bad]
    }""")
    print(result[0],'drawings,',result[1],'landmarks,',len(result[2]),'obscured.',result[2][:6])
    assert result==[102,832,[]],result


if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=which('chromium'))
        check(b.new_page(offline=True,viewport={'width':600,'height':320}))
        b.close()
