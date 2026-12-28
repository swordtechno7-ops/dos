
"use strict";
// Convert the shared bodywork, wheel hubs and uprights into indexed PBR parts.
// Local forward is -Z in Three, +Z in the road model.
function machineGeometry(style,detail,shell){
 const T=THREE,model=shell||(detail===0?buildCar(style,detail,true):modelFor(style,detail)),v=model.vertices,ids=model.indices,parts=new Map();
 const map=[0,1,2,3,4,5,6,7,8,0,10,11,12,13,14,15];
 for(let i=0;i<ids.length;i+=3){
  const j=ids[i]*11,mode=v[j+10],corner=(v[j+2]>2?2:0)+(v[j]>0?1:0);
  const unit=mode?1+corner*2+(mode===2?1:0):0;
  const mat=map[v[j+9]]??0;
  const m=style>=10&&detail>0?([1,2,5,6,10].includes(mat)||detail===1&&(mat===3||mat>=13)?mat:0):detail===2&&!([1,2,5,6].includes(mat))?0:mat;
  const key=unit*20+m;
  if(!parts.has(key))parts.set(key,{m,unit,verts:[],norm:[],colors:[],uv:[],idx:[],seen:new Map()});
  const part=parts.get(key);
  for(let k=i;k<i+3;k++){
   const ix=ids[k],n=ix*11;
   if(part.seen.has(ix)){part.idx.push(part.seen.get(ix));continue}
   const a=part.verts.length/3;part.seen.set(ix,a);part.idx.push(a);
   const x=v[n],y=v[n+1],z=v[n+2];
   if(mode)part.verts.push(x-Math.sign(x)*TRACK*.5,y-RADIUS,(z>2?FRONT:REAR)-z);
   else part.verts.push(x,y-.345,CG-z);
   // The two halves of a curved body panel share a tangent at the centre line.
   const nx=m===1&&abs(x)<.00001&&abs(v[n+3])<.33?0:v[n+3];
   part.norm.push(nx,v[n+4],-v[n+5]);
   for(let d=6;d<9;d++)part.colors.push(m===1?pow(v[n+d],1.6):pow(v[n+d],1.91));
   if(m===15)part.uv.push((x<0?.821:.179)-(x-Math.sign(x)*1.042)*1.23,.46+(y-.889)*8.9);
   else part.uv.push(m===12?x/.47+.5:(x+z)*6.4,m===12?(y-.377)/.116:y*7)
  }
 }
 const output=[];
 for(const {m,unit,verts,norm,colors,uv,idx} of parts.values()){
  // Patches are mirrored left and right. Match winding to the smooth normals
  // so the two-sided PBR shader lights both halves identically.
  for(let i=0;i<idx.length;i+=3){
   const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
   const x=verts[b]-verts[a],y=verts[b+1]-verts[a+1],z=verts[b+2]-verts[a+2];
   const u=verts[c]-verts[a],q=verts[c+1]-verts[a+1],w=verts[c+2]-verts[a+2];
   const dot=(y*w-z*q)*norm[a]+(z*u-x*w)*norm[a+1]+(x*q-y*u)*norm[a+2];
   if(dot<0){const t=idx[i+2];idx[i+2]=idx[i+1];idx[i+1]=t}
  }
  const g=new T.BufferGeometry();
  for(const [name,array,size] of [['position',verts,3],['normal',norm,3],['color',colors,3],['uv',uv,2]])
   g.setAttribute(name,new T.Float32BufferAttribute(array,size));
  g.setIndex(idx);g.computeBoundingSphere();output.push({m,unit,g})
 }
 return output
}
function vehicleFinish(stage,hero){
 const T=THREE;
 const basic={side:T.DoubleSide,vertexColors:true,shadowSide:T.DoubleSide};
 const coat=o=>new T.MeshPhysicalMaterial({...basic,...o});
 const metal=(metalness,roughness,o={})=>new T.MeshStandardMaterial({...basic,metalness,roughness,...o});
 const paint=coat({metalness:.51,roughness:.227,clearcoat:1,clearcoatRoughness:.079,reflectivity:.78,envMapIntensity:1.16});
 const glass=coat({color:0x92c0dd,metalness:.15,roughness:.07,clearcoat:.92,clearcoatRoughness:.043,ior:1.51,envMapIntensity:1.17,specularIntensity:1.4});
 if(!hero){
  // Use the valley panorama for the traffic windows. Sampling the live
  // paint probe on these cars would read from it while writing a cube face.
  glass.customProgramCacheKey=()=>'trafficWindows';
  glass.onBeforeCompile=program=>{
   program.uniforms.valleyMap={value:stage.pano};
   program.fragmentShader='uniform sampler2D valleyMap;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 nGlass=inverseTransformDirection(normal,viewMatrix);
    vec3 vGlass=normalize(inverseTransformDirection(vViewPosition,viewMatrix));
    vec3 dirGlass=reflect(-vGlass,nGlass);
    float grazing=pow(1.-clamp(dot(vGlass,nGlass),0.,1.),3.);
    vec2 uvGlass=vec2(atan(dirGlass.x,-dirGlass.z)*.31831+.407,dirGlass.y*.84+.48);
    vec3 mountains=texture2D(valleyMap,uvGlass).rgb;
    float horizon=smoothstep(-.085,.038,dirGlass.y);
    vec3 tint=mix(vec3(.039,.046,.059),mountains*vec3(.57,.71,.86),horizon);
    outgoingLight=outgoingLight*.78+tint*(.132+grazing*.37);
    #include <opaque_fragment>`)
  }
 }
 if(hero){
  glass.transparent=true;glass.opacity=.54;
  glass.forceSinglePass=true;glass.envMapIntensity=.88;
  // The local road, cars, foliage and moving highlights supplement the
  // filtered distant sky. Only the player's glass and enamel use this probe.
  for(const material of [paint,glass]){
   const pane=material===glass;
   material.customProgramCacheKey=()=>pane?'alpineGlass':'alpinePaint';
   material.onBeforeCompile=program=>{
    program.uniforms.liveView={value:stage.probeTarget.texture};
    program.fragmentShader='uniform samplerCube liveView;\n'+program.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 liveNormal = inverseTransformDirection(normal, viewMatrix);
     vec3 look = normalize(inverseTransformDirection(vViewPosition, viewMatrix));
     vec3 reflection = reflect(-look, liveNormal);
     vec3 liveColor = textureCube(liveView,reflection).rgb;
     float f0 = 1.0-clamp(dot(look,liveNormal),0.,1.);
     float fres = f0*f0*f0;
     outgoingLight = mix(outgoingLight, liveColor, ${pane?'0.23 + 0.55*fres':'0.038 + 0.26*fres'});
     ${pane?'diffuseColor.a = min(.99, diffuseColor.a + .46*fres);':''}
     #include <opaque_fragment>`)
   }
  }
 }
 const lamp=(color,intensity)=>metal(.17,.21,{emissive:color,emissiveIntensity:intensity});
 return [metal(.15,.61),paint,glass,metal(.81,.255,{envMapIntensity:1.45}),coat({metalness:.25,roughness:.19,clearcoat:.76}),
  lamp(0xff0a02,3.75),lamp(0xffefd7,5.8),metal(.41,.58,{map:stage.maps.honey}),metal(.026,.69),metal(.1,.6),lamp(0xfe1807,0),
  coat({metalness:.44,roughness:.34,clearcoat:.36,clearcoatRoughness:.3,map:stage.maps.weave}),
  metal(.18,.45,{map:stage.maps.plate,vertexColors:false}),lamp(0xff6900,0),lamp(0xff6900,0),
    new T.MeshBasicMaterial({color:0xc0d1dd,map:stage.layer.rear.texture,side:T.DoubleSide})]
}
class GrandTourer{
 constructor(stage,hero){
  const T=THREE;
  this.stage=stage;this.hero=hero;this.finish=vehicleFinish(stage,hero);
  this.frame=new T.Group();this.body=new T.Group();
  this.frame.add(this.body);this.units=[this.body];
  this.hubs=[];
  for(let j=0;j<4;j++){
   const turn=new T.Group(),roll=new T.Group();
   turn.add(roll);this.frame.add(turn);this.hubs.push({turn,roll});this.units.push(turn,roll)
  }
  const shadow=new T.Mesh(new T.PlaneGeometry(2.94,5.94),new T.MeshBasicMaterial({
   map:stage.maps.shade,transparent:true,opacity:.89,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,color:0x777788}));
  shadow.rotation.x=-PI*.5;shadow.position.set(0,.018,-.135);this.frame.add(shadow);
  // Soft contact patches remain attached to each wheel during suspension travel.
  if(hero){
   this.pilot=new SeatedDriver(this.body);
   const patch=new T.PlaneGeometry(.68,1.21);
   const shade=new T.MeshBasicMaterial({map:stage.maps.shade,color:0x151618,transparent:true,opacity:.87,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
   for(const hub of this.hubs){
    hub.patch=new T.Mesh(patch,shade);hub.patch.rotation.x=-PI*.5;
    this.frame.add(hub.patch)
   }
  }
  stage.scene.add(this.frame);
 }
 setModel(style,color,detail,driver){
  if(this.color!==color||this.civil!==(style>=10)||this.style!==style){
   const was=this.civil;this.style=style;this.patrol=style===18||style===19;
   this.civil=style>=10;this.finish[1].color.set(this.patrol?'#f2f4f6':this.civil&&!this.hero?civilPaint[color]:finishes[color][1]);this.color=color;
   for(let i=0;i<2;i++)this.finish[13+i].emissive.setHex(this.patrol?[0xff0d0d,0x1746ff][i]:0xff6900);
   if(this.hero){
    const [paint,glass]=[this.finish[1],this.finish[2]];
    this.stock??=[paint,glass].map(m=>({color:m.color.clone(),metalness:m.metalness,roughness:m.roughness,clearcoat:m.clearcoat,opacity:m.opacity,envMapIntensity:m.envMapIntensity}));
    if(!this.civil&&was){const [a,b]=this.stock,keep=paint.color.clone();Object.assign(paint,{metalness:a.metalness,roughness:a.roughness});glass.color.copy(b.color);glass.roughness=b.roughness;glass.opacity=b.opacity;glass.envMapIntensity=b.envMapIntensity;paint.color.copy(keep)}
    if(this.civil)glass.opacity=.93;
    paint.roughness=color===8?.72:this.civil?.29:this.stock[0].roughness;paint.clearcoat=color===8?.05:1
   }
   if(this.civil){
    this.finish[1].metalness=.385;if(!this.hero){this.finish[1].roughness=.29;this.finish[1].clearcoat=.87}
    this.finish[1].clearcoatRoughness=.118;
    this.finish[2].color.set(0x95acc3);this.finish[2].roughness=.152;this.finish[2].envMapIntensity=.61;
    this.finish[6].emissiveIntensity=1.53
   }
  }
  if(detail<3&&realCar(style)){dressRealCar(this,style,detail,driver,color);return}
  this.look=null;for(let i=this.body.children.length-1;i>=0;i--)if(this.body.children[i].userData.extra)this.body.remove(this.body.children[i]);
  const key=style*10+detail;
  const damaged=driver?.damage?shellFor(driver,style,detail,detail===0):null;
  let parts;
  if(damaged){
   const pool=this.stage.dents??=new Map();
   let entry=pool.get(damaged);
   if(!entry){entry={parts:machineGeometry(style,detail,damaged)};pool.set(damaged,entry)}
   entry.tick=this.stage.tick;parts=entry.parts
  }else{
   if(!this.stage.models.has(key))this.stage.models.set(key,machineGeometry(style,detail));
   parts=this.stage.models.get(key)
  }
  if(this.key===key&&this.parts===parts)return;
  this.key=key;this.parts=parts;this.prevKey=-1;this.mirrorPart=null;
  for(const unit of this.units)for(let i=unit.children.length-1;i>=0;i--){
   const m=unit.children[i];if(m.isMesh)unit.remove(m)
  }
  for(const {g,m,unit} of parts){
   const mesh=new THREE.Mesh(g,this.finish[m]);
   if(m===15)this.mirrorPart=mesh;
   mesh.castShadow=detail!==2;mesh.receiveShadow=detail!==2;
   this.units[unit].add(mesh)
  }
  if(this.patrol&&detail<2){
   const {ka,en,plane}=policeDecals(this.stage),W=style===19?.995:.952,y=style===19?.8:.7;
   for(const s of [-1,1]){
    const m=new THREE.Mesh(plane,ka);m.scale.set(1.5,.28,1);m.rotation.y=s*PI/2;m.position.set(s*(W+.016),y-.345,CG-2.45);this.body.add(m)
   }
   const h=new THREE.Mesh(plane,en);h.scale.set(1.2,.225,1);h.rotation.set(-PI/2+.06,0,PI);h.position.set(0,(style===19?1.075:.955)-.345+.012,CG-3.98);h.rotation.set(-PI/2,0,0);this.body.add(h)
  }
 }
 update(c,display=false){
  const T=THREE,V=T.Vector3;
  const p=display?showroomPlane:c.ground||road(c.s),a=p.a+c.angle;
  const tilt=display?0:c.ground?p.grade:(p.grade+c.x*(road(c.s+.5).bank-road(c.s-.5).bank))/(1-p.k*c.x);
  const up=new V(-p.r*p.bank-p.f*tilt,1,-p.f*p.bank+p.r*tilt).normalize();
  const forward=new V(sin(a),tilt*cos(c.angle)+p.bank*sin(c.angle),-cos(a)).normalize();
  const right=new V().crossVectors(forward,up).normalize();
  const origin=point(p,c.x,.004);
  this.frame.position.set(origin[0],origin[1],-origin[2]);
  this.frame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,forward.clone().negate()));
  let heave=0;
  for(let j=0;j<4;j++){
   const w=c.wheels[j],hub=this.hubs[j];
   const ds=(w.z*cos(c.angle)-w.x*sin(c.angle))/(1-p.k*c.x);
   const lane=c.x+w.z*sin(c.angle)+w.x*cos(c.angle)-.5*p.k*ds*ds;
   const q=c.ground?null:road(c.s+ds);
   const ground=c.ground?(p.city?vakeY:valleyY)(p.x+w.x*right.x+w.z*forward.x,p.z-w.x*right.z-w.z*forward.z):q.y+q.bank*lane;
   const height=display?0:clamp(ground-(origin[1]-.004+w.x*right.y+w.z*forward.y),-.038,.038);
   heave+=height;
   const real=this.look&&realCar(this.style);
   if(real){hub.turn.position.set(Math.sign(w.x)*(real.W-.118),real.r+height,CG-real.hubs[j>1?1:0]);hub.turn.scale.setScalar(real.r/RADIUS)}
   else{hub.turn.position.set(w.x*(this.style===17?.845:this.style===16?.955:1),RADIUS+height,-w.z);hub.turn.scale.setScalar(1)}
   if(hub.patch){
    hub.patch.position.set(real?hub.turn.position.x:w.x,.027+height,real?hub.turn.position.z:-w.z);
    hub.patch.rotation.set(-PI*.5,-w.steer,0,'YXZ')
   }
   hub.turn.rotation.y=-w.steer;hub.roll.rotation.x=-w.spin
  }
  this.body.position.y=.345+c.heave+heave*.25;
  this.body.rotation.set(c.pitch,0,c.roll,'XYZ');
  if(this.hero&&this.key%10===0){
   this.pilot.pose(c,display||this.civil,this.key);
   const mirror=display||!mirrorBox?this.finish[3]:this.finish[15];
   if(this.mirrorPart)this.mirrorPart.material=mirror
  }
  const lights=max(c.brake,c.hand||0);
  this.finish[5].emissiveIntensity=(this.civil?.465:2.05)+5.6*lights;
  this.finish[10].emissiveIntensity=5.2*lights;
  if(this.look){const dark=typeof mood==='undefined'?0:mood.night||0;this.look.brake.value=.35+1.1*dark+7*lights;this.look.night.value=.35+4*dark}
  if(c.police){
   const t=(performance.now()*.0026+(c.siren||0))%1;
   for(let i=0;i<2;i++){const q=(t+i*.5)%1;this.finish[13+i].emissiveIntensity=!c.leaving&&(q<.12||q>.2&&q<.32)?26:.4}
  }else if(c.traffic)for(let i=0;i<2;i++)this.finish[13+i].emissiveIntensity=c.blink&&(c.signal===i*2-1||c.hazard>0)?11.7:0
 }
}

