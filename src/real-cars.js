
"use strict";
// Everyday cars at their real size. Each one is an outline in metres (z runs
// forward from the rear axle, y up from the road) plus a drawn skin for the
// flanks, nose and tail. Bare paint is left transparent so it can be resprayed.
const realShells=new Map(),realSkins=new Map(),REAL_SKIN=16,REAL_GLASS=17;
function realCar(style){const q=realCars[style];if(q&&!q.zr)prepareRealCar(q);return q||null}
function outline(list,z){
 if(z<=list[0][0])return list[0][1];
 for(let i=1;i<list.length;i++)if(z<=list[i][0]){
  // Monotone cubic through the measured points.
  const [a,b]=[list[i-1],list[i]],h=b[0]-a[0]||1e-6,m=(b[1]-a[1])/h,before=list[i-2],after=list[i+1];
  const s=(p,q)=>(q[1]-p[1])/(q[0]-p[0]||1e-6),lim=(x,y)=>x*y<=0?0:2*x*y/(x+y);
  const d0=before?lim(s(before,a),m):m,d1=after?lim(m,s(b,after)):m,t=(z-a[0])/h;
  return a[1]+h*(d0*t*(1-t)*(1-t)-d1*t*t*(1-t))+(b[1]-a[1])*t*t*(3-2*t)
 }
 return list.at(-1)[1]
}
function prepareRealCar(q){
 q.zr=2.235-q.wb/2;const a=q.top[0][0],b=q.top.at(-1)[0];
 q.z0=q.zr+a;q.z1=q.zr+b;q.mid=(q.z0+q.z1)/2;q.hubs=[q.zr,q.zr+q.wb];q.arch=q.r+.045;q.W=q.width/2;
 q.low??=[[a,q.sill+.1],[a+.3,q.sill+.02],[a+.5,q.sill],[b-.5,q.sill],[b-.2,q.sill+.02],[b,q.sill+.06]];
 q.view=[q.z0-.01,q.z1+.01,max(...q.top.map(p=>p[1]))+.02];
 q.rearTop=[q.zr+q.tail[0],q.tail[1]];q.frontTop=[q.zr+q.nose[0],q.nose[1]];
 q.glass=q.panes.map(([a,b])=>[q.zr+a,q.zr+b]);
 q.rear=[q.sill,q.tail[1]+.02,q.W];q.front=[q.sill,q.nose[1]+.02,q.W];
 const n=(x,y,w,h)=>[x/2048,y/1024,w/2048,h/1024];
 q.uv={side:n(0,0,2048,600),front:n(0,608,820,408),rear:n(828,608,820,408),wheel:n(1656,608,380,380),swatch:n(1800,1012,0,0).slice(0,2)}
}
function realShell(style,detail){
 const key=style*10+detail;if(realShells.has(key))return realShells.get(key);
 const q=realCar(style),vertices=[],indices=[],uv=[];
 // Vertex layout matches the other vehicles, so dents work the same way.
 const vert=(x,y,z,u,v,mat,c=1)=>{vertices.push(x,y,z,0,0,0,c,c,c,mat,0);uv.push(u,v);return vertices.length/11-1};
 const {z0,z1,W,belt}=q,L=z1-z0,fine=detail===0,zs=[],low=detail>2,n=fine?84:low?30:46,ends=fine?16:low?4:8;
 for(let i=0;i<=ends;i++)zs.push(z0+.34*(i/ends)**2);
 for(let i=1;i<n;i++)zs.push(z0+.34+(L-.68)*i/n);
 for(let i=ends;i>=0;i--)zs.push(z1-.34*(i/ends)**2);
 const arch=z=>{let y=0;for(const h of q.hubs){const d=abs(z-h);if(d<q.arch)y=max(y,q.r+sqrt(q.arch*q.arch-d*d))}return y};
 const roof=max(...q.top.map(p=>p[1]));
 const cols=zs.map(z=>{const T=outline(q.top,z-q.zr);return {z,T,B:min(T-.05,max(outline(q.low,z-q.zr),arch(z)))}});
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
 const rows=fine?16:low?6:9,seams=new Map(),quad=(a,b,c,d)=>indices.push(a,b,c,a,c,d);
 const pin=(k,i)=>{if(!seams.has(k))seams.set(k,[]);seams.get(k).push(i)};
 for(const s of [-1,1]){
  let last=null;
  cols.forEach((c,i)=>{
   const line=[];
   for(let j=0;j<=rows;j++){
    const t=j/rows,y=mix(c.B,c.T,1-(1-t)**1.450),x=s*width(c.z,y,c.T),k=vert(x,y,bow(x,c.z),...side(c.z,y),REAL_SKIN);
    line.push(k);if(j===rows)pin(s+'t'+i,k)
   }
   if(last)for(let j=0;j<rows;j++)quad(last[j],line[j],line[j+1],last[j+1]);
   last=line
  })
 }
 // One strip over the car: tail, boot, rear glass, roof, windscreen, bonnet, nose.
 const across=fine?14:low?4:8,path=[],first=cols[0],end=cols.at(-1);
 const rise=i=>1-(1-i/rows)**1.450;
 for(let i=0;i<rows;i++)path.push([first.z,mix(first.B,first.T,rise(i)),null]);
 cols.forEach((c,i)=>path.push([c.z,c.T,i]));
 for(let i=rows-1;i>=0;i--)path.push([end.z,mix(end.B,end.T,rise(i)),null]);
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
    const k=vert(x,h,zz,...at,t==='glass'?REAL_GLASS:REAL_SKIN);list.push(k);
    if(i!==null&&(j===0||j===across))pin((j?1:-1)+'t'+i,k);pin('r'+p+'_'+j,k)
   }
   return list
  };
  const now=row(type);
  if(prev){
   const from=prev.type===type?prev.line:prev.row(type),post=type==='glass'?[prev.row('paint'),row('paint')]:null;
   // Body-coloured pillars on both sides of the glass.
   for(let j=0;j<across;j++){const [a,b]=post&&(j===0||j===across-1)?post:[from,now];quad(a[j],a[j+1],b[j+1],b[j])}
  }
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
  // Mirrored along z on the way to the renderer, so front faces run clockwise here.
  else{const k=indices[i+1];indices[i+1]=indices[i+2];indices[i+2]=k}
  for(const k of [a,b,c]){N[k/11*3]+=nx;N[k/11*3+1]+=ny;N[k/11*3+2]+=nz}
 }
 for(const list of seams.values())if(list.length>1){
  const s=[0,0,0];for(const k of list){const l=hypot(N[k*3],N[k*3+1],N[k*3+2])||1;for(let d=0;d<3;d++)s[d]+=N[k*3+d]/l}
  for(const k of list)for(let d=0;d<3;d++)N[k*3+d]=s[d]
 }
 for(let k=0;k<N.length/3;k++){const l=hypot(N[k*3],N[k*3+1],N[k*3+2])||1;for(let d=0;d<3;d++)vertices[k*11+3+d]=N[k*3+d]/l}
 const shell={vertices:new Float32Array(vertices),indices,uv};realShells.set(key,shell);return shell
}
// ------------------------------------------------------------------ drawing
// A small set of pens that work in metres on any face of the car.
function realPens(c,glow,q,ends){
 const path=(k,p)=>{k.beginPath();p.forEach(([x,y],i)=>i?k.lineTo(x,y):k.moveTo(x,y));k.closePath()};
 const round=(k,p,r)=>{const n=p.length;k.beginPath();for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],d=p[(i+1)%n],m=q=>{const l=hypot(q[0]-b[0],q[1]-b[1]),t=min(.5,r/l);return [b[0]+(q[0]-b[0])*t,b[1]+(q[1]-b[1])*t]};const s=m(a),e=m(d);i?k.lineTo(...s):k.moveTo(...s);k.quadraticCurveTo(...b,...e)}k.closePath()};
 const P={c,
  fill(p,color,r=0){r?round(c,p,r):path(c,p);c.fillStyle=color;c.fill();return P},
  edge(p,color,w=.008,r=0){r?round(c,p,r):path(c,p);c.strokeStyle=color;c.lineWidth=w;c.stroke();return P},
  line(p,color='#05070acc',w=.007){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=w;c.lineJoin=c.lineCap='round';c.stroke();return P},
  curve(p,color='#05070acc',w=.007){c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length-1;i++){const m=i<p.length-2?[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2]:p[i+1];c.quadraticCurveTo(...p[i],...m)}c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.stroke();return P},
  rect(x,y,w,h,color,r=.006){return P.fill([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color,r)},
  both(f){f(1);f(-1);return P},
  glass(p,r=.03,trim='#0a0c0e'){
   const y=p.map(q=>q[1]),g=c.createLinearGradient(0,max(...y),0,min(...y));g.addColorStop(0,'#3c4a55');g.addColorStop(.4,'#1b242b');g.addColorStop(1,'#0b0f13');
   P.fill(p,g,r);c.save();round(c,p,r);c.clip();c.fillStyle='#ffffff12';const x=p.map(q=>q[0]),a=min(...x),b=max(...x);c.beginPath();c.moveTo(a+(b-a)*.55,3);c.lineTo(a+(b-a)*.72,3);c.lineTo(a+(b-a)*.5,0);c.lineTo(a+(b-a)*.33,0);c.fill();c.restore();
   return P.edge(p,trim,.018,r)},
  tail(p,r=.02,color='#a30f14'){const y=p.map(q=>q[1]),g=c.createLinearGradient(0,max(...y),0,min(...y));g.addColorStop(0,'#d9262a');g.addColorStop(.5,color);g.addColorStop(1,'#5c0709');P.fill(p,g,r);P.edge(p,'#1a0506',.006,r);r?round(glow,p,r):path(glow,p);glow.fillStyle='#f00';glow.fill();return P},
  head(p,r=.02,bulbs=[]){
   const y=p.map(q=>q[1]),g=c.createLinearGradient(0,max(...y),0,min(...y));g.addColorStop(0,'#eef5f9');g.addColorStop(.45,'#9fb0bc');g.addColorStop(1,'#dfe8ee');P.fill(p,g,r);P.edge(p,'#14181b',.010,r);
   for(const [x,y,s] of bulbs){P.dot(x,y,s,'#40505c');P.dot(x,y,s*.82,'#dfe9f0');P.dot(x,y,s*.42,'#ffffff');glow.beginPath();glow.arc(x,y,s,0,TAU);glow.fillStyle='#0f0';glow.fill()}return P},
  dot(x,y,r,color){c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();return P},
  ring(x,y,r,color,w){c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle=color;c.lineWidth=w;c.stroke();return P},
  bars(x0,x1,y0,y1,n,color,w,up=false){for(let i=0;i<n;i++){const t=(i+.5)/n;up?P.line([[mix(x0,x1,t),y0],[mix(x0,x1,t),y1]],color,w):P.line([[x0,mix(y0,y1,t)],[x1,mix(y0,y1,t)]],color,w)}return P},
  word(t,x,y,h,color,font='Racing'){c.save();c.translate(x,y);c.scale(h/100,-h/100);c.font='700 100px '+font+',Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(t,0,0);c.restore();return P},
  plate(y,text){P.rect(-.265,y-.058,.53,.116,'#101214',.012).rect(-.26,y-.054,.52,.108,'#f4f5f3',.010).rect(-.26,y-.054,.045,.108,'#1b4fa0',.006).word('GE',-.2375,y-.03,.03,'#fff','Road').word(text,.022,y-.004,.082,'#15181b','Road');return P}
 };
 // Lamps drawn on the nose or tail carry on round the corner at the same height.
 if(ends){
  const wrap=(name,front)=>{
   const paint=P[name];P[name]=(p,r,x)=>{
    const lamps=ends[name];if(!lamps?.length)return paint(p,r,name==='head'?[]:x);
    const zs=p.map(k=>k[0]),mid=(min(...zs)+max(...zs))/2,back=p.filter(k=>front?k[0]<mid:k[0]>mid).sort((a,b)=>b[1]-a[1]);
    const cut=lamps.map(l=>{const at=min(q.W*.88,max(...l.map(k=>k[0]))-.012),y=[];l.forEach((a,i)=>{const b=l[(i+1)%l.length];if((a[0]-at)*(b[0]-at)<=0&&a[0]!==b[0])y.push(mix(a[1],b[1],(at-a[0])/(b[0]-a[0])))});return y}).flat();
    if(cut.length<2||!back.length)return paint(p,r,name==='head'?[]:x);
    const lo=min(...cut),hi=max(...cut),edge=y=>{const list=front?[...q.top].reverse():q.top;for(let i=1;i<list.length;i++)if(list[i][1]>=y){const a=list[i-1],b=list[i];return mix(a[0],b[0],clamp((y-a[1])/(b[1]-a[1]||1),0,1))}return list[0][0]},out=front?.25:-.25;
    return paint([[edge(hi)+out,hi],...back,[edge(lo)+out,lo]],r,name==='head'?[]:x)
   }
  };
  wrap('head',true);wrap('tail',false)
 }
 return P
}
// Everyday traffic on a phone uses half-size artwork; the driver's car keeps it full.
function realSkin(style,hero=false){
 const small=!!summit?.compact&&(!hero||settings.lean),kind=style+(small?'s':'');
 if(realSkins.has(kind))return realSkins.get(kind);
 const T=THREE,q=realCar(style),art=canvasOf(2048,1024),shine=canvasOf(1024,512),c=art.getContext('2d'),g=shine.getContext('2d');
 g.fillStyle='#000';g.fillRect(0,0,1024,512);
 const lamps={head:[],tail:[]},on=(box,x0,x1,y0,y1,draw,ends)=>{
  const [bx,by,bw,bh]=[box[0]*2048,box[1]*1024,box[2]*2048,box[3]*1024];
  for(const [k,s] of [[c,1],[g,.5]]){k.save();k.scale(s,s);k.beginPath();k.rect(bx,by,bw,bh);k.clip();k.translate(bx,by+bh);k.scale(bw/(x1-x0),-bh/(y1-y0));k.translate(-x0,-y0)}
  draw(realPens(c,g,q,ends));c.restore();g.restore()
 };
 const note=name=>P=>{const own=P[name];P[name]=(p,...a)=>{if(p.every(k=>k[0]>0)&&max(...p.map(k=>k[0]))>q.W*.8)lamps[name].push(p);return own(p,...a)};q[name==='head'?'face':'back'](P)};
 on(q.uv.front,-q.W,q.W,q.front[0],q.front[1],note('head'));on(q.uv.rear,-q.W,q.W,q.rear[0],q.rear[1],note('tail'));
 on(q.uv.side,q.view[0]-q.zr,q.view[1]-q.zr,0,q.view[2],P=>{
  // Soft shade under the shoulder and along the sill, then the car's own detail.
  const k=P.c.createLinearGradient(0,q.sill,0,q.belt);k.addColorStop(0,'#0008');k.addColorStop(.28,'#0003');k.addColorStop(.62,'#0000');P.c.fillStyle=k;P.c.fillRect(-2,0,8,q.belt);
  q.flank(P);
  for(const z of [0,q.wb])P.ring(z,q.r,q.arch+.010,q.archTrim||'#0009',q.archTrim?.05:.022)
 },lamps);
 on(q.uv.wheel,-1,1,-1,1,q.rim);
 let own=[art,shine];if(small){own=own.map(c=>shrinkImage(c,.5));art.width=art.height=shine.width=shine.height=0}
 const map=new T.CanvasTexture(own[0]),lit=new T.CanvasTexture(own[1]);
 for(const m of [map,lit]){m.flipY=false;m.anisotropy=8;m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter}
 map.colorSpace=T.SRGBColorSpace;map.premultiplyAlpha=true;
 releaseAfterUpload(map);releaseAfterUpload(lit);
 const skin={map,lit};realSkins.set(kind,skin);return skin
}
function realFinish(style,hero){
 const T=THREE,{map,lit}=realSkin(style,hero),brake={value:0},night={value:0};
 const body=new T.MeshPhysicalMaterial({map,metalness:.22,roughness:.36,clearcoat:.85,clearcoatRoughness:.24,envMapIntensity:.95,side:T.DoubleSide});
 body.onBeforeCompile=p=>{
  p.uniforms.litMap={value:lit};p.uniforms.brakeGlow=brake;p.uniforms.headGlow=night;
  p.fragmentShader='uniform sampler2D litMap;uniform float brakeGlow,headGlow;float drawn=0.;\n'+p.fragmentShader
   .replace('#include <map_fragment>','vec4 skin=texture2D(map,vMapUv);drawn=skin.a;diffuseColor.rgb=diffuseColor.rgb*(1.-skin.a)+skin.rgb;')
   .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-.8*drawn;')
   .replace('#include <emissivemap_fragment>','vec3 bulbs=texture2D(litMap,vMapUv).rgb;totalEmissiveRadiance+=skin.rgb*bulbs.r*brakeGlow*vec3(1.,.18,.12)+bulbs.g*headGlow*vec3(1.,.95,.84);')
 };
 body.customProgramCacheKey=()=>'realCar';
 return {body,brake,night}
}
// Put the body and its wheels into a vehicle. Dents bend the same mesh.
function dressRealCar(car,style,detail,driver,color){
 const T=THREE,q=realCar(style),looks=car.realLooks??=new Map();
 if(!looks.has(style))looks.set(style,realFinish(style,car.hero));
 const look=looks.get(style),clean=realShell(style,min(1,detail));let shell=clean;car.look=look;
 look.body.color.set(car.hero?finishes[color][1]:civilPaint[color]);
 if(driver?.damage?.marks.length){
  const pool=car.stage.realDents??=new WeakMap();let e=pool.get(driver.damage);
  if(!e||e.version!==driver.damage.version||e.style!==style||e.detail!==detail){e={version:driver.damage.version,style,detail,shell:crushPanels(clean,style,driver.damage,min(1,detail),false)};pool.set(driver.damage,e)}
  shell=e.shell
 }
 const key='real'+style+detail;
 if(car.key===key&&car.parts===shell)return;
 if(car.pilot)car.pilot.root.visible=false;
 car.key=key;car.parts=shell;car.prevKey=-1;car.mirrorPart=null;
 for(const unit of car.units)for(let i=unit.children.length-1;i>=0;i--){const m=unit.children[i];if(m.isMesh||m.userData.extra){unit.remove(m);if(m.userData.own)m.geometry.dispose()}}
 const parts=shell===clean?(car.stage.realParts??=new Map()):null,cache=style*10+min(1,detail);let list=parts?.get(cache);
 if(!list){
  const v=shell.vertices,n=v.length/11,P=new Float32Array(n*3),N=new Float32Array(n*3),groups=new Map();
  for(let i=0;i<n;i++){const k=i*11;P[i*3]=v[k];P[i*3+1]=v[k+1]-.345;P[i*3+2]=CG-v[k+2];N[i*3]=v[k+3];N[i*3+1]=v[k+4];N[i*3+2]=-v[k+5]}
  const pos=new T.BufferAttribute(P,3),nor=new T.BufferAttribute(N,3),uv=new T.Float32BufferAttribute(clean.uv,2);
  for(let i=0;i<shell.indices.length;i+=3){const m=clean.vertices[shell.indices[i]*11+9];if(!groups.has(m))groups.set(m,[]);groups.get(m).push(shell.indices[i],shell.indices[i+1],shell.indices[i+2])}
  list=[...groups].map(([m,idx])=>{const g=new T.BufferGeometry();g.setAttribute('position',pos);g.setAttribute('normal',nor);g.setAttribute('uv',uv);g.setIndex(idx);g.computeBoundingSphere();return [m,g]});
  parts?.set(cache,list)
 }
 const M=realExtras.mats??={glass:new T.MeshPhysicalMaterial({color:0x10181e,metalness:.1,roughness:.2,clearcoat:.6,clearcoatRoughness:.12,envMapIntensity:.8,side:T.DoubleSide}),under:new T.MeshStandardMaterial({color:0x060708,roughness:.95,side:T.DoubleSide}),trim:new T.MeshStandardMaterial({color:0x17191b,roughness:.62}),chrome:new T.MeshStandardMaterial({color:0xd6dce0,roughness:.18,metalness:1}),mirror:new T.MeshStandardMaterial({color:0x9fb0bb,roughness:.05,metalness:1})};
 for(const [m,g] of list){const mesh=new T.Mesh(g,m===REAL_SKIN?look.body:m===REAL_GLASS?M.glass:M.under);mesh.userData.own=!parts;mesh.castShadow=mesh.receiveShadow=detail<2;car.body.add(mesh)}
 if(detail<2)realExtras(car,q,look,M);
 // Turning wheels keep their tyres and brakes under a drawn rim.
 const wheels=car.stage.realWheels??=new Map();
 if(!wheels.has(min(1,detail)))wheels.set(min(1,detail),machineGeometry(10,min(1,detail)).filter(p=>p.unit>0));
 for(const {g,m,unit} of wheels.get(min(1,detail))){const mesh=new T.Mesh(g,car.finish[m]);mesh.castShadow=mesh.receiveShadow=detail<2;car.units[unit].add(mesh)}
 if(!q.disc){
  const [a,b,w,h]=q.uv.wheel,d=q.disc=new T.CircleGeometry(.268,30),u=d.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,a+w*u.getX(i),b+h*(1-u.getY(i)))
 }
 const rim=look.rim??=Object.assign(look.body.clone(),{metalness:.5,color:new T.Color(0x2a2d30),onBeforeCompile:look.body.onBeforeCompile,customProgramCacheKey:look.body.customProgramCacheKey});
 car.hubs.forEach((hub,j)=>{const s=j%2?1:-1,m=new T.Mesh(q.disc,rim);m.rotation.y=s*PI/2;m.position.x=s*.128;hub.roll.add(m)})
}
// Mirrors, rails, bumpers and wipers stand proud of the body.
function realExtras(car,q,look,M){
 const T=THREE,g=new T.Group(),box=(mat,x,y,z,w,h,d,ry=0)=>{const m=new T.Mesh(realExtras.box??=new T.BoxGeometry(1,1,1),mat);m.scale.set(w,h,d);m.position.set(x,y-.345,CG-(q.zr+z));m.rotation.y=ry;m.castShadow=m.receiveShadow=true;g.add(m);return m};
 g.userData.extra=true;
 realExtras.paints??=new WeakMap();let paint=realExtras.paints.get(look);
 if(!paint){paint=new T.MeshPhysicalMaterial({metalness:.22,roughness:.36,clearcoat:1,clearcoatRoughness:.09});paint.color=look.body.color;realExtras.paints.set(look,paint)}
 realExtras.shell??=new T.SphereGeometry(1,18,12);
 const [mz,my]=q.mirror,W=q.W;
 for(const s of [-1,1]){
  const big=q.bigMirror?1.750:1,m=new T.Mesh(realExtras.shell,q.blackMirror?M.trim:paint);m.scale.set(.095,.068*big,.052);m.position.set(s*(W+.045),my+.05*big-.345,CG-(q.zr+mz));m.castShadow=true;g.add(m);
  box(M.mirror,s*(W+.045),my+.05*big,mz-.050,.135,.092*big,.004);box(M.trim,s*(W-.03),my+.012,mz+.01,.12,.022,.045);
  if(q.rails){const x=s*(W-q.lean-.075),y=q.rails[2];box(M.trim,x,y,(q.rails[0]+q.rails[1])/2,.034,.026,q.rails[1]-q.rails[0]);for(const t of [0,.5,1])box(M.trim,x,y-.035,mix(q.rails[0]+.03,q.rails[1]-.03,t),.03,.06,.07)}
 }
 for(const [z,y,h,d,chrome] of q.bumpers||[]){
  box(M.trim,0,y,z,W*2-.03,h,d);for(const s of [-1,1])box(M.trim,s*(W-.025),y,z-Math.sign(z)*.14,.06,h,.3);
  if(chrome)box(M.chrome,0,y+h*.32,z+Math.sign(z)*(d/2+.002),W*2-.06,h*.22,.006)
 }
 const e=q.panes.at(-1);for(const x of [-.1,.42]){const m=box(M.trim,x,outline(q.top,e[1]-.06)+.045,e[1]-.06,.44,.012,.014);m.rotation.z=.04}
 car.body.add(g)
}
