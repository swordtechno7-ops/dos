
"use strict";
// Head motion is independent of the rack, even when one finger is steering
// and another is holding a pedal. A tap locks a glance. Q and E are momentary.
const glance={yaw:0,pitch:0,anchor:null,goal:0,level:0,pinned:0,returnIn:0,paint:-1,stamp:''};
const orbitView={yaw:0,lift:0,target:0,height:0,touch:null};
function releaseLook(){glance.anchor=null;orbitView.touch=null}
function resetLook(){
 Object.assign(glance,{yaw:0,pitch:0,goal:0,level:0,pinned:0,returnIn:0,anchor:null,stamp:''});
 Object.assign(orbitView,{yaw:0,lift:0,target:0,height:0,touch:null});
 if(race){race.orbitYaw=race.orbitLift=race.lookYaw=race.lookPitch=race.shopFrame=0;delete race.shopGlance}
 keyboard.delete('KeyQ');keyboard.delete('KeyE')
}
// Start here keeps the wheels aligned with traffic. Look across the
// street at the selected window until the player moves or takes the camera.
function showShop(r,stop){
 if(stop[5]!=='Shops')return;
 const {x,z}=r.you.ground,yaw=yawDelta(atan2(stop[1]-x,stop[2]-z)-r.you.angle);
 if(settings.cam===2){
  glance.yaw=glance.goal=r.lookYaw=clamp(yaw,-1.72,1.72);
  glance.pitch=glance.level=r.lookPitch=.084
 }else if(settings.cam===0){
  orbitView.yaw=orbitView.target=r.orbitYaw=r.shopGlance=yaw;
  if(!r.city)orbitView.lift=orbitView.height=r.orbitLift=.075;r.shopFrame=1
 }
}
function glanceAngle(dir){
 // On a narrow portrait screen the driver-side mirror is near the edge.
 return dir*(dir<0?1.118+.124*smooth(.63,1.16,viewW()/viewH()):1.242)
}
function aimHead(s){
 const g=glance;
 g.anchor=null;g.pinned=s===g.pinned?0:s;g.goal=glanceAngle(g.pinned);g.level=0;g.returnIn=0
}
// Orbit has its own pointer. Keeping the chosen angle lets the driver use
// both hands on the controls while watching a pass from the side.
function orbitSnap(dir){
 const o=orbitView;
 o.touch=null;
 if(dir===0){
  o.yaw=atan2(sin(o.yaw),cos(o.yaw));o.target=o.height=0
 }else o.target=(Math.round(o.target/(PI/2))+dir)*PI/2
}
function setupOrbit(){
 const surface=$('orbitRoad'),o=orbitView;
 surface.onpointerdown=e=>{
  if(o.touch||state!=='drive'||settings.cam!==0||panel||e.button!==0)return;
  e.preventDefault();
  o.touch={id:e.pointerId,x:atX(e),y:atY(e),yaw:o.yaw,lift:o.lift,moved:false};
  o.target=o.yaw;o.height=o.lift;
  try{surface.setPointerCapture(e.pointerId)}catch(_){}
 };
 surface.onpointermove=e=>{
  const p=o.touch;
  if(!p||p.id!==e.pointerId)return;
  const dx=atX(e)-p.x,dy=atY(e)-p.y;
  if(!p.moved&&hypot(dx,dy)<4)return;
  p.moved=true;
  o.target=p.yaw+dx*TAU/max(265,min(viewW()*.81,viewH()*1.46));
  o.height=clamp(p.lift-dy*5.82/viewH(),-.96,2.56)
 };
 const end=e=>{
  if(o.touch?.id!==e.pointerId)return;
  if(!o.touch.moved&&e.type!=='pointercancel')orbitSnap(0);
  o.touch=null
 };
 surface.onpointerup=end;surface.onlostpointercapture=surface.onpointercancel=end
}
function advanceOrbit(r,dt){
 const o=orbitView,held=Number(keyboard.has('KeyE'))-Number(keyboard.has('KeyQ'));
 if(r.shopGlance!==undefined){
  if(o.touch||held||o.target!==r.shopGlance)delete r.shopGlance;
  else if(r.started){o.target=o.height=0;delete r.shopGlance}
 }
 if(r.shopFrame&&r.shopGlance===undefined)r.shopFrame=max(0,r.shopFrame-4.5*dt);
 if(held&&!o.touch)o.target+=held*dt*2.32;
 if(!o.touch&&abs(o.target)>PI){
  const loops=TAU*Math.round(o.target/TAU);
  o.target-=loops;o.yaw-=loops
 }
 // On a phone both thumbs are busy, so the view returns behind the driver.
 if(mobile&&r.city&&!o.touch&&!held&&(o.target||o.height)&&r.shopGlance===undefined&&r.you.v>2.5){if((o.idle=(o.idle||0)+dt)>3.5)orbitSnap(0)}else o.idle=0;
 o.yaw=approach(o.yaw,o.target,o.touch?29:12,dt);o.lift=approach(o.lift,o.height,17,dt);
 if(abs(o.yaw-o.target)<.0008)o.yaw=o.target;
 if(abs(o.lift-o.height)<.001)o.lift=o.height;
 r.orbitYaw=o.yaw;r.orbitLift=o.lift;
 const turning=abs(o.target)>.01||abs(o.height)>.01;
 $('lookL').setAttribute('aria-pressed',String(sin(o.target)<-.55));
 $('lookR').setAttribute('aria-pressed',String(sin(o.target)>.55));
 const label=$('lookAhead').lastElementChild,next=turning?'Center':'Orbit';
 if(label.textContent!==next)label.textContent=next
}
function setupCabin(){
 setupOrbit();
 const el=$('lookSurface'),g=glance;
 $('cabinLeather').src=$('controlLeather').src;
 for(const [name,dir] of [['lookL',-1],['lookR',1],['lookAhead',0]]){
  $(name).onclick=e=>{if(!dir&&freeOn())centreFree();else if(settings.cam===0){orbitSnap(dir);freeView.rest=-2}else aimHead(dir);e.currentTarget.blur()}
 }
 el.onpointerdown=e=>{
  if(g.anchor||state!=='drive'||settings.cam!==2||panel||e.button!==0)return;
  e.preventDefault();
  g.anchor={id:e.pointerId,x:atX(e),y:atY(e),yaw:g.yaw,pitch:g.pitch,moved:false};
  g.goal=g.yaw;g.level=g.pitch;g.pinned=0;
  try{el.setPointerCapture(e.pointerId)}catch(_){}
 };
 el.onpointermove=e=>{
  const a=g.anchor;
  if(!a||a.id!==e.pointerId)return;
  const dx=atX(e)-a.x,dy=atY(e)-a.y;
  if(hypot(dx,dy)>4)a.moved=true;
  // A third of the width is about one quarter-turn on a landscape display.
  g.goal=clamp(a.yaw+dx*1.62/max(133,min(viewW()*.372,viewH()*.76)),-1.93,1.93);
  g.level=clamp(a.pitch-dy*.76/viewH(),-.21,.188)
 };
 const finish=e=>{
  const a=g.anchor;if(!a||a.id!==e.pointerId)return;
  if(!a.moved){aimHead(0);return}
  releaseLook();g.returnIn=.5
 };
 el.onpointerup=finish;el.onpointercancel=finish;el.onlostpointercapture=finish;
}
function advanceLook(r,dt){
 const g=glance,held=Number(keyboard.has('KeyE'))-Number(keyboard.has('KeyQ'));
 if(g.pinned)g.goal=glanceAngle(g.pinned);
 if(held){g.goal=glanceAngle(held);g.level=0;g.pinned=0;g.returnIn=-1}
 else if(!g.anchor&&!g.pinned){
  if(g.returnIn===-1||r.you.v>2.5&&(g.returnIn-=dt)<=0){
   g.goal=0;g.level=0;g.returnIn=0
  }
 }
 const speed=g.anchor?28:10.85;
 g.yaw=approach(g.yaw,g.goal,speed,dt);g.pitch=approach(g.pitch,g.level,speed,dt);
 if(abs(g.yaw-g.goal)<.0008)g.yaw=g.goal;if(abs(g.pitch-g.level)<.0006)g.pitch=g.level;
 r.lookYaw=g.yaw;r.lookPitch=g.pitch;
 $('lookL').setAttribute('aria-pressed',String(g.goal<-.35));
 $('lookR').setAttribute('aria-pressed',String(g.goal>.35));
 $('lookAhead').lastElementChild.textContent=abs(g.goal)>.09||abs(g.level)>.02?'Center':'Look'
}
// Transform planar upholstery, dash, wheel and binnacle in the same pinhole
// projection as the world. Planes are measured in mm relative to the driver's eye.
function driverSpace(e){
 const ca=cos(e.side),sa=sin(e.side),shift=e.parallax*1000,reach=e.reach*1000;
 const w=viewW(),h=viewH(),f=e.f*w/W,ox=w*.5,oy=e.center*h/H;
 function pt(x,y,z){
  x-=shift;z-=reach;
  return [x*ca-z*sa,y,x*sa+z*ca]
 }
 const screen=([x,y,d])=>[ox+f*x/d,oy+f*y/d];
 function plane(id,pos,u=[1,0,0],v=[0,1,0]){
  const el=$(id),p=pt(...pos);
  const col=([x,y,z])=>{
   const d=(x*sa+z*ca)/1000;
   return [ox*d+f*(x*ca-z*sa)/1000,oy*d+f*y/1000,0,d]
  };
  const m=[...col(u),...col(v),0,0,1,0,(ox*p[2]+f*p[0])*.001,(oy*p[2]+f*p[1])*.001,0,p[2]*.001];
  el.style.transform='matrix3d('+m.join(',')+')'
 }
 return {pt,plane,screen,f,w,h,oy,ox}
}
function prepareCabin(r){
 driverEye(r,0);
 const s=driverSpace(eye),{w,h,pt,screen,f}=s,box=mirrorBox;
 if(!box)return;
 const turn=eye.side;
 const offset=clamp(-tan(clamp(turn,-1.31,1.31))*f*.84,-w,w);
 const rect=$('mirrorRim');
 rect.style.setProperty('--glassOffset',offset.toFixed(2)+'px');
 box.x=.5+offset/w-box.w*.5;
 if(!box.wings)box.wings=[];
 for(const left of [true,false]){
  const q=left?pt(-639,73,554):pt(1422,85,615),el=$(left?'wingL':'wingR');
  const [x,y]=screen(q);
  let width=clamp(f*(left?194:204)/max(q[2],220),w*.058,min(.24*w,.273*h)),height=width/2.13;
  const l=x-width*.5,t=y-height*.5;
  const visible=q[2]>105&&l+width>0&&l<w&&t<h;
  el.style.visibility=visible?'visible':'hidden';
  if(visible){
   el.style.width=width+'px';el.style.left=l+'px';el.style.top=t+'px';
   box.wings[left?0:1]=[l/w,1-(t+height)/h,width/w,height/h]
  }else box.wings[left?0:1]=[-3,-3,.1,.1]
 }
}
function paintCabin(r){
 const g=glance;
 if(g.paint!==playerPaint()){
  g.paint=playerPaint();
  paintPaddles($('shiftPaddles'));
  paintDoor($('doorL'),false);paintDoor($('doorR'),true);paintSeat($('passenger'))
 }
 const stamp=[viewW(),viewH(),W,H,eye.side,eye.center,Math.round(eye.f*1.5),g.paint,!!mirrorBox].join('/');
 if(stamp===g.stamp)return;g.stamp=stamp;
 const s=driverSpace(eye),{w,h,plane}=s;
 plane('doorL',[-523,165,-791],[0,0,1.087],[0,.844,0]);
 plane('doorR',[1278,177,948],[0,0,-1.087],[0,1.084,0]);
 plane('fascia',[-474,-103,782]);
 plane('passenger',[914,-149,72],[-.057,0,-.984],[-.075,.99,.138]);
 // The control pad stays fixed even when this assembly leaves the view.
 // The wheel is tilted back about eleven degrees, with the shift levers
 // recessed along the same steering shaft. All three share its centre.
 // Slide the steering column back a few centimetres for portrait screens.
 const extension=75*smooth(.83,.55,w/h);
 const mount=(name,half,back)=>plane(name,
  [-half,372.7+extension*.31-half*.953+back*.184,545.57+extension+half*.184+back*.953],
  [1,0,0],[0,.953,-.184]);
 mount('shiftPaddles',240,54);
 mount('rimDepth',198,22);
 mount('cabinWheel',198,0);
 $('projection').style.top=clamp(s.oy+s.f*.158,h*.31,h*.65)+'px';
 const frame=$('cabinFrame'),dpi=min(2,Math.max(1,window.devicePixelRatio||1));
 const fw=Math.round(w*dpi),fh=Math.round(h*dpi);
 if(frame.width!==fw||frame.height!==fh){frame.width=fw;frame.height=fh}
 const ctx=frame.getContext('2d');ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,w,h);
 trimCabin(ctx,s)
}

