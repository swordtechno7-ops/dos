
"use strict";
// Time of day, sky, night lights, film grade, director camera and opening shot.
const moods=[
 {name:'Day',sun:[.52,.96,.49],tint:0xffefd2,power:4.75,sky:0xf2f6ff,ground:0xb3b5bd,fill:1.3,fog:0x9fc1e6,mist:.00088,exposure:1,glow:1,signs:1,night:0,cabin:1,
  zenith:[.045,.17,.55],horizon:[.47,.7,.98],land:[1,1,1],haze:[.36,.54,.78],halo:[1.6,1.3,.85],cloud:[1.22,1.22,1.22],shade:[.62,.71,.86],cover:.43,grade:[1.03,1,.97],env:null},
 {name:'Golden hour',sun:[-.86,.27,.15],tint:0xffa858,power:6.1,sky:0xffdcc0,ground:0x8c90bc,fill:1.02,fog:0xdca982,mist:.0017,exposure:1.07,glow:.8,signs:1.35,night:.34,cabin:.92,
  zenith:[.09,.17,.4],horizon:[1.02,.55,.27],land:[1.12,.76,.5],haze:[.74,.45,.32],halo:[2.4,1.05,.32],cloud:[1.5,.78,.45],shade:[.4,.31,.42],cover:.44,grade:[1.06,.99,.92],env:['#38577f','#e79a5c','#4c3b35','#1f1e24']},
 {name:'Night',sun:[.38,.68,-.6],tint:0x9dbcff,power:.95,sky:0x7088bd,ground:0x4a4a62,fill:.95,fog:0x131d31,mist:.0019,exposure:1.32,glow:.2,signs:3,night:1,cabin:.4,
  zenith:[.004,.009,.027],horizon:[.045,.062,.11],land:[.06,.085,.13],haze:[.03,.043,.08],halo:[.14,.19,.3],cloud:[.06,.075,.12],shade:[.012,.018,.035],cover:.4,grade:[.96,.99,1.07],env:['#070c18','#2a2f42','#191b22','#0c0d11']},
 {name:'Garage',sun:[-.62,.62,.5],tint:0xffd2a0,power:4.3,sky:0xffe8d6,ground:0x9c9aae,fill:1.45,fog:0xdca982,mist:.0011,exposure:1.16,glow:1,signs:1,night:0,cabin:1,
  zenith:[.09,.17,.4],horizon:[1.02,.55,.27],land:[1.0,.8,.62],haze:[.74,.47,.36],halo:[1.6,.8,.3],cloud:[1.5,.8,.5],shade:[.42,.33,.44],cover:.46,grade:[1.05,1,.94],env:['#5a7ca6','#f0a868','#6b5247','#2f2c31']}
];
function moodOf(r,display){return r.city||display&&settings.city?moods[display?3:settings.daytime]||moods[0]:null}
function dayLevel(r){return r.city?moods[settings.daytime]?.cabin??1:1}

