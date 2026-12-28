
"use strict";
// North-up maps use the same metre grid and destination anchors as the car.
// Bake a local crop for the moving display. The full map stays vector-based.
const mapSymbols={
 Parks:['#77e3ae','M12 2 5 11h3l-5 6h18l-5-6h3L12 2ZM12 17v5'],
 Sport:['#ffb971','M4 4h16v3c0 7-3 9-8 10-5-1-8-3-8-10V4ZM4 6H1q0 6 5 6m14-6h3q0 6-5 6M12 17v4m-5 0h10'],
 Culture:['#b8aeff','M2 8 12 2l10 6H2Zm4 3v7m6-7v7m6-7v7M2 21h20'],
 City:['#83ceff','M3 21V8h8v13m0-17h9v17H2M7 12v1m0 3v1m8-9v1m0 3v1m0 3v1'],
 Shops:['#f5a6cb','M4 8h16l1 13H3L4 8Zm4 3V6a4 4 0 0 1 8 0v5'],
 Fuel:['#ffd063','M2 21h13M4 21V4q0-1 1-1h7q1 0 1 1v17M4 10h9m0 3h2q2 0 2 2v2a2 2 0 0 0 4 0V8l-4-4m4 6h-3V6'],
 Pin:['#ff956a','M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12Zm3-12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'],
 find:['','M17 10a7 7 0 1 0-14 0 7 7 0 0 0 14 0Zm-2 5 6 6'],
 fit:['','M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5'],
 car:['','M19 12a7 7 0 1 0-14 0 7 7 0 1 0 14 0ZM12 2v3m10 7h-3m-7 10v-3M2 12h3m9 0a2 2 0 1 0-4 0 2 2 0 1 0 4 0Z'],
 go:['','m4 11 16-7-7 16-2-7-7-2Z'],
 add:['','M12 5v14M5 12h14'],minus:['','M5 12h14'],
 back:['','m9 5-7 7 7 7M2 12h19']
};
let mapShapes;
function atlasShapes(){
 if(mapShapes)return mapShapes;
 const polygons=groups=>{
  const path=new Path2D();
  for(const pts of groups){
   path.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)path.lineTo(...pts[i])
  }return path
 };
 const contours=[new Path2D(),new Path2D()];
 for(let j=0;j<VakeTerrain.length-1;j++)for(let i=0;i<VakeTerrain[j].length-1;i++){
  const v=[VakeTerrain[j][i],VakeTerrain[j][i+1],VakeTerrain[j+1][i+1],VakeTerrain[j+1][i]],a=[0,1,1,0],b=[0,0,1,1];
  for(let h=Math.ceil(min(...v)/100)*100;h<max(...v);h+=100){
   const shape=contours[h%500?0:1];let pen=false;
   for(let k=0;k<4;k++){
    const t=(k+1)%4;if((v[k]>h)===(v[t]>h))continue;
    const f=(h-v[k])/(v[t]-v[k]);
    const x=(i+mix(a[k],a[t],f))*40-2240,z=(j+mix(b[k],b[t],f))*40-1400;
    if(pen)shape.lineTo(x,z);else shape.moveTo(x,z);pen=!pen
   }
  }
 }
 const blocks=[new Path2D(),new Path2D(),new Path2D()];
 for(const p of VakeMap.blocks){
  const shape=blocks[p[0]>8?2:p[0]>4?1:0];shape.moveTo(p[1],p[2]);
  for(let i=3;i<p.length;i+=2)shape.lineTo(p[i],p[i+1]);
  shape.closePath()
 }
 const lines=[new Path2D(),new Path2D(),new Path2D()],labelGroups=new Map(),arrows=[];
 for(const [x,z,X,Z,w,id,one] of VakeMap.roads){
  const level=w>5?2:w>4.5?1:0,shape=lines[level];
  shape.moveTo(x,z);shape.lineTo(X,Z);
  const a=(x+X)/2,b=(z+Z)/2,dx=X-x,dz=Z-z,len=hypot(dx,dz),angle=atan2(-dz,dx);
  if(one&&len>15)arrows.push([a,b,angle,len]);
  if(VakeMap.names[id]==='Vake')continue;
  if(!labelGroups.has(id))labelGroups.set(id,[]);
  labelGroups.get(id).push({x:a,z:b,len,id,level,angle:angle+(abs(angle)>PI/2?PI:0)})
 }
 const roads=[],names=[];
 for(const [id,group] of labelGroups){
  const length=group.reduce((a,l)=>a+l.len,0);
  group.sort((a,b)=>b.len-a.len);
  names.push({id,group,length});
  for(const child of group){child.length=length;roads.push(child)}
 }
 roads.sort((a,b)=>b.level-a.level||b.len-a.len);
 names.sort((a,b)=>b.length-a.length);
 return mapShapes={contours,blocks,lines,roads,names,arrows,
  green:polygons(VakeMap.green),sport:polygons(VakeMap.sport),paths:polygons(VakeMap.paths),
  river:polygons(VakeMap.river),lake:polygons([VakeMap.lake]),rail:polygons(VakeMap.rail),
  icons:Object.fromEntries(Object.entries(mapSymbols).map(([k,v])=>[k,new Path2D(v[1])]))}
}
function atlasBase(c,w,h,x,z,s,mini){
 const M=atlasShapes();
 c.fillStyle='#15262c';c.fillRect(0,0,w,h);
 c.save();c.translate(w/2,h/2);c.scale(s,-s);c.translate(-x,-z);
 const fill=(p,t)=>{c.fillStyle=t;c.fill(p)};
 const ink=(p,t,size)=>{c.strokeStyle=t;c.lineWidth=size;c.stroke(p)};
 c.lineCap=c.lineJoin='round';
 const hills=c.createLinearGradient(100,-1500,0,605);
 hills.addColorStop(0,'#24493c');hills.addColorStop(.44,'#1a3835');hills.addColorStop(.61,'#182834');hills.addColorStop(.85,'#1b2a35');hills.addColorStop(1,'#213b39');
 c.fillStyle=hills;c.fillRect(-5000,-5000,10000,10000);
 fill(M.green,'#225845');
 if(!mini){
  ink(M.contours[0],'#90bbb11a',.8/s);ink(M.contours[1],'#a5cabb26',1/s)
 }
 fill(M.sport,'#31705c');ink(M.sport,'#70b29a88',.85/s);
 ink(M.river,'#19455a',max(21,5/s));ink(M.river,'#3784aa',max(15,3/s));
 fill(M.lake,'#16618a');ink(M.lake,'#62bdd6',1.55/s);
 if(!mini&&s>.26){ink(M.paths,'#82b5ac66',max(1.43,.75/s))}
 ink(M.rail,'#080f23aa',2.65/s);
 c.setLineDash([3/s,4/s]);ink(M.rail,'#dfebe0bf',1.18/s);c.setLineDash([]);
 if(!mini&&s>.44){
  c.save();c.translate(3,-4);
  for(const shape of M.blocks)fill(shape,'#081722aa');
  c.restore()
 }
 for(let i=0;i<3;i++){
  fill(M.blocks[i],['#344655','#3d5060','#455c6d'][i]);
  if(s>1&&!mini)ink(M.blocks[i],'#8fadc94f',.82/s)
 }
 // Show the actual field south of the driveable entrance pin.
 if(abs(x+1142)<w*.5/s+210&&abs(z+24)<h*.5/s+209){
  const ring=(t,color)=>{
   c.fillStyle=color;c.beginPath();
   for(let i=0;i<meskhi.n;i++)c.lineTo(...stadiumRim(i,t));
   c.closePath();c.fill()
  };
  ring(1.03,'#0e2b30');ring(1,'#e0c6ad');ring(.92,'#b4434c');
  if(s>.31){
   c.lineWidth=1.21/s;c.strokeStyle='#ecccb995';
   for(let i=0;i<meskhi.n;i+=4){c.beginPath();c.moveTo(...stadiumRim(i,0));c.lineTo(...stadiumRim(i,.92));c.stroke()}
  }
  ring(0,'#284836');
  c.save();c.translate(meskhi.x,meskhi.z);c.rotate(-meskhi.heading);
  for(let i=0;i<2;i++){
   if(i){const q=meskhi.training;c.rotate(meskhi.heading);c.translate(q.x-meskhi.x,q.z-meskhi.z);c.rotate(-q.heading)}
   c.fillStyle='#419362';c.fillRect(-36,-55,72,110);
   if(s>.35){
    c.strokeStyle='#cbebcd';c.lineWidth=.99/s;
    c.strokeRect(-33,-52,66,104);
    for(let side of [-1,1])c.strokeRect(-19,side*52,38,-16*side);
    c.beginPath();c.moveTo(-33,0);c.lineTo(33,0);c.stroke();
    c.beginPath();c.arc(0,0,9,0,TAU);c.stroke()
   }
  }
  c.restore()
 }
 if(s>.28){
  c.save();c.fillStyle='#b7b4a5';
  c.beginPath();c.moveTo(-725,214.21);c.lineTo(-610,214.21);c.lineTo(-725,263.4);c.closePath();c.fill();
  c.beginPath();c.arc(-705,232.8,7.66,0,TAU);
  c.fillStyle='#2f9db2';c.fill();c.strokeStyle='#e1eee8';c.lineWidth=1.12;c.stroke();
  c.strokeStyle='#eabb88';c.lineWidth=1.8;c.beginPath();c.moveTo(-746,232);c.lineTo(-743,247);c.stroke();c.restore()
 }
 const width=mini?[6,8,10]:[max(7.75,2.1/s),max(9.4,2.95/s),max(11.6,3.9/s)];
 for(let i=0;i<3;i++)ink(M.lines[i],'#0d1a27',width[i]+(mini?2:2.16)/s);
 for(let i=0;i<3;i++)ink(M.lines[i],['#8095a8','#c2d0d6','#edb87c'][i],width[i]);
 if(s>.38){
  c.beginPath();for(const [u,v] of parkTransit)c.lineTo(u,v);
  c.lineWidth=max(2/s,4.8);c.strokeStyle='#bb784e';c.stroke();
  c.lineWidth=.91/s;c.strokeStyle='#ffdd87';c.setLineDash([4/s,4/s]);c.stroke();c.setLineDash([]);
  for(const [X,Z,A,W,D] of fuelSites){
   c.save();c.translate(X,Z);c.rotate(-A);c.fillStyle='#daa444';c.fillRect(-W/2,-D/2,W,D);c.restore()
  }
 }
 if(!mini&&s>1.32){
  ink(M.lines[2],'#d6955e',.89/s);
  c.strokeStyle='#264459bf';c.lineWidth=1.26/s;
  for(const [a,b,angle] of M.arrows){
   if(abs(a-x)*s>w*.5||abs(b-z)*s>h*.5)continue;
   c.save();c.translate(a,b);c.rotate(-angle);c.beginPath();c.moveTo(-2.5/s,-2.25/s);c.lineTo(1.5/s,0);c.lineTo(-2.5/s,2.25/s);c.stroke();c.restore()
  }
  c.fillStyle='#45b9ff';c.strokeStyle='#d3e8ff';c.lineWidth=1/s;
  for(const [a,b] of VakeMap.stops){c.fillRect(a-2.5/s,b-2.5/s,5/s,5/s);c.strokeRect(a-2.5/s,b-2.5/s,5/s,5/s)}
 }
 c.restore()
}
function atlasRibbon(c,line,u,v,mini){
 if(!line)return;
 c.save();c.lineCap=c.lineJoin='round';c.beginPath();
 for(const p of line)c.lineTo(u(p.x),v(p.z));
 for(const [size,color] of [[mini?15:10,'#05283d'],[mini?9:6,'#30d8fa'],[mini?2:1.7,'#c0fbff']]){
  c.strokeStyle=color;c.lineWidth=size;c.stroke()
 }
 if(!mini){
  let next=52;
  for(let i=1;i<line.length;i++){
   const A=line[i-1],B=line[i],x=u(A.x),y=v(A.z),dx=u(B.x)-x,dy=v(B.z)-y,d=hypot(dx,dy);
   if(d<.01)continue;
   while(next<d){
    c.save();c.translate(x+next*dx/d,y+next*dy/d);c.rotate(atan2(dy,dx));
    c.beginPath();c.moveTo(-3.1,-3.2);c.lineTo(1.4,0);c.lineTo(-3.1,3.2);c.strokeStyle='#05638b';c.lineWidth=2;c.stroke();c.restore();next+=91
   }
   next-=d
  }
 }
 c.restore()
}
function atlasDot(c,x,y,size,color,outline,border=1.5){
 c.beginPath();c.arc(x,y,size,0,TAU);c.fillStyle=color;c.fill();
 if(outline){c.lineWidth=border;c.strokeStyle=outline;c.stroke()}
}
function atlasDriver(c,x,y,angle,scale){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
 atlasDot(c,0,0,24,'#ff804831');
 c.beginPath();c.moveTo(0,-17);c.lineTo(12,12);c.lineTo(0,8);c.lineTo(-12,12);c.closePath();c.lineJoin='round';
 c.strokeStyle='#142232';c.lineWidth=6;c.stroke();c.strokeStyle='white';c.lineWidth=2.7;c.stroke();
 c.fillStyle='#ff6324';c.fill();c.restore()
}
function retailAddress(item){
 return item[5]==='Shops'&&item[7]||item[4].replace('Qipshidze','Kipshidze')
}
const marketBadges={Liberty:['#cc2341','L'],SPAR:['#087c54','S'],Nikora:['#a91335','N']};
function marketBadge(item){
 return item[5]==='Shops'?marketBadges[item[0].split(' ')[0]]:null
}
function badgeDot(c,x,y,radius,badge,heading,selected){
 c.save();
 c.translate(x,y);c.rotate(heading);
 atlasDot(c,0,0,radius+1.22,'#0d1926','#0a1421',1.8);
 atlasDot(c,0,0,radius,badge[0],selected?'#ffac74':'#f9faf0',selected?3.1:1.5);
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';
 c.font='900 '+radius*1.28+'px Road, sans-serif';c.fillText(badge[1],0,.056*radius);c.restore()
}
function drawCityMap(r){
 if(r.navTime!==undefined&&r.clock-r.navTime<.047)return;
 r.navTime=r.clock;
 const p=r.you.ground,s=1.06,map=$('navigator'),c=map.getContext('2d'),w=map.width,h=map.height;
 const m=r.navMap??={art:canvasOf(840),x:Infinity,z:Infinity};
 if(abs(m.x-p.x)>142||abs(m.z-p.z)>142){
  m.x=p.x;m.z=p.z;atlasBase(m.art.getContext('2d'),840,840,m.x,m.z,s,true)
 }
 const u=x=>(x-m.x)*s+420,v=z=>(m.z-z)*s+420;
 c.save();c.translate(w*.5,h*.63);c.rotate(-r.you.angle);c.translate(-u(p.x),-v(p.z));
 c.drawImage(m.art,0,0);
 const line=cityLine(r);atlasRibbon(c,line,u,v,true);
 for(let i=0;i<cityLocations.length;i++){
  const [_,x,z,,,type]=cityLocations[i];
  atlasDot(c,u(x),v(z),8,r.visited.has(i)?'#edfff7':mapSymbols[type][0],'#102334',3)
 }
 for(const item of retailStops)if(item[5]==='Fuel'){
  const x=u(item[1]),y=v(item[2]);
  atlasDot(c,x,y,12,'#ffd063','#102334',2.3);
  c.save();c.translate(x,y);c.rotate(r.you.angle);c.scale(.735,.735);c.translate(-12,-12);
  c.strokeStyle='#162335';c.lineWidth=2.46;c.stroke(atlasShapes().icons.Fuel);c.restore()
 }else{
  const badge=marketBadge(item);
  if(!badge)continue;
  const d=hypot(item[1]-p.x,item[2]-p.z);
  if(d>19&&d<169)badgeDot(c,u(item[1]),v(item[2]),11,badge,r.you.angle,false)
 }
 if(line){
  const d=r.navigation.dest;
  atlasDot(c,u(d.cx),v(d.cz),12,'#ff672a','white',3.5)
 }
 for(const car of r.flow.active)if(car.police&&!car.leaving)atlasDot(c,u(car.ground.x),v(car.ground.z),7.5,(r.clock*3+car.siren)%1<.5?'#ff3131':'#3b79ff','#fff',2.2);else if(!car.parked)atlasDot(c,u(car.ground.x),v(car.ground.z),3.5,'white','#10151e');
 c.restore();
 atlasDriver(c,w*.5,h*.63,0,1.31);
 const cue=r.navigation?.cue;
 if(cue){
  const label=cue.turn+' '+(cue.at<8?'Now':Math.round(cue.at)+' m');
  c.font='bold 25px Road, sans-serif';c.fillStyle='#091722ea';c.fillRect(8,9,c.measureText(label).width+23,38);
  c.fillStyle='#63e5ff';c.fillText(label,18,37)
 }
 const warning=cityWarning(r);
 const instruction=warning||r.navigation?.text||r.street.name;
 $('cityName').textContent=(innerWidth<975?instruction.replace('Mikheil Meskhi Stadium','Meskhi'):instruction).replace('Qipshidze','Kipshidze');
 $('cityName').classList.toggle('caution',!!warning)
}

