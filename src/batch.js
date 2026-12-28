
"use strict";
// Reusable, indexed batches keep draw calls proportional to visible materials,
// independent of how many rail supports, pines or rocks a section contains.
class MountainBatch{
 constructor(){this.layers=new Map();this.trunks=[]}
 part(key){
  if(!this.layers.has(key))this.layers.set(key,{xyz:[],uv:[],indices:[],tint:[]});
  return this.layers.get(key)
 }
 vertex(g,p,u,v,shade){
  g.xyz.push(p[0],p[1],-p[2]);g.uv.push(u,v);
  g.tint.push(shade,shade,shade)
 }
 quad(name,a,b,c,d,u=0,v=0,r=1,s=1,shade=1){
  const g=this.part(name),i=g.xyz.length/3;
  this.vertex(g,a,u,v,shade);this.vertex(g,b,r,v,shade);this.vertex(g,c,r,s,shade);this.vertex(g,d,u,s,shade);
  g.indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 strip(name,rows){
  const g=this.part(name),n=rows[0].length;
  for(let i=0;i<rows.length;i++)for(let j=0;j<n;j++){
   const [p,u,v,shade=1]=rows[i][j],k=g.xyz.length/3;
   this.vertex(g,p,u,v,shade);
   if(i&&j)g.indices.push(k-n-1,k-n,k,k-n-1,k,k-1)
  }
 }
 post(name,p,x,h,w,y=0,depth=w,lum=1){
  const at=(s,t,d)=>point(p,x+s*w*.5,y+t*h,d*depth*.5);
  for(let i of [-1,1]){
   this.quad(name,at(-1,0,i),at(1,0,i),at(1,1,i),at(-1,1,i),0,0,1,1,lum);
   this.quad(name,at(i,0,-1),at(i,0,1),at(i,1,1),at(i,1,-1),0,0,1,1,lum*.85)
  }
  this.quad(name,at(-1,1,1),at(1,1,1),at(1,1,-1),at(-1,1,-1))
 }
 tree(p,x,y,h,idx,angle,rand,far=false){
  const pos=point(p,x,y),w=h*(idx===2?.51:.445)*rand(.93,1.11);
  this.trunks.push([pos[0],pos[2],.09+h*.012,'Tree']);
  for(let i=0;i<(far?2:3);i++){
   const a=angle+i*(far?1.571:1.0472),dx=cos(a)*w*.5,dz=sin(a)*w*.5;
   const at=(u,v)=>[pos[0]+u*dx,pos[1]+v*h,pos[2]+u*dz];
   this.quad('pine'+idx,at(-1,0),at(1,0),at(1,1),at(-1,1),i%2,0,1-i%2,1,rand(.74,1.11))
  }
  if(!far&&h>5)this.post('bark',p,x,h*.6,h*.014,y,h*.015)
 }
 outcrop(p,side,x,y,r,rand){
  const rows=[],n=7,depth=r*rand(.63,1.61);
  const phase=rand(0,6.28),rough=Array.from({length:n},()=>rand(.72,1.2));
  for(const [level,size] of [[-.47,.94],[.28,1],[.78,.68],[.99,.018]]){
   const row=[];
   for(let j=0;j<=n;j++){
    const a=TAU*j/n+phase,d=rough[j%n]*r*size;
    row.push([point(p,side*(x+cos(a)*d+level*.15*r),y+(level+.13*sin(a))*r,sin(a)*d*depth/r),j*r*.104,level*r*.28,clamp(.57+.55*level,.38,1)])
   }
   rows.push(row)
  }
  this.strip('rock',rows)
 }
 build(materials){
  const T=THREE,group=new T.Group();
  for(const [name,data] of this.layers){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(data.xyz,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2));
   geo.setAttribute('color',new T.Float32BufferAttribute(data.tint,3));
   geo.setIndex(data.indices);geo.computeVertexNormals();geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,materials[name]);
   mesh.castShadow=!['road','gravel','grass','tuft','checkers','lamp'].includes(name);
   mesh.receiveShadow=true;group.add(mesh)
  }
  return group
 }
}
function buildPass(start,end,materials){
 const b=new MountainBatch(),rand=rng((start+902)*30217);
 const samples=[];
 for(let s=start;s<=end;s+=2)samples.push(road(s));
 b.strip('road',samples.map(p=>[-HALF,-3.2,0,3.2,HALF].map(x=>[point(p,x),x/(2*HALF)+.5,-p.s/21.4,abs(x)>5?.8:1])));
 for(let side of [-1,1]){
  const shoulder=[],rocks=[],hill=[],drop=[],guard=[];
  for(const p of samples){
   const s=p.s,sideRock=cliff(s,side);
   const at=(x,y=0,z=0)=>point(p,x*side,y,z);
   const rumble=.052*sin(.3*s+side)+.073*sin(.19*s);
   shoulder.push([[at(HALF),0,s/4.5],[at(5.81,-.025),.11,s/4.5],[at(6.24+rumble,-.096),.23,s/4.5]]);
   // The continuous W-shaped steel beam has two ridges and rolled edges.
   guard.push([[5.65,.372],[5.587,.402],[5.541,.478],[5.555,.53],[5.633,.602],[5.551,.679],[5.541,.727],[5.606,.79],[5.644,.811]].map(([x,y],i)=>[at(x,y),s/4.5,i/8,i===4?.74:1]));
   const rough=scrub(s*37.8+side*205);
   const f=.72+.28*rough;
   const top=sideRock*(13+5*sin(s*.029)+3.2*cos(s*.088)+2.66*rough+2.5*sin(s*.0041));
   const foot=6.43+rumble+.48*rough;
   const opening=1-sideRock;
   const toe=at(foot+.66,-.21+sideRock*.53);
   hill.push([[at(6.24+rumble,-.096),0,s/5.5,.72],[toe,.226,s/5.5,.91]]);
   const row=[[toe,s/9.3,0,.61]];
   for(let i=1;i<=8;i++){
    const v=i/8,ledge=(i%3===1?.21:1.04)*(.93+.49*rough);
    const x=foot+.96+v*(6+opening*9)+ledge+1.17*sin(s*.094+v*2.75)+.39*cos(s*.364+i*1.775);
    const y=top*v+sideRock*(.25+.44*sin(s*.42+i*.57))-(1.03+v*8.8)*opening;
    row.push([at(x,y),s/9.3+(sin(i*2+s*.11)*.086),v*2.45+.12*sin(s*.073+i),f*(.8+v*.29)])
   }
   rocks.push(row);
   drop.push([[row[8][0],s/12,0,.77],[at(26,top*.8+1.39*sin(s*.133)-opening*18.4),s/12,1,.7],
    [at(39,top*.56-38*opening+2.33*cos(s*.046)),s/12,2.5,.52],
    [at(54,top*.36-71*opening),s/12,4.8,.4]]);
  }
  b.strip('gravel',shoulder);b.strip('steel',guard);b.strip('grass',hill);b.strip('rock',rocks);b.strip('grass',drop);
  for(let s=start;s<end;s+=3){
   const p=road(s),f=cliff(s,side),v=rand(),covered=shelterAt(s)>.12;
   const at=(x,y,z=0)=>point(p,side*x,y,z);
   b.post('metal',p,5.704*side,.92,.106,-.11,.154);
   if(s%15===0){
    b.post('post',p,5.906*side,1.344,.159,-.07,.098);
    b.post('amber',p,5.535*side,.096,.032,.57,.128)
   }
   if(covered)continue;
   const height=rand(7.7,17.4);
   if(f<.16&&v<.44&&sin(s*.034+side*3+2.29)<.54){
    b.tree(p,rand(8.31,12.38)*side,-1.54,height,rand()<.69?0:1,rand(0,3),rand)
   }
   if(f<.38&&rand()<.67){
    b.tree(p,side*rand(14.3,23),rand(-10.7,-7.6),height*1.18,rand()<.66?0:2,v*PI,rand,true)
   }
   if(f>.53&&rand()<.54){
    const top=f*(12+5*sin(s*.029)+3.2*cos(s*.088)+2.5*sin(s*.0041));
    b.tree(p,rand(14.1,18.4)*side,top-2.18,height*.95,rand()<.67?0:2,v*PI,rand,true)
   }
   if(f>.28&&rand()<.69){
    const radius=rand(.43,2.51);b.outcrop(p,side,6.49+radius,-.29,radius,rand)
   }
   if(v>.14){
    b.quad('tuft',at(5.9,-.077),at(7.49,-.127),at(7.49,.45),at(5.9,.51),0,0,1,1,.88);
    if(rand()<.53)b.outcrop(p,side,rand(6,6.8),-.061,rand(.12,.54),rand)
   }
   if(p.turn&&p.turn.dir===-side&&s>p.turn.a-13&&s<p.turn.b-15&&s%27===0){
    b.post('metal',p,6.13*side,1.82,.08,-.18);
    const signAt=(k,h)=>point(p,6.13*side+k*.84,h,side*k*.47);
    b.quad('sign',signAt(-1,1.35),signAt(1,1.35),signAt(1,2.22),signAt(-1,2.22),side>0?1:0,0,side>0?0:1,1)
   }
   if((s%1200<39||s%1200>1144)&&s%18===0&&s>=16&&s<LENGTH){
    b.quad('flag',at(5.98,-.1),at(5.26,-.1),at(5.26,3.42),at(5.98,3.42),side<0?0:1,0,side<0?1:0,1)
   }
  }
 }
 for(const [begin,stop,side] of galleries)for(let n=begin;n<stop;n+=9){
  if(n<start||n>=end)continue;
  const p=road(n),q=road(min(stop,n+9));
  const span=(x,y,i,j,k='concrete',l=1)=>{
   b.quad(k,point(p,x*side,y),point(q,x*side,y),point(q,i*side,j),point(p,i*side,j),0,0,2,1,l)
  };
  span(6.12,-.23,6.12,5.49);span(6.12,5.33,-6.16,5.33,'concrete',.59);
  span(-6.16,4.88,-6.16,6.08);span(-6.16,6.08,6.12,6.08);
  span(6.088,1.15,6.088,1.29,'metal');
  b.post('concrete',p,-6.29*side,5.44,.67,-.12,.7);
  b.post('concrete',p,0,.46,12.6,4.91,.56);
  for(let j of [-1,1])b.quad('lamp',point(p,j*3-.11,5.304,2),point(p,j*3+.11,5.304,2),point(p,j*3+.11,5.304,4),point(p,j*3-.11,5.304,4));
  if(n===begin||n+9>=stop){
   const base=n===begin?p:q;
   b.post('concrete',base,0,1.2,13.83,4.91,.6);
   for(let i of [-1,1]){
    b.post('concrete',base,i*6.42,5.71,.71,-.17);
    b.quad('hazard',point(base,i*6.1,.63,-.387),point(base,i*6.73,.63,-.387),point(base,i*6.73,3,-.387),point(base,i*6.1,3,-.387))
   }
  }
 }
 for(const s of [0,1200,2400,3600,LENGTH]){
  if(s<start||s>=end)continue;
  const p=road(s),q=road(s+1.33);
  b.quad('checkers',point(p,-5,.012),point(p,5,.012),point(q,5,.012),point(q,-5,.012),0,0,8,1,s%LENGTH===0?1:.49);
  if(s===LENGTH){
   for(let side of [-1,1])b.post('metal',p,5.9*side,5.9,.49);
   b.quad('finish',point(p,-6.2,4.68),point(p,6.2,4.68),point(p,6.2,6.32),point(p,-6.2,6.32))
  }
 }
 return b.build(materials)
}