// One draw per silhouette beyond 75 metres, including vehicles in the rear view.
// Only the body panels are tinted. Glass, lamps, tires and plates keep their finish.
class DistantTraffic{
 constructor(scene){
  const T=THREE;
  this.material=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.47,metalness:.19,vertexColors:true});
  this.material.onBeforeCompile=shader=>{
   shader.vertexShader='attribute float enamel;\n'+shader.vertexShader.replace('#include <color_vertex>',
    '#include <color_vertex>\n vColor.xyz=mix(color.xyz, instanceColor.xyz, enamel);')
  };
  this.temp=new T.Object3D();
  this.color=civilPaint.map(v=>new T.Color(v));
  this.all=Array.from({length:6},(_,i)=>{
   const {vertices,indices}=modelFor(10+i,3);
   const point=[],rgb=[],paint=[];
   for(let j=0;j<vertices.length;j+=11){
    point.push(vertices[j],vertices[j+1],CG-vertices[j+2]);
    const m=vertices[j+9];paint.push(m===1?1:0);
    const gain=m===6?2.5:m===5?2.1:1;
    for(let k=6;k<9;k++)rgb.push(pow(vertices[j+k],1.93)*gain)
   }
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(point,3));
   g.setAttribute('enamel',new T.Float32BufferAttribute(paint,1));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   g.setIndex(new T.BufferAttribute(indices,1));g.computeVertexNormals();
   const obj=new T.InstancedMesh(g,this.material,72);
   obj.instanceMatrix.setUsage(T.DynamicDrawUsage);obj.frustumCulled=false;
   obj.setColorAt(0,this.color[0]);obj.layers.set(1);obj.count=0;scene.add(obj);return obj
  })
 }
 begin(){for(const obj of this.all)obj.count=0}
 add(c){
  const m=this.temp,obj=this.all[c.type],p=c.ground;
  m.rotation.set(p.grade,-c.angle,0,'XYZ');m.position.set(p.x,p.y,-c.s);m.updateMatrix();
  obj.setMatrixAt(obj.count,m.matrix);obj.setColorAt(obj.count++,this.color[c.paint])
 }
 finish(){
  for(const obj of this.all){
   obj.visible=!!obj.count;
   if(obj.count){obj.instanceMatrix.needsUpdate=true;obj.instanceColor.needsUpdate=true}
  }
 }
}

