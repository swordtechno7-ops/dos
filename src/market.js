
"use strict";
// Store windows, awnings and kiosks share one atlas on every renderer.
// The sign rows are 512 by 128, shop interiors 512 by 384 and cash machines
// 512 by 512. There are no network requests or font dependencies at runtime.
const storeBands=[
 ['ნიკორა','#971127'],['NIKORA','#971127'],['სუპერმარკეტი','#971127'],['SUPERMARKET','#971127'],
 ['სპარი','#ec202c'],['SPAR','#ec202c'],['24 / 7','#006646'],['ბოსტნეული','#25513e'],
 ['ლიბერთი','#262933'],['LIBERTY','#262933'],['365','#BD152D'],['LIBERTY BANK','#262933'],
 ['Zoo Shop','#07534d','#fee196'],['ზოომაღაზია','#07534d'],['აფთიაქი   +','#087f65'],['ხილ-ბოსტანი','#214730'],
 ['TBC Bank','#125897'],['BOG    PAY','#df5a16'],['ბაზისბანკი','#1c4276'],['BasisBank','#1c4276'],
 ['მ. თამარაშვილი   3','#175a91'],['მ. თამარაშვილი   1','#175a91'],['ი. ჭავჭავაძე   74','#175a91'],['ი. ჭავჭავაძე   75','#175a91']
];
function marketPaint(){
 const rand=rng(10472);
 bake('avMarket',2048,2048,c=>{
  const rect=(t,x,y,w,h)=>{c.fillStyle=t;c.fillRect(x,y,w,h)};
  const oval=(t,x,y,w,h)=>{c.fillStyle=t;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()};
  const poly=(t,...a)=>{c.fillStyle=t;c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();c.fill()};
  const grad=(a,b,x,y,X,Y)=>{const g=c.createLinearGradient(x,y,X,Y);g.addColorStop(0,a);g.addColorStop(1,b);return g};
  const label=(str,x,y,w,h,t='#fffaf2')=>{
   c.fillStyle=t;c.font='900 '+h+'px Arial, "DejaVu Sans", sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y,w)
  };
  const glow=(x,y,w,color)=>{
   const g=c.createRadialGradient(x,y,0,x,y,w);
   g.addColorStop(0,color);g.addColorStop(1,'#ffc65e00');rect(g,x-w,y-w,2*w,2*w)
  };
  storeBands.forEach(([str,bg,ink],i)=>{
   c.save();c.translate((i%4)*512,floor(i/4)*128);rect(bg,0,0,512,128);
   rect(grad('#ffffff26','#14090426',0,0,0,128),0,0,512,128);
   c.shadowColor='#16060a88';c.shadowBlur=4;c.shadowOffsetY=4;
   if(i===4||i===5){
    oval('#fbfff4',69,64,48,48);oval('#00683a',69,64,43,43);
    poly('#f8fff7',69,25,35,85,62,85,62,101,76,101,76,85,103,85);
    label(str,301,67,354,94)
   }else if(i===0||i===1){
    oval('#fff6dc',69,64,45,45);oval('#a11d2f',69,64,39,39);
    label('N',69,68,56,62);label(str,306,64,344,89)
   }else if(i===8||i===9||i===11){
    rect('#ec263e',31,32,18,62);rect('#fff7eb',54,32,11,62);
    label(str,279,66,397,i===11?62:85)
   }else if(i===12){
    for(const [x,y]of [[29,53],[47,35],[70,34],[88,52]])oval(ink,x,y,9,12);
    oval(ink,59,80,27,21);label(str,304,67,357,79,ink)
   }else label(str,256,65,464,str.length>12?63:82,ink);
   c.restore()
  });
  // Colour from the street breaks up the bright interior. Keep the lower
  // glass transparent enough to read the produce and the counter displays.
  for(let i=0;i<8;i++){
   c.save();c.translate((i%4)*512,768+floor(i/4)*384);
   c.beginPath();c.rect(0,0,512,384);c.clip();
   const bank=i>=4&&i<=6,pet=i===7,day=i===1||i===3;
   rect(grad('#332d28','#c9b697',0,0,0,383),0,0,512,384);
   rect(bank?'#c1a789':'#b68858',35,72,442,214);
   poly(grad('#dccbb2','#554942',0,276,0,384),36,280,476,280,512,384,0,384);
   for(let n=0;n<=10;n++){
    const x=(n-5)*71;
    poly('#17192351',256+x,0,256+x*.57,74,260+x*.57,74,264+x,0);
    poly('#2b292449',256+x,384,256+x*.57,280,257+x*.57,280,258+x,384)
   }
   for(let row=0;row<3;row++)for(let k=0;k<4;k++){
    const x=53+k*134+(1.5-k)*15*row,y=18+row*23;
    const width=87-12*row;
    rect('#fff7d8',x-width/2,y,width,5);glow(x,y,46,'#ffedbc91')
   }
   if(bank){
    for(let k=0;k<32;k++)rect('#79554570',38+k*14,73,4,207);
    rect('#3a3331',51,98,176,133);rect('#e3343a',54,102,169,124);
    if(i===4)label('365',141,166,119,59);
    else{
     rect('#d7ddd5',60,109,154,111);rect('#516875',88,139,93,68);
     for(let k=0;k<12;k++)rect('#fcf5e7',64+12*k,111,2,106)
    }
    rect('#6b4f38',253,96,194,135);
    for(let k=0;k<4;k++){
     const x=266+k*46;
     rect(grad('#78989f','#43515a',0,98,0,220),x,104,39,111);
     rect('#d4c2aa',x+4,140,33,8)
    }
    rect('#372d28',54,232,408,8);rect('#ccab7b',54,240,408,56);
    for(const x of [101,239,375]){
     rect('#151e28',x-6,203,13,29);rect('#262631',x-38,176,76,42);
     rect('#51382e',x-21,289,4,39);rect('#51382e',x+24,289,4,39);
     rect(i===6?'#865334':'#ca1b29',x-28,249,60,45);rect('#581c1e',x-26,291,57,7)
    }
    rect('#e6d6c2',414,241,41,63);
    for(let j=0;j<16;j++)poly('#506444',433,243,rand(385,469),rand(181,238),rand(416,445),200)
   }else{
    const colors=['#bd3033','#d5a35d','#fbead5','#927244','#237d92','#c1852f','#8f252d','#627e37'];
    for(let col=0;col<3;col++){
     const x=31+col*152;rect('#2e2520',x,81,146,206);
     for(let j=0;j<4;j++){
      const y=130+j*48;
      rect(day?'#d1e3de':'#ffdfa0',x+2,y,144,4);
      rect('#75543d',x+2,y+5,144,6);
      for(let p=0;p<9;p++){
       const u=x+6+p*15,w=rand(9,14),h=rand(23,36);
       const color=colors[floor(rand(0,colors.length))];
       rect(color,u,y-h,w,h);rect('#f7e7ceab',u+1,y-h*.68,w-1,7);
       if(j===0||j===2){rect(color,u+w*.33,y-h-5,w*.38,6);rect('#fff7da',u+w*.32,y-h-7,w*.39,3)}
       rect('#200e0039',u,y-h,2,h);rect('#ffdc76',u+2,y+4,8,5)
      }
     }
    }
    if(pet){
     rect('#0e665e',93,105,326,61);label('Zoo Shop',256,137,237,44);
     for(let k=0;k<5;k++){
      const x=36+k*89;
      poly(colors[k],x,319,x+8,214,x+69,214,x+78,319);oval('#f7e6c8',x+38,253,24,24);
      oval('#694135',x+38,252,12,11);oval('#392824',x+27,245,6,10);oval('#392824',x+49,245,6,10)
     }
    }else if(i%2===0){
     for(let k=0;k<4;k++){
      const x=20+k*119;
      for(let row=0;row<2;row++){
       const y=238+row*52;
       rect('#483126',x,y,114,49);
       for(let n=0;n<49;n++){
        const X=x+rand(8,106),Y=y+rand(4,35);
        oval(['#d54422','#92ad35','#e78a16','#e4c64f'][(k+row+i)%4],X,Y,7,7);
        oval('#ffffd943',X-2,Y-3,3,2)
       }
       rect('#a77545',x,y+38,114,8);rect('#fff6ce',x+39,y+31,35,15)
      }
     }
    }else{
     rect('#252e35',301,106,151,147);rect('#fff1cc',306,111,141,137);
     rect(i===1?'#ad1730':'#d22f21',312,116,129,37);
     label(i===1?'ნიკორა':'SPAR',375,134,112,26);
     for(let j=0;j<5;j++)oval(['#fec845','#a12024','#88a32e'][j%3],333+21*j,187+13*sin(j*1.7),16,17);
     rect('#257155',314,219,122,21);
     rect('#694437',31,267,181,11);rect('#b6a286',33,278,177,36)
    }
   }
   if(bank){
    const src=art.facades;
    c.save();c.translate(512,0);c.scale(-1,1);c.globalAlpha=i===6?.57:.34;
    c.drawImage(src,src.width*(i===4?.51:i===5?.66:.785),src.height*.53,src.width*.182,src.height*.193,0,0,512,384);
    c.restore();
    rect(grad('#0826358c','#0a343e68',0,0,0,382),0,0,512,384);
    for(let y of [98,169,252]){
     rect('#0d20255e',0,y-2,512,6);rect('#f8fcf575',0,y,512,1.8);
     for(const x of [12,247,260,499])rect('#e3e7deda',x,y-1,5,5)
    }
    if(i===6){
     rect('#12303842',0,0,512,384);
     for(let y=20;y<145;y+=8)rect('#c9ced35c',0,y,512,2)
    }
   }else{
    c.save();c.globalAlpha=.145;c.drawImage(art.facades,645,694,486,317,0,0,512,384);c.restore();
    rect(grad('#122c3b4b','#1634491c',0,0,0,383),0,0,512,384)
   }
   rect(grad('#accde62f','#0d3c541a',0,0,0,342),0,0,512,384);
   for(let n=0;n<4;n++)poly('#c2e7ff19',-126+188*n,384,15+188*n,0,79+188*n,0,-62+188*n,384);
   for(let n=0;n<9;n++){
    const u=n*64-15,y=rand(92,168);
    rect('#1a355022',u,y,48,190);for(let j=0;j<5;j++)rect('#f7e1c21c',u,y+14+j*32,46,9)
   }
   c.restore()
  }
  for(let i=0;i<4;i++){
   c.save();c.translate(i*512,1536);
   const accent=['#d6293e','#157ab3','#ee621a','#2d8596'][i];
   rect('#333d46',0,0,512,512);
   rect(accent,0,0,512,97);
   label(['LIBERTY    ATM','TBC    ATM','BOG     ATM','BasisBank'][i],256,50,429,58);
   rect('#151b20',38,122,318,215);
   rect(grad('#32475f','#3a95a2',0,139,0,311),68,145,259,167);
   label('GEL',192,203,156,52);label('₾',190,269,102,48);
   for(let j=0;j<4;j++){
    rect('#e6d8bb',44,158+j*38,19,18);rect('#e6d8bb',333,158+j*38,19,18);
    for(let k=0;k<3;k++)rect(k===2?accent:'#867c76',393+k*29,157+j*31,23,22)
   }
   rect('#1e282e',92,396,319,57);rect('#c3c7bb',96,409,310,9);rect('#77ec80',149,431,214,8);c.restore()
  }
 });
 // Hanging Virginia creeper on the Liberty fascia. Transparent clusters
 // allow glimpses of the mullions through the foliage.
 bake('avIvy',256,512,c=>{
  const r=rng(12211);
  c.clearRect(0,0,256,512);
  for(let j=0;j<27;j++){
   const x=r(12,244),end=j%4===0?r(419,492):r(80,400)*(1-.65*abs(x-128)/128);
   const path=y=>x+sin(j*.98+y*.033)*9+cos(y*.05)*4;
   c.beginPath();c.moveTo(x,0);
   for(let y=0;y<end;y+=5)c.lineTo(path(y),y);
   c.lineWidth=2.1;c.strokeStyle='#514124';c.stroke();
   for(let y=0;y<end;y+=r(6,15)){
    c.save();c.translate(path(y),y);c.rotate(r(-1,1));
    c.fillStyle=['#1e3517','#384921','#506c25','#697634','#88a339','#9ba34a'][floor(r(0,6))];
    c.beginPath();c.ellipse(2,6,r(4,9),r(9,17),0,0,TAU);c.fill();
    c.fillStyle='#e5ed9557';c.fillRect(3,2,1,13);c.restore()
   }
  }
 },true)
}
function marketPrint(b,o,id,x,y,z,w,h,side=0){
 const s=id<24?128:id<32?384:512;
 const u=id%4*.25,top=id<24?floor(id/4)*128:id<32?768+floor((id-24)/4)*384:1536;
 const v=1-(top+s)/2048,p=(i,k)=>side?o.at(x,y+k*h,z+side*i*w*.5):o.at(x+i*w*.5,y+k*h,z);
 b.quad('avMarket',p(-1,0),p(1,0),p(1,1),p(-1,1),u+.0015,v+.0015,u+.2485,v+s/2048-.0015,1.12)
}

