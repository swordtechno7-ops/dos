
"use strict";
// Chavchavadze Avenue. All anchors are in the same local east/north metres
// as VakeMap. Keep architecture in the scene on both the GPU and CPU paths.
const boulevardNames=[
 ['ვაკის პარკი','VAKE PARK','#114737'],['კუს ტბა','TURTLE LAKE','#205e8a'],
 ['ლიბერთი','Liberty','#d62d35'],['AXIS TOWERS','აქსის თაუერსი','#1a2730'],
 ['ისბანკი','İşbank','#0c4387'],['მეამა','MEAMA COLLECT','#31291e'],
 ['RICO','რიკო კრედიტი','#125840'],['გორგია','GORGIA','#cf492a'],
 ['გამზ. ი. ჭავჭავაძე','I. Chavchavadze Ave.','#175080'],['ა. მიშველაძის ქ.','A. Mishveladze St.','#175080'],
 ['ჭავჭავაძის გამზირი','ვაკის პარკი  /  Vake Park','#141c24'],['ნ. ყიფშიძის ქუჩა','N. Kipshidze Street','#141c24'],
 ['მიწისქვეშა','SUBWAY','#195378'],['საბაგირო','კუს ტბა   •   Turtle Lake','#122d4c'],
 ['ვაკის პარკი','301     ვაკე','#191d20'],['ვაკე','V A K E','#243138']
];
function avenueSurfaces(){
 const rand=rng(410731);
 // Stratified glazing with vertical mullions, reflected sky, drawn blinds
 // and floor plates. Colour variation stays attached to the individual bays.
 for(let id=0;id<3;id++)bake('avGlass'+id,1024,512,(c,w,h)=>{
  c.scale(4/3,4/3);
  for(let j=0;j<3;j++){
   const y=128*j;
   for(let a=0;a<12;a++){
    const x=64*a;
    const src=art.facades;
    c.drawImage(src,src.width*(.504+a%4*.118),src.height*(.504+j*.104),src.width*.115,src.height*.10,x,y,64,128);
    const g=c.createLinearGradient(0,y,0,y+128);
    g.addColorStop(0,['#497598d9','#123752d8','#42647bb4'][id]);g.addColorStop(.47,['#7fabc3a6','#14456abe','#21465593'][id]);g.addColorStop(1,['#142d41dd','#143555d5','#182731b5'][id]);
    c.fillStyle=g;c.fillRect(x,y,64,128);
    c.fillStyle=rand()>.65?'#b9e4ee21':'#020d2425';c.fillRect(x,y,64,128);
    if(rand()<.31){
     const drop=rand(10,96);c.fillStyle=rand()<.28?'#c2966349':'#dae1dd38';c.fillRect(x+2,y,60,drop);
     c.fillStyle='#00000018';for(let i=0;i<drop;i+=4)c.fillRect(x+2,y+i,60,1)
    }
    c.fillStyle='#0e1724';c.fillRect(x,y,2,128);c.fillRect(x,y,64,3);
    c.fillStyle='#c6d9e97d';c.fillRect(x+2,y,1,128);c.fillRect(x,y+3,64,1.5);
    c.fillStyle='#050e18a6';c.fillRect(x,y+124,64,4)
   }
  }
 },false,true);
 bake('avStone',512,512,(c,w,h)=>{
  c.drawImage(tex.concrete.canvas,0,0);c.fillStyle='#e8d9bb90';c.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=128)for(let x=0;x<w;x+=256){
   c.fillStyle=rand()<.5?'#fff6df1f':'#8b5a2510';c.fillRect(x,y,256,128);
   c.fillStyle='#775d484f';c.fillRect(x,y,1.2,128);c.fillRect(x,y,256,1.3)
  }
 },false,true);
 bake('avPavement',512,512,(c,w,h)=>{
  c.drawImage(tex.concrete.canvas,0,0);
  for(let j=0;j<10;j++)for(let i=-1;i<7;i++){
   let x=i*w/6+j%2*w/12,y=j*h/10;
   const k=floor(rand(168,209));c.fillStyle='rgba('+k+','+(k-2)+','+(k-7)+',.83)';c.fillRect(x,y,w/6,h/10);
   c.fillStyle='#4a4a4298';c.fillRect(x,y,w/6,1.8);c.fillRect(x,y,1.8,h/10);
   c.fillStyle='#fffcf280';c.fillRect(x,y+2,w/6,1.5)
  }
  for(let j=0;j<13300;j++){c.fillStyle=rand()<.5?'#271e1a2b':'#fffee626';c.fillRect(rand(0,w),rand(0,h),rand(.6,2),rand(.6,2))}
 },false,true);
 // A dedicated sign sheet keeps lettering legible without adding DOM labels.
 bake('avSign',2048,1024,(c,w,h)=>{
  boulevardNames.forEach(([ka,en,color],i)=>{
   c.save();c.translate(i%4*512,floor(i/4)*256);
   c.fillStyle=color;c.fillRect(0,0,512,256);c.fillStyle='#fff';
   if(i===14)c.fillStyle='#ffbc59';
   c.textAlign='center';c.font='bold 75px "DejaVu Sans",sans-serif';c.fillText(ka,256,112,468);
   c.font='bold 64px "DejaVu Sans",sans-serif';c.fillText(en,256,205,465);
   if([0,1,8,9,12].includes(i)){c.strokeStyle='#fff';c.lineWidth=6;c.strokeRect(8,8,496,240)}
   c.restore()
  })
 });
 bake('avBusPaint',256,512,(c,w,h)=>{
  c.clearRect(0,0,w,h);c.save();c.translate(w/2,h/2);c.scale(1,2.73);
  c.textAlign='center';c.font='bold 107px sans-serif';c.fillStyle='#ffd548';c.fillText('BUS',0,37,232);c.restore();
  for(let i=0;i<1700;i++)c.clearRect(rand(0,w),rand(0,h),rand(1,4),rand(1,4))
 },true);
 bake('avDisplay',512,128,c=>{
  c.scale(1,8/9);
  c.fillStyle='#10181b';c.fillRect(0,0,512,144);c.font='bold 42px "DejaVu Sans",sans-serif';c.fillStyle='#ffaf45';
  c.fillText('301   ვაკე            3 წთ',18,59,470);c.fillText('345   VAKE           7 min',18,119,470);
  c.fillStyle='#101010ad';for(let x=0;x<512;x+=4)c.fillRect(x,0,1,144);
  for(let i=0;i<144;i+=4)c.fillRect(0,i,512,1)
 });
 bake('avRetail',1024,512,(c,w,h)=>{
  for(let i=0;i<4;i++){
   const x=i*256;c.drawImage(art.facades,art.facades.width*.51,0,art.facades.width*.48,art.facades.height*.467,x,0,256,512);
   c.fillStyle=i%2?'#18232ed5':'#241714c5';c.fillRect(x,0,256,512);
   for(let row=0;row<4;row++){
    c.fillStyle='#ffe1a6d2';c.fillRect(x+22,135+row*85,212,3);
    for(let k=0;k<8;k++){
     c.fillStyle=['#dab58888','#e6e2d798','#b15e347d','#8c97869e'][floor(rand(0,4))];
     c.fillRect(x+rand(25,187),rand(83,109)+row*85,rand(8,38),rand(20,31))
    }
   }
   c.fillStyle='#ffda98';c.fillRect(x+27,43,202,4);
   c.fillStyle='#76adce3d';c.fillRect(x,0,256,490);
   c.fillStyle='#1e2026';c.fillRect(x,0,7,512);c.fillRect(x,482,256,30)
  }
 },false,true);
 for(const [key,value] of Object.entries({Ink:'#18202b',Cream:'#f1ede1',Tan:'#d4b897',Limestone:'#f0d8ad',Steel:'#7b8893',Yellow:'#ffd041',Red:'#c3453d',Pine:'#215343',Blue:'#1a79b1',Aqua:'#417889',Glow:'#ffedbe',Rubber:'#18191e',Green:'#487437',Silver:'#a5abb0',Mirror:'#b9d1df'})){
  bake('av'+key,8,8,c=>{c.fillStyle=value;c.fillRect(0,0,8,8)})
 }
}
function avenueMaterials(materials,texFor){
 const T=THREE;
 for(const name of Object.keys(tex)){
  if(!name.startsWith('av'))continue;
  const map=texFor(name,true),base={map,side:T.DoubleSide,shadowSide:T.DoubleSide,vertexColors:true};
  if(name==='avLED')materials[name]=new T.MeshBasicMaterial({...base,toneMapped:false});
  else if(name==='avJet')materials[name]=new T.MeshBasicMaterial({...base,transparent:true,opacity:.81,depthWrite:false,toneMapped:false});
  else if(name==='avLake')materials[name]=new T.MeshStandardMaterial({...base,roughness:.13,metalness:.38,envMapIntensity:.9});
  else if(name==='avBronze')materials[name]=new T.MeshStandardMaterial({...base,roughness:.48,metalness:.45,envMapIntensity:.6});
  else if(tex[name].cut)materials[name]=new T.MeshLambertMaterial({...base,alphaTest:.43});
  else if(name==='avMirror')materials[name]=new T.MeshStandardMaterial({...base,roughness:.125,metalness:.94,envMapIntensity:1.45});
  else if(name.startsWith('avCurtain'))materials[name]=new T.MeshStandardMaterial({...base,metalness:.32,roughness:.24,envMapIntensity:.48,emissiveMap:map,emissive:0x646e73});
  else if(name.startsWith('avGlass')){
   const n=Number(name.slice(-1));
   materials[name]=new T.MeshStandardMaterial({...base,metalness:[.33,.35,.24][n],roughness:[.31,.24,.44][n],envMapIntensity:n===2?.23:.44,emissiveMap:map,emissive:n===2?0x273c49:0x515964,color:n===2?0x94c7db:0xffffff})
  }else if(name==='avBusPaint'||name==='avFence'||name==='avIvy')materials[name]=new T.MeshLambertMaterial({...base,alphaTest:.53});
  else{
   const lit=['avGlow','avSign','avDisplay','avRetail','avVenues','avFlood','avDrape','avLetter','avShops','avStops','avNumbers','avPlaces','avWindow','avFuel','avMarket'].includes(name);
   materials[name]=new T.MeshLambertMaterial({...base,emissiveMap:map,emissive:lit?0x999088:0x373735})
  }
 }
}
// Local u runs along the facade, d perpendicular to it and h from the base.
function avenuePart(b,x,z,a=0,h=0){
 const p=mountFrame(x,z,a,vakeY(x,z)+h);
 const at=(u,y,d=0)=>point(p,u,y,d);
 const face=(mat,l,r,y,Y,d,s=1,t=1,L=1)=>b.quad(mat,at(l,y,d),at(r,y,d),at(r,Y,d),at(l,Y,d),0,0,s,t,L);
 const box=(mat,u,y,d,w,height,depth,L=1)=>{
  const l=u-w/2,r=u+w/2,j=d-depth/2,k=d+depth/2,Y=y+height;
  face(mat,l,r,y,Y,j,1,1,L);face(mat,r,l,y,Y,k,1,1,L);
  for(const q of [l,r])b.quad(mat,at(q,y,j),at(q,y,k),at(q,Y,k),at(q,Y,j),0,0,1,1,L*.89);
  b.quad(mat,at(l,Y,j),at(r,Y,j),at(r,Y,k),at(l,Y,k),0,0,1,1,L)
 };
 const label=(i,u,y,d,width,height,flip=1)=>{
  const U=(i%4)/4,V=.75-floor(i/4)*.25,w=flip*width/2;
  b.quad('avSign',at(u-w,y,d),at(u+w,y,d),at(u+w,y+height,d),at(u-w,y+height,d),U+.001,V+.001,U+.249,V+.249,1.12)
 };
 return {p,at,face,box,label}
}
function avBeam(b,mat,A,B,r,L=1){
 const x=B[0]-A[0],y=B[1]-A[1],z=B[2]-A[2];
 const d=hypot(x,z)||1,s=hypot(x,y,z)||1;
 const a=x||z?[-z*r/d,0,x*r/d]:[r,0,0],f=x||z?[x*y*r/d/s,-d*r/s,z*y*r/d/s]:[0,0,r];
 const P=(i,j)=>[A[0]+x*i+a[0]*cos(j)+f[0]*sin(j),A[1]+y*i+a[1]*cos(j)+f[1]*sin(j),A[2]+z*i+a[2]*cos(j)+f[2]*sin(j)];
 for(let j=0;j<4;j++)b.quad(mat,P(0,j*PI/2),P(1,j*PI/2),P(1,(j+1)*PI/2),P(0,(j+1)*PI/2),0,0,1,1,L)
}

