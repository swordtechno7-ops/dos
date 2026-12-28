
"use strict";
// Electric scooters. Sizes follow the manufacturers' figures: wheel radius r,
// tyre width w, wheelbase, deck, bar height, plus what each motor can do.
const scooterSpecs={
 g2:{name:'KuKirin G2',r:.127,w:.075,base:.86,deck:[.52,.2,.2,.075],bar:1.19,barW:.29,stem:.027,spring:true,accent:0xf46a12,power:3.7,brake:6.6,range:55,lift:1},
 xiaomi:{name:'Xiaomi Pro 2',r:.108,w:.052,base:.84,deck:[.5,.15,.155,.055],bar:1.13,barW:.215,stem:.024,accent:0xd2202f,power:2.1,brake:5.4,range:45,lift:.86},
 max:{name:'Ninebot Max G30',r:.127,w:.062,base:.88,deck:[.52,.172,.175,.075],bar:1.17,barW:.235,stem:.031,accent:0xf2c314,power:2.3,brake:5.8,range:65,lift:.88},
 dualtron:{name:'Dualtron Thunder 2',r:.143,w:.108,base:.94,deck:[.56,.265,.225,.105],bar:1.25,barW:.33,stem:.034,spring:true,twin:true,accent:0x18a8ff,power:6.6,brake:8.4,range:170,lift:1.18}
};
function riding(){const v=ride();return v?.scooter?scooterSpecs[v.scooter]:null}
const WHEELIE_MAX=1.3,WHEELIE_BALANCE=.86;
function setupScooter(r,kind){
 r.scooter=scooterSpecs[kind];Object.assign(r.you,{slim:true,lean:0,wheelie:0,wheelieRate:0,fall:0,crouch:0});
 r.airTime=0;r.airPay=0;r.airGood=0;r.wheelies=0
}
function rideScooter(r,dt,input){
 const c=r.you,s=r.scooter,p=c.ground,v=c.v;
 r.clock+=dt;r.steerInput(dt,input);
 for(const k of ['hitTimer','passTime','impactCool','flash'])r[k]=max(0,r[k]-dt);
 r.impact=max(0,r.impact-2.15*dt);
 let gas=clamp(+input.gas||0),brake=clamp(+input.brake||0),pull=clamp(+input.hand||0),steer=r.steer;
 if(gas||brake)r.started=true;
 if(r.flow&&r.started)r.flow.move(r,dt);
 if(c.fall>0){c.fall=max(0,c.fall-dt);c.downTime+=dt;gas=pull=steer=0;brake=.55;if(!c.fall){c.lean=0;r.impactCool=1.2}}
 // Push backwards with a foot after a full stop.
 r.stopFor=v<.12&&brake>.5&&!gas&&!c.fall?r.stopFor+dt:0;
 if(r.stopFor>.3)r.rev=true;
 if(r.rev&&(gas>0||!brake)){r.rev=false;c.v=0}
 const rev=r.rev,sign=rev?-1:1,wheelie=c.wheelie;
 r.throttle=approach(r.throttle,rev?0:brake?0:gas,gas>r.throttle?9:18,dt);
 c.brake=approach(c.brake,rev?0:brake,16,dt);c.hand=0;
 const top=r.topSpeed,power=rev?1.6*(1-v/1.4):r.throttle*s.power*(1-smooth(top*.78,top*1.07,v));
 const drag=.16+.0032*v*v+(r.throttle<.05?.42:0)+.9*r.off*smooth(1,6,v);
 const slope=9.81*(p.grade*cos(c.path)+p.bank*sin(c.path));
 const grip=wheelie>.05?.42:1;
 const acc=power-(v>.03||power>0?drag:0)-c.brake*s.brake*grip-sign*slope*(v>.4||power>0?1:.0);
 c.v=clamp(v+acc*dt,0,rev?1.5:top*1.12);
 if(c.v<.05&&!r.throttle&&!rev)c.v=0;
 // The rider leans into the bend. Lateral grip sets the tightest line.
 const agile=(wheelie>.05?.55:1)*(1-.25*r.off),k=steer*min(.66,7.4/(c.v*c.v+5.5))*agile;
 c.rack=approach(c.rack,atan2(s.base*k,1),18,dt);
 c.yawRate=approach(c.yawRate,sign*c.v*tan(c.rack)/s.base,16,dt);
 c.path=c.angle=c.angle+c.yawRate*dt;c.slip=0;
 const lateral=c.yawRate*c.v;
 if(c.fall>0)c.lean=approach(c.lean,c.fallSide*1.36*smooth(0,.35,c.fall),9,dt);
 else c.lean=approach(c.lean,clamp(atan2(lateral,9.81)*.92,-.66,.66),9,dt);
 // A light hand keeps the scooter parallel to a street when not steering.
 const bearing=r.street.angle,line=bearing+Math.round((c.path-bearing)/PI)*PI;
 const assist=(1-r.off)*(1-smooth(.018,.4,abs(steer)))*smooth(.2,.04,abs(c.path-line))*smooth(3,9,v)*(r.skill?.5:1);
 c.path=c.angle+=(line-c.path)*(1-exp(-dt*1.7*assist));
 ridingWheelie(r,dt,gas,brake,pull);
 let x=p.x+(v+c.v)*.5*dt*sign*sin(c.path)+r.knock*dt,z=p.z+(v+c.v)*.5*dt*sign*cos(c.path);
 r.knock*=exp(-dt*5);
 if(r.flow)[x,z]=r.flow.resolve(r,x,z,dt);
 [x,z]=r.constrain(x,z,dt);
 c.ground=vakeFrame(x,z);c.ground.y+=r.curbLift;
 const moved=hypot(x-p.x,z-p.z);c.s+=moved;r.travelled+=moved;c.dx=sign*c.v*sin(c.path);
 c.spinFront=((c.spinFront||0)+dt*sign*c.v/s.r*(wheelie>.05?.3:1))%TAU;c.spinRear=((c.spinRear||0)+dt*sign*c.v/s.r)%TAU;
 suspension(c,dt,lateral,sign*acc);
 c.crouch=approach(c.crouch,clamp(.2+.75*smooth(.5,1,v/top)+.5*abs(c.lean)+.5*c.brake),6,dt);
 c.gear=rev?'R':'E';c.rpm=1000+7300*clamp(v/top);
 r.battery=max(1,100-r.travelled/(s.range*10));
 r.skid=approach(r.skid,c.brake>.8&&v>5&&!c.fall?.36:c.fall>0&&v>1?.5:0,12,dt);r.sliding=false;
 const last=r.traces.at(-1);
 if(r.skid>.2&&v>2&&(!last||c.s-last.s>.47))r.traces.push({...rubberMark(c,r.skid*.6,r.clock),origin:c.ground});
 while(r.traces.length&&(r.traces.length>156||r.clock-r.traces[0].t>6.5))r.traces.shift();
 r.mount=approach(r.mount,c.path,7.5,dt);r.nose=approach(r.nose,c.angle,14,dt);
 r.slope=approach(r.slope,c.ground.grade*cos(r.mount)+c.ground.bank*sin(r.mount),6.8,dt);
 r.liftCam=approach(r.liftCam,.22*smooth(.1,.9,c.wheelie),4,dt);r.scrape?.(v,dt)
}
// Hold Space to pull the bars back, let go before the balance point. Falling
// off loses the money. Landing it banks the lot.
function ridingWheelie(r,dt,gas,brake,pull){
 const c=r.you,s=r.scooter;
 if(c.fall>0){c.wheelie=approach(c.wheelie,0,10,dt);return}
 if(c.wheelie<=0){
  c.wheelie=0;c.wheelieRate=0;
  if(!(pull>.3&&c.v>1.7&&gas>.05&&!brake&&!r.rev))return;
  c.wheelieRate=1.55;c.wheelie=.001;r.airTime=r.airPay=r.airGood=0
 }
 const lift=pull>.3?(4.5+gas*.6)*s.lift:-2.3+gas*.35;
 const a=lift+5.3*(c.wheelie-WHEELIE_BALANCE)-9*brake-(c.v<1?4:0);
 c.wheelieRate=(c.wheelieRate+a*dt)*exp(-2.5*dt);c.wheelie+=c.wheelieRate*dt;
 if(c.wheelie>=WHEELIE_MAX){scooterCrash(r,'Looped out',-Math.sign(r.steer)||1);return}
 if(c.wheelie>.2){
  const good=c.wheelie/WHEELIE_MAX>.38&&c.wheelie/WHEELIE_MAX<.72;
  r.airTime+=dt;if(good)r.airGood+=dt;
  r.airPay+=dt*.013*(good?1.7:.6)*clamp(c.v/7,.35,2)*min(3,1+r.airTime/7)*(r.police?.active?1.5:1)
 }
 if(c.wheelie<=0){
  c.wheelie=c.wheelieRate=0;c.heaveRate-=.35;
  if(r.airTime>.7){
   pay(r.airPay,'Wheelie '+r.airTime.toFixed(1)+' s');r.event('coin',1);r.wheelies++;
   if(r.airTime>(settings.bestWheelie||0)){if(settings.bestWheelie)r.message('New best wheelie  ·  '+r.airTime.toFixed(1)+' s',2);settings.bestWheelie=r.airTime}
   r.police?.crime(.05)
  }
  r.airTime=r.airPay=0
 }
}
function scooterCrash(r,why,side=1){
 const c=r.you;if(c.fall>0||r.impactCool>0&&why!=='Looped out')return;
 c.fall=2.3;c.downTime=0;c.fallSpeed=c.v;c.fallSide=side;c.wheelieRate=0;
 if(r.airPay>.01)coinPop('Wheelie lost  ·  '+gel(r.airPay),true);
 r.airTime=r.airPay=0;c.v*=.62;r.contact(.6,side);r.event('metal',.4);r.hits++;r.message(why,1.7);
 r.scatter(c.ground.x,c.ground.y,c.ground.z,c.v*sin(c.path),c.v*cos(c.path),.5,side)
}
function scooterHit(r,dx,dz,power,other){
 if(r.impactCool>0||r.you.fall>0)return;
 const c=r.you,side=Math.sign(dx*cos(c.angle)-dz*sin(c.angle))||1;
 if(power>(other?.27:.19)){scooterCrash(r,other?other.police?'Knocked down by the police':'Hit a car':'Crashed',-side);return}
 r.contact(power*.8,side);r.impactCool=.5;r.knock=0;c.heaveRate+=power*.4;
 if(c.wheelie>.1)scooterCrash(r,'Lost balance',-side)
}