// Street-facing frames use negative local depth, with verticals referenced
// to the pavement at the entrance and extended down over terrain changes.
function retailMachine(b,o,u,d,type){
 const y=feet(o,u,d),{box}=o;
 const col=['avRed','avBlue','avOchre','avAqua','avOchre'][type];
 box('avInk',u,y-.13,d,1.36,2.81,.76);
 box(col,u,y+.03,d-.09,1.22,2.34,.72);
 box('avSteel',u,y+.71,d-.41,1.07,1.46,.26);
 if(type===4){
  box('avInk',u,y+.86,d-.552,1,1.22,.036);
  marketPrint(b,o,17,u,y+1.78,d-.594,.965,.23);
  o.face('avGlass2',u-.34,u+.34,y+1.13,y+1.69,d-.595,.12,.13)
 }else marketPrint(b,o,32+type,u,y+.86,d-.554,.977,1.21);
 box('avSilver',u,y+.779,d-.547,.96,.092,.32);
 box(col,u,y+2.44,d-.271,1.54,.19,1.03);
 box('avGlow',u,y+2.413,d-.71,1.21,.035,.069)
}
function marketBlade(b,o,u,y,d,id){
 const {box}=o;
 box('avInk',u,y+.22,d+.83,.08,.109,.91);
 box('avInk',u,y-.09,d,.221,1.16,2.86);
 for(let s of [-1,1])marketPrint(b,o,id,u+s*.12,y,d,2.78,.98,s)
}
function shopDoor(b,o,x,y,d,w,h,trim){
 const {box,face}=o;
 box('avInk',x,y-.44,d,w+.24,h+.49,.22);
 for(const s of [-1,1]){
  const u=x+s*w*.25;
  face('avGlass0',u-w*.243,u+w*.243,y,y+h-.13,d-.128,.19,.356,.77);
  box('avSteel',x+s*w*.5,y-.15,d-.14,.116,h+.15,.16);
  box('avSilver',x+s*.12,y+.81,d-.169,.039,.889,.09);
  box(trim,u,y+1.18,d-.142,w*.49,.08,.024);
  box('avCream',u,y+1.25,d-.148,w*.49,.022,.026)
 }
 box('avSteel',x,y+h-.14,d-.191,w+.18,.16,.26);
 box('avGlow',x,y+h-.16,d-.28,w-.24,.047,.077);
 box('avRubber',x,y+.104,d-.78,w+.18,.03,1.1)
}
function grocery(b,o,w,nikora,lite,openAllDay=false){
 const {box,face}=o,half=w*.5,id=nikora?0:4,y=feet(o,0,0),h=3.13;
 const trim=nikora?'avRed':'avPine';
 box('avInk',0,y-.98,.21,w,5.29,.69);
 const door=2.68;
 for(const s of [-1,1]){
  const x=s*(half+door*.5)*.5,span=half-door*.5;
  marketPrint(b,o,(nikora?24:26)+(s===1?1:0),x,y-.115,-.168,span-.1,h+.12);
  box('avSteel',x,y-.8,-.19,span,1.06,.22);
  const n=max(2,Math.round(span/1.98));
  for(let j=0;j<=n;j++){
   const k=x-span*.5+j*span/n;
   box('avInk',k,y-.37,-.242,.098,h+.41,.17);
   if(!lite)box('avSilver',k+.032,y+.09,-.336,.014,h-.1,.022)
  }
  box('avInk',s*half,y-.64,-.21,.253,4.94,.62);
  box('avGlow',x,y+h-.1,-.32,span-.23,.064,.11);
  if(!lite)for(const a of [.61,1.32])box('avSteel',x,y+a,-.388,.08,.07,.093)
 }
 shopDoor(b,o,0,y,-.167,door,3.14,trim);
 box(trim,0,y+h,-.375,w+.27,1.19,.86);
 const section=w*.5;
 for(let s of [-1,1])marketPrint(b,o,id+(s>0?1:0),s*section*.5,y+h+.025,-.82,section+.013,1.15);
 box('avInk',0,y+4.31,-.42,w+.43,.203,1.21);
 box('avGlow',0,y+4.301,-.97,w+.32,.05,.052);
 box(trim,0,y+3,-.935,w+.282,.127,.25);
 marketBlade(b,o,half-.048,y+3.21,-2.048,nikora?1:5);
 if(nikora){
  box('avInk',0,y+2.49,-.356,2.68,.52,.28);
  marketPrint(b,o,2,0,y+2.512,-.509,2.61,.475)
 }else if(openAllDay){
  box('avPine',0,y+2.46,-.319,2.67,.575,.29);
  marketPrint(b,o,6,0,y+2.47,-.484,2.57,.549)
 }
 // A small trolley return with tubular rails and nested wire baskets.
 if(!lite){
  const x=-half+1.16,d=-1.09,Y=feet(o,x,d)+.13;
  for(const s of [-1,1]){
   box('avSteel',x,Y+.48,d+s*.413,1.97,.055,.065);
   for(const f of [-1,1])box('avSteel',x+f*.91,Y,d+s*.413,.063,.48,.061)
  }
  for(let k=0;k<3;k++){
   const X=x-.28+k*.31;
   box('avSteel',X,Y+.39,d,.83,.046,.55);
   box('avSteel',X+.416,Y+.25,d,.039,.69,.47);
   box(trim,X+.439,Y+.91,d,.069,.08,.67);
   for(let s of [-1,1]){
    for(let n=0;n<4;n++)box('avSilver',X,Y+.44+n*.114,d+s*.26,.83,.034,.045);
    for(let a of [-1,1]){
     box('avSteel',X+a*.406,Y+.105,d+s*.26,.043,.696,.045);
     box('avRubber',X+a*.406,Y+.018,d+s*.26,.106,.133,.069)
    }
   }
  }
 }
}
function libertyEntrance(b,lite,front){
 // The glass two-floor podium sits on the north face of Liberty Tower.
 const o=front,{at,box,face}=o;
 const y=feet(o,0,0),h=6.91;
 forecourt(b,o,-24.8,24.8,-7.1,.46);
 box('avGlass1',0,y-1.43,1.82,front.w,h+1.55,3.65);
 for(let k=-4;k<=4;k++){
  const u=(front.w/9)*k;
  marketPrint(b,o,[30,29,28,30,29,29,30,29,30][k+4],u,y-.063,-.033,5.38,3.42);
  if(k%3!==0)marketPrint(b,o,k===1||k===-2?29:30,u,y+3.377,-.033,5.38,3.42);
  else face('avGlass0',u-2.69,u+2.69,y+3.377,y+6.797,-.033,.262,.326,.83);
  for(let d of [1.39,2.58,4.84,5.93])box('avSilver',u,y+d,-.098,5.38,.021,.049,.93);
  box('avSteel',u,y+3.277,-.087,5.38,.22,.25);
  box('avCream',u,y+3.34,-.245,5.38,.063,.166);
  box('avSteel',u,y-1,-.12,5.379,.97,.23);
  for(let s of [-1,0,1]){
   box('avSilver',u+s*2.69,y-.8,-.136,.091,h+.82,.18);
   if(!lite)box('avGlow',u+s*2.69,y+3.57,-.241,.024,3.08,.022)
  }
 }
 box('avInk',0,y+h,-.15,49.66,1.57,1.66);
 box('avSteel',0,y+h+1.52,-.22,49.96,.169,1.79);
 box('avGlow',0,y+h-.036,-.969,49.37,.074,.087);
 marketPrint(b,o,9,-12.03,y+h+.07,-1.012,8.02,1.41);
 marketPrint(b,o,8,12.19,y+h+.07,-1.012,8.08,1.41);
 for(let s of [-1,1]){
  box('avInk',24.47*s,y+h,1.58,.42,1.57,5.18);
  marketPrint(b,o,9,s*24.7,y+h+.12,1.58,4.83,1.24,s)
 }
 // The planting line breaks around the raised signs. Keep the foliage
 // fragmented so it casts small individual shadows on the shop windows.
 const rand=rng(740365);
 for(let j=-24;j<=24;j++){
  const v=j+.14*sin(j*14.3);
  box('avGreen',v,y+h+1.57,-.73,1.084,rand(.16,.45),.74,rand(.63,1.12));
  if(abs(abs(j)-12)<4.24||rand()<.23)continue;
  const length=rand(.83,2.81),w=rand(.61,1.31),y0=y+h+1.92;
  face('avIvy',v-w*.5,v+w*.5,y0-length,y0,-1.184+(j%4)*.045,1,1,rand(.72,1.24))
 }
 // A projecting entry portal, red service lobby and 365 signage.
 const entry=14.16;
 box('avInk',entry,y-.55,-.21,9.04,5.26,.34);
 for(let s of [-1,1]){
  marketPrint(b,o,s===-1?29:30,entry+3.12*s,y+.023,-.43,2.37,3.45);
  box('avSteel',entry+4.39*s,y-.37,-.61,.34,5.14,.84);
  box('avRed',entry+4.31*s,y+.06,-1.046,.063,4.36,.061)
 }
 shopDoor(b,o,entry,y,-.391,3.85,3.58,'avRed');
 box('avInk',entry,y+3.45,-.62,8.94,1.41,.76);
 marketPrint(b,o,11,entry,y+3.49,-1.022,8.75,1.29);
 box('avSteel',entry,y+4.83,-1.39,9.61,.204,2.91);
 box('avGlow',entry,y+4.79,-2.73,8.88,.051,.092);
 for(const u of [-3.49,3.49])box('avSteel',entry+u,y-.71,-2.46,.13,5.54,.12);
 shopDoor(b,o,4.86,y,-.32,3,3.29,'avRed');
 for(let side of [-1,1])box('avRed',4.86+side*1.61,y-.56,-.47,.34,5.34,.81);
 box('avRed',4.86,y+3.25,-.47,3.58,1.57,.81);
 marketPrint(b,o,10,4.86,y+3.34,-.91,3.41,1.32);
 retailMachine(b,o,21.78,-.664,0);
 marketPrint(b,o,22,20.53,y+3.64,-.23,3.87,.92);
 marketBlade(b,o,19.23,y+4.1,-2.018,9);
 for(let u of [-19,-12,-6,.5,7.5]){
  const Y=feet(o,u,-1.53);
  box('avStone',u,Y-.025,-1.53,3.46,.714,.856);
  box('avGreen',u,Y+.688,-1.53,3.32,.381,.789,.81);
  if(!lite)for(let i=-2;i<=2;i++)box('avGreen',u+i*.52,Y+1.014,-1.53,.481,.166+.134*sin(i),.561,.96)
 }
}

