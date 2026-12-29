
"use strict";
// Bolt-on scooter parts. A part is bought once and then fits every scooter.
// Each scooter remembers its own style and colour for every slot.
const partSlots=[
 {id:'grips',name:'Grips',base:'Stock',look:{yaw:.5,y:1.14,z:.17,x:.24,zoom:5},styles:[['lockon','Lock-on',50],['flange','BMX flanged',60],['foam','Thick foam',70]]},
 {id:'bars',name:'Handlebars',base:'Stock',look:{yaw:.42,y:1.12,z:.17,zoom:2.5},styles:[['low','Low sport',70],['wide','Wide',80],['rise','High-rise',90],['bmx','BMX',120]]},
 {id:'wheelie',name:'Wheelie bar',base:'None',note:'Stops you tipping over. Resting on it pays nothing.',look:{yaw:.75,y:.4,z:-.5,zoom:1.9},styles:[['bar','Standard',100],['long','Long',130]]},
 {id:'wheels',name:'Wheels',base:'Stock',look:{yaw:1.25,y:.25,z:0,zoom:1.35},styles:[['spoke','Six-spoke',120],['cover','Disc covers',140],['glow','Light rings',200]]},
 {id:'lights',name:'Lights',base:'Stock',look:{yaw:.95,y:.55,z:0,zoom:1},styles:[['stem','Stem strip',80],['under','Underglow',120],['full','Full set',180]]},
 {id:'extras',name:'Extras',base:'None',look:{yaw:.5,y:1.16,z:.17,zoom:2.5},styles:[['phone','Phone holder',50],['mirrors','Round mirrors',60],['sport','Sport mirrors',70],['basket','Front basket',90]]}
];
const slotOf=id=>partSlots.find(s=>s.id===id);
// Colours: -3 factory, -2 black, -1 white, then the paints from the garage.
const partInks=()=>[['Factory',null,-3],['Black','#101113',-2],['White','#f2f2ee',-1],...finishes.map(([n,c],i)=>[n,c,i])];
const bench={open:false,id:null,slot:'grips',style:null};
// Where the wheelie bar bolts on, at the back of the deck: [z,y].
const tailMount={g2:[-.305,.281],xiaomi:[-.26,.172],g3:[-.315,.288],dualtron:[-.335,.332],g4:[-.35,.336],teverun:[-.3,.306]},TAIL_TILT=.58;
// The angle where its upper end meets the road, turning about the rear axle.
// The bar is cut to the length that makes this true on each scooter.
function tailCatch(id){const style=partOf(id,'wheelie').style;return style==='long'?1.17:style?1.27:0}
function tailLength(id){
 const s=scooterSpecs[id],[z,y]=tailMount[id],t=tailCatch(id),ahead=z+s.base/2;
 return (s.r+(y-s.r)*cos(t)+ahead*sin(t))/sin(t-TAIL_TILT)
}
function partOf(id,slot){
 const saved=settings.parts[id]?.[slot],known=slotOf(slot).styles;
 let style=Array.isArray(saved)?saved[0]:'',ink=Array.isArray(saved)?saved[1]:-3;
 if(!ownsPart(slot,style))style='';
 if(!Number.isInteger(ink)||ink< -3||ink>=finishes.length)ink=-3;
 if(bench.open&&bench.id===id&&bench.slot===slot&&bench.style!==null)style=bench.style;
 return {style:known.some(s=>s[0]===style)?style:'',ink}
}
function ownsPart(slot,style){return !style||settings.kit.includes(slot+'.'+style)}
const partColor=(id,slot)=>{const i=partOf(id,slot).ink;return i===-3?null:i===-2?'#101113':i===-1?'#f2f2ee':finishes[i][1]};
const partStamp=id=>partSlots.map(s=>{const p=partOf(id,s.id);return p.style+p.ink}).join('|')+(id==='g2'?playerPaint():'');
function partTints(id,slot,style){return !!style||slot==='grips'||slot==='bars'||slot==='wheels'||slot==='lights'&&id==='dualtron'}
function fitPart(id,slot,style,ink){
 const p=partOf(id,slot);(settings.parts[id]??={})[slot]=[style??p.style,ink??p.ink];
 bench.style=null;save();showcase.dirty=true
}

