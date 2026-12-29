const $=id=>document.getElementById(id),products=['Google','Antigravity','ChatGPT','Codex']
let i=0,k=0,ctx,active,serial=0,release,buffer={}
try{i=Math.max(0,Math.min(19,parseInt(localStorage.techIndex)||0))}catch{}
const delay=ms=>new Promise(done=>setTimeout(done,ms))
function reset(message='点「开始跟读」，或直接点音标'){
 serial++
 if(active){active.onended=null;active.stop();active=null}
 if(release){release();release=null}
 document.querySelectorAll('.lit').forEach(x=>x.classList.remove('lit'))
 $('status').textContent=message
 $('practice').textContent='开始跟读'
}
function buttons(id,labels,cb,cls,sel,prefix){
 $(id).replaceChildren(...labels.map((text,n)=>{let b=document.createElement('button');b.id=prefix+n;b.innerHTML=text;b.onclick=()=>cb(n);b.className=sel===n?cls:'';return b}))
}
const slash=s=>'/'+s+'/'
function steps(p,mode){
 let a=words[i].parts[p]
 return a[mode].map((file,n)=>({p,file,id:mode+n,label:slash(mode==='one'?a.a[n]:a.a.slice(0,n+1).join(''))}))
}
function syll(p){let a=words[i].parts[p];return {p,file:a.join.at(-1),id:'s'+p,label:a.x+'  '+slash(a.a.join(''))}}
function whole(){return {file:'word'+i,id:'whole',label:words[i].w}}
function chunks(p,mode){
 const a=words[i].parts[p]
 if(mode==='one')return steps(p,mode)
 const cut=a.v+(mode==='coda'?1:0)
 if(!cut||cut===a.a.length)return []
 return [[0,cut],[cut,a.a.length]].map(([l,r],n)=>({
  p,file:a.one.slice(l,r).join('-'),id:mode+n,label:slash(a.a.slice(l,r).join(''))
 }))
}
function method(p,mode){
 let seq=chunks(p,mode)
 return seq.length>1?[...seq,syll(p)]:seq
}
function plan(){
 let parts=words[i].parts,list=[]
 parts.forEach((a,p)=>{
 let seen=new Set()
 for(let mode of ['one','rime','coda']){
 let seq=method(p,mode),sig=seq.map(x=>x.file).join('|')
 if(seq.length&&!seen.has(sig)){list.push(...seq);seen.add(sig)}
 }
 if(a.a.length>2)list.push(...steps(p,'join'))
 })
 if(parts.length>1)list.push(...parts.map((_,p)=>syll(p)))
 return [...list,whole(),{wait:true},whole()]
}
function spelling(a,mode,n){
 const cut=a.v+(mode==='coda'?1:0)
 let letters=mode==='one'?a.letters[n]:mode==='join'?a.letters.slice(0,n+1).join(''):(n?a.letters.slice(cut):a.letters.slice(0,cut)).join('')
 if(['Drive','File','space','Voice','Share','Code'].includes(a.x)&&letters.endsWith('e'))letters=letters.slice(0,-1)+'<u>e</u>'
 return letters
}
function select(p){
 k=p
 Array.from($('syllables').children).forEach((el,n)=>el.classList.toggle('focus',p===n))
 const a=words[i].parts[p]
 const note={A:words[i].w==='Account'?'cc 一起读 /k/，所以这里按声音分成 A · ccount。':'',ccount:'cc 在这里合读 /k/。',view:'iew 合起来读 /ju/。这里把 i 和 ew 分开，方便逐音跟读。',Share:'are 合读 /ɛr/，浅色的 e 不单独发音。',Voice:'ce 读 /s/，浅色的 e 不单独发音。'}[a.x]||(['Drive','File','space','Code'].includes(a.x)?'浅色的词尾 e 不单独发音，它和前面的元音字母一起提示读音。':'')
 $('letterNote').textContent=note
 $('part').textContent=a.x+'  ·  绿色块含元音 '+slash(a.a[a.v])+'，点任一块单听'
 for(let [mode,id,btn] of [['one','phones','split'],['rime','rime','listenR'],['coda','coda','listenC'],['join','joins','build']]){
 let seq=mode==='join'?steps(p,mode):chunks(p,mode)
 let selected=mode==='one'?a.v:mode==='rime'?1:mode==='coda'?0:-1
 buttons(id,seq.map((x,n)=>'<b>'+spelling(a,mode,n)+'</b><span>'+x.label+'</span>'),n=>play([seq[n]]),'vowel',selected,mode)
 $(btn).disabled=!seq.length
 if(!seq.length)$(id).textContent=mode==='rime'?'元音起头，无音节首':'元音结尾，无韵尾'
 }
 $('explain').textContent='看元音跟谁放在一起。② 元音和后面的音合读，③ 元音和前面的音合读。'
}
function change(n){
 reset();i=(n+20)%20;let r=words[i],g=Math.floor(i/5)
 try{localStorage.techIndex=i}catch{}
 buttons('products',products,x=>change(5*x),'on',g,'g')
 buttons('names',words.slice(g*5,g*5+5).map(a=>a.w),x=>change(5*g+x),'onword',i%5,'w')
 $('list').value=i;$('number').textContent='第 '+(i+1)+' / 20 词 · '+r.parts.length+' 拍'
 $('word').textContent=r.w
 $('ipa').textContent=slash(r.parts.map((p,j)=>(r.parts.length>1&&j===r.stress?'ˈ':j?'.':'')+p.a.join('')).join(''))
 $('syllables').style.gridTemplateColumns='repeat('+r.parts.length+',minmax(0,1fr))'
 buttons('syllables',r.parts.map((a,j)=>a.x+'<span>'+slash(a.a.join(''))+'</span>'),p=>{select(p);play([syll(p)])},'',-1,'s')
 select(0)
 for(let key of ['py','tip','han','zh','phrase'])$(key).textContent=({py:r.py,tip:r.t,han:r.h,zh:r.m,phrase:r.ex})[key]
 document.querySelectorAll('details').forEach(d=>d.open=false)
 $('next').textContent=i===19?'回到第一词':'下一个'
}
async function audio(file){
 if(!buffer[file]){
 let response=await fetch('voice/'+file+'.wav')
 if(!response.ok)throw Error(file)
 buffer[file]=await ctx.decodeAudioData(await response.arrayBuffer())
 }
 return buffer[file]
}
async function play(list,practice=false){
 reset('准备发音…');const token=serial
 try{
 ctx??=new AudioContext();await ctx.resume()
 if(serial!==token)return
 if(practice)$('practice').textContent='重新跟读'
 do{
 for(let step of list){
 if(token!==serial)return
 if(step.wait){
 for(let left=+$('gap').value;left>0;left--){if(serial!==token)return;$('status').textContent='轮到你读了　'+left+' 秒';await delay(1000)}
 continue
 }
 let clip=await audio(step.file)
 if(token!==serial)return
 if(step.p!=null&&step.p!==k)select(step.p)
 let el=$(step.id);el.classList.add('lit')
 $('status').textContent=({one:'音素拼合',rime:'音节首＋韵基',coda:'前部＋韵尾',join:'连续拼读',s:'合成一拍'}[step.id.replace(/[0-9]+$/,'')]||'示范')+'　'+step.label
 let src=ctx.createBufferSource();src.buffer=clip;src.connect(ctx.destination);active=src
 await new Promise(done=>{release=done;src.onended=done;src.start()})
 if(serial!==token)return
 active=null;release=null;el.classList.remove('lit')
 await delay(step.id.startsWith('s')?230:430)
 }
 }while(practice&&$('loop').checked&&token===serial)
 if(token===serial)reset(practice?'再试一次，或换下一个词':'可以点任意音标重听')
 }catch(e){if(serial===token)reset('音频未能播放，请检查网络后重试')}
}
words.forEach((r,n)=>$('list').add(new Option((n+1)+' · '+r.w,n)))
$('list').onchange=e=>change(+e.target.value)
$('prev').onclick=()=>change(i-1);$('next').onclick=()=>change(i+1)
$('whole').onclick=()=>play([whole()]);$('context').onclick=()=>play([{id:'context',file:'ex'+i,label:words[i].ex}])
$('practice').onclick=()=>play(plan(),true)
$('split').onclick=()=>play(method(k,'one'));$('build').onclick=()=>play(steps(k,'join'))
$('listenR').onclick=()=>play(method(k,'rime'));$('listenC').onclick=()=>play(method(k,'coda'))
$('stop').onclick=()=>reset('已停止');change(i)
