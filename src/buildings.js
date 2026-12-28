
"use strict";
// The map, wall mesh, ground contacts and sight lines share one set of metre
// coordinates. Way/part IDs survive changes to the order of the map extract.
// Wall outlines are measurements from the map. Floor heights, reveals,
// openings and paint values are estimates from street and project photos.
const vakeFinishes={
 Shadow:'#20272d', Slate:'#59616b', WarmBrick:'#ad7450', Corten:'#99452e',
 Limestone19:'#e6d5b9', Porcelain:'#f7f3eb', Pearl:'#d3d7d4', Smoke:'#363e44',
 Teal:'#6b9c99', Gold19:'#e1bc7a', BankBand:'#16385b', Coral:'#d88a72'
};
function facadePaint(){
 for(const [key,col] of Object.entries(vakeFinishes)){
  bake('av'+key,128,128,(c,w,h)=>{
   c.fillStyle=col;c.fillRect(0,0,w,h);
   const rand=rng(1493);
   for(let i=0;i<3300;i++){
    c.fillStyle=rand()<.4?'#07425a09':'#ffd4b014';
    c.fillRect(rand(0,w),rand(0,h),rand(1,2.6),rand(.5,2))
   }
   if(key==='Corten'||key==='WarmBrick'){
    for(let i=0;i<h;i+=8){
     c.fillStyle='#27180d39';c.fillRect(0,i,w,1);
     for(let k=0;k<w;k+=32)c.fillRect(k+(i%16?16:0),i,1,8)
    }
   }else{
    c.fillStyle='#1d23231c';c.fillRect(0,0,1,h);c.fillRect(0,0,w,1)
   }
  },false,true)
 }
 // Clear shop podium glazing, viewed from the street. No generated
 // advertisements behind the glass. Reflections use the existing street art.
 for(const [index,tint] of ['#253753','#5687a9','#689993','#405375'].entries()){
  bake('avCurtain'+index,1024,512,(c,w,h)=>{
   const img=art.facades;
   c.save();c.translate(w,0);c.scale(-1,1);
   c.drawImage(img,0,0,img.width*.499,img.height*.495,0,0,w,h);c.restore();
   c.globalAlpha=.73;c.fillStyle=tint;c.fillRect(0,0,w,h);c.globalAlpha=1;
   const g=c.createLinearGradient(0,0,0,h);
   g.addColorStop(0,'#c0e5f762');g.addColorStop(.48,'#dfe9f513');g.addColorStop(1,'#00112988');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   let rand=rng(5082+index);
   for(let u=0;u<12;u++)for(let j=0;j<4;j++){
    const x=u*w/12,y=j*128;
    c.fillStyle=rand()<.46?'#26353e20':'#bad9e214';c.fillRect(x,y,w/12,128);
    c.fillStyle='#18202bbb';c.fillRect(x,y,2,128);c.fillRect(x,y,w/12,2);
    c.fillStyle='#daf7fe5e';c.fillRect(x+2,y,1,128);c.fillRect(x,y+2,w/12,1);
    if(index===3&&rand()<.37){
     c.fillStyle='#dcc38955';c.fillRect(x+3,y+2,w/12-4,71);
     for(let k=4;k<70;k+=4)c.fillRect(x+4,y+k,w/12-6,.8)
    }
   }
  },false,true)
 }
 // Older masonry flats on the approach from the west, with neutral plaster.
 bake('avFlats',768,768,(c,w,h)=>{
  const img=art.facades;
  c.filter='saturate(42%)';c.drawImage(img,2,img.height*.5+2,img.width*.5-4,img.height*.5-4,0,0,w,h);c.filter='none';
  c.fillStyle='#c3b8a71c';c.fillRect(0,0,w,h)
 },false,true)
}
function wallFinish(info,h){
 if(info.colour==='coral')return 'avCoral';
 if([92113708,92113712,92113715,92113925,35282955].includes(info.osm))return 'avFlats';
 if(info.use==='university')return 'avClassical';
 if(info.use==='office')return 'avGlass2';
 return h>39?'cityWall1':'avFlats'
}
function planLoop(id){
 if(buildingParts.has(id))return buildingParts.get(id).outline;
 const a=buildingPlans.get(id),out=[];
 for(let i=1;i<a.length;i+=2)out.push([a[i],a[i+1]]);
 return out
}
// Span direction runs from left to right for a driver looking at this face.
// Its outward normal is negative local depth.
function facadeLine(b,[x,z],[X,Z],outside=0){
 const a=atan2(z-Z,X-x),w=hypot(X-x,Z-z);
 const o=avenuePart(b,(x+X)/2-outside*sin(a),(z+Z)/2-outside*cos(a),a);
 return {...o,w,a}
}
function loopArea(P){
 let a=0;
 for(let i=0;i<P.length;i++){const [x,z]=P[i],[X,Z]=P[(i+1)%P.length];a+=x*Z-X*z}
 return .5*a
}
// Ear clipping keeps the roof inside stepped and concave footprints.
function planCap(b,mat,P,y,tone=1){
 let ring=loopArea(P)<0?P.slice().reverse():P.slice();
 const cross=([x,z],[u,v],[m,n])=>(u-x)*(n-z)-(v-z)*(m-x);
 const Q=([x,z])=>[x,y,z];
 while(ring.length>2){
  let cut=false;
  for(let j=0,l=ring.length;j<l;j++){
   const A=ring[(j+l-1)%l],B=ring[j],C=ring[(j+1)%l];
   const s=cross(A,B,C);if(s<-.00001)continue;
   if(s>.00001){
    if(ring.some(p=>p!==A&&p!==B&&p!==C&&cross(A,B,p)>=-.00001&&cross(B,C,p)>=-.00001&&cross(C,A,p)>=-.00001))continue;
    b.quad(mat,Q(A),Q(B),Q(C),Q(C),0,0,1,1,tone)
   }
   ring.splice(j,1);cut=true;break
  }
  if(!cut)break
 }
}
function planShell(b,id,base,low,top,material,repeats=1,cap='avSlate',tone=1){
 const P=planLoop(id);
 for(let i=0;i<P.length;i++){
  const [x,z]=P[i],[X,Z]=P[(i+1)%P.length],w=hypot(X-x,Z-z);
  const L=low<0?min(vakeY(x,z),vakeY(X,Z),base)+low:base+low,H=base+top;
  const mat=typeof material==='function'?material(w,i):material;
  b.quad(mat,[x,L,z],[X,L,Z],[X,H,Z],[x,H,z],0,0,max(.05,w/16),repeats,tone)
 }
 if(cap)planCap(b,cap,P,base+top)
}
function datum(id){
 const P=planLoop(id);return vakeY(P.reduce((t,p)=>t+p[0],0)/P.length,P.reduce((t,p)=>t+p[1],0)/P.length)
}
function wallStrips(b,P,y,H,mat,width,tone=1){
 const s=Math.sign(loopArea(P));
 for(let k=0;k<P.length;k++){
  const [x,z]=P[k],[X,Z]=P[(k+1)%P.length],w=hypot(X-x,Z-z);
  if(w<.01)continue;
  const u=s*(Z-z)/w*width,v=s*(x-X)/w*width;
  const p=(a,h,d)=>[mix(x,X,a)+u*d,y+h,mix(z,Z,a)+v*d];
  b.quad(mat,p(0,0,1),p(1,0,1),p(1,H,1),p(0,H,1),0,0,w/3,.16,tone);
  b.quad(mat,p(0,H,0),p(1,H,0),p(1,H,1),p(0,H,1),0,0,w/3,.15,tone)
 }
}
function mappedBuilding(b,data,lite){
 const rec=blockRecords.get(data);
 if(!rec)return false;
 const id=rec.osm;
 switch(id){
  case 1238414235:case 1238414236:case 92222738:case 92024808:case 363278131:return true; // drawn beside the gate, pumps, tram or pool
  case 692241017:return true; // Axis podium is drawn with the tower tile.
  case 1254649121:case 1238414265:case 56844658:case 35282969:case 61957253:case 1238414234:case 367584044:
   return true; // drawn at the centre of the measured plan below
  case 35282955:screenHouse(b,lite);return true;
  case 92113925:whiteArches(b,lite);return true;
  case 92024806:libertyTower(b,lite);return true;
  case 1237384690:verticalOffice(b,lite);return true;
  case 92036849:cornerOffice(b,lite);return true;
  case 432717173:bank72(b,lite);return true;
  case 35282829:longTerrace(b,lite);return true;
  case -17268142:archedResidence(b,lite);return true;
  case 218562673:{
   const base=datum(id);planShell(b,id,base,-.6,17,'avCoral');
   const P=planLoop(id);
   for(let j=0;j<5;j++)wallStrips(b,P,base+.32+j*3.34,.19,'avLimestone19',.095);
   for(let k=0;k<P.length;k++){
    const o=facadeLine(b,P[k],P[(k+1)%P.length]),Y=base-o.at(0,0)[1];
    for(let d=1.55;d<o.w-1.1;d+=3.18)for(let j=0;j<5;j++)
     o.face('avGlass2',d-o.w/2-.81,d-o.w/2+.81,Y+.94+j*3.34,Y+3+j*3.34,-.049,.076,.26)
   }return true
  }
 }
 return false
}
function frontageTile(b,i,j,lite){
 const mine=(x,z)=>floor(x/112)===i&&floor(z/112)===j;
 if(mine(-597,244))cartuBlock(b,lite);
 if(mine(-1008.1,210.5))domus47(b,lite);
 if(mine(-1049,192.3))clinic47a(b,lite);
 if(mine(-946.5,205.8))iliaWest(b,lite);
 if(mine(-616,134.2))parkLibrary(b,lite);
 if(mine(-1255,114.2))footballOffice(b,lite);
 if(mine(-1021,102))leaseBuilding(b,lite)
}

