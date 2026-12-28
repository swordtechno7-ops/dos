
"use strict";
// Periodic value noise. All octaves wrap so height and roughness agree across tiles.
function surfaceNoise(w,h,cols,rows,rand){
 const table=Float32Array.from({length:cols*rows},()=>rand(-1,1));
 const f=new Float32Array(w*h);
 for(let y=0,i=0;y<h;y++){
  const b=y*rows/h,t=smooth(0,1,b-floor(b)),j=floor(b)*cols,k=(j+cols)%(cols*rows);
  for(let x=0;x<w;x++,i++){
   const a=x*cols/w,m=floor(a),n=(m+1)%cols,u=smooth(0,1,a-m);
   f[i]=mix(mix(table[j+m],table[j+n],u),mix(table[k+m],table[k+n],u),t)
  }
 }
 return f
}
function conditionSurfaces(physical){
 // Albedo starts with the baked aggregate and mineral swatches. Build the
 // wetness, sediment bands, polish, grit and height fields together.
 const rand=rng(4655);
 for(const kind of ['road','rock','steel']){
  const metal=kind==='steel',rock=kind==='rock';
  const w=metal?512:1024,h=metal?128:rock?1024:2048;
  const source=tex[kind].canvas;
  const base=metal?canvasOf(w,h):source,ctx=base.getContext('2d',{willReadFrequently:true});
  const px=ctx.getImageData(0,0,w,h),data=px.data;
  const relief=new Float32Array(w*h),grit=new Uint8Array(w*h);
  const wide=surfaceNoise(w,h,metal?3:7,metal?7:17,rand);
  const fine=surfaceNoise(w,h,metal?21:59,metal?63:99,rand);
  const dust=surfaceNoise(w,h,metal?72:254,metal?90:319,rand);
  for(let y=0,i=0;y<h;y++){
   const v=y/h;
   for(let x=0;x<w;x++,i++){
    const u=x/w,j=i*4,r=data[j],g=data[j+1],b=data[j+2];
    const a=wide[i],f=fine[i],d=dust[i],n=rand(-1,1);
    if(metal){
     const pits=smooth(.76,1,n)*max(0,f);
     const al=186+a*12+f*13+d*4+n*6-pits*66;
     data[j]=al;data[j+1]=al+5;data[j+2]=al+11;data[j+3]=255;
     grit[i]=96+30*f+13*n+pits*56;
     relief[i]=.026*d+.045*n-.12*pits
    }else if(rock){
     const band=TAU*(v*11+u*1+a*.175+.026*f+.016*d+.27*sin(u*TAU));
     const layer=sin(band),crack=smooth(.62,.995,-layer-.06*f);
     const ochre=sin(.36363636*band+u*TAU*1.63636);
     // Fractured bedding crosses the sedimentary layers at irregular angles.
     const split=smooth(.86,1,cos(6*TAU*u+v*TAU+.98*a+.35*f+.06*d));
     const l=.78+.174*a+.131*f+.048*layer+.052*d-.154*crack-.21*split;
     data[j]=r*l+12+9*ochre;data[j+1]=g*l+6+6*ochre;data[j+2]=b*l+5;
     relief[i]=(r+g+b)*.0028+f*.39+layer*.258-crack*.325+d*.1-split*.73;
     grit[i]=201+24*f+20*n
    }else{
     const edge=smooth(.414,.506,abs(u-.5)+.007*f+.005*d);
     const path=sin(u*TAU*2)**2;
     const polish=smooth(.31,.95,path+f*.15);
     const wet=smooth(.29,.66,a+.19*f+.083*d+.027*n)*(.53+.47*polish)*(1-edge);
     const gravel=edge*smooth(-.38,.34,d+.54*n);
     const light=1.08-.095*polish-.29*wet+.079*f+.06*d;
     const chip=(n*8+f*3+gravel*55);
     data[j]=r*light+chip+8;data[j+1]=g*light+chip*.91+5;data[j+2]=b*light+chip*.75+1;
     const stripe=smooth(140,205,g);
     relief[i]=(.22*n+.11*f+.1*d+g*.0015)*(1-.77*wet)+gravel*.62+.18*stripe;
     grit[i]=210-147*wet-27*polish+15*d+17*n+13*stripe
    }
   }
  }
  ctx.putImageData(px,0,0);
  if(!physical)continue;
  const normal=new Uint8Array(4*w*h),rough=new Uint8Array(4*w*h);
  for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++){
   const j=i*4,dx=relief[y*w+((x-1)&(w-1))]-relief[y*w+((x+1)&(w-1))];
   const dy=relief[((y+1)&(h-1))*w+x]-relief[((y-1)&(h-1))*w+x];
   const length=127/sqrt(1+dx*dx+dy*dy);
   normal[j]=128+dx*length;normal[j+1]=128+dy*length;normal[j+2]=128+length;normal[j+3]=255;
   rough[j]=rough[j+1]=rough[j+2]=grit[i];rough[j+3]=255
  }
  tex[kind].surface={base,w,h,normal,rough}
 }
}

