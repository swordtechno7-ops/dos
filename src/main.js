
"use strict";
const $=id=>document.getElementById(id),body=document.body,engine=new GameAudio();
const wheelInput=new DriverWheel($('steering'),$('rotor'),$('cabinRotor'),$('rimTravel'));
const cameras=['Chase','Bumper','Cockpit','Rear quarter'];
const nextCamera=n=>(riding()?[1,3,0,0]:[2,3,1,0])[n]??0;
const camName=()=>riding()&&settings.cam===1?'Rider':cameras[settings.cam];
const storeKey='redline.alpine.01';
let settings={roam:true,city:true,sensitivity:1,stable:true,graphics:0,drift:false,density:1,bestHighway:0,bestPad:0,edition:9,mirror:true,sound:true,auto:false,model:0,paint:0,skill:0,cam:0,times:[0,0],trial:true,trialBest:[0,0],trialSectors:[[],[]],bestDrift:0,pedalVersion:2,
 wallet:0,money:2,player:'',ride:'g2',owned:[],paints:[],coats:{},parts:{},kit:[],seen:[],police:true,daytime:1,trick:0};
try{let saved=JSON.parse(localStorage.getItem(storeKey));if(saved?.times){Object.assign(settings,saved);
 if(saved.edition!==9){settings.roam=true;settings.drift=false;settings.edition=9;settings.mirror=true}
 // Version 1 kept coins as lari with decimals.
 if(saved.money!==2){settings.wallet=Math.round((settings.wallet||0)*50);settings.money=2}
 // The Max G30 was replaced by the Max G3. Owners get the G3.
 if(Array.isArray(settings.owned)&&settings.owned.includes('max'))settings.owned=[...new Set(settings.owned.map(id=>id==='max'?'g3':id))];
 if(settings.ride==='max')settings.ride=[].concat(settings.owned).includes('g3')?'g3':'g2';
 for(const k of ['coats','parts'])if(settings[k]?.max!==undefined){settings[k].g3??=settings[k].max;delete settings[k].max}
 if(saved.pedalVersion!==2)settings.auto=false;settings.pedalVersion=2}}catch(e){}
