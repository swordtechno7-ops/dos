
"use strict";
// Premium vehicles cost real money. The game never handles a payment: the
// buyer pays through the link below, sends a player code, and gets back a
// signed unlock code that works for that player and that vehicle only.
const storeFront={
 // Paste an https payment link for each vehicle here (bank, PayPal, Stripe...).
 pay:{dualtron:'',lambo:''}
};
let storeItem=null;
function playerCode(){
 if(!settings.player){
  const set='ABCDEFGHJKMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint8Array(8));
  settings.player=[...r].map(v=>set[v%set.length]).join('');save()
 }
 return settings.player
}
function storeNote(text,ok=false){const el=$('storeNote');el.textContent=text;el.classList.toggle('ok',ok)}
function openStore(v){
 storeItem=v;const link=storeFront.pay[v.id]||'',safe=/^https:\/\//.test(link);
 $('storeName').textContent=v.name;$('storePrice').textContent=cashPrice(v)+' (GEL)';
 $('storePay').textContent=safe?'Pay '+cashPrice(v)+' with the Pay button.':'Pay the seller '+cashPrice(v)+'. Online payment is not set up yet, so ask them how.';
 $('storeLink').hidden=!safe;if(safe)$('storeLink').href=link;else $('storeLink').removeAttribute('href');
 $('playerCode').textContent=playerCode();$('unlockCode').value='';storeNote('');
 $('store').hidden=false;$('storeClose').focus({preventScroll:true})
}
function closeStore(){$('store').hidden=true;storeItem=null;$('raceCar').focus({preventScroll:true})}
async function checkUnlock(code,player,id){
 const key=await crypto.subtle.importKey('jwk',storeKeyPublic,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 const raw=atob(code.replace(/\s+/g,'').replace(/-/g,'+').replace(/_/g,'/'));
 return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,Uint8Array.from(raw,c=>c.charCodeAt(0)),new TextEncoder().encode(player+':'+id))
}
async function redeem(){
 const v=storeItem,code=$('unlockCode').value.trim();if(!v)return;
 if(!code){storeNote('Paste your unlock code first.');return}
 if(!globalThis.crypto?.subtle){storeNote('This browser cannot check codes from a local file. Open the game from its web link.');return}
 let good=false;try{good=await checkUnlock(code,playerCode(),v.id)}catch(e){}
 if(storeItem!==v)return;
 if(!good){storeNote('That code does not match this player code and vehicle.');return}
 if(!settings.owned.includes(v.id))settings.owned.push(v.id);
 settings.ride=v.id;save();closeStore();coinPop(v.name+' is yours');engine.event('pass',1);refreshGarage()
}
function setupStore(){
 const box=$('store');
 // Keep typing away from the driving keys.
 box.addEventListener('keydown',e=>{
  e.stopPropagation();
  if(e.key==='Escape'){e.preventDefault();closeStore()}
  if(e.key==='Tab'){
   const all=[...box.querySelectorAll('button,input,a')].filter(n=>!n.hidden),i=all.indexOf(document.activeElement);
   e.preventDefault();all[(i+(e.shiftKey?-1:1)+all.length)%all.length].focus()
  }
 });
 box.querySelector('form').onsubmit=e=>{e.preventDefault();redeem()};
 $('storeClose').onclick=closeStore;
 $('copyCode').onclick=async()=>{try{await navigator.clipboard.writeText(playerCode());storeNote('Player code copied.',true)}catch(e){storeNote('Select the code and copy it by hand.')}}
}
