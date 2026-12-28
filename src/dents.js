
"use strict";
// The pristine body is immutable. Rebuild only on a new impact, from the
// original control points so changing LOD never erases a dent or bends an axle.
const repairedShells=new Map(),deformedShells=new WeakMap();
function shellFor(c,style,lod,inside=false){
 const k=style*10+lod+(inside==='seated'?600:inside?300:0);
 if(!repairedShells.has(k))repairedShells.set(k,inside?buildCar(style,lod,inside):modelFor(style,lod));
 const shell=repairedShells.get(k),d=c?.damage;
 if(!d||lod===3)return shell;
 let memo=deformedShells.get(d);
 if(!memo||memo.version!==d.version){
  memo={version:d.version,models:new Map()};deformedShells.set(d,memo)
 }
 // Broken glass is only shown on the parked car in damage inspection.
 const variant=k+(c.inspecting?1000:0);
 if(!memo.models.has(variant))memo.models.set(variant,crushPanels(shell,style,d,lod,c.inspecting));
 return memo.models.get(variant)
}
const trafficEnds=[[-.17,4.53],[.299,4.514],[-.189,4.538],[-.276,4.539],[-.331,4.721],[.049,4.605]];
function crushPanels(shell,style,d,lod,inspectGlass=false){
 const source=shell.vertices,m=new Float32Array(source),ids=shell.indices;
 const real=realCar(style),[back,nose]=real?[real.z0,real.z1]:style<10?[0,4.54]:trafficEnds[style-10]||trafficEnds[0];
 const count=m.length/11,bent=new Uint8Array(count);
 const normals=new Float32Array(count*3);
 for(let n=0,i=0;n<count;n++,i+=11){
  if(m[i+10])continue;
  const x=m[i],y=m[i+1],z=m[i+2],mat=m[i+9];
  let dx=0,dy=0,dz=0,drive=0,dark=0;
  for(const h of d.marks){
   const s=h.strength,sign=h.end?h.front:h.side;
   const depth=h.end?sign*((sign>0?nose:back)-z):.971-sign*x;
   const u=h.end?x-h.x:z-h.z;
   const spread=h.end?.42+.8*s:h.rail?1.45+.61*s:.59+1.04*s;
   const reach=h.end?.48+.96*s:.25+.41*s;
   if(depth>reach||abs(u)>spread||y>1.12||y<.061)continue;
   const fall=smooth(spread,spread*.12,abs(u))*smooth(reach,-.104,depth);
   const belt=smooth(.98,.54,y)*(1-.31*smooth(.26,.09,y));
   const wave=sin(16.8*y+6.5*u+2.47*sign+3*depth)*.7+sin(33.1*y-8.2*u+6*depth)*.31;
   const amount=s*fall*belt,fold=(.21+.79*s)*amount;
   const crush=amount*(.77+.23*wave+.22*cos(6*u+4*y));
   if(h.end){
    dz-=sign*crush*(.135+.342*s);
    dx+=(.085*wave+.084*u)*fold;
    // The hood and boot skin ride up over the compressed crash bar.
    const ridge=smooth(.24,.53,y)*exp(-((depth-.47-.14*sin(u*6))**2)/.104);
    dy+=s*s*smooth(spread,0,abs(u))*ridge*(.161+.069*sin(u*14+depth*10));
    dy+=fold*(.085*wave+.13*(y-.52))
   }else{
    const wheel=min(abs(z-REAR),abs(z-FRONT));
    const cage=1-.87*smooth(.67,.32,wheel)*smooth(.93,.58,y);
    dx-=sign*crush*(.065+.229*s)*cage;
    dy+=fold*(.058*wave+.075*(y-.51));dz+=fold*(.037*wave+.041*u)
   }
   drive=max(drive,amount);
   dark+=amount*(.22+.61*max(0,-wave)+.163*cos(u*41+y*59));
  }
  if(abs(dx)+abs(dy)+abs(dz)<.00025)continue;
  bent[n]=1;
  m[i]=x+clamp(dx,-.38,.38);m[i+1]=max(.063,y+clamp(dy,-.105,.247));m[i+2]=z+clamp(dz,-.491,.491);
  const k=clamp(1-dark,.126,1);
  m[i+6]*=k;m[i+7]*=k;m[i+8]*=k;
  // Dead LEDs and fractured reflectors leave visibly dark gaps.
  if((mat===5||mat===6||mat===10||mat===13||mat===14)&&drive>.18+.11*sin(x*23+z*34)){
   m[i+9]=4;m[i+6]=mat===5?.18:.067;m[i+7]=.035;m[i+8]=.046
  }
 }
 // Recompute smooth normals on the deformed patches. Retain the winding of
 // each patch and the hard edge between adjacent pieces of bodywork.
 for(let j=0;j<ids.length;j+=3){
  const A=ids[j],B=ids[j+1],C=ids[j+2];if(!(bent[A]||bent[B]||bent[C]))continue;
  const a=11*A,b=11*B,c=11*C;
  const x=m[b]-m[a],y=m[b+1]-m[a+1],z=m[b+2]-m[a+2];
  const X=m[c]-m[a],Y=m[c+1]-m[a+1],Z=m[c+2]-m[a+2];
  const nx=y*Z-z*Y,ny=z*X-x*Z,nz=x*Y-y*X;
  for(let j2=j;j2<j+3;j2++){
   let p=ids[j2]*3,q=ids[j2]*11;
   let f=nx*m[q+3]+ny*m[q+4]+nz*m[q+5]<0?-1:1;
   normals[p]+=nx*f;normals[p+1]+=ny*f;normals[p+2]+=nz*f
  }
 }
 for(let j=0;j<count;j++)if(bent[j]){
  const k=j*3,l=11*j+3,d=hypot(normals[k],normals[k+1],normals[k+2]);
  if(d>1e-9){for(let q=0;q<3;q++)m[l+q]=normals[k+q]/d}
 }
 if(lod===2)return {vertices:m,indices:ids};
 const extra=[],add=[];
 // Sample a raster of the struck surface. Every scratch follows the
 // deformed triangles, including the split between the fender and the door.
 for(const h of d.marks){
  scorePanel(source,m,ids,h,back,nose,extra,add,false,style>=10);
  if(h.end&&h.strength>.25&&style<10)scorePanel(source,m,ids,h,back,nose,extra,add,true,false)
 }
 if(style<10&&inspectGlass){
  if(d.glass>.01)scoreGlass(source,m,ids,extra,add,style,0,d.glass,d.glassX);
  for(const sign of [-1,1]){
   const severity=d.window[+(sign>0)];
   if(severity>.01)scoreGlass(source,m,ids,extra,add,style,sign,severity,0)
  }
 }
 const v=new Float32Array(m.length+extra.length),e=new Uint16Array(ids.length+add.length);
 v.set(m);v.set(extra,m.length);e.set(ids);e.set(add,ids.length);
 return {vertices:v,indices:e}
}
function scorePanel(raw,bent,ids,h,back,nose,extra,index,top,traffic){
 const sign=h.end?h.front:h.side,s=h.strength;
 const u=h.end?0:2,v=top?2:1,w=top?1:h.end?2:0,face=top?1:sign;
 const base=h.end?h.x:h.z,tip=sign>0?nose:back;
 const center=top?tip-sign*.3:h.end?(sign>0?.374:.535):.484;
 const rand=rng(30532+floor(base*931)+27*sign+(top?427:0));
 const length=(h.end?.37+.43*s:h.rail?1.56:.68+.58*s)*(top?.72:1);
 const width=(top?.366:.115+.135*s),cells=56,rows=21;
 const at=panelSurface(raw,bent,ids,base,center,length,width,cells,rows,u,v,w,face,a=>{
  if(raw[a+10]||raw[a+9]===2||raw[a+9]===8||raw[a+9]===15)return false;
  return top?raw[a+1]>=.37:h.end?sign*(tip-raw[a+2])<=.43:sign*raw[a]>=.672
 });
 const cap=traffic?21:top?12:46,n=floor(cap*(.36+.64*s));
 for(let i=0;i<n;i++){
  const pos=rand(-.72,.72),wide=rand(.12,.61)*(h.rail?1.25:1);
  const y0=center+rand(-width*.72,width*.72),k=rand(-1,1)*(h.end?.203:.036)+(top?.33:.014);
  const thick=rand(.0012,.0065)*(i%7===0?2.38:1)*(.53+.47*s);
  const dark=i%3===0,shade=dark?.074:rand(.47,.925);
  let last=null,prev;
  const steps=traffic?7:h.end?11:17;
  for(let j=0;j<=steps;j++){
   const t=j/steps,a=base+(pos+(t-.5)*wide*2)*length,b=y0+k*(a-base)+rand(-.003,.003);
   const p=at(a,b);if(!p){last=null;continue}
   if((bent.length+extra.length)/11>=65496)return;
   const rad=thick*(.07+sin(PI*t)*rand(.3,1.49));
   const first=(bent.length+extra.length)/11;
   for(const dir of [-1,1]){
    const q=p.slice(),normal=[0,0,0];q[v]+=rad*dir;normal[w]=face;
    const l=dir>0?.7*shade:shade;
    extra.push(...q,...normal,l*.937,l*.977,l,dark?0:3,0)
   }
   if(last!==null&&hypot(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2])<.174)index.push(last,last+1,first,first,last+1,first+1);
   last=first;prev=p
  }
 }
}