// Axis Towers. The four-storey plinth, service wing, open passage and low
// retail wing have separate outlines. The hotel door is on the curved west
// side. Penti and the other basement tenants are on the directory only.
function axisTowers(b,lite){
 const base=vakeY(-281.95,166);
 const plinth=1301768753;
 for(const id of [plinth,1301768752,1536675902]){
  const h=id===plinth?16.17:id===1536675902?8.62:4.67,P=planLoop(id);
  planShell(b,id,base,-3,h,'avCurtain0',h/14);
  wallStrips(b,P,base+h-.38,.43,'avShadow',.13);
  for(let j=1;j<buildingParts.get(id).levels;j++)wallStrips(b,P,base+j*4.08,.114,'avSmoke',.062)
 }
 planShell(b,1536675901,base,4.15,4.67,'avShadow');
 const o=facadeLine(b,[-304,170.9],[-259.9,161.1],.06),{w,box,face}=o,Y=base-o.at(0,0)[1];
 // Continuous panes around the lit lobby. No invented shop modules.
 const a=w*.5;
 face('avCurtain3',-a,a,Y-.87,Y+16.06,-.02,1.854,1.265,.93);
 for(let k=0;k<=22;k++){
  const u=-a+w*k/22;
  box('avShadow',u,Y-1.55,-.082,.095,17.8,.13);
  if(!lite)box('avSteel',u+.038,Y+.11,-.161,.018,15.82,.019)
 }
 for(let j=1;j<=4;j++)box('avShadow',0,Y+j*4.02,-.115,w,.107,.149);
 box('avShadow',0,Y+4.26,-.79,w+.12,.18,1.62);
 for(let k=-10;k<=10;k++)box('avGlow',2*k,Y+4.216,-1.28,.19,.064,.16);
 storefront(b,o,2,-4.08,-.26,7.15,3,lite);
 storefront(b,o,0,3.54,-.26,7.74,0,lite);
 // The mapped entrance node is the centre of the tall portal.
 const u=12.545;
 box('avShadow',u,Y-.48,-.113,8.35,7.74,.186);
 for(let s of [-1,1]){
  retailPanel(b,o,s<0?49:3,u+s*2.08,Y+5.85,-.257,4.08,.95);
  retailPanel(b,o,7,u+s*2.824,Y+.25,-.281,2.32,2.6,1,true);
  box('avGold19',u+3.96*s,Y,-.373,.057,5.91,.114)
 }
 shopDoor(b,o,u,Y,-.217,3.22,3.28,'avGold19');
 face('avCurtain3',u-3.93,u+3.93,Y+3.12,Y+5.81,-.24,.377,.24);
 box('avGold19',u,Y+5.71,-.364,8,.082,.12);
 retailPanel(b,o,7,19.33,Y+3.19,-.294,5.15,1.02);
 shopDoor(b,o,19.33,Y,-.11,3.41,3.21,'avGreen');
 retailPanel(b,o,3,14.71,Y+13.6,-.179,8.22,1.12);
 retailPanel(b,o,42,-20.13,Y+2.28,-.224,3.6,.86);
 box('avShadow',-11.14,Y-.33,-.29,4.39,4.61,.36);
 for(let j=0;j<6;j++)retailPanel(b,o,[3,7,6,5,1,51][j],-11.14,Y+3.39-j*.537,-.489,4.24,.521);
 forecourt(b,o,-a,a,-9,0);
 const [hx,hz]=VakeMap.doorways[12057362095],hotel=avenuePart(b,hx-.56,hz,1.96);
 shopDoor(b,hotel,0,.01,-.17,4.21,3.49,'avSteel');
 hotel.box('avShadow',0,3.42,-.223,9.44,1.16,.73);
 retailPanel(b,hotel,4,0,3.48,-.614,8.17,1.03);
 hotel.box('avSmoke',0,4.58,-1.41,10.6,.31,3.91);
 for(let u of [-4.4,4.4])hotel.box('avInk',u,-.77,-2.89,.17,5.37,.17);
 forecourt(b,hotel,-4.81,4.81,-6,.19);
 for(const [id,cap,stone] of [[692241012,1301768750,false],[692241014,1301768751,true]]){
  const P=planLoop(id),C=planLoop(cap);
  const X=C.reduce((t,p)=>t+p[0],0)/C.length,Z=C.reduce((t,p)=>t+p[1],0)/C.length;
  const floorCount=buildingParts.get(id).levels-4,dy=(143.7-16.17)/floorCount;
  const first=atan2(P[1][1]-P[0][1],P[1][0]-P[0][0]);
  // Rotate around the mapped top-floor core, keeping the actual cut corners.
  for(let n=0;n<floorCount;n++){
   const t=(stone?1:-1)*n*PI/90,c=cos(t),s=sin(t),h=16.17+n*dy;
   const vertex=(k,y,f=1)=>{
    const [x,z]=P[k%P.length],u=(x-X)*f,v=(z-Z)*f;return [X+u*c-v*s,base+h+y,Z+u*s+v*c]
   };
   for(let k=0;k<P.length;k++){
    const len=hypot(P[k][0]-P[(k+1)%P.length][0],P[k][1]-P[(k+1)%P.length][1]);
    const ring=(mat,y,Y,f,F,L=1)=>b.quad(mat,vertex(k,y,f),vertex(k+1,y,f),vertex(k+1,Y,F),vertex(k,Y,F),0,0,len/17,.25,L);
    const gap=stone?1.38:.74,lip=stone?'avPorcelain':'avSmoke';
    ring(stone?'avGlass1':'avCurtain1',0,dy-gap+.055,.941,.941,stone?.79:.88);
    ring(lip,dy-gap,dy,1,1,stone?1.28:.88);
    ring(lip,dy-gap,dy-gap,.929,1,.53);
    ring(lip,dy,dy,1,.926,.93);
    if(n===floorCount-1)b.quad('avSlate',vertex(k,dy),vertex(k+1,dy),[X,base+143.7,Z],[X,base+143.7,Z])
   }
  }
  planShell(b,cap,base,143.68,147.35,stone?'avPorcelain':'avCurtain1',.31);
  const top=avenuePart(b,X,Z,-first,base-vakeY(X,Z));
  top.box('avSteel',0,147.35,0,.18,3.03,.18)
 }
}

