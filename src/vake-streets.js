
"use strict";
// East and north in metres. All cars, street meshes, HUD and shadows sample
// one surface. Smooth and compress the radar surface to avoid rooftop bumps.
function vakeY(x,z){
 const gx=clamp((x+2240)/40,0,119.999),gz=clamp((z+1400)/40,0,62.999);
 const i=floor(gx),j=floor(gz),a=VakeTerrain[j],b=VakeTerrain[j+1];
 const y=.052*mix(mix(a[i],a[i+1],gx-i),mix(b[i],b[i+1],gx-i),gz-j);
 // Keep the Vake Park climb inside the garden, clear of the road to the lake.
 if(z< -119&&z> -362&&abs(x+712)<134){
  const climb=45*smooth(119,254,-z)*(1-smooth(268,362,-z));
  return y+climb*(1-smooth(23,134,abs(x+712)))
 }
 if(z< -890&&x> -756&&x< -170){
  const rim=max(0,-657-x,x+270,z+971,-1175-z);
  return mix(100.8,y,smooth(3,81,rim))
 }
 return y
}
function vakeFrame(x,z){
 const bank=(vakeY(x+5,z)-vakeY(x-5,z))*.1,grade=(vakeY(x,z+5)-vakeY(x,z-5))*.1;
 return {x,z,y:vakeY(x,z),a:0,k:0,r:1,f:0,grade,bank,city:true}
}
const cityLocations=[
 ['Vake Park',-716,202,1,'Chavchavadze Ave','Parks','ვაკის პარკი fountain Musicians შადრევანი rooftop screen 76 43'],
 ['Axis Towers',-318,144,1,'Chavchavadze Ave','City','აქსის თაუერსი'],
 ['Mziuri Park',767,-59,-1,'Chavchavadze Ave','Parks','მზიური'],
 ['Abashidze',-330,-154,1,'Abashidze St','City','ირაკლი აბაშიძე'],
 ['Round Garden',1237,-269,-1,'Round Garden','Parks','მრგვალი ბაღი'],
 ['Paliashvili',1034,-227,-1,'Paliashvili St','City','ზაქარია ფალიაშვილი'],
 ['Turtle Lake',-521,-930,1,'Turtle Lake Ascent','Parks','კუს ტბა'],
 ['Open Air Museum',-1253,-626,1,'Turtle Lake Ascent','Culture','ეთნოგრაფიული მუზეუმი ღია ცის ქვეშ'],
 ['Mikheil Meskhi Stadium',-1127,157,1,'Chavchavadze Ave','Sport','მიხეილ მესხის სტადიონი'],
 ['Tbilisi Zoo',1756,237,-1,'Varaziskhevi St','Parks','თბილისის ზოოპარკი'],
 ['Tbilisi Concert Hall',2093,-308,1,'Petre Melikishvili Ave','Culture','ფილარმონია საკონცერტო დარბაზი'],
 ['Wine Factory №1',1739,-230,1,'Vasil Petriashvili St','Culture','ღვინის ქარხანა'],
 ['Tbilisi State University',1550,-76,-1,'Chavchavadze Ave','Culture','თსუ თბილისის სახელმწიფო უნივერსიტეტი'],
 ['Vake Swimming Pool',-1334,206,-1,'Irakli Tsitsishvili St','Sport','ვაკის საცურაო აუზი'],
 ['Gegeshidze Park',790,-183,-1,'Paliashvili St','Parks','გეგეშიძის ბაღი'],
 ['Tennis Complex',582,318,-1,'Nino Ramishvili St','Sport','ალექსანდრე მეტრეველი ჩოგბურთის კორტები'],
 ['Baia Gallery',-195,-268,1,'Lia Eliava St','Culture','ბაია გალერეა'],
 ['Ilia State University',912,-93,1,'Chavchavadze Ave','Culture','ილიას სახელმწიფო უნივერსიტეტი'],
 ['Upper Cable Car',-701,-900,1,'Turtle Lake Ascent','City','საბაგირო ზედა სადგური'],
 ['Vake Cable Car',-541,191,1,'Chavchavadze Ave','City','ვაკის საბაგირო'],
 ['Tskneti Junction',-1909,-377,1,'Chavchavadze Ave','City','წყნეთის გზატკეცილი'],
 ['Lake Switchbacks',-1204,-434,1,'Turtle Lake Ascent','Parks','კუს ტბის აღმართი']
];
const vakeCell=(x,z)=>floor(x/64)*8192+floor(z/64);
const yawDelta=a=>atan2(sin(a),cos(a));
function streetPoint(e,s,l=0){return [e.x+e.b*s+e.a*l,e.z+e.a*s-e.b*l]}
function roadDistance(e,x,z){
 const u=clamp((x-e.x)*e.b+(z-e.z)*e.a,0,e.length);
 return hypot(x-e.x-u*e.b,z-e.z-u*e.a)
}
// Narrow two-way access roads share a single carriageway. There is no
// painted centre line and through traffic keeps to the wider alternatives.
function sharedLane(e){return !e.one&&e.w<2.25}
function cityLane(e){
 if(sharedLane(e))return 0;
 if(e.avenue)return 1.91;
 if(e.one)return e.w>5?3.35:e.w<4.3?0:1.84;
 return e.w>8?6.34:min(e.w*.5,2.35)
}
let cityGrid;
class VakeStreets{
 constructor(){
  this.nodes=new Map();this.grid=new Map();this.edges=[];
  let vertex=(x,z)=>{
   const id=x+'/'+z;
   if(!this.nodes.has(id))this.nodes.set(id,{x,z,exits:[],edges:[]});
   return this.nodes.get(id)
  };
  for(const [x,z,X,Z,w,i,one] of VakeMap.roads){
   const length=hypot(X-x,Z-z),a=(Z-z)/length,b=(X-x)/length;
   const u=vertex(x,z),v=vertex(X,Z),e={x,z,X,Z,a,b,w,length,u,v,angle:atan2(b,a),name:VakeMap.names[i],i,one};
   if(e.name==='Chavchavadze Ave'&&min(x,X)>=-816&&max(x,X)<=-232.9){
    e.avenue=(b>0?x>=-503:x>=-575.3)?2:1;
    e.w=b<0&&x< -362&&x> -576?5.08:4.12
   }
   u.edges.push(e);v.edges.push(e);
   u.exits.push({e,sign:1});if(!one)v.exits.push({e,sign:-1});
   this.edges.push(e);
   for(let cx=floor((min(x,X)-24)/64);cx<=floor((max(x,X)+24)/64);cx++)
    for(let cz=floor((min(z,Z)-24)/64);cz<=floor((max(z,Z)+24)/64);cz++){
     const key=cx*8192+cz;
     if(!this.grid.has(key))this.grid.set(key,[]);
     this.grid.get(key).push(e)
    }
  }
  // Each directed approach has its own legal exits. Make physical
  // turnarounds only at dead ends or an exit-only branch.
  this.arcs=[];
  for(const n of this.nodes.values()){
   n.incoming=[];n.radius=0;
   // A curved apron at a junction lets the rear axle clear its inner curb.
   const wide=max(...n.edges.map(q=>q.w));
   n.apron=n.edges.length>=3?max(6.6,wide+.55):0;
   for(const ex of n.exits){
    const {e,sign}=ex;
    Object.assign(ex,{id:this.arcs.length,from:n,to:sign>0?e.v:e.u,heading:e.angle+(sign<0?PI:0)});
    if(sign>0)e.fwd=ex;else e.rev=ex;
    this.arcs.push(ex)
   }
  }
  for(const step of this.arcs)step.to.incoming.push(step);
  for(const step of this.arcs){
   const choices=step.to.exits.filter(k=>k.e!==step.e);
   const pocket=!choices.length||step.to.incoming.length===1&&step.to.exits.some(q=>q.e===step.e);
   step.turns=pocket?step.to.exits:choices;
   if(pocket)step.to.radius=9.7;
   else if(step.turns.some(q=>abs(yawDelta(q.heading-step.heading))>1.73))step.to.apron=max(step.to.apron,8.15);
   step.to.pad=max(step.to.radius,step.to.apron)
  }
 }
 // For the first-person dash and software renderer, cast a short sunlight ray
 // against the same building footprints used by the scene.
 sunlight(x,z){
  if(!this.walls){
   this.walls=new Map();
   for(const [height,...pts] of VakeMap.blocks){
    const n=pts.length;
    for(let i=0;i<n;i+=2){
     const X=pts[i],Z=pts[i+1],dx=pts[(i+2)%n]-X,dz=pts[(i+3)%n]-Z;
     const edge={X,Z,dx,dz,h:(height||5)*3.19,base:vakeY(X,Z)};
     for(let u=floor(min(X,X+dx)/64);u<=floor(max(X,X+dx)/64);u++)
      for(let v=floor(min(Z,Z+dz)/64);v<=floor(max(Z,Z+dz)/64);v++){
       const k=u*8192+v;if(!this.walls.has(k))this.walls.set(k,[]);
       this.walls.get(k).push(edge)
      }
    }
   }
  }
  const y=vakeY(x,z)+1;
  let last=null,shade=0;
  for(let t=0;t<=116;t+=6){
   const k=vakeCell(x-.511*t,z+.824*t);
   if(k===last)continue;
   last=k;
   for(const {X,Z,dx,dz,base,h} of this.walls.get(k)||[]){
    const det=-.511*dz-.824*dx;if(abs(det)<.00001)continue;
    const u=((X-x)*dz-(Z-z)*dx)/det,v=((X-x)*.824+(Z-z)*.511)/det;
    if(u<0||u>126||v<0||v>1)continue;
    shade=max(shade,smooth(-1.1,1.1,base+h-y-u*.268));
    if(shade>.99)return .73
   }
  }
  return 1.06-shade*.33
 }
 near(x,z){return this.grid.get(vakeCell(x,z))||[]}
 closest(x,z,heading=0,all=false,name=null,dir=0,pin=false){
  let best=Infinity,edge=null,d=0;
  for(let e of (all?this.edges:this.near(x,z))){
   if(name&&e.name!==name)continue;
   if(dir&&dir*e.b<0&&e.one&&e.name!=='Round Garden')continue;
   const dist=roadDistance(e,x,z);
   let margin=e.w-dist;
   if(!all&&e.u.pad)margin=max(margin,e.u.pad-hypot(x-e.x,z-e.z));
   if(!all&&e.v.pad)margin=max(margin,e.v.pad-hypot(x-e.X,z-e.Z));
   const score=pin?dist:-margin+.22*abs(sin(heading-e.angle));
   if(score<best){best=score;edge=e;d=dist}
  }
  if(!edge)return all?null:this.closest(x,z,heading,true);
  const along=clamp((x-edge.x)*edge.b+(z-edge.z)*edge.a,0,edge.length);
  const [cx,cz]=streetPoint(edge,along);
  let margin=edge.w-d;
  for(const n of [edge.u,edge.v])if(n.pad){
   const m=n.pad-hypot(n.x-x,n.z-z);
   if(m>margin&&!all)return {edge,d:hypot(n.x-x,n.z-z),along,cx:n.x,cz:n.z,margin:m}
  }
  return {edge,d,along,cx,cz,margin}
 }
 place(index){
  if(Array.isArray(index)&&index[5]==='Fuel')return retailSpawn(index);
  const [name,x,z,dir,road]=Array.isArray(index)?approachPoint(index):cityLocations[index];
  const {edge:e,along}=this.closest(x,z,0,true,road,dir,Array.isArray(index));
  const sign=!e.one&&e.b*dir<0?-1:1;
  const [X,Z]=streetPoint(e,along,sign*cityLane(e));
  return {x:X,z:Z,angle:e.angle+(sign<0?PI:0),name}
 }
}
// Civilian cars follow the connected map. Keep only local traffic in the
// physics loop, and never place a new car within the immediate driving area.
class VakeTraffic{
 constructor(r,density){
  this.roads=r.streets;this.density=density;this.active=[];this.time=0;this.random=rng(64515);
  this.count=0;this.next=0;this.refresh(r,true)
 }
 refresh(r,first=false){
  if(this.density===3)return;
  const p=r.you.ground,range=v=>hypot(v.ground.x-p.x,v.ground.z-p.z);
  this.active=this.active.filter(v=>!v.parked&&(v.police||range(v)<289));
  const targets=[];
  for(let e of this.roads.edges){
   if(e.u.radius||e.v.radius||e.length<(first&&e.avenue===1?7:12)||hypot(e.x-p.x,e.z-p.z)>e.length+227)continue;
   for(let n=0;n<e.length;n+=64){
    const s=n+min(30,(e.length-n)*.51),[x,z]=streetPoint(e,s),d=hypot(x-p.x,z-p.z);
    const front=(x-p.x)*sin(r.you.angle)+(z-p.z)*cos(r.you.angle);
    const straight=abs((x-p.x)*cos(r.you.angle)-(z-p.z)*sin(r.you.angle))<5;
    const passingLane=e.one&&(e.avenue===1||e.w>5)&&e.b*sin(r.you.angle)+e.a*cos(r.you.angle)>.95;
    if(first&&straight&&front>0&&front<112&&!(passingLane&&front>29&&front<101))continue;
    if(d>(first?21:132)&&d<226){
     // Score all candidates in map order so closing an alley to through
     // traffic keeps the car sequence stable on the surrounding streets.
     const k=d*(e.avenue||e.w>=5?.57:e.w>=4.8?.92:1.3)*this.random(.85,1.16);
     if(!sharedLane(e))targets.push({e,s,x,z,k})
    }
   }
  }
  targets.sort((a,b)=>a.k-b.k);
  for(const {e,s,x,z} of targets){
   if(this.active.reduce((n,v)=>n+(v.police?0:1),0)>=[8,15,24][this.density])break;
   if(this.active.some(v=>hypot(x-v.ground.x,z-v.ground.z)<(e.avenue?13:e.w>5?15:27)))continue;
   const sign=e.one||this.random() <.58?1:-1,body=floor(this.random(0,6));
   const type=first&&e.avenue===1&&body===4?2:body;
   const v=carState(5+this.count++,0,0);
   Object.assign(v,{e,sRoad:s,local:first&&hypot(x-p.x,z-p.z)<116?false:this.random()<.52,sign,type,v:this.random(7,12),pace:this.random(.79,1.07),traffic:true,
    angle:e.angle+(sign<0?PI:0),contact:0,hazard:0,paint:floor(this.random(0,civilPaint.length)),
    halfWidth:[.937,.89,.978,.94,1.02,.949][type],halfLength:[2.34,2.12,2.37,2.41,2.52,2.256][type]});
   this.locate(v,0);this.active.push(v)
  }
  this.addParked(p);
  if(p.x> -806&&p.x< -192&&p.z> -53&&p.z<459){
   // Leave the initial driving area free. A bay skipped at launch can
   // become occupied once the car has moved well away from it.
   const parking=this.parking??=this.parkedCars();
   for(const v of parking){
    const d=range(v);
    if(first&&d<=20)v.reserved=true;
    if(d>54)v.reserved=false;
    if(d<231&&!v.reserved)this.active.push(v)
   }
  }
 }
 addParked(p){
  const local=this.lotVehicles??=new Map(),candidates=[];
  const start=this.initialParking??={x:p.x,z:p.z};
  VakeMap.bays.forEach(([x,z,angle],i)=>{
   const d=hypot(x-p.x,z-p.z);
   if(d>126||i%7===1||hypot(start.x-x,start.z-z)<21)return;
   candidates.push({x,z,angle,i,d})
  });
  for(const {x,z,angle,i} of candidates.sort((a,b)=>a.d-b.d).slice(0,16)){
   let v=local.get(i);
   if(!v){
    const type=[1,4,2,3,0,2,5,1,3][i%9],ground=vakeFrame(x,z);
    ground.y+=.092;
    v=Object.assign(carState(1400+i,0,0),{ground,s:z,angle,path:angle,parked:true,traffic:true,v:0,type,paint:(i*7+floor(i/6))%civilPaint.length,
      contact:0,hazard:0,halfWidth:1,halfLength:2.45});
    local.set(i,v)
   }
   this.active.push(v)
  }
 }
 parkedCars(){
  const bays=[-547,-540.4,-537.1,-533.8,-527.2,-523.9,-471.6,-468.3,-465,-455.1,-451.8,-445.2,-441.9,-438.6,-432];
  const colors=[5,1,0,2,3,10,9,1,0,4,2,1,0,5,3];
  return bays.map((x,i)=>{
   const type=[3,1,2,0,4,5,0][i%7],v=carState(900+i,0,0);
   const z=avenueZ(x,avNorth)+8.63+.17*sin(x),angle=-.204+.045*cos(i*3),ground=vakeFrame(x,z);
   ground.y+=.126;
   Object.assign(v,{ground,s:z,angle,path:angle,parked:true,traffic:true,v:0,type,paint:colors[i],contact:0,hazard:0,
    halfWidth:1,halfLength:2.45});
   return v
  }).concat(parkBays())
 }
 locate(v,dt){
  const e=v.e,want=e.avenue?(e.avenue===1&&v.local===false?-1.81:1.84):e.one?(e.w>5?(v.local?3.44:-.57):e.w<=4.3?0:v.local?1.64:-1.6):e.w>8&&v.local?6.34:min(e.w*.45,2.12);
  // Keep the lane offset continuous across short map sections. Ease right
  // before the inner through lane becomes a westbound bus lane.
  let lane=want;
  if(e.avenue===1&&e.b>0&&!v.local){
   const ahead=e.x+e.b*v.sRoad;
   const t=smooth(-577,-517,ahead);
   lane=mix(-1.81,1.84,t)
  }
  v.lateral=dt>0?approach(v.lateral??lane,lane,6,dt):lane;
  const x=e.x+e.b*v.sRoad+cos(v.angle)*v.lateral,z=e.z+e.a*v.sRoad-sin(v.angle)*v.lateral;
  v.ground=vakeFrame(x,z);v.s=z;v.path=v.angle;
  v.signal=e.avenue===1&&e.b>0&&!v.local&&x> -597&&x< -516?1:0;
  v.blink=(v.hazard>0||v.signal!==0)&&this.time%.72>.36;
  rotateTires(v,dt)
 }
 choose(v){
  const arc=v.sign>0?v.e.fwd:v.e.rev;
  let choice=null,best=-10;
  for(const ex of arc.turns)if(ex.e!==v.e&&!ex.to.radius&&!sharedLane(ex.e)){
   const {e,sign}=ex,k=cos(v.angle-e.angle)*sign+.52*Number(e.i===v.e.i)+.07*e.w;
   if(k>best){best=k;choice=ex}
  }
  return choice
 }
 move(r,dt){
  this.time+=dt;
  if(this.time>this.next){this.next=this.time+.64;this.refresh(r)}
  for(const v of this.active){
   v.hazard=max(0,v.hazard-dt);v.contact=max(0,v.contact-dt);
   if(v.police)continue;
   if(v.parked){v.blink=v.hazard>0&&this.time%.72>.36;continue}
   const ahead=this.choose(v),remaining=v.sign>0?v.e.length-v.sRoad:v.sRoad;
   let target=v.pace*(v.e.avenue||v.e.w>5?13.65:v.e.w>4.6?10.36:7.62);
   if(!ahead)target=min(target,max(0,remaining-3));
   else if(cos(v.angle-ahead.e.angle)*ahead.sign<.8)target=min(target,4+remaining*.42);
   const a=cos(v.angle),b=sin(v.angle),merging=v.signal===1&&v.lateral<1.71;
   const follow=q=>{
    if(q===v)return;
    const dx=q.ground.x-v.ground.x,dz=q.ground.z-v.ground.z,d=dx*b+dz*a;
    const side=dx*a-dz*b,cross=cos(q.angle-v.angle);
    if(merging&&side>1&&side<5.25&&cross>.8&&d> -9&&d<19){
     // Give a vehicle already in the open lane room to pass.
     target=min(target,max(0,(d-7)*.64+.67*max(0,q.v*cross)))
    }
    if(d<.26||d>28||abs(side)>2.28)return;
    if(q!==r.you&&abs(cross)<.7&&v.id<q.id&&d>5)return;
    target=min(target,max(0,(d-5.7)*.72+.66*max(0,q.v*cross)))
   };
   follow(r.you);for(const q of this.active)follow(q);
   if(v.hazard>.9)target=0;
   v.brake=approach(v.brake,target<v.v-1?1:0,7,dt);
   v.v+=clamp(target-v.v,-8.95*dt,2.96*dt);
   v.sRoad+=v.sign*v.v*dt;
   if(v.sRoad<0||v.sRoad>v.e.length){
    const carry=max(-v.sRoad,v.sRoad-v.e.length);
    if(ahead){v.e=ahead.e;v.sign=ahead.sign;v.sRoad=v.sign>0?carry:v.e.length-carry}
    v.sRoad=clamp(v.sRoad,0,v.e.length)
   }
   const diff=yawDelta(v.e.angle+(v.sign<0?PI:0)-v.angle);
   v.yawRate=clamp(diff*7.6,-1.4,1.4);v.angle+=v.yawRate*dt;
   rack(v,clamp(atan2(WB*v.yawRate,max(3,v.v)),-.56,.56));
   this.locate(v,dt)
  }
 }
 resolve(r,x,z,dt){
  const c=r.you;
  for(const v of this.active){
   const dx=v.ground.x-x,dz=v.ground.z-z;
   const hit=chassisContact(c,v,dx,dz);
   if(!hit)continue;
   const {depth,nx,nz}=hit;
   x-=(depth+.002)*nx;z-=(depth+.002)*nz;
   const forward=(r.rev?-1:1)*(nx*sin(c.path)+nz*cos(c.path)),other=nx*sin(v.path)+nz*cos(v.path);
   const closing=forward*c.v-other*v.v;
   if(!v.contact&&closing>1.3){
    const force=clamp(.07+closing*.052);
    r.strike(dx,dz,force,v);
    v.hazard=1.6;v.v*=.39;
    if(other>.5&&!v.parked)v.v+=min(6,closing*.29)
   }
   v.contact=.23;
   if(forward>.05)c.v=max(0,c.v-max(0,closing)*forward);
   if(other<-.05)v.v=0
  }
  return [x,z]
 }
}
class VakeDrive extends HighwayDrive{
 constructor(skill=0,density=1,index=0,cockpit=false){
  super(skill,true,min(2,density));
  this.city=true;this.drift=false;this.slideOn=false;this.freeHeading=true;
  this.streets=cityGrid??=new VakeStreets();
  this.shadeTime=-1;
  this.startAt=index;
  const p=this.streets.place(index),c=this.you;
  // In the cabin, stop a little earlier so the selected door is in the
  // window ahead of the passenger seat. Stay on the same street and lane.
  if(cockpit&&index[5]==='Shops'){
   const back=clamp(.83*hypot(index[1]-p.x,index[2]-p.z),9,18);
   const X=p.x-back*sin(p.angle),Z=p.z-back*cos(p.angle);
   const q=this.streets.place([p.name,X,Z,index[3],index[4],'Pin']);
   if(hypot(q.x-X,q.z-Z)<2.25&&cos(q.angle-p.angle)>.89)Object.assign(p,q)
  }
  c.ground=vakeFrame(p.x,p.z);
  c.path=c.angle=this.nose=this.mount=p.angle;
  this.slope=c.ground.grade*cos(c.angle)+c.ground.bank*sin(c.angle);
  this.street=cityMatch(this.streets,p,p.angle).arc.e;
  this.flow=new VakeTraffic(this,density);
  this.daylight=this.streets.sunlight(p.x,p.z);
  const mine=ride();
  if(mine&&!mine.scooter){this.pull=mine.a;this.gears=speedSteps.map(k=>k*mine.gears)}
  this.topSpeed=mine?.top||1e3;
  if(mine?.scooter)setupScooter(this,mine.scooter);
  this.police=settings.police===false?null:new PoliceForce(this);
  this.visited=new Set(index===driveAvenue?[1]:Array.isArray(index)?[]:[index]);this.message(p.name+'   ·   Tbilisi',2.6)
 }
 update(dt,input){if(this.scooter)rideScooter(this,dt,input);else super.update(dt,input);this.after(dt)}
 after(dt){this.police?.update(dt);economyTick(this,dt)}
 strike(dx,dz,power,other){
  if(other&&this.impactCool<=0)this.police?.crime(other.police?.12:.22);
  if(this.scooter)return scooterHit(this,dx,dz,power,other);
  if(this.impactCool>0)return;
  const c=this.you;
  const ax=dx*cos(c.angle)-dz*sin(c.angle),az=dx*sin(c.angle)+dz*cos(c.angle);
  const front=abs(az)>abs(ax)*1.22;
  this.contact(power,Math.sign(ax)||1);this.event('metal',power);
  c.pitchRate-=Math.sign(az)*power*.48;c.heaveRate+=power*.44;c.rollRate+=Math.sign(ax)*power*.28;
  if(other){other.pitchRate+=power*.41;other.heaveRate+=power*.35}
  dentCar(c,dx,dz,power,front,!other&&!front);
  if(other){
   const u=-dx*cos(other.angle)+dz*sin(other.angle),v=-dx*sin(other.angle)-dz*cos(other.angle);
   dentCar(other,-dx,-dz,power*.9,abs(v)>1.22*abs(u))
  }
  this.hits++;this.lastImpact=power;this.hitType=other?'Traffic':'Curb';this.impactCool=.58;
  this.flash=.1+.31*power;this.hitTimer=.85;this.combo=0;
  this.scatter(c.ground.x+dx*.47,c.ground.y,c.ground.z+dz*.47,c.v*sin(c.path),c.v*cos(c.path),power,-Math.sign(ax)||1)
 }
 constrain(x,z,dt){
  const c=this.you,g=this.streets.closest(x,z,c.angle);
  this.street=g.edge;
  if(this.clock>this.shadeTime){this.sun=this.streets.sunlight(x,z);this.shadeTime=this.clock+.054}
  this.daylight=approach(this.daylight,this.sun,12,dt);
  [x,z]=facadeContact(this,x,z);
  this.off=smooth(.63,-.48,max(g.margin,.3-laneAt(x,z)));
  const lift=inBusway(x,z)?(x< -758.36?.158:.021):this.off*.116,delta=lift-(this.curbLift||0);
  this.curbLift=lift-delta*exp(-dt*19);
  if(lift>.06!==!!this.onCurb){this.onCurb=lift>.06;if(c.v>1.4)this.event('curb',clamp(c.v/9))}
  c.heaveRate+=delta*dt*16;
  for(let i=0;i<cityLocations.length;i++){
   if(this.visited.has(i))continue;
   const [label,X,Z]=cityLocations[i];
   if(hypot(X-x,Z-z)<28){
    this.visited.add(i);this.message(label+'   ·   '+this.visited.size+' / '+cityLocations.length,2.3);this.event('pass',1)
   }
  }
  return [x,z]
 }
}

