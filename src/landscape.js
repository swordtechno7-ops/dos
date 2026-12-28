
"use strict";
// Materials shared by both renderers. A single packed facade atlas keeps a
// village full of individual windows, timber trim and balconies inexpensive.
function valleyPaint(){
 if(tex.facade)return;
 const random=rng(5724);
 const grain=(c,w,h,count,size=.85)=>{
  for(let i=0;i<count;i++){
   c.fillStyle=i%2?'#31171424':'#fff6dc20';c.fillRect(random(0,w),random(0,h),random(.6,2.8)*size,random(.4,2.4)*size)
  }
 };
 bake('facade',1024,1024,(c,w,h)=>{
  for(let variant=0;variant<4;variant++){
   c.save();c.translate((variant%2)*512,floor(variant/2)*512);
   c.fillStyle=['#d9bf93','#bc7046','#eae4d2','#ad9668'][variant];c.fillRect(0,0,512,512);
   const g=c.createLinearGradient(0,0,0,512);g.addColorStop(0,'#432214b0');g.addColorStop(.17,'#29180501');
   g.addColorStop(.74,'#361c0301');g.addColorStop(1,'#51372b8a');
   c.fillStyle=g;c.fillRect(0,0,512,512);
   for(let i=0;i<26;i++){
    const x=random(0,498);c.fillStyle='#6e46291a';c.fillRect(x,random(0,512),random(1,4),random(0,76))
   }
   for(let j=0;j<2;j++)for(let i=0;i<3;i++){
    c.save();c.translate(85+171*i,136+j*233);
    const door=j===1&&i===1,H=door?156:121;
    c.fillStyle='#20121153';c.fillRect(-48,-68,106,H+19);
    c.fillStyle='#e9d9b6';c.fillRect(-49,-67,98,H+14);
    c.fillStyle='#412c25';c.fillRect(-41,-62,82,H);
    const sky=c.createLinearGradient(0,-58,0,53);
    const warm=random()<.14;
    sky.addColorStop(0,warm?'#f5b461':'#728198');sky.addColorStop(.53,warm?'#f9cb8d':'#284053');sky.addColorStop(1,warm?'#ca843f':'#17222a');
    for(let k=0;k<2;k++)for(let z=0;z<(door?1:2);z++){c.fillStyle=sky;c.fillRect(-35+37*k,-56+57*z,33,52)}
    if(door){c.strokeStyle='#231611';c.lineWidth=4;c.strokeRect(-30,13,60,70);c.fillStyle='#efc999';c.fillRect(21,8,6,7)}
    else for(const side of [-1,1]){
     c.fillStyle=['#485043','#49332a','#355451','#584237'][variant];const x=side===1?49:-81;
     c.fillRect(x,-60,32,121);for(let y=-55;y<55;y+=7){c.fillStyle='#0a100c65';c.fillRect(x+3,y,26,2)}
    }
    c.fillStyle='#593e2e';c.fillRect(-54,H-61,108,7);c.restore()
   }
   c.restore()
  }
  grain(c,w,h,45000)
 },false,true);
 bake('tile',512,512,(c,w,h)=>{
  c.fillStyle='#392e2a';c.fillRect(0,0,w,h);
  for(let j=0;j<14;j++)for(let i=0;i<24;i++){
   const x=i*w/24,y=j*h/14;
   c.fillStyle=['#a15436','#90543b','#a76242','#824336'][floor(random(0,4))];c.fillRect(x,y,21,34);
   c.fillStyle='#ffb4754a';c.fillRect(x+1,y,3,33);c.fillStyle='#0f11173c';c.fillRect(x+14,y,6,33)
  }
  grain(c,w,h,14151)
 },false,true);
 bake('wood',512,256,(c,w,h)=>{
  c.fillStyle='#372019';c.fillRect(0,0,w,h);
  for(let i=0;i<12;i++){
   c.fillStyle=['#64402c','#745038','#603f2a','#724b2c'][floor(random(0,4))];c.fillRect(0,i*h/12,w,h/12-1);
   for(let j=0;j<32;j++){c.fillStyle='#311d1129';c.fillRect(random(0,w),i*h/12+random(0,21),random(40,350),1)}
  }
  grain(c,w,h,21000)
 },false,true);
 bake('bay',512,512,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#465462');g.addColorStop(.35,'#a8bbc1');g.addColorStop(1,'#2e4148');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let j=0;j<16;j++){c.fillStyle='#1e1d1f85';c.fillRect(0,j*h/16,w,3)}
  for(let k=0;k<8;k++){c.fillStyle='#1d262e';c.fillRect(k*64+3,130,57,65)}
  grain(c,w,h,13900)
 },false,true);
 // Green motorway signs, exit distance boards and drift markers.
 bake('board',2048,1024,(c,w,h)=>{
  const names=['BOLZANO','TRENTO','BRENNERO','LAGO ALTO','MERANO','BELLUNO','VAL GARDENA','VERONA'];
  for(let i=0;i<8;i++){
   c.save();c.translate((i%2)*1024,floor(i/2)*256);
   c.fillStyle=i%2?'#075934':'#0d614a';c.fillRect(0,0,1024,256);
   c.strokeStyle='#eeeede';c.lineWidth=6;c.strokeRect(8,8,1008,240);
   c.fillStyle='#f9f9ee';c.font='bold 87px Arial, sans-serif';c.textBaseline='middle';c.fillText(names[i],149,94,803);
   c.fillStyle='#164135';c.fillRect(151,155,148,68);
   c.lineWidth=4;c.strokeRect(151,155,148,68);
   c.fillStyle='#fafce9';c.font='bold 52px Arial, sans-serif';c.fillText(i%2?'E 45':'A 22',168,191);
   c.font='bold 46px Arial, sans-serif';c.fillText(i%2?'CENTRO':'AUTOSTRADA',338,191);
   c.fillText((i%2?22:46)+i*3+' km',770,191);
   c.translate(83,133);c.lineWidth=20;c.beginPath();c.moveTo(0,71);c.lineTo(0,-61);c.moveTo(-40,-14);c.lineTo(0,-71);c.lineTo(40,-14);c.stroke();c.restore()
  }
  grain(c,w,h,23114)
 },false);
 bake('chevron',256,512,(c,w,h)=>{
  c.fillStyle='#0f171f';c.fillRect(0,0,w,h);
  for(let i=0;i<2;i++){
   c.beginPath();c.moveTo(55,i*218+40);c.lineTo(136,i*218+40);c.lineTo(226,i*218+149);c.lineTo(136,i*218+256);c.lineTo(55,i*218+256);c.lineTo(145,i*218+149);c.closePath();
   c.fillStyle='#ff4a0b';c.fill()
  }
 },false,true);
 bake('reflect',128,128,(c,w,h)=>{
  c.fillStyle='#aeaa9c';c.fillRect(0,0,w,h);c.fillStyle='#9b240a';c.fillRect(5,5,118,118);
  c.fillStyle='#f6f2df';c.beginPath();c.arc(64,64,48,0,TAU);c.fill();
  c.fillStyle='#242529';c.font='bold 43px Arial';c.textAlign='center';c.fillText('90',64,79)
 });
 bake('rubberpad',1024,1024,(c,w,h)=>{
  c.drawImage(tex.road.canvas,74,60,388,417,0,0,w,h);
  const rd=rng(34651);
  for(let i=0;i<48;i++){
   const x=rd(-250,1240),y=rd(-170,1180),radius=rd(264,676),a=rd(-2,4);
   for(let j=-1;j<=1;j+=2){
    const rad=radius+j*31;
    for(let k=-4;k<=4;k++){
     c.strokeStyle='rgba(7,9,14,'+rd(.09,.246)+')';c.lineWidth=rd(.8,2.6);
     c.beginPath();c.arc(x,y,rad+k,a,a+rd(.75,2.81));c.stroke()
    }
   }
  }
  grain(c,w,h,32000)
 },false,true);
 bake('paving',512,512,(c,w,h)=>{
  c.drawImage(tex.concrete.canvas,0,0,w,h);
  c.fillStyle='#78655131';c.fillRect(0,0,w,h);grain(c,w,h,5300);
  for(let j=0;j<7;j++)for(let i=0;i<4;i++){
   const x=i*w/4,y=j*h/7;
   c.fillStyle='#19181d89';c.fillRect(x,y,128,3);c.fillRect(x,y,3,74);
   c.fillStyle='#faf6e852';c.fillRect(x,y+3,128,2);c.fillRect(x+3,y,2,72)
  }
 },false,true);
 bake('tarmac',512,512,(c,w,h)=>{
  c.drawImage(tex.road.canvas,55,0,394,920,0,0,w,h);grain(c,w,h,12000)
 },false,true);
 bake('ocean',512,512,(c,w,h)=>{
  c.fillStyle='#297985';c.fillRect(0,0,w,h);
  for(let j=0;j<8400;j++){c.fillStyle=j%2?'#e3f1f936':'#3e526347';c.fillRect(random(0,w),random(0,h),random(2,32),random(.5,2.8))}
 },false,true);
 bake('garden',512,256,(c,w,h)=>{
  for(let i=0;i<148;i++){
   const x=random(0,w),y=random(26,180);
   c.strokeStyle=i%2?'#677334':'#8e8d4d';c.lineWidth=2.4;c.beginPath();c.moveTo(x+7,256);c.lineTo(x,y);c.stroke();
   if(i%4===0){
    c.fillStyle=['#e5c12a','#eadece','#dec3fc'][i%3];
    for(let k=0;k<5;k++){c.beginPath();c.arc(x+cos(k*1.26)*5,y+sin(k*1.26)*5,4.6,0,TAU);c.fill()}
   }
  }
 },true);
 bake('stone',512,512,(c,w,h)=>{
  c.drawImage(tex.rock.canvas,0,0,w,h);c.fillStyle='#958d7e70';c.fillRect(0,0,w,h);
  for(let j=0;j<13;j++){
   c.fillStyle='#41382bd0';c.fillRect(0,j*h/13,w,3);
   for(let i=-1;i<7;i++)c.fillRect((i+(j%2)*.5)*w/6,j*h/13,3,h/13)
  }
 },false,true);
 bake('dialFace',256,256,(c,w,h)=>{
  c.fillStyle='#e4dcbd';c.fillRect(0,0,w,h);c.translate(128,128);c.strokeStyle='#4c3826';c.lineWidth=11;c.beginPath();c.arc(0,0,120,0,TAU);c.stroke();
  for(let i=0;i<12;i++){c.fillStyle='#352925';c.fillRect(-5,-107,10,28);c.rotate(PI/6)}
  for(let i of [2,-1]){c.save();c.rotate(i*PI/6);c.fillRect(-5,-73,10,87);c.restore()}
 });
 for(const [name,color] of Object.entries({stucco:'#ecd3aa',chalk:'#ebeee8',oxide:'#b53f1f',navy:'#1c2e3a',pine:'#28463a',honey:'#e6af45',slate:'#48464c',bronze:'#a2815c',metal:'#a7a8a5',amber:'#ff7841',bark:'#53402d'})){
  bake(name,16,16,c=>{c.fillStyle=color;c.fillRect(0,0,16,16)})
 }
}
function addLandscapeMaterials(stage,materials,texFor){
 const T=THREE;
 for(const name of ['paving','wood','tarmac','facade','tile','board','chevron','reflect','rubberpad','bay','stone','garden','dialFace','stucco','chalk','oxide','navy','pine','honey','slate','bronze']){
  const base={map:texFor(name),vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide};
  if(name==='garden')materials[name]=new T.MeshLambertMaterial({...base,alphaTest:.51});
  else if(name==='tarmac')materials[name]=new T.MeshStandardMaterial({...base,roughness:.77,metalness:.06});
  else materials[name]=new T.MeshLambertMaterial({...base,emissiveMap:base.map,emissive:name==='board'||name==='facade'?0x676361:0x3b3836})
 }
 materials.rubberpad=new T.MeshStandardMaterial({...{vertexColors:true,side:T.DoubleSide},map:texFor('rubberpad'),normalMap:materials.road.normalMap,roughnessMap:materials.road.roughnessMap,roughness:.99,metalness:.022});
 materials.ocean=new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{clock:{value:0},alps:{value:new T.Texture(art.alps)},sun:{value:stage.sunDir}},
  vertexShader:`varying vec3 vWorld;
  void main(){vWorld=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);}`,
  fragmentShader:`varying vec3 vWorld;uniform float clock;uniform sampler2D alps;uniform vec3 sun;
  float hash(vec2 p){return fract(sin(dot(mod(p,511.),vec2(91.27,25.83)))*4578.213);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  void main(){
    vec3 v=cameraPosition-vWorld;
    float dist=length(v);v/=max(.01,dist);
    vec2 uv=vWorld.xz*vec2(.91,3.52);
    float t=clock*.82;
    float ripple=(noise(uv+vec2(-t,t))-.5)+.43*(noise(uv*3.1+vec2(1.,1.5)*t)-.5);
    vec3 n=normalize(vec3((noise(uv*.49+vec2(t,-t))-.5)*.17,1.,ripple*.155));
    vec3 d=reflect(-v,n);
    vec2 sky=vec2(atan(d.x,-d.z)*.31831+.405,asin(clamp(d.y,-1.,1.))*1.31+.497);
    vec3 photo=texture2D(alps,sky).rgb;
    float f=pow(1.-clamp(dot(v,n),0.,1.),4.);
    float coast=length((vWorld.xz+vec2(0.,50.))/vec2(480.,540.));
    vec3 ocean=mix(vec3(.011,.114,.169),vec3(.023,.354,.323),smoothstep(.87,1.,coast+.014*ripple));
    vec3 color=mix(ocean,photo*vec3(.81,.918,1.)+.042,.067+.64*f);
    float sunlit=max(0.,dot(d,sun));
    color+=vec3(1.,.77,.446)*(16.*pow(sunlit,535.)+.68*pow(sunlit,22.));
    float fog=1.-exp(-dist*dist*.0000037);
    gl_FragColor=vec4(mix(color,vec3(.694,.72,.708),fog),1.);
  }`
 });
 const map=materials.ocean.uniforms.alps.value;
 map.colorSpace=T.SRGBColorSpace;map.wrapS=T.MirroredRepeatWrapping;map.needsUpdate=true;
}
function mountFrame(x,z,a=0,y=groundY(x,z)){
 return {x,y,z,a,r:cos(a),f:sin(a),bank:0,grade:0,k:0}
}
function villageObject(b,o,simple){
 const {kind,x,z,y,a,w,d,h,variant:v}=o,r=cos(a),f=sin(a);
 const at=(u,t,l)=>[x+u*r+l*f,y+t,z-u*f+l*r];
 const quad=(name,a,b1,c,d,u=0,g=0,i=1,j=1,t=1)=>b.quad(name,at(...a),at(...b1),at(...c),at(...d),u,g,i,j,t);
 const box=(name,X,Y,Z,W,H,D,t=1)=>{
  const l=X-W*.5,r=X+W*.5,i=Z-D*.5,j=Z+D*.5;
  quad(name,[l,Y,i],[r,Y,i],[r,Y+H,i],[l,Y+H,i],0,0,1,1,t*.93);
  quad(name,[r,Y,j],[l,Y,j],[l,Y+H,j],[r,Y+H,j],0,0,1,1,t);
  quad(name,[l,Y,j],[l,Y,i],[l,Y+H,i],[l,Y+H,j],0,0,1,1,t*.88);
  quad(name,[r,Y,i],[r,Y,j],[r,Y+H,j],[r,Y+H,i],0,0,1,1,t*.86);
  quad(name,[l,Y+H,j],[r,Y+H,j],[r,Y+H,i],[l,Y+H,i],0,0,1,1,t)
 };
 const spire=(name,X,Y,Z,R,H,N=10,r2=0,scale=1)=>{
  for(let i=0;i<N;i++){
   const p=(n,h,r)=>[X+r*cos(TAU*n/N),Y+h,Z+scale*r*sin(TAU*n/N)];
   quad(name,p(i,0,R),p(i+1,0,R),p(i+1,H,r2),p(i,H,r2),0,0,1,1,.83+.17*cos(TAU*i/N))
  }
 };
 if(kind!=='boat'&&kind!=='cascade'&&kind!=='turbine'&&kind!=='orchard'){
  box('stone',0,-2.36,0,w+.19,2.57,d+.19,.77)
 }
 if(kind==='chalet'||kind==='church'){
  const mat=kind==='church'?'stucco':'facade';
  const pane=v%4,u=(pane%2)*.5,t=.5-floor(pane/2)*.5;
  const half=w*.5,side=d*.5;
  const m=kind==='church'?[0,0,1,1]:[u+.002,t+.001,u+.498,t+.499];
  for(const k of [-1,1]){
   const i=half*k,j=side*k;
   quad(mat,[i,0,j],[-i,0,j],[-i,h,j],[i,h,j],...m);
   quad(mat,[i,0,-j],[i,0,j],[i,h,j],[i,h,-j],...m);
   quad('wood',[-i,h,j],[i,h,j],[0,h+w*.257,j],[0,h+w*.257,j],0,0,1,1,.88);
   const e=i+k*.94,roof=kind==='church'||v===2?'slate':v===3?'wood':'tile';
   quad(roof,[e,h-.39,-side-1],[e,h-.39,side+1],[0,h+w*.263,side+1],[0,h+w*.263,-side-1],0,0,1.8,1.4,v===0?.91:1.05);
   box('wood',e,h-.53,0,.23,.17,d+2.1);
   if(!simple){
    const height=h+w*.263;
    for(const s of [-1,1])quad('wood',[e,h-.56,s*(side+1)],[0,height-.17,s*(side+1)],[0,height,s*(side+1)],[e,h-.39,s*(side+1)]);
    box('wood',i,-.2,j,.27,h+.23,.27);
    box('wood',0,h+.21,j,w*.26,w*.111,.195);
    const off=k*(side+.11);
    for(const win of [-1,1]){
     const X=win*w*.055;
     quad('navy',[X-w*.043,h+.26,off],[X+w*.043,h+.26,off],[X+w*.043,h+.123*w,off],[X-w*.043,h+.123*w,off]);
     box('bronze',X,h+.24,off,.057,w*.092,.06)
    }
   }
  }
  box('stone',-w*.233,h-.3,d*.18,.82,w*.265+.67,1.06);
  box('slate',-w*.233,h+w*.265+.32,d*.18,1.03,.215,1.3);
  if(kind==='chalet'){
   // Small garden paths, stairs, window boxes and projecting eaves.
   const pathLength=5.9;
   if(!simple){
    const step=(u,t)=>{const p=at(u,0,side+t);p[1]=groundY(p[0],p[2])+.012;return p};
    b.quad('paving',step(-1.29,0),step(1.29,0),step(1.29,pathLength),step(-1.29,pathLength),0,0,.56,pathLength*.26,.85);
    box('stone',0,-.43,side+.735,2.96,.57,1.52);
    box('concrete',0,.12,side+.38,2.64,.151,.86);
    for(const k of [-1,1]){
     box('wood',k*1.25,.26,side+.78,.14,h*.491-.21,.14);
     box('wood',k*w*.33,h*.269,side+.154,w*.228,.32,.4,.66);
     const l=side+.356,X=k*w*.33;
     quad('garden',[X-w*.116,h*.286,l],[X+w*.116,h*.286,l],[X+w*.116,h*.41,l],[X-w*.116,h*.41,l]);
     quad('wood',[k*half,0,-side],[k*half,0,side],[k*half,h*.05,side],[k*half,h*.05,-side])
    }
    if(v%3===0){
     quad('tile',[-1.8,h*.443,side+1.5],[1.8,h*.443,side+1.5],[1.8,h*.5,side],[-1.8,h*.5,side]);
     box('wood',0,h*.443-.103,side+1.47,3.66,.158,.16)
    }
   }
  }
  if(v%3!==0&&kind==='chalet'){
   box('wood',0,h*.49,side+.43,w*.86,.23,1.22);
   box('wood',0,h*.49+1.04,side+.91,w*.86,.125,.12);
   if(!simple)for(let j=-5;j<=5;j++)box('wood',j*w*.082,h*.49+.12,side+.91,.145,.98,.122)
  }
  if(kind==='church'){
   box('stucco',-.33*w,0,side-2,6.7,24,6.7);
   box('stone',-.33*w,22.8,side-2,7.3,.46,7.3);
   spire('pine',-.33*w,24,side-2,5.26,12,4);
   for(let sign of [-1,1]){
    const g=side-2+sign*3.37;
    const front=side*sign;
    const glass=(u,j,hh,w,mat)=>{
     const pt=(dx,t)=>[u+w*dx,j+t,front+sign*.046];
     quad(mat,pt(-1,0),pt(1,0),pt(1,hh),pt(-1,hh));
     for(let i=0;i<9;i++){
      const dot=n=>pt(cos(n*PI/9),hh+w*sin(n*PI/9));
      quad(mat,pt(0,hh),dot(i),dot(i+1),pt(0,hh))
     }
    };
    box('stone',0,-.45,front,w+.21,.97,.42);
    glass(0,.31,4.77,1.62,'wood');
    box('bronze',0,.27,front,.125,6.06,.212);
    for(let k of [-1,1]){
     glass(k*4.88,3.9,4.55,.849,'navy');
     box('bronze',k*4.88,3.9,front,.105,5.4,.213);
     box('bronze',k*4.88,6.88,front,1.77,.133,.213);
     box('stone',k*7.4,.02,front,.68,h-.61,.64)
    }
    box('stone',0,h-.838,front,w+.45,.51,.42);
    for(let i=-2;i<=2;i++){
     const u=i*3.95;
     box('navy',sign*half,3.32,u,.19,5.9,1.67);
     box('bronze',sign*half,3.32,u,.27,5.9,.12);
     box('bronze',sign*half,6.85,u,.27,.16,1.7)
    }
    const sideX=-.33*w+sign*3.37;
    quad('dialFace',[sideX,17,side-3.68],[sideX,17,side-.32],[sideX,20.36,side-.32],[sideX,20.36,side-3.68]);
    quad('dialFace',[-.33*w-1.68,17,g],[-.33*w+1.68,17,g],[-.33*w+1.68,20.36,g],[-.33*w-1.68,20.36,g]);
    box('wood',-.33*w,12,g,1.74,3.21,.21)
   }
   box('bronze',-.33*w,35,side-2,.16,3,.16);box('bronze',-.33*w,37,side-2,1.47,.12,.14)
  }
  return
 }
 if(kind==='hangar'||kind==='control'){
  box('bay',0,-.7,0,w,h+.7,d);
  box('slate',0,h,0,w+1,.65,d+1);
  if(kind==='control'){
   box('navy',0,h-4,0,w+3,3.53,d+3);
   box('chalk',0,h-.72,0,w+3.62,.44,d+3.67);
   box('metal',0,h,0,.19,8,.19);box('amber',0,h+8,0,.45,.41,.45)
  }
  return
 }
 if(kind==='boat'){
  const o=-y-5.52;
  spire('chalk',0,o-.3,0,1.18,1.16,10,1.69,2.56);
  box('wood',0,o+.79,0,2.55,.22,5.59);
  box('navy',0,o+.88,0,.097,h,.097);
  quad(v%3===0?'honey':'chalk',[0,o+1.8,0],[0,o+1.67,-3.86],[0,o+h-.36,0],[0,o+h-.36,0]);
  quad('chalk',[0,o+1.6,.26],[0,o+1.48,3.61],[0,o+h-2,.26],[0,o+h-2,.26]);return
 }
}


