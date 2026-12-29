
"use strict";
// Everything between the buildings: service lanes, car parks, footpaths, sports
// courts, playgrounds and building sites, from the mapped outlines in
// VakeExtra. Also the ring road and neighbours of Meskhi stadium.
const groundsGrid=new Map();
function laneAt(x,z,pad=0){
 if(!groundsGrid.size)for(const l of VakeExtra.lanes)for(let i=4;i<l.length;i+=2){
  const [x,z,X,Z]=[l[i-2],l[i-1],l[i],l[i+1]],q={x,z,dx:X-x,dz:Z-z,n:max(.01,(X-x)**2+(Z-z)**2),w:l[0]/2};
  for(let a=floor((min(x,X)-7)/32);a<=floor((max(x,X)+7)/32);a++)for(let c=floor((min(z,Z)-7)/32);c<=floor((max(z,Z)+7)/32);c++){
   const k=a*8192+c;if(!groundsGrid.has(k))groundsGrid.set(k,[]);groundsGrid.get(k).push(q)
  }
 }
 // Distance outside the nearest lane edge. Negative values are on the lane.
 let best=99;
 for(const q of groundsGrid.get(floor(x/32)*8192+floor(z/32))||[]){
  const t=clamp(((x-q.x)*q.dx+(z-q.z)*q.dz)/q.n);
  best=min(best,hypot(x-q.x-t*q.dx,z-q.z-t*q.dz)-q.w)
 }
 return pad?best<pad:best
}
const ringOf=a=>{const r=[];for(let i=0;i<a.length;i+=2)r.push([a[i],a[i+1]]);return r};
const groundShapes=()=>groundShapes.list??=[...VakeExtra.lots,...VakeExtra.plays,...VakeExtra.sites].map(a=>{
 const p=ringOf(a),x=p.map(q=>q[0]),z=p.map(q=>q[1]);return {p,l:min(...x),r:max(...x),b:min(...z),t:max(...z)}
}).concat(VakeExtra.courts.map(([,x,z,w,l,a])=>{
 const p=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>localXZ(x,z,a,s*(w/2+2),t*(l/2+2))),X=p.map(q=>q[0]),Z=p.map(q=>q[1]);
 return {p,l:min(...X),r:max(...X),b:min(...Z),t:max(...Z)}
}));
// Trees keep off lanes, car parks, courts, sites and the stadium itself.
function openGround(x,z){
 if(laneAt(x,z)<1.3)return false;
 if(hypot(x+1140,z+23)<125){
  const {x:X,z:Z,heading,n}=meskhi,a=atan2(z-Z,x-X)+heading,r=stadiumRim(a/TAU*n,1);
  if(hypot(x-X,z-Z)<hypot(r[0]-X,r[1]-Z)+8)return false
 }
 if(x>-1068&&x<-960&&z>-46&&z<80||x>-1122&&x<-1048&&z>108&&z<153)return false;
 return !groundShapes().some(q=>x>q.l-1&&x<q.r+1&&z>q.b-1&&z<q.t+1&&inCityPolygon(q.p,x,z))
}
function drapePolygon(b,mat,ring,h,tone,rep=7){
 const tri=[];
 planCap({quad:(m,A,B,C)=>tri.push([A,B,C])},mat,ring,0);
 const P=p=>[p[0],vakeY(p[0],p[2])+h,p[2]],mid=(a,c)=>[(a[0]+c[0])/2,0,(a[2]+c[2])/2];
 const cut=(A,B,C,k)=>{
  const s=[[A,B,C],[B,C,A],[C,A,B]].map(t=>[hypot(t[0][0]-t[1][0],t[0][2]-t[1][2]),t]).sort((u,v)=>v[0]-u[0])[0];
  if(s[0]>13&&k<7){const [a,c,d]=s[1],m=mid(a,c);cut(a,m,d,k+1);cut(m,c,d,k+1)}
  else b.quad(mat,P(A),P(B),P(C),P(C),A[0]/rep,A[2]/rep,C[0]/rep,C[2]/rep,tone)
 };
 for(const t of tri)cut(...t,0)
}
function drawLane(b,l,lite){
 const w=l[0]/2,mat=l[1]?'gravel':'tarmac',tone=l[1]?1.05:1.12;
 const P=(x,z,h)=>[x,vakeY(x,z)+h,z];
 let far=0;
 for(let i=4;i<l.length;i+=2){
  const [x,z,X,Z]=[l[i-2],l[i-1],l[i],l[i+1]],d=hypot(X-x,Z-z);if(d<.05)continue;
  const a=(Z-z)/d*w,c=(x-X)/d*w,n=Math.ceil(d/(lite?16:8));
  for(let j=0;j<n;j++){
   const [s,t]=[j/n,(j+1)/n],u=mix(x,X,s),v=mix(z,Z,s),U=mix(x,X,t),V=mix(z,Z,t);
   b.quad(mat,P(u-a,v-c,.035),P(u+a,v+c,.035),P(U+a,V+c,.035),P(U-a,V-c,.035),0,(far+d*s)/6,w/3,(far+d*t)/6,tone);
   if(!lite&&!l[1])for(const k of [-1,1])b.quad('cityCurb',P(u+a*k,v+c*k,-.16),P(U+a*k,V+c*k,-.16),P(U+a*k*1.09,V+c*k*1.09,.075),P(u+a*k*1.09,v+c*k*1.09,.075),0,0,d/n*.6,1,.9)
  }
  far+=d;
  if(i+2<l.length)for(let k=0;k<6;k++){
   const q=k*TAU/6,r=q+TAU/6;
   b.quad(mat,P(X,Z,.03),P(X+w*cos(q),Z+w*sin(q),.03),P(X+w*cos(r),Z+w*sin(r),.03),P(X,Z,.03),0,0,.4,.4,tone)
  }
 }
}
function drawWalk(b,[steps,...p],lite){
 for(let i=2;i<p.length;i+=2){
  const [x,z,X,Z]=[p[i-2],p[i-1],p[i],p[i+1]],d=hypot(X-x,Z-z);if(d<.1)continue;
  const w=steps?1.5:promenade((x+X)/2,(z+Z)/2)?1.8:1.05,a=(Z-z)/d*w,c=(x-X)/d*w,n=Math.ceil(d/7);
  const P=(t,k,h)=>{const u=mix(x,X,t)+a*k,v=mix(z,Z,t)+c*k;return [u,vakeY(u,v)+h,v]};
  for(let j=0;j<n;j++)b.quad(steps?'avStone':'avPavement',P(j/n,-1,-.04),P(j/n,1,-.04),P((j+1)/n,1,-.04),P((j+1)/n,-1,-.04),0,0,.7,d/n/4,.86);
  if(steps&&!lite)for(let t=.5;t<d;t+=.62){
   b.quad('concrete',P(t/d,-1,-.05),P(t/d,1,-.05),P(t/d,1,.12),P(t/d,-1,.12),0,0,1,.1,.7);
   b.quad('avStone',P(t/d,-1,.12),P(t/d,1,.12),P(min(1,(t+.34)/d),1,.12),P(min(1,(t+.34)/d),-1,.12),0,0,1,.1,1.05)
  }
 }
}
function courtLevel(x,z,w,l,a){
 return max(...[[-1,-1],[1,-1],[1,1],[-1,1],[0,0]].map(([s,t])=>vakeY(...localXZ(x,z,a,s*w/2,t*l/2))))+.07
}
function drawCourt(b,[kind,x,z,w,l,a,count],lite){
 const y=courtLevel(x,z,w,l,a),o=avenuePart(b,x,z,a,y-vakeY(x,z)),{box,at}=o;
 const line=(u,v,p,q)=>box('avCream',(u+p)/2,.012,(v+q)/2,max(.09,abs(p-u)),.012,max(.09,abs(q-v)));
 box('concrete',0,-4,0,w,3.98,l);
 if(kind===0){
  b.quad('avPitch',at(-w/2,.02,-l/2),at(w/2,.02,-l/2),at(w/2,.02,l/2),at(-w/2,.02,l/2));
  const g=w>45?3.66:1.5,H=w>45?2.44:2;
  for(const s of [-1,1]){
   const d=s*(l/2-l*.046);
   avBeam(b,'avCream',at(-g,H,d),at(g,H,d),.07);
   for(const k of [-g,g])avBeam(b,'avCream',at(k,0,d),at(k,H,d),.07);
   b.quad('avFence',at(-g,0,d+s*1.1),at(g,0,d+s*1.1),at(g,H,d),at(-g,H,d),0,0,3,1)
  }
 }else for(let i=0;i<count;i++){
  const W=w/count,u=-w/2+W*(i+.5),[p,q]=kind===1?[min(10.97,W*.76),min(23.77,l*.72)]:[W-1.6,l-2];
  box(['','avAqua','avOchre','concrete'][kind],u,-.03,0,W-.3,.04,l-.3,kind===1?.8:.86);
  if(kind===3){for(const k of [-.3,.28])box('concrete',u,0,l*k,W*.7,.9,1.6,1.1);continue}
  if(kind===1)box('avBlue',u,.0,0,p,.014,q,.9);
  for(const s of [-1,1]){line(u+s*p/2,-q/2,u+s*p/2,q/2);line(u-p/2,s*q/2,u+p/2,s*q/2)}
  if(kind===1){
   for(const s of [-1,1]){line(u+s*p*.375,-q/2,u+s*p*.375,q/2);line(u-p*.375,s*q*.27,u+p*.375,s*q*.27)}
   line(u,-q*.27,u,q*.27);
   o.face('avFence',u-p*.55,u+p*.55,.02,.98,0,6,1);box('avCream',u,.94,0,p*1.1,.07,.05)
  }else{
   line(u-p/2,0,u+p/2,0);
   for(let k=0;k<16;k++){const r=min(1.8,p*.15),t=k*TAU/16;avBeam(b,'avCream',at(u+r*cos(t),.02,r*sin(t)),at(u+r*cos(t+TAU/16),.02,r*sin(t+TAU/16)),.035)}
   for(const s of [-1,1]){
    const d=s*(q/2-.2);
    avBeam(b,'avInk',at(u,0,d+s*.7),at(u,3.3,d-s*.3),.08);box('avCream',u,2.85,d-s*.45,1.8,1.05,.06);
    box('avRed',u,3.02,d-s*.75,.46,.04,.46)
   }
  }
 }
 const h=kind===3?1.1:w>45?2:3.6;
 for(const s of [-1,1])for(const [L,D,side] of [[l,w,0],[w,l,1]]){
  const n=Math.ceil(L/6),pt=(t,Y)=>side?at((t-.5)*L,Y,s*D/2):at(s*D/2,Y,(t-.5)*L);
  for(let j=0;j<n;j++){
   b.quad('avFence',pt(j/n,0),pt((j+1)/n,0),pt((j+1)/n,h),pt(j/n,h),0,0,L/n/1.4,h/1.4,.9);
   if(!lite||j%3===0)avBeam(b,'avPine',pt(j/n,-.4),pt(j/n,h+.1),.05)
  }
 }
}
function drawPlayground(b,p,lite){
 const ring=ringOf(p),x=ring.reduce((s,q)=>s+q[0],0)/ring.length,z=ring.reduce((s,q)=>s+q[1],0)/ring.length;
 const size=min(13,sqrt(abs(loopArea(ring))/2)*.42);
 if(size<2.5)return;
 const P=(t,r,h)=>{const u=x+cos(t)*r,v=z+sin(t)*r;return [u,vakeY(u,v)+h,v]};
 for(let i=0;i<20;i++){
  const t=i*TAU/20,f=t+TAU/20;
  b.quad(i%5<3?'avAqua':'avOchre',P(t,0,.03),P(t,size,.03),P(f,size,.03),P(t,0,.03),0,0,1,1,.86);
  b.quad('avRed',P(t,size,.035),P(t,size+.4,.035),P(f,size+.4,.035),P(f,size,.035),0,0,1,1,.8)
 }
 const swing=avenuePart(b,...localXZ(x,z,.4,-size*.5,0),.4),slide=avenuePart(b,...localXZ(x,z,.4,size*.42,0),1.1);
 for(const s of [-1.7,1.7])for(const k of [-.9,.9])avBeam(b,'avRed',swing.at(s,0,k),swing.at(s,2.3,0),.05);
 avBeam(b,'avRed',swing.at(-1.7,2.3),swing.at(1.7,2.3),.05);
 for(const u of [-.8,.8]){for(const k of [-.2,.2])avBeam(b,'avSilver',swing.at(u+k,2.3),swing.at(u+k,.5),.012);swing.box('avInk',u,.46,0,.5,.05,.24)}
 slide.box('avYellow',0,1.5,0,1.3,.12,1.3);for(const s of [-.6,.6])for(const k of [-.6,.6])slide.box('avBlue',s,0,k,.1,2.9,.1);
 slide.box('avRed',0,2.9,0,1.6,.12,1.6);
 b.quad('avGreen',slide.at(-.35,1.55,.6),slide.at(.35,1.55,.6),slide.at(.35,.2,3.4),slide.at(-.35,.2,3.4));
 for(let k=0;k<5;k++)slide.box('avBlue',0,.25+k*.27,-.72,.7,.06,.07);
 if(size>7){const r=avenuePart(b,...localXZ(x,z,.4,0,size*.6),0);for(let k=0;k<8;k++)avBeam(b,'avBlue',r.at(1.3*cos(k*PI/4),0,1.3*sin(k*PI/4)),r.at(0,2.1,0),.035)}
}
// Hoarding, a rising concrete frame and a tower crane on each active site.
function drawSite(b,p,index,lite){
 const ring=ringOf(p),area=abs(loopArea(ring))/2,q=planBox(ring);
 drapePolygon(b,'avTan',ring,-.02,.62);
 for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[X,Z]=ring[(i+1)%ring.length],d=hypot(X-x,Z-z),n=Math.ceil(d/5);
  for(let j=0;j<n;j++){
   const u=mix(x,X,j/n),v=mix(z,Z,j/n),U=mix(x,X,(j+1)/n),V=mix(z,Z,(j+1)/n);
   if(laneAt((u+U)/2,(v+V)/2)<.8)continue;
   const A=[u,vakeY(u,v),v],B=[U,vakeY(U,V),V],up=(P,h)=>[P[0],P[1]+h,P[2]];
   b.quad((j+i)%7===3?'avCream':'avBlue',up(A,0),up(B,0),up(B,2.3),up(A,2.3),0,0,1,1,.74);
   b.quad('avSilver',up(A,2.3),up(B,2.3),up(B,2.42),up(A,2.42))
  }
 }
 const c=[(q.u0+q.u1)/2,(q.v0+q.v1)/2],free=(x,z)=>inCityPolygon(ring,x,z)&&!wallsNear(x,z,13)&&laneAt(x,z)>9;
 const spots=[];
 for(const s of [0,-.24,.24])for(const t of [0,-.24,.24]){const g=q.at(c[0]+s*(q.u1-q.u0),c[1]+t*(q.v1-q.v0));if(free(...g))spots.push(g)}
 if(!spots.length||area<700)return;
 const [x,z]=spots[0],a=atan2(...q.at(1,0).map((v,i)=>v-q.at(0,0)[i])),o=avenuePart(b,x,z,a),floors=area>5000?9:4,W=area>5000?20:13;
 for(let f=0;f<=floors;f++){
  o.box('concrete',0,f*3.3+.2,0,W,.28,W*1.3,.9);
  if(f===floors)break;
  for(const s of [-1,-.33,.33,1])for(const t of [-1,0,1])o.box('concrete',s*(W/2-.5),f*3.3+.4,t*(W*.65-.5),.5,3.1,.5,.8);
  if(f>1&&!lite)for(const s of [-1,1])o.box('avGreen',0,f*3.3+.5,s*(W*.65+.35),W*.9,1.1,.05,.8)
 }
 o.box('concrete',0,0,0,4,floors*3.3+3.5,5,.95);
 const k=avenuePart(b,...localXZ(x,z,a,W*.5+3.4,0),a+index),H=floors*3.3+21,r=.8;
 for(const s of [-r,r])for(const t of [-r,r])avBeam(b,'avYellow',k.at(s,0,t),k.at(s,H,t),.09);
 for(let y=0;y<H-2;y+=2.6)for(const s of [-r,r]){avBeam(b,'avYellow',k.at(-r,y,s),k.at(r,y+2.6,s),.045);avBeam(b,'avYellow',k.at(s,y,r),k.at(s,y+2.6,-r),.045)}
 k.box('avCream',1.3,H-2.4,.4,1.5,2.1,1.6);k.box('avGlass1',1.3,H-1.6,1.22,1.3,1.2,.04);
 for(const s of [-.55,.55])avBeam(b,'avYellow',k.at(s,H,-15),k.at(s,H,46),.09);
 avBeam(b,'avYellow',k.at(0,H+1.3,-13),k.at(0,H+1.3,45),.08);avBeam(b,'avYellow',k.at(0,H,0),k.at(0,H+7,0),.13);
 for(let d=-15;d<45;d+=2.5)for(const s of [-.55,.55])avBeam(b,'avYellow',k.at(s,H,d),k.at(0,H+1.3,d+1.25),.035);
 avBeam(b,'avInk',k.at(0,H+7,0),k.at(0,H+1.3,33),.03);avBeam(b,'avInk',k.at(0,H+7,0),k.at(0,H+1.3,-13),.03);
 k.box('concrete',0,H-1.8,-13.5,1.7,2.6,2.8,.7);
 avBeam(b,'avInk',k.at(0,H,27),k.at(0,H-14,27),.03);k.box('avRed',0,H-14.8,27,.5,.8,.4)
}
function wallsNear(x,z,r){
 return VakeMap.blocks.some(a=>{
  if(abs(a[1]-x)>90||abs(a[2]-z)>90)return false;
  for(let i=1;i<a.length;i+=2)if(hypot(a[i]-x,a[i+1]-z)<r)return true;
  return inCityPolygon(ringOf(a.slice(1)),x,z)
 })
}
function groundsIndex(layer){
 const put=(x,z,k,v)=>(layer(x,z)[k]??=[]).push(v);
 for(const l of VakeExtra.lanes){
  // Cut long lanes so each piece loads with its own map square.
  let part=l.slice(0,4);
  for(let i=4;i<l.length;i+=2){
   part.push(l[i],l[i+1]);
   if(hypot(l[i]-part[2],l[i+1]-part[3])>70||i+2>=l.length){put((part[2]+l[i])/2,(part[3]+l[i+1])/2,'lanes',part);part=[l[0],l[1],l[i],l[i+1]]}
  }
 }
 for(const w of VakeExtra.walks)put(w[1],w[2],'walks',w);
 const centre=a=>[(a[0]+a[(a.length>>2)*2])/2,(a[1]+a[(a.length>>2)*2+1])/2];
 for(const a of VakeExtra.lots)put(...centre(a),'lots',a);
 for(const c of VakeExtra.courts)put(c[1],c[2],'courts',c);
 for(const a of VakeExtra.plays)put(...centre(a),'plays',a);
 VakeExtra.sites.forEach((a,i)=>put(...centre(a),'sites',[a,i]))
}
function groundsTile(b,data,lite){
 for(const a of data.lots||[])drapePolygon(b,'tarmac',ringOf(a),.02,1.04);
 for(const l of data.lanes||[])drawLane(b,l,lite);
 for(const w of data.walks||[])drawWalk(b,w,lite);
 for(const c of data.courts||[])drawCourt(b,c,lite);
 for(const p of data.plays||[])drawPlayground(b,p,lite);
 for(const [p,i] of data.sites||[])drawSite(b,p,i,lite)
}
function groundsSolids(add){
 for(const [kind,x,z,w,l,a] of VakeExtra.courts){
  if(kind===3)continue;
  const P=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>localXZ(x,z,a,s*w/2,t*l/2));
  P.forEach((p,i)=>add(...p,...P[(i+1)%4],'Fence'))
 }
 for(const p of VakeExtra.sites){
  const r=ringOf(p);
  r.forEach(([x,z],i)=>{
   const [X,Z]=r[(i+1)%r.length],n=Math.ceil(hypot(X-x,Z-z)/5);
   for(let j=0;j<n;j++){
    const A=[mix(x,X,j/n),mix(z,Z,j/n)],B=[mix(x,X,(j+1)/n),mix(z,Z,(j+1)/n)];
    if(laneAt((A[0]+B[0])/2,(A[1]+B[1])/2)>=.8)add(...A,...B,'Site fence')
   }
  })
 }
 for(const [x,z,l,w] of meskhi.stands)for(const s of [-1,1]){
  add(...localXZ(x,z,meskhi.training.heading,s*w/2,-l/2),...localXZ(x,z,meskhi.training.heading,s*w/2,l/2),'Stand');
  add(...localXZ(x,z,meskhi.training.heading,-w/2,s*l/2),...localXZ(x,z,meskhi.training.heading,w/2,s*l/2),'Stand')
 }
}

