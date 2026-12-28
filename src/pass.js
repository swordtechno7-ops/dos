
"use strict";
const scrub=n=>{let v=sin(n*76.1357+13.68)*3581.2578;return v-floor(v)};
function cliff(s,side){
 let a=sin(s*.0063+1.72)+.39*cos(s*.0147-.28);
 return smooth(.08,.72,-a*side)
}
// Open-sided rockfall galleries are built in road coordinates so that they follow each bend.
const galleries=[[474,582,1],[1866,1983,-1],[3381,3507,1]];
function shelterAt(s){
 for(const [start,end] of galleries){
  if(s<start-3||s>end+3)continue;
  return smooth(start-3,start+3,s)*smooth(end+3,end-3,s)
 }
 return 0
}
function shadeAt(s){
 const outdoor=.96+.074*cos(s*.034)+.052*sin(s*.0916)-.29*smooth(.16,.93,sin(s*.067+.8)+.49*sin(s*.142)+.27*cos(s*.46))*(.52+cliff(s,-1)*.54);
 let cover=shelterAt(s);
 return mix(outdoor+.13*smooth(41,2,abs(s)),.62+.119*cos(s*TAU/9)+.025*sin(.124*s),cover)
}
function plane(p,x,h,d=0){return proj(point(p,x,h,d))}
function post(k,p,x,y,w,h,flip=0,l=1){
 let a=plane(p,x-w/2,y+h),b=plane(p,x+w/2,y+h),e=plane(p,x-w/2,y),d=plane(p,x+w/2,y);
 quad(k,a,b,d,e,flip?.999:.001,.001,flip?.001:.999,.999,l)
}
function tree(p,x,y,w,h,j,light,flip){
 let P=point(p,x,y);
 let a=proj([P[0]-eye.a*w*.5,P[1],P[2]+eye.b*w*.5]);
 let b=proj([P[0]+eye.a*w*.5,P[1],P[2]-eye.b*w*.5]);
 if(a[2]<.33||(a[0]/a[2]>W&&b[0]/b[2]>W)||(a[0]<0&&b[0]<0))return;
 let u=h*eye.f,v=u*eye.lean;
 quad('tree'+j,[a[0]+v,a[1]-u,a[2]],[b[0]+v,b[1]-u,b[2]],b,a,flip?.998:.002,.002,flip?.002:.998,.998,light)
}
function contour(p,side){
 let s=p.s,r=cliff(s,side),w=HALF+.83+.175*cos(s*.121),rise=r*(1.27+.46*cos(s*.17)+.21*cos(s*.54));
 let q=scrub(s*side),h=1.6+(.71+.258*cos(s*.058)+q*.16)*r*16;
 let V=(x,y)=>plane(p,x*side,y);
 return [V(HALF,0),V(w,-.115),V(w+1.5+q*.59,rise-.32),V(w+1.85+q*2+r*1.75,(h*.39+.44-q)*r-.98),
 V(w+4.8+q*2.3,h*r-1.6),V(23,h*r+(1-r)*-7),V(49,h*r*1.44+(1-r)*-19)]
}
function course(r){
 const lookBack=eye.orbit?min(141+r.you.s,67+162*smooth(.32,-.78,cos(eye.angle-road(r.you.s).a))):eye.inside&&abs(eye.side)>.64?84:0;
 let start=3*floor((r.you.s-eye.arm-3-lookBack)/3),n=eye.rear?42:software?92:123,old,t1=0,t2=0,rails=[],lastLight=0;
 for(let i=0;i<=n;i++){
  let s=start+i*3,p=road(s);
  if(!eye.rear&&!eye.inside&&!eye.orbit&&i>40&&abs(eye.angle-p.a)>1.79)break;
  let light=shadeAt(s),v=s/21.4;
  let left=plane(p,-HALF,0),right=plane(p,HALF,0);
  if(old){
   quad('road',old.left,old.right,right,left,0,old.v,1,v,lastLight,lastLight,light,light)
  }
  for(let side of [-1,1]){
   let j=side<0?0:1,rock=cliff(s,side),grass=1-rock;
   let q=contour(p,side),prev=rails[j],u=s/13.7,sun=(side===-1?.76:1.05)*light;
   let rail=HALF+.4,hi=plane(p,side*rail,.785),lo=plane(p,side*rail,.42);
   // Project the barrier towards the road as its angle to the sunlight changes.
   let beam;
   if(i<43){
    const across=-side*cos(p.a-.38),span=1.67*across-.32;
    if(span>.05){
     beam=[plane(p,side*(HALF-.008),.027),plane(p,side*(HALF-span),.027,-1.31*sin(p.a-.38)),smooth(.06,.58,span)*smooth(.58,1,light)*.58];
     if(prev?.beam)quad('railShade',prev.beam[0],prev.beam[1],beam[1],beam[0],0,0,1,1,prev.beam[2],prev.beam[2],beam[2],beam[2])
    }
   }
   if(i>0){
    let a=prev.q;
    quad('gravel',a[0],a[1],q[1],q[0],0,prev.u*3,.24,u*3,lastLight*.72,lastLight,light,light*.77);
    let g=s/8.5;
    quad('grass',a[1],a[2],q[2],q[1],0,prev.g,.26,g,lastLight*.89,sun*.8,sun*.85,light*.89);
    let k=rock>.24?'rock':'grass',f=sun*(.83+scrub(s+side)*.18);
    quad(k,a[2],q[2],q[3],a[3],prev.u,.86,u,.52,f*.84,f*.82,sun*.83,sun*.84);
    quad(k,a[3],q[3],q[4],a[4],prev.u,.52,u,.011,sun*.8,sun*.81,f*1.24,f*1.21);
    quad('grass',a[4],q[4],q[5],a[5],prev.g,0,g,1,f*.74,sun*.93,light,lastLight);
    quad('grass',a[5],q[5],q[6],a[6],prev.u,0,u,1.7,lastLight*.96,light*.97,.65,.65);
    quad('steel',prev.hi,hi,lo,prev.lo,prev.u*2,.01,u*2,.99,lastLight,light,light*.89,lastLight*.91)
   }
   rails[j]={q,hi,lo,u,beam,g:s/8.5};
   if(i<58||i%2===0){
    post('colors',p,side*(rail+.075),-.12,.145,.86,false,.276*light);
    if(s%15===0)post('post',p,side*(rail+.26),-.09,.19,1.34)
   }
   let num=s*side+(side===1?13:91),z=scrub(num);
   let h=7+scrub(num+5)*10;
   if(!shelterAt(s)&&rock<.4&&z<.38&&sin(s*.037+side*3+2.29)<.56){
    let x=max(6.17+h*.215,7.7+scrub(num+4)*4.51);
    if(i<48&&side===-1){
     let a=road(s-4),b=road(s+4.5),c=road(s+1),d=road(s-7);
     quad('leafshadow',plane(d,min(5.1,h*.6-5),.036),plane(c,min(5.1,h*.6-5),.036),plane(b,-5.3,.036),plane(a,-5.3,.036))
    }
    tree(p,side*x,-1.35,h*.47,h,z<.11?1:z<.195?2:z<.23?3:0,light*(.91+.13*z),z>.21)
   }
   if(i<31&&z>.12&&!shelterAt(s)){
    post('tuft'+floor(2.999*scrub(num+11)),p,side*(6.12+z*.17),-.146,.68+.59*z,.247+scrub(num+3)*.342,z>.51,light);
    if(i<19&&z>.338)post('tuft'+floor(2.999*scrub(num+31)),p,side*(6.57+z*.45),-.1+.23*rock,.9+z,.287+scrub(num+26)*.385,z<.74,sun)
   }
   if(rock<.3&&z>.81)tree(p,side*(7+.63*z),-.42,1.36,1.28,2,light*.97,z>.89);
   if(rock>.27&&z<.78||rock<.25&&z<.6&&cos(.015*s)>.06){
    let x=rock>.27?14:18;
    tree(p,side*(x+z*7),rock>.27?rock*(7+cos(s*.058)*3):-5.35,h*.45,h*1.14,z<.17?1:z>.58?2:0,.77+z*.29,z<.4)
   }
   if(!shelterAt(s)&&p.turn&&p.turn.dir===-side&&s>p.turn.a-10&&s<p.turn.b-14&&s%27===0){
    let x=side*6.21;
    post('colors',p,x,.1,.13,1.29,false,.32);
    post('sign',p,x,1.38,1.78,.9,side===1)
   }
   if((s%1200<39||s%1200>1144)&&s%18===0&&s>=16){
    post('flag',p,side*5.95,.02,.81,3.42,false,.96)
   }
  }
  old={p,left,right,v};lastLight=light
 }
 rockfallGalleries(r.you.s);
 let finish=road(LENGTH);
 if(LENGTH-r.you.s<374){
  post('finish',finish,0,5,12.24,1.54);
  for(let j of [-1,1])post('colors',finish,5.76*j,0,.61,5,false,.19);
 }
 for(let n of [0,LENGTH]){
  if(n>r.you.s+374||n<r.you.s-14)continue;
  const a=road(n),b=road(n+1.33);
  quad('checkers',plane(a,-5,.016),plane(a,5,.016),plane(b,5,.016),plane(b,-5,.016),0,0,7.5,1)
 }
}
function tireEffects(r){
 let a=r.traces;
 if(!a.length)return;
 const c=r.you,power=!!r.slideOn;
 for(let i=0;i<=a.length;i++){
  const head=i===a.length;
  const q=head?rubberMark(c,r.skid,r.clock):a[i],age=r.clock-q.t,prev=a[i-1];
  if(!r.freeHeading&&!eye.orbit&&q.s<eye.s-eye.arm-1||age>(r.roam?6.5:.77))continue;
  for(let side of [-1,1]){
   const contact=m=>{
    if(r.roam){const p=m.origin||c.ground;return [{...p,x:p.x-LR*sin(m.a),z:p.z-LR*cos(m.a),r:cos(m.a),f:sin(m.a)},side*TRACK*.5]}
    return [road(m.s-LR*cos(m.a)-side*TRACK*.5*sin(m.a)),m.x-LR*sin(m.a)+side*TRACK*.5*cos(m.a)]};
   const [p,x]=contact(q);
   if(prev&&q.s-prev.s<1.35&&q.t-prev.t<.12){
    const [b,x0]=contact(prev);
    quad('rubber',plane(b,x0-.144,.015),plane(b,x0+.144,.015),plane(p,x+.144,.015),plane(p,x-.144,.015),0,0,1,1,q.level*.82*smooth(6.5,3,age))
   }
   if(head||age>.77)continue;
   const phase=scrub(floor(q.s*156)+side);
   if((!power&&phase>.74)||q.level<.29)continue;
   const size=(power?.86:.49)+age*((power?4.32:3.26)+phase),offset=x+side*(.1+age*1.2)+age*(phase-.37)*2.4;
   const y=.14+age*(1.68+phase);
   post('mist',p,offset,y-.46*size,size*1.2,size,phase<.5,
      (q.level-.21)*(.14+(power?.31:.59)*smooth(0,.095,age))*smooth(power?.72:.49,.14,age))
  }
 }
}
function drawWorld(r,view,t,background){
 for(let key in tex)tex[key].n=0;
 glowPoints.length=0;vehicles.length=0;
 camera(r,view,t);sky(background,r.city);
 vehicle(r.you,true,view===1||view===2||inParkShot(r),r);
 for(let c of r.cars)if(c!==r.you&&c.s>r.you.s-(eye.orbit?230:eye.inside?48:11)&&c.s<r.you.s+360)vehicle(c,false,0,r);
 if(r.roam){
  if(r.flow)for(const v of viewTraffic(r)){
   if(r.city){vehicle(v,false,0,r);continue}
   const ahead=v.s-r.you.ground.z;if((eye.inside||eye.orbit||ahead> -3.2||abs(v.ground.x-r.you.ground.x)>=2.21)&&ahead> (eye.orbit?-250:eye.inside?-46:-12)&&ahead<(software?228:322))vehicle(v,false,0,r)
  }
  if(r.city)vakeTiles(r,null);else drawValleyLite(r,t);if(view===0||view===3)tireEffects(r);graphics();return
 }
 course(r);
 for(let car of r.cars){
  if(car.s<eye.s-2||car.s>eye.s+45)continue;
  const light=shelterAt(car.s+7);
  if(light>0){
   for(let side of [-1,1]){
    const pt=(n,w)=>plane(road(car.s+n),clamp(car.x+side*.66+sin(car.angle)*n,-3.94,3.94)+w,.037);
    for(let n=2;n<20;n+=3){
     let a=.82+(n-2)*.118,b=a+.351;
     quad('beam',pt(n,-a),pt(n,a),pt(n+3,b),pt(n+3,-b),0,(n-2)/18,1,(n+1)/18,light*.619)
    }
   }
  }
 }
 if((view===0||view===3)&&r.traces.length)tireEffects(r);
 graphics()
}

