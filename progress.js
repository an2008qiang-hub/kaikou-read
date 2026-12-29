'use strict';
globalThis.Progress=(()=>{
  const key='kaikou.v9';
  const fresh=()=>({version:1,course:'',lastWord:'',favorites:[],attempts:{},level:1,gap:4});
  function parse(x){
    const id=s=>typeof s==='string' && /^en-us\.[a-z0-9-]+$/.test(s);
    if(!x || x.version!==1 || ![1,2,3].includes(x.level) || ![2,4,6].includes(x.gap)
       || typeof x.course!=='string' || (x.lastWord!==''&&!id(x.lastWord))
       || !Array.isArray(x.favorites) || !x.favorites.every(id)
       || !x.attempts || typeof x.attempts!=='object'||Array.isArray(x.attempts)
       || !Object.entries(x.attempts).every(([k,v])=>id(k)&&Number.isSafeInteger(v)&&v>=0))
      throw Error('进度文件格式不正确');
    return {version:1,course:x.course,lastWord:x.lastWord,level:x.level,gap:x.gap,
      favorites:[...new Set(x.favorites)],attempts:{...x.attempts}};
  }
  function request(run){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('storage timeout')),1800);
      const done=v=>{clearTimeout(timer);resolve(v)};
      const fail=()=>{clearTimeout(timer);reject(Error('storage unavailable'))};
      run(done,fail);
    });
  }
  async function open(report){
    let db, local, state, queue=Promise.resolve();
    try{local=localStorage;state=parse(JSON.parse(local.getItem(key)))}catch{}
    try{
      db=await request((ok,fail)=>{
        const r=indexedDB.open(key,1);
        r.onupgradeneeded=()=>r.result.createObjectStore('progress');
        r.onsuccess=()=>ok(r.result);r.onerror=r.onblocked=fail;
      });
      const saved=await request((ok,fail)=>{
        const r=db.transaction('progress').objectStore('progress').get('state');
        r.onsuccess=()=>ok(r.result);r.onerror=fail;
      });
      if(saved) state=parse(saved);
    }catch{db=null}
    function save(data){
      const snapshot=JSON.stringify(data);
      queue=queue.then(async()=>{
        if(db) try{
          await request((ok,fail)=>{
            const tx=db.transaction('progress','readwrite');
            tx.oncomplete=()=>ok();tx.onabort=tx.onerror=fail;
            tx.objectStore('progress').put(JSON.parse(snapshot),'state');
          });
          report('学习记录保存在此设备 · IndexedDB');return;
        }catch{db=null}
        try{local.setItem(key,snapshot);report('学习记录保存在此浏览器')}
        catch{report('当前环境仅临时保存，请在离开前导出进度。')}
      });
      return queue;
    }
    return {state:state||fresh(),save,legacy:()=>{try{return Number(local.techIndex)||0}catch{return 0}}};
  }
  return {parse,open};
})();
