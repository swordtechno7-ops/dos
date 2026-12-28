
"use strict";
// Driver measurements are in millimetres in the tilted wheel plane. The
// finger joints wrap the rim, the cuffs move with the wrists, and the elbows
// stay back beside the seat. Only the leather detail is cached.
const gloveCache={stamp:'',skins:[]};
function gloveStops(g,colors){
 for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i]);
 return g
}
function gloveLeather(side){
 const bitmap=canvasOf(504,560),ctx=bitmap.getContext('2d'),rnd=rng(493);
 ctx.scale(4,4);ctx.translate(63,67);
 ctx.lineCap='round';ctx.lineJoin='round';
 const wash=(a,b,c,d,...stops)=>gloveStops(ctx.createLinearGradient(a,b,c,d),stops);
 function path(p,fill,line,width=.75){
  const k=new Path2D(p);
  if(fill){ctx.fillStyle=fill;ctx.fill(k)}
  if(line){ctx.strokeStyle=line;ctx.lineWidth=width;ctx.stroke(k)}
  return k
 }
 function seam(p,tone='#aca59a',step=2.25){
  path(p,null,'#030406',1.28);
  ctx.setLineDash([step,1.14]);path(p,null,tone,.48);ctx.setLineDash([])
 }
 const rimLight=side<0?'#b6ac98':'#737576';
 // Fingers curve away around the outside of the leather rim. The index
 // and middle knuckles catch the light through the windscreen.
 const back='M-21 -42 Q-7 -55 11 -49 Q39 -39 40 -14 L41 15 Q39 41 27 57 Q-5 72 -31 59 C-39 49 -47 17 -42 2 Z';
 path(back,wash(-32,-43,27,43,'#797c7e','#383c42','#15181d','#06080b'),'#040507',1.6);
 for(let j=3;j>=0;j--){
  ctx.save();
  ctx.translate([0,4,3,-2][j],[-37,-16,5,24][j]);
  ctx.rotate([.086,.011,-.033,-.124][j]);ctx.scale(1,j===3?.88:1);
  const finger='M-17 -6 Q-9 -16 8 -13 L25 -11 Q37 -10 39 -2 C41 11 33 15 19 13 L-4 10 Z';
  path(finger,wash(3,-13,6,12,rimLight,'#50545a','#30343b','#22252b','#101115','#07080a'),'#080a0e',1.16);
  path('M21 -10 Q32 -11 38 -4 Q44 6 35 11 L26 10 Q30 -1 21 -10',
   wash(25,-6,40,2,'#303238','#1a1c20','#07080c'));
  path('M25 -8 Q32 -5 29 9',null,'#7c7a74',.94);
  path('M9 -12 Q17 -4 13 10 M14 -11 Q21 -3 17 11',null,'#07090c99',1.02);
  path('M10 -11 Q18 -4 14 8 M15 -11 Q21 -3 18 6',null,'#a8a8a75e',.67);
  path('M-8 -10 Q3 -14 10 -12 L15 -9 Q6 -10 -5 -7Z','#f7e7c73d');
  ctx.restore()
 }
 // Molded back with a soft thumb gusset and a stitched reinforcement panel.
 const pad='M-28 -34 Q-23 -51 -8 -50 C-3 -50 2 -47 5 -43 Q9 -38 7 -29 Q14 -22 11 -9 Q14 -4 9 8 Q15 20 9 30 C17 42 28 38 29 57 Q11 69 -28 61 Q-51 32 -41 3 Z';
 path(pad,wash(-41,-37,21,45,'#65686c','#3c4046','#252831','#14181e','#1e2024','#090b0e'));
 const armor='M-16 -43 C-5 -49 4 -43 4 -36 L3 -28 Q10 -19 7 -9 Q11 -2 5 8 Q10 20 3 28 C-3 32 -19 32 -21 22 Q-30 -8 -16 -43 Z';
 path(armor,wash(-26,-18,10,-15,'#0a0c10','#3b3f46','#4e535a','#282d34','#0d1015'),'#07090c',1.35);
 seam('M-16 -40 C-7 -46 3 -42 2 -34 L1 -28 Q7 -18 5 -10 Q9 -1 3 8 Q8 19 1 27','#999a9b',1.8);
 // Perforations follow the curve on each knuckle.
 for(let row=0;row<23;row++){
  const y=-38+row*2.8;
  for(let col=0;col<5;col++){
   const x=-15+col*3.08+1.5*(row%2)-.0038*(y+9)**2;
   ctx.fillStyle='#b5b7ba66';ctx.fillRect(x,y+.52,1,.83);
   ctx.fillStyle='#06080c';ctx.fillRect(x,y,1,.88)
  }
 }
 for(let j=0;j<3;j++){
  const y=-26+18*j;
  path('M-19 '+y+' q10 -1 22 1',null,'#040709a8',1.4);
  path('M-19 '+(y+1)+' q10 -1 22 1',null,'#adaeae61',.74)
 }
 // Hooked thumb next to the spoke.
 const thumb='M-21 47 C-35 44 -42 32 -45 21 Q-53 12 -52 -3 L-51 -25 Q-50 -42 -43 -45 Q-34 -50 -28 -40 Q-24 -37 -26 -18 L-23 -6 C-7 6 -5 26 -21 47Z';
 path(thumb,wash(-49,3,-15,6,'#111317','#545861','#353a42','#262a32','#0f1117','#151719'),'#090a0dbb',.85);
 path('M-51 -18 Q-53 -39 -45 -45 Q-31 -53 -27 -38 L-27 -24 Q-42 -30 -51 -18',
  wash(-45,-47,-34,-19,rimLight,'#424650','#21252a','#080a10'));
 seam('M-49 -19 Q-42 -27 -28 -23 M-48 -14 Q-35 -22 -27 -14','#968e80');
 path('M-49 -7 C-51 11 -33 19 -34 34 Q-43 24 -49 16 Q-54 6 -49 -7',wash(-52,3,-39,22,'#fff5d4','#fc7724','#8a2808'));
 path('M-43 -42 Q-39 -45 -33 -42 M-48 -30 Q-47 -37 -44 -40',null,'#fbe9c558',1.23);
 seam('M-25 -14 Q-26 -5 -21 0 Q-12 13 -15 26','#bba18c',1.64);
 // A narrow orange gusset, piping and reinforced heel.
 path('M-28 45 Q0 32 11 23 L26 29 Q32 32 32 36 C9 35 -4 56 -28 49Z',
   wash(-15,50,22,29,'#88320d','#fd5314','#ffab54','#cf410f'));
 path('M-23 48 Q14 28 26 32',null,'#ffebcb',.9);
 path('M-31 54 Q-15 48 -5 46 Q17 37 29 40 L34 51 Q19 66 -23 63Z',wash(-11,44,0,61,'#292c32','#0c0e13','#16191e'));
 seam('M-24 54 Q1 52 12 44 L27 41','#c05d2c');
 // Small embroidered three-stripe team emblem.
 ctx.save();ctx.translate(-7,-4);ctx.rotate(-.12);
 for(let i=0;i<3;i++){
  ctx.save();ctx.translate(i*4-5,2-2*i);
  path('M-1 -6 L2 -8 L2 4 L-1 6 Z',i===2?'#fc6820':'#e1e5e3');ctx.restore()
 }
 ctx.restore();
 const data=ctx.getImageData(0,0,504,560),bits=data.data;
 for(let i=0;i<bits.length;i+=4){
  if(!bits[i+3])continue;
  const x=i/4%504,y=floor(i/2016);
  const grain=rnd(-6,6)+2.4*sin((x-y)*1.71)+1.7*sin((x+y)*1.59);
  for(let k=0;k<3;k++)bits[i+k]+=grain
 }
 ctx.resetTransform();ctx.putImageData(data,0,0);return bitmap
}
function glovePose(side,degrees,extension){
 const a=degrees*D2R+(side<0?PI+.465:-.465),cs=cos(a),sn=sin(a);
 // Coordinates are radial distance, distance along the rim, and distance
 // towards the driver's chest. Both the wheel and grip use this same tilt.
 function joint(x,y,depth){
  const u=cs*(175+x)-side*sn*y,v=sn*(175+x)+side*cs*y;
  return [u,372.7+extension*.31+.953*v-.184*depth,545.57+extension-.184*v-.953*depth]
 }
 return {joint,hand:joint(0,0,24),wrist:joint(-1,38,46),elbow:[side*272,564,193+extension*.36]}
}
function raceSleeve(ctx,driver,pose,side){
 const {pt,screen,f}=driver;
 const wrist=pt(...pose.wrist),elbow=pt(...pose.elbow);
 if(wrist[2]<90)return;
 // Clip the forearm before projection when looking out either window.
 if(elbow[2]<75){
  const t=(wrist[2]-75)/(wrist[2]-elbow[2]);
  for(let i=0;i<3;i++)elbow[i]=mix(wrist[i],elbow[i],t)
 }
 const [x,y]=screen(wrist),[ex,ey]=screen(elbow),angle=atan2(ey-y,ex-x);
 const scale=f/wrist[2],len=hypot(ey-y,ex-x)/scale;
 const width=clamp(58*wrist[2]/elbow[2],56,252);
 ctx.save();ctx.translate(x,y);ctx.rotate(angle-PI/2);ctx.scale(scale*side,scale);
 const band=(stops,y=0,w=41)=>gloveStops(ctx.createLinearGradient(-w,y,w,y-4),stops);
 function edge(s,y){return s*mix(37,width,clamp(y/len))}
 function swatch(y,z,stops,bulge=10){
  ctx.beginPath();ctx.moveTo(edge(-1,y),y);ctx.quadraticCurveTo(-3,y+bulge,edge(1,y),y);
  ctx.lineTo(edge(1,z),z);ctx.quadraticCurveTo(-3,z+bulge,edge(-1,z),z);ctx.closePath();
  ctx.fillStyle=band(stops,y,edge(1,z));ctx.fill()
 }
 ctx.fillStyle=band(['#07080b','#12171e','#373b41','#202631','#0c0e14','#34363b','#05060a'],0,width*.55);
 ctx.beginPath();ctx.moveTo(-37,2);ctx.bezierCurveTo(-32,-28,23,-27,37,2);
 ctx.lineTo(width,len);ctx.lineTo(-width,len);ctx.fill();
 const red=['#803315','#f56a1f','#ffba62','#ec5716','#81250c'];
 const suede=['#0c0b0c','#1b1d22','#393c42','#20252d','#15181c','#050609'];
 const black=['#090a0b','#0b0d10','#24282e','#1b1f23','#090b0d'];
 swatch(4,47,black,12);swatch(18,26,red,16);swatch(26,29,black,16);
 swatch(31,33,['#493f37','#f3e8d3','#959da2','#c1bdbc','#272830'],16);
 swatch(36,70,suede,15);swatch(46,48,black,18);swatch(62,69,black,12);
 for(const [y,bend,w] of [[75,12,3],[86,-6,5],[115,29,2],[122,21,6],[172,-34,6]]){
  swatch(y,y+w,['#0a0b10cf','#0406089e','#07070b54','#0b0c14cf'],bend)
 }
 ctx.restore()
}
function paintHands(degrees){
 const canvas=$('driverHands'),dpi=min(1.75,max(1,window.devicePixelRatio||1));
 const s=driverSpace(eye),{w,h,pt,screen}=s;
 const stamp=[w,h,eye.center,eye.side,Math.round(s.f*2),degrees.toFixed(2),dpi].join('/');
 if(gloveCache.stamp===stamp)return;
 gloveCache.stamp=stamp;
 const width=Math.round(w*dpi),height=Math.round(h*dpi);
 if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
 const ctx=canvas.getContext('2d');
 ctx.setTransform(dpi,0,0,dpi,0,0);ctx.clearRect(0,0,w,h);
 const extension=75*smooth(.83,.55,w/h);
 for(const side of [-1,1]){
  const pose=glovePose(side,degrees,extension),{hand,joint}=pose;
  const center=pt(...hand);
  if(center[2]<108)continue;
  const [x,y]=screen(center),span=s.f*155/center[2];
  if(x< -span||x>w+span||y>h+span)continue;
  const projected=(a,b,d)=>screen(pt(...joint(a,b,d)));
  const [lx,ly]=projected(-34,0,24),[rx,ry]=projected(34,0,24);
  const [tx,ty]=projected(0,-37,24),[bx,by]=projected(0,37,24);
  // The knuckles and the sleeve attach to different joints. Turning the
  // wheel rotates the knuckles and bends the sleeve towards the fixed elbow.
  const basis=()=>ctx.transform((rx-lx)/68,(ry-ly)/68,(bx-tx)/74,(by-ty)/74,x,y);
  ctx.save();basis();
  const shadow=gloveStops(ctx.createRadialGradient(0,5,27,0,7,59),['#020205b8','#02020548','#0000']);
  ctx.fillStyle=shadow;ctx.fillRect(-66,-63,132,138);ctx.restore();
  raceSleeve(ctx,s,pose,side);
  ctx.save();basis();
  const skin=gloveCache.skins[+(side>0)]??=gloveLeather(side);
  ctx.drawImage(skin,-63,-67,126,140);
  ctx.restore()
 }
}