// ---- sky
function skyLights(stage){
 const T=THREE,v=(...a)=>({value:new T.Vector3(...a)});
 stage.skyMood={ridge:{value:null},zenith:v(),horizon:v(),land:v(),hazeTint:v(),halo:v(),cloudLit:v(),cloudShade:v(),night:{value:0},cover:{value:.5},drift:{value:0}};
 return stage.skyMood
}
const skyMath=`
 uniform sampler2D ridge;uniform vec3 zenith,horizon,land,hazeTint,halo,cloudLit,cloudShade;uniform float night,cover,drift;
 float hash2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
 float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);}
 float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vnoise(p);p=mat2(1.62,1.18,-1.18,1.62)*p;a*=.5;}return s;}
 vec3 citySky(vec3 d,vec3 sun){
  float e=max(d.y,0.),toward=max(0.,dot(d,sun)),flatSun=max(0.,dot(normalize(d.xz+1e-5),normalize(sun.xz)));
  vec3 c=mix(horizon,zenith,pow(clamp(e*1.25,0.,1.),.48));
  c=mix(c,halo*.62,pow(flatSun,3.)*exp(-e*6.5)*.5*step(.001,1.-night));
  vec2 q=d.xz/(e+.13)*.8+vec2(drift,drift*.4);
  float body=fbm(q),dens=smoothstep(1.-cover,1.-cover+.27,body+.07*fbm(q*3.1))*smoothstep(.015,.16,e);
  float lit=clamp(.5+2.2*(body-fbm(q+sun.xz*.16)),0.,1.);
  if(night>.6){
   vec2 s=vec2(atan(d.x,d.z)*96.,d.y*150.),id=floor(s);float k=hash2(id);
   vec2 o=fract(s)-.5-.6*(vec2(hash2(id+7.),hash2(id+13.))-.5);
   c+=vec3(.75,.85,1.)*step(.955,k)*smoothstep(.16,.0,length(o))*(.15+1.1*fract(k*91.))*smoothstep(.05,.3,e)*(1.-dens);
  }
  c=mix(c,mix(cloudShade,cloudLit,lit)*(1.+.9*pow(toward,6.)),dens*.8);
  c+=halo*(pow(toward,9.)*.16+pow(toward,120.)*.5+pow(toward,900.)*2.);
  c+=halo*mix(9.,14.,night)*smoothstep(.99984,.99992,dot(d,sun))*(1.-dens*.7);
  float theta=atan(d.x,d.z)*.159154943,el=asin(clamp(d.y,-1.,1.));
  vec4 r=textureLod(ridge,vec2(.5-theta,clamp(.5+el*.93,.001,.999)),.25);
  float on=smoothstep(.2,.7,r.r),built=smoothstep(.6,.7,r.r)*(1.-smoothstep(.8,.9,r.r));
  float lampSpot=smoothstep(.93,.99,r.b)*on;
  vec3 hill=mix(vec3(.05,.115,.028)*(.35+1.7*r.g),vec3(.5,.45,.39)*(.25+.95*r.g),built)*land;
  hill=mix(hill,mix(hazeTint,c,.35),clamp(min(r.b,.86)*.92+.05,0.,.94));
  hill+=mix(vec3(0.),vec3(1.5,.92,.4),lampSpot)*smoothstep(.1,.9,night);
  return mix(c,hill,on);
 }`;
