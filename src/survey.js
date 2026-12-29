
"use strict";
// Mapped detail for Vake: roofs that follow the footprint, garden walls,
// street trees, benches, shop names and the real horizon seen from Vake Park.
// Positions come from src/vake-extra.js (Overture Maps and OpenStreetMap).
const surveyTone={pharmacy:0,bank:1,food:2,market:3,beauty:4,shop:5,stay:6,gym:7};
const signColours=[['#0b6b4b','#f3fff8'],['#17386b','#fff'],['#4a2318','#ffe6bd'],['#a81f2c','#fff'],
 ['#efe3da','#4b2a34'],['#1d2228','#f6f3ea'],['#1f4c57','#fff4dc'],['#15171b','#ffd62e']];
const SIGN_COLS=8,SIGN_ROWS=48;
function surveySigns(){
 // Hand-placed premises along the avenue keep their own fronts.
 return surveySigns.list??=VakeExtra.signs.map((s,i)=>[...s,i]).filter(([,,x,z])=>
  !(x>-822&&x<-232&&z>96&&z<302)&&!retailStops.some(p=>hypot(p[1]-x,p[2]-z)<12)&&
  !venueNear(x,z)).slice(0,SIGN_COLS*SIGN_ROWS)
}
function venueNear(x,z){return x>-1122&&x<-1048&&z>128&&z<153||x>-1068&&x<-962&&z>-46&&z<80||hypot(x+1140,z+23)<78}
function surveyPaint(){
 bake('avShops',2048,2304,(c,w,h)=>{
  c.fillStyle='#1d2228';c.fillRect(0,0,w,h);
  const a=w/SIGN_COLS,b=h/SIGN_ROWS;
  surveySigns().forEach(([name,kind],i)=>{
   const [bg,fg]=signColours[kind]||signColours[5];
   c.save();c.translate(i%SIGN_COLS*a,floor(i/SIGN_COLS)*b);
   c.beginPath();c.rect(0,0,a,b);c.clip();
   c.fillStyle=bg;c.fillRect(0,0,a,b);
   c.fillStyle='#ffffff22';c.fillRect(0,0,a,3);c.fillStyle='#00000038';c.fillRect(0,b-4,a,4);
   c.textBaseline='middle';c.textAlign='center';c.fillStyle=fg;
   let left=0;
   if(kind===0){c.fillStyle='#56e39a';c.fillRect(12,18,20,8);c.fillRect(18,12,8,20);c.fillStyle=fg;left=28}
   const size=name.length>24?20:name.length>15?25:30;
   c.font=(kind===4?'':'bold ')+size+'px '+(kind===4||kind===6?'Georgia, "DejaVu Serif", serif':'Arial, "DejaVu Sans", sans-serif');
   c.fillText(name,(a+left)/2,b/2+1,a-26-left);c.restore()
  })
 })
}
// One sign per mapped business, on the wall that faces the street.
function shopFront(b,[name,kind,x,z,a,w,i],lite){
 const o=avenuePart(b,x,z,a),{box,at}=o,W=clamp(w,3.4,6.2),d=.33,row=floor(i/SIGN_COLS);
 const U=i%SIGN_COLS/SIGN_COLS,V=1-(row+1)/SIGN_ROWS,y=3.02,h=W*.1875;
 box('avInk',0,y-.05,d-.13,W+.16,h+.1,.24);
 b.quad('avShops',at(W/2,y,d),at(-W/2,y,d),at(-W/2,y+h,d),at(W/2,y+h,d),U+.001,V+.0005,U+1/SIGN_COLS-.001,V+1/SIGN_ROWS-.0005,1.04);
 if(lite)return;
 const pane=[4,3,5,2,1,6,7,4][kind]??4;
 box('avInk',0,-.7,.06,W+.1,3.74,.12);
 const span=(W-1.3)/2;
 for(const s of [-1,1])retailPanel(b,o,pane,s*(span+1.3)/2,.22,.135,span-.1,2.7,-1,true);
 o.face('avGlass1',-.56,.56,.06,2.86,.14,.13,.22,.8);
 box('avSilver',.4,.95,.17,.05,.9,.05);
 box('avGlow',0,y-.09,d-.02,W*.92,.05,.1);
 if(i%6===0)for(const s of [-.32,.1])parkScooter(b,...localXZ(x,z,a,W*.5+.6+s,1.5),a+1.25,['avGreen','avYellow','avRed'][i%3])
}
function edgeHasShop(x,z,X,Z){
 const u=X-x,v=Z-z,l=u*u+v*v;
 return surveySigns().some(([,,a,b])=>{
  if(abs(a-(x+X)/2)>40||abs(b-(z+Z)/2)>40)return false;
  const t=clamp(((a-x)*u+(b-z)*v)/l);return hypot(x+u*t-a,z+v*t-b)<1.2
 })
}

