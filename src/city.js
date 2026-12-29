
"use strict";
// Material atlases shared by the PBR and lightweight renderers.
function citySurfaces(){
 avenueSurfaces();venuePaint();avenueShopsPaint();surveyPaint();groundsPaint();detailPaint();marketPaint();facadePaint();squarePaint();numbersPaint();artPaint();
 bake('vakeAsphalt',512,1024,(c,w,h)=>{
  c.drawImage(tex.road.canvas,0,0,w,h);
  c.fillStyle='#8f9093b0';c.fillRect(0,0,w,h)
 },false,true);
 const rnd=rng(11562);
 for(let i=0;i<4;i++){
  const t=art.facades,a=t.width/2,b=t.height/2;
  bake('cityWall'+i,512,512,c=>c.drawImage(t,(i%2)*a+4,floor(i/2)*b+4,a-8,b-8,0,0,512,512),false,true)
 }
 // Stucco colours seen across Vake: tuff pink, limewash white, ochre and
 // pale render, over the same three elevations.
 for(const [i,from,tint,level,lift] of [[4,0,'#c98f7c',.5,'#ffffff18'],[5,0,'#d8d9d6',.72,'#ffffff30'],[6,2,'#e2c98f',.55,'#fff3d830'],[7,1,'#c9c4b8',.35,'#efeadf5c'],[8,0,'#d9b36c',.45,'#ffffff12'],[9,2,'#b9c2c4',.6,'#ffffff2c']])bake('cityWall'+i,512,512,c=>{
  c.drawImage(tex['cityWall'+from].canvas,0,0);
  c.globalCompositeOperation='color';c.globalAlpha=level;c.fillStyle=tint;c.fillRect(0,0,512,512);
  c.globalCompositeOperation='screen';c.globalAlpha=1;c.fillStyle=lift;c.fillRect(0,0,512,512)
 },false,true);
 for(let i=0;i<2;i++){
  const t=art.deciduous;
  bake('platan'+i,512,512,(c,w,h)=>c.drawImage(t,i*t.width*.5,6,t.width*.5,t.height*.98,0,0,w,h),true)
 }
 // Pines with a full crown on a short trunk, cedars and slim cypresses, as
 // they stand in Vake Park and around the stadium.
 const part=(c,i,x,y,w,h,X,Y,Wd,Hd,flip,f)=>{
  const t=art.trees,a=t.width/4;c.save();c.filter=f;if(flip){c.translate(2*X+Wd,0);c.scale(-1,1)}
  c.drawImage(t,(i+x)*a,y*t.height,w*a,h*t.height,X,Y,Wd,Hd);c.restore()
 };
 const crownTone='brightness(1.12) saturate(.95) hue-rotate(20deg)';
 bake('platan2',512,512,c=>{
  part(c,1,.36,.36,.26,.63,214,196,88,316,false,'brightness(.75) saturate(.5)');
  for(const [x,y,w,h,flip] of [[150,8,214,150,0],[52,74,228,158,1],[226,62,236,164,0],[128,104,250,170,1],[14,156,220,150,0],[270,146,226,158,1],[96,186,214,146,1],[212,196,220,146,0],[158,60,200,150,0],[40,236,200,120,0],[262,232,206,118,1],[150,250,210,110,0]])part(c,1,.02,.01,.96,.35,x,y,w,h,flip,crownTone)
 },true);
 bake('platan3',512,512,c=>{part(c,2,0,.01,1,.99,20,0,472,512,false,'brightness(.78) saturate(.6) hue-rotate(28deg)');part(c,2,.05,.2,.9,.6,-10,150,532,250,true,'brightness(.72) saturate(.55) hue-rotate(28deg)')},true);
 bake('platan4',512,512,c=>{for(const [x,y,w,h,f] of [[186,0,140,512,0],[196,40,120,440,1],[192,170,128,330,0],[206,20,100,420,1]])part(c,2,.04,.01,.92,.97,x,y,w,h,f,'brightness(.5) saturate(.62) hue-rotate(16deg)')},true);
 bake('cityCurb',256,64,(c,w,h)=>{
  c.drawImage(tex.concrete.canvas,0,0,w,h);
  c.fillStyle='#746e67';c.fillRect(0,0,3,h);
  c.fillStyle='#eee9da';c.fillRect(0,0,w,4)
 },false,true);
 bake('busLane',512,1024,(c,w,h)=>{
  c.drawImage(tex.road.canvas,83,0,392,2048,0,0,w,h);c.fillStyle='#ac41337b';c.fillRect(0,0,w,h);
  for(let k=0;k<2500;k++){c.fillStyle='#12090832';c.fillRect(rnd(0,w),rnd(0,h),rnd(1,4),rnd(1,6))}
  c.save();c.translate(w*.5,h*.49);c.scale(.97,2.6);
  c.fillStyle='#f2ebdccf';c.font='bold 153px sans-serif';c.textAlign='center';c.fillText('BUS',0,0);c.restore()
 },false,true);
 bake('citySigns',1024,512,(c,w,h)=>{
  const names=[['ვაკის პარკი','Vake Park'],['ჭავჭავაძის გამზირი','Chavchavadze Ave'],['მრგვალი ბაღი','Round Garden'],['მზიური','Mziuri'],['აბაშიძის ქუჩა','Abashidze St'],['ფალიაშვილის ქუჩა','Paliashvili St'],['ვაკე','Vake'],['ქუჩის ბოლო','Road ends']];
  for(let i=0;i<8;i++){
   c.save();c.translate(i%2*512,floor(i/2)*128);
   c.fillStyle='#f5f4e8';c.fillRect(0,0,512,128);
   c.fillStyle=i===7?'#992b1e':i===0||i===3?'#1f6759':'#17508b';c.fillRect(5,5,502,118);
   c.fillStyle='#fff';c.font='bold 44px "DejaVu Sans",sans-serif';c.fillText(names[i][0],23,53,460);
   c.font='bold 39px sans-serif';c.fillText(names[i][1],23,102,460);c.restore()
  }
 });
 bake('citySignal',64,192,(c,w,h)=>{
  c.fillStyle='#161b20';c.fillRect(0,0,w,h);
  for(let i=0;i<3;i++){
   c.beginPath();c.arc(32,32+64*i,23,0,TAU);
   c.fillStyle=['#462621','#3f3514','#49ffaf'][i];c.fill();
   c.strokeStyle='#05070a';c.lineWidth=5;c.stroke()
  }
 });
 bake('placeSigns',2048,1536,(c,w,h)=>{
  for(let i=0;i<cityLocations.length;i++){
   const [en,,,,,type,ka]=cityLocations[i],t=type==='Parks'?'#125943':type==='City'?'#174979':'#794330';
   c.save();c.translate((i%4)*512,floor(i/4)*256);
   c.fillStyle='#f5f5ea';c.fillRect(0,0,512,256);
   c.fillStyle=t;c.fillRect(8,8,496,240);c.fillStyle='#fff';c.textAlign='center';
   c.font='bold 48px "DejaVu Sans",sans-serif';c.fillText(ka,256,80,464);
   c.fillStyle='#ffffff85';c.fillRect(24,106,464,3);c.fillStyle='#fff';
   c.font='bold 46px sans-serif';c.fillText(en,256,170,466);
   c.font='bold 26px sans-serif';c.fillText('T B I L I S I',256,222);c.restore()
  }
 });
 // The Vake skyline uses a lower horizon than the alpine panorama.
 vakeRidge()
}
// Leaves right in front of the lens, or on the line from the lens to the
// driver, dissolve instead of covering them.
const leafSight={value:null};
function nearFade(mat,reach){
 leafSight.value??=new THREE.Vector4();
 const before=mat.onBeforeCompile,key=mat.customProgramCacheKey?.()||'';
 mat.customProgramCacheKey=()=>'fade'+reach+key;
 mat.onBeforeCompile=(s,g)=>{
  before?.call(mat,s,g);s.uniforms.leafSight=leafSight;
  s.fragmentShader='uniform vec4 leafSight;\n'+s.fragmentShader.replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
   {float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
   if(smoothstep(${(reach*.35).toFixed(2)},${reach.toFixed(2)},length(vViewPosition))<n)discard;
   float along=dot(-vViewPosition,leafSight.xyz)/max(.01,dot(leafSight.xyz,leafSight.xyz));
   if(leafSight.w>0.&&along>0.&&along<.97&&smoothstep(.75,1.7,length(-vViewPosition-leafSight.xyz*along))<n)discard;}`)
 }
}
function cityMaterials(materials,texFor){
 avenueMaterials(materials,texFor);
 const T=THREE;
 for(const name of ['cityWall0','cityWall1','cityWall2','cityWall3','cityWall4','cityWall5','cityWall6','cityWall7','cityWall8','cityWall9','cityCurb','busLane','citySigns','citySignal','placeSigns','platan0','platan1','platan2','platan3','platan4']){
  const leaf=name.startsWith('platan'),glass=name==='cityWall3',map=texFor(name,!leaf);
  const common={map,vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide};
  if(leaf){
   materials[name]=new T.MeshLambertMaterial({...common,alphaTest:.36,color:0x9ea180,emissiveMap:map,emissive:0x82847a});nearFade(materials[name],3.6)
  }
  else if(glass||name==='busLane')materials[name]=new T.MeshStandardMaterial({...common,roughness:glass?.24:.67,metalness:glass?.42:.036,envMapIntensity:.63});
  else materials[name]=new T.MeshLambertMaterial({...common,emissiveMap:map,emissive:name==='citySignal'?0xe5fff5:0x454242})
 }
}
function cityTree(b,x,z,h,seed,lite,kind='d'){
 if(shopSightline(x,z)||fuelSites.some(([u,v,a,w,d])=>abs(x-u)<w+1&&abs(z-v)<d*.5+5))return;
 // A solid tree may never stand in a lane, on a street or on another tree.
 if(b.streets&&(laneAt(x,z)<.35||b.streets.near(x,z).some(q=>roadDistance(q,x,z)<q.w+.25)||b.trunks.some(t=>abs(t[0]-x)<.9&&abs(t[1]-z)<.9)))return;
 const y=vakeY(x,z)-.23,r=h*(kind==='p'?.36:kind==='c'?.42:.385),leaf='platan'+({p:2,c:3,y:4}[kind]??seed%2);
 b.trunks.push([x,z,.1+h*.014,'Tree']);
 for(let j=0;j<(lite?2:3);j++){
  const a=seed*.79+j*PI/(lite?2:3),dx=cos(a)*r,dz=sin(a)*r;
  const P=(s,t)=>[x+s*dx,y+t*h,z+s*dz];
  b.quad(leaf,P(-1,0),P(1,0),P(1,1),P(-1,1),0,0,1,1,.91+.09*sin(seed))
 }
 if(lite){
  const P=(u,v)=>[x+u*r,vakeY(x+u*r,z+v*r)+.066,z+v*r];
  b.quad('leafshadow',P(-1,-1.4),P(1.9,-1.4),P(1.9,1.01),P(-1,1.01),0,0,1,1,.72)
 }
}
// The survey gives a height, not a style. Ornate stucco suits the four to
// seven floor streets, panel blocks the eight to ten, new towers the rest.
function wallStyle(levels,h,seed){
 const pick=h>52?[1,7,1]:levels>10?[1,7,2,1,9]:levels>7?[2,9,6,2,1,7]:levels>3?[0,8,2,5,4,0,6,9,0,5,2]:[5,8,0,4,6];
 return 'cityWall'+pick[seed%pick.length]
}
function cityWall(b,data,rand,lite,streets){
 const [levels,...pts]=data;
 const n=pts.length,first=pts[0],second=pts[1];
 const info=blockRecords.get(data);
 const h=(levels||(info?4:floor(rand(3,9))))*3.19+.94,base=vakeY(first,second);
 const tone=info?1:rand(.78,1.04),material=info?wallFinish(info,h):wallStyle(levels||4,h,floor(abs(first*3+second*7))),foot=info?'stone':['stone','avStone','stucco','stone','concrete','avStone'][floor(abs(first+second*3))%6];
 const roof=base+h;
 let winding=0,top=roof;
 const ring=[];
 for(let i=0;i<n;i+=2){ring.push([pts[i],pts[i+1]]);winding+=pts[i]*pts[(i+3)%n]-pts[i+1]*pts[(i+2)%n]}
 const retail=first> -381&&first< -257&&second>95&&second<139||['-637/275','-814/214','-637/268','-836/269','-1526/-1','-764/322','-723/305','-876/386','-1484/225'].includes(blockKey(data));
 for(let i=0;i<n;i+=2){
  const x=pts[i],z=pts[i+1],X=pts[(i+2)%n],Z=pts[(i+3)%n];
  const w=hypot(X-x,Z-z),y=vakeY(x,z),Y=vakeY(X,Z);
  if(w<.04)continue;
  const high=max(roof,y+4.8,Y+4.8),row=max(.25,Math.round((high-base-3.8)/3.2)*.25);
  b.quad(material,[x,y+3.8,z],[X,Y+3.8,Z],[X,high,Z],[x,high,z],0,0,max(.25,Math.round(w/3.93)*.25),row,tone);
  top=max(top,high);
  if(!info&&!lite&&levels<=3&&w>2.9)houseWindows(b,x,z,X,Z,w,h,winding,i);
  if(!lite&&w>4.2){
   const u=(Z-z)/w*.15*Math.sign(winding),v=(x-X)/w*.15*Math.sign(winding);
   b.quad('concrete',[x+u,high-.3,z+v],[X+u,high-.3,Z+v],[X+u,high+.09,Z+v],[x+u,high+.09,z+v],0,0,w/3,.17,tone*.85)
  }
  if(!retail&&w>6.7&&h>5.9&&abs(y-Y)<3.21)streetFront(b,streets,x,z,X,Z,w,high-max(y,Y),winding,lite);
  if(retail&&w>4.2){
   b.quad('avGlass1',[x,y-.49,z],[X,Y-.49,Z],[X,Y+3.8,Z],[x,y+3.8,z],0,0,w/18,.423,.89);
   const s=Math.sign(winding),a=(Z-z)/w*.21*s,d=(x-X)/w*.21*s;
   const P=(u,v)=>[mix(x,X,u)+a,mix(y,Y,u)+v,mix(z,Z,u)+d];
   b.quad('avInk',P(0,3.55),P(1,3.55),P(1,3.85),P(0,3.85));
   for(let k=0;k<w-.49;k+=3.3)b.quad('avSteel',P(k/w,-.29),P((k+.17)/w,-.29),P((k+.17)/w,3.64),P(k/w,3.64))
  }else{
   b.quad(foot,[x,y-.51,z],[X,Y-.51,Z],[X,Y+3.8,Z],[x,y+3.8,z],0,0,w/5.41,1,.86);
   if(!lite&&w>4.3&&(info||levels>3))groundFloor(b,x,z,X,Z,w,winding,floor(abs(x*2+Z*9)),w>6.7,edgeHasShop(x,z,X,Z))
  }
 }
 if(info)planCap(b,'slate',planLoop(info.osm),roof);
 else surveyRoof(b,ring,roof,top,levels||4,lite,roofOf(data))
}
// Match the paved junction to the same surface used for tyre contact.
function cityApron(b,n,lite){
 const rad=n.pad,m=n.radius?16:lite?5:8;
 const at=(u,z,h=-.021)=>[n.x+u,vakeY(n.x+u,n.z+z)+h,n.z+z];
 const w=i=>rad*sqrt(max(0,1-(2*i/m-1)**2));
 for(let i=0;i<m;i++){
  const z=rad*(2*i/m-1),Z=z+2*rad/m;
  b.quad('road',at(-w(i),z),at(w(i),z),at(w(i+1),Z),at(-w(i+1),Z),.072,-z/20.71,.473,-Z/20.71,1.079)
 }
 if(!n.radius)return;
 for(let i=0;i<32;i++){
  const a=TAU*i/32,A=a+TAU/32,t=(a+A)/2;
  if(n.edges.some(e=>roadDistance(e,n.x+rad*sin(t),n.z+rad*cos(t))<e.w+1.69))continue;
  const pt=(a,h,r=rad)=>at(sin(a)*r,cos(a)*r,h);
  b.quad('cityCurb',pt(a,-.32),pt(A,-.32),pt(A,.134),pt(a,.134));
  b.quad('paving',pt(a,.134),pt(A,.134),pt(A,.134,rad+1.28),pt(a,.134,rad+1.28));
  b.quad('stripe',pt(a,.016,rad-.41),pt(A,.016,rad-.41),pt(A,.016,rad-.27),pt(a,.016,rad-.27))
 }
}
function stadiumEntry(x,z){return x>1508&&x<1530&&z> -67&&z< -52||x> -1184&&x< -1042&&z>114&&z<186+(x+1100)*.127}
function nearApron(n,x,z,pad){return n.pad&&hypot(n.x-x,n.z-z)<n.pad+pad}
function cityRoad(b,e,index,streets,lite){
 for(const n of [e.u,e.v])if(n.pad&&n.edges[0]===e)cityApron(b,n,lite);
 if(e.avenue)return avenueRoad(b,e,streets,lite);
 const w=e.w,L=e.length,artery=w>5,dual=artery&&!!e.one&&e.name==='Chavchavadze Ave';
 const rand=rng(98234+index*8135);
 const P=(u,d,v=0)=>{
  const x=e.x+e.a*u+e.b*d,z=e.z-e.b*u+e.a*d;return [x,vakeY(x,z)+v,z]
 };
 const band=(mat,u,v,s,t,y,rep,bright=1,offset=0,U=0,V=1)=>{
  b.quad(mat,P(u,s,y),P(v,s,y),P(v,t,y),P(u,t,y),U,offset-s/rep,V,offset-t/rep,bright)
 };
 const atRoad=(x,z,pad)=>streets.near(x,z).some(q=>q!==e&&roadDistance(q,x,z)<q.w+pad||nearApron(q.u,x,z,pad+.52)||nearApron(q.v,x,z,pad+.52));
 const busy=(d,side,pad)=>{const [x,z]=streetPoint(e,d,side*(w+pad));return atRoad(x,z,pad-.12)};
 const m=Math.ceil(L/(lite?7:4)),len=L/m,base=-(e.x*e.b+e.z*e.a);
 const hillside=e.name==='Turtle Lake Ascent';
 const wide=w>4.4,ground=.003*(index%3)+(artery?.006:0);
 const junction=n=>n.edges.length>=3;
 const crossing=!e.marked&&junction(e.u)&&wide&&L>24;
 const left=dual?-w+3.09:-w;
 for(let j=0;j<m;j++){
  const from=len*j,to=from+len,k=(from+to)*.5;
  const s=j?from:from-.56,t=j<m-1?to:to+.56;
  const laneMiddle=(left+w)*.5;
  band('road',-w,laneMiddle,s,t,ground,20.71,1.079,base/20.71,.072,.473);
  band('road',laneMiddle,w,s,t,ground,20.71,1.10,base/20.71,.537,.927);
  if(dual&&k>1.1){
   b.quad('busLane',P(-w+.16,s,.021),P(left,s,.021),P(left,t,.021),P(-w+.16,t,.021),0,(s-base)/26,1,(t-base)/26);
   band('stripe',left-.063,left+.056,s,t,.033,4,.91)
  }
  if((!junction(e.u)||k>8)&&(!junction(e.v)||k<L-8)){
   if(wide||!e.one&&!sharedLane(e)){
    const mid=(left+w)*.5;
    const start=floor((from-base)/7)*7+base;
    for(let a=start;a<=to;a+=7)if(a+2.86>from)band('stripe',mid-.069,mid+.069,max(from,a),min(to,a+2.86),.041,4,.97);
    if(w>8)for(const l of [-4.21,4.21])band('stripe',l-.064,l+.064,from,min(to,from+2.15),.041,4,.95)
   }
  }
  for(const side of [-1,1]){
   if(busy(k,side,.27))continue;
   const u=side*w,outer=u+side*(artery?4.68:2.67);
   if(hillside){
    band('paddock',u,u+side*1.1,s,t,-.025,4.3,.85);
    band('stripe',u-side*.4,u-side*.28,from,to,.04,4,.89);
    if(busy(k,side,1.45))continue;
    const f=u+side*.65;
    b.quad('metal',P(f,s,.42),P(f,t,.42),P(f,t,.71),P(f,s,.71),0,0,(t-s)*.27,1,.84);
    b.quad('steel',P(f,s,.73),P(f,t,.73),P(f+.13*side,t,.73),P(f+.13*side,s,.73));
    const [x,z]=streetPoint(e,k,f+.13*side),p=mountFrame(x,z,e.angle,vakeY(x,z));
    b.post('metal',p,0,1.26,.14,-.47,.15);
    if(j%3===0&&!lite)b.post('amber',p,0,.13,.155,.75,.16);
    continue
   }
   // Stop the pavement before any crossing lane, even where it joins at a shallow angle.
   let depth=abs(outer-u);
   for(const d of [s+.16,k,t-.16]){
    for(const pad of [.33,1.48,2.69,4.61]){
     if(pad>depth)break;
     const [x,z]=streetPoint(e,d,side*(w+pad));
     if(streets.near(x,z).some(q=>q!==e&&q.i!==e.i&&roadDistance(q,x,z)<q.w+.33)){
      depth=pad<=.34?0:max(.16,pad-1.23);break
     }
    }
   }
   if(!depth)continue;
   band('paving',u,u+side*depth,s,t,.115,4.1,.94);
   b.quad('cityCurb',P(u,s,-.14),P(u,t,-.14),P(u,t,.13),P(u,s,.13),0,0,len*.68,1,.81);
   band('cityCurb',u,u+side*.19,s,t,.132,1.41);
   if(wide)band('stripe',u-side*.4,u-side*.3,from,to,.036,4,.87);
   if(!lite)band('road',u-side*.31,u,s,t,.023,20.71,.8,0,.1,.13)
  }
 }
 if(crossing){
  const d=artery?11:8.1;
  for(let i=-w+.53;i<w-.15;i+=.97)band('stripe',i,i+.47,d,d+2.96,.058,5,1.09);
  band('stripe',-w+.26,w-.26,d+3.93,d+4.23,.054,1,.91)
 }
 function fixture(d,side,signal,sign){
  const [x,z]=streetPoint(e,d,(w+.77)*side);
  if(atRoad(x,z,.41)||stadiumEntry(x,z)||bespokeLot(x,z))return;
  const p=mountFrame(x,z,e.angle+(side<0?PI:0),vakeY(x,z));b.trunks.push([x,z,.09,'Lamp post']);
  const pt=(u,h,s=0)=>point(p,u,h,s);
  b.post('metal',p,0,signal?4.78:8.14,.114,0,.114,.66);
  if(signal){
   b.post('slate',p,0,1.14,.412,3.55,.24);
   b.quad('citySignal',pt(-.18,3.59,-.13),pt(.18,3.59,-.13),pt(.18,4.67,-.13),pt(-.18,4.67,-.13));
  }else if(!lite||artery){
   b.post('metal',p,-.944,.097,2.02,8.04,.11,.7);
   b.post('lamp',p,-1.87,.113,.877,7.966,.27);{const q=pt(-1.87,0);lampPool(b,q[0],q[2],7.9,lite)}
  }
  if(sign!==null){
   const i=sign,u=.5*(i%2),v=.75-.25*floor(i/2);
   b.quad('citySigns',pt(-1.22,2.51,-.17),pt(1.79,2.51,-.17),pt(1.79,3.26,-.17),pt(-1.22,3.26,-.17),u+.001,v+.001,u+.499,v+.249,1.1);
   if(!lite)b.post('metal',p,.285,.745,3,2.51,.059,.62)
  }
 }
 if(sharedLane(e))return;
 if(L>14.2&&!hillside){
  const sign=e.name==='Round Garden'?2:e.name==='Paliashvili St'?5:e.name==='Abashidze St'?4:
   e.name==='Chavchavadze Ave'?(e.x< -490?0:e.x>501&&e.x<950?3:1):null;
  if(wide||L>48)fixture(L-min(13,L*.32),1,junction(e.v)&&wide,L>40||index%5===0||e.x===-713.4||e.x===-684.8?sign:null);
  if(!e.one&&L>49)fixture(13,-1,junction(e.u)&&wide,null)
 }
}
const CITY_TILE=112;
function districtIndex(r){
 if(r.district)return r.district;
 const tiles=r.district=new Map();
 function layer(x,z){
  const key=floor(x/CITY_TILE)*4096+floor(z/CITY_TILE);
  if(!tiles.has(key))tiles.set(key,{roads:[],walls:[]});
  return tiles.get(key)
 }
 r.streets.edges.forEach((e,i)=>layer((e.x+e.X)*.5,(e.z+e.Z)*.5).roads.push(i));
 for(const a of VakeMap.blocks)layer(a[1],a[2]).walls.push(a);
 for(let i=0;i<cityLocations.length;i++){
  if([0,1,7,8,9,10,12,13,17,19].includes(i))continue;
  const pos=r.streets.place(i),[,,,dir,street]=cityLocations[i];
  const dx=cos(pos.angle),dz=-sin(pos.angle);
  let found=false;
  for(const offset of [14,19,7,23,0,-8,-17,33]){
   if(found)break;
   const x=pos.x-dz*offset,z=pos.z+dx*offset;
   const hit=r.streets.closest(x,z,pos.angle,true,street,dir);
   const e=hit.edge,angle=cos(e.angle-pos.angle)>0?e.angle:e.angle+PI;
   for(const side of [1,-1]){
    const u=hit.cx+cos(angle)*side*(e.w+2.06),v=hit.cz-sin(angle)*side*(e.w+2.06);
    if(r.streets.near(u,v).some(q=>roadDistance(q,u,v)<q.w+1.48))continue;
    (layer(u,v).labels??=[]).push({i,p:mountFrame(u,v,angle,vakeY(u,v))});found=true;break
   }
  }
 }
 const near=[];
 for(const [x,z] of VakeMap.zebra){
  const hit=r.streets.closest(x,z);
  if(hit.edge.avenue)continue;
  if(hit.d>1||near.some(v=>hypot(v.x-x,v.z-z)<8.7))continue;
  near.push({x,z});(layer(x,z).crossings??=[]).push({e:hit.edge,d:hit.along});
  hit.edge.marked=true
 }
 for(const bay of VakeMap.bays){
  const [x,z]=bay;
  (layer(x,z).bays??=[]).push(bay)
 }
 for(const path of VakeMap.paths){
  for(let n=1;n<path.length;n++){
   const [x,z]=path[n-1],[X,Z]=path[n],u=(x+X)*.5,v=(z+Z)*.5;
   if(u>-1068&&u< -962&&v> -46&&v<80||v< -969&&inTurtleLake(u,v)||u>-816&&u< -241&&v>140&&v<230||hypot(u+1140,v+23)<96)continue;
   const cell=layer(u,v);
   (cell.paths??=[]).push([x,z,X,Z])
  }
 }
 surveyIndex(layer,r.streets);groundsIndex(layer);detailIndex(layer);
 for(const park of VakeMap.green){
  const xs=park.map(q=>q[0]),zs=park.map(q=>q[1]),mx=min(...xs),Mz=max(...zs);
  for(let x=floor(mx/CITY_TILE);x<=floor(max(...xs)/CITY_TILE);x++)
   for(let z=floor(min(...zs)/CITY_TILE);z<=floor(Mz/CITY_TILE);z++){
    const cell=layer((x+.5)*CITY_TILE,(z+.5)*CITY_TILE);
    (cell.parks??=[]).push(park)
   }
 }
 return tiles
}
function cityBlock(r,i,j,lite){
 const work=cityBlockWork(r,i,j,lite);let step;
 while(!(step=work.next()).done);
 return step.value
}
// The same square in small steps, so a phone can build it between frames.
function* cityBlockWork(r,i,j,lite){
 const x0=i*CITY_TILE,z0=j*CITY_TILE,key=i*4096+j;
 const b=new MountainBatch(),data=districtIndex(r).get(key),rngCell=rng(653742+37*key);
 b.streets=r.streets;
 const n=lite?6:10,step=CITY_TILE/n;
 const urban=(x,z)=>!data?.parks?.some(p=>inCityPolygon(p,x,z))&&z<360&&z> -562&&(x> -521||z>185)&&!(x>614&&x<1313&&z>14)&&!(x>1270&&z>94)&&!(x>2190&&z> -285);
 const floorPoint=(x,z)=>[x,vakeY(x,z)-.32,z];
 for(let a=0;a<n;a++)for(let c=0;c<n;c++){
  const x=x0+a*step,z=z0+c*step;
  const city=urban(x,z),s=city?5.7:8.11;
  b.quad(city?'paving':'grass',floorPoint(x,z),floorPoint(x+step,z),floorPoint(x+step,z+step),floorPoint(x,z+step),x/s,z/s,(x+step)/s,(z+step)/s,city?.76:.94)
 }
 if(data){
  for(const [x,z,a] of data.bays||[]){
   const Q=(u,d,h)=>{const X=x+u*cos(a)+d*sin(a),Z=z-u*sin(a)+d*cos(a);return [X,vakeY(X,Z)+h,Z]};
   b.quad('tarmac',Q(-1.44,-2.91,.064),Q(1.44,-2.91,.064),Q(1.44,2.91,.064),Q(-1.44,2.91,.064),0,0,.5,1,.95);
   for(const u of [-1.36,1.27])b.quad('stripe',Q(u,-2.61,.092),Q(u+.086,-2.61,.092),Q(u+.086,2.61,.092),Q(u,2.61,.092),0,0,.45,1,.86)
  }
  yield;groundsTile(b,data,lite);yield;
  for(const path of data.paths||[])sidePath(b,path,r.streets,lite);
  for(const ix of data.roads){cityRoad(b,r.streets.edges[ix],ix,r.streets,lite);yield}
  for(const a of data.walls){
   yield;
   if(mappedBuilding(b,a,lite)||avenueBuildings(b,a,lite)||venueReplace(a))continue;
   if(a[2]< -592&&a[1]< -300){
    hillsideHouse(b,a,lite)
   }else cityWall(b,a,rngCell,lite,r.streets)
  }
  for(const mark of data.labels||[])destinationBoard(b,mark);
  yield;surveyTile(b,data,r.streets,lite);yield;detailTile(b,data,r.streets,lite);if(!lite)numberPlates(b,key);publicArt(b,key,lite);yield
 }
 if(i>=-7&&i<=-3&&j===1)avenueStreetFurniture(b,i,lite);
 if(i===-7&&j===0)memorialWalk(b,lite);
 if(i===-3&&j===1)axisTowers(b,lite);
 yield;frontageTile(b,i,j,lite);
 yield;mixedFronts(b,i,j,lite);
 yield;retailBlock(b,i,j,lite);
 yield;venueBlock(b,i,j,lite);yield;
 if(i===-10&&j===1)stadiumGates(b,lite);
 if(i===-11&&j===-1)meskhiArena(b,lite);
 if(i>=-13&&i<=-8&&j>=-2&&j<=2)stadiumDistrict(b,i,j,lite);
 if(i===-5&&j===-10)turtleLake(b,lite);
 if(i>=-7&&i<=-5&&j>=-9&&j<=1)lakeTram(b,i,j,lite);
 yield;canopyTrees(b,key,r.streets,lite);yield;
 if(data){
  for(const {e,d} of data.crossings||[]){
   const at=(u,v)=>{const [x,z]=streetPoint(e,d+v,u);return [x,vakeY(x,z)+.073,z]};
   for(let u=-e.w+.45;u<e.w-.55;u+=.95)b.quad('stripe',at(u,-1.75),at(u+.48,-1.75),at(u+.48,1.75),at(u,1.75),0,0,1,1,1.12)
  }
 }
 if(i===11&&j===-3){
  const x=1242,z=-301;
  for(let t=0;t<6;t++){
   const q=avenuePart(b,x,z,PI*t/3);
   for(let u=0;u<5;u++){
    const pt=(a,d)=>{const [X,,Z]=q.at(a,0,5+d*3.58);return [X,vakeY(X,Z)+.217,Z]};
    b.quad('avPavement',pt(-1.15,u),pt(1.15,u),pt(1.15,u+1),pt(-1.15,u+1))
   }
   q.box('wood',4,.53,14,2.71,.14,.62);
   for(const u of [3,5])q.box('avInk',u,0,14,.1,.56,.57)
  }
  for(let t=0;t<32;t++){
   const v=t*PI/16,P=(a,s)=>[x+cos(a)*s,vakeY(x+cos(a)*s,z+sin(a)*s)+.08,z+sin(a)*s];
   b.quad('grass',P(v,0),P(v,24),P(v+PI/16,24),P(v,0),0,0,3,2);
   for(let r of [5.41,11.96,22.53]){
    const q=(a,r,y)=>{const p=P(a,r);p[1]+=y;return p};
    b.quad(r<6?'avAqua':'avPavement',q(v,r<6?0:r-2,.11),q(v,r,.09),q(v+PI/16,r,.09),q(v+PI/16,r<6?0:r-2,.11));
    b.quad('avStone',q(v,r,.06),q(v,r,.55),q(v+PI/16,r,.55),q(v+PI/16,r,.06))
   }
   if(t%2===0)cityTree(b,x+cos(v)*18,z+sin(v)*18,9+(t%5),t/2,lite)
  }
 }
 return b
}
function vakeTiles(r,stage,rear=false){
 if(!rear)updatePlaza(stage,r);
 const p=r.vista?{x:eye.focus[0],z:eye.focus[2]}:r.you.ground,i=floor(p.x/CITY_TILE),j=floor(p.z/CITY_TILE),lite=!stage;
 const keep=new Set(),cache=stage?stage.chunks:(r.lite??=new Map());
 const radius=r.vista===1&&(r.landmark===8||r.landmark===6||r.landmark===1||r.landmark===undefined)?421:lite?(rear?164:software?245:304):stage.compact?(stage.quality>2?250:342):396;
 // A phone that struggles gives up distant shadows before anything else.
 const shade=stage?.compact&&!r.vista?[130,130,100,72,58][stage.quality]:147;
 // While driving, only one far square per frame gets full detail. The far city
 // covers the rest, so nothing stutters or appears out of nowhere.
 const calm=stage&&!r.vista&&cache.size>12,later=[];
 const n=max(Math.ceil(radius/CITY_TILE),!rear&&abs(i+11)<=5&&abs(j+1)<=5?abs(i+11):0,!rear&&i>=-8&&i<=1&&j>=-2&&j<=4?abs(-3-i):0);
 for(let a=i-n;a<=i+n;a++)for(let z=j-n;z<=j+n;z++){
  const k=a*4096+z,x=(a+.5)*CITY_TILE-p.x,y=(z+.5)*CITY_TILE-p.z,d=hypot(x,y);
  const forward=x*eye.b+y*eye.a,special=(a===-3&&z===1||a===-11&&z===-1||a===-5&&z===-10)&&d<((a===-3||a===-11)&&!rear?552:lite?357:550);
  if(!special&&(d>radius+21||!r.vista&&d>(rear?129:178)&&forward< -94))continue;
  // The roof and the historic block span two grid squares. The plaza
  // and the tree-lined walk also extend beyond their tile origins.
  const parkFront=d<250&&(a===-8&&z===1||a===-7&&(z===1||z===0)||a===-6&&z===2);
  if(lite&&!special&&!parkFront&&(!r.vista||inParkShot(r))&&(forward< -91||abs(x*eye.a-y*eye.b)>111+max(0,forward)*W/(1.81*eye.f)))continue;
  keep.add(k);
  let batch=cache.get(k);
  if(!batch){
   if(calm&&d>(stage.work?.k===k?95:130)){later.push([d-(forward>0?60:0),a,z,k]);continue}
   batch=cityTileAdd(r,stage,cache,a,z,k,lite)
  }
  if(lite)projectTerrain(batch,d<126,true);
  else{
   batch.visible=true;batch.cast=d<(r.vista?195:shade);batch.far=d<144?0:1
  }
 }
 if(later.length){
  // Finish the square in hand first, then take the nearest.
  if(!stage.work||!later.some(q=>q[3]===stage.work.k)){
   later.sort((a,b)=>a[0]-b[0]);
   const [,a,z,k]=later[0];stage.work={k,a,z,steps:cityTileSteps(r,stage,cache,a,z,k)}
  }
  const stop=performance.now()+(stage.compact?2.2:4);
  do{if(stage.work.steps.next().done){stage.work=null;break}}while(performance.now()<stop)
 }
 if(!rear)for(const [k,b] of cache)if(!keep.has(k)){
  const u=Math.round(k/4096);
  if(abs(u-i)<=n&&abs(k-u*4096-j)<=n){
   if(stage)b.visible=false;continue
  }
  if(stage)stage.pool.remove(b);
  cache.delete(k)
 }
 if(stage&&!rear){farCity(stage,r,cache);stage.pool.settle()}
}
function cityTileAdd(r,stage,cache,a,z,k,lite){
 if(stage){
  const steps=stage.work?.k===k?stage.work.steps:cityTileSteps(r,stage,cache,a,z,k);
  if(stage.work?.k===k)stage.work=null;
  while(!steps.next().done);
  return cache.get(k)
 }
 const batch=cityBlock(r,a,z,lite);
 plantTrunks(r,k,batch.trunks);cache.set(k,batch);return batch
}
function* cityTileSteps(r,stage,cache,a,z,k){
 const batch=yield* cityBlockWork(r,a,z,false),tile=stage.pool.tile((a+.5)*CITY_TILE,(z+.5)*CITY_TILE,1);
 try{for(const [name,data] of batch.layers){stage.pool.put(tile,name,data);yield}}
 finally{if(cache.get(k)!==tile&&tile.ranges.length<batch.layers.size)stage.pool.remove(tile)}
 plantTrunks(r,k,batch.trunks);curbCars(r,k,batch.trunks);cache.set(k,tile)
}
function cityStage(stage,r){
 if(stage.environment!==r){
  stage.clearWorld();stage.environment=r;stage.garage.visible=false;stage.face=-1
 }
 stage.pool??=new CityPool(stage);stage.pool.begin();
 stage.materials.ocean.uniforms.clock.value=r.clock%3600;
 vakeTiles(r,stage);drawCurbCars(stage,r);drawPeople(stage,r);jobStage(stage,r)
}
function waitingShelter(b,p,lite){
 // Steel posts, a cantilevered roof, backlit timetable and a timber bench.
 const at=(u,y,z)=>point(p,u,y,z);
 for(let z of [-2.62,0,2.62])b.post('metal',{...p,x:p.x+p.f*z,z:p.z+p.r*z},.77,2.92,.082,.04,.094,.54);
 b.post('slate',p,0,.18,2.22,2.86,5.88);
 b.post('cityWall3',p,.84,2.5,.05,.34,5.22,.62);
 b.post('wood',p,.29,.1,.492,.57,4.93);
 b.post('metal',p,.38,.51,.14,.1,3.38);
 if(!lite){
  b.post('lamp',p,-.98,.052,.05,2.86,5.8);
  b.post('metal',{...p,x:p.x-2.54*p.f,z:p.z-2.54*p.r},-.05,2.04,1.57,.49,.104,.8);
  b.quad('citySigns',at(-.81,2.04,-2.62),at(.72,2.04,-2.62),at(.72,2.419,-2.62),at(-.81,2.419,-2.62),0,0,.5,.25);
  b.quad('cityWall0',at(-.76,.61,-2.616),at(.68,.61,-2.616),at(.68,1.99,-2.616),at(-.76,1.99,-2.616),0,0,.5,.5,.75)
 }
}

// Position boards off the carriageway and print both faces for two-way streets.
function destinationBoard(b,{i,p}){
 for(const l of [-1.02,1.02])b.post('metal',p,l,3.68,.092,-.37);
 const U=i%4*.25,V=(5-floor(i/4))/6;
 b.post('slate',p,0,1.8,3.58,2,.115);
 for(const s of [-1,1]){
  const at=(x,h)=>point(p,x*s,h,-.081*s);
  b.quad('placeSigns',at(-1.75,2.025),at(1.75,2.025),at(1.75,3.775),at(-1.75,3.775),U+.0005,V+.0005,U+.2495,V+1/6-.0005,1.25)
 }
}
function hillsideHouse(b,a,lite){
 const X=[],Z=[];
 for(let i=1;i<a.length;i+=2){X.push(a[i]);Z.push(a[i+1])}
 const x=(min(...X)+max(...X))*.5,z=(min(...Z)+max(...Z))*.5;
 const w=max(4,min(19,(max(...X)-min(...X))*.79)),d=max(4,min(17,(max(...Z)-min(...Z))*.81));
 const h=3.48+(a[0]>1?2.35:0),p=mountFrame(x,z,.17*sin(x),vakeY(x,z)),at=(u,v,t)=>point(p,u,v,t);
 if(inTurtleLake(x,z))return;
 b.post('stone',p,0,3.45,w,-2.6,d,.75);
 b.post('wood',p,0,h,w,.72,d,.82);
 const W=w*.5+.97,D=d*.5+.86,H=h+1+W*.48;
 for(const s of [-1,1]){
  b.quad('tile',at(W*s,h+.53,-D),at(W*s,h+.53,D),at(0,H,D),at(0,H,-D),0,0,d*.27,2);
  b.quad('wood',at(-W,h+.53,D*s),at(W,h+.53,D*s),at(0,H,D*s),at(0,H,D*s),0,0,2,1,.86);
  for(const side of [-1,1]){
   const f=(k,l)=>at(w*.23*side+k,l,s*(d*.5+.02));
   b.quad('navy',f(-.69,1.47),f(.69,1.47),f(.69,3.1),f(-.69,3.1));
   if(!lite){
    b.quad('chalk',f(-.77,1.36),f(.77,1.36),f(.77,1.48),f(-.77,1.48));
    b.post('wood',mountFrame(x+w*.4*side,z+s*(d*.5+.62),0,p.y),0,h+.92,.18,-.26)
   }
  }
 }
}
function inTurtleLake(x,z){
 if(x< -647||x> -279||z< -1164||z> -979)return false;
 const pts=VakeMap.lake;let inside=false;
 for(let i=1;i<pts.length;i++){
  const [a,b]=pts[i-1],[c,d]=pts[i];
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
 }
 return inside
}
function turtleLake(b,lite){
 const shore=VakeMap.lake,H=100.84;
 const at=([x,z],f=0,y=H)=>[x+(x+468)*f,y,z+(z+1062)*f];
 for(let i=1;i<shore.length;i++){
  const a=shore[i-1],d=shore[i],o=[-468,H,-1062];
  b.quad('ocean',o,at(a),at(d),o,0,0,8,8);
  b.quad('gravel',at(a,-.012,H-.12),at(d,-.012,H-.12),at(d,.036,H+.25),at(a,.036,H+.25),0,0,5,1,.85)
 }
 for(const [x,z,a] of [[-586,-1012,.45],[-529,-1001,.18],[-443,-986,-.17]]){
  const p=mountFrame(x,z,a,H);
  for(let j=0;j<3;j++){
   const q=(u,d)=>point(p,u,.66,-d-8*j);
   b.quad('wood',q(-1.48,0),q(1.48,0),q(1.48,8),q(-1.48,8),0,0,2,5);
   for(const s of [-1,1])b.post('wood',mountFrame(q(s*1.43,7)[0],q(s*1.43,7)[2],a,H),0,1.64,.21,-.34)
  }
 }
 if(!lite)for(let i=0;i<9;i++){
  const p=mountFrame(-558+i*16,-1049-43*sin(i*1.26)**2,.31+i*1.41,H);
  b.post(i%2?'chalk':'oxide',p,0,.49,1.46,-.13,3.55);
  b.post('wood',p,0,.18,1.15,.35,2.6);
  b.post('chalk',p,0,.27,1.22,.45,.35)
 }
}
function lakeTram(b,i,j,lite){
 const line=VakeMap.rail[0];if(!line)return;
 const within=(x,z)=>floor(x/CITY_TILE)===i&&floor(z/CITY_TILE)===j;
 const anchor=k=>[line[k][0],vakeY(...line[k])+(k===1?38:11),line[k][1]];
 for(let k=0;k<line.length;k++){
  const [x,y,z]=anchor(k);
  if(within(x,z)&&k!==line.length-1){
   const p=mountFrame(x,z,.14,vakeY(x,z));
   if(k===1){
    b.post('metal',p,0,39,1.2,-.5);
    b.post('steel',p,0,1.3,7.5,37)
   }else{
    for(const s of [-1,1])b.post('concrete',p,4.3*s,11.8,.6,-.2,4.6);
    b.post('wood',p,0,2.4,11.8,9.52,8.3);
    b.post('slate',p,0,.48,13.5,11.92,9.2)
   }
  }
  if(k===0)continue;
  const [a,h,d]=anchor(k-1),at=(t,u=0,v=0)=>[mix(a,x,t)+u,mix(h,y,t)-sin(t*PI)*6+v,mix(d,z,t)];
  for(let m=0;m<22;m++){
   const t=m/22,T=(m+1)/22,[X,Y,Z]=at(t);
   if(!within(X,Z))continue;
   for(const u of [-2.5,2.5])b.quad('slate',at(t,u),at(T,u),at(T,u,.111),at(t,u,.111),0,0,1,1,.62);
   if(m===4||m===17){
    const p=mountFrame(X+(m===4?2.5:-2.5),Z,.14,Y);
    b.post('metal',p,0,1.52,.16,-1.52);
    b.post('oxide',p,0,.92,2.51,-3.95,3.44);
    b.post('navy',p,0,1.46,2.45,-3.03,3.38);
    b.post('chalk',p,0,.22,2.57,-1.65,3.58)
   }
  }
 }
}
// An open bowl with terraced seating, roof trusses and four floodlight towers.

