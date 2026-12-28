"use strict";
// Real Vake detail on top of the street map: trees from the canopy height map,
// every mapped bus stop, gates and small furniture, the park's cycle track,
// and a light far city so buildings never appear out of nowhere.
const canopyCells=(()=>{
 const A='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_',code=new Uint8Array(128),s=VakeDetail.canopy;
 for(let i=0;i<64;i++)code[A.charCodeAt(i)]=i;
 const at=(i,n)=>{let v=0;for(let j=0;j<n;j++)v=v*64+code[s.charCodeAt(i+j)];return v};
 const cells=new Map(),[X,Z]=VakeDetail.origin;
 for(let i=0;i<s.length;i+=7){
  const x=X+at(i,3)/10,z=Z+at(i+3,3)/10,k=floor(x/CITY_TILE)*4096+floor(z/CITY_TILE);
  if(!cells.has(k))cells.set(k,[]);cells.get(k).push([x,z,at(i+6,1)/2])
 }
 return cells
})();
// Places drawn by hand keep their own planting.
function canopyOpen(x,z){
 if(bespokeLot(x,z)||stadiumEntry(x,z)||venueNear(x,z)&&!(x< -1048&&z>40))return false;
 if(x>389&&x<577&&z>281&&z<390||x>1480&&x<1587&&z>-62&&z<56||abs(x-1242)<26&&abs(z+301)<26)return false;
 if(x>-673&&x<-260&&z>-1174&&z<-967&&inTurtleLake(x,z))return false;
 if(x>-916&&x<-520&&(abs(x+.016*z+703)<12||x<-663&&x>-751&&z>149))return false;
 return !(x>-760&&x<-229&&z>128&&z<262)
}
function canopyTrees(b,key,streets,lite){
 const hill=(x,z)=>z<-385&&x<-425||x<-880&&z<-190;
 let k=0;
 for(const [x,z,h] of canopyCells.get(key)||[]){
  if(++k%2&&lite)continue;
  if(!canopyOpen(x,z)||b.trunks.some(t=>abs(t[0]-x)<3&&abs(t[1]-z)<3))continue;
  if(streets.near(x,z).some(q=>roadDistance(q,x,z)<q.w+.9||nearApron(q.u,x,z,1)||nearApron(q.v,x,z,1)))continue;
  const seed=floor(abs(x*7.1+z*3.7)),H=clamp(h*1.14+1.2,4.4,25);
  if(hill(x,z)&&seed%5<2)b.tree(mountFrame(x,z,0,vakeY(x,z)-.28),0,0,H*1.08,seed%2,seed%7,rng(seed),lite);
  else cityTree(b,x,z,H,seed,lite)
 }
}

// Trunks and poles are registered as each square is drawn, so what stops the
// car is exactly what the driver sees.
function plantTrunks(r,key,trunks){
 const done=r.trunkTiles??=new Set(),grid=r.trunkGrid??=new Map();
 if(done.has(key))return;done.add(key);
 for(const [x,z,rad,type] of trunks||[]){
  const k=floor(x/16)*8192+floor(z/16);
  if(!grid.has(k))grid.set(k,[]);
  grid.get(k).push({x,z,dx:0,dz:0,len:1,rad,type,l:x,r:x,b:z,t:z})
 }
}
function trunksAt(r,x,z){
 const grid=r.trunkGrid,out=[];
 if(!grid?.size)return out;
 for(let i=floor((x-3)/16);i<=floor((x+3)/16);i++)for(let j=floor((z-3)/16);j<=floor((z+3)/16);j++){
  const c=grid.get(i*8192+j);
  if(c)for(const t of c)if(abs(t.x-x)<3&&abs(t.z-z)<3)out.push(t)
 }
 return out
}

