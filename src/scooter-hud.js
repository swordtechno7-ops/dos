
"use strict";
// Riding controls: handlebars, a segment display, levers and a wheelie gauge.
// They replace the steering wheel, rev counter and pedals while on a scooter.
const segmentMap=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const segmentShape={a:'4,0 26,0 21,5 9,5',b:'27,1 27,24 24.500,26 22,23 22,6',c:'27,51 27,28 24.500,26 22,29 22,46',d:'4,52 26,52 21,47 9,47',e:'3,51 3,28 5.500,26 8,29 8,46',f:'3,1 3,24 5.500,26 8,23 8,6',g:'6.500,26 9,23.500 21,23.500 23.500,26 21,28.500 9,28.500'};
function setupScooterHud(){
 let digits='';
 for(let i=0;i<2;i++){
  digits+='<g transform="translate('+(56+i*63)+' 66) scale(1.8) skewX(-4)">';
  for(const k in segmentShape)digits+='<polygon data-d="'+i+k+'" points="'+segmentShape[k]+'"/>';
  digits+='</g>'
 }
 let power='';
 for(let i=0;i<12;i++)power+='<path data-p="'+i+'" d="M'+(47+i*11.700)+' 181h8.500l-2 11h-8.500z"/>';
 let cells='';
 for(let i=0;i<5;i++)cells+='<rect data-c="'+i+'" x="'+(47.500+i*7.500)+'" y="31.500" width="5.500" height="11" rx="1"/>';
 $('lcd').innerHTML='<rect x="24" y="6" width="184" height="220" rx="26" fill="#0a0e12" stroke="#5a656f" stroke-width="2"/><rect x="31" y="13" width="170" height="206" rx="20" fill="#05090c" stroke="var(--ride)" stroke-opacity=".55"/>'+
  '<path d="M44 28h42v18H44zM88 33h3v8h-3z" fill="none" stroke="#dfe8ee" stroke-width="1.600"/><g id="lcdCells">'+cells+'</g><text id="lcdCharge" x="97" y="43">100%</text><text id="lcdMode" x="187" y="43" text-anchor="end">D</text>'+
  '<g id="lcdDigits">'+digits+'</g><text x="116" y="173" text-anchor="middle" class="unit">KM/H</text><g id="lcdPower">'+power+'</g>'+
  '<text id="lcdRange" x="46" y="209">45 KM LEFT</text><text id="lcdTrip" x="187" y="209" text-anchor="end">0.0 KM</text>';
 const pivot=[34,100],reach=78,at=a=>(pivot[0]+cos(a)*reach).toFixed(1)+' '+(pivot[1]-sin(a)*reach).toFixed(1);
 let zones='';
 for(const [a,b,color] of [[0,.22,'#56626d'],[.22,.38,'#e0a02a'],[.38,.72,'#3bdc86'],[.72,.84,'#e0a02a'],[.84,1,'#f0413a']])
  zones+='<path d="M'+at(a*WHEELIE_MAX)+' A'+reach+' '+reach+' 0 0 0 '+at(b*WHEELIE_MAX)+'" stroke="'+color+'" stroke-width="8" fill="none"/>';
 $('trickGauge').innerHTML=zones+'<path d="M12 109h110" stroke="#ffffff70" stroke-width="2"/><g id="trickBike" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="34" cy="100" r="7"/><circle cx="84" cy="100" r="7"/><path d="M34 94h36l8-4L70 50M62 50h14"/><path d="M92 100h16" stroke="var(--ride)" stroke-width="3"/></g>';
}
function scooterHudFor(){
 const s=riding(),grip=$('steering');
 wheelInput.bars=!!s;wheelInput.lastAngle=null;wheelInput.paint(wheelInput.shown);
 grip.setAttribute('aria-label',s?'Handlebars':'Steering wheel');
 $('wheelGuide').textContent=s?'Slide left or right on the handlebars. Release to straighten.':'Turn the lower-left wheel or drag across its center. Release to straighten.';
 $('gas').querySelector('b').textContent=s?'Throttle':'Gas';$('gas').setAttribute('aria-label',s?'Throttle':'Gas');
 $('dashboard').setAttribute('aria-label',s?'Speed and battery':'Speed and engine');
 if(s)body.style.setProperty('--ride','#'+s.accent.toString(16).padStart(6,'0'))
}
function updateScooterHud(r){
 const c=r.you,s=r.scooter,last=updateScooterHud.last||(updateScooterHud.last={}),set=(k,v,f)=>{if(last[k]!==v){last[k]=v;f(v)}};
 const all=q=>last['#'+q]||(last['#'+q]=[...$('lcd').querySelectorAll('['+q+']')]);
 set('speed',min(99,Math.round(c.v*3.6)),v=>{
  const t=[v>9?floor(v/10):-1,v%10];
  for(const e of all('data-d'))e.classList.toggle('on',(segmentMap[t[+e.dataset.d[0]]]||'').includes(e.dataset.d[1]))
 });
 set('charge',Math.ceil(r.battery),v=>{
  $('lcdCharge').textContent=v+'%';$('lcdRange').textContent=Math.round(s.range*v/100)+' KM LEFT';
  for(const e of all('data-c'))e.classList.toggle('on',+e.dataset.c<v/20);$('lcdCells').classList.toggle('low',v<=20)
 });
 set('power',Math.round(12*(c.brake>.05?c.brake:r.throttle)),v=>{for(const e of all('data-p'))e.classList.toggle('on',+e.dataset.p<v)});
 set('regen',c.brake>.05,v=>$('lcdPower').classList.toggle('regen',v));
 set('mode',r.rev?'R':c.fall?'!':c.wheelie>.05?'WHEELIE':c.brake>.05?'BRAKE':'D',v=>$('lcdMode').textContent=v);
 set('trip',(r.travelled/1000).toFixed(1),v=>$('lcdTrip').textContent=v+' KM')
}
