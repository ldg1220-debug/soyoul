// Production ESM edition. Leave the unbundled classroom version and the
// single HTML / activity exporters independent of Node and the network.
import { build, parseAst, transformWithEsbuild } from 'vite';
import { readFileSync, mkdirSync, writeFileSync, copyFileSync, cpSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const python=process.platform==='win32'?'python':'python3';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=path=>readFileSync(path,'utf8');
const page=read('index.html').replace('initial-scale=1','initial-scale=1, viewport-fit=cover');
const style=/  <link rel="stylesheet" href="(prototype\/[^"]+\.css)">\n/g;
const script=/  <script defer src="(prototype\/[^"]+\.js)"><\/script>\n/g;
const sheets=[...page.matchAll(style)].map(m=>read(m[1]));
sheets.push(read('tools/web_shell.css'));
const files=[...page.matchAll(script)].map(m=>m[1]).filter(path=>path!=='prototype/offline.js');

// The menu, tutorial and game often share art and audio. Split only the
// implementations used exclusively inside a game, on declaration boundaries.
const groups={
  juice:['openJuice','juiceWeather','juiceScenery','bindJuiceDrag','juiceSpark'],
  arcade:['startArcade','islandWalk','islandBlocks','tile'],
  bubbles:['bubblePlay','fillBubbles','seaFloor','showOceanBook','bindReef','reefCrown','reefPairs','reefChart'],
  pixels:['pixelPlay','artReset','pictureWalk','walkBackdrop'],
  rocket:['starPlay','skyBackdrop'],
  cake:['bakeryPlay','cakeBase','showCakeParty','candle'],
  bloom:['gardenPlay','gardenSky']
};
const chunks=new Map(),main=[],shared=[];
for(const path of files){
  const source=read(path);
  for(const node of parseAst(source).body){
    const text=source.slice(node.start,node.end);
    const name=node.id?.name;
    if(name && Object.values(groups).some(names=>names.includes(name))){
      chunks.set(name,text);
      continue;
    }
    if(name==='startActivity'){
      main.push(text.replace('function startActivity(','function beginActivity('));
      shared.push('startActivity');
      continue;
    }
    main.push(text);
    if(name)shared.push(name);
    for(const declared of node.declarations||[]){
      if(!declared.id.name)throw Error('Declare a shared name in '+path);
      shared.push(declared.id.name);
    }
  }
}
const code=new Map();
const imports=[],bindings=[];
for(const [id,names] of Object.entries(groups)){
  const [first]=names;
  const body=names.map(name=>{
    if(!chunks.has(name))throw Error('Missing activity function '+name);
    return chunks.get(name);
  }).join('\n');
  code.set(id,`import { ${shared.join(',')} } from "soyoul:main";\n${body}\nexport default ${first};`);
  imports.push(`${id}:()=>import("soyoul:${id}")`);
  if(id!=='juice')bindings.push(`${first}:(...args)=>loadedGames.${id}(...args)`);
}
// A slow response can finish after the child presses Home. The waiting view's
// identity is a cancellation token and a failed download never starts a game.
const loader=`
const fetchGame={${imports.join(',')}};
const loadedGames=Object.create(null);
const {${Object.keys(groups).slice(1).map(id=>groups[id][0]).join(',')}}={${bindings.join(',')}};
function loadGame(id,run){
  if(!fetchGame[id] || loadedGames[id])return run();
  setScreen(false);
  render('<section class="play-room loading-game"><h1 tabindex="-1">놀이를 준비하고 있어요.</h1></section>');
  const waiting=app.firstElementChild;
  fetchGame[id]().then(module=>{
    loadedGames[id]=module.default;
    if(waiting.isConnected)run();
  },()=>{
    if(!waiting.isConnected)return;
    waiting.querySelector('h1').textContent='놀이를 열지 못했어요. 다시 해 볼까요?';
    const back=document.createElement('button');
    back.className='primary';
    back.textContent='처음으로';
    back.onclick=()=>showHome();
    waiting.append(back);
    back.focus();
  });
}
function openJuice(age){loadGame('juice',()=>loadedGames.juice(age));}
function startActivity(item,...args){
  loadGame(['voyage','bounce'].includes(item.id)?'arcade':item.id,()=>beginActivity(item,...args));
}
`;
code.set('main',loader+main.join('\n')+"\nwindow.addEventListener('soyoul-recovery',suspendActivity);\nexport {"+shared.join(',')+'};');
const {output}=await build({
  configFile:false,publicDir:false,base:'./',logLevel:'warn',
  plugins:[{
    name:'soyoul-activities',
    resolveId(id){if(id.startsWith('soyoul:'))return '\0'+id.slice(7)+'.js';},
    load(id){if(id.startsWith('\0'))return code.get(id.slice(1,-3));}
  }],
  build:{target:'es2020',modulePreload:false,write:false,minify:'esbuild',
    rollupOptions:{input:'soyoul:main',preserveEntrySignatures:false,
      output:{entryFileNames:'start.js',chunkFileNames:'game[name].js'}}}
});
const dest='dist/prototype/';
mkdirSync(dest,{recursive:true});
for(const chunk of output){
  if(chunk.type!=='chunk'||!/^[-_a-z]+\.js$/.test(chunk.fileName))throw Error('Unexpected '+chunk.fileName);
  writeFileSync(dest+chunk.fileName,chunk.code);
  console.log(chunk.fileName,Buffer.byteLength(chunk.code),'bytes',chunk.isEntry?'at launch':'on demand');
}
if(output.length!==Object.keys(groups).length+1)throw Error('Activity split incomplete');
const css=await transformWithEsbuild(sheets.join('\n'),'screen.css',{loader:'css',minify:true,target:'es2020'});
writeFileSync(dest+'screen.css',css.code);
const header='<script>'+read('tools/web_guard.js')+'</script>\n'+
  '  <link rel="stylesheet" href="prototype/screen.css">\n'+
  '  <script type="module" src="prototype/start.js"></script>\n'+
  '  <script defer src="prototype/offline.js"></script>\n';
