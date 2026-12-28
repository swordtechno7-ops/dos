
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
 g2(c){
  const o='#ff8a1f';
  for(const y of [350,480]){const x=y<400?70:560;c.fillStyle=o;c.fillRect(x,y+34,150,62);this.word(c,'G2',x+36,y+68,64,'#4b4f52');this.pixels(c,x+150,y+34,250,62,o,5)}
  this.word(c,'KuKirin G2',170,706,120,o,2);this.pixels(c,760,640,220,130,o,9,-1);
  this.pixels(c,20,832,300,90,o,3);this.pixels(c,540,832,300,90,o,4);
  c.fillStyle=o;c.fillRect(60,60,90,14);c.fillRect(860,60,90,14)
 },
 g3(c){c.fillStyle='#121416';c.fillRect(0,612,1024,188);this.word(c,'SEGWAY',330,706,92,'#e9edf0',10);for(const y of [350,480]){c.fillStyle='#15181a';c.fillRect(0,y+68,1024,52)}},
 xiaomi(c){this.word(c,'MI PRO 2',560,706,64,'#c9ced2',6)},
 max(c){this.word(c,'ninebot',520,706,100,'#e9edf0',4);c.fillStyle='#f2c314';c.fillRect(960,612,18,188);for(const y of [350,480])this.word(c,'MAX',420,y+62,64,'#e9edf0',4)},
 dualtron(c){this.word(c,'DUALTRON',230,706,104,'#35b6ff',8);for(const y of [350,480])this.word(c,'THUNDER 2',330,y+60,70,'#dfe8ee',6)}
};
ScooterRig.prototype.build=function(id){
 const T=THREE,s=scooterSpecs[id],skin=this.texture(id),m={...this.mats},g=new T.Group(),steer=new T.Group();
 for(const k of ['accent','glow']){m[k]=this.mats[k].clone()}
 m.accent.color.setHex(s.accent);m.glow.emissive.setHex(s.accent);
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
 const grip=skin.clone();grip.roughness=.93;grip.clearcoat=0;grip.metalness=0;grip.envMapIntensity=.4;
 const deckTop=(z0,z1,y,w)=>{const q=add(new T.PlaneGeometry(w,z1-z0,1,1),grip);q.rotation.x=-PI/2;q.position.set(0,y,-(z0+z1)/2);const u=q.geometry.attributes.uv,p=q.geometry.attributes.position;for(let i=0;i<4;i++)u.setXY(i,(8+1008*(.5-p.getY(i)/(z1-z0)))/1024,1-(170+p.getX(i)/w*324)/1024);return q};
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
  if(look.motor){cyl(m.dark,rim,W*.8);cyl(m.black,rim*.8,W*.96);cyl(m.dark,rim*.34,W*1.04);for(let i=0;i<6;i++){const a=i*TAU/6;for(const k of [-1,1]){const b=cyl(m.alloy,.0035,.004,k*W*.485,8);b.position.y=cos(a)*rim*.62;b.position.z=sin(a)*rim*.62}}}
  else{
   const ring=put(new T.TorusGeometry(rim*.94,rim*.085,10,40),m.dark);ring.rotation.y=PI/2;ring.scale.z=2;
   cyl(m.black,rim*.27,W*.8);
   for(let i=0;i<5;i++){const a=i*TAU/5;for(const k of [-.16,.16]){const q=put(new T.BoxGeometry(W*.46,rim*.72,rim*.085),m.black);q.position.set(0,cos(a+k*.8)*rim*.58,sin(a+k*.8)*rim*.58);q.rotation.x=a+k*.35}}
  }
  // Slotted brake disc.
  const x=look.disc*(W/2+.006),face=new T.RingGeometry(rim*.34,rim*.72,40,1),d=put(face,m.steel??=new T.MeshStandardMaterial({color:0xb9c0c6,roughness:.28,metalness:.95,side:T.DoubleSide}));d.rotation.y=PI/2;d.position.x=x;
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
 const stem=(square,from=0,to=H-.01)=>{
  const a=s.stem,geo=square?new T.BoxGeometry(a*1.7,to-from,a*2,1,1,1):new T.CylinderGeometry(a*.94,a,to-from,26,1),q=add(geo,skin,steer);q.position.y=(from+to)/2;
  const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;
  for(let i=0;i<u.count;i++){
   const f=p.getY(i)/(to-from)+.5,ends=square&&abs(n.getZ(i))>.7,k=Math.sign(n.getX(i))||1,v=ends?p.getX(i)*Math.sign(-n.getZ(i))/(1.700*a):k*p.getZ(i)/(2*a);
   // Dark front and back faces keep the lettering on the sides.
   const down=s.words==='down',x=down?1-f:f,w=down?v:-v;
   u.setXY(i,ends?.004:(8+1008*x)/1024,1-(706+w*172)/1024)
  }
  return q
 };
 const bars=(o={})=>{
  const sweep=o.sweep||0,rise=o.rise||0,tip=k=>[k*s.barW,H+rise,-sweep],inner=k=>[k*.05,H,0];
  hose(m.black,[tip(-1),[-s.barW*.55,H+rise,-sweep*.6],inner(-1),inner(1),[s.barW*.55,H+rise,-sweep*.6],tip(1)],.0135,steer,40);
  for(const k of [-1,1]){
   rod(m.rubber,[k*(s.barW-.125),H+rise,-sweep*.8],[k*s.barW,H+rise,-sweep],.0195,steer);
   for(let i=0;i<9;i++)disc(m.black,k*(s.barW-.115+i*.0125),H+rise,-sweep*(.8+i*.02),.0204,.0035,steer);
   disc(o.caps||m.black,k*(s.barW+.004),H+rise,-sweep,.0215,.009,steer);
   box(m.black,k*(s.barW-.152),H+rise-.004,.012,.03,.032,.04,steer);
   hose(m.black,[[k*(s.barW-.15),H+rise-.008,.03],[k*(s.barW-.1),H+rise-.014,.052],[k*(s.barW-.02),H+rise-.022,.046-sweep]],.0052,steer,14)
  }
  box(m.accent,s.barW-.142,H+rise+.013,-.018,.022,.008,.02,steer)
 };
 const lampAt=(y,z,w,h)=>{box(m.black,0,y,z,w+.014,h+.014,.034,steer);const q=box(m.lamp,0,y,z+.0185,w,h,.003,steer);q.castShadow=false};
 const screen=(y,z,w,d,tilt=-.5)=>{box(m.black,0,y,z,w+.02,.022,d+.018,steer,tilt);const q=box(m.screen,0,y+.0115,z-.005,w,.003,d,steer,tilt);q.castShadow=false};
 const kick=z=>{rod(m.alloy,[-s.deck[1]/2+.01,s.deck[2]-s.deck[3]-.004,z],[-s.deck[1]/2-.012,s.deck[2]-s.deck[3]-.012,z-.13],.0065);rod(m.black,[-s.deck[1]/2+.02,s.deck[2]-s.deck[3]+.012,z+.01],[-s.deck[1]/2,s.deck[2]-s.deck[3]-.008,z-.015],.011)};
 const [,dw,dy,dt]=s.deck,X=dw/2;let front,rear;
 if(id==='g2'){
  // Deck case with a flat grey flank, then the angled neck plate.
  plate([[.15,dy],[.13,dy-dt],[-.305,dy-dt],[-.33,dy-dt+.02],[-.33,dy]],dw,skin,0,g,flank);deckTop(-.325,.145,dy+.0075,dw*.94);
  box(m.black,0,dy-dt-.004,-.09,dw*.8,.012,.38);
  plate([[.345,.45],[.29,.45],[.165,.255],[.15,dy-dt+.005],[.205,dy-dt],[.232,.225],[.345,.385]],.058,skin,0,g,plain,.007);
  rod(m.alloy,[0,.375,headZ+.012],[0,.462,headZ],.031);for(let i=0;i<7;i++)rod(m.dark,[0,.385+i*.01,headZ+.012],[0,.387+i*.01,headZ+.012],.0318);
  for(const k of [-1,1]){
   plate([[.405,.372],[.29,.372],[.215,.262],[.2,.215],[.245,.205],[.3,.285],[.36,.315],[.405,.34]],.012,m.black,k*.046,fork);
   plate([[.462,.142],[.448,.106],[.415,.112],[.215,.186],[.196,.205],[.205,.232],[.232,.236]],.016,skin,k*.062,fork,arm);
   disc(m.black,k*.074,.127,B,.013,.012,fork);disc(m.black,k*.073,.213,.216,.015,.012,fork);disc(m.dark,k*.053,.305,.27,.010,.010,fork);
   plate([[-.285,.2],[-.3,.164],[-.42,.106],[-.456,.112],[-.462,.142],[-.36,.196],[-.32,.212]],.016,skin,k*.064,g,arm);
   disc(m.black,k*.076,.127,-B,.013,.012);disc(m.black,k*.076,.188,-.305,.013,.012)
  }
  box(m.black,0,.355,.35,.1,.05,.09,fork);spring([0,.325,.335],[0,.225,.255],.021,fork);
  plate([[.505,.342],[.4,.336],[.335,.292],[.33,.286],[.4,.328],[.505,.336]],.088,m.black,0,fork,null,.0015);
  // Raised, ribbed footrest and grey tail guard.
  plate([[-.2,.262],[-.4,.322],[-.43,.322],[-.43,.308],[-.4,.304],[-.2,.244]],.165,m.black);
  for(let i=0;i<6;i++)box(m.dark,0,.2725+i*.0092,-.225-i*.0305,.13,.004,.012,g,.29);
  box(m.black,0,.236,-.262,.1,.045,.075);for(const k of [-1,1])plate([[-.3,.285],[-.38,.312],[-.4,.3],[-.35,.22],[-.31,.2]],.006,skin,k*.052,g,plain);
  guard(skin,-B,72,164,.082);plate([[-.545,.215],[-.565,.21],[-.6,.13],[-.592,.128]],.08,skin,0,g,plain,.002);
  const q=box(m.red,0,.2,-B-.142,.05,.022,.01,g,.45);q.castShadow=false;
  // Folding joint with its latch, square stem, hooded display and strap.
  box(m.black,0,.045,0,.056,.1,.066,steer);box(m.dark,0,.06,.036,.022,.12,.012,steer);rod(m.alloy,[-.034,.03,-.008],[.034,.03,-.008],.0065,steer);
  stem(true,.09);bars({rise:.012,sweep:.03});
  plate([[.105,H-.012],[.098,H+.03],[.052,H+.088],[.018,H+.092],[-.05,H+.052],[-.056,H+.012],[-.02,H-.03],[.06,H-.036]],.118,m.black,0,steer,null,.016);
  const led=box(m.lamp,0,H+.012,.105,.082,.013,.012,steer);led.castShadow=false;
  const face=box(m.screen,0,H+.058,-.022,.074,.003,.052,steer,.52);face.castShadow=false;
  hose(m.black,[[.03,H-.03,-.02],[.045,H-.11,-.035],[.036,H-.21,-.035],[.024,H-.12,-.03],[.024,H-.04,-.02]],.0055,steer);box(m.accent,.041,H-.15,-.037,.004,.09,.012,steer);
  for(const k of [-1,1])hose(m.black,[[k*.07,H-.002,.02],[k*.04,H-.09,.055],[k*.012,H-.2,.034],[k*.01,.16,.034]],.004,steer);
  front=wheel(fork,B,{knob:true,disc:-1});rear=wheel(g,-B,{knob:true,motor:true,disc:1});kick(-.16)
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
  plate([[.045,H+.012],[-.035,H+.012],[-.03,H-.1],[.03,H-.1]],.07,m.black,0,steer,null,.012);bars({sweep:.045});screen(H+.028,.012,.09,.05,.3);lampAt(H-.085,.062,.04,.032);
  for(const k of [-1,1]){hose(m.accent,[[k*.13,H-.004,.03],[k*.1,H-.09,.075],[k*.045,H-.2,.06],[k*.016,H-.27,.036]],.0032,steer);const w=box(m.amber??=new T.MeshStandardMaterial({color:0xff8a10,emissive:0xff7a00,emissiveIntensity:.8}),k*(s.barW+.01),H,-.045,.004,.016,.016,steer);w.castShadow=false}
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
  hose(m.accent,[[-.1,H,.02],[-.07,H-.12,.06],[-.015,H-.34,.034],[-.012,.1,.03]],.0032,steer);rod(m.alloy,[-.075,H+.012,0],[-.075,H+.03,0],.014,steer);
  front=wheel(fork,B,{motor:true,disc:-1});rear=wheel(g,-B,{disc:1});kick(.02)
 }else if(id==='max'){
  plate([[.265,dy],[.285,dy-.035],[.24,dy-dt],[-.285,dy-dt],[-.315,dy-dt+.025],[-.315,dy]],dw,skin,0,g,flank,.014);deckTop(-.3,.235,dy+.016,dw*.86);
  plate([[.405,.44],[.335,.44],[.2,.235],[.19,dy-.03],[.28,dy-.03],[.315,.19],[.405,.32]],.076,skin,0,g,plain,.018);
  box(m.accent,0,dy-.028,.284,.05,.012,.01);
  for(const k of [-1,1]){plate([[.462,.142],[.458,.11],[.425,.108],[.36,.27],[.365,.31],[.41,.31]],.018,m.dark,k*.05,fork,null,.006);disc(m.black,k*.062,R,B,.013,.005,fork);
   plate([[-.28,.185],[-.28,.125],[-.42,.106],[-.458,.11],[-.458,.144],[-.42,.152]],.016,m.dark,k*.05,g,null,.005);disc(m.black,k*.061,R,-B,.013,.005)}
  box(m.dark,0,.3,.385,.118,.036,.07,fork);guard(m.dark,B,10,135,.07,fork,.014);guard(m.dark,-B,50,172,.072,g,.014);
  const q=box(m.red,0,.225,-B-.105,.05,.026,.012,g,.6);q.castShadow=false;
  box(m.dark,0,.035,0,.066,.09,.066,steer);box(m.accent,0,.085,.034,.03,.012,.012,steer);box(m.black,0,.05,-.04,.034,.08,.016,steer);
  stem(false,.07);bars();plate([[.04,H+.018],[-.036,H+.018],[-.036,H-.045],[.03,H-.05]],.058,m.black,0,steer,null,.012);screen(H+.024,.0,.04,.04,.1);lampAt(H-.09,.045,.034,.03);
  hose(m.black,[[-.12,H,.02],[-.08,H-.12,.06],[-.012,H-.3,.036],[-.01,.12,.036]],.0038,steer);
  front=wheel(fork,B,{disc:-1});rear=wheel(g,-B,{motor:true,disc:1});kick(.04)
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
  bars({rise:.02,sweep:.025});box(m.dark,0,H+.004,0,.086,.044,.056,steer);
  plate([[.03,H+.028],[-.052,H+.046],[-.052,H+.034],[.03,H+.014]],.078,m.black,.12,steer,null,.005);const q=box(m.screen,.12,H+.0425,-.012,.06,.002,.05,steer,.22);q.castShadow=false;
  lampAt(H-.12,.055,.055,.035);
  for(const k of [-1,1])hose(m.black,[[k*.14,H+.01,.02],[k*.1,H-.12,.075],[k*.02,H-.3,.048],[k*.016,.12,.048]],.0045,steer);
  front=wheel(fork,B,{motor:true,disc:-1});rear=wheel(g,-B,{motor:true,disc:1});kick(-.05)
 }
 const model={g,steer,rear,front,s,H,headY,headZ,rake,B};
 this.models.set(id,model);this.pitcher.add(g);return model
};