// Seat, visor and arms use car coordinates. The two arm segments are
// solved from the shoulder and the same rim angle as the two cockpit grips.
class SeatedDriver{
 constructor(parent){
  const T=THREE;
  this.root=new T.Group();parent.add(this.root);
  const cloth=new T.MeshStandardMaterial({color:0x222831,roughness:.85});
  const glove=new T.MeshStandardMaterial({color:0x2b3036,roughness:.66});
  const accent=new T.MeshStandardMaterial({color:0xf6560e,roughness:.54});
  const shell=new T.MeshStandardMaterial({color:0xc4c5c6,metalness:.25,roughness:.26});
  const shield=new T.MeshPhysicalMaterial({color:0x101722,metalness:.47,roughness:.115,clearcoat:.94});
  const unit=new T.SphereGeometry(1,16,10),seg=new T.CylinderGeometry(.83,1,1,9),up=new T.Vector3(0,1,0);
  const mesh=(shape,mat,x=0,y=0,z=0)=>{
   const item=new T.Mesh(shape,mat);
   item.position.set(x,y-.345,CG-z);item.receiveShadow=true;
   this.root.add(item);return item
  };
  const limb=(mat,r)=>{
   const item=mesh(seg,mat),axis=new T.Vector3();
   return (a,b)=>{
    axis.subVectors(b,a);item.position.copy(a).lerp(b,.5);
    item.scale.set(r,axis.length()+.03,r);
    item.quaternion.setFromUnitVectors(up,axis.normalize())
   }
  };
  const oval=(mat,x,y,z,w,h,d)=>{
   const item=mesh(unit,mat,x,y,z);item.scale.set(w,h,d);return item
  };
  oval(cloth,-.386,.799,2.183,.216,.239,.114);
  this.helmet=new T.Group();
  for(const piece of [
   oval(shell,-.383,1.045,2.213,.133,.149,.149),
   oval(shield,-.383,1.066,2.241,.139,.071,.149),
   oval(accent,-.383,1.014,2.217,.136,.022,.157),
   oval(cloth,-.383,.947,2.232,.12,.041,.129)
  ])this.helmet.add(piece);
  this.root.add(this.helmet);
  this.arms=[-1,1].map(side=>{
   const shoulder=new T.Vector3(-.386+.172*side,.546,-.057);
   const elbow=new T.Vector3(),wrist=new T.Vector3();
   const upper=limb(cloth,.067),lower=limb(cloth,.054);
   const fist=oval(glove,0,0,0,.047,.058,.052);
   const cuff=oval(accent,0,0,0,.052,.015,.043);
   return angle=>{
    const a=angle+(side<0?PI+.465:-.465);
    wrist.set(-.382+.163*cos(a),.439-.154*sin(a),-.463+.042*sin(a));
    elbow.set(-.386+side*.203+cos(a)*.041,.324-.053*sin(a),-.209-.029*sin(a));
    upper(shoulder,elbow);lower(elbow,wrist);
    fist.position.copy(wrist);fist.rotation.z=-a;
    cuff.position.copy(wrist).lerp(elbow,.19);
    cuff.quaternion.setFromUnitVectors(up,wrist.sub(elbow).normalize())
   }
  })
 }
 pose(c,display,key){
  this.root.visible=!display;
  if(display)return;
  this.helmet.position.y=key===20?-.055:key===10?.006:-.012;
  this.helmet.position.x=clamp(-c.roll*.22,-.027,.027);
  for(const arm of this.arms)arm(c.rimAngle??clamp(c.rack*3.2,-1.3,1.3))
 }
}