// Long residential slabs across from the park. Vary the depth of each bay,
// balcony partitions, window infill, railings, open blinds and AC units.
function longTerrace(b,lite){
 const id=35282829,levels=buildingPlans.get(id)[0]-1,h=38.8;
 const edge=facadeLine(b,[-547.7,238.3],[-430.7,212.2]),w=edge.w;
 const [x,,z]=edge.at(0,0,8);
 const {box,at,face}=avenuePart(b,x,z,edge.a),rand=rng(611),round=true;
 const l=-w/2,r=w/2,n=round?12:7,span=w/n,floorH=(h-3)/levels;
 planShell(b,id,vakeY(x,z),-1.38,h,'avFlats',3);
 face('avRetail',l,r,0,3.45,-8.11,w/15,1);
 for(let j=0;j<levels;j++){
  const y=3+j*floorH;
  face('avFlats',l,r,y,y+floorH,-8.14,w/13,.25,.83);
  box(round?'avStone':'avTan',0,y,-8.56,w,.31,1.8);
  for(let k=0;k<n;k++){
   const u=l+span*k,t=rand();
   if(t<.26)face('avGlass0',u+.05,u+span-.05,y+.24,y+floorH,-9.34,span/12,1/3,rand(.64,1.24));
   else if(t<.42)face('avStone',u+.1,u+span-.1,y,y+1.1,-9.48,2,.45,rand(.66,.92));
   if(!lite&&t>.59){
    box('avCream',u+1.39,y+2,-8.29,.92,.61,.48,.85);
    face('avSteel',u+1.01,u+1.46,y+2.08,y+2.53,-8.54)
   }
   if(t>.76)box('avGreen',u+span*.41,y+.89,-9.25,span*.44,.53,.59,rand(.56,1.05))
  }
  face(round?'avStone':'avSteel',l,r,y+1.03,y+1.17,-9.51,w/4,.12);
  if(!lite)for(let k=l;k<r;k+=1.48)face('avInk',k,k+.063,y+.29,y+1.09,-9.5)
 }
 for(let i=0;i<=n;i++)box(round?'avStone':'avCream',l+i*span,.03,-8.83,.267,h+.32,1.58);
 box('avStone',0,h,-8.71,w+.45,round?2.6:.72,2,.96);
 if(round)for(let i=0;i<3*n;i++){
  const u=l+(i+.5)*span/3,v=h+1.27;
  for(let k=0;k<10;k++){
   const P=j=>at(u+.69*cos(j*TAU/10),v+.69*sin(j*TAU/10),-9.75);
   b.quad('avInk',P(k),P(k+1),at(u,v,-9.75),at(u,v,-9.75),0,0,1,1,.65)
  }
 }
 box('avCream',0,h+(round?2.5:.61),-8.35,w+.9,.22,3.2)
}
function avenueBuildings(b,block,lite){
 const x=Math.round(block[1]),z=Math.round(block[2]),key=x+'/'+z;
 switch(key){
  case '-549/179':return true; // Cableway terminus
  case '-353/136':
   storefront(b,avenuePart(b,-358.45,137.58,.235),8,0,.33,10.39,5,lite,-1,true);return false;
  case '-330/131':
   storefront(b,avenuePart(b,-319.36,128.87,.217),9,0,.18,13.75,3,lite,-1,true);return false;
 }
 return false
}

