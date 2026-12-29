
"use strict";
// Vake landmarks are scene geometry. All detail levels share the footprints,
// entrances, lettering and silhouettes. One atlas covers the local signs.
const cityBoards=[
 ['მიხეილ მესხის სტადიონი','MIKHEIL MESKHI STADIUM','#194065'],
 ['საქართველო','G E O R G I A','#c22135'],
 ['ვაკის საცურაო აუზი','VAKE SWIMMING POOL','#0e627d'],
 ['თბილისის საკონცერტო დარბაზი','TBILISI CONCERT HALL','#424647'],
 ['თბილისის სახელმწიფო უნივერსიტეტი','TBILISI STATE UNIVERSITY','#eee3cf'],
 ['ილიას სახელმწიფო უნივერსიტეტი','ILIA STATE UNIVERSITY','#3d3969'],
 ['მზიური','MZIURI PARK','#13684b'],
 ['ეთნოგრაფიული მუზეუმი','OPEN AIR MUSEUM','#6a3826'],
 ['ღვინის ქარხანა №1','WINE FACTORY N°1','#5e202d'],
 ['თბილისის ზოოპარკი','TBILISI ZOO','#366042'],
 ['კუს ტბა','TURTLE LAKE','#145a73'],
 ['ჩოგბურთის კორტები','TENNIS COURTS','#0d5944'],

];
function venuePaint(){
 yardPaint();
 bake('avVenues',2048,1024,c=>{
  cityBoards.forEach(([ka,en,color],i)=>{
   c.save();c.translate(i%4*512,floor(i/4)*256);
   c.fillStyle=color;c.fillRect(0,0,512,256);
   c.fillStyle=i===4?'#614c2d':'#fff5df';c.textAlign='center';
   c.font='bold 77px "DejaVu Sans",sans-serif';c.fillText(ka,256,111,477);
   c.font='bold 68px Arial,sans-serif';c.fillText(en,256,207,473);c.restore()
  })
 });
 const rand=rng(160607);
 bake('avPitch',1024,2048,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h);
  g.addColorStop(0,'#679447');g.addColorStop(.71,'#437637');g.addColorStop(1,'#4f803c');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let j=0;j<18;j++)if(j%2){c.fillStyle='#d4ed7229';c.fillRect(0,j*h/18,w,h/18)}
  for(let i=0;i<47000;i++){
   c.fillStyle=i%2===0?'#4a562b26':'#c9df9426';c.fillRect(rand(0,w),rand(0,h),rand(.83,3),rand(1.52,6.14))
  }
  c.save();c.translate(w/2,h/2);c.scale(w/77,h/114);
  c.strokeStyle='#f8fae7';c.lineWidth=.164;c.strokeRect(-34,-52.5,68,105);
  const circle=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()};
  c.beginPath();c.moveTo(-34,0);c.lineTo(34,0);c.stroke();circle(0,0,9.15);circle(0,0,.17);
  for(let i=0;i<2;i++){
   c.strokeRect(-20.16,-52.5,40.32,16.5);c.strokeRect(-9.16,-52.5,18.32,5.5);
   circle(0,-41.5,.17);c.beginPath();c.arc(0,-41.5,9.15,.646,PI-.646);c.stroke();c.rotate(PI)
  }
  c.restore()
 });
 bake('avSeats',512,256,(c,w,h)=>{
  c.fillStyle='#49151d';c.fillRect(0,0,w,h);
  for(let i=0;i<16;i++)for(let k=0;k<8;k++){
   const x=32*i,y=32*k;
   c.fillStyle='#2a3138';c.fillRect(x,y+27,32,5);
   c.fillStyle=['#cf1224','#ec2538','#b82734','#851c32','#eb3540'][floor(rand(0,5))];c.fillRect(x+1,y+2,29,24);
   c.fillStyle='#ffc3b377';c.fillRect(x+3,y+2,25,3);
   c.fillStyle='#40081896';c.fillRect(x+4,y+18,23,4)
  }
 },false,true);
 bake('avFlood',512,256,c=>{
  c.fillStyle='#232e39';c.fillRect(0,0,512,256);
  for(let i=0;i<12;i++)for(let j=0;j<6;j++){
   const x=(i+.5)*512/12,y=(j+.5)*256/6;
   c.fillStyle='#657488';c.fillRect(x-19,y-19,38,38);c.beginPath();c.arc(x,y,16.7,0,TAU);
   c.fillStyle=rand()>.43?'#d9eaf5':'#9dabae';c.fill();c.fillStyle='#fffbe9';c.fillRect(x-6,y-7,12,14)
  }
 });
 bake('avFence',256,256,c=>{
  c.clearRect(0,0,256,256);
  c.strokeStyle='#303e42';c.lineWidth=2.1;
  for(let i=-256;i<=512;i+=18)for(let s of [-1,1]){
   c.beginPath();c.moveTo(i,0);c.lineTo(i+s*256,256);c.stroke()
  }
 },true,true);
 bake('avDrape',128,128,c=>{
  c.scale(1,4/3);
  c.fillStyle='white';c.fillRect(0,0,128,96);c.fillStyle='#d41731';
  for(const [x,y,s] of [[64,48,8],[28,20,2],[100,20,2],[28,76,2],[100,76,2]]){
   c.fillRect(x-s,y-7*s,s*2,14*s);c.fillRect(x-9*s,y-s,s*18,s*2)
  }
 });
 bake('avClassical',512,512,c=>{
  const rand=rng(75932);
  c.fillStyle='#efe8d9';c.fillRect(0,0,512,512);
  for(let y=0;y<512;y+=32){
   c.fillStyle='#b2a28c';c.fillRect(0,y,512,2);c.fillStyle='#fcf6e7';c.fillRect(0,y+3,512,3)
  }
  for(let k of [0,256]){
   c.save();c.translate(k,0);
   const arch=(r,y)=>{
    c.beginPath();c.moveTo(128-r,431);c.lineTo(128-r,y);c.arc(128,y,r,PI,TAU);
    c.lineTo(128+r,431);c.closePath()
   };
   for(let [r,q] of [[88,'#a99f8f'],[85,'#fffaef'],[73,'#a48f79'],[70,'#fffbec'],[63,'#654435']]){
    arch(r,145);c.fillStyle=q;c.fill()
   }
   const g=c.createLinearGradient(0,84,0,430);g.addColorStop(0,'#273644');g.addColorStop(.52,'#658391');g.addColorStop(1,'#14202d');
   c.save();arch(57,147);c.clip();c.fillStyle=g;c.fillRect(64,72,136,377);
   for(let i=0;i<12;i++){c.fillStyle='#f1eef12c';c.fillRect(61+i*11,rand(220,363),rand(4,9),167)}
   c.fillStyle='#50372c';c.fillRect(124,69,8,377);
   for(let y of [147,306])c.fillRect(50,y,158,7);
   c.restore();
   for(let y of [432,445,478,488]){c.fillStyle='#928675';c.fillRect(y>459?0:31,y,195,7);c.fillStyle='#fff8ed';c.fillRect(28,y-8,201,7)}
   c.restore()
  }
 },false,true);
 bake('avArcade',512,512,c=>{
  c.drawImage(tex.avStone.canvas,0,0);
  for(let j=0;j<4;j++){
   const x=j*128;
   c.fillStyle='#343235b7';c.fillRect(x+6,14,116,486);
   c.fillStyle='#1b232d';c.fillRect(x+10,25,109,470);
   for(let y=60;y<481;y+=17){c.fillStyle=y%2?'#383f42':'#252d38';c.fillRect(x+14,y,100,6)}
   c.fillStyle='#a7b5aa';c.fillRect(x+8,459,113,8)
  }
 },false,true)
}
function venueSign(b,o,i,x,y,d,w,h,side=-1){
 const U=i%4/4,V=.75-floor(i/4)/4,p=side*w/2;
 b.quad('avVenues',o.at(x-p,y,d),o.at(x+p,y,d),o.at(x+p,y+h,d),o.at(x-p,y+h,d),U+.0015,V+.002,U+.2485,V+.248,1.1);
 // The other side reads the right way round too.
 const e=d+side*.07;b.quad('avVenues',o.at(x+p,y,e),o.at(x-p,y,e),o.at(x-p,y+h,e),o.at(x+p,y+h,e),U+.0015,V+.002,U+.2485,V+.248,1.1)
}
function turf(b,p,lite,small=false){
 const at=(x,h,z)=>point(p,x,h,z),w=small?35.4:38.5,l=small?54:57;
 b.quad('avPitch',at(-w,0,-l),at(w,0,-l),at(w,0,l),at(-w,0,l));
 for(let s of [-1,1]){
  const d=s*(small?49.8:52.5);
  avBeam(b,'avCream',at(-3.66,2.44,d),at(3.66,2.44,d),.09);
  for(const k of [-3.66,3.66])avBeam(b,'avCream',at(k,0,d),at(k,2.44,d),.081);
  if(!lite)for(let x=-3.6;x<=3.7;x+=.36)avBeam(b,'avSilver',at(x,.05,d+s*2),at(x,2.44,d),.012,.82)
 }
}

