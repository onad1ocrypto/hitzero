import * as T from 'three';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const hash=(a,b)=>{let n=Math.imul(a+4127,1597334677)^Math.imul(b+8129,2107510519);n=Math.imul(n^(n>>>17),1640531527);return (n>>>0)/4294967296};
const blend=(a,b,t)=>a+(b-a)*t;
const eased=t=>t*t*(3-2*t);
const mod=(x,n)=>((x%n)+n)%n;
const frac=x=>x-Math.floor(x);
function noise(x,y,p=1000,py=p){
 const i=Math.floor(x),j=Math.floor(y),s=eased(frac(x)),t=eased(frac(y));
 const f=(a,b)=>hash(mod(a,p),mod(b,py));
 return blend(blend(f(i,j),f(i+1,j),s),blend(f(i,j+1),f(i+1,j+1),s),t)
}
function fractal(x,y,n){
 return (noise(x*4,y*4,4)*.45+noise(x*12,y*12,12)*.26+noise(x*35,y*35,35)*.16+noise(x*n,y*n,n)*.09+noise(x*173,y*173,173)*.04)
}
const sources=new Map(), mats=new Map();
const palettes={
 earth:[159,143,94],bark:[141,114,79],fern:[131,169,93],pool:[101,140,116],stone:[146,147,123],cobble:[151,146,128],wall:[154,152,135],silt:[77,88,73],crumb:[248,192,116],crust:[190,122,67],cloth:[129,163,149],wool:[235,225,222],fleece:[242,242,247],snow:[223,237,250],packed:[193,208,217],granite:[205,119,113],jelly:[155,202,226],leather:[161,125,91],metal:[184,157,109],roof:[91,96,96]
};
export function materialTexture(kind){
 if(sources.has(kind))return sources.get(kind);
 if(typeof document==='undefined')return null;
 const N=kind==='cobble'||kind==='earth'?544:kind==='wall'||kind==='crumb'||kind==='bark'?384:192;
 const c=document.createElement('canvas');c.width=c.height=N;
 const ctx=c.getContext('2d');if(!ctx?.createImageData)return null;
 const rgba=ctx.createImageData(N,N),a=rgba.data;
 const mat=palettes[kind]??palettes.cobble;
 for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k+=4){
   const u=x/N,v=y/N, f=fractal(u,v,84), p=noise(u*53,v*53,53), grit=hash(x,y)-.5;
   let shade=.59+f*.66+grit*.091,green=0,red=0,blue=0;
   if(kind==='cobble'||kind==='wall'){
      const rows=kind==='wall'?7:5,columns=kind==='wall'?4:5;
      const iny=v*rows+.11*(p-.5),row=Math.floor(iny),inx=u*columns+(row%2)*.43+.158*(p-.5);
      const col=Math.floor(inx),bdx=Math.min(frac(inx),1-frac(inx)),bdy=Math.min(frac(iny),1-frac(iny));
      const edge=Math.min(bdx,bdy),tile=hash(mod(col,columns),mod(row,rows));
      const moss=clamp((noise(u*17+4,v*17,17)*.64+noise(u*45,v*45,45)*.36-.52)*2.1);
      const seam=kind==='wall'?.025:.026;
      if(edge<seam){shade=shade*.39+f*.23;green+=moss*12;}
      else {shade=(.78+tile*.29)*(.57+f*.81)+(.65-Math.min(1,edge*39))*.107;
        const damp=clamp((noise(u*8-2,v*8+3,8)*.80+p*.20-.57)*3.75);
        shade-=damp*.19;
        if(edge<seam*4.2||moss>.65){green+=moss*16;red-=moss*17;blue-=moss*35}
        if(p<.13&&hash(x>>2,y>>1)>.49)shade-=.18;
      }
   }else if(kind==='bark'){
      const tall=noise(u*33,v*6,33,6)*.48+noise(u*77,v*14,77,14)*.29+noise(u*134,v*19,134,19)*.18+p*.05;
      shade=.49+tall*.89+f*.19+grit*.062;
      const slit=Math.abs(noise(u*27+.41*Math.cos(v*6.283),v*4,27,4)-.48);
      if(slit<.026)shade-=.16;
      const moss=clamp((noise(u*9,v*8,9,8)*.54+p*.21+f*.25-.48)*3.02);
      green+=moss*18;red-=moss*22;blue-=moss*15;
   }else if(kind==='earth'){
      const moss=clamp((noise(u*7,v*7,7)*.61+noise(u*18,v*18,18)*.39-.52)*3.6);
      shade=.57+f*.67+grit*.11;
      green+=moss*29;red-=moss*24;blue-=moss*5;
      let x0=Math.floor(u*47),y0=Math.floor(v*42),coin=hash(mod(x0,47),mod(y0,42));
      if(coin>.44){let lx=frac(u*47)-.5,ly=frac(v*42)-.5,a=coin*6.283;
       const s=Math.sin(a),c=Math.cos(a),X=lx*c+ly*s,Y=-lx*s+ly*c,sz=.16+(coin-.44)*.36;
       if((X/sz)**2+(Y/(sz*.36))**2<1){shade+=.21+coin*.08;red+=23;green-=5;blue-=13;if(Math.abs(Y)<.013){red+=7;green+=8}}
      }
      if(p<.14)shade-=.15;
   }else if(kind==='fern'){
      const ribs=Math.abs(Math.sin(v*57.6+Math.abs(u-.5)*8));
      shade=.59+f*.57+ribs*.10+grit*.041;
      green+=10;if(Math.abs(u-.5)<.018){red+=15;green+=22}
   }else if(kind==='stone'){
      shade=.61+f*.65+grit*.067;
      const moss=clamp((noise(u*13,v*13,13)*.71+p*.29-.45)*2.82);
      red-=moss*24;green+=moss*13;blue-=moss*29;
      if(p<.21)shade-=.10;
   }else if(kind==='pool'){
      const r=Math.sin((v*5+u*.77+noise(u*5,v*5,5)*.17)*6.283);
      shade=.71+f*.49+r*.086;blue+=(1+r)*8;
   }else if(kind==='crumb'||kind==='crust'){
      // Gently toasted nooks: several scales of pores, crumb grain and deeply baked brown patches.
      const ridge=hash(x>>2,y>>2),pore=noise(u*78+4,v*78+4,78)*.60+p*.40;
      shade=.71+f*.51+grit*.10+(ridge>.91?.11:0);
      if(pore<.235)shade-=.38;else if(pore<.30)shade-=.19;
      const heat=clamp((noise(u*7+1,v*7+1,7)-.46)*1.9);red+=heat*9;green-=heat*17;blue-=heat*16;
   }else if(kind==='cloth'){
      const kh=(x%4===0?-.14:x%4===1?.066:.02)+(y%4===0?-.13:y%4===1?.06:.02);
      shade=.76+f*.41+kh;
   }else if(kind==='wool'){
      const knit=((x+Math.floor(y/3))%4===0?-.095:.032)+(y%4===0?-.079:.024);
      shade=.84+f*.23+knit+grit*.038;
   }else if(kind==='fleece'){
      shade=.88+f*.16+.088*noise(u*94,v*94,94)+grit*.07;
   }else if(kind==='snow'||kind==='packed'){
      const packed=kind==='packed',d=noise(u*11,v*15,11,15),ridge=.018*Math.cos(v*81+Math.sin(u*20)*2.5);
      shade=(packed?.85:.91)+f*.13+grit*.045+(packed?d*.14+ridge:.028*grit);
      red-=packed?2+d*4:2;blue+=d*3;
   }else if(kind==='granite'){
      const vein=Math.abs(noise(u*11,v*11,11)*.47+noise(u*21,v*21,21)*.38+p*.15-.495);
      shade=.62+f*.50+(vein<.017?.26:vein<.044?.105:0);
      if(p<.20)shade-=.22;
      green+=(vein<.021?16:3);
   }else if(kind==='jelly'){
      const wv=Math.sin((u*1.9+v*5+.18*noise(u*6,v*6,6))*Math.PI*2);
      shade=.82+f*.36+wv*.092;blue+=Math.max(0,wv)*12;
   }else if(kind==='metal'){
      shade=.83+f*.33+grit*.07+(x%6===1?.08:0)+(y%19===0?-.20:0);
   }else if(kind==='leather'){shade=.67+f*.50+grit*.106+(p<.21?-.19:0)}
   else if(kind==='silt'){shade=.62+f*.69;green+=18*clamp((f-.36)*2.8);red-=11*clamp((f-.40)*2.4);blue-=7*clamp((f-.40)*2.4)}
   else if(kind==='roof'){shade=.69+f*.66;red+=p*9;blue+=p*-7;}
   a[k]=clamp(mat[0]*shade+red,0,255);a[k+1]=clamp(mat[1]*shade+green,0,255);a[k+2]=clamp(mat[2]*shade+blue,0,255);a[k+3]=255;
 }
 ctx.putImageData(rgba,0,0);
 const tx=new T.CanvasTexture(c);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
 tx.userData.pixels=rgba.data;tx.userData.width=N;tx.userData.height=N;sources.set(kind,tx);return tx;
}
export function surface(kind,color=0xffffff,x=1,y=x,flags={}){
 const key=[kind,color,x,y,flags.metalness??0,flags.roughness??.84].join('|');
 let m=mats.get(key);if(m)return m;
 let t=materialTexture(kind);if(t&&(x!==1||y!==1)){
  const b=new T.CanvasTexture(t.image);b.wrapS=b.wrapT=T.RepeatWrapping;b.colorSpace=T.SRGBColorSpace;b.anisotropy=8;b.repeat.set(x,y);b.needsUpdate=true;
  // Share the typed pixel buffer with the CPU renderer.
  b.userData=t.userData;t=b;
 }
 m=new T.MeshStandardMaterial({color,map:t??null,bumpMap:t??null,bumpScale:flags.bump??(kind==='cobble'?.13:kind==='wall'?.075:.031),roughness:flags.roughness??.84,metalness:flags.metalness??0});
 mats.set(key,m);return m;
}
export function shinier(col,gloss=1){
 const key=col+':'+gloss;let m=mats.get(key);if(m)return m;
 m=gloss===0?new T.MeshBasicMaterial({color:col}):new T.MeshStandardMaterial({color:col,roughness:gloss===2?.285:.52,metalness:gloss===2?.09:.025,envMapIntensity:.48});mats.set(key,m);return m;
}

