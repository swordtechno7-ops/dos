
"use strict";
// Car coordinates are in metres. +Z is forward, Y is up and the rear axle is at .86 m.
const marque=['Aquila RS','Veloce GT','Tempesta R'];
// Name, colour, price in Vake (GEL). The track modes offer every finish free.
const finishes=[['Arancio','#ff6215',0],['Corsa','#ed1c2c',50],['Glacier','#e7edf1',0],['Riviera','#0675e9',50],['Acid','#e6ed33',50],['Graphite','#41454c',0],['Viola','#8c46e9',60],['Laguna','#0ac8b2',60],
 ['Matte black','#121315',100],['Kakheti red','#6d1024',60],['Mint','#8fe0bd',60],['Rose','#f08fb4',60],['Cream','#efdfc0',50],['Gold','#c8932a',150],['Deep violet','#4a2fae',60]];
const garagePicks=[[1,3],[2,1],[1,2],[0,4]];
const paintRGB=s=>[1,3,5].map(n=>parseInt(s.slice(n,n+2),16)/255);
const fleet=new Map();
function modelFor(style,lod){
 const k=style*10+lod;
 if(!fleet.has(k))fleet.set(k,buildCar(style,lod));
 return fleet.get(k)
}
function buildCar(style,lod,interior=false){
 const rs=style===0,gt=style===1,cup=style===2,high=lod===0,mid=lod<2,far=lod>=2;
 const verts=[],ids=[];let motion=0;
 // Surface constants store the finish type followed by its reflectance.
 const paint=[1,1,1,1],darkPaint=[1,.62,.62,.62],shade=[0,.024,.028,.039],black=[0,.047,.053,.064],
 rubber=[8,.088,.095,.107],alloy=[3,.58,.60,.63],titanium=[3,.26,.28,.315],gun=[3,.125,.138,.153],
 chrome=[3,.74,.76,.8],glass=[2,.028,.058,.083],piano=[4,.038,.043,.05],carbon=[11,.066,.071,.078],
 red=[5,1,.065,.012],led=[6,.8,.925,1],mesh=[7,.072,.084,.1],tail=[4,.37,.006,.015],stop=[10,.9,.025,.01],
 gold=[3,.89,.55,.095],line=[0,.019,.017,.019],caliper=[0,.93,.12,.012];
 const curve=(values,z)=>{
  let j=0;while(j<values.length-2&&values[j+1][0]<z)j++;
  let a=values[j],b=values[j+1],c=values[max(j-1,0)],d=values[min(j+2,values.length-1)];
  let len=b[0]-a[0],t=clamp((z-a[0])/len),s=1-t;
  return a[1]*s*s*(1+2*t)+b[1]*t*t*(3-2*t)+len*t*s*((b[1]-c[1])/(b[0]-c[0])*s-(d[1]-a[1])/(d[0]-a[0])*t)
 };
 const unit=(x,y,z)=>{let inv=1/(hypot(x,y,z)||1);return[x*inv,y*inv,z*inv]};
 const cross=(a,b)=>unit(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]);
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const blend=(a,b,f)=>[mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f)];
 const vs=(n)=>Array.isArray(n)?n:Array.from({length:n+1},(_,i)=>i/n);
 // Shared vertices across the patch give continuous normals. Separate patches make creases.
 function patch(col,nx,ny,fn,wrapX=false,wrapY=false){
  const xx=vs(nx),yy=vs(ny),w=xx.length,h=yy.length,offset=verts.length/11;
  const grid=yy.map((y,j)=>xx.map((x,i)=>fn(x,y,i,j)));
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   let a=grid[j][i],du=sub(grid[j][i+1]||grid[j][wrapX?1:i],grid[j][i-1]||grid[j][wrapX?w-2:i]);
   let dv=sub((grid[j+1]||grid[wrapY?1:j])[i],(grid[j-1]||grid[wrapY?h-2:j])[i]);
   let n=cross(du,dv),k=offset+j*w+i,ao=a[3]??1;
   if(n[0]===0&&n[1]===0&&n[2]===0)n=[0,1,0];
   verts.push(a[0],a[1],a[2],...n,col[1]*ao,col[2]*ao,col[3]*ao,col[0],motion);
   if(i&&j)ids.push(k-w-1,k-w,k,k-w-1,k,k-1)
  }
 }
 function strip(col,a,b,c,d){patch(col,1,1,(u,v)=>blend(blend(a,b,u),blend(d,c,u),v))}
 function block(col,a,b,c,d,off){
  const [e,f,g,h]=[a,b,c,d].map(p=>[p[0]+off[0],p[1]+off[1],p[2]+off[2]]);
  strip(col,a,b,c,d);strip(col,e,f,g,h);strip(col,a,b,f,e);strip(col,b,c,g,f);
  strip(col,c,d,h,g);strip(col,d,a,e,h)
 }
 function bar(col,A,B,w,h){
  const v=sub(B,A),q=cross(v,abs(v[1])>abs(v[0])+abs(v[2])?[1,0,0]:[0,1,0]),r=cross(v,q);
  const f=(p,s)=>p.map((x,i)=>x+q[i]*s*w*.5-r[i]*h*.5);
  block(col,f(A,-1),f(A,1),f(B,1),f(B,-1),r.map(x=>x*h))
 }
 function oval(col,p,r,n=12,k=6){
  patch(col,n,k,(u,v)=>{let a=u*TAU,b=(v-.5)*3.139;return [p[0]+r[0]*cos(a)*cos(b),p[1]+r[1]*sin(b),p[2]+r[2]*sin(a)*cos(b)]},true)
 }
 function lathe(col,axis,p,rings,n,oval=1){
  patch(col,n,rings.map((_,i)=>i),(u,v)=>{
   const [along,r,lum]=rings[v],a=TAU*u;return axis===0?[p[0]+along,p[1]+r*cos(a),p[2]+r*sin(a)*oval,lum]:[p[0]+r*cos(a)*oval,p[1]+r*sin(a),p[2]+along,lum]
  },true)
 }
 function bead(col,pts,r=.004,n=4){
  const frames=pts.map((p,i)=>{
   const t=sub(pts[min(i+1,pts.length-1)],pts[max(0,i-1)]);
   const f=cross(t,abs(t[0])<abs(t[1])+abs(t[2])?[1,0,0]:[0,1,0]);
   return [f,cross(f,t)]
  });
  patch(col,n,pts.map((_,i)=>i),(u,j)=>pts[j].slice(0,3).map((v,i)=>v+r*(cos(u*TAU)*frames[j][0][i]+sin(u*TAU)*frames[j][1][i])),true)
 }
 const seq=(from,to,n)=>vs(n).map(u=>mix(from,to,u));
 if(style>=30){buildScooterLite(style,{bar,lathe,oval});return {vertices:new Float32Array(verts),indices:new Uint16Array(ids)}}
 if(style>=10){
  buildTrafficBody(style-10,lod,{patch,strip,bar,lathe,oval,bead,curve,seq,blend,moving:n=>{motion=n}});
  return {vertices:new Float32Array(verts),indices:new Uint16Array(ids)}
 }
 const wheelZ=[REAR,FRONT],wheelR=RADIUS,axle=TRACK*.5,arc=.410,end=4.54;
 const widthCurve=[[0,.896],[.19,.975],[.56,1.007],[.88,1.012],[1.35,.982],[1.98,gt?.955:.923],[2.73,.925],[3.19,.982],[3.64,.998],[4.01,.969],[4.34,.921],[end,.828]];
 const deckCurve=[[0,.832],[.1,.862],[.28,.823],[.68,.833],[1.29,.863],[1.92,.899],[2.67,.873],[3.19,.795],[3.69,.666],[4.15,.563],[end,.491]];
 const shoulderCurve=[[0,.812],[.32,.856],[.84,.902],[1.38,.865],[2.13,gt?.799:.755],[2.79,.748],[3.35,.824],[3.64,.833],[3.91,.777],[4.21,.642],[end,.497]];
 const width=z=>curve(widthCurve,z)+(rs?.057*smooth(1.73,.51,z):0),
 deck=z=>curve(deckCurve,z)+(rs?.022*smooth(.34,0,z):0),
 shoulder=z=>curve(shoulderCurve,z)+(rs?.051*smooth(1.86,.71,z)+.017*smooth(2.86,3.67,z):0);
 const edge=(z,u)=>z+(u*u*.114+pow(abs(u),8)*.062)*(smooth(.54,0,z)-1.35*smooth(3.94,end,z));
 const rise=(z,u)=>{
  let k=abs(u),a=deck(z),b=shoulder(z);
  return mix(a,b,smooth(.495,.884,k))+.016*(1-k*k)-.023*smooth(.86,1,k)
    -.016*exp(-((k-.596)**2)/.002)*smooth(3.19,3.8,z)
    -.022*exp(-((k-.617)**2)/.004)*smooth(1.82,.65,z)
 };
 const arch=z=>min(abs(z-wheelZ[0]),abs(z-wheelZ[1]));
 // Cut the rear valance up around the tires and expose the trailing shoulders.
 const cutout=u=>.203*smooth(.56,.973,abs(u));
 const startY=z=>.141+.042*smooth(.52,.08,z)+.026*smooth(4.05,end,z)+cutout(1)*smooth(.583,.246,z);
 const lower=z=>{let d=arch(z);return d>arc?mix(.342,startY(z),smooth(arc,arc+.035,d)):.342+sqrt(max(0,arc*arc-d*d))};
 function sideX(z,y){
  let d=arch(z),outer=width(z),top=rise(z,1);
  const f=smooth(.08,.19,top-y),skirt=smooth(.44,.17,y),door=smooth(1.24,1.92,z)*smooth(3.23,2.45,z);
  return outer-.028*(1-smooth(0,.064,top-y))-.031*f+.011*smooth(.28,.44,top-y)
      +.023*smooth(.61,.41,d)-.060*skirt+.041*smooth(.233,.152,y)
      -.073*door*smooth(.71,.32,y)+.014*exp(-((y-.605)**2)/.001)*door
 }
 const topPt=(z,u,lift=0)=>[u*(width(z)-.028),rise(z,u)+lift,edge(z,u)];
 const sidePt=(s,z,y,out=0)=>[s*(sideX(z,y)+out),y,edge(z,1)];
 const zs=[...seq(0,end,[44,30,15][lod])];
 for(let z of wheelZ)for(let s of [-1,1]){
  for(let t of seq(0,PI*.5,high?9:far?3:5))zs.push(z+s*arc*sin(t));
  zs.push(z+s*(arc+.035))
 }
 zs.sort((a,b)=>a-b);const rows=zs.filter((v,i)=>i===0||abs(v-zs[i-1])>.0001);
 const topSteps=far?[0,.52,.83,.965,1]:[0,.18,.34,.48,.54,.59,.67,.75,.837,.89,.94,.972,1];
 for(let s of [-1,1]){
  patch(paint,topSteps,rows,(u,z)=>{
   const p=topPt(z,s*u);
   if(!interior)return p;
   // Recess the deck below the window sills for the cabin under the tinted glass.
   const room=(1-smooth(.75,.94,u))*smooth(.86,1.73,z)*smooth(gt?3.26:3.39,2.96,z);
   p[1]=mix(p[1],.44,room);
   return [...p,1-.985*min(1,room*5)]
  });
  patch(paint,far?[0,.16,.42,.82,1]:[0,.036,.095,.14,.199,.36,.496,.62,.79,.9,.96,1],rows,(t,z)=>{
   let y=mix(rise(z,1),lower(z),t);
   return [...sidePt(s,z,y),1-.2*smooth(.397,.129,y)]
  });
  patch(shade,1,rows,(u,z)=>{let y=lower(z);return blend(sidePt(s,z,y),[s*.57,y-.038,edge(z,1)],u)});
  patch(black,1,rows,(u,z)=>[s*.573,mix(.139,min(.707,deck(z)-.086),u),edge(z,1)]);
  if(mid)for(let z of wheelZ){
   patch(black,1,high?30:14,(t,u)=>{let a=u*PI,b=z+arc*cos(a),y=.342+arc*sin(a);return sidePt(s,b,y+.002-t*.017,-.008-t*.023)});
   patch(paint,2,high?32:14,(t,u)=>{let a=u*PI,d=arc+t*.028,b=z+d*cos(a),y=.342+d*sin(a);
    return sidePt(s,b,y,.002+.008*(1-t))})
  }
 }
 strip(shade,[-.64,.133,.156],[.64,.133,.156],[.64,.133,4.32],[-.64,.133,4.32]);
 // Fastback, roof and windscreen. The pillars run from the sill to the edge of the roof.
 const crown=gt?1.319:cup?1.195:1.246;
 const rearGlass=gt?.53:rs?.297:.39,frontGlass=gt?3.31:3.49;
 const roofProfile=[[rearGlass,.818],[.87,gt?.976:rs?.961:.923],[1.26,gt?1.138:rs?1.071:1.025],[1.71,crown-.077],[2.04,crown-.013],[2.32,crown],[2.52,crown-.016],[2.72,crown-.065],[frontGlass-.18,.889],[frontGlass,.767]];
 function cabin(z,u){
  let f=abs(u),t=smooth(1.34,2.13,z)*smooth(2.47,3.37,z);
  let w=.483+.107*smooth(.65,1.84,z)+.107*smooth(2.54,frontGlass,z);
  let zp=z+f*f*(.081-.225*smooth(2.39,frontGlass,z));
  return [u*w,curve(roofProfile,z)-(.027+.027*t)*f*f-.012*pow(f,6),zp]
 }
 const windowEdge=(s,z,t)=>{
  let on=clamp((z-rearGlass)/(frontGlass-rearGlass)),a=cabin(z,s);
  let b=topPt(z,s*(.811+.119*sin(PI*on)),-.016);
  b[2]+=mix(-.026,.073,on)*sin(PI*on);
  return [mix(a[0],b[0],t)+s*.016*sin(t*PI),mix(a[1],b[1],t)+.02*sin(t*PI),mix(a[2],b[2],t)]
 };
 let last=rearGlass;
 for(let [endZ,mat,num] of [[gt?1.72:1.84,glass,13],[1.92,piano,2],[gt?2.52:2.48,gt?paint:carbon,7],[2.55,piano,1],[frontGlass,glass,12]]){
  let cuts=seq(last,endZ,high?num:mid?Math.ceil(num*.58):Math.ceil(num*.25));
  patch(mat,far?6:mid&&!high?10:18,cuts,(t,z)=>cabin(z,t*2-1));
  last=endZ
 }
 for(let s of [-1,1]){
  let k=rearGlass;
  for(let [b,col,n] of [[gt?1.03:1.32,paint,10],[1.47,cup?carbon:paint,3],[1.51,piano,1],[1.89,glass,4],[1.94,piano,1],[frontGlass-.219,glass,13],[frontGlass-.16,piano,1],[frontGlass,paint,3]]){
   patch(col,far?2:5,seq(k,b,max(1,floor(n*(high?1:mid?.66:.32)))),(u,z)=>windowEdge(s,z,u));k=b
  }
  if(mid){
   let rim=z=>{let p=cabin(z,s);return [p[0],p[1]-.003,p[2]]};
   bead(paint,seq(rearGlass,frontGlass,32).map(rim),gt?.029:.023,6);
   bead(piano,seq(1.47,frontGlass-.16,20).map(z=>windowEdge(s,z,.916)),.011);
   if(gt)bead(alloy,seq(1.47,frontGlass-.16,20).map(z=>windowEdge(s,z,.925)),.005);
   // Engine bay side vents and bonnet seams.
   for(let n=0;n<(cup?8:5);n++){
    const z=.44+n*.10;
    patch(piano,4,1,(u,v)=>topPt(z+v*.038+u*.041,s*(.637+.125*u),.006))
   }
   bead(line,seq(frontGlass-.01,4.5,14).map(z=>topPt(z,s*(.54+.097*(4.5-z)),.006)),.004);
   if(cup)for(let j=0;j<4;j++)patch(piano,3,2,(u,v)=>topPt(3.69+.074*j+v*.053+.069*u,s*(.31+.18*u-.05*v),.006));
  }
  // Rocker, door seam and recessed intake.
  const sill=seq(1.265,3.207,mid?13:4);
  patch(carbon,[0,.66,.78,1],sill,(v,z)=>{
   let x=width(z),blade=.068*smooth(1.8,1.26,z);
   let y=.109+(.103+blade)*v;
   return [s*(x+.039*sin(PI*v)-.055*v+.014),y,z]
  });
  if(mid){
   patch(paint,1,sill,(v,z)=>[s*(width(z)+.037+.004*v),.137+.019*v+.021*smooth(1.8,1.26,z),z]);
   let f=(z,y,w=.008)=>sidePt(s,z,y,w);
   if(high){
    let seam=[[1.86,.774],[1.82,.69],[1.845,.57],[1.895,.473],[1.991,.297],[2.075,.239],[2.31,.226],[2.72,.223],[2.936,.247],[2.978,.307],[3.011,.448],[3.013,.642],[2.998,.776]];
    bead([0,.13,.057,.029],seam.map(([z,y])=>f(z,y,.011)),.0034);
    bar(gun,f(1.97,.671,.01),f(2.136,.669,.01),.02,.023);
    bar(alloy,f(1.995,.673,.024),f(2.125,.673,.024),.008,.006)
   }
   if(!gt){
    const intake=(u,v,pad)=>{let z=1.339+.503*u+.165*v-.14*u*v;
     return f(z,mix(.259+.187*u,.643+.035*u,v),.019+pad+.008*sin(PI*v))};
    patch(mesh,6,5,(u,v)=>intake(u,v,0));
    patch(darkPaint,5,4,(u,v)=>intake(u,v*.16,.018*v));
    patch(paint,6,3,(u,v)=>intake(u,1-v*.107,.025*v));
    for(let j=0;j<2;j++)patch(gun,6,1,(u,v)=>intake(u,.31+.251*j+.048*v,.009));
    patch(paint,6,5,(u,v)=>intake(.944+.107*u,v,.045*(1-u)))
   }else{
    for(let j=0;j<3;j++)bar(gun,f(3.12-j*.062,.58,.01),f(3.04-j*.062,.402,.012),.027,.016)
   }
   // Mirror arms, painted caps and mirrored inset.
   const m=[s*1.042,.888,2.967];
   bar(gun,[s*.762,.803,2.903],[s*1.015,.873,2.968],.046,.041);
   oval(piano,m,[.149,.06,.081],high?16:9,5);
   oval(paint,[m[0],.913,2.98],[.151,.047,.079],high?16:9,5);
   oval(piano,[m[0],.89,2.923],[.142,.057,.026],14,5);
   oval(high&&interior?[15,.69,.81,.92]:alloy,[m[0],.89,2.906],[.127,.046,.014],16,6)
  }
 }
 if(rs&&mid){
  // A glass liftback with two buttresses, cooling slots and a visible engine cradle.
  const under=(z,u,y)=>{const q=cabin(z,u);q[1]+=y;return q};
  patch(black,10,9,(u,v)=>under(.38+1.45*v,u*2-1,-.094));
  patch(gun,2,6,(u,v)=>under(.536+1.05*v,(u-.5)*.29,-.034));
  for(const s of [-1,1]){
   patch(paint,4,14,(u,v)=>under(.318+1.54*v,s*(.972-.144*(1-v)*(1-v)+.157*u*(1.12-v)),.007+.019*sin(PI*u)*(1-v)));
   const spine=(z,t,y)=>{const p=windowEdge(s,z,t);p[1]+=y;return p};
   patch(piano,4,12,(u,v)=>spine(.442+v*.913,.122+.384*(1-v*.59)*u,.009));
   for(let j=0;j<6;j++){
    const v=.09+j*.14;
    patch(titanium,4,1,(u,q)=>spine(.442+v*.913+.041*q-.055*u,.127+.371*(1-v*.59)*u,.017+.018*(1-q)));
   }
   if(high){
    bead(piano,seq(.407,1.815,16).map(z=>under(z,s*(.984-.137*((1.858-z)/1.54)**2),.012)),.009);
    const manifold=[4,.58,.046,.019];
    patch(manifold,7,12,(u,v)=>under(.616+.803*v,s*(.185+.333*u),-.049+.015*sin(PI*u)));
    for(let j=0;j<5;j++){
     const z=.678+j*.158;
     bar(alloy,under(z,s*.223,-.03),under(z+.073,s*.483,-.033),.012,.009);
    }
    bead(titanium,seq(.54,1.65,11).map(z=>under(z,s*(.723-.648*(z-.54)), -.021)),.017,7);
    for(let i=0;i<7;i++)bead([0,.073,.047,.031],seq(0,.864,9).map(u=>under(.603+i*.153,s*u,.003)),.0015,3)
   }
  }
 }
 if(cup){
  for(let j=0;j<8;j++){
   let z=.555+j*.149;
   patch(carbon,mid?12:4,2,(t,v)=>{
    let [x,y,b]=cabin(z+v*.113,(2*t-1)*.965);
    return [x,y+(.042-.041*v)*(1-.91*pow(abs(2*t-1),8)),b-.014*(1-v)]
   });
   if(mid)patch(gun,10,1,(t,v)=>{
    let [x,y,b]=cabin(z,(2*t-1)*.968);return [x,y+(.042-.022*v)*(1-.91*pow(abs(2*t-1),8)),b-.014]
   })
  }
 }
 // Join the windshield to the cowl, and cover the hidden underside of the passenger cell.
 for(let z of [frontGlass,rearGlass])for(let s of [-1,1]){
  patch(piano,10,1,(t,v)=>blend(cabin(z,s*t),topPt(z,s*t*.855),v));
  patch(paint,6,1,(t,v)=>blend(windowEdge(s,z,t),topPt(z,s*(.64+t*.19)),v))
 }
 if(interior){
  const leather=[0,.137,.139,.149],suede=[0,.062,.068,.078],belt=[0,.272,.106,.045];
  for(const s of [-1,1]){
   const x=.39*s;
   // Bucket seats, separate bolsters, head restraints and harness webbing.
   oval(suede,[x,.61,2.21],[.264,.096,.346]);
   oval(leather,[x,.816,2.003],[.236,.237,.078]);
   oval(suede,[x,1.027,1.997],[.145,.115,.079]);
   for(const h of [-1,1]){
    oval(suede,[x+h*.18,.798,2.054],[.067,.186,.11]);
    bar(belt,[x+h*.085,.96,2.07],[x+h*.103,.666,2.11],.036,.011)
   }
   bar(black,[s*.74,.661,1.58],[s*.755,.66,2.91],.046,.12);
   bead(black,seq(1.502,frontGlass-.165,23).map(z=>windowEdge(s,z,.983)),.015,6);
   bead(black,seq(2.55,frontGlass,14).map(z=>cabin(z,s*.972)),.014,6)
  }
  // The software renderer batches the driver into the cabin. The physical
  // renderer has a separate animated driver attached to the suspension.
  if(interior==='seated'){
   const level=cup?.987:gt?1.051:1.033;
   oval(leather,[-.386,.787,2.19],[.215,.24,.111]);
   oval([0,.61,.62,.62],[-.383,level,2.217],[.134,.145,.147],16,10);
   oval(piano,[-.383,level+.021,2.243],[.139,.067,.145],14,8);
   oval([0,1,.299,.028],[-.383,level-.029,2.226],[.134,.019,.143]);
   for(const side of [-1,1]){
    const from=[-.386+side*.169,.896,2.251],to=[-.382+side*.142,.854,2.614];
    bead(suede,[from,[-.39+side*.21,.716,2.37],to],.056,8);
    oval(leather,to,[.053,.06,.042])
   }
  }
  // Dashboard and the top of the binnacle are visible through the windscreen.
  oval(suede,[0,.719,2.935],[.766,.105,.244],22,7);
  oval(black,[-.39,.812,2.855],[.235,.08,.163]);
  oval(black,[0,.598,2.489],[.144,.138,.49]);
  const center=[-.382,.784,2.623];
  bar(black,center,[-.382,.709,2.982],.075,.075);
  const at=a=>[center[0]+.161*cos(a),center[1]+.154*sin(a),center[2]+.042*sin(a)];
  bead(black,seq(0,TAU,32).map(at),.016,7);
  for(let a of [0,PI,PI*1.5])bar(gun,center,at(a),.03,.017);
  oval(black,center,[.064,.059,.032]);
  bar(black,[0,crown-.052,2.6],[0,crown-.149,2.717],.026,.014);
  oval(piano,[0,crown-.132,2.715],[.119,.033,.029]);
  for(let i of [-1,1]){
   const blade=seq(-.383,.383,14).map(x=>cabin(frontGlass-.09+.052*x,x+.422*i));
   bead(suede,blade.map(([x,y,z])=>[x,y+.008,z]),.007,6)
  }
 }
 // Wraparound fascias follow the bumper radius. Trim is offset in the surface normal direction.
 function face(front,u,t,out=0){
  const z=front?end:0,hi=rise(z,u),mag=abs(u);
  let y=mix(startY(z),hi,t);
  if(!front)y-=(cutout(1)-cutout(u))*(1-t);
  let w=sideX(z,mix(startY(z),rise(z,1),t));
  let lip=.048*sin(PI*t)-.045*exp(-((t-.77)**2)/.011)-.042*smooth(.232,.04,t);
  let za=edge(z,u)+(front?1:-1)*(lip*(1-pow(mag,7))+out);
  return [u*w,y,za,1-.36*smooth(.46,0,t)]
 }
 function fascia(col,front,s,l,r,b,t,offset=.008,n=8,m=2){
  const val=(f,a)=>typeof f==='function'?f(a):f;
  patch(col,far?min(n,4):n,m,(u,v)=>face(front,s*mix(val(l,v),val(r,v),u),mix(val(b,u),val(t,u),v),val(offset,v)))
 }
 for(let s of [-1,1]){
  for(let front of [false,true]){
   const rows=far?[0,.22,.45,.6,.76,.91,1]:[0,.04,.09,.18,.28,.37,.51,.555,.611,.71,.766,.83,.875,.929,.968,1];
   patch(paint,high?15:mid?10:6,rows,(u,t)=>face(front,s*u,t));
   // Full-width front splitter and sculpted diffuser along the lower bumper.
   let pad=front?.088:.079;
   patch(carbon,mid?14:6,[0,.078,.59,.85,1],(u,v)=>{
    const a=face(front,s*u,0);
    return [a[0]*(1.04-.03*v),.108+.084*v+(front?.012:cutout(u)*1.086),a[2]+(front?1:-1)*(pad+.02*sin(PI*v)-.08*v)]
   });
   patch(black,8,1,(u,v)=>{let a=face(front,s*u,0);return [a[0]*1.04,.108+(front?.012:cutout(u)*1.086),a[2]+(front?1:-1)*(pad-.43*v)]})
  }
  // Front intake, side ducts and LED eyebrows.
  fascia(mesh,true,s,0,v=>.48-.141*v,0,u=>.608-.065*u,.016,8,4);
  fascia(piano,true,s,v=>.505+.115*v,.937,.05,u=>.527-.101*u,.019,7,3);
  if(mid)for(let j=0;j<3;j++)fascia(gun,true,s,.558+.042*j,.914,.102+.115*j,.146+.115*j,.034);
  fascia(piano,true,s,v=>.34+.123*v,v=>.933+.026*v,u=>.64+.106*u,u=>.804+.161*u,.016,10,3);
  fascia(led,true,s,.426,.922,u=>.752+.124*u,u=>.794+.132*u,.024);
  if(mid){
   for(let k=0;k<(gt?2:3);k++){
    let x=.525+.122*k;
    fascia(led,true,s,v=>x+v*.045,v=>x+.051+v*.045,u=>.697+.027*k,u=>.745+.03*k,.035,2,1)
   }
   patch(piano,4,7,(v,u)=>topPt(4.534-u*(gt?.334:.437),s*(.507+.214*u+.39*v*(1-.69*u)),.009));
   patch(led,1,6,(v,u)=>topPt(4.534-u*.379,s*(.862-.085*u+.034*v),.013));
  }
  if(rs&&mid){
   // Pierced hood, twin rows of LED running lights and sculpted splitter lips.
   for(const j of [0,1]){
    patch(led,1,7,(v,u)=>topPt(4.503-u*.262,s*(.574+.094*j+.128*u+.029*v),.016));
    fascia(led,true,s,.44,.925,u=>.691+.117*u,u=>.713+.117*u,.04,10,1)
   }
   const hoodSlot=(u,v,dy)=>topPt(3.685+.091*u+(.452-.133*u)*v,s*(.223+.196*u-.071*v+.022*sin(PI*v)),dy);
   patch(piano,6,8,(u,v)=>hoodSlot(u,v,.006));
   patch(carbon,7,7,(u,v)=>hoodSlot(.07+.86*u,.021+.76*v,.012));
   for(let j=0;j<4;j++)patch(titanium,6,2,(u,v)=>hoodSlot(.09+.81*u,.061+.18*j+v*.043,.019-.005*v));
   bead(darkPaint,seq(0,1,12).map(t=>hoodSlot(1,t,.012)),.009);
   for(let i=0;i<3;i++)patch(gun,4,2,(u,v)=>topPt(3.43+i*.073+.061*u+.028*v,s*(.71+.154*u),.009));
   for(let j=0;j<2;j++)fascia(titanium,true,s,.572,.942,.134+.133*j,.162+.133*j,.054,8,1)
  }
  // Recessed rear grille with dark surrounds and raised fender edges.
  const topBand=u=>.913-.034*cos(u*PI);
  const low=u=>.603-.047*smooth(.29,.79,u)-.109*smooth(.85,1,u);
  fascia(piano,false,s,0,v=>.865+.092*v,low,topBand,.019,16,6);
  fascia(mesh,false,s,0,v=>.839+.082*v,u=>low(u)+.023,u=>topBand(u)-.011,.022,15,7);
  // Lower brake cooling vents and carbon diffuser.
  fascia(carbon,false,s,0,.954,0,u=>.386-.119*smooth(.49,.99,u),.018,12,4);
  fascia(piano,false,s,v=>.492+.112*v,v=>.919-.042*v,.187,u=>.405-.042*u,.031,5,2);
  fascia(mesh,false,s,v=>.542+.103*v,v=>.898-.038*v,.207,u=>.379-.039*u,.035,5,2);
  fascia(tail,false,s,.574,.894,.179,.199,.04,5,1);
  if(mid)for(let i=0;i<3;i++){
   const x=.132+i*.218,top=i===2?.304:.354;
   const a=face(false,s*x,top,.028),b=face(false,s*x,0,.063);
   block(carbon,a,b,[b[0],.092,b[2]-.024],[a[0],.111,b[2]+.411],[s*.024,0,0]);
   bead(gun,[a,b,[b[0],.092,b[2]-.024]],.005)
  }
  if(rs){
   // The light guide follows the curve of the entire tail, then folds back
   // under each rear shoulder. The inboard segments are brake lights.
   const y=u=>.786+.098*pow(u,2.47);
   fascia(piano,false,s,0,.953,u=>y(u)-.089,u=>y(u)+.057,.05,24,4);
   fascia(tail,false,s,0,.947,u=>y(u)-.037,u=>y(u)+.033,.061,25,2);
   fascia(red,false,s,0,.938,u=>y(u)-.017,u=>y(u)+.017,.066,25,1);
   fascia(tail,false,s,v=>.825+.07*v,v=>.872+.069*v,.665,.895,.064,2,4);
   fascia(red,false,s,v=>.842+.078*v,v=>.864+.075*v,.665,.883,.068,2,4);
   fascia(red,false,s,.483,.859,u=>.638+.031*u*u,u=>.658+.035*u*u,.069,11,1);
   if(mid){
    for(let j=0;j<6;j++){
     const a=.485+.063*j;
     fascia(stop,false,s,v=>a+.031*v,v=>a+.065+.023*v,.691+.006*j,.737+.009*j,.065,2,1)
    }
    fascia(gun,false,s,.083,.398,u=>.247+.02*u,u=>.26+.022*u,.034,9,1);
    const bridge=.186;
    fascia(carbon,false,s,0,.104,0,.223,.061,5,2);
    fascia(tail,false,s,0,.081,.043,bridge,.069,5,2);
    for(let j=0;j<3;j++)fascia(stop,false,s,0,.074,.057+j*.043,.081+j*.043,.075,4,1);
    fascia(piano,false,s,v=>.51+.09*v,v=>.932-.028*v,.075,u=>.449-.077*u,.054,8,4);
    fascia(carbon,false,s,.56,.917,.089,.314,.067,9,2);
    oval(piano,[s*.66,.408,.033],[.193,.098,.082],15,6)
   }
  }else if(gt){
   for(let n=0;n<2;n++){
    let u=.543+n*.237,p=face(false,s*u,.75,.044);
    lathe(piano,2,p,[[.033,.106],[-.024,.099],[-.029,.002]],mid?26:12);
    lathe(red,2,p,[[-.03,.086],[-.038,.081],[-.035,.061]],mid?28:12);
    if(mid)lathe(tail,2,p,[[-.038,.052],[-.036,.003]],22)
   }
  }else{
   // Twin tapered three-dimensional rear light signatures.
   const stroke=(a,b,w,col,offset)=>{

    const steps=mid?max(2,Math.ceil(abs(a[0]-b[0])*30)):2;
    patch(col,steps,1,(u,v)=>{
     const dx=b[0]-a[0],dy=b[1]-a[1],d=hypot(dx,dy)||1,f=(v-.5)*w*(.63+.37*u);
     return face(false,s*(a[0]+dx*u-f*.79*dy/d),a[1]+dy*u+f*dx/d,offset)
    })
   };
   const lines=[[[0,.836],[.925,.881]],[[.897,.881],[.788,.703]],[[.44,.765],[.816,.79]]];
   for(let [a,b] of lines){
    if(mid){stroke(a,b,.105,piano,.044);stroke(a,b,.064,tail,.051)}
    stroke(a,b,mid?.029:.046,red,.059)
   }
  }
  if(mid){
   fascia(gun,false,s,0,.93,u=>topBand(u)+.011,u=>topBand(u)+.026,.028,13,1);
   fascia(stop,false,s,0,.204,.965,.986,.017,7,1)
  }
  // Rolled titanium tips with recessed heat shields.
  let centers=gt?[.64,.795]:cup?[.425]:[.633,.799];
  for(let x of centers){
   let p=face(false,s*x,gt?.18:cup?.358:.237,rs?.069:.026),q=gt?.058:cup?.078:.059;
   if(rs){p[1]=.407;p[2]=-.047}
   if(mid){
    lathe(titanium,2,p,[[.077,q*1.19],[-.02,q*1.16],[-.036,q*1.04]],high?28:14);
    lathe(alloy,2,p,[[-.033,q*1.05],[-.04,q],[-.036,q*.885]],high?28:14);
    lathe(black,2,p,[[-.037,q*.884],[-.017,q*.861]],high?28:14)
   }
   lathe(line,2,p,[[-.022,q*.882],[-.02,.0001]],high?28:12)
  }
  if(cup&&mid){
   block(gun,[s*.491,.805,.285],[s*.484,.851,.356],[s*.54,1.12,.159],[s*.54,1.12,.071],[s*.037,0,0]);
   block(carbon,[s*1.015,1.029,-.097],[s*1.014,1.11,.262],[s*1.012,1.164,.224],[s*1.012,1.181,-.113],[-s*.018,0,0])
  }
 }
 if(cup){
  patch(carbon,12,6,(u,v)=>[(u*2-1)*1.012,1.118+.028*pow(2*u-1,4)-.029*sin(v*PI),-.11+.356*v]);
  patch(gun,12,1,(u,v)=>[(u*2-1)*1.012,1.118+.028*pow(2*u-1,4)-v*.023,-.11+.006*v])
 }else if(rs){
  // Rounded ducktail integrated into the rear deck with a thin carbon lip.
  const endplate=(x,v,b)=>{const p=topPt(.012+.146*v,x);return [p[0],p[1]+.077*pow(1-v,1.6)*(.82+.18*x*x)-b,p[2]-.11*(1-v)]};
  patch(paint,36,6,(u,v)=>endplate((u*2-1)*.968,v,0));
  patch(darkPaint,36,3,(u,v)=>blend(endplate((u*2-1)*.968,0,.009),topPt(.013,(u*2-1)*.965,-.023),v));
  patch(carbon,36,2,(u,v)=>endplate((u*2-1)*.971,0,v*.02));
  for(const s of [-1,1])patch(paint,10,1,(u,v)=>blend(endplate(.968*s,u,0),topPt(.012+.146*u,s*.97),v));
 }else{
  patch(gt?paint:carbon,22,4,(u,v)=>{let x=(u*2-1)*.96,p=topPt(.036+v*.122,x);return [p[0],p[1]+.039-.02*v-.011*x*x,p[2]-.071*(1-v)]});
  patch(darkPaint,22,1,(u,v)=>{let x=(u*2-1)*.96,p=topPt(.036,x);return [p[0],p[1]+.039-.068*v-.011*x*x,p[2]-.071+.047*v]})
 }
 if(mid){
  // Embossed number plate, badge and front emblem.
  let z=-.069;
  block(piano,[-.25,.369,z],[.25,.369,z],[.25,.502,z],[-.25,.502,z],[0,0,.05]);
  strip([12,1,1,1],[-.235,.493,z-.002],[.235,.493,z-.002],[.235,.377,z-.002],[-.235,.377,z-.002]);
  for(let i=-1;i<=1;i++){
   let x=i*.034;
   bar(chrome,[x-.012,.53,-.071],[x+.008,.571,-.071],.013,.006);
   bar(chrome,[x-.012,.469,4.59],[x+.008,.491,4.558],.012,.008)
  }
 }
 // Each wheel has its own rolling hub. The caliper follows steering but stays fixed to the upright.
 for(let s of [-1,1])for(let z of wheelZ){
  const center=[axle*s,wheelR,z],n=high?40:mid?22:12;
  const ring=(col,profile,t=n)=>lathe(col,0,center,profile.map(([f,r,a])=>[s*f,r,a]),t);
  const at=(angle,r,d)=>[s*(axle+d),wheelR+r*cos(angle),z+r*sin(angle)];
  motion=2;
  ring(rubber,mid?[[-.149,.037,.24],[-.15,.298,.39],[-.14,.338,.67],[-.116,.355],[-.06,.355],[.06,.355],[.113,.355],[.133,.349],[.149,.324],[.154,.302],[.15,.281],[.136,.274],[.075,.274,.51]]:
    [[-.149,.04],[-.135,.348],[.132,.355],[.153,.31],[.151,.268]]);
  if(mid){
   for(let x of [-.079,-.025,.032,.087])ring(line,[[x-.006,.3557],[x+.006,.3557]],n);
   // Angled shoulder grooves travel with the tread.
   if(high)for(let j=0;j<n;j+=2)for(let side of [-1,1]){
    const a=j*TAU/n;
    strip(black,at(a,.35588,side*.114),at(a+.038,.35588,side*.114),at(a+.16,.35588,side*.048),at(a+.139,.35588,side*.048))
   }
  }
  if(high){
   for(let r of [.283,.315])ring(black,[[.154,r-.002],[.155,r],[.154,r+.002]]);
   ring(gun,[[.063,.262],[.073,.266],[.145,.264],[.151,.28]])
  }
  ring(cup?titanium:alloy,[[.14,.279],[.157,.276],[.157,.269],[.141,.255]]);
  if(mid)ring(alloy,[[.155,.279],[.158,.276],[.158,.272]]);
  ring(shade,[[.071,.26],[.071,.0001]]);
  if(far)continue;
  ring(high?titanium:gun,[[.082,.213],[.098,.219],[.101,.077]]);
  if(high){
   ring(gun,[[.103,.116],[.104,.104],[.108,.072]]);
   for(let i=0;i<26;i++){
    let a=TAU*i/26;
    strip(shade,at(a,.197,.103),at(a+.031,.197,.103),at(a+.06,.18,.103),at(a+.03,.18,.103))
   }
  }
  motion=1;
  if(mid)oval(gt?gold:caliper,[s*(axle+.114),.393,z+(z<2?.179:-.179)],[.022,.108,.056],high?9:6,high?6:4);
  motion=2;
  const arms=cup?10:gt?7:6;
  for(let j=0;j<arms;j++){
   const t=TAU*j/arms;
   for(let h of (cup?[1]:[-1,1])){
    let a=t+h*.035,b=t+(.045+h*(gt?.102:.141)),w=cup?.078:high?.053:.066;
    const pts=[at(a-.145,.047,.132),at(a+.145,.047,.132),at(b+w,.269,.155),at(b-w,.269,.155)];
    if(high){
     block(gun,...pts,[-s*.027,0,0]);
     strip(cup?titanium:alloy,at(a-.101,.059,.133),at(a+.02,.059,.133),at(b,.267,.156),at(b-w,.267,.156))
    }else{
     strip(alloy,...pts);
     strip(gun,at(a-.145,.049,.133),at(a-.05,.049,.133),at(b-w*.26,.267,.156),at(b-w,.267,.156))
    }
   }
  }
  ring(gun,[[.118,.071],[.141,.066],[.148,.003]],high?16:8);
  ring(gt?chrome:rs?caliper:gold,[[.15,.031],[.151,.025],[.154,.002]],high?14:8);
  if(high){
   for(let j=0;j<5;j++)oval(alloy,at(j*TAU/5,.049,.147),[.008,.008,.008],5,3)
  }
 }
 if(verts.length/11>=65536)throw Error('Index limit exceeded');
 return {vertices:new Float32Array(verts),indices:new Uint16Array(ids)}
}