// ---------------------------------------------------------------- appearance
// One 1024 px sheet wraps the whole scooter: deck, sides, stem and guards.
const wrapZones=[['Deck',0,0,1024,340],['Sides',0,360,1024,180],['Stem',0,560,1024,220],['Guards',0,800,1024,224]];
const wrapKey=id=>storeKey+'.wrap.'+id;
const wraps={};
function wrapFor(id){
 if(wraps[id])return wraps[id];
 const art=canvasOf(1024,1024),sheet=canvasOf(1024,1024),w=wraps[id]={id,art,sheet,version:0,paint:-1};
 let saved=null;try{saved=localStorage.getItem(wrapKey(id))}catch(e){}
 if(saved?.startsWith('data:image/')){const im=new Image();im.onload=()=>{art.getContext('2d').drawImage(im,0,0,1024,1024);w.paint=-1;showcase.dirty=true;dirty=true};im.src=saved}
 return w
}
function dressWrap(w,paint){
 if(w.paint===paint)return false;
 const c=w.sheet.getContext('2d');w.paint=paint;w.version++;
 c.globalAlpha=1;c.fillStyle=finishes[paint][1];c.fillRect(0,0,1024,1024);
 // Grip tape with a painted border under the drawing.
 c.fillStyle='#17191c';c.fillRect(26,22,972,296);
 const rand=rng(71);c.fillStyle='#ffffff12';for(let i=0;i<2600;i++)c.fillRect(rand(26,996),rand(22,316),2,2);
 c.drawImage(w.art,0,0);
 return true
}
function saveWrap(id){
 const w=wraps[id];if(!w)return;
 // Half size keeps the save small.
 const small=canvasOf(512,512);small.getContext('2d').drawImage(w.art,0,0,512,512);
 const px=small.getContext('2d').getImageData(0,0,512,512).data;let any=false;for(let i=3;i<px.length;i+=4)if(px[i]){any=true;break}
 try{any?localStorage.setItem(wrapKey(id),small.toDataURL('image/png')):localStorage.removeItem(wrapKey(id))}catch(e){coinPop('This browser could not save the drawing',true)}
}
class ScooterRig{
 constructor(stage){
  const T=THREE;this.stage=stage;
  this.frame=new T.Group();this.leaner=new T.Group();this.pitcher=new T.Group();this.frame.add(this.leaner);this.leaner.add(this.pitcher);
  this.shadow=new T.Mesh(new T.PlaneGeometry(.9,1.9),new T.MeshBasicMaterial({map:stage.maps.shade,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
  this.shadow.rotation.x=-PI/2;this.shadow.position.y=.018;this.frame.add(this.shadow);
  const std=(color,roughness,metalness=0,o={})=>new T.MeshStandardMaterial({color,roughness,metalness,...o});
  this.mats={black:std(0x15171a,.5,.35),rubber:std(0x101112,.92),alloy:std(0xaab0b6,.32,.85),dark:std(0x24272b,.42,.6),
   accent:std(0xff6600,.4,.2),red:std(0x3a0505,.3,0,{emissive:0xff1408,emissiveIntensity:2}),lamp:std(0xffffff,.2,0,{emissive:0xfff2dc,emissiveIntensity:4}),
   glow:std(0x111111,.3,0,{emissive:0x18a8ff,emissiveIntensity:3}),screen:std(0x020304,.2,0,{emissive:0x7de8ff,emissiveIntensity:1.2}),
   hoodie:std(0x2f4a6d,.93),jeans:std(0x1f2a3d,.95),skin:std(0xc99470,.7),shoe:std(0xe8e8e4,.7),sole:std(0xf7f7f5,.8),helmet:std(0x16181b,.24,.15),visor:std(0x07090c,.08,.6),pack:std(0x23262b,.9),strap:std(0xf0a010,.8)};
  this.models=new Map();this.rider=new Rider(this.mats);this.leaner.add(this.rider.root);
  stage.scene.add(this.frame)
 }
 texture(id){
  const w=wrapFor(id);
  if(!w.map){w.map=new THREE.CanvasTexture(w.sheet);w.map.colorSpace=THREE.SRGBColorSpace;w.map.anisotropy=8;w.seen=-1}
  dressWrap(w,playerPaint());
  if(w.seen!==w.version){w.map.needsUpdate=true;w.seen=w.version}
  w.skin??=new THREE.MeshPhysicalMaterial({map:w.map,roughness:.34,metalness:.12,clearcoat:.8,clearcoatRoughness:.16,side:THREE.DoubleSide});
  w.skin.roughness=playerPaint()===8?.8:.34;w.skin.clearcoat=playerPaint()===8?0:.8;
  return w.skin
 }
 build(id){
  const T=THREE,s=scooterSpecs[id],m={...this.mats,skin2:this.texture(id)},g=new T.Group(),steer=new T.Group();
  m.accent=this.mats.accent.clone();m.accent.color.setHex(s.accent);m.glow=this.mats.glow.clone();m.glow.emissive.setHex(s.accent);
  const B=s.base/2,[dl,dw,dy,dt]=s.deck,R=s.r,W=s.w;
  const put=(geo,mat,x,y,z,parent=g)=>{const q=new T.Mesh(geo,mat);q.position.set(x,y,-z);q.castShadow=q.receiveShadow=true;parent.add(q);return q};
  const box=(mat,x,y,z,w,h,d,parent=g)=>put(new T.BoxGeometry(w,h,d),mat,x,y,z,parent);
  const rod=(mat,a,b,r,parent=g,r2=r)=>{
   const A=new T.Vector3(a[0],a[1],-a[2]),C=new T.Vector3(b[0],b[1],-b[2]),v=C.clone().sub(A);
   const q=new T.Mesh(new T.CylinderGeometry(r2,r,v.length(),16),mat);q.position.copy(A).lerp(C,.5);q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());q.castShadow=true;parent.add(q);return q
  };
  const uv=(q,fn)=>{const a=q.geometry.attributes,n=a.uv;for(let i=0;i<n.count;i++){const [u,v]=fn(a.position.getX(i),a.position.getY(i),a.position.getZ(i),n.getX(i),n.getY(i),i);n.setXY(i,u/1024,1-v/1024)}n.needsUpdate=true;return q};
  // Deck: a rounded slab. The top uses the first zone, the edges the second.
  const plan=new T.Shape(),c=.045,X=dw/2,L=dl/2;
  plan.moveTo(-X+c,-L);plan.lineTo(X-c,-L);plan.quadraticCurveTo(X,-L,X,-L+c);plan.lineTo(X,L-c);plan.quadraticCurveTo(X,L,X-c,L);plan.lineTo(-X+c,L);plan.quadraticCurveTo(-X,L,-X,L-c);plan.lineTo(-X,-L+c);plan.quadraticCurveTo(-X,-L,-X+c,-L);
  const slab=new T.ExtrudeGeometry(plan,{depth:dt-.012,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:6});slab.rotateX(-PI/2);
  const normals=slab.attributes.normal,deck=new T.Mesh(slab,m.skin2);
  uv(deck,(x,y,z,_,__,i)=>normals.getY(i)>.7?[512-z/dl*1010,170+x/dw*336]:normals.getY(i)<-.7?[4,900]:[512-z/dl*1010*Math.sign(x||1),540-(y/dt)*176]);
  deck.position.set(0,dy-dt+.006,0);deck.castShadow=deck.receiveShadow=true;g.add(deck);
  if(s.twin||id==='g2')for(const q of [-1,1])box(m.glow,q*(X+.007),dy-dt*.72,0,.005,.012,dl*.8);
  box(m.black,0,dy-dt-.006,0,dw*.82,.016,dl*.9);
  // Wheels: tyre, rim, hub motor and disc.
  const wheel=(parent,z,y)=>{
   const spin=new T.Group();spin.position.set(0,y,-z);parent.add(spin);
   const tyre=new T.Mesh(new T.TorusGeometry(R-W*.42,W*.42,14,36),m.rubber);tyre.rotation.y=PI/2;tyre.scale.z=1.1;tyre.castShadow=true;spin.add(tyre);
   for(let i=0;i<30;i++){const q=new T.Mesh(new T.BoxGeometry(W*.62,.005,.012),m.rubber),a=i*TAU/30;q.position.set(0,cos(a)*(R-.001),sin(a)*(R-.001));q.rotation.x=a;spin.add(q)}
   const cyl=(mat,r,w,x=0)=>{const q=new T.Mesh(new T.CylinderGeometry(r,r,w,28),mat);q.rotation.z=PI/2;q.position.x=x;spin.add(q)};
   cyl(m.dark,R-W*.72,W*.62);cyl(m.black,R*.52,W*.9);cyl(m.alloy,.016,W+.05);cyl(m.alloy,R*.6,.003,W*.62);
   for(let i=0;i<6;i++){const a=i*TAU/6,q=new T.Mesh(new T.BoxGeometry(W*.66,R*.32,.014),m.accent);q.position.set(0,cos(a)*R*.6,sin(a)*R*.6);q.rotation.x=a;if(s.spring)spin.add(q)}
   return spin
  };
  const rear=wheel(g,-B,R),fz=B;
  // Rear arms, springs, guard and lamp.
  const guard=(parent,z,y,from,to,back)=>{
   const q=new T.Mesh(new T.CylinderGeometry(R+.022,R+.022,W+.03,24,1,true,from,to-from),m.skin2);
   q.rotation.z=PI/2;q.position.set(0,y,-z);q.castShadow=true;
   uv(q,(x,h,d,u,v)=>[u*500+(back?512:6),806+v*212]);parent.add(q);return q
  };
  for(const q of [-1,1]){
   const x=q*(W/2+.02);
   rod(s.spring?m.accent:m.dark,[x,dy-dt*.55,-L+.03],[x,R,-B],.013);
   if(s.spring){rod(m.alloy,[x,dy+.005,-L+.04],[x,R+.05,-B+.035],.008);
    for(let i=0;i<6;i++){const t=(i+.5)/6,k=put(new T.TorusGeometry(.018,.0045,6,14),m.accent,x,mix(dy+.005,R+.05,t),mix(-L+.04,-B+.035,t));k.rotation.x=PI/2-.5}}
  }
  guard(g,-B,R,PI*.5-1.75,PI*.5+.55,true);
  box(m.red,0,R*2+.012,-B-R*.72,.05,.026,.016);box(m.skin2,0,dy-.02,-L-.03,min(dw*.8,.17),dt*.6,.07);
  // Folding neck, then everything that turns with the bar.
  const headZ=B-.095,headY=dy+.13,rake=.2;
  rod(m.black,[0,dy-dt*.4,L-.02],[0,headY-.04,headZ+.0],.034);rod(m.dark,[0,dy-.01,L-.06],[0,headY-.02,headZ],.024);
  const pivot=new T.Group();pivot.position.set(0,headY,-headZ);pivot.rotation.x=rake;g.add(pivot);pivot.add(steer);
  const H=(s.bar-headY)/cos(rake);
  const collar=new T.Mesh(new T.CylinderGeometry(.04,.043,.09,20),m.dark);collar.position.y=.0;steer.add(collar);
  box(m.accent,0,.055,-.035,.03,.05,.03,steer);
  const post=new T.Mesh(new T.CylinderGeometry(s.stem,s.stem*1.08,H-.02,24,1),m.skin2);post.position.y=H/2;post.castShadow=true;
  uv(post,(x,y,z,u,v)=>[14+v*996,566+((u+.25)%1)*208]);steer.add(post);
  if(s.twin){const led=box(m.glow,0,H*.52,-s.stem-.002,.012,H*.62,.004,steer);led.castShadow=false;const front=box(m.glow,0,H*.52,s.stem+.002,.012,H*.62,.004,steer);front.castShadow=false}
  const bar=new T.Mesh(new T.CylinderGeometry(.0145,.0145,s.barW*2,14),m.black);bar.rotation.z=PI/2;bar.position.y=H;steer.add(bar);
  for(const q of [-1,1]){
   const grip=new T.Mesh(new T.CylinderGeometry(.0205,.0205,.12,14),m.rubber);grip.rotation.z=PI/2;grip.position.set(q*(s.barW-.06),H,0);grip.castShadow=true;steer.add(grip);
   const end=new T.Mesh(new T.CylinderGeometry(.0225,.0225,.01,14),m.accent);end.rotation.z=PI/2;end.position.set(q*(s.barW+.004),H,0);steer.add(end);
   rod(m.alloy,[q*(s.barW-.15),H-.006,.018],[q*(s.barW-.02),H-.02,.05],.005,steer)
  }
  box(m.black,0,H+.014,.005,.075,.03,.06,steer);const screen=box(m.screen,0,H+.0305,.0,.056,.003,.036,steer);screen.castShadow=false;
  const lampY=id==='dualtron'?.12:H-.13;
  const lamp=new T.Mesh(new T.CylinderGeometry(.026,.022,.035,18),m.black);lamp.rotation.x=PI/2;lamp.position.set(0,lampY,-s.stem-.018);steer.add(lamp);
  const lens=new T.Mesh(new T.CircleGeometry(.021,18),m.lamp);lens.rotation.y=PI;lens.position.set(0,lampY,-s.stem-.037);steer.add(lens);
  // The fork reaches the front axle from the raked neck.
  const axle=new T.Vector3(0,R-headY,-(fz-headZ)).applyAxisAngle(new T.Vector3(1,0,0),-rake);
  for(const q of [-1,1]){
   const x=q*(W/2+.022);
   rod(s.spring?m.accent:m.dark,[x*.8,-.02,0],[x,axle.y,-axle.z],.013,steer);
   if(s.spring)for(let i=0;i<6;i++){const t=(i+1)/9,k=new T.Mesh(new T.TorusGeometry(.019,.0045,6,14),m.dark);k.position.set(x*(.8+.2*t),mix(-.02,axle.y,t),mix(0,axle.z,t));k.rotation.x=PI/2;steer.add(k)}
  }
  box(m.dark,0,-.03,.0,W+.075,.03,.05,steer);
  const front=wheel(steer,-axle.z,axle.y);guard(steer,-axle.z,axle.y,PI*.5-.35,PI*.5+1.35,false).rotation.x=-.1;
  rod(m.black,[.012,H-.05,.03],[.02,.02,.045],.0045,steer);
  const model={g,steer,rear,front,s,H,headY,headZ,rake,B};
  this.models.set(id,model);this.pitcher.add(g);return model
 }
 show(c,display=false,first=false){
  const T=THREE,V=T.Vector3,id=ride().scooter;this.texture(id);
  const model=this.models.get(id)||this.build(id),s=model.s;
  for(const q of this.models.values())q.g.visible=q===model;
  const p=display?showroomPlane:c.ground,a=p.a+c.angle,tilt=display?0:p.grade;
  const up=new V(-p.r*p.bank-p.f*tilt,1,-p.f*p.bank+p.r*tilt).normalize();
  const forward=new V(sin(a),display?0:tilt*cos(c.angle)+p.bank*sin(c.angle),-cos(a)).normalize(),right=new V().crossVectors(forward,up).normalize();
  const o=point(p,c.x,.004);
  this.frame.visible=true;this.frame.position.set(o[0],o[1],-o[2]);
  this.frame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,forward.clone().negate()));
  const lean=display?.0:c.lean||0,wheelie=c.wheelie||0,B=model.B;
  this.leaner.rotation.z=-lean;this.leaner.position.set(0,display?0:(c.heave||0)*.6+.03*abs(sin(lean)),0);
  // Pivot around the rear axle.
  this.pitcher.rotation.x=wheelie;
  const y=s.r,z=B;this.pitcher.position.set(0,y-(y*cos(wheelie)-z*sin(wheelie)),z-(y*sin(wheelie)+z*cos(wheelie)));
  model.steer.rotation.y=display?-.24:-(c.rack||0)*1.25;
  model.front.rotation.x=-(c.spinFront||0);model.rear.rotation.x=-(c.spinRear||0);
  this.mats.red.emissiveIntensity=1.6+7*(c.brake||0);
  this.shadow.material.opacity=.8*(1-.45*clamp(wheelie));
  this.rider.root.visible=!display;
  if(!display){this.pitcher.updateMatrix();this.rider.pose(c,model,this.pitcher.matrix,first)}
 }
}
// A standing rider. Hands follow the bar, feet the deck, knees take the rest.
class Rider{
 constructor(m){
  const T=THREE;this.root=new T.Group();this.m=m;this.ball=new T.SphereGeometry(1,18,12);
  const mesh=(geo,mat,parent=this.root)=>{const q=new T.Mesh(geo,mat);q.castShadow=q.receiveShadow=true;parent.add(q);return q};
  const limb=(mat,r1,r2)=>{const q=mesh(new T.CylinderGeometry(r2,r1,1,14),mat),j=mesh(this.ball,mat);j.scale.setScalar(r2*1.01);const u=new T.Vector3(0,1,0),d=new T.Vector3();
   return (a,b)=>{d.subVectors(b,a);const n=d.length();q.position.copy(a).lerp(b,.5);q.scale.set(1,n,1);q.quaternion.setFromUnitVectors(u,d.divideScalar(n||1));j.position.copy(b)}};
  this.arms=[-1,1].map(()=>({upper:limb(m.hoodie,.062,.05),lower:limb(m.hoodie,.05,.036),hand:mesh(this.ball,m.skin)}));
  this.legs=[-1,1].map(()=>({upper:limb(m.jeans,.092,.066),lower:limb(m.jeans,.066,.05),shoe:new T.Group()}));
  for(const l of this.legs){
   const s=mesh(this.ball,m.shoe,l.shoe);s.scale.set(.047,.047,.13);s.position.set(0,.045,-.045);
   const t=mesh(this.ball,m.shoe,l.shoe);t.scale.set(.044,.06,.06);t.position.set(0,.065,.03);
   const u=mesh(new T.BoxGeometry(.088,.022,.265),m.sole,l.shoe);u.position.set(0,.012,-.035);this.root.add(l.shoe)
  }
  // Torso: rings from the hip to the collar, widened at the shoulders.
  const rings=[[0,.0],[.0,.15],[.08,.158],[.2,.15],[.33,.172],[.43,.186],[.49,.165],[.53,.095],[.555,.06]].map(([y,r])=>new T.Vector2(r,y));
  this.torso=new T.Group();this.root.add(this.torso);
  const chest=mesh(new T.LatheGeometry(rings,26),m.hoodie,this.torso);chest.scale.z=.64;
  const hips=mesh(this.ball,m.jeans,this.torso);hips.scale.set(.155,.1,.112);
  const hood=mesh(new T.TorusGeometry(.085,.036,10,20),m.hoodie,this.torso);hood.position.set(0,.53,.025);hood.rotation.x=PI/2+.35;
  const pack=mesh(new T.CapsuleGeometry(.12,.2,6,14),m.pack,this.torso);pack.position.set(0,.29,.165);pack.scale.set(1.12,1,.66);
  const pocket=mesh(new T.CapsuleGeometry(.075,.08,5,12),m.pack,this.torso);pocket.position.set(0,.215,.24);pocket.scale.set(1.1,1,.45);
  const reflect=mesh(new T.BoxGeometry(.17,.016,.006),m.strap,this.torso);reflect.position.set(0,.37,.247);
  this.head=new T.Group();this.root.add(this.head);
  const neck=mesh(new T.CylinderGeometry(.05,.056,.1,12),m.skin,this.head);neck.position.y=-.1;
  const skull=mesh(this.ball,m.skin,this.head);skull.scale.set(.08,.108,.096);skull.position.set(0,.01,-.012);
  const shell=mesh(new T.SphereGeometry(1,26,16,0,TAU,0,PI*.6),m.helmet,this.head);shell.scale.set(.121,.137,.146);shell.position.set(0,.045,.004);
  const visor=mesh(new T.SphereGeometry(1,22,10,PI*1.18,PI*.64,PI*.42,PI*.24),m.visor,this.head);visor.scale.set(.113,.13,.139);visor.position.set(0,.04,-.004);
  const band=mesh(new T.TorusGeometry(.128,.007,6,30),m.strap,this.head);band.rotation.x=PI/2;band.scale.set(.96,1.14,1);band.position.set(0,.03,.004)
 }
 pose(c,model,matrix,first){
  const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,-z),s=model.s,[,dw,dy]=s.deck,q=c.crouch||0,w=c.wheelie||0;
  const on=v=>v.applyMatrix4(matrix);
  const feet=[on(V(-.045,dy+.006,.13)),on(V(.045,dy+.006,-.15))];
  const base=on(V(0,dy,-.05)),back=.09+.3*w;
  const hip=new T.Vector3(.0,base.y+.86-.13*q-.1*w,base.z+back);
  const chestLean=.14+.3*q-.02*w,shoulder=hip.clone().add(new T.Vector3(0,.47*cos(chestLean),-.47*sin(chestLean)));
  this.torso.position.copy(hip);this.torso.rotation.set(-chestLean,-.12,0);
  this.head.position.copy(hip).add(new T.Vector3(0,.665*cos(chestLean),-.62*sin(chestLean)-.02));this.head.rotation.set(-.03,(c.rack||0)*-1.1,(c.lean||0)*.75);
  this.head.visible=this.torso.visible=!first;
  // Grips in the turning frame of the stem.
  const spin=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),model.rake),turn=model.steer.rotation.y;
  const bend=(a,b,l1,l2,pole)=>{
   const d=b.clone().sub(a),n=min(d.length(),(l1+l2)*.997);d.normalize();
   const t=(l1*l1-l2*l2+n*n)/(2*n),h=Math.sqrt(max(0,l1*l1-t*t));
   const o=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
   return [a.clone().addScaledVector(d,t).addScaledVector(o,h),a.clone().addScaledVector(d,n)]
  };
  for(let i=0;i<2;i++){
   const k=i?1:-1,arm=this.arms[i],leg=this.legs[i];
   const grip=new T.Vector3(k*(s.barW-.055),model.H+.012,.012).applyAxisAngle(new T.Vector3(0,1,0),turn).applyQuaternion(spin).add(V(0,model.headY,model.headZ));on(grip);
   const joint=shoulder.clone().add(new T.Vector3(k*.165,-.005,0));
   const [elbow,wrist]=bend(joint,grip,.3,.29,new T.Vector3(k*.6,-.9,.3));
   arm.upper(joint,elbow);arm.lower(elbow,wrist);arm.hand.position.copy(wrist);arm.hand.scale.set(.042,.036,.05);
   const foot=feet[i],ankle=foot.clone().add(new T.Vector3(0,.09,0)),top=hip.clone().add(new T.Vector3(k*.085,-.02,0));
   const [knee,end]=bend(top,ankle,.44,.44,new T.Vector3(k*.35,0,-1));
   leg.upper(top,knee);leg.lower(knee,end);leg.shoe.position.copy(foot);leg.shoe.rotation.set(w,i?-.5:-.12,0)
  }
  // Thrown clear in a crash: over the bars, down, then a slide.
  const t=c.fall>0?c.downTime:0;
  if(t>0){
   const up=c.fall<.5?smooth(0,.5,c.fall):1,d=(c.fallSpeed||0)*.35*min(t,.9)+.5*min(1,t*2);
   const roll=smooth(0,.55,t)*1.5*up;
   this.root.rotation.set(-roll,0,0);this.root.position.set(0,(.17+.55*sin(PI*clamp(t/.55)))*up*smooth(0,.12,t),-d*up)
  }else{this.root.rotation.set(0,0,0);this.root.position.set(0,0,0)}
 }
}
// Plain body for the fallback renderer, in the car mesh format.
function buildScooterLite(style,G){
 const {bar,lathe,oval}=G,s=Object.values(scooterSpecs)[style-30],paint=[1,1,1,1],dark=[0,.03,.034,.04],rubber=[8,.06,.062,.065],cloth=[0,.09,.16,.28],jeans=[0,.05,.07,.12],skin=[0,.7,.45,.32];
 const z0=CG,B=s.base/2,[dl,dw,dy,dt]=s.deck,bz=z0+B-.35;
 bar(paint,[0,dy,z0-dl/2],[0,dy,z0+dl/2],dw,dt);
 for(const z of [-B,B])lathe(rubber,0,[0,s.r,z0+z],[[-s.w/2,s.r*.5],[-s.w/2,s.r],[s.w/2,s.r],[s.w/2,s.r*.5]],14);
 bar(paint,[0,s.r,z0+B],[0,s.bar,bz],.06,.06);bar(dark,[-s.barW,s.bar,bz],[s.barW,s.bar,bz],.04,.04);
 for(const k of [-1,1]){
  bar(jeans,[k*.05,dy+.05,z0-k*.13],[k*.08,dy+.88,z0-.12],.13,.13);
  bar(cloth,[k*.17,dy+1.3,z0-.04],[k*(s.barW-.05),s.bar,bz],.09,.09)
 }
 bar(cloth,[0,dy+.84,z0-.13],[0,dy+1.38,z0-.03],.34,.22);oval(skin,[0,dy+1.53,z0+.02],[.08,.11,.09]);oval(dark,[0,dy+1.58,z0+.01],[.12,.12,.14])
}

