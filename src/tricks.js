
"use strict";
// Wheelie styles. The rider can stand, hang low behind the deck, hook a foot
// round the stem, wave a hand or let go of the bars. On Auto the rider strings
// them together. A style picked with the Trick button pays its bonus.
const tricks=[['auto','Auto',1],['stand','Stand up',1],['sit','Sit low',1.25],['foot','Foot up',1.3],['one','One hand',1.5],['none','No hands',1.8]];
const trickName={stand:'Wheelie',sit:'Sit low',foot:'Foot up',one:'One hand',none:'No hands'};
const trickChain=['foot','none','sit','one'];
const trickBonus=r=>settings.trick>0?tricks.find(t=>t[0]===r.trick)?.[2]??1:1;
function trickPose(){return {air:0,sit:0,foot:0,one:0,none:0,kick:0,loop:0,clock:0,angle:0,sway:0}}
// What the rider is doing now. Both hands go back to the bars to save it.
function trickWanted(r){
 const c=r.you,level=c.wheelie/WHEELIE_MAX,holding=r.trick==='one'||r.trick==='none';
 if(r.airTime<.5||level<.2&&!r.onBar)return 'stand';
 const pick=tricks[settings.trick]?.[0]??'auto';
 const want=pick==='auto'?trickChain[(r.wheelies+floor((r.airTime-.5)/2.3))%4]:pick;
 const slack=holding?.05:0,calm=r.onBar||level>.31-slack&&level<.72+slack&&abs(r.steer)<.4+2*slack&&c.brake<.1;
 return (want==='one'||want==='none')&&!calm?'foot':want
}
function trickStep(r,dt){
 const c=r.you,q=c.pose,down=c.fall>.45,up=c.wheelie>.01&&!c.fall,want=up?trickWanted(r):'';
 if(want!==r.trick){if(want&&r.trick)r.event('move',want==='none'?1:.6);r.trick=want}
 q.clock+=dt;r.liftFor=up?(r.liftFor||0)+dt:0;r.landFor=max(0,(r.landFor||0)-dt);
 const go=(k,on,rate)=>{q[k]=approach(q[k],Number(on),rate,dt);if(q[k]<.001)q[k]=0};
 go('air',up?smooth(.0,.34,c.wheelie):0,up?11:8);
 go('sit',want==='sit'||down&&c.loop,5.5);go('foot',['foot','one','none'].includes(want),6.5);
 go('one',want==='one',9);go('none',want==='none'||down,down?14:9);go('loop',down&&c.loop,9);
 // One leg swings back to throw the weight behind the axle, and again to land.
 go('kick',up&&r.liftFor<.62||r.landFor>0,r.landFor>0||up&&r.liftFor<.62?13:7);
 q.sway=q.air*(.016*sin(q.clock*1.9)+.009*sin(q.clock*4.3+1));
 // Standing up needs less angle than hanging low; the wheelie bar sets its own.
 const share=mix(mix(.52,.63,q.sit),1,smooth(.95,1.17,c.wheelie));
 q.angle=c.wheelie*share;
 // The front wheel coasts in the air and is spun up again on the road.
 c.frontV=up?approach(c.frontV??0,0,.35,dt):approach(c.frontV??c.v,c.v,26,dt)
}
function trickChoice(){
 settings.trick=((settings.trick|0)+1)%tricks.length;save();trickLabel();buzz(10);engine.click?.()
}
function trickLabel(){
 const t=tricks[settings.trick]||tricks[0];$('trickStatus').textContent=t[1];
 $('trickButton').setAttribute('aria-label','Wheelie style: '+t[1]);$('trickButton').setAttribute('aria-pressed',String(settings.trick>0))
}