// Bar shape and hand position, shared by the model and the rider.
function barShape(id,s,o={}){
 const k={low:{w:.95,rise:-.045,sweep:-.03},wide:{w:1.24},rise:{w:1.04,rise:.09,sweep:.015},bmx:{w:1.14,rise:.13,sweep:.03}}[partOf(id,'bars').style]||{};
 const w=s.barW*(k.w||1),extra=k.rise||0;
 return {w,extra,rise:(o.rise||0)+extra,sweep:(o.sweep||0)+(k.sweep||0),lift:x=>extra*smooth(.05,.55*w,abs(x))}
}
function fitParts(id,k){
 const {T,m,s,g,steer,H,B,R,W,shape,add,rod,box,hose,disc,tone}=k,bars=partOf(id,'bars').style,y=H+shape.rise;
 if(bars==='bmx'){
  const x=shape.w*.37,h=H+shape.rise*.7,z=-shape.sweep*.4,mat=tone('bars',m.black);
  rod(mat,[-x,h,z],[x,h,z],.0085,steer);rod(tone('grips',m.accent),[-.065,h,z],[.065,h,z],.021,steer)
 }
 const extra=partOf(id,'extras').style,shell=tone('extras',m.black);
 if(extra==='mirrors'||extra==='sport'){
  const glass=k.keep(new T.MeshStandardMaterial({color:0xdfe8ee,roughness:.05,metalness:1}));
  for(const q of [-1,1]){
   const x=q*(shape.w-.165),z=-shape.sweep*.7,tx=x+q*.055,ty=y+.125;
   disc(m.black,x,y,z,.019,.016,steer);hose(m.black,[[x,y+.012,z],[x+q*.012,y+.07,z+.01],[tx,ty,z+.012]],.0045,steer,14);
   const cup=new T.Group();cup.position.set(tx,ty+.012,-(z+.012));cup.rotation.set(-.12,-q*.16,q*(extra==='sport'?-.12:0));steer.add(cup);
   if(extra==='mirrors'){const a=add(new T.CylinderGeometry(.044,.036,.016,30),shell,cup),b=add(new T.CylinderGeometry(.039,.039,.003,30),glass,cup);a.rotation.x=b.rotation.x=PI/2;b.position.z=.009}
   else{add(new T.BoxGeometry(.108,.052,.016),shell,cup);add(new T.BoxGeometry(.096,.041,.003),glass,cup).position.z=.009}
  }
 }else if(extra==='phone'){
  const x=id==='g2'?-.155:-.118,h=H+shape.lift(x)+.05,body=new T.Group();body.position.set(x,h,.012);body.rotation.x=.62;steer.add(body);
  rod(m.black,[x,h-.05,0],[x,h-.012,-.004],.011,steer);
  add(new T.BoxGeometry(.086,.014,.158),shell,body);add(new T.BoxGeometry(.074,.012,.15),m.black,body).position.y=.009;
  const f=add(new T.BoxGeometry(.067,.002,.14),k.keep(new T.MeshStandardMaterial({color:0x04100c,roughness:.15,emissive:0x2f9d6b,emissiveIntensity:.7})),body);f.position.y=.016;f.castShadow=false;
  const route=add(new T.BoxGeometry(.007,.002,.08),k.keep(new T.MeshBasicMaterial({color:0xffffff})),body);route.position.set(.006,.0175,.01);route.rotation.y=.35;route.castShadow=false
 }else if(extra==='basket'){
  const b=new T.Group();b.position.set(0,H-.075,-.085);b.rotation.x=-s.rake;steer.add(b);
  const wire=(a,c,r=.0028)=>rod(shell,a,c,r,b,r,8),w0=.15,w1=.125,d=.2,h=.17;
  for(const [Y,X,D,r] of [[0,w0,d,.0055],[-h*.5,(w0+w1)/2,d*.93,.0028],[-h,w1,d*.86,.0045]]){wire([-X,Y,0],[X,Y,0],r);wire([-X,Y,D],[X,Y,D],r);for(const q of [-1,1])wire([q*X,Y,0],[q*X,Y,D],r)}
  for(let i=0;i<=8;i++){const t=i/4-1;for(const [D,E] of [[0,0],[d,d*.86]])wire([t*w0,0,D],[t*w1,-h,E]);wire([t*w1,-h,0],[t*w1,-h,d*.86])}
  for(const q of [-1,1])for(let i=1;i<5;i++)wire([q*w0,0,d*i/5],[q*w1,-h,d*.86*i/5]);
  box(m.black,0,H-.11,.055,.05,.045,.05,steer)
 }
 const light=partOf(id,'lights').style;
 if((light==='stem'||light==='full')&&id!=='dualtron')for(const q of [-1,1]){const l=box(m.glow,0,H*.5,q*(s.stem*(s.words==='down'?1:.98)+.0015),.007,H*.62,.004,steer);l.castShadow=false}
 if(light==='stem'&&id==='dualtron'||light==='full'&&id==='dualtron')for(const q of [-1,1]){const l=box(m.glow,q*(s.stem+.001),H*.5,0,.004,H*.7,.008,steer);l.castShadow=false}
 if(light==='under'||light==='full'){
  const [len,dw,dy,dt]=s.deck;for(const q of [-1,1]){const l=box(m.glow,q*(dw/2-.012),dy-dt-.004,-.03,.01,.008,len*.8);l.castShadow=false}
 }
 const tail=partOf(id,'wheelie').style;
 if(tail)wheelieBar(k,tone('wheelie',k.keep(new T.MeshStandardMaterial({color:0xecedeb,roughness:.42,metalness:.15}))),tailLength(id),3,...tailMount[id])
}
// A milled aluminium ladder bolted to the back of the deck. It rises over the
// rear wheel: toothed side rails, open windows and a drilled plate at the foot.
function wheelieBar({T,m,s,g,add,plate},mat,L,cells,z,y){
 const w=min(.165,s.deck[1]*.7),t=.005,foot=.088,bar=new T.Group();
 bar.position.set(0,y,-z);bar.rotation.x=-TAIL_TILT;g.add(bar);
 const solid=(shape,depth)=>new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:14});
 const hole=(shape,pts)=>{const p=new T.Path();pts.forEach(([a,b],i)=>i?p.lineTo(a,b):p.moveTo(a,b));p.closePath();shape.holes.push(p)};
 const round=(shape,x,v,r)=>{const p=new T.Path();p.absarc(x,v,r,0,TAU,true);shape.holes.push(p)};
 // Seen from above: x across, v from the upper end (-L) to the foot (0).
 const base=new T.Shape([[-w/2,-L+.022],[-w/2+.022,-L],[w/2-.022,-L],[w/2,-L+.022],[w/2,-.008],[w/2-.012,0],[-w/2+.012,0],[-w/2,-.008]].map(p=>new T.Vector2(...p)));
 const a=-L+.012,cell=(L-.012-foot)/cells,e=w/2-.009;
 for(let i=0;i<cells;i++){const p=a+i*cell+(i?.009:0),q=a+(i+1)*cell-(i<cells-1?.009:0);hole(base,[[-e,p],[-e,q],[e,q],[e,p]])}
 round(base,0,-foot*.52,.0125);for(const q of [-1,1])for(const [x,v,r] of [[.34,.2,.0055],[.34,.78,.0055],[.17,.24,.0035],[.17,.8,.0035]])round(base,q*x*w,-foot*v,r);
 const floor=add(solid(base,t),mat,bar);floor.rotation.x=-PI/2;
 // Rungs stand up from the frame.
 for(let i=1;i<cells;i++){const q=add(new T.BoxGeometry(w-.008,.014,.016),mat,bar);q.position.set(0,.009,-(a+i*cell))}
 // A round tube, bolted through both rails, crosses the middle window.
 const mid=-(a+(cells>2?1.5:.5)*cell),tube=add(new T.CylinderGeometry(.0105,.0105,w-.006,20),mat,bar);tube.rotation.z=PI/2;tube.position.set(0,.016,mid);
 // Rails: teeth on the rider's side, slanted slots, thin at the foot.
 const n=Math.round(L/.0125),step=(L-.02)/n,rail=new T.Shape(),tall=v=>.034*mix(.42,1,smooth(-.004,-foot*1.25,v))*mix(.72,1,smooth(-L,-L+.09,v));
 rail.moveTo(-L+.01,0);
 for(let i=0;i<n;i++){const v=-L+.01+i*step,h=tall(v+step/2);rail.lineTo(v,h-.0055);rail.lineTo(v+step*.28,h);rail.lineTo(v+step*.62,h);rail.lineTo(v+step*.9,h-.0055)}
 rail.lineTo(-.01,0);rail.closePath();
 const slots=cells*2-1;for(let i=0;i<slots;i++){const v=-L+.035+i*(L-foot-.04)/slots,q=(L-foot-.04)/slots*.66;hole(rail,i%2?[[v,.008],[v+q,.008],[v+q-.012,.019]]:[[v+.012,.019],[v+q,.019],[v+q-.008,.008],[v,.008]])}
 for(const q of [-1,1]){
  const r=add(solid(rail,.005),mat,bar);r.rotation.y=PI/2;r.position.set(q*(w/2-.0022)-.0025,t*.5,0);
  const bolt=add(new T.CylinderGeometry(.0085,.0085,.009,6),m.alloy,bar);bolt.rotation.z=PI/2;bolt.position.set(q*(w/2+.0045),.016,mid);
  for(const v of [.2,.78]){const b=add(new T.CylinderGeometry(.0072,.0072,.005,14),m.black,bar);b.position.set(q*.34*w,t+.002,foot*v)}
 }
 // Toothed upper end.
 const wall=new T.Shape(),X=w/2-.02,k=Math.round(w/.0125);wall.moveTo(-X,0);
 for(let i=0;i<k;i++){const p=-X+2*X*i/k,q=2*X/k;wall.lineTo(p,.02);wall.lineTo(p+q*.3,.0255);wall.lineTo(p+q*.65,.0255);wall.lineTo(p+q*.92,.02)}
 wall.lineTo(X,0);wall.closePath();hole(wall,[[-X*.6,.007],[-X*.6,.013],[X*.6,.013],[X*.6,.007]]);
 add(solid(wall,.005),mat,bar).position.set(0,t*.5,L-.005);
 for(const q of [-1,1]){const c=add(new T.BoxGeometry(.005,.022,.031),mat,bar);c.position.set(q*(w/2-.011),.012,L-.011);c.rotation.y=-q*PI/4}
 // Black kick plate that carries it.
 const back=add(new T.BoxGeometry(w*1.06,.009,foot*1.5),m.black,bar);back.position.set(0,-.0048,foot*.75);
 for(const q of [-1,1])plate([[z+.004,y-.004],[z-.078,y-.004+.078*tan(TAIL_TILT)],[z-.078,y-.012]],.008,m.black,q*w*.42,g,null,.001)
}
function glowPool(){
 const c=canvasOf(128,128),x=c.getContext('2d'),q=x.createRadialGradient(64,64,4,64,64,64);
 q.addColorStop(0,'#fff');q.addColorStop(.35,'#8a8a8a');q.addColorStop(.7,'#262626');q.addColorStop(1,'#000');x.fillStyle=q;x.fillRect(0,0,128,128);
 const T=THREE,map=new T.CanvasTexture(c);
 const p=new T.Mesh(new T.PlaneGeometry(1.15,1.75),new T.MeshBasicMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));
 p.rotation.x=-PI/2;p.position.y=.024;return p
}

