
"use strict";
function shine(c,x,y,r,color,amount=1){
 if(x+r<0||x-r>W||y+r<0||y-r>H||r<=0)return;
 let g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,'rgba('+color+','+amount+')');g.addColorStop(.22,'rgba('+color+','+(amount*.4)+')');g.addColorStop(1,'rgba('+color+',0)');
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function renderHighlights(c){
 c.save();c.globalCompositeOperation='screen';
 for(let [p,a,own] of glowPoints){
  let [x,y]=px(p);
  const radius=eye.f/p[2];
  const intensity=min(1,a*1.18);
  shine(c,x,y,radius*.43,'255,19,1',.49*intensity);
  shine(c,x,y,radius*.154,'255,32,2',.72*intensity);
  if(own||radius>28){
   c.save();c.translate(x,y);c.scale(1,.196);
   shine(c,0,0,radius*.369,'255,28,2',.83*intensity);c.restore()
  }
 }
 c.restore()
}
// Optical bloom around the physical, animated lamp. Skip any turn signal
// blocked by a nearer vehicle, including the player's own rear deck.
const signalHousings=[
 [.746,.746,-.17],[.712,.611,.299],[.781,.879,-.189],
 [.759,.708,-.276],[.864,.937,-.331],[.787,.747,.049]
];
function signalBloom(ctx,r,cam){
 const cars=r.flow.active,here=r.you.ground;
 for(const v of cars){
  const d=v.s-here.z;
  if(v.against||d<3.2||d>74||!v.blink)continue;
  const [sx,h,tail]=signalHousings[v.type],a=cos(v.angle),b=sin(v.angle),back=tail-CG-.033;
  for(const s of [-1,1]){
   if(!v.hazard&&s!==v.signal)continue;
   const pos=point(v.ground,s*sx*a+back*b,h,back*a-s*sx*b),p=proj(pos);
   if(p[2]<1.6)continue;
   const [x,y]=px(p);
   if(x<0||x>W||y<0||y>H)continue;
   let hidden=false;
   const eyeX=eye.position[0],eyeZ=eye.position[2],span=pos[2]-eyeZ;
   if(span<=.05)continue;
   const blocked=(obj,width,height)=>{
    const t=(obj.z-eyeZ)/span;
    return t>0&&t<1&&abs(eyeX+(pos[0]-eyeX)*t-obj.x)<width&&eye.position[1]+(pos[1]-eye.position[1])*t<obj.y+height
   };
   if((cam===0||cam===3)&&blocked(here,1.01,1.23))continue;
   for(const u of cars){
    if(u!==v&&u.s>eyeZ&&u.s<pos[2]&&blocked(u.ground,u.halfWidth,u.type===4?2.21:1.52)){hidden=true;break}
   }
   if(hidden)continue;
   const scale=eye.f/p[2],intensity=.76*smooth(74,46,d);
   shine(ctx,x,y,max(5,.48*scale),'255,123,9',intensity);
   shine(ctx,x,y,max(2.1,.197*scale),'255,166,12',intensity);
   ctx.fillStyle='rgba(255,185,31,'+intensity+')';
   ctx.beginPath();ctx.ellipse(x,y,max(1.32,scale*.11),max(.9,scale*.033),0,0,TAU);ctx.fill()
  }
 }
}
function renderHud(c,r,mobile,cam=0){
 c.clearRect(0,0,W,H);
 c.save();
 const open=r.roam?clamp(driveLight(r)):1-shelterAt(eye.s),toward=clamp(1-abs(eye.angle+.73)*.665),strength=(.17+.83*toward)*shadeAt(r.you.s)*open;
 c.globalCompositeOperation='screen';
 if(typeof summit==='undefined'||!summit){
 const delta=-.554-eye.angle;
 if(r.roam&&open>.93&&cos(delta)>.46){
  const sx=W*.5+eye.f*sin(delta)/cos(delta),sy=eye.mid-eye.f*.305/cos(delta);
  shine(c,sx,sy,H*.52,'255,203,127',.28);
  shine(c,sx,sy,H*.135,'255,227,182',.48);
  shine(c,sx,sy,H*.044,'255,246,220',.88);
  shine(c,sx,sy,H*.024,'255,248,241',.92)
 }
 const origin=W*.16-clamp(eye.angle,-1.52,1.52)*W*.33;
 shine(c,origin,-H*.027,H*.694,'255,219,157',.305*strength);
 shine(c,origin,-H*.091,H*.262,'255,247,221',.41*strength*strength);
 if(open<.98){
  const amber=c.createLinearGradient(0,0,0,H);
  amber.addColorStop(0,'rgba(255,206,140,'+.056*(1-open)+')');amber.addColorStop(.48,'rgba(255,246,224,0)');
  c.fillStyle=amber;c.fillRect(0,0,W,H)
 }
 renderHighlights(c);
 for(const particle of r.sparks||[]){
  const age=r.clock-particle.t;if(age<0||age>particle.life)continue;
  const at=t=>proj([particle.x+particle.dx*t,particle.y+particle.dy*t-6.4*t*t,particle.z+particle.dz*t]);
  const a=at(age),b=at(max(0,age-.022));
  if(a[2]<.38||b[2]<.38)continue;
  c.beginPath();c.moveTo(...px(a));c.lineTo(...px(b));c.lineWidth=1.35;
  c.strokeStyle='rgba(255,188,64,'+smooth(particle.life,0,age)+')';c.stroke()
 }
 if(r.pieces?.length){
  c.save();c.globalCompositeOperation='source-over';
  for(const p of r.pieces){
   const pt=proj([p.x,p.floor+p.height,p.z]);
   if(pt[2]<1.02)continue;
   const [x,y]=px(pt),a=cos(p.yaw),b=sin(p.yaw),scale=eye.f/pt[2],width=p.w*scale;
   // Don't paint through the rear deck of the hero car on the software path.
   if(cam===0&&!eye.orbit&&abs(x-W*.5)<H*.2&&y>.544*H&&y<.84*H&&pt[2]>eye.arm-2.2)continue;
   c.globalAlpha=smooth(p.life,p.life-.23,r.clock-p.t);c.fillStyle=p.paint;
   c.beginPath();c.moveTo(x-a*width,y-b*width);c.lineTo(x+a*width,y+b*width);
   c.lineTo(x-b*p.h*scale,y+a*p.h*scale);c.fill()
  }
  c.restore()
 }
 }
 if(r.flow)signalBloom(c,r,cam);
 c.restore();
 if(r.done||r.roam)return;
 let tall=W/H<1,units=min(H,W/1.56);
 if(!tall&&!mobile&&cam!==2){
  c.save();let a=units*.00139;c.translate(W*.038+64*a,H*.345);c.scale(a,a);
  c.lineJoin='round';c.lineCap='round';c.shadowBlur=5;c.shadowColor='#111a';
  let p=road(r.you.s+14);
  const uv=s=>{let q=road(s);return [(q.x-p.x)*.38*p.r-(q.z-p.z)*.38*p.f,-((q.x-p.x)*p.f+(q.z-p.z)*p.r)*.38]};
  c.beginPath();
  for(let i=-55;i<=282&&i+r.you.s<LENGTH;i+=4)c.lineTo(...uv(r.you.s+i));
  c.strokeStyle='#0711238c';c.lineWidth=10;c.stroke();c.strokeStyle='#f1f6fae8';c.lineWidth=4.3;c.stroke();
  for(let b of r.cars){
   if(b.s>r.you.s+264||b.s<r.you.s-48)continue;
   let [x,y]=uv(b.s);c.fillStyle=b===r.you?'#ff601d':'#fff';c.beginPath();c.arc(x+b.x*.8,y,b===r.you?6:3.55,0,TAU);c.fill()
  }
  c.restore()
 }
}