if(!settings.roam||settings.drift)settings.city=false;
if(settings.roam)settings.trial=false;
function save(){try{localStorage.setItem(storeKey,JSON.stringify(settings))}catch(e){}}
let world=$('asphalt'),hud=$('overlay').getContext('2d'),back=$('mountains').getContext('2d');
let race=null,state='home',panel='',mobile=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse), (max-width:1024px)').matches;
let lastTime=0,dirty=false,loading=false,ready=false,loadError=false,notifyText='',notifyTime=0,notifyTitle='';
let keyboard=new Set(),held={},touch=new Map(),ratio=1;
function resize(){
 wheelInput.reset();turnPage();
 let w=viewW(),h=viewH();
 const pixels=software?(state==='garage'?1600000:settings.graphics===1?1070000:settings.graphics===2?397000:678000):
  settings.graphics===1?(mobile?2380000:3670000):settings.graphics===2?1040000:mobile?1760000:2570000;
 ratio=min(2.3,software?1.82:max(1.05,devicePixelRatio||1),sqrt(pixels/(w*h)));
 W=max(1,Math.round(w*ratio));H=max(1,Math.round(h*ratio));
 for(let el of [world,$('overlay'),$('mountains')]){el.width=W;el.height=H}
 measureMirror();dirty=true
}
function syncDriveButton(){
 const active=!!race?.slideOn;
 $('slideToggle').setAttribute('aria-pressed',String(active));
 $('slideStatus').textContent=active?'On':'Off'
}
function changeDriveMode(){
 if(!race||panel||loading||race.done)return;
 race.setSlide(!race.slideOn);syncDriveButton();$('slideToggle').blur();
 if(!race.roam){
  notifyTime=race.clock+1.12;notifyText=race.slideOn?'Gas + steer':'Grip restored';notifyTitle=race.slideOn?'Drift on':'Drift off'
 }
}
function changeMirror(){settings.mirror=!settings.mirror;save();measureMirror();dirty=true}
function updateSettings(){
 if(settings.cam===2&&riding())settings.cam=1;
 body.dataset.city=String(!!settings.city);body.dataset.scooter=String(!!riding());scooterHudFor();
 $('tipKey').innerHTML=riding()?'<kbd>Space</kbd> Wheelie':'<kbd>F</kbd> Drift';
 $('handLabel').textContent=riding()?'Wheelie':'Handbrake';$('hand').setAttribute('aria-label',riding()?'Wheelie':'Handbrake');
 body.dataset.vista=String(!!race?.vista);
 body.dataset.state=state;body.classList.toggle('touch',mobile);body.dataset.steer=steerNames[steerMode()];if(state==='home')drawHomeLevel();
 body.dataset.camera=cameras[settings.cam];
 if(settings.cam!==2){
  $('mirrorRim').style.removeProperty('--glassOffset');glance.stamp=''
 }
 syncDriveButton();measureMirror();
 $('view').title='Camera · '+camName();
 $('accelTip').textContent=!settings.roam&&settings.auto?'Full gas':'Gas';
 icon('sound',settings.sound?'audio':'silent',settings.sound?'Mute sound':'Turn on sound');
 const trial=settings.trial,roam=!!settings.roam;
 const city=!!settings.city;
 $('vake').setAttribute('aria-pressed',String(city));
 $('district').textContent=city?'Tbilisi':'Dolomites';$('country').textContent=city?'Georgia':'Italy';
 $('editionName').textContent=city?'Vake':'Alpine';
 body.dataset.roam=String(roam);$('wander').setAttribute('aria-pressed',String(roam&&!settings.drift&&!city));
 $('slide').setAttribute('aria-pressed',String(roam&&settings.drift));
 $('kilometers').textContent=city?'Axis → Meskhi':roam?settings.drift?'Drift park':'Autostrada':'4.8 km';
 $('pause').setAttribute('aria-label',roam?'Pause drive':'Pause race');$('pause').title=roam?'Pause drive':'Pause race';
 const resetLabel=roam?settings.drift?'Restart drift':'Restart drive':'Restart now';
 $('reset').title=resetLabel+' · R';$('reset').setAttribute('aria-label',resetLabel);
 body.dataset.trial=String(trial);
 $('solo').setAttribute('aria-pressed',String(trial));$('pack').setAttribute('aria-pressed',String(!trial&&!roam));
 $('format').textContent=roam?settings.drift?'No traffic':trafficLevel()+' traffic':trial?'4 sectors':'5 cars';
 $('routeName').textContent=city?(typeof cityLocations==='undefined'?'Vake':'Map & shops'):roam?settings.drift?'Slalom':'4 lanes':trial?'Downhill':'Mountain pass';
 $('routeName').disabled=!city;$('routeName').title=city?'Choose a destination':'';
 $('outOf').textContent=trial?' / 4':' / 5';
 for(let id of ['start','raceCar'])$(id).querySelector('strong').textContent=roam?settings.drift?'Start drift':'Drive now':trial?'Start run':'Start race';
 drawWallet();if(state==='garage')refreshShop();
 let best=(trial?settings.trialBest:settings.times)[settings.skill];$('record').hidden=roam||!best;
 $('bestTime').textContent=fmt(best||0);dirty=true
}
function icon(id,key,label){
 const b=$(id);b.title=label;b.setAttribute('aria-label',label);b.querySelector('use').setAttribute('href','#'+key)
}
const pads=['brake','gas','hand','left','right'],flat=id=>id==='left'||id==='right';
function refreshPads(){
 for(let id of pads){
  let pressure=0;
  for(let a of touch.values())if(a.id===id)pressure=max(pressure,a.level);
  held[id]=pressure;
  $(id).classList.toggle('pressed',pressure>0)
 }
}
function clearInput(){
 keyboard.clear();touch.clear();refreshPads();wheelInput.reset();
 if(typeof releaseLook==='function')releaseLook()
}
function inputState(){
 const press=(a,b,c)=>keyboard.has(a)||keyboard.has(b)||keyboard.has(c);
 const keys=Number(press('ArrowRight','KeyD'))-Number(press('ArrowLeft','KeyA')),phone=phoneAxis();
 return {
  sensitivity:settings.sensitivity,
  axis:wheelInput.axis(keys||phone),
  wheel:wheelInput.pointer!==null||!keys&&steerMode()===2&&phone!==0,
  brake:press('KeyS','ArrowDown')?1:held.brake||0,
  hand:press('Space','KeyH')?1:held.hand||0,
  gas:press('ArrowUp','KeyW')?1:held.gas||0
 }
}
function bindControls(){
 wheelInput.attach(()=>!panel&&state==='drive');
 for(let id of pads){
  const b=$(id);
  b.onpointerdown=e=>{
   if(panel||state!=='drive'||(e.pointerType==='mouse'&&e.button!==0))return;
   e.preventDefault();
   touch.set(e.pointerId,{id,origin:atY(e),travel:max(55,b.clientHeight*.8),level:1});buzz(7);
   try{b.setPointerCapture(e.pointerId)}catch(_){}
   refreshPads()
  };
  b.onpointermove=e=>{
   const active=touch.get(e.pointerId);
   if(!active)return;
   const over=document.elementFromPoint(e.clientX,e.clientY)?.closest('button')?.id;
   // A single thumb may roll from gas to brake.
   // Pointer capture deliberately stays with the original control.
   if(active.id!==over&&pads.includes(over)){
    active.id=over;active.origin=atY(e);active.travel=max(55,$(over).clientHeight*.8)
   }
   active.level=flat(active.id)?1:clamp(1-(atY(e)-active.origin-8)/active.travel);
   refreshPads()
  }
  b.onlostpointercapture=releasePad
 }
 function releasePad(e){
  wheelInput.release(e.pointerId);
  if(touch.delete(e.pointerId))refreshPads()
 }
 addEventListener('pointerup',releasePad,true);
 addEventListener('pointercancel',releasePad,true);
 addEventListener('pagehide',clearInput);
 addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'&&!mobile){mobile=true;updateSettings()}
 });
 addEventListener('contextmenu',e=>e.preventDefault());
 addEventListener('keydown',e=>{
  const k=e.code;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(panel==='vake'&&e.target?.tagName==='INPUT'&&k!=='Escape'&&k!=='Tab')return;
  if(panel==='vake'&&k==='KeyG'&&!e.repeat){e.preventDefault();backToGame();return}
  if(k==='Tab'&&panel){
   let a=Array.from($('dialog').querySelectorAll('button:not([hidden]):not([disabled]),input')),i=a.indexOf(document.activeElement);
   if(i<0||e.shiftKey&&i===0||!e.shiftKey&&i===a.length-1){e.preventDefault();a[e.shiftKey?a.length-1:0]?.focus()}
   return
  }
  if(state==='garage'){
   if(inspecting){
    if(!e.repeat&&['Escape','KeyI','Enter'].includes(k)){e.preventDefault();leaveInspection()}
    return
   }
   if(bench.open){if(k==='Escape'&&!e.repeat){e.preventDefault();closeBench()}return}
   if(studio.open){if(k==='Escape'&&!e.repeat){e.preventDefault();closeStudio()}return}
   if(!e.repeat&&k==='Escape'){e.preventDefault();home()}
   else if(k==='Enter'&&!e.repeat&&e.target.tagName!=='BUTTON')garageAction();
   return
  }
  if(race?.vista&&state==='drive'&&!panel){
   if(race.landmark===0&&(k==='ArrowLeft'||k==='ArrowRight')){e.preventDefault();if(!e.repeat)stepPark(k==='ArrowLeft'?-1:1);return}
   if(race.landmark===8&&/^Digit[123]$/.test(k)){stadiumCamera(Number(k.slice(5)));return}
   if(['Escape','KeyW','ArrowUp','KeyC','KeyG','Enter','Space','KeyP'].includes(k)&&!e.repeat){
    if((k==='Space'||k==='Enter')&&e.target?.tagName==='BUTTON')return;
    e.preventDefault();stadiumCamera(0);
    if(!['KeyW','ArrowUp','KeyG','KeyP'].includes(k))return
   }else return
  }
  if(!e.repeat&&(k==='KeyP'||k==='Escape')){
   e.preventDefault();if(panel)backToGame();else pause();return
  }
  if((k==='Space'||k==='Enter')&&e.target.tagName==='BUTTON')return;
  if(panel||loading)return;
  if(state==='home'&&k==='Enter'&&e.target?.tagName!=='BUTTON'){start();return}
  if(state!=='drive')return;
  if(k==='KeyC'&&!e.repeat){changeCamera();return}
  if(k==='KeyI'&&!e.repeat){e.preventDefault();inspectDamage();return}
  if(k==='KeyG'&&race?.city&&!e.repeat){e.preventDefault();cityGuide();return}
  if((settings.cam===2||settings.cam===0)&&['KeyQ','KeyE','KeyX'].includes(k)){
   e.preventDefault();
   if(k==='KeyX'){if(freeOn())centreFree();else if(settings.cam===0)orbitSnap(0);else resetLook()}else keyboard.add(k);
   return
  }
  if(k==='KeyJ'&&!e.repeat&&race?.job){e.preventDefault();$('jobChip').click();return}
  if(k==='KeyF'&&!e.repeat&&riding()&&race?.scooter){e.preventDefault();trickChoice();return}
  if(k==='KeyF'&&!e.repeat&&!riding()){e.preventDefault();changeDriveMode();return}
  if(k==='KeyV'&&!e.repeat&&race?.city){e.preventDefault();toggleDirector();return}
  if(k==='KeyT'&&!e.repeat&&race?.city){e.preventDefault();cycleTime();return}
  if(k==='KeyM'&&!e.repeat){e.preventDefault();changeMirror();return}
  if(k==='KeyR'&&!e.repeat){e.preventDefault();restartNow();return}
  if(['Space','KeyH','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyS','KeyW'].includes(k)){
   e.preventDefault();if(mobile&&!touch.size&&navigator.maxTouchPoints===0&&viewW()>1024){mobile=false;updateSettings()}keyboard.add(k)
  }
 });
 addEventListener('keyup',e=>keyboard.delete(e.code));
 for(const n of ['pointerup','keydown','click'])addEventListener(n,()=>engine.wake(),true);
 addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&!pads.includes(b.id)&&b.id!=='steering'&&b.id!=='trickButton')engine.click()},true);
 addEventListener('blur',()=>{clearInput();pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();pause()}lastTime=0});
 addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,260));
 $('vake').onclick=()=>chooseMode(false,true,false,true);
 $('cityMap').onclick=()=>cityGuide();
 for(const [i,id] of ['backToCar','aerialView','gateView','pitchView'].entries())$(id).onclick=()=>stadiumCamera(i);
 $('stadiumView').onclick=()=>stadiumCamera(1);
 $('parkLaunch').onclick=()=>{if(state==='home'&&!loading&&settings.city)start('park')};
 $('parkPrev').onclick=()=>stepPark(-1);$('parkNext').onclick=()=>stepPark(1);
 const scene=$('overview');let pan;
 scene.onpointerdown=e=>{
  if(!race||!inParkShot(race)||e.target.closest('button')||pan)return;
  pan={x:atX(e),y:atY(e),yaw:race.parkYaw,tilt:race.parkPitch,id:e.pointerId};
  scene.setPointerCapture(e.pointerId)
 };
 scene.onpointermove=e=>{
  if(pan?.id!==e.pointerId||!race||!inParkShot(race))return;
  const k=1.34/max(275,min(viewW(),viewH()));
  race.parkYaw=pan.yaw+(pan.x-atX(e))*k;
  race.parkPitch=clamp(pan.tilt+(atY(e)-pan.y)*k,-.72,.94);dirty=true
 };
 scene.onlostpointercapture=()=>{pan=null};
 $('wander').onclick=()=>chooseMode(false,true);
 $('slide').onclick=()=>chooseMode(false,true,true);
 $('solo').onclick=()=>chooseMode(true);$('pack').onclick=()=>chooseMode(false);
 $('reset').onclick=restartNow;$('slideToggle').onclick=changeDriveMode;
 // Works as an extra finger while the throttle is held, where a tap sends no click.
 $('trickButton').onpointerdown=e=>{if(e.button)return;e.preventDefault();trickChoice()};$('trickButton').onclick=e=>{if(!e.detail)trickChoice();$('trickButton').blur()};
 $('routeName').onclick=async()=>{
  if(state!=='home'||loading||!settings.city)return;
  await start();if(state==='drive'&&race?.city&&!panel)cityGuide()
 };
 $('start').onclick=start;$('settings').onclick=preferences;$('how').onclick=controls;
 $('pause').onclick=()=>pause();$('view').onclick=changeCamera;$('sound').onclick=toggleAudio;
 $('exit').onclick=backToGame;
 $('sheet').onclick=e=>{if(e.target===$('sheet'))backToGame()};
 if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled)$('full').hidden=true;
 $('full').onclick=async()=>{
  try{
   if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
   else{let el=document.documentElement;await (el.requestFullscreen||el.webkitRequestFullscreen).call(el)}
  }catch(e){$('full').hidden=true}
 };
 for(let e of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(e,()=>{
  let full=!!(document.fullscreenElement||document.webkitFullscreenElement);icon('full',full?'collapse':'expand',full?'Exit full screen':'Full screen')
 })
}
function chooseMode(trial,roam=false,drift=false,city=false){
 settings.city=city;
 settings.drift=drift;
 settings.roam=roam;
 settings.trial=trial;save();updateSettings()
}
function stepPark(step){
 if(race?.vista&&race.landmark===0)stadiumCamera(1+(race.vista-1+step+8)%8)
}
function stadiumCamera(i){
 if(!race?.city||panel||state!=='drive')return;
 clearInput();race.vista=i;
 const place=race.landmark??8;
 $('venueName').textContent=cityLocations[place][0];
 $('venueAngles').hidden=place!==8;
 $('parkAngles').hidden=place!==0;race.parkYaw=race.parkPitch=0;
 if(i===0&&race.photoCars)race.photoCars=null;
 if(i&&place===0){
  const current=document.createElement('b');current.textContent='0'+i+' / 08';
  $('parkShot').replaceChildren(current,parkShots[i-1]?.[5]||'Park from above')
 }
 if(i)engine.update(race,false);
 else resetLook();
 for(const [j,id] of ['aerialView','gateView','pitchView'].entries())$(id).setAttribute('aria-pressed',String(i===j+1));
 lastTime=0;updateSettings();draw(0);dirty=false;
 if(i)$(place===8?['','aerialView','gateView','pitchView'][i]:'backToCar').focus({preventScroll:true});
 else $('backToCar').blur()
}
function cycleTime(){
 settings.daytime=(settings.daytime+1)%3;save();dirty=true;if(race&&!panel)race.message(moods[settings.daytime].name,1.3)
}
function vakeDensity(){return settings.quiet?3:settings.density}
function trafficLevel(){return ['Light','Normal','Busy','No'][settings.city?vakeDensity():settings.density]}
function cycleTraffic(){
 const level=((settings.city?vakeDensity():settings.density)+1)%(settings.city?4:3);
 if(settings.city)settings.quiet=level===3;
 if(level!==3)settings.density=level;
 if(race?.city){race.flow=new VakeTraffic(race,level);if(race.police)race.flow.active.push(...race.police.units);dirty=true}
 save();updateSettings()
}
function driveScore(r){return floor(r.drift?r.driftScore:r.points+(r.streetScore||0))}
function updateBest(){
 if(!race?.roam||race.city)return;
 const key=race.drift?'bestPad':'bestHighway',value=driveScore(race);
 if(value>settings[key]){settings[key]=value;save()}
}
function newDrive(){
 if(!settings.city)return new HighwayDrive(settings.skill,settings.drift,settings.density);
 const from=race?.city?race.startAt:driveAvenue;
 const r=new VakeDrive(settings.skill,vakeDensity(),from);
 if(from===driveAvenue)r.navigation=vakeRoute(r,8);
 return r
}
function restartNow(){
 if(!race||state!=='drive'||loading)return;
 donePanel();
 updateBest();
 const slide=race.slideOn;
 race=race.roam?newDrive():new Race(settings.skill,settings.auto,settings.trial);
 race.slideOn=slide;resetLook();
 race.clock=0;race.prevBeep=-1;engine.lastGas=0;notifyTime=0;lastTime=0;
 updateSettings();draw(0)
}
function toggleAudio(){
 settings.sound=!settings.sound;
 if(settings.sound)engine.init();
 save();updateSettings();engine.update(race,state==='drive'&&!panel&&settings.sound);
 $('sound').blur()
}
function changeCamera(){
 settings.cam=nextCamera(settings.cam);resetLook();save();updateSettings();$('view').blur()
}
function dialog(name,sub,headline){
 if(panel==='vake')closeAtlas();
 panel=name;clearInput();
 engine.update(race,false);
 $('sub').textContent=sub;$('heading').textContent=headline;$('sheet').hidden=false;
 body.classList.add('popup');$('options').replaceChildren();
 $('exit').hidden=name==='finish';$('dialog').scrollTop=0;
 if(!$('exit').hidden)$('exit').focus({preventScroll:true})
}
function info(txt){
 let p=document.createElement('p');p.textContent=txt;$('options').append(p)
}
function action(label,fn,value='',primary=false,cls=''){
 let b=document.createElement(fn?'button':'div');b.className=(primary?'primary':'item')+' '+cls;
 let l=document.createElement(primary?'strong':'div');l.textContent=label;b.append(l);
 if(value){let v=document.createElement('span');v.textContent=value;b.append(v)}
 if(fn)b.onclick=fn;$('options').append(b);return b
}
function donePanel(){
 if(panel==='vake')closeAtlas();
 panel='';$('sheet').hidden=true;body.classList.remove('popup');clearInput();
 if(document.activeElement?.blur)document.activeElement.blur();
 measureMirror();dirty=true;lastTime=performance.now()
}
function backToGame(){
 if(panel==='finish')return home();
 if(panel==='busted')return;
 if((panel==='settings'||panel==='controls'||panel==='restart'||panel==='missions')&&race){panel='';pause();return}
 donePanel()
}
function home(){
 updateBest();director.on=false;body.classList.remove('cinema');race=null;state='home';markRun(false);donePanel();updateSettings();engine.update(null,false)
}
function steeringSetting(){
 action('Steering',()=>{
  settings.sensitivity=(settings.sensitivity+1)%3;save();
  if(panel==='pause'){panel='';pause()}else preferences()
 },['Calm','Medium','Quick'][settings.sensitivity])
}
function pause(){
 if(state!=='drive'||!race||race.done||panel||loading)return;
 updateBest();
 dialog('pause',race.city?'Vake  /  Tbilisi':race.roam?race.drift?'Drift park':'Highway':race.trial?'Downhill time trial':'Alpine Rush','Paused');
 if(race.city)action('Missions',()=>{panel='';missionsPanel()},'Level '+playerLevel().n);
 if(race.city)action('Vake map',cityGuide,race.visited.size+' of '+cityLocations.length+' explored');
 else if(race.roam)action('Score',null,driveScore(race).toLocaleString('en-US')+'   /   Best '+(race.drift?settings.bestPad:settings.bestHighway).toLocaleString('en-US'));
 phoneRows(()=>{panel='';pause()});
 if(race.city)action('Traffic',()=>{cycleTraffic();panel='';pause()},settings.quiet?'Off':trafficLevel());
 if(race.city&&summit)action('Time of day',()=>{cycleTime();panel='';pause()},moods[settings.daytime].name);
 if(race.city&&summit)action('Cinema camera',()=>{donePanel();toggleDirector()},director.on?'On':'Off');
 if(race.city)action('Police chase',()=>{
  settings.police=!settings.police;save();
  if(race.police)race.police.clear();race.police=settings.police?new PoliceForce(race):null;panel='';pause()
 },settings.police?'On':'Off');
 if(race.trial)for(let i=0;i<race.splits.length;i++)action('Sector '+(i+1),null,fmt(race.splits[i]-(race.splits[i-1]||0)));
 if(race.you.damage)action('Inspect damage',inspectDamage);
 action('Rear-view mirror',()=>{changeMirror();panel='';pause()},settings.mirror?'On':'Off');
 action('Camera',()=>{changeCamera();$('options').replaceChildren();panel='';pause()},camName());
 if(race.roam&&!race.drift)steeringSetting();
 action('Camera motion',()=>{settings.stable=!settings.stable;save();dirty=true;panel='';pause()},settings.stable?'Steady':'Dynamic');
 action('Graphics',()=>{settings.graphics=(settings.graphics+1)%3;settings.lean=false;save();resize();panel='';pause()},['Auto','High','Performance'][settings.graphics]);
 action('Sound',()=>{toggleAudio();panel='';pause()},settings.sound?'On':'Off');
 action('Controls',controls);action(race.roam?race.drift?'Restart drift':'Restart drive':race.trial?'Restart run':'Restart race',restartNow);action('Main menu',home);
 action(race.roam?'Resume drive':'Resume race',donePanel,'',true)
}
function controls(){
 dialog('controls','Driver guide','Controls');
 if(mobile){
  action('Steer',null,'Turn the lower-left wheel');action('Accelerate',null,!settings.roam&&settings.auto?'Gas for full power':'Hold Gas');
  action('Slow down',null,'Hold Brake');action('Handbrake',null,'Hold to lock rear tires');action('Restart',null,'Reset icon');
  action('Switch view',null,'Camera icon');
 }else{
  action('Steer',null,'Wheel, A / D or ← / →');action('Brake',null,'S or ↓');action('Handbrake',null,'Space or H');action('Restart',null,'R');
  action(!settings.roam&&settings.auto?'Full power':'Accelerate',null,'W or ↑');
  action('Switch view',null,'C');action('Pause',null,'P or Esc')
 }
 if(riding()){
  action('Wheelie',null,mobile?'Hold Gas, then hold Wheelie':'Hold W, then hold Space');
  action('Wheelie style',null,mobile?'Trick button':'F');
  info('Let go of the wheelie before the needle turns red, then tap to keep it in the green. Land it to get paid. Fall off and you lose it.')
 }
 if(settings.city)info('Drive around and the police will come after you. More stars pay more coins. Get out of sight to escape. Stop next to a patrol car and you are busted. Spend coins in the garage on everyday cars, scooters and paint.');
 if(settings.city)action('Cinema camera / time of day',null,mobile?'Pause menu':'V / T');
 action('Look around',null,mobile?'Drag the glass':'Drag or hold Q / E');
 action('Look forward',null,mobile?'Tap the eye':'X or tap the eye');
 action('Inspect damage',null,mobile?'Tap Damage':'I or tap Damage');
 info('Drag in Chase to orbit your car. Tap the road or the eye to return. In Cockpit, steer with the lower-left wheel and drag the glass to look around. Restart to repair.');
 action('Drift mode',null,mobile?'Tap Drift':'F or tap Drift');
 action('Rear-view mirror',null,mobile?'Pause menu':'M');
 info('With Drift on, hold Gas and steer past 40 km/h. Ease the wheel back to straighten out. Amber lights mark cars beside you.');
 if(settings.roam){
  if(settings.drift)info('To do donuts, start near the middle and hold Gas, Handbrake and full steering below 70 km/h.');
  if(settings.city)info('Open the map with a tap or G. Search for a place or tap any road. Get directions to drive there, or pick Start here. Watch for bus lanes marked in yellow or red.');
  else info(settings.drift?'Slide between the cones for bonus points. Change direction before the combo runs out.':'Cars signal before moving over. Pass cleanly for 50 points or link close passes for a bonus. Contact breaks the combo.');
  info('Hold Brake after stopping to reverse. Press Gas to go forward.')
 }
 info('Turn the rim with your finger or drag across the center. Release to straighten up. In Vake or Highway, pause to choose Calm, Medium or Quick steering.');
 info(!settings.roam&&settings.auto?'Auto throttle is on. Hold Gas for full power. Brake always takes priority.':'Release Gas to coast. Slide your finger down a pedal to ease the pressure.');
 if(!settings.roam)info('Turn into a bend, tap the handbrake, then steer gently into the slide. Use the camera to switch between Chase, Bumper, Rear quarter and Cockpit.');
 if(settings.city)info('Map © OpenStreetMap contributors, ODbL. Trees from canopy height maps by WRI and Meta, CC BY 4.0. Roofs and tree kinds: contains modified Copernicus Sentinel data 2025–2026. House numbers from Overture Maps places.');
 action(state==='home'?(settings.roam?settings.drift?'Start drift':'Drive now':settings.trial?'Start run':'Start race'):'Resume',state==='home'?start:donePanel,'',true)
}
function preferences(){
 dialog('settings','Redline','Race setup');
 function toggle(key){
  settings[key]=key==='cam'?nextCamera(settings.cam):key==='auto'?!settings[key]:1-settings[key];save();updateSettings();preferences()
 }
 phoneRows(preferences);
 action('Difficulty',()=>toggle('skill'),settings.skill?'Pro':'Sport');
 if(settings.city)action('Time of day',()=>{cycleTime();preferences()},moods[settings.daytime].name);
 if(settings.city)action('Police chase',()=>{settings.police=!settings.police;save();preferences()},settings.police?'On':'Off');
 if(settings.roam&&!settings.drift)action('Traffic',()=>{cycleTraffic();preferences()},settings.city&&settings.quiet?'Off':trafficLevel());
 if(!settings.roam)action('Auto throttle',()=>toggle('auto'),settings.auto?'On':'Off');
 action('Rear-view mirror',()=>{changeMirror();preferences()},settings.mirror?'On':'Off');
 action('Camera',()=>toggle('cam'),camName());
 if(settings.roam&&!settings.drift)steeringSetting();
 action('Camera motion',()=>{settings.stable=!settings.stable;save();preferences()},settings.stable?'Steady':'Dynamic');
 action('Graphics',()=>{settings.graphics=(settings.graphics+1)%3;settings.lean=false;save();resize();preferences()},['Auto','High','Performance'][settings.graphics]);
 action('Sound',()=>{toggleAudio();preferences()},settings.sound?'On':'Off');
 info(settings.city?'Start at Axis Towers and follow the map west to Mikheil Meskhi Stadium. The Shops tab includes two fuel stops. You can cross the curb and explore the walkways. Streets and buildings follow open map data. Some lanes and heights are adjusted for play.':settings.roam?settings.drift?'Hold Gas and turn above 45 km/h to slide. Release the wheel to recover.':'The left lanes are faster. Switch Drift on during your drive to slide through traffic.':settings.auto?'The car accelerates on its own. Hold Gas for full power.':'Hold Gas to accelerate. Release it to coast.');
 if(settings.skill)info(settings.trial||settings.roam?'Pro gives you less steering assistance.':'Pro rivals brake later and carry more speed through corners.');
 action('Done',donePanel,'',true)
}
function finish(){
 let c=race.you,n=race.position,t=c.finish;
 if(race.trial){
  const ix=settings.skill,previous=settings.trialBest[ix],personal=!previous||t<previous;
  const old=settings.trialSectors[ix]||[];
  const sectors=race.splits.map((v,i)=>v-(race.splits[i-1]||0));
  if(personal){settings.trialBest[ix]=t;settings.trialSectors[ix]=sectors}
  settings.bestDrift=max(settings.bestDrift,floor(race.driftScore));save();
  dialog('finish',personal?'New personal best':'Downhill time trial',fmt(t));
  for(let i=0;i<4;i++){
   const d=old[i]?sectors[i]-old[i]:null;
   action((i+1)+'   '+sections[i],null,fmt(sectors[i])+(d===null?'':'  '+(d>=0?'+':'')+d.toFixed(2)))
  }
  action('Drift points',null,String(floor(race.driftScore)));
  info('Best time   '+fmt(settings.trialBest[ix])+'   ·   Best drift   '+settings.bestDrift);
  action('Main menu',home);action('Run again',restartNow,'',true).focus({preventScroll:true});return
 }
 const personal=!settings.times[settings.skill]||settings.times[settings.skill]>t;
 if(personal){settings.times[settings.skill]=t;save()}
 dialog('finish',settings.skill?'Pro sprint':'Sport sprint',n===1?'Victory':n+['','st','nd','rd','th','th'][n]+' place');
 let list=race.cars.slice().sort((a,b)=>a.finished&&b.finished?a.finish-b.finish:b.s-a.s);
 for(let [j,q] of list.entries()){
  let gap=q.finished?fmt(q.finish):Math.round(max(1,LENGTH-q.s))+' m left';
  action((j+1)+'   '+field[q.id],null,gap,false,q.id===4?'you':'')
 }
 info((personal?'New personal best   ':'Personal best   ')+fmt(settings.times[settings.skill])+'   ·   Drift   '+floor(race.driftScore));
 action('Main menu',home);action('Race again',restartNow,'',true).focus({preventScroll:true})
}
function readImg(url){
 return new Promise((ok,no)=>{let im=new Image();im.onload=()=>ok(im);im.onerror=no;im.src=url})
}
let resources;
function fallbackEngine(){
 const el=world.cloneNode();world.replaceWith(el);world=el;
 summit=null;software=true;graphics=cpuDraw(world);
 body.dataset.engine='standard';
 for(const m of Object.values(tex))if(!m.levels)mipmaps(m);
 resize()
}
function renderPhysical(r,view,t,display=false){
 if(!summit)return false;
 try{
  if(!display&&!panel&&!r.vista&&summit.busy())return true;
  summit.render(r,view,t,display);summit.sent();summit.failed=0;return true
 }catch(error){
  noteError(error);
  if(world.getContext('webgl2')?.isContextLost()){pause();return true}
  // One bad frame is skipped. Only a renderer that keeps failing is replaced.
  if(summit.tick>1){
   summit.failed=(summit.failed||0)+1;
   if(summit.failed===30)restartSimple();
   return true
  }
  // The simple renderer needs the pictures that were already handed over.
  if(Object.values(tex).some(q=>!q.canvas.width)){if(!summit.failed)restartSimple();summit.failed=1;return true}
  console.warn('Switching to the lightweight renderer',error);
  fallbackEngine();return false
 }
}
async function prepareTrack(){
 await assets(readImg);conditionSurfaces(!!summit);valleyPaint();
 if(summit){
  try{summit.prepare()}catch(error){console.warn('PBR initialization failed',error);fallbackEngine()}
 }
 if(software)for(const m of Object.values(tex))if(!m.levels)mipmaps(m);
 ready=true
}
async function init(){
 try{
  const context=world.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'});
  if(context&&typeof THREE!=='undefined'&&!simpleStart())summit=new Summit(world,context,mobile);
  else if(!context)graphics=glDraw(world);
 }catch(e){console.warn('WebGL initialization failed',e)}
 if(!summit&&!graphics)fallbackEngine();
 body.dataset.engine=summit?'pbr':'standard';
 world.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();graphicsLost()});
 resize();await prepareTrack()
}
async function start(entry){
 if(loading||askSteering(entry))return;
 loading=true;phoneStage();if(settings.sound)engine.init();donePanel();
 if(!ready||summit&&!summit.tick)$('loading').hidden=false;
 try{
  if(loadError){loadError=false;resources=prepareTrack()}
  await resources;
  if(summit&&!summit.tick)await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
  if(!ready)throw Error('Resource unavailable');
  if(!restarting&&graphicsGone()&&loadAgain(true)){restarting=true;return}
  race=entry==='park'?new VakeDrive(settings.skill,vakeDensity(),0,settings.cam===2):settings.roam?newDrive():new Race(settings.skill,settings.auto,settings.trial);race.event('start',!!race.scooter);state='drive';resetLook();notifyTime=0;updateSettings();
  lastTime=0;dirty=true;resize();markRun(true);
  $('banner').hidden=true;$('cue').hidden=true;
  if(entry==='park'){race.landmark=0;stadiumCamera(1)}else draw(0);
  if(/^(retry|again)$/.test(window.name)&&!graphicsGone())window.name=''
 }catch(err){
  loadError=true;console.error(err);home();
  dialog('loaderror','Redline','Loading failed');info('The track could not load. Open the complete HTML file in a browser.');
  action('Try again',start,'',true)
 }finally{$('loading').hidden=!restarting;loading=false}
}
function drawCruise(r,input){
 const p=r.you,drift=r.drift,slide=r.slideOn||r.chainTime>0&&r.sliding;
 $('drifting').hidden=$('lastSplit').hidden=$('cue').hidden=true;
 $('hand').classList.toggle('pressed',!!input.hand);
 $('keytips').style.opacity=!r.started&&W/H>1.26?'1':'0';
 $('chaseHud').hidden=!r.city;
 if(r.city){
  drawPolice(r);drawTrick(r);drawCityMap(r);drawMission();drawJob(r);
  const nearby=p.v>.65?-1:nearbyVenue(p.ground);
  $('stadiumView').hidden=nearby<0;
  if(nearby>=0){
   r.landmark=nearby;
   const label=nearby===8?'View stadium':nearby===0?'View park':nearby===6?'View lake':'View place';
   if($('stadiumView').textContent!==label)$('stadiumView').textContent=label
  }
 }
 $('driveLabel').textContent=r.slideOn?'Drift':drift?'Grip':'Highway';
 $('driveScore').textContent=driveScore(r).toLocaleString('en-US');
 $('driveCount').textContent=slide?Math.round(abs(p.slip)*180/PI*(p.v>9))+'° slip':drift?'Free drive':r.passes+(r.passes===1?' pass':' passes');
 const gap=(gateZ(r.nextGate)-p.ground.z-r.offset);
 const driftSide=gateX(r.nextGate)-p.ground.x;
 const goal=abs(r.donut)>.56?'Donut':cos(p.path)<-.2?'Turn back':(driftSide>3?'↗ ':driftSide< -3?'↖ ':'↑ ')+max(0,Math.round(gap))+' m';
 $('driveExtra').textContent=drift&&slide?goal:slide?r.passes+(r.passes===1?' pass':' passes'):(r.travelled*.001).toFixed(2)+' km';
 const combo=slide?r.chainTime>0?'×'+(1+r.combo).toFixed(1):'':r.passTime?'×'+min(5,r.streak):'';
 $('driveCombo').textContent=combo;
 $('comboLife').style.transform='scaleX('+(slide?r.chainTime/1.72:r.passTime/5)+')';
 $('cruise').classList.toggle('hot',slide?r.sliding:r.passTime>0);
 let tip=r.until>r.clock?r.tip:'';
 if(r.city&&r.started&&r.clock>2.1&&r.clock<5.1&&!tip)tip=mobile?'Tap the map for directions':'G   ·   Vake map';
 if(!r.started&&!tip)tip=settings.cam===2?(abs(r.lookYaw||0)>.18?'':mobile?'Hold Gas · Drag to look':'Hold W · Drag to look'):settings.cam===0?(abs(r.orbitYaw||0)>.09?'':r.city?(mobile?'Hold Gas · Drag to look · Pinch to zoom':'Hold W · Drag to look · Scroll to zoom'):mobile?'Hold Gas · Drag to orbit':'Hold W · Drag to orbit'):(mobile?'Hold Gas to drive':'Hold W to drive');
 else if(r.slideOn&&!r.driftScore&&p.v>11&&!tip&&r.travelled<180)tip=mobile?'Turn the wheel with Gas held':'Hold W and steer with A or D';
 $('banner').hidden=!tip;$('banner').classList.remove('count');
 $('announcer').textContent='';$('detail').textContent=tip
}
function draw(t){
 if(!race)return;
 if(race.vista){
  if(!renderPhysical(race,0,t))drawWorld(race,0,t,back);
  return
 }
 if(settings.cam===2)prepareCabin(race);
 $('damageButton').hidden=!race.you.damage||race.done||!!riding();
 const view=viewNow();
 if(!renderPhysical(race,view,t))drawWorld(race,view,t,back);
 renderHud(hud,race,mobile,view);
 renderMirror(race,t);
 const hit=String(race.flash>0);if(body.dataset.impact!==hit)body.dataset.impact=hit;
 const pedals=inputState();updateInstruments(race,pedals.gas,pedals.brake);
 if(settings.cam===2){updateCockpit(race);paintCabin(race);paintHands(wheelInput.degrees)}
 if(race.roam){drawCruise(race,pedals);return}
 $('drifting').hidden=false;
 let p=race.you,tm=race.clock;
 $('timer').textContent=fmt(p.finished?p.finish:tm);
 $('place').textContent=race.trial?'S'+(race.split+1):race.position;
 $('score').textContent=floor(race.driftScore);$('drifting').classList.toggle('sliding',race.sliding);
 $('chain').textContent=race.sliding?'×'+(1+race.combo).toFixed(1):'';
 $('lastSplit').hidden=!race.split||race.done;
 if(!$('lastSplit').hidden)$('lastSplit').textContent='S'+race.split+'   '+fmt(race.splits[race.split-1]-(race.splits[race.split-2]||0));
 $('hand').classList.toggle('pressed',!!pedals.hand);
 $('remain').textContent=(max(0,LENGTH-p.s)/1000).toFixed(2)+' km left';
 $('trackfill').style.transform='scaleX('+min(1,p.s/LENGTH)+')';
 $('keytips').style.opacity=tm>5||W/H<1.25?'0':'1';
 $('banner').hidden=true;$('cue').hidden=true;
 const promptGas=(tm>=.74||tm===0&&race.waitStart)&&!settings.auto&&p.v<.7&&pedals.gas===0&&pedals.brake===0;
 if(tm<.74||tm<notifyTime||promptGas){
  let count=tm<.74||promptGas;
  $('banner').hidden=false;$('banner').classList.toggle('count',count);
  $('announcer').textContent=promptGas?'':count?(tm<0?min(3,Math.ceil(-tm)):'GO'):notifyTitle;
  $('detail').textContent=count?(settings.auto?'Auto throttle':mobile?'Hold gas · Turn wheel':'Hold W to accelerate'):notifyText
 }else{
  let turn=road(p.s).turn,brake=race.warning;
  let turning=turn&&turn.a-p.s<max(38,p.v*2.13)&&turn.b>p.s+16;
  if(brake||turning||race.draft>.43){
   $('cue').hidden=false;$('cue').classList.toggle('danger',!!brake);
   let dir=turn&&turn.dir===1?'1':'-1';
   let sym=turning||brake?'<svg viewBox="0 0 24 24" style="transform:scaleX('+dir+')"><path d="M5 22V11q0-4 4-4h11m-6-5 6 5-6 5"/></svg>':'';
   if($('turn').dataset.symbol!==sym){$('turn').innerHTML=sym;$('turn').dataset.symbol=sym}
   const label=brake?'Brake':turning?(turn.a-p.s>8?Math.ceil((turn.a-p.s)/5)*5+' m':abs(turn.angle)>85?'Tight bend':'Bend'):'Slipstream';
   const tip=label+((brake||turning)&&race.cornerSpeed?'<span class="turnSpeed">'+race.cornerSpeed+' km/h</span>':'');
   if($('tip').dataset.value!==tip){$('tip').innerHTML=tip;$('tip').dataset.value=tip}
  }
 }
}
function onTick(now){
 if(loading||document.hidden)return;
 if(state==='garage'){if(ready)drawGarage(now);return}
 if(!race)return;
 if(panel||race.vista){
  const live=!panel&&inParkShot(race)&&(!software||race.vista<3||abs(race.parkYaw)>.01);
  if(dirty||live&&now-(race.parkFrame||0)>(software?380:49)){
   if(live){race.parkTime=(race.parkTime||0)+min(software?500:100,now-(race.parkFrame||now))*.001;race.parkFrame=now}
   draw(now*.001);dirty=false
  }
  return
 }
 let dt=lastTime?clamp((now-lastTime)*.001,0,.135):.01;lastTime=now;
 if(settings.cam===2)advanceLook(race,dt);
 if(freeOn(race))advanceFree(race,dt);else if(settings.cam===0)advanceOrbit(race,dt);
 wheelInput.setSpeed(race.you.v,race.slideOn,settings.sensitivity);
 const data=inputState();
 let n=max(1,Math.ceil(dt*120));for(let j=0;j<n;j++)race.update(dt/n,data);
 wheelInput.animate(race.clock<0?data.axis:race.steer,dt,data.wheel?0:data.axis);
 race.you.rimAngle=wheelInput.degrees*D2R;
 engine.update(race,settings.sound&&!panel);missionTick(race,dt);jobTick(race,dt);
 for(let ev of race.notify){
  engine.event(ev.name,ev.val);phoneEvent(ev.name,ev.val);
  if(ev.name==='sector'){
   const duration=race.splits[ev.val-1]-(race.splits[ev.val-2]||0),prior=settings.trialSectors[settings.skill]?.[ev.val-1];
   notifyText='Sector '+ev.val+'   ·   '+fmt(duration)+(race.trial&&prior?'   '+(duration>=prior?'+':'')+(duration-prior).toFixed(2)+' s':'');
   notifyTitle=sections[ev.val];notifyTime=race.clock+1.62
  }
 }
 race.notify.length=0;
 draw(now*.001);dirty=false;
 if(race.done)finish();
 if(race?.bust)bustedPanel()
}
setupInstruments();bindControls();setupGarage();setupCabin();setupFree();setupStudio();setupMissions();setupJobs();updateSettings();
wheelInput.onDrag=degrees=>{
 if(settings.cam===2&&eye?.inside&&!panel)paintHands(degrees)
};
resources=init().catch(e=>{
 loadError=true;noteError(e);console.error(e);
 // One fresh start, in case the phone stopped the graphics while loading.
 if(!window.name){window.name='retry';setTimeout(()=>location.reload(),900)}
});
resources.then(()=>{if(ready&&window.name==='again')start()});
// Some embedded browsers suspend animation callbacks even on a visible page.
// Timers continue the same single clock while animation callbacks are late.
let lastRefresh=0,lastTick=0;
function refresh(){
 const now=performance.now();lastRefresh=now;
 requestAnimationFrame(refresh);
 // Phones with 120 Hz screens get every second frame: half the heat, same speed.
 if(now-lastTick<(mobile?11:3))return;
 lastTick=now;onTick(now)
}
requestAnimationFrame(refresh);
setInterval(()=>{
 if(document.hidden||state==='home'||panel||loading)return;
 const now=performance.now();
 if(now-lastRefresh>(mobile?300:98)&&now-lastTick>(mobile?90:23)){lastTick=now;onTick(now)}
},32)