function mapDistance(d){return d>=995?(d*.001).toFixed(1)+' km':Math.round(d)+' m'}
// Routing state includes the direction of approach, so a one-way street
// never gets a reverse link, even when the detour around a block is long.
function cityTurnCost(a,b){
 const turn=abs(yawDelta(b.heading-a.heading));
 // Prefer the through road to turning sharply back across a slip lane.
 return turn>2.55?2400:turn>2.23?140:turn>1.89?28:turn>.65?4.8:0
}
// A large building may have a label well inside the plan. Use the outer
// face as the road approach, preserving the map pin at its mapped node.
function approachPoint(item){
 // The branch door is on the east wall of the corner. Approach on the
 // straight segment before the bend so the façade is visible from the lane.
 if(item[8]===4273434091)return [item[0],item[1]+15,item[2]-3.2,item[3],item[4]];
 if(item[8]===3714941475){
  const a=buildingPlans.get(367584044),north=max(...a.filter((_,j)=>j>0&&!(j%2)));
  return [item[0],item[1],north,item[3],item[4]]
 }
 return item
}
function vakeRoute(r,index,target=cityLocations[index]){
 const [,x,z,dir,name]=approachPoint(target);
 const dest=r.streets.closest(x,z,0,true,name,dir,index<0),arcs=r.streets.arcs;
 const nodes=new Map(),table=new Array(arcs.length),heap=[];
 function offer(arc,cost,next){
  if(table[arc.id]?.cost<=cost)return;
  const entry={arc,cost,next},node=arc.from;
  table[arc.id]=entry;
  if(!nodes.has(node)||cost<nodes.get(node).cost)nodes.set(node,entry);
  let i=heap.length;
  while(i&&heap[(i-1)>>1].cost>cost){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}
  heap[i]=entry
 }
 offer(dest.edge.fwd,dest.along,null);
 if(dest.edge.rev)offer(dest.edge.rev,dest.edge.length-dest.along,null);
 while(heap.length){
  const q=heap[0],last=heap.pop();
  if(heap.length){
   let i=0;
   while(2*i+1<heap.length){
    let k=i*2+1;
    if(k+1<heap.length&&heap[k+1].cost<heap[k].cost)k++;
    if(heap[k].cost>=last.cost)break;
    heap[i]=heap[k];i=k
   }
   heap[i]=last
  }
  if(table[q.arc.id]!==q)continue;
  for(const prev of q.arc.from.incoming){
   if(!prev.turns.includes(q.arc))continue;
   offer(prev,q.cost+prev.e.length+cityTurnCost(prev,q.arc),q)
  }
 }
 return {index,nodes,dest,target,table}
}
// For GPS, match the travel
// lane instead, so a wide intersecting road cannot steal a narrow approach.
function cityMatch(s,p,heading){
 let best=Infinity,res=null;
 for(const e of s.near(p.x,p.z)){
  const sign=e.rev&&cos(e.angle-heading)<0?-1:1,arc=sign>0?e.fwd:e.rev;
  const dx=p.x-e.x,dz=p.z-e.z,raw=dx*e.b+dz*e.a,along=clamp(raw,0,e.length);
  const across=dx*e.a-dz*e.b;
  const score=hypot(raw-along,across-cityLane(e)*sign)+2.6*(1-cos(heading-arc.heading))+.14*abs(raw-along);
  if(score<best){res={arc,along,across};best=score}
 }
 return res
}
function streetPlan(r,nav,origin){
 const {dest,table}=nav,arc=origin.arc,along=origin.along;
 const legs=[];
 const add=(arc,start,stop)=>legs.push({arc,start,stop});
 if(arc.e===dest.edge&&(dest.along-along)*arc.sign>=0){
  add(arc,along,dest.along);return legs
 }
 add(arc,along,arc.sign>0?arc.e.length:0);
 let cost=Infinity,q=null;
 for(const choice of arc.turns){
  const item=table[choice.id];if(!item)continue;
  const dist=item.cost+cityTurnCost(arc,choice);
  if(dist<cost){cost=dist;q=item}
 }
 if(!q)return [];
 while(q){
  const {arc}=q;
  add(arc,arc.sign>0?0:arc.e.length,q.next?(arc.sign>0?arc.e.length:0):dest.along);
  q=q.next
 }
 return legs
}
function cityLine(r,nav=r.navigation,preview=false){
 if(!nav)return null;
 const p=r.you.ground,{dest}=nav;
 let origin=cityMatch(r.streets,p,r.you.angle);
 // Deep inside a yard or park there may be no street in this square. Start
 // from the nearest one instead of losing the route.
 if(!origin){
  const h=r.streets.closest(p.x,p.z,r.you.angle,true);
  if(h){const back=h.edge.rev&&cos(h.edge.angle-r.you.angle)<0;origin={arc:back?h.edge.rev:h.edge.fwd,along:h.along,across:0}}
 }
 if(!preview&&nav.target[5]==='Fuel'&&hypot(p.x-nav.target[1],p.z-nav.target[2])<10){
  nav.distance=0;nav.cue=null;r.navigation=null;r.message(nav.target[0]+'   ·   Arrived',2.3);return null
 }
 const access=origin?roadDistance(origin.arc.e,p.x,p.z)-origin.arc.e.w:Infinity;
 let legs=origin?streetPlan(r,nav,origin):[];
 // Facing the wrong way on a two-way street can leave no legal route.
 if(!legs.length&&origin){const other=origin.arc.sign>0?origin.arc.e.rev:origin.arc.e.fwd;if(other){const turned={...origin,arc:other};legs=streetPlan(r,nav,turned);if(legs.length)origin=turned}}
 if(!legs.length){nav.distance=Infinity;nav.text='Rejoin the road';nav.cue=null;return null}
 const path=[p];
 let travelled=0;
 if(access>1.7){
  const [x,z]=streetPoint(origin.arc.e,origin.along,origin.arc.sign*cityLane(origin.arc.e));
  path.push({x,z});travelled=hypot(x-p.x,z-p.z)
 }
 for(const {arc,start,stop} of legs){
  travelled+=abs(stop-start);
  if(abs(stop-start)<.001)continue;
  const [x,z]=streetPoint(arc.e,stop,arc.sign*cityLane(arc.e));
  path.push({x,z,edges:arc.to.edges})
 }
 const separation=hypot(p.x-dest.cx,p.z-dest.cz);
 if((separation<12&&origin.arc.e===dest.edge)||travelled<16&&separation<20){
  nav.distance=0;nav.cue=null;
  if(!preview){r.navigation=null;r.message(nav.target[0]+'   ·   Arrived',2.3)}
  return null
 }
 nav.distance=travelled;
 nav.cue=null;
 if(access>1.7){
  // Off the road: point at the street and keep counting down to the goal.
  const q=path[1],turn=yawDelta(atan2(q.x-p.x,q.z-p.z)-r.you.angle),k=(Math.round(turn/(PI/4))+8)%8;
  nav.text='↑↗→↘↓↙←↖'[k]+'  '+origin.arc.e.name+'  ·  '+mapDistance(hypot(q.x-p.x,q.z-p.z));return path
 }
 const wrong=origin.arc.e.one&&cos(origin.arc.heading-r.you.angle)<-.42;
 const look=path.find(t=>hypot(t.x-p.x,t.z-p.z)>17)||path.at(-1);
 const yaw=yawDelta(atan2(look.x-p.x,look.z-p.z)-r.you.angle);
 let arrow=abs(yaw)<.55?'↑':yaw>0?'↱':'↰';
 for(let i=0,at=0;i<legs.length-1;i++){
  const a=legs[i],b=legs[i+1];
  at+=abs(a.stop-a.start);if(at>188)break;
  const delta=yawDelta(b.arc.heading-a.arc.heading);
  if(abs(delta)<.66)continue;
  const back=a.arc.e===b.arc.e;
  nav.cue={turn:back?'↶':delta>0?'↱':'↰',at,back};
  if(at<26)arrow=nav.cue.turn;
  break
 }
 nav.text=wrong?'Wrong way · Stop':arrow+'  '+mapDistance(travelled)+'  ·  '+nav.target[0];
 return path
}

function cityWarning(r){
 if(r.you.v<.82||r.rev)return '';
 if(inBusway(r.you.ground.x,r.you.ground.z))return 'Bus lane';
 if(r.off>.53)return '';
 const p=r.you.ground,e=r.street;
 const dx=p.x-e.x,dz=p.z-e.z,s=dx*e.b+dz*e.a;
 if(s<min(6,.24*e.length)||s>e.length-min(6,.24*e.length))return '';
 const cosAngle=cos(r.you.angle-e.angle),cross=dx*e.a-dz*e.b;
 if(abs(cosAngle)<.75||abs(cross)>e.w)return '';
 if(e.one&&cosAngle<0)return 'Wrong way';
 if(!e.one&&!sharedLane(e)&&cross*Math.sign(cosAngle)<-.68)return 'Keep right';
 if((e.avenue===2&&cross< -1.09)||(e.one&&!e.avenue&&e.name==='Chavchavadze Ave'&&e.w>5&&cross< -e.w+3.09))return 'Bus lane';
 return ''
}

