
"use strict";
// Live rear camera. Both renderers use one optical centre, horizontal field
// of view and reflection. The screen frame is measured only when it moves.
let mirrorBox=null,glassScene=null;
const WIDE_LENS=1.625;
function measureMirror(){
 const frame=$('mirrorRim');
 frame.hidden=state!=='drive'||!settings.mirror||!!race?.vista;
 body.classList.toggle('withMirror',!frame.hidden);
 if(frame.hidden){mirrorBox=null;return}
 const b=frame.getBoundingClientRect(),w=innerWidth,h=innerHeight;
 if(!b.width||!b.height){mirrorBox=null;return}
 mirrorBox={x:b.left/w,y:1-b.bottom/h,w:b.width/w,h:b.height/h,aspect:b.width/b.height};
 if(settings.cam===2){
  const wing=id=>{
   const rect=$(id).getBoundingClientRect();
   return [rect.left/w,1-rect.bottom/h,rect.width/w,rect.height/h]
  };
  const l=wing('wingL'),r=wing('wingR');
  if(l[2]&&r[2])mirrorBox.wings=[l,r];
  body.style.setProperty('--shell',finishes[settings.paint][1])
 }
 if(glassScene)glassScene.last=-2
}
function mirrorPose(r){
 const c=r.you,p=c.ground||road(c.s);
 // Partial isolation from chassis yaw keeps a following driver in view
 // while the player is countersteering.
 const a=p.a+r.mount+.22*(c.angle-r.mount);
 const pos=point(p,c.x-.04,1.225,-.7);
 return {position:pos,angle:a+PI,a:-cos(a),b:-sin(a),pitch:-p.grade*cos(a-p.a)-p.bank*sin(a-p.a)}
}
function sideWarnings(r){
 let left=false,right=false;
 const c=r.you;
 for(const v of r.flow?.active||r.cars){
  if(v.against||v===c)continue;
  const dx=r.roam?v.ground.x-c.ground.x:v.x-c.x;
  const dz=r.city?(v.s-c.ground.z)*cos(c.angle)+dx*sin(c.angle):r.roam?v.s-c.ground.z:v.s-c.s;
  if(dz>2.95||dz< -10.35-(r.roam&&!r.started?0:clamp(v.v-c.v,0,13)))continue;
  const x=r.city?dx*cos(c.angle)-(v.s-c.ground.z)*sin(c.angle):dx;
  if(abs(x)>5.91||abs(x)<1.12)continue;
  if(x<0)left=true;else right=true
 }
 $('blindLeft').classList.toggle('alert',left);
 $('blindRight').classList.toggle('alert',right);
 if(mirrorBox.wings){
  $('wingL').classList.toggle('alert',left);
  $('wingR').classList.toggle('alert',right)
 }
}
function gpuMirror(stage,r,now){
 const layer=stage.layer,box=mirrorBox,region=layer.final.uniforms.glassRect.value;
 if(!box){region.set(0,0,0,0);return}
 region.set(box.x,box.y,box.w,box.h);
 const uniforms=layer.final.uniforms;
 uniforms.leftGlass.value.set(...(box.wings?.[0]||[0,0,0,0]));
 uniforms.rightGlass.value.set(...(box.wings?.[1]||[0,0,0,0]));
 // Reuse the previous frame between 18–30 Hz updates. The reflected image
 // stays in graphics memory all the way through the tone mapping pass.
 const interval=1/(stage.quality===2?16:stage.compact?22:30);
 if(stage.lastDrive===r&&stage.lastGlass===box&&now>=stage.lastGlassTime&&now-stage.lastGlassTime<interval)return;
 stage.lastGlassTime=now;stage.lastDrive=r;stage.lastGlass=box;
 const rear=stage.backLens,view=mirrorPose(r),[x,y,z]=view.position;
 rear.aspect=box.aspect*WIDE_LENS;rear.fov=360/PI*atan2(.824,box.aspect);
 rear.position.set(x,y,-z);
 rear.rotation.set(view.pitch-atan2(.219,box.aspect),-view.angle,0,'YXZ');
 rear.updateProjectionMatrix();
 stage.sky.position.copy(rear.position);
 const hero=stage.fleet[4],visible=hero.frame.visible;
 hero.frame.visible=false;
 stage.gpu.setRenderTarget(layer.rear);
 stage.gpu.render(stage.scene,rear);
 stage.gpu.setRenderTarget(null);
 hero.frame.visible=visible
}
class MirrorGlass{
 constructor(){
  this.panel=$('mirrorCanvas');
  this.ctx=this.panel.getContext('2d');
  this.last=-2;
  this.field=canvasOf(384,84);this.draw=cpuDraw(this.field)
 }
 render(r,t){
  if(t-this.last<1/(software?15:21)&&t>=this.last&&r===this.race)return;
  this.last=t;this.race=r;
  const saved=[W,H,eye,software],pose=mirrorPose(r);
  const w=software?356:442,h=Math.round(w/mirrorBox.aspect);
  const full=mirrorBox.wings?Math.round(w*WIDE_LENS):w;
  if(this.panel.width!==w||this.panel.height!==h){this.panel.width=w;this.panel.height=h}
  if(this.field.width!==full||this.field.height!==h){this.field.width=full;this.field.height=h}
  try{
   W=full;H=h;software=true;
   eye={...pose,f:w/1.648,px:full/2,mid:h*.367+w/1.648*pose.pitch,s:r.you.s,x:r.you.x,lean:0,arm:119,rear:true,velocity:0};
   for(const key in tex)tex[key].n=0;
   vehicles.length=0;glowPoints.length=0;
   sky(this.ctx,r.city);
   if(r.city)vakeTiles(r,null,true);
   else if(r.roam){
    const index=floor(r.you.ground.z/STRIP);
    const lo=eye.a>.66?index:index-1,hi=eye.a<-.66?index:index+1;
    for(let k=lo;k<=hi;k++)if(r.lite?.has(k))projectTerrain(r.lite.get(k),false)
   }else course(r);
   for(const c of r.flow?.active||r.cars){
    if(c===r.you)continue;
    const ds=r.city?(c.s-r.you.ground.z)*cos(r.mount)+(c.ground.x-r.you.ground.x)*sin(r.mount):r.roam?c.s-r.you.ground.z:c.s-r.you.s;
    if(ds>3.2||ds< -119)continue;
    vehicle(c,false,false,r)
   }
   this.draw();this.ctx.drawImage(this.field,(full-w)/2,0,w,h,0,0,w,h);
   if(mirrorBox.wings)for(const left of [true,false]){
    const pane=$(left?'wingGlassL':'wingGlassR'),width=Math.round(2.13*h);
    if(pane.width!==width||pane.height!==h){pane.width=width;pane.height=h}
    pane.getContext('2d').drawImage(this.field,full*(left?.667:.004),0,full*.329,h,0,0,width,h)
   }
  }finally{[W,H,eye,software]=saved}
 }
}
function renderMirror(r,t){
 if(!mirrorBox)return;
 sideWarnings(r);
 if(!summit){
  glassScene??=new MirrorGlass();
  glassScene.render(r,t)
 }
}