// The yard behind the gate, measured on a photograph of the entrance: worn
// asphalt, a turquoise mesh fence with ivy, Meskhi's statue on rough stone,
// the fan shop kiosk and full-height turnstiles under a flat canopy.
const yardFence=[[-1121,108.3],[-1104,112],[-1083,118.5],[-1064.6,123.4]],yardGate=[[-1064.6,123.4],[-1066,133.4]],yardTilt=-.29;
const yardStatue=[-1095.4,116.2],yardKiosk=[-1104.6,113.5];
const yardCars=[[-1099.7,115.4,1.28,11,0xf4f4f1],[-1069.6,125.9,-2.7,17,0x17191c],[-1113.9,127.5,.5,13,0xf6f6f4]];
function yardEdge(x){
 const p=yardFence,i=x<p[1][0]?0:x<p[2][0]?1:2;
 return p[i][1]+(x-p[i][0])*(p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0])
}
const inYard=(x,z)=>x>-1121&&x<-1064&&z>yardEdge(x)+.2&&z<143+.126*(x+1140);
function yardSolids(add){
 for(let i=0;i<3;i++)add(...yardFence[i],...yardFence[i+1],'Fence');
 add(...yardGate[0],...yardGate[1],'Fence');
 for(const [[x,z],a,w,d] of [[yardStatue,yardTilt,.62,.55],[yardKiosk,yardTilt,1.45,.95]]){
  const P=[[-w,-d],[w,-d],[w,d],[-w,d]].map(q=>localXZ(x,z,a,...q));
  P.forEach((p,i)=>add(...p,...P[(i+1)%4],'Fence'))
 }
}
function yardPaint(){
 bake('avTeal',64,64,c=>{c.fillStyle='#63b7a8';c.fillRect(0,0,64,64);for(let i=0;i<60;i++){c.fillStyle=i%3?'#4f9d9040':'#8a6b4a38';c.fillRect(i*37%64,i*23%64,2+i%4,1+i%3)}},false,true);
 bake('avRib',128,64,c=>{for(let i=0;i<8;i++){c.fillStyle='#8d4b40';c.fillRect(i*16,0,16,64);c.fillStyle='#b8695a';c.fillRect(i*16+2,0,5,64);c.fillStyle='#5f2f29';c.fillRect(i*16+12,0,4,64)}},false,true);
 bake('avKiosk',512,256,c=>{
  c.fillStyle='#f3f3f1';c.fillRect(0,0,512,256);c.fillStyle='#d5d6d6';for(let y=48;y<140;y+=9)c.fillRect(0,y,512,1);
  c.fillStyle='#d41a5e';c.fillRect(0,140,512,102);c.fillRect(384,4,128,36);c.fillStyle='#2a2c2f';
  for(const x of [0,376,384,504])c.fillRect(x,40,8,216);c.fillRect(0,40,512,5);c.fillRect(0,134,512,6);c.fillRect(0,242,512,14);
  c.textBaseline='middle';c.textAlign='left';c.fillStyle='#d41a5e';c.font='bold 27px Arial, "Noto Sans Georgian", "DejaVu Sans", sans-serif';c.fillText('ოფიციალური მაღაზია',34,22,335);
  c.beginPath();c.arc(18,22,10,0,TAU);c.fill();
  c.fillStyle='#fff';c.font='bold 44px Arial, "DejaVu Sans", sans-serif';c.fillText('FANSHOP.GE',28,193,250);
  for(const [x,y,r] of [[326,190,26],[446,190,26],[400,22,9]]){c.beginPath();c.moveTo(x-r*.7,y-r);c.lineTo(x+r*.7,y-r);c.lineTo(x+r*.7,y+r*.2);c.quadraticCurveTo(x+r*.6,y+r*.8,x,y+r*1.15);c.quadraticCurveTo(x-r*.6,y+r*.8,x-r*.7,y+r*.2);c.fill()}
  c.font='bold 13px Arial, "Noto Sans Georgian", "DejaVu Sans", sans-serif';c.fillText('მაღაზია',416,22,84)
 })
}
function stadiumYard(b,lite){
 // Fence: posts, three rails and mesh, overgrown from behind.
 for(let i=0;i<3;i++){
  const [x,z]=yardFence[i],[X,Z]=yardFence[i+1],w=hypot(X-x,Z-z),n=Math.round(w/2.35),nx=(Z-z)/w,nz=-(X-x)/w;
  const P=(k,y,back=0)=>{const u=x+(X-x)*k/n+nx*back,v=z+(Z-z)*k/n+nz*back;return [u,vakeY(u,v)+y,v]};
  for(let k=0;k<n;k++){
   avBeam(b,'avTeal',P(k,-.1),P(k,2.5),.05);
   for(const y of [.14,1.3,2.46])avBeam(b,'avTeal',P(k,y),P(k+1,y),.032);
   b.quad('avFence',P(k,.14),P(k+1,.14),P(k+1,2.46),P(k,2.46),0,0,3,3);
   if((i*9+k)%7!==3){const h=1.75+.75*abs(sin(k*1.7+i));b.quad('avIvy',P(k-.2,-.1,.45),P(k+1.2,-.1,.45),P(k+1.2,h,.45),P(k-.2,h,.45),0,1-h/2.8,1,1,.9)}
  }
  avBeam(b,'avTeal',P(n,-.1),P(n,2.5),.05)
 }
 // Turnstiles between steel posts; the canopy fades to red at the south end.
 {
  const [[x,z],[X,Z]]=yardGate,g=avenuePart(b,(x+X)/2,(z+Z)/2,atan2(z-Z,X-x)),L=hypot(X-x,Z-z);
  g.box('avCream',0,2.62,0,L+.6,.6,2.9);g.box('avInk',0,2.55,0,L+.4,.07,2.7);
  for(const s of [-1,1])g.box('avRed',.68-L/2,2.7,s*1.46,1.6,.5,.03);
  for(let k=0;k<=4;k++){const u=-L/2+k*L/4;for(const d of [-1.1,1.1])g.box('avSteel',u,-.1,d,.12,2.7,.12);
   if(k===4)break;const m=u+L/8;
   if(k===2){g.box('avInk',m,-.05,0,L/4-.15,2.35,.08);continue}
   for(const q of [-.5,.5]){g.box('avSteel',m+q,-.1,0,.1,2.6,.1);for(let y=.25;y<2.35;y+=lite?.5:.24)g.box('avSilver',m+q,y,0,.86,.04,.05)}
  }
 }
 // The footballer in mid-stride.
 {
  const o=avenuePart(b,...yardStatue,yardTilt),{box,at}=o,limb=(p,q,r)=>avBeam(b,'avStone',at(...p),at(...q),r,.72);
  box('avStone',0,-.2,0,1.12,.95,1,.78);box('avStone',.03,.75,-.02,1,.5,.9,.66);box('avStone',-.02,1.25,0,1.06,.3,.96,.85);
  limb([.1,1.55,.1],[.16,1.98,.02],.075);limb([.16,1.98,.02],[.02,2.42,.05],.1);
  limb([-.52,1.78,-.18],[-.3,2.12,.1],.07);limb([-.3,2.12,.1],[-.04,2.42,.05],.1);
  limb([-.01,2.36,.05],[.04,2.7,.07],.17);limb([.04,2.7,.07],[.08,3.04,.09],.2);
  limb([.3,2.98,.09],[.52,2.72,.2],.06);limb([.52,2.72,.2],[.36,2.5,.34],.05);
  limb([-.14,2.98,.09],[-.42,2.8,-.04],.06);limb([-.42,2.8,-.04],[-.58,3,.12],.05);
  limb([-.16,2.98,.09],[.32,2.98,.09],.075);limb([.09,3.05,.1],[.11,3.2,.12],.06);limb([.11,3.17,.12],[.14,3.42,.15],.115);
  box('avStone',.12,1.52,.12,.34,.1,.2,.7)
 }
 {
  const {at,box}=avenuePart(b,...yardKiosk,yardTilt),q=(U,V,l,d,r,D)=>b.quad('avKiosk',at(l,0,d),at(r,0,D),at(r,2.5,D),at(l,2.5,d),U,.003,V,.997,1.08);
  box('avInk',0,-.4,0,2.76,.4,1.66);
  q(.002,.748,1.4,.85,-1.4,.85);q(.002,.748,-1.4,-.85,1.4,-.85);q(.752,.998,-1.4,.85,-1.4,-.85);q(.752,.998,1.4,-.85,1.4,.85);
  box('avCream',0,2.44,0,2.95,.09,1.86)
 }
 // Paint worn into the asphalt, and a cone.
 const mark=(P,w)=>{for(let i=0;i<P.length-1;i++){
  const [x,z,k=1]=P[i],[X,Z,K=1]=P[i+1],L=hypot(X-x,Z-z),nx=(Z-z)/L*w,nz=-(X-x)/L*w,Q=(x,z,s)=>[x+nx*s,vakeY(x+nx*s,z+nz*s)+.14,z+nz*s];
  b.quad('stripe',Q(x,z,-k),Q(x,z,k),Q(X,Z,K),Q(X,Z,-K),0,0,1,1,.8)}};
 mark([[-1113.7,121.8],[-1114.2,121.1],[-1114.9,120.5],[-1115.6,120.2]],.09);mark([[-1115.5,120.2,3],[-1116.4,119.9,.1]],.09);
 mark([[-1106.5,122],[-1112.6,111.6]],.05);
 for(let k=0;k<4;k++)mark([[-1093+k*5.2,118.4+k*1.5],[-1094.4+k*5.2,122.6+k*1.5]],.05);
 {const c=avenuePart(b,-1106.2,122.7,.4);c.box('avOchre',0,.12,0,.36,.04,.36);for(let k=0;k<5;k++)c.box(k===2?'avCream':'avOchre',0,.16+k*.12,0,.26-k*.045,.12,.26-k*.045)}
 for(let k=0;k<3;k++)avenuePassenger(b,-1090+k*7.3,137.1-k*1.2,PI*(k*3%7)/4,(k+2)%6,false,lite)
}

