
"use strict";
// Mapped statues, busts, murals and small fountains. Their places are real;
// their looks are simplified.
const artCells=(()=>{const m=new Map();for(const a of VakeArt){const k=floor(a[1]/CITY_TILE)*4096+floor(a[2]/CITY_TILE);if(!m.has(k))m.set(k,[]);m.get(k).push(a)}return m})();
const artOpen=a=>laneAt(a[1],a[2])>.9&&!venueNear(a[1],a[2]);
function artSolids(add){
 for(const a of VakeArt){
  if(a[0]===3||!artOpen(a))continue;
  const w=[.75,.6,.36,0,1.5][a[0]],P=[[-w,-w],[w,-w],[w,w],[-w,w]].map(q=>localXZ(a[1],a[2],a[3],...q));
  P.forEach((p,i)=>add(...p,...P[(i+1)%4],'Fence'))
 }
}
function artPaint(){
 bake('avMural',1000,500,(c,w,h)=>{
  const r=rng(4471),box=i=>[i%4*250,floor(i/4)*250];
  const back=[['#e9b44c','#c8553d'],['#59a5a0','#24587a'],['#f0dcb4','#b7c58a'],['#2f3f73','#d9688a'],['#d9d2c5','#7b8fa8'],['#9fd3e0','#2d6b8f'],['#e8c39a','#8c5a8f'],['#e2653f','#2b7a8c']];
  for(let i=0;i<8;i++){
   const [x,y]=box(i);c.save();c.beginPath();c.rect(x,y,250,250);c.clip();c.translate(x,y);
   const g=c.createLinearGradient(0,0,0,250);g.addColorStop(0,back[i][0]);g.addColorStop(1,back[i][1]);c.fillStyle=g;c.fillRect(0,0,250,250);
   for(let j=0;j<16;j++){c.fillStyle=['#ffffff22','#00000018','#ffd86a30','#1d3a5a28'][j%4];c.beginPath();c.ellipse(r(0,250),r(0,250),r(10,60),r(8,40),r(0,3),0,TAU);c.fill()}
   const path=(col,pts)=>{c.fillStyle=col;c.beginPath();c.moveTo(pts[0],pts[1]);for(let k=2;k<pts.length;k+=4)c.quadraticCurveTo(pts[k],pts[k+1],pts[k+2],pts[k+3]);c.closePath();c.fill()};
   if(i<2){
    const col=i?'#f4f1ea':'#4a2a1c';
    path(col,[70,250,78,150,120,96,128,60,140,34,150,58,160,76,182,96,214,128,226,150,214,172,196,176,170,150,158,160,176,206,182,250]);
    if(i){c.strokeStyle='#1d1d22';c.lineWidth=8;for(let k=0;k<9;k++){c.beginPath();c.moveTo(82+k*10,246-k*16);c.quadraticCurveTo(120+k*7,232-k*18,150+k*6,238-k*18);c.stroke()}}
    else path('#1f120c',[128,48,84,96,78,170,96,124,136,72]);
    c.fillStyle='#111';c.beginPath();c.arc(168,102,5,0,TAU);c.fill()
   }else if(i===2){
    c.strokeStyle='#4f6b2d';c.lineWidth=6;for(const [a,b,d] of [[60,170,1],[125,120,-1],[190,175,1]]){c.beginPath();c.moveTo(125,250);c.quadraticCurveTo(125,b+40,a,b);c.stroke();c.fillStyle='#b3222f';c.beginPath();c.arc(a,b-16,28,0,TAU);c.fill();c.fillStyle='#e8909a';for(let k=0;k<7;k++){c.beginPath();c.arc(a+cos(k)*13,b-14+sin(k)*12,4.5,0,TAU);c.fill()}path('#5f8436',[a,b+20,a+44*d,b+10,a+50*d,b+48,a+14*d,b+46,a,b+20])}
   }else if(i===3){
    path('#f5f3ee',[70,240,60,150,92,118,80,70,96,58,110,84,130,80,150,84,166,56,180,68,172,120,206,150,190,240]);
    c.fillStyle='#5aa06a';for(const u of [108,150]){c.beginPath();c.ellipse(u,112,8,10,0,0,TAU);c.fill()}c.fillStyle='#d9688a';c.beginPath();c.arc(129,132,6,0,TAU);c.fill()
   }else if(i===4){
    path('#3a2a26',[62,250,40,110,90,48,130,20,176,48,214,110,190,250]);path('#d9a583',[88,150,84,80,128,72,172,80,166,150,158,200,128,206,96,200,88,150]);
    c.fillStyle='#2b1d1a';for(const u of [108,148]){c.beginPath();c.ellipse(u,124,9,5,0,0,TAU);c.fill();c.fillRect(u-13,108,26,4)}c.fillStyle='#a4483f';c.beginPath();c.ellipse(128,174,15,5,0,0,TAU);c.fill();path('#c8a43a',[50,250,80,200,128,212,176,200,206,250])
   }else if(i===5){
    c.fillStyle='#3e4f3a';c.fillRect(0,0,70,250);c.fillRect(180,0,70,250);for(let k=0;k<26;k++){c.fillStyle=k%3?'#ffffffa0':'#bfe6f2';c.fillRect(70+k*4.2,r(0,20),3,r(170,240))}c.fillStyle='#ffffffb0';for(let k=0;k<20;k++){c.beginPath();c.arc(r(60,190),r(205,245),r(6,18),0,TAU);c.fill()}
   }else if(i===6){
    path('#c9a46a',[30,220,60,170,130,196,190,200,206,150,226,140,226,200,190,226,30,226]);c.lineWidth=13;for(let k=0;k<4;k++){c.strokeStyle=['#6b3f2a','#d08a4a','#8c4f8f','#f0d9a0'][k];c.beginPath();c.arc(116,136,58-k*14,0,TAU);c.stroke()}
   }else{
    for(let k=0;k<13;k++){c.fillStyle=['#f4d35e','#0d3b66','#faf0ca','#ee964b','#5fb49c','#d1495b'][k%6];c.save();c.translate(r(20,230),r(20,230));c.rotate(r(0,3));if(k%3)c.fillRect(-r(16,44),-r(10,30),r(40,90),r(20,56));else{c.beginPath();c.arc(0,0,r(18,44),0,TAU);c.fill()}c.restore()}
   }
   c.fillStyle='#00000012';for(let k=0;k<160;k++)c.fillRect(r(0,250),r(0,250),r(1,9),1);c.restore()
  }
 })
}
// A standing or striding figure on local axes, feet at height y.
function stoneFigure(b,at,mat,y,k=1,stride=0,L=.8){
 const limb=(p,q,r)=>avBeam(b,mat,at(p[0]*k,y+p[1]*k,p[2]*k),at(q[0]*k,y+q[1]*k,q[2]*k),r*k,L);
 for(const s of [-1,1]){limb([s*.12,0,s*stride*.3],[s*.13,.46,s*stride*.12+.02],.085);limb([s*.13,.46,s*stride*.12+.02],[s*.08,.92,0],.115)}
 limb([0,.72,0],[0,1.18,0],.225);limb([0,1.14,0],[0,1.52,0],.235);limb([-.24,1.46,0],[.24,1.46,0],.09);
 limb([.27,1.46,0],[.33,1.14,.02],.07);limb([.33,1.14,.02],[.2,.96,.2],.06);limb([-.27,1.46,0],[-.34,1.12,-.03],.07);limb([-.34,1.12,-.03],[-.32,.82,.06],.06);
 limb([0,1.52,0],[0,1.62,.01],.07);limb([0,1.6,.01],[0,1.86,.02],.115)
}
function publicArt(b,key,lite){
 for(const a of artCells.get(key)||[]){
  if(a[0]===3){
   if(edgeHasShop(a[1]-.1,a[2]-.1,a[1]+.1,a[2]+.1))continue;
   const o=avenuePart(b,a[1],a[2],a[3]),w=a[4]/2,h=min(4.2,a[4]*.72),i=a[5],U=i%4/4,V=.5-floor(i/4)/2;
   b.quad('avMural',o.at(w,.7,0),o.at(-w,.7,0),o.at(-w,.7+h,0),o.at(w,.7+h,0),U+.002,V+.004,U+.248,V+.496,1);continue
  }
  if(!artOpen(a))continue;
  const seed=floor(abs(a[1]*3+a[2]*7)),o=avenuePart(b,a[1],a[2],a[3]),{box,at}=o;
  if(a[0]===0){box('avStone',0,-.3,0,1.5,.55,1.5,.9);box('avStone',0,.25,0,1,1.35,1,.8);box('avStone',0,1.6,0,1.14,.12,1.14,.95);stoneFigure(b,at,seed%3?'avBronze':'avStone',1.7,1.18,seed%2)}
  else if(a[0]===2){box('avStone',0,-.3,0,.8,.45,.8,.9);box('avStone',0,.15,0,.5,1.35,.5,.85);box('avBronze',0,1.5,0,.46,.2,.26);avBeam(b,'avBronze',at(0,1.62,0),at(0,1.8,.01),.09);avBeam(b,'avBronze',at(0,1.76,.01),at(0,2.1,.03),.14)}
  else if(a[0]===1){
   box('avStone',0,-.3,0,1.2,.6,1.2,.85);const n=lite?6:12,mat=seed%2?'avBronze':'avStone';
   for(let i=0;i<n;i++){const P=i=>{const t=i/n*TAU;return at(sin(t)*(.5+.16*cos(t*2)),1.25+cos(t)*.9,sin(t*2+seed)*.24)};avBeam(b,mat,P(i),P(i+1),.13)}
  }else{
   const n=lite?8:16,R=(i,r,y)=>at(sin(i/n*TAU)*r,y,cos(i/n*TAU)*r);
   for(let i=0;i<n;i++){b.quad('avStone',R(i,1.7,-.3),R(i+1,1.7,-.3),R(i+1,1.7,.5),R(i,1.7,.5));b.quad('avStone',R(i,1.7,.5),R(i+1,1.7,.5),R(i+1,1.4,.5),R(i,1.4,.5));b.quad('avStone',R(i,1.4,.5),R(i+1,1.4,.5),R(i+1,1.4,.2),R(i,1.4,.2),0,0,1,1,.7);b.quad('avAqua',R(i,1.4,.36),R(i+1,1.4,.36),at(0,.36,0),at(0,.36,0))}
   box('avStone',0,.2,0,.34,.95,.34);box('avStone',0,1.1,0,.95,.12,.95)
  }
 }
}