// Minimum enclosing rectangle on the local metre grid. Axis-aligned bounds
// would overstate the width of buildings set diagonally along an avenue.
const planCache=new WeakMap();
function mapFootprint(item){
 if(!item)return null;
 if(planCache.has(item))return planCache.get(item);
 const reference={1:692241017,13:363278131,19:92024808}[cityLocations.indexOf(item)];
 const canopy=item[5]==='Fuel';
 let id=canopy?(item[7]?1390416052:78390509):reference;
 if(!id&&item[8]){
  const [,x,z]=item;
  for(const key of buildingPlans.keys()){
   const Q=planLoop(key);let inside=false;
   for(let i=0,n=Q.length;i<n;i++){
    const [a,b]=Q[i],[A,B]=Q[(i+1)%n];
    if((b>z)!==(B>z)&&x<a+(A-a)*(z-b)/(B-b))inside=!inside
   }
   if(inside){id=key;break}
  }
  // The tagged door of Terabank lies just outside the outline.
  if(item[8]===4273434091)id=35282955
 }
 if(!id){planCache.set(item,null);return null}
 const P=canopy?VakeMap.canopyOutlines[id]:planLoop(id);
 let area=Infinity,extent;
 for(let i=0;i<P.length;i++){
  const [x,z]=P[i],[X,Z]=P[(i+1)%P.length],l=hypot(X-x,Z-z);
  if(!l)continue;
  const a=(X-x)/l,b=(Z-z)/l,U=P.map(([p,q])=>p*a+q*b),V=P.map(([p,q])=>q*a-p*b);
  const L=max(...U)-min(...U),W=max(...V)-min(...V);
  if(L*W<area){area=L*W;extent=[max(L,W),min(L,W)]}
 }
 const record={id,P,extent,canopy};
 planCache.set(item,record);
 return record
}
function outlinePlan(c,plan,u,v){
 const draw=P=>{
  c.beginPath();
  for(const [x,z] of P)c.lineTo(u(x),v(z));
  c.closePath()
 };
 c.save();c.lineJoin='round';draw(plan.P);c.fillStyle='#ffae5035';c.fill();
 c.lineWidth=2;c.strokeStyle='#ffc178';c.stroke();
 if(!plan.canopy){
  c.lineWidth=1;c.strokeStyle='#ffe8b798';
  const block=blockRecords.get(buildingPlans.get(plan.id));
  for(const part of block.parts||[]){draw(part.outline);c.stroke()}
 }
 c.restore()
}
// Pin names always take priority over street labels. They share one collision
// list, so zooming reveals additional detail without drawing text over icons.
function atlasDetail(c,w,h,r,view,selection,path,visible){
 const {s,x,z}=view,M=atlasShapes(),u=a=>w/2+(a-x)*s,v=b=>h/2+(z-b)*s;
 const p=r.you.ground,small=w<545||h<325,places=[],reserved=[],annotations=[];
 atlasBase(c,w,h,x,z,s,false);
 const plan=mapFootprint(selection.target);
 if(plan&&s>.16)outlinePlan(c,plan,u,v);
 atlasRibbon(c,path,u,v,false);
 const room=(a,b,W,H,pad=0)=>a-W/2>3&&a+W/2<w-3&&b-H/2>4&&b+H/2<h-4&&
  !reserved.some(([i,j,m,n])=>abs(a-i)<(W+m)/2+pad&&abs(b-j)<(H+n)/2+pad);
 const hold=(a,b,W,H)=>reserved.push([a,b,W,H]);
 hold(w-29,98,60,202);hold(32,32,55,55);hold(w*.5,h-9,w,19);
 hold(w*.5,24,186,40);
 if(plan)hold(114,h-62,225,40);
 const target=selection.target,ax=u(p.x),ay=v(p.z);
 hold(ax,ay,36,38);
 const pins=visible.filter(item=>item!==target);
 pins.unshift(target);
 const rPin=small?10.6:s<.18?9.6:12.4;
 for(const item of pins){
  const chosen=item===target,i=cityLocations.indexOf(item);
  const px=u(item[1]),py=v(item[2]),radius=chosen?15:rPin;
  if(px< -14||px>w+14||py< -14||py>h+14)continue;
  if(!chosen&&(!room(px,py,radius*1.78,radius*1.78,1)||hypot(px-ax,py-ay)<24))continue;
  const color=chosen?'#ff783c':mapSymbols[item[5]][0];
  places.push({px,py,item,chosen,radius,color,seen:r.visited.has(i)});
  hold(px,py,2*radius,2*radius)
 }
 c.textBaseline='middle';c.textAlign='center';c.lineJoin='round';
 function textAt(label,px,py,font,color,angle=0,halo='#101d28'){
  c.save();c.translate(px,py);c.rotate(angle);c.font=font;
  c.strokeStyle=halo;c.lineWidth=3.8;c.strokeText(label,0,0);c.fillStyle=color;c.fillText(label,0,0);c.restore()
 }
 for(const pin of places){
  const {px,py,chosen,radius,color,item}=pin;
  const label=item[0],font='bold '+(chosen?14:small?11:12.5)+'px Road, sans-serif';
  c.font=font;const lx=c.measureText(label).width+(chosen?20:5),ly=chosen?27:17;
  const span=radius+lx/2+6,step=radius+ly/2+7;
  const positions=[[px,py-step],[px,py+step],[px+span,py],[px-span,py],[px+lx*.39,py+step],[px-lx*.39,py-step]];
  let best=positions.find(([a,b])=>room(a,b,lx,ly,2));
  if(!best&&chosen&&hypot(ax-px,ay-py)>26)best=[clamp(px,lx/2+6,w-lx/2-6),py<65?py+step:py-step];
  if(!best)continue;
  const [a,b]=best;
  hold(a,b,lx,ly);
  annotations.push(()=>{if(chosen){
   c.fillStyle='#ff783c';c.beginPath();c.roundRect(a-lx/2,b-ly/2,lx,ly,6);c.fill();
   c.fillStyle='#141b26';c.font=font;c.fillText(label,a,b+.5)
  }else textAt(label,a,b,font,'#f1f8ff')})
 }
 const zones=[['V A K E',180,-203],['V E R A',2050,-276],['M Z I U R I',988,216],
 ['V A K E   P A R K',-845,-125],['T U R T L E   L A K E',-458,-1064],['T B I L I S I   Z O O',1490,288],
 ['M E S K H I',-1144,-145],['V E R E',-9,570],['E T H N O G R A P H Y   M U S E U M',-1130,-988]];
 for(const [label,a,b] of zones){
  const font='bold '+(label==='V A K E'||label==='V E R A'?17:11)+'px Road, sans-serif';
  c.font=font;const size=c.measureText(label).width;
  if(room(u(a),v(b),size+4,19,4)){
   textAt(label,u(a),v(b),font,'#c3e9edbd',0,'#152832b3');hold(u(a),v(b),size,19)
  }
 }
 const drawn=new Map();
 for(const q of M.roads){
  const px=u(q.x),py=v(q.z);
  if(px<0||px>w||py<0||py>h||q.length*s<97||(q.level===0&&s<.42))continue;
  if(drawn.get(q.id)?.some(([a,b])=>hypot(px-a,py-b)<(q.level===2?335:215)))continue;
  const label=VakeMap.names[q.id].replace('Qipshidze','Kipshidze'),font=(q.level===2?'bold ':'')+(s>.73?12:11)+'px Road, sans-serif';
  c.font=font;const size=c.measureText(label).width+8;
  const a=abs(cos(q.angle)),b=abs(sin(q.angle)),bw=size*a+14*b,bh=size*b+14*a;
  if(!room(px,py,bw,bh,5))continue;
  if(!drawn.has(q.id))drawn.set(q.id,[]);
  drawn.get(q.id).push([px,py]);hold(px,py,bw,bh);
  textAt(label,px,py,font,q.level===2?'#ffe3b2':'#c5dbed',q.angle,'#0f1f2dec')
 }
 for(const {px,py,item,radius,color,seen,chosen} of places.slice().reverse()){
  if(chosen)atlasDot(c,px,py,23,'#ff804440');
  const badge=marketBadge(item);
  if(badge){badgeDot(c,px,py,radius,badge,0,chosen);continue}
  atlasDot(c,px,py,radius+1.2,'#0d1926','#0a1421',1.6);
  atlasDot(c,px,py,radius,chosen?color:'#122231',chosen?'white':color,chosen?2.1:1.66);
  c.save();c.translate(px,py);c.scale(radius*.057,radius*.057);c.translate(-12,-12);
  c.lineWidth=2.5;c.lineCap='round';c.strokeStyle=chosen?'#121c26':color;c.stroke(M.icons[item[5]]);c.restore();
  if(seen)atlasDot(c,px+radius*.75,py+radius*.71,3.35,'#84f6ae','#0d1c23')
 }
 for(const label of annotations)label();
 atlasDriver(c,ax,ay,r.you.angle,small?.84:1);
 // True scale, even after a two-finger zoom.
 const m=[5,10,20,25,50,100,200,250,500,1000].filter(m=>m*s<min(100,w*.24)).pop()||5;
 c.textAlign='left';c.lineWidth=2;c.strokeStyle='#b9d1de';c.beginPath();c.moveTo(16,h-22);c.lineTo(16,h-18);c.lineTo(16+m*s,h-18);c.lineTo(16+m*s,h-22);c.stroke();
 textAt(mapDistance(m),16,h-31,'bold 11px Road, sans-serif','#ddebfa');
 return places
}
function mapPoint(streets,x,z){
 const {edge:e,cx,cz,along}=streets.closest(x,z,0,true,null,0,true);
 const sign=!e.one&&e.v.edges.length===1&&along>e.length*.5?-1:1;
 return [e.name==='Vake'?'Street pin':e.name,cx,cz,sign*(e.b<0?-1:1),e.name,'Pin',VakeMap.ka[e.i]||'']
}
function atlasSearch(text,group){
 const norm=t=>t.toLowerCase().replace(/meski/g,'meskhi').replace(/avenue/g,'ave').replace(/street/g,'st')
  .replace(/ძის(?=\s|$)/g,'ძე').replace(/შვილის(?=\s|$)/g,'შვილი')
  .replace(/ვაკის(?=\s|$)/g,'ვაკე').replace(/პარკის(?=\s|$)/g,'პარკი')
  .replace(/მუზეუმის(?=\s|$)/g,'მუზეუმი').replace(/[.№#]/g,'').replace(/\s+/g,' ').trim();
 const query=norm(text),words=query.split(' '),matches=s=>words.every(w=>norm(s).includes(w));
 const hits=cityLocations.filter(q=>(group==='All'||q[5]===group)&&matches([q[0],q[6],q[4],q[5]].join(' ')));
 if(group==='All'||group==='Shops')for(const item of retailStops){
  if(matches([item[0],item[4],item[5],item[6],retailAddress(item)].join(' ')))hits.push(item)
 }
 if(query&&group==='All'){
  for(const {id,group:segments} of atlasShapes().names){
   const name=VakeMap.names[id],ka=VakeMap.ka[id]||'';
   if(!matches(name+' '+ka)||hits.length>=40)continue;
   const a=segments[0];
   hits.push([name,a.x,a.z,0,name,'Pin',ka])
  }
  hits.sort((a,b)=>Number(!norm(a[0]+' '+a[6]).includes(query))-Number(!norm(b[0]+' '+b[6]).includes(query)))
 }
 return hits
}
let atlasCleanup;
function closeAtlas(){
 atlasCleanup?.();atlasCleanup=null;body.classList.remove('atlasOpen')
}
function cityGuide(){
 if(!race?.city||state!=='drive'||panel==='vake')return;
 const back=panel==='pause',r=race,p=r.you.ground;
 dialog('vake','TBILISI   /   GEORGIA','Vake map');body.classList.add('atlasOpen');
 const root=$('options');
 function el(parent,tag,cls,text){
  const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;
  if(parent)parent.append(e);return e
 }
 function symbol(parent,key){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 24 24');path.setAttribute('d',mapSymbols[key][1]);
  svg.append(path);parent.append(svg)
 }
 function button(parent,cls,label,fn,key,hide=false){
  const b=el(parent,'button',cls);b.onclick=fn;
  if(key)symbol(b,key);
  if(hide){b.title=label;b.setAttribute('aria-label',label)}
  else el(b,'span','',label);
  return b
 }
 const progress=el(root,'div','mapStatus'),count=el(progress,'span','',r.visited.size+' / '+cityLocations.length+' explored');
 count.style.setProperty('--visited',(100*r.visited.size/cityLocations.length)+'%');
 if(r.navigation)button(progress,'stopNav','Clear directions',()=>{
  r.navigation=null;r.navTime=undefined;donePanel();drawCityMap(r)
 });
 const aside=el(root,'div','destinationPanel'),field=el(aside,'div','mapField');
 symbol(field,'find');const search=el(field,'input');
 search.type='search';search.placeholder='Search places or streets';search.autocomplete='off';
 search.setAttribute('aria-label','Search places or streets');search.setAttribute('autocapitalize','off');search.spellcheck=false;
 const tabs=el(aside,'div','mapTabs'),list=el(aside,'div','mapList');
 const viewport=el(root,'div','mapViewport'),canvas=el(viewport,'canvas','atlasSurface');
 canvas.setAttribute('aria-label','Vake street map. Select a marker or tap a street to drop a pin.');
 el(viewport,'div','mapNorth','N');
 const tip=el(viewport,'div','mapHelp','Tap a street to drop a pin');
 const actual=el(viewport,'a','mapHelp realLocation','View on OpenStreetMap');
 actual.target='_blank';actual.rel='noopener noreferrer';actual.hidden=true;
 const measure=button(viewport,'mapMeasure','',()=>fit(mode==='building'?'route':'building'),'fit');
 measure.hidden=true;measure.title='Approximate outside dimensions. Tap to switch between the building and the route.';
 const controls=el(viewport,'div','mapTools');
 const credits=el(viewport,'div','mapCredits');
 el(credits,'span','','© OpenStreetMap contributors');
 const data=button(credits,'','Map data',()=>{
  const blob=new Blob([JSON.stringify({...VakeMap,retailStops,fuelSites,parkTransit})],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Vake-OSM-ODbL.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 });
 data.title='© OpenStreetMap contributors, ODbL 1.0 · www.openstreetmap.org/copyright';
 el(credits,'span','terrainCredit','Terrain · Mapzen / SRTM');
 const footer=el(root,'div','mapActions'),caption=el(footer,'div','chosenPin');
 const title=el(caption,'strong'),subtitle=el(caption,'span');
 caption.setAttribute('aria-live','polite');
 const actions=el(footer,'div','goButtons');
 let selected,nav,line,group='All',shown=[],hit=[],frame=0,mode='route',width=1,height=1,dpr=1,closed=false;
 const view={x:0,z:0,s:1};
 button(actions,'mapJump','Start here',()=>{
  const i=cityLocations.indexOf(selected);
  donePanel();race=new VakeDrive(settings.skill,vakeDensity(),i<0?selected:i,settings.cam===2);
  race.slideOn=r.slideOn;race.visited=new Set([...r.visited,...race.visited]);
  race.you.damage=r.you.damage;resetLook();showShop(race,selected);lastTime=0;
  if(i===8||i===0){race.landmark=i;stadiumCamera(1)}else{updateSettings();draw(0)}
 });
 const go=button(actions,'mapGo','Get directions',()=>{
  if(!line)return;
  r.navigation=nav;r.navTime=undefined;donePanel();lastTime=0;
  r.message('Route to '+selected[0],1.8);drawCityMap(r)
 },'go');
 function center(a,b){return [view.x+(a-width/2)/view.s,view.z-(b-height/2)/view.s]}
 function paint(){
  frame=0;if(closed||!nav)return;
  view.x=clamp(view.x,-2010,2350);view.z=clamp(view.z,-1170,550);
  const c=canvas.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);
  hit=atlasDetail(c,width,height,r,view,nav,line,shown)
 }
 function repaint(){if(!frame&&!closed)frame=requestAnimationFrame(paint)}
 function fit(what='route'){
  mode=what;
  const all=what==='all',right=width>480?91:68,left=width>480?54:32,top=height>320?77:48,bottom=height>320?66:40;
  const plan=what==='building'&&mapFootprint(selected);
  measure.setAttribute('aria-pressed',String(!!plan));
  if(plan){
   const X=plan.P.map(a=>a[0]),Z=plan.P.map(a=>a[1]);
   const iw=max(60,width-left-right),ih=max(64,height-top-bottom-28);
   view.s=clamp(min(iw/(max(...X)-min(...X)+7),ih/(max(...Z)-min(...Z)+7)),.15,4.8);
   view.x=(min(...X)+max(...X))*.5+(right-left)/(2*view.s);
   view.z=(min(...Z)+max(...Z))*.5+(top-bottom-28)/(2*view.s);
   repaint();return
  }
  const bounds=all?[{x:-2000,z:-1190},{x:2350,z:505}]:what==='driver'?[p]:
   (line||[p]).concat([{x:selected[1],z:selected[2]}]);
  const points=(what==='route'&&(selected===cityLocations[6]||selected===cityLocations[18]))?
   bounds.concat([{x:-455,z:-1120}]):what==='route'&&selected===cityLocations[8]?
    bounds.concat([{x:-1231,z:-131},{x:-956,z:-46}]):bounds;
  const X=points.map(q=>q.x),Z=points.map(q=>q.z),a=min(...X),b=max(...X),c=min(...Z),d=max(...Z);
  view.s=clamp(min((width-left-right)/max(60,b-a),(height-top-bottom)/max(60,d-c)),.044,what==='driver'?1.35:1.2);
  view.x=(a+b)/2+(right-left)/(2*view.s);view.z=(c+d)/2+(top-bottom)/(2*view.s);
  repaint()
 }
 function resize(){
  const rect=viewport.getBoundingClientRect(),first=width===1;
  if(!rect.width||!rect.height)return;
  width=rect.width;height=rect.height;dpr=min(2,window.devicePixelRatio||1);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  if(first||mode)fit(mode||'route');else repaint()
 }
 function zoom(ratio,x=width/2,z=height/2,dx=0,dz=0){
  mode='';measure.setAttribute('aria-pressed','false');const [a,b]=center(x-dx,z-dz);
  view.s=clamp(view.s*ratio,max(.044,min(width/5400,height/2600)),4.8);
  view.x=a-(x-width/2)/view.s;view.z=b+(z-height/2)/view.s;repaint()
 }
 button(controls,'','Zoom in',()=>zoom(1.56),'add',true);
 button(controls,'','Zoom out',()=>zoom(1/1.56),'minus',true);
 button(controls,'','Find my car',()=>fit('driver'),'car',true);
 button(controls,'','Show all roads',()=>fit('all'),'fit',true);
 function highlight(){
  for(const btn of list.querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn.place===selected))
 }
 function choose(item,refit=true){
  selected=item;nav=vakeRoute(r,cityLocations.indexOf(item),item);
  line=cityLine(r,nav,true);
  title.textContent=item[0];
  const id=item[8],plan=mapFootprint(item);
  measure.hidden=!plan;
  if(plan)measure.lastElementChild.textContent=(plan.canopy?'Canopy':'Building')+' ≈ '+plan.extent.map(n=>n.toFixed(1)).join(' × ')+' m';
  actual.hidden=!id&&!plan;tip.hidden=!actual.hidden;
  if(id){
   actual.href='https://www.openstreetmap.org/node/'+id;
   actual.setAttribute('aria-label','View '+item[0]+' on OpenStreetMap');
  }else if(plan){
   actual.href='https://www.openstreetmap.org/way/'+plan.id;
   actual.setAttribute('aria-label','View '+item[0]+' on OpenStreetMap')
  }else actual.removeAttribute('href');
  subtitle.textContent=(line?mapDistance(nav.distance)+' by road':nav.distance===Infinity?'Rejoin the road':'You’re here')+'   ·   '+(item[5]==='Pin'?'Custom pin':retailAddress(item));
  go.disabled=!line;highlight();
  if(refit)fit();else repaint()
 }
 // The list and preview share a route length, including switchbacks and
 // one-way streets. Cache only the scalar distance while this map is open.
 const lengths=new Map();
 function byRoad(item){
  const key=item[1]+'/'+item[2]+'/'+item[3]+'/'+item[4];
  if(!lengths.has(key)){
   const plan=selected===item?nav:vakeRoute(r,cityLocations.indexOf(item),item);
   if(plan.distance===undefined)cityLine(r,plan,true);
   lengths.set(key,plan.distance)
  }
  return lengths.get(key)
 }
 const favorites=[8,1,0,-1,6,7,9,11,4,12,10,2,21,18,19,17,13,3,5,14,15,16,20];
 function filter(){
  for(const tab of tabs.children)tab.setAttribute('aria-pressed',String(tab.textContent===group));
  shown=atlasSearch(search.value,group);
  if(!search.value.trim())shown.sort((a,b)=>favorites.indexOf(cityLocations.indexOf(a))-favorites.indexOf(cityLocations.indexOf(b)));
  list.replaceChildren();
  if(!shown.length)el(list,'div','mapEmpty','No matches. Try another street or place.');
  for(const item of shown){
   const i=cityLocations.indexOf(item),[label,,,,street,type]=item;
   const b=el(list,'button','placeRow');b.place=item;
   b.onclick=()=>{search.blur();choose(item)};
   const icon=el(b,'span','pinIcon'),badge=marketBadge(item);
   if(badge){
    icon.style.background=badge[0];icon.style.color='#fff';icon.style.fontWeight='900';
    icon.textContent=badge[1];icon.setAttribute('aria-hidden','true')
   }else{icon.style.color=mapSymbols[type][0];symbol(icon,type)}
   const text=el(b,'span','pinInfo');el(text,'strong','',label);
   el(text,'span','',type==='Pin'?(item[6]||'Street'):retailAddress(item));
   if(r.visited.has(i)){const mark=el(b,'span','been','✓');mark.setAttribute('aria-label','Explored')}
   else {const d=byRoad(item);el(b,'span','pinDistance',Number.isFinite(d)?mapDistance(d):'')}
  }
  list.scrollTop=0;highlight();repaint()
 }
 for(const category of ['All','Shops','Parks','Culture','Sport','City'])button(tabs,'',category,()=>{group=category;filter();if(shown.length&&!shown.includes(selected))choose(shown[0])});
 search.oninput=()=>{
  group='All';filter();
  if(search.value.trim()&&shown.length&&!shown.includes(selected))choose(shown[0])
 };
 search.onkeydown=e=>{if(e.key==='Enter'&&shown.length){e.preventDefault();choose(shown[0]);search.blur()}};
 function pointer(e){const b=canvas.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top]}
 const touches=new Map();
 let tapped=null;
 function gesture(){
  const [a,b]=touches.values();
  return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,max(1,hypot(b[0]-a[0],b[1]-a[1]))]:[...a,1]
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  e.preventDefault();search.blur();canvas.setPointerCapture(e.pointerId);
  touches.set(e.pointerId,pointer(e));tapped=touches.size===1?pointer(e):null
 };
 canvas.onpointermove=e=>{
  if(!touches.has(e.pointerId))return;
  const prev=gesture();touches.set(e.pointerId,pointer(e));
  const [a,b,d]=gesture();
  if(tapped&&hypot(tapped[0]-a,tapped[1]-b)<5)return;
  tapped=null;zoom(d/prev[2],a,b,a-prev[0],b-prev[1])
 };
 canvas.onpointerup=e=>{
  if(!touches.delete(e.pointerId)||!tapped)return;
  const [a,b]=pointer(e),[x,z]=center(a,b);tapped=null;
  const target=hit.filter(h=>hypot(h.px-a,h.py-b)<h.radius+9).sort((f,g)=>hypot(f.px-a,f.py-b)-hypot(g.px-a,g.py-b))[0];
  const item=target?target.item:mapPoint(r.streets,x,z);
  if(!target&&hypot(x-item[1],z-item[2])*view.s>min(88,width/4)){
   const tip=viewport.querySelector('.mapHelp');tip.textContent='Choose a spot closer to a road';
   clearTimeout(tip.timer);tip.timer=setTimeout(()=>tip.textContent='Tap a street to drop a pin',1800);return
  }
  choose(item,false);
  const row=[...list.children].find(b=>b.place===item);if(row)list.scrollTop=row.offsetTop-list.clientHeight*.42
 };
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(touches.delete(e.pointerId))tapped=null};
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(exp(clamp(-e.deltaY*.0028,-.66,.66)),...pointer(e))},{passive:false});
 const near=i=>hypot(p.x-cityLocations[i][1],p.z-cityLocations[i][2])<70;
 choose(r.navigation?.target||cityLocations[near(0)?8:near(8)?0:near(6)?8:6],false);
 filter();resize();
 const observer=new ResizeObserver(resize);observer.observe(viewport);
 atlasCleanup=()=>{
  closed=true;observer.disconnect();cancelAnimationFrame(frame);clearTimeout(viewport.querySelector('.mapHelp').timer);
  root.replaceChildren()
 };
 if(back){
  button(aside,'mapReturn','Back to pause',()=>{donePanel();pause()},'back')
 }
}

