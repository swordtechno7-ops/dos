
"use strict";
// The chase. Patrol cars follow the real street graph, cut across open ground
// when they can see you, and the wanted level climbs from one star to five.
const chasePay=[0,.4,.75,1.25,1.8,2.5];
const chaseCars=[0,1,2,3,4,5];
const chaseRise=[0,.034,.026,.021,.017,0];
const chasePace=[0,.84,.93,1,1.07,1.13];
function sightClear(r,x,z,X,Z){
 const d=hypot(X-x,Z-z),n=max(1,Math.ceil(d/14)),seen=new Set(),dx=X-x,dz=Z-z;
 for(let i=0;i<=n;i++)for(const w of wallsAt(r,x+dx*i/n,z+dz*i/n)){
  if(seen.has(w)||w.type==='Fence'||w.type==='Hedge'||w.type==='Railing'||w.type==='Fountain')continue;
  seen.add(w);
  const det=dx*w.dz-dz*w.dx;if(abs(det)<1e-6)continue;
  const s=((w.x-x)*w.dz-(w.z-z)*w.dx)/det,t=((w.x-x)*dz-(w.z-z)*dx)/det;
  if(s>0&&s<1&&t>=0&&t<=1)return false
 }
 return true
}
// Slide a patrol car along walls, with three circles down its length.
function unitWalls(r,v,x,z){
 const a=sin(v.angle),c=cos(v.angle);
 for(const w of wallsAt(r,x,z)){
  if(x<w.l-2.6||x>w.r+2.6||z<w.b-2.6||z>w.t+2.6)continue;
  for(const k of [-1.35,0,1.35]){
   const u=x+k*a-w.x,q=z+k*c-w.z,t=clamp((u*w.dx+q*w.dz)/w.len),m=u-w.dx*t,n=q-w.dz*t,d=hypot(m,n);
   if(d>.96||d<.001)continue;
   x+=m/d*(.96-d);z+=n/d*(.96-d);
   const into=-(m*a+n*c)/d*v.v;if(into>0)v.v=max(0,v.v-into*.55)
  }
 }
 return [x,z]
}
class PoliceForce{
 constructor(r){
  this.r=r;this.units=[];this.heat=0;this.stars=0;this.peak=0;this.best=0;this.calm=11;this.lost=0;this.arrest=0;
  this.seen=false;this.cooling=false;this.earned=0;this.count=0;this.plan=0;this.spawn=0;this.block=20;this.time=0;this.rand=rng(floor(performance.now())%99991);
  this.chopper={x:0,z:0,y:0,on:0,a:0}
 }
 get active(){return this.stars>0}
 crime(level){if(this.active){this.heat=min(5,this.heat+level);this.setStars()}else if(level>.1)this.calm=min(this.calm,1.2)}
 setStars(){
  const n=this.heat<=0?0:min(5,Math.ceil(this.heat));
  if(n>this.stars){
   if(n>this.peak&&this.peak>0)pay(5*n,n+' stars');
   this.peak=max(this.peak,n);this.r.event('star',n)
  }
  this.stars=n
 }
 begin(){
  this.heat=.05;this.lost=0;this.cooling=false;this.peak=0;this.spawn=0;this.earned=0;this.setStars();
  this.r.message('Police! Lose them',2.6)
 }
 end(escaped){
  if(escaped){const bonus=20*this.peak;pay(bonus,'Escaped');missionEscape(this.r,this.peak);this.r.event('escaped');this.earned+=bonus;this.r.message('You lost them   ·   +'+price(this.earned),3.2)}
  this.heat=this.stars=this.peak=0;this.cooling=false;this.arrest=0;this.calm=escaped?22:16;
  for(const v of this.units)v.leaving=true
 }
 bust(){
  const fine=min(floor(settings.wallet),15*this.stars);
  settings.wallet-=fine;save();this.r.event('busted');this.r.bust={fine,stars:this.stars,earned:this.earned};this.end(false);
  this.clear()
 }
 clear(){
  const f=this.r.flow;f.active=f.active.filter(v=>!v.police);this.units.length=0
 }
 add(x,z,angle,block=false){
  const suv=this.stars>=4&&this.count%2===1,v=carState(3000+this.count++,0,0);
  Object.assign(v,{police:true,traffic:true,type:suv?2:0,style:suv?19:18,paint:0,ground:vakeFrame(x,z),s:z,angle,path:angle,v:0,contact:0,hazard:0,
   halfWidth:suv?.978:.937,halfLength:suv?2.37:2.34,block,parked:false,stuck:0,back:0,think:0,aim:null,sees:false,siren:this.rand(0,1)});
  this.units.push(v);this.r.flow.active.push(v);return v
 }
 deploy(){
  const r=this.r,p=r.you.ground,chasing=this.units.filter(v=>!v.block&&!v.leaving).length;
  if(chasing>=chaseCars[this.stars])return;
  for(let i=0;i<14;i++){
   const a=r.you.path+PI+this.rand(-2.2,2.2)*(i>8?1.4:1),d=this.rand(62,118),x=p.x+sin(a)*d,z=p.z+cos(a)*d;
   let best=null,far=30;
   for(const e of r.streets.near(x,z)){const k=roadDistance(e,x,z);if(k<far&&!sharedLane(e)){far=k;best=e}}
   if(!best)continue;
   const s=clamp((x-best.x)*best.b+(z-best.z)*best.a,0,best.length),[X,Z]=streetPoint(best,s);
   const gap=hypot(X-p.x,Z-p.z);
   if(gap<48||gap<92&&sightClear(r,p.x,p.z,X,Z)||r.flow.active.some(v=>hypot(v.ground.x-X,v.ground.z-Z)<8))continue;
   const want=atan2(p.x-X,p.z-Z),angle=cos(best.angle-want)>0?best.angle:best.angle+PI;
   this.add(X,Z,angle).v=9;return
  }
 }
 roadblock(){
  const r=this.r,p=r.you.ground,m=cityMatch(r.streets,p,r.you.path);if(!m)return;
  let arc=m.arc,run=arc.sign>0?arc.e.length-m.along:m.along,d=this.rand(105,135);
  let along=m.along;
  for(let i=0;i<14&&d>run;i++){
   d-=run;
   const next=arc.turns.slice().sort((a,b)=>abs(yawDelta(a.heading-arc.heading))-abs(yawDelta(b.heading-arc.heading)))[0];
   if(!next)return;
   arc=next;run=arc.e.length;along=arc.sign>0?0:run
  }
  const e=arc.e,s=clamp(along+arc.sign*d,2,e.length-2),[x,z]=streetPoint(e,s);
  if(hypot(x-p.x,z-p.z)<70)return;
  const n=e.w>4.6?2:1;
  for(let i=0;i<n;i++){const [X,Z]=streetPoint(e,s+i*1.4,n===1?0:(i?2.5:-2.5));this.add(X,Z,e.angle+PI/2+(i?.22:-.2),true)}
 }
 update(dt){
  const r=this.r,c=r.you,p=c.ground;
  this.time+=dt;
  if(!r.started||r.bust)return;
  if(!this.active){
   this.calm-=dt*(c.v>3?1:.25);
   if(this.calm<=0)this.begin()
  }else{
   this.spawn-=dt;
   if(this.spawn<=0){this.spawn=2.2;this.deploy()}
   if(this.stars>=3&&(this.block-=dt)<=0){this.block=this.rand(20,30)-this.stars*2;this.roadblock()}
   if(this.seen){
    this.lost=0;this.cooling=false;
    this.heat=min(5,this.heat+dt*chaseRise[this.stars]*(c.v*3.6>85?1.5:c.v>4?1:.6))
   }else if((this.lost+=dt)>5+this.stars*1.3){
    this.cooling=true;this.heat-=dt*.16;if(this.heat<=0){this.end(true);return}
   }
   this.setStars();
   const coin=chasePay[this.stars]*dt*(c.v>2.5?1:.15);this.earned+=coin;pay(coin)
  }
  // One route table to the suspect serves every car.
  this.plan-=dt;
  if(this.plan<=0&&this.units.length){
   this.plan=.95;
   try{this.route=vakeRoute(r,0,['Suspect',p.x,p.z,0,null])}catch(e){this.route=null}
  }
  let close=Infinity,seen=false;
  for(const v of this.units){
   if(v.block){
    v.v=0;v.brake=1;if(hypot(v.ground.x-p.x,v.ground.z-p.z)<60&&(v.think-=dt)<0){v.think=.4;v.sees=sightClear(r,v.ground.x,v.ground.z,p.x,p.z)}
   }else this.drive(v,dt);
   const d=hypot(v.ground.x-p.x,v.ground.z-p.z);
   if(!v.leaving){close=min(close,d);if(v.sees&&d<95)seen=true}
  }
  const heli=this.chopper;
  heli.on=approach(heli.on,this.stars===5?1:0,.7,dt);
  if(heli.on>.02){
   if(heli.on<.1){heli.x=p.x-140;heli.z=p.z+110}
   heli.a+=dt*.32;const X=p.x+sin(heli.a)*24,Z=p.z+cos(heli.a)*24;
   heli.x=approach(heli.x,X,1.1,dt);heli.z=approach(heli.z,Z,1.1,dt);heli.y=p.y+34+26*(1-heli.on)+1.5*sin(this.time*.8);
   if(this.stars===5&&hypot(heli.x-p.x,heli.z-p.z)<60)seen=true
  }
  this.seen=seen;this.near=close;
  this.units=this.units.filter(v=>{
   const d=hypot(v.ground.x-p.x,v.ground.z-p.z),gone=d>(v.leaving?85:v.block?165:230)||v.leaving&&v.block&&d>45;
   if(gone)v.gone=true;return !gone
  });
  if(r.flow.active.some(v=>v.gone))r.flow.active=r.flow.active.filter(v=>!v.gone);
  // Stopping beside a patrol car is an arrest.
  if(this.active&&close<7.5&&c.v<1.9)this.arrest+=dt;else this.arrest=max(0,this.arrest-dt*1.6);
  if(this.arrest>3)this.bust()
 }
 drive(v,dt){
  const r=this.r,c=r.you,p=c.ground,g=v.ground,dx=p.x-g.x,dz=p.z-g.z,d=hypot(dx,dz);
  v.contact=max(0,v.contact-dt);v.hazard=0;
  v.think-=dt;
  if(v.think<=0){
   v.think=.16+.05*(v.id%4);
   v.sees=!v.leaving&&d<120&&sightClear(r,g.x,g.z,p.x,p.z);
   v.aim=null;
   if(!v.sees||v.leaving){
    const at=cityMatch(r.streets,g,v.angle)||null;
    if(at&&this.route&&!v.leaving){
     let left=9+v.v*.75,first=true,off=roadDistance(at.arc.e,g.x,g.z)>at.arc.e.w+1;
     for(const leg of streetPlan(r,this.route,at)){
      const run=abs(leg.stop-leg.start),last=run>=left;
      const s=last?leg.start+Math.sign(leg.stop-leg.start)*left:leg.stop;
      const lane=leg.arc.sign*cityLane(leg.arc.e)*.7;
      v.aim=streetPoint(leg.arc.e,off&&first?leg.start:s,lane);
      if(last||off)break;left-=run;first=false
     }
    }else if(at)v.aim=streetPoint(at.arc.e,at.along+at.arc.sign*16,at.arc.sign*cityLane(at.arc.e))
   }
  }
  // Lead the suspect a little, and fan the cars out instead of queueing.
  const fan=d<30?((v.id%3)-1)*2.6:0,lead=clamp(d*.03,0,.9);
  let tx=p.x+c.dx*lead+cos(c.angle)*fan,tz=p.z+c.v*cos(c.path)*lead-sin(c.angle)*fan;
  if(v.aim)[tx,tz]=v.aim;
  const top=clamp((r.topSpeed||50)*chasePace[max(1,this.stars)],6.5,42)*(r.skill?1.08:1);
  const want=atan2(tx-g.x,tz-g.z);let diff=yawDelta(want-v.angle),target=top;
  if(v.leaving)target=9;
  if(v.aim)target=min(target,abs(diff)>.35?8.5:19+this.stars*1.6);
  if(v.sees&&d<11)target=min(target,max(c.v+(d-5.6)*1.3,d<6.2&&c.v<2?0:2.5));
  if(abs(diff)>.9)target=min(target,6.5);
  if(v.back>0){v.back-=dt;target=-4;diff=-diff}
  else if(abs(v.v)<.7&&d>7.5&&target>2){v.stuck+=dt;if(v.stuck>1.1){v.stuck=0;v.back=1.3}}else v.stuck=max(0,v.stuck-dt);
  v.brake=approach(v.brake,target<v.v-1?1:0,9,dt);
  v.v+=clamp(target-v.v,-13*dt,(7.6-3.4*smooth(12,38,v.v))*dt);
  const speed=max(2.5,abs(v.v));
  v.yawRate=approach(v.yawRate,clamp(diff*4,-1,1)*min(1.75,12/speed)*smooth(.1,2.4,abs(v.v))*Math.sign(v.v||1)*(v.back>0?-1:1),11,dt);
  v.angle+=v.yawRate*dt;v.path=v.angle;
  let x=g.x+sin(v.angle)*v.v*dt,z=g.z+cos(v.angle)*v.v*dt;
  for(const q of r.flow.active){
   if(q===v)continue;
   const a=x-q.ground.x,b=z-q.ground.z,k=hypot(a,b);
   if(k<3.1&&k>.01){
    const push=(3.1-k)*(q.police?.5:.85);x+=a/k*push;z+=b/k*push;
    if(!q.police&&!q.parked){q.hazard=1.2;q.v*=.9}
    if(a*sin(v.angle)+b*cos(v.angle)<0)v.v*=1-min(.5,dt*3)
   }
  }
  const hit=chassisContact(c,v,x-p.x,z-p.z);
  if(hit){x+=hit.nx*hit.depth*.55;z+=hit.nz*hit.depth*.55}
  [x,z]=unitWalls(r,v,x,z);
  v.ground=vakeFrame(x,z);v.s=z;
  v.roll=approach(v.roll,clamp(v.yawRate*v.v*.0035,-.05,.05),8,dt);
  rack(v,clamp(atan2(WB*v.yawRate,max(3,abs(v.v))),-.56,.56));rotateTires(v,dt)
 }
}
const chaseSvg='<svg viewBox="0 0 24 24"><path d="M12 1.6l3.2 6.9 7.5.9-5.5 5.2 1.4 7.4L12 18.3 5.4 22l1.4-7.4L1.300 9.400l7.500-.9z"/></svg>';
function setupPolice(){
 $('stars').innerHTML=chaseSvg.repeat(5)
}
function drawPolice(r){
 const f=r.police,box=$('wanted');
 $('chaseHud').hidden=false;drawWallet();
 box.hidden=!f;if(!f)return;
 const key=f.stars+(f.cooling?'c':'');
 if(box.dataset.key!==key){
  box.dataset.key=key;box.classList.toggle('cooling',f.cooling);
  Array.from($('stars').children).forEach((el,i)=>el.classList.toggle('on',i<f.stars))
 }
 const text=!f.stars?'':f.arrest>.3?'Busted in '+max(0,3-f.arrest).toFixed(1):f.cooling?'Losing them':!f.seen&&f.lost>1?'Out of sight':'+'+chasePay[f.stars]*60+' coins / min';
 if($('chaseText').textContent!==text)$('chaseText').textContent=text;
 body.classList.toggle('chased',f.stars>0&&f.seen);body.classList.toggle('arrest',f.arrest>.3)
}
function bustedPanel(){
 const {fine,stars,earned}=race.bust;race.bust=null;
 dialog('busted','Patrol Police  ·  პატრული','Busted');
 action('Wanted level',null,'★'.repeat(stars)+'☆'.repeat(5-stars));
 action('Earned in this chase',null,price(floor(earned)));action('Fine',null,fine?'−'+price(fine):'None');action('Wallet',null,price(floor(settings.wallet)));
 action('Garage',()=>{home();$('garageBtn').click()});action('Main menu',home);
 $('exit').hidden=true;
 action('Drive on',()=>{race.you.v=0;race.police.calm=16;donePanel()},'',true).focus({preventScroll:true})
}