// Park gates, promenade, balustrades and tree-lined approach.
function parkArch(b,x,z,a,lite){neoPortal(b,x,z,a,lite)}
function parkGate(b,lite){
 // Paired side portals frame the open descending stairs.
 for(const sign of [-1,1]){
  parkArch(b,-705+sign*32.1,184.15,-sign*.32,lite);
  const x=-705+sign*16.22;
  const {box}=avenuePart(b,x,180.6);
  box('avStone',0,-.99,0,18.4,1.32,.68);
  box('avCream',0,1.11,0,18.6,.24,.78);
  for(let k=-9;k<9.1;k+=3)box('avCream',k,-.06,0,.72,1.54,.72);
  if(!lite)for(let k=-8.7;k<8.9;k+=.33)box('avStone',k,.27,0,.131,.89,.25);
  const [X,Z]=[-705+sign*8,181.4],o=avenuePart(b,X,Z);
  o.box('avCream',0,-.5,0,1.78,2.61,1.78);
  o.box('avStone',0,2.1,0,2.1,.24,2.1);
  for(let k=0;k<4;k++){
   const x=-705+sign*(11.5+k*4.7);
   const q=avenuePart(b,x,183.8);
   q.box('wood',0,.46,0,2.41,.1,.52);
   q.box('wood',0,.69,-.31,2.41,.4,.08);
   for(const s of [-1,1])q.box('avInk',s*.85,.05,0,.085,.48,.55)
  }
 }
 const p=(u,d,y=0)=>{const z=195.35-d,x=-705+u-.016*d;return [x,vakeY(x,z)+y,z]};
 for(let i=0;i<27;i++){
  const d=i*12,w=i<3?42:i<5?14:9;
  b.quad(i<3?'avPavement':'avStone',p(-w,d,.097),p(w,d,.097),p(w,d+12,.097),p(-w,d+12,.097),0,0,w*.42,2.5);
  if(i<3)continue;
  for(let side of [-1,1]){
   const [x,y,z]=p(side*(w+2),d);
   cityTree(b,x,z,15+4*sin(i),i,lite);
   if(i%2===0&&i<14){
    const [a,,c]=p(side*(w-.89),d),q=avenuePart(b,a,c);
    q.box('avInk',0,0,0,.17,4.35,.17);
    q.box('avGlow',0,4.34,0,.44,.54,.44)
   }
  }
 }
 for(let i=0;i<28;i++){
  const x=-664+i*3.94,z=188.08-.055*(x+664);
  const q=avenuePart(b,x,z,.055);
  q.box('avStone',0,-.54,0,4.02,1.35,.54);
  q.box('avCream',0,.78,0,4.08,.14,.69);
  if(i%2===0)q.box('avStone',0,-.1,0,.65,1.18,.66);
  if(i%2===0)b.tree(q.p,0,-.38,8.4+sin(i)*2.1,i%3,i*.4,rng(i+451),lite)
 }
}
// The small cream lower terminal and the blue cable cabin are visible
// before the intersection. The cable uses the mapped three survey points.
function cableStation(b,lite){
 const id=92024808,P=planLoop(id),x=(P[0][0]+P[6][0])/2,z=(P[0][1]+P[6][1])/2;
 const {box,label,at}=avenuePart(b,x,z,atan2(P[0][1]-P[2][1],P[2][0]-P[0][0]));
 const y=at(0,0)[1];
 planShell(b,id,y,-.84,.63,'avStone',.25,'avStone');
 planShell(b,id,y,8.9,11.42,'avLimestone',.49,'avCream');
 wallStrips(b,P,y+11,.53,'avCream',.23);
 box('avGlass2',0,.63,-9.52,5.44,8.37,.16);
 for(let s of [-1,1]){
  box('avLimestone',4.75*s,.31,0,4,9.31,19.5);
  box('avGlass2',4.8*s,2.35,9.77,.68,4.01,.17);
  box('avLimestone',s*7,.48,0,.31,9.27,19.83);
  if(!lite)for(let m=0;m<4;m++){
   box('avStone',s*4.78,.11+m*.133,10.69-m*.28,4.67,.17,1.67);
   avBeam(b,'avInk',at(2.65*s,1.35,-6),at(2.65*s,1.35,9),.06)
  }
 }
 label(13,0,9.16,11.95,7.6,1.86,-1);
 const tram=avenuePart(b,-548.6,150,.135,6.89);
 tram.box('avBlue',0,0,0,2.58,1.18,3.24);
 tram.box('avGlass0',0,1.18,0,2.57,1.18,3.24);
 tram.box('avCream',0,2.36,0,2.68,.24,3.49);
 tram.box('avInk',0,2.55,0,.2,1.76,.23)
}

