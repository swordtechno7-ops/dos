
"use strict";
// Scooter bodies, measured from product photos. Side-view points are [z,y] in
// metres: z runs forward from the middle of the wheelbase, y up from the road.
const factoryArt={
 pixels(c,x,y,w,h,color,seed,fade=1){
  // Blocks break up toward one end, like the KuKirin camouflage.
  const n=Math.round(w/h*4),s=h/4,r=rng(seed);c.fillStyle=color;
  for(let i=0;i<n;i++)for(let j=0;j<4;j++){const t=i/n;if(r()>(fade>0?t:1-t)*1.250-.1)c.fillRect(x+i*s,y+j*s,s+.6,s+.6)}
 },
 word(c,text,x,y,size,color,spacing=0){c.font='italic 700 '+size+'px Racing,Arial,sans-serif';c.textBaseline='middle';c.textAlign='left';c.fillStyle=color;let q=x;for(const k of text){c.fillText(k,q,y);q+=c.measureText(k).width+spacing}return q},
 // Square stencil letters like the ones on the KuKirin stem. sx squeezes them,
 // because the stem part of the sheet is stretched along its length.
 blocky(c,text,x,y,size,color,sx=1){
  // Letters outside the stencil set use the normal type.
  if(/[^KuirnG24 ]/.test(text))return this.word(c,text,x,y+size/2,size,color);
  const G={K:[.78,[0,0,0,1],[.72,0,.26,.5,.72,1]],u:[.7,[0,.28,0,1,.6,1,.6,.28]],i:[.2,[0,.28,0,1],[0,0,0,.14]],r:[.52,[0,1,0,.28,.46,.28]],n:[.7,[0,1,0,.28,.6,.28,.6,1]],G:[.8,[.7,0,0,0,0,1,.7,1,.7,.5,.34,.5]],2:[.8,[0,0,.7,0,.7,.5,0,.5,0,1,.7,1]],4:[.8,[0,0,0,.58,.7,.58],[.6,0,.6,1]],' ':[.36]};
  c.save();c.translate(x,y);c.scale(size*sx,size);c.strokeStyle=color;c.lineWidth=.2;c.lineCap='butt';c.lineJoin='miter';let q=.1;
  for(const k of text){const [w,...lines]=G[k];for(const l of lines){c.beginPath();for(let i=0;i<l.length;i+=2)c.lineTo(q+l[i],l[i+1]);c.stroke()}q+=w+.3}
  c.restore();return x+q*size*sx
 },
 g2(c,paint=5){
  const stock=paint===5,o=stock?'#f5701c':finishes[paint][1],ink='#3b3e42';
  // Deck: a ribbed rubber mat with screws, the lion at the front, G2 at the rear.
  c.save();c.beginPath();c.rect(6,8,1012,324);c.clip();c.fillStyle='#2b2d30';c.fillRect(0,0,1024,340);
  c.strokeStyle='#494c50';c.lineWidth=3.2;for(let i=-20;i<130;i++){c.beginPath();c.moveTo(i*11,8);c.lineTo(i*11+162,170);c.lineTo(i*11,332);c.stroke()}
  c.fillStyle='#2b2d30';c.beginPath();c.ellipse(190,170,74,70,0,0,TAU);c.fill();c.fillRect(846,112,118,116);
  c.strokeStyle=o;c.lineCap='round';c.lineWidth=9;
  for(const p of [[150,120,190,96,236,116,214,150],[150,142,186,120,214,140,196,166],[146,164,176,146,196,164,178,184],[150,190,180,176,204,196,186,216],[214,150,252,150,250,190,222,190],[204,212,236,216,240,238,214,240]]){c.beginPath();c.moveTo(p[0],p[1]);c.bezierCurveTo(...p.slice(2));c.stroke()}
  c.beginPath();c.arc(228,132,6,0,TAU);c.fillStyle=o;c.fill();
  this.blocky(c,'G2',862,138,62,o);
  for(const x of [34,512,990])for(const y of [34,306]){c.fillStyle='#0c0d0e';c.beginPath();c.arc(x,y,11,0,TAU);c.fill();c.strokeStyle='#8a8f94';c.lineWidth=3;c.stroke()}
  c.restore();
  // Flanks: the badge sits at the front end and breaks up toward the rear.
  const checks=(x,y,dir)=>{const u=30;for(let i=0;i<11;i++)for(let j=0;j<2;j++)if((i+j)%2===0||i<2){const k=1-max(0,i-5)*.13;if(i>9&&j)continue;c.fillRect(x+dir*i*u-(dir<0?u:0),y+j*u+(1-k)*u*.5,u*k,u*k)}};
  if(stock)for(const [y,right] of [[350,false],[480,true]]){
   c.fillStyle=o;const x=right?846:30;c.beginPath();c.moveTo(x+(right?0:0),y+30);c.lineTo(x+148,y+30);c.lineTo(x+148,y+90);c.lineTo(x,y+90);c.fill();
   this.blocky(c,'G2',x+22,y+40,40,ink,1.15);checks(right?x:x+148,y+30,right?-1:1)
  }
  // Stem: black from the factory. On a painted scooter the paint fades into it.
  c.fillStyle='#17181a';c.fillRect(0,606,1024,200);
  if(!stock){
   const g=c.createLinearGradient(330,0,760,0),p=finishes[paint][1];g.addColorStop(0,p+'00');g.addColorStop(1,p);c.fillStyle=g;c.fillRect(0,606,1024,200);
   const a=rng(12);c.fillStyle='#ffffffb0';for(let i=0;i<150;i++){const q=a(200,860);c.fillRect(q,a(610,800),1.4,3.4)}
  }
  if(!stock)return;
  this.blocky(c,'KuKirin G2',120,648,118,o,.42);
  c.fillStyle=o;for(let i=0;i<9;i++)for(let j=0;j<3;j++)if((i*2+j*3)%4<2)c.fillRect(800+i*17,664+j*30,15,26);
  // Swing arms.
  c.fillStyle=o;for(const x of [20,540])for(let i=0;i<8;i++)for(let j=0;j<3;j++)if((i+j)%2===0||i<3)c.fillRect(x+i*36,834+j*22,36,22)
 },
 g4(c,paint=5){
  const o=paint===5?'#f5701c':finishes[paint][1];
  // Chevron mat, small G4 at the rear.
  c.fillStyle='#1b1d1f';c.fillRect(0,0,1024,340);c.strokeStyle='#34373a';c.lineWidth=17;c.lineJoin='miter';
  for(let i=0;i<11;i++){const x=70+i*76;c.beginPath();c.moveTo(x+84,34);c.lineTo(x,170);c.lineTo(x+84,306);c.stroke()}
  c.fillStyle='#1b1d1f';c.fillRect(884,118,122,104);this.blocky(c,'G4',898,142,54,o);
  // Wedges of blocks at both ends of each rail and on the arms.
  const wedge=(x,y,w,h,dir)=>{const u=h/5;c.fillStyle='#f5701c';for(let i=0;i*u<w;i++)for(let j=0;j<5;j++)if((i+j)%2===0&&i*u<w*(1-j/6))c.fillRect(dir>0?x+i*u:x-(i+1)*u,y+j*u,u+.5,u+.5)};
  for(const y of [350,480]){
   c.fillStyle='#17181a';c.fillRect(0,y,1024,34);
   wedge(26,y+44,120,62,1);wedge(998,y+44,120,62,-1);this.blocky(c,'G4',y===350?190:760,y+58,34,'#f5701c',1.3)
  }
  c.fillStyle='#17181a';c.fillRect(0,606,1024,200);this.blocky(c,'KuKirin G4',330,652,108,'#f5701c',.42);wedge(960,664,110,84,-1);
  for(const x of [20,540])wedge(x+150,842,110,72,1)
 },
 teverun(c,paint=5){
  const y1='#ffb400',ink='#17181a';
  // Black frame from the factory; other paints show on the frame and neck.
  if(paint===5){c.fillStyle='#1d1f22';c.fillRect(0,340,1024,266);c.fillRect(0,934,1024,90)}
  // Rubber mat with the outlined name, read from the left side.
  c.fillStyle='#1c1e20';c.fillRect(0,0,1024,340);c.strokeStyle='#2c2f32';c.lineWidth=6;
  for(let i=0;i<6;i++){c.beginPath();c.moveTo(20,40+i*52);c.lineTo(640,40+i*52);c.lineTo(1004,20+i*60);c.stroke()}
  c.fillStyle='#1c1e20';c.fillRect(120,104,520,132);this.word(c,'TEVERUN',146,172,104,'#e4e8ea',12);this.word(c,'TEVERUN',151,172,104,'#1c1e20',12);this.word(c,'TEVERUN',148.5,172,104,'#e4e8ea70',12);
  c.fillStyle='#1c1e20';c.fillRect(716,120,150,100);this.word(c,'60V',730,148,34,'#e4e8ea',2);this.word(c,'DUAL MOTOR',730,190,20,y1,1);
  for(const y of [350,480]){
   const right=y===480,X=x=>right?1024-x:x;
   c.fillStyle=y1;for(const [a,b] of [[0,1],[1024,-1]]){c.beginPath();c.moveTo(a,y+4);c.lineTo(a+b*92,y+4);c.lineTo(a+b*44,y+60);c.lineTo(a+b*92,y+116);c.lineTo(a,y+116);c.fill();c.fillStyle=ink;c.beginPath();c.moveTo(a,y+18);c.lineTo(a+b*40,y+18);c.lineTo(a+b*8,y+60);c.lineTo(a+b*40,y+102);c.lineTo(a,y+102);c.fill();c.fillStyle=y1}
   this.word(c,'ULTRA',right?130:700,y+42,54,'#eef1f3',3);this.word(c,'TEVERUN BLADE MINI',right?300:130,y+88,38,y1,9);
   c.fillStyle='#e0322c';c.fillRect(X(560)-13,y+22,26,20);c.fillStyle=y1;c.fillRect(X(200)-10,y+24,20,16)
  }
  c.fillStyle='#141517';c.fillRect(0,606,1024,200);this.word(c,'TEVERUN BLADE MINI',120,706,84,'#d29a2c',10);
  c.fillStyle=y1;c.fillRect(0,824,1024,108);
 },
 g3(c){c.fillStyle='#121416';c.fillRect(0,612,1024,188);this.word(c,'SEGWAY',330,706,92,'#e9edf0',10);for(const y of [350,480]){c.fillStyle='#15181a';c.fillRect(0,y+68,1024,52)}},
 xiaomi(c){this.word(c,'MI PRO 2',560,706,64,'#c9ced2',6)},
 dualtron(c){this.word(c,'DUALTRON',230,706,104,'#35b6ff',8);for(const y of [350,480])this.word(c,'THUNDER 2',330,y+60,70,'#dfe8ee',6)}
};
ScooterRig.prototype.build=function(id){
 const T=THREE,s=scooterSpecs[id],skin=this.texture(id),m={...this.mats},g=new T.Group(),steer=new T.Group();
 for(const k of ['accent','glow']){m[k]=this.mats[k].clone()}
 m.accent.color.setHex(s.accent);m.glow.emissive.setHex(s.accent);
 const owned=[m.accent,m.glow],keep=q=>(owned.push(q),q),tones={};
 const tone=(slot,base)=>{const c=partColor(id,slot);if(!c)return base;return tones[slot]??=(()=>{const q=keep(base.clone());q.color.set(c);if(slot!=='grips'){q.roughness=.34;q.metalness=.45}return q})()};
 const beam=partColor(id,'lights');if(beam)m.glow.emissive.set(beam);
 const shape=barShape(id,s,{g2:{rise:.012,sweep:.03},g3:{sweep:.045},dualtron:{rise:.02,sweep:.025},g4:{rise:.012,sweep:.035},teverun:{rise:.055,sweep:.05}}[id]),lift=shape.lift,rims=partOf(id,'wheels').style,coat=playerPaint(),
  // A repainted G2 is sprayed all over: guard, clamp, cables, bar and wheels too.
  paint=id==='g2'&&coat!==5?keep(new T.MeshStandardMaterial({color:finishes[coat][1],roughness:coat===8?.8:.42,metalness:.15})):m.black,rimMat=tone('wheels',paint===m.black?m.dark:paint);
 const B=s.base/2,R=s.r,W=s.w,{headY,headZ,rake}=s,H=(s.bar-headY)/cos(rake);
 const pivot=new T.Group(),level=new T.Group(),fork=new T.Group();
 pivot.position.set(0,headY,-headZ);pivot.rotation.x=rake;g.add(pivot);pivot.add(steer);
 // Fork parts use the same upright coordinates as the deck but turn with the bar.
 steer.add(level);level.rotation.x=-rake;level.add(fork);fork.position.set(0,-headY,headZ);
 const add=(geo,mat,parent=g)=>{const q=new T.Mesh(geo,mat);q.castShadow=q.receiveShadow=true;parent.add(q);return q};
 const box=(mat,x,y,z,w,h,d,parent=g,tilt=0)=>{const q=add(new T.BoxGeometry(w,h,d),mat,parent);q.position.set(x,y,-z);q.rotation.x=tilt;return q};
 const rod=(mat,a,b,r,parent=g,r2=r,n=16)=>{
  const A=new T.Vector3(a[0],a[1],-a[2]),C=new T.Vector3(b[0],b[1],-b[2]),v=C.clone().sub(A),q=add(new T.CylinderGeometry(r2,r,v.length(),n),mat,parent);
  q.position.copy(A).lerp(C,.5);q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return q};
 const hose=(mat,pts,r,parent=g,n=26)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],-p[2]))),n,r,8),mat,parent);
 const disc=(mat,x,y,z,r,w,parent=g)=>{const q=add(new T.CylinderGeometry(r,r,w,26),mat,parent);q.rotation.z=PI/2;q.position.set(x,y,-z);return q};
 // A side-view outline pushed out to a width. Painted parts read the wrap sheet:
 // the left flank uses one band, the right flank another, so words face outward.
 const plate=(pts,w,mat,x=0,parent=g,zone=null,bevel=.004)=>{
  const shape=new T.Shape();pts.forEach(([z,y],i)=>i?shape.lineTo(z,y):shape.moveTo(z,y));
  const e=min(bevel,w*.3),geo=new T.ExtrudeGeometry(shape,{depth:w-2*e,bevelEnabled:true,bevelSize:e*.7,bevelThickness:e,bevelSegments:2,curveSegments:8});
  geo.translate(0,0,-(w-2*e)/2);geo.rotateY(PI/2);const q=add(geo,mat,parent);q.position.x=x;
  if(zone){
   const z=pts.map(p=>p[0]),y=pts.map(p=>p[1]),z0=min(...z),z1=max(...z),y0=min(...y),y1=max(...y),p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;
   for(let i=0;i<u.count;i++){
    const f=clamp((-p.getZ(i)-z0)/(z1-z0)),h=clamp((p.getY(i)-y0)/(y1-y0)),right=p.getX(i)+x>0,[a,b,c,d]=zone(right);
    u.setXY(i,(a+c*(right?f:1-f))/1024,1-(b+d*(1-h))/1024)
   }
  }
  return q
 };
 const flank=r=>r?[8,484,1008,112]:[8,354,1008,112],arm=r=>r?[540,832,300,90]:[320,832,-300,90],plain=()=>[900,960,40,20];
 // Grip tape shares the sheet but stays matt.
 const grip=keep(skin.clone());grip.roughness=.93;grip.clearcoat=0;grip.metalness=0;grip.envMapIntensity=.4;
 const deckTop=(z0,z1,y,w)=>{const q=add(new T.PlaneGeometry(w,z1-z0,1,1),grip);q.rotation.x=-PI/2;q.position.set(0,y,-(z0+z1)/2);const u=q.geometry.attributes.uv,p=q.geometry.attributes.position;for(let i=0;i<4;i++)u.setXY(i,(8+1008*(.5-p.getY(i)/(z1-z0)))/1024,1-(170-p.getX(i)/w*324)/1024);return q};
 const wheel=(parent,z,look)=>{
  const spin=new T.Group();spin.position.set(0,R,-z);parent.add(spin);
  const put=(geo,mat)=>add(geo,mat,spin),cyl=(mat,r,w,x=0,n=36)=>{const q=put(new T.CylinderGeometry(r,r,w,n),mat);q.rotation.z=PI/2;q.position.x=x;return q};
  // Tyre section turned around the axle.
  const h=W/2,side=look.knob?.8:.72,profile=[[R*side*.86,-h*.62],[R*side,-h*.92],[R*.9,-h],[R*.975,-h*.72],[R,-h*.3],[R,h*.3],[R*.975,h*.72],[R*.9,h],[R*side,h*.92],[R*side*.86,h*.62]].map(([r,x])=>new T.Vector2(r,x));
  const tyre=put(new T.LatheGeometry(profile,44),m.rubber);tyre.rotation.z=PI/2;
  if(look.knob){
   const block=new T.BoxGeometry(W*.3,.0085,.0170),n=30,tread=new T.InstancedMesh(block,m.rubber,n*4),o=new T.Object3D();
   for(let i=0;i<n;i++)for(let j=0;j<4;j++){const a=(i+(j%2)*.5)*TAU/n,x=[-.4,-.15,.15,.4][j]*W,r=j===0||j===3?R*.982:R+.002;o.position.set(x,cos(a)*r,sin(a)*r);o.rotation.set(a,0,0);o.updateMatrix();tread.setMatrixAt(i*4+j,o.matrix)}
   tread.castShadow=true;spin.add(tread)
  }else for(const x of [-.22,.22]){const q=put(new T.TorusGeometry(R+.0002,.0022,5,44),m.black);q.rotation.y=PI/2;q.position.x=x*W}
  const rim=R*side*.88;
  if(rims==='spoke'){
   const ring=put(new T.TorusGeometry(rim*.93,rim*.1,10,44),rimMat);ring.rotation.y=PI/2;ring.scale.z=2;cyl(rimMat,rim*(look.motor?.42:.27),W*.94);cyl(m.black,rim*.2,W*1.02);
   for(let i=0;i<6;i++){const a=i*TAU/6,q=put(new T.BoxGeometry(W*.5,rim*.66,rim*.17),rimMat);q.position.set(0,cos(a)*rim*.6,sin(a)*rim*.6);q.rotation.x=a}
  }else if(rims==='cover'){
   cyl(m.black,rim,W*.7);
   for(const k of [-1,1]){const q=put(new T.CylinderGeometry(k>0?rim*.62:rim*.98,k>0?rim*.98:rim*.62,.012,44),rimMat);q.rotation.z=PI/2;q.position.x=-k*W*.43;cyl(m.alloy,rim*.2,.006,k*(W*.43+.008),24);
    for(let i=0;i<8;i++){const a=i*TAU/8,q=put(new T.BoxGeometry(.004,rim*.3,rim*.075),m.black);q.position.set(k*(W*.43+.0045),cos(a)*rim*.47,sin(a)*rim*.47);q.rotation.x=a+.6*k}}
  }else if(look.motor){cyl(rimMat,rim,W*.8);cyl(m.black,rim*.8,W*.96);cyl(rimMat,rim*.34,W*1.04);for(let i=0;i<6;i++){const a=i*TAU/6;for(const k of [-1,1]){const b=cyl(m.alloy,.0035,.004,k*W*.485,8);b.position.y=cos(a)*rim*.62;b.position.z=sin(a)*rim*.62}}}
  else{
   const ring=put(new T.TorusGeometry(rim*.94,rim*.085,10,40),rimMat);ring.rotation.y=PI/2;ring.scale.z=2;
   cyl(m.black,rim*.27,W*.8);
   for(let i=0;i<5;i++){const a=i*TAU/5;for(const k of [-.16,.16]){const q=put(new T.BoxGeometry(W*.46,rim*.72,rim*.085),m.black);q.position.set(0,cos(a+k*.8)*rim*.58,sin(a+k*.8)*rim*.58);q.rotation.x=a+k*.35}}
  }
  if(look.lip&&!rims)for(const k of [-1,1]){const q=put(new T.TorusGeometry(rim*1.01,.0028,7,48),m.alloy);q.rotation.y=PI/2;q.position.x=k*W*.44}
  if(rims==='glow'){
   const lit=tones.lit??=(()=>{const q=keep(m.glow.clone());q.emissive.set(partColor(id,'wheels')||s.accent);return q})();
   for(const k of [-1,1]){const q=put(new T.TorusGeometry(rim*.99,.0036,7,54),lit);q.rotation.y=PI/2;q.position.x=k*W*.47;q.castShadow=false}
  }
  // Slotted brake disc.
  const x=look.disc*(W/2+.006),face=new T.RingGeometry(rim*.34,rim*.72,40,1),d=put(face,m.steel??=keep(new T.MeshStandardMaterial({color:0xb9c0c6,roughness:.28,metalness:.95,side:T.DoubleSide})));d.rotation.y=PI/2;d.position.x=x;
  for(let i=0;i<10;i++){const a=i*TAU/10,q=put(new T.BoxGeometry(.004,rim*.2,.006),m.black);q.position.set(x,cos(a)*rim*.54,sin(a)*rim*.54);q.rotation.x=a+.5}
  cyl(m.alloy,.009,W+.075,0,10);return spin
 };
 const guard=(mat,z,from,to,width,parent=g,gap=.02)=>{
  // Angles run from straight ahead (0) over the top (90) to behind (180).
  const pts=[],n=9;for(let i=0;i<=n;i++){const a=mix(from,to,i/n)*D2R;pts.push([z+cos(a)*(R+gap),R+sin(a)*(R+gap)])}
  for(let i=n;i>=0;i--){const a=mix(from,to,i/n)*D2R;pts.push([z+cos(a)*(R+gap+.006),R+sin(a)*(R+gap+.006)])}
  return plate(pts,width,mat,0,parent,mat===skin?()=>[8,944,1008,72]:null,.002)
 };
 const spring=(a,b,r,parent,mat=m.black,n=7)=>{rod(m.alloy,a,b,r*.42,parent);for(let i=0;i<n;i++){const t=(i+.5)/n,q=add(new T.TorusGeometry(r,r*.24,7,18),mat,parent);q.position.set(mix(a[0],b[0],t),mix(a[1],b[1],t),-mix(a[2],b[2],t));q.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(b[0]-a[0],b[1]-a[1],a[2]-b[2]).normalize())}};
 // The stem. The words run along it on both sides.
 const soft=(x,z,c,h)=>{
  const q=new T.Shape();q.moveTo(-x+c,-z);q.lineTo(x-c,-z);q.quadraticCurveTo(x,-z,x,-z+c);q.lineTo(x,z-c);q.quadraticCurveTo(x,z,x-c,z);q.lineTo(-x+c,z);q.quadraticCurveTo(-x,z,-x,z-c);q.lineTo(-x,-z+c);q.quadraticCurveTo(-x,-z,-x+c,-z);
  const geo=new T.ExtrudeGeometry(q,{depth:h,bevelEnabled:false,curveSegments:5});geo.translate(0,0,-h/2);geo.rotateX(-PI/2);return geo};
 // Cable with a spiral wrap.
 const wrapped=(pts,r,parent,mat)=>{
  const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(p[0],p[1],-p[2]))),n=Math.round(curve.getLength()/.0088),o=new T.Object3D(),Z=new T.Vector3(0,0,1);
  add(new T.TubeGeometry(curve,40,r*.8,7),m.rubber,parent);const rings=new T.InstancedMesh(new T.TorusGeometry(r*.86,r*.3,5,12),mat,n);
  for(let i=0;i<n;i++){const t=(i+.5)/n;o.position.copy(curve.getPointAt(t));o.quaternion.setFromUnitVectors(Z,curve.getTangentAt(t));o.rotateX(.25);o.updateMatrix();rings.setMatrixAt(i,o.matrix)}
  rings.castShadow=true;parent.add(rings)};
 const stem=(square,from=0,to=H-.01)=>{
  const a=s.stem,geo=square?soft(a*.85,a,a*.42,to-from):new T.CylinderGeometry(a*.94,a,to-from,26,1),q=add(geo,skin,steer);q.position.y=(from+to)/2;
  const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;
  for(let i=0;i<u.count;i++){
   const f=p.getY(i)/(to-from)+.5,ends=square&&abs(n.getZ(i))>.7,k=Math.sign(n.getX(i))||1,v=ends?p.getX(i)*Math.sign(-n.getZ(i))/(1.700*a):k*p.getZ(i)/(2*a);
   // Dark front and back faces keep the lettering on the sides.
   const down=s.words==='down',x=down?1-f:f,w=down?v:-v;
   u.setXY(i,ends?.004:(8+1008*x)/1024,1-(706+w*172)/1024)
  }
  return q
 };
 const bars=()=>{
  const {w,rise,sweep}=shape,tube=tone('bars',paint),rubber=tone('grips',m.rubber),kind=partOf(id,'grips').style;
  const tip=k=>[k*w,H+rise,-sweep],inner=k=>[k*.05,H,0],y=H+rise;
  hose(tube,[tip(-1),[-w*.55,y,-sweep*.6],inner(-1),inner(1),[w*.55,y,-sweep*.6],tip(1)],.0135,steer,48);
  const at=t=>-sweep*mix(.8,1,t),ring=(mat,k,t,r,n)=>disc(mat,k*(w-.125+t*.125),y,at(t),r,n,steer);
  for(const k of [-1,1]){
   rod(rubber,[k*(w-.125),y,at(0)],[k*w,y,at(1)],kind==='foam'?.0255:kind==='flange'?.0185:.0195,steer,kind==='foam'?.0255:kind==='flange'?.0185:.0195,22);
   if(kind==='lockon'){for(const t of [.03,.97])ring(m.alloy,k,t,.0225,.011);for(let i=0;i<7;i++)ring(rubber,k,.17+i*.11,.0212,.006)}
   else if(kind==='flange'){ring(rubber,k,.0,.036,.005);for(let i=0;i<13;i++)ring(rubber,k,.1+i*.066,i%2?.0212:.0202,.004);ring(rubber,k,1.03,.0225,.008)}
   else if(kind==='foam'){ring(rubber,k,-.03,.021,.012);ring(m.black,k,1.03,.0245,.008)}
   else if(id==='g2'){
    const wave=new T.InstancedMesh(new T.BoxGeometry(.0042,.0022,.0052),rubber,9*12*3),o=new T.Object3D();let q=0;
    for(let i=0;i<9;i++)for(let j=0;j<12;j++)for(let e=-1;e<2;e++){const a=(j+.5)*TAU/12,across=(i+j)%2;o.position.set(k*(w-.114+i*.0122)+(across?e*.0038:0),y+cos(a+(across?0:e*.14))*.0199,-at(.5)+sin(a+(across?0:e*.14))*.0199);o.rotation.set(a+(across?0:e*.14),0,0);o.scale.set(across?.62:2.5,1,across?1.7:.42);o.updateMatrix();wave.setMatrixAt(q++,o.matrix)}
    steer.add(wave);ring(rubber,k,1.03,.0225,.012);ring(rubber,k,-.02,.0225,.006)
   }else{for(let i=0;i<9;i++)ring(partColor(id,'grips')?rubber:m.black,k,.08+i*.1,.0204,.0035);ring(m.black,k,1.032,.0215,.009)}
   box(m.black,k*(w-.152),y-.004,.012-sweep*.7,.03,.032,.04,steer);
   hose(m.black,[[k*(w-.15),y-.008,.03-sweep*.7],[k*(w-.1),y-.014,.052-sweep*.8],[k*(w-.02),y-.022,.046-sweep]],.0052,steer,14)
  }
  if(id!=='g2'&&id!=='teverun')box(m.accent,w-.142,y+.013,-.018-sweep*.7,.022,.008,.02,steer)
 };
 const lampAt=(y,z,w,h)=>{box(m.black,0,y,z,w+.014,h+.014,.034,steer);const q=box(m.lamp,0,y,z+.0185,w,h,.003,steer);q.castShadow=false};
 const screen=(y,z,w,d,tilt=-.5)=>{box(m.black,0,y,z,w+.02,.022,d+.018,steer,tilt);const q=box(m.screen,0,y+.0115,z-.005,w,.003,d,steer,tilt);q.castShadow=false};
 const kick=z=>{rod(m.alloy,[-s.deck[1]/2+.01,s.deck[2]-s.deck[3]-.004,z],[-s.deck[1]/2-.012,s.deck[2]-s.deck[3]-.012,z-.13],.0065);rod(m.black,[-s.deck[1]/2+.02,s.deck[2]-s.deck[3]+.012,z+.01],[-s.deck[1]/2,s.deck[2]-s.deck[3]-.008,z-.015],.011)};
 const [,dw,dy,dt]=s.deck,X=dw/2;let front,rear;
 if(id==='g2'){
  // Rebuilt from close-up video of two real ones.
  plate([[.15,dy],[.15,dy-dt+.01],[.14,dy-dt],[-.305,dy-dt],[-.33,dy-dt+.02],[-.33,dy]],dw,skin,0,g,flank);deckTop(-.2,.146,dy+.0075,dw*.985);
  box(m.black,0,dy-dt-.004,-.09,dw*.8,.012,.38);
  // The square neck beam runs from the deck up to the head block.
  plate([[.355,.455],[.292,.455],[.284,.43],[.142,.232],[.135,dy-dt+.004],[.19,dy-dt+.004],[.2,.205],[.325,.372],[.36,.385]],.058,skin,0,g,plain,.005);
  plate([[.368,.445],[.356,.448],[.352,.392],[.365,.392]],.046,m.dark,0,g,null,.003);const mirror=box(m.alloy,0,.42,.3685,.036,.042,.003,g,-.06);mirror.castShadow=false;
  for(const k of [-1,1]){const e=disc(m.rubber,k*.0295,.408,.302,.013,.007);e.scale.z=1.6;disc(m.alloy,k*.03,.44,.334,.0045,.004)}
  // Front leg: one thick box back to the pivot, then flat arms to the axle.
  plate([[.398,.392],[.326,.392],[.244,.24],[.24,.2],[.276,.192],[.312,.214],[.398,.335]],.084,skin,0,fork,plain,.005);
  for(const k of [-1,1]){
   disc(m.black,k*.0435,.335,.345,.0055,.003,fork);disc(m.black,k*.0435,.27,.302,.0055,.003,fork);
   plate([[.462,.142],[.448,.106],[.415,.112],[.262,.178],[.24,.2],[.248,.228],[.276,.234]],.012,skin,k*.062,fork,arm);
   rod(paint,[k*.04,.208,.26],[k*.082,.208,.26],.0125,fork);disc(paint,k*.083,.208,.26,.0085,.008,fork);disc(m.alloy,k*.073,R,B,.0115,.012,fork);
   plate([[-.285,.2],[-.3,.164],[-.42,.106],[-.456,.112],[-.462,.142],[-.36,.196],[-.32,.212]],.012,skin,k*.064,g,arm);
   disc(m.alloy,k*.075,R,-B,.0115,.013);disc(paint,k*.073,.188,-.305,.011,.01)
  }
  box(m.black,0,.218,.282,.07,.03,.03,fork);spring([0,.325,.35],[0,.22,.29],.019,fork);
  // Angular front guard, like a beak over the tyre.
  plate([[.515,.302],[.5,.318],[.415,.338],[.348,.316],[.296,.278],[.303,.271],[.353,.306],[.418,.328],[.498,.31]],.088,paint,0,fork,null,.0015);
  for(const k of [-1,1])plate([[.5,.312],[.42,.332],[.345,.306],[.345,.296],[.42,.312]],.003,paint,k*.044,fork,null,.001);
  // Raised ribbed footrest with the wide tail light under its rear edge.
  plate([[-.196,.222],[-.196,.25],[-.206,.257],[-.385,.285],[-.41,.284],[-.41,.272],[-.385,.268],[-.215,.232],[-.215,.222]],.172,m.black,0,g,null,.004);
  const pad=new T.InstancedMesh(new T.BoxGeometry(.0034,.003,.092),m.dark,34),o=new T.Object3D();for(let i=0;i<34;i++){const a=i%2?1:-1,q=(i>>1)/16;o.position.set(a*.038,.2638+q*.0245,.222+q*.155);o.rotation.set(-.155,a*1.02,0,'XYZ');o.updateMatrix();pad.setMatrixAt(i,o.matrix)}g.add(pad);
  for(const x of [-.074,.074])for(const [z,y] of [[-.212,.2585],[-.375,.2845]])disc(m.alloy,x,y,z,.0055,.0055).rotation.set(-.155,0,0);
  const tail=box(m.red,0,.266,-.414,.15,.013,.008);tail.castShadow=false;box(m.alloy,0,.2765,-.413,.15,.006,.007);
  spring([0,.262,-.3],[0,.172,-.325],.021,g,m.rubber,8);box(m.black,0,.172,-.325,.115,.018,.03);
  for(const [z,p] of [[B-.052,fork],[-B+.058,g]]){box(m.dark,.0545,.158,z,.022,.034,.05,p,z>0?.5:-.5);box(m.black,.066,.166,z,.008,.016,.03,p,z>0?.5:-.5);disc(m.alloy,.0665,.15,z,.005,.006,p)}
  // Short rear guard on two black stays.
  guard(coat===5?skin:paint,-B,72,158,.088,g,.022);
  for(const k of [-1,1])plate([[-.452,.142],[-.47,.138],[-.542,.252],[-.516,.27]],.005,m.black,k*.047,g,null,.001);
  // Folding clamp: two blocks, silver bolts and the hooked lever in front.
  box(paint,0,.012,0,.058,.05,.066,steer);box(paint,0,.082,0,.056,.078,.06,steer);box(m.dark,0,.041,0,.05,.012,.054,steer);
  for(const k of [-1,1]){disc(m.alloy,k*.0295,.062,.008,.0075,.004,steer);disc(m.alloy,k*.0305,.014,-.012,.0085,.004,steer);disc(m.black,k*.0295,.018,.016,.0045,.003,steer);disc(m.black,k*.022,.155,.0,.005,.004,steer)}
  plate([[.03,.03],[.044,.028],[.052,.09],[.056,.13],[.071,.168],[.07,.186],[.062,.184],[.048,.15],[.04,.11],[.03,.1]],.03,paint,0,steer,null,.004);
  stem(true,.1);bars();
  // Cables leave a slot low on the right and drop past the clamp.
  box(m.rubber,.0212,.2,0,.004,.062,.017,steer);
  wrapped([[.02,.222,0],[.038,.19,-.012],[.056,.12,-.036],[.052,.04,-.05],[.036,-.026,-.036],[.026,-.034,-.03]],.0058,steer,paint);
  wrapped([[.02,.212,.004],[.044,.17,-.03],[.07,.08,-.072],[.066,-.01,-.082],[.042,-.05,-.055],[.026,-.04,-.036]],.0058,steer,paint);
  wrapped([[.022,.64,.312],[.05,.575,.262],[.082,.45,.19],[.094,.32,.15],[.092,.23,.19],[.084,.19,.28],[.074,.176,.35],[.064,.172,.385]],.0052,fork,paint);
  wrapped([[.05,.24,-.24],[.078,.222,-.29],[.08,.196,-.34],[.066,.174,-.375]],.0045,g,paint);
  // Riser clamp on the bar.
  plate([[.022,H+.0165],[-.024,H+.017],[-.034,H-.004],[-.034,H-.03],[-.026,H-.055],[.024,H-.05]],.052,tone('bars',paint),0,steer,null,.008);
  this.g2Hood(m,H,steer,keep,add,box,hose);
  // Right side: voltmeter with the key under it, then the throttle.
  const X=shape.w-.196,Y=H+shape.rise,Z=-shape.sweep*.6;
  box(m.black,X,Y+.012,Z,.042,.036,.04,steer,.35);
  const volts=add(new T.PlaneGeometry(.034,.024),keep(new T.MeshStandardMaterial({color:0x111111,roughness:.2,emissive:0xffffff,emissiveIntensity:.9,emissiveMap:this.g2Volts??=(()=>{const q=canvasOf(128,90),c=q.getContext('2d');c.fillStyle='#1d4a48';c.fillRect(0,0,128,90);c.fillStyle='#ff6a5a';c.font='700 58px Racing,monospace';c.textAlign='center';c.textBaseline='middle';c.fillText('54.6',64,48);const t=new T.CanvasTexture(q);t.colorSpace=T.SRGBColorSpace;return t})()})),steer);
  volts.position.set(X,Y+.031,-Z+.0075);volts.rotation.x=-PI/2+.35;
  rod(m.alloy,[X,Y-.012,Z-.01],[X,Y-.03,Z-.018],.009,steer);box(m.black,X,Y-.042,Z-.022,.004,.028,.014,steer,.3);const loop=add(new T.TorusGeometry(.012,.0011,6,24),m.alloy,steer);loop.position.set(X,Y-.066,-Z+.026);loop.rotation.y=.6;
  for(const k of [-1,1]){
   for(let i=0;i<7;i++)disc(i%2?m.rubber:m.black,k*(shape.w-.146+i*.003),Y,Z,.0212-(i%2)*.0012,.003,steer);
   box(m.black,k*(shape.w-.166),Y+.002,Z,.026,.042,.04,steer);
   const ball=add(new T.SphereGeometry(.0068,12,8),m.black,steer);ball.position.set(k*(shape.w-.018),Y-.022,-(.046-shape.sweep))
  }
  plate([[Z-.018,Y-.016],[Z-.036,Y-.034],[Z-.033,Y-.04],[Z-.01,Y-.022]],.03,m.dark,shape.w-.142,steer,null,.003);
  front=wheel(fork,B,{knob:true,disc:1});rear=wheel(g,-B,{knob:true,motor:true,disc:1});kick(-.16)
 }else if(id==='g3'){
  // One thick frame tube runs from the head down into the deck.
  plate([[.3,dy],[.325,dy-.05],[.27,dy-dt+.012],[.2,dy-dt],[-.27,dy-dt],[-.32,dy-dt+.03],[-.325,dy]],dw,skin,0,g,flank,.012);deckTop(-.18,.24,dy+.014,dw*.86);
  plate([[.435,.555],[.375,.565],[.2,.235],[.215,dy-.03],[.315,dy-.03],[.33,.235],[.425,.42]],.074,skin,0,g,plain,.015);
  plate([[-.15,dy+.004],[-.235,dy+.052],[-.335,dy+.052],[-.335,dy-.03],[-.15,dy-.03]],dw*.86,m.black);for(let i=0;i<6;i++)box(m.dark,0,dy+.061,-.25-i*.014,dw*.7,.003,.006);
  rod(skin,[0,.4,headZ+.03],[0,.575,headZ],.036);
  for(const k of [-1,1]){
   const ring=add(new T.TorusGeometry(.0185,.0045,8,26),m.accent);ring.rotation.y=PI/2;ring.position.set(k*.053,.425,-.4);disc(m.black,k*.049,.425,.4,.017,.008);
   plate([[.49,.4],[.4,.4],[.4,.3],[.43,.145],[.46,.112],[.492,.115],[.505,.15],[.515,.3]],.034,skin,k*.062,fork,plain,.010);
   rod(m.black,[k*.062,.38,.45],[k*.062,.475,.425],.0165,fork);disc(m.accent,k*.083,R,B,.0135,.008,fork);
   plate([[-.27,.2],[-.29,.15],[-.42,.115],[-.49,.118],[-.495,.158],[-.42,.165],[-.35,.2]],.02,m.black,k*.062,g,null,.007);
   disc(m.accent,k*.075,R,-B,.0145,.012);disc(m.accent,k*.075,.185,-.335,.012,.012)
  }
  box(m.black,0,.46,.425,.15,.036,.07,fork);
  hose(m.black,[[-.05,.37,.55],[-.052,.47,.565],[0,.525,.535],[.052,.47,.565],[.05,.37,.55]],.0115,fork);rod(m.black,[0,.52,.535],[0,.47,.44],.012,fork);
  guard(m.black,B,20,128,.076,fork,.016);box(m.accent,-.052,.21,.375,.028,.062,.04,fork,.3);
  plate([[-.325,.282],[-.36,.312],[-.6,.33],[-.612,.29],[-.588,.262],[-.545,.292],[-.44,.302],[-.35,.262]],.088,m.black,0,g,null,.01);
  plate([[-.592,.27],[-.6,.27],[-.625,.2],[-.617,.198]],.07,m.black,0,g,null,.002);
  const q=box(m.red,0,.305,-.607,.066,.018,.006);q.castShadow=false;box(m.accent,.052,.245,-.4,.024,.05,.036);
  box(m.black,0,.05,0,.066,.085,.07,steer);box(m.black,0,.115,.045,.03,.15,.018,steer,-.08);
  stem(false,.07);for(const y of [.17,.4])box(m.alloy,0,y,s.stem+.001,.022,.052,.004,steer);
  box(m.black,0,H*.52,-s.stem-.012,.016,.04,.02,steer);
  plate([[.045,H+.012],[-.035,H+.012],[-.03,H-.1],[.03,H-.1]],.07,m.black,0,steer,null,.012);bars();screen(H+.028,.012,.09,.05,.3);lampAt(H-.085,.062,.04,.032);
  for(const k of [-1,1]){hose(m.accent,[[k*.13,H-.004+lift(.13),.03],[k*.1,H-.09,.075],[k*.045,H-.2,.06],[k*.016,H-.27,.036]],.0032,steer);const w=box(m.amber??=keep(new T.MeshStandardMaterial({color:0xff8a10,emissive:0xff7a00,emissiveIntensity:.8})),k*(shape.w+.01),H+shape.rise,-shape.sweep,.004,.016,.016,steer);w.castShadow=false}
  front=wheel(fork,B,{disc:-1});rear=wheel(g,-B,{motor:true,disc:1});kick(.02)
 }else if(id==='xiaomi'){
  plate([[.24,dy],[.262,dy-.028],[.225,dy-dt],[-.275,dy-dt],[-.3,dy-dt+.02],[-.3,dy]],dw,skin,0,g,flank,.012);deckTop(-.285,.215,dy+.0135,dw*.86);
  // The bent neck tube, then the short fork.
  hose(skin,[[0,dy-.022,.2],[0,dy-.004,.27],[0,.23,.325],[0,.345,headZ]],.0265);
  rod(m.black,[0,.29,headZ+.02],[0,headY,headZ],.029);
  for(const k of [-1,1]){plate([[.435,.118],[.44,.094],[.41,.092],[.352,.232],[.36,.262],[.395,.262]],.013,m.black,k*.041,fork,null,.004);disc(m.accent,k*.05,R,B,.010,.004,fork);
   plate([[-.27,.142],[-.27,.108],[-.41,.09],[-.436,.094],[-.436,.122],[-.41,.128]],.013,m.black,k*.042,g,null,.004);disc(m.accent,k*.051,R,-B,.010,.004)}
  box(m.black,0,.255,.375,.094,.03,.05,fork);guard(m.black,B,15,140,.058,fork,.012);guard(m.black,-B,55,172,.06,g,.014);
  const q=box(m.red,0,.17,-B-.1,.042,.024,.012,g,.5);q.castShadow=false;box(m.accent,0,R*2+.02,-B+.004,.012,.014,.02);
  box(m.black,0,.03,0,.05,.075,.052,steer);rod(m.alloy,[.028,.02,0],[.028,.09,.012],.006,steer);
  stem(false,.05);bars();box(m.black,0,H+.004,.004,.052,.034,.062,steer);screen(H+.022,-.002,.034,.046,.1);lampAt(H-.03,.045,.026,.026);
  hose(m.accent,[[-.1,H+lift(.1),.02],[-.07,H-.12,.06],[-.015,H-.34,.034],[-.012,.1,.03]],.0032,steer);rod(m.alloy,[-.075,H+.012+lift(.075),0],[-.075,H+.03+lift(.075),0],.014,steer);
  front=wheel(fork,B,{motor:true,disc:-1});rear=wheel(g,-B,{disc:1});kick(.02)
 }else if(id==='g4'){
  plate([[.255,dy],[.262,dy-.03],[.25,dy-dt],[-.25,dy-dt],[-.268,dy-dt+.02],[-.268,dy]],dw,skin,0,g,flank);deckTop(-.262,.25,dy+.0065,dw*.985);for(const z of [.253,-.259])box(m.black,0,dy-dt/2,z,dw+.003,dt*.93,.022);
  // Wide sloping neck, with the dark fork leg and its rubber block under it.
  plate([[.503,.485],[.41,.497],[.212,.285],[.205,dy-dt+.01],[.262,dy-dt+.01],[.275,.215],[.43,.372],[.503,.372]],.074,skin,0,g,plain,.008);
  for(let i=0;i<3;i++)for(const k of [-1,1])disc(m.alloy,k*.038,.44-i*.065,.44-i*.066,.0055,.004);
  plate([[.545,.366],[.44,.368],[.3,.232],[.29,.195],[.325,.17],[.372,.18],[.54,.318]],.1,m.dark,0,fork,null,.007);
  for(let i=0;i<5;i++)box(m.rubber,0,.236+i*.021,.438+i*.022,.086,.016,.03,fork,.8);
  plate([[.468,.352],[.6,.372],[.625,.362],[.6,.352],[.55,.33],[.468,.325]],.1,m.black,0,fork,null,.004);
  for(const k of [-1,1]){
   const x=k*(W/2+.026);
   plate([[.548,.158],[.54,.12],[.5,.116],[.318,.172],[.302,.2],[.315,.226],[.35,.226]],.015,skin,x,fork,arm);
   plate([[-.285,.226],[-.262,.2],[-.285,.168],[-.5,.116],[-.54,.12],[-.548,.158],[-.33,.224]],.015,skin,x,g,arm);
   for(const [z,p] of [[B,fork],[-B,g]]){disc(m.alloy,x+k*.01,R,z,.0125,.01,p);disc(m.black,x+k*.01,.199,z>0?.327:-.285,.0125,.008,p)}
  }
  rod(m.black,[-W/2-.03,.199,.327],[W/2+.03,.199,.327],.013,fork);rod(m.black,[-W/2-.03,.199,-.285],[W/2+.03,.199,-.285],.013);
  plate([[-.25,dy-.004],[-.25,dy-dt+.02],[-.33,.165],[-.345,.2],[-.31,.24]],.07,m.dark);
  // Raised footrest with its turned-up end, tail light under it.
  plate([[-.23,dy],[-.255,.292],[-.41,.345],[-.452,.372],[-.462,.36],[-.42,.325],[-.29,.266],[-.29,dy-.02]],.17,m.black,0,g,null,.005);
  for(let i=0;i<7;i++)for(const k of [-1,1]){const q=box(m.dark,k*.036,.3+i*.0068,-.272-i*.02,.072,.004,.0065,g,-.33);q.rotation.y=k*.5}
  const tail=box(m.red,0,.318,-.447,.13,.014,.008);tail.castShadow=false;spring([0,.268,-.31],[0,.19,-.345],.021,g,m.rubber,6);
  guard(m.dark,-B,84,176,.1,g,.018);for(const k of [-1,1])plate([[-.52,.15],[-.535,.13],[-.668,.2],[-.664,.218]],.005,m.dark,k*.053,g,null,.001);
  // Folding joint and lever.
  box(m.black,0,.02,0,.066,.06,.074,steer);box(m.dark,0,.066,0,.056,.03,.062,steer);
  for(const k of [-1,1]){disc(m.alloy,k*.034,.026,.01,.008,.004,steer);disc(m.alloy,k*.03,.066,-.012,.006,.004,steer)}
  plate([[.034,.02],[.05,.018],[.056,.09],[.062,.15],[.058,.19],[.046,.18],[.044,.1],[.034,.08]],.034,m.black,0,steer,null,.004);
  stem(true,.075);bars();for(const y of [.22,.46])for(const k of [-1,1])disc(m.alloy,k*(s.stem*.85+.0005),y,0,.006,.003,steer);
  wrapped([[.028,H-.06,.03],[.04,H-.2,.05],[.034,H-.32,.045],[.018,H-.4,.03]],.005,steer,m.black);
  wrapped([[.02,.3,.028],[.046,.2,.05],[.05,.08,.062],[.04,-.03,.05]],.0055,steer,m.black);
  hose(m.black,[[.05,.44,.51],[.082,.36,.5],[.088,.27,.46],[.078,.2,.49],[.07,.165,.515]],.0045,fork);
  plate([[.024,H+.018],[-.026,H+.018],[-.036,H-.004],[-.034,H-.04],[.026,H-.05]],.058,tone('bars',m.black),0,steer,null,.008);
  this.g2Hood(m,H,steer,keep,add,box,hose);
  front=wheel(fork,B,{disc:1});rear=wheel(g,-B,{motor:true,disc:1});kick(-.15)
 }else if(id==='teverun'){
  // From the product photo: black frame, yellow arms, an open two-beam neck.
  const y=m.accent,free=!partOf(id,'grips').style&&!partColor(id,'grips');
  plate([[.24,dy],[.262,dy-.03],[.24,dy-dt],[-.235,dy-dt],[-.26,dy-dt+.02],[-.26,dy]],dw,skin,0,g,flank,.008);deckTop(-.225,.225,dy+.0105,dw*.95);for(const z of [.25,-.248])box(m.black,0,dy-dt/2,z,dw-.004,dt*.94,.03);
  plate([[.392,.48],[.33,.48],[.17,.272],[.12,dy],[.235,dy],[.262,.29],[.345,.402],[.392,.408]],.066,skin,0,g,plain,.007);
  plate([[.392,.412],[.352,.396],[.262,.236],[.236,dy-.01],[.252,dy-.06],[.29,.18],[.31,.215],[.392,.35]],.05,m.black,0,g,null,.006);
  rod(m.black,[0,.355,.388],[0,.482,.362],.04);for(const k of [-1,1]){const q=box(m.amber??=keep(new T.MeshStandardMaterial({color:0xff8a10,emissive:0xff7a00,emissiveIntensity:.5})),k*.0405,.44,.369,.004,.038,.022);q.castShadow=false;disc(m.alloy,k*.0345,.31,.262,.0065,.004);disc(m.alloy,k*.0265,.255,.292,.0065,.004)}
  // Fork leg and yellow swing arms with their name plates.
  plate([[.425,.372],[.35,.36],[.3,.235],[.272,.21],[.29,.172],[.33,.182],[.425,.318]],.094,m.black,0,fork,null,.007);
  for(const k of [-1,1]){
   const x=k*(W/2+.027);
   plate([[.306,.24],[.272,.224],[.262,.196],[.28,.172],[.355,.124],[.44,.1],[.484,.102],[.494,.132],[.47,.156],[.41,.166],[.36,.205]],.018,skin,x,fork,arm,.005);
   plate([[-.24,.205],[-.246,.165],[-.33,.145],[-.44,.1],[-.484,.102],[-.494,.132],[-.47,.156],[-.36,.184],[-.29,.212]],.018,skin,x,g,arm,.005);
   for(const [z,p,ty,tz] of [[B,fork,.152,.392],[-B,g,.156,-.365]]){
    disc(m.alloy,x+k*.012,R,z,.0125,.012,p);box(m.black,x+k*.0095,ty,tz,.003,.016,.05,p,z>0?.42:-.22);
    disc(m.black,x+k*.0095,z>0?.205:.186,z>0?.29:-.262,.013,.007,p)
   }
   plate([[-.478,.142],[-.494,.132],[-.575,.232],[-.572,.252],[-.556,.24]],.005,y,k*(W/2+.02),g,null,.001);
   box(y,k*.07,dy+.022,-.215,.018,.03,.02)
  }
  rod(m.black,[-W/2-.03,.205,.29],[W/2+.03,.205,.29],.013,fork);rod(m.black,[-W/2-.03,.186,-.262],[W/2+.03,.186,-.262],.013);
  spring([0,.335,.392],[0,.215,.33],.02,fork,m.dark,6);
  // Raised kick block with a pale rim and a round badge.
  plate([[-.19,dy],[-.222,.284],[-.342,.316],[-.366,.3],[-.35,dy+.01],[-.3,dy-.05],[-.255,dy-.05]],.165,m.black,0,g,null,.007);
  box(m.alloy,0,.3035,-.281,.128,.005,.106,g,-.26);box(m.rubber,0,.3065,-.281,.118,.005,.096,g,-.26);const seal=add(new T.CylinderGeometry(.014,.014,.004,24),m.alloy);seal.position.set(0,.31,.281);seal.rotation.x=-.26;
  const tail=box(m.red,0,.278,-.366,.11,.014,.006);tail.castShadow=false;
  guard(m.black,B,34,112,.094,fork,.018);guard(m.black,-B,48,164,.1,g,.02);
  plate([[-.606,.17],[-.622,.236],[-.612,.24],[-.592,.17]],.092,m.black,0,g,null,.002);
  // Clamp with the yellow collar and lever.
  box(m.black,0,.03,0,.062,.07,.066,steer);box(y,0,.088,0,.06,.045,.06,steer);
  plate([[.032,.075],[.046,.075],[.056,.13],[.062,.175],[.052,.182],[.042,.13],[.032,.11]],.028,y,0,steer,null,.004);for(const k of [-1,1])disc(m.alloy,k*.0315,.088,.008,.009,.004,steer);
  stem(true,.11);bars();
  if(free)for(const k of [-1,1]){const at=shape.w,Y=H+shape.rise;disc(y,k*(at+.004),Y,-shape.sweep,.0215,.016,steer);disc(y,k*(at-.128),Y,-shape.sweep*.8,.0212,.014,steer)}
  // Faceted bar clamp, thumb display and the twin square headlight.
  plate([[.034,H+.018],[-.02,H+.028],[-.036,H+.004],[-.032,H-.045],[.028,H-.06],[.04,H-.03]],.07,m.black,0,steer,null,.008);box(y,0,H-.11,-s.stem-.008,.012,.034,.016,steer);
  const X=shape.w-.2,Y=H+lift(shape.w-.2);box(m.black,X,Y+.022,-.022,.066,.02,.058,steer,.34);const q=box(m.screen,X,Y+.033,-.024,.052,.003,.044,steer,.34);q.castShadow=false;
  const L=H*.68;box(m.black,0,L-.052,s.stem+.018,.03,.03,.04,steer);box(m.black,0,L,s.stem+.034,.088,.05,.046,steer);
  for(const k of [-1,1]){const cup=add(new T.CylinderGeometry(.0185,.0185,.004,24),m.alloy,steer),glow=add(new T.CylinderGeometry(.0135,.0135,.005,24),m.lamp,steer);for(const [a,d] of [[cup,.0585],[glow,.06]]){a.rotation.x=PI/2;a.position.set(k*.0215,L,-(s.stem+d));a.castShadow=false}}
  wrapped([[-.13,H+lift(.13)-.004,.03],[-.07,H-.03,.085],[-.012,H-.13,.085],[-.004,L+.05,.045]],.0075,steer,m.black);
  wrapped([[.13,H+lift(.13)-.004,.03],[.09,H-.05,.07],[.036,H-.17,.055],[.016,H-.27,.034]],.0055,steer,m.black);
  hose(m.black,[[.03,.16,.03],[.055,.06,.05],[.06,-.06,.045],[.045,-.15,.03]],.0045,steer);hose(m.black,[[.05,.36,.42],[.08,.3,.4],[.086,.24,.44],[.072,.18,.46]],.0045,fork);
  front=wheel(fork,B,{motor:true,disc:1,lip:true});rear=wheel(g,-B,{motor:true,disc:1,lip:true});kick(-.12)
 }else{
  // Dualtron: a deep lit deck between two wide tyres on rubber-sprung arms.
  plate([[.285,dy],[.305,dy-.03],[.285,dy-dt],[-.285,dy-dt],[-.305,dy-dt+.02],[-.305,dy]],dw,skin,0,g,flank,.010);deckTop(-.295,.275,dy+.0115,dw*.93);
  for(const k of [-1,1])for(const y of [dy-.012,dy-dt+.014]){const q=box(m.glow,k*(X+.0045),y,-.005,.004,.007,.53);q.castShadow=false}
  for(const k of [-1,1])for(const e of [-1,1]){const q=box(e>0?m.lamp:m.red,k*.075,dy-dt*.5,e*.306,.05,.022,.006);q.castShadow=false}
  plate([[-.24,dy+.004],[-.33,dy+.085],[-.44,dy+.115],[-.47,dy+.112],[-.45,dy+.098],[-.35,dy+.06],[-.3,dy]],.2,m.black,0,g,null,.006);for(let i=0;i<5;i++)box(m.dark,0,dy+.04+i*.017,-.266-i*.019,.17,.004,.01,g,.73);
  for(const k of [-1,1]){
   const x=k*(W/2+.026);
   plate([[.5,.165],[.5,.115],[.46,.108],[.31,.18],[.255,.2],[.255,.262],[.31,.275]],.022,m.dark,x,fork,null,.006);
   plate([[-.5,.165],[-.5,.115],[-.46,.108],[-.32,.13],[-.27,.15],[-.27,.205],[-.33,.21]],.022,m.dark,x,g,null,.006);
   disc(m.alloy,x+k*.014,R,B,.015,.01,fork);disc(m.alloy,x+k*.014,R,-B,.015,.01);disc(m.alloy,x+k*.013,.232,.288,.022,.006,fork);disc(m.alloy,x+k*.013,.178,-.3,.022,.006);
   disc(m.accent,x+k*.017,.232,.288,.008,.006,fork)
  }
  plate([[.36,.42],[.275,.42],[.2,.262],[.2,.2],[.285,.2],[.31,.3],[.36,.36]],.075,m.black,0,g,null,.01);
  box(m.black,0,.29,.285,W+.075,.05,.075,fork);plate([[.365,.4],[.29,.4],[.26,.27],[.31,.27]],.1,m.dark,0,fork,null,.01);
  guard(m.black,B,45,118,.112,fork,.018);guard(m.black,-B,70,160,.112,g,.02);
  for(const y of [.01,.075]){const q=add(new T.CylinderGeometry(.047,.047,.034,26),m.dark,steer);q.position.y=y;box(m.alloy,.05,y,-.004,.022,.022,.05,steer)}
  stem(false,.0);for(const k of [-1,1]){const q=box(m.glow,0,H*.5,k*(s.stem+.0005),.008,H*.7,.004,steer);q.castShadow=false}
  bars();box(m.dark,0,H+.004,0,.086,.044,.056,steer);
  const dash=H+lift(.12);plate([[.03,dash+.028],[-.052,dash+.046],[-.052,dash+.034],[.03,dash+.014]],.078,m.black,.12,steer,null,.005);const q=box(m.screen,.12,dash+.0425,-.012,.06,.002,.05,steer,.22);q.castShadow=false;
  lampAt(H-.12,.055,.055,.035);
  for(const k of [-1,1])hose(m.black,[[k*.14,H+.01+lift(.14),.02],[k*.1,H-.12,.075],[k*.02,H-.3,.048],[k*.016,.12,.048]],.0045,steer);
  front=wheel(fork,B,{motor:true,disc:-1});rear=wheel(g,-B,{motor:true,disc:1});kick(-.05)
 }
 fitParts(id,{T,m,s,g,steer,H,B,R,W,shape,add,rod,box,hose,disc,plate,tone,keep});
 const light=partOf(id,'lights').style;
 const model={g,steer,rear,front,s,H,headY,headZ,rake,B,owned,stamp:partStamp(id),hold:{x:shape.w-.055,y:H+shape.rise,z:shape.sweep*.9},pool:light==='under'||light==='full'?m.glow.emissive:null};
 fuseParts(g,[steer,rear,front]);
 this.models.set(id,model);this.pitcher.add(g);return model
};
// The KuKirin display: a faceted hood open to the rider, a gloss panel inside,
// a light strip along its lower front edge and the printed strap.
ScooterRig.prototype.g2Hood=function(m,H,steer,keep,add,box,hose){
 const T=THREE;
 this.g2Skin??=(()=>{
  const q=canvasOf(256,256),c=q.getContext('2d');c.fillStyle='#1b1c1f';c.fillRect(0,0,256,256);
  for(let i=0;i<26;i++)for(let j=0;j<13;j++){const far=abs(i-12.5)/12.5,y=j/12;if((i+j)%2&&far*1.15+y*.75>1.02){c.fillStyle='#070708';c.fillRect(i*9.85,122+j*10,9.85,10)}}
  const t=new T.CanvasTexture(q);t.colorSpace=T.SRGBColorSpace;return t
 })();
 const hood=keep(new T.MeshStandardMaterial({map:this.g2Skin,roughness:.36,metalness:.25,side:T.DoubleSide,flatShading:true}));
 // Rings of [x,y,z]: the open rim toward the rider and the smaller front face.
 const rim=[[-.052,.108,-.012],[.052,.108,-.012],[.098,.07,-.026],[.112,.018,-.036],[.1,-.022,-.026],[0,-.03,-.012],[-.1,-.022,-.026],[-.112,.018,-.036],[-.098,.07,-.026]];
 const face=[[-.04,.088,.05],[.04,.088,.05],[.078,.052,.052],[.09,.006,.05],[.074,-.032,.056],[0,-.044,.078],[-.074,-.032,.056],[-.09,.006,.05],[-.078,.052,.052]];
 const v=[],uv=[],put=(...ps)=>{for(const [x,y,z] of ps){v.push(x,H+y,-z);uv.push(.5+x/.224,(y+.046)/.156)}},n=rim.length,top=[0,.074,.078],low=[0,-.04,.092];
 for(let i=0;i<n;i++){const j=(i+1)%n;put(rim[i],face[i],face[j]);put(rim[i],face[j],rim[j])}
 put(face[0],top,face[1]);
 put(face[1],top,face[2]);put(face[2],top,low);put(face[2],low,face[3]);put(face[3],low,face[4]);put(face[4],low,face[5]);
 put(face[0],face[8],top);put(face[8],low,top);put(face[8],face[7],low);put(face[7],face[6],low);put(face[6],face[5],low);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();add(geo,hood,steer);
 // Gloss panel, tilted to the rider, with the readout behind it.
 this.g2Glass??=(()=>{const q=canvasOf(512,224),c=q.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,512,224);c.fillStyle='#dff3ff';c.textAlign='center';c.textBaseline='middle';c.font='700 120px Racing,sans-serif';c.fillText('25',256,104);c.font='700 26px Racing,sans-serif';c.fillText('KM/H',256,186);c.fillStyle='#5fe08c';for(let i=0;i<5;i++)c.fillRect(52+i*17,92,12,34);c.fillStyle='#f5701c';c.fillRect(392,92,64,34);const t=new T.CanvasTexture(q);t.colorSpace=T.SRGBColorSpace;return t})();
 const gloss=keep(new T.MeshPhysicalMaterial({color:0x050608,roughness:.07,clearcoat:1,emissive:0xffffff,emissiveMap:this.g2Glass,emissiveIntensity:.55}));
 const glass=add(new T.PlaneGeometry(.164,.074),gloss,steer);glass.position.set(0,H+.0395,-.004);glass.rotation.x=-PI/2+.62;
 box(m.black,0,H+.035,.006,.172,.006,.08,steer,.62);box(m.black,0,H-.012,.012,.12,.03,.05,steer);
 const strip=pts=>{for(let i=0;i<pts.length-1;i++){const a=new T.Vector3(pts[i][0],H+pts[i][1],-pts[i][2]),b=new T.Vector3(pts[i+1][0],H+pts[i+1][1],-pts[i+1][2]),q=add(new T.BoxGeometry(a.distanceTo(b),.0085,.004),i===1||i===2?m.lamp:m.alloy,steer);q.position.copy(a).lerp(b,.5);q.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),b.sub(a).normalize());q.castShadow=false}};
 strip([[-.09,.002,.053],[-.074,-.031,.06],[0,-.041,.095],[.074,-.031,.06],[.09,.002,.053]]);
 for(const k of [-1,1])hose(m.black,[[k*.15,H+.004,.03],[k*.115,H-.022,.05],[k*.06,H-.03,.03]],.0036,steer);
 this.g2Strap??=(()=>{const q=canvasOf(64,320),c=q.getContext('2d');c.fillStyle='#14151a';c.fillRect(0,0,64,320);c.translate(50,18);c.rotate(PI/2);factoryArt.blocky(c,'KuKirin',0,0,36,'#f5551c',1.5);const t=new T.CanvasTexture(q);t.colorSpace=T.SRGBColorSpace;return t})();
 const web=keep(new T.MeshStandardMaterial({map:this.g2Strap,roughness:.85,side:T.DoubleSide}));
 const path=new T.CatmullRomCurve3([[-.036,-.03,.036],[-.046,-.1,.046],[-.05,-.165,.05],[-.044,-.188,.04],[-.04,-.165,.026],[-.036,-.09,.026],[-.032,-.03,.026]].map(([x,y,z])=>new T.Vector3(x,H+y,-z))),P=[],U=[],I=[];
 for(let i=0;i<=40;i++){const p=path.getPoint(i/40);for(const e of [-1,1]){P.push(p.x+e*.0125,p.y,p.z+e*.003);U.push(e<0?0:1,1-(i/40*2%1))}if(i<40){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2)}}
 const ribbon=new T.BufferGeometry();ribbon.setAttribute('position',new T.Float32BufferAttribute(P,3));ribbon.setAttribute('uv',new T.Float32BufferAttribute(U,2));ribbon.setIndex(I);ribbon.computeVertexNormals();add(ribbon,web,steer)
};
