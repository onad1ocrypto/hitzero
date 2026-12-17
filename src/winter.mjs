import * as T from 'three';
import {surface} from './materials.mjs';

// One seasonal art kit, shared by the actual runner and the offline cinematic.
export const CHRISTMAS=Object.freeze({
 red:0xbf263c,redDark:0x9f2138,lining:0x751f31,thread:0xf9ce9b,
 white:0xfff3e1,green:0x26694c,greenHi:0x459363,gold:0xe5ad4e,
 ice:0xe8f7ff,drift:0xdceefa,spruce:0x234a48,
 light:0xffd393,berry:0xe64051,nightBand:0xa6c9e2,
});
const C=CHRISTMAS;
const crystal=new T.DodecahedronGeometry(1,0),soft=new T.IcosahedronGeometry(1,1);
const pineLayer=new T.CylinderGeometry(.09,1,1,9,2);
const pineFrost=new T.CylinderGeometry(.07,1,1,9,2);
const ps=pineFrost.attributes.position;
for(let i=0;i<ps.count;i++){
 const x=ps.getX(i),y=ps.getY(i),z=ps.getZ(i);
 const pitch=Math.atan2(z,x),contact=Math.max(0,.5-y);
 ps.setY(i,y+Math.cos(pitch*5+.76)*contact*.19);
 ps.setX(i,x*(1+Math.cos(pitch*4+contact)*.07));
 ps.setZ(i,z*(1+Math.cos(pitch*4+contact)*.07));
}
pineFrost.computeVertexNormals();
const winterMats=new Map();
export function winterMat(role,color){
 const id=role+':'+(color??'');
 if(winterMats.has(id))return winterMats.get(id);
 const a=role==='fur'?surface('fleece',color??C.white,1,1,{roughness:.98,bump:.027})
  :role==='red'?surface('wool',color??C.red,1,1,{roughness:.93,bump:.018})
  :role==='green'?surface('wool',color??C.green,1,1,{roughness:.94,bump:.019})
  :role==='snow'?surface('snow',color??C.ice,1.10,1.1,{roughness:.98,bump:.022})
  :role==='bulb'?new T.MeshBasicMaterial({color:color??C.light})
  :new T.MeshStandardMaterial({color:color??C.spruce,roughness:role==='glass'?.33:.92,metalness:role==='glass'?.15:0});
 winterMats.set(id,a);return a;
}
function put(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o;}
function detail(p,geo,role,col,x,y,z,rx,ry,rz){
 const o=put(p,new T.Mesh(geo,winterMat(role,col)),x,y,z);o.scale.set(rx,ry,rz);o.receiveShadow=true;return o;
}
const twopi=Math.PI*2;
export function frostMound(p,x,y,z,rx,ry,rz,turn=0){
 const o=detail(p,soft,'snow',undefined,x,y,z,rx,ry,rz);o.rotation.y=turn;return o;
}
function strungTree(w,h,phase,u){
 const a=(phase+u*1.89)*twopi,r=w*(.93-.64*u);
 return new T.Vector3(Math.cos(a)*r,h*(.20+.53*u),Math.sin(a)*r);
}
export function frostFir(p,x,z,h,w,t,decorated=false){
 const root=put(p,new T.Group(),x,-.11,z);
 const base=new T.CylinderGeometry(w*.085,w*.113,h*.55,7);
 detail(root,base,'bark',0x61473e,0,h*.28,0,1,1,1);
 for(let j=0;j<4;j++){
  const a=1-j*.181,b=h*(.335-j*.022),y=h*(.25+j*.176);
  const g=detail(root,pineLayer,'fir',j%2?0x315b51:0x254941,0,y,0,w*a,b,w*a);g.rotation.y=t+j*.27;
  const q=detail(root,pineFrost,'snow',j%2?0xd5eaf7:0xe9f7ff,0,y+b*.13,0,w*a*.89,b*.90,w*a*.89);
  q.rotation.y=g.rotation.y;
 }
 const lamps=[];
 if(decorated){
  const phase=t*.15+.13,cablePts=Array.from({length:24},(_,i)=>strungTree(w,h,phase,i/23));
  const wire=new T.TubeGeometry(new T.CatmullRomCurve3(cablePts),24,w*.012,3,false);
  detail(root,wire,'fir',0x2a3d34,0,0,0,1,1,1);
  for(let i=0;i<11;i++){
   const v=strungTree(w,h,phase,i/10),r=(i%3===0?.061:.043)*Math.min(1.27,w);
   const q=detail(root,crystal,'bulb',i%3===0?0xffbd80:0xffe1a7,v.x,v.y-.028,v.z,r,r*1.27,r);
   if(i%2===0)lamps.push({x:x+q.position.x,y:q.position.y-.11,z:z+q.position.z,col:0xffcb83});
  }
  for(let i=0;i<5;i++){
   const a=t+i*2.39996,hp=.23+i*.085,r=w*(.89-.66*(hp-.22));
   detail(root,soft,'glass',i%4===0?C.gold:C.berry,Math.cos(a)*r,h*hp-.105,Math.sin(a)*r,.080,.091,.080);
  }
  const star=new T.Shape();
  for(let i=0;i<10;i++){
   const a=Math.PI*.5+i*Math.PI*.2,r=i%2?.115:.224,px=Math.cos(a)*r,py=Math.sin(a)*r;
   i?star.lineTo(px,py):star.moveTo(px,py);
  }
  star.closePath();
  const tip=detail(root,new T.ExtrudeGeometry(star,{steps:1,depth:.043,bevelEnabled:false}), 'bulb',0xffdf8b,0,h*.947,0,1,1,1);
  tip.rotation.y=.18;
 }
 return {root,lamps};
}

export function snowSample(t,w,h,less=false){
 if(less)return [];
 const count=w<650&&w<h?29:42, out=[],f=x=>x-Math.floor(x);
 for(let i=0;i<count;i++){
  // Keep the field light and small in the puzzle/reticle region. Snow is not a cue.
  const near=i%8===0, wind=.004+(i%4)*.00232;
  let x=f(i*.6180339887-t*wind+Math.sin(t*.66+i*1.31)*.011)*w;
  const y=f(i*.414213562+t*(near?.102:.046+(i%7)*.0051))*h;
  let radius=(near?1.35+(i%3)*.26:.59+(i%4)*.21)*(w<650?.91:1);
  let alpha=near?.64:.29+(i%6)*.076;
  if(x>w*.29&&x<w*.71&&y>h*.26&&y<h*.78){radius*=.69;alpha*=.57;}
  out.push([x,y,radius,alpha]);
 }
 return out;
}