// Fences, garden walls, retaining walls and hedges, cut where a street or a
// path passes through. The renderer and the collision grid share the pieces.
function barrierPieces(streets){
 if(barrierPieces.list)return barrierPieces.list;
 const list=[],paths=new Map(),cell=(x,z)=>floor(x/16)*8192+floor(z/16);
 for(const path of [...VakeMap.paths,...VakeExtra.walks.map(w=>ringOf(w.slice(1)))])for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[X,Z]=path[i],n=Math.ceil(hypot(X-x,Z-z)/2);
  for(let j=0;j<=n;j++){
   const p=[mix(x,X,j/max(n,1)),mix(z,Z,j/max(n,1))],k=cell(...p);
   if(!paths.has(k))paths.set(k,[]);paths.get(k).push(p)
  }
 }
 const onPath=(x,z)=>{
  for(const i of [-3,3])for(const j of [-3,3])if(paths.get(cell(x+i,z+j))?.some(([u,v])=>hypot(u-x,v-z)<2.1))return true;
  return false
 };
 for(const [kind,h,...p] of VakeExtra.walls)for(let i=2;i<p.length;i+=2){
  const [x,z,X,Z]=[p[i-2],p[i-1],p[i],p[i+1]],n=max(1,Math.round(hypot(X-x,Z-z)/2.6));
  let start=null;
  const flush=end=>{if(start!==null&&end>start)list.push({kind,h,x:mix(x,X,start/n),z:mix(z,Z,start/n),X:mix(x,X,end/n),Z:mix(z,Z,end/n)});start=null};
  for(let j=0;j<n;j++){
   const u=mix(x,X,(j+.5)/n),v=mix(z,Z,(j+.5)/n);
   const open=venueNear(u,v)||u>-835&&u<-540&&v>90&&v<262||bespokeLot(u,v)||onPath(u,v)||gateAt(u,v)||laneAt(u,v)<.7||
    streets.near(u,v).some(e=>roadDistance(e,u,v)<e.w+2.6||nearApron(e.u,u,v,2.4)||nearApron(e.v,u,v,2.4));
   if(open)flush(j);else start??=j
  }
  flush(n)
 }
 return barrierPieces.list=list
}
function drawBarrier(b,{kind,h,x,z,X,Z},lite){
 const w=hypot(X-x,Z-z),n=max(1,Math.ceil(w/6)),half=[.03,.11,.2,.34][kind],mat=['avFence','stone','concrete','avHedge'][kind];
 const u=(Z-z)/w*half,v=(x-X)/w*half;
 for(let i=0;i<n;i++){
  const P=(t,y,s=0)=>{const a=mix(x,X,t),c=mix(z,Z,t);return [a+u*s,vakeY(a,c)+y,c+v*s]},s=i/n,t=(i+1)/n,r=w/n;
  if(kind===0){
   b.quad(mat,P(s,.04),P(t,.04),P(t,h),P(s,h),0,0,r/1.4,h/1.4,.9);
   if(!lite)b.post('avInk',mountFrame(P(s,0)[0],P(s,0)[2],0,P(s,0)[1]),0,h+.06,.07,-.2)
  }else{
   if(kind!==3&&!lite){
    const [px,py,pz]=P(s,0),f=mountFrame(px,pz,atan2(X-x,Z-z),py);
    b.post(mat,f,0,h+.75,half*2+.16,-.6,.42,.92);b.post('concrete',f,0,.09,half*2+.26,h+.13,.52,1.08);
    for(const k of [-1,1])b.quad('stone',P(s,-.6,k*1.25),P(t,-.6,k*1.25),P(t,.42,k*1.25),P(s,.42,k*1.25),0,0,r/3,.3,.8)
   }
   for(const k of [-1,1])b.quad(mat,P(s,-.6,k),P(t,-.6,k),P(t,h,k),P(s,h,k),0,0,r/3,h/3,kind===3?.92:.86);
   b.quad(kind===3?mat:'concrete',P(s,h,-1),P(t,h,-1),P(t,h,1),P(s,h,1),0,0,r/3,.2,kind===3?1:1.05)
  }
 }
}
function mappedBench(b,[x,z],lite){
 const a=(x*7.3+z*3.1)%TAU,{box}=avenuePart(b,x,z,a);
 box('wood',0,.41,0,1.7,.07,.46);box('wood',0,.62,-.25,1.7,.34,.06);
 if(!lite)for(const s of [-.68,.68])box('avInk',s,-.1,0,.07,.5,.44)
}
function surveyIndex(layer,streets){
 for(const p of barrierPieces(streets))(layer((p.x+p.X)/2,(p.z+p.Z)/2).barriers??=[]).push(p);
 for(const p of VakeExtra.benches)(layer(p[0],p[1]).benches??=[]).push(p);
 surveySigns().forEach((s,i)=>(layer(s[2],s[3]).shops??=[]).push([...s.slice(0,6),i]))
}
function surveyTile(b,data,streets,lite){
 for(const p of data.barriers||[])drawBarrier(b,p,lite);
 for(const p of data.benches||[])mappedBench(b,p,lite);
 for(const s of data.shops||[])shopFront(b,s,lite)
}