// Index the relevant triangles in panel coordinates, then sample their
// *current* position with the barycentric weights of the pristine surface.
function panelSurface(raw,bent,ids,base,center,length,width,cells,rows,u,v,w,face,eligible){
 const buckets=Array.from({length:cells*rows},()=>[]);
 const U=a=>floor((.5+.5*(a-base)/length)*cells),V=a=>floor((.5+.5*(a-center)/width)*rows);
 for(let j=0;j<ids.length;j+=3){
  const a=ids[j]*11,b=ids[j+1]*11,c=ids[j+2]*11;
  if(!eligible(a))continue;
  const au=raw[a+u],av=raw[a+v],bu=raw[b+u],bv=raw[b+v],cu=raw[c+u],cv=raw[c+v];
  let l=max(0,U(min(au,bu,cu))),r=min(cells-1,U(max(au,bu,cu)));
  if(l>r)continue;
  let t=max(0,V(min(av,bv,cv))),d=min(rows-1,V(max(av,bv,cv)));
  for(let y=t;y<=d;y++)for(let x=l;x<=r;x++)buckets[y*cells+x].push(j)
 }
 return (x,y)=>{
  const xx=U(x),yy=V(y);
  if(xx<0||xx>=cells||yy<0||yy>=rows)return;
  let best=-Infinity,pt;
  for(const j of buckets[yy*cells+xx]){
   const a=ids[j]*11,b=ids[j+1]*11,c=ids[j+2]*11;
   const ax=raw[a+u],ay=raw[a+v],bx=raw[b+u]-ax,by=raw[b+v]-ay,cx=raw[c+u]-ax,cy=raw[c+v]-ay;
   const det=bx*cy-by*cx;if(abs(det)<1e-8)continue;
   const f=((x-ax)*cy-(y-ay)*cx)/det,g=((y-ay)*bx-(x-ax)*by)/det,e=1-f-g;
   if(f<-.0001||g<-.0001||e<-.0001)continue;
   const z=face*(raw[a+w]*e+raw[b+w]*f+raw[c+w]*g);
   if(z<=best)continue;
   best=z;pt=[0,0,0];for(let i=0;i<3;i++)pt[i]=bent[a+i]*e+bent[b+i]*f+bent[c+i]*g;
   pt[w]+=face*.004
  }
  return pt
 };
}
// Stable radial branches and connecting cracks for parked inspection.
function fracturePattern(severity,seed,line){
 const rand=rng(seed),size=49+severity*143;
 const ring=[];
 for(let i=0;i<19;i++){
  let a=i*TAU/19+rand(-.131,.131),x=0,y=0;
  const radius=(i%4===0?1:.49)*rand(.55,1.23)*size,pts=[[0,0]];
  for(let j=0;j<14;j++){
   const length=(j+2)*radius/119,angle=a+rand(-.27,.27);
   x+=cos(angle)*length;y+=sin(angle)*length;pts.push([x,y]);
   if(j>5&&rand()<.196)line([[x,y],[x+length*cos(a+.78),y+length*sin(a+.78)],[x+length*1.67*cos(a+.63),y+length*1.67*sin(a+.63)]],.72,.59)
  }
  ring.push(pts);line(pts,rand(.59,1.71),rand(.59,.97));
 }
 for(let j=2;j<11;j+=2)for(let i=0;i<19;i++)if(rand()>.044*j){
  const a=ring[i][j],b=ring[(i+1)%19][j];line([a,[.42*(a[0]+b[0]),.42*(a[1]+b[1])],b],rand(.39,1.27),rand(.34,.9))
 }
}
function scoreGlass(raw,bent,ids,extra,index,style,side,severity,strike){
 const sx=side||1,u=side?2:0,v=side?1:2,w=side?0:1;
 const px=side?2.26:clamp(strike*.484-.143,-.456,.51);
 const py=side?(style===1?1.033:.972):style===1?3.048:3.192;
 const at=panelSurface(raw,bent,ids,px,py,.43,.37,20,18,u,v,w,sx,
  a=>raw[a+9]===2&&raw[a+1]>.712&&(side?raw[a]*side>.5&&raw[a+2]>1.79:raw[a+2]>2.51&&abs(raw[a+3])<.59));
 const normal=side?[.942*sx,.336,0]:[0,.89,.456];
 const line=(points,stroke=1,shade=.8)=>{
  let prev=null,last;
  for(let j=0;j<points.length;j++){
   const [dx,dy]=points[j],x=px+dx*(side?-side:1)*.001,y=py+dy*(side?-.001:.00117);
   const p=at(x,y);
   if(!p){prev=null;continue}
   const i=(bent.length+extra.length)/11;
   if(i>65494)return;
   const a=points[max(0,j-1)],b=points[min(points.length-1,j+1)];
   const vx=(b[0]-a[0])*(side?-side:1),vy=(b[1]-a[1])*(side?-1:1);
   const amount=stroke*.00164/(hypot(vx,vy)||1);
   for(const dir of [-1,1]){
    const q=p.slice(),k=dir>0?.57*shade:shade;
    q[u]+=dir*vy*amount;q[v]-=dir*vx*amount;
    extra.push(...q,...normal,.83*k,.947*k,k,0,0)
   }
   if(prev&&hypot(p[0]-prev[0],p[1]-prev[1],p[2]-prev[2])<.088)index.push(last,last+1,i,i,last+1,i+1);
   prev=p;last=i
  }
 };
 fracturePattern(severity,side?(side>0?731:103):385,line)
}

