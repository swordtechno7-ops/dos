
"use strict";
// Street level, from the Axis podium westwards. Local coordinates are metres
// east/north in the same projection as the road network. The two filling
// stations use the axis and dimensions of their respective canopy outlines.
const driveAvenue=['Axis Towers',-240,136,-1,'Chavchavadze Ave','Pin','აქსის თაუერსი'];
const fuelSites=[
 ...[[78390509,0],[1390416052,1]].map(([id,rom])=>{
  const p=VakeMap.canopyOutlines[id],a=p[0],b=p[1],c=p[rom?3:2];
  const u=atan2(a[1]-b[1],b[0]-a[0])+(rom?PI*.5:0);
  const l=hypot(a[0]-b[0],a[1]-b[1]),d=hypot(b[0]-c[0],b[1]-c[1]);
  return [(a[0]+c[0])/2,(a[1]+c[1])/2,u,rom?d:l,rom?l:d,rom]
 })
];
const blockKey=a=>Math.round(a[1])+'/'+Math.round(a[2]);
// Building records are joined by array identity so even adjacent wings
// that share a corner cannot inherit each other's material or shape.
const blockRecords=new Map(),buildingPlans=new Map(),buildingParts=new Map();
for(const [index,record] of Object.entries(VakeMap.buildingDetails)){
 const data=VakeMap.blocks[index];
 blockRecords.set(data,record);buildingPlans.set(record.osm,data);
 for(const part of record.parts||[])buildingParts.set(part.osm,part)
}
const bespoke=new Set(['874/-125','1769/117','-712/180','474/374']);
const localXZ=(x,z,a,u,d)=>[x+u*cos(a)+d*sin(a),z-u*sin(a)+d*cos(a)];
const fuelIslands=d=>[-.242*d,.242*d];
function citySolids(streets){
 const grid=new Map();
 const heights={Railing:1.1,Fountain:.6,Pump:4,Sign:5,Gate:9,Stand:5,'Site fence':2.2,'Bus stop':2.7};
 const add=(x,z,X,Z,type='Building',h=heights[type]||99)=>{
  const dx=X-x,dz=Z-z,len=dx*dx+dz*dz;
  if(len<.0001)return;
  const edge={x,z,dx,dz,len,type,h,l:min(x,X),r:max(x,X),b:min(z,Z),t:max(z,Z)};
  for(let i=floor((edge.l-9)/32);i<=floor((edge.r+9)/32);i++)
   for(let j=floor((edge.b-9)/32);j<=floor((edge.t+9)/32);j++){
    const key=i*8192+j;
    if(!grid.has(key))grid.set(key,[]);
    grid.get(key).push(edge)
   }
 };
 const box=(x,z,a,w,d,u=0,v=0,type)=>{
  const P=(s,t)=>localXZ(x,z,a,u+s*w*.5,v+t*d*.5);
  for(const s of [-1,1]){
   add(...P(s,-1),...P(s,1),type);add(...P(-1,s),...P(1,s),type)
  }
 };
 for(const a of VakeMap.blocks){
  if(bespoke.has(blockKey(a)))continue;
  if(a[2]<-592&&a[1]<-300){
   const X=[],Z=[];
   for(let i=1;i<a.length;i+=2){X.push(a[i]);Z.push(a[i+1])}
   const x=(min(...X)+max(...X))*.5,z=(min(...Z)+max(...Z))*.5;
   if(typeof inTurtleLake==='undefined'||!inTurtleLake(x,z))box(x,z,.17*sin(x),clamp((max(...X)-min(...X))*.79,4,19),clamp((max(...Z)-min(...Z))*.81,4,17));
   continue
  }
  for(let i=1;i<a.length;i+=2){const j=i+2>=a.length?1:i+2;add(a[i],a[i+1],a[j],a[j+1])}
 }
 for(const [x,z,a,w,d] of fuelSites){
  for(const v of fuelIslands(d))box(x,z,a,1.06,4.2,0,v,'Pump');
  box(x,z,a,1.53,.44,w*.5-1,d*.5-1,'Sign')
 }
 for(const p of barrierPieces(streets))add(p.x,p.z,p.X,p.Z,['Fence','Wall','Wall','Hedge'][p.kind],p.h);
 // Visible walls, atlas and collision edges all read the same local metres.
 for(const s of [-1,1]){
  box(-705+s*16.22,180.6,0,18.4,.68,0,0,'Railing')
 }
 // Only the visible rim is solid. The square stays open at every curb.
 for(let j=0;j<48;j++){
  const p=i=>[-705+7.66*cos(i*PI/24),232.8+7.66*sin(i*PI/24)];
  add(...p(j),...p(j+1),'Fountain')
 }
 stadiumSolids(add);yardSolids(add);artSolids(add);groundsSolids(add);detailSolids(add);
 box(-1085.6,138.6,-.123,34,1.3,0,0,'Gate');
 box(-1096,119.1,-.11,3.24,2.49);
 box(-741,174.4,-.092,7.29,4.78);
 box(906.8,-124.3,.253,63,18);
 return grid
}
function wallsAt(r,x,z){
 const grid=r.streets.solidGrid??=citySolids(r.streets);
 return grid.get(floor(x/32)*8192+floor(z/32))||[]
}
// Three overlapping circles model the car, including its corners in a turn.
// Resolve normal motion only. Road widths, junction radii and GPS snapping
// play no part in the collision and cannot push the driver back to a lane.
function facadeContact(r,x,z){
 const c=r.you,fx=sin(c.angle),fz=cos(c.angle),edges=[...wallsAt(r,x,z),...trunksAt(r,x,z)];
 const reach=c.slim?.34:.918,arm=c.slim?.44:1.338,sign=r.rev?-1:1;
 let impact=0,nx=0,nz=0,kind=null;
 for(let pass=0;pass<3;pass++){
  let moved=false;
  for(const w of edges){
   if(x<w.l-2.5||x>w.r+2.5||z<w.b-2.5||z>w.t+2.5)continue;
   for(let k=-1;k<=1;k++){
    const u=x+k*arm*fx-w.x,v=z+k*arm*fz-w.z,t=clamp((u*w.dx+v*w.dz)/w.len);
    let a=u-w.dx*t,b=v-w.dz*t,d2=a*a+b*b;
    const R=reach+(w.rad||0);if(d2>=R*R)continue;
    const dist=Math.sqrt(d2);
    if(dist<.0001)continue;
    a/=dist;b/=dist;
    if((a*(c.ground.x-x)+b*(c.ground.z-z)+dist)<-.012){a=-a;b=-b}
    const depth=R+.001-dist;
    x+=a*depth;z+=b*depth;moved=true;
    const speed=-sign*(a*sin(c.path)+b*cos(c.path))*c.v;
    if(speed>impact){impact=speed;nx=a;nz=b;kind=w.type}
   }
  }
  if(!moved)break
 }
 if(impact>0){
  if(impact>4.4&&r.impactCool<=0){
   r.strike(-2*nx,-2*nz,clamp(.035*impact),null);r.hitType=kind
  }
  const f=impact/max(.001,c.v);
  c.v*=clamp(1-f*f*1.24);
  if(c.v<.28)c.v=0;
  r.knock=0
 }
 return [x,z]
}
// How far the camera can back away from the driver. The line of sight starts at
// height y and rises with the slope, so it may pass over a low wall. Mesh
// fences never hide anyone.
function wallCamera(r,x,z,dx,dz,range,y=vakeY(x,z)+1.1,rise=.2){
 for(const w of wallsAt(r,x,z)){
  if(w.type==='Fence')continue;
  const det=dx*w.dz-dz*w.dx;
  if(abs(det)<.0001)continue;
  const s=((w.x-x)*w.dz-(w.z-z)*w.dx)/det;
  const t=((w.x-x)*dz-(w.z-z)*dx)/det;
  if(s>.12&&s<range+.38&&t>=0&&t<=1&&y+rise*s<vakeY(x+dx*s,z+dz*s)+w.h+.3)range=max(.6,s-.38)
 }
 return range
}

