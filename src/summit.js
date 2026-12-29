
"use strict";
// WebGL2 path. All textures, including the offline edition, stay on device.
let summit=null;
function stageSurfaces(renderer,stage){
 const T=THREE,maps={},materials={};
 const finish=(t,repeat=true,srgb=true)=>{
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
  if(srgb)t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());
  t.needsUpdate=true;return t
 };
 const paint=(w,h,fn,repeat=true)=>{
  const c=canvasOf(w,h);fn(c.getContext('2d'),w,h);
  return finish(new T.CanvasTexture(c),repeat)
 };
 const texFor=(name,repeat=true)=>{
  if(maps[name])return maps[name];
  const q=tex[name],k=phoneScale(name,q.canvas.width,q.canvas.height,stage.compact);
  if(k<1){const small=shrinkImage(q.canvas,k);q.canvas.width=q.canvas.height=0;q.canvas=small}
  const t=maps[name]=finish(new T.CanvasTexture(q.canvas),repeat);
  return name==='avLED'?t:releaseAfterUpload(t)
 };
 const base={vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide};
 const pbr=(props)=>new T.MeshStandardMaterial({...base,...props});
 for(let name of ['road','rock','steel']){
  let {base:swatch,w,h,normal,rough}=tex[name].surface;
  if(stage.compact&&h>=1024){normal=halveBytes(normal,w,h);rough=halveBytes(rough,w,h);const big=swatch;swatch=shrinkImage(big,.5);if(big===tex[name].canvas)tex[name].canvas=swatch;big.width=big.height=0;w>>=1;h>>=1}
  tex[name].surface=null;
  const metric=bytes=>{
   const t=new T.DataTexture(bytes,w,h,T.RGBAFormat);
   t.flipY=true;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
   return releaseAfterUpload(finish(t,true,false))
  };
  const amp=name==='rock'?1.54:name==='road'?.57:.39;
  materials[name]=new T.MeshPhysicalMaterial({...base,map:releaseAfterUpload(finish(new T.CanvasTexture(swatch))),normalMap:metric(normal),
   normalScale:new T.Vector2(amp,amp),roughnessMap:metric(rough),roughness:1,metalness:name==='steel'?.84:.025,
   envMapIntensity:name==='road'?.58:name==='steel'?1.32:.63})
 }
 for(let key of ['gravel','grass','paddock','concrete','checkers','stripe']){
  materials[key]=pbr({map:texFor(key),roughness:.91,color:key==='grass'?0x939c67:key==='paddock'?0x939798:0xffffff})
 }
 for(let name of ['sign','flag','finish','post','hazard'])materials[name]=pbr({map:texFor(name,false),roughness:.54,metalness:.09,emissiveMap:texFor(name,false),emissive:0x312b26});
 materials.lamp=pbr({emissive:0xffe5c0,emissiveIntensity:4.4});
 materials.metal=pbr({color:0x919aa4,roughness:.43,metalness:.7});
 materials.amber=pbr({color:0xfa4520,emissive:0xf62606,emissiveIntensity:.48});
 materials.bark=pbr({color:0x493524,roughness:.98});
 for(let j=0;j<4;j++){
  const tree=texFor('tree'+j,false);
  materials['pine'+j]=new T.MeshLambertMaterial({...base,map:tree,alphaTest:.38,color:0xb0ae8a,emissiveMap:tree,emissive:0x817766});
 }
 materials.tuft=new T.MeshLambertMaterial({...base,map:texFor('tuft0',false),alphaTest:.41,color:0xc0ae72});
 maps.shade=texFor('shade',false);maps.mist=texFor('mist',false);maps.rubber=texFor('rubber',false);
 maps.plate=paint(512,128,c=>{
  c.fillStyle='#8e97a0';c.fillRect(0,0,512,128);c.fillStyle='#0a0c10';c.fillRect(6,6,500,116);
  c.fillStyle='#2148a2';c.fillRect(10,10,38,108);c.fillStyle='#fff';c.font='italic bold 82px sans-serif';c.fillText('REDLINE',65,94,417)
 },false);
 maps.honey=paint(128,128,c=>{
  c.fillStyle='#eee';c.fillRect(0,0,128,128);c.fillStyle='#26262b';
  for(let i=-1;i<9;i++)for(let j=0;j<8;j++){
   c.beginPath();for(let k=0;k<=6;k++)c.lineTo(i*16+(j%2)*8+cos(k*PI/3)*7,j*16+8+sin(k*PI/3)*7.5);c.fill()
  }
 });
 maps.weave=paint(128,128,c=>{
  c.fillStyle='#eee';c.fillRect(0,0,128,128);c.fillStyle='#919395';
  for(let i=-1;i<32;i++)for(let j=0;j<32;j++)if(((i-j)&3)<2)c.fillRect(i*4,j*4,4,4)
 });
 addLandscapeMaterials(stage,materials,texFor);cityMaterials(materials,texFor);
 installRoadLight(stage,materials.road);
 return {maps,materials}
}
// Warm reflections in damp wheel tracks. Each pair of lamps is projected
// onto the road in world space, so the streaks stay pinned to the passing car.
function installRoadLight(stage,material){
 const T=THREE;
 stage.urbanDay={value:0};
 stage.lampPairs=Array.from({length:8},()=>new T.Vector4(0,0,0,0));
 const texels=new Uint8Array(256*256*4),rand=rng(184);
 const wide=surfaceNoise(256,256,8,11,rand),small=surfaceNoise(256,256,36,49,rand);
 for(let i=0;i<wide.length;i++){
  const d=i*4;texels[d]=clamp(128+wide[i]*103+small[i]*23,0,255);
  texels[d+1]=rand(10,246);texels[d+2]=clamp(121+small[i]*101,0,255);texels[d+3]=255
 }
 const roadGrain=new T.DataTexture(texels,256,256,T.RGBAFormat);
 roadGrain.generateMipmaps=true;roadGrain.wrapS=roadGrain.wrapT=T.RepeatWrapping;
 roadGrain.magFilter=T.LinearFilter;roadGrain.minFilter=T.LinearMipmapLinearFilter;roadGrain.needsUpdate=true;
 material.customProgramCacheKey=()=>'street_glints_9';
 material.onBeforeCompile=shader=>{
  shader.uniforms.urbanDay=stage.urbanDay;
  shader.uniforms.roadGrain={value:roadGrain};
  shader.uniforms.lampPairs={value:stage.lampPairs};
  shader.vertexShader='varying vec3 asphaltPos;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n asphaltPos=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='varying vec3 asphaltPos;uniform sampler2D roadGrain;uniform float urbanDay;uniform vec4 lampPairs[8];\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
    vec3 surface=texture2D(roadGrain,asphaltPos.xz*vec2(.048,.027)).rgb;
    float grain=texture2D(roadGrain,asphaltPos.xz*vec2(.297,.48)).g;
    float film=smoothstep(.53,.875,surface.r+.138*(surface.b-.51)+.145*(grain-.5));
    float dust=urbanDay*(.84+.17*surface.r);
    film*=1.-dust*.94;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.066,.067,.07)+diffuseColor.rgb*vec3(.66,.665,.68),dust);
    diffuseColor.rgb*=1.02+(.16*(surface.b-.5)+.26*(grain-.5))-.225*film;
   `)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,max(.18,roughnessFactor*.48),film*.77);`)
   .replace('#include <opaque_fragment>',`
    vec2 toEye=cameraPosition.xz-asphaltPos.xz;
    if(dot(toEye,toEye)<2500.){
     vec2 aim=normalize(toEye);
     vec3 lights=vec3(0.);
     for(int k=0;k<8;k++){
      vec4 pair=lampPairs[k];
      if(pair.w==0.)continue;
      vec2 delta=asphaltPos.xz-pair.xy;
      vec2 line=vec2(sin(pair.z),cos(pair.z));
      float along=dot(delta,line);
      float across=dot(delta,vec2(line.y,-line.x));
      float spread=abs(along);
      float cone=abs(abs(across-dot(aim,vec2(line.y,-line.x))*spread*.74)-.693);
      cone+=.122*(grain-.5);
      float width=.14+spread*.114+(surface.g-.5)*.207;
      float fade=(1.-smoothstep(.15,3.82+film*3.,spread))*(1.-smoothstep(.025,width+.03,cone));
      vec3 rgb=pair.w>0.?vec3(1.,.037,.008):vec3(.97,.925,.756);
      lights+=rgb*fade*abs(pair.w);
     }
     outgoingLight+=lights*(.019+.173*film)*(.65+1.38*grain*grain);
    }
    #include <opaque_fragment>`)
 }
}
function illuminateRoad(stage,r,display){
 const pairs=stage.lampPairs;
 for(const p of pairs)p.w=0;
 if(!r.flow||display)return;
 const c=r.you,all=[c];
 for(const v of r.flow.active)if((r.city?hypot(v.ground.x-c.ground.x,v.s-c.ground.z):abs(v.s-c.ground.z))<50)all.push(v);
 all.sort((a,b)=>abs(a.ground.z-c.ground.z)-abs(b.ground.z-c.ground.z));
 for(let i=0;i<min(pairs.length,all.length);i++){
  const a=all[i],sign=a.against?-1:1,brake=max(a.brake,a.hand);
  const l=a===c?2.17:sign*a.halfLength;
  pairs[i].set(a.ground.x-sin(a.angle)*l,-a.ground.z+cos(a.angle)*l,a.angle,sign<0?-.89:(a===c?.94:.42)+2.84*brake)
 }
}

