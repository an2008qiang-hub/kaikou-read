'use strict';
globalThis.createPlayer=function({index,bundle,status,highlight,loop,gap,practiceState}){
  let ctx, cancel, job, token=0, paused=false;
  const buffers=new Map();
  const blocked='声音已暂停，点「继续」恢复';
  function interrupt(){
    token++;
    const end=cancel;
    cancel=null;
    if(end) end();
    highlight(null);
  }
  function stop(message='已停止'){
    job=null; paused=false; interrupt();practiceState('start');status(message);
  }
  function pause(){
    if(!job || paused)return;
    paused=true;interrupt();practiceState('resume');status(blocked);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) pause();
    else if(paused) status(blocked);
  });
  window.addEventListener('pagehide',pause);
  async function unlock(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return false;
    if(!ctx||ctx.state==='closed'){
      try{ctx=new AC()}catch{return false}
      ctx.onstatechange=()=>{if(['suspended','interrupted'].includes(ctx.state))pause()};
    }
    if(ctx.state!=='running'){
      await Promise.race([ctx.resume(),new Promise(resolve=>setTimeout(resolve,1400))]);
    }
    if(ctx.state!=='running')throw Error(blocked);
    return true;
  }
  async function bytes(key){
    const entry=index.get(key);
    if(!entry)throw Error('音频索引缺失：'+key);
    const path='assets/'+entry.file;
    if(bundle){
      if(!bundle[path])throw Error('离线包缺少音频：'+key);
      return Uint8Array.from(atob(bundle[path]),c=>c.charCodeAt(0)).buffer;
    }
    let r;
    try{r=await fetch(new URL('./'+path,document.baseURI))}
    catch{throw Error(navigator.onLine?'网络连接失败，请重试':'已离线，本课音频未下载')}
    if(r.status===404)throw Error('缺少录音：'+key);
    if(!r.ok)throw Error(r.status===503?'离线缓存中没有这段录音':'录音请求失败：'+r.status);
    try{return await r.arrayBuffer()}catch{throw Error('录音下载中断，请检查网络')}
  }
  function playback(source,html){
    return new Promise((resolve,reject)=>{
      let done=false;
      function finish(error){
        if(done)return;
        done=true;cancel=null;source.onended=source.onerror=null;
        if(html){source.pause();URL.revokeObjectURL(source.src)}
        else {try{source.stop()}catch{} source.disconnect()}
        if(error)reject(error);else resolve();
      }
      cancel=()=>finish();
      source.onended=()=>finish();
      source.onerror=()=>finish(Error('音频解码失败，请检查录音格式'));
      try{
        if(html)source.play().catch(e=>finish(Error(e.name==='NotAllowedError'?blocked:'音频解码失败，备用播放也不可用')));
        else source.start();
      }catch{finish(Error('无法启动声音，请重新点击'))}
    });
  }
  async function clip(step,id,web){
    let buf=buffers.get(step.audio),raw;
    if(!buf||!web){
      raw=await bytes(step.audio);
      if(id!==token)return;
      if(web)try{
        buf=await ctx.decodeAudioData(raw.slice(0));
        if(buffers.size>=100)buffers.delete(buffers.keys().next().value);
        buffers.set(step.audio,buf);
      }catch{buf=null}
    }
    if(id!==token)return;
    highlight(step);
    if(buf&&web){
      const source=ctx.createBufferSource();
      source.buffer=buf;source.connect(ctx.destination);
      return playback(source,false);
    }
    const url=URL.createObjectURL(new Blob([raw],{type:'audio/wav'}));
    return playback(new Audio(url),true);
  }
  function delay(ms){
    return new Promise(resolve=>{
      const timer=setTimeout(()=>{cancel=null;resolve()},ms);
      cancel=()=>{clearTimeout(timer);resolve()};
    });
  }
  async function run(){
    const id=token;
    paused=false;
    practiceState(job.auto?'restart':'start');
    status('准备发音…');
    try{
      const web=await unlock().catch(()=>{throw Error(blocked)});
      while(id===token && job){
        const step=job.steps[job.i];
        if(step.wait){
          for(let n=gap();n>0;n--){
            status('轮到你读了 · '+n+' 秒');await delay(1000);
            if(id!==token)return;
          }
        }else{
          await clip(step,id,web);
          if(id!==token)return;
          highlight(null);
          await delay(step.mode==='syllable'?230:430);
          if(id!==token)return;
        }
        if(++job.i===job.steps.length){
          if(job.auto&&loop())job.i=0;
          else stop(job.auto?'跟读完成，再试一次吧':'点任意字母块重听');
        }
      }
    }catch(e){
      if(id!==token)return;
      if(e.message===blocked||e.name==='NotAllowedError')pause();
      else stop(e.message||'播放失败，请重试');
    }
  }
  return {stop,play(steps,auto=false){
    interrupt();job={steps,auto,i:0};return run();
  },resume(){if(!paused)return false;run();return true}};
};