// Hand-set sign bands and view-through display windows. Each cell has a
// dark gutter so distant mip levels don't pull colour from a neighbour.
const avenueLettering=[
 ['არომატეკა    aromateque','#151414','#ffdf9c'],['Penti','#fff7e9','#be2046'],['TURKISH AIRLINES','#c51b2e'],
 ['AXIS TOWERS','#172634'],['პულმანი    pullman','#131d29'],['გორგია    GORGIA','#ea541c'],
 ['GPC     +','#294d88'],['AGROHUB','#111d20','#36da78'],['MEAMA  COLLECT','#1b1916','#fbebc9'],['RICO CREDIT','#006341'],
 ['Sakurami','#292527','#f2d6b1'],['GILICH','#f2eddb','#362721'],['CITY FITNESS','#21252d','#f9d550'],
 ['Chavchavadze Corner','#17212a'],['PM DENTAL','#2e8289'],['LAN SI','#e7d8cc','#1c1715'],
 ['ქართუ ბანკი    CARTU BANK','#1e3967','#f5d58b'],['PSP    აფთიაქი','#1356ae'],['ავერსი   AVERSI','#cd2334'],
 ['Pharmadepot','#006e6b'],['ტერაბანკი   terabank','#ef572a'],['D A P H A','#30281e','#ffdb95'],
 ['მედიათეკა   MEDIATHEKA','#f6eacc','#473423'],['ილია   /   ILIAUNI    E','#392e64'],['ILIAUNI    F','#392e64'],
 ['მრჩეველი    MRCHEVELI','#035789'],['WORKIN','#151818','#e6f265'],['Caffeine by WorkIn','#644331','#fff5cd'],
 ['L I V I N','#d8cbb0','#241f1c'],['Cinnamon','#70352a','#ffecca'],['SPAR','#ce2027'],['Printarea','#339abc'],
 ['FANSHOP.GE','#ac1429'],['TBC LEASING','#196a94'],['GFF     •     საქართველო','#1c2944'],
 ['CONNECT','#232329','#ffd20a'],['rompetrol','#fff7ea','#db3b16'],['EURO DIESEL','#192023','#ffcc26'],
 ['SUPER     98','#253743'],['PREMIUM     95','#066046'],['REGULAR     92','#206293'],['24 / 7','#202328','#ffd72a'],
 ['37მ  •  ჭავჭავაძის გამზ.','#16548c'],['39ა  •  ჭავჭავაძის გამზ.','#16548c'],['45   •  ჭავჭავაძის გამზ.','#16548c'],
 ['47   •  ჭავჭავაძის გამზ.','#16548c'],['47ა  •  ჭავჭავაძის გამზ.','#16548c'],['ვაკე','#b96839'],
 ['G E O R G I A','#fff6ef','#b81b34'],['აქსის თაუერსი','#172634'],['MEA','#d39c81','#302d29'],
 ['Mi Store     •     iTechnics','#29313c'],['გადახდა     PAY','#25272c','#fdd64b'],['კაფე     CHITI','#381f17','#f7e1b9'],
 ['თავისუფალია    P','#164698'],['Liberty','#c72932'],['İşbank','#0c418a'],['ვაკის პარკი    VAKE PARK','#194835'],
 ['ილიას სახელმწიფო უნივერსიტეტი','#322a56'],['ქართუ ჯგუფი     CARTU GROUP','#234070','#e9cd8a'],['AGROHUB   Bistro','#214934']
];
function avenueShopsPaint(){
 bake('avLetter',2048,2048,c=>{
  c.fillStyle='#1f2229';c.fillRect(0,0,2048,2048);
  avenueLettering.forEach(([text,bg,fg],i)=>{
   c.save();c.translate((i%4)*512,floor(i/4)*128);
   c.fillStyle=bg;c.fillRect(0,0,512,128);
   c.textAlign='center';c.textBaseline='middle';
   c.fillStyle=fg||'#fff8ec';
   const fine=[0,1,3,4,10,11,15,21,27,29].includes(i);
   c.font=(fine?'':'bold ')+(text.length>17?62:text.length>11?72:87)+'px '+([0,4,11,21,29].includes(i)?'Georgia, serif':'Arial, "DejaVu Sans", sans-serif');
   c.fillText(text,256,66,460);
   const g=c.createLinearGradient(0,0,0,128);g.addColorStop(0,'#f9fcfd29');g.addColorStop(.55,'#311a0000');g.addColorStop(1,'#00000038');
   c.fillStyle=g;c.fillRect(0,0,512,128);
   c.fillStyle='#ffffff51';c.fillRect(0,3,512,2);c.restore()
  })
 });
 // Display bays share perspective but have different furnishings. Warm
 // interiors, setback floors, reflections, fascia lights and price cards.
 bake('avWindow',2048,1024,c=>{
  const rand=rng(78241);
  for(let i=0;i<8;i++){
   c.save();c.translate((i%4)*512,floor(i/4)*512);
   c.beginPath();c.rect(0,0,512,512);c.clip();
   const rect=(t,x,y,w,h)=>{c.fillStyle=t;c.fillRect(x,y,w,h)};
   const poly=(t,...p)=>{c.fillStyle=t;c.beginPath();for(let j=0;j<p.length;j+=2)c.lineTo(p[j],p[j+1]);c.closePath();c.fill()};
   const gradient=(a,b,x,Y)=>{const g=c.createLinearGradient(0,x,0,Y);g.addColorStop(0,a);g.addColorStop(1,b);return g};
   const warm=i===0||i===2||i===5||i===7;
   rect(gradient('#242427',warm?'#b08560':'#7b8c90',0,400),0,0,512,512);
   rect(gradient('#141c26','#38302a',129,420),62,99,388,301);
   poly(gradient('#856f56','#211e1c',401,512),0,512,62,400,450,400,512,512);
   for(let j=0;j<13;j++){
    const u=256+(j-6)*53; // reflected ceiling ribs
    poly('#161c2459',u,0,256+(u-256)*.56,99,258+(u-256)*.56,99,u+3,0)
   }
   for(let j=0;j<4;j++){
    const x=47+136*j;
    rect('#302d2a',x-2,0,4,56);rect('#faedd3',x-23,56,46,5);
    const g=c.createRadialGradient(x,62,0,x,62,97);
    g.addColorStop(0,warm?'#ffd481ae':'#ffffff94');g.addColorStop(1,'#f7d89800');rect(g,x-97,0,194,163)
   }
   if(i===1||i===6){
    const kit=i===1;
    for(let j=0;j<3;j++){
     const x=100+j*156+(kit?0:4),y=140+(j%2)*19;
     const shirt=(kit?['#f1eee8','#ba1828','#f1eee8']:['#3b2528','#c09682','#ede2c9'])[j];
     rect('#dbb889',x-2,74,4,74);
     poly(shirt,x-31,y,x-68,y+25,x-53,y+64,x-42,y+51,x-42,y+174,x+42,y+174,x+42,y+51,x+53,y+64,x+68,y+25,x+31,y);
     for(const s of [-1,1])poly('#25181630',x+42*s,y+47,x+42*s,y+167,x+26*s,y+173);
     rect('#17192272',x-13,y,26,8);
     if(kit){
      c.font='bold 52px Arial';c.textAlign='center';c.fillStyle=j===1?'#faf5ef':'#b61d28';c.fillText(['7','10','22'][j],x,y+92)
     }
    }
    rect('#cfbea2',23,334,466,8);rect('#18161c',23,342,466,24)
   }else if(i===3||i===7){
    rect('#273342',47,118,421,197);
    for(let j=0;j<7;j++){
     rect('#a58560',57+j*68,117,4,201);
     rect('#ecc37c66',65+j*68,123,47,4)
    }
    for(const x of [138,351]){
     rect('#151c24',x-1,42,2,124);
     poly('#ffdd9c',x-42,185,x-27,153,x+27,153,x+42,185);
     rect(i===7?'#a3775b':'#65747b',x-86,249,172,86);
     rect('#b8a188',x-76,288,152,37);
     for(const s of [-1,1])rect('#211817',x+s*64,334,9,48)
    }
    rect('#515b56',226,324,66,68);
    for(let k=0;k<24;k++){
     const x=rand(180,339);poly('#486038',255,323,x,rand(172,311),x+21,rand(197,315))
    }
   }else if(i===5){
    for(let j=0;j<24;j++)rect(j%2?'#734f37':'#69452e',46+18*j,103,15,197);
    for(let j=0;j<3;j++){
     const x=101+j*151;
     rect('#17161c',x-1,44,3,129);poly('#ffdb94',x-25,196,x-9,169,x+9,169,x+25,196);
     rect('#31241c',x-30,222,61,64);
     for(let k=0;k<6;k++)rect('#fcf0bc88',x-23,230+k*8,rand(18,46),2)
    }
    rect('#dac4aa',47,295,421,9);rect('#3a2623',47,304,421,97);
    for(const x of [74,362]){
     rect('#2d2421',x,360,91,14);rect('#1d1715',x+39,374,11,72);
     rect('#bba883',x+34,335,13,25)
    }
   }else{
    for(let s=0;s<3;s++){
     const x=36+s*151;
     for(let j=0;j<4;j++){
      const y=173+j*62;
      rect('#2f281f',x,y,143,8);rect(warm?'#ffd395':'#d3edf5',x,y,143,3);
      for(let k=0;k<8;k++){
       const d=x+6+k*16,h=rand(19,45);
       const color=['#dca75a','#387d89','#cedadf','#bb573f','#dfc285','#f1e6d8'][floor(rand(0,6))];
       rect(i===0?'#ca9a63':color,d,y-h,13,h);rect('#f8f1d9cc',d+2,y-h*.67,10,8);
       if(i===0)rect('#ae895a',d+3,y-h-6,7,7)
      }
     }
     rect('#c2b799',x-4,114,3,250)
    }
    rect('#dfded4',73,356,271,14);rect('#736458',73,370,271,35)
   }
   rect(gradient('#9ac4df72','#41658418',0,440),0,0,512,512);
   for(let j=0;j<3;j++)poly('#d0ebff14',-50+196*j,512,160+196*j,0,205+196*j,0,-5+196*j,512);
   for(let j=0;j<8;j++){
    const x=j*75,h=rand(173,345);
    rect('#17384c20',x,h,61,365-h);
    for(let y=h+5;y<369;y+=23)rect('#91abc41e',x+4,y,50,9)
   }
   rect('#171719',0,494,512,18);rect('#1c2127',0,0,512,9);c.restore()
  }
 });
 bake('avOchre',8,8,c=>{c.fillStyle='#e95519';c.fillRect(0,0,8,8)});
 bake('avFuel',256,256,c=>{
  c.fillStyle='#1d2429';c.fillRect(0,0,256,256);
  c.fillStyle='#a7b8a5';c.fillRect(20,17,216,111);
  c.textAlign='right';c.font='bold 41px monospace';c.fillStyle='#253332';c.fillText('0.00',219,64);c.fillText('0.00',219,110);
  for(let i=0;i<3;i++){
   c.fillStyle=['#f6af16','#56a776','#cf442e'][i];c.fillRect(24+72*i,159,64,61);
   c.fillStyle='#151b23';c.font='bold 30px Arial';c.fillText(['92','95','98'][i],73+i*72,199)
  }
 })
}

