'use strict';
const VERSION='d87780b5faac60d1';
const PREFIX='kaikou:'+self.registration.scope+':';
const CACHE=PREFIX+VERSION;
const SHELL=["app.js", "assets/audio-index.json", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/icon.svg", "content/catalog.json", "content/courses/antigravity.json", "content/courses/chatgpt.json", "content/courses/codex.json", "content/courses/google.json", "content/words/account.json", "content/words/agent.json", "content/words/browser.json", "content/words/chat.json", "content/words/cloud.json", "content/words/code.json", "content/words/download.json", "content/words/drive.json", "content/words/file.json", "content/words/memory.json", "content/words/model.json", "content/words/review.json", "content/words/run.json", "content/words/search.json", "content/words/share.json", "content/words/task.json", "content/words/terminal.json", "content/words/upload.json", "content/words/voice.json", "content/words/workspace.json", "index.html", "manifest.webmanifest", "original.html", "phonics.js", "player.js", "progress.js", "styles.css", "sw.js"];
const absolute=p=>new URL(p,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(SHELL.map(p=>new Request(absolute(p),{cache:'reload'})));
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||!url.href.startsWith(self.registration.scope))return;
  const path=url.pathname.slice(new URL(self.registration.scope).pathname.length)||'index.html';
  if(!SHELL.includes(path)&&!path.startsWith('assets/audio/'))return;
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const hit=await cache.match(absolute(path));
    if(hit)return hit;
    try{return await fetch(e.request)}catch{return new Response('',{status:503})}
  })());
});
self.addEventListener('message',e=>{
  const {paths,download}=e.data||{}, port=e.ports[0];
  if(!port||!Array.isArray(paths))return;
  e.waitUntil((async()=>{
    try{
      const cache=await caches.open(CACHE);
      let count=0;
      for(const p of paths){
        if(!/^assets\/audio\/[a-z0-9.-]+\.wav$/.test(p))throw Error();
        const url=absolute(p);
        if(await cache.match(url))count++;
        else if(download){
          const res=await fetch(url,{cache:'reload'});
          if(!res.ok||new DataView(await res.clone().arrayBuffer()).getUint32(0)!==0x52494646)throw Error();
          await cache.put(url,res);count++;
        }
        if(download)port.postMessage({count});
      }
      port.postMessage({done:true,count});
    }catch{port.postMessage({error:true})}
  })());
});