function libertyTower(b,lite){
 const id=92024806,P=planLoop(id),o=facadeLine(b,P[3],P[0]),base=o.at(0,0)[1];
 const h=8.47+(buildingPlans.get(id)[0]-2)*3.41;
 planShell(b,id,base,-1.1,h,'avCurtain1',buildingPlans.get(id)[0]/4);
 for(let j=0;j<=14;j++)wallStrips(b,P,base+8.44+3.41*j,.213,'avPearl',.1);
 for(let i=0;i<4;i++){
  const a=facadeLine(b,P[i],P[(i+1)%4]);
  for(let x=-a.w/2;x<a.w/2;x+=3.03)a.box('avSilver',x,base-a.at(0,0)[1]+8.45,-.07,.15,h-8.23,.136);
 }
 o.box('avShadow',0,h-4.07,-.11,12.37,3.65,.36);
 marketPrint(b,o,9,0,h-3.94,-.33,12.24,3.39);
 const west=facadeLine(b,P[0],P[1]);
 marketPrint(b,west,8,0,h-3.95,-.276,11.86,3.22);
 libertyEntrance(b,lite,o)
}
function verticalOffice(b,lite){
 const id=1237384690,base=vakeY(-378,190),P=planLoop(id);
 planShell(b,id,base,-1.3,6.22,'avCurtain0',.48);
 for(let part of blockRecords.get(buildingPlans.get(id)).parts){
  const P=part.outline,h=part.levels*3.19+.72;
  planShell(b,part.osm,base,6.22,h,'avCurtain0',(part.levels-2)/4);
  wallStrips(b,P,base+h-.25,.4,'avPearl',.14);
  const s=loopArea(P)>0;
  for(let k=0;k<P.length;k++){
   const A=P[k],B=P[(k+1)%P.length],o=facadeLine(b,s?A:B,s?B:A);
   const count=Math.round(o.w/1.39);
   if(count<1)continue;
   const start=base-o.at(0,0)[1]+6.07;
   for(let j=0;j<count;j++){
    const u=(j+.5)*o.w/count-o.w*.5;
    o.box('avPorcelain',u,start,-.27,min(.713,o.w*.42),h-5.97,.6,1.18);
    if(!lite)o.box('avPearl',u+.22,start,-.585,.16,h-6.11,.09,.86)
   }
  }
 }
 const front=facadeLine(b,[-387.8,192.3],[-372.6,188.7]);
 shopDoor(b,front,0,0,-.12,4.02,3.62,'avSteel');
 front.box('avShadow',0,4.42,-1.16,11.83,.31,2.83);
 front.box('avInk',1,7.45,-.65,8.54,6.37,.62);
 front.face('avGlass1',-3.11,5.11,7.62,13.55,-1,.327,.332)
}
function cornerOffice(b,lite){
 const id=92036849,P=planLoop(id),base=vakeY(-406,199),h=buildingPlans.get(id)[0]*3.27;
 planShell(b,id,base,-1,h,'avCurtain0',4.5);
 for(let j=0;j<18;j++)wallStrips(b,P,base+3.36+j*3.25,.247,j%5===0?'avSlate':'avSmoke',.116);
 const a=facadeLine(b,[-412.3,197.3],[-406.1,199.7],.10);
 storefront(b,a,10,0,-.126,6.18,0,lite);
 retailPanel(b,a,12,0,5.13,-.264,5.92,1.28);
 const c=facadeLine(b,[-406.1,199.7],[-396.3,197.9],.11);
 storefront(b,c,11,.28,-.21,8.77,0,lite);
 retailPanel(b,c,13,-.04,5.58,-.283,9.43,1.26);
 forecourt(b,c,-5.2,5.08,-7,.27)
}
function bank72(b,lite){
 const id=432717173,P=planLoop(id),o=facadeLine(b,[-385.5,146.3],[-423.5,151.5]);
 const base=o.at(0,0)[1],h=buildingPlans.get(id)[0]*3.55;
 planShell(b,id,base,-1.11,h,'avCurtain3',2);
 for(let i=1;i<=8;i++)wallStrips(b,P,base+3.55*i-.27,.31,'avPearl',.09);
 for(let k=-4;k<=4;k++)o.box('avPearl',k*4.16,3.8,-.12,.48,h-3.71,.35);
 o.box('avShadow',0,3.55,-.251,10.24,1.63,.56);
 o.label(4,0,3.61,-.57,7.22,1.47);
 shopDoor(b,o,0,0,-.116,3.2,3.52,'avBlue')
}