// Face normals are oriented so lettering can be read from the street.
function retailPanel(b,o,id,u,y,d,w,h,flip=1,window=false){
 const U=id%4*.25,span=window?.5:.0625,V=1-(1+floor(id/4))*span;
 const at=o.at,a=u-flip*w/2,e=u+flip*w/2;
 b.quad(window?'avWindow':'avLetter',at(a,y,d),at(e,y,d),at(e,y+h,d),at(a,y+h,d),U+.0018,V+.0018,U+.2482,V+span-.0018,1.035)
}
function acrossPanel(b,o,id,u,y,d,w,h,s=1){
 const U=id%4*.25,V=1-(1+floor(id/4))*.0625;
 const at=o.at,l=d-w*.5*s,r=d+w*.5*s;
 b.quad('avLetter',at(u,y,l),at(u,y,r),at(u,y+h,r),at(u,y+h,l),U+.002,V+.002,U+.248,V+.0605,1.08)
}
function signBlade(b,o,id,u,y,d,w,h){
 o.box('avInk',u,y-.046,d,.17,h+.092,w+.081);
 for(const s of [-1,1])acrossPanel(b,o,id,u+s*.093,y,d,w,h,s)
}
function feet(o,u,d){
 const [x,y,z]=o.at(u,0,d);return vakeY(x,z)-y
}
// The shop front sits just forward of the host wall, with a return on
// each side of the recessed entrance and a pair of pulls on the doors.
function storefront(b,o,id,u,d,w,kind,lite,flip=1,blade=false){
 const {box,at}=o,y=feet(o,u,d),l=u-w/2,r=u+w/2,glass=d-flip*.16;
 const trim=[0,10,11,21,27,29].includes(id)?'avTan':id===25||id===17?'avSilver':'avInk';
 const h=w>10?3.03:2.8,H=clamp(w*.135,.79,1.21);
 const door=clamp(w*.307,1.48,2.44);
 box('avInk',u,y-1.1,d,w,h+1.09,.14,.74);
 const span=(w-door)*.5;
 for(let s of [-1,1]){
  const x=u+s*(door+span)*.5;
  retailPanel(b,o,kind,x,y-.05,glass,span,h+.05,flip,true);
  box(trim,x+s*span*.5,y-.55,glass-.03*flip,.145,h+.72,.25);
  box(trim,x,y-.26,glass-.032*flip,span,.49,.14);
  if(!lite&&span>3.15)box(trim,x,y+.07,glass,.064,h,.116);
  box('avSilver',u+s*door*.25,y+.02,d-flip*.113,door*.5,h-.38,.05);
  o.face('avGlass1',u+s*door*.25-door*.25+.051,u+s*door*.25+door*.25-.051,y+.11,y+h-.48,d-flip*.154,.124,.217,.77);
  box(trim,u+s*door*.5,y-.1,d-flip*.194,.11,h+.14,.255);
  if(!lite){
   box('avSilver',u+s*.115,y+.75,d-flip*.261,.044,.91,.063);
   box('avSilver',u+s*door*.24,y+1.14,d-flip*.171,.4*door,.043,.041);
   box('avGlow',x,y+h-.077,d-flip*.28,span*.84,.073,.116)
  }
 }
 box('avInk',u,y+h-.056,d-flip*.2,w+.02,H+.12,.5);
 retailPanel(b,o,id,u,y+h,d-.466*flip,min(w-.08,H*5.23),H,flip);
 box(trim,u,y+h+H,d-.47*flip,w+.16,.132,1.14);
 if(!lite)box('avGlow',u,y+h+H-.011,d-.928*flip,w-.31,.031,.054);
 if(blade)signBlade(b,o,id,l+.49,y+h+.02,d-1.27*flip,2.26,.66);
 if(!lite&&w>8.2){
  for(const s of [-1,1]){
   const x=u+s*(w*.5-.55),v=d-flip*.69,Y=feet(o,x,v);
   box('avInk',x,Y-.04,v,.65,.76,.68);
   box('avGreen',x,Y+.64,v,.572,.56,.55,.81);
   box('avGreen',x,Y+1.19,v,.405,.25,.39)
  }
 }
}
// Follow the elevation field rather than laying a flat forecourt through a
// slope. This also makes shallow driveways meet the neighbouring sidewalk.
function forecourt(b,o,l,r,d,D,mat='avPavement',lift=.108,tint=.89,scale=4.34){
 const m=Math.ceil((r-l)/4.8),n=Math.ceil((D-d)/4.8);
 const P=(u,v)=>{const [x,,z]=o.at(u,0,v);return [x,vakeY(x,z)+lift,z]};
 for(let i=0;i<m;i++)for(let j=0;j<n;j++){
  const x=mix(l,r,i/m),X=mix(l,r,(i+1)/m),z=mix(d,D,j/n),Z=mix(d,D,(j+1)/n);
  b.quad(mat,P(x,z),P(X,z),P(X,Z),P(x,Z),x/scale,z/scale,X/scale,Z/scale,tint)
 }
}
function serviceStation(b,site,lite){
 const [x,z,a,w,d,rom]=site,o=avenuePart(b,x,z,a),{box,at}=o,id=rom?36:35;
 const accent=rom?'avOchre':'avYellow',trim=rom?'avCream':'avInk';
 const h=5.04;
 if(rom){
  const way=92222738,P=planLoop(way),q=facadeLine(b,P.at(-2),P.at(-1),.055);
  const ground=q.at(0,0)[1];
  planShell(b,way,ground,-1.25,4.85,'avSteel',.8);
  for(const [m,bottom,height,width] of [['avCream',3.9,.87,.112],['avOchre',4.6,.21,.132]])wallStrips(b,P,ground+bottom,height,m,width);
  q.face('avGlass1',-q.w/2,q.w/2,-.29,3.89,-.03,1.13,.52);
  storefront(b,q,36,0,-.117,10.8,2,lite);
  for(const s of [-1,1]){
   q.box('avCream',s*8.39,-.61,-.081,.28,4.5,.16);
   retailPanel(b,q,41,s*6.78,2.34,-.069,2.25,.77)
  }
 }
 forecourt(b,o,-w/2-1.76,w/2+1.93,-d/2-3.76,d/2+3.21,'paddock',.136,.98,8);
 forecourt(b,o,-w*.5,w*.5,-d*.5,d*.5,'paddock',.149,.77,7);
 box('avSilver',0,h,0,w,.29,d);
 box(trim,0,h+.19,0,w+.11,.94,d+.13);
 box(accent,0,h+.17,0,w+.17,.128,d+.2);
 box(accent,0,h+1.1,0,w+.17,.13,d+.19);
 box('avSteel',0,h+1.22,0,w-.32,.04,d-.32);
 for(const s of [-1,1]){
  retailPanel(b,o,id,0,h+.33,-s*(d/2+.079),4.37,.74,s);
  acrossPanel(b,o,id,s*(w/2+.074),h+.33,s*1.4,4.46,.74,s);
  box('avGlow',s*(w*.5-.26),h-.05,0,.132,.09,d-.5);
  for(let j=-2;j<=2;j++)box('avGlow',s*w*.259,h-.069,j*d*.185,.54,.104,1.18)
 }
 // Islands run down the centre only. Both lanes under the canopy stay open.
 for(const v of fuelIslands(d)){
  const y=feet(o,0,v)+.15;
  box('avSteel',0,y-.25,v,1.12,.47,4.31);
  box(accent,0,y+.141,v,1.14,.097,4.31);
  box(trim,0,y+.2,v-.85,.57,h-y,.62);
  box(accent,0,y+2.76,v-.85,.63,.36,.66);
  box('avRubber',0,y+.23,v+.52,.68,1.98,1.14);
  box('avSilver',0,y+.92,v+.52,.71,1.06,1.18);
  box(accent,0,y+2.11,v+.52,.96,.22,1.61);
  for(const s of [-1,1]){
   box('avSteel',0,y+.22,v+1.86*s,.14,1.034,.14);
   box(accent,0,y+.94,v+1.86*s,.15,.17,.15);
   const img=(u,h)=>at(s*.373,y+h,v+.52+u*s);
   b.quad('avFuel',img(-.46,1.09),img(.46,1.09),img(.46,1.96),img(-.46,1.96));
   acrossPanel(b,o,52,s*.358,y+.54,v+.52,.97,.34,s);
   box('avInk',0,y+3.24,v-.85,.69,.72,1.43);
   acrossPanel(b,o,id,s*.356,y+3.36,v-.85,1.39,.43,s);
   if(!lite){
    for(let t of [-1,1]){
     const hose=k=>at(s*(.365+.13*sin(k*PI)),y+2.14-1.18*k-1.07*sin(k*PI),v+.52+t*(.73+.25*sin(k*PI)-.24*k));
     for(let j=0;j<7;j++)avBeam(b,'avRubber',hose(j/7),hose((j+1)/7),.029);
     box(t<0?'avRed':'avPine',s*.383,y+.83,v+.52+t*.48,.087,.33,.109)
    }
   }
   forecourt(b,o,s*w*.429-.061,s*w*.429+.061,v-2.21,v+2.21,'stripe',.165)
  }
 }
 const u=w*.5-1,v=d*.5-1,y=feet(o,u,v);
 box('avInk',u,y-.36,v,1.54,6.99,.44);
 box(accent,u,y+6.55,v,1.62,.19,.5);
 for(let s of [-1,1]){
  const p=v-s*.236;
  retailPanel(b,o,id,u,y+5.87,p,1.5,.581,s);
  for(let j=0;j<4;j++)retailPanel(b,o,37+j,u,y+2.58+j*.77,p,1.46,.54,s);
  retailPanel(b,o,41,u,y+1.31,p,1.43,.54,s)
 }
}