function rockfallGalleries(s){
 for(let [begin,end,wall] of galleries){
  if(s>end+14||s<begin-354)continue;
  const pt=(p,x,y,z=0)=>plane(p,x*wall,y,z);
  const face=(k,p,x0,y0,x1,y1,z,t,u=1,v=1)=>quad(k,pt(p,x0,y1,z),pt(p,x1,y1,z),pt(p,x1,y0,z),pt(p,x0,y0,z),0,0,u,v,t);
  for(let n=begin;n<=end;n+=9){
   if(n<s-20||n>s+348)continue;
   const a=road(n),b=road(n+9);
   const band=(k,x,y,x1,y1,t,t1=t,u=1,v=1)=>{
    quad(k,pt(a,x,y),pt(b,x,y),pt(b,x1,y1),pt(a,x1,y1),0,0,u,v,t,t,t1,t1)
   };
   if(n<end){
    band('concrete',6.12,-.12,6.12,5.31,.329,.467,1.35,1);
    band('concrete',6.12,5.28,-6.16,5.28,.28,.49,1.47,2);
    band('concrete',6.12,4.32,5.59,5.28,.327,.234);
    band('concrete',-6.16,4.2,-5.695,5.28,.51,.42);
    band('concrete',-6.11,4.24,-6.11,5.91,.561,.875);
    band('concrete',-6.78,5.91,7,5.91,.88);
    band('colors',6.103,1.125,6.103,1.271,.569);
    band('colors',6.1,1.27,6.1,1.32,.223);
    for(let x of [-3.45,3.45]){
     band('colors',x-.087,5.243,x+.087,5.243,.128);
     quad('lamp',pt(a,x-.138,5.211,1.72),pt(a,x-.138,5.211,3.87),pt(a,x+.138,5.211,3.87),pt(a,x+.138,5.211,1.72))
    }
    // Bands of light across the asphalt between concrete piers.
    for(let j=0;j<3;j++){
     const t=road(n+j*3),q=road(n+j*3+3),r0=j===0?.23:.5,r1=j===2?.23:.5;
     quad('cast',pt(t,-5.34,.024),pt(t,4.31,.024,1.32),pt(q,4.31,.024,1.32),pt(q,-5.34,.024),.28,.34,.72,.67,r0,.42,.42,r1)
    }
   }
   face('concrete',a,-6.91,-.34,-6.024,5.35,-.34,.59,.294,1.1);
   face('concrete',a,-6.91,-.34,-6.024,5.35,.341,.62,.294,1.1);
   quad('concrete',pt(a,-6.023,-.34,-.34),pt(a,-6.023,5.35,-.34),pt(a,-6.023,5.35,.34),pt(a,-6.023,-.34,.34),0,0,1,.26,.47);
   face('concrete',a,-6.19,4.76,6.19,5.318,-.308,.437,3.8,.14);
   quad('concrete',pt(a,-6.18,4.76,-.31),pt(a,6.18,4.76,-.31),pt(a,6.18,4.76,.31),pt(a,-6.18,4.76,.31),0,0,3.5,.21,.255);
   if(n===begin||n===end){
    face('concrete',a,-6.93,4.765,7.12,6.18,-.38,.891,4,.45);
    face('concrete',a,6.08,-.316,7.19,5.283,-.38,.723,.35,1.1);
    face('colors',a,-6.96,6.14,7.23,6.23,-.404,.405);
    for(let j of [-1,1])face('hazard',a,j*6.094,.698,j*6.646,2.91,-.409,.85);
   }else{
    face('lamp',a,-6.39,1.07,-6.09,1.186,-.351,.95)
   }
  }
 }
}