// Low houses carry a hipped roof on the axis of their plan. Everything else
// gets a flat roof cut to the exact outline, with plant rooms on the flats.
function planBox(P){
 let best=0,a=0;
 for(let i=0;i<P.length;i++){
  const [x,z]=P[i],[X,Z]=P[(i+1)%P.length],l=hypot(X-x,Z-z);
  if(l>best){best=l;a=atan2(X-x,Z-z)}
 }
 const s=sin(a),c=cos(a);let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;
 for(const [x,z] of P){const u=x*s+z*c,v=x*c-z*s;u0=min(u0,u);u1=max(u1,u);v0=min(v0,v);v1=max(v1,v)}
 const at=(u,v)=>[u*s+v*c,u*c-v*s];
 return {u0,u1,v0,v1,at,area:(u1-u0)*(v1-v0)}
}
// What the satellite sees from above: t red tile, o dark red metal, s dark grey,
// c concrete, m bright metal, b blue, g green, n tan. '-' is hidden under trees.
const roofMaterial={t:'tile',o:'tile',s:'slate',c:'concrete',m:'avSteel',b:'avBlue',g:'avPine',n:'avTan'};
const roofTone={t:.8,o:.62,s:1.15,c:.72,m:1.12,b:.8,g:.45,n:.8};
function roofOf(data){
 const list=roofOf.list??=new Map([...VakeMap.blocks,...VakeExtra.blocks].map((d,i)=>[d,VakeRoofs[i]]));
 return list.get(data)||'-'
}
function surveyRoof(b,P,roof,top,levels,lite,seen='-'){
 const area=abs(loopArea(P))/2,q=planBox(P),seed=floor(abs(P[0][0]*3+P[0][1]*5));
 const red=seen==='t'||seen==='o',flat=seen==='c'||seen==='n';
 if((levels<=3||levels<=7&&(red||!flat&&seed%5<3))&&area<(red?1600:900)&&area>14&&top-roof<2.2&&area/q.area>(levels<=3?.7:.8)){
  const o=.42,L=q.u1-q.u0+2*o,D=q.v1-q.v0+2*o,H=min(3.6,min(L,D)*.22+.35),y=top-.06;
  const mat=roofMaterial[seen==='c'?'s':seen]||['tile','slate','slate','tile','slate','tile','slate'][seed%7],tone=(roofTone[seen==='c'?'s':seen]||.9)*(.93+.05*(seed%4))*(seen==='c'?1.35:1);
  const at=(u,v,h)=>{const [x,z]=q.at(u,v);return [x,y+h,z]};
  const [a,c,d,e]=[q.u0-o,q.u1+o,q.v0-o,q.v1+o],m=min(L,D)/2,vm=(d+e)/2,um=(a+c)/2;
  const r=L>=D?[at(a+m,vm,H),at(c-m,vm,H)]:[at(um,d+m,H),at(um,e-m,H)];
  const A=at(a,d,0),B=at(c,d,0),C=at(c,e,0),E=at(a,e,0),k=L*.27,j=D*.27;
  if(L>=D){
   b.quad(mat,A,B,r[1],r[0],0,0,k,2,tone);b.quad(mat,C,E,r[0],r[1],0,0,k,2,tone*.92);
   b.quad(mat,B,C,r[1],r[1],0,0,j,2,tone*.96);b.quad(mat,E,A,r[0],r[0],0,0,j,2,tone*.96)
  }else{
   b.quad(mat,B,C,r[1],r[0],0,0,j,2,tone);b.quad(mat,E,A,r[0],r[1],0,0,j,2,tone*.92);
   b.quad(mat,A,B,r[0],r[0],0,0,k,2,tone*.96);b.quad(mat,C,E,r[1],r[1],0,0,k,2,tone*.96)
  }
  if(!lite){
   for(const [s,t] of [[A,B],[B,C],[C,E],[E,A]])b.quad('wood',s,t,[t[0],t[1]-.2,t[2]],[s[0],s[1]-.2,s[2]],0,0,2,.3,.62);
   if(seed%3){const [x,z]=q.at(mix(a,c,.3),mix(d,e,.36));b.post('stone',mountFrame(x,z,0,y),0,H*.62+.9,.62,H*.3)}
  }
  return
 }
 planCap(b,roofMaterial[seen]||['concrete','slate','avSteel','concrete','avTan'][seed%5],P,roof,roofTone[seen]||[.62,1.3,.7,.8,.6][seed%5]);
 if(lite||levels<4||area<120)return;
 const c=[(q.u0+q.u1)/2,(q.v0+q.v1)/2];
 for(let i=0;i<min(4,1+floor(area/260));i++){
  const [x,z]=q.at(mix(q.u0,q.u1,.2+.2*i+.07*(seed%3)),c[1]+((i%2)*2-1)*(q.v1-q.v0)*.13);
  if(!inCityPolygon(P,x,z)||!inCityPolygon(P,x+1.6,z+1.6)||!inCityPolygon(P,x-1.6,z-1.6))continue;
  const p=mountFrame(x,z,.3*seed,roof);
  if(i%3===0){b.post('stone',p,0,2.5,3,-.05,3.4,.86);b.post('slate',p,0,.16,3.4,2.45,3.8)}
  else if(i%3===1){b.post('metal',p,0,1.5,1.7,.3,1.7,.95);b.post('steel',p,0,.4,1.5,-.05,1.5,.6)}
  else{b.post('metal',p,0,3.6,.07,0);b.post('metal',p,0,.05,1.3,3.1,.05);b.post('metal',p,0,.05,.9,2.7,.05)}
 }
}
// Doors, windows and shutters for houses of one to three floors.
function houseWindows(b,x,z,X,Z,w,h,winding,seed){
 const s=Math.sign(winding),n=min(6,floor(w/2.7));
 if(n<1)return;
 const u=(Z-z)/w*s,v=(x-X)/w*s,y0=vakeY(x,z),y1=vakeY(X,Z);
 if(abs(y1-y0)>1.7)return;
 const at=(d,y,o)=>[mix(x,X,d)+u*o,mix(y0,y1,d)+y,mix(z,Z,d)+v*o];
 // The wall above already shows its windows, so only the ground floor needs them.
 for(let i=0;i<n;i++)houseOpening(b,at,(i+.5)/n,.7/w,1,min(2.6,h-.3),houseCell(seed,i),.04)
}

