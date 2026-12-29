
"use strict";
// A common triangle stream for WebGL and the software Z-buffer.
let W=1280,H=720,eye,graphics,software=false;
let tex={},art={};
// Textures are painted with hundreds of thousands of small strokes. This keeps
// that work on the processor: iPhones close a page that floods the graphics chip.
function canvasOf(w,h=w){
 let el=document.createElement('canvas');el.width=w;el.height=h;el.getContext('2d',{willReadFrequently:true});return el
}
// Safari and every browser on an iPhone.
const appleWeb=/AppleWebKit/.test(navigator.userAgent)&&!/Chrome|Chromium|Edg|Android/.test(navigator.userAgent);
function bake(name,w,h,draw,cut=false,repeat=false){
 let canvas=canvasOf(w,h),c=canvas.getContext('2d',{willReadFrequently:software});
 draw(c,w,h);tex[name]={canvas,cut,repeat,avenue:name.startsWith('av'),data:new Float32Array(1024*6),n:0,width:w,height:h};
 return canvas
}
function triangle(k,a,b,c,x1,y1,x2,y2,x3,y3,t1,t2=t1,t3=t1){
 let tex0=tex[k],i=tex0.n,T=tex0.data;
 if(a[2]<.31&&b[2]<.31&&c[2]<.31)return;
 if(i+18>T.length){const oldData=T;T=tex0.data=new Float32Array(T.length*2);T.set(oldData)}
 function set(v,u,w,l){T[i++]=v[0];T[i++]=v[1];T[i++]=v[2];T[i++]=u;T[i++]=w;T[i++]=l}
 set(a,x1,y1,t1);set(b,x2,y2,t2);set(c,x3,y3,t3);tex0.n=i
}
function quad(k,a,b,c,d,x1=0,y1=0,x2=1,y2=1,t1=1,t2=t1,t3=t2,t4=t1){
 triangle(k,a,b,c,x1,y1,x2,y1,x2,y2,t1,t2,t3);triangle(k,a,c,d,x1,y1,x2,y2,x1,y2,t1,t3,t4)
}
function camera(r,view,t){
 normalCamera(r,view,t);
 if(r.city&&!r.vista){
  if(director.on)return directorEye(r,t);
  if(freeOn(r)){freeEye(r,t);if(freeView.first<.5)openingEye(r,view,t);return}
  openingEye(r,view,t)
 }
 if(r.city&&r.vista&&inParkShot(r))return parkEye(r);
 if(r.city&&r.vista){
  const [angle,d,y,cx,cz,h,lens]=r.landmark!==undefined&&r.landmark!==8?landmarkView(r.landmark):[
   [4.07,199,155,-1140,-23,-1,1.112],
   [3.18,35,8,-1086,139,7.7,1.23],
   [3.46,79,16.4,-1140,-23,.6,1.02]
  ][r.vista-1];
  const a=cos(angle),b=sin(angle),portrait=r.vista===1&&(r.landmark===8||r.landmark===6);
  const f=min(W*(portrait?mix(1.09,.875,smooth(.45,1,W/H)):.875),H*lens);
  const slope=(y-h)/d+.018;
  Object.assign(eye,{position:[cx-b*d,y,cz-a*d],angle,a,b,f,px:W/2,mid:H*.5-f*slope,pitch:0,arm:d,lean:0,inside:false,vista:atan2(slope,1),focus:[cx,h,cz]})
  return
 }
 if(view!==0||(!r.orbitYaw&&!r.orbitLift))return;
 const c=r.you,p=c.ground||road(c.s),center=point(p,c.x,.65);
 const yaw=atan2(sin(r.orbitYaw||0),cos(r.orbitYaw||0)),lift=r.orbitLift||0;
 const blend=smooth(0,.7,abs(yaw)+abs(lift)*1.25);
 const original=eye.position,range=hypot(original[0]-center[0],original[2]-center[2]);
 let d=mix(range,(r.scooter?4.1:6.34)+max(0,lift)*.38,blend);
 const toCar=p.a+c.angle-eye.angle;
 const angle=eye.angle+yaw+blend*atan2(sin(toCar),cos(toCar));
 const a=cos(angle),b=sin(angle);
 const across=p.r*b-p.f*a;
 const toEdge=r.city?0:abs(c.x+(r.roam?p.x:0)-across*d);
 const railing=smooth((r.roam?(r.drift?23:10.58):HALF)-.85,(r.roam?(r.drift?23:10.58):HALF)+1.1,toEdge);
 let y=mix(original[1],center[1]+max(1.27+railing*1.6,1.46+lift)-d*(p.grade*cos(angle-p.a)+p.bank*across),blend);
 if(r.city){
  // Never let a wall or a building come between the lens and the driver.
  // Look over a low wall, otherwise move in close and higher.
  const full=d,from=center[1]-(r.scooter?.3:.1),sight=up=>wallCamera(r,center[0],center[2],-b,-a,full,from,(y+up-from)/full);
  let up=0,arm=sight(0);
  if(arm<full*.96)for(const u of [.7,1.5,2.4,3.4])if(sight(u)>=full*.98){up=u;arm=full;break}
  const closest=r.scooter?1.5:3.1;
  if(arm<full*.96)up=max(0,closest+1.4-arm)*(r.scooter?.7:1)+(full-arm)*.2;
  const dt=clamp(t-(r.orbitTime??t),0,.08);r.orbitTime=t;
  r.orbitArm=arm<(r.orbitArm??full)?approach(r.orbitArm??full,arm,26,dt):approach(r.orbitArm??full,arm,4.5,dt);
  r.orbitUp=approach(r.orbitUp??0,up,up>(r.orbitUp??0)?18:4.5,dt);
  d=max(.6,min(full,min(r.orbitArm,arm+.4)));y+=r.orbitUp
 }
 const x=center[0]-b*d,z=center[2]-a*d;
 if(r.city)y=max(y,vakeY(x,z)+.5);
 // Match the normal lens at the back. Widen it on portrait phones and keep
 // both bumpers inside the frame, including at diagonal viewing angles.
 const narrow=smooth(1.15,.52,W/H);
 const elevation=y-center[1],high=smooth(1.56,3.45,elevation);
 const sweep=abs(sin(angle-p.a-c.angle))*1.12+abs(cos(angle-p.a-c.angle))*2.45;
 const vertical=(elevation+.77)/max(d-sweep,1.5)-elevation/d;
 const profile=smooth(.15,.91,abs(sin(angle-p.a-c.angle)));
 const frameWidth=mix(.12,.136,narrow)-.017*profile*(1-narrow);
 // At a shop, leave room above the roofline for the sign.
 const frameHeight=.525-.104*narrow-.06*profile*(1-narrow)-.039*high+(r.shopFrame||0)*(.165-.078*narrow);
 const f=mix(eye.f,min(H*1.19,W*frameWidth*d,H*(.381+.054*high)/vertical),blend);
 const mid=mix(eye.mid,H*frameHeight-f*elevation/d,blend);
 // When the lens passes through the road edge, cut away scenery between
 // it and the near flank. This keeps the wheels visible beside the divider.
 const clearNear=r.city?0:railing*max(0,d-.72);
 Object.assign(eye,{a,b,angle,f,mid,arm:d,position:[x,y,z],lean:eye.lean*(1-blend),orbit:true,focus:center,clearNear});
}
// Test the camera-to-driver ray in the other vehicle's coordinate frame.
// Cull a blocking vehicle only for the external view, never from physics.
function blocksOrbit(c){
 if(!eye.orbit)return false;
 const p=c.ground||road(c.s),center=point(p,c.x),goal=eye.focus;
 const x=center[0]-goal[0],z=center[2]-goal[2],along=-x*eye.b-z*eye.a;
 if(along<.5||along>eye.arm+2.65||abs(x*eye.a-z*eye.b)>2.78)return false;
 const theta=p.a+c.angle,cs=cos(theta),sn=sin(theta);
 let lo=0,hi=eye.arm;
 for(const [u,v,extent] of [[x*cs-z*sn,-eye.b*cs+eye.a*sn,1.13],[x*sn+z*cs,-eye.b*sn-eye.a*cs,2.46]]){
  if(abs(v)<1e-5){if(abs(u)>extent)return false;continue}
  const a=(u-extent)/v,b=(u+extent)/v;
  lo=max(lo,min(a,b));hi=min(hi,max(a,b));
  if(lo>hi)return false
 }
 return mix(goal[1],eye.position[1],lo/eye.arm)<center[1]+(c.type===4?2.44:1.96)
}
function normalCamera(r,view,t){
 if(view===2)return driverEye(r,t);
 if(r.roam)return valleyCamera(r,view,t);
 const c=r.you,p=road(c.s),cab=view===2,quarter=view===3,near=cab||view===1;
 const steady=typeof settings==='undefined'||settings.stable!==false;
 const aspect=W/H,velocity=clamp(c.v/72);
 const f=min(W*.957,H*(cab?1.08:quarter?1.17:1.205))*(1-.122*smooth(0,1,velocity));
 const range=quarter?7.14:7.38+.255*velocity;
 const drift=steady?r.mount||0:clamp((r.nose||0)*.85,-.163,.163);
 const azimuth=quarter?-.432+drift:drift;
 const margin=min(.17,.85*abs(p.k)*range);
 const lateral=near?c.x-(cab?.33:0)*cos(c.angle)+(cab?.12:2.38)*sin(c.angle):clamp(c.x-range*sin(azimuth),-5.03+margin,5.03-margin);
 const arm=near?-(cab?.12+.33*sin(c.angle):2.38)*cos(c.angle):sqrt(max(1,range*range-(c.x-lateral)**2));
 const bearing=atan2(c.x-lateral,arm);
 const aim=near?(steady?(r.nose||0)*.89:c.angle):bearing+(quarter?-bearing*.068:0);
 const pitch=(road(c.s+9).y-road(c.s-7).y)/16,angle=p.a+aim;
 const a=cos(angle),b=sin(angle);
 const lean=steady?0:-p.bank*.36-c.roll*(cab?.56:.23);
 const rough=velocity*(.35+1.54*smooth(3.8,4.31,abs(c.x)));
 const bump=(steady?.002:.009)*rough*sin(t*39)+c.heave*(near?.62:.18)+(steady?.007:.038)*r.impact*sin(t*31);
 const y=(cab?1.074+c.pitch*.42:near?.784+c.pitch*1.23:quarter?1.51:2.12+.042*velocity)+bump;
 const position=point(p,lateral,y+(c.x-lateral)*p.bank,-arm);
 const horizon=cab?.395:near?.46:quarter?.41:.365+.039*smooth(.88,1.38,aspect);
 eye={position,a,b,angle,velocity,heading:p.a+c.angle,f,pitch,arm,lean,
  mid:H*horizon+f*(pitch-.004),px:W*.5,s:c.s,x:c.x};
}
// The driver sits 38 cm left of the centre tunnel. Rotating the neck
// changes the eyes' orientation and only a few centimetres of their position.
function driverEye(r,t){
 const c=r.you,p=c.ground||road(c.s),velocity=clamp(c.v/72);
 const heading=p.a+c.angle;
 const side=r.lookYaw||0,vertical=r.lookPitch||0;
 // Leave space for both hands on narrow displays without displacing the
 // driver from the steering column. Glass and road share the same lens.
 const aspect=W/H,narrow=smooth(1.34,.995,aspect),phone=smooth(.79,.46,aspect);
 const f=min(W*(.707-.105*narrow+.232*phone),H*.935)*(1-.053*velocity);
 const angle=heading+side;
 const offset=-.38+.078*sin(side),eyeZ=.025+.078*cos(side);
 const lateral=c.x+offset*cos(c.angle)+eyeZ*sin(c.angle);
 const forward=eyeZ*cos(c.angle)-offset*sin(c.angle);
 const lift=1.062+.58*c.heave+.048*(1-cos(side))+.0016*sin(31*t)*velocity;
 const position=point(p,lateral,lift,forward);
 const pitch=p.grade*cos(angle-p.a)+p.bank*sin(angle-p.a);
 const center=H*(.399-.06*narrow+.016*phone)+f*(vertical-.065*smooth(.45,1.5,abs(side)));
 eye={position,angle,a:cos(angle),b:sin(angle),velocity,f,heading,pitch,arm:-.12,
  lean:0,px:W*.5,mid:center+f*(pitch+c.pitch*.34),s:c.s,x:c.x,
  inside:true,side,center,parallax:offset+.38,reach:eyeZ-.103}
}
function proj(P){
 let x=P[0]-eye.position[0],z=P[2]-eye.position[2],v=eye.position[1]-P[1],a=eye.a,b=eye.b;
 let u=x*a-z*b,d=x*b+z*a;
 if(eye.vista){
  const a=cos(eye.vista),b=sin(eye.vista),D=d*a+v*b;
  return [eye.px*D+eye.f*u,H*.5*D+eye.f*(v*a-d*b),D]
 }
 return [eye.px*d+eye.f*(u-v*eye.lean),eye.mid*d+eye.f*(v+u*eye.lean),d]
}
const px=p=>[p[0]/p[2],p[1]/p[2]];
function sky(c,city=false){
 let sw=max(W*1.5,eye.f*2.27,H*1.48),sh=sw/3;
 let x=W*.5-sw*(.4+atan2(sin(eye.angle),cos(eye.angle))*.31830988618),y=eye.mid-sh*.637;
 const g=c.createLinearGradient(0,0,0,H*.49);g.addColorStop(0,'#1059a8');g.addColorStop(.9,'#a6d5ea');g.addColorStop(1,'#d8e4e9');
 c.fillStyle=g;c.fillRect(0,0,W,H);c.save();
 c.translate(W*.5,eye.mid);c.rotate(eye.lean);c.translate(-W*.5,-eye.mid);
 if(city){
  const w=2*PI*eye.f,h=1.075*eye.f,t=(eye.angle/(PI*2)%1+1)%1;
  for(let k=-2;k<=2;k++)c.drawImage(art.tbilisiSky,W/2+(k-t)*w,eye.mid-h/2,w+1,h+1);
  c.restore();return
 }
 for(let j=-2;j<=2;j++){
  let x0=x+j*sw;if(x0>1.1*W||x0+sw<-.1*W)continue;
  c.save();c.translate(x0+(abs(j)%2?sw:0),y);c.scale(abs(j)%2?-1:1,1);
  c.drawImage(city?art.tbilisiSky:art.alps,0,city?.13*sh:0,sw+1,sh+1);
  if(y>-.15*H){
   // Blend the panorama into open sky in portrait orientation.
   const atmosphere=c.createLinearGradient(0,-H*.1,0,sh*.167);
   atmosphere.addColorStop(0,'#0d4e88');
   atmosphere.addColorStop(H*.1/(H*.1+sh*.167),'#1563a6');
   atmosphere.addColorStop(1,'rgba(24,109,175,0)');
   c.fillStyle=atmosphere;c.fillRect(0,-H,sw+1,H+sh*.17)
  }
  c.restore()
 }
 c.restore();
 // Increase aerial perspective on distant ridges on the lightweight path.
 const haze=c.createLinearGradient(0,0,0,H*.75);
 haze.addColorStop(0,'#ffdda218');haze.addColorStop(.59,'#f3c69861');haze.addColorStop(1,'#686b731c');
 c.fillStyle=haze;c.fillRect(0,0,W,H)
}
const vertexCode=`
attribute vec3 p;
attribute vec2 coords;
attribute float level;
uniform vec2 vp;
varying vec2 uv;
varying float power;
void main(){
 uv=coords;power=level;
 gl_Position=vec4(p.x*2./vp.x-p.z,p.z-p.y*2./vp.y,p.z*1.00091-.48,p.z);
}`;
const pixelCode=`
precision highp float;
varying vec2 uv;
varying float power;
uniform sampler2D surface;
uniform float alphaCut;
uniform float material;
uniform vec3 travel;
void main(){
 vec4 color=texture2D(surface,uv);
 if(color.a<alphaCut)discard;
 float d=1./gl_FragCoord.w;
 // Directional shutter blur is restricted to fast-moving road and barrier textures.
 if(material>1.5 && travel.x>.04){
  float span=travel.x*(1.-smoothstep(5.,43.,d));
  vec2 delta=(material<2.5?vec2(0.,.0066):vec2(.0206,0.))*span;
  color=.4*color+.30*(texture2D(surface,uv+delta)+texture2D(surface,uv-delta));
 }
 float fog=.31*smoothstep(26.,280.,d)+.32*smoothstep(256.,418.,d);
 vec3 col=color.rgb*(alphaCut<.05?1.:power);
 if(material>1.5 && material<2.5){
  float glancing=smoothstep(4.,32.,d)*(1.-smoothstep(48.,140.,d));
  float glow=1.-smoothstep(.0,.42,abs(uv.x-.43+.41*sin(travel.y-.14)));
  col+=vec3(.045,.051,.065)*glancing*power*(.35+glow);
 }
 col.gb+=vec2(.013,.044)*max(0.,1.06-power);
 col=mix(col,vec3(.68,.786,.875),fog);
 gl_FragColor=vec4(col,alphaCut<.05?color.a*min(1.,power):1.);
}`;
function glDraw(canvas){
 let gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:false,powerPreference:'high-performance'});
 if(!gl)return null;
 const drawCars=autoProgram(gl);
 let p=gl.createProgram();
 for(let [kind,code] of [[gl.VERTEX_SHADER,vertexCode],[gl.FRAGMENT_SHADER,pixelCode]]){
  let h=gl.createShader(kind);gl.shaderSource(h,code);gl.compileShader(h);
  if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));
  gl.attachShader(p,h)
 }
 ['p','coords','level'].forEach((name,i)=>gl.bindAttribLocation(p,i,name));
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);
 let size=gl.getUniformLocation(p,'vp'),cut=gl.getUniformLocation(p,'alphaCut');
 const kind=gl.getUniformLocation(p,'material'),motion=gl.getUniformLocation(p,'travel');

 let environment;
 const ext=gl.getExtension('EXT_texture_filter_anisotropic');
 let buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3-i,gl.FLOAT,false,24,[0,12,20][i])}
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
 return ()=>{
  if(!environment){
   const small=canvasOf(1024,342);
   small.getContext('2d').drawImage(art.alps,0,0,small.width,small.height);
   environment=gl.createTexture();gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,environment);
   for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,small);gl.activeTexture(gl.TEXTURE0)
  }
  gl.uniform3f(motion,eye.velocity,eye.heading,.108*sin(eye.s*.024));
  gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform2f(size,W,H);
  gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  let rendered=false;
  function carPass(){
   if(!vehicles.length)return;
   drawCars();gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   for(let i=0;i<3;i++)gl.vertexAttribPointer(i,3-i,gl.FLOAT,false,24,[0,12,20][i])
  }
  for(let k in tex){
   let m=tex[k];if(!m.n)continue;
   if(m.blend&&!rendered){carPass();rendered=true}
   if(!m.handle){
    m.handle=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,m.handle);
    let mode=m.repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,mode);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,mode);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    if(ext)gl.texParameterf(gl.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,min(6,gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,m.canvas);gl.generateMipmap(gl.TEXTURE_2D)
   }else{
    gl.bindTexture(gl.TEXTURE_2D,m.handle);
    if(m.dirty){
     gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,m.canvas);
     gl.generateMipmap(gl.TEXTURE_2D);m.dirty=false
    }
   }
   if(m.blend){gl.enable(gl.BLEND);gl.depthMask(false)}
   gl.uniform1f(kind,k==='road'?2:k==='steel'?3:0);
   gl.uniform1f(cut,m.blend?.008:m.cut?.408:.1);gl.bufferData(gl.ARRAY_BUFFER,m.data.subarray(0,m.n),gl.STREAM_DRAW);
   gl.drawArrays(gl.TRIANGLES,0,m.n/6);if(m.blend){gl.disable(gl.BLEND);gl.depthMask(true)}
  }
  if(!rendered)carPass()
 }
}
function mipmaps(m){
 let w=m.width,h=m.height,el=m.canvas;m.levels=[];
 while(w>=4&&h>=4){
  let ctx=el.getContext('2d',{willReadFrequently:true});
  m.levels.push({w,h,rgba:new Uint32Array(ctx.getImageData(0,0,w,h).data.buffer)});
  let last=el;el=canvasOf(w>>=1,h>>=1);el.getContext('2d',{willReadFrequently:true}).drawImage(last,0,0,w,h)
 }
}
function cpuDraw(canvas){
 let ctx=canvas.getContext('2d'),depth,out,rgb;
 function renderTriangle(m,t,i){
  let z0=t[i+2],z1=t[i+8],z2=t[i+14];
  if(z0<=.21||z1<=.21||z2<=.21){
   if(max(z0,z1,z2)<.211)return;
   let b=[];
   for(let j=0;j<3;j++){
    let u=i+j*6,v=i+((j+1)%3)*6;
    if(t[u+2]>.21)for(let l=0;l<6;l++)b.push(t[u+l]);
    if((t[u+2]>.21)!==(t[v+2]>.21)){
     let a=(.21-t[u+2])/(t[v+2]-t[u+2]);
     for(let l=0;l<6;l++)b.push(l===2?.21001:mix(t[u+l],t[v+l],a))
    }
   }
   if(b.length>=18)renderTriangle(m,b,0);
   if(b.length===24)renderTriangle(m,b.slice(0,6).concat(b.slice(12)),0);
   return
  }
  let A=1/z0,B=1/z1,C=1/z2;
  const x0=t[i]*A,x1=t[i+6]*B,x2=t[i+12]*C,y0=t[i+1]*A,y1=t[i+7]*B,y2=t[i+13]*C;
  const top=max(0,Math.ceil(min(y0,y1,y2))),bottom=min(H-1,floor(max(y0,y1,y2)));
  if(bottom<top||min(x0,x1,x2)>W-1||max(x0,x1,x2)<0)return;
  const det=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(abs(det)<.016)return;
  const ax=(y1-y2)/det,bx=(y2-y0)/det,ay=(x2-x1)/det,by=(x0-x2)/det;
  const w=m.width,h=m.height;
  const u0=t[i+3],v0=t[i+4],u1=t[i+9],v1=t[i+10],u2=t[i+15],v2=t[i+16];
  const texels=abs((u0-u2)*(v1-v2)-(u1-u2)*(v0-v2))*w*h;
  let lvl=clamp(floor(.5*Math.log2(1+texels/abs(det))-.19),0,m.levels.length-1);
  let texel=m.levels[lvl],pixels=texel.rgba,nx=texel.w,ny=texel.h;
  const ua=u0*A*nx,ub=u1*B*nx,uc=u2*C*nx,va=v0*A*ny,vb=v1*B*ny,vc=v2*C*ny;
  const l0=t[i+5],l1=t[i+11],l2=t[i+17],fogScale=m.avenue?.48:1;
  const f0=1-fogScale*(.3*smooth(26,280,z0)+.32*smooth(256,418,z0)),f1=1-fogScale*(.3*smooth(26,280,z1)+.32*smooth(256,418,z1)),f2=1-fogScale*(.3*smooth(26,280,z2)+.32*smooth(256,418,z2));
  const sx=(x1-x0)/(y1-y0||.0001),tx=(x2-x0)/(y2-y0||.0001),rx=(x2-x1)/(y2-y1||.0001);
  const du=(ua-uc)*ax+(ub-uc)*bx,dv=(va-vc)*ax+(vb-vc)*bx,dq=(A-C)*ax+(B-C)*bx,dl=(l0-l2)*ax+(l1-l2)*bx,df=(f0-f2)*ax+(f1-f2)*bx;
  for(let y=top;y<=bottom;y++){
   let left=1e7,right=-1e7;
   if((y-y0)*(y-y1)<=0){let x=x0+(y-y0)*sx;left=min(x,left);right=max(x,right)}
   if((y-y0)*(y-y2)<=0){let x=x0+(y-y0)*tx;left=min(x,left);right=max(x,right)}
   if((y-y1)*(y-y2)<=0){let x=x1+(y-y1)*rx;left=min(x,left);right=max(x,right)}
   let start=max(0,Math.ceil(left-.00003)),end=min(W-1,floor(right+.00003));
   const aa=(start-x2)*ax+(y-y2)*ay,bb=(start-x2)*bx+(y-y2)*by;
   let u=uc+aa*(ua-uc)+bb*(ub-uc),v=vc+aa*(va-vc)+bb*(vb-vc),q=C+aa*(A-C)+bb*(B-C),l=l2+aa*(l0-l2)+bb*(l1-l2),d=f2+aa*(f0-f2)+bb*(f1-f2);
   for(let j=y*W+start,last=y*W+end;j<=last;j++,u+=du,v+=dv,q+=dq,l+=dl,d+=df){
    if(depth[j]>q)continue;
    let scale=1/q,col=pixels[(floor(v*scale)&(ny-1))*nx+(floor(u*scale)&(nx-1))];
    if(m.blend){
     let a=(col>>>24)/255*min(1,l);if(a<.02)continue;
     const lastCol=rgb[j];if(lastCol===0)continue;
     rgb[j]=0xff000000|(mix(lastCol&255,col&255,a)|0)|(mix((lastCol>>8)&255,(col>>8)&255,a)<<8)|(mix((lastCol>>16)&255,(col>>16)&255,a)<<16);continue
    }
    if((col>>>24)<102)continue;
    let light=l*d,fog=1-d;
    let r=(col&255)*light*1.04+fog*209,g=((col>>8)&255)*light+fog*199+(1-l)*4,b=((col>>16)&255)*light*.965+fog*192+(1-l)*16;
    rgb[j]=0xff000000|(min(255,max(0,r))|0)|(min(255,max(0,g))<<8)|(min(255,max(0,b))<<16);depth[j]=q
   }
  }
 }
 return ()=>{
  if(!out||out.width!==W||out.height!==H){
   out=ctx.createImageData(W,H);rgb=new Uint32Array(out.data.buffer);depth=new Float32Array(W*H)
  }
  depth.fill(0);rgb.fill(0);paintCars(depth,rgb);
  for(let k in tex){
   let m=tex[k];if(!m.n)continue;
   if(!m.levels)mipmaps(m);
   for(let i=0;i<m.n;i+=18)renderTriangle(m,m.data,i)
  }
  ctx.putImageData(out,0,0)
 }
}