// ------------------------------------------------------------------ workshop
function openBench(){
 const v=ride();if(!v?.scooter||!ownsRide(v))return;
 Object.assign(bench,{open:true,id:v.scooter,style:null});$('bench').hidden=false;body.classList.add('drawing');$('benchName').textContent=v.name;
 showcase.turn=0;showcase.stop=Infinity;benchSlot(bench.slot);resize();$('benchDone').focus({preventScroll:true})
}
function closeBench(){
 if(!bench.open)return;
 bench.open=false;bench.style=null;$('bench').hidden=true;body.classList.remove('drawing');
 showcase.yaw=.795;showcase.height=1.48;resize();refreshGarage()
}
function benchSlot(id){
 bench.slot=id;bench.style=null;showcase.yaw=slotOf(id).look.yaw;showcase.height=1.35;showcase.turn=0;drawBench()
}
function drawBench(){
 const slot=slotOf(bench.slot),part=partOf(bench.id,slot.id),fitted=bench.style===null?part.style:null;
 const tabs=$('benchTabs');tabs.replaceChildren();
 for(const s of partSlots){const b=document.createElement('button');b.textContent=s.name;b.setAttribute('aria-pressed',String(s===slot));b.onclick=()=>benchSlot(s.id);tabs.append(b)}
 const list=$('benchList');list.replaceChildren();
 for(const [style,name,cost] of [['',slot.base,0],...slot.styles]){
  const b=document.createElement('button'),n=document.createElement('b'),t=document.createElement('small'),own=ownsPart(slot.id,style);
  n.textContent=name;t.textContent=style===fitted?'Fitted':own?'Owned':price(cost);b.append(n,t);b.classList.toggle('locked',!own);
  b.setAttribute('aria-pressed',String(style===part.style));
  b.onclick=()=>{if(own)fitPart(bench.id,slot.id,style);else{bench.style=style;showcase.dirty=true}drawBench()};list.append(b)
 }
 const tint=partTints(bench.id,slot.id,part.style),inks=$('benchInks');inks.replaceChildren();$('benchTint').hidden=!tint;
 if(tint)for(const [name,color,i] of partInks()){
  const b=document.createElement('button'),own=i<0||ownsPaint(i);
  b.style.setProperty('--paint',color||'linear-gradient(135deg,#6d757c 48%,#24282c 52%)');b.classList.toggle('locked',!own);b.setAttribute('aria-pressed',String(part.ink===i));
  b.title=name+(own?'':' · '+price(finishes[i][2]));b.setAttribute('aria-label',b.title);
  b.onclick=()=>{
   if(!own){
    const cost=finishes[i][2];if(settings.wallet<cost){coinPop(name+' costs '+price(cost),true);return}
    settings.wallet-=cost;settings.paints.push(i);coinPop(name+' paint is yours')
   }
   // Keep an unbought style on show while its colour changes.
   const trying=bench.style,saved=settings.parts[bench.id]?.[slot.id]?.[0]||'';fitPart(bench.id,slot.id,trying===null?part.style:saved,i);bench.style=trying;drawBench()
  };
  inks.append(b)
 }
 $('benchNote').textContent=slot.note||'';
 const buy=$('benchBuy'),item=bench.style?slot.styles.find(s=>s[0]===bench.style):null;buy.hidden=!item;
 if(item){const short=item[2]-settings.wallet;buy.textContent=short>0?'Need '+coinText(Math.ceil(short))+' more coins':'Buy · '+price(item[2]);buy.classList.toggle('short',short>0)}
 drawWallet();showcase.dirty=true
}
function buyPart(){
 const slot=slotOf(bench.slot),item=slot.styles.find(s=>s[0]===bench.style);if(!item)return;
 if(settings.wallet<item[2]){coinPop('Earn coins: outrun the police, wheelie or explore',true);return}
 settings.wallet-=item[2];settings.kit.push(slot.id+'.'+item[0]);fitPart(bench.id,slot.id,item[0]);
 coinPop(item[1]+' is yours');buzz(20);drawBench()
}
function setupBench(){$('benchDone').onclick=closeBench;$('partsBtn').onclick=openBench;$('benchBuy').onclick=buyPart}