// White pylons and flagpoles in front of the bank of turnstiles.
function stadiumGates(b,lite){
 const o=avenuePart(b,-1085.6,138.6,-.123),{box,at}=o;
 avenueIsland(b,-1121,-1051,yardEdge,x=>142.1+.126*(x+1140),'tarmac',false,1.75);
 for(let i=0;i<5;i++){
  const u=-17+i*8.5,h=13.55;
  box('avStone',u,-.85,0,1.66,2.44,1.7);
  box('avCream',u,1.53,0,1.27,h-1.53,1.26);
  box('avSilver',u+.55,1.55,.632,.096,h-1.55,.081);
  for(const k of [5.94,12.23,h])box('avStone',u,k,0,1.57,.192,1.63);
  box('avSteel',u,h,0,.083,4.17,.083);
  for(let j=0;j<5;j++){
   const pt=(s,y)=>at(u+s*.525,h+2.31+y-.053*s+.071*sin(s),.261*sin(s*1.64));
   b.quad(i%2?'avBlue':'avDrape',pt(j,0),pt(j+1,0),pt(j+1,1.72),pt(j,1.72),j*.2,0,(j+1)*.2,1)
  }
  if(i===4)break;
  const m=u+4.25;
  box('avStone',m,3.39,0,8.55,2.46,1.17);
  box('avInk',m,3.28,0,8.55,.16,1.44);
  for(let q=0;q<4;q++){
   const k=m-3.12+q*2.08;
   box('avSteel',k,-.71,.34,.108,4.16,.145);
   box('avInk',k,2.6,.4,1.86,.64,.16);
   box('avGlow',k,2.85,.51,.43,.11,.045);
   box('avSteel',k+.35,-.23,.11,.148,2.92,.15);
   for(let y=.36;y<=2.24;y+=lite?.39:.23)box('avSteel',k,y,.08,1.41,.049,.113)
  }
 }
 box('avInk',0,3.41,.689,34,2.39,.16);
 venueSign(b,o,0,0,3.44,.804,19.27,2.31);
 for(let u of [-13.33,13.33])b.quad('avDrape',at(u+1.36,3.79,.82),at(u-1.36,3.79,.82),at(u-1.36,5.37,.82),at(u+1.36,5.37,.82));
 for(const id of [1238414235,1238414236]){
  const P=planLoop(id),q=facadeLine(b,P[1],P[0],.075),ground=q.at(0,0)[1];
  planShell(b,id,ground,-1.6,5.06,'avStone');
  wallStrips(b,P,ground+4.81,.29,'avCream',.174);
  q.face('avGlass1',-6.47,6.47,.92,3.56,-.03,.91,.34);
  for(let k=-6;k<=6;k+=1.36)q.box('avSilver',k,.92,-.08,.092,2.64,.118);
  for(let j=-2;j<=2;j++)q.box('avRubber',j*2.79,-.56,-1.45,.117,1.46,.117);
  if(id===1238414236){
   storefront(b,q,32,0,-.24,12.41,1,lite,1,true);
   retailPanel(b,q,48,0,4.09,-.18,7.71,.67)
  }
 }
 stadiumYard(b,lite)
}

