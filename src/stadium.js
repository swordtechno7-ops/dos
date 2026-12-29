
"use strict";
// Mikheil Meskhi Stadium. Outer wall and pitch-side edge are the mapped
// outlines in local metres, the masts and the training pitch their mapped
// positions. Heights, facade bays and seat colour are modelled by eye.
const meskhi={x:-1139.9,z:-23,heading:-.2994,level:-4.6,n:96,
 outer:[[-1195.4,60.5],[-1208.9,48.6],[-1218.6,31.7],[-1222.5,13.9],[-1222.9,-2],[-1221.8,-16.9],[-1225.6,-17.6],[-1222.4,-38.8],[-1219.8,-47],[-1217.1,-55.6],[-1208.3,-75],[-1204.7,-73.6],[-1196.8,-87],[-1188.1,-99.2],[-1177.4,-110.2],[-1166.2,-118.3],[-1152.9,-123],[-1137.5,-124.7],[-1120,-122.1],[-1103.5,-116.7],[-1083.6,-106.8],[-1073.3,-96.9],[-1064.7,-85],[-1058.5,-70.2],[-1055.7,-47.1],[-1056.1,-25.9],[-1058.5,-11.1],[-1062.7,4.5],[-1069.7,21.6],[-1076.8,35.7],[-1090.5,53.8],[-1105.6,68.2],[-1122.1,75.7],[-1141.4,78.2],[-1155.9,76.5],[-1169.8,72.8],[-1181.7,67.8]],
 inner:[[-1190.8,-11.5],[-1198.9,14.6],[-1196.4,20.4],[-1180.3,28],[-1170.6,35.2],[-1152.2,41.5],[-1139.4,42.1],[-1119.6,45.2],[-1111.4,39],[-1112.8,35.3],[-1105.4,10.4],[-1098,-5.9],[-1095.7,-14.1],[-1090.5,-35.4],[-1083.9,-55.5],[-1081,-58],[-1083.3,-68.9],[-1090.1,-71.8],[-1099.6,-76.6],[-1108.1,-82.6],[-1132,-90],[-1142.5,-90.6],[-1160.7,-93.1],[-1165.4,-89.6],[-1174.9,-63.5],[-1180.9,-51.4],[-1185.9,-37.7],[-1189.2,-25.5]],
 masts:[[-1243.4,22.8],[-1028.5,-62.4],[-1193.6,-114.7],[-1070.5,78.3]],
 training:{x:-1014,z:19,heading:-.3133,level:-6},
 // Terraces between the bowl and the training pitch: centre, length, depth.
 stands:[[-1052.6,5.2,62.5,8.8],[-1063.3,46.1,23,6.8],[-1042.8,-32.5,24,6.2]]
};
// Cast a ray from the centre to each outline. Sample 0 lies on the local
// x axis and samples run towards the local z axis, as the stand code expects.
function stadiumRim(i,t){
 const {x,z,heading,n,outer,inner}=meskhi;
 const cast=(P,a)=>{
  const dx=cos(a-heading),dz=sin(a-heading);let far=0;
  for(let i=0;i<P.length;i++){
   const [p,q]=P[i],[P1,Q]=P[(i+1)%P.length],u=P1-p,v=Q-q,det=dx*v-dz*u;
   if(abs(det)<1e-6)continue;
   const s=((p-x)*v-(q-z)*u)/det,k=((p-x)*dz-(q-z)*dx)/det;
   if(s>0&&k>=-.0001&&k<=1.0001)far=max(far,s)
  }
  return [x+dx*far,z+dz*far]
 };
 meskhi.rays??=Array.from({length:n*2},(_,j)=>[cast(inner,j*PI/n),cast(outer,j*PI/n)]);
 const j=((i*2)%(n*2)+n*2)%(n*2),k=floor(j),f=j-k,A=meskhi.rays[k],B=meskhi.rays[(k+1)%(n*2)];
 const at=(R,c)=>R[0][c]+(R[1][c]-R[0][c])*t;
 return [mix(at(A,0),at(B,0),f),mix(at(A,1),at(B,1),f)]
}
function stadiumSolids(add){
 for(let i=0;i<meskhi.n;i++)add(...stadiumRim(i,.93),...stadiumRim(i+1,.93),'Stadium');
 const {x,z,heading:a}=meskhi.training;
 for(const s of [-1,1]){
  add(...localXZ(x,z,a,s*36.4,-55),...localXZ(x,z,a,s*36.4,55),'Fence');
  add(...localXZ(x,z,a,-36.4,s*55),...localXZ(x,z,a,36.4,s*55),'Fence')
 }
}
function trainingPitch(b,lite){
 const {x,z,heading,level}=meskhi.training,p=mountFrame(x,z,heading,level);
 turf(b,p,lite,true);
 const {box,at}=avenuePart(b,x,z,heading,level-vakeY(x,z));
 box('concrete',0,-8,0,72.6,7.62,110);box('avGreen',0,-.37,0,72.5,.31,109.8);
 for(const s of [-1,1]){
  for(let j=0;j<12;j++){
   const L=-54.6+j*9.1,A=(u,y)=>at(36.2*s,y,u);
   b.quad('avFence',A(L,0),A(L+9.1,0),A(L+9.1,4.6),A(L,4.6),0,0,6,3);
   avBeam(b,'avPine',A(L,-.4),A(L,4.8),.064)
  }
  for(let j=0;j<8;j++){
   const L=-36.2+j*9.05,A=(u,y)=>at(u,y,54.8*s);
   b.quad('avFence',A(L,0),A(L+9.05,0),A(L+9.05,4.6),A(L,4.6),0,0,6,3);
   avBeam(b,'avPine',A(L,-.4),A(L,4.8),.064)
  }
  for(const d of [-30,30]){
   avBeam(b,'avSteel',at(37.2*s,-1,d),at(37.2*s,15,d),.12);
   box('avFlood',37*s,14.6,d,.5,1.1,2.6,1.1)
  }
 }
}
// The bowl follows the mapped outer and inner outlines, on the true axis.
// The upper rakes rest on columns and leave the pedestrian concourse open.
function meskhiArena(b,lite){
 const {x:mx,z:mz,heading,n,level:h}=meskhi,p=mountFrame(mx,mz,heading,h),at=(u,y,v)=>point(p,u,y,v);
 const rim=(i,t,y)=>{const [x,z]=stadiumRim(i,t);return [x,h+y,z]};
 const facing=i=>{
  const [x,z]=stadiumRim(i-.5,1),[X,Z]=stadiumRim(i+.5,1);
  return atan2(Z-z,x-X)
 };
 const block=(x,z,a=0)=>{const [X,,Z]=at(x,0,z);return avenuePart(b,X,Z,heading+a,h-vakeY(X,Z))};
 turf(b,p,lite);
 for(let k=0;k<n;k++){
  // Paved service ring and the shadow under the cantilever.
  const G=(k,t,u)=>{const [x,,z]=rim(k,t,0);return [x,vakeY(x,z)+u,z]};
  for(const [inner,outer,m,L,y] of [[.78,1,'paving',.43,.141],[1,1.113,'paving',.86,.141],[1.113,1.29,'tarmac',1,.128],[1.29,1.35,'avPavement',.97,.12]]){
   b.quad(m,G(k,inner,y),G(k+1,inner,y),G(k+1,outer,y),G(k,outer,y),0,0,1.4,1,L)
  }
  const span=(m,t,y,T,Y,u=1,v=1,tint=1)=>b.quad(m,rim(k,t,y),rim(k+1,t,y),rim(k+1,T,Y),rim(k,T,Y),0,0,u,v,tint);
  const aisle=k%3===1;
  const G0=i=>{const [x,z]=stadiumRim(i,0);return [mix(mx,x,.42),h-.09,mix(mz,z,.42)]};
  b.quad('grass',G0(k),G0(k+1),rim(k+1,.02,-.09),rim(k,.02,-.09),0,0,1.2,5,.86);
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
   const q=avenuePart(b,A[0],A[2],facing(k+.5),h-vakeY(A[0],A[2]));
   q.box('avInk',0,7.69,0,3.13,3.55,4.1);
   q.box('avCream',0,11.24,0,3.72,.41,4.38)
  }
  const [x,,z]=rim(k,.996,0),o=avenuePart(b,x,z,facing(k),h-vakeY(x,z));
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
  // Ribbed red-brown vault: steep at the back, falling gently to the pitch.
  const row=(t,z,o=0)=>at(-78+28*t,20.4+6.1*sin(PI*(.07+.74*t))+o,z);
  const n=lite?5:9;
  for(let i=0;i<n;i++)for(const [mat,o,L] of [['avRib',0,1.05],['avCream',-.16,.62]])b.quad(mat,row(i/n,d,o),row(i/n,d+2,o),row((i+1)/n,d+2,o),row((i+1)/n,d,o),0,0,1,1,L);
  if(d%4===0||d===20)for(let i=0;i<n;i++){const z=d===20&&d%4?22:d;avBeam(b,'avRed',row(i/n,z,-.3),row((i+1)/n,z,-.3),.1);if(!lite){avBeam(b,'avRed',row(i/n,z,-1.5),row((i+1)/n,z,-1.5),.07);avBeam(b,'avRed',row(i/n,z,i%2?-.3:-1.5),row((i+1)/n,z,i%2?-1.5:-.3),.05)}}
 }
 const screen=block(0,95);
 screen.box('avInk',0,18,0,15.5,7.29,.69);
 venueSign(b,screen,1,0,18.24,-.351,14.9,6.77,1);
 venueSign(b,screen,0,0,19.36,.36,15.12,4.49);
 // Four lattice masts on their mapped footings, turned to the centre spot.
 for(const [X,Z] of meskhi.masts){
  const o=avenuePart(b,X,Z,atan2(mx-X,mz-Z),h-vakeY(X,Z));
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
 trainingPitch(b,lite)
}
