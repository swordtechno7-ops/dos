
"use strict";
// Cars left along the kerbs of the side streets, two wheels on the pavement as
// in the real Vake. They are drawn as instances, so a full street costs two
// draw calls per model, and each one is solid.
const curbStyles=[16,12,10,16,11,13,12,17,16,10];
const curbPaint=[0xf1f1ee,0x1d2024,0x8f979e,0xc9ccce,0x5b6167,0x22384f,0x6d1f24,0xb9b4a6,0x2e3b34];
function curbCarModel(stage,style){
 const T=THREE,q=realCar(style),s=realShell(style,3),v=s.vertices,skin=[],rest=[];
 for(let i=0;i<s.indices.length;i+=3)(v[s.indices[i]*11+9]===REAL_SKIN?skin:rest).push(s.indices[i],s.indices[i+1],s.indices[i+2]);
 const make=(list,tinted)=>{
  const at=new Map(),P=[],N=[],U=[],C=[],I=[];
  for(const k of list){
   if(!at.has(k)){
    at.set(k,P.length/3);const o=k*11;
    P.push(v[o],v[o+1],q.mid-v[o+2]);N.push(v[o+3],v[o+4],-v[o+5]);U.push(s.uv[k*2],s.uv[k*2+1]);
    if(tinted)C.push(...(v[o+9]===REAL_GLASS?[.011,.018,.024]:[.012,.012,.013]))
   }
   I.push(at.get(k))
  }
  return {P,N,U,C,I}
 };
 const A=make(skin,false),B=make(rest,true),[wu,wv,ww,wh]=q.uv.wheel,n=14;
 // Tyres join the dark parts, drawn rims join the painted skin.
 for(const hub of q.hubs)for(const side of [-1,1]){
  const X=side*(q.W-.03),z=q.mid-hub,k=B.P.length/3,m=A.P.length/3;
  for(let j=0;j<=n;j++){
   const a=TAU*j/n,y=q.r+sin(a)*q.r,Z=z+cos(a)*q.r;
   for(const x of [X,X-side*.2]){B.P.push(x,y,Z);B.N.push(0,sin(a),cos(a));B.U.push(0,0);B.C.push(.013,.013,.014)}
   if(j){const i=k+j*2;B.I.push(i-2,i-1,i,i-1,i+1,i)}
  }
  // The tyre wall, then the rim inside it.
  const c=B.P.length/3;B.P.push(X,q.r,z);B.N.push(side,0,0);B.U.push(0,0);B.C.push(.013,.013,.014);for(let j=1;j<=n;j++)B.I.push(c,k+j*2-2,k+j*2);
  A.P.push(X+side*.006,q.r,z);A.N.push(side,0,0);A.U.push(wu+ww/2,wv+wh/2);
  for(let j=0;j<=n;j++){
   const a=TAU*j/n;A.P.push(X+side*.006,q.r+sin(a)*q.r*.76,z+cos(a)*q.r*.76);A.N.push(side,0,0);
   A.U.push(wu+ww*(.5+.49*cos(a)),wv+wh*(.5-.49*sin(a)));if(j)A.I.push(m,m+j,m+j+1)
  }
 }
 const geo=({P,N,U,C,I})=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(U,2));if(C.length)g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g
 };
 const paint=new T.MeshStandardMaterial({map:realSkin(style).map,metalness:.25,roughness:.34,envMapIntensity:.95,side:T.DoubleSide});
 paint.onBeforeCompile=p=>{
  p.fragmentShader=p.fragmentShader.replace('#include <map_fragment>','vec4 skin=texture2D(map,vMapUv);diffuseColor.rgb=diffuseColor.rgb*vColor*(1.-skin.a)+skin.rgb;').replace('#include <color_fragment>','')
 };
 paint.customProgramCacheKey=()=>'curbCar';
 const dark=curbCarModel.dark??=new T.MeshStandardMaterial({vertexColors:true,metalness:.1,roughness:.3,envMapIntensity:.8,side:T.DoubleSide});
 const max=40,body=new T.InstancedMesh(geo(A),paint,max),trim=new T.InstancedMesh(geo(B),dark,max);
 body.setColorAt(0,new T.Color(1,1,1));
 for(const m of [body,trim]){m.frustumCulled=false;m.count=0;m.receiveShadow=true;m.matrixAutoUpdate=false;stage.scene.add(m)}
 body.castShadow=true;
 return {body,trim,max}
}
// Fill the free kerb space of the streets in one map square.
function curbCars(r,key,trunks){
 const done=r.curbTiles??=new Map();if(done.has(key))return;
 const list=[],data=districtIndex(r).get(key),S=r.streets;done.set(key,list);
 for(const ix of data?.roads||[]){
  const e=S.edges[ix];
  if(e.avenue||e.w<4||e.w>4.9||e.length<26||/Ascent|Chavchavadze/.test(e.name))continue;
  for(const side of [-1,1])for(let d=11,n=0;d<e.length-11;d+=6.1,n++){
   const seed=abs(ix*97+n*31+(side>0?17:0));
   if((seed*7919>>>3)%100>63)continue;
   const l=side*(e.w+.3+.012*(seed%9)),[x,z]=streetPoint(e,d,l);
   if(S.near(x,z).some(q=>q!==e&&roadDistance(q,x,z)<q.w+2.4||nearApron(q.u,x,z,2.6)||nearApron(q.v,x,z,2.6)))continue;
   if(venueNear(x,z)||bespokeLot(x,z)||stadiumEntry(x,z)||gateAt(x,z))continue;
   const a=e.angle+(side<0?PI:0)+.02*((seed%5)-2),f=[sin(a),cos(a)],reach=2.3;
   if([-reach,0,reach].some(t=>{const X=x+f[0]*t,Z=z+f[1]*t;return laneAt(X,Z)<1.1||wallsAt(r,X,Z).some(w=>{const u=clamp(((X-w.x)*w.dx+(Z-w.z)*w.dz)/w.len);return hypot(w.x+w.dx*u-X,w.z+w.dz*u-Z)<1.15})}))continue;
   if((data.crossings||[]).some(c=>c.e===e&&abs(c.d-d)<6.5)||VakeDetail.stops.some(s=>abs(s[0]-x)<15&&abs(s[1]-z)<15)||VakeMap.bays.some(p=>abs(p[0]-x)<5&&abs(p[1]-z)<5))continue;
   const near=t=>{const u=(t[0]-x)*f[0]+(t[1]-z)*f[1],v=(t[0]-x)*f[1]-(t[1]-z)*f[0];return abs(u)<2.6&&abs(v)<1.02+t[2]};
   if((trunks||[]).some(near)||trunksAt(r,x,z).some(t=>near([t.x,t.z,t.rad])))continue;
   const style=curbStyles[(seed*13>>>1)%curbStyles.length],g=1.95;
   const y0=vakeY(x-f[0]*g,z-f[1]*g),y1=vakeY(x+f[0]*g,z+f[1]*g);
   list.push({x,z,y:(y0+y1)/2+.05,a,pitch:atan2(y1-y0,2*g),roll:side*0+.045,style,paint:curbPaint[(seed*5>>>1)%curbPaint.length]})
  }
 }
 const grid=r.trunkGrid??=new Map();
 for(const c of list){
  const q=realCar(c.style),h=(q.z1-q.z0)/2-.86,x=c.x-sin(c.a)*h,z=c.z-cos(c.a)*h,X=c.x+sin(c.a)*h,Z=c.z+cos(c.a)*h,k=floor(c.x/16)*8192+floor(c.z/16);
  if(!grid.has(k))grid.set(k,[]);
  grid.get(k).push({x,z,dx:X-x,dz:Z-z,len:(X-x)**2+(Z-z)**2,rad:.86,type:'Parked car',l:min(x,X),r:max(x,X),b:min(z,Z),t:max(z,Z)})
 }
}
function drawCurbCars(stage,r){
 const p=r.you.ground,reach=r.vista?0:stage.compact?[125,125,105,80,60][stage.quality]??100:150,tiles=r.curbTiles;
 const old=stage.curb??={x:1e9,z:0,n:-1,models:new Map()};
 if(old.r===r&&old.n===(tiles?.size||0)&&old.reach===reach&&hypot(p.x-old.x,p.z-old.z)<7)return;
 Object.assign(old,{r,x:p.x,z:p.z,n:tiles?.size||0,reach});
 for(const m of old.models.values())m.count=0;
 const seen=[];
 for(const [key,list] of tiles||[]){
  const a=Math.round(key/4096),j=key-a*4096;
  if(abs((a+.5)*CITY_TILE-p.x)>reach+90||abs((j+.5)*CITY_TILE-p.z)>reach+90)continue;
  for(const c of list){const d=hypot(c.x-p.x,c.z-p.z);if(d<reach)seen.push([d,c])}
 }
 seen.sort((a,b)=>a[0]-b[0]);
 const M=drawCurbCars.M??=new THREE.Object3D(),color=drawCurbCars.C??=new THREE.Color();M.rotation.order='YXZ';
 for(const [,c] of seen){
  if(!old.models.has(c.style))old.models.set(c.style,Object.assign(curbCarModel(stage,c.style),{count:0}));
  const m=old.models.get(c.style);if(m.count>=m.max)continue;
  M.position.set(c.x,c.y,-c.z);M.rotation.set(c.pitch,-c.a,c.roll);M.updateMatrix();
  m.body.setMatrixAt(m.count,M.matrix);m.trim.setMatrixAt(m.count,M.matrix);m.body.setColorAt(m.count,color.set(c.paint));m.count++
 }
 for(const m of old.models.values()){
  for(const q of [m.body,m.trim]){q.count=m.count;q.visible=m.count>0;q.instanceMatrix.needsUpdate=true}
  m.body.instanceColor.needsUpdate=true
 }
}
function hideCurbCars(stage){
 if(!stage.curb)return;stage.curb.r=null;
 for(const m of stage.curb.models.values())m.body.visible=m.trim.visible=false
}
// Ground floors of ordinary houses: framed windows, some behind a grille.
function groundFloor(b,x,z,X,Z,w,winding,seed,door){
 const s=Math.sign(winding),y0=vakeY(x,z),y1=vakeY(X,Z),n=min(9,floor((w-1.2)/3.1));
 if(n<1||abs(y1-y0)>2.4)return;
 const u=(Z-z)/w*s,v=(x-X)/w*s,at=(d,y,o)=>[mix(x,X,d)+u*o,mix(y0,y1,d)+y,mix(z,Z,d)+v*o],flat=max(y0,y1)-min(y0,y1);
 for(let i=0;i<n;i++){
  const c=(i+.5)/n,r=.66/w,lo=1.15+flat*.2,hi=2.95;
  if(door&&abs(c-.5)*w<2.5)continue;
  b.quad('chalk',at(c-r-.11/w,lo-.13,.035),at(c+r+.11/w,lo-.13,.035),at(c+r+.11/w,hi+.11,.035),at(c-r-.11/w,hi+.11,.035),0,0,1,1,.9);
  b.quad('avGlass2',at(c-r,lo,.055),at(c+r,lo,.055),at(c+r,hi,.055),at(c-r,hi,.055),.1,.1,.2,.4,.9);
  b.quad('chalk',at(c-.03/w,lo,.07),at(c+.03/w,lo,.07),at(c+.03/w,hi,.07),at(c-.03/w,hi,.07),0,0,1,1,.9);
  if((seed+i)%3===0)b.quad('avFence',at(c-r,lo,.13),at(c+r,lo,.13),at(c+r,hi,.13),at(c-r,hi,.13),0,0,1,1.2,.9)
 }
}