// ------------------------------------------------------------ drawing studio
const studio={open:false,color:'#ffffff',size:26,tool:'brush',undo:[],id:null,last:null};
function openStudio(){
 const v=ride();if(!v?.scooter)return;
 studio.id=v.scooter;studio.open=true;studio.undo=[];$('studio').hidden=false;body.classList.add('drawing');
 showcase.yaw=.95;showcase.height=2.1;showcase.turn=0;showcase.stop=Infinity;$('studioName').textContent=v.name;studioInks();paintStudio();resize();showcase.dirty=true;$('studioDone').focus({preventScroll:true})
}
function closeStudio(){
 if(!studio.open)return;
 studio.open=false;saveWrap(studio.id);$('studio').hidden=true;body.classList.remove('drawing');resize();showcase.dirty=true
}
function studioInks(){
 const box=$('inks');box.replaceChildren();
 const inks=[['White','#ffffff',-1],['Black','#101010',-1],...finishes.map(([n,c],i)=>[n,c,i])];
 for(const [name,color,i] of inks){
  const b=document.createElement('button'),own=i<0||ownsPaint(i);
  b.style.setProperty('--paint',color);b.classList.toggle('locked',!own);b.setAttribute('aria-pressed',String(studio.color===color&&studio.tool!=='eraser'));
  b.title=name+(own?'':' · '+price(finishes[i][2]));b.setAttribute('aria-label',b.title);
  b.onclick=()=>{
   if(!own){
    const cost=finishes[i][2];if(settings.wallet<cost){coinPop(name+' costs '+price(cost),true);return}
    settings.wallet-=cost;settings.paints.push(i);save();coinPop(name+' paint is yours');refreshShop()
   }
   studio.color=color;if(studio.tool==='eraser')studio.tool='brush';studioInks()
  };
  box.append(b)
 }
 for(const b of document.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===studio.tool));
 for(const b of document.querySelectorAll('[data-size]'))b.setAttribute('aria-pressed',String(+b.dataset.size===studio.size))
}
function paintStudio(){
 const c=$('sheetArt').getContext('2d'),w=wrapFor(studio.id);
 w.paint=-1;dressWrap(w,playerPaint());c.drawImage(w.sheet,0,0);
 c.font='bold 30px Road,sans-serif';c.textBaseline='top';c.lineWidth=3;
 for(const [name,x,y,W,H] of wrapZones){
  c.strokeStyle='#ffffff66';c.setLineDash([12,9]);c.strokeRect(x+2,y+2,W-4,H-4);c.setLineDash([]);
  c.fillStyle='#0009';const n=c.measureText(name).width;c.fillRect(x+8,y+8,n+18,38);c.fillStyle='#fff';c.fillText(name,x+17,y+12)
 }
 showcase.dirty=true
}
function studioStamp(c,kind,x,y,r){
 c.save();c.translate(x,y);c.beginPath();
 if(kind==='star')for(let i=0;i<10;i++){const a=i*PI/5-PI/2,q=i%2?r*.42:r;c.lineTo(cos(a)*q,sin(a)*q)}
 else if(kind==='bolt')for(const [u,v] of [[.1,-1],[-.6,.15],[-.08,.15],[-.25,1],[.6,-.25],[.06,-.25],[.42,-1]])c.lineTo(u*r,v*r);
 c.closePath();c.fill();c.restore()
}
function setupStudio(){
 const el=$('sheetArt'),at=e=>{const b=el.getBoundingClientRect();return [(e.clientX-b.left)/b.width*1024,(e.clientY-b.top)/b.height*1024]};
 const snap=()=>{const c=canvasOf(1024,1024);c.getContext('2d').drawImage(wraps[studio.id].art,0,0);studio.undo.push(c);if(studio.undo.length>12)studio.undo.shift()};
 const pen=()=>{
  const c=wraps[studio.id].art.getContext('2d');c.globalCompositeOperation=studio.tool==='eraser'?'destination-out':'source-over';
  c.fillStyle=c.strokeStyle=studio.color;c.lineWidth=studio.size;c.lineCap=c.lineJoin='round';return c
 };
 el.onpointerdown=e=>{
  if(e.pointerType==='mouse'&&e.button!==0||studio.last)return;
  e.preventDefault();snap();const [x,y]=at(e),c=pen();
  if(studio.tool==='fill'){const z=wrapZones.find(([,X,Y,W,H])=>y>=Y&&y<=Y+H);if(z)c.fillRect(z[1],z[2]-10,z[3],z[4]+20)}
  else if(studio.tool==='star'||studio.tool==='bolt')studioStamp(c,studio.tool,x,y,studio.size*1.6+14);
  else{c.beginPath();c.arc(x,y,studio.size/2,0,TAU);c.fill();studio.last=[x,y,e.pointerId];try{el.setPointerCapture(e.pointerId)}catch(_){}}
  paintStudio()
 };
 el.onpointermove=e=>{
  if(studio.last?.[2]!==e.pointerId)return;
  const c=pen();c.beginPath();c.moveTo(studio.last[0],studio.last[1]);
  for(const q of e.getCoalescedEvents?.().length?e.getCoalescedEvents():[e]){const [x,y]=at(q);c.lineTo(x,y);studio.last=[x,y,e.pointerId]}
  c.stroke();paintStudio()
 };
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{if(studio.last){studio.last=null;saveWrap(studio.id)}};
 for(const b of document.querySelectorAll('[data-tool]'))b.onclick=()=>{studio.tool=b.dataset.tool;studioInks()};
 for(const b of document.querySelectorAll('[data-size]'))b.onclick=()=>{studio.size=+b.dataset.size;studioInks()};
 const restore=source=>{const c=wraps[studio.id].art.getContext('2d');c.globalCompositeOperation='source-over';c.clearRect(0,0,1024,1024);if(source)c.drawImage(source,0,0);paintStudio();saveWrap(studio.id)};
 $('studioUndo').onclick=()=>{const c=studio.undo.pop();if(c)restore(c)};
 $('studioClear').onclick=()=>{snap();restore(null)};
 $('studioDone').onclick=closeStudio;$('drawWrap').onclick=openStudio
}
function drawTrick(r){
 const c=r.you,on=!!r.scooter&&c.wheelie>.02&&!c.fall;$('trick').hidden=!on;
 if(!on)return;
 const text='Wheelie '+r.airTime.toFixed(1)+' s   +'+r.airPay.toFixed(2)+' ₾';if($('trickName').textContent!==text)$('trickName').textContent=text;
 $('trickBike').setAttribute('transform','rotate('+(-min(c.wheelie,WHEELIE_MAX)*180/PI).toFixed(1)+' 34 100)')
}
