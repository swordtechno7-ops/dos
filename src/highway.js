
"use strict";
// An uninterrupted straight alpine motorway. All driving positions and sizes
// use metres. Coordinates are rebased every 12 km to keep the depth buffer stable.
const STRIP=120,REBASE=12000,LANES=[-6,-2,2,6],MEDIAN=-10.58;
const highwayY=z=>1.13*sin(z*TAU/1500)+.48*sin(z*TAU/600);
function valleyY(x,z){return highwayY(z)}
function driveLight(r){
 if(r.city)return r.daylight;
 const z=r.you.ground.z+r.offset;
 const near=(period,at)=>abs(z-at-period*Math.round((z-at)/period));
 // Sunlight from the west casts the overpass shadow ahead of the deck.
 const bridge=1-smooth(5.9,9.3,near(720,270));
 const frame=r.drift?0:1-smooth(.85,3.3,near(600,37));
 return 1.045-.38*bridge-.17*frame
}
function groundY(x,z){return highwayY(z)}
function valleyFrame(x,z){
 const grade=.5*(highwayY(z+1)-highwayY(z-1));
 return {x,z,y:highwayY(z),a:0,r:1,f:0,k:0,bank:0,grade}
}
const civilPaint=['#efeff2','#283038','#93a1ae','#1e405a','#814a43','#c0beb6','#82303b','#47767c','#bbb8a8','#5d677a','#ebe8da','#22322e','#3377b0','#b7b6b6','#2d303b','#b7a993'];
const trafficNames=['Saloon','Hatchback','Crossover','Estate','Panel van','Compact MPV'];
const roadside=drift=>drift?23:10.58;
const gateZ=n=>90+n*73;
const gateX=n=>n%2===0?6.5:-6.5;
// Project both cars onto each pair of chassis axes. The four additional
// corner normals trim the bumpers, so clearing a turning car by a few cm
// counts as a pass. Distances are relative to each car's centre of mass.
function chassisContact(player,car,dx,dz){
 if(abs(dx)>5.65||abs(dz)>5.83)return null;
 const a=cos(player.angle),b=sin(player.angle),c=cos(car.angle),s=sin(car.angle);
 const shift=[.022,.248,.016,-.028,.035,.165][car.type];
 const slim=player.slim,wide=slim?.3:1.011,long=slim?.62:2.31,nose=slim?0:.11;
 dx+=s*shift-b*nose;dz+=c*shift-a*nose;
 let depth=Infinity,nx=0,nz=0;
 // Each body has 18 cm of chamfer at the four corners.
 function axis(x,z){
  const span=(r,f,width,length)=>abs(r)*width+abs(f)*length-.18*min(abs(r),abs(f));
  const distance=x*dx+z*dz;
  const d=span(x*a-z*b,x*b+z*a,wide,long)+span(x*c-z*s,x*s+z*c,car.halfWidth,car.halfLength+.025)-abs(distance);
  if(d<=0)return false;
  if(d<depth){const sign=distance<0?-1:1;depth=d;nx=x*sign;nz=z*sign}
  return true
 }
 if(!axis(a,-b)||!axis(b,a)||!axis(c,-s)||!axis(s,c))return null;
 const t=Math.SQRT1_2;
 if(!axis((a+b)*t,(a-b)*t)||!axis((a-b)*t,(-a-b)*t)||
    !axis((c+s)*t,(c-s)*t)||!axis((c-s)*t,(-c-s)*t))return null;
 return {depth,nx,nz}
}
// Plan merges at 8 Hz, then steer the axles and integrate suspension at 120 Hz.
// Positions in this simulation are world metres. A lane change reserves both
// lanes until the rear axle has cleared the dividing line.
class MotorwayTraffic{
 constructor(mode){
  this.random=rng(83729);this.active=[];this.last=[];this.count=0;this.mode=mode;
  this.gap=[1.41,1,.733][mode]||1;
  this.intent=0;this.time=0;this.merges=0;this.impactCount=0;
  const first=[32,94,15,27,35,83],kinds=[0,3,1,2,4,5],colors=[2,11,6,0,10,3];
  for(let lane=0;lane<6;lane++)this.add(lane,first[lane],kinds[lane],colors[lane]);
  for(let i=0;i<4;i++)this.add(i,[-18,-31,-12,-38][i],[2,0,5,3][i],[3,2,10,5][i]);
  const more=[[0,79,5,0],[2,62,4,10],[3,84,3,4],[1,147,0,9]];
  for(const a of more)this.add(...a);
  this.extend(0)
 }
 speed(lane,personal){return clamp([83,71,59,49,76,65][lane]+personal,41,90)/3.6}
 add(lane,z,type=floor(this.random(0,6)),paint=floor(this.random(0,civilPaint.length))){
  if(type===this.last[lane])type=(type+1)%6;
  if(type===4&&this.random()<.7)paint=this.random()<.5?0:2;
  this.last[lane]=type;
  const c=carState(5+this.count++,z,0),against=lane>=4;
  const x=against?-13.52-4.05*(lane-4):LANES[lane];
  const personal=this.random(-7.2,7.2),target=this.speed(lane,personal);
  Object.assign(c,{lane,traffic:true,type,paint,against,target,v:target,ground:valleyFrame(x,z),angle:against?PI:0,
   path:against?PI:0,base:x,phase:this.random(0,TAU),passed:false,contact:0,close:false,
   halfWidth:[.937,.89,.978,.94,1.02,.949][type],halfLength:[2.34,2.12,2.37,2.41,2.52,2.256][type],
   personal,plan:null,signal:0,blink:false,actionAt:this.time+this.random(.45,4.5),intentSpeed:target,
   bounce:0,shiftX:0,spinKick:0,kick:0,shove:0,hazard:0,brakeTime:0,following:false,
   startLane:lane,prevZ:z,prevX:x,dx:0,front:null,weight:[1,.83,1.25,1.08,1.49,1.23][type]});
  this.active.push(c);return c
 }
 extend(z){
  for(let lane=0;lane<6;lane++){
   let tail=-Infinity,back=Infinity;
   for(const c of this.active)if(c.lane===lane||c.plan?.lane===lane){tail=max(tail,c.s);back=min(back,c.s)}
   if(lane<4&&back>z-81)this.add(lane,z-this.random(115,137));
   if(tail<z+8)tail=z+158;
   while(tail<z+377){
    const factor=lane>=4?1.38:(lane===0?1.12:lane===3?.96:1);
    tail+=this.random(40.8,68.3)*this.gap*factor;
    this.add(lane,tail)
   }
  }
 }
 clearFor(c,lane,r,seconds){
  if(lane<0||lane>3)return false;
  const dest=LANES[lane],player=r.you;
  for(const a of this.active){
   if(a===c||a.against||!(a.lane===lane||a.plan?.lane===lane||abs(a.ground.x-dest)<2.06))continue;
   const d=a.s-c.s,speed=a.v-c.v;
   const clearance=9.8+min(c.v,a.v)*.24;
   if(abs(d)<clearance||Math.sign(d)*(d+speed*seconds)<clearance)return false
  }
  const px=player.ground.x,dx=player.dx||0;
  if(abs(px-dest)<3.25||abs(px+clamp(dx*1.05,-4.2,4.2)-dest)<2.78){
   const gap=player.ground.z-c.s,speed=(r.rev?-1:1)*player.v*cos(player.path)-c.v;
   if(abs(gap)<14||Math.sign(gap)*(gap+speed*seconds)<13)return false
  }
  return true
 }
 planMoves(r){
  const p=r.you.ground;
  // Forecast the next three seconds. Faster traffic uses the left lane to
  // pass, and occasionally returns right after clearing a slower vehicle.
  for(const c of this.active){
   if(c.against)continue;
   const z=c.s-p.z;
   let space=Infinity,lead=c.target,follows=false;
   for(const a of this.active){
    if(a===c||a.against||a.s<=c.s||a.s-c.s>=space)continue;
    if(a.lane===c.lane||a.plan?.lane===c.lane||abs(c.ground.x-a.ground.x)<2.18||c.plan&&(a.lane===c.plan.lane||a.plan?.lane===c.plan.lane)){
     space=a.s-c.s;lead=a.v
    }
   }
   if(z<0&&-z<space&&abs(p.x-c.ground.x)<c.halfWidth+1.27){
    space=-z;lead=r.rev?0:r.you.v*cos(r.you.path);follows=true
   }
   const safe=(follows?11.8:6.4)+min(c.v*(this.mode===2?.70:.91),22);
   const desired=space<safe+14?clamp(lead+.8*(space-safe),0,c.target):c.target;
   c.intentSpeed=c.brakeTime>0?min(desired,c.v*.885):desired;
   if(c.plan){
    // A late arrival can still cancel a manoeuvre before the wheel turns.
    if(c.plan.elapsed<0&&!this.clearFor(c,c.plan.lane,r,1.93-c.plan.elapsed)){
     c.plan=null;c.signal=0;c.actionAt=this.time+1.55
    }
    continue
   }
   if(this.time<c.actionAt||c.hazard>0||z< -87||z>244||c.v<7||c.contact)continue;
   c.actionAt=this.time+this.random(1.38,3.23);
   const close=space<safe+24&&lead<c.target-.54;
   const pass=close||follows,keepRight=c.lane!==3&&space>43;
   const willing=this.random()< (pass?.96:keepRight?.52:.29);
   if(!willing)continue;
   const dir=pass?-1:keepRight&&this.random()<.7?1:this.random()<.57?-1:1;
   const to=c.lane+dir;
   if(!this.clearFor(c,to,r,3.2))continue;
   const duration=this.random(2.15,2.85);
   c.signal=dir;c.plan={elapsed:-this.random(.92,1.4),duration,lane:to,from:c.base};
   c.blinkStart=this.time
  }
 }
 move(r,dt){
  const z=r.you.ground.z;
  this.time+=dt;this.intent-=dt;
  if(this.intent<=0){
   this.active=this.active.filter(c=>c.s>z-156&&c.s<z+573);
   this.extend(z);this.planMoves(r);this.intent+=.125
  }
  for(const c of this.active){
   c.prevZ=c.s;c.prevX=c.ground.x;
   c.hazard=max(0,c.hazard-dt);c.brakeTime=max(0,c.brakeTime-dt);
   c.contact=max(0,c.contact-dt);
   c.blink=(c.signal!==0||c.hazard>0)&&(this.time-(c.blinkStart||0))%.666<.348;
   const oldV=c.v,dest=c.intentSpeed;
   c.brake=approach(c.brake,Number(dest<c.v-.72||c.brakeTime>0),12,dt);
   c.v+=clamp(dest-c.v,-dt*(c.brakeTime?10.4:8.92),dt*2.47);
   c.s+=(c.against?-1:1)*(c.v+c.shove)*dt;
   c.shove*=exp(-dt*3.52);
   let vx=0,lat=0;
   if(c.plan){
    const m=c.plan,t=clamp((m.elapsed+=dt)/m.duration),delta=LANES[m.lane]-m.from;
    // Quintic lane-centre profile has zero velocity and acceleration at both ends.
    c.base=m.from+delta*t*t*t*(10+t*(-15+6*t));
    vx=delta*30*t*t*(1-t)*(1-t)/m.duration;
    lat=delta*60*t*(1-t)*(1-2*t)/(m.duration*m.duration);
    if(t>=1){
     c.lane=m.lane;c.plan=null;c.signal=0;c.base=LANES[c.lane];
     c.target=this.speed(c.lane,c.personal);c.actionAt=this.time+this.random(5.6,10.4);
     this.merges++
    }
   }
   if(c.kick||c.shiftX||c.spinKick||c.bounce){
    c.kick+=(-19*c.shiftX-5.02*c.kick)*dt;
    c.shiftX=clamp(c.shiftX+c.kick*dt,-1.54,1.54);
    c.spinKick+=dt*(-27*c.bounce-5.21*c.spinKick);
    c.bounce=clamp(c.bounce+c.spinKick*dt,-.429,.429);
    if(abs(c.shiftX)+abs(c.kick)+abs(c.bounce)+abs(c.spinKick)<.0002)c.kick=c.shiftX=c.bounce=c.spinKick=0
   }
   let x=c.base+c.shiftX+.069*sin(.027*c.s+c.phase);
   if(!c.against)x=clamp(x,-9.1,9.1);
   const previous=c.angle;c.path=(c.against?PI:0)+atan2(vx+c.kick*.26,max(c.v,6));
   c.angle=c.path+c.bounce;c.yawRate=(c.angle-previous)/dt;c.slip=c.bounce;c.dx=(x-c.prevX)/dt;
   c.ground=valleyFrame(x,c.s);
   if(abs(c.s-z)<80){
    rack(c,clamp(atan2(WB*c.yawRate,max(7,c.v)),-.41,.41));rotateTires(c,dt);
    suspension(c,dt,lat-2.6*c.kick,(c.v-oldV)/dt-2*c.shove)
   }
  }
  this.separateTraffic(z)
 }
 separateTraffic(z){
  // A car pushed sideways can nudge the next one. Limit the second impulse
  // to keep a single incident from destabilising the whole pack.
  const list=this.active;
  for(let i=0;i<list.length;i++){
   const a=list[i];if(a.against||abs(a.s-z)>166)continue;
   for(let j=i+1;j<list.length;j++){
    const b=list[j];if(b.against||abs(a.s-b.s)>6.25||abs(a.ground.x-b.ground.x)>2.6)continue;
    const lead=a.s>b.s?a:b,behind=lead===a?b:a;
    const dx=lead.ground.x-behind.ground.x,overlap=a.halfWidth+b.halfWidth+.085-abs(dx);
    const depth=a.halfLength+b.halfLength+.26-(lead.s-behind.s);
    if(overlap<=0||depth<=0)continue;
    if(depth<overlap||abs(dx)<.7){
     behind.s=lead.s-a.halfLength-b.halfLength-.26;behind.v=min(behind.v,lead.v);
     behind.shove=min(behind.shove,lead.shove);behind.ground=valleyFrame(behind.ground.x,behind.s);
     behind.brake=1
    }else{
     const d=(Math.sign(dx)||1)*overlap*.501;
     lead.ground.x+=d;behind.ground.x-=d;
     lead.shiftX+=d;behind.shiftX-=d;lead.kick+=d*5;behind.kick-=d*5
    }
   }
  }
 }
 impact(r,car,frontal,dz,dx,force){
  const p=r.you,front=dz>=0?1:-1;
  const dir=abs(dx)>.12?Math.sign(dx):(car.id%2?1:-1),power=clamp(force/(frontal?26:9),.14,1);
  const weight=car.weight;
  dentCar(p,dx,dz,power*clamp(.78+weight*.18,.87,1.1),frontal);
  dentCar(car,-dx,-dz,power*clamp(1.06/weight,.78,1.12),frontal);
  car.blinkStart=this.time;car.hazard=.82+1.27*power;car.brakeTime=.17+.38*power;
  car.actionAt=this.time+3.15;car.close=false;car.passed=true;
  if(car.plan){
   car.lane=clamp(Math.round((car.ground.x+6)/4),0,3);
   car.plan=null;car.signal=0;car.base=LANES[car.lane];car.shiftX=car.ground.x-car.base;
   car.target=this.speed(car.lane,car.personal)
  }
  const offset=clamp(abs(dx)*.75,.078,1);
  const shove=(frontal?.4+3.65*offset:5.21)*power;
  car.kick+=dir*shove/weight;
  car.spinKick-=dir*front*power*(frontal?.13+offset*2.01:.77+min(1,abs(dz)/2)*1.62)/weight;
  car.shove+=frontal?front*min(16,force*1.09/(1+weight)):Math.sign(p.v-car.v)*min(2.6,.35+power*1.98);
  car.pitchRate+=front*power*(frontal?.68:.22)/weight;car.rollRate-=dir*power*.36/weight;
  car.heaveRate+=power*.46;
  p.heaveRate+=power*.52;p.pitchRate-=front*power*.58;p.rollRate+=dir*power*.42*(frontal?offset:1);
  r.knock=clamp(r.knock-dir*shove*weight*.68,-5.38,5.38);
  r.bendKick=clamp(r.bendKick-dir*front*power*(frontal?.3*offset:.83),-1.2,1.2);
  r.hitTimer=1.45;r.streak=0;r.passTime=0;r.chainTime=0;r.combo=0;r.lastSide=0;
  r.slipTarget*=.33;r.handPulse=0;
  this.impactCount++;
  if(r.impactCool<=0){
   r.hits++;r.impactCool=.39;r.lastImpact=power;r.flash=.29+.33*power;
   r.hitType=frontal?(front>0?'Front impact':'Rear impact'):'Side impact';
   r.contact(power,dir);r.event('metal',power);r.message(r.hitType,1.04)
  }
  const x=car.ground.x-dx+clamp(dx*.51,-1.06,1.06);
  const z=car.s-dz+(frontal?front*2.41:clamp(dz*.74,-1.9,1.9));
  r.scatter(x,highwayY(z),z,p.dx,(p.v+car.v)*.5,power,dir,civilPaint[car.paint]);
  const rand=r.random;
  for(let i=0;i<7+power*19;i++){
   if(r.sparks.length>=104)break;
   r.sparks.push({t:r.clock,x:x+rand(-.19,.19),y:highwayY(z)+rand(.29,.68),z:z+rand(-.24,.24),
    dx:rand(-5.4,5.4)+dir*power*1.52,dy:rand(.13,5.35)*(.52+power),dz:rand(-8,4)+.46*p.v,life:rand(.19,.43)})
  }
 }
 resolve(r,x,z,dt){
  const player=r.you,tilt=abs(sin(player.angle)),u=player.v*(r.rev?-1:1)*cos(player.path);
  for(const car of this.active){
   if(car.against)continue;
   const dz=car.s-z,dx=car.ground.x-x;
   if(abs(dz)>14){car.following=false;continue}
   const sideMargin=car.halfWidth+.979+tilt*1.6+1.36*abs(sin(car.angle));
   const bumper=car.halfLength+2.69+.11*tilt;
   const w=sideMargin-abs(dx),d=bumper-abs(dz);
   if(w<=0||dz<0||r.rev)car.following=false;
   if(car.following&&w>0){
    const followSpeed=max(0,car.v+.91*(dz-bumper-3.55));
    if(player.v>followSpeed){
     player.v=followSpeed;
     z=min(z,player.ground.z+player.v*dt*cos(player.path))
    }
   }
   if(d> -1.7&&w> -1.7){
    const hit=chassisContact(player,car,dx,dz);
    if(hit){
     const {nx,nz,depth}=hit,front=dz>=0,side=-Math.sign(dx||nx)||1;
     const tail=abs(nz)>.73||abs(nz)>.55&&abs(dx)<1.49;
     const vx=(x-player.ground.x)/dt-car.dx,vz=u-car.v-car.shove;
     const closing=max(0,nx*vx+nz*vz);
     const rubbing=abs(vz*nx-vx*nz);
     const impact=car.contact<=0&&(closing>.82||rubbing>3.4);
     const energy=hypot(closing,min(5,rubbing*.105));
     if(impact)this.impact(r,car,tail,dz,dx,energy);
     car.contact=.45;
     // Separate along the shortest contact normal. A side scrape cannot
     // push the player a full lane away or pin them behind a passing car.
     const separation=depth+.002;
     z-=nz*separation;
     const wall=roadside(false)-1.102-1.71*tilt;
     const target=x-nx*separation;
     x=clamp(target,-wall,wall);
     if(target!==x){
      const need=x-target;
      car.ground.x+=need;car.shiftX+=need;car.kick+=Math.sign(need)*.06
     }
     if(tail){
      if(front){
       car.following=true;
       const relative=max(0,u-car.v),rebound=min(8.9,relative*clamp(.12+.095*car.weight,.19,.296));
       player.v=max(0,min(player.v,car.v-rebound));
       if(impact){player.path*=.61;player.yawRate*=.35}
      }else{
       const transfer=clamp((car.v-u)*car.weight*.36,0,6.25);
       car.v=min(car.v,max(0,u)+(impact?transfer*.59:0));car.shove=min(0,car.shove);
       if(r.rev)player.v=0;
       else if(impact)player.v+=transfer*(1-.77*player.brake)
      }
     }else{
      if(sin(player.path)*side*(r.rev?-1:1)<0)player.path*=.19;
      player.angle*=.973;player.yawRate*=.73;
      if(impact){
       const glancing=clamp(abs(nz)*closing/max(player.v,2),0,.45);
       player.v*=1-clamp(.006+.009*closing+.001*rubbing+glancing*.46,.019,.34)
      }else player.v*=exp(-.109*dt)
     }
    }
   }
   if(!car.passed&&!r.rev&&player.v>car.v+.2){
    if(abs(dz)<1.5&&-w>.02&&-w<1.23)car.close=true;
    if(dz< -bumper&&player.ground.z<=car.prevZ+bumper+.018){
     car.passed=true;r.passes++;
     const near=car.close&&!r.hitTimer&&player.v>car.v+4;
     if(near){
      r.streak++;r.passTime=5;r.message('Close pass   +'+(100*min(5,r.streak)+50),1.28);
      r.event('pass',1)
     }else if(abs(dx)<6.5)r.event('pass',0);
     r.points+=50+(near?100*min(5,r.streak):0)
    }
   }
  }
  return [x,z]
 }
}
class HighwayDrive extends Race{
 constructor(skill=0,drift=false,density=1){
  super(skill,false,true);this.trial=false;descending=false;this.roam=true;
  this.drift=drift;this.slideOn=drift;this.density=density;this.waitStart=false;this.started=false;this.clock=0;
  this.passes=0;this.points=0;this.streetScore=0;this.passTime=0;this.hitTimer=0;this.streak=0;
  this.pull=1;this.topSpeed=1e3;this.gears=speedSteps;
  this.gates=0;this.nextGate=0;this.chainTime=0;this.slideTime=0;
  this.tip='';this.until=0;this.distance=0;this.travelled=0;this.offset=0;this.chunkVersion=0;
  this.resetCar(drift?0:-2,0);
  this.flow=drift?null:new MotorwayTraffic(density)
 }
 resetCar(x,z){
  const c=this.you=carState(4,0,0);this.cars=[c];c.ground=valleyFrame(x,z);
  this.mount=this.nose=0;this.slope=c.ground.grade;
  this.rev=false;this.stopFor=0;this.steer=0;this.skid=0;this.impact=0;
  this.rail=0;this.traces=[];this.sparks=[];this.pieces=[];this.nextSpark=0;this.combo=0;this.sliding=false;
  this.throttle=0;this.shift=0;this.off=0;this.cameraArm=7.65;this.liftCam=0;this.armTime=null;
  this.slipTarget=0;this.handPulse=0;this.lastSide=0;this.freeHeading=false;this.donut=0;this.slidePower=0;
  this.knock=0;this.bendKick=0;this.hits=0;this.impactCool=0;this.lastImpact=0;this.hitType='';this.flash=0;this.chainTime=0;
  this.notify.length=0
 }
 setSlide(active){
  this.slideOn=!!active;this.handPulse=0;
  this.message(active?'Drift on  ·  Gas + steer':'Drift off  ·  Grip restored',1.25);
  this.event('mode',Number(active))
 }
 message(txt,seconds=1.58){this.tip=txt;this.until=this.clock+seconds}
 rebase(){
  // Keep the paint lines, scenery and nearby traffic continuous over long runs.
  const amount=REBASE*Math.sign(this.you.ground.z);
  this.offset+=amount;this.chunkVersion++;
  this.you.ground.z-=amount;
  if(this.flow)for(const v of this.flow.active){v.s-=amount;v.ground.z-=amount}
  for(const mark of this.traces)if(mark.origin!==this.you.ground)mark.origin.z-=amount;
  for(const p of this.sparks)p.z-=amount;
  for(const p of this.pieces)p.z-=amount
 }
 update(dt,input){
  const c=this.you,v=c.v,p=c.ground,drift=this.drift,loose=this.slideOn;
  this.clock+=dt;this.steerInput(dt,input);
  for(const k of ['hitTimer','passTime','handPulse','chainTime','shift','impactCool','flash'])this[k]=max(0,this[k]-dt);
  if(!this.passTime)this.streak=0;
  this.impact=max(0,this.impact-2.15*dt);
  if(input.gas||input.brake)this.started=true;
  if(this.flow&&this.started)this.flow.move(this,dt);
  const gas=clamp(+input.gas||0),brake=clamp(+input.brake||0),hand=clamp(+input.hand||0);
  if(!this.rev){
   this.stopFor=v<.15&&brake>.53&&gas<.1?this.stopFor+dt:0;
   if(this.stopFor>.36){this.rev=true;this.stopFor=0;this.throttle=0;c.v=0;c.gear='R'}
  }else if(gas>.07&&v<.21){this.rev=false;this.throttle=0;c.gear=1;c.v=0}
  const rev=this.rev,sign=rev?-1:1;
  // A power circle starts only at low speed in the wide practice area.
  // The throttle can keep the rear tires spinning against the handbrake.
  const spin=drift&&loose&&!rev&&brake<.1&&hand>.4&&gas>.53&&abs(this.steer)>.53&&v<21;
  if(spin&&v>4.4)this.freeHeading=true;
  const targetSpin=spin?smooth(3,9,v)*Math.sign(this.steer):0;
  this.donut=approach(this.donut,targetSpin,spin?6:9,dt);
  const throttle=rev?(gas>0?0:brake):brake?0:gas;
  const braking=rev?max(gas,brake===0?.36:0):brake;
  c.hand=approach(c.hand,hand,hand?25:11,dt);
  this.throttle=approach(this.throttle,throttle*(1-c.hand*(spin?.04:.94)),throttle>this.throttle?12:22,dt);
  if(this.throttle<.001)this.throttle=0;
  c.brake=approach(c.brake,braking,braking>c.brake?19:15,dt);
  if(hand&&v>6)this.handPulse=.88;
  const speed=max(5,v),fast=smooth(4,17,v);
  const precision=loose||rev?0:smooth(5,45,v)*this.steeringFilter;
  const side=this.steer*mix(1,.58+.17*abs(this.steer),precision);
  const grinding=this.rail&&side*sign*this.rail>.06;
  this.slidePower=approach(this.slidePower,this.throttle,this.throttle>this.slidePower?12:3.9,dt);
  const slipIntent=rev||grinding?0:smooth(spin?3.3:4.8,spin?8.7:11,v)*max(this.handPulse,loose?this.slidePower:0);
  // Power-oversteer: the rear wheels spend part of their grip on drive torque.
  // Ease off to hook up, or wind on opposite lock to catch the tail.
  const wantSlip=slipIntent*(loose?(drift?.887:.822):.39)*Math.sign(side)*smooth(.063,.802,abs(side));
  const catchSlide=side*this.slipTarget<-.016;
  this.slipTarget=approach(this.slipTarget,wantSlip,catchSlide?6.7:abs(wantSlip)>abs(this.slipTarget)?5.78:loose?2.91:4.34,dt);
  const angle=abs(c.slip),slide=smooth(.046,.38,angle);
  const pace=loose?.854:.776;
  const free=this.city||drift&&this.freeHeading;
  // Once a spin is initiated headings may run through a full circle.
  // Longitudinal assistance gently aligns a released wheel to the nearest straight.
  const bearing=this.city?this.street.angle:0;
  const roadAngle=free?bearing+Math.round((c.path-bearing)/PI)*PI:0;
  const direction=c.path-roadAngle;
  const lock=pace/(1+(loose?.00463:.00544)*v*v);
  const turnAssist=clamp(-direction*WB/speed*(loose?2.8:4.22),-lock,lock);
  const alpha=clamp(-c.slip*(loose?.86:.72),-.772,.772);
  const rate=1-smooth(.018,.69,abs(side));
  let aim=side*lock+turnAssist*rate*fast+alpha*smooth(.042,.166,angle);
  if(this.city)aim=side*lock+alpha*smooth(.042,.166,angle);
  if(this.rail&&aim*sign*this.rail>0)aim=0;
  const k=rack(c,approach(c.rack,clamp(aim,-pace,pace),26,dt));
  const rearSpin=clamp(slide*this.throttle*1.3);
  const grip=(loose?16.45:18.42)+.00054*v*v;
  const power=spin?clamp((12.15-v)*3+4,-2,12):(braking?0:this.throttle)*(rev?5.15:11.64-3.6*smooth(8,36,v)-2.76*smooth(29,70,v))*(this.shift>0?.23:1)*this.pull*(1-smooth(this.topSpeed*.86,this.topSpeed*1.1,v));
  const stopping=c.brake*(12.2+.0005*v*v);
  const tires=tireForces(c,grip,power,stopping,loose?1-.61*rearSpin:1);
  const dyn=rev?0:smooth(4,11,v),beta=atan2(LR*k,1);
  const oldPath=c.path,oldRate=c.yawRate;
  // Front grip dictates the line while limited rear traction allows the body
  // to rotate farther. Smooth yaw assistance catches transitions between slides.
  const yawDemand=grinding?0:clamp(side*(loose?.448:mix(this.skill?.477:.44,8.5/speed,precision)),-.54,.54);
  const correction=(yawDemand-direction)*(loose?3.07:5.23);
  const turning=clamp(correction,-grip/speed,grip/speed);
  const loseGrip=max(slide,slipIntent*smooth(.08,.67,abs(side)),c.hand*.83);
  const sideForce=clamp(tires.lateral/speed,-grip/speed,grip/speed);
  let courseRate=mix(sideForce,turning,(loose?.61:.483)+loseGrip*(loose?.35:.422));
  if(this.city){
   const demand=sign*v*k*cos(beta)*(loose?1.26:1);
   const rateLimit=min(1.64,grip/speed);
   courseRate=clamp(demand,-rateLimit,rateLimit);
  }else if(free){
   const circle=side*min(1.46,grip/speed);
   courseRate=mix(courseRate,circle,max(abs(this.donut),smooth(.25,.73,abs(side))));
  }else if(abs(c.path)>.405&&c.path*courseRate>0)courseRate*=1-smooth(.405,.605,abs(c.path));
  const aid=(this.slipTarget-c.slip)*(loose?44:34)+10.6*(courseRate-c.yawRate);
  const angular=mix(tires.torque/1.43,aid,clamp(.26+loseGrip*.74));
  const slowRate=sign*v*k*cos(beta);
  c.yawRate=clamp(mix(slowRate,oldRate+angular*dt,dyn),-1.76,1.76);
  c.angle+=dt*(oldRate+c.yawRate)*.5;
  const highPath=oldPath+courseRate*dt;
  c.angle+=this.bendKick*dt;this.bendKick*=exp(-dt*6.37);
  c.path=mix(c.angle+beta,highPath,dyn);
  if(this.city){
   // A continuous bicycle model, with independent front wheel angles.
   // The vehicle may keep turning indefinitely. No return to a global heading.
   const response=this.slideOn?6.8:10.6;
   const slipAim=this.slipTarget*.86-beta*smooth(.2,4,v)*(1-smooth(4,13,v));
   c.path=oldPath+courseRate*dt;
   c.angle=c.path+approach(c.slip,slipAim,response,dt);
   c.yawRate=approach(oldRate,courseRate+(slipAim-c.slip)*3.1,response,dt)
  }
  // A gentle straightening force helps drivers release a digital steering key
  // after one lane change. It never chooses a lane or steers around traffic.
  if(this.city){
   const assist=(1-this.off)*rate*smooth(.217,.037,abs(direction))*smooth(7,19,v)*(loose?.12:this.skill?.51:1);
   const ease=(roadAngle-c.path)*(1-exp(-dt*1.92*assist));
   c.path+=ease;c.angle+=ease
  }else if(!rev&&dyn>.2){
   const unwind=rate*(this.skill?.8:1)*(1-.93*loseGrip)*smooth(5,15,v);
   c.path=approach(c.path,roadAngle,2.04*unwind,dt);
   c.angle=approach(c.angle,c.path,3.68*unwind,dt)
  }
  const limit=loose?.996:.465;
  c.slip=clamp(c.angle-c.path,-limit,limit);
  if(!free)c.path=clamp(c.path,-.78,.78);
  c.angle=free?c.path+c.slip:clamp(c.path+c.slip,-1.375,1.375);c.slip=c.angle-c.path;
  const drag=.00108*v*v+1.21-.98*this.throttle+dyn*tires.scrub*(loose?.275:.83)+slide*(loose?3.14:1.95);
  const acc=power-drag-max(stopping,c.hand*(spin?0:7.51))-sign*9.81*(this.city?p.grade*cos(c.path)+p.bank*sin(c.path):p.grade);
  c.v=clamp(v+acc*dt,0,rev?10.3:drift?47.2:81.6);
  if(c.v<.094&&!throttle){c.v=0;c.path=c.angle;c.slip=0;c.yawRate=0}
  const distance=(v+c.v)*.5*dt,course=(oldPath+c.path)*.5;
  let x=p.x+distance*sign*sin(course)+this.knock*dt,z=p.z+distance*sign*cos(course);
  this.knock*=exp(-dt*5.27);
  if(this.flow)[x,z]=this.flow.resolve(this,x,z,dt);
  let wall=0;
  const edge=roadside(drift)-1.09-1.71*abs(sin(c.angle));
  // Keep one contact until steering away. As the car aligns, its projected
  // width falls. Without hysteresis the same rail triggers a new hit every tick.
  const touching=this.rail&&this.rail*x>edge-.38&&side*sign*this.rail>=-.05&&(grinding||abs(c.angle-roadAngle)>.028);
  if(this.city)[x,z]=this.constrain(x,z,dt);
  else if(abs(x)>edge+.0001||touching){
   wall=Math.sign(x);x=wall*edge;
   const hit=sign*sin(c.path)*wall;
   if(hit>0||touching){
    if(this.rail!==wall&&v>2&&hit>.015){
     c.v*=clamp(.918-.56*hit,.55,.89);this.contact(min(1,.19+hit*.046*v),wall);
     this.scatter(x+wall,highwayY(z),z,c.dx,c.v,this.impact,-wall);
     dentCar(c,wall,0,.089+hit*.047*v+.0017*v,false,true);
     this.streak=0;this.hitTimer=1.2;this.chainTime=0;this.combo=0;this.lastSide=0
    }
    c.path=roadAngle;c.angle=approach(c.angle,roadAngle,11,dt);c.yawRate*=exp(-25*dt);
    this.slipTarget=0;this.handPulse=0;this.knock=0;this.bendKick=0;
    c.v*=exp(-dt*(grinding?.41:.17))
   }
  }
  this.rail=wall;
  c.ground=this.city?vakeFrame(x,z):valleyFrame(x,z);c.slip=c.angle-c.path;c.s+=hypot(x-p.x,z-p.z);
  if(this.city)c.ground.y+=this.curbLift;
  c.dx=sign*c.v*sin(c.path)+this.knock;if(!this.city)this.off=smooth(8.11,9.81,abs(x))*Number(!drift);
  this.travelled+=this.city?hypot(x-p.x,z-p.z):max(0,z-p.z);
  suspension(c,dt,mix(slowRate*v,courseRate*v,dyn),sign*acc);
  if(rev)c.v=-c.v;
  rotateTires(c,dt);
  if(rev)c.v=-c.v;
  if(!rev&&rearSpin>0)for(const w of c.wheels)if(!w.front)w.spin=(w.spin+dt*rearSpin*v*(spin?1.82:loose?.633:.28)/RADIUS)%TAU;
  const noise=max(.35*smooth(1.11,2.52,tires.peak),slide*1.29,.82*c.hand);
  this.skid=approach(this.skid,clamp(noise)*smooth(5,13,v),12,dt);
  this.sliding=!wall&&v>(loose?8:10.25)&&!rev&&!this.hitTimer&&abs(c.slip)>(this.sliding?.095:.151);
  if(this.sliding){
   this.slideTime+=dt;this.chainTime=1.72;
   if(c.slip*this.lastSide<0)this.combo+=.24;
   this.lastSide=Math.sign(c.slip);this.combo=min(4,this.combo+dt*.39);
   const value=dt*v*clamp((abs(c.slip)-.05)*4,0,2.15)*3.95*(1+this.combo);
   this.driftScore+=value;
   if(!drift&&loose)this.streetScore+=value*.682
  }else if(!this.chainTime){this.combo=0;this.lastSide=0;this.slideTime=0}
  if(drift&&z+this.offset>=gateZ(this.nextGate)){
   if(abs(x-gateX(this.nextGate))<5.3&&this.sliding){
    this.gates++;const bonus=Math.round(350*(1+this.combo));this.driftScore+=bonus;this.combo=min(4,this.combo+.4);
    this.message('Drift gate   +'+bonus,1.18);this.event('pass',1)
   }
   this.nextGate++
  }
  const steps=this.gears;
  if(!rev&&!this.shift){
   if(c.v>steps[c.gear]&&c.gear<7){c.gear++;this.shift=.116;this.event('shift')}
   if(c.gear>1&&c.v<steps[c.gear-1]*.83){c.gear--;this.shift=.091}
  }
  c.rpm=approach(c.rpm,clamp(8210*c.v/(rev?15:steps[c.gear])+this.throttle*(1104*(1-smooth(1,10,v))+1580*slide),1000,8590),13,dt);
  const last=this.traces.at(-1);
  if(this.skid>.21&&v>6&&(!last||c.s-last.s>.47)){
   this.traces.push({...rubberMark(c,this.skid,this.clock),origin:c.ground})
  }
  while(this.traces.length&&(this.traces.length>156||this.clock-this.traces[0].t>6.5))this.traces.shift();
  this.scrape(v,dt);
  const flow=smooth(7,18,c.v)*(rev?0:1);
  const look=c.angle-clamp(c.slip,-.215,.215)*flow*.69;
  const aimLine=loose||free?mix(look,c.path+.066*c.slip,max(flow,abs(this.donut))):look;
  // The chase rig follows the path even when the driver changes the tire mode mid-slide.
  const blend=loose||free?1:smooth(.08,.31,abs(c.slip));
  this.mount=approach(this.mount,mix(aimLine,c.path+.066*c.slip,blend*flow),10+flow*1.35,dt);
  this.nose=approach(this.nose,c.angle-.21*clamp(c.slip,-.215,.215)*flow,14,dt);
  this.slope=approach(this.slope,c.ground.grade*cos(this.mount)+c.ground.bank*sin(this.mount),6.8,dt);
  this.liftCam=approach(this.liftCam,this.rev?.62:0,4.6,dt);
  if(abs(z)>=REBASE)this.rebase()
 }
}
function valleyCamera(r,view,t){
 const c=r.you,p=c.ground,velocity=clamp(c.v/72),cab=view===2,near=cab||view===1,quarter=view===3;
 const steady=typeof settings==='undefined'||settings.stable!==false;
 const slim=!!r.scooter,range=slim?(quarter?3.9:4.35+2.2*velocity):quarter?7.22:7.54+.32*velocity;
 const natural=steady?r.mount:c.angle+(r.mount-c.angle)*1.51;
 const angle=near?r.nose:natural-(quarter?.425:0);
 const a=cos(angle),b=sin(angle);
 const f=min(W*.962,H*(near?1.095:r.city?1.082:1.192))*(1-.119*smooth(0,1,velocity));
 const aspect=W/H;
 let arm=near?(slim?mix(.1,(c.crown?.[1]??.1)-.05,c.pose?.air||0):cab?-.16:-2.33):range;
 const pos=d=>[p.x-b*d-(cab?.33*a:0),p.z-a*d+(cab?.33*b:0)];
 if(!near){
  if(r.city)arm=wallCamera(r,p.x,p.z,-b,-a,arm,p.y+1,(slim?.86:1.26)/range);
  const dt=r.armTime===null?.08:clamp(t-r.armTime,0,.08);r.armTime=t;
  r.cameraArm=approach(r.cameraArm,arm,arm<r.cameraArm?20:4.61,dt);
  arm=min(arm+(r.city?0:.33),r.cameraArm)
 }
 const [x,z]=pos(arm);
 const yy=slim?(near?mix(1.6,(c.crown?.[0]??1.55)+.05,c.pose?.air||0)-.9*smooth(0,.4,c.fall?c.downTime:0):quarter?1.32:1.86):near?(cab?1.085:.79):quarter?1.59:2.26;
 let y=p.y+yy-r.slope*arm+(near&&!slim?c.pitch*(cab?.55:1.49):0);
 if(!near)y+=max(0,range-arm)*(r.city?slim?.32:.46:.26)+r.liftCam;
 y=max(y,(r.city?vakeY(x,z):groundY(x,z))+.68);
 y+=(steady?.002:.009)*(1+2*r.off)*velocity*sin(t*33);
 const mid=near?(cab?.398:.45):(r.city?.389:.35)+.041*smooth(.81,1.42,aspect);
 const aim=slim?.98:.69,pitch=near?r.slope-(slim?.3:0):(p.y+aim-y)/arm+(yy-aim)/range;
 eye={position:[x,y,z],a,b,angle,velocity,heading:c.angle,f,pitch,arm,lean:slim?-(c.lean||0)*(near?.34:.16):0,
  mid:H*mid+f*(pitch-.004),px:W*.5,s:c.s,x:0}
}

