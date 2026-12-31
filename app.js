'use strict';
(async()=>{
  const $=id=>document.getElementById(id), P=Phonics;
  const bundle=window.KAIKOU_BUNDLE;
  const json=async path=>{
    if(bundle)return bundle[path];
    if(window.LESSON_DATA)return window.LESSON_DATA[path];
    const response=await fetch(new URL('./'+path,document.baseURI));
    if(!response.ok)throw Error('缺少课程文件 '+path);
    return response.json();
  };
  const [catalog,entries,store]=await Promise.all([json('content/catalog.json'),json('assets/audio-index.json'),
    Progress.open(msg=>$('storage').textContent=msg)]);
  const courses=await Promise.all(catalog.courses.map(id=>json('content/courses/'+id+'.json')));
  const ids=[...new Set(courses.flatMap(c=>c.words))];
  const words=new Map(await Promise.all(ids.map(async id=>[id,await json('content/words/'+id.split('.')[1]+'.json')])));
  const index=new Map(entries.map(e=>[e.id,e]));
  let state=store.state, course,w,revealed=false,worker,requestId=0;
  const library=()=>P.library(courses,words,state.favorites);
  const save=()=>store.save(state);
  const labels={join:'连续拼读',syllable:'分音节读',whole:'完整朗读'};
  const meanings=['谷歌账号','智能体模式','打开浏览器','新对话','Codex 云端','编写代码','下载文件','谷歌云端硬盘','打开文件','管理记忆','选择模型','代码审查','运行测试','搜索云端硬盘','分享对话','新任务','打开终端','上传文件','语音模式','打开工作区'];
  const translations=new Map('Google Account|Agent mode|Open browser|New chat|Codex Cloud|Write code|Download file|Google Drive|Open file|Manage memory|Select model|Code review|Run tests|Search Drive|Share chat|New task|Open terminal|Upload files|Voice mode|Open workspace'.split('|').map((key,i)=>[key,meanings[i]]));
  for(const [en,zh] of Object.entries({
  "New Tab": "新标签页",
  "New Window": "新窗口",
  "Open Link in New Tab": "在新标签页中打开链接",
  "Close Tab": "关闭标签页",
  "Address Bar": "地址栏",
  "Reload Page": "重新加载页面",
  "New Incognito Window": "新建无痕窗口",
  "Bookmark This Tab": "为此标签页添加书签",
  "Manage Extensions": "管理扩展程序",
  "Save As": "另存为",
  "Translate to English": "翻译成英语",
  "Privacy and Security": "隐私和安全",
  "Site Settings": "网站设置",
  "Default Browser": "默认浏览器",
  "On Startup": "启动时",
  "Delete Browsing Data": "删除浏览数据",
  "Third-party Cookies": "第三方Cookie",
  "Google Password Manager": "谷歌密码管理器",
  "Allow Access": "允许访问",
  "Ask Before Accessing": "访问前询问",
  "Reset Permissions": "重置权限",
  "Use Your Microphone": "使用麦克风",
  "Save Changes": "保存更改",
  "Google Gemini": "谷歌Gemini",
  "Gemini Omni": "多模态生成模型",
  "Gemini Audio": "音频模型",
  "Nano Banana": "图像生成与编辑模型",
  "Gemini Helium": "模型名",
  "Gemini Neon": "模型名",
  "Gemini Carbon": "模型名",
  "Select Model": "选择模型",
  "Switch Model": "切换模型",
  "Flash-Lite": "轻量快速版",
  "Model Version": "模型版本",
  "Preview Model": "预览版模型",
  "New Chat": "新对话",
  "Enter a Prompt": "输入提示词",
  "Attach Files": "添加附件",
  "Copy Response": "复制回复",
  "Stop Generating": "停止生成",
  "Try Again": "再试一次",
  "Run Settings": "运行设置",
  "System Instructions": "系统指令",
  "Thinking Level": "思考级别",
  "Thinking Budget": "思考预算",
  "Advanced Settings": "高级设置",
  "Safety Settings": "安全设置",
  "Output Length": "输出长度",
  "Token Limit": "词元上限",
  "Grounding with Google Search": "用谷歌搜索结果为回答提供依据",
  "Generate Images": "生成图片",
  "Text to Video": "文本生成视频",
  "Image to Video": "图片生成视频",
  "Text to Speech": "文本转语音",
  "Aspect Ratio": "宽高比",
  "Video Quality": "视频质量"
}
))translations.set(en,zh);
  function el(tag,text,cls){
    const node=document.createElement(tag);
    if(text!=null)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  }
  function button(text,fn,id){
    const b=el('button',text);b.onclick=fn;
    if(id)b.id=id;
    return b;
  }
  const status=msg=>$('status').textContent=msg;
  const player=createPlayer({bundle,index,status,loop:()=>$('loop').checked,
    practiceState:s=>$('practice').textContent=({start:'▶ 连续播放',resume:'▶ 继续',restart:'重新播放'})[s],
    highlight:step=>{
      document.querySelectorAll('.lit').forEach(node=>node.classList.remove('lit'));
      if(!step)return;
      
      $(step.id)?.classList.add('lit');
      const name=labels[step.mode||step.id]||'示范';
      status(name+'  '+(step.ipa&&(!blind())?'/'+step.ipa+'/':step.text||w.word));
    }});
  function blind(){return state.level===3&&!revealed}
  function tile(step,fn){
    const b=fn?button('',fn,step.id):el('div',null,'phone');
    for(const {char,silent} of step.letters)b.append(silent?el('span',char,'silent'):char);
    b.append(el('span','/'+step.ipa+'/','sound'));
    if(step.vowel&&['one','rime','coda'].includes(step.mode))b.classList.add('vowel');
    return b;
  }
  function renderStudy(){
    $('phones').replaceChildren(...w.syllables.flatMap((_,i)=>P.chunks(w,i,'one').map(step=>tile(step))));
    $('parts').hidden=w.syllables.length===1;
    $('note').textContent=w.syllables.flatMap(part=>[part.note,...part.units.map(u=>u.note)]).filter(Boolean).join(' ');
    const plan=P.plan(w);
    $('practice').hidden=plan.length===1;
    $('methods').replaceChildren();
    if(plan.length===1)return;
    const row=el('section',null,'method join'), group=el('div',null,'blocks');
    const multi=w.syllables.length>1;
    if(multi){
      group.textContent=w.syllables.map(part=>part.units.map(u=>u.letters).join('')).join(' · ')+' → '+w.word;
    }else{
      for(const step of plan.slice(0,-1))group.append(tile(step,()=>player.play([step])),el('span','→'));
      group.append(el('strong',w.word));
    }
    row.append(el('h2',multi?'音节连读':'连续拼读'),group);
    $('methods').append(row);
  }
  function hints(){
    const full=state.level===1||revealed;
    $('ipa').hidden=$('study').hidden=blind();
    $('tips').hidden=!full;
    $('hints').hidden=blind();
    for(const line of $('hints').children)line.hidden=!full&&!line.classList.contains('meaning');
    document.querySelectorAll('#examples small').forEach(node=>node.hidden=blind());
    $('reveal').hidden=state.level===1;
    $('reveal').textContent=revealed?'收起辅助':blind()?'查看读音和中文辅助':'查看拼音和谐音';
  }
  function counter(){
    $('position').textContent=(course.words.indexOf(w.id)+1)+' / '+course.words.length+'  ·  '+w.syllables.length+' 音节';
  }
  function show(c,id){
    player.stop('');
    course=c;w=words.get(id);revealed=false;
    state.course=c.id;state.lastWord=id;
    $('level').value=state.level;
    $('tabs').replaceChildren(...library().map(item=>{
      const b=button(item.title,()=>show(item,item.words[0]));
      b.setAttribute('aria-pressed',item.id===c.id);
      return b;
    }));
    const catalog=library();
    $('courses').replaceChildren(...catalog.map((item,i)=>new Option((i+1)+' · '+item.title+' ('+item.words.length+')',item.id)));
    $('courses').value=c.id;
    $('courses').onchange=()=>{
      const selected=catalog.find(item=>item.id===$('courses').value);
      show(selected,selected.words[0]);
    };
    const active=$('tabs').querySelector('[aria-pressed=true]');
    if(active)$('tabs').scrollLeft=active.offsetLeft-$('tabs').offsetLeft-12;
    $('names').replaceChildren(...c.words.map(key=>{
      const b=button(words.get(key).word,()=>show(c,key));
      b.setAttribute('aria-pressed',key===id);
      return b;
    }));
    const selected=$('names').querySelector('[aria-pressed=true]');
    $('names').scrollLeft=selected.offsetLeft-$('names').offsetLeft-12;
    $('list').replaceChildren(...c.words.map((k,i)=>new Option((i+1)+' · '+words.get(k).word,k)));
    $('list').value=id;counter();
    const starred=state.favorites.includes(id);
    $('star').textContent=starred?'★':'☆';$('star').setAttribute('aria-pressed',starred);
    $('star').setAttribute('aria-label',starred?'取消收藏':'收藏为难词');
    $('word').textContent=w.word;
    $('word').classList.toggle('long',w.word.length>=10);$('ipa').textContent='/'+w.ipa+'/';
    $('syllables').replaceChildren(...w.syllables.map((_,i)=>{
      const step=P.syllable(w,i);
      return tile(step,()=>{player.play([step])});
    }));
    renderStudy();
    $('hints').replaceChildren(el('h2','中文辅助'));
    for(const [label,value] of [['拼音辅助',w.hints.pinyin],['汉字谐音',w.hints.homophone],['中文意思',w.hints.meaning]]){
      const line=el('div',null,label==='中文意思'?'meaning':'');line.append(el('small',label),el('span',value));$('hints').append(line);
    }
    $('hints').append(el('small','拼音和谐音只提示近似音，请按英文拍数读。'));
    $('exampleHeading').hidden=!w.examples.length;
    $('examples').replaceChildren(...w.examples.map((ex,i)=>{
      const row=el('div',null,'row'),step={...ex,id:'example-'+i};
      const phrase=el('span',ex.text);phrase.append(el('small',translations.get(ex.text)||''));row.append(phrase,button('听短语',()=>player.play([step]),step.id));
      return row;
    }));
    $('tip').textContent=w.hints.note;$('tips').open=false;
    hints();save();availability(false);
  }
  $('showPhrases').onclick=()=>{
    player.stop('');
    const phrases=new Map(course.words.flatMap(id=>words.get(id).examples.map(ex=>[ex.audio,ex])));
    $('phraseTitle').textContent=course.title+' · '+phrases.size+' 条';
    $('phraseList').replaceChildren(...Array.from(phrases.values(),(ex,i)=>{
      const b=button('',()=>player.play([{...ex,id:b.id}]),'listen-'+i);
      b.append(el('span',ex.text),el('small',translations.get(ex.text)) ,el('span','▶'));
      b.querySelector('small').hidden=blind();
      return b;
    }));
    if(!phrases.size)$('phraseList').textContent='收藏的词还没有组合词。';
    $('phrases').showModal();
  };
  $('closePhrases').onclick=()=>$('phrases').close();
  $('phrases').onclose=()=>player.stop('');
  function restore(){
    const requested=new URLSearchParams(location.search).get('lesson')||(location.pathname.endsWith('/new-131.html')?'google-ai':'');
    const target=courses.find(x=>x.id===requested);
    if(target){history.replaceState(null,'',location.pathname);return show(target,target.words[0])}
    const id=state.lastWord||ids[store.legacy()]||ids[0];
    const all=library();
    const c=all.find(c=>c.id===state.course&&c.words.includes(id))||all.find(c=>c.words.includes(id))||all[0];
    show(c,c.words.includes(id)?id:c.words[0]);
  }
  $('list').onchange=e=>show(course,e.target.value);
  for(const [key,delta] of [['prev',-1],['next',1]])$(key).onclick=()=>{
    const a=course.words;
    show(course,a[(a.indexOf(w.id)+a.length+delta)%a.length]);
    window.scrollTo(0,0);
  };
  $('star').onclick=()=>{
    state.favorites=state.favorites.includes(w.id)?state.favorites.filter(id=>id!==w.id):[...state.favorites,w.id];
    restore();
  };
  $('whole').onclick=()=>player.play([P.whole(w)]);
  $('stop').onclick=()=>player.stop();
  $('practice').onclick=()=>{
    if(player.resume())return;
    player.play(P.plan(w),true);
  };
  $('level').onchange=e=>{state.level=+e.target.value;revealed=false;player.stop('已切换辅助显示');hints();save()};
  $('reveal').onclick=()=>{revealed=!revealed;hints()};
  $('export').onclick=()=>{
    const link=el('a');link.download='kaikou-progress.json';
    link.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  $('import').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      if(file.size>2000000)throw Error();
      const data=Progress.parse(JSON.parse(await file.text()));
      state=data;restore();$('result').textContent='已导入学习进度';
    }catch{$('result').textContent='导入失败，请选择有效的开口读进度 JSON。'}
    e.target.value='';
  };
  function paths(){
    const clips=new Set();
    for(const id of course.words){
      const item=words.get(id);
      clips.add(item.audio);item.examples.forEach(ex=>clips.add(ex.audio));
      P.plan(item).forEach(step=>clips.add(step.audio));
      if(item.syllables.length>1)item.syllables.forEach((_,i)=>clips.add(P.syllable(item,i).audio));
    }
    return [...clips].map(key=>'assets/'+index.get(key).file);
  }
  function availability(download){
    const badge=$('badge'),btn=$('download'),info=$('downloadInfo');
    badge.textContent=bundle?'单文件 · 可离线':navigator.onLine?'在线':'离线';
    if(!worker)return;
    const req=++requestId, list=paths(),channel=new MessageChannel();
    btn.disabled=download;info.textContent=download?'准备下载…':'检查本课缓存…';
    const timer=setTimeout(()=>finish('下载超时，请重试'),90000);
    function finish(msg){
      clearTimeout(timer);channel.port1.close();
      if(req===requestId){btn.disabled=false;info.textContent=msg}
    }
    channel.port1.onmessage=({data})=>{
      if(req!==requestId||data.error)return finish('下载未完成，请检查网络和存储空间。');
      if(data.done){
        const ready=data.count===list.length;
        finish(course.title+' · '+data.count+' / '+list.length+' 段已保存');
        btn.textContent=ready?'重新检查本课':'下载本课音频';
        if(ready)badge.textContent='本课可离线';
      }else info.textContent='正在下载 '+data.count+' / '+list.length;
    };
    try{worker.postMessage({paths:list,download},[channel.port2])}
    catch{finish('当前环境无法缓存课程');$('offline').hidden=true}
  }
  async function enableOffline(){
    if(bundle||window.self!==window.top||!window.isSecureContext||
      /(^|\.)chatgpt\.site$/i.test(location.hostname)||/; wv\)|ChatGPT\//i.test(navigator.userAgent)||
      (window.webkit?.messageHandlers && !navigator.standalone && !/Safari\//.test(navigator.userAgent))||
      !('serviceWorker' in navigator)||
      !('caches' in window)||!window.MessageChannel)return;
    await caches.keys();
    await navigator.serviceWorker.register(new URL('./sw.js',document.baseURI),{scope:'./'});
    worker=(await navigator.serviceWorker.ready).active;
    if(!worker)return;
    $('offline').hidden=false;$('download').onclick=()=>availability(true);availability(false);
  }
  $('newLesson').onclick=()=>{const item=courses.find(c=>c.id==='google-ai');show(item,item.words[0])};
  $('newLesson').textContent='新词 · Gemini / Veo  →    '+courses.length+' 课 · '+words.size+' 词';
  $('app').hidden=false;$('loading').hidden=true;restore();
  for(const event of ['online','offline'])window.addEventListener(event,()=>availability(false));
  enableOffline().catch(()=>{$('offline').hidden=true});
})().catch(e=>{
  document.getElementById('loading').hidden=false;
  document.getElementById('loading').textContent='无法载入课程，请检查网络或离线包。'+e.message;
});
