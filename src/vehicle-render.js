
"use strict";
// Both renderers draw the same meshes and use the same car and camera transforms.
const vehicles=[],glowPoints=[];
function vehicle(c,main,hide,r,display=false){
 if(main&&hide||!main&&!display&&eye.orbit&&blocksOrbit(c))return;
 const p=display?showroomPlane:c.ground||road(c.s);
 const a=p.a+c.angle,cs=cos(a),sn=sin(a);
 // Orthonormal frame at the centre of mass, with local crown and grade.
 const slope=display?0:c.ground?p.grade:(p.grade+c.x*(road(c.s+.5).bank-road(c.s-.5).bank))/(1-p.k*c.x);
 const grade=slope*cos(c.angle)+p.bank*sin(c.angle);
 const inv=1/hypot(1,slope,p.bank),ratio=1/hypot(1,grade);
 const up=[-(p.r*p.bank+p.f*slope)*inv,inv,(p.f*p.bank-p.r*slope)*inv];
 const fwd=[sn*ratio,grade*ratio,cs*ratio];
 const basis=[up[1]*fwd[2]-up[2]*fwd[1],up[2]*fwd[0]-up[0]*fwd[2],up[0]*fwd[1]-up[1]*fwd[0]];
 const center=point(p,c.x,.004);
 const origin=display?center:center.map((v,i)=>v-CG*fwd[i]);
 const rearPt=proj(origin);
 if(!display&&!main&&(rearPt[2]<-4.65||!eye.rear&&!eye.inside&&!eye.orbit&&!c.traffic&&c.s<eye.s-4.4&&abs(c.x-eye.x)<1.85||abs(rearPt[0]-eye.px*rearPt[2])>max(0,rearPt[2])*W*.58+eye.f*6))return;
 const dist=rearPt[2],sun=display?1.06:c.ground?(r.roam?driveLight(r):1.06):shadeAt(c.s+1);
 const own=main?playerStyle():0,style=main?(own===20?1:own):c.traffic?c.style??10+c.type:garagePicks[c.id][0],color=main?playerPaint():c.traffic?c.paint:garagePicks[c.id][1];
 const lod=c.traffic&&abs(dist)>(eye.rear?32:software?64:94)?3:eye.rear?2:c.traffic?(dist<(software?15:34)?1:2):display||main&&settings.graphics===1?0:software?(main||dist<5?1:2):main||dist<6?0:dist<24?1:2;
 if(display&&!c.damage)rack(c,.378);
 const wheels=c.wheels;
 const pair=(a,b)=>[sin(a),cos(a),sin(b),cos(b)];
 // Each upright follows its own patch of road. The sprung body tilts
 // relative to them, keeping the contact patches down under braking.
 const lift=wheels.map(w=>{
  if(display||dist>42)return 0;
  const ds=(w.z*cos(c.angle)-w.x*sin(c.angle))/(1-p.k*c.x);
  const lane=c.x+sin(c.angle)*w.z+cos(c.angle)*w.x-.5*p.k*ds*ds;
  const q=c.ground?null:road(c.s+ds);
  const ground=c.ground?(p.city?vakeY:valleyY)(p.x+w.x*basis[0]+w.z*fwd[0],p.z+w.x*basis[2]+w.z*fwd[2]):q.y+q.bank*lane;
  return clamp(ground-(center[1]-.004+w.x*basis[1]+w.z*fwd[1]),-.038,.038)
 });
 const ride=c.heave+(lift[0]+lift[1]+lift[2]+lift[3])*.25;
 const clearGlass=main&&!display&&software&&typeof shellFor==='function';
 const obj={clearGlass,blink:c.blink?(c.hazard>0?2:c.signal):0,model:clearGlass?shellFor(c,style,lod,'seated'):c.damage?shellFor(c,style,lod):modelFor(style,lod),style,lod,base:paintRGB(c.traffic?civilPaint[color]:finishes[color][1]),origin:origin.map((v,i)=>v-eye.position[i]),
  basis,up,fwd,load:[.345,CG,ride],tilt:pair(c.roll,c.pitch),lift,
  wheel:pair(wheels[0].spin,wheels[1].spin),frontTyre:pair(wheels[2].spin,wheels[3].spin),
  steering:pair(wheels[2].steer,wheels[3].steer),light:[sun,max(c.brake,c.hand||0),c.s,clamp(c.v/72)]};
 vehicles.push(obj);
 const pt=(x,y,z)=>proj(origin.map((v,i)=>v+basis[i]*x+up[i]*y+fwd[i]*z));
 // Soft occlusion beneath the chassis and tires, and a longer cast shadow on the sun side.
 const area=(mat,x0,x1,z0,z1,y,alpha)=>quad(mat,pt(x0,y,z0),pt(x1,y,z0),pt(x1,y,z1),pt(x0,y,z1),0,0,1,1,alpha);
 const off=.82*cs+.43*sn,dz=.82*sn-.43*cs;
 area('cast',-1.09+off,1.09+off,.09+dz,4.51+dz,.02,.44*smooth(.37,.97,sun));
 area('cast',-1.17,1.17,-.18,4.7,.022,.71);
 area('shade',-1.4,1.4,-.59,4.94,.028,.682);
 if(dist<19)for(let w of wheels)area('shade',w.x-.323,w.x+.323,w.z+CG-.394,w.z+CG+.394,.023,1);
 if(!c.against&&dist>1&&dist<90&&(!display||eye.a>.05)){
  for(let s of [-1,1])glowPoints.push([pt(.65*s,.687,.005),.135+.87*max(c.brake,c.hand||0),main]);
 }
}
const bodyVS=`
precision highp float;
attribute vec3 pos;
attribute vec3 norm;
attribute vec3 tint;
attribute vec2 type;
uniform vec3 basis,up,fwd;
uniform vec4 tilt,lift,frontTyre,steering;
uniform vec3 origin;
uniform vec3 load;
uniform vec4 tyre;
uniform vec4 camera;
uniform vec4 frame;
uniform vec2 centre;
varying vec3 nrm;
varying vec3 wPos;
varying vec3 local;
varying vec3 pigment;
varying float mat;
vec3 orient(vec3 v){
 return v.x*basis+v.y*up+v.z*fwd;
}
void main(){
 vec3 p=pos;
 vec3 n=norm;
 if(type.y>.5){
  bool front=pos.z>2.;
  bool right=pos.x>0.;
  vec3 pivot=vec3(sign(p.x)*.841,.355,front?3.61:.86);
  p-=pivot;
  if(type.y>1.5){
   vec4 pair=front?frontTyre:tyre;
   vec2 sc=right?pair.zw:pair.xy;
   mat2 rot=mat2(sc.y,sc.x,-sc.x,sc.y);
   p.yz=rot*p.yz;n.yz=rot*n.yz;
  }
  if(front){
   vec2 sc=right?steering.zw:steering.xy;
   mat2 turn=mat2(sc.y,-sc.x,sc.x,sc.y);
   p.xz=turn*p.xz;n.xz=turn*n.xz;
  }
  p+=pivot;
  p.y+=front?(right?lift.w:lift.z):(right?lift.y:lift.x);
 }else{
  // Rigid roll and pitch about the sprung mass, including the normals.
  mat2 roll=mat2(tilt.y,tilt.x,-tilt.x,tilt.y);
  mat2 pitch=mat2(tilt.w,-tilt.z,tilt.z,tilt.w);
  p.yz-=load.xy;
  p.xy=roll*p.xy;n.xy=roll*n.xy;
  p.yz=pitch*p.yz;n.yz=pitch*n.yz;
  p.yz+=load.xy+vec2(load.z,0.);
 }
 mat=type.x;local=pos;pigment=tint;
 wPos=origin+orient(p);
 nrm=orient(n);
 float u=wPos.x*camera.x-wPos.z*camera.y;
 float d=wPos.x*camera.y+wPos.z*camera.x;
 float v=-wPos.y;
 vec2 screen=centre*d+camera.z*vec2(u-v*camera.w,v+u*camera.w);
 gl_Position=vec4(dot(vec2(screen.x,d),frame.xy),dot(vec2(screen.y,d),frame.zw),d*1.00091-.48,d);
}`;
const bodyFS=`
precision highp float;
varying vec3 nrm;
varying vec3 wPos;
varying vec3 local;
varying vec3 pigment;
varying float mat;
uniform sampler2D env;
uniform sampler2D plate;
uniform vec3 enamel;
uniform vec4 light;
vec3 landscape(vec3 r){
 float u=atan(r.x,r.z)*.15915494;
 vec2 tc=vec2(fract(.4+u*2.),clamp(.634-.86*r.y,.004,.993));
 vec3 panorama=texture2D(env,tc).rgb;
 vec3 sky=mix(panorama,vec3(.255,.525,.86),smoothstep(.6,.92,r.y));
 float y=r.y;
 float lane=1.-smoothstep(.012,.038,abs(y+.177));
 vec3 ground=vec3(.193,.205,.224)+vec3(.31,.315,.316)*lane;
 float horizon=.09+.024*sin(r.z*24.+r.x*27.+light.z*.052)+.07*sin(u*58.+light.z*.022);
 float trees=1.-smoothstep(horizon-.011,horizon+.018,y);
 vec3 forest=vec3(.076,.119,.121)+panorama*.194;
 sky=mix(sky,forest,trees*.9);
 sky=mix(sky,ground,1.-smoothstep(-.08,.016,y));
 return sky;
}
void main(){
 vec3 n=normalize(nrm),v=normalize(-wPos);
 if(dot(n,v)<0.)n=-n;
 vec3 r=reflect(-v,n);
 vec3 sun=normalize(vec3(-.84,1.,.438));
 float beam=max(0.,dot(n,sun)),glint=max(0.,dot(r,sun));
 float sky=.5+.5*n.y,graze=pow(1.-clamp(dot(v,n),0.,1.),4.);
 vec3 ref=landscape(r);
 float lit=.15+.85*light.x,sunlit=smoothstep(.46,1.,lit);
 float ao=.46+.54*smoothstep(.01,.588,local.y);
 vec3 direct=vec3(.71,.712,.74)*(.64+.54*sky)+beam*vec3(.49,.461,.41)*sunlit;
 vec3 c=pigment*direct;
 float fresnel=.056+.69*graze;
 vec3 warm=vec3(1.,.91,.74)*sunlit;
 if(mat<.5){
  c+=pow(glint,18.)*.067*warm;
 }else if(mat<1.5){
  // Metallic base coat under a dielectric clear layer. Work in approximately linear light.
  vec3 paint=enamel*pigment;
  paint.gb*=vec2(.93,.94);
  // Layer a horizon reflection and a narrow highlight over the metallic base.
  float rim=1.-smoothstep(.0,.066,abs(r.y-.014));
  float ridge=1.-smoothstep(.0,.098,abs(r.y-.279));
  vec3 flakes=paint*paint*direct*direct*(.88+.217*sky)+.072*paint*pow(glint,10.);
  c=sqrt(max(vec3(0.),flakes*(1.-fresnel)+ref*ref*(fresnel+.046*sky)));
  c+=ref*(.072+.13*graze)+vec3(.125,.12,.107)*rim*sky;
  c+=warm*(.06*ridge+1.68*pow(glint,420.)+.39*pow(glint,65.));
 }else if(mat<2.5){
  c=pigment*.7+ref*(.274+.46*graze);
  c+=warm*pow(glint,540.)*2.;
 }else if(mat<3.5){
  c=pigment*(.432*direct+1.5*ref)+warm*(1.29*pow(glint,97.)+.19*pow(glint,17.));
 }else if(mat<4.5){
  c+=ref*(.16+.6*graze)+warm*.88*pow(glint,256.);
 }else if(mat<5.5){
  c=pigment*vec3(1.,1.72,2.)+light.y*vec3(.67,.337,.21);
 }else if(mat<6.5){
  c=pigment*1.24;
 }else if(mat<7.5){
  vec2 grid=local.xy*vec2(44.,56.);
  grid.x+=.5*mod(floor(grid.y),2.);
  vec2 d=abs(fract(grid)-.5);
  float wire=smoothstep(.33,.51,max(d.x,.46*d.x+d.y));
  c=pigment*(.24+wire*1.37)+vec3(.014);
 }else if(mat<8.5){
  c+=vec3(.037*sky)+.026*ref+.096*pow(glint,19.)*warm;
 }else if(mat<9.5){
  c=pigment;
 }else if(mat<10.5){
  c=pigment*(.34+light.y)+vec3(.0,.162,.07)*light.y;
 }else if(mat<11.5){
  float weave=sin((local.x+local.z+local.y)*1110.)*sin((local.y+local.z-local.x)*905.);
  c+=vec3(weave*.008)+ref*(.139+.34*graze)+warm*.41*pow(glint,86.);
 }else if(mat>12.5){
  c=pigment;
 }else{
  c=texture2D(plate,vec2(local.x/.47+.5,(.493-local.y)/.116)).rgb;
 }
 if(mat<4.5 || (mat>6.5 && mat<9.5)||mat>10.5)c*=lit*ao;
 float fog=.31*smoothstep(26.,280.,1./gl_FragCoord.w)+.32*smoothstep(256.,418.,1./gl_FragCoord.w);
 gl_FragColor=vec4(mix(c,vec3(.68,.786,.875),fog),1.);
}`;
function autoProgram(gl){
 const p=gl.createProgram();
 for(let [kind,code] of [[gl.VERTEX_SHADER,bodyVS],[gl.FRAGMENT_SHADER,bodyFS]]){
  const h=gl.createShader(kind);gl.shaderSource(h,code);gl.compileShader(h);
  if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));
  gl.attachShader(p,h)
 }
 ['pos','norm','tint','type'].forEach((id,i)=>gl.bindAttribLocation(p,i,id));
 gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 gl.useProgram(p);
 const U={};for(let key of ['env','plate','basis','up','fwd','tilt','lift','frontTyre','steering','origin','load','tyre','camera','frame','centre','light','enamel'])U[key]=gl.getUniformLocation(p,key);
 gl.uniform1i(U.env,1);gl.uniform1i(U.plate,2);
 const plate=canvasOf(512,128),c=plate.getContext('2d');
 c.fillStyle='#666972';c.fillRect(0,0,512,128);c.fillStyle='#0a0d13';c.fillRect(5,5,502,118);
 c.fillStyle='#143586';c.fillRect(11,11,41,106);c.fillStyle='#ffcf47';
 for(let j=0;j<10;j++)c.fillRect(29+11*cos(j*TAU/10),31+12*sin(j*TAU/10),3,3);
 c.fillStyle='#fff';c.textAlign='center';c.font='bold 31px Arial';c.fillText('I',31,107);
 c.font='bold 88px Arial,sans-serif';c.fillText('REDLINE',272,94,382);
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,plate);gl.generateMipmap(gl.TEXTURE_2D);
 gl.activeTexture(gl.TEXTURE0);
 return ()=>{
  if(!vehicles.length)return;
  gl.useProgram(p);gl.enableVertexAttribArray(3);
  gl.uniform4f(U.camera,eye.a,eye.b,eye.f,eye.lean);
  gl.uniform4f(U.frame,2/W,-1,-2/H,1);gl.uniform2f(U.centre,eye.px,eye.mid);
  for(let x of vehicles){
   let m=x.model;
   if(!m.vb){
    m.vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);
    gl.bufferData(gl.ARRAY_BUFFER,m.vertices,gl.STATIC_DRAW);
    m.ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.indices,gl.STATIC_DRAW)
   }else{
    gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib)
   }
   gl.uniform3fv(U.basis,x.basis);gl.uniform3fv(U.up,x.up);gl.uniform3fv(U.fwd,x.fwd);gl.uniform3fv(U.origin,x.origin);
   gl.uniform4fv(U.tilt,x.tilt);gl.uniform4fv(U.lift,x.lift);
   gl.uniform4fv(U.frontTyre,x.frontTyre);gl.uniform4fv(U.steering,x.steering);
   gl.uniform3fv(U.load,x.load);gl.uniform4fv(U.tyre,x.wheel);gl.uniform3fv(U.enamel,x.base);gl.uniform4fv(U.light,x.light);
   for(let i=0;i<4;i++)gl.vertexAttribPointer(i,i===3?2:3,gl.FLOAT,false,44,12*i);
   gl.drawElements(gl.TRIANGLES,m.indices.length,gl.UNSIGNED_SHORT,0)
  }
  gl.disableVertexAttribArray(3);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null)
 }
}