// Cartu Bank and the clinic have different elevations and bay spacing.
// Keep the rhythm of the windows readable even when balconies simplify.
function mixedFronts(b,i,j,lite){
 if(j===1&&i<=-7&&i>=-9)parkLink(b,i,lite);
 const mine=(x,z)=>floor(x/112)===i&&floor(z/112)===j;
 for(const site of fuelSites)if(mine(...site))serviceStation(b,site,lite);
 if(mine(-487.3,233.4)){
  const o=avenuePart(b,-487.3,233.4,.22);
  storefront(b,o,14,-16,-8.39,9.42,4,lite,1,true);
  storefront(b,o,15,54.33,-8.39,9.04,6,lite);
  forecourt(b,o,-59.5,59.5,-16.44,-8)
 }
 if(mine(-526,171))storefront(b,facadeLine(b,[-518.8,173.5],[-532.4,175.3],.12),50,0,-.041,9.24,0,lite);
 if(mine(-688,279)){
  const o=avenuePart(b,-683.7,273.3,.452);
  storefront(b,o,18,-22.33,-.6,11.42,4,lite,1,true);
  storefront(b,o,19,-11.64,-.6,9.43,4,lite);
  storefront(b,o,17,27.33,-.6,11.93,4,lite,1,true);
  forecourt(b,o,-37,38,-6.2,1)
 }
 if(mine(-634,260)){
  const o=avenuePart(b,-636.1,261.9,.451);
  storefront(b,o,21,0,-5.53,8.36,5,lite)
 }
 if(mine(-743,251)){
  const o=avenuePart(b,-742.6,250.86, -1.34);
  storefront(b,o,20,0,-.94,9.26,3,lite,1,true)
 }
 if(mine(-740,175)){
  const o=avenuePart(b,-741,174.4,-.092);
  o.box('wood',0,-.7,0,7.29,4.51,4.78);
  o.box('avPine',0,3.78,0,7.84,.17,5.06);
  storefront(b,o,53,0,2.47,6.85,5,lite,-1)
 }
}
// Keep the entrances, refuelling lanes and new courtyards clear of
// procedurally scattered trees and generic signboards.
function bespokeLot(x,z){
 if(x< -1507&&x> -1561&&z> -33&&z<11||x> -364&&x< -328&&z>208&&z<258)return true;
 if(x> -1122&&x< -1048&&z>128&&z<153||x> -1290&&x< -1230&&z>96&&z<134)return true;
 if(x> -635&&x< -585&&z>119&&z<151||x>-748&&x<-735&&z>166&&z<178)return true;
 return false
}

