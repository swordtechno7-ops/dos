
// Vake Park and Musicians Square, June 2025 views.
const parkShots=[
 [-710.45,203.6,-.547,.124,.878,'Rooftop screen'],
 [-710.45,203.6,.511,.119,.907,'Musicians Fountain'],
 [-710.45,203.6,1.504,.055,1.097,'Towards Axis Towers'],
 [-710.45,203.6,2.46,.035,.89,'Park terrace'],
 [-710.45,203.6,2.804,.041,.891,'The hillside'],
 [-721.4,201.2,3.618,.054,1.035,'Entrance arches'],
 [-747.15,201.14,2.54,.063,1.057,'West gate']
];
function inParkShot(r){return !!(r.city&&r.vista&&r.landmark===0&&r.vista<=parkShots.length)}
function parkEye(r){
 const [x,z,dir,tilt,lens]=parkShots[r.vista-1],y=vakeY(x,z)+2.64;
 const angle=dir+(r.parkYaw||0),pitch=tilt+(r.parkPitch||0),a=cos(angle),b=sin(angle);
 const f=min(W*.881,H*lens),rise=Math.tan(pitch);
 Object.assign(eye,{position:[x,y,z],angle,a,b,f,px:W/2,mid:H*.5+f*rise,pitch:0,arm:32,lean:0,inside:false,vista:-pitch,focus:[x+b*30,y+30*rise,z+a*30]})
}
function streetDisplay(c,t){
 const w=512,h=192;
 // Power-of-two texture rows are required by the software sampler.
 c.save();c.scale(1,256/h);
 c.fillStyle='#101117';c.fillRect(0,0,w,h);
 const x=160+sin(t*.47)*12,y=93+sin(t*1.28)*7;
 for(let s=0;s<2;s++){
  c.strokeStyle=s?'#e6393d':'#478277';c.lineWidth=2.21;c.globalAlpha=.82;
  for(let i=12;i<508;i+=5){
   const v=sin(i*.026+1.8*t+s*.85)*21+sin(i*.14-t*2)*7,base=79+54*s+cos(i*.03)*13;

   c.globalAlpha=.7+.24*cos(t+i*.04);
   c.beginPath();c.moveTo(i,base+v-25);c.lineTo(i+sin(t)*2,base+v+19*sin(i*4.28+t));c.stroke()
  }
 }
 c.globalAlpha=1;c.lineWidth=1;
 const flare=c.createRadialGradient(x,y,4,x,y,93);
 flare.addColorStop(0,'#dcffff');flare.addColorStop(.19,'#74daff');flare.addColorStop(.48,'#285fe0a6');flare.addColorStop(1,'#00217d00');
 c.fillStyle=flare;c.fillRect(0,0,w,h);
 c.save();c.translate(x,y);c.rotate(.32+.24*sin(t));
 for(let i=0;i<12;i++){
  c.beginPath();c.ellipse(0,0,35+i*1.7,50+cos(i*.37+t)*16,i*.15+t*.53,0,2*PI);
  c.strokeStyle=i%3?'#9bcfff67':'#f4f5faaa';c.stroke()
 }
 c.restore();c.fillStyle='#ffffff';c.font='900 23px sans-serif';c.textAlign='center';c.fillText('FIND US',299,103);
 c.fillStyle='#03061445';for(let j=1;j<h;j+=3)c.fillRect(0,j,w,1);
 c.restore()
}
function updatePlaza(stage,r){
 const [x,,z]=eye.position;
 if(hypot(x+705,z-232)>295)return;
 const t=(r.clock||0)+(r.parkTime||0),tick=floor((stage?12:4)*t);
 if(stage?.materials.avJet)stage.materials.avJet.map.offset.y=-t*1.26%1;
 if(!stage&&tex.avJet)tex.avJet.phase=(t*1.26)%1;
 if(!tex.avLED||tex.avLED.tick===tick)return;
 if((x+744)*eye.b+(z-241)*eye.a>15)return;
 tex.avLED.tick=tick;
 streetDisplay(tex.avLED.canvas.getContext('2d'),t);
 if(stage)stage.materials.avLED.map.needsUpdate=true;
 else{tex.avLED.dirty=true;tex.avLED.levels=null}
}
function squarePaint(){
 bake('avLED',512,256,c=>streetDisplay(c,0));
 const rand=(()=>{let m=322811;return ()=>{m=(Math.imul(m,1664525)+1013904223)>>>0;return m/4294967296}})();
 bake('avJet',128,256,(c,w,h)=>{
  for(let i=0;i<1700;i++){
   const a=rand()-.5,x=64+2*a*abs(a)*115;
   c.fillStyle='rgba(246,251,255,'+(.18+rand()*.82)+')';
   c.fillRect(x,rand()*h,1.1+rand()*3.6,1+rand()*(abs(a)<.16?15:5))
  }
 },true,true);
 bake('avBasin',512,128,(c,w,h)=>{
  c.fillStyle='#d2c6b9';c.fillRect(0,0,w,h);
  for(let i=0;i<4500;i++){
   let k=rand()*w,y=rand()*h;
   c.strokeStyle=i%2?'#81705c15':'#fffffa37';c.lineWidth=rand()*2.8;c.beginPath();c.moveTo(k,y);
   for(let n=0;n<6;n++)c.lineTo(k+=rand()*8,y+=rand()*9-3);
   c.stroke()
  }
  c.fillStyle='#897e73';c.fillRect(0,0,1.6,h);c.fillRect(256,0,1.6,h)
 },false,true);
 bake('avSquare',512,512,(c,w,h)=>{
  c.fillStyle='#8b857c';c.fillRect(0,0,w,h);
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
   let n=211+rand()*18-(i%2===j%2?25:0);
   c.fillStyle='rgb('+n+','+(n-7)+','+(n-16)+')';c.fillRect(i*64,j*64,63,63);
   c.fillStyle='#645e58';c.fillRect(i*64,j*64,13,13)
  }
  for(let i=0;i<20000;i++){c.fillStyle=i%2?'#64584627':'#faf5ec45';c.fillRect(rand()*w,rand()*h,2,2)}
 },false,true);
 for(const [name,color] of Object.entries({Bronze:'#795637',SlateBlue:'#205599',Snow:'#f7f6ef',Shell:'#dfc49e',Cobalt:'#2253ac',Lake:'#68abb6',Rust:'#a66549',Mint:'#54c0bb',WarmGray:'#a69f96',Grille:'#383839',Mulch:'#7a473b'}))
  bake('av'+name,8,8,c=>{c.fillStyle=color;c.fillRect(0,0,8,8)});
 parkDetails(rand)
}