// Keep trunks out of the shop windows on both levels of detail.
function shopSightline(x,z){
 return x< -790&&x> -803&&z>309&&z<323||
        x< -974&&x> -1005&&z>207&&z<219||
        x< -1446&&x> -1459&&z>179&&z<191
}

// Small units keep their own window spacing and materials. Addresses mark
// the entrance, not the centre of a parcel or the adjoining lane.
function highStreetUnit(b,o,w,sign,windowId,lite){
 const {box}=o,half=w/2,y=feet(o,0,-.3);
 const col=sign===18?'avBlue':sign===12?'avAqua':'avPine';
 box('avInk',0,y-.76,.18,w,4.87,.7);
 const door=sign===18?0:-half+1.6;
 for(const [left,right] of [[-half,door-1.16],[door+1.16,half]]){
  const span=right-left,u=(left+right)*.5;
  if(span<1)continue;
  marketPrint(b,o,windowId,u,y+.02,-.2,span-.06,3);
  box(col,u,y-.55,-.21,span,.822,.29);
  const n=Math.ceil(span/2.25);
  for(let i=0;i<=n;i++)box('avSteel',left+i*span/n,y-.21,-.25,.113,3.29,.201);
  if(!lite)box('avGlow',u,y+2.94,-.31,span,.038,.098)
 }
 shopDoor(b,o,door,y,-.24,2.27,3.01,col);
 box(col,0,y+3.01,-.32,w,1.11,.92);
 if(sign===12||sign===18){
  for(let s of [-1,1])marketPrint(b,o,sign+(s===-1?1:0),s*half*.5,y+3.055,-.804,half,1.035)
 }else marketPrint(b,o,sign,0,y+3.055,-.804,w,1.035);
 box('avSteel',0,y+4.114,-.35,w+.08,.151,1.12);
 if(sign===18||sign===12)marketBlade(b,o,-half+.41,y+3.11,-1.97,sign===18?19:12)
}