// Draw the textile grain and machined parts once at full size. The two doors
// have different switchgear and are lit from opposite sides.
function upholstery(panel){
 const c=panel.getContext('2d'),w=panel.width,h=panel.height;
 const grad=(x,y,X,Y,...stops)=>{
  const g=c.createLinearGradient(x,y,X,Y);
  stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g
 };
 const path=(p,color,line,wide=1)=>{
  const shape=new Path2D(p);
  if(color){c.fillStyle=color;c.fill(shape)}
  if(line){c.strokeStyle=line;c.lineWidth=wide;c.stroke(shape)}
 };
 const box=(x,y,w,h,r,col)=>{
  c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
 };
 const thread=p=>{
  path(p,null,'#090707',6);c.setLineDash([6,5]);
  path(p,null,'#be582a',2.8);c.setLineDash([])
 };
 const steel=grad(0,86,20,220,'#06121a','#f3ece0','#939fa8','#e8f5ff','#596473','#131419','#a58c7e','#303032');
 const scatter=(level=23)=>{
  const rand=rng(4425);
  const img=c.getImageData(0,0,w,h),buf=img.data;
  for(let i=0;i<buf.length;i+=4){
   const value=(rand()-.5+rand()-.5)*level*.68;
   buf[i]+=value;buf[i+1]+=value;buf[i+2]+=value
  }
  c.putImageData(img,0,0)
 };
 c.clearRect(0,0,w,h);c.save();
 return {c,grad,path,box,thread,steel,scatter}
}
// Fixed column hardware sits behind the moving spokes. One drawing per
// car finish keeps the brushed surfaces still as the leather turns.
function paintPaddles(el){
 const {c,grad,path,box,scatter}=upholstery(el);
 c.translate(480,480);c.scale(2,2);
 const collar=c.createRadialGradient(-9,4,10,0,15,79);
 collar.addColorStop(0,'#040506');collar.addColorStop(.77,'#111319');
 collar.addColorStop(.84,'#353639');collar.addColorStop(.92,'#111315');collar.addColorStop(1,'#06070a');
 path('M-79 132 L-60 -31 Q-10 -86 61 -27 L79 132 Q0 146 -79 132Z',
  grad(-80,66,80,68,'#101016','#2b2c31','#13151a','#090909','#1c1f24','#0a0d10'),'#000',3);
 for(let i=0;i<8;i++){
  const y=69+7*i,x=62+i*1.65;
  path('M-'+x+' '+y+' Q0 '+(y+15)+' '+x+' '+y,null,'#050607',4.4);
  path('M-'+x+' '+(y-2)+' Q0 '+(y+13)+' '+x+' '+(y-2),null,'#52555c66',1.13)
 }
 const trim=grad(0,-137,15,80,'#fcf2de','#8e969b','#dde3ea','#494b55','#e5d4c7','#353434','#16171a');
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  // Indicator and wiper stalks, with ribbed end caps.
  c.save();c.rotate(-.169);
  box(42,-10,151,19,7,grad(0,-10,0,10,'#555962','#242529','#0a0b0e','#16171b'));
  box(164,-14,64,28,7,grad(0,-14,0,14,'#07090d','#4e535b','#22252a','#08080b','#12151d'));
  for(let x=207;x<225;x+=3)box(x,-11,1.24,22,.5,'#08090d9f');
  for(let x of [173,201])box(x,-13,1.4,26,.48,'#07080b');
  path('M181 -3 L178 0 L181 3 M178 0 H194 M191 -3 L194 0 L191 3',null,'#eee9db',1.2);
  c.restore();
  path('M31 -30 L143 -22 L155 14 L43 40Z','#15171c','#050505',3);
  c.translate(-19,6);
  const edge='M106 -18 C127 -49 123 -94 108 -130 Q107 -138 115 -137 L137 -131 Q145 -129 148 -116 Q177 -44 162 57 Q159 71 148 72 L130 73 Q125 72 126 64 Q134 23 106 9Z';
  path(edge,grad(104,-90,166,-83,'#515357','#111518','#34363a','#090b10'),'#07080a',6);
  path(edge,null,trim,3.6);
  path('M122 -124 Q149 -69 140 -32 L154 -40 Q155 -85 138 -117Z',grad(111,-128,151,-43,'#9fa5ac','#353a41','#17191f','#101115'));
  path('M117 -129 L134 -124 Q145 -121 153 -78 M146 67 Q155 67 157 55',null,'#fff0dc88',1.45);
  c.save();c.translate(140,-78);c.rotate(-.131);
  box(-6.8,-1.05,13.6,2.1,.6,'#f0f3f3');
  if(side>0)box(-1.05,-6.8,2.1,13.6,.6,'#f0f3f3');
  c.restore();c.restore()
 }
 c.beginPath();c.arc(0,15,72,0,TAU);c.fillStyle=collar;c.fill();
 c.restore();scatter(12)
}
function paintDoor(el,right){
 const {c,grad,path,box,thread,steel,scatter}=upholstery(el);
 if(right){c.translate(1600,0);c.scale(-1,1)}
 box(0,0,1600,720,0,grad(0,0,0,620,'#070b0f','#292829','#0b0a0b','#242328','#060609'));
 // Layered window seals, brushed frame and leather cap.
 box(0,3,1600,24,0,grad(0,2,0,25,'#46505a','#141416','#030405','#464347','#141219'));
 path('M0 28 H1600 V163 Q1220 117 1117 153 C792 244 453 311 0 258Z',grad(0,29,32,242,'#72716d','#35353a','#242329','#101114','#1c1a1d'));
 path('M0 29 H1600',null,'#eedfcd82',3);
 path('M0 42 H1600',null,'#07080ab8',2);
 path('M0 286 Q599 297 976 179 T1600 128 V171 Q1368 124 992 232 T0 340Z',grad(0,175,22,317,'#040407','#25252a','#030305','#020204'));
 thread('M0 262 C505 293 831 198 1132 132 Q1223 115 1600 132');
 thread('M0 252 C505 283 831 188 1132 122 Q1223 105 1600 122');
 path('M119 298 C663 338 881 215 1149 159 Q1266 137 1516 154 L1354 174 Q1194 170 1119 203 L550 351Z',grad(233,305,239,358,'#827c77','#282b2e','#030405','#161619','#404349'));
 path('M146 297 Q560 330 907 221 Q1116 165 1130 164',null,'#f3843f',3);
 path('M1470 89 Q1532 121 1467 195 L1147 263 Q1093 258 1060 211 L1015 178 Q1046 113 1110 110Z','#06070b','#949290',3);
 path('M1082 187 L1119 131 L1410 100 Q1418 115 1366 132 L1195 178 L1146 209Z',steel,'#bbb8a1',1.8);
 path('M1145 190 L1297 141 L1200 189 L1157 203Z','#28282c');
 path('M1091 172 L1123 130 L1367 106',null,'#faeee2',2);
 box(1090,196,28,14,3,'#983522');
 path('M1577 74 Q1391 129 1395 309 L1600 382 V70Z',grad(1394,137,1600,199,'#090a0c','#363638','#131315'));
 for(let i=0;i<18;i++)for(let k=0;k<20;k++){
  const x=1422+9*k+4*(i%2),y=171+i*8;
  if(1.3*(x-1526)**2+(y-257)**2<7700)box(x,y,4.8,4.8,2,'#080808')
 }
 // Recessed door pull, seam, cushion, window switches and speaker bezel.
 path('M285 394 Q658 398 965 303 Q1084 263 1131 263 L1289 248 Q1224 367 1030 495 H225Z','#070809');
 path('M0 423 Q641 475 978 332 Q1051 302 1113 299 L1418 275 Q1466 312 1305 346 Q923 430 906 482 L0 609Z',grad(610,342,625,508,'#28272b','#5a5859','#272728','#111012','#060609'),'#101115',2);
 thread('M0 511 Q732 531 990 409 Q1118 365 1374 321');
 path('M850 374 L1075 300 L1285 271 L1263 308 L951 399Z',grad(1030,310,1049,375,'#909296','#151619','#0b0b0e','#585456'),'#101111',4);
 c.save();c.translate(1034,321);c.rotate(-.272);
 for(let i=0;i<(right?1:3);i++){
  box(64*i,0,49,35,5,'#08090b');
  box(64*i+4,4,40,22,3,grad(0,2,0,25,'#bfcad6','#52555a','#262527','#0b0a0c'));
  box(64*i+15,8,17,4,1,'#cfcacf')
 }
 c.restore();
 path('M122 527 Q735 548 921 414 L1174 366 Q1073 498 813 553 L321 620Z','#100f12');
 const glow=c.createRadialGradient(1222,35,10,1137,36,1051);
 glow.addColorStop(0,right?'#cbdcf627':'#f7dfbf38');glow.addColorStop(.61,'#1712121f');glow.addColorStop(1,'#00030ade');
 box(0,0,1600,720,0,glow);
 c.restore();scatter(18)
}
function paintSeat(el){
 const {c,grad,path,box,thread,steel,scatter}=upholstery(el);
 path('M42 945 Q8 818 53 543 L114 251 Q126 196 134 92 Q142 0 259 9 L414 27 Q518 89 501 225 L591 465 L577 938Z',grad(47,43,540,220,'#060708','#37383d','#151517','#08080a','#14171c','#020306'),'#040509',9);
 path('M147 166 Q167 44 236 41 L397 59 Q457 104 447 236 L281 236 Q171 219 147 166Z',grad(292,25,267,237,'#48484b','#282627','#0d0c0f'));
 path('M132 398 Q288 304 514 364 L416 796 L127 810Z','#100f13');
 for(let y=410;y<782;y+=24)path('M139 '+y+' q132 -68 274 8',null,'#2e2a2b',3);
 path('M114 240 Q182 294 226 360 Q219 527 254 632 L192 942 H12 Q31 642 41 525Z',grad(40,407,229,427,'#030304','#36353a','#2c292a','#09090a'));
 thread('M149 295 Q206 349 201 394 Q187 572 230 645 L168 915');
 thread('M137 307 Q195 355 190 397 Q176 575 219 649 L157 912');
 path('M174 276 L211 323 L377 328 L418 281Z','#06080b',steel,8);
 path('M173 52 Q248 9 396 41',null,'#bf6638',4);
 for(let i=0;i<3;i++){c.save();c.translate(227+19*i,128);c.transform(1,0,-.42,1,0,0);box(0,0,12,31,1,'#cb6535');c.restore()}
 c.restore();scatter(23)
}

