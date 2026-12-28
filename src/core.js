
"use strict";
const {PI,sin,cos,tan,atan2,abs,sqrt,min,max,floor,hypot,exp,pow}=Math;
const mix=(a,b,k)=>a+(b-a)*k,clamp=(v,a=0,b=1)=>min(b,max(a,v)),
smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)},
approach=(v,t,r,d)=>mix(v,t,1-exp(-r*d)),rng=seed=>(a=0,b=1)=>{seed=(1664525*seed+1013904223)>>>0;return mix(a,b,seed/4294967296)};
const LENGTH=4800,HALF=5.35,EDGE=4.32,TAU=2*PI,D2R=PI/180;
const sections=['Valle Verde','Passo Roccia','Lago Alto','Cima Bianca'];
const turns=[
 [92,264,47],[320,527,-66],[608,762,53],[818,1052,-105],[1140,1300,54],
 [1344,1556,75],[1610,1817,-92],[1934,2114,65],[2145,2302,-63],
 [2390,2664,111],[2730,2888,-62],[2950,3120,43],[3188,3380,-116],
 [3422,3589,62],[3690,3902,-70],[3980,4260,96],[4304,4490,-66],[4530,4670,34]
].map(([a,b,angle])=>{
 let k=angle*D2R/(b-a)*1.38;
 return {a,b,angle,k,safe:sqrt(16.9/abs(k)),dir:Math.sign(angle)}
});
const route=[];
function heightAt(s){return .037*s+6.1*sin(s*.0108-.77)+3.7*sin(s*.0186+1.7)+1.7*sin(s*.0275-.45)}
function buildRoute(){
 let x=0,z=-160,a=0,n=0;
 for(let s=-160;s<LENGTH+502;s++){
  let turn=turns[n];if(turn&&s>turn.b)turn=turns[++n];
  let k=0;
  if(turn&&s>=turn.a&&s<=turn.b){
   let t=(s-turn.a)/(turn.b-turn.a);
   k=turn.k*smooth(0,.275,t)*smooth(1,.725,t)
  }
  let grade=(heightAt(s+1)-heightAt(s-1))*.5;
  route.push({s,x,y:heightAt(s),z,a,k,grade,bank:-k*4.2,turn});
  x+=sin(a+k*.5);z+=cos(a+k*.5);a+=k
 }
}
buildRoute();
// Both modes share the plan of the pass. The time trial has a continuous
// descent with four distinct rolling gradients. Gravity acts along the grade.
let descending=false;
function descentY(s){return 356-.073*s+1.83*sin(.013*s)+1.1*sin(.021*s)-.548*sin(.028*s)}
function road(s,down=descending){
 const i=clamp(floor(s)+160,0,route.length-2),p=route[i],q=route[i+1],u=clamp(s-p.s);
 let a=mix(p.a,q.a,u);
 return {s,x:mix(p.x,q.x,u),y:down?descentY(s):mix(p.y,q.y,u),z:mix(p.z,q.z,u),a,k:mix(p.k,q.k,u),bank:mix(p.bank,q.bank,u),grade:down?.5*(descentY(s+1)-descentY(s-1)):mix(p.grade,q.grade,u),r:cos(a),f:sin(a),turn:p.turn}
}
function point(p,l=0,h=0,d=0){return [p.x+p.r*l+p.f*d,p.y+p.bank*l+h+p.grade*d,p.z-p.f*l+p.r*d]}
const field=['Vega','Rossi','Keller','Aoki','You'];
const speedSteps=[0,21,32,44.5,57,70,84,99];
function targetSpeed(s,grip,top,braking){
 let ideal=top;
 for(let t of turns){
  if(s>t.b-24)continue;
  let d=t.a+26-s;
  if(d>242)break;
  let v=t.safe*grip;
  ideal=min(ideal,sqrt(v*v+max(0,d)*2*braking))
 }
 return ideal
}
// Metres, radians and seconds. The road coordinates mark the centre of mass.
// +x points right, +z points forward. Use the same hard points for the meshes.
const REAR=.86,FRONT=3.61,CG=2.16,TRACK=1.682,RADIUS=.355;
const WB=FRONT-REAR,LR=CG-REAR,LF=FRONT-CG,FRONT_LOAD=LR/WB;
function carState(id,s,x){
 const wheels=[];
 for(let z of [-LR,LF])for(let x of [-TRACK*.5,TRACK*.5]){
  wheels.push({x,z,front:z>0,steer:0,spin:0,speed:0,slip:0,load:(z>0?FRONT_LOAD:1-FRONT_LOAD)*.5})
 }
 return {id,s,x,v:0,dx:0,path:0,angle:0,yawRate:0,rack:0,wheels,lat:0,slip:0,
  roll:0,rollRate:0,pitch:0,pitchRate:0,heave:0,heaveRate:0,
  rpm:1050,gear:1,brake:0,hand:0,finished:false,finish:0,touching:false,load:0}
}
// The inside front wheel has a tighter radius. Both steering axes meet at
// the same point on the line through the rear axle.
function rack(c,angle){
 c.rack=angle;
 const k=tan(angle)/WB;
 for(const w of c.wheels)if(w.front)w.steer=atan2(WB*k,1-w.x*k);
 return k
}
function rotateTires(c,dt){
 const u=c.v*cos(c.slip),side=-c.v*sin(c.slip);
 for(const w of c.wheels){
  const along=u-c.yawRate*w.x,across=side+c.yawRate*w.z;
  w.speed=(along*cos(w.steer)+across*sin(w.steer))*(w.front?1:1-.94*c.hand);
  w.spin=(w.spin+w.speed*dt/RADIUS)%TAU
 }
}
function suspension(c,dt,lat,acc){
 // Damped springs let the body settle after a change in direction or a brake release.
 c.lat=approach(c.lat,lat,12,dt);
 c.load=approach(c.load,clamp(acc/12,-1,1),12,dt);
 const roll=clamp(c.lat*.00227,-.044,.044);
 const pitch=clamp(c.load*.0185,-.0185,.0185);
 const bump=.0032*sin(c.s*1.3)+.0021*cos(c.s*2.4);
 c.rollRate+=dt*((roll-c.roll)*192-19*c.rollRate);
 c.pitchRate+=dt*((pitch-c.pitch)*248-21*c.pitchRate);
 c.heaveRate+=dt*((bump-.003*c.v*c.v/3000-c.heave)*331-24*c.heaveRate);
 c.roll+=dt*c.rollRate;c.pitch+=dt*c.pitchRate;c.heave+=dt*c.heaveRate
}
function rubberMark(c,level,t){
 return {s:c.s,x:c.x,a:c.angle,level,t}
}
// Resolve the contact-patch velocities in each wheel's local frame.
// The two axles share grip between cornering and braking. Load moves to
// the outside of a turn, and towards the front when the car slows.
function tireForces(c,grip,drive,braking,rearGrip=1){
 const v=c.v,u=v*cos(c.angle-c.path),side=v*sin(c.path-c.angle);
 const front=clamp(FRONT_LOAD-.39*c.load*12/(WB*9.81),.32,.67);
 const transfer=clamp(c.lat*.36/(TRACK*9.81),-.34,.34);
 let lateral=0,torque=0,scrub=0,peak=0,back=0;
 for(const w of c.wheels){
  const share=w.front?front:1-front,staticShare=w.front?FRONT_LOAD:1-FRONT_LOAD;
  w.load=share*(.5-Math.sign(w.x)*transfer);
  const along=u-c.yawRate*w.x,across=side+c.yawRate*w.z;
  const alpha=w.steer-atan2(across,max(2,along));
  w.slip=alpha;
  const longitudinal=(braking*(w.front?.61:.39)+drive*(w.front?.27:.73))/share;
  // A rear handbrake momentarily locks the driven tires. Front
  // steering and the rear axle regain grip at different rates.
  const available=grip*sqrt(1-min(.87,longitudinal/grip)**2)*(w.front?1:(1-.69*c.hand)*rearGrip);
  const stiffness=(w.front?244:262)*(.72+.28*staticShare/share);
  const normalized=alpha*stiffness/available;
  const f=w.load*available*Math.tanh(normalized)*(1+.09*(1-2*w.load/staticShare));
  const fy=f*cos(w.steer);
  lateral+=fy;
  torque+=w.z*fy+w.x*f*sin(w.steer);
  scrub+=abs(f*sin(alpha));
  peak=max(peak,abs(normalized));
  if(!w.front)back=max(back,abs(alpha))
 }
 return {lateral,torque,scrub,peak,back}
}
// Dents are recorded in chassis coordinates. The same contact is transformed
// into both cars, so a glancing hit can catch a door on one and a nose on the other.
function dentCar(c,dx,dz,energy,along,rail=false){
 if(energy<.046)return;
 const a=c.angle,ca=cos(a),sa=sin(a),lx=dx*ca-dz*sa,lz=dz*ca+dx*sa;
 const end=!rail&&(along?abs(lz)>abs(lx)*1.19:abs(lz)>3.64&&abs(lx)<1.68);
 const side=Math.sign(lx)||1,front=Math.sign(lz)||1;
 const face=end?(front>0?'Front':'Rear'):side>0?'Right':'Left';
 const strength=clamp(energy,.08,1);
 const x=end?clamp(.5*lx,-.896,.896):side*.978;
 const z=end?(front>0?4.54:0):rail?CG+clamp(sa*side*2,-1.06,1.21):clamp(CG+.56*lz,.175,4.41);
 const d=c.damage??={marks:[],version:0,glass:0,window:[0,0],peak:0};
 const h={x,z,front,side,end,face,rail,strength};
 const idx=d.marks.findIndex(m=>m.face===face&&abs((end?m.x-x:m.z-z))<(end?.46:1.03));
 if(idx>=0){
  const m=d.marks.splice(idx,1)[0],f=m.strength/(m.strength+h.strength);
  h.x=mix(x,m.x,f);h.z=mix(z,m.z,f);h.rail=h.rail||m.rail;
  h.strength=clamp(max(m.strength,strength)+min(m.strength,strength)*.32)
 }
 if(d.marks.length>=10){
  let weakest=0;for(let i=1;i<d.marks.length;i++)if(d.marks[i].strength<d.marks[weakest].strength)weakest=i;
  d.marks.splice(weakest,1)
 }
 d.marks.push(h);d.version++;d.peak=max(d.peak,h.strength);
 if(face==='Front'&&h.strength>.43){
  d.glass=max(d.glass,smooth(.43,.92,h.strength));d.glassX=h.x
 }
 if(!end&&h.strength>.56)d.window[+(side>0)]=max(d.window[+(side>0)],smooth(.55,1,h.strength));
}
class Race{
 constructor(skill=0,auto=false,trial=false){
  this.skill=skill;this.slideOn=false;this.spinAssist=0;this.auto=auto;this.trial=trial;descending=trial;
  this.driftScore=0;this.sliding=false;this.combo=0;this.sparks=[];this.nextSpark=0;this.random=rng(9711);
  this.cars=[carState(0,36,-1.94),carState(1,26,1.94),carState(2,17,-1.94),carState(3,8,1.94),carState(4,0,-1.94)];
  this.you=this.cars[4];this.clock=-3.3;this.position=5;this.steer=0;
  if(trial){this.cars=[this.you];this.you.x=0;this.position=1;this.waitStart=true}
  this.shift=0;this.prevBeep=-5;this.impact=0;this.skid=0;this.draft=0;this.split=0;this.splits=[];this.notify=[];this.done=false;this.rail=0;this.turnLoad=0;this.look=0;this.follow=0;this.mount=0;this.nose=0;
  this.traces=[];this.brakeABS=0;this.cornerSpeed=0;this.warning=null;this.throttle=0;this.kick=0
 }
 setSlide(active){this.slideOn=!!active;this.event("mode",Number(active))}
 event(name,val=0){this.notify.push({name,val})}
 rival(c,dt){
  const id=c.id,s=c.s,p=road(s);
  let line=road(s+39),grip=[.809,.787,.765,.739][id]+this.skill*.067;
  let speed=targetSpeed(s,grip,59.6-id*1.61+this.skill*4.75,8.28+this.skill*1.4)*(.985+.019*sin(s*.012+id*2.77));
  let want=mix(c.id%2===0?-1.94:1.94,clamp(line.k*177,-2.58,2.58)+1.08*sin(s*.0089+id*2),smooth(38,180,s));
  for(let r of this.cars){
   if(r===c)continue;
   let gap=r.s-s,side=c.x-r.x;
   if(gap>0&&gap<26&&abs(side)<2.12){
    if(r.v<c.v+3||r.id===4)want=r.x<0?2.8:-2.8;
    if(gap<12)speed=min(speed,max(3,r.v-1+(gap-5)*1.36))
   }
   if(abs(gap)<6&&abs(side)<2.48)want=r.x+(side>=0?2.69:-2.69)
  }
  c.brake=approach(c.brake,Number(c.v>speed+1.21),9,dt);
  let acc=max(2.5,9.55-id*.56-c.v*.096+this.skill*.35);
  const actual=this.clock>id*.063?clamp((speed-c.v)*2.1,-12.2,acc):0;
  c.v=clamp(c.v+actual*dt,0,86);
  // Follow a line through traffic. The angle at the rear axle lags
  // the tangent at the centre of mass, so the rear wheels track inside.
  const wantDX=clamp((clamp(want,-3.73,3.73)-c.x)*1.39,-4.4,4.4);
  const dx=approach(c.dx,wantDX*smooth(0,16,c.v),4.2,dt);
  c.dx+=clamp(dx-c.dx,-10*dt,10*dt);
  c.dx=clamp(c.dx,-c.v*.21,c.v*.21);
  c.path=Math.asin(clamp(c.dx/max(.1,c.v),-1,1));
  c.x=clamp(c.x+c.dx*dt,-EDGE,EDGE);
  c.s+=c.v*cos(c.path)*dt/(1-p.k*c.x);
  const da=road(c.s).a-p.a;
  const rate=c.v*sin(c.path-c.angle)/LR;
  c.yawRate=approach(c.yawRate,clamp(rate,-.84,.84),24,dt);
  c.angle+=c.yawRate*dt-da;
  c.slip=c.angle-c.path;
  rack(c,atan2(WB*c.yawRate,max(1,c.v*cos(c.slip))));
  rotateTires(c,dt);
  suspension(c,dt,c.yawRate*c.v,actual)
 }
 steerInput(dt,input){
  const axis=clamp(input.axis||0,-1,1);
  // Lower the gain on turn-in at speed. Returning to centre and crossing
  // through neutral stay fast so a short correction doesn't turn into a weave.
  // Steering response ranges from the relaxed high-speed tune to a
  // quick turn-in. Drift keeps its own countersteering characteristics.
  const feel=input.sensitivity??1;
  this.steeringFilter=feel===0?1:feel===2?.07:.63;
  const precise=this.roam&&!this.slideOn?smooth(5,45,this.you.v)*this.steeringFilter:0;
  let response=this.roam?(input.wheel?22:axis*this.steer<0?17:axis===0?15.6:9.78):input.wheel?18:axis*this.steer<0?(this.rail?23:12):axis===0?14:7.1;
  if(precise>0){
   const unwind=axis*this.steer<0||abs(axis)<abs(this.steer);
   response=mix(response,unwind?15:input.wheel?7.2:5.8,precise);
  }
  this.steer=approach(this.steer,axis,response,dt)
 }
 driving(dt,input){
  const c=this.you,p=road(c.s),v=c.v;
  // Pedal travel and brake priority. Throttle lift leaves the car free to coast.
  const brake=clamp(Number(input.brake)||0),gas=clamp(Number(input.gas)||0);
  const hand=clamp(Number(input.hand)||0);
  c.hand=approach(c.hand,hand,hand>c.hand?20:9.4,dt);
  if(c.hand<.001)c.hand=0;
  const wanted=brake>0?0:max(gas,this.auto ? .82 : 0)*(1-.96*c.hand);
  this.throttle=approach(this.throttle,wanted,wanted>this.throttle?11:21,dt);
  c.brake=approach(c.brake,brake,brake>c.brake?20:16,dt);
  if(this.throttle<.001)this.throttle=0;
  if(c.brake<.001)c.brake=0;
  this.steerInput(dt,input);
  let draft=0;
  for(let r of this.cars){
   let gap=r.s-c.s;
   if(r!==c&&gap>3&&gap<35&&abs(r.x-c.x)<1.6)draft=max(draft,smooth(35,8,gap)*smooth(1.6,.28,abs(r.x-c.x))*smooth(17,36,v))
  }
  this.draft=approach(this.draft,draft,3.92,dt);
  const shoulder=smooth(3.87,4.34,abs(c.x));
  const drive=brake>0?0:this.throttle*(1-c.brake)*(this.shift>0 ? .16 : 1);
  const resistance=.00095*v*v*(1-.32*this.draft)+.19+(1-this.throttle)*(1.2+.013*v);
  const traction=11.7-3.84*smooth(9,38,v)-2.12*smooth(33,71,v);
  const grip=(17.65+v*v*.00071)*(1-.17*shoulder);
  const brakeForce=c.brake*(10.58+.00055*v*v)*(1-.16*shoulder);
  const power=drive*traction*(1-c.hand);
  // The steering wheel controls the rack, never lateral position. Reduce
  // lock at speed. With the wheel released a small correction helps the
  // driver catch the car after a turn, especially with digital keys.
  const lock=(.532+.219*smooth(20,0,v))/(1+.00526*v*v);
  const rearPower=this.slideOn?smooth(6.5,12,v)*max(c.hand,this.throttle)*smooth(.09,.72,abs(this.steer)):0;
  this.spinAssist=approach(this.spinAssist,rearPower,rearPower>this.spinAssist?6.7:4.98,dt);
  const bend=p.k/clamp(1-p.k*c.x,.935,1.065),fast=smooth(6,25,v);
  const speed=max(9,v),straight=1-smooth(.02,.57,abs(this.steer));
  const roadRate=bend*v,offset=c.path+.62*c.slip+.165*(c.yawRate-roadRate);
  const correct=-offset*WB/speed*(2.2+fast*1.9);
  const aid=fast*straight*clamp(correct+WB*bend*(this.skill?.24:.54),-lock,lock);
  const limit=mix(.8,.252,fast)+this.spinAssist*.356;
  const pull=1-smooth(limit*mix(.72,.48,fast),limit,Math.sign(this.steer)*c.angle);
  let desired=clamp(this.steer*lock*pull+aid,-lock,lock);
  if(this.rail&&this.rail*desired>0)desired=this.rail*min(abs(desired),max(0,bend*this.rail*WB));
  if(this.rail&&this.rail*c.angle>0&&v<15){
   const recovery=-Math.sign(c.angle)*min(lock,abs(c.angle)*2.6);
   desired=this.rail*min(this.rail*desired,this.rail*recovery)
  }
  const slideAid=smooth(.085,.225,abs(c.slip))*smooth(9,20,v);
  if(slideAid>0)desired=clamp(desired-c.slip*slideAid*(this.skill?.19:.305),-lock*1.81,lock*1.81);
  if(this.spinAssist>.01)desired=clamp(desired-.78*c.slip*this.spinAssist,-.741,.741);
  const k=rack(c,approach(c.rack,desired,25,dt));
  const tire=tireForces(c,grip,power,brakeForce,1-.55*this.spinAssist);
  // Exact rolling geometry near walking speed. At speed, the sum of the
  // four tire forces bends the velocity vector. Their moments turn the body.
  const dynamic=smooth(6,12,v),beta=atan2(LR*k,1),slowRate=v*k*cos(beta);
  const oldRate=c.yawRate,oldPath=c.path;
  const slip=c.angle-c.path,stability=smooth(.045+.031*c.hand,.107+.087*c.hand,abs(slip));
  const opposed=clamp(-this.steer*Math.sign(slip));
  const control=stability*((c.yawRate-tire.lateral/speed)*11+slip*(25+opposed*67+straight*49)*(1-.36*c.hand));
  let accelYaw=tire.torque/1.43-control;
  if(this.spinAssist>0){
   const slideTarget=.541*this.spinAssist*Math.sign(this.steer);
   const yawAim=roadRate+clamp(this.steer*.444-c.path*2.98,-grip/speed,grip/speed);
   accelYaw=mix(accelYaw,41.7*(slideTarget-c.slip)+9.46*(yawAim-c.yawRate),smooth(0,.51,this.spinAssist))
  }
  c.yawRate=mix(slowRate,c.yawRate+accelYaw*dt,dynamic);
  const yaw=.5*(oldRate+c.yawRate)*dt;
  const heading=c.angle+yaw;
  const sideAccel=mix(tire.lateral,clamp(v*(roadRate+this.steer*.495-c.path*3.75),-grip,grip),this.spinAssist*.91)-9.81*p.bank;
  const path=mix(heading+beta,c.path+sideAccel*dt/speed,dynamic);
  const lat=mix(v*slowRate,tire.lateral,dynamic);
  const drift=dynamic*smooth(.054,.148,tire.back);
  const scrub=tire.scrub*dynamic+shoulder*(.72+.086*v)+1.96*drift;
  const acc=max(-12.82-.00086*v*v,power-resistance-max(brakeForce,c.hand*6.6)-scrub)-9.81*p.grade;
  this.brakeABS=approach(this.brakeABS,smooth(.8,1,c.brake)*smooth(4,12,v)*smooth(.22,.98,tire.peak+shoulder),12,dt);
  c.v=clamp(v+acc*dt,0,81.66);
  if(c.v<.045&&(!wanted||brake)){c.v=0;c.yawRate=0}
  const speedMid=(v+c.v)*.5,travel=.5*(oldPath+path);
  const ds=speedMid*cos(travel)*dt/clamp(1-p.k*c.x,.935,1.065);
  c.s+=ds;
  // Advance in the road's moving frame only after integrating both world angles.
  const da=road(c.s).a-p.a;
  c.x+=speedMid*sin(travel-.5*da)*dt;
  c.angle=heading-da;c.path=path-da;
  const margin=1.98*abs(sin(c.angle))-.98*(1-cos(c.angle));
  const wall=EDGE-margin;
  if(this.rail&&c.x*this.rail<wall-.13)this.rail=0;
  if(abs(c.x)>=wall){
   const side=Math.sign(c.x),hit=max(0,c.v*sin(c.path)*side);
   if(this.rail!==side&&v>3&&hit>.48){
    c.v-=min(c.v*.27,hit*1.16+c.v*.037);
    this.contact(.18+hit*.071,side);dentCar(c,side,0,.092+hit*.062+.0017*v,false,true)
   }
   this.rail=side;c.x=side*wall;
   if(hit>0){
    c.path=0;
    c.v=max(0,c.v-min(c.v*.22,7.4)*dt);
    // The rail takes the normal impulse. The nose turns back towards
    // the tangent without snapping the whole car to a new orientation.
    const rate=roadRate-side*min(abs(c.angle)*7.7,1.12)*smooth(0,4,c.v);
    if(c.angle*side>0)c.yawRate=approach(min(c.yawRate*side,roadRate*side)*side,rate,35,dt)
   }
  }
  if(c.v===0)c.path=c.angle;
  c.dx=c.v*sin(c.path);
  c.slip=c.angle-c.path;
  suspension(c,dt,lat,c.v>0?acc:0);
  rotateTires(c,dt);
  this.turnLoad=approach(this.turnLoad,clamp(c.lat/17,-1.15,1.15),7,dt);
  // Keep a slow, bounded view of the actual trajectory. Changes in rack angle
  // and yaw rate must never throw the chase arm to the other side of the car.
  this.mount=approach(this.mount,clamp(c.path*.185+c.angle*.061,-.043,.043),5.1,dt);
  this.nose=approach(this.nose,clamp(c.path*.63+c.angle*.27,-.34,.34),11,dt);
  this.look=this.mount;this.follow=0;
  const noise=.56*smooth(1.08,2.14,tire.peak)+.62*drift+.105*this.brakeABS+.21*this.spinAssist;
  this.skid=approach(this.skid,clamp(noise+.84*c.hand)*smooth(7,19,v),10,dt);
  // Hysteresis keeps a scored slide alive through small corrective inputs.
  const angle=abs(c.slip);
  this.sliding=v>10&&!this.rail&&this.impact<.055&&angle>(this.sliding?.071:.105)&&abs(c.yawRate)>.056;
  if(this.sliding){
   this.combo=min(2.5,this.combo+dt*.42);
   this.driftScore+=dt*c.v*clamp((angle-.04)*6,0,1.82)*(2.7+this.combo)
  }else this.combo=max(0,this.combo-dt*1.84);
  this.scrape(v,dt);
  this.shift=max(0,this.shift-dt);
  if(c.gear<7&&c.v>speedSteps[c.gear]&&this.shift<=0){this.shift=.126;c.gear++;this.event('shift')}
  if(c.gear>1&&c.v<speedSteps[c.gear-1]*.83&&this.shift<=0){c.gear--;this.shift=.091}
  const rpm=clamp(8210*c.v/speedSteps[c.gear]+drive*(480*drift+1200*(1-smooth(0,9,v))),1010,8620);
  c.rpm=approach(c.rpm,rpm,15,dt);
  const pace=this.skill?.929:.853;
  let ideal=targetSpeed(c.s+v*.27,pace,90,9.7);
  this.warning=ideal<v-1.25&&p.turn&&p.turn.a-c.s<200?p.turn:null;
  this.cornerSpeed=p.turn?Math.round(p.turn.safe*pace*3.6/5)*5:0;
  const last=this.traces[this.traces.length-1];
  if(this.skid>.23&&v>9&&(!last||c.s-last.s>.45)){
   this.traces.push(rubberMark(c,this.skid,this.clock));
  }
  while(this.traces.length>44||this.traces.length&&this.clock-this.traces[0].t>.92)this.traces.shift()
 }
 // Small pieces of trim, lamp housings and paint. Motion stays in metres,
 // independent of render rate. Use a different generator from the traffic AI.
 scatter(x,y,z,dx,dz,energy,dir,paint){
  if(energy<.15)return;
  const rand=this.chipRandom??=rng(44968);
  const pieces=this.pieces??=[];
  const n=floor(4+energy*23);
  for(let i=0;i<n&&pieces.length<76;i++){
   const side=i%3?dir:-dir,fall=rand(.05,.91);
   const width=rand(.016,.074)*(.53+energy),speed=rand(2.5,7.5)*(.56+energy);
   pieces.push({t:this.clock,x:x+rand(-.14,.14),z:z+rand(-.17,.17),floor:y,
    height:rand(.31,.77),dx:dx*.43+side*speed,dy:rand(.34,4.04)*(.42+energy),dz:dz*rand(.38,.84)+rand(-5.4,1.2),
    w:width,h:width*rand(.32,.82),spin:rand(-28,28),yaw:rand(0,TAU),life:rand(.96,1.74),
    paint:fall<.24?'#15191d':fall<.39?'#53575a':fall<.64?'#a9b4ba':fall<.8?'#ad2510':paint||'#656a70'})
  }
 }
 movePieces(dt){
  const a=this.pieces;
  if(!a?.length)return;
  let count=0;
  for(const p of a){
   if(this.clock-p.t>p.life)continue;
   p.dy-=9.81*dt;
   p.x+=p.dx*dt;p.z+=p.dz*dt;p.height+=p.dy*dt;p.yaw+=p.spin*dt;
   if(this.roam)p.floor=this.city?vakeY(p.x,p.z):highwayY(p.z);
   if(p.height<.014){
    p.height=.014;p.dy=-p.dy*.38;
    p.spin*=.67;p.dx*=.72;p.dz*=.73
   }
   a[count++]=p
  }
  a.length=count
 }
 scrape(v,dt=1/120){
  this.movePieces(dt);
  const time=this.clock,rand=this.random,side=this.rail;
  while(this.sparks.length&&time-this.sparks[0].t>.47)this.sparks.shift();
  if(!side||v<8||time<this.nextSpark)return;
  this.nextSpark=time+.036;
  const p=this.you.ground||road(this.you.s+(this.you.angle*side>0?1.38:-1.22));
  const origin=point(p,this.roam?side*1.01:side*5.42,.42);
  for(let j=0;j<7;j++){
   const f=rand(-3,min(14,v*.43)),l=-side*rand(.3,4.6);
   this.sparks.push({t:time,x:origin[0],y:origin[1],z:origin[2],dx:p.f*f+p.r*l,dy:rand(.32,3.46),dz:p.r*f-p.f*l,life:rand(.19,.46)})
  }
 }
 contact(force,side){
  this.impact=clamp(force,0,1);this.kick=side;
  this.event('bump',this.impact)
 }
 collide(previous){
  let c=this.you;
  for(let r of this.cars){
   if(r===c||r.finished)continue;
   const ds=r.s-c.s,dx=r.x-c.x,side=dx<0?-1:1,front=ds<0?-1:1;
   const overlap=2.045+abs(c.angle-r.angle)*.36-abs(dx);
   const fore=4.55-abs(ds);
   if(fore<-.42||overlap<-.32)r.touching=false;
   if(fore<=0||overlap<=0)continue;
   const along=fore<=overlap;
   const closing=along?front*(c.v-r.v):side*(c.dx-r.dx);
   // Resolve the shallow axis first so a glancing pass never teleports
   // the player a full car length backwards or shakes on every frame.
   if(!r.touching&&closing>.34){
    this.contact(min(.86,.14+closing*(along ? .037 : .082)),side);
    const force=clamp(.044+closing/(along?22:8.1));
    const q=road(c.s+clamp(ds*.5,-2.16,2.35)),hit=point(q,c.x+clamp(dx*.5,-1,1));
    this.scatter(...hit,c.v*q.f,c.v*q.r,force,side);
    this.event('metal',force);
    dentCar(c,dx,ds,force,along);dentCar(r,-dx,-ds,force*.94,along)
   }
   r.touching=true;
   if(along){
    if(front>0){
     c.s=max(previous,r.s-4.55);r.s=max(r.s,c.s+4.55);
     if(closing>0){
      r.v+=min(2.45,closing*.18);
      c.v=max(0,r.v-min(1.52,closing*.14))
     }
    }else{
     r.s=c.s-4.55;
     if(closing>0){
      c.v+=min(1.32,closing*.085);r.v=max(0,c.v-.19)
     }
    }
   }else{
    // Stay in contact as long as the drivers press together. No artificial rebound.
    const width=overlap+abs(dx);
    let x=clamp(c.x-side*overlap*.42,-EDGE,EDGE);
    r.x=clamp(x+side*width,-EDGE,EDGE);
    c.x=r.x-side*width;
    if(closing>0){
     c.dx-=side*closing*.55;r.dx+=side*closing*.5;
     c.path=Math.asin(clamp(c.dx/max(2,c.v),-.33,.33));
     c.slip=c.angle-c.path;
     c.v=max(0,c.v-min(.12,closing*.05))
    }
   }
  }
 }
 update(dt,input){
  if(this.done)return;
  descending=this.trial;
  this.clock+=dt;let c=this.you;
  if(this.waitStart&&this.clock>=0){
   if(!this.auto&&!input.gas){this.clock=0;this.steerInput(dt,input);rack(c,.751*this.steer);return}
   this.waitStart=false;this.clock=dt
  }
  if(this.clock<0){
   this.steerInput(dt,input);rack(c,this.steer*.751);
   c.rpm=approach(c.rpm,input.gas&&!input.brake?4400+220*sin(this.clock*21):1050+60*sin(this.clock*6),8,dt);
   let i=Math.ceil(-this.clock);
   if(i!==this.prevBeep&&i<=3){this.event('beep',i);this.prevBeep=i}
   return
  }
  if(this.prevBeep!==0){this.event('beep',0);this.prevBeep=0}
  this.impact=max(0,this.impact-dt*2.65);
  for(let car of this.cars){
   if(car!==c)this.rival(car,dt)
  }
  const previous=c.s;
  this.driving(dt,input);this.collide(previous);
  for(let car of this.cars){
   if(car.s>=LENGTH&&!car.finished){
    const travel=car===c?car.s-previous:car.v*dt;
    car.finished=true;car.finish=this.clock-dt*clamp((car.s-LENGTH)/max(1e-6,travel));
    if(car===c)car.s=LENGTH
   }
  }
  this.position=1+this.cars.filter(q=>q!==c&&((q.finished&&(!c.finished||q.finish<c.finish))||!q.finished&&q.s>c.s)).length;
  if(c.s>=(this.split+1)*1200&&this.split<3){const boundary=(this.split+1)*1200;this.splits.push(this.clock-dt*(c.s-boundary)/max(1e-6,c.s-previous));this.split++;this.event('sector',this.split)}
  if(c.finished){if(this.trial)this.splits.push(c.finish);this.done=true;this.event('finish')}
 }
}
function fmt(s){
 let n=Math.round(max(0,s)*1000);return floor(n/60000)+':'+String(floor(n/1000)%60).padStart(2,'0')+'.'+String(n%1000).padStart(3,'0')
}

