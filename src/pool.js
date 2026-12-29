
"use strict";
// One mesh per material for the whole district. Every map square owns ranges in
// shared buffers, so a street full of props costs one draw call per material.
// The buffers come in small pages: writing to one that is still being drawn makes
// phones copy all of it, so a page must stay cheap to copy.
const PAGE_POINTS=12288,PAGE_CORNERS=24576;
class SpanList{
 constructor(size){this.size=size;this.free=[[0,size]]}
 take(n){
  for(let i=0;i<this.free.length;i++){
   const f=this.free[i];
   if(f[1]<n)continue;
   const at=f[0];f[0]+=n;f[1]-=n;if(!f[1])this.free.splice(i,1);
   return at
  }
  return -1
 }
 give(at,n){
  const L=this.free;let i=0;while(i<L.length&&L[i][0]<at)i++;
  L.splice(i,0,[at,n]);
  if(i+1<L.length&&at+n===L[i+1][0]){L[i][1]+=L[i+1][1];L.splice(i+1,1)}
  if(i&&L[i-1][0]+L[i-1][1]===L[i][0]){L[i-1][1]+=L[i][1];L.splice(i,1)}
 }
}
const poolAttributes=[['position',3,Float32Array],['normal',4,Int8Array],['uv',2,Float32Array],['color',4,Uint16Array]];
const flatMaterials=new Set(['avJet','avSquare','road','stripe','busLane','grass','paving','avCycle','lampPool','leafshadow','avPavement','tarmac','paddock','cityCurb']);
class CityPool{
 constructor(stage){
  this.stage=stage;this.meshes=new Map();this.pages=new Map();this.serial=0;this.views=new Map();this.tick=0;this.half=new Map();
  this.frustum=new THREE.Frustum();this.matrix=new THREE.Matrix4()
 }
 buffers(vertices,indices){
  const T=THREE,geo=new T.BufferGeometry();
  for(const [key,n,Kind] of poolAttributes){
   const array=new Kind(vertices*n);
   const attr=key==='color'?new T.Float16BufferAttribute(array,n):new T.BufferAttribute(array,n,key==='normal');
   attr.array=array;attr.setUsage(T.DynamicDrawUsage);geo.setAttribute(key,attr)
  }
  const index=new Uint32Array(indices);
  geo.setIndex(new T.BufferAttribute(index,1).setUsage(T.DynamicDrawUsage));
  geo.boundingSphere=new T.Sphere(new T.Vector3(),1e6);
  return geo
 }
 // Find room in an existing page or open a new one.
 mesh(name,v,n){
  if(!this.pages.has(name))this.pages.set(name,[]);
  const pages=this.pages.get(name);
  for(const m of pages){
   const at=m.points.take(v);if(at<0)continue;
   const from=m.corners.take(n);if(from<0){m.points.give(at,v);continue}
   return [m,at,from]
  }
  const first=!pages.length,V=max(v,first?3072:PAGE_POINTS),I=max(n,first?6144:PAGE_CORNERS);
  const m=this.open(name,V,I);pages.push(m);return [m,m.points.take(v),m.corners.take(n)]
 }
 open(name,V,I){
   const m=new THREE.Mesh(this.buffers(V,I),this.stage.materials[name]);
   Object.assign(m,{isRangeMesh:true,frustumCulled:false,receiveShadow:true,castShadow:!flatMaterials.has(name),matrixAutoUpdate:false,ranges:[],
    points:new SpanList(V),corners:new SpanList(I),_multiDrawStarts:new Int32Array(64),_multiDrawCounts:new Int32Array(64),_multiDrawCount:0});
   m.name=name;m.layers.enable(1);
   m.onBeforeRender=(gpu,scene,camera)=>this.select(m,camera,false);
   m.onBeforeShadow=(gpu,object,camera,light)=>this.select(m,light,true);
   m.pageKey=this.serial++;this.meshes.set(m.pageKey,m);this.stage.scene.add(m);
  return m
 }
 // Copy one material of a square into the shared buffers.
 put(tile,name,data){
  const v=data.xyz.length/3,n=data.indices.length;if(!n)return;
  const [m,at,from]=this.mesh(name,v,n);
  const g=m.geometry,{position,normal,uv,color}=g.attributes,xyz=data.xyz,ix=data.indices,out=g.index.array;
  position.array.set(xyz,at*3);uv.array.set(data.uv,at*2);
  const tint=data.tint,col=color.array,half=this.half;
  let last=-1,code=0;
  for(let i=0;i<v;i++){
   const s=tint[i*3];
   if(s!==last){last=s;code=half.get(s);if(code===undefined){code=THREE.DataUtils.toHalfFloat(clamp(s,0,60));if(half.size<20000)half.set(s,code)}}
   const k=(at+i)*4;col[k]=col[k+1]=col[k+2]=code;col[k+3]=15360
  }
  const N=this.scratch?.length>=v*3?this.scratch:(this.scratch=new Float32Array(v*3+3000));N.fill(0,0,v*3);
  for(let i=0;i<n;i+=3){
   const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3;
   out[from+i]=ix[i]+at;out[from+i+1]=ix[i+1]+at;out[from+i+2]=ix[i+2]+at;
   const ux=xyz[c]-xyz[b],uy=xyz[c+1]-xyz[b+1],uz=xyz[c+2]-xyz[b+2],wx=xyz[a]-xyz[b],wy=xyz[a+1]-xyz[b+1],wz=xyz[a+2]-xyz[b+2];
   const x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx;
   N[a]+=x;N[a+1]+=y;N[a+2]+=z;N[b]+=x;N[b+1]+=y;N[b+2]+=z;N[c]+=x;N[c+1]+=y;N[c+2]+=z
  }
  const nor=normal.array;let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
  for(let i=0;i<v;i++){
   const j=i*3,k=(at+i)*4,l=Math.sqrt(N[j]*N[j]+N[j+1]*N[j+1]+N[j+2]*N[j+2])||1;
   nor[k]=N[j]/l*127;nor[k+1]=N[j+1]/l*127;nor[k+2]=N[j+2]/l*127;
   const x=xyz[j],y=xyz[j+1],z=xyz[j+2];
   if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z
  }
  for(const [key,size] of poolAttributes){const a=g.attributes[key];a.addUpdateRange(at*size,v*size);a.needsUpdate=true}
  g.index.addUpdateRange(from,n);g.index.needsUpdate=true;
  const box=new THREE.Box3(new THREE.Vector3(x0,y0,z0),new THREE.Vector3(x1,y1,z1));
  const range={tile,box,at,v,from,n,start:from*4,far:0};
  m.ranges.push(range);tile.ranges.push([m,range]);tile.box.union(box)
 }
 tile(x,z,far){return {pooled:true,visible:false,far,cast:false,x,z:-z,ranges:[],box:new THREE.Box3(),seen:new Map()}}
 remove(tile){
  for(const [m,r] of tile.ranges){
   m.points.give(r.at,r.v);m.corners.give(r.from,r.n);m.ranges.splice(m.ranges.indexOf(r),1);
   if(!m.ranges.length)this.close(m)
  }
  tile.ranges.length=0;tile.visible=false
 }
 close(m){
  const pages=this.pages.get(m.name);pages.splice(pages.indexOf(m),1);
  this.meshes.delete(m.pageKey);this.stage.scene.remove(m);m.geometry.dispose()
 }
 // Forget last frame's visibility answers.
 begin(){this.tick++}
 select(m,camera,shadow){
  let view=this.views.get(camera);
  if(!view)this.views.set(camera,view={tick:-1,frustum:new THREE.Frustum(),id:this.views.size});
  if(view.tick!==this.tick||view.pass!==this.stage.gpu.info.render.frame){
   view.tick=this.tick;view.pass=this.stage.gpu.info.render.frame;
   this.matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);view.frustum.setFromProjectionMatrix(this.matrix);
   view.eye=camera.matrixWorld.elements;view.stamp=(view.stamp||0)+1;
   view.rear=camera===this.stage.backLens
  }
  const f=view.frustum,all=shadow||(camera.layers.mask&2)!==0,ex=view.eye[12],ez=view.eye[14],hits=this.hits??=[];
  let k=0;
  for(const r of m.ranges){
   const t=r.tile;
   if(!t.visible||shadow&&!t.cast||!all&&t.far)continue;
   let seen=t.seen.get(view);
   if(seen===undefined||seen[0]!==view.stamp){
    const d=hypot(t.x-ex,t.z-ez);
    const ok=(!view.rear||d<230)&&f.intersectsBox(t.box);
    if(!seen)t.seen.set(view,seen=[0,false,0]);seen[0]=view.stamp;seen[1]=ok;seen[2]=d
   }
   if(!seen[1]||t.ranges.length>1&&!f.intersectsBox(r.box))continue;
   r.d=seen[2];hits[k++]=r
  }
  if(m._multiDrawStarts.length<k){m._multiDrawStarts=new Int32Array(k*2);m._multiDrawCounts=new Int32Array(k*2)}
  // Nearest first, so hidden walls behind cost no shading.
  if(k>1&&!shadow){hits.length=k;hits.sort((a,b)=>a.d-b.d)}
  for(let i=0;i<k;i++){m._multiDrawStarts[i]=hits[i].start;m._multiDrawCounts[i]=hits[i].n}
  m._multiDrawCount=k
 }
 // Leave out materials that have nothing on screen or in the shadow area.
 settle(){
  for(const m of this.meshes.values()){let on=false;for(const r of m.ranges)if(r.tile.visible){on=true;break}m.visible=on}
 }
 clear(){
  for(const m of this.meshes.values()){this.stage.scene.remove(m);m.geometry.dispose()}
  this.meshes.clear();this.pages.clear();this.views.clear()
 }
}
// Join the fixed parts of a model that share a material. Groups listed in
// `movers` keep turning on their own; everything else becomes one mesh each.
function fuseParts(root,movers,shared){
 const T=THREE,jobs=new Map(),keep=new Set([root,...movers]),drop=[];
 root.updateMatrixWorld(true);
 const home=q=>{while(!keep.has(q))q=q.parent;return q};
 root.traverse(q=>{
  if(!q.isMesh||q.isInstancedMesh||q.isSkinnedMesh||Array.isArray(q.material)||q.children.length||keep.has(q)||!q.visible)return;
  const base=home(q),key=base.id+'/'+q.material.id+'/'+q.castShadow+q.receiveShadow+q.renderOrder;
  if(!jobs.has(key))jobs.set(key,{base,list:[]});jobs.get(key).list.push(q)
 });
 const inv=new T.Matrix4(),M=new T.Matrix4(),N=new T.Matrix3(),v=new T.Vector3();
 for(const {base,list} of jobs.values()){
  if(list.length<2)continue;
  const paint=list.some(q=>q.geometry.attributes.color)&&list[0].material.vertexColors,P=[],Q=[],U=[],C=[],I=[];
  inv.copy(base.matrixWorld).invert();
  for(const q of list){
   const g=q.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,c=g.attributes.color,at=P.length/3;
   M.multiplyMatrices(inv,q.matrixWorld);N.getNormalMatrix(M);const flip=M.determinant()<0;
   for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(M);P.push(v.x,v.y,v.z);
    if(n)v.fromBufferAttribute(n,i).applyMatrix3(N).normalize();else v.set(0,1,0);Q.push(v.x,v.y,v.z);
    U.push(u?u.getX(i):0,u?u.getY(i):0);if(paint)C.push(c?c.getX(i):1,c?c.getY(i):1,c?c.getZ(i):1)
   }
   const ix=g.index,count=ix?ix.count:p.count,from=max(0,g.drawRange.start),to=min(count,from+g.drawRange.count);
   for(let i=from;i+2<to;i+=3){const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,d=ix?ix.getX(i+2):i+2;I.push(at+a,at+(flip?d:b),at+(flip?b:d))}
   drop.push(q)
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3));geo.setAttribute('normal',new T.Float32BufferAttribute(Q,3));geo.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  if(paint)geo.setAttribute('color',new T.Float32BufferAttribute(C,3));
  geo.setIndex(I);
  const m=new T.Mesh(geo,list[0].material);m.castShadow=list[0].castShadow;m.receiveShadow=list[0].receiveShadow;m.renderOrder=list[0].renderOrder;base.add(m)
 }
 for(const q of drop){q.parent.remove(q);if(q.geometry!==shared)q.geometry.dispose()}
}
