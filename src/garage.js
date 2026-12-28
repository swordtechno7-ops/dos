
"use strict";
const showroomPlane={x:0,y:0,z:0,f:0,r:1,a:0,grade:0,bank:0,k:0};
const showcase={yaw:.79,height:1.48,held:null,turn:0,stop:0,frame:0,dirty:true};
function refreshGarage(){
 ['model','paint'].forEach((key,i)=>{
  let root=$(i?'chips':'modelList');
  Array.from(root.children).forEach((el,j)=>el.setAttribute('aria-pressed',settings[key]===j?'true':'false'))
 });
 $('finishName').textContent=finishes[settings.paint][0];
 const tints=['none','hue-rotate(-26deg) saturate(1.35)','grayscale(1) brightness(1.77)','hue-rotate(202deg) saturate(1.66)','hue-rotate(36deg) brightness(1.21)','grayscale(.95) brightness(.46)','hue-rotate(244deg)','hue-rotate(145deg)'];
 $('hoodTint').style.filter=tints[settings.paint];
 $('hoodTint').hidden=settings.paint===0;
 showcase.dirty=true;
}
// Inspect an exact copy of the current car. The garage camera can orbit it
// freely without letting traffic advance or changing the player's race data.
let inspecting=false;
function inspectDamage(){
 if(!race?.you.damage||state!=='drive'||loading||race.done)return;
 const d=race.you.damage,h=d.marks.at(-1);
 engine.update(race,false);clearInput();
 inspecting=true;state='garage';body.classList.add('inspecting');
 donePanel();
 $('garageHeading').textContent='Damage';
 $('inspectBar').hidden=false;
 $('backHome').setAttribute('aria-label','Back to drive');$('backHome').title='Back to drive';
 const part=h.end?(h.front>0?'Front bumper':'Rear bumper'):h.face+(h.z<1.21?' rear quarter':h.z>3?' front fender':' door');
 $('damageName').textContent=part;
 $('damageDetails').textContent=(h.strength>.68?'Heavy dent':h.strength>.29?'Dent':'Scrapes')+(d.glass>.025?' · Cracked windshield':d.window.some(x=>x>.01)?' · Cracked window':'');
 showcase.yaw=h.end?atan2(-clamp(h.x,-.88,.88),-h.front)+(abs(h.x)<.27?.33:0):atan2(-h.side,(CG-h.z)*.51);
 Object.assign(showcase,{height:h.end?1.26:1.047,turn:0,held:null,frame:0,dirty:true,stop:Infinity});
 updateSettings();resize();$('orbit').focus({preventScroll:true})
}
function leaveInspection(){
 if(!inspecting)return;
 inspecting=false;body.classList.remove('inspecting');
 $('garageHeading').textContent='Garage';$('inspectBar').hidden=true;
 $('backHome').setAttribute('aria-label','Main menu');$('backHome').title='Main menu';
 state='drive';lastTime=performance.now();updateSettings();resize();dirty=true
}
function setupGarage(){
 const el=$('orbit'),view=showcase;
 const hood=$('cabBody').firstElementChild.cloneNode();hood.id='hoodTint';$('cabBody').append(hood);
 if(!marque[settings.model])settings.model=0;
 if(!finishes[settings.paint])settings.paint=0;
 for(let i=0;i<marque.length;i++){
  const b=document.createElement('button');b.textContent=marque[i];
  b.onclick=()=>{settings.model=i;save();refreshGarage()};$('modelList').append(b)
 }
 for(let i=0;i<finishes.length;i++){
  const b=document.createElement('button');
  b.style.setProperty('--paint',finishes[i][1]);b.title=finishes[i][0];
  b.setAttribute('aria-label',finishes[i][0]);b.onclick=()=>{settings.paint=i;save();refreshGarage()};
  $('chips').append(b)
 }
 $('garageBtn').onclick=async()=>{
  if(loading)return;
  loading=true;
  if(!ready)$('loading').hidden=false;
  try{
   await resources;
   if(!ready){home();return}
   state='garage';updateSettings();refreshGarage();resize();view.yaw=.795;view.height=1.48;
   view.turn=0;view.held=null;view.frame=0;view.stop=performance.now()+1200;
   el.focus({preventScroll:true})
  }finally{$('loading').hidden=true;loading=false}
 };
 $('backHome').onclick=()=>inspecting?leaveInspection():home();
 $('inspectResume').onclick=leaveInspection;
 $('damageButton').onclick=inspectDamage;
 $('raceCar').onclick=start;
 el.onpointerdown=e=>{
  if(view.held!==null||(e.pointerType==='mouse'&&e.button!==0))return;
  view.held=e.pointerId;view.x=e.clientX;view.y=e.clientY;view.turn=0;view.t=performance.now();
  try{el.setPointerCapture(view.held)}catch(_){}
  e.preventDefault()
 };
 el.onpointermove=e=>{
  if(view.held!==e.pointerId)return;
  const a=(e.clientX-view.x)*5.7/innerWidth,now=performance.now();
  view.turn=clamp(a*16/max(12,now-view.t),-.09,.09);
  view.yaw+=a;view.height=clamp(view.height+(view.y-e.clientY)*4/innerHeight,.73,2.47);
  view.x=e.clientX;view.y=e.clientY;view.t=now;view.dirty=true
 };
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
  if(e.pointerId!==view.held)return;
  if(performance.now()-view.t>80)view.turn=0;
  view.held=null;view.stop=Infinity
 };
 el.onkeydown=e=>{
  if(e.code==='ArrowRight'||e.code==='ArrowLeft')view.yaw+=e.code==='ArrowRight'?.194:-.194;
  else if(e.code==='ArrowUp'||e.code==='ArrowDown')view.height=clamp(view.height+(e.code==='ArrowUp'?.2:-.2),.73,2.47);
  else return;
  e.preventDefault();view.stop=Infinity;view.dirty=true
 };
 refreshGarage()
}
function drawGarage(now){
 const v=showcase;
 if(!v.dirty&&!dirty&&(v.held!==null||abs(v.turn)<.00016&&now<v.stop))return;
 if(!v.dirty&&!dirty&&now-v.frame<29)return;
 const dt=clamp((now-v.frame)*.001,0,.065);v.frame=now;
 if(v.held===null){
  v.yaw+=v.turn*60*dt+(now>v.stop?.116*dt:0);
  v.turn*=exp(-5.92*dt)
 }
 v.yaw=(v.yaw+TAU)%TAU;v.dirty=false;dirty=false;
 $('orbit').setAttribute('aria-valuenow',Math.round(v.yaw*180/PI));
 const tall=innerWidth<=innerHeight,small=innerHeight<680;
 const a=cos(v.yaw),b=sin(v.yaw),angle=atan2(b,a);
 const d=5.16+1.15*abs(b),y=v.height;
 // Fit all four corners in perspective, including the overhanging rear wing.
 let left=0,right=0,near=d;
 for(let x of [-1.03,1.03])for(let z of [-2.39,2.31]){
  const depth=d+x*b+z*a,screen=(x*a-z*b)/depth;
  left=min(left,screen);right=max(right,screen);near=min(near,depth)
 }
 const f=min(W*(tall?1.12:.994),W*(tall?.928:.87)/(right-left),H*(small?1.277:1.465),H*(small?.318:.327)/((y-.09)/near-(y-.676)/d));
 let middle=H*(tall?(small?.359:.397):small?.425:.45);
 if(inspecting)middle=H*(tall?.459:.48);
 else if(tall)middle=min(middle,($('modelList').getBoundingClientRect().top-32)*ratio-.21*f);
 eye={a,b,angle,velocity:0,heading:0,f,pitch:0,lean:0,position:[-b*d,y,2.27-a*d],
  px:W/2-(left+right)*f*.5,mid:middle-f*((y-.676)/d),s:0,x:0,arm:0};
 hud.clearRect(0,0,W,H);
 const parked=carState(4,0,0);
 if(inspecting){
  const current=race.you;
  parked.inspecting=true;parked.damage=current.damage;rack(parked,current.rack);
  for(let i=0;i<4;i++)parked.wheels[i].spin=current.wheels[i].spin
 }else rack(parked,.378);
 if(summit&&renderPhysical({you:parked,cars:[parked],trial:false},0,0,true))return
 for(let k in tex)tex[k].n=0;
 vehicles.length=0;glowPoints.length=0;
 sky(back);
 overlook();
 vehicle(parked,true,false,null,true);graphics();
 renderHighlights(hud)
}
function overlook(){
 // Mountain pull-off with a continuous stone curb and a curved double rail.
 function pos(f,r,h){return proj([sin(f)*r,h,cos(f)*r+2.27])}
 const pt=(x,z,h=.004)=>proj([x,h,z+2.27]);
 for(let j=-3;j<3;j++){
  for(let i=-3;i<3;i++){
   let x=i*6,z=j*6;
   quad('paddock',pt(x,z,0),pt(x+6,z,0),pt(x+6,z+6,0),pt(x,z+6,0),0,0,1,1,1.08)
  }
 }
 for(let x of [-1.99,1.99]){
  quad('stripe',pt(x,-3),pt(x+.077,-3),pt(x+.077,3),pt(x,3),0,0,1,1,.78)
 }
 let n=44;
 for(let i=0;i<n;i++){
  const a=i*TAU/n,b=(i+1)*TAU/n,t=.84+.12*cos(a+.36),p=12;
  quad('concrete',pos(a,p,.24),pos(b,p,.24),pos(b,p,0),pos(a,p,0),0,0,1,.14,t);
  quad('concrete',pos(a,p,.24),pos(b,p,.24),pos(b,p+.46,.24),pos(a,p+.46,.24),0,.1,1,.244,1.14);
  quad('grass',pos(a,p+.31,.12),pos(b,p+.31,.12),pos(b,27,-1.6),pos(a,27,-1.6),0,0,.5,2,.93);
  quad('colors',pos(a-.004,p+.166,1),pos(a+.004,p+.166,1),pos(a+.004,p+.166,.22),pos(a-.004,p+.166,.22),0,0,1,1,.28*t);
  for(let h of [.64,.997])quad('railcap',pos(a,p+.14,h),pos(b,p+.14,h),pos(b,p+.14,h-.08),pos(a,p+.14,h-.08),0,0,1,1,t);
  if(cos(a-.82)<.51&&scrub(14*i)>.39){
   let s=16+scrub(i)*5,h=6+scrub(9*i)*8;
   tree({...showroomPlane,z:2.27+cos(a)*s},sin(a)*s,-2.16,h*.515,h,i%3,.87+.19*scrub(i+3),i%2===0)
  }
  if(scrub(i)>.46){
   let r=14.21,a2=a+.058;
   const p={...showroomPlane,z:2.27+cos(a2)*r};
   tree(p,sin(a2)*r,-.342,2.27,1.87,2,.82+.13*scrub(i-1),i%2===0)
  }
 }
}