// 47 and 47a. These are four different volumes, including the low extension
// of the clinic. Only the eastern wall of the shorter wing faces the exit.
function terraceRail(b,o,y,w,lite,wind=false){
 const {box,face}=o;
 box('avPearl',0,y,-.176,w,.184,.485,.88);
 face(wind?'avCurtain3':'avGlass2',-w*.5,w*.5,y+.18,y+1.12,-.426,w/12,.092,.84);
 box('avSmoke',0,y+1.12,-.424,w,.067,.073);
 if(!lite)for(let u=-w/2;u<w/2;u+=1.64)box('avSteel',u,y+.16,-.451,.04,.95,.035)
}
function domus47(b,lite){
 const base=vakeY(-1016,198);
 for(const [partId,stone] of [[1238414266,'avSlate'],[150911508,'avCorten'],[1254649120,'avSlate']]){
  const part=buildingParts.get(partId),L=part.levels,h=4.19+(L-1)*3.27;
  const side=partId===150911508,link=partId===1254649120;
  planShell(b,partId,base,-2,4.24,'avCurtain0',.35);
  planShell(b,partId,base,4.18,h,stone,h/6);
  const P=part.outline;
  wallStrips(b,P,base+h-.18,.26,'avSmoke',.096);
  if(link)continue;
  const o=facadeLine(b,side?[-1012.9,195.1]:[-1029.6,199.5],side?[-999.4,196.7]:[-1015.9,201.1],.074);
  const {w,box,face}=o,y0=base-o.at(0,0)[1];
  const rim=side?.62:.51;
  for(let n=1;n<L;n++){
   const y=y0+4.19+(n-1)*3.27;
   face('avGlass0',-w/2+rim,w/2-rim,y,y+3.26,-.051,.788,.333,.89);
   box('avSmoke',0,y+3.11,-.166,w-2*rim,.156,.31);
   terraceRail(b,o,y,w-2*rim,lite,true)
  }
  for(const s of [-1,1])box(stone,s*(w-rim)*.5,y0+3.97,-.217,rim,h-3.49,.71,1.09);
  // Side reveals and balcony jambs follow the actual plan edge.
  const right=side?facadeLine(b,[-999.4,196.7],[-1002.8,225.2]):facadeLine(b,[-1033,228.3],[-1029.6,199.5]);
  for(let k=1;k<L;k++){
   const y=base-right.at(0,0)[1]+4.19+(k-1)*3.27;
   for(const u of [-6.41,2.55,8.36]){
    right.face('avGlass2',u-1.98,u+1.98,y+.49,y+2.89,-.052,.255,.239,.91);
    right.box('avSmoke',u,y+.392,-.18,4.14,.11,.37)
   }
  }
  if(side){
   storefront(b,o,28,-2.94,-.08,7.41,7,lite);
   storefront(b,o,29,3.78,-.08,5.62,5,lite);
   const [sx,,sz]=right.at(2.06,0,-.08);
   grocery(b,avenuePart(b,sx,sz,right.a),6.18,false,lite);
   storefront(b,right,31,-4.79,-.061,6.48,4,lite);
   storefront(b,right,47,8.33,-.061,5.74,5,lite);
   forecourt(b,right,-right.w*.5,right.w*.5,-6.81,.04);
   retailPanel(b,o,45,-5.04,4.65,-.516,3.23,.74)
  }else{
   storefront(b,o,27,-2.46,-.075,8.46,5,lite);
   storefront(b,o,26,4.24,-.078,4.67,3,lite);
   sidewalkCafe(b,o,-2.37,-2.76,lite)
  }
  forecourt(b,o,-w/2,w/2,-7.31,0)
 }
}
function clinic47a(b,lite){
 const id=1254649118,P=planLoop(id),o=facadeLine(b,[-1064,181.6],[-1041.6,184.1],.066),{box,face,w}=o;
 const base=o.at(0,0)[1],h=66.1;
 planShell(b,id,base,-1,4.47,'avCurtain0',.38);
 planShell(b,id,base,4.41,h,'avWarmBrick',10);
 planShell(b,1254649119,base,-1,4.47,'avCurtain3',.36);
 wallStrips(b,P,base+h-.12,.31,'avSlate',.126);
 const east=facadeLine(b,[-1041.6,184.1],[-1043.6,201.9],.08);
 for(let k=0;k<19;k++){
  const y=4.41+k*(h-4.41)/19;
  const u=k%4===0?2.28:.23;
  face('avGlass2',-w*.5+u,w*.5-1.14,y+.19,y+3.06,-.069,1.37,.338);
  box('avWarmBrick',0,y,-.15,w,.26,.43);
  const from=k>5&&k<16?-.87:2.09;
  box('avWarmBrick',from,y,-.276,1.28,3.34,.59);
  const a=base-east.at(0,0)[1]+y;
  east.face('avGlass2',-east.w/2+.63,east.w/2-2.26,a+.31,a+3.08,-.05,.88,.312);
  if(k%3!==1){
   const x=k%4===2?-4.31:3.02;
   box('avSlate',x,y,-.69,6.42,.23,1.52);
   face('avCurtain3',x-3.2,x+3.2,y+.23,y+1.17,-1.441,.46,.16);
   box('avSmoke',x,y+1.18,-1.452,6.51,.062,.068)
  }
 }
 for(let u of [-10.68,-8.91,9.47,10.72])box('avWarmBrick',u,4.41,-.202,.59,h-3.52,.51);
 storefront(b,o,25,0,-.114,14.27,4,lite,1,true);
 retailPanel(b,o,46,9.08,2.62,-.258,3.31,.88);
 forecourt(b,o,-w*.5,w*.5,-5.3,0)
}
function cartuBlock(b,lite){
 const id=56844658,P=planLoop(id);
 const o=facadeLine(b,[-617.8,244.1],[-580.5,229.6],.081),{box,face,w}=o;
 const base=o.at(0,0)[1],h=48.3;
 planShell(b,id,base,-1.49,h,'avWarmGray',6);
 const left=facadeLine(b,P[2],P[1],.081);
 for(let f=0;f<14;f++)parkWindow(b,left,-1.4,5.14+f*3.05,1.42,1.21,0,false,true);
 const side=facadeLine(b,[-580.5,229.6],[-574.5,244.9]);
 for(const t of [o,side]){
  const y0=base-t.at(0,0)[1];
  for(let j=0;j<14;j++){
   const y=y0+4.36+j*3.13;
   t.face('avGlass0',-t.w*.5+.27,t.w*.5-.27,y+.2,y+3.08,-.044,t.w/17,.332);
   t.box('avPorcelain',0,y,-.47,t.w,.263,1.12);
   t.face('avCobalt',-t.w*.5,t.w*.5,y+.256,y+1.23,-1.039,t.w/22,.139,.92);
   for(let x=-t.w/2+.42;x<t.w/2-.31;x+=2.35)t.face('avSlateBlue',x-.19,x+.19,y+.28,y+1.22,-1.049,1,1,1.28);
   t.box('avSmoke',0,y+1.21,-1.048,t.w,.057,.07);
   if(!lite)for(let x=-t.w/2+.07;x<t.w/2;x+=2.35)t.box('avSteel',x,y+.19,-1.04,.047,1.08,.051)
  }
 }
 wallStrips(b,P,base+h-.26,.48,'avPorcelain',.09);
 const u=-7.2;
 for(let x=-w*.5+1.04;x<w/2-2;x+=3.13){
  face('avGlass0',x,x+2.26,.63,3.55,-.068,.18,.26);
  box('avPearl',x-.23,-.37,-.166,.265,4.82,.37)
 }
 shopDoor(b,o,u,0,-.19,3.71,3.47,'avBankBand');
 for(const s of [-1,1])box('avPorcelain',u+s*4.31,-.56,-2.281,.42,4.33,.47);
 box('avBankBand',u,3.69,-1.35,10.41,.89,2.86);
 retailPanel(b,o,16,u,3.722,-2.81,10.23,.818);
 for(let s of [-1,1])acrossPanel(b,o,16,u+5.24*s,3.76,-1.37,2.59,.71,s);
 box('avBankBand',7.44,3.56,-.39,11.61,.94,.88);
 retailPanel(b,o,59,7.44,3.6,-.856,11.54,.829);
 retailPanel(b,o,43,17.02,2.29,-.229,3.87,.91);
 forecourt(b,o,-w/2,w/2,-6.21,.1);
 for(let u of [-15.53,1.18,15.28]){
  const y=feet(o,u,-1.42);
  box('avPearl',u,y,-1.42,3.5,.62,1.79);
  box('avPine',u,y+.62,-1.42,3.32,.71,1.52);
  const [X,,Z]=o.at(u,0,-1.42);
  cityTree(b,X,Z,6.9,32+floor(u),lite)
 }
}
function iliaWest(b,lite){
 const id=35282969,P=planLoop(id),o=facadeLine(b,[-968.6,195.5],[-922.7,201.4],.063),{w,box}=o;
 const base=o.at(0,0)[1];
 planShell(b,id,base,-.17,17.24,'avClassical',4);
 for(let i=1;i<=4;i++)wallStrips(b,P,base+4.26*i-.14,.235,'avLimestone19',.16);
 for(const u of [-5.87,-3.47,3.47,5.87])box('avPorcelain',u,-.12,-.26,.44,12.36,.57);
 box('avLimestone19',0,11.59,-.441,14.62,2.77,1.48);
 retailPanel(b,o,58,0,11.98,-1.207,13.18,1.86);
 shopDoor(b,o,0,0,-.13,3.87,3.6,'avSlate');
 retailPanel(b,o,24,0,3.66,-.294,7.68,1.16);
 retailPanel(b,o,44,10,2.54,-.362,3.38,.87);
 forecourt(b,o,-w/2,w/2,-8,.12);
 for(const u of [-18,-11,11,18]){
  const [X,,Z]=o.at(u,0,-3.76);cityTree(b,X,Z,9.89+sin(u),floor(abs(u*4)),lite)
 }
}
function parkLibrary(b,lite){
 const id=367584044,o=facadeLine(b,[-596.2,144.2],[-636.7,144.3],.09),{box,w}=o;
 planShell(b,id,o.at(0,0)[1],-1,8.52,'avCurtain2',.66);
 for(let k=-19;k<=19;k++)if(abs(k)>4&&abs(k)<14)box('wood',k,0,-.229,.26,8.61,.56);
 box('wood',0,4.29,-.297,w,.38,.74);
 box('wood',0,8.36,-.26,w,.29,.68);
 storefront(b,o,22,0,-.096,8.29,3,lite);
 forecourt(b,o,-w/2,w/2,-6,.04)
}
function leaseBuilding(b,lite){
 const id=1238414234,o=facadeLine(b,[-1007.8,106.9],[-1032.5,104.9],.28);
 planShell(b,id,datum(id),-1,14.22,'avCurtain3',1.16);
 for(let k=1;k<=4;k++)wallStrips(b,planLoop(id),datum(id)+3.5*k,.17,'avPearl',.087);
 retailPanel(b,o,33,1,3.08,-1.51,9.57,1.47)
}
function footballOffice(b,lite){
 const id=61957253,o=facadeLine(b,[-1243.9,122],[-1268.1,119],.142),{box,at,w}=o;
 const base=o.at(0,0)[1];
 planShell(b,id,base,-1.1,16.35,'avLimestone19',3.7);
 // The GFF headquarters has a bowed green curtain wall with a stone rim.
 const arc=(t,s,d)=>at((t-.5)*(w+1.5),mix(5.93+9.4*(2*t-1)**2,17.28,s),-d);
 for(let i=0;i<28;i++){
  const u=i/28,U=(i+1)/28;
  b.quad('avCurtain2',arc(u,0,1.81),arc(U,0,1.81),arc(U,1,1.81),arc(u,1,1.81),u,0,U,.97);
  b.quad('avLimestone19',arc(u,0,.07),arc(U,0,.07),arc(U,0,2.04),arc(u,0,2.04));
  avBeam(b,'avLimestone19',arc(u,0,1.985),arc(U,0,1.985),.468);
  if(i%2===0)avBeam(b,'avSteel',arc(u,0,1.86),arc(u,1,1.86),.039)
 }
 box('avLimestone19',0,17.26,-1.36,w+2.42,.64,2.98);
 for(let s of [-1,1])for(let j=0;j<3;j++){
  const u=s*(6.98+j*1.81);
  for(let k=0;k<2;k++)o.face('avGlass1',u-.31,u+.31,1.51+k*3.99,3.26+k*3.99,-.098,.027,.167)
 }
 shopDoor(b,o,0,0,-.26,6.77,3.61,'avTeal');
 retailPanel(b,o,34,0,3.7,-.59,8.91,1.36);
 forecourt(b,o,-w/2,w/2,-7.32,.02)
}