function venueReplace(a){
 return ['-1377/211','874/-125','1769/117','-712/180','-522/107','-313/250','474/374'].includes(Math.round(a[1])+'/'+Math.round(a[2]))
}
function venueBlock(b,i,j,lite){
 if(i===-13&&j===1)poolHall(b,lite);
 if(i===19&&j===-3)concertHall(b,lite);
 if(i===13&&j===-1)university(b,lite);
 if(i===8&&j===-2)iliaCampus(b,lite);
 if(i===4&&j===2)tennisPark(b,lite);
 if(i===6&&j===-1)parkPortal(b,lite);
 if(i===15&&j===1)zooGate(b,lite);
 if(i===15&&j===-2)cellar(b,lite);
 if(i===-12&&j===-6)museumGate(b,lite);
 if(i===-5&&j===-9)lakeCafe(b,lite)
}

// Tall barrel vault and two glazed ends on the pool building.
function poolHall(b,lite){
 const id=363278131,P=planLoop(id),o=facadeLine(b,P[2],P[4],.069),{at,box,face}=o;
 const R=15.2,end=102.33,m=lite?16:28,ground=at(0,0)[1];
 planShell(b,id,ground,-2.41,6.34,'avStone',2,'avSlate');
 wallStrips(b,P,ground+6.02,.39,'avCream',.19);
 for(let j=0;j<P.length;j++){
  const q=facadeLine(b,P[j],P[(j+1)%P.length],.05);
  if(q.w<4.4||j===2||j===3)continue;
  const base=ground-q.at(0,0)[1],n=Math.ceil(q.w/8.8),w=q.w/n;
  for(let k=0;k<n;k++){
   const u=-q.w/2+w*(k+.5);
   q.face('avGlass1',u-w/2+.21,u+w/2-.21,base+1,base+5.57,-.045,w/15,.41);
   q.box('avLimestone',u-w/2,base-.9,-.13,.37,7.25,.4)
  }
 }
 for(let i=0;i<m;i++){
  const A=(k,r,d)=>at(r*cos(k*PI/m),6.3+r*.812*sin(k*PI/m),d);
  b.quad('avSilver',A(i,R,0),A(i+1,R,0),A(i+1,R,end),A(i,R,end),0,0,1,8,.81);
  if(!lite)avBeam(b,'avCream',A(i,R+.04,0),A(i,R+.04,end),.063);
  for(const d of [0,end]){
   const G=(k,y)=>at(12.96*cos(k*PI/m),y,d);
   const U=k=>1.5+1.49*cos(k*PI/m);
   const height=k=>1.38*sin(k*PI/m);
   b.quad('avGlass1',G(i,6.3),G(i+1,6.3),A(i+1,12.96,d),A(i,12.96,d),U(i),0,U(i+1),height(i+1));
   b.quad('avLimestone',A(i,12.96,d),A(i+1,12.96,d),A(i+1,R,d),A(i,R,d));
   for(let r of [12.96,14.93])avBeam(b,'avCream',A(i,r,d),A(i+1,r,d),.181)
  }
 }
 face('avGlass0',-13.65,13.65,.07,6.37,-.16,3,1);
 for(const s of [-1,1])for(const k of [3.21,8.31,13.42]){
  const h=6.2+10.8*sqrt(max(0,1-(k/13.71)**2));
  box('avLimestone',s*k,-.51,-.26,1,h+.4,.72)
 }
 box('avCream',0,5.21,-.42,28.62,.99,.88);
 box('avCream',0,3.62,-1.3,8.71,.27,3.19);
 venueSign(b,o,2,0,4.16,-1.14,9.1,1.7,1);
 for(const x of [-2,-.97,0,.97,2])box('avSilver',x,-.41,-.45,.088,4.21,.143)
}
function concertHall(b,lite){
 const o=avenuePart(b,2144,-285,2.13),{at,box}=o;
 const steps=lite?40:64,pt=(k,h,r)=>at(sin(TAU*k/steps)*r,h,cos(TAU*k/steps)*r);
 const wall=(m,y,Y,r,R= r,f=1,uv=1)=>{
  for(let i=0;i<steps;i++)b.quad(m,pt(i,y,r),pt(i+1,y,r),pt(i+1,Y,R),pt(i,Y,R),0,0,uv,1,f)
 };
 wall('avStone',-3,1.2,31);wall('avGlass2',1.2,6.21,29,29,.76,.41);
 wall('avGlass1',6.2,24.3,31,31,.87,.35);
 for(let h of [6.3,10.4,14.7,19.05,23.7])wall('avSteel',h,h+.33,31.2);
 for(let [y,low,hi,r] of [[6.21,29,7.27,34],[23.89,30.8,25.15,32.3],[25.13,2,26.24,19.7]]){
  wall('avStone',y,y+.01,low,r,.73);wall('avCream',y,hi,r);
  wall('avSilver',hi,hi+.08,r,0,.9)
 }
 for(let i=0;i<steps;i++){
  avBeam(b,'avSilver',pt(i,6.27,31.04),pt(i,24,31.04),.138);
  if(i%2===0)avBeam(b,'avCream',pt(i,-1,32.5),pt(i,6.21,32.5),.35)
 }
 box('avInk',0,8.4,31,17,7.9,1.14);
 venueSign(b,o,3,0,9.43,31.64,16.7,5.6);
 for(let s of [-1,1])for(let i=0;i<6;i++){
  const u=s*(9.4+i*.96),d=sqrt(31.4**2-u*u);
  box(i%3?'avRed':'avGlow',u,8.66,d,.86,6.59,.352)
 }
 const back=avenuePart(b,2094,-258,.52);
 back.box('avStone',0,-4,0,52,21,39);
 back.box('avCream',0,17,0,53,.81,40);
 for(let i=0;i<3;i++)back.face('avGlass2',-25,25,2+i*4,5+i*4,-19.6,4,1)
}
function university(b,lite){
 const o=avenuePart(b,1520.7,-53.1,.253),{box,face,at}=o;
 // Three bays wrap a central courtyard behind the main entry.
 box('avCream',0,-4,12,73,21.9,23);
 for(let s of [-1,1]){
  box('avCream',s*28,-4,52,17,22,65);
  for(let k=0;k<3;k++){
   const y=2.14+k*5.25;
   const A=(v,h)=>at(s*36.55,y+h,v);
   b.quad('avClassical',A(1,0),A(84,0),A(84,5.4),A(1,5.4),0,0,10,1)
  }
 }
 for(const [x,w,h,d] of [[-29,15,19.3,-.16],[-13.9,15,17.8,.32],[0,15.3,23.1,-1.11],[13.9,15,17.8,.32],[29,15,19.3,-.16]]){
  box('avStone',x,-3,d+2,w,h+3,4);
  for(let row=0;row<3;row++){
   const y=1.48+row*(h-2.2)/3;
   face('avClassical',x-w*.5,x+w*.5,y,y+(h-2.2)/3+.01,d-.042,2,1)
  }
  for(const y of [1.2,h-.64,h+.1])box('avCream',x,y,d+.04,w+.4,.38,.89);
  for(let side of [-1,1]){
   const u=x+side*(w*.5-.44);
   box('avCream',u,1.32,d-.13,.81,h-1.42,.52);
   if(!lite)for(let k=0;k<h-1.7;k+=.71)box('avStone',u,k+1.33,d-.19,.852,.114,.52)
  }
 }
 for(let l=0;l<6;l++)box('avStone',0,.03+l*.233,-2.77+.23*l,13.7,.246,3.03-l*.33);
 for(let i of [-1,0,1])box('wood',i*3.94,1.4,-1.22,2.51,4.57,.25);
 for(let x of [-5.98,-1.985,1.985,5.98]){
  box('avStone',x,1.4,-1.62,.82,5.19,.83);
  box('avCream',x,5.94,-1.62,1.09,.54,1.22)
 }
 box('avCream',0,6.38,-1.69,14.2,.46,1.42);
 venueSign(b,o,4,0,6.75,-1.59,13.7,1.46,1);
 box('avCream',0,23.62,0,16.59,.42,4.71);
 box('avSteel',0,24.05,.34,.09,5.5,.13);
 face('avDrape',.09,3.72,26.8,29.4,.33)
}
function iliaCampus(b,lite){
 const o=avenuePart(b,906.8,-124.3,.253),{box,face}=o;
 box('avStone',0,-2,0,63,19.5,18);
 for(let k=0;k<4;k++)face('avClassical',-31,31,.29+k*4.24,4.54+k*4.24,9.06,8,1,.92);
 for(let i=-3;i<=3;i++){
  box('avCream',i*3.54,.18,10.1,.61,12.31,.72);
  box('avStone',i*3.54,11.83,10.1,.92,.68,1)
 }
 box('avCream',0,12.46,9.56,23,2.39,2.95);
 venueSign(b,o,5,0,12.58,11.1,20.6,2.11);
 box('avLimestone',0,17.52,0,64,.57,19.1);
 for(let i=0;i<6;i++)box('avStone',0,.09+i*.163,12.21-i*.29,23,.194,2.35)
}