// Roadside furniture is instanced into static sections, not rebuilt per frame.
function motorGantry(b,p,section,drift){
 const width=roadside(drift)+1.03,base=drift?7.6:6.46;
 const at=(x,y,z=0)=>point(p,x,y,z);
 const box=(m,x,y,z,w,h,d,light=1)=>b.post(m,{...p,z:p.z+z},x,h,w,y,d,light);
 for(const side of [-1,1]){
  const x=width*side;
  box('concrete',x,-.31,0,1.18,1.56,1.85);
  for(let a of [-1,1]){
   box('metal',x,1.11,.59*a,.34,base+.119,.315);
   box('slate',0,base+.02,.605*a,2*width+.28,.174,.165);
   box('metal',0,base+.94,.605*a,2*width+.28,.167,.165);
   for(let i=0;i<width;i+=1.14){
    b.quad('metal',at(i*side,base,.61*a),at((i+.099)*side,base,.61*a),at((i+1.28)*side,base+1.029,.61*a),at((i+1.16)*side,base+1.029,.61*a))
   }
  }
  for(let j=0;j<6;j++)box('metal',x,1+j,0,.23,.106,1.39)
 }
 if(!drift){
  for(let side of [-1,1]){
   const x=side*4.15,w=3.93,j=(section*2+(side>0?1:0)+80)%8,u=(j%2)*.5,v=.75-.25*floor(j/2);
   box('slate',x,base-.46,-.744,w*2+.11,2.098,.213);
   b.quad('board',at(x-w,base-.42,-.863),at(x+w,base-.42,-.863),at(x+w,base+1.573,-.863),at(x-w,base+1.573,-.863),u+.001,v+.001,u+.499,v+.249,1.34);
   for(let t of [-1,1]){
    box('slate',x+1.96*t,base+1.54,-1.08,.087,.125,.95);
    box('metal',x+1.96*t,base+1.59,-1.56,1.49,.158,.31);
    box('lamp',x+1.96*t,base+1.53,-1.56,1.26,.059,.287)
   }
  }
 }else{
  for(let i=-3;i<=3;i++)b.quad('checkers',at(i*4-2,base,-.74),at(i*4+2,base,-.74),at(i*4+2,base+1.26,-.74),at(i*4-2,base+1.26,-.74),0,0,1,1)
 }
}
function lampPole(b,p,x,dir){
 const box=(m,u,t,w,h,d)=>b.post(m,p,x+dir*u,h,w,t,d);
 box('slate',0,-.22,.411,1.166,.411);
 box('metal',0,.91,.187,9.69,.182);
 box('metal',0,10.59,.141,1.08,.143);
 box('metal',1.37,11.61,2.93,.104,.125);
 box('slate',2.674,11.482,1.592,.19,.493);
 box('lamp',2.677,11.455,1.417,.044,.417);
 const at=(s,y)=>point(p,x+dir*s,y,-.093);
 b.quad('metal',at(0,10.3),at(0,10.5),at(1.728,11.69),at(1.55,11.69))
}
function routeBridge(b,p,width){
 const span=width+5.65;
 for(const s of [-1,1]){
  for(const d of [-1,1]){
   b.post('concrete',{...p,z:p.z+3.48*d},span*s,10.2,1.61,-1,1.41,.81)
  }
  b.post('concrete',p,s*span,1.246,4.6,7.72,11.122)
 }
 if(width<17)b.post('concrete',p,-25,14,1.848,-5,9);
 b.post('concrete',p,0,.799,166,9,11,.72);
 b.post('tarmac',p,0,.24,166,9.787,11.36,.72);
 const underside=(x,z)=>point(p,x,9.04,z);
 b.quad('concrete',underside(-40,5.44),underside(40,5.44),underside(40,-5.44),underside(-40,-5.44),0,0,18,2,.48);
 for(let i=-4;i<=4;i+=2)b.post('slate',{...p,z:p.z+i},0,.54,79,8.5,.45);
 for(let side of [-1,1]){
  let q={...p,z:p.z+5.478*side};
  b.post('concrete',q,0,.45,166,9.92,.42);
  for(let j=0;j<=2;j++)b.post('metal',q,0,.092,166,10.549+j*.335,.104);
  for(let i=-40;i<=40;i+=3.33)b.post('metal',q,i,1.348,.115,10,.124)
 }
}
function driftGate(b,z,index){
 const goal=gateX(index),p=valleyFrame(goal,z);
 for(let s of [-1,1]){
  const x=s*5.29;
  for(let i=0;i<2;i++){
   const q=valleyFrame(goal,z+i*2.56);
   b.post('slate',q,x,.086,.586,.002,.586);
   const pt=(a,g,d)=>point(q,x+g*cos(a),d,g*sin(a));
   for(let j=0;j<8;j++){
    const a=TAU*j/8,aa=a+PI*.25;
    for(let k=0;k<4;k++){
     const y=.078+.181*k,v=y+.181,r=.227-k*.044;
     b.quad(k%2?'chalk':'oxide',pt(a,r,y),pt(aa,r,y),pt(aa,r-.044,v),pt(a,r-.044,v),0,0,1,1,.862+.13*cos(a))
    }
   }
  }
  // Luminous stripes frame the gate without blocking visibility.
  const A=(t,d)=>point(p,x+t*s,.041,d);
  b.quad('oxide',A(0,-5),A(.42,-5),A(.42,3),A(0,3),0,0,1,1,1.37);
  b.quad('stripe',A(-.122,-5),A(0,-5),A(0,3),A(-.122,3))
 }
 for(let j=-5;j<=5;j++){
  const pt=(u,d)=>point(p,j+u,.042,d);
  b.quad('stripe',pt(-.255,0),pt(.255,0),pt(.255,.22),pt(-.255,.22))
 }
}
function mountainSection(b,z0,rnd,lite,drift,index){
 const side=roadside(drift)+.61;
 const hills=(x,z)=>highwayY(z)+max(0,x-side)*(.304+.11*sin(z*.009))+.21*sin(z*.059);
 const world=z=>z+index*STRIP-z0;
 const edge=z=>.43+.51*cos(world(z)*.00531-.65)+.19*sin(world(z)*.0184);
 const ridge=(u,z)=>{
  const s=world(z),height=max(.34,edge(z))*smooth(.02,.96,u)*42.7;
  const folds=2.64*sin(s*.085+u*3)+1.58*cos(s*.139-1.4*u)+.414*cos(s*.699-u*12);
  const rib=.53*sin(s*.53+u*7)+.72*sin(s*.27-u*3);
  const ledge=1.38*sin(32*u+.042*s)+.78*cos(14*u-.082*s);
  const x=side+12.7+max(0,.61-edge(z))*49+u*13.31+folds+rib+ledge;
  return [[x,highwayY(z)+height+u*(2.24*sin(.106*s)+3.4*cos(.067*s))-2,z],s*.057+u*.169+.044*rib,(height+folds*.24+rib)*.081+.16*sin(s*.051),clamp(.68+u*.339-.103*ledge-.071*rib,.43,1.22)]
 };
 const land=[],cliff=[],opposite=[],left=drift?-side:-20.61;
 for(let j=0;j<=30;j++){
  const z=z0+4*j;
  land.push([0,3,8,21,42,89,170].map((u,i)=>[[side-.77+u,hills(side+u,z)-.421+.088*sin(z*.295+u),z],u/9,z/9,(i?.84:.57)+.109*sin(.39*z)]));
  cliff.push([0,.067,.149,.22,.276,.389,.462,.49,.59,.67,.71,.773,.875,.96,1.17].map(u=>ridge(u,z)));
  opposite.push([0,3,9,16,26].map(u=>[[left-u+.4,highwayY(z)-.26-.014*cos(z*.4)-u*u*.022,z],u/9,z/9,.91]))
 }
 b.strip('rock',cliff);b.strip('grass',land);b.strip('grass',opposite);
 const lake=(x,z)=>[x,-5.52,z];
 b.quad('ocean',lake(-362,z0),lake(left-6,z0),lake(left-6,z0+STRIP),lake(-362,z0+STRIP),0,0,43,84);
 for(let i=0;i<(lite?61:104);i++){
  const z=z0+rnd(0,STRIP),kind=rnd(),sz=rnd(6.1,19.8),offset=rnd(1.5,45.21);
  const x=side+offset;
  const y=hills(x,z)-.86;
  const frame=mountFrame(x,z,0,y);
  if((offset>11&&edge(z)>.64)&&i%3!==1)continue;
  if(offset>5&&edge(z)<.22&&i%2===0)continue;
  const far=lite||offset>23;
  b.tree(frame,0,0,sz,kind>.82?3:kind<.31?0:1,rnd(0,PI),rnd,far);
  if(lite&&offset<14)liteShadow(b,x,z,sz*.58,sz*1.86,.87,true)
 }
 // A separate stream keeps the forest line stable across quality levels.
 const cover=rng(53771+index*389);
 for(let j=0;j<15;j++){
  const z=z0+cover(0,120),x=side+cover(1.68,9.4);
  if(edge(z)<.24&&j%2)continue;
  for(let m=0;m<(lite?2:4);m++){
   const X=x+cover(-.7,1.4),Z=z+cover(-3.8,3.8);
   const h=cover(.85,4.9),y=hills(X,Z)-.54;
   b.tree(mountFrame(X,Z,0,y),0,0,h,cover()>.38?1:2,cover(0,PI),cover,true)
  }
  if(!lite&&j%3===0)b.outcrop(mountFrame(x,z,0,hills(x,z)),1,0,-.38,cover(.44,1.42),cover)
 }
 // Larger, shadowed slabs break up the base of the cliff.
 for(let j=0;j<9;j++){
  const z=z0+6+j*13,r=cover(2.7,6.45);
  if(edge(z)<.52)continue;
  const x=side+11.76+cover(0,4.45),y=hills(x,z)+cover(-1.1,1.6);
  b.outcrop(mountFrame(x,z,0,y),1,0,-.14,r,cover);
  if(!lite)b.outcrop(mountFrame(x-1.58,z+2.03,0,y+2.33),1,.3,-1.2,r*.71,cover)
 }
 const village=edge(z0+60)<.27;
 for(let j=0;j<(lite?5:9);j++){
  const pos=rnd(2.8,9.3),x=side+pos,z=z0+rnd(0,120);
  if(!village||j<2)b.outcrop(mountFrame(x,z,0,hills(x,z)),1,0,-.49,min(pos*.71,rnd(.99,4.35)),rnd)
 }
 if(village)for(let j=0;j<5;j++){
  const z=z0+14+22*j,x=side+18.87+8.7*sin(.026*z);
  const kind=j===3&&index%4===0?'church':'chalet';
  villageObject(b,{kind,x,z,y:hills(x,z)-1.58,a:-1.573+rnd(-.3,.3),w:rnd(11,16),d:rnd(8,12),h:rnd(8,11),variant:floor(rnd(0,5))},true)
 }
 for(let i=0;i<6;i++){
  const z=z0+rnd(0,STRIP),x=left-rnd(1.4,8.74);
  if(sin(world(z)*.011+.2)<-.32)continue;
  const h=rnd(6,18);
  b.tree(mountFrame(x,z),0,-2.45,h,i%2,rnd(0,3),rnd,lite)
 }
 if(index%3===0){
  const z=z0+48,x=left-42;
  villageObject(b,{kind:'boat',x,z,y:-5.52,a:.58,w:3,d:10,h:14,variant:index},true)
 }
 for(let i=0;i<(lite?14:48);i++){
  const z=z0+rnd(0,STRIP),x=side+rnd(.04,1.99),p=mountFrame(x,z),h=rnd(.46,.98);
  p.a=rnd(0,PI);p.r=cos(p.a);p.f=sin(p.a);
  b.quad(i%8?'tuft':'garden',point(p,-1,-.28),point(p,1,-.28),point(p,1,h),point(p,-1,h))
 }
}

