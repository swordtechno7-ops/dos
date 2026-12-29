
"use strict";
// The free camera of Vake, played like the one in Roblox: drag anywhere to look
// around, pinch or scroll to zoom, zoom all the way in to see through the eyes
// of the rider. Height and distance stay where the player left them.
const freeView={pitch:.2,goal:.2,zoom:1,near:1,first:0,still:0,arm:null,time:null,touches:new Map(),pinch:null,rest:0};
const freeOn=(r=race)=>!!r?.city&&!r.vista&&settings.cam===0&&!director.on;
const FREE_LOW=-.62,FREE_HIGH=1.36,FREE_NEAR=.42;
const freeMax=r=>r?.scooter?3.6:3;
function setZoom(z){
 const v=freeView;
 // Between the shortest distance and the eyes there is nothing to stop at.
 if(z<FREE_NEAR)v.near=v.near>0&&z<FREE_NEAR*.93?0:v.near>0?FREE_NEAR:0;
 else v.near=min(z,freeMax(race))
}
function stepZoom(factor){const v=freeView;setZoom(v.near===0?(factor>1.004?FREE_NEAR*1.05:0):v.near*factor)}
function saveFree(){settings.freeZoom=freeView.near;settings.freePitch=+freeView.goal.toFixed(3);save()}
function loadFree(){
 const v=freeView,z=settings.freeZoom,p=settings.freePitch;
 v.near=v.zoom=typeof z==='number'&&z>=0?min(z,3.6):1;v.goal=v.pitch=typeof p==='number'?clamp(p,FREE_LOW,FREE_HIGH):.2;
 v.first=v.near===0?1:0;v.touches.clear();v.pinch=null
}
function centreFree(){const v=freeView;orbitSnap(0);v.goal=.2;if(v.near>0)v.near=1;saveFree()}
// 1: through the rider's eyes. Everything else is seen from outside.
const viewNow=()=>freeOn()&&freeView.first>.5?1:settings.cam;
function setupFree(){
 loadFree();
 const surface=$('orbitRoad'),v=freeView,o=orbitView,T=v.touches;
 const spread=()=>{const [a,b]=[...T.values()];return max(12,hypot(a.x-b.x,a.y-b.y))};
 const down=surface.onpointerdown,move=surface.onpointermove,up=surface.onpointerup,cancel=surface.onpointercancel;
 surface.onpointerdown=e=>{
  if(!freeOn())return down(e);
  if(state!=='drive'||panel||T.size>1)return;
  e.preventDefault();T.set(e.pointerId,{x:atX(e),y:atY(e)});
  if(T.size===2)v.pinch={from:spread(),zoom:v.near||FREE_NEAR*.9};
  o.target=o.yaw;v.rest=0;o.touch={id:'free',moved:true};
  try{surface.setPointerCapture(e.pointerId)}catch(_){}
 };
 surface.onpointermove=e=>{
  const p=T.get(e.pointerId);
  if(!p)return freeOn()?undefined:move(e);
  const x=atX(e),y=atY(e),dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;
  if(T.size===2){setZoom(v.pinch.zoom*v.pinch.from/spread());return}
  const k=TAU/max(300,min(viewW()*.8,viewH()*1.5));
  o.target+=dx*k;v.goal=clamp(v.goal+dy*k*.62,software?-.2:FREE_LOW,software?.55:FREE_HIGH)
 };
 const end=(e,old)=>{
  if(!T.delete(e.pointerId)){if(!freeOn())old(e);return}
  v.pinch=null;if(!T.size){o.touch=null;v.rest=0;saveFree()}
 };
 surface.onpointerup=e=>end(e,up);surface.onlostpointercapture=surface.onpointercancel=e=>end(e,cancel);
 surface.addEventListener('wheel',e=>{
  if(!freeOn()||state!=='drive'||panel)return;
  e.preventDefault();stepZoom(exp(clamp(e.deltaY*(e.deltaMode?.05:.0016),-.4,.4)));saveFree()
 },{passive:false})
}
// Called once per frame before drawing.
function advanceFree(r,dt){
 const v=freeView,o=orbitView,held=Number(keyboard.has('KeyE'))-Number(keyboard.has('KeyQ')),busy=v.touches.size>0;
 if(r.shopGlance!==undefined){
  if(busy||held||o.target!==r.shopGlance)delete r.shopGlance;
  else if(r.started){o.target=0;delete r.shopGlance}
 }
 if(held)o.target+=held*dt*2.6;
 if(!busy&&abs(o.target)>PI){const loops=TAU*Math.round(o.target/TAU);o.target-=loops;o.yaw-=loops}
 // On the move the camera swings back behind you once you let go. Standing still it stays.
 if(!busy&&!held&&abs(o.target)>.004&&r.shopGlance===undefined&&r.you.v>2.2)v.rest+=dt;else if(busy||held)v.rest=0;
 const back=v.rest>1.9;if(back)o.target=approach(o.target,0,1.9+r.you.v*.06,dt);
 o.yaw=approach(o.yaw,o.target,busy?34:14,dt);v.pitch=approach(v.pitch,v.goal,busy?34:12,dt);
 v.zoom=approach(v.zoom,max(v.near,FREE_NEAR*.6),13,dt);
 v.first=v.near===0&&v.zoom<FREE_NEAR*.9?1:0;
 r.orbitYaw=abs(o.yaw)<.0008?0:o.yaw;r.orbitLift=0;
 $('lookL').setAttribute('aria-pressed',String(sin(o.target)<-.55));$('lookR').setAttribute('aria-pressed',String(sin(o.target)>.55));
 const label=$('lookAhead').lastElementChild,next=abs(o.target)>.05||abs(v.near-1)>.05||abs(v.goal-.2)>.06?'Center':'Look';
 if(label.textContent!==next)label.textContent=next
}
// Distance to the first wall between the driver and the lens.
function freeReach(r,x,y,z,dx,dy,dz,range){
 const seen=new Set();
 for(let s=0;;s=min(range,s+14)){
  for(const w of wallsAt(r,x+dx*s,z+dz*s)){
   if(seen.has(w)||w.type==='Fence')continue;seen.add(w);
   const det=dx*w.dz-dz*w.dx;if(abs(det)<1e-4)continue;
   const q=((w.x-x)*w.dz-(w.z-z)*w.dx)/det,t=((w.x-x)*dz-(w.z-z)*dx)/det;
   if(q>.05&&q<range+.35&&t>=-.02&&t<=1.02&&y+dy*q<vakeY(x+dx*q,z+dz*q)+w.h+.3)range=max(.45,q-.35)
  }
  if(s>=range)break
 }
 // The ground itself also stops the lens.
 for(let s=1;s<=range;s+=.75)if(y+dy*s<vakeY(x+dx*s,z+dz*s)+.3){range=min(range,max(r.scooter?1.7:4.3,s-.75));break}
 return range
}
function freeEye(r,t){
 const v=freeView,c=r.you,p=c.ground,slim=!!r.scooter,velocity=clamp(c.v/72);
 const dt=clamp(t-(v.time??t),0,.08);v.time=t;
 const yaw=r.mount+(r.orbitYaw||0),along=cos(r.orbitYaw||0);
 if(v.first>.5){
  // Look around from the saddle or the bonnet.
  const f=eye.f,down=clamp(v.pitch-.2,-1.1,1.1)*.9+(slim?.13:0)+atan2(H*.5-eye.mid,f);
  eye.angle+=r.orbitYaw||0;eye.a=cos(eye.angle);eye.b=sin(eye.angle);eye.mid=H*.5-f*tan(clamp(down,-1.2,1.2));v.arm=null;return
 }
 const focus=[p.x,p.y+(slim?1.5:1.42)+r.liftCam*.6,p.z];
 const pitch=clamp(v.pitch-atan2(r.slope,1)*along,FREE_LOW,1.42),cp=cos(pitch),sp=sin(pitch);
 const full=(slim?4.7+1.7*velocity:7.5)*v.zoom,a=cos(yaw),b=sin(yaw);
 const reach=freeReach(r,focus[0],focus[1],focus[2],-b*cp,sp,-a*cp,full);
 if(v.arm===null||v.race!==r){v.arm=reach;v.race=r}
 // In at once, out gently, so a wall never shows from behind.
 v.arm=reach<v.arm?max(reach,approach(v.arm,reach,38,dt)-.02):approach(v.arm,reach,5,dt);
 const arm=min(v.arm,reach+.12),x=focus[0]-b*cp*arm,z=focus[2]-a*cp*arm,y=max(focus[1]+sp*arm,vakeY(x,z)+.28);
 const f=min(W*.8,H*.94)*(1-.1*smooth(0,1,velocity)-.15*smooth(.35,1,c.v/min(r.topSpeed||45,45)));
 // The rider sits a little below the middle, which leaves room for the road.
 const tilt=pitch-.075*smooth(.9,.1,pitch);
 eye={position:[x,y,z],a,b,angle:yaw,velocity,heading:c.angle,f,pitch:0,arm:max(.6,arm*cp),lean:slim?-(c.lean||0)*.12:0,
  mid:H*.5-f*tan(clamp(tilt,-1.2,1.42)),px:W*.5,s:c.s,x:0,orbit:true,inside:false,rear:false,focus,clearNear:0}
}
