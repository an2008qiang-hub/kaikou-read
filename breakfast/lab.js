const positions=words.flatMap((w,j)=>w[1].map((_,k)=>[j,k]))
const vowels=['iy','ih','uw','ey','ow','ae','ax','ah','eh','ao']
const silent=['p','t','k','s','sh','hh','f'],nasals=['m','ng','n'],stops=['p','t','k','b','d','g']
let index=0,syl,segments,current=0,lessonWord
const pose={
// tongue tip x,y, middle y, rear y, lip gap, lip extension, velum opening
m:[136,96,85,89,0,0,1],p:[136,96,85,89,0,0,0],b:[136,96,85,89,0,0,0],
n:[134,59,77,89,17,0,1],t:[134,59,77,89,16,0,0],d:[134,59,77,89,16,0,0],
ng:[133,99,75,58,17,0,1],k:[133,99,75,58,18,0,0],g:[133,99,75,58,17,0,0],
s:[134,66,73,82,9,0,0],sh:[150,60,76,84,13,6,0],f:[134,98,84,87,6,-7,0],
l:[134,59,81,75,18,0,0],r:[152,68,75,74,14,4,0],hh:[134,103,97,94,24,0,0],
iy:[133,92,61,78,11,0,0],ih:[133,96,69,81,15,0,0],ae:[133,110,96,99,31,0,0],
eh:[133,104,83,92,24,0,0],ah:[133,108,96,92,26,0,0],ax:[133,100,85,87,18,0,0],
ao:[133,106,94,81,22,7,0],uw:[133,96,77,68,9,10,0],ey:[134,99,77,85,22,0,0],ow:[134,103,88,79,19,6,0]}
const mix=(a,b,q)=>a.map((v,i)=>v+(b[i]-v)*q)
function shape(p,q){
 if(p==='ey'||p==='ow')return mix(pose[p],pose[p==='ey'?'ih':'uw'],q)
 return pose[p]
}
function paint(p,arr,released=false,active=true){
 const [x,y,mid,back,gap,out,nose]=arr
 const line=(id,v)=>$(id).setAttribute('d',v)
 line('velum','M199 57 Q215 58 235 '+(61+25*nose)+' l'+(-20*nose)+' '+(7*nose))
 if(nose>.1)line('velum','M199 57 Q210 57 '+(235-20*nose)+' '+(61+24*nose))
 line('tongue','M208 156 Q208 128 170 126 Q137 124 '+x+' '+y+' Q'+(x+3)+' '+(y-6)+' 163 '+mid+' Q186 '+(back-5)+' 203 '+back+' Q221 '+(back+14)+' 211 135 L213 156Z')
 line('lip','M113 73 L'+(104-out)+' 77 M'+(104-out)+' '+(77+gap)+' L116 '+(80+gap))
 line('lower','M115 '+(81+gap)+' Q126 142 178 134')
 let path='M222 162 L222 117'
 if(nasals.includes(p))path='M222 162 Q231 95 231 66 Q180 19 106 52 L68 52'
 else if(stops.includes(p)&&!released)path+=['b','p'].includes(p)?' Q205 57 117 74':p==='k'||p==='g'?' L222 81':' Q212 65 150 62'
 else path+=' Q231 '+Math.max(65,back-20)+' 191 '+(back-10)+' Q161 '+Math.max(55,mid-15)+' 137 '+(p==='l'?78:65)+' L110 '+(77+gap/2)+' L65 '+(77+gap/2)
 line('air',path)
 $('cords').setAttribute('class',active&&!silent.includes(p)?'buzz':'')
 $('air').style.animationPlayState=active?'running':'paused'
}
function selectSound(n){
 current=n
 const p=segments[n][0],a=catalog[p],v=vowels.includes(p)
 Array.from($('phones').children).forEach((b,k)=>b.classList.toggle('chosen',n===k))
 $('kind').textContent='/'+a[0]+'/ · '+a[1]
 $('action').textContent=a[2]
 $('state').textContent=(nasals.includes(p)?'鼻腔出气':stops.includes(p)?'短暂挡气':p==='l'?'舌侧出气':'口腔出气')+'　·　'+(silent.includes(p)?'声带不振动':'声带振动')
}
function hold(n){selectSound(n);let p=segments[n][0];paint(p,pose[p],false,false)}
function cancelLab(){stop();if(segments)hold(current)}
function showLab(j,k){
 stop();index=positions.findIndex(a=>a[0]===j&&a[1]===k)
 lessonWord=j;syl=words[j][1][k];segments=timing[syl]
 $('heading').textContent=syl+'  /'+words[j][2][k]+'/'
 $('place').textContent=words[j][0]+' · 第 '+(k+1)+' 拍'
 $('how').textContent=guide[syl]
 const nucleus=segments.findIndex(([p])=>vowels.includes(p))
 $('phones').replaceChildren(...segments.map(([p],n)=>{
 let b=document.createElement('button');b.innerHTML='/'+catalog[p][0]+'/<small>'+(n<nucleus?'起音':n===nucleus?'音节核':'收音')+'</small>'
 b.onclick=()=>playLab('one',n);return b
 }))
 $('previous').disabled=index===0;$('forward').disabled=index===positions.length-1
 hold(0);if(!$('lab').open)$('lab').showModal()
 $('lab').scrollTop=0;playLab('steps')
}
function frameAt(n,q,solo){
 let p=segments[n][0],arr=shape(p,q)
 let release=stops.includes(p)&&q>.68
 if(solo&&q<.25)arr=mix(pose.ax,arr,q*4)
 if(solo&&release)arr=mix(arr,pose.ax,(q-.68)/.32)
 if(!solo&&n+1<segments.length&&q>.63)arr=mix(arr,pose[segments[n+1][0]],(q-.63)/.37)
 paint(p,arr,release)
}
async function playLab(mode,n=0){
 stop();const token=run,seq=segments,key=syl
 let tasks=mode==='one'?[n]:mode==='steps'?[...seq.map((_,k)=>k),-1]:mode==='word'?[-2]:[-1]
 try{
 ctx??=new AudioContext();await ctx.resume()
 for(let ix of tasks){
 if(run!==token)return
 let file=ix===-2?'w'+lessonWord:ix===-1?key:'lab/'+seq[ix][0]
 let clip=cache[file]??=await ctx.decodeAudioData(await(await fetch(file+'.wav')).arrayBuffer())
 if(run!==token)return
 if(ix>=0)selectSound(ix)
 if(ix===-2){hold(current);$('state').textContent='完整单词 · '+words[lessonWord][0]}
 const src=ctx.createBufferSource();src.buffer=clip;src.connect(ctx.destination);playing=src
 const begin=ctx.currentTime+.03
 const total=ix>=0?Math.max(1.05,clip.duration+.3):clip.duration
 src.start(begin+(ix>=0?.23:0))
 await new Promise(done=>{
 function update(){
 if(run!==token)return done()
 const t=Math.max(0,ctx.currentTime-begin)
 if(t>=total){if(ix!==-2)hold(ix>=0?ix:seq.length-1);return done()}
 if(ix>=0)frameAt(ix,t/total,true)
 if(ix===-1){
 let k=seq.findIndex(a=>a[1]>t);if(k<0)k=seq.length-1
 if(current!==k)selectSound(k)
 let from=k?seq[k-1][1]:0
 frameAt(k,Math.min(1,(t-from)/(seq[k][1]-from)),false)
 }
 requestAnimationFrame(update)
 }
 update()
 })
 if(run!==token)return
 playing=null
 if(ix>=0)await new Promise(done=>setTimeout(done,160))
 }
 if(run===token&&mode==='word')hold(current)
 }catch(e){if(token===run)$('state').textContent='音频加载失败，请点按钮重试'}
}
$('lab').onclose=()=>stop()
$('previous').onclick=()=>showLab(...positions[index-1]);$('forward').onclick=()=>showLab(...positions[index+1])
$('step').onclick=()=>playLab('steps');$('connect').onclick=()=>playLab('join');$('sayword').onclick=()=>playLab('word');$('halt').onclick=cancelLab
