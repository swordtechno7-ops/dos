"use strict";
// People walking along the pavements. One instanced mesh draws them all, and
// the legs and arms swing in the vertex shader. They step aside for the player.
const PEOPLE_MAX=56;
const peopleShirts=['#b8bec6','#2b3340','#7a2f2c','#d9d2c2','#3f5a45','#c9a14a','#46628a','#1c1e22','#8b5a78','#e8e8e6','#a4532e','#5e6a72'];
const peoplePants=['#20242b','#2f3e57','#4a4238','#17181b','#6c6a64','#354a6b'];
const peopleSkin=['#d8a682','#c48f6b','#e3b795','#b07a58'],peopleHair=['#17120f','#2e2018','#4a3423','#8a8378','#6b4a2a'];
function personGeometry(){
 const T=THREE,P=[],N=[],K=[],L=[],I=[],v=new T.Vector3();
 // part: 0 top, 1 trousers, 2 skin, 3 hair, 4 shoe. limb: hip or shoulder
 // height, swing, knee or elbow height, bend.
 const add=(g,part,limb,x,y,z,sx=1,sy=1,sz=1)=>{
  const p=g.attributes.position,n=g.attributes.normal,at=P.length/3;
  for(let i=0;i<p.count;i++){
   P.push(p.getX(i)*sx+x,p.getY(i)*sy+y,p.getZ(i)*sz+z);v.set(n.getX(i)/sx,n.getY(i)/sy,n.getZ(i)/sz).normalize();
   N.push(v.x,v.y,v.z);K.push(part);L.push(...limb)
  }
  for(const i of g.index.array)I.push(at+i);g.dispose()
 };
 const still=[0,0,0,0],tube=(a,b,h)=>new T.CylinderGeometry(a,b,h,8,1);
 add(new T.CylinderGeometry(.185,.15,.5,10,1),0,still,0,1.18,0,1,1,.62);
 add(new T.SphereGeometry(.186,10,5,0,TAU,0,PI/2),0,still,0,1.43,0,1,.42,.62);
 add(tube(.15,.155,.16),1,still,0,.92,0,1,1,.68);
 add(tube(.05,.058,.1),2,still,0,1.52,0);
 add(new T.SphereGeometry(.105,10,8),2,still,0,1.645,0,.88,1.16,1);
 add(new T.SphereGeometry(.112,10,6,0,TAU,0,PI*.56),3,still,0,1.675,.017,.92,1.08,1.02);
 for(const s of [-1,1]){
  const arm=[1.4,-s*.62,1.13,1],leg=[.9,s*.52,.49,-1],upper=[arm[0],arm[1],0,0],thigh=[leg[0],leg[1],0,0];
  add(tube(.052,.044,.3),0,upper,s*.215,1.27,0);add(tube(.043,.034,.27),0,arm,s*.222,1.0,0);
  add(new T.SphereGeometry(.043,6,5),2,arm,s*.224,.845,0,.8,1.3,1);
  add(tube(.082,.06,.44),1,thigh,s*.085,.69,0);add(tube(.06,.044,.42),1,leg,s*.087,.28,0);
  add(new T.BoxGeometry(.088,.075,.25),4,leg,s*.09,.038,-.045)
 }
 const g=new T.BufferGeometry(),set=(n,a,k)=>g.setAttribute(n,new T.Float32BufferAttribute(a,k));
 set('position',P,3);set('normal',N,3);set('part',K,1);set('limb',L,4);g.setIndex(I);return g
}
function peopleMesh(stage){
 const T=THREE,g=personGeometry(),row=k=>new T.InstancedBufferAttribute(new Float32Array(PEOPLE_MAX*k),k);
 for(const [n,k] of [['stride',2],['topTone',3],['legTone',3],['skinTone',3],['hairTone',3]])g.setAttribute(n,row(k));
 g.attributes.stride.setUsage(T.DynamicDrawUsage);
 const mat=new T.MeshLambertMaterial();
 mat.onBeforeCompile=p=>{
  p.vertexShader=('attribute float part;attribute vec4 limb;attribute vec2 stride;attribute vec3 topTone,legTone,skinTone,hairTone;varying vec3 tone;\n'+
   'mat2 swingBy(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}\n'+p.vertexShader)
   .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
    float beat=sin(stride.x),knee=0.;mat2 hip=mat2(1.);
    if(limb.x>0.){
     hip=swingBy(beat*limb.y*stride.y);
     if(limb.z>0.)knee=limb.w<0.?-(.12+.85*max(0.,cos(stride.x)*sign(limb.y)))*stride.y:.18+.35*stride.y;
     objectNormal.yz=hip*(swingBy(knee)*objectNormal.yz);
    }`)
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    if(limb.x>0.){
     transformed.y-=limb.z;if(limb.z>0.)transformed.yz=swingBy(knee)*transformed.yz;transformed.y+=limb.z-limb.x;
     transformed.yz=hip*transformed.yz;transformed.y+=limb.x;
    }
    transformed.y+=.022*abs(cos(stride.x))*stride.y;
    tone=part<.5?topTone:part<1.5?legTone:part<2.5?skinTone:part<3.5?hairTone:vec3(.05,.05,.055);`);
  p.fragmentShader='varying vec3 tone;\n'+p.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=tone;')
 };
 mat.customProgramCacheKey=()=>'people';
 const m=new T.InstancedMesh(g,mat,PEOPLE_MAX);m.frustumCulled=false;m.count=0;m.castShadow=m.receiveShadow=true;m.matrixAutoUpdate=false;stage.scene.add(m);
 return m
}
// The free stretches of pavement beside one street.
function walkways(r,e){
 const S=r.streets,out=[];
 const free=(x,z)=>{
  if(S.near(x,z).some(q=>roadDistance(q,x,z)<q.w+.35)||bespokeLot(x,z))return false;
  if(trunksAt(r,x,z).some(t=>{const l=t.len||0,u=l?clamp(((x-t.x)*t.dx+(z-t.z)*t.dz)/l):0;return hypot(t.x+(t.dx||0)*u-x,t.z+(t.dz||0)*u-z)<t.rad+.3}))return false;
  return !wallsAt(r,x,z).some(w=>{const u=clamp(((x-w.x)*w.dx+(z-w.z)*w.dz)/w.len);return hypot(w.x+w.dx*u-x,w.z+w.dz*u-z)<.5})
 };
 for(const side of [-1,1]){
  let best=null;
  for(const off of [2,1.35,2.8]){
   let from=-1;const l=side*(e.w+off);
   for(let d=2;d<=e.length-1;d+=1.5){
    const ok=free(...streetPoint(e,d,l))&&free(...streetPoint(e,d,l-side*.7));
    if(ok&&from<0)from=d;
    if((!ok||d+1.5>e.length-1)&&from>=0){const to=ok?d:d-1.5;if(to-from>(best?best.b-best.a:8))best={e,l,a:from,b:to};from=-1}
   }
   if(best&&best.b-best.a>e.length*.6)break
  }
  if(best)out.push(best)
 }
 return out
}
function peopleOn(r,e,seed){
 const list=[];
 for(const way of walkways(r,e)){
  const n=min(4,Math.round((way.b-way.a)/19*(e.avenue||e.w>5?1.6:.9)+.2)),q=rng(seed*31+(way.l>0?7:3));
  for(let i=0;i<n;i++)list.push({way,d:mix(way.a,way.b,q()),dir:q()<.5?-1:1,v:q(1,1.55),beat:q(0,6.28),yaw:null,shy:0,rank:q(),
   size:q(.93,1.07),top:floor(q(0,12)),leg:floor(q(0,6)),skin:floor(q(0,4)),hair:floor(q(0,5))})
 }
 return list
}
function drawPeople(stage,r){
 const p=r.you.ground,crowd=r.crowd??={ways:new Map(),near:[],next:0,clock:r.clock},m=stage.people??=peopleMesh(stage);
 const dt=clamp(r.clock-crowd.clock,0,.1),reach=stage.compact?62:88;crowd.clock=r.clock;
 if(r.vista){m.count=0;m.visible=false;return}
 // One new street at a time keeps the frame time level.
 if(r.clock>=crowd.next||crowd.near.some(q=>!q.list)){
  crowd.next=r.clock+.6;
  crowd.near=r.streets.edges.map((e,i)=>({e,i})).filter(({e})=>e.length>14&&e.w>=2.2&&!/Ascent|Exit/.test(e.name)&&roadDistance(e,p.x,p.z)<reach+8).map(q=>({...q,list:crowd.ways.get(q.i)}));
  const q=crowd.near.find(q=>!q.list);
  if(q&&r.curbTiles?.size)crowd.ways.set(q.i,q.list=peopleOn(r,q.e,q.i))
 }
 const share=[1,.9,.42][settings.daytime]??1,M=drawPeople.M??=new THREE.Object3D(),g=m.geometry.attributes,tone=drawPeople.C??=new THREE.Color();
 const limit=stage.compact?[40,40,32,24,18][stage.quality]??32:PEOPLE_MAX,c=r.you;let n=0;
 const color=(a,i,hex)=>{tone.set(hex);a.setXYZ(i,tone.r,tone.g,tone.b)};
 for(const {list} of crowd.near)for(const q of list||[]){
  if(n>=limit)break;if(q.rank>share)continue;
  const {e,a,b,l}=q.way;
  let [x,z]=streetPoint(e,q.d,l);const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz);
  if(d>reach)continue;
  // Step back from someone riding straight at them.
  const across=dx*cos(c.angle)-dz*sin(c.angle),ahead=dx*sin(c.angle)+dz*cos(c.angle);
  const scared=c.v>1.5&&ahead>-1.5&&ahead<3+c.v*.7&&abs(across)<1.7;
  const away=scared?(across*(e.a*cos(c.angle)+e.b*sin(c.angle))>=0?1:-1)*1.15:0;
  q.shy=approach(q.shy,away,scared?9:1.6,dt);
  const pace=scared?.25:1;q.d+=q.dir*q.v*pace*dt;
  if(q.d>b){q.d=b;q.dir=-1}else if(q.d<a){q.d=a;q.dir=1}
  [x,z]=streetPoint(e,q.d,l+q.shy);
  const yaw=e.angle+(q.dir<0?PI:0);q.yaw=q.yaw===null?yaw:q.yaw+yawDelta(yaw-q.yaw)*min(1,dt*5);
  q.beat=(q.beat+dt*q.v*4.4*max(pace,min(1.5,abs(away-q.shy)*2)))%TAU;
  M.position.set(x,vakeY(x,z)+.12,-z);M.rotation.set(0,-q.yaw,0);M.scale.setScalar(q.size);M.updateMatrix();m.setMatrixAt(n,M.matrix);
  g.stride.setXY(n,q.beat,scared?.5:1);
  color(g.topTone,n,peopleShirts[q.top]);color(g.legTone,n,peoplePants[q.leg]);color(g.skinTone,n,peopleSkin[q.skin]);color(g.hairTone,n,peopleHair[q.hair]);n++
 }
 m.count=n;m.visible=n>0;
 if(n){m.instanceMatrix.needsUpdate=true;for(const k of ['stride','topTone','legTone','skinTone','hairTone'])g[k].needsUpdate=true}
}
function hidePeople(stage){if(stage.people)stage.people.visible=false}
