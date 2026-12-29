
"use strict";
// Phones close a page that uses too much memory. Pictures are made smaller on
// a phone, and the canvas behind each picture is emptied once the graphics chip
// has its own copy. A crash turns on light mode for the next start.
const signAtlases=new Set(['avShops','avMarket','avLetter','avStops','avNumbers','placeSigns','avPlaces','avSign','avVenues','citySigns','board']);
function phoneScale(name,w,h,compact){
 const side=max(w,h);
 if(!compact||side<1024||name==='avLED')return 1;
 if(signAtlases.has(name))return side<1500&&!settings.lean?1:settings.lean?.5:.7;
 return settings.lean&&side<2048?.7:.5
}
function shrinkImage(img,k){
 const w=img.width,h=img.height,c=canvasOf(max(4,Math.round(w*k/4)*4),max(4,Math.round(h*k/4)*4)),x=c.getContext('2d');
 x.imageSmoothingQuality='high';x.drawImage(img,0,0,c.width,c.height);return c
}
// Halve a four-channel data map by averaging.
function halveBytes(a,w,h){
 const W2=w>>1,H2=h>>1,out=new Uint8Array(W2*H2*4);
 for(let y=0,o=0;y<H2;y++)for(let x=0;x<W2;x++)for(let i=(y*2*w+x*2)*4,j=0;j<4;j++,o++,i++)out[o]=(a[i]+a[i+4]+a[i+w*4]+a[i+w*4+4])>>2;
 return out
}
const canvasUsers=new Map();
function releaseAfterUpload(t){
 const c=t.image;if(!c)return t;
 canvasUsers.set(c,(canvasUsers.get(c)||0)+1);
 t.onUpdate=()=>{
  t.onUpdate=null;const n=canvasUsers.get(c)-1;canvasUsers.set(c,n);
  if(n>0)return;canvasUsers.delete(c);
  if(c.getContext)c.width=c.height=0;else if(c.data)c.data=null
 };
 return t
}
const runKey='redline.running';
let runStart=0,lastError='';
function noteError(e){lastError=String(e?.message||e).slice(0,140)}
// While driving, a short note is kept so that a crash can be explained later.
function runNote(){
 const p=summit?.pool,m=race?.you?.ground;
 return {at:Date.now(),s:Math.round((Date.now()-runStart)/1000),ride:settings.ride,light:!!settings.lean,q:summit?.quality??-1,
  mb:p?Math.round([...p.meshes.values()].reduce((a,q)=>a+q.points.size*32+q.corners.size*4,0)/1e6):0,tex:summit?.gpu.info.memory.textures??0,geo:summit?.gpu.info.memory.geometries??0,
  pos:m?Math.round(m.x)+'/'+Math.round(m.z):'',stars:race?.police?.stars||0,late:Math.round(performance.now()-lastRefresh),err:lastError}
}
function markRun(on){
 if(on&&!runStart)runStart=Date.now();if(!on)runStart=0;
 try{if(on)localStorage.setItem(runKey,JSON.stringify(runNote()));else localStorage.removeItem(runKey)}catch(e){}
}
// The note is still there only if the page died while someone was driving.
function checkLastRun(){
 let died=null;
 try{died=JSON.parse(localStorage.getItem(runKey));localStorage.removeItem(runKey)}catch(e){}
 // Where storage is blocked the window name still survives a reload.
 if(window.name==='lean'){window.name='';if(mobile)settings.lean=true}
 if(!died?.at||Date.now()-died.at>864e5)return false;
 settings.crash=died;if(mobile)settings.lean=true;save();return true
}
function crashText(c){return 'V22.2 '+c.ride+' '+c.s+'s q'+c.q+(c.light?' light':'')+' '+c.mb+'MB t'+c.tex+' g'+c.geo+' ★'+c.stars+' '+c.pos+' late '+c.late+(c.err?' '+c.err:'')}
function crashPanel(){
 dialog('crash','Redline','Last crash');info('The game closed while you were driving. Send a screenshot of this line:');info(crashText(settings.crash));
 action('OK',()=>{settings.crash=null;save();donePanel()},'',true)
}
function setupMemory(){
 const restarted=checkLastRun();
 addEventListener('error',e=>noteError(e.message));addEventListener('unhandledrejection',e=>noteError(e.reason));
 addEventListener('pagehide',()=>markRun(false));
 document.addEventListener('visibilitychange',()=>markRun(!document.hidden&&state==='drive'));
 setInterval(()=>{if(state==='drive'&&!document.hidden&&!loading)markRun(true)},2000);
 if(restarted)setTimeout(()=>{if(state==='home'&&!panel)crashPanel()},600)
}
// Restart with the simple renderer when the full one keeps failing.
function restartSimple(){save();markRun(false);try{window.name='simple'}catch(e){}location.reload()}
function simpleStart(){if(window.name!=='simple')return false;window.name='';return true}
// The graphics chip gave up. Start again lighter instead of a frozen picture.
// Graphics that stopped before the first drive cost nothing, so load once more
// at full quality. The name stays until a drive has begun, so it cannot loop.
const graphicsGone=()=>!!summit&&world.getContext('webgl2')?.isContextLost()===true;
function loadAgain(drive){
 if(window.name||summit?.tick)return false;
 save();markRun(false);$('loading').hidden=false;window.name=drive?'again':'retry';
 if(window.name)location.reload();return !!window.name
}
let restarting=false;
function graphicsLost(){
 if(restarting)return;restarting=true;
 if(loadAgain(false))return;
 if(mobile){settings.lean=true;try{window.name='lean'}catch(e){}}save();markRun(false);
 dialog('loaderror','Redline','Restarting');info('The phone ran out of graphics memory. The game restarts in light mode. Your progress is saved.');
 setTimeout(()=>location.reload(),2500)
}
