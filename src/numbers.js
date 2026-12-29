
"use strict";
// Blue address plates: street name in Georgian and English, house number.
const plateCells=(()=>{
 const cells=new Map(),numbers=[...new Set(VakeNumbers.plates.map(p=>p[4]))];
 for(const p of VakeNumbers.plates){const k=floor(p[0]/CITY_TILE)*4096+floor(p[1]/CITY_TILE);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(p)}
 return {cells,numbers,index:new Map(numbers.map((n,i)=>[n,i])),rows:Math.ceil(VakeNumbers.names.length/4),lines:Math.ceil(numbers.length/16)}
})();
function numbersPaint(){
 const {numbers,rows,lines}=plateCells,all=rows+lines,font='Arial, "Noto Sans Georgian", "DejaVu Sans", sans-serif';
 bake('avNumbers',1024,all*36,(c,w,h)=>{
  c.fillStyle='#1b4a8c';c.fillRect(0,0,w,h);c.fillStyle='#fff';c.textBaseline='middle';
  VakeNumbers.names.forEach(([ka,en],i)=>{
   const x=i%4*256,y=floor(i/4)*36;c.textAlign='left';
   c.font='bold 17px '+font;c.fillText(ka,x+9,y+13,240);c.font='11px '+font;c.fillText(en,x+9,y+28,240)
  });
  numbers.forEach((n,i)=>{c.textAlign='center';c.font='bold 26px '+font;c.fillText(n,i%16*64+32,(rows+floor(i/16))*36+19,58)})
 })
}
function numberPlates(b,key){
 const {cells,index,rows,lines}=plateCells,all=rows+lines;
 for(const [x,z,a,street,n] of cells.get(key)||[]){
  const {at}=avenuePart(b,x,z,a),q=(l,r,u,v,w)=>{const U=u+w,V=1-(v+1)/all;b.quad('avNumbers',at(l,3.26,0),at(r,3.26,0),at(r,3.68,0),at(l,3.68,0),u+.0008,V+.001,U-.0008,V+1/all-.001,1.1)};
  const i=index.get(n);
  q(1.05,-.27,street%4/4,floor(street/4),.25);q(-.27,-.62,i%16/16,rows+floor(i/16),1/16)
 }
}
