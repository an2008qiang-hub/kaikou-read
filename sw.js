'use strict';
const VERSION='123fc9e87079d9dc';
const PREFIX='kaikou:'+self.registration.scope+':';
const CACHE=PREFIX+VERSION;
const SHELL=["app.js", "assets/audio-index.json", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/icon.svg", "content/catalog.json", "content/courses/antigravity.json", "content/courses/chatgpt.json", "content/courses/chrome.json", "content/courses/codex.json", "content/courses/controls.json", "content/courses/google-ai.json", "content/courses/google.json", "content/courses/media.json", "content/courses/navigate.json", "content/courses/parameters.json", "content/courses/preferences.json", "content/courses/prompts.json", "content/courses/versions.json", "content/words/account.json", "content/words/address.json", "content/words/advanced.json", "content/words/agent.json", "content/words/allow.json", "content/words/appearance.json", "content/words/apply.json", "content/words/ask.json", "content/words/attach.json", "content/words/audio.json", "content/words/auto.json", "content/words/autofill.json", "content/words/back.json", "content/words/banana.json", "content/words/block.json", "content/words/bookmarks.json", "content/words/browser.json", "content/words/budget.json", "content/words/camera.json", "content/words/cancel.json", "content/words/carbon.json", "content/words/chat.json", "content/words/chrome.json", "content/words/close.json", "content/words/cloud.json", "content/words/code.json", "content/words/confirm.json", "content/words/context.json", "content/words/continue.json", "content/words/conversation.json", "content/words/cookies.json", "content/words/copy.json", "content/words/data.json", "content/words/default.json", "content/words/delete.json", "content/words/disable.json", "content/words/download.json", "content/words/drive.json", "content/words/duration.json", "content/words/edit.json", "content/words/enable.json", "content/words/experimental.json", "content/words/extensions.json", "content/words/fast.json", "content/words/file.json", "content/words/flash.json", "content/words/forward.json", "content/words/gemini.json", "content/words/gemma.json", "content/words/generate.json", "content/words/genie.json", "content/words/google.json", "content/words/grounding.json", "content/words/helium.json", "content/words/history.json", "content/words/image.json", "content/words/incognito.json", "content/words/input.json", "content/words/instructions.json", "content/words/languages.json", "content/words/length.json", "content/words/level.json", "content/words/limit.json", "content/words/link.json", "content/words/lite.json", "content/words/location.json", "content/words/lyria.json", "content/words/memory.json", "content/words/microphone.json", "content/words/model.json", "content/words/nano.json", "content/words/neon.json", "content/words/new.json", "content/words/notifications.json", "content/words/omni.json", "content/words/open.json", "content/words/output.json", "content/words/page.json", "content/words/passwords.json", "content/words/permissions.json", "content/words/preview.json", "content/words/print.json", "content/words/privacy.json", "content/words/pro.json", "content/words/profile.json", "content/words/prompt.json", "content/words/quality.json", "content/words/ratio.json", "content/words/refresh.json", "content/words/reload.json", "content/words/reset.json", "content/words/resolution.json", "content/words/response.json", "content/words/retry.json", "content/words/review.json", "content/words/run.json", "content/words/safety.json", "content/words/save.json", "content/words/search.json", "content/words/security.json", "content/words/select.json", "content/words/send.json", "content/words/settings.json", "content/words/share.json", "content/words/site.json", "content/words/speech.json", "content/words/speed.json", "content/words/stable.json", "content/words/startup.json", "content/words/stop.json", "content/words/style.json", "content/words/switch.json", "content/words/sync.json", "content/words/system.json", "content/words/tab.json", "content/words/task.json", "content/words/temperature.json", "content/words/terminal.json", "content/words/text.json", "content/words/thinking.json", "content/words/token.json", "content/words/tools.json", "content/words/translate.json", "content/words/upload.json", "content/words/veo.json", "content/words/version.json", "content/words/video.json", "content/words/voice.json", "content/words/window.json", "content/words/workspace.json", "content/words/zoom.json", "index.html", "manifest.webmanifest", "new-131.html", "original.html", "phonics.js", "player.js", "progress.js", "styles.css", "sw.js"];
const absolute=p=>new URL(p,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(SHELL.map(p=>new Request(absolute(p),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const current=await caches.open(CACHE);
  for(const k of await caches.keys())if(k.startsWith(PREFIX)&&k!==CACHE){
    const previous=await caches.open(k);
    for(const r of await previous.keys())if(r.url.startsWith(absolute('assets/audio/'))){
      const clip=await previous.match(r);
      if(clip)await current.put(r,clip);
    }
    await caches.delete(k);
  }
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