const STOP_COLS=3,STOP_ROWS=40;
function detailPaint(){
 const name=s=>s[3].replace(/№/g,'#');
 bake('avStops',1536,1920,(c,w,h)=>{
  const a=w/STOP_COLS,d=h/STOP_ROWS;
  VakeDetail.stops.forEach((s,i)=>{
   c.save();c.translate(i%STOP_COLS*a,floor(i/STOP_COLS)*d);c.beginPath();c.rect(0,0,a,d);c.clip();
   c.fillStyle='#0d4f9e';c.fillRect(0,0,a,d);c.fillStyle='#fff';c.fillRect(5,5,38,38);
   c.fillStyle='#0d4f9e';c.fillRect(11,10,26,23);c.fillStyle='#fff';c.fillRect(13,14,22,8);c.fillRect(13,27,5,3);c.fillRect(30,27,5,3);
   c.fillStyle='#0d4f9e';c.fillRect(13,33,6,5);c.fillRect(29,33,6,5);
   c.fillStyle='#fff';c.textBaseline='middle';c.textAlign='left';
   const t=name(s)||'ავტობუსის გაჩერება',n=s[4]?88:8;
   c.font='bold '+(t.length>26?18:t.length>19?22:26)+'px Arial, "Noto Sans Georgian", "DejaVu Sans", sans-serif';
   c.fillText(t,52,d/2+1,a-60-n);
   if(s[4]){c.fillStyle='#ffd23c';c.fillRect(a-84,6,78,d-12);c.fillStyle='#14202e';c.textAlign='center';c.font='bold 25px Arial, "DejaVu Sans", sans-serif';c.fillText(s[4],a-45,d/2+1,72)}
   c.restore()
  })
 });
 bake('avHedge',256,256,(c,w,h)=>{
  const q=rng(4411);c.fillStyle='#24401f';c.fillRect(0,0,w,h);
  for(let i=0;i<5200;i++){
   const g=q(48,112);c.fillStyle=`rgb(${floor(g*.55)},${floor(g)},${floor(g*.36)})`;
   c.save();c.translate(q(0,w),q(0,h));c.rotate(q(0,6.28));c.fillRect(-2.6,-1.1,5.2,2.2);c.restore()
  }
 });
 bake('avCycle',256,256,(c,w,h)=>{
  const q=rng(88);c.fillStyle='#7d4a3f';c.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){const g=q(-22,22);c.fillStyle=`rgba(${g>0?255:0},${g>0?220:0},${g>0?200:0},${abs(g)/210})`;c.fillRect(q(0,w),q(0,h),2,2)}
  c.fillStyle='#ece7da';c.fillRect(10,0,7,h);c.fillRect(w-17,0,7,h);c.fillRect(w/2-3,0,6,h*.5)
 })
}
function stopName(b,i,at,x,y,w,d,flip=1){
 const U=i%STOP_COLS/STOP_COLS,V=1-(floor(i/STOP_COLS)+1)/STOP_ROWS,h=w*.094*STOP_COLS/3;
 b.quad('avStops',at(x-flip*w/2,y,d),at(x+flip*w/2,y,d),at(x+flip*w/2,y+h,d),at(x-flip*w/2,y+h,d),U+.001,V+.0004,U+1/STOP_COLS-.001,V+1/STOP_ROWS-.0004,1.05)
}
// Local d points away from the carriageway, so the open side faces the bus.
function busStop(b,[x,z,a,,ref,shelter,board],i,lite){
 const o=avenuePart(b,x,z,a,.1),{box,at}=o,px=shelter?3.35:0,pd=shelter?-.62:0;
 box('avSteel',px,-.2,pd,.07,3,.07);
 // A flag that oncoming traffic reads, and the name under it.
 box('avBlue',px,2.42,pd,.05,.52,.5);box('avCream',px,2.52,pd,.062,.32,.34);box('avBlue',px,2.6,pd,.07,.15,.26);
 box('avInk',px,2.02,pd,1.34,.32,.045);
 stopName(b,i,at,px,2.06,1.3,pd-.026);stopName(b,i,at,px,2.06,1.3,pd+.026,-1);
 {const [X,,Z]=at(px,0,pd);if(laneAt(X,Z)>0)b.trunks.push([X,Z,.06,'Bus stop sign'])}
 if(!shelter)return;
 const w=5.4;
 box('avPavement',0,-.16,0,w+.5,.17,1.9);
 box('avInk',0,2.62,-.05,w+.3,.13,1.86);box('avInk',0,2.36,-.94,w+.3,.4,.07);
 stopName(b,i,at,0,2.375,3.9,-.982);
 for(let k=0;k<=3;k++){box('avInk',-w/2+k*w/3,0,.72,.085,2.62,.085)}
 for(const s of [-1,1])box('avInk',s*w/2,0,-.55,.085,2.62,.085);
 for(let k=0;k<3;k++){const u=-w/2+(k+.5)*w/3;b.quad('avGlass1',at(u-w/6+.05,.22,.72),at(u+w/6-.05,.22,.72),at(u+w/6-.05,2.44,.72),at(u-w/6+.05,2.44,.72),0,0,.3,.3,1.15)}
 // Lit poster at the end away from the oncoming bus.
 box('avInk',-w/2,.3,.05,.13,1.95,1.12);
 for(const s of [-1,1])b.quad('avGlow',at(-w/2+s*.072,.42,-.42),at(-w/2+s*.072,.42,.52),at(-w/2+s*.072,2.12,.52),at(-w/2+s*.072,2.12,-.42),0,0,1,1,.8);
 box('wood',.35,.43,.42,3.5,.07,.42);for(const s of [-1.2,0,1.2])box('avInk',.35+s,0,.42,.07,.43,.34);
 if(lite)return;
 box('avGlow',0,2.6,.1,w*.8,.03,.09);
 if(board){box('avInk',1.7,2.02,-.86,1.36,.3,.1);b.quad('avDisplay',at(2.34,2.04,-.915),at(1.06,2.04,-.915),at(1.06,2.3,-.915),at(2.34,2.3,-.915))}
 const seed=floor(abs(x+z));
 for(let k=0;k<seed%3;k++){const [u,,v]=at(-1.6+k*1.5+(seed%5)*.2,0,.1);avenuePassenger(b,u,v,a+PI+(k-.5)*.7,(seed+k)%6,k%2,lite)}
}
function detailSolids(add){
 for(const [x,z,a,,,shelter] of VakeDetail.stops){
  if(!shelter)continue;
  const P=(u,d)=>localXZ(x,z,a,u,d);
  add(...P(-2.7,.72),...P(2.7,.72),'Bus stop');add(...P(-2.7,-.5),...P(-2.7,.72),'Bus stop')
 }
}
function gateAt(x,z){
 gateAt.list??=VakeDetail.props.filter(p=>p[0]<2);
 return gateAt.list.some(p=>hypot(p[1]-x,p[2]-z)<p[4]/2+1.2)
}
// kind: 0 gate, 1 barrier, 2 bollard, 3 drinking fountain, 4 bin, 5 bicycle rack,
// 6 information board, 7 turnstile, 8 recycling, 9 hydrant
function streetProp(b,[kind,x,z,a,w],lite){
 if(venueNear(x,z)&&kind!==7||kind>2&&laneAt(x,z)<.5)return;
 const o=avenuePart(b,x,z,a),{box,at}=o,s=floor(abs(x*3+z*5));
 const street=(u,d)=>{const [X,,Z]=at(u,0,d);return b.streets.near(X,Z).some(e=>roadDistance(e,X,Z)<e.w+.2)};
 if(kind<2?street(-w/2,0)||street(w/2,0):street(0,0))return;
 const post=(u,d,r,type)=>{const [X,,Z]=at(u,0,d);if(kind===2||laneAt(X,Z)>0)b.trunks.push([X,Z,r,type])};
 if(kind===0){
  for(const k of [-1,1]){
   box('avInk',k*w/2,-.2,0,.13,2.4,.13);box('avSteel',k*w/2,2.2,0,.17,.06,.17);post(k*w/2,0,.08,'Gate');
   // Both leaves stand open along the way through.
   for(const y of [.18,1.86])box('avInk',k*(w/2+.03),y,w*.26,.05,.06,w*.48);
   if(!lite)for(let d=.12;d<w*.5;d+=.17)box('avInk',k*(w/2+.03),.2,d,.022,1.68,.022)
  }
 }else if(kind===1){
  box('avCream',-w/2-.2,-.1,0,.34,1.1,.34);box('avRed',-w/2-.2,.72,0,.35,.12,.35);post(-w/2-.2,0,.2,'Barrier');
  const n=lite?2:6,L=min(4.6,w);
  for(let k=0;k<n;k++){const p=t=>at(-w/2-.05+L*t*.24,.9+L*t*.97,-.2);avBeam(b,k%2?'avRed':'avCream',p(k/n),p((k+1)/n),.05)}
 }else if(kind===2){for(const u of w>3?[-w/3,0,w/3]:[0]){box('avInk',u,-.1,0,.15,.98,.15);box('avCream',u,.68,0,.16,.12,.16);post(u,0,.09,'Bollard')}}
 else if(kind===3){box('avStone',0,-.1,0,.5,.2,.5);box('stone',0,.1,0,.3,.72,.3);box('avStone',0,.82,0,.52,.1,.52);box('avAqua',0,.915,0,.36,.02,.36);box('avSilver',0,.92,.1,.03,.16,.03);post(0,0,.24,'Fountain')}
 else if(kind===4){box('avPine',0,.18,0,.4,.66,.4);box('avInk',0,.84,0,.44,.06,.44);box('avInk',0,-.1,0,.08,.3,.08);post(0,0,.2,'Bin')}
 else if(kind===5){for(let k=0;k<4;k++){const u=k*.8-1.2;avBeam(b,'avSteel',at(u,0,-.4),at(u,.8,-.4),.03);avBeam(b,'avSteel',at(u,.8,-.4),at(u,.8,.4),.03);avBeam(b,'avSteel',at(u,.8,.4),at(u,0,.4),.03);post(u,0,.06,'Rack')}if(s%2)parkScooter(b,...localXZ(x,z,a,.4,0),a+PI/2,'avInk')}
 else if(kind===6){for(const k of [-.55,.55])box('avPine',k,-.1,0,.08,2,.08);box('avPine',0,1.02,0,1.3,.92,.07);box('avCream',0,1.09,0,1.16,.78,.085);box('avPine',0,1.94,0,1.42,.07,.3);post(0,0,.3,'Board')}
 else if(kind===7){for(const k of [-.75,.75])box('avSteel',k,-.1,0,.1,2.4,1.3);box('avSteel',0,2.2,0,1.6,.12,1.3);for(let y=.2;y<2.1;y+=.22)box('avSilver',0,y,0,1.3,.04,.06);post(-.6,0,.4,'Turnstile');post(.6,0,.4,'Turnstile')}
 else if(kind===8){['avBlue','avYellow','avPine'].forEach((m,k)=>{box(m,k*1.15-1.15,.06,0,1.02,1.16,1);box('avInk',k*1.15-1.15,1.2,0,1.06,.09,1.05);post(k*1.15-1.15,0,.5,'Container')})}
 else{box('avRed',0,-.1,0,.22,.76,.22);box('avRed',0,.5,0,.36,.12,.14);post(0,0,.14,'Hydrant')}
}
// The tree-lined walk that joins the stadium gates to the round fountain.
function promenade(x,z){
 const X=x+707,Z=z-30,t=(X*.923+Z*.385);
 return abs(Z*.923-X*.385)<13&&(t<-24&&t>-292||t>24&&t<155)
}
function cycleStrip(b,[x,z,X,Z,from],streets){
 const d=hypot(X-x,Z-z);if(d<.05)return;
 const w=1.45,a=(Z-z)/d*w,c=(x-X)/d*w,n=Math.ceil(d/5);
 const P=(t,k)=>{const u=mix(x,X,t)+a*k,v=mix(z,Z,t)+c*k;return [u,vakeY(u,v)-.035,v]};
 for(let j=0;j<n;j++){
  const u=mix(x,X,(j+.5)/n),v=mix(z,Z,(j+.5)/n);
  if(streets.near(u,v).some(e=>roadDistance(e,u,v)<e.w+1.2)||laneAt(u,v)<.1)continue;
  b.quad('avCycle',P(j/n,-1),P(j/n,1),P((j+1)/n,1),P((j+1)/n,-1),0,(from+d*j/n)/3.4,1,(from+d*(j+1)/n)/3.4,1.02)
 }
}
function detailIndex(layer){
 const put=(x,z,k,v)=>(layer(x,z)[k]??=[]).push(v);
 VakeDetail.stops.forEach((s,i)=>put(s[0],s[1],'stops',[s,i]));
 for(const p of VakeDetail.props)put(p[1],p[2],'props',p);
 for(const q of VakeDetail.squares)put(q[0],q[1],'squares',q);
 for(const p of VakeDetail.cycle){
  let far=0;
  for(let i=2;i<p.length;i+=2){const s=[p[i-2],p[i-1],p[i],p[i+1]];put((s[0]+s[2])/2,(s[1]+s[3])/2,'cycle',[...s,far]);far+=hypot(s[2]-s[0],s[3]-s[1])}
 }
}
function detailTile(b,data,streets,lite){
 for(const q of data.squares||[])drapePolygon(b,'avPavement',ringOf(q),-.05,.95,3);
 for(const s of data.cycle||[])cycleStrip(b,s,streets);
 for(const p of data.props||[])streetProp(b,p,lite);
 for(const [s,i] of data.stops||[])busStop(b,s,i,lite)
}