// Render the dial once in vector form. Only the needle and readouts change on a frame.
function setupInstruments(){
 const pointAt=(deg,rad)=>[116+cos(deg*D2R)*rad,116+sin(deg*D2R)*rad];
 const arc=(from,to)=>'M'+pointAt(from,102)+' A102 102 0 '+Number(to-from>180)+' 1 '+pointAt(to,102);
 const start=145,range=250;
 $('dialTrack').setAttribute('d',arc(start,start+range));
 $('rpmArc').setAttribute('d',arc(start,start+range));
 $('redZone').setAttribute('d',arc(start+range*8/9,start+range));
 let svg='';
 for(let i=0;i<=45;i++){
  const major=i%5===0,deg=start+range*i/45,outer=pointAt(deg,97),inner=pointAt(deg,major?89:93);
  const ink=i>=40?'#ff5e3e':major?'#ffffff':'#b4bcc6';
  svg+='<path d="M'+outer+' L'+inner+'" stroke="'+ink+'" stroke-width="'+(major?2.6:1.4)+'"/>';
  if(major){
   const [x,y]=pointAt(deg,78);
   svg+='<text x="'+x+'" y="'+(y+5.4)+'" class="'+(i>=40?'hot':'')+'">'+i/5+'</text>'
  }
 }
 $('tachMarks').innerHTML=svg;
}
function updateInstruments(r,gas,brake){
 const p=r.you,fraction=clamp(p.rpm/9000);
 const change=(id,value)=>{let el=$(id);if(el.textContent!==value)el.textContent=value};
 change('speed',String(Math.round(p.v*3.6)));change('gear',String(p.gear));
 const rpm=Math.round(p.rpm/10)*10;
 change('rpm',floor(rpm/1000)+','+String(rpm%1000).padStart(3,'0'));
 if(r.scooter)change('rpm',Math.round(r.battery)+'% ');
 change('rpmUnit',r.scooter?'battery':'RPM');
 $('dashboard').classList.toggle('redlining',!r.scooter&&p.rpm>7650);
 $('rpmArc').setAttribute('stroke-dashoffset',100*(1-fraction));
 $('rpmNeedle').setAttribute('transform','translate(116 116) rotate('+(-125+250*fraction).toFixed(2)+')');
 $('lineRev').style.transform='scaleX('+fraction+')';
 $('gasTravel').style.transform='scaleX('+(r.clock<0?(brake?0:gas):r.throttle)+')';
 $('brakeTravel').style.transform='scaleX('+(r.clock<0?brake:p.brake)+')';
 $('gas').classList.toggle('pressed',gas>0&&brake===0);
 $('brake').classList.toggle('pressed',brake>0)
}

function updateCockpit(r){
 const car=r.you;
 $('cockpitGear').textContent=car.gear;
 $('cockpitSpeed').textContent=Math.round(car.v*3.6);
 const obstructed=max(smooth(.105,.246,abs(wheelInput.shown)),smooth(.24,.68,abs(r.lookYaw||0)))*smooth(0,3,car.v);
 $('projection').style.opacity=(.91*obstructed).toFixed(2);
 if(obstructed>0)$('projectSpeed').textContent=Math.round(car.v*3.6);
 $('revLights').style.transform='scaleX('+clamp((car.rpm-860)/7340)+')';
 // The dash follows the same moving shadow bands as the road and bodywork.
 const brightness=r.roam?driveLight(r):clamp(.48+shadeAt(car.s+2)*.61,.73,1.16);
 const lighting='brightness('+brightness.toFixed(2)+')';
 $('cabBody').style.filter=lighting;
 $('column').style.setProperty('--light',lighting);
 $('driverHands').style.filter=brightness===1?'none':lighting;
 $('windscreen').style.opacity=(.58+.35*clamp(brightness-.59)).toFixed(2)
}

