
"use strict";
// Each profile has its own overhangs, window lines, roof height, pillars and lamp layout.
// Dimensions use the same hub coordinates as the player car. The close model has
// moving wheel faces, exposed brakes, separate seals, shut lines and roof furniture.
function buildTrafficBody(kind,lod,G){
 const {patch,strip,bar,lathe,oval,bead,curve,seq,blend,moving}=G;
 const [back,end,W,H,belt,rearBase,rearTop,roofFront,frontBase]=[
  [-.17,4.53,.941,1.443,.927,.55,1.446,2.69,3.64],
  [.299,4.514,.90,1.51,.869,.389,.84,2.774,3.706],
  [-.189,4.538,.983,1.747,1.048,.004,.785,2.78,3.746],
  [-.276,4.539,.958,1.528,.954,-.129,.468,2.685,3.68],
  [-.331,4.721,.992,2.24,1.115,-.282,-.086,2.774,3.86],
  [.049,4.605,.952,1.78,.97,.158,.582,2.906,3.993],
  [-.07,4.41,.873,1.49,.955,.06,1.27,2.42,3.92],   // Prius: tail high, nose and screen in one line
  [.11,4.255,.81,1.44,.925,.73,1.12,2.53,3.02],    // Lada 2107: three upright boxes
  [-.17,4.53,.941,1.443,.927,.55,1.446,2.69,3.64], // Patrol saloon
  [-.189,4.538,.983,1.747,1.048,.004,.785,2.78,3.746] // Patrol 4x4
 ][kind];
 const base=[0,1,2,3,4,5,1,0,0,2][kind],patrol=kind>7,lada=kind===7;
 const close=lod<2,van=base===4,saloon=base===0,hatch=base===1,suv=base===2,tour=base===3,mpv=base===5;
 const enamel=[1,1,1,1],rim=[3,.72,.73,.75],rimShade=[3,.31,.31,.34],dark=[0,.034,.043,.057],trim=[4,.085,.094,.107],
  glass=[2,.048,.088,.135],tire=[8,.105,.104,.101],led=[6,.94,.974,1],lamp=[5,.88,.021,.011],
  ruby=[4,.51,.024,.023],plate=[0,.92,.93,.89],blue=[0,.036,.218,.56],orange=[3,.788,.31,.01];
 const sill=suv?.226:van?.205:.16,arch=suv?.425:.394;
 if(lod===3){
  // Under a dozen pixels at speed. Preserve each roof profile, glass,
  // rear pillars, tires and both lamp clusters in a compact silhouette.
  const glassTint=[2,.126,.174,.236];
  const p=(s,z,y,f=1)=>[s*f*W,y,z];
  const roof=van?.91:.79,f0=van?.97:.94;
  for(const side of [-1,1]){
   const e=(z,y,f)=>p(side,z,y,f);
   strip(enamel,e(back,.18),e(back,belt),e(end,belt-.06),e(end,.18));
   strip(van?enamel:glassTint,e(rearBase,belt),e(rearTop,H,roof),e(roofFront,H,roof),e(frontBase,belt));
   for(const z of [REAR,FRONT]){
    const pt=a=>e(z+.362*sin(a),.356+.352*cos(a),1.012);
    for(let i=0;i<6;i++)strip(tire,e(z,.36,1.016),pt(i*PI/3),pt((i+1)*PI/3),e(z,.36,1.016))
   }
   strip(tire,e(back,.015,.96),e(back,.29,.96),e(back,.29,.68),e(back,.015,.68));
   strip(tire,e(end,.015,.96),e(end,.29,.96),e(end,.29,.68),e(end,.015,.68))
  }
  const bridge=(m,z,y,f,g=z,h=y,k=f)=>{
   strip(m,p(-1,z,y,f),p(1,z,y,f),p(1,g,h,k),p(-1,g,h,k))
  };
  bridge(enamel,rearTop,H,roof,roofFront,H,roof);
  for(const front of [false,true]){
   const s=front?1:-1,b=front?end:back,lo=front?frontBase:rearBase,up=front?roofFront:rearTop;
   bridge(enamel,b,.18,1,b,belt,1);bridge(enamel,b,belt,1,lo,belt,f0);
   bridge(van&&!front?enamel:glassTint,lo,belt,f0,up,H,roof);
   bridge(trim,b+s*.01,.173,.94,b+s*.01,.34,.94);
   if(front)bridge(dark,b+.025,.304,.614,b+.025,belt*.795,.614);
   for(let dir of [-1,1]){
    const face=(u,v)=>p(dir,b+.033*s,belt*v,u);
    strip(front?led:lamp,face(.47,.631),face(.975,.636),face(.975,.838),face(.526,.801))
   }
   bridge(plate,b+s*.059,.335,.241,b+s*.059,.473,.241)
  }
  bridge(dark,back-.17,.035,1.1,end+.18,.035,1.1);
  return
 }
 const corner=(z,u)=>z+(smooth(back+.41,back,z)*.141-.171*smooth(end-.406,end,z))*pow(abs(u),4);
 const width=z=>W-.065*smooth(back+.502,back,z)-.082*smooth(end-.477,end,z)-.017*sin(smooth(.93,3.51,z)*PI);
 const height=z=>belt-.063*smooth(frontBase,end,z)-.037*smooth(rearBase,back,z)+.02*cos(z*.57);
 const body=(s,z,y,extra=0)=>{
  const t=clamp((y-sill)/(height(z)-sill));
  const px=width(z)-.082*(1-smooth(0,.51,t))+.009*exp(-((t-.593)**2)/.006)-.037*smooth(.838,1,t)+extra;
  return [s*px,y,corner(z,1)]
 };
 const top=(z,u,h=0)=>[u*(width(z)-.037),height(z)+.048*(1-u*u)+h,corner(z,u)];
 const face=(front,s,u,t,extra=0)=>{
  const z=front?end:back,y=mix(sill,height(z),t)+t*.048*(1-u*u);
  const p=body(s,z,y);return [p[0]*u,y,corner(z,u)+(front?1:-1)*(extra+.034*(1-u*u)*sin(PI*t))]
 };
 const band=(m,f,s,l,r,b,t,pad=.012,j=close?6:3,k=1)=>{
  const val=(a,b)=>typeof a==='function'?a(b):a;
  patch(m,j,k,(x,y)=>face(f,s,mix(val(l,y),val(r,y),x),mix(val(b,x),val(t,x),y),pad))
 };
 const glassTop=(u,z,y)=>[u*W*(van?.931:.803),y-(van?.042:.076)*u*u,z+.044*u*u*(1-2*smooth(1.4,3,z))];
 const seat=(s,t)=>[s*(width(t)-.047),height(t)+.014,corner(t,1)];
 const rail=(s,t)=>glassTop(s,mix(rearTop,roofFront,t),H-.037*(2*t-1)**2);
 const windowAt=(s,t,v,extra=0)=>{
  const p=blend(seat(s,mix(rearBase,frontBase,t)),rail(s,t),v);
  p[0]+=s*(.012*sin(v*PI)+extra);return p
 };
 const nose=(f,u,v,h=0)=>{
  const a=f?frontBase:rearBase,b=f?roofFront:rearTop;
  const q=blend(top(a,u,.008),glassTop(u,b,H-.037),v);
  q[1]+=.039*sin(PI*v);q[2]+=(f?1:-1)*h;return q
 };
 const cuts=[back,...seq(back,end,close?20:10).slice(1,-1),end];
 for(let z of [REAR,FRONT]){
  for(let t of seq(0,PI,close?12:6))cuts.push(z+arch*cos(t));
  for(let s of [-1,1])cuts.push(z+s*(arch+.027))
 }
 cuts.sort((a,b)=>a-b);
 const contour=cuts.filter((v,i)=>!i||v-cuts[i-1]>.0001);
 const bottom=z=>{
  const dist=min(abs(z-REAR),abs(z-FRONT));
  return dist<arch?.353+sqrt(max(0,arch*arch-dist*dist)):mix(.353,sill,smooth(arch,arch+.027,dist))
 };
 for(const s of [-1,1]){
  patch(enamel,close?[0,.24,.54,.71,.85,1]:[0,.55,1],contour,(v,z)=>body(s,z,mix(bottom(z),height(z),v)));
  patch(dark,1,contour,(t,z)=>body(s,z,bottom(z),-t*.414));
  for(let f of [false,true]){
   patch(enamel,close?9:4,[0,.15,.37,.59,.87,1],(u,v)=>face(f,s,u,v));
   patch(enamel,close?8:4,close?6:2,(u,v)=>top(mix(f?end:back,f?frontBase:rearBase,v),u*s));
   const rear=van&&!f;
   patch(rear?enamel:trim,close?9:4,3,(u,v)=>nose(f,u*s,v));
   if(!rear)patch(glass,close?8:4,3,(u,v)=>nose(f,s*u*.918,.08+v*.812,.013));
   patch(enamel,1,3,(u,v)=>nose(f,s*(.944+u*.056),v,.018));
   band(f||suv||van?trim:dark,f,s,0,.984,0,f?.179:.133,.014);
   if(close)band(suv||tour?rim:trim,f,s,0,.943,.117,.142,.023)
  }
  patch(enamel,close?9:4,4,(u,v)=>glassTop(s*u,mix(rearTop,roofFront,v),H-.037*(2*v-1)**2));
  patch(enamel,close?9:4,3,(t,v)=>windowAt(s,t,v));
  const frame=van?.646:.059;
  patch(dark,6,3,(t,v)=>windowAt(s,mix(frame,.963,t),.043+v*.919,.008));
  for(let [a,b] of van?[[.664,.945]]:hatch||saloon?[[.102,.502],[.547,.934]]:[[.085,.201],[.238,.537],[.579,.934]]){
   patch(glass,close?4:2,2,(t,v)=>windowAt(s,mix(a,b,t),.08+.819*v,.019))
  }
  if(close){
   if(!van)bead(saloon||tour?rim:trim,seq(frame,.957,9).map(t=>windowAt(s,t,.052,.025)),.012);
   for(const z of van?[1.09,2.332,3.289]:[1.41,2.32,3.115]){
    const seam=seq(.01,.994,6).map(t=>body(s,z+.052*sin(t*PI),mix(max(.232,bottom(z)),height(z),t),.006));
    bead(trim,seam,.005,3)
   }
   for(let z of [1.6,2.57])bar(van?dark:rimShade,body(s,z,belt-.12,.024),body(s,z+.164,belt-.12,.024),.034,.026);
   // Glazing borders, window channels and a narrow sill-line highlight.
   const seal=(at,from,to,material,r)=>bead(material,seq(from,to,11).map(at),r,4);
   seal(t=>windowAt(s,t,.927,.023),frame+.01,.947,trim,.013);
   seal(t=>windowAt(s,t,.884,.025),frame+.021,.928,(tour||saloon)?rimShade:dark,.006);
   seal(t=>nose(true,.903*s,t,.023),.092,.905,trim,.013);
   if(!van){
    seal(t=>nose(false,.896*s,t,.027),.08,.909,trim,.015);
    // Embedded heating wires are visible from close behind.
    for(let j=1;j<7;j++){
     const z=.094+j*.097;
     patch([4,.092,.087,.072],5,1,(u,v)=>nose(false,s*u*.824,z+v*.0064,.0175))
    }
   }
   if(s===1&&!van){
    const mast=rail(.0,.257),tip=[mast[0],mast[1]+.136,mast[2]-.146];
    oval(trim,mast,[.052,.061,.121],8,3);
    bar(dark,mast,tip,.013,.014)
   }
   const mirror=windowAt(s,.877,.16);
   bar(dark,mirror,[s*(W+.13),mirror[1]+.038,mirror[2]],.043,.042);
   oval(enamel,[s*(W+.125),mirror[1]+.071,mirror[2]],[.115,.07,.091],7,4);
   oval(rimShade,[s*(W+.122),mirror[1]+.071,mirror[2]-.061],[.083,.054,.028],6,3);
   if(tour||suv||mpv){
    const railPont=t=>rail(s,t).map((a,i)=>i===0?a*.834:i===1?a+.089:a);
    bead(tour?rimShade:trim,seq(.041,.942,7).map(railPont),.028);
    for(let t of [.08,.9])bar(dark,railPont(t),railPont(t).map((a,i)=>i===1?a-.101:a),.066,.081)
   }
   for(let z of [FRONT,REAR]){
    patch(suv||van?trim:enamel,1,15,(u,v)=>{
     const r=arch+u*(suv?.044:.019);
     return body(s,z+r*cos(PI*v),.353+r*sin(PI*v),.014)
    })
   }
   bar(trim,body(s,1.29,sill+.019),body(s,3.155,sill+.019),.081,.074)
  }
  // Door seams and lamp units are separate from the body, including a
  // high-mounted brake strip and a recessed plate with a regional stripe.
  const indicator=[s<0?13:14,.42,.124,.02];
  if(van){
   band(trim,false,s,0,.013,.11,1,.043,1);
   bar(trim,[0,height(back),back-.063],[0,H-.06,rearTop-.032],.015,.015);
   band(trim,false,s,.139,.262,.726,.78,.033);
   for(let k=0;k<3;k++)band(k===2?orange:ruby,false,s,.83,.976,.369+k*.188,.536+k*.188,.029);
   band(lamp,false,s,.842,.964,.583,.677,.045);
   band(indicator,false,s,.816,.969,.742,.879,.053)
  }else{
   const low=[.641,.535,.663,.58,0,.585][base],start=(lada?.5:[.4,.656,.342,.525,.686,.718][base]);
   const top=u=>.823+.112*u,bottom=u=>low+.055*u;
   band(trim,false,s,start-.02,.99,u=>bottom(u)-.025,u=>top(u)+.023,.017);
   band(ruby,false,s,start,.977,bottom,top,.029);
   band(lamp,false,s,start+.013,.948,u=>top(u)-.09,u=>top(u)-.033,.036);
   band(indicator,false,s,max(.651,start),.961,u=>bottom(.57+.41*u)+.013,u=>bottom(.57+.41*u)+.078,.052,5,1);
   if(hatch||mpv)band(lamp,false,s,.87,.93,low,.914,.041);
   if(suv)band(ruby,false,s,0,.412,.77,.823,.024);
   if(close){
    band(rim,false,s,start+.021,min(.91,start+.242),u=>bottom(u)+.013,u=>bottom(u)+.066,.042);
    band(ruby,false,s,.734,.916,.174,.214,.035);
    bead(trim,seq(.254,.853,8).map(h=>face(false,s,.712+.051*h,h,.035)),.005);
    if(!saloon){
     bar(dark,nose(false,s*.213,.158,.035),nose(false,s*.79,.117,.036),.025,.031);
     bar(enamel,nose(false,0,1,.122),nose(false,s,1,.123),.113,.046)
    }
    bar(trim,face(false,s,0,.602,.037),face(false,s,.069,.602,.037),.018,.075);
    bar(rim,face(false,s,0,.611,.049),face(false,s,.047,.611,.049),.011,.049)
   }
   if(!saloon)patch([10,.574,.031,.021],3,1,(u,v)=>nose(false,s*u*.25,.888+v*.045,.031))
  }
  band(dark,false,s,0,.324,.285,.562,.045,4,2);
  band(plate,false,s,0,.276,.331,.497,.057);
  if(close){
   band(blue,false,s,.245,.276,.332,.494,.064,1);
   // A stamped plate uses narrow raised strokes so it reads at any distance.
   const glyphs=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg','abcefg','adef','defg','cdeg','efg','abcde','adfge','efbcg','abefg'];
   const tag=[[10,18,1,7,4,11,16],[16,17,2,9,5,10,11],[15,10,6,0,8,17,16],[11,10,3,4,7,18,16],[17,16,8,1,2,18,10],[18,16,5,6,9,11,17]][base];
   const strokes=[[0,4,5,6],[4,5,3,6],[4,5,0,3],[0,4,0,1],[0,1,0,3],[0,1,3,6],[0,5,2.5,3.5]];
   if(s===1)for(let j=0;j<7;j++){
    const dx=(j-3)*.062-.022+(j<2?-.012:j>4?.012:0);
    for(let k=0;k<7;k++)if(glyphs[tag[j]].includes('abcdefg'[k])){
     const [l,r,a,b]=strokes[k];
     const draw=(u,v)=>face(false,1,dx+.0088*mix(l,r,u),.359+.0183*mix(a,b,v),.066);
     patch(dark,1,1,draw)
    }
   }
  }
  band(trim,true,s,0,.531,.449,.892,.019);
  band(dark,true,s,0,.759,.168,.412,.029);
  band(rim,true,s,0,.531,.799,.836,.032);
  band(dark,true,s,.505,.963,.563,.907,.027);
  // Each chassis has its own reflector shape, intake slats and running lights.
  const slant=u=>(suv?.761:saloon?.69:tour?.715:.746)+(.071-.05*van)*u;
  band(rimShade,true,s,.541,.945,u=>slant(u)-.092,u=>slant(u)+.071,.038);
  band(led,true,s,.541,.945,u=>slant(u)+.022,u=>slant(u)+.069,.046);
  if(close){
   const blades=van?2:saloon?6:suv?4:3;
   for(let j=0;j<blades;j++){
    const y=.473+j*(.307/blades);
    band(j===1&&tour?rim:rimShade,true,s,.02,.48,y,y+.012,.043,5)
   }
   for(let j=0;j<2;j++){
    const u=.646+.143*j,pos=face(true,s,u,slant((u-.54)/.4)-.039,.054);
    oval(trim,pos,[.062,.048,.022],9,3);
    oval(j===1||suv?led:rim,[pos[0],pos[1],pos[2]+.009],[.04,.037,.021],8,4)
   }
   if(suv||saloon||tour)band(led,true,s,.547,.576,.617,slant(0)+.023,.049,2);
   if(!van){
    const seam=[.164,.413,.688,.967].map(t=>face(true,s,.649+.087*t,t*.36,.014));
    bead(dark,seam,.007,3);
    band(trim,true,s,.702,.857,.215,.322,.039,2);
    band(rim,true,s,.724,.83,.233,.259,.05,2)
   }
   band(blue,true,s,.237,.259,.311,.403,.07,1);
   for(let j=0;j<3;j++)band(dark,true,s,.013+j*.062,.044+j*.062,.327,.392,.074,1)
  }
  band(plate,true,s,0,.264,.29,.432,.052);
  band(indicator,true,s,.87,.953,.654,.86,.049);
  for(let z of [REAR,FRONT]){
   const p=[s*TRACK*.5,.355,z],n=close?18:10;
   moving(close?2:0);
   const ring=(m,profile)=>lathe(m,0,p,profile.map(([x,r])=>[s*x,r]),n);
   const spoke=(i,r)=>[s*(TRACK*.5+.116),.355+r*cos(i),z+r*sin(i)];
   ring(tire,close?[[-.124,.002],[-.122,.324],[-.087,.355],[.078,.355],[.109,.327],[.112,.216]]:[[-.105,.004],[-.087,.353],[.086,.353],[.106,.211]]);
   ring(close?rim:rimShade,[[.112,.218],[.112,.005]]);
   if(close){
    ring(dark,[[.114,.203],[.114,.062]]);
    ring(rimShade,[[.1146,.163],[.1146,.089]]);
    ring(tire,[[.108,.306],[.114,.292],[.115,.285]]);
    ring(rim,[[.112,.227],[.115,.221],[.115,.208]]);
    const nSpokes=van?9:tour?7:suv?10:6;
    for(let i=0;i<nSpokes;i++){
     const a=i*TAU/nSpokes;strip(rim,spoke(a-.246,.048),spoke(a+.247,.048),spoke(a+.204,.211),spoke(a-.035,.211))
    }
    ring(rimShade,[[.118,.069],[.122,.002]])
   }
   moving(0)
  }
 }
 if(patrol){
  // White and blue livery with a roof light bar. Two lamp units flash in turn.
  const navy=[4,.016,.07,.3],y0=sill+.3,y1=belt-.17;
  for(const s of [-1,1]){
   patch(navy,2,14,(u,v)=>{const z=mix(back+.34,end-.36,v);return body(s,z,max(bottom(z)+.012,mix(y0,y1,u)),.012)});
   patch([4,.72,.05,.05],1,12,(u,v)=>{const z=mix(back+.34,end-.36,v);return body(s,z,y1+.03+.035*u,.012)})
  }
  const z=mix(rearTop,roofFront,.62),top=H+.012;
  bar(dark,[-.56,top+.03,z],[.56,top+.03,z],.24,.05);
  for(const s of [-1,1]){
   bar([s<0?13:14,s<0?.6:.03,.03,s<0?.03:.7],[s*.17,top+.1,z],[s*.6,top+.1,z],.25,.11);
   bar([s<0?13:14,s<0?.6:.03,.03,s<0?.03:.7],[s*.35,sill+.42,end+.05],[s*.5,sill+.42,end+.05],.05,.05)
  }
  bar(led,[-.15,top+.1,z],[.15,top+.1,z],.22,.09)
 }
 if(kind===6)bar(dark,[-.7,H-.07,rearTop-.24],[.7,H-.07,rearTop-.24],.16,.03);
 if(lada)for(const s of [-1,1])for(const [z,o] of [[end,.07],[back,-.07]]){
  bar(rim,[s*.02,.43,z+o],[s*(W-.05),.43,z+o*.6],.07,.1);bar(dark,[s*.5,.36,z+o*1.2],[s*.56,.5,z+o*1.2],.05,.06)
 }
 strip(dark,[-.754,sill,back+.145],[.754,sill,back+.145],[.754,sill,end-.22],[-.754,sill,end-.22])
}