// Pins show premises. Directions end on the correct side of the approach
// street. Forecourt starts are separate from through-traffic destinations.
// Each stop has an actual OSM node. The car spawns on an approach lane,
// while the marker and the source link point to the premises themselves.
const retailStops=[
 ['Liberty Bank',1678756490,1,'Chavchavadze Ave','Shops','ლიბერთი ბანკი 365 ATM ბანკომატი ჭავჭავაძე','74 Chavchavadze Ave'],
 ['SPAR',10824498705,-1,'Tamarashvili Ave','Shops','სპარი სუპერმარკეტი supermarket groceries თამარაშვილი','1 Tamarashvili St'],
 ['Nikora',10824498805,-1,'Tamarashvili Ave','Shops','ნიკორა სუპერმარკეტი supermarket groceries თამარაშვილი ATM ბანკომატი','3 Tamarashvili St'],
 ['SPAR · Vake Park',13931511201,-1,'Giorgi Tsereteli Exit','Shops','სპარი supermarket groceries სუპერმარკეტი ჭავჭავაძე ვაკის პარკი','47 Chavchavadze Ave'],
 ['Nikora · Chavchavadze',4479153094,1,'Soliko Khabeishvili St','Shops','ნიკორა supermarket groceries სუპერმარკეტი ჭავჭავაძე ბანკომატი ATM TBC','75 Chavchavadze Ave'],
 ['Zoo Shop',10949007407,-1,'Tamarashvili Ave','Shops','ზოომაღაზია ზოო pet TBC ATM ბანკომატი თამარაშვილი','1 Tamarashvili St'],
 ['BasisBank',10680640785,-1,'Tamarashvili Ave','Shops','ბაზისბანკი ბაზის ბანკი Basis Bank ATM ბანკომატი'],
 ['Connect',411668849,1,'Qipshidze St','Fuel','ქონექთი Kipshidze petrol gas station ბენზინი',0],
 ['Rompetrol',878258736,-1,'Chavchavadze Ave','Fuel','რომპეტროლი petrol gas station ბენზინი',1],
 ['Aromateque',12424511401,-1,'Chavchavadze Ave','Shops','არომატეკა perfume Axis Towers','37m Chavchavadze Ave'],
 ['FanShop.ge',11940712692,1,'Chavchavadze Ave','Shops','ფანშოპი football stadium'],
 ['Meama Collect',10998482655,1,'Chavchavadze Ave','Shops','მეამა coffee cafe'],
 ['Caffeine by WorkIn',13250554306,-1,'Chavchavadze Ave','Shops','ვორქინი coffee cafe'],
 ['Turkish Airlines',10817138775,-1,'Chavchavadze Ave','Shops','თურქეთის ავიახაზები Axis Towers','37m Chavchavadze Ave'],
 ['Penti',13470495001,-1,'Chavchavadze Ave','Shops','პენტი Axis Towers','Axis Towers · Level −1'],
 ['Sakurami',11602960754,-1,'Chavchavadze Ave','Shops','საკურამი Chavchavadze Corner'],
 ['Gilich',11602960756,-1,'Chavchavadze Ave','Shops','გილიჩი jewelry'],
 ['Rico Credit',10998482654,1,'Chavchavadze Ave','Shops','რიკო კრედიტი'],
 ['İşbank',4753112324,1,'Chavchavadze Ave','Shops','ისბანკი isbank'],
 ['Cartu Bank',994385444,-1,'Chavchavadze Ave','Shops','ქართუ ბანკი','39a Chavchavadze Ave'],
 ['PSP',10817099406,-1,'Tamarashvili Ave','Shops','პსპ აფთიაქი pharmacy','41 Chavchavadze Ave'],
 ['Aversi',590475035,-1,'Tamarashvili Ave','Shops','ავერსი აფთიაქი pharmacy','41 Chavchavadze Ave'],
 ['Pharmadepot',11016222862,-1,'Tamarashvili Ave','Shops','ფარმადეპო აფთიაქი pharmacy'],
 ['Terabank',4273434091,-1,'Tamarashvili Ave','Shops','ტერაბანკი'],
 ['Chiti',12348033401,1,'Chavchavadze Ave','Shops','ჩიტი cafe'],
 ['Livin',11288930021,-1,'Chavchavadze Ave','Shops','ლივინი'],
 ['Cinnamon',12348289501,-1,'Chavchavadze Ave','Shops','სინამონი cafe'],
 ['Mrcheveli',11288930027,-1,'Chavchavadze Ave','Shops','მრჩეველი clinic medical','47a Chavchavadze Ave'],
 ['Mediatheka',3714941475,1,'Chavchavadze Ave','Shops','მედიათეკა library'],
 ['Printarea',11288930035,-1,'Giorgi Tsereteli Exit','Shops','პრინტარეა copy print','47 Chavchavadze Ave'],
 ['WorkIn',12603816301,-1,'Chavchavadze Ave','Shops','ვორქინი coworking','47 Chavchavadze Ave'],
 ['Mea',13063095801,1,'Chavchavadze Ave','Shops','მეა cosmetics'],
 ['Dapha',11602960748,-1,'Tamarashvili Ave','Shops','დაფა restaurant'],
 ['Lan Si',11602960753,-1,'Chavchavadze Ave','Shops','ლან სი beauty','39 Chavchavadze Ave'],
 ['PM Dental',12053399011,-1,'Chavchavadze Ave','Shops','პმ დენტალი dentist','39 Chavchavadze Ave']
].map(([name,id,dir,road,type,terms,detail])=>{
 const [,x,z]=VakeMap.premises[id];
 return [name,x,z,dir,road,type,terms,detail,id]
});
function retailSpawn(item){
 const [name,,,,,type,,index]=item;
 if(type!=='Fuel')return null;
 const [x,z,a,w,d,rom]=fuelSites[index];
 const [X,Z]=localXZ(x,z,a,rom?2.49:2.63,-d*.47);
 return {x:X,z:Z,angle:a,name}
}