// Mapped street edges supply lane orientation and junction bounds. Do not
// generate a second through lane on the inner bus track or paint it red.
function avenueRoad(b,e,streets,lite){
 const w=e.w,L=e.length;
 const P=(u,d,y)=>{const [x,z]=streetPoint(e,d,u);return [x,vakeY(x,z)+y,z]};
 const strip=(m,u,v,s,t,y,rep=4,L=1,U=0,V=1)=>b.quad(m,P(u,s,y),P(v,s,y),P(v,t,y),P(u,t,y),U,s/rep,V,t/rep,L);
 const N=Math.ceil(L/(lite?7:3.65));
 const east=e.b>.5,west=e.b<-.5,bus=e.avenue===2;
 const other=(x,z,p)=>streets.near(x,z).some(q=>q!==e&&q.i!==e.i&&roadDistance(q,x,z)<q.w+p);
 const park=east&&e.x< -505;
 for(let k=0;k<N;k++){
  const s=k*L/N,t=(k+1)*L/N,i=(s+t)*.5,m=k===0?s-.55:s,n=k+1===N?t+.55:t;
  const [x,z]=streetPoint(e,i);
  const center=bus?-w+3.56:0;
  strip('road',-w,center,m,n,.008,20,1.17,.07,.48);
  strip('road',center,w,m,n,.008,20,1.14,.54,.932);
  const junction=(x> -523&&x< -474)||(x> -395&&x< -351);
  if(!junction){
   if(bus){
    strip('avYellow',center-.15,center-.048,s,t,.037,2,.86);
    strip('avYellow',center+.046,center+.15,s,t,.037,2,.86);
    if(w>5.03&&((floor(abs(x)/3)%2)===0))strip('stripe',1.64,1.76,s,t,.04)
   }else{
    const along=e.x/e.b||0;
    for(let j=floor((along+s)/7)*7-along;j<t;j+=7)if(j+3>s)strip('stripe',-.065,.065,max(j,s),min(j+3,t),.035)
   }
  }
  if(junction&&bus){
   strip('avYellow',center-.076,center+.076,s,t,.042);
   if(!lite){
    for(let c=s;c<t-1;c+=2.7){
     const r=min(t,c+1.61);
     strip('avYellow',center-.077,center+.07,c,r,.046)
    }
   }
  }
  for(const side of [-1,1]){
   const u=side*w,[X,Z]=streetPoint(e,i,u+side*.33);
   if(other(X,Z,.41)||side<0&&(junction||park||x< -516))continue;
   if(side>0){
    const width=east?(x< -605?7.05:x< -518?6.4:5.36):7.33;
    strip('avPavement',u,u+width,m,n,.113,4.2,.98,0,width/4.3);
    if(!junction)strip('stripe',u-.37,u-.24,s,t,.039,1,.85)
   }
   const outer=side>0?u+.27:u-.26;
   b.quad('cityCurb',P(u,s,-.22),P(u,t,-.22),P(u,t,.13),P(u,s,.13),0,0,(t-s)*.73,1,.93);
   strip('cityCurb',u,outer,m,n,.145,1.61)
  }
 }
}
// Longitudinal survey stations for the separate bus carriageway, central
// islands and furniture. Coordinates vary across the bends and junctions.
const avSouth=[[-815.3,193.9],[-747.3,201],[-713.4,201.7],[-684.8,201.7],[-676.3,201.5],[-643.5,201.1],[-608.1,200],[-588,198.9],[-568,196.1],[-515.7,186.1],[-502.9,183.6],[-473.6,177.6],[-382.6,157.2],[-351.1,150.5],[-326.9,144.4],[-276.1,133.4],[-235.3,125.1],[-156,108]];
const avNorth=[[-762,210],[-685,210.6],[-575.3,211],[-545.6,204.5],[-512.5,197.9],[-493.9,194],[-471.2,189.4],[-392.5,171.4],[-362.2,163.9],[-327.6,156.1],[-317.5,153.8],[-273.9,144],[-233,134],[-156,117]];
function avenueZ(x,points=avSouth){
 for(let i=1;i<points.length;i++){
  const [x0,z0]=points[i-1],[x1,z1]=points[i];
  if(x<=x1)return mix(z0,z1,(x-x0)/(x1-x0))
 }
 return points.at(-1)[1]
}
function avenueIsland(b,from,to,lower,upper,type,curbs=true,tint=1){
 const n=Math.ceil((to-from)/4);
 const pt=(x,f,y)=>{const z=f(x);return [x,vakeY(x,z)+y,z]};
 const height=type==='road'?.018:.119;
 for(let i=0;i<n;i++){
  const a=mix(from,to,i/n),d=mix(from,to,(i+1)/n),rep=type==='road'?18:4.2;
  b.quad(type,pt(a,lower,height),pt(a,upper,height),pt(d,upper,height),pt(d,lower,height),.04,a/rep,type==='road'?.96:max(.2,(upper(a)-lower(a))/4),d/rep,tint);
  if(!curbs)continue;
  for(const f of [lower,upper]){
   b.quad('cityCurb',pt(a,f,-.07),pt(d,f,-.07),pt(d,f,.146),pt(a,f,.146),0,0,(d-a)*.71,1);
   const inner=x=>f(x)+(f===lower?.17:-.17);
   b.quad('avStone',pt(a,f,.15),pt(d,f,.15),pt(d,inner,.15),pt(a,inner,.15))
  }
 }
}
function avenueCross(b,x,z,w,a,width=3.9){
 const p=mountFrame(x,z,a,vakeY(x,z));
 const at=(u,d,y)=>{const [X,,Z]=point(p,u,0,d);return [X,vakeY(X,Z)+y,Z]};
 const lane=(m,l,r,d,D,y,br=1)=>b.quad(m,at(l,d,y),at(r,d,y),at(r,D,y),at(l,D,y),0,0,(r-l)/5,.2,br);
 const q=width/2;
 lane('avRed',-w,w,-q,q,.056,.88);
 for(let u=-w+.15;u<w-.4;u+=.95)lane('stripe',u,u+.48,-q+.16,q-.16,.073,1.12);
 lane('stripe',-w,w,-q-1.47,-q-1.18,.058,.95)
}
function avLight(b,x,z,a,signal,lite){
 const {at,box}=avenuePart(b,x,z,a);
 box('avInk',0,-.18,0,.18,signal?6.61:6.04,.18);
 if(signal){
  box('avInk',-4,6.05,0,8.1,.106,.113);
  if(x===-688)box('avInk',-4,6.24,0,8.1,.067,.098);
  box('avInk',-3.61,6.4,0,7.31,.097,.1);
  if(!lite){
   for(let k=0;k<6;k++)box('avInk',-k*1.38,6.05,0,.09,.42,.089);
   for(let k=0;k<4;k++)box('avCream',0,.55+k*.58,0,.205,.27,.205)
  }
  for(const u of [-2.4,-7.38,0]){
   const y=u===0?2.64:4.77;
   box('avInk',u,y,0,.52,1.42,.32);
   b.quad('citySignal',at(u-.203,y+.04,-.17),at(u+.203,y+.04,-.17),at(u+.203,y+1.38,-.17),at(u-.203,y+1.38,-.17));
   if(!lite)for(let k=0;k<3;k++)box('avInk',u,y+.45+k*.438,-.22,.4,.044,.31)
  }
 }else{
  const arm=t=>at(-2.76*t*t,5.86+5.81*t,0);
  for(let j=0;j<5;j++)avBeam(b,'avInk',arm(j/5),arm((j+1)/5),.122-.009*j);
  box('avInk',-3.22,11.56,0,1.17,.144,.49);
  box('avGlow',-3.29,11.51,0,.9,.053,.41);
  const q=at(-3.29,0,0);lampPool(b,q[0],q[2],11.4,lite,11.5)
 }
}
function avShelter(b,x,z,a,n,park,lite){
 const {at,box,label}=avenuePart(b,x,z,a,.12);
 const w=3.66*n,half=w*.5;
 box('avInk',0,2.83,0,w+.26,.17,1.86);
 for(let i=0;i<=n;i++)box('avInk',-half+i*3.66,0,.44,.11,2.88,.13);
 for(let i=0;i<n;i++){
  const u=-half+(i+.5)*3.66;
  box('avSteel',u,.46,.2,3.43,.13,.52);
  if(i%3===(park&&n===4?1:0)){
   box('avInk',u,1.37,.53,3.54,.856,.116);
   label(park?10:11,u,1.4,.46,3.51,.79);
   label(park?10:11,u,1.4,.601,3.51,.79,-1)
  }else{
   for(let h of [.73,1.28,2.57])box('avSteel',u,h,.45,3.67,.041,.056);
   if(!lite)for(let s of [-1,1])box('avInk',u+s,0,.24,.11,.51,.12)
  }
  if(!lite)box('avGlow',u,2.799,0,1.97,.045,.1)
 }
 const X=half-1.24;
 box('avInk',X,2.05,-.59,1.82,.62,.142);
 b.quad('avDisplay',at(X-.84,2.11,-.666),at(X+.84,2.11,-.666),at(X+.84,2.61,-.666),at(X-.84,2.61,-.666));
 box('avYellow',0,.038,-.884,w,.028,.16)
}
function avenueStreetFurniture(b,i,lite){
 const minX=112*i,maxX=minX+112;
 const owns=x=>x>=minX&&x<maxX;
 const north=x=>avenueZ(x,avNorth),south=x=>avenueZ(x);
 const angle=(x,f)=>atan2(f(x-2)-f(x+2),4);
 if(i===-7){
  parkGate(b,lite);
  for(let x=-758.4;x< -575.3;x+=3.72){
   const X=min(-575.3,x+3.72);
   const p=(t,u)=>[t,vakeY(t,north(t)+u)+.024,north(t)+u];
   b.quad('road',p(x,-3.44),p(x,3.59),p(X,3.59),p(X,-3.44),.07,x/18,.48,X/18,1.07)
  }
  avenueIsland(b,-682.4,-642.7,x=>south(x)+4.17,x=>north(x)-3.49,'avPavement');
  avShelter(b,-668.6,205.97,.014,6,true,lite);
  parkPromenade(b,lite);
  parkBus(b,-676.19,241.36,lite,true);
  parkBus(b,-664.23,236.41,lite,true);
  for(const [id,x,z,a,sit] of [[0,-681.5,206.24,.16,0],[2,-673.6,206.13,-.3,1],[5,-664.5,205.94,.49,1],[3,-661,205.81,-1.14,0],[1,-659.82,205.89,1,0],[4,-686.01,184.01,.54,1],[0,-684.67,184,-.71,1],[3,-699.61,189.44,-.13,0],[1,-699.97,191.1,2.89,0],[5,-670.8,188.63,1.32,0],[2,-714.6,186.1,-1.83,0]])avenuePassenger(b,x,z,a,id,sit,lite);
  for(let xx=-754;xx< -576;xx+=6){
   const z=north(xx),X=xx+5.997;
   b.quad('avYellow',[xx,vakeY(xx,z)+.04,z],[X,vakeY(X,z)+.04,z],[X,vakeY(X,z)+.04,z+.165],[xx,vakeY(xx,z)+.04,z+.165],0,0,1,1,.59)
  }
  musicPlaza(b,lite);
 }
 if(i===-5)cableStation(b,lite);
 for(const [id,x,z,a] of [[3,-538,179.5,.1],[4,-539,179.7,2.1],[2,-468.1,162.68,2.7],[0,-442,157.2,-.8],[4,-313,147.31,-.82],[2,-311.97,147.3,1.71],[0,-295,143.2,.1],[2,-273.1,159.44,1.3]])if(owns(x))avenuePassenger(b,x,z,a,id,0,lite);
 for(const [start,end] of [[-550,-521],[-474,-429]]){
  if(!owns((start+end)*.5))continue;
  avenueIsland(b,start,end,x=>north(x)+5.27,x=>north(x)+11.63,'paddock',false);
  for(let x=start+.81;x<end-1;x+=3.3){
   const z=north(x)+8.53,p=mountFrame(x,z,-.201,vakeY(x,z));
   b.quad('stripe',point(p,0,.171,-2.48),point(p,.106,.171,-2.48),point(p,.106,.171,2.58),point(p,0,.171,2.58))
  }
 }
 for(const [a,d,mat] of [[-564,-523,'avPavement'],[-468,-399,'grass'],[-349,-323,'grass'],[-316,-278,'avPavement'],[-269,-238,'grass']]){
  if(!owns((a+d)*.5))continue;
  const lower=x=>south(x)+4.21,upper=x=>north(x)-(x< -392?5.11:4.18);
  avenueIsland(b,a,d,lower,upper,mat);
  if(mat==='grass'){
   for(let x=a+2;x<d-2;x+=2.72){
    const z=mix(lower(x),upper(x),.5);
    if(upper(x)-lower(x)<.86)continue;
    const q=avenuePart(b,x,z,.222);
    q.box('avGreen',0,.14,0,2.72,.58+.12*sin(x),.69,.72+.16*cos(x));
    if(x< -400&&floor(x)%4===0)cityTree(b,x,z,6.25+sin(x),abs(floor(x)),lite)
   }
  }else if(a===-316)avShelter(b,-296.6,143.58,.219,6,false,lite)
 }
 for(let x of [-684.8,-488.9,-473.6,-319.8,-276.1])if(owns(x)){
  avenueCross(b,x,south(x),4.08,PI/2+angle(x,south),x< -600?5.41:3.92);
  if(x> -500)avenueCross(b,x+2.45,north(x+2.45),x< -392?5.02:4.04,-PI/2+angle(x,north))
  else avenueCross(b,x+1,north(x+1),3.48,-PI/2,5.41)
 }
 for(let x of [-740,-626,-593,-550,-451,-409,-343,-289,-249])if(owns(x)){
  const z=x< -510?north(x)-1.7:south(x)+2.4;
  const p=mountFrame(x,z,angle(x,x< -510?north:south)-PI*.5,vakeY(x,z));
  b.quad('avBusPaint',point(p,-1.25,.061,-2.07),point(p,1.25,.061,-2.07),point(p,1.25,.061,2.07),point(p,-1.25,.061,2.07))
 }
 for(const x of [-688,-658,-618,-583,-562,-515,-454,-432,-403,-384,-344,-311,-265,-239]){
  if(!owns(x))continue;
  const light=x===-688||x===-515||x===-384||x===-311;
  const z=south(x)-4.86;
  avLight(b,x,z,PI/2+angle(x,south),light,lite);
  if(x> -566)avLight(b,x+2,north(x+2)+(x< -392?6.15:5.04),-PI/2+angle(x,north),light,lite)
 }
 // Paired rows of plane trees on the actual outside edges of the sidewalk.
 for(let side of [-1,1])for(let x=-739+(side+1)*3;x< -229;x+=12.7){
  if(!owns(x)||x> -463&&x< -455&&side===-1||x< -656&&side===-1||x< -574&&side===1||x> -561&&x< -528&&side===-1||x> -520&&x< -474||x> -398&&x< -352||x> -315&&x< -263&&side===1)continue;
  const z=side===1?north(x)+(x< -391?x> -555&&x< -424?14.53:10.73:7.32):south(x)-7.19;
  const p=avenuePart(b,x,z,.212);
  p.box('avStone',0,-.08,0,2.12,.28,2.1);
  p.box('grass',0,.205,0,1.91,.038,1.91);
  cityTree(b,x,z,12.42+2.77*sin(x*1.25),floor(abs(x)),lite)
 }
 if(!lite)for(let x=-733;x< -518;x+=2.81){
  if(!owns(x)||x> -699&&x< -679)continue;
  const z=south(x)-4.85;
  const q=avenuePart(b,x,z);
  q.box('avInk',0,.1,0,.104,.87,.104);q.box('avCream',0,.81,0,.111,.071,.111)
 }
 for(let x of [-651,-566,-517,-431,-341,-259])if(owns(x)){
  const Z=south(x)-5.61,{box,label}=avenuePart(b,x,Z,PI/2+.215);
  box('avInk',0,.11,0,.097,3.6,.097);
  label(x===-517?9:x===-566?1:8,0,2.72,-.059,2.93,.94)
 }
}

