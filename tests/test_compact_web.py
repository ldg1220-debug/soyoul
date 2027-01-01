"""Compact media integrity, pixel dimensions, gross image mismatches and fallback."""
from functools import partial
from http.server import ThreadingHTTPServer
from shutil import which
from threading import Thread
import json
import statistics

from playwright.sync_api import sync_playwright
from test_web_build import Quiet,root


def verify():
    base=root/'dist'
    site=root/'dist-compact'
    rows=json.loads((base/'offline-list.json').read_text())
    stored=json.loads((site/'offline-list.json').read_text())
    expected={name.replace('.webp','.avif').replace('.mp3','.ogg') for name,_,_ in rows}
    assert len(expected)==len(stored) and expected=={name for name,_,_ in stored}
    assert sum(f.stat().st_size for f in site.rglob('*') if f.is_file())<=40_000_000
    for file in (site/'prototype').glob('*.*'):
        assert '.webp' not in file.read_text() and '.mp3' not in file.read_text()
    images=[name for name,_,_ in rows if name.endswith('.webp')]
    return images


def compare(browser,url,images):
    page=browser.new_page()
    page.goto(url+'dist-compact/')
    measurements=page.evaluate("""async names=>{
      const results=[];
      const canvas=document.createElement('canvas');
      const ctx=canvas.getContext('2d',{willReadFrequently:true});
      async function pixels(path) {
        const img=new Image();
        img.src=path;
        await img.decode();
        canvas.width=img.naturalWidth;
        canvas.height=img.naturalHeight;
        ctx.drawImage(img,0,0);
        return ctx.getImageData(0,0,canvas.width,canvas.height);
      }
      for (const name of names){
        const source=await pixels('../dist/'+name);
        const trial=await pixels(name.replace('.webp','.avif'));
        if(source.width!==trial.width || source.height!==trial.height)throw Error(name);
        let square=0, absolute=0;
        for(let i=0;i<trial.data.length;i+=4){
          if(source.data[i+3]!==trial.data[i+3])throw Error(name+' alpha');
          for(let c=i;c<i+3;c++){
            const diff=source.data[c]-trial.data[c];
            square+=diff*diff;
            absolute+=Math.abs(diff);
          }
        }
        const n=source.width*source.height*3;
        results.push({name,mae:absolute/n,psnr:10*Math.log10(255*255*n/square)});
      }
      return results;
    }""",images)
    assert not page.locator('#format-note').count()
    for metric in ['mae','psnr']:
        values=[r[metric] for r in measurements]
        print(len(values),metric,min(values),statistics.median(values),max(values))
    for row in sorted(measurements,key=lambda r:r['psnr'])[:4]:print(row)
    assert all(r['mae']<10 for r in measurements)
    page.close()
    for label,method in [
        ('목소리',"HTMLMediaElement.prototype.canPlayType=()=>''"),
        ('그림',"""Object.defineProperty(HTMLImageElement.prototype,'src',{
          set(){this.dispatchEvent(new Event('error'))}})""")]:
        p=browser.new_page(viewport={'width':320,'height':640},has_touch=True)
        p.add_init_script(method)
        p.goto(url+'dist-compact/')
        p.wait_for_selector('#format-note')
        assert label in p.inner_text('#format-note')
        p.tap('#format-note button')
        assert not p.locator('#format-note').count()
        assert p.is_visible('#mode-fun') and not p.evaluate('caches.keys()')
        p.close()
    print('Separate image and voice compatibility notices passed')


if __name__=='__main__':
    names=verify()
    handler=partial(Quiet,directory=str(root))
    with ThreadingHTTPServer(('127.0.0.1',0),handler) as server,sync_playwright() as sw:
        Thread(target=server.serve_forever,daemon=True).start()
        browser=sw.chromium.launch(executable_path=which('chromium'))
        compare(browser,'http://127.0.0.1:%d/'%server.server_port,names)
        browser.close()
        server.shutdown()