function mountainSky(stage){
 const T=THREE,dir=stage.sunDir;
 const pano=stage.pano=new T.Texture(art.alps);pano.colorSpace=T.SRGBColorSpace;
 pano.wrapS=T.MirroredRepeatWrapping;pano.needsUpdate=true;
 const shade=new T.ShaderMaterial({
  depthWrite:false,side:T.BackSide,fog:false,
  uniforms:{...stage.skyMood,urbanDay:stage.urbanDay,mountains:{value:pano},sunVec:{value:dir}},
  vertexShader:`varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);gl_Position.z=gl_Position.w;}`,
  fragmentShader:`uniform sampler2D mountains;uniform float urbanDay;uniform vec3 sunVec;varying vec3 ray;${skyMath}
  void main(){
   vec3 d=normalize(ray);
   if(urbanDay>.5){gl_FragColor=vec4(citySky(d,sunVec),1.);return;}
   float u=atan(d.x,-d.z)*.31831+.407;
   float v=asin(clamp(d.y,-1.,1.))*1.178+.507;
   float alignment=max(0.,dot(d,sunVec));
   vec3 photo=texture2D(mountains,vec2(u,v)).rgb;
   vec3 distant=mix(vec3(.81,.674,.547),vec3(.126,.32,.61),smoothstep(-.09,.66,d.y));
   float valley=1.-smoothstep(.11,.39,d.y);
   vec3 c=pow(photo,vec3(1.04)) * vec3(1.14,.986,.88);
   c=mix(c,distant,.13+.075*valley);
   c=mix(c,distant,smoothstep(.844,1.,v));
   c=mix(vec3(.27,.319,.324),c,smoothstep(-.24,.11,v));
   c+=vec3(1.54,.784,.278)*(pow(alignment,12.)*.271+pow(alignment,166.)*.62+pow(alignment,1240.)*3.31);
   c+=vec3(16.,12.,6.)*smoothstep(.999879,.999959,alignment);
   gl_FragColor=vec4(c,1.);
  }`
 });
 const sky=new T.Mesh(new T.SphereGeometry(786,48,32),shade);
 sky.frustumCulled=false;sky.renderOrder=-10;
 stage.scene.add(sky);
 // Filter a continuous wrap of the distant sky for rough, diffuse reflections.
 const env=canvasOf(1024,512),c=env.getContext('2d');
 const grad=c.createLinearGradient(0,0,0,512);
 grad.addColorStop(0,'#7396b5');grad.addColorStop(.494,'#ffcc8f');grad.addColorStop(.529,'#634d37');grad.addColorStop(1,'#202027');
 c.fillStyle=grad;c.fillRect(0,0,1024,512);
 c.drawImage(art.alps,0,137,512,184);c.translate(1024,0);c.scale(-1,1);c.drawImage(art.alps,0,137,512,184);
 const light=new T.CanvasTexture(env);light.colorSpace=T.SRGBColorSpace;light.mapping=T.EquirectangularReflectionMapping;
 stage.scene.environment=light;
 return sky
}
class Summit{
 constructor(canvas,context,compact){
  const T=THREE;
  this.compact=compact;
  const gpu=this.gpu=new T.WebGLRenderer({canvas,context,powerPreference:'high-performance',alpha:false,antialias:false});
  gpu.toneMapping=T.ACESFilmicToneMapping;gpu.toneMappingExposure=1.055;gpu.outputColorSpace=T.SRGBColorSpace;
  gpu.shadowMap.enabled=true;gpu.shadowMap.type=T.PCFSoftShadowMap;gpu.shadowMap.autoUpdate=false;
  // Asking for shader logs stops the graphics chip each time.
  gpu.debug.checkShaderErrors=!mobile;
  gpu.debug.onShaderError=(gl,program,v,f)=>{
   const msg=gl.getShaderInfoLog(v)+' '+gl.getShaderInfoLog(f)+' '+gl.getProgramInfoLog(program);
   throw Error(msg)
  };
  const scene=this.scene=new T.Scene();
  this.camera=new T.PerspectiveCamera(50,1,.115,1100);this.camera.layers.enable(1);
  this.backLens=new T.PerspectiveCamera(20,4.58,.18,1100);
  this.backLens.layers.enable(1);this.backLens.layers.enable(2);
  this.models=new Map();this.chunks=new Map();
  this.float=!!context.getExtension('EXT_color_buffer_float');
  this.sunDir=new T.Vector3(-.511,.268,-.824).normalize();
  const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),this.sunDir).normalize();
  this.lightPlane=[right,new T.Vector3().crossVectors(this.sunDir,right)];
  this.sun=new T.DirectionalLight(0xffd4a1,5.01);this.sun.castShadow=true;
  const shadow=this.sun.shadow;
  const size=min(gpu.capabilities.maxTextureSize,compact?settings.lean?1024:2048:3072);
  shadow.mapSize.set(size,size);shadow.normalBias=.035;shadow.bias=-.000175;
  Object.assign(shadow.camera,{left:-41,right:41,top:32,bottom:-32,near:.8,far:232});shadow.camera.updateProjectionMatrix();
  this.dome=new T.HemisphereLight(0xfff6ee,0xb5bed3,1.37);scene.add(this.sun,this.sun.target,this.dome);skyLights(this);
  scene.fog=new T.FogExp2(0xe7cbaa,.00357);
  this.probeTarget=new T.WebGLCubeRenderTarget(compact?128:256,{type:this.float?T.HalfFloatType:T.UnsignedByteType,generateMipmaps:false,minFilter:T.LinearFilter});
  this.probe=new T.CubeCamera(.55,320,this.probeTarget);this.face=-1;this.tick=0;
  this.layer=new SpeedFilm(gpu,this.float,compact);
  this.samples=this.layer.full.samples;
  this.quality=compact?settings.lean?2:1:0;this.budget=0;this.frames=0;this.updates=0;this.last=0;
 }
 prepare(){
  const T=THREE;
  const kit=stageSurfaces(this.gpu,this);this.materials=kit.materials;this.maps=kit.maps;
  // Lettering is drawn only from the side it can be read from.
  for(const name of ['avSign','avVenues','avLetter','avShops','avStops','avPlaces','avMarket','placeSigns','citySigns'])if(this.materials[name])this.materials[name].side=T.FrontSide;
  this.sky=mountainSky(this);
  this.gpu.localClippingEnabled=true;
  this.edgePlane=new THREE.Plane(new THREE.Vector3(0,1,0),1e5);
  for(const [name,mat] of Object.entries(this.materials)){
   if(/^(metal|steel|amber|bark|slate|concrete|oxide|chalk|flag|reflect|post|pine\d|rock|tuft|garden|cityWall\d|shops|citySigns|platan\d|av.+)$/.test(name))mat.clippingPlanes=[this.edgePlane]
  }
  this.fleet=[0,1,2,3,4].map(i=>new GrandTourer(this,i===4));
  this.publicFleet=[];this.packed=new DistantTraffic(this.scene);
  this.effects=new TrailEffects(this);
  const head=this.lamp=new T.SpotLight(0xffefdc,0,54,.47,.73,1.73);
  this.scene.add(head,head.target);
  cinemaMaterials(this);this.environment=null;
  this.garage=this.overlook();this.garage.visible=false;this.scene.add(this.garage)
 }
 overlook(){
  const b=new MountainBatch(),rand=rng(660);
  b.quad('paddock',[-28,0,-27],[28,0,-27],[28,0,27],[-28,0,27],0,0,8,8);
  for(let i of [-1,1])b.quad('stripe',[i*1.86,.008,-3],[i*1.86+.076,.008,-3],[i*1.86+.076,.008,3],[i*1.86,.008,3]);
  for(let i=0;i<48;i++){
   const angle=i*TAU/48;
   const at=(a,y)=>[sin(a)*14,y,cos(a)*14];
   const p={...showroomPlane,x:14*sin(angle),z:14*cos(angle)};
   b.post('metal',p,0,.883,.145);
   const next=angle+TAU/48;
   b.quad('steel',at(angle,.51),at(next,.51),at(next,.81),at(angle,.81));
   if(rand()<.47)b.tree({...p,x:1.28*p.x,z:1.28*p.z},0,-2,rand(5,13),rand()<.6?0:1,rand(0,PI),rand)
  }
  return b.build(this.materials)
 }
 clearWorld(){
  this.work=null;
  for(const chunk of this.chunks.values())if(!chunk.pooled){
   this.scene.remove(chunk);chunk.traverse(o=>o.geometry?.dispose())
  }
  this.chunks.clear();this.far?.clear();this.pool?.clear()
 }
 pass(s,mode){
  if(this.environment!==mode){
   this.clearWorld();this.environment=mode;this.garage.visible=mode===2;this.face=-1
  }
  if(mode===2)return;
  const i=floor(s/120);
  for(const [n,g] of this.chunks){
   if(n<i-2||n>i+4){
    this.scene.remove(g);g.children.forEach(o=>o.geometry.dispose());this.chunks.delete(n)
   }
  }
  for(let n=i-2;n<=min(43,i+4);n++){
   if(!this.chunks.has(n)){
    const g=buildPass(n*120,(n+1)*120,this.materials);
    this.chunks.set(n,g);this.scene.add(g)
   }
   const group=this.chunks.get(n);
   group.visible=true;
   for(const obj of group.children){
    if(obj.userData.casts===undefined)obj.userData.casts=obj.castShadow;
    obj.castShadow=obj.userData.casts&&n<=i+1;
    obj.receiveShadow=n<=i+1
   }
  }
 }
 illuminate(c,display){
  const center=display?[0,.1,0]:eye.focus|| (c.ground?point(c.ground,13*sin(c.angle),0,13*cos(c.angle)):point(road(c.s+13)));
  const scale=eye.focus&&!display?max(1.4,min(3.88,eye.arm/47)):1;
  if(scale!==this.shadowScale){
   this.shadowScale=scale;
   const camera=this.sun.shadow.camera;
   Object.assign(camera,{left:-41*scale,right:41*scale,top:32*scale,bottom:-32*scale,far:232*scale});
   camera.updateProjectionMatrix()
  }
  const target=this.sun.target.position;
  target.set(center[0],center[1],-center[2]);
  // Move the shadow projection by whole texels to hold distant edges steady.
  for(let i=0;i<2;i++){
   const axis=this.lightPlane[i],step=(i?64:82)/this.sun.shadow.mapSize.x;
   const value=target.dot(axis);
   target.addScaledVector(axis,Math.round(value/step)*step-value)
  }
  this.sun.position.copy(target).addScaledVector(this.sunDir,116*scale);
  const shade=display||c.ground?0:shelterAt(c.s+2);
  this.lamp.intensity=shade*248;
  if(shade){
   const p=point(road(c.s),c.x,.601,2.43),q=point(road(c.s+22),c.x+.73*c.dx,0);
   this.lamp.position.set(p[0],p[1],-p[2]);this.lamp.target.position.set(q[0],q[1],-q[2])
  }
  this.gpu.toneMappingExposure=(this.moodKey>=0?moods[this.moodKey].exposure:1.055)+.41*shade
 }
 reflect(c,display){
  const gpu=this.gpu,scene=this.scene,probe=this.probe,car=this.fleet[4];
  if(!car.frame.visible||this.face>=0&&(display||this.tick%(1+Number(!!this.compact)+this.quality)!==0))return;
  probe.position.copy(car.frame.position);probe.position.y+=.94;probe.updateMatrixWorld();
  const visible=this.effects.group.visible;
  car.frame.visible=false;this.effects.group.visible=false;
  this.sky.position.copy(probe.position);
  // Populate every face before first use. Refresh the probe a face at a
  // time while driving to keep full-resolution shadows in the main view.
  if(this.face<0){probe.update(gpu,scene);this.face=0}
  else{
   const i=this.face;
   gpu.setRenderTarget(this.probeTarget,i);gpu.render(scene,probe.children[i]);gpu.setRenderTarget(null);
   this.face=(i+1)%6
  }
  car.frame.visible=true;this.effects.group.visible=visible
 }
 // Never let the graphics chip fall more than two frames behind. A queue of
 // unfinished frames is what makes a phone run out of memory.
 sent(){
  // Safari already waits for its own frames, and asking it about them is slow.
  if(appleWeb)return;
  const gl=this.gpu.getContext(),f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(f){(this.fences??=[]).push(f);gl.flush()}
 }
 busy(){
  const gl=this.gpu.getContext(),L=this.fences;if(!L?.length)return false;
  while(L.length&&gl.getSyncParameter(L[0],gl.SYNC_STATUS)===gl.SIGNALED)gl.deleteSync(L.shift());
  if(L.length<2){this.waiting=0;return false}
  const now=performance.now();this.waiting||=now;
  if(now-this.waiting<700)return true;
  for(const f of L)gl.deleteSync(f);L.length=0;this.waiting=0;return false
 }
 // Reduce only the resolution of the 3D pass on sustained slow frames.
 // Instruments, input, physics steps and the browser canvas keep their own resolution.
 fit(t,display){
  const step=t-this.last;
  this.last=display?0:t;
  if(this.last>0&&t>step&&step>.002&&step<.3){
   this.budget+=step;this.frames++;
   if(this.frames>=32){
    const average=this.budget/this.frames,compact=this.compact;
    this.frames=0;this.budget=0;
    this.updates=average<.019?this.updates+1:0;
    // A smaller picture that is no faster only looks worse: the browser is
    // holding the frame rate, as phones do to save power. Take the step back.
    if(this.trial){
     const {old,up}=this.trial;this.trial=null;
     if(!up&&average>old*.93){this.quality--;this.hold=t+(this.wait=min(240,(this.wait||12)*2));return this.apply(display)}
     if(up&&average>.0205){this.quality++;this.climb=min(400,(this.climb||(compact?5:8))*3);return this.apply(display)}
    }
    if(average>(compact?.0215:.037)&&this.quality<(compact?4:2)&&t>(this.hold||0)){this.trial={old:average,up:false};this.quality++}
    else if(this.updates>(this.climb||(compact?5:8))&&this.quality>0){this.trial={old:average,up:true};this.quality--;this.updates=0}
   }
  }else this.budget=this.frames=this.updates=0;
  this.apply(display)
 }
 apply(display){
  const tier=display||settings.graphics===1?0:settings.graphics===2||settings.lean&&this.compact?max(2,this.quality):this.quality;
  if(this.w!==W||this.h!==H||this.scale!==tier){
   if(this.w!==W||this.h!==H)this.gpu.setSize(W,H,false);
   this.w=W;this.h=H;this.scale=tier;
   const ratio=(this.compact?[1,1,.84,.72,.62]:[1,.825,.665])[tier]??.6,samples=tier?0:this.samples;
   if(this.layer.full.samples!==samples){this.layer.full.samples=samples;this.layer.full.dispose()}
   this.layer.resize(max(1,Math.round(W*ratio)),max(1,Math.round(H*ratio)))
  }
 }
 render(r,view,t,display=false){
  const c=r.you,cam=this.camera,gpu=this.gpu;
  descending=!!r.trial;
  this.tick++;
  const town=!!r.city||display&&settings.city;
  this.urbanDay.value=town?1:0;setMood(this,r,display);
  if(!display)camera(r,view,t);
  const mood=moodOf(r,display);
  this.scene.fog.density=mood?(r.vista?.00082:mood.mist):r.roam?.00343:.00357;
  this.scene.fog.color.setHex(mood?mood.fog:0xe7cbaa);
  const horizon=r.city?this.compact?this.smallSky??=shrinkImage(art.tbilisiSky,.5):art.tbilisiSky:art.alps;
  if(this.pano.image!==horizon){this.pano.dispose();this.pano.image=horizon;this.pano.needsUpdate=true}
  if(r.city)cityStage(this,r);else if(r.roam)drawValleyStage(this,r,t);else this.pass(c.s,display?2:r.trial?1:0);
  this.fit(t,display);
  const [x,y,z]=eye.position;
  cam.position.set(x,y,display?CG-z:-z);
  cam.aspect=W/H;cam.fov=atan2(H*.5,eye.f)*360/PI;
  cam.rotation.set(atan2(eye.mid-.5*H,eye.f),-eye.angle,eye.lean,'YXZ');
  cam.updateProjectionMatrix();
  cam.projectionMatrix.elements[8]+=1-2*eye.px/W;
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  glowPoints.length=0;
  for(const car of this.fleet)car.frame.visible=false;if(this.rig)this.rig.frame.visible=false;
  for(const v of r.cars){
   const hero=v===c,delta=v.s-c.s,car=this.fleet[v.id];
   if(hero&&((view===1||view===2)&&!riding()||inParkShot(r))||delta< (eye.orbit?-230:-134)||delta>352||!hero&&eye.orbit&&blocksOrbit(v))continue;
   const behind=!eye.inside&&!eye.orbit&&(delta< -6||!hero&&delta< -4.4&&abs(v.x-c.x)<1.94);
   if(behind&&!mirrorBox)continue;
   car.frame.visible=true;
   if(hero&&riding()){this.rig??=new ScooterRig(this);this.rig.show(v,display,view===1&&!display);car.frame.visible=false;continue}
   car.setModel(hero?playerStyle():garagePicks[v.id][0],hero?playerPaint():garagePicks[v.id][1],hero?0:abs(delta)<19?1:2,v);
   if(!hero){const layer=behind?2:0;if(car.layer!==layer||car.prevKey!==car.key){car.frame.traverse(m=>{if(m.isMesh)m.layers.set(layer)});car.layer=layer;car.prevKey=car.key}}
   car.update(v,display)
  }
  let active=0;this.packed.begin();
  if(r.flow)for(const v of viewTraffic(r)){
   const street=inParkShot(r),dz=v.s-(street?eye.position[2]:c.ground.z);
   if(street&&hypot(v.ground.x-eye.position[0],dz)<3.7)continue;
   if(!r.city&&(dz< (eye.orbit?-250:mirrorBox?-132:eye.inside?-92:-12)||dz>304))continue;
   const x=v.ground.x-(street?eye.position[0]:c.ground.x),dist=x*eye.b+dz*eye.a;
   const behind=r.city?dist< -eye.arm-2.4||blocksOrbit(v):eye.orbit?dist< -eye.arm-3||blocksOrbit(v):eye.inside?dist< -3.3:dz< -9.4||dz< -3.17&&abs(x)<2.23||dist< -8.1;
   const inRear=mirrorBox&&(r.city?x*sin(r.mount)+dz*cos(r.mount)<1&&hypot(x,dz)<135:dz<1&&abs(x)<abs(dz)*1.36+5);
   if(!inRear&&(behind||abs(x*eye.a-dz*eye.b)>max(0,dist)*W/(eye.f*1.78)+10))continue;
   if((r.city?hypot(x,dz):abs(dz))>(behind?36:this.compact?72:96)){this.packed.add(v);continue}
   const auto=this.publicFleet[active]??=new GrandTourer(this,false);active++;
   auto.frame.visible=true;auto.frame.layers.set(0);
   auto.setModel(v.style??10+v.type,v.paint,abs(dist)<(behind?18:35)?1:2,v);auto.update(v);
   const layer=behind?2:dist<48?0:1;
   if(auto.layer!==layer||auto.prevKey!==auto.key){
    auto.frame.traverse(m=>{if(m.isMesh)m.layers.set(layer)});
    auto.layer=layer;auto.prevKey=auto.key
   }
  }
  this.packed.finish();policeStage(this,r);
  if(this.dents)for(const [model,entry] of this.dents)if(this.tick-entry.tick>3){
   for(const part of entry.parts)part.g.dispose();
   this.dents.delete(model)
  }
  for(let i=active;i<this.publicFleet.length;i++)this.publicFleet[i].frame.visible=false;
  this.illuminate(c,display);lightCity(this,r,display);illuminateRoad(this,r,display);
  this.effects.group.visible=!display;
  if(!display)this.effects.update(r);
  this.reflect(c,display);
  if(!display)gpuMirror(this,r,t);else this.layer.final.uniforms.glassRect.value.set(0,0,0,0);
  this.sky.position.copy(cam.position);
  gpu.shadowMap.needsUpdate=true;
  const plane=this.edgePlane;
  gpu.localClippingEnabled=!r.city;
  this.materials.grass.color.setHex(r.city?0xbcc886:0x939c67);if(!r.city||display){hideCurbCars(this);hidePeople(this);if(this.beacon)this.beacon.visible=false}
  const sight=leafSight.value??=new THREE.Vector4();
  if(r.city&&!display&&!r.vista&&!eye.inside){
   const v=this.sightAt??=new THREE.Vector3(),g=c.ground;cam.updateMatrixWorld();
   v.set(g.x,g.y+1,-g.z).applyMatrix4(cam.matrixWorldInverse);sight.set(v.x,v.y,v.z,1)
  }else sight.w=0;
  if(eye.clearNear){
   plane.normal.set(eye.b,0,-eye.a);
   plane.constant=-plane.normal.dot(cam.position)-eye.clearNear
  }
  filmLight(this,r,display);this.layer.draw(this.scene,cam,display?0:r.city?16+(c.v-6)*(r.scooter?1.7:1.1):c.v,view);
  plane.constant=1e5
 }
}

