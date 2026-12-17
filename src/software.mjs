// Perspective, textured CPU draw path for the same Three.js scene (no network or GPU required).
import * as T from 'three';
const m=new T.Matrix4(),n=new T.Matrix3(),vp=new T.Matrix4(),frustum=new T.Frustum();
const cache=new WeakMap(),colorCache=new WeakMap(),i0=new T.Vector3(),tmp=new T.Color();
const STRIDE=9;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function rgb(c){const a=c.getHex();return [(a>>16)&255,(a>>8)&255,a&255]}
export class SoftRenderer{
 constructor(canvas,maxPixels=6.45e5){this.maxPixels=maxPixels;this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:true});this.meshes=[];}
 setSize(w,h){
  const d=Math.min(window.devicePixelRatio||1,1.2,Math.sqrt(this.maxPixels/(w*h)));
  this.w=this.canvas.width=Math.max(1,Math.round(w*d));this.h=this.canvas.height=Math.max(1,Math.round(h*d));this.image=this.ctx.createImageData(this.w,this.h);this.rgba=this.image.data;this.z=new Float32Array(this.w*this.h)
 }
 render(scene,camera){
  if(!this.image)return;
  this.z.fill(Infinity);this.rgba.fill(0);camera.updateMatrixWorld();scene.updateMatrixWorld();
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(vp);
  const fog=scene.fog;this.fog=fog?.isFog?{near:fog.near,far:fog.far,col:rgb(fog.color)}:null;
  this.tint=scene.userData.trackTints??[1,1,1];
  const lamp=scene.userData.trackLantern;
  this.lamp=lamp?.intensity>0?{x:lamp.position.x,y:lamp.position.y,z:lamp.position.z,r2:lamp.distance**2,power:lamp.intensity/55}:null;
  const alpha=this.meshes;alpha.length=0;
  scene.traverseVisible(o=>{if(o.isMesh&&(o.frustumCulled===false||frustum.intersectsObject(o))){
   if(o.material?.transparent){alpha.push(o)}else this.draw(o,camera);
  }});
  alpha.sort((a,b)=>i0.setFromMatrixPosition(b.matrixWorld).distanceToSquared(camera.position)-i0.setFromMatrixPosition(a.matrixWorld).distanceToSquared(camera.position));
  for(const o of alpha)this.draw(o,camera);
  this.ctx.putImageData(this.image,0,0);
 }
 draw(o,camera){
  const g=o.geometry,mat=o.material;if(Array.isArray(mat)||!mat.color||!g?.attributes?.position)return;
  const pos=g.attributes.position.array, normal=g.attributes.normal?.array, uv=g.attributes.uv?.array, index=g.index?.array;
  const count=pos.length/3, w=this.w,h=this.h,dz=this.z, px=this.rgba;
  let memo=cache.get(g);if(!memo){memo=new Float32Array(count*STRIDE);cache.set(g,memo)}
  let col=colorCache.get(mat);if(!col){col=rgb(mat.color);colorCache.set(mat,col)}
  const map=mat.map?.userData,bitmap=map?.pixels, uRep=mat.map?.repeat?.x??1,vRep=mat.map?.repeat?.y??1;
  const range=this.fog,basic=mat.isMeshBasicMaterial,opacity=mat.transparent?mat.opacity:1;
  if(opacity<=.003)return;
  m.multiplyMatrices(vp,o.matrixWorld);n.getNormalMatrix(o.matrixWorld);
  const p=m.elements,s=n.elements,wm=o.matrixWorld.elements;
  const light=!basic&&this.lamp, lamp=!!light&&((light.x-wm[12])**2+(light.y-wm[13])**2+(light.z-wm[14])**2<(light.r2+280));
  const tint=basic?[1,1,1]:this.tint;
  for(let q=0,k=0,j=0;k<count;k++,q+=3,j+=STRIDE){
   let x=pos[q],y=pos[q+1],z=pos[q+2],hw=p[3]*x+p[7]*y+p[11]*z+p[15];
   memo[j+4]=hw;
   if(hw<.02){memo[j+3]=0;continue}
   const r=1/hw;
   memo[j]=w*.5*(1+(p[0]*x+p[4]*y+p[8]*z+p[12])*r);
   memo[j+1]=h*.5*(1-(p[1]*x+p[5]*y+p[9]*z+p[13])*r);
   memo[j+2]=(p[2]*x+p[6]*y+p[10]*z+p[14])*r;
   memo[j+3]=r;
   if(uv){memo[j+6]=uv[k*2]*r*uRep;memo[j+7]=(uv[k*2+1]*r)*vRep}
   let lx=0,ly=0,lz=0,d2=0;
   if(lamp){
    lx=light.x-(wm[0]*x+wm[4]*y+wm[8]*z+wm[12]);
    ly=light.y-(wm[1]*x+wm[5]*y+wm[9]*z+wm[13]);
    lz=light.z-(wm[2]*x+wm[6]*y+wm[10]*z+wm[14]);d2=lx*lx+ly*ly+lz*lz;
   }
   x=normal?.[q]??0;y=normal?.[q+1]??1;z=normal?.[q+2]??0;
   const xw=s[0]*x+s[3]*y+s[6]*z,yw=s[1]*x+s[4]*y+s[7]*z,zw=s[2]*x+s[5]*y+s[8]*z;
   const inv=1/(Math.hypot(xw,yw,zw)||1),nx=xw*inv,ny=yw*inv,nz=zw*inv;
   const key=Math.max(0,nx*-.50+ny*.71+nz*.49),rim=Math.max(0,nx*.48+ny*.41-nz*.71);
   const sp=Math.max(0,-.33*nx+.70*ny+.62*nz),high=sp*sp*sp*sp;
   memo[j+5]=basic?1:.653+.375*key+.14*rim+.085*ny+high*high*(.22-(mat.roughness??.9)*.13);
   if(lamp&&d2<light.r2){
    const aim=Math.max(0,(nx*lx+ny*ly+nz*lz)/Math.sqrt(Math.max(.04,d2)));
    const edge=1-d2/light.r2;
    memo[j+8]=Math.min(.92,light.power*(.30+aim*.70)*edge*edge*9.2/(3.9+d2));
   }else memo[j+8]=0;
  }
  const between=col[0]/255,betweenG=col[1]/255,betweenB=col[2]/255;
  const N=index?.length??count;
  const withFog=range&&mat.fog!==false;
  const farR=withFog?range.col[0]:0,farG=withFog?range.col[1]:0,farB=withFog?range.col[2]:0;
  const nearest=withFog?range.near:0,stepFog=withFog?1/(Math.max(1,range.far-range.near)):0;
  const writes=mat.depthWrite!==false, alpha=mat.transparent===true;
  for(let i=0;i<N;i+=3){
   const a=index?index[i]*STRIDE:i*STRIDE,b=index?index[i+1]*STRIDE:a+STRIDE,c=index?index[i+2]*STRIDE:a+2*STRIDE;
   // Terrace surfaces are tessellated, so eliminating a triangle crossing the rear plane does not slit the playable field.
   if(memo[a+3]===0||memo[b+3]===0||memo[c+3]===0)continue;
   const ax=memo[a],ay=memo[a+1],bx=memo[b],by=memo[b+1],cx=memo[c],cy=memo[c+1];
   const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax);if(area>=-1e-6&&mat.side!==T.DoubleSide||Math.abs(area)<1e-6)continue;
   const left=Math.max(0,Math.floor(Math.min(ax,bx,cx))),right=Math.min(w-1,Math.ceil(Math.max(ax,bx,cx)));
   const top=Math.max(0,Math.floor(Math.min(ay,by,cy))),bottom=Math.min(h-1,Math.ceil(Math.max(ay,by,cy)));
   if(left>right||top>bottom)continue;
   const du=(cy-ay)/area,dv=(ay-by)/area,eu=(ax-cx)/area,ev=(bx-ax)/area;
   const aq=memo[a+3],bq=memo[b+3],cq=memo[c+3],ta=memo[a+2],tb=memo[b+2],tc=memo[c+2];
   const au=memo[a+6],bu=memo[b+6],cu=memo[c+6],av=memo[a+7],bv=memo[b+7],cv=memo[c+7];
   const al=memo[a+5],bl=memo[b+5],cl=memo[c+5],aw=memo[a+8],bw=memo[b+8],cw=memo[c+8];
   for(let yy=top;yy<=bottom;yy++){
    let v=(left+.5-ax)*du+(yy+.5-ay)*eu,t=(left+.5-ax)*dv+(yy+.5-ay)*ev;
    for(let xx=left,j=yy*w+left;xx<=right;xx++,j++,v+=du,t+=dv){
     const s=1-v-t;if(s<-.00002||v<-.00002||t<-.00002)continue;
     const z=ta*s+tb*v+tc*t;if(z>dz[j]+.00000024)continue;
     const q=1/Math.max(.00001,s*aq+v*bq+t*cq);
     if(q<.105)continue;
     const lum=clamp(al*s+bl*v+cl*t,0,1.41);
     let rd=col[0],gn=col[1],be=col[2];
     if(bitmap){
      let u=(au*s+bu*v+cu*t)*q, k=(av*s+bv*v+cv*t)*q;u-=Math.floor(u);k-=Math.floor(k);
      let o=(Math.min(map.width-1,Math.floor(u*map.width))+Math.min(map.height-1,Math.floor((1-k)*map.height))*map.width)*4;
      rd=bitmap[o]*between;gn=bitmap[o+1]*betweenG;be=bitmap[o+2]*betweenB;
     }
     const mist=withFog?clamp((q-nearest)*stepFog)*.94:0;
     const val=lum*(1-mist);
     const warm=lamp?(aw*s+bw*v+cw*t)*(1-mist):0;
     rd=rd*(val*tint[0]+warm*.56)+farR*mist+warm*92;
     gn=gn*(val*tint[1]+warm*.36)+farG*mist+warm*48;
     be=be*(val*tint[2]+warm*.14)+farB*mist+warm*12;
     let k=j*4;
     if(alpha&&opacity<1&&px[k+3]){
      const a=1-opacity;px[k]=px[k]*a+rd*opacity;px[k+1]=px[k+1]*a+gn*opacity;px[k+2]=px[k+2]*a+be*opacity;
     }else{
      px[k]=rd;px[k+1]=gn;px[k+2]=be;px[k+3]=Math.floor(opacity*255);
     }
     if(writes)dz[j]=z;
    }
   }
  }
 }
}