// The horizon measured from terrain tiles around Vake: 720 bearings and four
// distance bands. Two sheets are baked from the same outline: a colour picture
// for the lightweight renderer, and a data sheet the sky shader relights.
// Red holds cover, green the detail and blue the haze (full blue is a lamp).
function vakeRidge(){
 const w=4096,h=1024;
 const Y=e=>h*(.5-e*.93),X=a=>a/TAU*w;
 const paint=(c,ink)=>{
  const rand=rng(718927);
  const bands=[[3,.78],[2,.6],[1,.36],[0,.16]];
  for(const [band,haze] of bands){
   const row=VakeExtra.skyline[band],n=row.length;
   const lift=x=>{const t=x/w*n,i=floor(t),k=t-i;return mix(row[i%n],row[(i+1)%n],k)*.001};
   c.beginPath();c.moveTo(-2,h);
   for(let x=-2;x<=w+2;x+=2){
    const e=lift((x+w)%w);
    c.lineTo(x,Y(max(e,-.19))+(band<2?rand(-1.1,1.1)*(band?.6:1.4):0))
   }
   c.lineTo(w+2,h);c.closePath();c.fillStyle=ink(.42,haze);c.fill();
   c.save();c.clip();
   const marks=[5200,9000,20000,52000][3-band];
   for(let i=0;i<marks;i++){
    const x=rand(0,w),top=Y(lift(x)),y=top+pow(rand(),1.7)*(band?70:210);
    const r=band===0?rand(1.4,5):rand(2,9);
    c.fillStyle=ink(clamp(.42+rand(-.4,.36)),clamp(haze+rand(-.05,.05)+(y-top)*.0006));
    c.globalAlpha=band===0?.5:.26;
    c.beginPath();c.ellipse(x,y,r,r*rand(.3,.75),0,0,TAU);c.fill()
   }
   c.globalAlpha=1;c.restore();
   if(band===1)cityFabric(c,ink,rand,lift,Y,w,.34);
   if(band===0){tvTower(c,ink,X,Y);cityFabric(c,ink,rand,lift,Y,w,.2)}
  }
 };
 const data=art.tbilisiRidge=canvasOf(w,h),d=data.getContext('2d');
 d.fillStyle='#000';d.fillRect(0,0,w,h);
 paint(d,(tone,haze,built)=>'rgb('+(built?190:255)+','+Math.round(tone*255)+','+Math.round(min(haze,.86)*255)+')');
 const canvas=art.tbilisiSky=canvasOf(w,h),c=canvas.getContext('2d'),g=c.createLinearGradient(0,0,0,560);
 for(const [y,col] of [[0,'#4079bb'],[.35,'#6592ce'],[.72,'#94b8de'],[.92,'#d7e7f7'],[1,'#e0e5e6']])g.addColorStop(y,col);
 c.fillStyle=g;c.fillRect(0,0,w,h);
 paint(c,(tone,haze,built)=>{
  if(built)return 'rgb('+[214,206,196].map(a=>Math.round(clamp(mix(a*tone,205,min(haze,.8)),0,255))).join()+')';
  const k=haze>.95?0:haze,s=haze>.95?1.9:.45+tone*1.25;
  return 'rgb('+[[78,176],[98,197],[52,218]].map(([a,f])=>Math.round(clamp(mix(a*s,f,k),0,255))).join()+')'
 })
}
// Apartment blocks on the skirt of the ridge and across the Vere valley.
function cityFabric(c,ink,rand,lift,Y,w,haze){
 for(let i=0;i<(haze<.3?760:1500);i++){
  const x=rand(0,w),e=lift(x);
  if(e>.072)continue;
  const tall=rand()<.17,bw=rand(4,tall?9:16),bh=rand(4,tall?27:13)*(haze<.3?1.15:.72),y=Y(e)-bh+rand(1,9);
  const tone=rand(.5,.93);
  c.fillStyle=ink(tone,haze+.12,true);c.fillRect(x,y,bw,bh+16);
  c.fillStyle=ink(tone*.62,haze+.12,true);c.fillRect(x+bw*.66,y,bw*.34,bh+16);
  for(let k=0;k<bh/3;k++)if(rand()<.42){c.fillStyle=ink(1,1);c.globalAlpha=.8;c.fillRect(x+rand(0,bw-1.5),y+2+k*3,1.3,1.1);c.globalAlpha=1}
 }
}
function tvTower(c,ink,X,Y){
 const [az,lo,hi]=VakeExtra.tower,x=X(az),y=Y(lo)+3,H=y-Y(hi);
 c.lineCap='round';
 const line=(a,b,p,q,l,t)=>{c.lineWidth=l;c.strokeStyle=ink(t,.3,true);c.beginPath();c.moveTo(x+a,y-b*H);c.lineTo(x+p,y-q*H);c.stroke()};
 for(const s of [-1,1]){line(s*7,0,s*1.1,.62,1.5,.8);line(s*7,0,-s*3.4,.27,.8,.7);line(s*4.6,.22,-s*2.2,.43,.7,.7)}
 line(-5.2,.2,5.2,.2,1.6,.85);line(-3.6,.4,3.6,.4,1.8,.9);
 line(0,.38,0,.8,2,.85);line(0,.8,0,1,1,.95);
 for(const t of [.4,.7,1]){c.fillStyle=ink(1,1);c.fillRect(x-1,y-t*H-1,2,2)}
}
