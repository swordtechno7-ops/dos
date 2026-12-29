
"use strict";
// Phones close a page that uses too much memory. Pictures are made smaller on
// a phone, and the canvas behind each picture is emptied once the graphics chip
// has its own copy. A crash turns on light mode for the next start.
const signAtlases=new Set(['avShops','avMarket','avLetter','avStops','placeSigns','avPlaces','avSign','avVenues','citySigns','board']);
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
function markRun(on){try{if(on)localStorage.setItem(runKey,Date.now());else localStorage.removeItem(runKey)}catch(e){}}
// The mark is still there only if the page died while someone was driving.
function checkLastRun(){
 let died=false;
 try{const at=Number(localStorage.getItem(runKey));died=at>0&&Date.now()-at<864e5;localStorage.removeItem(runKey)}catch(e){}
 // Where storage is blocked the window name still survives a reload.
 if(window.name==='lean'){window.name='';if(mobile)settings.lean=true}
 if(died&&mobile&&!settings.lean){settings.lean=true;save();return true}
 return false
}
function setupMemory(){
 const restarted=checkLastRun();
 addEventListener('pagehide',()=>markRun(false));
 document.addEventListener('visibilitychange',()=>markRun(!document.hidden&&state==='drive'));
 if(restarted)setTimeout(()=>coinPop('Light mode is on, because the game closed last time.'),1500)
}
// The graphics chip gave up. Start again lighter instead of a frozen picture.
function graphicsLost(){
 if(mobile){settings.lean=true;try{window.name='lean'}catch(e){}}save();markRun(false);
 dialog('loaderror','Redline','Restarting');info('The phone ran out of graphics memory. The game restarts in light mode. Your progress is saved.');
 setTimeout(()=>location.reload(),2500)
}