function motorwayTile(r,k,lite){
 const drift=r.drift,z0=k*STRIP,index=k+r.offset/STRIP;
 const b=new MountainBatch(),random=rng(71031+434*index);
 const width=roadside(drift),limit=drift?width:8.07;
 mountainSection(b,z0,random,lite,drift,index);
 for(let j=0;j<30;j++){
  const z=z0+j*4,p=valleyFrame(0,z),q=valleyFrame(0,z+4);
  const band=(name,x,x1,a,b1,u=0,v=1,stretch=8,t=1,shift=0)=>{
   const U=-z/stretch+shift,V=-(z+4)/stretch+shift;
   b.quad(name,point(p,x,a),point(p,x1,b1),point(q,x1,b1),point(q,x,a),u,U,v,V,t)
  };
  const paint=(name,l,w,d=4,y=.026,t=1)=>{
   const P=(x,f)=>[x,mix(p.y,q.y,f/4)+y,z+f];
   b.quad(name,P(l,0),P(l+w,0),P(l+w,d),P(l,d),0,0,1,1,t)
  };
  if(!drift){
   for(let i=0;i<4;i++){
    const start=i*4-8;
    band('road',start,start+4,0,0,i%2?.536:.079,i%2?.926:.472,21.71,i%2?1.12:1.155,i*.39)
   }
   band('road',-20.65,-11.42,0,0,0,1,23.96,.977);
   for(let s of [-1,1]){
    band('paddock',s*8,s*(width+.11),-.002,-.002,0,.406,10,.645);
    paint('stripe',s*7.961-.084,.168);
    if(!lite){
     band('tarmac',s*8.32,s*8.58,.003,.003,0,.099,1.44,.71);
     if(j%2===0)paint('stripe',s*8.18-.046,.092,.175,.041,1.23)
    }
   }
   if(j%3===0)for(let x of [-4,0,4]){
    paint('stripe',x-.079,.158,3.85,.021,.91);
    if(!lite)b.post('chalk',p,x,.029,.156,.019,.117,1.31)
   }
   if(index%4===0&&j===7)for(let x of LANES){
    const K=(u,d)=>point(p,x+u,.033,d);
    b.quad('stripe',K(-.163,-3.87),K(.163,-3.87),K(.163,1.58),K(-.163,1.58));
    b.quad('stripe',K(-.852,.47),K(.852,.47),K(0,3.64),K(0,3.64))
   }
   // A concrete centre divider and steel W-beam protect the opposite carriageway.
   for(let side of [1,-1]){
    const x=-11.056;
    band('concrete',x+side*.517,x+side*.478,-.083,.249,0,.1,4,.86);
    band('concrete',x+side*.478,x+side*.187,.249,.792,.1,.277,4,.91);
    band('concrete',x+side*.187,x+side*.17,.792,1.017,.277,.37,4,.74)
   }
   band('concrete',-11.226,-10.886,1.017,1.017,0,.16,4);
   // Expansion joints and recessed reflectors on the precast median.
   for(const [xa,xb,ha,hb] of [[-10.571,-10.862,.24,.786],[-10.862,-10.879,.786,1.02]]){
    b.quad('slate',point(p,xa,ha),point(p,xb,hb),point(p,xb,hb,.019),point(p,xa,ha,.019),0,0,1,1,.74)
   }
   if(j%3===0){
    b.post('slate',p,-10.83,.141,.085,.73,.31);
    b.post('amber',p,-10.803,.077,.078,.766,.246)
   }
   if(j%12===2)lampPole(b,p,-11.05,1);
   band('steel',-20.12,-20.12,.597,.896,0,.99,4);
   b.post('metal',p,-20.17,.947,.156,-.039,.15)
  }else{
   for(let x=-23;x<23;x+=11.5)band('rubberpad',x,x+11.5,0,0,.04,.96,12.45,1.07,x*.327);
   for(let side of [-1,1]){
    paint('stripe',side*21.21-.094,.183);
    paint('oxide',side*21.78-.217,.43);
    if(j%2===0)paint('stripe',side*12-.072,.145,1.67,.021,.68);
    const x=width*side,m=(j+index)%2?'chalk':'oxide';
    band(m,x,x,0,.94,0,1,4,.89);
    band(m,x,x+side*.76,.94,.94);
    if(j%8===0)lampPole(b,p,x+side*.825,-side);
    if(j%5===1)b.post('flag',p,x+side*.187,5.6,1.18,.6,.113)
   }
  }
  band('gravel',width,width+1.53,-.03,-.13,0,.25,4);
  if(!drift){
   const x=width;
   b.post('metal',p,x+.15,.92,.17,-.11,.125);
   for(const [f,g,a,e] of [[0,.215,.56,.599],[.215,.32,.599,.648],[.32,.5,.648,.718],[.5,.68,.718,.79],[.68,.785,.79,.838],[.785,1,.838,.876]]){
    const d=u=>x+.069*cos(TAU*u*2);
    b.quad('steel',point(p,d(f),a),point(q,d(f),a),point(q,d(g),e),point(p,d(g),e),0,f,1,g)
   }
   if(!lite)for(const y of [.623,.815])b.post('metal',p,x-.075,.031,.031,y,.042);
   if(j%3===0){b.post('slate',p,x+.063,.354,.091,.846,.067);b.post('amber',p,x+.063,.13,.119,.983,.092)}
   if(j===18&&index%2===0){
    b.post('metal',p,x+1.45,3.33,.102,-.26,.082);
    const P=(u,t)=>point(p,x+1.45+u,2.86+t,-.06);
    b.quad('reflect',P(-.572,-.572),P(.572,-.572),P(.572,.572),P(-.572,.572))
   }
  }
 }
 if(index%5===0)motorGantry(b,valleyFrame(0,z0+57),floor(index/5),drift);
 if(index%6===2)routeBridge(b,valleyFrame(0,z0+56),width);
 if(drift){
  const start=index*STRIP;
  for(let n=max(0,Math.ceil((start-90)/73));gateZ(n)<start+STRIP;n++)driftGate(b,gateZ(n)-r.offset,n)
 }
 return b
}
function drawValleyStage(stage,r,t){
 if(stage.environment!==r){
  stage.clearWorld();stage.environment=r;stage.garage.visible=false;stage.face=-1
 }
 const i=floor(r.you.ground.z/STRIP),back=r.freeHeading||eye.orbit?3:mirrorBox?2:1;
 if(r.chunkVersion!==stage.version){stage.clearWorld();stage.version=r.chunkVersion}
 for(const [k,g] of stage.chunks)if(k<i-back||k>i+4){
  stage.scene.remove(g);g.traverse(obj=>obj.geometry?.dispose());stage.chunks.delete(k)
 }
 for(let k=i-back;k<=i+4;k++){
  let g=stage.chunks.get(k);
  if(!g){
   g=motorwayTile(r,k,false).build(stage.materials);
   stage.chunks.set(k,g);stage.scene.add(g)
  }
  g.visible=back>1||k!==i-1||r.you.ground.z-i*STRIP<78;
  for(const o of g.children){
   if(o.userData.cast===undefined)o.userData.cast=o.castShadow;
   o.castShadow=o.userData.cast&&abs(k-i)<=1;o.receiveShadow=abs(k-i)<=1;
   o.layers.set(abs(k-i)<=1?0:1)
  }
 }
 stage.materials.ocean.uniforms.clock.value=t%3600
}
function projectTerrain(batch,near,city=false){
 for(const [material,layer] of batch.layers){
  const name=material.startsWith('pine')&&material!=='pine'?'tree'+material.slice(-1):material==='tuft'?'tuft0':material;
  if(!tex[name])continue;
  const key=city&&name==='road'&&tex.vakeAsphalt?'vakeAsphalt':name;
  const shift=tex[name].phase||0;
  const {xyz,indices,uv,tint}=layer;
  const pts=[];
  const a=eye.a,b=eye.b,f=eye.f,P=eye.position;
  for(let i=0;i<xyz.length;i+=3){
   const x=xyz[i]-P[0],y=P[1]-xyz[i+1],z=-xyz[i+2]-P[2];
   const d=x*b+z*a,u=x*a-z*b;
   if(eye.vista){
    const ca=cos(eye.vista),sa=sin(eye.vista),D=d*ca+y*sa;
    pts.push([eye.px*D+f*u,H*.5*D+f*(y*ca-d*sa),D])
   }else pts.push([eye.px*d+f*u,eye.mid*d+f*y,d])
  }
  const cut=eye.clearNear&&/^(metal|steel|amber|bark|slate|concrete|oxide|chalk|flag|reflect|post|tree\d|rock|tuft0|garden|cityWall\d|citySigns|platan\d|shops|av.+)$/.test(name)?eye.clearNear:0;
  const shaded=name.startsWith('av')||name.startsWith('cityWall')||name==='shops'||['facade','wood','stone','bay','stucco','slate','tile','oxide','concrete','metal'].includes(name);
  const lamp=name==='lamp'?1.6:name==='grass'?.806:name==='tarmac'?.97:name==='ocean'?1.03:name==='leafshadow'?.9:1;
  for(let i=0;i<indices.length;i+=3){
   const k=indices[i],l=indices[i+1],m=indices[i+2],p=pts[k],q=pts[l],v=pts[m];
   if(p[2]<.19&&q[2]<.19&&v[2]<.19||cut&&min(p[2],q[2],v[2])<cut)continue;
   if((p[0]<0&&q[0]<0&&v[0]<0)||(p[0]>W*p[2]&&q[0]>W*q[2]&&v[0]>W*v[2]))continue;
   const far=eye.vista?650:name.startsWith('av')?528:320;
   if(p[2]>far&&q[2]>far&&v[2]>far)continue;
   let shading=lamp;
   if(shaded){
    const ax=xyz[3*l]-xyz[3*k],ay=xyz[3*l+1]-xyz[3*k+1],az=xyz[3*l+2]-xyz[3*k+2];
    const dx=xyz[3*m]-xyz[3*k],dy=xyz[3*m+1]-xyz[3*k+1],dz=xyz[3*m+2]-xyz[3*k+2];
    const nx=ay*dz-az*dy,ny=az*dx-ax*dz,nz=ax*dy-ay*dx;
    const side=nx*(P[0]-xyz[3*k])+ny*(P[1]-xyz[3*k+1])+nz*(-P[2]-xyz[3*k+2])>0?1:-1;
    const brightness=(.676*nx+.39*ny-.68*nz)*side/max(.000001,hypot(nx,ny,nz));shading*=.737+max(0,brightness)*.566
   }
   triangle(key,p,q,v,uv[k*2],1-uv[k*2+1]+shift,uv[l*2],1-uv[l*2+1]+shift,uv[m*2],1-uv[m*2+1]+shift,shading*tint[k],shading*tint[l],shading*tint[m])
  }
 }
}
function drawValleyLite(r,t){
 if(!r.lite||r.oldChunk!==r.chunkVersion){r.lite=new Map();r.oldChunk=r.chunkVersion}
 const i=floor(r.you.ground.z/STRIP),back=r.freeHeading||eye.orbit?3:1;
 for(const k of r.lite.keys())if(k<i-back||k>i+3)r.lite.delete(k);
 for(let k=i-back;k<=i+3;k++){
  if(!r.lite.has(k))r.lite.set(k,motorwayTile(r,k,true));
  if(!r.freeHeading&&!eye.orbit&&!(eye.inside&&abs(eye.side)>.62)&&k<i&&(k<i-1||r.you.ground.z-i*STRIP>36))continue;
  if((r.freeHeading||eye.orbit)&&(k-i)*eye.a< -1.1)continue;
  projectTerrain(r.lite.get(k),k<=i+1)
 }
}
// Drape a projected shadow over the ground in browsers without shadow maps.
function liteShadow(b,x,z,width,length,density,tree){
 const n=tree?3:4;
 const rows=[];
 for(let i=0;i<=n;i++){
  const t=i/n,row=[];
  for(let j=0;j<=2;j++){
   const lateral=width*(j-.99)*.5,reach=length*t-(tree?.27:length*.17);
   const X=x-.745*reach+.665*lateral,Z=z-.665*reach-.745*lateral;
   row.push([[X,groundY(X,Z)+.049,Z],j*.5,tree?t:clamp(.14+.77*t),density])
  }
  rows.push(row)
 }
 b.strip(tree?'leafshadow':'cast',rows)
}

