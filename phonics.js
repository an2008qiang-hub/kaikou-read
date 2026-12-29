'use strict';
globalThis.Phonics = (() => {
  function letters(units) {
    return units.flatMap(u => Array.from(u.letters, (char,i) => ({char, silent:u.silent.includes(i)})));
  }
  function block(part,p,mode,i,a,b) {
    const units=part.units.slice(a,b);
    return {p, mode, id:mode+'-'+i, audio:b-a===1 ? units[0].audio : part.blends[a+':'+b],
      ipa:units.map(u=>u.ipa).join(''), letters:letters(units),
      vowel:a<=part.vowelIndex && part.vowelIndex<b};
  }
  function chunks(word,p,mode) {
    const part=word.syllables[p], n=part.units.length;
    const cut=part.vowelIndex+Number(mode==='coda');
    const spans=mode==='one'||mode==='join'
      ? part.units.map((_,i)=>[mode==='one'?i:0,i+1])
      : cut>0 && cut<n ? [[0,cut],[cut,n]] : [];
    return spans.map(([a,b],i)=>block(part,p,mode,i,a,b));
  }
  function syllable(word,p) {
    const part=word.syllables[p];
    return block(part,p,'syllable',p,0,part.units.length);
  }
  function method(word,p,mode) {
    const seq=chunks(word,p,mode);
    if(mode!=='join' && seq.length>1) seq.push(syllable(word,p));
    return seq;
  }
  const whole=w=>({id:'whole',audio:w.audio,ipa:w.ipa});
  function plan(w) {
    const list=[];
    w.syllables.forEach((part,p)=>{
      const seen=new Set();
      for(const mode of ['one','rime','coda']) {
        const seq=method(w,p,mode), signature=seq.map(s=>s.audio).join('|');
        if(seq.length && !seen.has(signature)) list.push(...seq);
        seen.add(signature);
      }
      if(part.units.length>2) list.push(...chunks(w,p,'join'));
    });
    if(w.syllables.length>1) w.syllables.forEach((_,p)=>list.push(syllable(w,p)));
    return [...list,whole(w),{wait:true},whole(w)];
  }
  function library(courses,words,favorites) {
    const result=courses.slice();
    const ids=favorites.filter(id=>words.has(id));
    if(ids.length) result.push({id:'@stars',title:'★ 收藏/难词',words:ids});
    return result;
  }
  return {letters,chunks,syllable,method,whole,plan,library};
})();