// Wall panels face out from the mapped street frontage. The small reveals
// keep glazing, marble sills and balcony rails at different depths.
function parkDetails(rand){
 bake('avBusWrap',512,256,(c,w,h)=>{
  c.fillStyle='#b3181d';c.fillRect(0,0,w,h);
  c.fillStyle='#d0342a';c.fillRect(6,6,w-12,h-19);
  c.save();c.translate(158,121);c.rotate(-.36);
  c.fillStyle='#f7e7cd';c.beginPath();c.ellipse(0,0,86,51,0,0,2*PI);c.fill();
  c.fillStyle='#b22319';c.beginPath();c.ellipse(0,0,82,46,0,0,2*PI);c.fill();
  c.fillStyle='#fad9a8';
  for(let i=0;i<3;i++){c.fillRect(-63+38*i,-20,26,41)}
  c.restore();
  for(let j=0;j<3;j++){
   c.save();c.translate(292+j*50,165-23*j);c.rotate(-.13-.27*j);
   c.fillStyle='#632718';c.fillRect(-51,-24,124,62);c.fillStyle='#dd8f46';c.fillRect(-51,-24,122,27);
   for(let i=0;i<4;i++){c.fillStyle='#743823';c.fillRect(-51+i*32,-22,4,22)}
   c.restore()
  }
  c.fillStyle='#ffffff66';c.fillRect(233,35,144,8);c.fillRect(266,52,88,6);
  c.fillStyle='#3c11134d';for(let x=0;x<w;x+=3)c.fillRect(x,0,1,h)
 });

 bake('avLeafBall',512,512,(c,w,h)=>{
  const x=w/2;
  for(let i=0;i<23000;i++){
   const a=rand()*PI*2,d=Math.sqrt(rand()),u=cos(a)*d,v=sin(a)*d;
   const light=clamp(.38-v*.51+u*.23+.18*(1-d)+rand()*.46+sin(u*11+sin(v*6))*cos(v*12)*.135-.26,0,1);
   const k=rand();
   c.fillStyle='rgb('+floor(34+133*light+23*k)+','+floor(47+121*light+11*k)+','+floor(25+43*light+11*k)+')';
   c.beginPath();c.ellipse(x+u*234,254+v*229,3+rand()*9,3+rand()*3,rand()*5,0,PI*2);c.fill()
  }
 },true);
 bake('avPlaster',512,512,(c,w,h)=>{
  c.fillStyle='#dec6a1';c.fillRect(0,0,w,h);c.fillStyle='#c5af90';
  for(let j=0;j<16;j++){c.fillRect(0,j*32,w,1);for(let i=0;i<8;i++)c.fillRect(i*64+(j%2)*32,j*32,1,32)}
  for(let i=0;i<49000;i++){c.fillStyle=i%2?'#957a561e':'#ffffff24';c.fillRect(w*rand(),h*rand(),2,2)}
 },false,true);
 bake('avSash',1024,512,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#2b3b47');grad.addColorStop(.57,'#627583');grad.addColorStop(1,'#4a5354');c.fillStyle=grad;c.fillRect(0,0,w,h);
  for(let i=0;i<4;i++){
   const x=i*256;c.fillStyle=['#2f3839','#cfcbc2','#c7b6a1','#49504b'][i];
   for(let k=0;k<2;k++){
    const u=x+9+121*k;
    c.globalAlpha=.61;c.fillRect(u,9,114,[88,269,413,80][i]);
    for(let j=0;j<119;j+=6){
     c.globalAlpha=.03+rand()*.23;c.fillStyle=['#e6e4cf','#282521'][floor(rand()*2)];
     c.fillRect(u+j,12,6,i===1?289:i===2?463:k===1?84:36)
    }
    c.globalAlpha=1
   }
   c.fillStyle='#b2b4ad';c.fillRect(x,0,9,512);c.fillRect(x+246,0,10,512);
   c.fillStyle='#e2e1d7';c.fillRect(x+121,0,10,512);c.fillRect(x,0,256,13);c.fillRect(x,495,256,17);c.fillRect(x,107,256,9);
   c.fillStyle='#302c285e';c.fillRect(x+6,8,240,32);c.fillRect(x+7,14,13,474)
  }
 },false,true);
 bake('avCondenser',128,96,(c,w,h)=>{
  c.fillStyle='#c1bbaa';c.fillRect(0,0,w,h);c.fillStyle='#42474a';c.beginPath();c.arc(51,48,39,0,7);c.fill();c.fillStyle='#999c99';
  for(let i=0;i<20;i++)c.fillRect(9,8+i*4,82,1.4);c.fillStyle='#526e84';c.fillRect(99,9,20,8)
 });
 bake('avCrown',512,128,(c,w,h)=>{
  c.fillStyle='#fefefd';c.font='900 94px sans-serif';c.textAlign='center';
  for(let i=-2;i<=3;i++){
   c.save();c.translate(256+(i-.5)*77,90+5*(i-.5)**2);c.rotate((i-.5)*.116);c.fillText('WISSOL'[i+2],0,0);c.restore()
  }
 },true);
 bake('avTrafficSigns',1024,256,(c,w,h)=>{
  for(let n=0;n<4;n++){
   c.save();c.translate(128+n*256,128);
   const circle=(r,col)=>{c.fillStyle=col;c.beginPath();c.arc(0,0,r,0,7);c.fill()};
   if(n<3){
    circle(124,'white');circle(117,n===2?'#1964bb':'#d72c25');if(n!==2)circle(97,n?'#1c5dbb':'#fff');
    if(n===0){c.font='bold 123px sans-serif';c.fillStyle='#1c2024';c.textAlign='center';c.fillText('40',0,44)}
    if(n===1){c.rotate(.7854);c.fillStyle='#d82f29';c.fillRect(-111,-9,222,18);c.fillRect(-9,-111,18,222)}
    if(n===2){c.rotate(.8);c.fillStyle='#fff';c.fillRect(-98,-16,143,32);c.beginPath();c.moveTo(28,-59);c.lineTo(101,0);c.lineTo(28,59);c.fill()}
   }else{
    c.fillStyle='white';c.fillRect(-120,-127,240,254);c.fillStyle='#1d66ae';c.fillRect(-114,-121,228,242);c.fillStyle='white';c.fillRect(-99,-102,198,149);
    c.fillStyle='#24282b';c.fillRect(-83,-65,166,75);c.fillRect(-61,6,20,14);c.fillRect(42,6,20,14);c.fillStyle='white';for(let i=0;i<5;i++)c.fillRect(i*31-77,-57,26,35)
   }
   c.restore()
  }
 },true);
}
function parkWindow(b,o,u,y,w,h,k,deck,lite,d=0){
 const {at,box,face}=o,v=(k%4)*.25;
 face('avGrille',u-w*.5-.09,u+w*.5+.09,y-.09,y+h+.08,d-.018);
 b.quad('avSash',at(u-w/2,y,d-.03),at(u+w/2,y,d-.03),at(u+w/2,y+h,d-.03),at(u-w/2,y+h,d-.03),v+.004,.002,v+.246,.996);
 if(!lite||deck)box('avCream',u,y-.115,d-.125,w+.3,.117,.29,.91);
 if(deck){
  box('avStone',u,y-.22,d-.49,w+.54,.19,1.04);
  box('avSteel',u,y+.89,d-.99,w+.52,.065,.066,.69);
  for(const s of [-1,1]){
   box('avSteel',u+s*(w/2+.23),y-.04,d-.99,.046,.98,.051);
   box('avSteel',u+s*(w/2+.23),y+.89,d-.55,.05,.06,.94)
  }
  if(!lite)for(let i=1;i<11;i++)face('avGrille',u+(i-5.5)*(w+.47)/11-.012,u+(i-5.5)*(w+.47)/11+.012,y-.046,y+.89,d-.991)
 }
 if(k%7===2&&!lite){
  box('avWarmGray',u+w*.49+.31,y+.32,d-.25,.76,.55,.44);
  face('avCondenser',u+w*.49-.06,u+w*.49+.67,y+.34,y+.85,d-.481)
 }
}
function screenHouse(b,lite){
 const id=35282955,P=planLoop(id),o=facadeLine(b,P[2],P[3],.082),{at,box,face,w}=o;
 const base=at(0,0)[1],top=16.94;
 planShell(b,id,base,-1.7,top,'avPlaster',2.4);
 wallStrips(b,P,base+4.08,.28,'avStone',.24);
 wallStrips(b,P,base+16.68,.32,'avCream',.26);
 for(const [i,j] of [[1,2],[3,4]]){
  const t=facadeLine(b,P[i],P[j],.054),dy=base-t.at(0,0)[1],n=Math.round(t.w/3.81);
  t.face('avWarmGray',-t.w/2,t.w/2,dy-.21,dy+4.03,-.018,t.w/9);
  for(let k=0;k<n;k++){
   const u=t.w*((k+.5)/n-.5);
   t.face('avGlass2',u-1.51,u+1.51,dy+.26,dy+3.18,-.052,.21,.53);
   for(let f=0;f<3;f++){
    const deck=k%4===1;
    parkWindow(b,t,u,dy+4.99+3.87*f,1.56,deck?2.64:2.24,k+f*3,deck,lite)
   }
  }
 }
 box('avShell',0,3.8,-.46,24.13,15.51,1.07);
 box('avWarmGray',0,-1.2,-.61,w,5.36,1.42);
 for(let j=-5;j<=5;j++){
  const u=j*3.32;
  face('avGlass2',u-1.42,u+1.42,.3,3.54,-1.35,.21,.5,.81);
  box('avStone',u-1.63,.08,-1.34,.4,3.98,.43);
  if(abs(j)<=2)box('avRust',u,4.45,-1.043,3.02,10.65,.15,.91);
  const d=abs(j)<=3?-1.16:-.12;
  for(let f=0;f<3;f++){
   const y=4.82+3.65*f;
   parkWindow(b,o,u,y,1.48,2.52,j+11+4*f,(f===1&&j%2===0)||j===-4,lite,d);
   if(!lite){
    for(const s of [-1,1])box('avCream',u+s*.86,y-.22,d-.052,.136,2.9,.15);
    box('avCream',u,y+2.55,d-.081,2,.18,.25)
   }
  }
  if(abs(j)<=3)parkWindow(b,o,u,16.23,.91,1.18,j+5,false,lite,-1.04)
 }
 for(let j=-3;j<=3;j++)box('avShell',j*3.32+1.66,4.26,-1.11,.36,11.22,.24);
 for(const [y,h,d,w] of [[4.15,.26,-1.23,24.2],[15.33,.23,-1.2,23.84],[18.8,.2,-1.25,24.5],[19.09,.24,-1.31,25.07],[19.35,.15,-1.39,25.3]])
  box('avCream',0,y,d,w,h,1.01);
 if(!lite)for(let i=-22;i<=22;i++)box('avStone',i*.548,18.59,-1.44,.19,.48,.36);
 const u0=-.87;
 box('avInk',u0,19.49,1.03,15.06,5.97,.33);
 face('avLED',u0-7.408,u0+7.408,19.58,25.36,.844);
 for(let i=-7;i<=7;i+=2){
  avBeam(b,'avInk',at(i,16.91,4.79),at(i,25.31,1.19),.085);
  avBeam(b,'avGrille',at(i,16.76,1.22),at(i,25.39,1.22),.071);
  if(lite)continue;
  for(let j=0;j<4;j++){
   avBeam(b,'avInk',at(i,17+j*2,4.65-j*.82),at(i,18.01+j*2,1.15),.04);
   avBeam(b,'avInk',at(i,18.01+j*2,1.15),at(i,19+j*2,3.85-j*.82),.04)
  }
 }
}
function whiteArches(b,lite){
 const id=92113925,P=planLoop(id),o=facadeLine(b,P[6],P[1],.36),{at,box,face,w}=o;
 const base=at(0,0)[1];
 planShell(b,id,base,-1.36,18.89,'avSnow',1);
 wallStrips(b,P,base+18.53,.29,'avStone',.57);wallStrips(b,P,base+18.85,.16,'avSteel',.66);
 box('avSnow',0,4.06,-.01,w,14.46,.77);
 box('avWarmGray',0,-.89,-.02,w,5,.84);
 box('avStone',0,4.02,-.47,w,.26,.53);
 for(let i=0;i<20;i++){
  const u=(i-9.5)*w/20,arch=i%5===4||i%5===0?i>0&&i<19:false;
  face('avGlass2',u-1.71,u+1.71,.13,3.26,-.452,.33,.54);
  if(!arch){
   for(let f=0;f<4;f++)parkWindow(b,o,u,4.82+3.34*f,1.61,i%5===2?2.6:2.08,i+f*3,i%5===2&&f>0,lite,-.422)
  }else{
   const R=1.65,H=15.54,d=-.47;
   face('avGrille',u-R,u+R,4.39,H,d,1,1,.78);
   for(let f=0;f<4;f++){
    const y=4.48+f*3.25;
    face('avWarmGray',u-1.5,u+1.5,y,y+2.93,d-.025,1,1,.59);
    parkWindow(b,o,u,y+.14,1.73,2.36,i+f,false,lite,d-.057);
    box('avCream',u,y,d-.38,3.57,.21,1.05);
    box('avStone',u,y+.77,d-.84,3.35,.13,.16);
    if(!lite)for(let k=-6;k<=6;k++)box('avCream',u+k*.256,y+.19,d-.85,.081,.62,.1)
   }
   for(const s of [-1,1])box('avSnow',u+s*1.81,4.05,-.78,.41,H-4.05,1.05);
   for(let j=0;j<18;j++){
    const p=(k,r,z)=>at(u+r*cos(k*PI/18),H+r*sin(k*PI/18),z);
    for(const [r,R,z,m] of [[0,1.66,d,'avGrille'],[1.65,2.07,-1.21,'avSnow'],[1.69,1.81,-1.29,'avCream']])
     b.quad(m,p(j,r,z),p(j+1,r,z),p(j+1,R,z),p(j,R,z));
    b.quad('avStone',p(j,1.65,d),p(j+1,1.65,d),p(j+1,1.65,-1.21),p(j,1.65,-1.21))
   }
  }
 }
 for(const s of [-1,1]){
  const t=s>0?facadeLine(b,P[1],P[0],.08):facadeLine(b,P[7],P[6],.08);
  for(let i=-1;i<=1;i++)for(let f=0;f<4;f++)parkWindow(b,t,i*t.w*.31,4.74+f*3.3,1.58,2.21,i+f+2,i===0&&s===1,lite)
 }
 box('avWarmGray',12,18.72,9,11.91,2.98,7.2);box('avPine',12,21.5,9,12.31,.34,7.66);
 for(const i of [-16,-14,0,4,13,25])box('avSteel',i,18.79,2.9,.19,1.1,.18)
}

