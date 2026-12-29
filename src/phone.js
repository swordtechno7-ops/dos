"use strict";
// Phone layer: three ways to steer, vibration, full screen in landscape and
// a screen that stays awake while driving.
const steerNames=['Wheel','Arrows','Tilt'];
const handheld=()=>mobile&&matchMedia('(pointer:coarse)').matches;
const tilt={value:0,seen:0,on:false};
function buzz(pattern){
 if(settings.haptics===false||!mobile)return;
 try{navigator.vibrate?.(pattern)}catch(e){}
}
// The up direction expressed in screen axes needs no calibration: turning the
// phone like a wheel steers, however far back the driver holds it.
function readTilt(e){
 if(e.beta===null||e.gamma===null||e.beta===undefined)return;
 const b=e.beta*D2R,g=e.gamma*D2R,a=((screen.orientation?.angle??window.orientation??0)+(turn.on?90:0))*D2R;
 const x=-cos(b)*sin(g),y=sin(b),right=x*cos(a)-y*sin(a);
 tiltFrom(right)
}
// right is how far the up direction leans towards the right edge of the screen.
function tiltFrom(right){
 const roll=Math.asin(clamp(-right,-1,1))/D2R,k=clamp((abs(roll)-1.6)/[30,25,20][settings.sensitivity]);
 tilt.value=Math.sign(roll)*k**1.18;tilt.seen=performance.now()
}
async function startTilt(){
 if(tilt.on)return true;
 if(window.VakeNative){VakeNative.tilt(true);return tilt.on=true}
 try{
  const E=window.DeviceOrientationEvent;
  if(!E)return false;
  if(E.requestPermission&&await E.requestPermission()!=='granted')return false;
  addEventListener('deviceorientation',readTilt);tilt.on=true;return true
 }catch(e){return false}
}
function steerMode(){return mobile?settings.touchSteer||0:0}
async function pickSteering(n,again){
 settings.touchSteer=n;save();updateSettings();
 let works=n!==2||await startTilt();
 // Some pages and tablets allow the sensor but never send a reading.
 if(n===2&&works&&!tilt.seen){await new Promise(done=>setTimeout(done,700));works=tilt.seen>0}
 if(!works&&settings.touchSteer===2){settings.touchSteer=1;save();updateSettings();coinPop('Tilt is not available here. Arrows are on.',true)}
 again?.()
}
// Analog steering from the arrows or the phone's tilt, -1 to 1.
function phoneAxis(){
 const m=steerMode();
 if(m===1)return (held.right||0)-(held.left||0);
 return m===2&&performance.now()-tilt.seen<700?tilt.value:0
}
function phoneRows(again){
 if(!mobile)return;
 action('Touch steering',()=>pickSteering((steerMode()+1)%3,again),steerNames[steerMode()]);
 if(navigator.vibrate)action('Vibration',()=>{settings.haptics=settings.haptics===false;save();buzz(25);again()},settings.haptics===false?'Off':'On')
}
async function phoneStage(){
 if(!mobile)return;
 if(steerMode()===2)startTilt();
 if(!phoneStage.done&&handheld()&&!window.VakeApp){
  phoneStage.done=true;
  try{
   const el=document.documentElement;
   if(!document.fullscreenElement&&el.requestFullscreen)await el.requestFullscreen({navigationUI:'hide'});
   await screen.orientation?.lock?.('landscape')
  }catch(e){}
 }
 try{phoneStage.awake??=await navigator.wakeLock?.request('screen');phoneStage.awake?.addEventListener('release',()=>phoneStage.awake=null,{once:true})}catch(e){}
}
// The first drive on a phone asks how to steer. Settings can change it later.
function askSteering(entry){
 if(!handheld()||settings.touchSteer!==undefined)return false;
 dialog('steer','Before you drive','How do you want to steer?');
 [['Arrows','Two big buttons'],['Tilt','Turn the phone like a wheel'],['Wheel','Drag the wheel or handlebars']].forEach(([name,note])=>
  action(name,async()=>{$('options').inert=true;await pickSteering(steerNames.indexOf(name));$('options').inert=false;donePanel();start(entry)},note,false,'steerPick'));
 info('You can change this any time in the pause menu.');
 return true
}
function phoneEvent(name,val){
 if(name==='metal'||name==='fall')buzz(min(120,24+70*(val||0)));
 else if(name==='bump')buzz(35);
 else if(name==='star'||name==='level')buzz([28,40,28]);
 else if(name==='coin'||name==='job')buzz(16);
 else if(name==='curb')buzz(9)
}
// The Android app calls this for the Back button. False lets the app close.
function phoneBack(){
 if(state==='garage'&&!panel){if(bench.open)closeBench();else if(studio.open)closeStudio();else home();return true}
 if(panel){if($('store')&&!$('store').hidden)closeStore();else backToGame();return true}
 if(state==='drive'){if(race?.vista)stadiumCamera(0);else pause();return true}
 return false
}