// Projecting balconies and sunshades on the upper storeys of the actual
// apartment footprints. Step each bay with the slope of Tamarashvili.
function streetBalconies(b,x,z,a,n,lite){
 const o=avenuePart(b,x,z,a),{box,face}=o,rand=rng(n*524);
 for(let k=0;k<n;k++){
  const u=(k-(n-1)*.5)*4.1;
  for(let j=0;j<4;j++){
   const y=feet(o,u,0)+4.84+j*3.05;
   if((k+1)%3===0){
    if(!lite&&rand()<.51){
     box('avCream',u+1.07,y+.29,-.21,.89,.58,.51,.84);
     box('avSteel',u+1.2,y+.346,-.477,.48,.457,.048)
    }
    continue
   }
   const enclosed=rand()<.26;
   box('avStone',u,y,-.52,3.98,.204,1.63,rand(.81,1));
   face('avGlass0',u-1.38,u+1.38,y+.152,y+2.64,-.146,.31,.31,.81);
   box('avCream',u+.38,y+.193,-.158,.098,2.48,.102);
   const mat=enclosed?'avCream':k%4===0?'avTan':'avStone';
   box(mat,u,y+.199,-1.153,3.96,.69,.18,.87);
   box('avSteel',u,y+1.081,-1.153,3.96,.066,.09);
   for(let s of [-1,1])box(mat,u+1.928*s,y+.172,-.596,.115,enclosed?2.96:.94,1.196);
   if(enclosed){
    face('avGlass2',u-1.91,u+1.91,y+.88,y+3.05,-1.155,.23,.292,.785);
    box('avCream',u,y+.88,-1.2,.076,2.19,.09)
   }else if(!lite){
    for(let s of [-1,0,1])box('avSteel',u+1.47*s,y+.87,-1.151,.063,.246,.069);
    if(rand()<.32){
     box('avOchre',u+.7,y+.82,-.977,.96,.23,.27,.65);
     for(let s of [-1,0,1])box('avGreen',u+.7+s*.27,y+1,-1,.34,rand(.19,.49),.39,rand(.74,1.1))
    }
   }
  }
 }
}
// A node gives a shop's position, not its leased floor area. Set the
// display on the closest point on the measured wall, clamping to its ends.
function entranceOn(b,id,A,B,width){
 const [,x,z]=VakeMap.premises[id],dx=B[0]-A[0],dz=B[1]-A[1],w=hypot(dx,dz);
 const u=clamp(((x-A[0])*dx+(z-A[1])*dz)/w,width*.5+.13,w-width*.5-.13);
 return avenuePart(b,A[0]+(dx*u+dz*.32)/w,A[1]+(dz*u-dx*.32)/w,atan2(-dz,dx))
}
function retailBlock(b,i,j,lite){
 const mine=(x,z)=>floor(x/112)===i&&floor(z/112)===j;
 if(mine(-794,320)){
  const o=entranceOn(b,10824498805,[-804.9,326.4],[-772.1,308.1],14.52);
  forecourt(b,o,-10.6,24.72,-6.64,.32);
  grocery(b,o,14.52,true,lite);
  retailMachine(b,o,-2.52,-.73,2);
  marketPrint(b,o,20,8.94,2.68,-.248,2.58,.68);
  streetBalconies(b,-788.7,316.9,.51,9,lite)
 }
 if(mine(-733,286)){
  const o=entranceOn(b,10824498705,[-772.1,308.1],[-726.4,282.5],11.33);
  forecourt(b,o,-42.48,8.05,-6.39,.34);
  grocery(b,o,11.33,false,lite,true);
  retailMachine(b,o,-2.98,-.76,4);
  marketPrint(b,o,21,-7.27,2.51,-.269,2.64,.69);
  streetBalconies(b,-749.46,295.01,.511,12,lite)
 }
 if(mine(-758,300)){
  const o=avenuePart(b,-758.69,300.13,.511);
  highStreetUnit(b,o,8.7,12,31,lite);
  retailMachine(b,o,5.8,-.74,1);
  marketPrint(b,o,16,5.8,2.65,-.47,1.86,.52);
 }
 if(mine(-678,271)){
  const o=avenuePart(b,-678.83,270.26,.452);
  highStreetUnit(b,o,11.46,18,29,lite);
  retailMachine(b,o,-9.9,-.66,3)
 }
 if(mine(-1456.08,185)){
  const o=entranceOn(b,4479153094,[-1454.3,175.5],[-1462.8,214.4],12.65);
  forecourt(b,o,-8.38,10,-5.92,.4);
  grocery(b,o,12.65,true,lite);
  retailMachine(b,o,-3.11,-.83,1);
  marketPrint(b,o,23,8.93,2.41,-.27,2.65,.66)
 }
}