// Small turned surfaces for the carved basin, fountain posts and figures.
function parkLathe(b,o,mat,u,d,profile,N,rep=1,tone=1){
 for(let row=1;row<profile.length;row++){
  const p=(j,i)=>o.at(u+cos(j*2*PI/N)*profile[i][0],profile[i][1],d+sin(j*2*PI/N)*profile[i][0]*(profile[i][2]||1));
  for(let j=0;j<N;j++)b.quad(mat,p(j,row-1),p(j+1,row-1),p(j+1,row),p(j,row),j*rep/N,0,(j+1)*rep/N,1,tone)
 }
}
function musician(b,O,u,d,H,i,lite){
 const t=i*2.32+.48,skin='avBronze',s=sin(t),c=cos(t),at=(x,y,z=0)=>O.at(u+x*c+z*s,H+y,d+z*c-x*s);
 const leg=(a,B,r=.055)=>avBeam(b,skin,at(...a),at(...B),r);
 const torso=(x,y,z,w,h,f=1)=>{
  const local={at:(X,Y,Z)=>at(x+X,y+Y,z+Z)};
  parkLathe(b,local,skin,0,0,[[0,-h],[w*.85,-h*.64,f],[w,h*.27,f],[w*.67,h*.84,f],[0,h]],lite?5:8)
 };
 parkLathe(b,O,'avWarmGray',u,d,[[.145,.84],[.105,H-.165],[.38,H-.113],[.385,H-.011],[0,H]],lite?6:12);
 const lean=.145*cos(i),sway=.09*sin(i*2),one=i%2?1:-1,raised=i===6||i===1;
 for(const side of [-1,1]){
  const k=side===one,a=side*(k?.196:.122),z=k?.216:-.11,h=k&&i%3===2?.24:.044;
  leg([a,h,z-.083],[a,h,z+.156],.064);leg([a,h,z],[a+sway,.495+h,z+.039],.061);
  leg([a+sway,.495+h,z+.039],[lean+side*.091,.886,.01],.086)
 }
 const person={at:(x,y,z)=>at(x+lean+(y-.8)*sway,y,z)};
 parkLathe(b,person,skin,0,0,[[i%3?.186:.278,.731,.69],[.151,1.026,.81],[.236,1.32,.64],[.125,1.409,.78],[.063,1.464],[.063,1.538]],lite?5:10);
 const x=lean+sway;
 torso(x,1.616,.05,.117,.168,1.1);
 if(!lite){torso(x-.02,1.687,.012,.13,.118);leg([x,1.613,.142],[x,1.58,.205],.028)}
 // Alternating trumpet, violin, string and flute poses.
 const kind=i%4,hand=raised?[x+.37,2.045,.15]:kind===0?[x+.49,1.54,.35]:kind===1?[x+.35,1.55,.33]:kind===2?[x+.385,1.426,.32]:[x+.31,1.71,.48];
 const other=raised?[x-.43,1.58,.17]:kind===2?[x-.17,.98,.33]:[x-.049,1.49,.31];
 leg([x+.189,1.291,.026],[x+.4,raised?1.73:1.22,.18],.056);leg([x+.4,raised?1.73:1.22,.18],hand,.045);
 leg([x-.19,1.29,.012],[x-.42,raised?1.51:1.18,.162],.06);leg([x-.42,raised?1.51:1.18,.162],other,.049);
 if(raised)leg(hand,[x+.52,2.43,.11],.016);
 else if(kind===2){torso(x-.14,1.004,.293,.226,.247,.43);leg([x-.11,1,.28],[x+.608,1.64,.32],.042)}
 else if(kind===1){torso(x+.13,1.41,.24,.214,.074,.5);leg([x,1.42,.18],[x+.62,1.58,.36],.031);leg([x-.18,1.06,.31],[x+.36,1.97,.36],.014)}
 else{
  leg([x,1.566,.144],kind?[x+.46,1.83,.67]:[x+.75,1.53,.419],.03);
  if(kind){leg([x+.4,1.782,.604],[x+.53,1.885,.77],.1);leg([x+.47,1.853,.723],[x+.52,1.88,.78],.135)}
 }
}
function musicFountain(b,lite){
 const o=avenuePart(b,-705,232.8),{at}=o,N=lite?44:80;
 parkLathe(b,o,'avBasin',0,0,[[7.74,-.37],[7.48,1.04],[7.54,1.073],[7.49,1.14],[7.05,1.14],[7.02,.92]],N,16);
 parkLathe(b,o,'avSteel',0,0,[[7.51,1.128],[7.51,1.174],[7.371,1.174]],N,8);
 for(let j=0;j<N;j++){
  const p=n=>at(7.05*cos(n*2*PI/N),.995,7.05*sin(n*2*PI/N));
  b.quad('avLake',at(0,.995),p(j),p(j+1),at(0,.995),.51,0,.71,.3,.97+.12*sin(j*4))
 }
 for(let i=0;i<9;i++){
  const a=i*2*PI/9+.172;
  musician(b,o,2.47*cos(a),2.47*sin(a),[3.28,4.86,4.09,3.7,2.98,3.74,5.26,3.61,2.81][i],i,lite)
 }
 const n=lite?24:54,steps=lite?8:14;
 for(let j=0;j<n;j++){
  const theta=j*2*PI/n,r=6.67,dx=cos(theta),dz=sin(theta);
  const high=2.58+.42*sin(j*2.11),length=4.5+sin(j*4.3)*.64;
  for(let k=0;k<steps;k++){
   const p=(i,s)=>{
    const t=i/steps,w=(.027+t*.139)*s,d=r-t*length;
    return at(d*dx+w*dz,1.11+4*t*(1-t)*high,d*dz-w*dx)
   };
   b.quad('avJet',p(k,-1),p(k,1),p(k+1,1),p(k+1,-1),0,j+k*.38,1,j+(k+1)*.38,1.19)
  }
  if(j%2===0){
   parkLathe(b,o,'avSteel',r*dx,r*dz,[[.055,.992],[.05,1.24]],6);
   const p=(u,v)=>at(3.11*dx+u*dz,1.05+v*(2.56+sin(j)*.45),3.11*dz-u*dx);
   b.quad('avJet',p(-.101,0),p(.101,0),p(.271,1),p(-.271,1),0,0,1,3,1.15)
  }
 }
}
function ringLight(b,x,z,H=7.44,lite=false){
 const o=avenuePart(b,x,z),{at,box}=o;
 parkLathe(b,o,'avInk',0,0,[[.147,0],[.141,1.87],[.092,1.98],[.071,H]],lite?5:9);
 parkLathe(b,o,'avInk',0,0,[[1.03,H],[1.03,H+.126],[.947,H+.126],[.947,H],[1.03,H]],lite?14:28);
 parkLathe(b,o,'avGlow',0,0,[[.975,H-.018],[1.011,H-.018]],lite?14:28);
 for(let j=0;j<4;j++)avBeam(b,'avInk',at(0,H-.18),at(cos(j*PI/2)*1.01,H+.021,sin(j*PI/2)*1.01),.051)
}
function trimmedTree(b,x,z,h,r,id,lite){
 const o=avenuePart(b,x,z),{box,at}=o;
 box('avGrille',0,.151,0,1.12,.036,1.12);
 box('avWarmGray',0,.185,0,.88,.014,.88);
 parkLathe(b,o,'bark',0,0,[[.078,.158],[.053,h]],6);
 const n=lite?3:6;
 for(let k=0;k<n;k++){
  const a=k*PI/n+id,dx=cos(a),dz=sin(a);
  const p=(u,y)=>at(u*dx*r*1.16,h+y*r*1.07,u*dz*r*1.16);
  b.quad('avLeafBall',p(-1,-1),p(1,-1),p(1,1),p(-1,1),0,0,1,1,1.04+.17*sin(id*4.14));
  if(!lite){
   const v=sin(id+k)*.44*r;
   for(const s of [-1,1]){
    const q=(x,y)=>at(dx*x*r*.32-dz*s*r*.72,h+v+r*.38*y,dz*x*r*.32+dx*s*r*.72);
    b.quad('avLeafBall',q(-1,-1),q(1,-1),q(1,1),q(-1,1),0,0,1,1,.91+.22*sin(id+k))
   }
  }
 }
}
function trafficPlate(b,x,z,a,id,H,s=1){
 const o=avenuePart(b,x,z,a),{at,box}=o;
 const tile=(i,Y,w,h)=>{
  const q=(u,v)=>at(w*u,Y+v*h,-.068);
  b.quad('avTrafficSigns',q(-.5,-.5),q(.5,-.5),q(.5,.5),q(-.5,.5),i*.25+.0006,.002,i*.25+.2494,.998,1.12)
 };
 box('avSteel',0,.09,0,.067,H+.09,.071);
 tile(id,H,.74*s,id===3?1.06*s:.74*s);
 if(!id)tile(1,H-.75,.72*s,.72*s);
 if(id===2){
  box('avCream',0,.44,-.044,.45,1.04,.062);
  for(let i=0;i<3;i++)b.quad('avRed',at(-.198,.654+i*.31,-.085),at(.198,.452+i*.31,-.085),at(.198,.63+i*.31,-.085),at(-.198,.832+i*.31,-.085))
 }
}
function parkScooter(b,x,z,a,col){
 const {at,box}=avenuePart(b,x,z,a,.154);
 for(let u of [-.42,.42])for(let k=0;k<9;k++){
  const p=(i,s)=>at(u+.103*cos(i*PI*2/9),.105+.103*sin(i*PI*2/9),s*.04);
  b.quad('avInk',p(k,-1),p(k+1,-1),p(k+1,1),p(k,1));
  for(const s of [-1,1])b.quad('avRubber',p(k,s),p(k+1,s),at(u,.1,.04*s),at(u,.1,.04*s))
 }
 box('avInk',-.031,.133,0,.78,.068,.129);
 avBeam(b,col,at(.41,.154),at(.292,.97,.052),.045);
 avBeam(b,'avInk',at(.292,.96,.052),at(.276,1.19,.062),.035);
 box('avRubber',.276,1.148,.061,.07,.059,.53)
}