// The windshield and the side openings have independent planes and frames.
// Clip their pillars against the driver's near plane before projection.
function trimCabin(c,s){
 const {pt,screen,w,h}=s;
 const poly=(points,color,edge,width=1)=>{
  let out=[],v=points.map(p=>pt(...p)),b=v.at(-1);
  for(const a of v){
   if((a[2]<39)!==(b[2]<39)){
    const t=(39-b[2])/(a[2]-b[2]);out.push([mix(b[0],a[0],t),mix(b[1],a[1],t),39])
   }
   if(a[2]>=39)out.push(a);b=a
  }
  c.beginPath();if(out.length<3)return;
  for(const p of out)c.lineTo(...screen(p));c.closePath();
  c.fillStyle=color;c.fill();if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
 };
 const pane=c.createLinearGradient(0,0,0,h);
 pane.addColorStop(0,'#0d2c4990');pane.addColorStop(.18,'#61798418');pane.addColorStop(.37,'#90969f09');pane.addColorStop(.67,'#dceeff25');pane.addColorStop(.72,'#64758a1a');pane.addColorStop(1,'#00020b47');
 const liner=c.createLinearGradient(0,0,0,h*.293);liner.addColorStop(0,'#06070b');liner.addColorStop(.86,'#1e2025');liner.addColorStop(1,'#09090c');
 const A=[-438,-184,367],B=[1208,-184,367],C=[1325,237,846],D=[-510,237,846];
 poly([A,B,C,D],pane);
 // Dark headliner, its folded front seam and windshield frit.
 poly([[-742,-183,-1099],[1450,-183,-1099],[1450,-183,381],[-742,-183,381]],liner);
 poly([[-512,-186,382],[1315,-186,382],[1330,-168,388],[-511,-168,388]],'#181b20','#050507',2);
 poly([[-510,-168,388],[1330,-168,388],[1330,-146,416],[-510,-146,416]],'#090b0eaf');
 for(const right of [false,true]){
  const x=right?1275:-491,k=right?-1:1,X=x-5*k;
  const p=(z,y,offset=0)=>[x+k*offset,y,z];
  // B-post and buckle, shoulder strap and rubber around the window.
  poly([p(-355,-231,2),p(365,-181,8),p(841,187),p(-355,192,2)],pane);
  poly([p(-1880,-540),p(-306,-187),p(-365,215),p(-223,1807),p(-1880,1807)],'#0c0d10');
  poly([p(-465,-189),p(-319,-189,17),p(-392,268,25),p(-566,274)],'#28282a','#0a090a',5);
  poly([p(-382,-136,23),p(-332,-135,24),p(-402,364,68),p(-452,363,65)],'#080a0e','#383d40',2);
  poly([p(-320,-199,18),p(378,-199,26),p(380,-164,35),p(-320,-153,24)],'#15181e','#050507',4);
  poly([p(-315,-158,20),p(386,-171,27),p(387,-164,28),p(-315,-151,22)],'#34393f');
  poly([p(-397,168),p(888,167),p(901,192),p(-407,192)],'#0e1115','#222730',2);
  // Tapered A-post with a rubber weather strip along the side glass.
  const top=p(311,-211,36),foot=p(787,223,8),topIn=p(419,-201,91),footIn=p(888,227,32);
  poly([top,topIn,footIn,foot],'#07090c','#141319',2);
  poly([p(328,-205,39),p(387,-209,72),p(889,234,11),p(811,214,5)],right?'#1e2025':'#25262b');
  poly([p(383,-204,69),p(395,-205,75),p(882,227,25),p(867,229,16)],right?'#4a494b':'#444349');
  poly([p(630,174),p(757,135),p(875,219),p(670,242)],'#0a0b0e');
  poly([p(637,171,3),p(748,139,6),p(790,173,4)],'#25262c');
  poly([p(387,184),p(498,179),p(415,-169),p(370,-165)],'#dbecff0b');
  if(mirrorBox){
   // Neck enters the inside corner of the glass and bolts into the doorsill.
   const base=right?615:554,xm=right?1422:-639,ym=right?85:73;
   const q=(dx,dy,dz)=>[xm+k*dx,ym+dy,base+dz];
   poly([q(13,20,52),q(24,15,88),p(724,160,1),p(725,188,2),p(639,174,1)],'#080a0d','#0a0b0e',1.6);
   poly([q(20,18,65),q(20,13,89),p(726,154),p(717,166)],'#33383d');
   poly([p(581,173),p(643,139),p(694,127),p(776,165),p(782,183),p(611,186)],'#12151a')
  }
  // A stitched triangular return on either end of the dashboard.
  const edge=c.createLinearGradient(0,h*.625,0,h*.882);
  edge.addColorStop(0,'#3f3e42');edge.addColorStop(.14,'#1f2025');edge.addColorStop(.46,'#101217');edge.addColorStop(1,'#080a0d');
  poly([p(724,183),p(875,185),p(926,771,255),p(588,830,5),p(624,335,11)],edge,'#080a0c',2);
  poly([p(726,188,1),p(787,232,28),p(795,291,42),p(823,528,41),p(718,449,12),p(665,309,0)],'#121315');
  poly([p(729,190,1),p(746,187,9),p(855,318,50),p(871,331,61)],'#464447');
  poly([p(-1921,599,-15),p(898,599,-15),p(898,1850),p(-1921,1850)],'#101217');
 }
}

