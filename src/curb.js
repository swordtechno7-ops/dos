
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
 for(const [x,z,a,style,paint] of yardCars)if(floor(x/CITY_TILE)*4096+floor(z/CITY_TILE)===key)list.push({x,z,y:vakeY(x,z)+.13,a,pitch:0,roll:0,style,paint});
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
function groundFloor(b,x,z,X,Z,w,winding,seed,door,shop){
 const s=Math.sign(winding),y0=vakeY(x,z),y1=vakeY(X,Z),n=min(16,floor((w-1.2)/3.1));
 if(n<1||abs(y1-y0)>7)return;
 // On a steep street the rows of windows stay level above the high end.
 const steep=abs(y1-y0)>2.4,high=max(y0,y1);
 const u=(Z-z)/w*s,v=(x-X)/w*s,at=(d,y,o)=>[mix(x,X,d)+u*o,(steep?high:mix(y0,y1,d))+y,mix(z,Z,d)+v*o],flat=max(y0,y1)-min(y0,y1);
 for(let i=0;i<n;i++){
  const c=(i+.5)/n,lo=steep?.75:1.1+flat*.2;
  if(door&&abs(c-.5)*w<2.5||shop&&edgeHasShop(mix(x,X,c-.6/n),mix(z,Z,c-.6/n),mix(x,X,c+.6/n),mix(z,Z,c+.6/n)))continue;
  houseOpening(b,at,c,.8/w,lo,lo+1.95,houseCell(seed,i),.045)
 }
}

// Windows and doors are painted once and placed as single panels: four kinds of
// window (white, wooden, with blinds, with iron bars) and four of door.
const houseCell=(seed,i)=>[0,3,0,2,1,3,0,1][(seed*3+(i>3?1:0))%8];
function houseOpening(b,at,c,r,lo,hi,cell,out=.045,shade=1){
 const U=cell%4/4,V=cell<4?.5:0;
 b.quad('avHouse',at(c-r,lo,out),at(c+r,lo,out),at(c+r,hi,out),at(c-r,hi,out),U+.004,V+.008,U+.246,V+.492,shade)
}
function housePaint(){
 bake('avHouse',1000,500,(c,w,h)=>{
  const q=rng(5521),box=(f,x,y,a,d)=>{c.fillStyle=f;c.fillRect(x,y,a,d)};
  const glass=(x,y,a,d,k)=>{
   const g=c.createLinearGradient(x,y,x+a*.35,y+d);g.addColorStop(0,'#5d6a70');g.addColorStop(.32,'#39444a');g.addColorStop(1,'#191e22');box(g,x,y,a,d);
   if(k===1){ // curtains drawn to the sides
    for(const s of [0,1])for(let i=0;i<7;i++){const u=s?x+a-(i+1)*a*.045:x+i*a*.045;box(i%2?'#cfc8b8c8':'#ebe5d6d0',u,y,a*.046,d)}
    box('#efe9dc66',x,y,a,d*.12)
   }else if(k===2){for(let i=0;i<d*.62;i+=7){box('#d9d6cde0',x,y+i,a,5);box('#8d8a83c0',x,y+i+5,a,2)}}
   else if(k===3)box('#d8cdb23c',x+a*.1,y+d*.5,a*.8,d*.5);
   c.save();c.globalAlpha=.16;c.fillStyle='#dcecf6';c.beginPath();c.moveTo(x+a*.1,y);c.lineTo(x+a*.45,y);c.lineTo(x+a*.12,y+d);c.lineTo(x,y+d);c.lineTo(x,y+d*.3);c.fill();c.restore()
  };
  const frame=(X,Y,col,dark,panes,k,surround)=>{
   box(surround,X,Y,250,250);box('#00000030',X+16,Y+230,218,9);box('#f1ece0',X+8,Y+222,234,10); // sill
   box('#0b0d0e',X+20,Y+16,210,206);box(col,X+25,Y+22,200,200);
   const a=200/panes;
   for(let i=0;i<panes;i++){const x=X+25+i*a+7,d=a-14;glass(x,Y+30,d,184,k);c.strokeStyle=dark;c.lineWidth=2;c.strokeRect(x,Y+30,d,184)}
   const g=c.createLinearGradient(0,Y+16,0,Y+46);g.addColorStop(0,'#000000a0');g.addColorStop(1,'#00000000');box(g,X+20,Y+16,210,30);box('#00000050',X+20,Y+16,6,206)
  };
  frame(0,0,'#eeeeea','#b9b9b4',2,1,'#d9d2c4');
  frame(250,0,'#6d4527','#432813',3,3,'#cfc6b4');
  frame(500,0,'#e9e8e3','#b0afa9',2,2,'#d5cfc3');
  frame(750,0,'#e5e3dc','#a9a8a2',2,1,'#d3ccbe');
  c.strokeStyle='#17191b';c.lineWidth=4;
  for(let i=0;i<9;i++){c.beginPath();c.moveTo(777+i*24.5,14);c.lineTo(777+i*24.5,226);c.stroke()}
  for(const y of [40,120,200]){c.beginPath();c.moveTo(768,y);c.lineTo(982,y);c.stroke()}
  for(let i=0;i<4;i++){c.beginPath();c.arc(802+i*49,80,16,0,7);c.stroke()}
  // Doors: steel entrance, glazed entrance, roller shutter, old wooden pair.
  const door=(X,col,edge)=>{box('#cbc3b3',X,250,250,250);box('#0a0b0c',X+18,266,214,234);box(col,X+26,274,198,226);c.strokeStyle=edge;c.lineWidth=3;c.strokeRect(X+26,274,198,226)};
  door(0,'#3b2a22','#1c1310');glass(34,280,182,40,3);box('#1c1310',123,320,4,180);
  for(const u of [38,134]){c.strokeStyle='#5b4438';c.lineWidth=3;c.strokeRect(u,336,76,66);c.strokeRect(u,414,76,74)}box('#c9b27a',112,398,7,28);box('#c9b27a',131,398,7,28);box('#30343a',222,360,18,34);
  door(250,'#c4c7c8','#7c8082');for(const u of [282,377]){glass(u,280,92,214,3)}box('#dfe2e3',373,274,4,226);box('#4b4f52',362,392,6,40);box('#4b4f52',382,392,6,40);
  door(500,'#8d9396','#54595c');for(let y=276;y<498;y+=9){box('#a9afb2',527,y,196,5);box('#62686b',527,y+6,196,3)}box('#4a4f52',607,484,36,8);
  door(750,'#5b3a22','#2d1b0f');glass(784,280,182,46,1);box('#2d1b0f',873,326,4,174);
  for(const u of [786,882]){for(const [y,d] of [[338,52],[398,34],[440,52]]){box('#6f4a2e',u,y,82,d);c.strokeStyle='#38210f';c.strokeRect(u,y,82,d)}}
  for(let i=0;i<2600;i++){box(q()<.5?'#0000000e':'#ffffff0d',q(0,w),q(0,h),q(1,4),q(1,3))}
 })
}