// Follow the surface height across the whole paved area, including the
// diagonal edge on the service street. Leave the carriageways clear.
function plazaSurface(b,x0,x1,lower,upper,mat='avSquare',h=.154,rep=4.8){
 const p=(x,z)=>[x,vakeY(x,z)+h,z];
 const steps=Math.ceil((x1-x0)/4);
 for(let i=0;i<steps;i++){
  const x=mix(x0,x1,i/steps),X=mix(x0,x1,(i+1)/steps);
  const a=lower(x),A=lower(X),e=upper(x),E=upper(X);
  const rows=Math.ceil(max(e-a,E-A)/5);
  for(let j=0;j<rows;j++){
   const lo=j/rows,hi=(j+1)/rows,z=mix(a,e,lo),Z=mix(a,e,hi);
   b.quad(mat,p(x,z),p(X,mix(A,E,lo)),p(X,mix(A,E,hi)),p(x,Z),x/rep,z/rep,X/rep,Z/rep)
  }
 }
}
function musicPlaza(b,lite){
 const edge=x=>avenueZ(x,avNorth)+3.75;
 const upper=x=>254.86-(x+705)*.428;
 plazaSurface(b,-725,-633,edge,upper);
 plazaSurface(b,-633,-597,edge,x=>max(edge(x)+.13,upper(x)));
 plazaSurface(b,-743,-725,edge,x=>258.3+(x+725)*.27,'tarmac',.062,9.2);
 for(let x=-725;x< -636;x+=2){
  const z=edge(x),o=avenuePart(b,x+1,z,-.007);
  o.box('cityCurb',0,-.074,0,2,.242,.186);
  if(!lite)o.box('avYellow',0,.047,-.096,.09,.066,.041)
 }
 for(let x=-741;x< -724;x+=3.22){
  const o=avenuePart(b,x,220.15,-.33);
  o.box('stripe',0,.08,0,.09,.03,4.78)
 }
 musicFountain(b,lite);
 const line=[-722.42,-718.61,-715.21,-711.7,-705.62,-702.16,-698.03,-694.2,-690.87,-687.3,-679.25,-672.93,-667.63,-661.98,-656.24,-650.7,-645.1];
 for(let k=0;k<line.length;k++){
  const x=line[k],tall=k===2||k===4||k===7||k===11;
  if(tall)cityTree(b,x,215.86,4.19+(k%3)*.54,16+k,lite);
  else trimmedTree(b,x,215.88,2.07+.1*sin(k),.701+.117*sin(3.8*k),k,lite)
 }
 for(let k=0;k<8;k++)trimmedTree(b,-722+k*4.73,244.4-k*.64,2.06,.92,k+2,lite);
 for(const [x,z,h] of [[-729,235,10],[-728,248,11.5],[-710,251,10.4],[-702,249,11.2],[-694,246,11],[-684,243,9.9],[-665,229,9.4],[-648,224,10.8],[-638,221,10.3],[-627,217,10.61],[-619,217,10.1],[-608,217,11.8],[-602,217,10.5],[-738,224,15.51],[-738,232,16.62],[-739,242,13.8],[-737,252,14.36],[-734,237,14.12]])
  cityTree(b,x,z,h,abs(x),lite);
 for(const [x,z] of [[-688,215.5],[-676,234],[-724,237.2],[-649,215.56],[-618,215.35]])ringLight(b,x,z,7.13,lite);
 for(const [x,z] of [[-691.76,220.5],[-683,224],[-675,221.63],[-714,226],[-722,230]]){
  const t=avenuePart(b,x,z,.062);
  for(let i=-1;i<2;i++){
   t.box(['avRed','avStone','avMint'][i+1],i*.91,.134,i*.23,.94,.42,.8);
   t.box('wood',i*.91,.55,i*.23,.979,.091,.84)
  }
 }
 avShelter(b,-669.2,215.84,.009,5,true,lite);
 trafficPlate(b,-682.3,206.03,1.58,2,1.94,1.08);
 for(const [x,z,k] of [[-683.6,215.32,3],[-684.5,215.49,2],[-685.9,215.05,5],[-686.94,216.77,4],[-683,206.2,2],[-679.6,206.4,1],[-718,232.6,0],[-694.8,238.7,2],[-693.5,239.8,0],[-691.6,238.9,5],[-699.17,243.34,4],[-678,217.9,1]])avenuePassenger(b,x,z,x*.29,k,0,lite);
 if(!lite){
  parkScooter(b,-689.36,215.3,-.16,'avMint');
  parkScooter(b,-688.54,216.12,1.05,'avInk')
 }
}
function parkPromenade(b,lite){
 // Tree pits and the red gravel strip flank the pale stone terrace.
 const front=x=>avenueZ(x)-4.31;
 const back=x=>front(x)-2.12;
 // Pull-offs for the parked cars. Keep two metres clear for the cycle path.
 for(const [lo,hi] of [[-728.35,-714.62],[-714.62,-707.98],[-704.23,-698.01]]){
  plazaSurface(b,lo,hi,x=>back(x)-.37,x=>front(x)+.29,'tarmac',.154,6.11);
  for(let p=lo;p<hi;p+=(hi-lo)>11?(hi-lo)*.5:(hi-lo))avenuePart(b,p,front(p)-.99).box('stripe',0,.158,0,.064,.011,2.28)
 }
 for(const [x,X,m] of [[-754,-728.36,'avMulch'],[-698,-660,'grass']]){
  plazaSurface(b,x,X,back,front,m,.17,2.7);
  for(let n=x;n<X;n+=2.5){
   const w=min(X-n,2.5),a=n+w*.5;
   avenuePart(b,a,front(a),-.015).box('cityCurb',0,-.06,0,w,.241,.13)
  }
 }
 plazaSurface(b,-766,-650,x=>back(x)-2.42,x=>back(x),'paving',.159,4);
 for(let x=-764;x< -653;x+=4.21){
  const a=x+1.09;
  avenuePart(b,a,back(a)-1.26,-.012).box('stripe',0,.17,0,2.26,.013,.058)
 }
 for(const [x,h] of [[-756,11.1],[-751,10.6],[-748,8.47],[-700,8.1],[-695,8.9],[-689,7.73],[-681,8.83],[-674,11.8],[-666,10],[-660,9.8]]){
  const z=front(x)-1.05;
  cityTree(b,x,z,h,abs(x),lite)
 }
 for(const x of [-751.15,-715.84,-690.2,-659.4])ringLight(b,x,front(x)-.6,7.38,lite);
 trafficPlate(b,-702.19,193.45,2.48,0,3.16,.92);
 trafficPlate(b,-724.37,194.06,3.88,3,2.73,.971);
 for(const [x,z,a,k] of [[-706,191.6,-.4,0],[-707.44,191.71,-.56,1],[-701,190.1,.3,2],[-720.22,191.26,.19,3],[-721.05,190.4,.32,2],[-722.2,191.57,-.5,1],[-723.03,191.83,1.03,4],[-725.36,190.5,.28,3],[-728,189.49,-.17,0],[-730,189.41,-.53,3],[-730.84,189.6,-.51,4]]){
  if(lite&&k===3)continue;
  parkScooter(b,x,z,a,['avYellow','avInk','avSteel','avRed','avMint'][k])
 }
 for(const [x,z,i] of [[-725,194.04,2],[-724,190.38,3],[-737,184.51,1],[-715.36,189.31,5],[-696,189.86,3]])avenuePassenger(b,x,z,.67*x,i,0,lite);
 for(const x of [-716,-693]){
  const o=avenuePart(b,x,170.44);
  o.box('avInk',0,0,0,.108,4.1,.108);
  for(let i=-2;i<=2;i++){
   if(i)avBeam(b,'avInk',o.at(0,3.71),o.at(i*.38,4.29-abs(i)*.22),.043);
   parkLathe(b,o,'avSnow',i*.38,0,[[.13,4.18-abs(i)*.22],[.206,4.36-abs(i)*.22],[.137,4.53-abs(i)*.22],[0,4.57-abs(i)*.22]],7)
  }
 }
}
function neoPortal(b,x,z,a,lite){
 const o=avenuePart(b,x,z,a,.125),{at,box}=o;
 for(let k=-2;k<=2;k++){
  const u=k*3.52,H=k?3.12:3.54,r=k?1.304:1.39,Y=k?5.52:6.26,d=k?.667:1.211,N=lite?10:20;
  for(let i=0;i<N;i++){
   const p=(j,R,D)=>at(u+R*cos(PI*j/N),H+R*sin(PI*j/N),D);
   const top=(j,D)=>at(u+1.763*cos(PI*j/N),Y,D);
   for(const s of [-1,1]){
    b.quad('avShell',p(i,r,s*d),p(i+1,r,s*d),top(i+1,s*d),top(i,s*d));
    for(const [lo,hi,D,m] of [[r-.103,r+.194,d+.08,'avSnow'],[r+.082,r+.18,d+.15,'avCream'],[r+.19,r+.23,d+.03,'avStone']]){
     b.quad(m,p(i,lo,s*D),p(i+1,lo,s*D),p(i+1,hi,s*D),p(i,hi,s*D))
    }
   }
   b.quad('avCream',p(i,r-.103,-d-.086),p(i+1,r-.103,-d-.086),p(i+1,r-.103,d+.086),p(i,r-.103,d+.086))
  }
  box('avCream',u,Y-.045,0,3.65,.239,2*d+.6);
  box('avStone',u,Y+.17,0,3.75,.085,2*d+.77);
  if(!lite)for(let n=-4;n<=4;n++)box('avCream',u+n*.39,Y-.32,d+.061,.134,.29,.258);
  for(let s of [-1,1]){
   const j=u+s*1.76;
   if(s<0||k===2||k===0||k===-1){
    box('avSnow',j,-.371,0,.92,H+.58,2*d);
    box('avStone',j,-.124,0,1.01,.52,d*2+.28);
    box('avCream',j,H-.191,0,1.09,.28,2*d+.41);
    box('avSnow',j,H-.37,0,.97,.16,2*d+.28);
    if(!lite)for(const v of [-1,1])box('avCream',j+v*.247,.39,d+.05,.119,H-.73,.152);
    if(abs(k)===2)box('avShell',j,H+.081,0,.87,Y-H-.06,d*2)
   }
   if(k){
    const base=u+1.146*s,off=k%2?.27:.68;
    const q=(t,h)=>at(base-t*off*s,h,-.37+1.32*t);
    for(let h of [.121,.222,.32,1.93,2.08])avBeam(b,'avPine',q(0,h),q(1,h),h<.33?.087:.045);
    for(let m=0;m<=8;m++)avBeam(b,'avPine',q(m/8,.105),q(m/8,2.29+.047*cos(m*PI)),m%8?.023:.047)
   }
  }
 }
}
function parkCar(i,x,z,a,type,paint,parked=true){
 const v=carState(945+i,0,0),ground=vakeFrame(x,z);
 if(parked)ground.y+=z<201?.156:.067;
 return Object.assign(v,{ground,s:z,angle:a,path:a,parked,parkSide:true,traffic:true,v:0,type,paint,contact:0,hazard:0,halfWidth:1,halfLength:2.36})
}
function parkBays(){
 return [[-738.75,218.92,-.36,1,0],[-735.44,218.36,-.32,3,5],[-732.32,218.81,-.35,0,1],[-729.24,218.21,-.31,1,0],[-726.28,218.52,-.31,2,5],[-727.6,224.68,2.94,4,1],[-726.65,230.36,3.02,2,0],[-727,236.33,3.18,0,3],[-727.5,242.1,3.14,4,9],[-725,248.2,2.1,3,1],[-719.3,249.21,1.91,2,0],[-714.1,248.34,1.78,5,9],[-708.7,247.25,1.78,3,2],[-724.6,196.06,1.55,0,0],[-711.29,196.32,1.55,3,1],[-701,196.22,1.55,2,9],[-717.68,196.19,1.55,2,2]].map((q,i)=>parkCar(i,...q))
}
// Reproduce the traffic queue in the paused avenue views only. Never
// spawn a traffic obstacle on top of a player's live driving line.
function viewTraffic(r){
 if(!inParkShot(r)||r.flow.density===3)return r.flow.active;
 if(r.photoCars)return r.photoCars;
 const queue=[[-701.32,203.41,0,6],[-695.34,203.44,1,5],[-688.33,203.44,2,0],[-677.07,203.35,4,0],[-670.57,203.15,3,1],[-665.2,203.12,5,5],[-701.51,199.79,2,2],[-695.18,199.72,3,0],[-689.28,199.71,0,1],[-679.53,199.68,5,9],[-673.8,199.5,3,5],[-668.07,199.49,1,0]].map(([x,z,k,m],i)=>parkCar(100+i,x,z,1.58,k,m,false));
 const parked=(r.flow.parking||parkBays()).filter(v=>v.parkSide&&!r.flow.active.includes(v));
 return r.photoCars=queue.concat(parked,r.flow.active.filter(v=>v.parked||!queue.some(w=>hypot(v.ground.x-w.ground.x,v.s-w.s)<6.1)))
}