// Far city: plain walls, roofs, streets and a thin tree cover for the squares
// that are too far away to carry full detail.
function farTile(r,i,j){
 const b=new MountainBatch(),x0=i*CITY_TILE,z0=j*CITY_TILE,key=i*4096+j,data=districtIndex(r).get(key),n=4,step=CITY_TILE/n;
 const G=(x,z)=>[x,vakeY(x,z)-.5,z];
 for(let a=0;a<n;a++)for(let c=0;c<n;c++){
  const x=x0+a*step,z=z0+c*step,u=x+step/2,v=z+step/2,park=data?.parks?.some(p=>inCityPolygon(p,u,v))||v< -562||x0< -521&&v<185;
  b.quad(park?'grass':'paving',G(x,z),G(x+step,z),G(x+step,z+step),G(x,z+step),x/8,z/8,(x+step)/8,(z+step)/8,park?.94:.76)
 }
 for(const ix of data?.roads||[]){
  const e=r.streets.edges[ix],P=(s,l)=>{const [x,z]=streetPoint(e,s,l);return [x,vakeY(x,z)+.02,z]};
  b.quad('road',P(0,-e.w),P(0,e.w),P(e.length,e.w),P(e.length,-e.w),.07,0,.93,e.length/20,1.08)
 }
 for(const data1 of data?.walls||[]){
  const [levels,...p]=data1,info=blockRecords.get(data1),N=p.length;
  if(N<6)continue;
  const h=(levels||4)*3.19+.94,base=vakeY(p[0],p[1]),mat=info?.colour==='coral'?'avCoral':['cityWall0','cityWall1','cityWall2'][(levels>10?1:levels>5?2:0)],ring=[];
  for(let k=0;k<N;k+=2){
   const x=p[k],z=p[k+1],X=p[(k+2)%N],Z=p[(k+3)%N],w=hypot(X-x,Z-z);ring.push([x,z]);
   if(w<.6)continue;
   b.quad(mat,[x,base-1.5,z],[X,base-1.5,Z],[X,base+h,Z],[x,base+h,z],0,-.12,max(.25,Math.round(w/3.93)*.25),max(.25,Math.round((h-3.8)/3.2)*.25),.9)
  }
  planCap(b,'concrete',ring,base+h,info?1:[.62,1.3,.7,.8,.6][floor(abs(p[0]*3+p[1]*5))%5])
 }
 let k=0;
 for(const [x,z,h] of canopyCells.get(key)||[]){
  if(++k%3)continue;
  const y=vakeY(x,z)-.4,H=h*1.2+1.4,q=H*.62;
  for(const t of [k*.7,k*.7+PI/2]){const c=cos(t)*q,s=sin(t)*q;b.quad('platan0',[x-c,y,z-s],[x+c,y,z+s],[x+c,y+H,z+s],[x-c,y+H,z-s],0,0,1,1,.86)}
 }
 return b
}
function farCity(stage,r,shown){
 const far=stage.far??=new Map(),p=r.vista?{x:eye.focus[0],z:eye.focus[2]}:r.you.ground;
 const radius=stage.compact?640:980,n=Math.ceil(radius/CITY_TILE),I=floor(p.x/CITY_TILE),J=floor(p.z/CITY_TILE),want=[];
 for(let i=I-n;i<=I+n;i++)for(let j=J-n;j<=J+n;j++){
  const d=hypot((i+.5)*CITY_TILE-p.x,(j+.5)*CITY_TILE-p.z),k=i*4096+j;
  if(d>radius)continue;
  const g=far.get(k);
  if(g)g.visible=!shown.has(k)||!shown.get(k);
  else if(!shown.get(k))want.push([d,i,j,k])
 }
 want.sort((a,b)=>a[0]-b[0]);
 const start=performance.now(),limit=r.vista||!far.size?400:stage.compact?2.5:4;
 for(const [,i,j,k] of want){
  const g=farTile(r,i,j).build(stage.materials);
  for(const o of g.children){o.castShadow=o.receiveShadow=false;o.layers.set(1);o.matrixAutoUpdate=false}
  stage.scene.add(g);far.set(k,g);
  if(performance.now()-start>limit)break
 }
 for(const [k,g] of far){
  const i=Math.round(k/4096),j=k-i*4096;
  if(hypot((i+.5)*CITY_TILE-p.x,(j+.5)*CITY_TILE-p.z)>radius+240){stage.scene.remove(g);g.children.forEach(o=>o.geometry.dispose());far.delete(k)}
  else if(hypot((i+.5)*CITY_TILE-p.x,(j+.5)*CITY_TILE-p.z)>radius)g.visible=false
 }
}