// The westbound bus is standing at the park platform. Its glass, door
// joints and wheel wells all share the street's material set.
function parkBus(b,x,z,lite,wrap=false){
 const {box,label,at}=avenuePart(b,x,z,wrap?-1.178:-PI/2-.004,wrap?.15:.02);
 if(wrap)for(const d of [-3.85,0,3.85]){
  const p=(D,H)=>at(-1.346,H,d+D);
  b.quad('avBusWrap',p(-1.91,.75),p(1.91,.75),p(1.91,2.86),p(-1.91,2.86));
 }
 box('avInk',0,.11,0,2.43,.48,11.51);
 box('avBlue',0,.29,0,2.5,.91,11.89);
 box('avGlass1',0,1.19,0,2.49,1.56,11.83,.52);
 box('avBlue',0,2.75,0,2.49,.26,11.82);
 box('avSteel',0,3,1.6,2.12,.29,6.61);
 box('avSilver',0,3.26,1.6,2.17,.08,6.67);
 box('avInk',0,.39,-5.966,2.41,.152,.11);
 label(14,0,2.22,-5.935,1.71,.475);
 label(14,0,2.23,5.936,2.29,.483,-1);
 box('avInk',0,.942,5.928,2.39,.261,.1);
 for(const s of [-1,1]){
  box('avBlue',1.24*s,2.65,0,.059,.21,11.84);
  box('avInk',1.253*s,1.108,0,.036,.117,11.81);
  box('avCream',1.259*s,.892,0,.031,.085,11.77);
  for(let d=-5.75;d<5.86;d+=1.505){
   box('avInk',1.25*s,1.18,d,.054,1.52,.089);
   if(!lite)box('avSteel',1.255*s,2.22,d+.731,.025,.031,1.45)
  }
  for(const d of s===1?[-4.76,.71,4.9]:[]){
   box('avInk',1.259,.25,d,.09,2.49,1.41);
   for(let u of [-.336,.336])box('avGlass2',1.304,.411,d+u,.028,2.03,.579)
  }
  box('avGlow',s*.93,.66,5.965,.42,.15,.049);
  box('avRed',s*1.053,.637,-5.961,.219,.469,.061,1.32);
  box('avYellow',s*1.055,.89,-5.964,.222,.091,.065);
  box('avInk',s*1.385,2.49,5.62,.369,.058,.094);
  box('avRubber',s*1.55,2.03,5.62,.171,.49,.19);
  box('avSilver',s*1.55,2.07,5.516,.134,.411,.027);
  for(const d of [-3.21,3.25]){
   const wheel=(a,r,u)=>at(u*s,.491+sin(a)*r,d+cos(a)*r);
   for(let k=0;k<12;k++){
    const a=k*PI/6,A=a+PI/6;
    for(const [m,r,u,R,U] of [['avRubber',.514,1.276,.311,1.321],['avSteel',.311,1.321,.091,1.31],['avInk',.091,1.31,0,1.335]]){
     b.quad(m,wheel(a,r,u),wheel(A,r,u),wheel(A,R,U),wheel(a,R,U),0,0,1,1,.89+.13*sin(a))
    }
   }
  }
 }
 box('avCream',0,.728,-5.979,.664,.166,.035);
 for(let h=1.31;h<1.97;h+=.107)box('avInk',0,h,-5.929,2.33,.081,.059)
}
// The 19-storey residence at number 74b has an arched crown. Its lower
// floors extend farther along Mishveladze than the upper residential shaft.
function archedResidence(b,lite){
 const o=avenuePart(b,-526.4,151,-1.24),{box,at}=o;
 planShell(b,-17268142,o.at(0,0)[1],-1.22,4.97,'avStone');
 avenuePart(b,-526.4,151,-.108).box('avRetail',0,-.77,19.35,12.1,4.43,.42);
 box('avTan',0,2,0,17.4,53.9,24.8);
 box('avLimestone',0,3.67,11.8,14.9,55,4.92);
 box('avGlass2',0,5.1,14.31,4.63,52.7,.26);
 box('avLimestone',0,3.99,-11,16.23,54.76,2.9);
 for(let s of [-1,1]){
  box('avLimestone',8.51*s,4,-.49,1.31,53.45,18.1);
  box('avCream',s*7.41,3,11.79,.49,54.43,5.81);
  box('avStone',s*2.79,5.05,14.14,.61,54,.95);
  for(const d of [-10.4,-4.8,.27,5.04,10.23])box('avStone',s*9.18,4.28,d,.42,52.7,.39);
  for(let i=0;i<16;i++){
   const y=4.78+i*3.22;
   box('avGlass0',s*5.01,y+.63,14.33,2.42,2.041,.15,.77);
   box('avLimestone',s*5.01,y,14.74,3.81,.33,1.08);
   if(!lite)box('avSteel',s*5.01,y+1.04,15.23,3.65,.066,.091);
   for(const d of [-7.8,-2.64,2.37,7.63]){
    box('avGlass2',s*9.16,y+.66,d,.112,1.97,2.82,.87);
    if(d>3||d< -5){
     box('avStone',s*9.29,y,d,1.94,.331,4.21);
     box('avSteel',s*10.22,y+1.11,d,.07,.079,4.23);
     if(!lite)for(const t of [-1.98,-.74,.74,1.98])box('avInk',s*10.25,y+.27,d+t,.031,.86,.038)
    }
   }
  }
 }
 for(let i=0;i<16;i++)box('avStone',0,4.99+i*3.22,14.55,4.81,.32,.29);
 box('avLimestone',0,55.17,.31,15.03,4.05,22.19);
 o.face('avCrown',5.78,-5.78,64.81,67.98,14.72);
 for(let k=0;k<20;k++){
  const arch=(j,r,d)=>at(r*cos(j*PI/20),58.44+r*sin(j*PI/20),d);
  for(const [m,r,R,d] of [['avGlass2',0,3.05,14.23],['avLimestone',3.04,6.72,14.36],['avCream',6.69,7.39,14.62]]){
   b.quad(m,arch(k,r,d),arch(k+1,r,d),arch(k+1,R,d),arch(k,R,d))
  }
  b.quad('avStone',arch(k,7.39,-11.34),arch(k+1,7.39,-11.34),arch(k+1,7.39,14.62),arch(k,7.39,14.62));
  b.quad('avTan',arch(k,7.39,-11.34),arch(k+1,7.39,-11.34),at(0,58.44,-11.34),at(0,58.44,-11.34));
  if(k%2===0){
   avBeam(b,'avCream',arch(k,2.85,14.71),arch(k,6.75,14.71),.12);
   avBeam(b,'avCream',arch(k,7.44,-11.34),arch(k,7.44,14.51),.096)
  }
 }
}

