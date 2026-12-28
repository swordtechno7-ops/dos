
"use strict";
// A linear HDR scene, two separable bloom passes and one display transform.
// The screen-space blur is deliberately weakest around the car and vanishing point.
class SpeedFilm{
 constructor(gpu,hdr,compact){
  const T=THREE,kind=hdr?T.HalfFloatType:T.UnsignedByteType;
  this.gpu=gpu;
  this.full=new T.WebGLRenderTarget(1,1,{type:kind,depthBuffer:true});
  const samples=gpu.getContext().getInternalformatParameter(gpu.getContext().RENDERBUFFER,hdr?gpu.getContext().RGBA16F:gpu.getContext().RGBA8,gpu.getContext().SAMPLES);
  if(!compact&&samples?.length)this.full.samples=min(4,samples[0]);
  this.rear=new T.WebGLRenderTarget(compact?672:912,compact?90:122,{type:kind,depthBuffer:true});
  this.low=new T.WebGLRenderTarget(1,1,{type:kind,depthBuffer:false});this.light=this.low.clone();
  const shader=(uniforms,fragmentShader,toneMapped=false)=>new T.ShaderMaterial({
   uniforms,depthTest:false,depthWrite:false,toneMapped,
   vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 coord;\n'+fragmentShader
  });
  const blur=`
    uniform sampler2D image;uniform vec2 axis;uniform float extract;
    vec3 source(vec2 uv){
     vec3 c=texture2D(image,uv).rgb;
     float l=max(c.r,max(c.g,c.b));
     return mix(c,c*smoothstep(${hdr?'1.04,2.34':'.8,.998'},l),extract);
    }
    void main(){
     vec3 light=source(coord)*.227027;
     light+=(source(coord+axis*1.384615)+source(coord-axis*1.384615))*.316216;
     light+=(source(coord+axis*3.23077)+source(coord-axis*3.23077))*.07027;
     gl_FragColor=vec4(light,1.);
    }`;
  this.down=shader({image:{value:this.full.texture},axis:{value:new T.Vector2()},extract:{value:1}},blur);
  this.up=shader({image:{value:this.low.texture},axis:{value:new T.Vector2()},extract:{value:0}},blur);
  this.final=shader({sceneColor:{value:this.full.texture},bloom:{value:this.light.texture},reflected:{value:this.rear.texture},glassRect:{value:new T.Vector4(0,0,0,0)},
    leftGlass:{value:new T.Vector4()},rightGlass:{value:new T.Vector4()},
    sunSpot:{value:new T.Vector3()},grade:{value:new T.Vector3(1,1,1)},film:{value:new T.Vector3()},pitch:{value:new T.Vector2()},strength:{value:0},car:{value:1},stepPx:{value:new T.Vector2()}},`
   uniform sampler2D sceneColor,bloom,reflected;
   uniform vec4 glassRect,leftGlass,rightGlass;uniform vec3 sunSpot,grade,film;
   vec3 wingTint(vec3 scene,vec4 rect,vec2 uv,float side){
    vec2 m=(uv-rect.xy)/rect.zw;
    if(any(lessThan(m,vec2(0.)))||any(greaterThan(m,vec2(1.))))return scene;
    vec2 q=(m-.5)*vec2(-1.,1.);
    vec2 s=vec2(.5+.3315*side,.5)+q*vec2(.329,1.)*(.937+.173*dot(q,q));
    return texture2D(reflected,clamp(s,.001,.999)).rgb*vec3(.825,.911,.977);
   }
   uniform float strength,car;
   uniform vec2 pitch,stepPx;
   float luminanceAt(vec2 uv){
    return sqrt(dot(texture2D(sceneColor,uv).rgb,vec3(.254,.66,.086)));
   }
   // Find the tangent to sharp edges and filter along it. Uniform surfaces,
   // asphalt grain and the centre of the car stay at their original contrast.
   vec3 edgeAA(vec2 uv,vec3 source){
    vec2 offset=stepPx*.69;
    float nw=luminanceAt(uv+vec2(-offset.x,offset.y));
    float ne=luminanceAt(uv+offset);
    float sw=luminanceAt(uv-offset);
    float se=luminanceAt(uv+vec2(offset.x,-offset.y));
    float center=sqrt(dot(source,vec3(.254,.66,.086)));
    float hi=max(center,max(max(nw,ne),max(sw,se)));
    float lo=min(center,min(min(nw,ne),min(sw,se)));
    float contrast=hi-lo;
    if(contrast<max(.047,.18*hi))return source;
    vec2 tangent=vec2(nw+ne-sw-se,nw+sw-ne-se);
    float scale=1./(min(abs(tangent.x),abs(tangent.y))+.056*(nw+ne+sw+se)+.013);
    vec2 along=clamp(tangent*scale,vec2(-4.),vec2(4.))*stepPx;
    vec3 avg=.5*(texture2D(sceneColor,uv+along*.23).rgb+texture2D(sceneColor,uv-along*.23).rgb);
    float mid=sqrt(dot(avg,vec3(.254,.66,.086)));
    float limit=step(lo,mid)*step(mid,hi);
    return mix(source,avg,limit*.83*smoothstep(.14,.46,contrast/hi));
   }
   void main(){
    vec2 uv=coord;
    vec2 delta=uv-pitch;
    float road=smoothstep(.14,.53,length(delta));
    float center=length((uv-vec2(.5,.29))*vec2(1.14,1.));
    float preserve=mix(1.,smoothstep(.16,.36,center),car);
    vec2 motion=delta*strength*road*preserve;
    vec3 base=texture2D(sceneColor,uv).rgb;
    vec3 c=edgeAA(uv,base);
    if(strength>.0002&&road>.01){
     for(int i=1;i<=6;i++)c+=texture2D(sceneColor,uv-motion*(float(i)/6.)).rgb;
     c/=7.;
    }

    vec3 glow=texture2D(bloom,uv).rgb;
    c+=glow*${hdr?'.225':'.145'};
    // Light shafts from the bright sky around the sun.
    if(sunSpot.z>.01){
     vec2 ray=(sunSpot.xy-uv)/14.;vec3 shaft=vec3(0.);float w=1.;
     vec2 q=uv+ray*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
     for(int i=0;i<13;i++){shaft+=min(texture2D(bloom,q).rgb,vec3(3.))*w;w*=.93;q+=ray;}
     c+=shaft*.021*sunSpot.z;
    }
    // Split tone, contrast and a lens vignette.
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l),c,1.09-.06*film.z);
    c*=mix(vec3(.955,1.,1.05),grade,smoothstep(.02,.62,l));
    c*=mix(1.02,.74,smoothstep(.32,.79,length((coord-.5)*vec2(1.06,1.))));
    // A very slight convexity opens up the corners of the mirror.
    if(glassRect.z>0.){
     vec2 m=(coord-glassRect.xy)/glassRect.zw;
     if(m.x>=0.&&m.x<=1.&&m.y>=0.&&m.y<=1.){
      vec2 q=(m-.5)*vec2(-1.,1.);
      vec2 sampleAt=.5+q*vec2(${1/WIDE_LENS},1.)*(.976+.082*dot(q,q));
      c=texture2D(reflected,clamp(sampleAt,.001,.999)).rgb*vec3(.854,.939,1.);
     }
     if(leftGlass.z>0.){
      c=wingTint(c,leftGlass,coord,1.);
      c=wingTint(c,rightGlass,coord,-1.);
     }
    }
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy+film.x*61.7,vec2(12.9898,78.233)))*43758.5453)-.5)*film.y;
   }`,true);
  this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  this.screen=new T.Mesh(new T.PlaneGeometry(2,2),this.final);this.screen.frustumCulled=false
 }
 resize(w,h){
  const a=max(1,Math.round(w/3)),b=max(1,Math.round(h/3));
  this.full.setSize(w,h);this.low.setSize(a,b);this.light.setSize(a,b);
  this.down.uniforms.axis.value.set(1.41/a,0);this.up.uniforms.axis.value.set(0,1.41/b);
  this.final.uniforms.stepPx.value.set(1/w,1/h)
 }
 draw(scene,camera,v,view){
  const g=this.gpu;
  g.setRenderTarget(this.full);g.render(scene,camera);
  this.final.uniforms.strength.value=smooth(16,75,v)*.061;
  this.final.uniforms.pitch.value.set(.5,clamp(1-eye.mid/H,.32,.69));
  this.final.uniforms.car.value=view===0||view===3?1:0;
  const pass=(target,shader)=>{g.setRenderTarget(target);this.screen.material=shader;g.render(this.screen,this.camera)};
  pass(this.low,this.down);pass(this.light,this.up);pass(null,this.final)
 }
}
class TrailEffects{
 constructor(stage){
  const T=THREE;
  this.group=new T.Group();stage.scene.add(this.group);
  this.smoke=Array.from({length:60},()=>{
   const sprite=new T.Sprite(new T.SpriteMaterial({map:stage.maps.mist,color:0xb6b5ac,depthWrite:false,transparent:true}));
   this.group.add(sprite);return sprite
  });
  const batch=(count,spark)=>{
   const geometry=new T.BufferGeometry();
   const attr=new T.BufferAttribute(new Float32Array(count*3),3);attr.setUsage(T.DynamicDrawUsage);
   geometry.setAttribute('position',attr);
   const obj=spark?new T.LineSegments(geometry,new T.LineBasicMaterial({color:new T.Color(6.5,2.4,.37),blending:T.AdditiveBlending,depthWrite:false,transparent:true})):
    new T.Mesh(geometry,new T.MeshBasicMaterial({transparent:true,opacity:.47,depthWrite:false,side:T.DoubleSide,color:0x101016,polygonOffset:true,polygonOffsetFactor:-2}));
   obj.frustumCulled=false;this.group.add(obj);return obj
  };
  this.marks=batch(156*12,false);this.streak=batch(224,true);
  const pieces=new T.BufferGeometry();
  for(const key of ['position','color'])pieces.setAttribute(key,new T.BufferAttribute(new Float32Array(76*9),3).setUsage(T.DynamicDrawUsage));
  this.pieces=new T.Mesh(pieces,new T.MeshStandardMaterial({vertexColors:true,flatShading:true,side:T.DoubleSide,metalness:.36,roughness:.31}));
  pieces.setDrawRange(0,0);this.pieces.frustumCulled=false;this.group.add(this.pieces);
  this.chipTint=new T.Color()
 }
 update(r){
  const marks=this.marks.geometry.attributes.position,lines=this.streak.geometry.attributes.position;
  let count=0,n=0,k=0;
  const place=(attribute,i,p)=>attribute.setXYZ(i,p[0],p[1],-p[2]);
  const contact=(m,side)=>{
   if(m.origin){const p=m.origin,x=p.x-LR*sin(m.a)+side*TRACK*.5*cos(m.a),z=p.z-LR*cos(m.a)-side*TRACK*.5*sin(m.a);return [{...p,x,z,r:cos(m.a),f:sin(m.a),y:(p.city?vakeY:valleyY)(x,z)},0]}
   const q=road(m.s-LR*cos(m.a)-side*TRACK*.5*sin(m.a));
   return [q,m.x-LR*sin(m.a)+side*TRACK*.5*cos(m.a)]
  };
  for(let i=r.traces.length-1;i>=0;i--){
   const m=r.traces[i],old=r.traces[i-1],age=r.clock-m.t;
   for(const side of [-1,1]){
    const [p,x]=contact(m,side);
    if(old&&!m.dust&&m.s-old.s<1.55&&m.t-old.t<.1){
     const [a,l]=contact(old,side);
     const w=.137;
     const left=point(a,l-w,.024),right=point(a,l+w,.024),end=point(p,x-w,.024);
     for(const q of [left,right,end,end,right,point(p,x+w,.024)])place(marks,count++,q)
    }
    if((!r.slideOn&&i%2)||age>.79||k>=this.smoke.length||m.level<.27)continue;
    const s=this.smoke[k++],phase=scrub(floor(m.s*156)+side);
    const v=point(p,x+side*age*.55+(phase-.53)*age*2,.19+age*(1.67+phase));
    s.position.set(v[0],v[1],-v[2]);s.material.rotation=phase*PI+side*age;
    s.scale.setScalar((r.slideOn?1.02:.68)+age*(4.48+phase));
    s.material.color.set(m.dust?0xd1ad75:0xc7c6bf);
    s.material.opacity=m.level*((r.slideOn?.125:.22)+.074*phase)*smooth(.8,.12,age);s.visible=true
   }
  }
  let j=0;
  const chips=this.pieces.geometry,attrs=chips.attributes;
  for(const p of r.pieces||[]){
   const age=r.clock-p.t,u=smooth(p.life,p.life-.27,age);
   const x=p.x,y=p.floor+p.height,z=p.z,a=cos(p.yaw)*u*p.w,b=sin(p.yaw)*u*p.w,h=u*p.h;
   const tilt=p.height>.02?p.yaw*.713:0;
   const color=this.chipTint.set(p.paint);
   for(let i=0;i<3;i++)attrs.color.setXYZ(j+i,color.r,color.g,color.b);
   place(attrs.position,j++,[x-a,y,z-b]);place(attrs.position,j++,[x+a,y,z+b]);
   place(attrs.position,j++,[x-h*cos(tilt)*sin(p.yaw),y+h*sin(tilt),z+h*cos(tilt)*cos(p.yaw)]);
   if(k<this.smoke.length&&age<.65&&j%12===0){
    const puff=this.smoke[k++];puff.visible=true;
    puff.position.set(x,y*.24+p.floor*.76+.38+age,-z);
    puff.scale.setScalar(.45+age*3.08);puff.material.color.set(0xabacad);
    puff.material.opacity=.27*smooth(.65,.065,age);puff.material.rotation=p.yaw*.089
   }
  }
  if(j)attrs.color.needsUpdate=attrs.position.needsUpdate=true;
  this.pieces.visible=j>0;chips.setDrawRange(0,j);
  for(;k<this.smoke.length;k++)this.smoke[k].visible=false;
  for(const particle of r.sparks||[]){
   const age=r.clock-particle.t;if(age<0||age>particle.life)continue;
   const at=t=>[particle.x+particle.dx*t,particle.y+particle.dy*t-6.4*t*t,particle.z+particle.dz*t];
   place(lines,n++,at(age));place(lines,n++,at(max(0,age-.021)))
  }
  marks.needsUpdate=true;lines.needsUpdate=true;
  this.marks.geometry.setDrawRange(0,count);this.streak.geometry.setDrawRange(0,n)
 }
}