execFileSync(python,['tools/post_sample.py','dist/trip.html','--trip'],{stdio:'inherit'});
const mb=(readFileSync('dist/trip.html').length/1e6).toFixed(1);
const trip=`<a class="trip-download" href="trip.html" download="soyoul-trip.html">외출 놀이 가방 받기 · ${mb}MB</a>
  <p>주스 가게, 까꿍, 과일 쏙쏙, 알파벳 우체국을 파일 하나로 받아요. 아래는 앱 전체 저장이에요.</p>`;
writeFileSync('dist/index.html',page.replace(script,'').replace(style,'')
  .replace('</head>',header+'</head>').replace('<p class="offline-note">',trip+'<p class="offline-note">'));
// Nest the existing app logo inside the PWA safe circle with an opaque background.
const logo=read('prototype/assets/logo.svg').replace('<svg ','<svg x="102" y="128" width="308" height="256" ');
mkdirSync(dest+'assets',{recursive:true});
writeFileSync(dest+'assets/maskable.svg',`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" fill="#fff9df"/>${logo}</svg>`);
const manifest=JSON.parse(read('manifest.webmanifest'));
manifest.icons.push({src:'prototype/assets/maskable.svg',sizes:'any',purpose:'maskable',type:'image/svg+xml'});
writeFileSync('dist/manifest.webmanifest',JSON.stringify(manifest,null,2));
for(const path of ['offline-worker.js','prototype/offline.js'])copyFileSync(path,'dist/'+path);
if(process.platform==='win32'){
  execFileSync(python,['-c','import shutil; shutil.copytree("prototype/assets","dist/prototype/assets",dirs_exist_ok=True)']);
}else cpSync('prototype/assets',dest+'assets',{recursive:true});
execFileSync(python,['tools/offline.py','--dist'],{stdio:'inherit'});
