
"use strict";
// Every sound is made here from tones and noise; there are no recordings.
// Hub motor, tyres, wheelies, falls, horns, the city around you, and the menu.
class GameAudio extends DriveAudio{
 init(){
  const first=!this.c;super.init();if(!first||!this.ready)return;
  const c=this.c,gain=(v,to)=>{const g=c.createGain();g.gain.value=v;g.connect(to);return g};
  this.menu=gain(1,this.press);this.fx=gain(1.9,this.main);this.world=gain(1.5,this.main);
  const osc=(type,hz,to)=>{const o=c.createOscillator(),g=gain(0,to);o.type=type;o.frequency.value=hz;o.connect(g);o.start();return {o,g}};
  const hiss=(type,hz,q,to)=>{const s=c.createBufferSource(),f=c.createBiquadFilter(),g=gain(0,to);s.buffer=this.noise;s.loop=true;s.loopStart=.3*Math.random();f.type=type;f.frequency.value=hz;f.Q.value=q;s.connect(f);f.connect(g);s.start();return {f,g}};
  // Hub motor: rotor hum, winding whine and a gritty growl under load.
  const body=this.motorTone=c.createBiquadFilter();body.type='lowpass';body.frequency.value=900;body.Q.value=1.1;body.connect(this.main);
  this.hub=osc('sawtooth',70,body);this.growl=osc('square',46,body);this.hub2=osc('triangle',420,body);this.hub3=osc('sine',900,this.main);
  this.roll=hiss('bandpass',240,.8,this.main);this.tread=osc('triangle',60,this.main);this.disc=osc('sine',2350,this.main);this.disc2=osc('sine',3140,this.main);
  this.drag=hiss('bandpass',2600,1.4,this.main);this.gust=hiss('bandpass',620,.7,this.main);
  this.siren=osc('triangle',700,this.main);this.siren2=osc('sawtooth',700,this.main);
  // Rotor blades: low noise switched on and off by a slow square wave.
  const chop=gain(0,this.main),air=hiss('lowpass',210,1.2,chop),lfo=osc('square',12.5,chop.gain);air.g.gain.value=1;this.blades={chop,lfo};
  this.hum=hiss('lowpass',170,.5,this.world);this.leaves=hiss('highpass',3800,.4,this.world);
  this.nextBird=0;this.nextTick=0
 }
 // Browsers only let sound start after a tap, and phones stop it after a call
 // or a visit to another app. Any tap brings it back.
 wake(){if(!settings.sound)return;if(!this.c||this.c.state!=='running'){this.init();this.update(race,state==='drive'&&!panel)}}
 out(pan,to){
  if(!pan||!this.c.createStereoPanner)return to;
  const p=this.c.createStereoPanner();p.pan.value=clamp(pan,-1,1);p.connect(to);return p
 }
 note(hz,end,time,volume,{type='sine',wait=0,pan=0,to=this.fx,attack=.004}={}){
  const c=this.c,t=c.currentTime+wait,o=c.createOscillator(),g=c.createGain();
  o.type=type;o.frequency.setValueAtTime(hz,t);if(end!==hz)o.frequency.exponentialRampToValueAtTime(max(12,end),t+time);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+time);
  o.connect(g);g.connect(this.out(pan,to));o.start(t);o.stop(t+time+.02)
 }
 puff(type,hz,end,q,time,volume,{wait=0,pan=0,to=this.fx,attack=.004}={}){
  const c=this.c,t=c.currentTime+wait,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();
  s.buffer=this.noise;s.loop=true;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(hz,t);f.frequency.exponentialRampToValueAtTime(max(20,end),t+time);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+time);
  s.connect(f);f.connect(g);g.connect(this.out(pan,to));s.start(t,Math.random()*1.4);s.stop(t+time+.02)
 }
 click(){if(this.ready&&settings.sound){this.puff('bandpass',2600,1500,1.6,.035,.34,{to:this.menu});this.note(520,340,.045,.12,{to:this.menu})}}
 event(name,value=0){
  if(!this.ready||!settings.sound)return;
  const own=this.cues[name];own?own.call(this,value):super.event(name,value)
 }
 update(r,on){
  super.update(r,on);if(!this.ready)return;
  const t=this.c.currentTime;this.menu.gain.setTargetAtTime(settings.sound?1:0,t,.03);
  if(r&&on&&r.city)this.city(r,t);else if(this.world)this.world.gain.setTargetAtTime(0,t,.1)
 }
 // Called by the base class every frame.
 chase(r,voice,t){
  const c=r.you,v=c.v,s=r.scooter,to=(g,x,k=.06)=>g.gain.setTargetAtTime(x,t,k),hz=(o,x,k=.04)=>o.frequency.setTargetAtTime(x,t,k);
  const up=s?clamp(c.wheelie*1.6):0,moving=smooth(.15,2.5,v),fallen=c.fall>0;
  if(s){
   const size=s.twin?.8:1,load=fallen?0:max(r.throttle*(1-.45*clamp(v/r.topSpeed)),up*.75*(r.pulling?1:.55)),spin=v/s.r;
   // Pole pairs times wheel turns: the note you hear rises with the speed.
   const base=(48+spin*2.55)*size,cut=c.brake>.05&&v>1?.6:1;
   hz(this.hub.o,base);hz(this.growl.o,base*.5);hz(this.hub2.o,190+base*3.02);hz(this.hub3.o,420+base*6.05*cut);
   this.motorTone.frequency.setTargetAtTime(420+base*4+1500*load,t,.06);
   to(this.hub.g,(.026+.13*load)*moving);to(this.growl.g,.08*load**1.5*smooth(.1,1.4,v));
   to(this.hub2.g,(.024+.08*load)*moving);to(this.hub3.g,(.006+.022*load+.022*(cut<1?c.brake:0))*smooth(1,5,v));
   // Tyres: hiss, plus the drumming of a knobbly tread.
   to(this.roll.g,(.03+.11*smooth(2,14,v)+.12*r.off*smooth(1,6,v))*moving*(1-.35*up));this.roll.f.frequency.setTargetAtTime(170+v*24,t,.1);
   hz(this.tread.o,30+v*9.5);to(this.tread.g,s===scooterSpecs.g2||s===scooterSpecs.g4||r.off>.4?.05*smooth(2,9,v)*(1-.4*up):.012*smooth(2,9,v));
   // Brake disc rubs, then squeals just before you stop.
   const rub=fallen?0:c.brake*smooth(.25,1.2,v);hz(this.disc.o,2280+60*sin(t*31)+v*22);hz(this.disc2.o,3120+v*31);
   to(this.disc.g,.02*rub*smooth(4.5,1.4,v),.03);to(this.disc2.g,.009*rub*smooth(3.5,1,v),.03);
   to(this.drag.g,r.onBar?.2*smooth(.2,5,v):fallen&&c.downTime>.25?.2*smooth(.3,4,v):.022*rub,.03);this.drag.f.frequency.setTargetAtTime(r.onBar?3300+500*sin(t*47):fallen?1500+400*sin(t*39):4200,t,.02);
   to(this.gust.g,.075*up*smooth(2,10,v)*(1+.3*sin(t*5)),.1);
   if(v>3&&!fallen&&t>this.nextTick){
    // Joints and small stones under the wheels.
    this.nextTick=t+(.25+1.3*Math.random())*8/v;this.puff('bandpass',500+900*Math.random(),260,1.2,.05,.05+.07*Math.random());
    if(Math.random()<.3)this.note(1900+1400*Math.random(),1500,.05,.006)
   }
  }else for(const n of [this.hub,this.growl,this.hub2,this.hub3,this.roll,this.tread,this.disc,this.disc2,this.drag,this.gust])to(n.g,0);
  const f=r.police,d=f&&f.stars?f.near:999,fast=f?.stars>3,phase=r.clock%(fast?.34:2.6);
  const wail=fast?(phase<.17?1240:830):620+760*(.5-.5*cos(phase/2.6*TAU));
  hz(this.siren.o,wail,.015);hz(this.siren2.o,wail*1.006,.015);
  const near=smooth(130,8,d)**2;to(this.siren.g,.13*near+(f?.stars?.01:0),.12);to(this.siren2.g,.03*near,.12);
  const heli=f?.chopper.on>.1?f.chopper.on:0;to(this.blades.lfo.g,.13*heli,.2);this.blades.chop.gain.setTargetAtTime(.13*heli,t,.2)
 }
 // The street: distant traffic, wind in the trees, birds by day and crickets
 // at night, impatient drivers, and people who like a long wheelie.
 city(r,t){
  const night=settings.daytime===2,dt=clamp(t-(this.cityAt||t),0,.2),pan=()=>1.7*Math.random()-.85;this.cityAt=t;
  this.world.gain.setTargetAtTime(settings.cam===2?.5:1.5,t,.1);
  this.hum.g.gain.setTargetAtTime((night?.09:.16)+.03*sin(t*.31),t,.3);this.leaves.g.gain.setTargetAtTime(.007+.005*sin(t*.47)*sin(t*.23),t,.3);
  if(t>this.nextBird){
   const at=pan(),volume=.012+.02*Math.random();
   if(night){this.nextBird=t+.7+1.6*Math.random();const hz=4100+500*Math.random();for(let i=0;i<4;i++)this.note(hz,hz*1.01,.035,volume*.5,{wait:i*.052,pan:at,to:this.world})}
   else{
    this.nextBird=t+1.1+4.5*Math.random();const hz=2500+1900*Math.random(),n=2+floor(5*Math.random()),drop=Math.random()<.5?.72:1.32;
    for(let i=0;i<n;i++)this.note(hz*(1+.06*(i%2)),hz*drop,.07+.05*Math.random(),volume,{wait:i*(.1+.03*Math.random()),pan:at,to:this.world,attack:.015})
   }
  }
  const p=r.you.ground,yaw=r.mount||0;
  for(const v of r.flow?.active||[]){
   if(v.police||v.parked||!v.ground)continue;
   const x=p.x-v.ground.x,z=p.z-v.ground.z,d=hypot(x,z),ahead=x*sin(v.angle)+z*cos(v.angle),side=x*cos(v.angle)-z*sin(v.angle);
   if(!(ahead>1&&ahead<11&&abs(side)<1.7&&v.v<1.4&&r.started)){v.wait=min(0,(v.wait||0)+dt);continue}
   v.wait=(v.wait||0)+dt;if(v.wait<2.4)continue;
   v.wait=-3-6*Math.random();this.cues.honk.call(this,{pan:clamp((-x*cos(yaw)+z*sin(yaw))/max(2,d),-.8,.8),level:smooth(30,3,d),low:v.type===4,times:1+floor(2.3*Math.random())})
  }
  if(r.scooter&&r.airTime>3.2&&!r.cheered&&r.you.wheelie>.2){r.cheered=true;if(!night||Math.random()<.4)this.cues.cheer.call(this,pan()*.7)}
  if(r.scooter&&!r.airTime)r.cheered=false
 }
}
GameAudio.prototype.cues={
 // Wheelies
 lift(v){this.puff('bandpass',420,1500,.9,.3,.16+.1*v,{attack:.07});this.note(86,150,.3,.16,{type:'triangle',attack:.05});this.note(240,620,.34,.03,{type:'sawtooth',attack:.12});this.puff('lowpass',300,120,1,.09,.3)},
 move(v){this.puff('bandpass',700,1900,.8,.17,.085+.05*v,{attack:.06});if(v>.9)for(const w of [0,.05])this.puff('bandpass',1500,1100,1.4,.05,.12,{wait:.1+w})},
 land(v){
  this.note(104,38,.17+.1*v,.24+.3*v);this.puff('lowpass',420,130,1.1,.13+.08*v,.4+.45*v);
  this.puff('bandpass',2300,1200,3.2,.1,.12+.2*v,{wait:.012});this.note(1180,820,.09,.03+.03*v,{type:'triangle',wait:.015}); // tyre chirp
  for(let i=0;i<3;i++)this.note(1500+640*i,1380+600*i,.05,.02*v,{wait:.03+.035*i,type:'triangle'});this.note(210,150,.2,.03*v,{type:'sawtooth',wait:.06})
 },
 bar(v){for(const [hz,a] of [[1240,.11],[2110,.07],[3390,.05]])this.note(hz,hz*.985,.22,a*(.5+v),{type:'triangle'});this.puff('highpass',2600,3600,.8,.12,.3)},
 cheer(pan){this.note(1250,2350,.2,.05,{pan,attack:.04});this.note(1300,2250,.17,.055,{pan,wait:.32,attack:.03});this.note(2250,1050,.33,.05,{pan,wait:.49,attack:.02})},
 // Riding
 curb(v){this.note(92,44,.12,.2*v);this.puff('lowpass',520,160,1,.09,.42*v);this.puff('bandpass',2500,1900,1.5,.07,.1*v,{wait:.05})},
 fall(v){
  this.note(120,36,.26,.36);this.puff('lowpass',800,120,1,.25,.65);
  let at=.03;for(let i=0;i<7;i++){const k=(1-i/8)*(.6+.4*v),hz=900+2200*Math.random();this.note(hz,hz*.97,.09,.07*k,{type:'triangle',wait:at});this.puff('bandpass',1400+1800*Math.random(),900,1.3,.06,.3*k,{wait:at});at+=.05+.09*Math.random()*(1+i*.3)}
 },
 honk({pan=0,level=1,low=false,times=1}={}){
  const a=low?236:398,b=low?298:502;let at=0;
  for(let i=0;i<times;i++){const n=i===times-1?.42:.14;for(const hz of [a,b,a*2.01])this.note(hz,hz,n,.055*level*(hz>a*1.9?.5:1),{type:'sawtooth',wait:at,pan,attack:.012,to:this.world});at+=n+.05}
 },
 start(electric){
  if(electric){[660,880,1320].forEach((hz,i)=>this.note(hz,hz,.12,.07,{wait:.1*i}));this.puff('bandpass',1700,1100,2,.03,.25);return}
  for(let i=0;i<5;i++){this.note(118-i*3,84,.1,.2,{type:'sawtooth',wait:i*.105});this.puff('bandpass',900,500,1.2,.08,.13,{wait:i*.105})}
  this.puff('lowpass',900,260,1,.5,.4,{wait:.53,attack:.05})
 },
 // Coins, shop and jobs play even while the game is paused.
 cash(){const to=this.menu;[[1568,0],[2093,.07],[2637,.14]].forEach(([hz,wait])=>{this.note(hz,hz,.22,.1,{to,wait,type:'triangle'});this.note(hz*2.76,hz*2.76,.09,.02,{to,wait})})},
 buy(){const to=this.menu;this.puff('bandpass',3200,2400,1,.05,.3,{to});this.puff('lowpass',700,300,1,.09,.5,{to,wait:.07});[784,1047,1319,1568].forEach((hz,i)=>this.note(hz,hz,.32,.11,{to,wait:.12+.075*i,type:'triangle'}))},
 deny(){const to=this.menu;this.note(196,180,.13,.2,{to,type:'triangle'});this.note(156,140,.2,.2,{to,type:'triangle',wait:.13})},
 coin(){const to=this.menu;this.note(988,988,.09,.14,{to,type:'triangle'});this.note(1319,1319,.24,.14,{to,wait:.08,type:'triangle'})},
 job(){const to=this.menu;[[880,0],[1175,.12],[880,.3],[1175,.42]].forEach(([hz,wait])=>this.note(hz,hz,.16,.1,{to,wait}))},
 level(){const to=this.menu;[523,659,784,1047].forEach((hz,i)=>{this.note(hz,hz,.42,.12,{to,wait:.1*i,type:'triangle'});this.note(hz*2,hz*2,.3,.035,{to,wait:.1*i})});for(const hz of [523,659,784,1047])this.note(hz,hz,.8,.06,{to,wait:.45,type:'triangle'})},
 best(){this.cues.level.call(this)},
 // Police
 star(v){
  this.puff('bandpass',1900,1700,2.4,.09,.24);this.note(1480,1480,.06,.06,{type:'square',wait:.1});this.puff('bandpass',1500,1300,3,.34,.17,{wait:.17,attack:.02});this.puff('bandpass',2100,1900,2.4,.05,.24,{wait:.55});
  this.note(98,92,.5,.2,{type:'sawtooth',attack:.02});this.note(146+12*v,139+12*v,.5,.09,{type:'sawtooth',attack:.02})
 },
 escaped(){[392,523,659].forEach((hz,i)=>this.note(hz,hz,.35,.1,{wait:.13*i,type:'triangle'}));this.puff('lowpass',500,200,.7,.8,.14,{attack:.2})},
 busted(){const to=this.menu;this.puff('bandpass',3100,2500,3,.06,.4,{to});this.puff('bandpass',3300,2700,3,.06,.4,{to,wait:.14});[330,277,220].forEach((hz,i)=>this.note(hz,hz*.99,.42,.15,{to,wait:.3+.22*i,type:'sawtooth',attack:.02}))}
};