// Retain the actual geometry on browsers without WebGL. Compute highlights and sky
// reflections per vertex, then interpolate the three colour channels across a triangle.
let carVertices=new Float32Array(0),refMap,licenseMap;
const glazingOrder=new WeakMap();
function glassLast(model){
 let out=glazingOrder.get(model);
 if(out)return out;
 const {vertices:v,indices:ix}=model;
 out=new Uint16Array(ix.length);let next=0;
 for(const glaze of [false,true])for(let j=0;j<ix.length;j+=3){
  if((v[ix[j]*11+9]===2)!==glaze)continue;
  out[next++]=ix[j];out[next++]=ix[j+1];out[next++]=ix[j+2]
 }
 glazingOrder.set(model,out);return out
}
function paintCars(depth,pixels){
 if(!vehicles.length)return;
 if(!refMap){
  const canvas=canvasOf(512,192),c=canvas.getContext('2d',{willReadFrequently:true});
  c.drawImage(art.alps,0,0,512,192);
  refMap=new Uint32Array(c.getImageData(0,0,512,192).data.buffer);
  c.fillStyle='#878b92';c.fillRect(0,0,512,128);c.fillStyle='#101519';c.fillRect(5,5,502,118);
  c.fillStyle='#163795';c.fillRect(10,10,42,108);
  c.font='bold 88px Arial,sans-serif';c.fillStyle='#fff';c.fillText('REDLINE',67,95,412);
  licenseMap=new Uint32Array(c.getImageData(0,0,512,128).data.buffer)
 }
 for(let obj of vehicles){
  const mesh=obj.model.vertices,ids=obj.clearGlass?glassLast(obj.model):obj.model.indices;
  const [ax,ay,az]=obj.basis,[bx,by,bz]=obj.up,[cx0,cy0,cz]=obj.fwd,[ox,oy,oz]=obj.origin;
  const [hy,hz,h]=obj.load,[sr,cr,sp,cp]=obj.tilt,[sun,brake]=obj.light,[pr,pg,pb]=obj.base;
  const n=mesh.length/11;
  if(carVertices.length<n*6)carVertices=new Float32Array(n*6);
  const t=carVertices,fa=eye.a,fb=eye.b;
  for(let i=0,k=0;i<mesh.length;i+=11,k+=6){
   let x=mesh[i],y=mesh[i+1],z=mesh[i+2],nx=mesh[i+3],ny=mesh[i+4],nz=mesh[i+5];
   const mat=mesh[i+9],drive=mesh[i+10];
   if(drive){
    const front=z>2,vx=x>0?TRACK*.5:-TRACK*.5,vz=front?FRONT:REAR;
    const off=vx>0?2:0;
    x-=vx;y-=RADIUS;z-=vz;
    if(drive>1){
     const sc=front?obj.frontTyre:obj.wheel,sx=sc[off],cx=sc[off+1];
     let q=y;y=y*cx-z*sx;z=z*cx+q*sx;
     q=ny;ny=ny*cx-nz*sx;nz=nz*cx+q*sx
    }
    if(front){
     const sy=obj.steering[off],cy=obj.steering[off+1];
     let q=x;x=x*cy+z*sy;z=z*cy-q*sy;
     q=nx;nx=nx*cy+nz*sy;nz=nz*cy-q*sy
    }
    x+=vx;y+=RADIUS+obj.lift[(front?2:0)+(off>>1)];z+=vz
   }else{
    y-=hy;z-=hz;
    let q=x;x=cr*x-sr*y;y=cr*y+sr*q;
    q=nx;nx=cr*nx-sr*ny;ny=cr*ny+sr*q;
    q=z;z=cp*z-sp*y;y=cp*y+sp*q;
    q=nz;nz=cp*nz-sp*ny;ny=cp*ny+sp*q;
    y+=hy+h;z+=hz
   }
   const X=ox+ax*x+bx*y+cx0*z,Y=oy+ay*x+by*y+cy0*z,Z=oz+az*x+bz*y+cz*z;
   const d=X*fb+Z*fa,u=X*fa-Z*fb;
   if(d<.239){t[k+2]=-1;continue}
   const l=eye.f/d;
   t[k]=eye.px+(u+Y*eye.lean)*l;t[k+1]=eye.mid+(-Y+u*eye.lean)*l;t[k+2]=1/d;
   let Xn=nx*ax+ny*bx+nz*cx0,Yn=nx*ay+ny*by+nz*cy0,Zn=nx*az+ny*bz+nz*cz;
   let facing=Xn*X+Yn*Y+Zn*Z;
   if(facing>0){Xn=-Xn;Yn=-Yn;Zn=-Zn;facing=-facing}
   const len=1/sqrt(X*X+Y*Y+Z*Z),sky=.5+Yn*.5,ns=max(0,-Xn*.61+Yn*.73+.319*Zn);
   const rx=(X-2*facing*Xn)*len,ry=(Y-2*facing*Yn)*len,rz=(Z-2*facing*Zn)*len;
   let shine=max(0,-rx*.61+ry*.73+.319*rz);
   shine*=shine;shine*=shine;shine*=shine;shine*=shine;shine*=shine;
   let gr=max(0,1+facing*len);gr*=gr;gr*=gr;
   const ambient=.45+.385*sky+.52*ns;
   let r=mesh[i+6],g=mesh[i+7],bl=mesh[i+8],gloss=0,coef=ambient,hot=0;
   let light=(.15+.85*sun)*(.46+.54*min(1,max(0,y*1.82)));
   const angle=(.4+.39*rx*(1.2-.34*rz)),row=max(0,min(191,floor((.634-.86*ry)*192)));
   const sample=refMap[(row<<9)+(floor(angle*512)&511)];
   let er=(sample&255)/255,eg=(sample>>8&255)/255,eb=(sample>>16&255)/255;
   if(ry<.12){
    const u=abs(ry+.18)<.027?.44:ry>-.03?.105:.18;
    er=u;eg=u+.014;eb=u+.031
   }
   if(mat===1){
    r*=pr;g*=pg*.92;bl*=pb*.96;coef*=1.015-.24*gr;
    gloss=.203+.53*gr;hot=shine*(.117+.28*shine**6)
   }else if(mat===2){
    // Let the low mountain skyline run across the curved panes.
    const line=clamp(.638-.46*ry+.08*cos(rx*7.1+.7*rz),.105,.84);
    const view=refMap[(floor(line*192)<<9)+(floor(angle*512)&511)];
    er=(view&255)/255;eg=(view>>8&255)/255;eb=(view>>16&255)/255;
    const edge=smooth(.67,1,abs(x))*smooth(.96,.82,y);
    gloss=(.295+.385*gr)*(.9-.41*edge);hot=.194*shine**5;
    coef*=.63
   }
   else if(mat===3){
    coef=.36*ambient+.48*er+.52*eg+.57*eb;hot=.84*shine;
    if(drive===2)coef=max(coef,.48+.38*sky+.09*ns)
   }
   else if(mat===4){gloss=.17+.589*gr;hot=shine*.44}
   else if(mat===5||mat===6){light=1;coef=1.21;hot=mat===5?.245*brake:0}
   else if(mat===7){coef=.676}
   else if(mat===8){hot=.028+.083*shine;gloss=.028}
   else if(mat===10){light=1;coef=.36+brake}
   else if(mat===11){gloss=.133+.23*gr;hot=.23*shine}
   else if(mat===12){coef=.065}
   else if(mat>=13&&(obj.blink===2||obj.blink===(mat===13?-1:1))){light=1;coef=1;r=1;g=.656;bl=.043;hot=.067}
   const fog=clamp((d-22)*.00155)*255;
   light*=255-fog;
   t[k+3]=min(255,(coef*r+hot+gloss*er)*light+fog*.68);
   t[k+4]=min(255,(coef*g+hot*.91+gloss*eg)*light+fog*.785);
   t[k+5]=min(255,(coef*bl+hot*.75+gloss*eb)*light+fog*.875)
  }
  for(let i=0;i<ids.length;i+=3){
   const a=ids[i]*6,b=ids[i+1]*6,c=ids[i+2]*6;
   const mat=mesh[ids[i]*11+9],pane=obj.clearGlass&&mat===2;
   if(t[a+2]<0||t[b+2]<0||t[c+2]<0)continue;
   const x0=t[a],x1=t[b],x2=t[c],y0=t[a+1],y1=t[b+1],y2=t[c+1];
   let xMin=max(0,Math.ceil(min(x0,x1,x2))),xMax=min(W-1,floor(max(x0,x1,x2)));
   if(xMin>xMax)continue;
   let yMin=max(0,Math.ceil(min(y0,y1,y2))),yMax=min(H-1,floor(max(y0,y1,y2)));
   if(yMin>yMax)continue;
   const det=(x0-x2)*(y1-y2)-(x1-x2)*(y0-y2);if(abs(det)<.008)continue;
   const vx0=(y1-y2)/det,vx1=(y2-y0)/det,vy0=(x2-x1)/det,vy1=(x0-x2)/det;
   let aStart=(xMin-x2)*vx0+(yMin-y2)*vy0,bStart=(xMin-x2)*vx1+(yMin-y2)*vy1;
   for(let y=yMin;y<=yMax;y++,aStart+=vy0,bStart+=vy1){
    let w=aStart,u=bStart;
    for(let x=xMin,k=y*W+x;x<=xMax;x++,k++,w+=vx0,u+=vx1){
     if(w<-.00005||u<-.00005)continue;
     let v=1-w-u;if(v<-.00005)continue;
     const z=t[a+2]*w+t[b+2]*u+t[c+2]*v;if(z<depth[k])continue;
     depth[k]=z;
     if(mat===12){
      const A=ids[i]*11,B=ids[i+1]*11,C=ids[i+2]*11;
      const sx=(mesh[A]*w+mesh[B]*u+mesh[C]*v)/.47+.5;
      const sy=(.493-(mesh[A+1]*w+mesh[B+1]*u+mesh[C+1]*v))/.116;
      pixels[k]=licenseMap[(clamp(sy*128,0,127)|0)*512+(clamp(sx*512,0,511)|0)];
      continue
     }
     const red=t[a+3]*w+t[b+3]*u+t[c+3]*v,green=t[a+4]*w+t[b+4]*u+t[c+4]*v,blue=t[a+5]*w+t[b+5]*u+t[c+5]*v;
     if(pane){
      const under=pixels[k],rr=under&255,gg=under>>8&255,bb=under>>16&255;
      const r=min(255,red*.72+rr*.36),g=min(255,green*.73+gg*.405),b=min(255,blue*.76+bb*.446);
      pixels[k]=0xff000000|(r|0)|(g<<8)|(b<<16)
     }else pixels[k]=0xff000000|(red|0)|(green<<8)|(blue<<16)
    }
   }
  }
 }
}

