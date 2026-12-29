"use strict";
// Three running missions, a player level and a daily gift. Everything pays in
// game coins and is saved with the rest of the progress.
const missionKinds={
 drive:{goals:[1,2,4,7],pay:20,text:n=>'Drive '+n+' km',unit:'km'},
 wheelie:{goals:[3,5,8,12],pay:25,text:n=>'Hold a wheelie for '+n+' s',unit:'s',best:true},
 escape:{goals:[1,2,3,4,5],pay:30,text:n=>'Lose the police at '+n+(n===1?' star':' stars'),unit:'★',best:true},
 stops:{goals:[2,3,5,8],pay:25,text:n=>'Stop at '+n+' bus stops',unit:''},
 clean:{goals:[1,2,3,5],pay:25,text:n=>'Drive '+n+' km without a crash',unit:'km',best:true},
 earn:{goals:[25,60,120,250],pay:30,text:n=>'Earn '+n+' coins in one chase',unit:'',best:true},
 deliver:{goals:[1,3,5,8],pay:30,text:n=>'Finish '+n+(n===1?' delivery':' deliveries'),unit:''},
 link:{goals:[1],pay:40,text:()=>'Ride from Meskhi gate to the park fountain',unit:''}
};
const missionOrder=['drive','deliver','stops','wheelie','escape','link','clean','earn'];
const dailyGifts=[25,40,60,80,100,150,250];
function missionState(){
 const m=settings.missions??={slots:[],done:{},next:0,xp:0,day:'',streak:0,shown:0};
 for(let guard=0;m.slots.length<3&&guard<20;guard++){
  const k=missionOrder[m.next++%missionOrder.length],i=m.done[k]||0;
  if(m.slots.some(s=>s.k===k)||k==='link'&&i)continue;
  m.slots.push({k,i:min(i,missionKinds[k].goals.length-1),p:0})
 }
 return m
}
const missionGoal=s=>missionKinds[s.k].goals[s.i];
const missionText=s=>missionKinds[s.k].text(missionGoal(s));
const missionPay=s=>Math.round(missionKinds[s.k].pay*(1+.6*s.i)/5)*5;
function playerLevel(xp=missionState().xp){
 let n=1,need=100;
 while(xp>=need){xp-=need;n++;need=100+40*(n-1)}
 return {n,xp,need}
}
// Kinds marked best keep the highest single attempt, the others add up.
function missionAdd(kind,value,r){
 const m=missionState(),at=m.slots.findIndex(s=>s.k===kind);
 if(at<0||!(value>0))return;
 const s=m.slots[at],goal=missionGoal(s);
 s.p=missionKinds[kind].best?max(s.p,value):s.p+value;
 if(s.p<goal-1e-6)return;
 const before=playerLevel(m.xp).n,coins=missionPay(s),text=missionText(s);
 m.xp+=40+20*s.i;m.done[kind]=(m.done[kind]||0)+1;m.slots.splice(at,1);missionState();m.shown=at%m.slots.length;
 pay(coins,'Mission');r?.message('Mission done   ·   '+text,2.8);r?.event('job',1);
 const now=playerLevel(m.xp).n;
 if(now>before){pay(25*now,'Level '+now);r?.event('level',1)}
 save()
}
function missionTick(r,dt){
 if(!r.city||!r.started)return;
 const c=r.you,q=r.quest??={far:r.travelled,hits:r.hits||0,clean:0,stops:new Set(),clock:0,gate:-99,chase:0,peak:0};
 const f=r.police;
 if(f?.stars){q.peak=max(q.peak,f.peak);q.chase=f.earned||0}
 q.clock+=dt;if(q.clock<.25)return;q.clock=0;
 const d=r.travelled-q.far;q.far=r.travelled;
 if((r.hits||0)!==q.hits||c.fall>0){q.hits=r.hits||0;q.clean=0}
 if(d>0&&d<40){q.clean+=d*.001;missionAdd('drive',d*.001,r);missionAdd('clean',q.clean,r)}
 if(r.airTime>0&&c.wheelie>.2)missionAdd('wheelie',r.airTime,r);
 if(q.chase)missionAdd('earn',q.chase,r);
 const {x,z}=c.ground;
 if(c.v<1.3)for(const [i,s] of VakeDetail.stops.entries())if(!q.stops.has(i)&&abs(s[0]-x)<9&&abs(s[1]-z)<9){
  q.stops.add(i);missionAdd('stops',1,r);r.message('Bus stop   ·   '+(s[3]||'№'+s[4]),1.8);break
 }
 if(hypot(x+975,z+85)<22)q.gate=r.clock;
 if(r.clock-q.gate<150&&hypot(x+705,z-30)<27)missionAdd('link',1,r)
}
function missionEscape(r,peak){missionAdd('escape',peak,r);if(r.quest)r.quest.chase=r.quest.peak=0}
function missionPart(s){
 const goal=missionGoal(s),p=min(s.p,goal),u=missionKinds[s.k].unit;
 return (goal<=12&&(u==='km'||u==='s')?p.toFixed(1):floor(p))+' / '+goal+(u?' '+u:'')
}
function drawMission(){
 const m=missionState(),s=m.slots[m.shown%m.slots.length],el=$('missionChip');
 const stamp=s.k+s.i+missionPart(s);
 if(el.dataset.stamp===stamp)return;
 el.dataset.stamp=stamp;$('missionText').textContent=missionText(s);
 $('missionPart').textContent=missionPart(s);
 $('missionBar').style.transform='scaleX('+clamp(s.p/missionGoal(s))+')'
}
const dayKey=(d=new Date())=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
function giftReady(){return missionState().day!==dayKey()}
function giftDay(){
 const m=missionState(),y=new Date();y.setDate(y.getDate()-1);
 return m.day===dayKey(y)?m.streak%7:0
}
function claimGift(){
 if(!giftReady())return;
 const m=missionState(),i=giftDay();m.streak=i+1;m.day=dayKey();
 pay(dailyGifts[i],'Daily gift');save();buzz(30);missionsPanel();drawHomeLevel()
}
function missionsPanel(){
 const m=missionState(),l=playerLevel();
 dialog('missions','Level '+l.n+'   ·   '+l.xp+' / '+l.need+' XP','Missions');
 if(giftReady()){const i=giftDay();action('Take today’s gift · '+dailyGifts[i]+' coins',claimGift,'',true,'gift')}
 m.slots.forEach((s,i)=>{
  const b=action(missionText(s),()=>{m.shown=i;save();missionsPanel()},missionPart(s)+'   ·   '+missionPay(s)+' coins',false,i===m.shown%m.slots.length?'you':'');
  const bar=document.createElement('i');bar.className='missionLine';bar.style.setProperty('--part',clamp(s.p/missionGoal(s)));b.append(bar)
 });
 if(!giftReady())info('Next daily gift tomorrow: '+dailyGifts[m.streak%7]+' coins. Tap a mission to follow it while you drive.');
 else info('Come back every day: the gift grows to '+dailyGifts[6]+' coins on day 7.');
 action(race?'Back':'Done',backToGame,'',true)
}
function drawHomeLevel(){
 const l=playerLevel();$('homeLevel').textContent='Level '+l.n;$('missionBadge').hidden=!giftReady()
}
function setupMissions(){
 $('missionsBtn').onclick=missionsPanel;
 $('missionChip').onclick=()=>{const m=missionState();m.shown=(m.shown+1)%m.slots.length;save();drawMission();$('missionChip').blur()}
}
