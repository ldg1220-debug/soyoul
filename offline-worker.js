// Serve only the public game files explicitly saved from this scope.
// Writing index.html last commits a download. Never intercept other routes.
const base = self.registration.scope;
const cacheName = 'soyoul.offline.v1:' + base;
const entry = base + 'index.html';

// Also allow old installations to discover the new caregiver controls.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

let release,lookup;
async function fileKey(id,url) {
  if(id!==release){
    release=id;
    lookup=caches.match(entry+'?pack='+id,{cacheName}).then(async response=>{
      if(!response)return new Map();
      const rows=await response.json();
      return new Map(rows.map(([path,,hash])=>[base+path,base+path+'?sha256='+hash]));
    });
  }
  return (await lookup).get(url);
}

async function serve(request, url) {
  const home = await caches.match(entry, {cacheName});
  if (!home) return fetch(request);
  if (url === entry || url === base) return home;
  const id=home.headers.get('X-Soyoul-Release');
  if(!id && url===base+'prototype/offline.js'){
    // Original saved HTML already includes this script and the same buttons.
    try{
      const live=await fetch(request,{cache:'no-store',redirect:'error'});
      if(live.ok)return live;
    }catch{}
  }
  const key=id?await fileKey(id,url):url;
  const saved=key && await caches.match(key,{cacheName});
  if (!saved) return fetch(request);
  // Mobile media players can request a byte range even for a very short line.
  const range = request.headers.get('range');
  if (!range || !/\.(mp3|ogg)$/.test(url)) return saved;
  const mime = url.endsWith('.ogg') ? 'audio/ogg' : 'audio/mpeg';
  const bytes = await saved.arrayBuffer();
  const length = bytes.byteLength;
  const span = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!span || (!span[1] && !span[2])) return new Response(bytes, {headers:{'Content-Type':mime}});
  const first = span[1] ? Number(span[1]) : Math.max(0, length-Number(span[2]));
  const last = span[1] && span[2] ? Math.min(length-1,Number(span[2])) : length-1;
  if (first>last || first>=length) {
    return new Response(null, {status:416, headers:{'Content-Range':'bytes */'+length}});
  }
  return new Response(bytes.slice(first,last+1), {status:206,headers:{
    'Content-Type':mime, 'Accept-Ranges':'bytes', 'Content-Length':String(last-first+1),
    'Content-Range':'bytes '+first+'-'+last+'/'+length,
  }});
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method!=='GET' || req.cache==='no-store' || !req.url.startsWith(base)) return;
  const part = req.url.slice(base.length);
  if (part && part!=='index.html' && part!=='manifest.webmanifest' && !part.startsWith('prototype/')) return;
  event.respondWith(serve(req,req.url));
});