function tennisPark(b,lite){
 for(const poly of VakeMap.sport){
  const [x,z]=poly[0]; // Court footprints from the district map.if(x<390||x>518||z<326||z>390||x===473.9)continue;
  const cx=(x+poly[2][0])*.5,cz=(z+poly[2][1])*.5;
  const o=avenuePart(b,cx,cz,.071),{box,face}=o;
  box('avGreen',0,-1.71,0,18.1,1.92,35.96);
  box(x>460?'avAqua':'avRed',0,.21,0,14.93,.04,29.9);
  for(let s of [-1,1]){
   for(let u of [4.12,5.49])box('avCream',s*u,.264,0,.093,.02,23.84);
   for(let d of [6.4,11.89])box('avCream',0,.267,s*d,d<10?8.32:11.04,.02,.096);
   face('avFence',-9,9,.2,3.46,s*17.97,7,1.4);
   for(let u=-9;u<10;u+=6)box('avPine',u,-.41,s*17.97,.11,3.92,.11)
  }
  box('avCream',0,.27,0,.082,.031,12.9);
  face('avFence',-6.2,6.2,.29,1.23,0,11,1);
  box('avCream',0,1.23,0,12.45,.074,.08)
 }
 const o=avenuePart(b,563,313,1.63);
 for(let k=-5;k<6;k++)o.box('avPine',k*4,-1,0,.13,4.98,.14);
 o.face('avFence',-20,20,0,3.97,0,16,1.5);
 venueSign(b,o,11,0,2.5,.14,11.8,2.46)
}
function parkPortal(b,lite){
 // Curved polished-steel portal and the smaller mirrored spheres at Mziuri.
 const o=avenuePart(b,733,-32,.246),{at,box}=o;
 const shape=(x,y,d,w,h,l)=>{
  const m=lite?24:46;
  const Q=(i,j)=>{const a=TAU*i/m,v=PI*j/10-PI/2;
   return at(x+w*cos(a)*cos(v),y+h*sin(v)+w*.093*sin(2*a)*cos(v),d+l*sin(a)*cos(v))};
  for(let j=0;j<10;j++)for(let i=0;i<m;i++)
   b.quad('avMirror',Q(i,j),Q(i+1,j),Q(i+1,j+1),Q(i,j+1),i/m,j/10,(i+1)/m,(j+1)/10,.92+.065*sin(i*.3))
 };
 box('avPavement',0,-.9,0,23,1.02,7);
 shape(2.12,2.94,1,4.19,2.76,2.48);
 for(let i=0;i<4;i++)shape(-4.36-i*1.56,.72,-1,.61,.67,.61);
 for(let j=0;j<3;j++)box('avInk',j*1.16+1,.11,-.71,1.03,1.57,.26);
 box('avPine',-6.33,.87,.99,7,1.95,.26);
 venueSign(b,o,6,-6.33,.95,.74,6.9,1.84,1);
 for(let j=0;j<3;j++)avenuePassenger(b,722.5+j*2,-33+j*.83,3,j,false,lite)
}
function zooGate(b,lite){
 const o=avenuePart(b,1727,217,2.05),{at,box,face}=o;
 for(let s of [-1,1]){
  box('stone',s*10,-2,0,9.5,5.55,1.02);
  box('avStone',s*5.56,-2,0,1.18,6.1,1.35);
  box('avCream',s*5.56,4.11,0,1.44,.25,1.52);
  box('avInk',s*2.48,.21,0,5,.091,.12);
  box('avInk',s*2.48,2.47,0,5,.091,.12)
 }
 for(let i=-20;i<=20;i++)box('avRubber',i*.249,0,0,.059,2.77,.072);
 box('avPine',0,3.29,0,11.48,1.76,.38);
 venueSign(b,o,9,0,3.38,.26,10.77,1.62);
 for(let j=0;j<10;j++)cityTree(b,1700+j*3.24,235+5*sin(j*4),13+j%7,j,lite)
}
function cellar(b,lite){
 const o=avenuePart(b,1723,-211,2.03),{at,box,face}=o;
 box('avRed',0,-2,-6,36,10.59,10);
 for(let k=-3;k<=3;k++){
  const u=k*4.94;
  box('avInk',u,-.4,-.92,3.3,4.49,.21);
  box('avTan',u-2.4,-1,-.77,.46,9.68,.77);
  for(let j=0;j<12;j++){
   const p=(q,r)=>at(u+r*cos(q*PI/12),4.02+r*sin(q*PI/12),-.72);
   b.quad('avInk',p(j,0),p(j,1.67),p(j+1,1.67),p(j+1,0));
   b.quad('avTan',p(j,1.67),p(j,1.98),p(j+1,1.98),p(j+1,1.67))
  }
  if(!lite)for(let i=-1;i<=1;i++)box('avSteel',u+i,.04,-.57,.091,4.96,.14)
 }
 box('avRubber',0,8.54,-.58,36,.41,1.82);
 venueSign(b,o,8,0,6.09,-.31,15,2.45);
 box('avRed',-9,-3,-10,3.3,25,3.3);box('avCream',-9,21,-10,3.58,.71,3.58)
}
function museumGate(b,lite){
 const o=avenuePart(b,-1237,-650,.41),{at,box}=o;
 for(let side of [-1,1]){
  box('stone',side*3.67,-2,0,1.36,6.32,1.44);
  box('wood',side*8.57,-1,0,8.76,3,.23);
  for(let k=0;k<3;k++)box('wood',side*(5+k*3),-2,0,.4,4.65,.4);
  b.quad('tile',at(-5,4.21,side*2),at(5,4.21,side*2),at(5,6,0),at(-5,6,0),0,0,4,2)
 }
 venueSign(b,o,7,0,3.15,.81,8.44,1.76);
 for(let i=0;i<3;i++){
  const h=avenuePart(b,-1250+23*i,-670-7*i,.48*i);
  h.box('stone',0,-5,0,14,9,8);
  for(let k=-2;k<=2;k++)h.box('wood',k*3.14,0,5.29,.29,7.76,.29);
  h.box('wood',0,3.81,1,15,.39,10);h.box('avTan',0,4,0,14,3.54,8);
  h.box('wood',0,5.16,5.32,14,.22,.22);
  for(let side of [-1,1])b.quad('tile',h.at(-8,7.44,6*side),h.at(8,7.44,6*side),h.at(8,10.03,0),h.at(-8,10.03,0),0,0,6,3)
 }
}
function lakeCafe(b,lite){
 const o=avenuePart(b,-542,-975,.24),{at,box}=o;
 box('avLimestone',0,-1.25,0,28,7.55,8.6);
 box('wood',0,6.23,0,28.9,.26,9.5);
 for(const s of [-1,1]){
  for(let k=-3;k<=3;k++){
   box('avGlass2',k*3.9,0,s*4.34,3.22,4.16,.13);
   box('avCream',k*3.9+1.73,-.4,s*4.71,.38,6.72,.92)
  }
  venueSign(b,o,10,0,4.63,s*5.23,10,1.61,-s);
  b.quad('tile',at(-15,6.4,5*s),at(15,6.4,5*s),at(15,9,0),at(-15,9,0),0,0,8,3)
 }
 for(let i=-3;i<=3;i++){
  const x=i*4.2;
  box('wood',x,.22,-10,.089,2.52,.089);
  box('avCream',x,.85,-10,1.34,.11,1);
  for(let j=0;j<10;j++){
   const p=k=>at(x+1.72*cos(k*PI/5),2.36,-10+1.72*sin(k*PI/5));
   b.quad(i%2?'avRed':'avCream',p(j),p(j+1),at(x,3.05,-10),at(x,3.05,-10))
  }
 }
}

