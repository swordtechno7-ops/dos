
"use strict";
// A phone held upright still gets the wide game: the whole page is turned a
// quarter and touches, sizes, media rules and safe areas are turned with it.
const turn={on:false,w:innerWidth,h:innerHeight,rules:null};
const viewW=()=>turn.on?turn.h:innerWidth,viewH=()=>turn.on?turn.w:innerHeight;
const atX=e=>turn.on?e.clientY:e.clientX,atY=e=>turn.on?turn.w-e.clientX:e.clientY;
function rectOf(el){
 const b=el.getBoundingClientRect();
 if(!turn.on)return b;
 return {left:b.top,right:b.bottom,top:turn.w-b.right,bottom:turn.w-b.left,width:b.height,height:b.width}
}
function mediaTrue(text,w,h){
 return text.split(',').some(q=>(q.match(/\([^()]*\)/g)||[]).every(part=>{
  const [name,value='']=part.slice(1,-1).split(':').map(s=>s.trim().toLowerCase()),n=parseFloat(value);
  if(name==='orientation')return (value==='landscape')===(w>h);
  if(name==='max-width')return w<=n;if(name==='min-width')return w>=n;
  if(name==='max-height')return h<=n;if(name==='min-height')return h>=n;
  if(name.endsWith('aspect-ratio')){const [a,b=1]=value.split('/').map(Number),r=w/h;return name.startsWith('max')?r<=a/b:name.startsWith('min')?r>=a/b:r===a/b}
  return matchMedia(part).matches
 }))
}
function mediaRules(){
 if(turn.rules)return turn.rules;
 const all=[],walk=list=>{for(const r of list){if(r.type===4)all.push({media:r.media,text:r.media.mediaText});if(r.cssRules)walk(r.cssRules)}};
 for(const sheet of document.styleSheets)try{walk(sheet.cssRules)}catch(e){}
 return turn.rules=all
}
// Returns true when the layout changed.
function turnPage(){
 const w=innerWidth,h=innerHeight,typing=/^(input|textarea)$/i.test(document.activeElement?.tagName||'');
 const phone=matchMedia('(pointer:coarse)').matches&&min(w,h)<600;
 // The keyboard shrinks the page. It must not flip the game while typing.
 const on=typing?turn.on:phone&&h>w,changed=on!==turn.on||on&&(w!==turn.w||h!==turn.h);
 turn.on=on;turn.w=w;turn.h=h;
 if(!changed)return false;
 const root=document.documentElement;
 root.classList.toggle('turned',on);
 for(const [name,value] of [['--vw',h/100],['--vh',w/100],['--turnW',h],['--turnH',w]])on?root.style.setProperty(name,value+'px'):root.style.removeProperty(name);
 for(const r of mediaRules()){const text=on?mediaTrue(r.text,h,w)?'all':'not all':r.text;if(r.media.mediaText!==text)r.media.mediaText=text}
 return true
}