function sidewalkCafe(b,o,x,z,lite){
 const {box,at}=o,y=feet(o,x,z)+.1;
 // Wooden tables, bent steel legs and canvas shade.
 for(const s of [-1,1]){
  const u=x+s*1.55;
  box('wood',u,y+.76,z,.92,.073,.9);
  box('avInk',u,y,z,.093,.76,.093);
  box('avInk',u,y,z,.49,.06,.48);
  for(const k of [-1,1]){
   box('wood',u,y+.46,z+k*.81,.52,.077,.48);
   box('wood',u,y+.63,z+k*1.01,.52,.34,.081);
   for(const h of [-1,1])box('avInk',u+h*.201,y-.035,z+k*.82,.041,.79,.067)
  }
  if(!lite){
   box('avCream',u+.14,y+.83,z,.118,.16,.12);
   box('avPine',u-.12,y+.83,z+.12,.096,.24,.087)
  }
 }
 box('avTan',x,y-.012,z,.07,3.32,.071);
 box('avSteel',x,y-.02,z,.536,.114,.51);
 const tip=at(x,y+3.27,z),pt=(j,drop)=>at(x+2.68*cos(j*PI/4),y+2.56-drop,z+1.69*sin(j*PI/4));
 for(let j=0;j<8;j++){
  b.quad('avCream',pt(j,0),pt(j+1,0),tip,tip,0,0,1,1,.91+.08*sin(j));
  b.quad('avTan',pt(j,.16),pt(j+1,.16),pt(j+1,0),pt(j,0));
  if(!lite)avBeam(b,'avSteel',pt(j,.02),tip,.036)
 }
}
// The two-way public transport corridor beside Vake Park is visible and
// traversable in free drive. Car navigation stays on the mapped public lanes.
const parkTransit=[[-976.2,180.8],[-962.2,183.9],[-954.9,185.1],[-912.1,190.3],[-823.4,201.9],[-816.1,202.8],[-786.1,206.4],[-758.4,209.8],[-738.9,210.7],[-685,210.6],[-575.3,211]];
function transitZ(x){return avenueZ(x,parkTransit)}
function inBusway(x,z){return x> -974&&x< -578&&abs(z-transitZ(x))<3.29}
function parkLink(b,i,lite){
 const l=max(i*112,-974.8),r=min(i*112+112,-758.35);
 if(l>=r)return;
 const Z=transitZ,P=(x,k,h)=>[x,vakeY(x,Z(x)+k)+h,Z(x)+k];
 for(let x=l;x<r;x+=3.2){
  const X=min(x+3.2,r);
  const band=(mat,u,v,y,scale=1)=>b.quad(mat,P(x,u,y),P(x,v,y),P(X,v,y),P(X,u,y),.05,x/scale,.95,X/scale);
  band('road',-3.56,3.54,.158,19);
  band('avYellow',-.075,.075,.179);
  band('stripe',3.06,3.17,.18);
  band('avPavement',3.56,7.46,.21,4);
  band('cityCurb',3.52,3.72,.229);
  b.quad('cityCurb',P(x,3.52,-.21),P(X,3.52,-.21),P(X,3.52,.23),P(x,3.52,.23));
  if(x< -816&&x> -957){
   band('avYellow',-3.41,-3.29,.19)
  }
 }
 for(let x of [-959,-914,-873,-832,-791]){
  if(x<l||x>=r)continue;
  const a=atan2(6,Z(x+3)-Z(x-3));
  for(let k of [-1,1]){
   const Q=(u,v)=>P(x+v*k,1.71*k-u*k,.197);
   b.quad('avBusPaint',Q(-1.15,-2),Q(1.15,-2),Q(1.15,2),Q(-1.15,2))
  }
  const t=avenuePart(b,x,Z(x)+4.41,a);
  t.box('avInk',0,-.34,0,.14,7.06,.14);
  t.box('avSteel',1.42,6.69,0,2.98,.112,.118);
  t.box('avGlow',2.75,6.62,0,.77,.094,.27);
  if(x!==-873)cityTree(b,x+3,Z(x+3)+5.9,11.4+sin(x),abs(x),lite)
 }
}

