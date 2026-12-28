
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
 b.quad('avVenues',o.at(x-p,y,d),o.at(x+p,y,d),o.at(x+p,y+h,d),o.at(x-p,y+h,d),U+.0015,V+.002,U+.2485,V+.248,1.1)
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

// The oval and training pitch use the same heading as the surveyed pitch.
// The upper rakes rest on columns and leave the pedestrian concourse open.
function meskhiArena(b,lite){
 const h=1.45,p=mountFrame(-1142.4,-23.8,.304,h),at=(u,y,v)=>point(p,u,y,v);
 const n=72;
 const rim=(i,t,y)=>{
  const a=i*TAU/n,U=cos(a),V=sin(a);
  return at((46+34*t)*Math.sign(U)*pow(abs(U),.84),y,(62+36*t)*Math.sign(V)*pow(abs(V),.84))
 };
 const block=(x,z,a=0)=>{const [X,,Z]=at(x,0,z);return avenuePart(b,X,Z,.304+a,h-vakeY(X,Z))};
 turf(b,p,lite);
 for(let k=0;k<n;k++){
  // Paved service ring and the shadow under the cantilever.
  const G=(k,t,u)=>{const [x,,z]=rim(k,t,0);return [x,vakeY(x,z)+u,z]};
  for(const [inner,outer,m,L,y] of [[.78,1,'paving',.43,.141],[1,1.113,'paving',.86,.141],[1.113,1.29,'tarmac',1,.128],[1.29,1.35,'avPavement',.97,.12]]){
   b.quad(m,G(k,inner,y),G(k+1,inner,y),G(k+1,outer,y),G(k,outer,y),0,0,1.4,1,L)
  }
  const span=(m,t,y,T,Y,u=1,v=1,tint=1)=>b.quad(m,rim(k,t,y),rim(k+1,t,y),rim(k+1,T,Y),rim(k,T,Y),0,0,u,v,tint);
  const aisle=k%3===1;
  span('grass',-.177,-.11,.016,-.11,2,2,.81);
  span('avGreen',.012,.24,.012,1.19);
  if(k%4)span(k%3?'avRed':'avBlue',-.008,.22,-.008,1.09);
  else{
   const D=(u,y)=>rim(k+u,-.01,y);
   b.quad('avVenues',D(0,.26),D(1,.26),D(1,1.09),D(0,1.09),.252,.753,.498,.998)
  }
  span('concrete',0,-.23,0,2.31,1.4,1);
  span('avRed',.001,.42,.001,1.5);
  span('avInk',.82,10.24,.985,16.2);
  span('avStone',.994,16.39,.994,18.08,2,.45);
  span('avCream',1,17.99,1,18.41);
  span('concrete',.926,-10,.926,1.4,1,3,.69);
  span('avArcade',.83,1.31,.83,10.31,1,1,.81);
  span('concrete',.83,1.32,1.037,1.32,1.6,1.47);
  span('avSteel',.82,10.3,.982,14.97,1,1,.79);
  span('avStone',.982,14.87,1,16.41,2,1);
  span('avSteel',.97,18.1,.922,18.1);
  span('avStone',.926,18.08,.926,16.99);
  const rows=lite?6:12;
  for(let j=0;j<rows;j++){
   const q=j/rows,t=.92*q,T=.92*(j+1)/rows,y=2.4+14.7*q,Y=y+14.7/rows;
   if(!lite)span('avRubber',t,y-.035,t,y+.23,1,1,.9);
   span(k%3===0&&j%5===0?'avStone':'avSeats',t,y+(lite?0:.22),T,Y,1.09,4/rows,.94+.064*cos(k*7+j));
   if(j===floor(rows*.48))span('avStone',t,y+.23,t+.023,y+.47);
   if(aisle){
    const F=(a,d,r)=>rim(k+.5+a,d,r+.25);
    b.quad('avCream',F(-.095,t,y),F(.095,t,y),F(.095,T,Y),F(-.095,T,Y))
   }
  }
  if(aisle){
   const A=rim(k+.5,.53,11.01);
   const q=avenuePart(b,A[0],A[2],.304+PI/2-(k+.5)*TAU/n,h-vakeY(A[0],A[2]));
   q.box('avInk',0,7.69,0,3.13,3.55,4.1);
   q.box('avCream',0,11.24,0,3.72,.41,4.38)
  }
  const [x,,z]=rim(k,.996,0),o=avenuePart(b,x,z,.304+PI/2-k*TAU/n,h-vakeY(x,z));
  o.box('avStone',0,-9.9,0,1.12,26.2,1.15);
  o.box('avCream',0,12.15,0,1.33,4.28,1.39);
  avBeam(b,'avStone',rim(k,.991,9.74),rim(k,.892,14.4),.46);
  avBeam(b,'avSteel',rim(k,.994,19.53),rim(k+1,.994,19.53),.082);
  if(!lite)for(let d=0;d<4;d++){
   const [X,,Z]=rim(k+d/4,.994,0);
   b.post('avSteel',mountFrame(X,Z,0,h),0,1.41,.06,18.17)
  }
 }
 // Covered press bench on the west stand, open bleachers on the other sides.
 const box=block(-66,0).box;
 box('avCream',0,12.4,0,14,2,39);
 box('avGlass2',0,14.4,0,13.6,5.8,38.6);
 for(let i=0;i<3;i++)box('avCream',0,14.31+i*2.82,0,14.53,.43,39);
 for(let x of [-10,0,10]){
  const a=at(-75,13,x),d=at(-69,26,x);
  avBeam(b,'avRed',a,d,.31);avBeam(b,'avRed',d,at(-54,23,x),.22)
 }
 for(let d=-22;d<22;d+=2){
  const row=(x,z)=>at(x,23.24+.054*(x+65)+(z===d+1?.42:0),z);
  for(const j of [d,d+1])b.quad('avTan',row(-77,j),row(-52,j),row(-52,j+1),row(-77,j+1),0,0,2,1,j===d?.93:.69);
  if(d%4===0)avBeam(b,'avRed',row(-77,d),row(-52,d),.12)
 }
 const screen=block(0,95);
 screen.box('avInk',0,18,0,15.5,7.29,.69);
 venueSign(b,screen,1,0,18.24,-.351,14.9,6.77,1);
 venueSign(b,screen,0,0,19.36,.36,15.12,4.49);
 for(const a of [-1,1])for(const f of [-1,1]){
  const X=a*61.9,Z=f*72.1,o=block(X,Z,atan2(-X,-Z));
  const P=(i,y)=>o.at((i&1?1:-1)*(2.27-y*.023),y,(i&2?1:-1)*(2.27-y*.023));
  for(let i=0;i<4;i++){
   avBeam(b,'avSteel',P(i,-5),P(i,47),.232);
   for(let j=0;j<9;j++){
    const adj=i^[1,2,2,1][i];
    avBeam(b,'avSilver',P(i,j*5),P(adj,j*5+5),.093);
    avBeam(b,'avSteel',P(i,j*5),P(adj,j*5),.097)
   }
  }
  o.box('avInk',0,44,0,10.48,5.69,.7);
  o.face('avFlood',-5.12,5.12,44.09,49.51,.369,1,1,1.25);
  o.face('avFlood',-5.12,5.12,44.09,49.51,-.369,1,1,.82);
  for(let i=-4.77;i<5;i+=1.67)o.box('avSteel',i,43.75,-.597,.18,6.16,.31)
 }
 for(let i=0;i<61;i++){
  const a=i*2.4,offset=sin(i*6.1)*12+133;
  const [x,,z]=at(cos(a)*offset,0,sin(a)*(offset+16));
  if(z>57||x>-1038&&z> -69||x< -1253)continue;
  cityTree(b,x,z,12.7+4.5*sin(i*4),i,lite)
 }
 const training=mountFrame(-994,12,.31,-2.8);
 turf(b,training,lite,true);
 const base=avenuePart(b,-994,12,.31,-2.8-vakeY(-994,12));
 base.box('concrete',0,-12,0,72.41,11.66,109.5);
 base.box('avGreen',0,-.35,0,72.36,.31,109.4);
 base.box('avStone',42,-9,0,10,14,84);
 base.box('avGlass1',42,5,0,10,3.8,84);
 base.box('avCream',42,8.8,0,11,.61,86);
 if(!lite)for(let i=-40;i<=40;i+=3)base.box('avCream',36.91,.1,i,.26,8.94,.32);
 for(let s of [-1,1]){
  for(let j=0;j<12;j++){
   const A=(i,y)=>point(training,36*s,y,-54+i*9);
   b.quad('avFence',A(j,0),A(j+1,0),A(j+1,4),A(j,4),0,0,3,1);
   avBeam(b,'avPine',A(j,0),A(j,4.28),.064)
  }
 }
}
// White pylons, flagpoles, bank of turnstiles and the entrance square.
function stadiumGates(b,lite){
 const o=avenuePart(b,-1085.6,138.6,-.123),{box,at}=o;
 avenueIsland(b,-1227,-1050,x=>55+.12*(x+1140),x=>142.1+.126*(x+1140),'avPavement',false);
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
 const plaque=avenuePart(b,-1096,119.1,-.11);
 plaque.box('avInk',0,-.51,0,3.24,1.61,2.49);
 plaque.box('avTan',0,1.1,0,3.33,.17,2.56);
 // A ball and two intersecting arcs sit on the centre plinth.
 for(let i=0;i<18;i++){
  const arc=(j,s)=>plaque.at(cos(j*TAU/18)*1.29,2.63+sin(j*TAU/18)*1.24,cos(j*TAU/18)*s*.8);
  for(let s of [-1,1])avBeam(b,'avSteel',arc(i,s),arc(i+1,s),.167)
 }
 for(let x=-1221;x<=-1128;x+=4.6){
  const z=134+(x+1128)*.127,P=(a,y)=>[a,vakeY(a,z+(a-x)*.127)+y,z+(a-x)*.127];
  b.quad('avFence',P(x,0),P(x+4.6,0),P(x+4.6,2.24),P(x,2.24),0,0,2,1);
  avBeam(b,'avPine',P(x,-.5),P(x,2.41),.081);
  if(x< -1161&&floor(x)%3===0)cityTree(b,x,124+(x+1128)*.127,12,abs(floor(x)),lite)
 }
 // The approach passes between raised, tree-lined planters.
 for(const [x,z,len] of [[-1189,111,58],[-1143,120,27],[-1090,96,45],[-1073,116,25],[-1128,105,21]]){
  const f=avenuePart(b,x,z,-.123);
  f.box('avStone',0,-1.19,0,len,1.78,4.3);f.box('avGreen',0,.6,0,len-.62,.2,3.66);
  for(let a=-len*.44;a<len*.46;a+=9.2){
   const P=f.at(a,.9,0);
   cityTree(b,P[0],P[2],9.5+.93*cos(a),floor(abs(x+a)),lite)
  }
 }
 // The square widens into a fan of stone paving with the club colours.
 const centre=avenuePart(b,-1137,86,-.12);
 const Q=(t,r,h)=>{const [X,,Z]=centre.at(cos(t)*r,0,sin(t)*r);return [X,vakeY(X,Z)+h,Z]};
 for(let i=0;i<40;i++){
  let a=i*TAU/40,f=(i+1)*TAU/40;
  for(const [lo,hi,m,k] of [[0,9.7,'avStone',.87],[9.7,11.3,'avRed',.78],[11.3,16,'avPavement',.79],[16,17.1,'avStone',.68]]){
   b.quad(m,Q(a,lo,.256),Q(a,hi,.256),Q(f,hi,.256),Q(f,lo,.256),0,0,2,3,k)
  }
 }
 for(let i=0;i<17;i++){
  const x=-1215+i*4.1,z=71+(x+1215)*.18;
  if(i%2)cityTree(b,x,z,10+i%4,i,lite);
  else{
   const f=avenuePart(b,x,z,-.18);
   f.box('wood',0,.62,0,2.65,.191,.63);f.box('wood',0,.85,-.35,2.63,.42,.14);
   for(let t of [-1,1])f.box('avInk',t,.09,0,.095,.55,.57)
  }
 }
 for(let k=0;k<(lite?6:23);k++)avenuePassenger(b,-1151+sin(k*2.9)*19+2.46*k,94+k%8*3.64,PI*(k%7)/4,(k+1)%6,false,lite);
 for(let k=0;k<7;k++)avenuePassenger(b,-1107+k*5.23,142.03+k*.65,PI*.79+k*.46,k%6,false,lite)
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
 const width=.93+.21*sin(x*.1),m=Math.ceil(d/8),a=(Z-z)*width/d,f=(x-X)*width/d;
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
 if(!lite){
  box('avStone',0,-.43,-.15,2.94,3.77,.29);
  face('avGlass2',-1.27,1.27,-.37,3,-.33,.19,.4);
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
  face(seed%2?'avFence':'avGlass2',-span*.493,span*.493,y+.25,y+1.08,-1.037,2,.28,.87);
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

