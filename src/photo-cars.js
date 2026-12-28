
"use strict";
// Car bodies built from photographs. The side photo gives the outline and the
// skin of both flanks; straightened front and rear photos cover the two ends.
// Sizes are the real ones in metres. tools/photo_cars.py writes the data.
const photoShells=new Map(),photoSkins=new Map(),PHOTO=16,PHOTO_GLASS=17;
function photoCar(style){return typeof photoCars==='undefined'?null:photoCars[style]||null}
function photoHeight(list,q,z){
 const t=clamp((z-q.z0)/(q.z1-q.z0))*(list.length-1),i=min(list.length-2,floor(t));
 return mix(list[i],list[i+1],t-i)/1000
}
function photoShell(style,detail){
 const key=style*10+detail;if(photoShells.has(key))return photoShells.get(key);
 const q=photoCar(style),vertices=[],indices=[],uv=[];
 // Vertex layout matches the other vehicles, so dents work the same way.
 const vert=(x,y,z,u,v,mat,c=1)=>{vertices.push(x,y,z,0,0,0,c,c,c,mat,0);uv.push(u,v);return vertices.length/11-1};
 const {z0,z1,W,belt}=q,L=z1-z0,fine=detail===0,zs=[],n=fine?84:46,ends=fine?16:8;
 for(let i=0;i<=ends;i++)zs.push(z0+.34*(i/ends)**2);
 for(let i=1;i<n;i++)zs.push(z0+.34+(L-.68)*i/n);
 for(let i=ends;i>=0;i--)zs.push(z1-.34*(i/ends)**2);
 const arch=z=>{let y=0;for(const h of q.hubs){const d=abs(z-h);if(d<q.arch)y=max(y,q.r+sqrt(q.arch*q.arch-d*d))}return y};
 const roof=max(...q.top)/1000;
 const cols=zs.map(z=>{const T=photoHeight(q.top,q,z);return {z,T,B:min(T-.05,max(photoHeight(q.bottom,q,z),arch(z)))}});
 const width=(z,y,T)=>{
  const near=max(0,1-min(z-z0,z1-z)/.55);
  let w=W*(1-.075*near*near);
  if(y>belt)w-=q.lean*((y-belt)/(roof-belt))**1.150;
  w-=.045*smooth(.42,.18,y);
  return w-.062*exp(-max(0,T-y)/.030)
 };
 // The nose and tail are bowed: corners sit further back than the middle.
 const bow=(x,z)=>{const t=(abs(x)/W)**2.600;return z-q.bow*t*smooth(z1-.62,z1,z)+q.bow*.72*t*smooth(z0+.55,z0,z)};
 const [sx,sy,sw,sh]=q.uv.side,side=(z,y)=>[sx+sw*(z-q.view[0])/(q.view[1]-q.view[0]),sy+sh*(1-y/q.view[2])];
 const face=(name,x,y)=>{const [a,b,w,h]=q.uv[name],f=q[name];const s=name==='front'?-1:1;return [a+w*clamp(.5+s*x/(2*f[2]),.004,.996),b+h*clamp(1-(y-f[0])/(f[1]-f[0]),.004,.996)]};
 const rows=fine?16:9,seams=new Map(),quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
 const pin=(k,i)=>{if(!seams.has(k))seams.set(k,[]);seams.get(k).push(i)};
 for(const s of [-1,1]){
  let last=null;
  cols.forEach((c,i)=>{
   const line=[];
   for(let j=0;j<=rows;j++){
    const t=j/rows,y=mix(c.B,c.T,1-(1-t)**1.450),x=s*width(c.z,y,c.T),k=vert(x,y,bow(x,c.z),...side(c.z,y),PHOTO);
    line.push(k);if(j===rows)pin(s+'t'+i,k)
   }
   if(last)for(let j=0;j<rows;j++)quad(last[j],line[j],line[j+1],last[j+1]);
   last=line
  })
 }
 // One strip over the car: tail, boot, rear glass, roof, windscreen, bonnet, nose.
 const across=fine?14:8,path=[],first=cols[0],end=cols.at(-1);
 for(let i=0;i<4;i++)path.push([first.z,mix(first.B,first.T,i/4),null]);
 cols.forEach((c,i)=>path.push([c.z,c.T,i]));
 for(let i=1;i<=4;i++)path.push([end.z,mix(end.T,end.B,i/4),null]);
 const kind=(z,y)=>z<q.rearTop[0]&&y<=q.rearTop[1]+.03?'rear':z>q.frontTop[0]&&y<=q.frontTop[1]+.03?'front':q.glass.some(g=>z>g[0]&&z<g[1])?'glass':'paint';
 let prev=null;
 path.forEach(([z,y,i],p)=>{
  const q0=path[max(0,p-1)],q1=path[min(path.length-1,p+1)],level=abs(q1[0]-q0[0])/(hypot(q1[0]-q0[0],q1[1]-q0[1])||1);
  const type=prev?kind((z+prev.z)/2,(y+prev.y)/2):'rear',col=i===null?(z<q.mid?first:end):cols[i],X=width(z,y,col.T);
  const row=t=>{
   const list=[];
   for(let j=0;j<=across;j++){
    const f=j/across*2-1,x=X*f,h=y+(1-f*f)*(.028+.020*smooth(belt,roof,y))*level,zz=bow(x,z);
    const at=t==='rear'||t==='front'?face(t,x,h):q.uv.swatch;
    const k=vert(x,h,zz,...at,t==='glass'?PHOTO_GLASS:PHOTO);list.push(k);
    if(i!==null&&(j===0||j===across))pin((j?1:-1)+'t'+i,k);pin('r'+p+'_'+j,k)
   }
   return list
  };
  const now=row(type);
  if(prev){const from=prev.type===type?prev.line:prev.row(type);for(let j=0;j<across;j++)quad(from[j],from[j+1],now[j+1],now[j])}
  prev={z,y,type,line:now,row}
 });
 // Dark floor and wheel wells.
 let floorRow=null;
 for(const c of cols){
  const line=[-1,1].map(s=>{const x=s*(width(c.z,c.B,c.T)-.006);return vert(x,c.B+.004,bow(x,c.z),0,0,0,.035)});
  if(floorRow)quad(floorRow[0],line[0],line[1],floorRow[1]);floorRow=line
 }
 // Smooth normals, shared across the seams so the shoulders look rounded.
 const N=new Float32Array(vertices.length/11*3);
 for(let i=0;i<indices.length;i+=3){
  const [a,b,c]=[indices[i]*11,indices[i+1]*11,indices[i+2]*11],v=vertices;
  const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2],u=v[c]-v[a],p=v[c+1]-v[a+1],w=v[c+2]-v[a+2];
  let nx=y*w-z*p,ny=z*u-x*w,nz=x*p-y*u;
  // Every panel faces away from the middle of the car.
  const mx=(v[a]+v[b]+v[c])/3,my=(v[a+1]+v[b+1]+v[c+1])/3-.62,mz=(v[a+2]+v[b+2]+v[c+2])/3;
  if(nx*mx+ny*my*1.400+nz*(mz-clamp(mz,z0+.7,z1-.7))<0){nx=-nx;ny=-ny;nz=-nz}
  for(const k of [a,b,c]){N[k/11*3]+=nx;N[k/11*3+1]+=ny;N[k/11*3+2]+=nz}
 }
 for(const list of seams.values())if(list.length>1){
  const s=[0,0,0];for(const k of list){const l=hypot(N[k*3],N[k*3+1],N[k*3+2])||1;for(let d=0;d<3;d++)s[d]+=N[k*3+d]/l}
  for(const k of list)for(let d=0;d<3;d++)N[k*3+d]=s[d]
 }
 for(let k=0;k<N.length/3;k++){const l=hypot(N[k*3],N[k*3+1],N[k*3+2])||1;for(let d=0;d<3;d++)vertices[k*11+3+d]=N[k*3+d]/l}
 const shell={vertices:new Float32Array(vertices),indices,uv};photoShells.set(key,shell);return shell
}
// A photo skin. Alpha marks original paint, which can be resprayed in the shop.
function photoSkin(stage,style){
 if(photoSkins.has(style))return photoSkins.get(style);
 const T=THREE,map=new T.Texture(),image=new Image();
 map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.anisotropy=8;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
 image.onload=()=>{map.image=image;map.needsUpdate=true;dirty=true};image.src=photoCar(style).skin;
 photoSkins.set(style,map);return map
}
function photoFinish(stage,style){
 const T=THREE,q=photoCar(style),map=photoSkin(stage,style);
 const body=new T.MeshPhysicalMaterial({map,metalness:.12,roughness:.42,clearcoat:.8,clearcoatRoughness:.12,envMapIntensity:.75,side:T.DoubleSide});
 const spray={value:new T.Color(1,1,1)},on={value:0},lamps={value:0},night={value:0};
 body.onBeforeCompile=p=>{
  p.uniforms.spray=spray;p.uniforms.sprayed=on;p.uniforms.brakeGlow=lamps;p.uniforms.headGlow=night;
  p.uniforms.rearBox={value:new T.Vector4(...q.uv.rear)};p.uniforms.headBox={value:new T.Vector4(...q.uv.front)};p.uniforms.headBand={value:new T.Vector2(...q.headBand)};
  p.fragmentShader='uniform vec3 spray;uniform float sprayed,brakeGlow,headGlow;uniform vec4 rearBox,headBox;uniform vec2 headBand;vec3 skinGlow;\n'+p.fragmentShader.replace('#include <map_fragment>',`
   vec4 skin=texture2D(map,vMapUv);
   float enamel=clamp((1.-skin.a)*2.,0.,1.);
   float tone=dot(skin.rgb,vec3(.2126,.7152,.0722))/${q.tone.toFixed(4)};
   vec3 fresh=spray*min(tone,1.8)+max(0.,tone-1.8)*.25;
   skinGlow=vec3(0.);
   if(vMapUv.x>rearBox.x&&vMapUv.y>rearBox.y&&vMapUv.y<rearBox.y+rearBox.w)skinGlow=skin.rgb*vec3(1.,.25,.2)*smoothstep(.06,.3,skin.r-max(skin.g,skin.b))*(1.-enamel)*brakeGlow;
   if(vMapUv.x<headBox.x+headBox.z&&vMapUv.y>headBox.y+headBox.w*headBand.x&&vMapUv.y<headBox.y+headBox.w*headBand.y&&abs(vMapUv.x-headBox.x-headBox.z*.5)>headBox.z*.24)skinGlow+=smoothstep(.12,.5,dot(skin.rgb,vec3(.33)))*(1.-enamel)*vec3(1.,.94,.8)*headGlow;
   diffuseColor.rgb*=mix(skin.rgb,fresh,enamel*sprayed);
  `).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=skinGlow;')
 };
 body.customProgramCacheKey=()=>'photo'+style;
 return {body,spray,on,lamps,night}
}
// Swap the photo body and real wheel faces into a vehicle.
function dressPhotoCar(car,style,detail,driver,color,stock){
 const T=THREE,q=photoCar(style),looks=car.photoLooks??=new Map();
 if(!looks.has(style))looks.set(style,photoFinish(car.stage,style));
 const look=looks.get(style);look.on.value=stock?0:1;look.spray.value.set(car.hero?finishes[color][1]:civilPaint[color]||'#fff');
 let shell=photoShell(style,detail);
 if(driver?.damage){
  const pool=car.stage.photoDents??=new WeakMap();let e=pool.get(driver.damage);
  if(!e||e.version!==driver.damage.version||e.style!==style||e.detail!==detail){e={version:driver.damage.version,style,detail,shell:crushPanels(shell,style,driver.damage,detail,false)};pool.set(driver.damage,e)}
  shell=e.shell
 }
 const key='photo'+style+detail;
 if(car.key===key&&car.parts===shell)return look;
 car.key=key;car.parts=shell;car.prevKey=-1;car.mirrorPart=null;
 for(const unit of car.units)for(let i=unit.children.length-1;i>=0;i--){const m=unit.children[i];if(m.isMesh){unit.remove(m);if(m.userData.own)m.geometry.dispose()}}
 const source=photoShell(style,detail),v=shell.vertices,n=v.length/11,P=new Float32Array(n*3),N=new Float32Array(n*3),C=new Float32Array(n*3);
 for(let i=0;i<n;i++){
  const k=i*11;P.set([v[k],v[k+1]-.345,CG-v[k+2]],i*3);N.set([v[k+3],v[k+4],-v[k+5]],i*3);
  const c=v[k+9]===PHOTO||v[k+9]===PHOTO_GLASS?min(1,v[k+6]):v[k+6];C.fill(c,i*3,i*3+3)
 }
 const groups=new Map();
 for(let i=0;i<shell.indices.length;i+=3){const a=shell.indices[i],m=v[a*11+9];if(!groups.has(m))groups.set(m,[]);groups.get(m).push(a,shell.indices[i+1],shell.indices[i+2])}
 for(const [m,idx] of groups){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(source.uv,2));g.setIndex(idx);
  const mesh=new T.Mesh(g,m===PHOTO?look.body:m===PHOTO_GLASS?car.photoGlass??=new T.MeshPhysicalMaterial({color:0x0b1116,metalness:.1,roughness:.08,clearcoat:1,envMapIntensity:1.1,side:T.DoubleSide}):car.finish[0]);
  mesh.userData.own=true;mesh.castShadow=mesh.receiveShadow=true;car.body.add(mesh)
 }
 // Keep the turning wheels and cover each one with its photographed face.
 const wheels=(car.stage.photoWheels??=new Map());
 if(!wheels.has(detail))wheels.set(detail,machineGeometry(10,detail).filter(p=>p.unit>0));
 for(const {g,m,unit} of wheels.get(detail)){const mesh=new T.Mesh(g,car.finish[m]);mesh.castShadow=mesh.receiveShadow=true;car.units[unit].add(mesh)}
 const [a,b,w,h]=q.uv.wheel,disc=new T.CircleGeometry(.262,28),uvs=disc.attributes.uv;
 for(let i=0;i<uvs.count;i++)uvs.setXY(i,a+w*uvs.getX(i),b+h*(1-uvs.getY(i)));
 car.hubs.forEach((hub,j)=>{
  const mesh=new T.Mesh(disc,look.body),s=j%2?1:-1;mesh.rotation.y=s*PI/2;mesh.position.x=s*.137;hub.roll.add(mesh)
 });
 return look
}