// Small groups waiting at the stop and on the park benches. Cylindrical
// sections give knees, shoulders and forearms distinct poses at street level.
function avenuePassenger(b,x,z,a,id,seated,lite){
 const {at,box}=avenuePart(b,x,z,a,.135);
 const top=['avPine','avRed','avCream','avAqua','avInk','avYellow'][id],leg=id%3?'avInk':'avSteel';
 const scale=[1,.948,.976,1.056,1.02,.986][id],h=(seated?.42:.89)*scale;
 const sides=lite?4:6;
 const ring=(u,y,v,w,d)=>k=>at(u+w*cos(k*TAU/sides),y,v+d*sin(k*TAU/sides));
 const joint=(mat,A,B,shade=1)=>{
  for(let j=0;j<sides;j++)b.quad(mat,A(j),A(j+1),B(j+1),B(j),0,0,1,1,shade)
 };
 const hip=ring(0,h-.061,0,.178,.128),shoulders=ring(0,h+.504,.041,.223,.137);
 joint(top,hip,shoulders);
 joint(top,shoulders,ring(0,h+.594,.049,.08,.066));
 const chin=ring(0,h+.617,.109,.077,.081),brow=ring(0,h+.79,.094,.103,.131);
 joint('avTan',ring(0,h+.55,.065,.06,.067),chin,.93);
 joint('avTan',chin,brow,.94);
 joint(id===2?'avSteel':'avRubber',brow,ring(0,h+.861,.067,.015,.028));
 if(id%2===1)box('avInk',0,h+.46,-.036,.19,.34,.113);
 if(!lite&&id%3===0)box('avRubber',.062,h+.351,.336,.088,.144,.031);
 for(const s of [-1,1]){
  const u=.098*s,d=seated?.382:s*.039;
  const knee=ring(u,h*(seated?.96:.52),d,.079,.089),foot=ring(u*1.29,.079,d-.059,.049,.06);
  joint(leg,knee,ring(u,h+.022,0,.097,.115));joint(leg,foot,knee);
  box('avRubber',u*1.29,0,d+.017,.129,.093,.259);
  const toPhone=id%3===0,elbow=ring(.224*s,h+.227,.124,.061,.065);
  joint(top,elbow,ring(.187*s,h+.506,.039,.066,.102));
  const y=h+(toPhone?.342:seated?.128:-.01),f=toPhone?.309:seated?.361:.161,m=toPhone?.059:.174;
  joint(top,elbow,ring(m*s,y,f,.041,.048));
  box('avTan',m*s,y-.047,f+.02,.075,.108,.086)
 }
}