// Lettering, siren glow and the helicopter for the full renderer.
function policeDecals(stage){
 return stage.policeDecal??=(()=>{
  const T=THREE,make=(text,size)=>{
   const c=canvasOf(512,96),x=c.getContext('2d');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
   x.font='bold '+size+'px "DejaVu Sans",Arial,sans-serif';x.fillText(text,256,50,500);
   const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
   return new T.MeshStandardMaterial({map:t,transparent:true,roughness:.5,polygonOffset:true,polygonOffsetFactor:-3,depthWrite:false})
  };
  return {ka:make('პოლიცია',76),en:make('POLICE  112',72),plane:new T.PlaneGeometry(1,1)}
 })()
}
function policeStage(stage,r){
 const T=THREE,f=r.police;
 if(!stage.siren){
  stage.siren=[new T.PointLight(0xff1a1a,0,26,1.6),new T.PointLight(0x2a5cff,0,26,1.6)];for(const l of stage.siren)l.visible=false;stage.scene.add(...stage.siren);
  const g=stage.chopper=new T.Group(),dark=new T.MeshStandardMaterial({color:0x14233d,roughness:.35,metalness:.5}),white=new T.MeshStandardMaterial({color:0xe9edf2,roughness:.4}),glass=new T.MeshStandardMaterial({color:0x0b1016,roughness:.08,metalness:.6});
  const put=(geo,mat,x,y,z,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m};
  const ball=new T.SphereGeometry(1,20,14),box=new T.BoxGeometry(1,1,1);
  put(ball,white,0,0,0,1.15,1.25,2.4);put(ball,glass,0,.12,-1,.98,.94,1.55);put(box,dark,0,-.15,0,2.24,.34,2.6);
  put(box,white,0,.35,4,.36,.44,5);put(box,dark,0,1.2,6.2,.12,1.7,.9);
  for(const s of [-1,1]){put(box,dark,s*1.1,-1.62,-.1,.09,.09,4);for(const z of [-1,1])put(box,dark,s*.86,-1.25,z,.07,.9,.07)}
  const blur=new T.MeshBasicMaterial({color:0x10151b,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false});
  const disc=put(new T.CircleGeometry(5.6,40),blur,0,1.62,0);disc.rotation.x=-PI/2;
  g.userData.rotor=put(box,dark,0,1.6,0,11,.05,.3);
  g.userData.lamp=[put(ball,new T.MeshBasicMaterial({color:0xff2020}),0,-1.34,.6,.12,.12,.12),put(ball,new T.MeshBasicMaterial({color:0x3f78ff}),0,-1.34,-.6,.12,.12,.12)];
  const cone=new T.ConeGeometry(4.6,36,32,8,true);cone.translate(0,-18,0);
  // The beam fades out before it reaches the street.
  {const a=cone.attributes.position,k=new Float32Array(a.count*3);for(let i=0;i<a.count;i++)k.fill(smooth(-30,-2,a.getY(i))**2,i*3,i*3+3);cone.setAttribute('color',new T.BufferAttribute(k,3))}
  g.userData.beam=new T.Mesh(cone,new T.MeshBasicMaterial({color:0xdce9ff,vertexColors:true,transparent:true,opacity:.05,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
  g.userData.spot=new T.SpotLight(0xe4eeff,0,120,.17,.55,.8);stage.scene.add(g.userData.beam,g.userData.spot,g.userData.spot.target,g);
  g.traverse(m=>m.castShadow=false)
 }
 const g=stage.chopper,{rotor,lamp,beam,spot}=g.userData,on=!!f&&!r.vista;
 let near=null,best=48;
 if(on)for(const v of f.units){const d=hypot(v.ground.x-r.you.ground.x,v.ground.z-r.you.ground.z);if(!v.leaving&&d<best){best=d;near=v}}
 const night=stage.night||0;
 // Always the same number of lamps after dark: a change would rebuild every shader.
 for(const l of [...stage.siren,spot])l.visible=night>.2&&!!r.city;
 const t=on?f.time:0,flash=(k)=>{const q=(t*2.6+k*.5)%1;return q<.12||q>.2&&q<.32?1:0};
 stage.siren.forEach((l,i)=>{
  l.intensity=near?flash(i)*(10+34*night)*smooth(48,20,best):0;
  if(near){const a=near.ground,s=(i?1:-1)*.5;l.position.set(a.x+cos(near.angle)*s,a.y+2.1,-(a.z-sin(near.angle)*s))}
 });
 const h=f?.chopper;g.visible=beam.visible=on&&h.on>.03;spot.intensity=0;
 if(g.visible){
  const p=r.you.ground;
  g.position.set(h.x,h.y,-h.z);g.rotation.set(.08,-atan2(p.x-h.x,p.z-h.z),0,'YXZ');rotor.rotation.y=t*31;
  lamp.forEach((m,i)=>m.visible=flash(i)>0);
  spot.position.copy(g.position);spot.target.position.set(p.x,p.y,-p.z);spot.intensity=(40+120*night)*h.on;
  beam.position.copy(g.position);beam.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),spot.target.position.clone().sub(g.position).normalize());beam.material.opacity=(.02+.11*night)*h.on
 }
}
