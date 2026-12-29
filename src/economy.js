
"use strict";
// Coins, the vehicle shop and paint. Vake uses everyday cars and scooters.
// price is in game coins. cash is real money in lari and goes through store.js.
// The original sports cars stay available in the four track modes.
// a scales the drive force, top is the limit in m/s, gears scales the shift points.
const rides=[
 {id:'g2',name:'KuKirin G2',price:0,scooter:'g2',style:30,top:12.6,note:'45 km/h · 48 V'},
 {id:'lada',name:'Lada 2107',price:0,style:17,a:.36,top:40,gears:.5,voice:[2,.8,.95],note:'The Zhiguli · 145 km/h'},
 {id:'xiaomi',name:'Xiaomi Pro 2',price:50,scooter:'xiaomi',style:31,top:7.2,note:'25 km/h · Light'},
 {id:'g3',name:'Ninebot Max G3',price:150,scooter:'g3',style:34,top:12.5,note:'45 km/h · 80 km range'},
 {id:'teverun',name:'Teverun Blade Mini Ultra',price:350,scooter:'teverun',style:36,top:18,note:'65 km/h · Dual motor'},
 {id:'g4',name:'KuKirin G4',price:450,scooter:'g4',style:35,top:19.4,note:'70 km/h · 75 km range'},
 {id:'dualtron',name:'Dualtron Thunder 2',cash:3,scooter:'dualtron',style:33,top:27.4,note:'98 km/h · Dual motor'},
 {id:'astra',name:'Opel Astra',price:250,style:11,a:.44,top:48,gears:.57,voice:[2,.9,.8],note:'Hatchback · 173 km/h'},
 {id:'zafira',name:'Opel Zafira',price:350,style:15,a:.43,top:49,gears:.57,voice:[2,.85,.8],note:'Family van · 176 km/h'},
 {id:'prius',name:'Toyota Prius',price:500,style:16,a:.46,top:50,gears:.62,voice:[2,.72,.45],note:'Hybrid · 180 km/h'},
 {id:'transit',name:'Ford Transit',price:600,style:14,a:.4,top:45,gears:.5,voice:[2,.62,1],note:'Van · 162 km/h'},
 {id:'octavia',name:'Škoda Octavia',price:800,style:13,a:.54,top:57,gears:.66,voice:[2,.92,.8],note:'Liftback · 205 km/h'},
 {id:'camry',name:'Toyota Camry',price:1000,style:10,a:.58,top:58,gears:.68,voice:[3,.8,.75],note:'Saloon · 210 km/h'},
 {id:'forester',name:'Subaru Forester',price:1300,style:12,a:.62,top:59,gears:.68,voice:[2,.78,1.1],note:'4×4 · 212 km/h'},
 {id:'lambo',name:'Lamborghini Huracán',cash:4,style:20,a:1.06,top:90,gears:1,voice:[5,1,1.1],note:'V10 · 325 km/h'}
];
const freePaints=[0,2,5];
let shopPick=null;
const coinText=v=>floor(v+.0001).toLocaleString('en-US');
const price=v=>v?coinText(v)+(v===1?' coin':' coins'):'Free';
const cashPrice=v=>v.cash+' ₾';
const priceTag=v=>v.cash?cashPrice(v)+' · real money':price(v.price);
function rideById(id){return rides.find(v=>v.id===id)||rides[1]}
function ownsRide(v){return !v.price&&!v.cash||settings.owned.includes(v.id)}
function ride(){
 if(!settings.city)return null;
 return state==='garage'&&!inspecting&&shopPick?shopPick:rideById(settings.ride)
}
function playerStyle(){return ride()?.style??settings.model}
function playerPaint(){const v=ride();return v?settings.coats[v.id]??(v.scooter?5:2):settings.paint}
function playerVoice(){
 const v=ride();
 if(!v)return {fire:[5,4,3][settings.model],rev:[1,.861,1.12][settings.model],level:1};
 return v.scooter?{fire:1,rev:1,level:0,electric:v.top}:{fire:v.voice[0],rev:v.voice[1],level:v.voice[2]}
}
function pay(amount,label){
 if(!(amount>0))return;
 settings.wallet+=amount;pay.dirty=true;
 if(label)coinPop('+'+price(max(1,floor(amount)))+'   '+label)
}
function coinPop(text,bad=false){
 const el=document.createElement('div');el.textContent=text;if(bad)el.className='bad';
 const cue=bad?'deny':text[0]==='+'?'cash':/yours$/.test(text)?'buy':'';if(cue)engine.event(cue);
 const box=$('coinFeed');box.prepend(el);while(box.children.length>4)box.lastChild.remove();
 setTimeout(()=>el.remove(),2600)
}
// Distance pays a little, each new landmark pays once.
function economyTick(r,dt){
 r.payClock=(r.payClock||0)+dt;
 if(r.payClock<.5)return;
 const d=r.travelled-(r.paidDistance||0);r.payClock=0;r.paidDistance=r.travelled;
 if(d>0&&d<90)pay(d*.01);
 for(const i of r.visited)if(!settings.seen.includes(i)){
  settings.seen.push(i);if(r.travelled>30)pay(25,cityLocations[i][0])
 }
 if(pay.dirty&&r.clock-(r.savedAt||-9)>3){r.savedAt=r.clock;pay.dirty=false;save()}
}
function drawWallet(){
 const text=coinText(settings.wallet);
 for(const id of ['walletAmount','shopWallet','homeWallet','benchWallet'])if($(id).textContent!==text)$(id).textContent=text
}

