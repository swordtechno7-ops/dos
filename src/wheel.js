
"use strict";
// One finger owns the wheel. The brake and accelerator use independent pointer IDs.
class DriverWheel{
 constructor(base,rotor,cabinRotor=null,travel=null){
  this.cabinRotor=cabinRotor;this.travel=travel;this.bars=false;this.barRotor=$('barRotor');
  this.base=base;this.rotor=rotor;this.pointer=null;this.value=0;this.shown=0;
  // A full turn to either stop is always the same physical arc on screen.
  this.rimTravel=82;this.lock=this.rimTravel*D2R;this.precision=0;
  this.degrees=0;this.lastPercent=undefined;this.returning=false;
 }
 setSpeed(speed,slide=false,setting=1){
  // Gain affects road feel only. Never move the driver's contact point
  // because of a change in speed or because a different gear was selected.
  this.precision=smooth(5,45,speed)*(slide?.16:setting===0?1:setting===2?.05:.5);
 }
 attach(canDrive){
  this.base.onpointerdown=e=>{
   if(!canDrive()||this.pointer!==null||(e.pointerType==='mouse'&&e.button!==0))return;
   e.preventDefault();
   const box=this.base.getBoundingClientRect();
   this.cx=box.left+box.width/2;this.cy=box.top+box.height/2;
   this.radius=max(1,box.width/2);
   this.pointer=e.pointerId;
   this.returning=false;this.value=this.shown;
   this.slideTravel=.833+.203*this.precision;
   this.x=(e.clientX-this.cx)/this.radius;this.y=(e.clientY-this.cy)/this.radius;
   this.hub=this.bars||hypot(this.x,this.y)<.41;
   this.undecided=!this.hub;
   this.base.classList.add('holding');
   try{this.base.setPointerCapture(e.pointerId)}catch(_){}
  };
  this.base.onpointermove=e=>{
   if(e.pointerId!==this.pointer)return;
   e.preventDefault();
   const x=(e.clientX-this.cx)/this.radius,y=(e.clientY-this.cy)/this.radius;
   const dx=x-this.x,dy=y-this.y;
   if(this.undecided){
    if(hypot(dx,dy)<.002)return;
    // An inward or outward swipe on a side grip is also a horizontal steering gesture.
    if(abs(this.x)>.46&&abs(this.y)<.44&&abs(dx)>1.44*abs(dy))this.hub=true;
    this.undecided=false
   }
   let change;
   if(this.hub||min(hypot(x,y),hypot(this.x,this.y))<.33){
    this.hub=true;
    change=dx/this.slideTravel
   }else{
    // Signed shortest arc, including when the pointer crosses -pi / pi.
    const delta=atan2(this.x*y-this.y*x,this.x*x+this.y*y);
    if(abs(delta)>1.9){this.hub=true;change=dx/this.slideTravel}
    else change=delta/this.lock
   }
   this.x=x;this.y=y;
   this.value=clamp(this.value+change,-1,1);
   // One degree of finger travel around the rim rotates both wheels
   // one degree. Do this in the event itself, even between video frames.
   this.paint(this.value);
   this.onDrag?.(this.degrees)
  };
  this.base.onlostpointercapture=e=>this.release(e.pointerId);
 }
 release(id){
  if(id!==this.pointer)return;
  this.pointer=null;this.value=0;this.returning=true;
  this.base.classList.remove('holding')
 }
 reset(){
  this.release(this.pointer);this.returning=false;this.paint(0)
 }
 axis(keys){
  if(this.pointer===null)return keys;
  const a=abs(this.value),k=clamp((a-.017)/.983);
  // Extra travel near centre lets the player make very small corrections at speed.
  const curve=.205+.218*this.precision;
  return Math.sign(this.value)*k*(1-curve+curve*k)
 }
 animate(steer,dt,digital=0){
  if(this.pointer!==null)return;
  // Damping is for keyboard input and spring return only. A quick
  // release must never continue winding on more steering.
  if(this.returning){
   if(digital||abs(steer)<.002)this.returning=false;
   else steer=0
  }
  const rate=mix(267,202,this.precision)/this.rimTravel;
  const wanted=approach(this.shown,steer,this.returning?19:22,dt);
  let v=this.shown+clamp(wanted-this.shown,-rate*dt,rate*dt);
  if(abs(v-steer)<.0007)v=steer;
  if(abs(v)<.002&&abs(steer)<.002)v=0;
  this.paint(v)
 }
 paint(v){
  this.shown=v;this.degrees=v*this.rimTravel;
  // Project the dashboard separately, but rotate both faces together.
  // Pointer motion, keyboard steering and centering all take this path.
  const angle='rotate('+this.degrees.toFixed(2)+'deg)';
  if(this.lastAngle===angle)return;
  this.lastAngle=angle;
  this.rotor.style.transform=angle;
  // Handlebars turn less than a steering wheel for the same input.
  if(this.bars)this.barRotor.style.transform='rotate('+(this.degrees*.34).toFixed(2)+'deg)';
  if(this.cabinRotor)this.cabinRotor.style.transform=angle;
  if(this.travel){
   this.travel.style.transform=v<0?'scaleX(-1)':'none';
   this.travel.setAttribute('stroke-dashoffset',String(100-100*abs(v)))
  }
  const n=Math.round(v*100);
  if(n!==this.lastPercent){
   this.lastPercent=n;
   this.base.setAttribute('aria-valuenow',String(n));
   this.base.setAttribute('aria-valuetext',n===0?'Centered':abs(n)+'% '+(n<0?'left':'right'));
  }
 }
}