// Name boards on the real neighbours. Each is hung on the wall nearest to the
// point given, which lies in the street or yard that the entrance faces.
const neighbours=[
 ['NEPTUNE','ნეპტუნი · Sport Complex',-1216,214,'#0a4f8f',15,9.4],
 ['KHERGIANI','Climbing Gym · საცოცი კედელი',-1306,168,'#d8481f',11,10.5],
 ['State Property Agency','სახელმწიფო ქონების ეროვნული სააგენტო',-1236,163,'#23405f',13,12.5],
 ['École Française du Caucase','კავკასიის ფრანგული სკოლა',-996,66,'#20438f',13,11.5],
 ['TBC Leasing','თიბისი ლიზინგი',-1018,90,'#0aa3dd',8,9],
 ['VAKE POOL','ვაკის საცურაო აუზი',-1350,212,'#0c7fa8',14,7.4],
 ['EMBASSY OF IRAN','ირანის საელჩო',-1354,33,'#e9e5da',6,5],
 ['Ilia State University','ილიას სახელმწიფო უნივერსიტეტი',-946,188,'#7a1f2b',15,10.5]
];
function groundsPaint(){
 bake('avPlaces',1024,2048,(c,w,h)=>{
  neighbours.concat([['VR VAKE SKYVIEW TOWER','მშენებარე · Under construction',0,0,'#10233c']]).forEach(([en,ka,,,color],i)=>{
   c.save();c.translate(0,i*224);c.fillStyle=color;c.fillRect(0,0,w,220);
   c.fillStyle=color==='#e9e5da'?'#23303c':'#fff';c.textAlign='center';c.textBaseline='middle';
   c.font='bold 92px Arial,"DejaVu Sans",sans-serif';c.fillText(en,w/2,86,w-60);
   c.font='52px "DejaVu Sans",sans-serif';c.globalAlpha=.86;c.fillText(ka,w/2,172,w-70);c.restore()
  })
 })
}
function placeBoard(b,i,o,w,y,d=.3){
 const h=w*.215,V=1-(i*224+220)/2048,{at,box}=o;
 box('avInk',0,y-.1,d-.16,w+.2,h+.2,.22);
 b.quad('avPlaces',at(w/2,y,d),at(-w/2,y,d),at(-w/2,y+h,d),at(w/2,y+h,d),.001,V,.999,V+.1070,1.06);
 // Readable from behind as well.
 const e=d-.29;b.quad('avPlaces',at(-w/2,y,e),at(w/2,y,e),at(w/2,y+h,e),at(-w/2,y+h,e),.001,V,.999,V+.1070,1.06)
}
function neighbourSpots(){
 return neighbourSpots.list??=neighbours.map(([,,x,z,,w,h],i)=>{
  let best=null;
  for(const a of VakeMap.blocks){
   if(abs(a[1]-x)>150||abs(a[2]-z)>150)continue;
   for(let j=1;j<a.length;j+=2){
    const k=j+2>=a.length?1:j+2,dx=a[k]-a[j],dz=a[k+1]-a[j+1],l=hypot(dx,dz);if(l<5)continue;
    const t=clamp(((x-a[j])*dx+(z-a[j+1])*dz)/l/l,.3,.7),u=a[j]+dx*t,v=a[j+1]+dz*t,d=hypot(x-u,z-v);
    if(d<34&&(!best||d<best.d)){const s=(x-u)*dz-(z-v)*dx>0?1:-1;best={d,x:u,z:v,a:atan2(s*dz,-s*dx),w:min(w,l-1),h:min(h,max(2.9,(a[0]||4)*3.19-w*.24-.4)),i}}
   }
  }
  return best
 }).filter(Boolean)
}
function stadiumDistrict(b,i,j,lite){
 const here=(x,z)=>floor(x/CITY_TILE)===i&&floor(z/CITY_TILE)===j;
 for(const s of neighbourSpots())if(here(s.x,s.z))placeBoard(b,s.i,avenuePart(b,s.x,s.z,s.a),s.w,s.h);
 if(here(-1155,200)){
  const o=avenuePart(b,-1112,186,PI+.12);
  for(const s of [-5.6,5.6])o.box('avSteel',s,0,-.3,.22,5.8,.22);
  placeBoard(b,neighbours.length,o,12,3)
 }
 if(here(-1050,0))for(const [x,z,l,w] of meskhi.stands)trainingStand(b,x,z,l,w,lite);
 if(here(-1054,-141))dogYard(b,lite);
 if(here(-1228,-50))gardenBridge(b);
 if(here(-1118,296))runningTrack(b,lite);
}
// Terraces along the west touchline of the training pitch.
function trainingStand(b,x,z,l,w,lite){
 const a=meskhi.training.heading,o=avenuePart(b,x,z,a,meskhi.training.level-vakeY(x,z)),{box,at}=o,n=max(4,floor(w/.86));
 for(let k=0;k<n;k++){
  const u=w/2-(k+.5)*w/n,h=.55+k*.42;
  box('concrete',u,-2,0,w/n,2+h,l,.92);
  for(let v=-l/2+.6;v<l/2-.6;v+=lite?6:2.6)if(floor((v+l/2)/13)!==floor((v+l/2+2.6)/13)===false)box(k%5===4?'avCream':'avBlue',u-.06,h,v+1.2,.4,.36,lite?5.6:2.35)
 }
 box('avStone',-w/2-.12,-2,0,.24,2+.6+n*.42+1,l);
 if(l>40){
  const H=n*.42+4.6;
  for(let v=-l/2+2;v<=l/2-1;v+=(l-4)/7){avBeam(b,'avSteel',at(-w/2+.3,0,v),at(-w/2+.3,H,v),.12);avBeam(b,'avSteel',at(-w/2+.3,H-1.6,v),at(w/2-.6,H+.5,v),.07)}
  b.quad('avSilver',at(-w/2-.6,H,-l/2),at(w/2+.4,H+.7,-l/2),at(w/2+.4,H+.7,l/2),at(-w/2-.6,H,l/2),0,0,2,12,.9)
 }
}
function dogYard(b,lite){
 const x=-1053,z=-140.5,r=17.7,n=28,P=(t,h)=>{const u=x+r*cos(t),v=z+r*sin(t);return [u,vakeY(u,v)+h,v]};
 for(let i=0;i<n;i++){
  const t=i*TAU/n,f=t+TAU/n;
  b.quad('avTan',[x,vakeY(x,z)-.1,z],P(t,-.1),P(f,-.1),[x,vakeY(x,z)-.1,z],0,0,1,1,.72);
  if(i!==5)b.quad('avFence',P(t,0),P(f,0),P(f,1.6),P(t,1.6),0,0,3,1.2);
  avBeam(b,'avPine',P(t,-.3),P(t,1.7),.05)
 }
 for(const [u,v,a] of [[-7,3,0],[2,-6,.6],[8,4,1.4]]){
  const o=avenuePart(b,x+u,z+v,a);
  b.quad('avYellow',o.at(-.6,0,-2.4),o.at(.6,0,-2.4),o.at(.6,1.1,0),o.at(-.6,1.1,0));
  b.quad('avBlue',o.at(-.6,1.1,0),o.at(.6,1.1,0),o.at(.6,0,2.4),o.at(-.6,0,2.4))
 }
 for(let k=0;k<7;k++){const o=avenuePart(b,x-4+k*.8,z+10,0);o.box(k%2?'avRed':'avCream',0,0,0,.07,1,.07)}
}
function gardenBridge(b){
 const {box,at}=avenuePart(b,-1228.5,-49.7,atan2(1,-.27)),y=1.1;
 box('concrete',0,y,0,2.6,.3,18);
 for(const s of [-1.25,1.25]){for(let v=-9;v<=9;v+=1.5)box('avInk',s,y+.3,v,.06,1.05,.06);avBeam(b,'avInk',at(s,y+1.35,-9),at(s,y+1.35,9),.04)}
 for(const v of [-8.6,8.6])box('concrete',0,-3,v,2.6,4.2,.8)
}
// The running track that surrounds the field north of the avenue.
function runningTrack(b,lite){
 const c=VakeExtra.courts.find(c=>c[0]===0&&hypot(c[1]+1113,c[2]-310)<25);if(!c)return;
 const [,x,z,w,l,a]=c,y=courtLevel(x,z,w,l,a)-.05,at=(t,k)=>{
  const R=w/2+1+k,s=max(0,l/2-w/2+4),p=t*TAU,U=cos(p)*R*1.02,V=sin(p)*R+Math.sign(sin(p))*s*min(1,abs(sin(p))*6);
  return [...localXZ(x,z,a,U,V)]
 };
 for(let i=0;i<72;i++)for(const [m,k,K,L] of [['avRed',0,7.4,.72],['avCream',2.4,2.5,1],['avCream',4.9,5,1],['avStone',7.4,7.8,.9]]){
  const P=(t,q)=>{const [u,v]=at(t,q);return [u,max(vakeY(u,v)+.03,y-.6)+(m==='avRed'?0:.015),v]};
  b.quad(m,P(i/72,k),P(i/72,K),P((i+1)/72,K),P((i+1)/72,k),0,0,1,2,L)
 }
}