function stockGarage(){
 const city=!!settings.city,list=$('modelList'),chips=$('chips');
 if(stockGarage.city===city)return;
 stockGarage.city=city;list.replaceChildren();chips.replaceChildren();
 if(city)for(const v of rides){
  const b=document.createElement('button');b.dataset.id=v.id;
  const n=document.createElement('b'),s=document.createElement('small');n.textContent=v.name;b.append(n,s);
  b.onclick=()=>{shopPick=v;if(ownsRide(v)){settings.ride=v.id;save()}refreshGarage()};list.append(b)
 }else marque.forEach((name,i)=>{
  const b=document.createElement('button');b.textContent=name;
  b.onclick=()=>{settings.model=i;save();refreshGarage()};list.append(b)
 });
 finishes.forEach(([name,color,cost],i)=>{
  const b=document.createElement('button');
  b.style.setProperty('--paint',color);b.onclick=()=>pickPaint(i);b.dataset.cost=cost;b.dataset.name=name;chips.append(b)
 })
}
function ownsPaint(i){return !settings.city||freePaints.includes(i)||settings.paints.includes(i)}
function pickPaint(i){
 if(!settings.city){settings.paint=i;save();refreshGarage();return}
 const v=ride();
 if(!ownsPaint(i)){
  const [name,color,cost]=finishes[i];
  if(settings.wallet<cost){coinPop(name+' costs '+price(cost),true);return}
  settings.wallet-=cost;settings.paints.push(i);coinPop(name+' paint is yours')
 }
 settings.coats[v.id]=i;save();refreshGarage()
}
function refreshShop(){
 stockGarage();
 const v=ride(),paint=playerPaint(),city=!!settings.city;
 drawWallet();$('shopWallet').parentElement.hidden=!city;
 Array.from($('modelList').children).forEach((b,i)=>{
  if(!city){b.setAttribute('aria-pressed',String(settings.model===i));return}
  const item=rides[i],own=ownsRide(item);
  b.setAttribute('aria-pressed',String(item===v));b.classList.toggle('locked',!own);b.classList.toggle('premium',!!item.cash&&!own);
  b.lastChild.textContent=own?item.id===settings.ride?'Selected':'Owned':priceTag(item)
 });
 Array.from($('chips').children).forEach((b,i)=>{
  const own=ownsPaint(i),label=b.dataset.name+(own?'':' · '+price(+b.dataset.cost));
  b.setAttribute('aria-pressed',String(paint===i));b.classList.toggle('locked',!own);
  b.title=label;b.setAttribute('aria-label',label)
 });
 if(city&&refreshShop.last!==v){refreshShop.last=v;const list=$('modelList'),b=list.children[rides.indexOf(v)];list.scrollLeft=b.offsetLeft-list.offsetLeft-list.clientWidth*.35}
 $('finishName').textContent=finishes[paint][0];
 $('rideNote').textContent=v?v.note:'';
 $('drawWrap').hidden=$('partsBtn').hidden=!v?.scooter||!ownsRide(v);
 const button=$('raceCar'),text=button.querySelector('strong');
 const locked=v&&!ownsRide(v),short=locked&&!v.cash&&settings.wallet<v.price;
 button.classList.toggle('short',!!short);
 if(locked)text.textContent=v.cash?'Get it · '+cashPrice(v):short?'Need '+coinText(Math.ceil(v.price-settings.wallet))+' more coins':'Buy · '+price(v.price);
 else if(state==='garage')text.textContent=settings.city?'Drive now':text.textContent
}
function garageAction(){
 const v=ride();
 if(!v||ownsRide(v)){if(v)settings.ride=v.id;shopPick=null;save();start();return}
 if(v.cash){openStore(v);return}
 if(settings.wallet<v.price){coinPop('Earn coins: outrun the police, wheelie or explore',true);return}
 settings.wallet-=v.price;settings.owned.push(v.id);settings.ride=v.id;save();
 coinPop(v.name+' is yours');refreshGarage()
}