// Poses use the very same world and materials as the road cameras.
// Bearing, distance, height above destination, east, north, focus, focal length.
const venueViews={
 0:[3.14,55,19,-705,169,1,.91],
 1:[.88,194,105,-282,194,77,.989],
 2:[.16,15.5,3.1,733,-32,2.38,1.21],
 4:[3.58,41,35,1242,-301,2,1.06],
 6:[4.61,204,145,-466,-1052,0,1.03],
 7:[3.61,25,4.3,-1237,-650,3.32,1.17],
 9:[5.22,24,5.38,1727,217,2.3,1.33],
 10:[5.35,79,38,2144,-285,10.3,1.12],
 11:[5.23,21,6.6,1723,-211,4,1.06],
 12:[.28,31,12.4,1520,-53,10.92,1.06],
 13:[-.22,25,6.37,-1358.3,212,8.8,1.08],
 15:[5.96,73,92,473,329,1,1.1],
 17:[3.23,41,7.11,907,-124,8.61,1.07],
 19:[3.46,40,13,-545,164,6,1.19]
};
function landmarkView(i){
 const [a,d,y,x,z,h,f]=venueViews[i],base=vakeY(x,z);
 return [a,d,y+base,x,z,h+base,f]
}
function nearbyVenue(p){
 let chosen=-1,distance=Infinity;
 for(let i=0;i<cityLocations.length;i++){
  if(i!==8&&!venueViews[i])continue;
  const [,x,z]=cityLocations[i],d=hypot(x-p.x,z-p.z);
  if(d<distance&&d<(i===8?129:68)){chosen=i;distance=d}
 }
 return chosen
}