// The southern ridge is outside the active road tiles. Generate a seamless
// sky cylinder with the tree line and green slopes above the park.
function vakeRidge(){
 const w=4096,h=1024,canvas=art.tbilisiSky=canvasOf(w,h);
 const c=canvas.getContext('2d'),rand=rng(718927),g=c.createLinearGradient(0,0,0,570);
 for(const [y,col] of [[0,'#4079bb'],[.35,'#6592ce'],[.72,'#94b8de'],[.92,'#d7e7f7'],[1,'#e0e5e6']])g.addColorStop(y,col);
 c.fillStyle=g;c.fillRect(0,0,w,h);
 const k=x=>x*PI*2/w-PI;
 const height=x=>503-234*smooth(.19,.99,cos(k(x)-.11)) + 8*sin(k(x)*6)+11*sin(k(x)*9)+3*sin(k(x)*27);
 const slope=c.createLinearGradient(0,230,0,550);
 slope.addColorStop(0,'#254a2c');slope.addColorStop(.3,'#536f2c');slope.addColorStop(.52,'#63772a');slope.addColorStop(.76,'#637941');slope.addColorStop(1,'#395333');
 c.beginPath();c.moveTo(0,h);
 for(let i=0;i<=w;i++)c.lineTo(i,height(i)+rand(-1.6,1.6));
 c.lineTo(w,h);c.closePath();c.fillStyle=slope;c.fill();
 c.save();c.clip();
 for(const [n,width,opacity] of [[1050,58,.085],[11400,15,.132],[47500,4.3,.226]]){
  for(let i=0;i<n;i++){
   const x=rand(754,3370),y=rand(225,575);
   if(y<height(x)-width)continue;
   const a=rand(.4,1.42)*width;
   c.globalAlpha=opacity*rand(.39,1.25);
   c.fillStyle=rand()>.43?'#1e3727':'#9cad47';
   c.beginPath();c.ellipse(x,y,a,a*rand(.28,.83),rand(-.39,.39),0,2*PI);c.fill()
  }
 }
 c.restore();
 for(let j=0;j<110000;j++){
  const x=rand(941,3200),y=rand(227,535);
  if(y<height(x)-1)continue;
  const d=rand(.4,2.4);
  c.fillStyle=j%4?'#253b304e':'#d1de6b57';c.fillRect(x,y,d,d*.9);
  if(j%5===0){c.fillStyle='#c6d76d4a';c.fillRect(x,y-1.5,d*.8,1.65)}
 }
 for(const x of [1681,1944,2175,2346]){
  const y=height(x)+4;
  c.fillStyle='#4a5354';c.fillRect(x,y-19,.85,19);c.fillRect(x-1,y-9,2.5,9);
  c.fillStyle='#bf685e';c.fillRect(x,y-21,1,4)
 }
 const haze=c.createLinearGradient(0,222,0,522);
 haze.addColorStop(0,'#dbebff00');haze.addColorStop(.36,'#dbebff13');haze.addColorStop(1,'#9bb6cc45');c.fillStyle=haze;c.fillRect(0,222,w,400);
}
// The central avenue descends into the park, then climbs in flights
// up towards the memorial. The same ground function carries the car.
function memorialWalk(b,lite){
 const ax=z=>-705-(195.35-z)*.016;
 const at=(u,z,h=0)=>[ax(z)+u,vakeY(ax(z)+u,z)+h,z];
 const N=lite?54:162,step=110/N;
 for(let j=0;j<N;j++){
  const a=-134-j*step,e=a-step,h=vakeY(ax(e),e)+.161;
  const P=(x,z)=>[ax(z)+x,h,z];
  b.quad('avStone',P(-8,a),P(8,a),P(8,e),P(-8,e),0,0,3,.22,.9);
  b.quad('avWarmGray',at(-8,a,.115),at(8,a,.115),P(8,a),P(-8,a),0,0,2,.4,j%9===0?1.45:.72);
  for(const s of [-1,1]){
   b.quad('avSnow',at(8*s,a,.75),at(9*s,a,.75),at(9*s,e,.75),at(8*s,e,.75));
   b.quad('avStone',at(8*s,a),at(8*s,a,.75),at(8*s,e,.75),at(8*s,e));
   if(j%6===0)cityTree(b,ax(a)+s*(12+sin(j)),a,14+cos(j*.8)*3,25+j,lite)
  }
 }
 const o=avenuePart(b,ax(-249),-249),{at:p,box}=o;
 box('avStone',0,-2,0,15,2.45,12);box('avWarmGray',0,.42,0,8,1,8);
 parkLathe(b,o,'avBasin',0,0,[[4.6,1.38],[1.91,5.3],[1.91,6],[0,6]],12);
 parkLathe(b,o,'avBronze',0,0,[[2,5.94],[1.6,9.78],[1.03,12.7],[1.45,15.52],[1.68,16.55],[.54,17.03],[.47,17.75],[.79,17.94],[.75,18.85],[0,19.3]],12);
 for(const s of [-1,1]){
  const q=p(3.26*s,18.35,0);
  avBeam(b,'avBronze',p(1.13*s,16.31,0),q,.49);
  avBeam(b,'avBronze',q,p(2.96*s,20.95,.3),.357)
 }
 for(let i=0;i<22;i++)for(const s of [-1,1]){
  const z=154-12.52*i;
  cityTree(b,ax(z)+s*(19+cos(i)*4.2),z,13.7+sin(i*1.8+s)*3.2,38+i,lite);
  if(!lite)cityTree(b,ax(z)+s*(29+cos(i)*3.7),z+3.5,18.7+sin(i)*3.1,71+i,lite)
 }
 for(let i=0;i<12;i++){
  const z=79-i*12,d=z-12;
  b.quad('avLake',at(-3,z,.21),at(3,z,.21),at(3,d,.21),at(-3,d,.21));
  for(let s of [-1,1])b.quad('avStone',at(3*s,z,.274),at(3.42*s,z,.274),at(3.42*s,d,.274),at(3*s,d,.274))
 }
}

