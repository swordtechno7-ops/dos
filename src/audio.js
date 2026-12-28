
"use strict";
class DriveAudio{
 constructor(){this.ready=false;this.c=null}
 init(){
  if(this.c){this.c.resume().catch(()=>{});return}
  try{
   const c=this.c=new (window.AudioContext||window.webkitAudioContext)();
   const gain=(v,dest)=>{let g=c.createGain();g.gain.value=v;g.connect(dest);return g};
   const compressor=c.createDynamicsCompressor();compressor.connect(c.destination);compressor.threshold.value=-16;
   this.main=gain(0,compressor);
   let lp=this.lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1000;lp.Q.value=.88;
   this.engine=gain(.22,this.main);lp.connect(this.engine);this.voices=[];
   const delay=c.createDelay(.23),returnMix=gain(.29,delay);
   delay.delayTime.value=.079;lp.connect(delay);delay.connect(returnMix);
   this.echo=gain(0,this.main);delay.connect(this.echo);
   const harmonics=[0,.48,.19,.102,.75,.04,.13,.095,.38,.076,.024,.072,.17,.016,.062,.011,.08,.052,.043,.017,.03];
   let wave=c.createPeriodicWave(new Float32Array(harmonics.length),new Float32Array(harmonics));
   for(let i=0;i<3;i++){
    let o=c.createOscillator();o.setPeriodicWave(wave);o.frequency.value=20;o.connect(gain([.58,.36,.19][i],lp));o.start();this.voices.push(o)
   }
   let noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate),buf=noise.getChannelData(0);
   for(let i=0;i<buf.length;i++)buf[i]=Math.random()*2-1;
   const filtered=(type,freq,q)=>{
    let src=c.createBufferSource(),f=c.createBiquadFilter();src.buffer=noise;src.loop=true;src.connect(f);src.start();
    f.type=type;f.Q.value=q;f.frequency.value=freq;let g=gain(0,this.main);f.connect(g);g.filterNode=f;return g
   };
   this.air=filtered('lowpass',1300,.82);this.grip=filtered('bandpass',1350,6);this.crash=filtered('lowpass',679,1.6);
   this.crunch=filtered('bandpass',1670,.83);this.rattle=filtered('highpass',2970,.65);
   this.traffic=filtered('bandpass',337,1.45);this.tires=filtered('highpass',1330,.94);
   if(c.createStereoPanner){
    this.streetPan=c.createStereoPanner();this.streetPan.connect(this.main);
    for(const node of [this.tires,this.traffic]){node.disconnect();node.connect(this.streetPan)}
   }
   this.pass=filtered('bandpass',740,.91);
   this.tarmac=filtered('bandpass',275,.72);
   this.burble=filtered('lowpass',310,2.4);this.intake=filtered('bandpass',510,2.47);
   this.relief=filtered('bandpass',2740,2.3);this.scrape=filtered('highpass',3540,1.02);
   this.whine=c.createOscillator();this.whine.type='sine';this.whine.frequency.value=700;
   this.turbo=gain(0,this.main);this.whine.connect(this.turbo);this.whine.start();
   this.fire=c.createOscillator();this.fire.type='triangle';this.fire.frequency.value=88;
   this.exhaust=gain(0,lp);this.fire.connect(this.exhaust);this.fire.start();
   this.lastGas=0;this.boost=0;this.lastRelease=-1;this.lastTick=0;
   this.ready=true
  }catch(e){this.c=null}
 }
 tone(hz,end,duration,volume){
  if(!this.ready)return;
  const c=this.c,t=c.currentTime,o=c.createOscillator(),g=c.createGain();
  o.connect(g);g.connect(this.main);g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+duration);o.start();o.stop(t+duration+.02)
 }
 vent(level){
  const now=this.c.currentTime,boost=clamp(level);
  if(now-this.lastRelease<.23||boost<.16)return;
  this.lastRelease=now;
  const f=this.relief.filterNode.frequency,g=this.relief.gain;
  g.cancelScheduledValues(now);f.cancelScheduledValues(now);
  f.setValueAtTime(3250+1350*boost,now);f.exponentialRampToValueAtTime(910,now+.265);
  g.setValueAtTime(.001,now);g.linearRampToValueAtTime(.52*boost,now+.018);
  g.exponentialRampToValueAtTime(.0001,now+.34);
  for(let j=0;j<3;j++){
   const t=now+.011+.052*j;
   const osc=this.c.createOscillator(),env=this.c.createGain();
   osc.type='sine';osc.frequency.setValueAtTime((1430+850*boost)*(1-.107*j),t);
   osc.frequency.exponentialRampToValueAtTime(910-j*93,t+.061);
   env.gain.setValueAtTime(.0001,t);env.gain.linearRampToValueAtTime(.034*boost/(1+j),t+.011);env.gain.exponentialRampToValueAtTime(.0001,t+.064);
   osc.connect(env);env.connect(this.main);osc.start(t);osc.stop(t+.079)
  }
  this.boost*=.33
 }
 event(name,value){
  if(!this.ready)return;
  if(name==='mode'){this.tone(value?440:690,value?920:356,.168,.091)}
  if(name==='metal'){
   const t=this.c.currentTime,v=.23+value*.74;
   this.tone(107+value*40,32,.27,v*.28);
   this.tone(601,174,.109,v*.073);
   const ring=(channel,amount,delay,life)=>{
    const g=channel.gain;
    g.cancelScheduledValues(t);g.setValueAtTime(.001,t);
    g.linearRampToValueAtTime(amount*v,t+delay);g.exponentialRampToValueAtTime(.0001,t+life)
   };
   ring(this.crunch,.72,.005,.208+.17*v);ring(this.rattle,.185,.027,.29+.25*v)
  }
  if(name==='pass'){
   const now=this.c.currentTime,g=this.pass.gain,hz=this.pass.filterNode.frequency;
   hz.cancelScheduledValues(now);hz.setValueAtTime(920,now);hz.exponentialRampToValueAtTime(258,now+.32);
   g.cancelScheduledValues(now);g.setValueAtTime(.028,now);g.linearRampToValueAtTime(value?.31:.12,now+.055);g.exponentialRampToValueAtTime(.0001,now+.42)
  }
  if(name==='beep')this.tone(value?630:1110,value?630:1110,value?.28:.74,.24);
  if(name==='bump'){
   const force=Math.min(1,Math.abs(value)),t=this.c.currentTime;
   this.tone(116+force*34,39-force*12,.18+.25*force,.08+.33*force);
   const thud=this.crash.gain;thud.cancelScheduledValues(t);
   thud.setValueAtTime(.12+.54*force,t);thud.setTargetAtTime(0,t,.048+.081*force)
  }
  if(name==='star'){this.tone(520,900,.12,.14);this.tone(780,1320,.3,.1)}
  if(name==='coin')this.tone(1180,1760,.16,.1);
  if(name==='shift'){this.tone(105,45,.154,.18);this.vent(this.boost*.78)}
 }
 // Electric hub motor for scooters, and the siren of the nearest patrol car.
 chase(r,voice,t){
  if(!this.hub){
   const c=this.c,node=(type,hz)=>{const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=hz;g.gain.value=0;o.connect(g);g.connect(this.main);o.start();return {o,g}};
   this.hub=node('sawtooth',90);this.hub2=node('sine',400);this.siren=node('triangle',700);this.blades=node('sawtooth',19)
  }
  const v=r.you.v,e=voice.electric;
  this.hub.o.frequency.setTargetAtTime(60+v*21,t,.05);this.hub2.o.frequency.setTargetAtTime(320+v*74,t,.05);
  this.hub.g.gain.setTargetAtTime(e?(.012+.03*r.throttle)*smooth(.2,3,v):0,t,.06);this.hub2.g.gain.setTargetAtTime(e?(.014+.034*r.throttle)*smooth(.2,4,v):0,t,.06);
  const f=r.police,d=f&&f.stars?f.near:999,phase=r.clock%(f?.stars>3?.72:1.5);
  const hz=f?.stars>3?(phase<.36?880:1230):660+560*(.5-.5*cos(phase/1.5*TAU));
  this.siren.o.frequency.setTargetAtTime(hz,t,.03);
  this.siren.g.gain.setTargetAtTime(.15*smooth(130,8,d)**2+(f?.stars?.012:0),t,.12);
  this.blades.g.gain.setTargetAtTime(f?.chopper.on>.1?.1*f.chopper.on:0,t,.2)
 }
 update(r,on){
  if(!this.ready)return;
  let t=this.c.currentTime;
  this.main.gain.setTargetAtTime(on?.51:0,t,.052);
  if(!r||!on){this.boost=0;this.lastGas=0;return}
  const dt=clamp(t-this.lastTick,.001,.14);this.lastTick=t;
  const gas=r.throttle,rpm=r.you.rpm,voice=playerVoice(),motor=voice.level;
  this.boost=approach(this.boost,gas*smooth(2440,6820,rpm),gas>.6?4.7:8,dt);
  this.whine.frequency.setTargetAtTime(540+1970*this.boost+.047*rpm,t,.069);
  this.turbo.gain.setTargetAtTime(.018*motor*this.boost**1.62,t,.07);
  this.intake.gain.setTargetAtTime(motor*gas*.125*smooth(1780,6230,rpm),t,.059);
  this.intake.filterNode.frequency.setTargetAtTime(273+rpm*.133,t,.081);
  this.fire.frequency.setTargetAtTime(rpm*voice.fire/60,t,.025);
  this.exhaust.gain.setTargetAtTime(motor*(.137+.218*gas)*(.24+.76*smooth(1000,3700,rpm)),t,.053);
  this.scrape.gain.setTargetAtTime(r.rail?.13*smooth(6,36,r.you.v):0,t,.033);
  const rev=r.you.rpm/60*voice.rev;
  const cabin=settings.cam===2;
  this.echo.gain.setTargetAtTime(r.city?.033:r.roam?0:.091*shelterAt(r.you.s),t,.089);
  this.voices.forEach((o,i)=>o.frequency.setTargetAtTime(max(17,rev*[1,.497,1.011][i])*(1+.006*sin(t*22+i)),t,.041));
  this.lp.frequency.setTargetAtTime((350+rev*9.2+420*r.throttle)*(cabin?.71:1),t,.09);
  this.engine.gain.setTargetAtTime(motor*(.19+.089*r.throttle+.045*rev/125)*(r.shift>0?.56:1),t,.045);
  this.air.gain.setTargetAtTime((.005+.282*(r.you.v/82)**1.47)*(cabin?.39:1),t,.1);
  this.air.filterNode.frequency.setTargetAtTime(480+13*r.you.v,t,.18);
  this.tarmac.gain.setTargetAtTime((.022+.15*(r.roam?r.off:smooth(3.92,4.32,abs(r.you.x))))*smooth(2,22,r.you.v),t,.07);
  let roadMix=0,passAir=0,freq=285,pan=0;
  const yaw=(cabin?r.you.angle+(r.lookYaw||0):r.mount+(settings.cam===0?r.orbitYaw||0:settings.cam===3?-.425:0))||0;
  const speed=r.you.v*(r.rev?-1:1);
  if(r.flow&&r.started)for(const other of r.flow.active){
   const gap=other.s-r.you.ground.z;if(abs(gap)>38)continue;
   const dx=other.ground.x-r.you.ground.x,dist=hypot(dx,gap);
   const level=smooth(36,2,dist)**2;
   const vx=speed*sin(r.you.path)-other.v*sin(other.path),vz=speed*cos(r.you.path)-other.v*cos(other.path);
   const relative=hypot(vx,vz);
   const towards=(gap*vz+dx*vx)/max(1,dist);
   pan+=level*.086*(dx*cos(yaw)-gap*sin(yaw))/max(1,dist);
   roadMix+=level*.086;passAir+=level*.037*smooth(2,37,abs(relative));
   freq+=level*(other.type===4?38:75)*clamp(1+towards/60,.5,1.81)
  }
  this.streetPan?.pan.setTargetAtTime(clamp(pan/max(.001,roadMix),-.93,.93),t,.048);
  this.traffic.gain.setTargetAtTime(min(.26,roadMix)*(cabin?.62:1),t,.073);
  this.traffic.filterNode.frequency.setTargetAtTime(freq,t,.05);
  this.tires.gain.setTargetAtTime(min(.1,passAir)*(cabin?.54:1),t,.088);
  this.grip.filterNode.frequency.setTargetAtTime(930+465*r.skid+114*sin(t*23)+2.7*r.you.v,t,.059);
  this.grip.gain.setTargetAtTime(.46*r.skid,t,.075);
  if(this.lastGas>.62&&r.throttle<.62&&rev>74&&r.clock>0){
   this.vent(this.boost);
   this.burble.gain.setTargetAtTime(.26,t,.018);
   this.burble.gain.setTargetAtTime(0,t+.073,.092)
  }
  this.lastGas=r.throttle;this.chase(r,voice,t)
 }
}

