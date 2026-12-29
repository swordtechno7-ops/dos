"use strict";
// Delivery jobs: collect an order from a mapped cafe or market, then bring it
// to a street in Vake before the time runs out. Crashes cost part of the tip.
const jobShops=()=>jobShops.list??=surveySigns().filter(s=>(s[1]===2||s[1]===3)&&!/wine|vintage|vino|beer|pub\b|\bbar\b|whisk|hookah|tobacco|ღვინ|ლუდ/i.test(s[0])).map(s=>({name:s[0],x:s[2],z:s[3]}))
 .concat(cityLocations.filter(q=>q[5]==='Shops'&&/spar|nikora|meama|caffeine|sakurami|cinnamon/i.test(q[0])).map(q=>({name:q[0].split(' · ')[0],x:q[1],z:q[2]})));
const jobClock=s=>floor(max(0,s)/60)+':'+String(floor(max(0,s)%60)).padStart(2,'0');
function jobStop(r,name,x,z){
 const nav=vakeRoute(r,-1,[name,x,z,0,'','Pin','']),e=nav.dest.edge,s=(x-e.x)*e.a-(z-e.z)*e.b<0?-1:1;
 const [X,Z]=streetPoint(e,nav.dest.along,cityLane(e)*(e.rev?s:1));
 return {name,x:X,z:Z,nav,street:e.name}
}
function newJob(r){
 const p=r.you.ground,far=(a,b)=>hypot(a.x-b.x,a.z-b.z),pick=a=>a[floor(Math.random()*a.length)];
 let shops=jobShops().filter(s=>{const d=far(s,p);return d>90&&d<700});
 if(!shops.length)shops=[jobShops().reduce((a,b)=>far(a,p)<far(b,p)?a:b)];
 const shop=pick(shops),homes=r.streets.edges.filter(e=>{const d=far(e,shop);return e.length>32&&e.w<5&&e.w>=2.2&&e.name&&!/Ascent|Exit|Lane$/.test(e.name)&&d>320&&d<1300});
 if(!homes.length)return null;
 const e=pick(homes),[x,z]=streetPoint(e,e.length*(.3+.4*Math.random())),way=far(shop,{x,z})*1.4;
 return {stage:'offer',until:r.clock+15,shop,home:{name:e.name+' '+(2+floor(Math.random()*60)),x,z},way,pay:Math.round(12+way*.024),hits:0}
}
function takeJob(r){
 const j=r.job;if(!j||j.stage!=='offer')return;
 j.stage='pick';j.goal=jobStop(r,j.shop.name,j.shop.x,j.shop.z);r.navigation=j.goal.nav;r.navTime=undefined;j.hold=0;
 r.message('Pick up at '+j.shop.name,2.4);r.event('coin',1);buzz(20)
}
function dropJob(r,text){if(r.navigation&&r.navigation===r.job?.goal?.nav)r.navigation=null;r.job=null;r.nextJob=r.clock+35;r.navTime=undefined;if(text)r.message(text,2.6)}
function jobTick(r,dt){
 if(!r.city||r.vista)return;
 let j=r.job;const p=r.you.ground;
 if(!j){
  r.nextJob??=r.clock+14;
  if(r.clock>r.nextJob&&r.started&&!r.police?.stars&&!(r.you.fall>0)){r.job=newJob(r);r.nextJob=r.clock+45}
  return
 }
 if(j.stage==='offer'){if(r.clock>j.until||r.police?.stars)dropJob(r);return}
 const g=j.goal,d=j.near=hypot(p.x-g.x,p.z-g.z);
 // The guide line ends a little before the kerb. Bring it back if they leave.
 if(!r.navigation&&d<28)j.lost=true;
 if(!r.navigation&&j.lost&&d>48){j.lost=false;g.nav=vakeRoute(r,-1,[g.name,g.x,g.z,0,'','Pin','']);r.navigation=g.nav;r.navTime=undefined}
 if(j.stage==='drop'){
  if((r.hits||0)>j.seen||r.you.fall>0&&!j.fell){j.hits++;r.message('Careful with the order!',1.6)}
  j.seen=r.hits||0;j.fell=r.you.fall>0;
  if(r.clock>j.end&&!j.late){j.late=true;r.message('Late: half pay',2)}
  if(r.clock>j.end+90){dropJob(r,'The customer cancelled');return}
 }
 if(d>8.5)return;
 if(r.you.v>4.2){if(r.clock>(j.told||0)){j.told=r.clock+4;r.message('Stop here',1.4)}return}
 if(j.stage==='pick'){
  const speed=min(12,(r.topSpeed||15)*.7);
  j.stage='drop';j.total=j.way/speed+28;j.end=r.clock+j.total;j.seen=r.hits||0;j.lost=false;
  j.goal=jobStop(r,j.home.name,j.home.x,j.home.z);r.navigation=j.goal.nav;r.navTime=undefined;
  r.message('Order on board   ·   '+j.home.name,2.6);r.event('coin',1);buzz(30);return
 }
 const left=clamp((j.end-r.clock)/j.total),tip=j.late?0:Math.round(j.pay*(.15+.6*left)*max(0,1-.34*j.hits)),base=j.late?Math.round(j.pay/2):j.pay;
 pay(base+tip,'Delivery');missionAdd('deliver',1,r);r.event('star',1);buzz([30,40,30]);
 dropJob(r,'Delivered   ·   +'+price(base+tip)+(tip?'   ·   tip '+tip:''));save()
}
function drawJob(r){
 const j=r.job,el=$('jobChip'),show=!!j&&!r.vista;
 if(el.hidden===show){el.hidden=!show;$('missionChip').hidden=show}
 if(!show)return;
 const left=j.stage==='offer'?(j.until-r.clock)/15:j.stage==='drop'?(j.end-r.clock)/j.total:1;
 const a=j.stage==='offer'?'Delivery from '+j.shop.name:j.stage==='pick'?'Pick up at '+j.shop.name:'Deliver to '+j.home.name;
 const b=j.stage==='offer'?'Take it · '+j.pay+' coins':j.stage==='pick'?mapDistance(j.near||0)+' · '+j.pay+' coins':(j.late?'Late':jobClock(j.end-r.clock))+' · '+mapDistance(j.near||0);
 if($('jobText').textContent!==a)$('jobText').textContent=a;if($('jobPart').textContent!==b)$('jobPart').textContent=b;
 el.dataset.stage=j.late?'late':j.stage;$('jobBar').style.transform='scaleX('+clamp(left).toFixed(3)+')'
}
// A column of light marks the place to stop.
function jobStage(stage,r){
 const g=r.city&&!r.vista&&r.job?.goal;let m=stage.beacon;
 if(!g){if(m)m.visible=false;return}
 if(!m){
  const T=THREE,geo=new T.CylinderGeometry(2.6,2.6,1,36,1,true);
  m=stage.beacon=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,uniforms:{tint:{value:new T.Color()},time:{value:0}},
   vertexShader:'varying float h;varying float s;void main(){h=position.y+.5;s=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'uniform vec3 tint;uniform float time;varying float h;varying float s;void main(){float a=pow(1.-h,2.6)*.62+.5*smoothstep(.035,.0,h)+.16*smoothstep(.04,.0,abs(fract(h-time*.35)-.5))*(1.-h);gl_FragColor=vec4(tint*1.6,a);}'}));
  m.frustumCulled=false;m.renderOrder=6;stage.scene.add(m)
 }
 m.visible=true;m.material.uniforms.tint.value.set(r.job.stage==='pick'?0xffa92e:0x3df08f);m.material.uniforms.time.value=r.clock;
 const y=vakeY(g.x,g.z);m.scale.set(1,11,1);m.position.set(g.x,y+5.45,-g.z)
}
function setupJobs(){
 $('jobChip').onclick=()=>{$('jobChip').blur();const r=race;if(!r?.job)return;if(r.job.stage==='offer')takeJob(r);else jobMenu()}
}
function jobMenu(){
 const j=race?.job;if(!j)return;
 dialog('job',j.stage==='pick'?'Pick up at '+j.shop.name:'Deliver to '+j.home.name,'Delivery');
 info('Stop inside the light. A quick, careful ride earns a bigger tip.');
 action('Keep going',backToGame,'',true);action('Give up this delivery',()=>{dropJob(race,'Delivery cancelled');backToGame()})
}