function setMood(stage,r,display){
 const T=THREE,m=moodOf(r,display),key=m?moods.indexOf(m):-1;
 if(stage.moodKey===key)return;
 stage.moodKey=key;stage.night=m?m.night:0;
 const q=stage.skyMood;
 if(m){
  if(!q.ridge.value){const t=q.ridge.value=new T.CanvasTexture(art.tbilisiRidge);t.wrapS=T.RepeatWrapping;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter}
  q.zenith.value.set(...m.zenith);q.horizon.value.set(...m.horizon);q.land.value.set(...m.land);q.hazeTint.value.set(...m.haze);q.halo.value.set(...m.halo);
  q.cloudLit.value.set(...m.cloud);q.cloudShade.value.set(...m.shade);q.night.value=m.night;q.cover.value=m.cover
 }
 stage.sunDir.set(...(m?m.sun:[-.511,.268,-.824])).normalize();
 const right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),stage.sunDir).normalize();
 stage.lightPlane=[right,new T.Vector3().crossVectors(stage.sunDir,right)];
 stage.sun.color.setHex(m?m.tint:0xffd4a1);stage.sun.intensity=m?m.power:5.01;
 stage.dome.color.setHex(m?m.sky:0xfff6ee);stage.dome.groundColor.setHex(m?m.ground:0xb5bed3);stage.dome.intensity=m?m.fill:1.37;
 // Reflections follow the sky.
 stage.domes??=[stage.scene.environment];
 if(m?.env){
  if(!stage.domes[key]){
   const c=canvasOf(512,256),x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,256);
   [[0,0],[.485,1],[.53,2],[1,3]].forEach(([a,i])=>g.addColorStop(a,m.env[i]));x.fillStyle=g;x.fillRect(0,0,512,256);
   if(key===2){const rand=rng(9);x.fillStyle='#ffd591';for(let i=0;i<90;i++)x.fillRect(rand(0,512),rand(108,128),rand(1,4),rand(1,3))}
   const t=stage.domes[key]=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping
  }
  stage.scene.environment=stage.domes[key]
 }else stage.scene.environment=stage.domes[0];
 // Painted ambient light on facades and leaves fades after dark. Signs do not.
 const glow=m?m.glow:1,signs=m?m.signs:1;
 for(const [name,mat] of Object.entries(stage.materials)){
  if(!mat.emissive)continue;
  mat.userData.shine??=mat.emissiveIntensity;
  const lit=/^(lamp|amber|citySignal|avGlow|avSign|avDisplay|avRetail|avVenues|avLetter|avShops|avStops|avPlaces|avWindow|avFuel|avMarket)$/.test(name);
  mat.emissiveIntensity=mat.userData.shine*(lit?signs:glow)
 }
 stage.cityNight.value=stage.night;
 if(stage.materials.lampPool)stage.materials.lampPool.opacity=.62*smooth(.2,1,stage.night);
 const on=!!m&&!display&&stage.night>.2;
 for(const l of stage.streetLights)l.visible=on;
 stage.face=-1
}
// Lit rooms. One flat in three or so, different on each building.
function lightWindows(stage,materials){
 const T=THREE;stage.cityNight={value:0};
 const patch=(mat,cells,box,share)=>{
  const before=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>'rooms'+cells.join()+box.join()+share;
  mat.onBeforeCompile=(s,g)=>{
   before?.call(mat,s,g);s.uniforms.cityNight=stage.cityNight;
   s.fragmentShader='uniform float cityNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(cityNight>.05){
     vec2 grid=vMapUv*vec2(${cells.map(v=>v.toFixed(2)).join()}),room=floor(grid),in1=fract(grid);
     vec3 seed=vec3(room,floor(vColor.r*71.+.3));
     float k=fract(sin(dot(seed,vec3(12.9898,78.233,37.719)))*43758.5453),k2=fract(k*57.31);
     vec2 edge=smoothstep(vec2(${box[0]},${box[1]}),vec2(${box[0]+.05},${box[1]+.05}),in1)*(1.-smoothstep(vec2(${box[2]-.05},${box[3]-.05}),vec2(${box[2]},${box[3]}),in1));
     float lum=dot(texture2D(map,vMapUv).rgb,vec3(.33));
     vec3 bulb=k2<.68?vec3(1.,.63,.27):k2<.9?vec3(1.,.83,.57):vec3(.55,.74,1.);
     outgoingLight+=bulb*edge.x*edge.y*step(k,${share}*smoothstep(.05,.9,cityNight)+.08)*(.25+1.6*lum)*(.45+.9*fract(k2*13.))*smoothstep(.05,.7,cityNight)*1.25;
    }
    #include <opaque_fragment>`)
  }
 };
 for(let i=0;i<10;i++)patch(materials['cityWall'+i],[4,4],[1,7].includes(i)?[.1,.2,.92,.82]:[.26,.2,.76,.76],i===3?.5:.36);
 for(let i=0;i<3;i++)patch(materials['avGlass'+i],[12,3],[.04,.06,.96,.94],.4);
 for(let i=0;i<4;i++)patch(materials['avCurtain'+i],[12,4],[.04,.06,.96,.94],.36);
 if(materials.avHouse)patch(materials.avHouse,[4,2],[.1,.1,.9,.88],.4);
 if(materials.avFlats)patch(materials.avFlats,[4,4],[.24,.2,.78,.78],.36)
}
const cityLampSpots=new Map();
function lampPool(b,x,z,h,lite,R=8.6){
 cityLampSpots.set(Math.round(x)+'/'+Math.round(z),[x,vakeY(x,z)+h,z]);
 if(lite)return;
 const n=4,at=i=>i/n*2-1;
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const P=(u,v)=>{const X=x+u*R,Z=z+v*R;return [X,vakeY(X,Z)+.155,Z]};
  b.quad('lampPool',P(at(i),at(j)),P(at(i+1),at(j)),P(at(i+1),at(j+1)),P(at(i),at(j+1)),i/n,j/n,(i+1)/n,(j+1)/n)
 }
}
function cinemaMaterials(stage){
 const T=THREE,c=canvasOf(128,128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
 for(const [a,v] of [[0,.95],[.25,.62],[.55,.23],[.82,.05],[1,0]])g.addColorStop(a,'rgba(255,196,118,'+v+')');x.fillStyle=g;x.fillRect(0,0,128,128);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 stage.materials.lampPool=new T.MeshBasicMaterial({map:t,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
 stage.streetLights=[0,1,2].map(()=>{const l=new T.PointLight(0xffc987,0,30,1.5);l.visible=false;stage.scene.add(l);return l});
 lightWindows(stage,stage.materials)
}
function lightCity(stage,r,display){
 const night=stage.night||0,c=r.you;
 if(stage.materials.lampPool)stage.materials.lampPool.visible=night>.2;
 stage.skyMood.drift.value=(r.clock||0)*.0016;
 if(display||!r.city||night<.2)return;
 const p=c.ground,near=[];
 for(const q of cityLampSpots.values()){const d=(q[0]-p.x)**2+(q[2]-p.z)**2;if(d<3600)near.push([d,q])}
 near.sort((a,b)=>a[0]-b[0]);
 stage.streetLights.forEach((l,i)=>{const q=near[i];l.intensity=q?165*night*smooth(60,38,Math.sqrt(q[0])):0;if(q)l.position.set(q[1][0],q[1][1]-.5,-q[1][2])});
 // Headlight of the player's car or scooter.
 const front=r.scooter?.5:2.35,h=r.scooter?1:.62,a=sin(c.angle),b=cos(c.angle),on=c.fall?0:1;
 stage.lamp.intensity=(r.scooter?170:360)*smooth(.3,.95,night)*on;
 stage.lamp.position.set(p.x+a*front,p.y+h,-(p.z+b*front));stage.lamp.target.position.set(p.x+a*24,p.y+(p.grade*b+p.bank*a)*24+.1,-(p.z+b*24))
}
// Where the sun sits on screen, for the light shafts.
function filmLight(stage,r,display){
 const u=stage.layer.final.uniforms,m=moodOf(r,display),v=(stage.sunSpot??=new THREE.Vector3()).copy(stage.sunDir).multiplyScalar(500).add(stage.camera.position);
 const ahead=stage.sunDir.dot(stage.camera.getWorldDirection(stage.sunAxis??=new THREE.Vector3()));
 v.project(stage.camera);
 u.sunSpot.value.set(v.x*.5+.5,v.y*.5+.5,m?smooth(.1,.6,ahead)*smooth(1.7,.95,max(abs(v.x),abs(v.y)))*(1-m.night*.8)*(settings.daytime===1?.85:.3):0);
 u.grade.value.set(...(m?m.grade:[1.02,1,.98]));u.film.value.set(performance.now()*.001%100,settings.graphics===2?0:.021,stage.night)
}

// ---- director camera
const director={on:false,shot:0,until:0,at:null};
function toggleDirector(){
 director.on=!director.on;director.until=0;body.classList.toggle('cinema',director.on&&!!race);
 if(race)race.message(director.on?'Cinema camera  ·  V to exit':'Cinema camera off',1.5);measureMirror();dirty=true
}
function aimEye(pos,target,f,lean=0){
 const dx=target[0]-pos[0],dz=target[2]-pos[2],d=max(.5,hypot(dx,dz)),angle=atan2(dx,dz),slope=(pos[1]-target[1])/d;
 Object.assign(eye,{position:pos,angle,a:cos(angle),b:sin(angle),f,px:W/2,mid:H*.5-f*slope,pitch:0,lean,arm:min(d,30),inside:false,orbit:true,rear:false,focus:target,clearNear:0})
}
function directorEye(r,t){
 const c=r.you,p=c.ground,a=c.path,s=r.scooter?.62:1,F=sin(a),G=cos(a);
 const at=(fwd,side,h)=>{const x=p.x+F*fwd+G*side,z=p.z+G*fwd-F*side;return [x,max(p.y,vakeY(x,z))+h,z]};
 const target=[p.x+F*.6,p.y+(r.scooter?1:.75),p.z+G*.6],D=director;
 const spots=[()=>at(7.5*s,2.6*s,.62),()=>at(-2,-5.6*s,1.05),()=>at(-11,3,6.4),()=>at(-5.4*s,-1.7*s,.55),()=>at(4.6*s,-3.4*s,1.7)];
 const blocked=q=>!sightClear(r,q[0],q[2],p.x,p.z);
 if(t>D.until||D.race!==r||D.at&&hypot(D.at[0]-p.x,D.at[2]-p.z)>46||D.check!==(D.check=floor(t*5))&&blocked(eye0(D)||target)){
  D.race=r;D.start=t;
  for(let i=1;i<=7;i++){
   D.shot=(D.shot+(i===1?1+floor(t*7)%2:1))%6;D.at=null;D.until=t+4.6+(floor(t*13)%3);
   if(D.shot===5){if(c.v<4)continue;D.at=at(min(34,c.v*2.1+7),4.6*(floor(t*3)%2?1:-1),1.15);if(blocked(D.at)&&i<7){D.at=null;continue}break}
   if(!blocked(spots[D.shot]()))break
  }
  D.pos=null
 }
 const k=t-D.start;
 let pos,f=H*1.25;
 if(D.at){pos=D.at;f=H*clamp(.9+hypot(pos[0]-p.x,pos[2]-p.z)*.055,1,2.9)}
 else{
  pos=(spots[D.shot]||spots[2])();
  const drift=(k-2.4)*.22;pos[0]+=G*drift;pos[2]-=F*drift;pos[1]+=D.shot===2?k*.35:0;f=H*[1.35,1.25,1.05,1,1.3][D.shot]*(1+k*.018);
  if(D.pos)for(let i=0;i<3;i++)pos[i]=mix(pos[i],D.pos[i]+(i===0?c.v*F:i===2?c.v*G:0)*min(.05,t-D.last),.72)
 }
 D.pos=pos.slice();D.last=t;
 aimEye(pos,target,f)
}
function eye0(D){return D.pos}
// Opening crane shot. Any input hands the camera straight to the driver.
function openingEye(r,view,t){
 if(!r.city||r.vista||view===1||view===2||r.introDone||director.on)return;
 r.introAt??=t;
 const k=(t-r.introAt)/3.4;if(k>=1||r.started||r.orbitYaw){r.introDone=true;return}
 const e=1-smooth(0,1,k),q=e*e*(3-2*e),c=r.you,p=c.ground,base=eye.position,f=eye.f,slope=(H*.5-eye.mid)/f;
 const yaw=eye.angle+1.25*q,d=eye.arm+17*q,y=base[1]+11*q,X=p.x-sin(yaw)*d,Z=p.z-cos(yaw)*d;
 if(!sightClear(r,X,Z,p.x,p.z)&&q>.2&&y<p.y+7)return;
 const back=eye.arm;aimEye([mix(base[0],X,min(1,q*3)),y,mix(base[2],Z,min(1,q*3))],[p.x,p.y+.9,p.z],f);
 eye.mid=mix(H*.5-f*slope,eye.mid,min(1,q*2.5));eye.angle=yaw;eye.a=cos(yaw);eye.b=sin(yaw)
}
