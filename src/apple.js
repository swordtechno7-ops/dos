
"use strict";
// iPhone app only. Replaces store.js: the two premium vehicles are bought with
// Apple's in-app purchase, and the native side handles payment, haptics, tilt
// and a second copy of the saved progress.
const appleSend=message=>{try{webkit.messageHandlers.vake.postMessage(message)}catch(e){}};
const appleShop={prices:{},item:null,busy:false};
const premiumRides=()=>rides.filter(v=>v.cash);
const applePrice=v=>appleShop.prices[v.id]||'App Store';
{
 // iOS may clear web storage when space runs low, so the app keeps a copy.
 const kept=window.VakeSaved||{};
 try{for(const k in kept)if(localStorage.getItem(k)===null)localStorage.setItem(k,kept[k])}catch(e){}
 const put=Storage.prototype.setItem,drop=Storage.prototype.removeItem;
 Storage.prototype.setItem=function(k,v){put.call(this,k,v);appleSend({do:'keep',key:String(k),value:String(v)})};
 Storage.prototype.removeItem=function(k){drop.call(this,k);appleSend({do:'keep',key:String(k),value:''})};
 try{Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{appleSend({do:'buzz',ms:[].concat(p)});return true}})}catch(e){}
 // Files made by the page go to the share sheet.
 const link=URL.createObjectURL,press=HTMLAnchorElement.prototype.click;let made=null;
 URL.createObjectURL=b=>{made=b;return link.call(URL,b)};
 HTMLAnchorElement.prototype.click=function(){
  if(this.download&&made)made.text().then(text=>appleSend({do:'share',name:this.download,text}));else press.call(this)
 }
}
window.VakeNative={tilt:on=>appleSend({do:'tilt',on})};
function storeNote(text){$('storeNote').textContent=text}
function storeBusy(on){appleShop.busy=on;for(const id of ['storeBuy','storeRestore'])$(id).disabled=on}
function openStore(v){
 appleShop.item=v;$('storeName').textContent=v.name;$('storePrice').textContent=appleShop.prices[v.id]||'';
 storeBusy(false);storeNote(appleShop.prices[v.id]?'':'Loading the price from the App Store.');
 if(!appleShop.prices[v.id]){$('storeBuy').disabled=true;appleSend({do:'prices'})}
 $('store').hidden=false;$('storeClose').focus({preventScroll:true})
}
function closeStore(){$('store').hidden=true;appleShop.item=null;$('raceCar').focus({preventScroll:true})}
// Every message from the native side arrives here.
function appleMessage(m){
 if(m.type==='tilt'){tiltFrom(m.right);return}
 if(m.type==='prices'){
  Object.assign(appleShop.prices,m.prices);refreshGarage();
  const v=appleShop.item;if(!v)return;
  $('storePrice').textContent=appleShop.prices[v.id]||'';$('storeBuy').disabled=!appleShop.prices[v.id];
  storeNote(appleShop.prices[v.id]?'':'The App Store cannot be reached. Try again later.');return
 }
 if(m.type==='owned'){
  // The App Store decides. A refund takes the vehicle back.
  const before=settings.owned;settings.owned=before.filter(id=>!rideById(id).cash).concat(m.ids);
  if(!ownsRide(rideById(settings.ride)))settings.ride='g2';
  if(before.join()!==settings.owned.join())save();
  if(state==='garage')refreshGarage();else if(state==='home')updateSettings();return
 }
 if(m.type!=='result')return;
 storeBusy(false);const v=premiumRides().find(r=>r.id===m.id);
 if(m.status==='bought'&&v){
  settings.ride=v.id;save();if(!$('store').hidden)closeStore();
  coinPop(v.name+' is yours');engine.event('pass',1);refreshGarage()
 }else storeNote({cancelled:'',pending:'The purchase is waiting for approval.',restored:'Your purchases are restored.',nothing:'No earlier purchases were found.'}[m.status]??'The purchase did not go through. You were not charged.')
}
function setupStore(){
 const css=document.createElement('style');css.textContent='#full{display:none!important}#store button:disabled{opacity:.5}';document.head.append(css);
 const form=document.querySelector('#store form'),make=(tag,id,text,cls)=>{const e=document.createElement(tag);if(id)e.id=id;e.textContent=text;if(cls)e.className=cls;if(tag==='button')e.type='button';return e};
 const row=make('div','','','row'),note=make('p','storeNote','');note.setAttribute('role','status');
 row.append(make('button','storeClose','Close'),make('button','storeRestore','Restore purchases'),make('button','storeBuy','Buy','go'));
 form.replaceChildren(form.firstElementChild,make('p','','A one-time purchase through the App Store. It stays yours on every device with your Apple Account. Game coins cannot buy it.'),note,row);
 form.onsubmit=e=>e.preventDefault();$('store').addEventListener('keydown',e=>e.stopPropagation());
 $('storeClose').onclick=closeStore;
 $('storeBuy').onclick=()=>{if(!appleShop.item||appleShop.busy)return;storeBusy(true);storeNote('');appleSend({do:'buy',id:appleShop.item.id})};
 $('storeRestore').onclick=()=>{storeBusy(true);storeNote('');appleSend({do:'restore'})};
 appleSend({do:'ready'})
}