function inCityPolygon(p,x,z){
 let inside=false;
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [X,Z]=p[i],[u,v]=p[j];
  if((Z>z)!==(v>z)&&x<X+(u-X)*(z-Z)/(v-Z))inside=!inside
 }
 return inside
}
function sidePath(b,[x,z,X,Z],streets,lite){
 const d=hypot(X-x,Z-z);if(d<.23)return;
 const width=promenade((x+X)/2,(z+Z)/2)?1.8:.93+.21*sin(x*.1),m=Math.ceil(d/8),a=(Z-z)*width/d,f=(x-X)*width/d;
 const p=(s,t)=>{
  const u=mix(x,X,s)+t*a,v=mix(z,Z,s)+t*f;return [u,vakeY(u,v)-.09,v]
 };
 for(let j=0;j<m;j++){
  const u=mix(x,X,(j+.5)/m),v=mix(z,Z,(j+.5)/m);
  if(streets.near(u,v).some(e=>roadDistance(e,u,v)<e.w+1.8))continue;
  const i=j/m,k=(j+1)/m;
  b.quad('avPavement',p(i,-1),p(i,1),p(k,1),p(k,-1),0,0,.68,d/(m*4),v< -614?.62:.87)
 }
}
// Add depth to street-facing ground floors and balconies only where the
// kerb leaves room. The smaller renderer retains doors, signs and railings.
function streetFront(b,streets,x,z,X,Z,w,h,winding,lite){
 const cx=(x+X)/2,cz=(z+Z)/2,a=atan2(z-Z,X-x),front=winding>0?-1:1;
 const candidates=streets.near(cx,cz);
 let best=28;
 for(const e of candidates){
  const t=clamp((cx-e.x)*e.b+(cz-e.z)*e.a,0,e.length);
  const dx=e.x+t*e.b-cx,dz=e.z+t*e.a-cz;
  if((dx*sin(a)+dz*cos(a))*front<.66*hypot(dx,dz))continue;
  best=min(best,hypot(dx,dz)-e.w)
 }
 if(best<1.52||best>21)return;
 const seed=floor(abs(x*2+Z*9)),o=avenuePart(b,cx,cz,a+(front>0?PI:0)),{box,at,face}=o;
 const slope=(vakeY(X,Z)-vakeY(x,z))*(front>0?-1:1)/w;
 const clear=(x,z)=>!streets.near(x,z).some(e=>roadDistance(e,x,z)<e.w+.47||nearApron(e.u,x,z,.44)||nearApron(e.v,x,z,.44));
 const P=(x,y,d)=>at(x,y+slope*x,d);
 const width=min(9,w*.8);
 for(const u of [-width*.5,0,width*.5]){
  const [x,,z]=P(u,0,-1.07);if(!clear(x,z))return
 }
 // Unidentified street frontages have only an entrance, with no business assigned.
 if(!lite&&!edgeHasShop(x,z,X,Z)){
  box('avStone',0,-.43,-.15,2.94,3.77,.29);
  {const q=[4,7,5,4,7][seed%5],v=q===5?1.22:1.08,U=q%4/4;b.quad('avHouse',at(-v,-.12,-.32),at(v,-.12,-.32),at(v,2.95,-.32),at(-v,2.95,-.32),U+.004,.008,U+.246,.492)}
  box('avInk',0,3.35,-.59,3.31,.23,1.36);
  box('avGlow',0,3.32,-1.13,2.31,.043,.09)
 }
 if(h<9||seed%4===3)return;
 const count=min(lite?2:6,floor((h-4.13)/3.19)),span=min(6.73,w*.68);
 for(let k=0;k<count;k++){
  const y=3.85+3.19*k;
  if(seed%3===2&&k%2)continue;
  box(seed%2?'avStone':'avCream',0,y,-.51,span,.21,1.11,.83);
  box('avInk',0,y+1.11,-1.06,span,.083,.074);
  face(seed%3?'avFence':'avCream',-span*.493,span*.493,y+.25,y+1.08,-1.037,2,.28,.87);
  if(lite)continue;
  for(const x of [-.491,0,.491])box('avSteel',span*x,y+.19,-1.049,.072,.93,.07);
  if(k%2===seed%2){
   box('avTan',span*.21,y+.29,-.72,1.74,.36,.45);
   box('avGreen',span*.21,y+.61,-.72,1.79,.39,.5)
  }else{
   box('avCream',-span*.32,y+.77,-.33,.94,.57,.45);
   face('avFence',-span*.32-.38,-span*.32+.34,y+.84,y+1.27,-.57,1,1,.82)
  }
 }
}

