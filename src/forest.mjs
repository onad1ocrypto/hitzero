import * as T from 'three';
import {box,cyl,group,mesh,orb,tube} from './models.mjs';
import {surface} from './materials.mjs';
import {CHRISTMAS,frostMound,frostFir,winterMat} from './winter.mjs';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const TAU=Math.PI*2;
export const rndSeed=s=>()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296};
const shard=new T.DodecahedronGeometry(1,0),clump=new T.IcosahedronGeometry(1,1),capsule=new T.SphereGeometry(1,10,7);
const outerDisk=new T.CircleGeometry(1,36).rotateX(-Math.PI/2);
const horizons=new T.PlaneGeometry(1,1,24,24).rotateX(-Math.PI/2);
const mossDisk=new T.RingGeometry(.79,1,60).rotateX(-Math.PI/2);
const foliageMats=new Map();
export const moods=[
 {name:'MORNING MIST',sky:['#19342d','#588071','#c2c095'],fog:0x64887b,ground:0xd8d1ac,rock:0x767b60,grass:0x819f5c,bark:0xb2a587,fern:[0x94b85c,0x638b61,0xa0b079],tree:[0x436f53,0x4f7761,0x688d62],mush:[0xc4c37c,0xe0aa66],key:0xffdfae,edge:0x85c8be,hem:0xcbdabb,moon:'#ffe7bb',light:1.88,depth:38,ray:'#f5dea23a'},
 {name:'FERN DRIZZLE',sky:['#142d32','#3e6570','#8fabaa'],fog:0x6b8e8b,ground:0xbbcab5,rock:0x697775,grass:0x759e64,bark:0x95a696,fern:[0x759e73,0x4b8874,0x88aa76],tree:[0x3d7165,0x50837a,0x609179],mush:[0x82c6b2,0xe2b57b],key:0xcfe3e2,edge:0x94cbda,hem:0xaed4cd,moon:'#d9ece2',light:1.80,depth:33,ray:'#b0cce327',rain:true},
 {name:'MOSS VALE',sky:['#203d2d','#5a9267','#bfd18a'],fog:0x7e9b73,ground:0xd8d7a8,rock:0x76866c,grass:0x84a760,bark:0xb7ab86,fern:[0xb3c66e,0x79a85f,0xb5c781],tree:[0x517956,0x578967,0x74966b],mush:[0xb5dc9b,0xe1b578],key:0xffe3a6,edge:0x8ac8ac,hem:0xd4e8b8,moon:'#fff0bd',light:1.96,depth:44,ray:'#e5efa639'},
 {name:'PRIMEVAL DUSK',sky:['#432d2b','#8c664d','#d3a67f'],fog:0x9e8769,ground:0xd7bea1,rock:0x8c7e62,grass:0x978a5b,bark:0xb69477,fern:[0xc9bc72,0x9d9b5c,0xc8af6c],tree:[0x6a7b4c,0x8a8650,0x929357],mush:[0xe9a688,0xd6bb88],key:0xffc083,edge:0xcf9a9d,hem:0xc7c7a7,moon:'#ffd49d',light:1.94,depth:38,ray:'#e4b3883b'},
 {name:'MOONLIT WILDS',sky:['#102835','#36596c','#7d9b9f'],fog:0x668594,ground:0xadaebd,rock:0x657770,grass:0x779d8a,bark:0x929fa2,fern:[0x7eb9a0,0x528f8b,0x8cbbc3],tree:[0x3d666a,0x488079,0x639088],mush:[0xa4ead0,0x9ccadc],key:0xbdd9f5,edge:0x97d9d4,hem:0xb2d3d3,moon:'#d7ebe3',light:1.76,depth:35,ray:'#98d3d92f'}
];
const m=(p,g,c,x,y,z,a=1,b=a,d=a)=>{
 const o=mesh(p,g,c,x,y,z);o.scale.set(a,b,d);o.castShadow=false;o.receiveShadow=true;return o;
};
function foliage(c){
 if(!foliageMats.has(c))foliageMats.set(c,new T.MeshStandardMaterial({color:c,side:T.DoubleSide,roughness:.94}));
 return foliageMats.get(c);
}
function trunkGeometry(r0,r1,h,seed,bend=.12){
 const steps=9,N=15,rad=[],uv=[],ix=[],rnd=rndSeed(seed);
 const seam=Array.from({length:N},(_,i)=>.84+.29*rnd());
 for(let j=0;j<=steps;j++){
  const y=j/steps;
  for(let i=0;i<=N;i++){
   const phase=(i/N)*TAU+.17*y+Math.sin(y*5.3)*.06;
   const flares=y<.36?(1-y/.36)**3:0;
   const radius=((1-y**.79)*r0+y**.79*r1)*seam[i%N]*(1+.40*flares*Math.sin(3*phase+.41));
   const x=Math.cos(phase)*radius+Math.sin(y*2.68)*h*bend/3;
   const z=Math.sin(phase)*radius+Math.sin(y*4.41+.3)*h*bend*.46;
   rad.push(x,y*h,z);uv.push(i/N,1-y);
  }
 }
 for(let j=0;j<steps;j++)for(let i=0;i<N;i++){
  const a=j*(N+1)+i,b=a+1,c=(j+1)*(N+1)+i,d=c+1;
  ix.push(a,c,b,b,c,d);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(rad,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 return g;
}
function rootWood(group,mat,controls,r1,r2){
 const path=new T.CatmullRomCurve3(controls.map(a=>new T.Vector3(...a))),s=14,k=8,geo=new T.TubeGeometry(path,s,1,k,false),v=geo.attributes.position;
 const tmp=new T.Vector3();
 for(let i=0;i<=s;i++){
  const q=i/s,pt=path.getPointAt(q),r=Math.max(.011,r1*(1-q)**1.32+r2*q);
  for(let j=0;j<=k;j++){const id=i*(k+1)+j;tmp.fromBufferAttribute(v,id).sub(pt).multiplyScalar(r).add(pt);v.setXYZ(id,tmp.x,tmp.y,tmp.z);}
 }
 geo.computeVertexNormals();
 const a=mesh(group,geo,mat);a.receiveShadow=true;a.castShadow=true;return a;
}
function frondGeometry(){
 const v=[],u=[];const add=(...pts)=>{pts.forEach(([x,y,z])=>{v.push(x,y,z);u.push(x,z)});};
 const center=s=>[0,Math.sin(s*2.40)*.51+s*.165,s*1.32];
 for(let i=0;i<13;i++){
  const s=(i+.58)/14,a=center(s),b=center(s+.076);
  add([-.018,a[1],a[2]],[.018,a[1],a[2]],[-.012,b[1],b[2]]);
  add([.018,a[1],a[2]],[.012,b[1],b[2]],[-.012,b[1],b[2]]);
  for(const side of [-1,1]){
   const q=Math.sin(Math.PI*(s+.17))*.332+.065, reach=q*(1-s*.43);
   const root0=[side*.007,a[1],a[2]-.040],root1=[side*.014,a[1]+.008,a[2]+.064],
    apex=[side*reach,a[1]-.014+.042*(1-s),a[2]+.177-.083*s],
    low=[side*reach*.50,a[1]+.023,a[2]+.033],mid=[side*reach*.53,a[1]+.056,a[2]+.095],
    up=[side*reach*.30,a[1]+.025,a[2]+.141];
   add(root0,low,mid, root0,mid,root1, low,apex,mid, mid,apex,up, mid,up,root1);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.computeVertexNormals();return g;
}
const frond=frondGeometry();
const fernCoat=mood=>mood.fern.map(k=>foliage(k));
function fern(p,mood,x,z,size,h,rnd,n=8){
 const q=group(p,x,.019,z);
 const mats=fernCoat(mood);
 if(h>.21){
  const woody=surface('bark',mood.bark,1,1,{roughness:.90,bump:.045});
  const base=cyl(q,woody,0,h*.49,0,.105*size,h,.16*size);base.receiveShadow=true;
  for(let i=0;i<3;i++){const r=cyl(q,0x596744,0,h*(i+.9)/4.2,0,.127*size,.055*size,.14*size);r.receiveShadow=true;}
 }
 for(let i=0;i<n;i++){
  const o=m(q,frond,mats[i%3],0,h,0,size*(.76+rnd()*.36),size*(.92+rnd()*.22),size*(.80+rnd()*.38));
  o.rotation.y=(i/n)*TAU+.27*rnd();o.rotation.x=(rnd()-.40)*.42;
 }
 return q;
}
function fanPlant(parent,mood,x,z,s,rnd){
 const q=group(parent,x,.040,z);
 for(let k=0;k<5;k++){
  const mat=foliage(mood.fern[k%3]);
  const width=(.18+rnd()*.15)*s,h=(.44+rnd()*.32)*s;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-width*.7,h*.58,.11*s,0,h*.49,.18*s,0,0,0,0,h*.49,.18*s,width*.7,h*.57,.11*s,-width*.7,h*.58,.11*s,0,h,.086*s,0,h*.49,.18*s,0,h,.086*s,width*.7,h*.57,.11*s,0,h*.49,.18*s],3));
  g.computeVertexNormals();
  const q2=m(q,g,mat,0,0,0);q2.rotation.y=k*TAU/5+rnd()*.50;q2.rotation.x=.37+rnd()*.35;
 }
 return q;
}
function ancientTree(p,mood,x,z,rad,h,rnd,big=true){
 const q=group(p,x,-.18,z);q.rotation.y=rnd()*TAU;
 const bark=surface('bark',mood.bark,1.34,h/5.5,{roughness:.91,bump:.116});
 let b=m(q,trunkGeometry(rad,rad*.42,h,Math.floor(rnd()*100000),.08+rnd()*.11),bark,0,0,0);b.castShadow=big;
 const rough=surface('stone',mood.rock,1,1,{roughness:.91,bump:.042});
 const rot=rnd()*TAU;
 const n=big?6:4;
 for(let j=0;j<n;j++){
  const a=rot+j/n*TAU+.35*rnd(),d=rad*(1.65+rnd()*.92),x=Math.cos(a),z=Math.sin(a);
  rootWood(q,bark,[[x*rad*.57,rad*.77,z*rad*.51],[x*rad*.97,rad*.48,z*rad*.91],[x*d*.71,.213,z*d*.64],[x*d,.031,z*d]],rad*(.34+rnd()*.09),.036);
  if(j%3===0){const y=m(q,shard,rough,x*d*.58,.12,z*d*.64,rad*.42,rad*.16,rad*.54);y.rotation.y=a;}
 }
 const canopy=past=>mood.tree[past%3];
 for(let i=0;i<(big?8:4);i++){
  const a=i*.983+rnd()*.83,hf=h*(.81+rnd()*.17),reach=rad*(1.12+rnd()*.83);
  const u=Math.cos(a)*reach,v=Math.sin(a)*reach, s=rad*(1.37+rnd()*1.56);
  const y=m(q,clump,canopy(i),u,hf,v,s,s*.38,s*.69);y.rotation.y=rnd()*TAU;
  if(i%2===0&&big)rootWood(q,bark,[[u*.14,hf*.68,v*.14],[u*.42,hf*.84,v*.39],[u*.91,hf-.1,v*.82],[u*1.46,hf+.36,v*1.34]],rad*.265,.016);
 }
 return {tree:q,x,z,r:rad};
}
function giantBack(p,mood,bX,bZ,rnd){
 const rock=surface('stone',mood.rock,1,1,{roughness:.95,bump:.081}),earth=surface('earth',mood.ground,5,5,{roughness:.93,bump:.036});
 const ground=m(p,horizons,earth,0,-.53,0,86,1,100);
 const haze=group(p);
 for(let i=0;i<15;i++){
  const x=(i-7)*4+rnd()*2.2,z=-bZ-6-rnd()*24,h=7.8+rnd()*9.7,rad=.35+rnd()*.97,
   mat=surface('bark',mood.bark,1,2,{roughness:.94,bump:.011});
  const g=group(haze,x,-.33,z);g.rotation.y=rnd()*TAU;
  const y=m(g,trunkGeometry(rad,rad*.63,h,16500+i,.13),mat,0,0,0);
  for(let j=0;j<3;j++){const k=rnd()*2.8+.28;const q=m(g,clump,mood.tree[(j+i)%3],k*(j-1),h*(.89+.12*rnd()),(rnd()-.5)*3,k*1.31,k*.35,k*.89);q.rotation.y=rnd()*6.28}
 }
 for(let j of [-1,1])for(let i=0;i<10;i++){
  const x=j*(bX+2.0+rnd()*3.0),z=bZ*(i/4.5-.99),d=.65+rnd()*1.24;
  const q=m(p,shard,rock,x,-.06,z,d,.51*d,.81*d);q.rotation.y=rnd()*TAU;
 }
 return ground;
}
function glowCaps(p,mood,x,z,rnd,n=5){
 const q=group(p,x,.019,z),stems=surface('stone',0x8a8964,1,1,{roughness:.91});
 const bulbs=[];
 for(let i=0;i<n;i++){
  const a=i*TAU/n+.33*rnd(),h=.20+rnd()*.26,s=.12+rnd()*.10,rx=Math.cos(a)*.31*rnd(),rz=Math.sin(a)*.31*rnd(),col=mood.mush[i%2];
  const stem=cyl(q,stems,rx,h*.49,rz,.023,h,.035);
  stem.rotation.z=Math.cos(a)*.10;stem.receiveShadow=true;
  const b=m(q,capsule,col,rx,h+.02,rz,s,s*.34,s*.96);
  const glow=m(q,capsule,new T.MeshBasicMaterial({color:col}),rx,h-.01,rz,s*.71,.026,s*.64);bulbs.push(glow);
 }
 return {x,z,y:.31,bulbs,col:mood.mush[0]};
}
function waterPool(p,mood,x,z,w,l,rnd){
 const pool=surface('pool',mood.tree[1],1,1,{roughness:.40,bump:.006,metalness:.06});
 const rim=surface('stone',mood.rock,1,1,{roughness:.91,bump:.041});
 m(p,outerDisk,pool,x,-.16,z,w,1,l);
 for(let i=0;i<8;i++){
  const a=i*TAU/8+.4*rnd(),d=1+.05*rnd();
  const o=m(p,shard,rim,x+Math.cos(a)*w*d,-.12,z+Math.sin(a)*l*d,.23+rnd()*.3,.15+rnd()*.15,.28+rnd()*.29);o.rotation.y=rnd()*6;
 }
}
function passingLeaves(p,mood,rnd,X,Z){
 const fernmat=foliage(mood.fern[2]);
 for(let i=0;i<37;i++){
  const a=rnd()*TAU,x=(rnd()-.50)*2*(X+.22),z=(rnd()-.50)*2*(Z+.30),d=.029+rnd()*.12;
  const a1=m(p,shard,i%3===0?0xb79159:fernmat,x,.010+d*.03,z,d,d*.14,d*.53);a1.rotation.y=a;
 }
}
export function stageGeometry(scene,X,Z,mood){
 const root=group(scene),rnd=rndSeed(633007+Math.floor(136*X+77*Z)),trees=[],plants=[],glows=[];
 giantBack(root,mood,X,Z,rnd);
 const clearing=group(root);
 const floor=surface('earth',mood.ground,(2*X+1.1)/7.2,(2*Z+1.4)/6.8,{roughness:.94,bump:.070});
 const deck=new T.PlaneGeometry(2*X+1.0,2*Z+1.28,Math.ceil(X*2),Math.ceil(Z*2.10)).rotateX(-Math.PI/2);
 const pv=deck.attributes.position;
 for(let i=0;i<pv.count;i++){
  const x=pv.getX(i),z=pv.getZ(i);
  const t=Math.max(Math.abs(x)-X,Math.abs(z)-Z);
  if(t>.002)pv.setY(i,-t*t*.23);
 }
 deck.computeVertexNormals();
 m(clearing,deck,floor,0,-.035,0);
 const ridge=surface('earth',mood.ground,3.9,2.01,{roughness:.96,bump:.029});
 const side=new T.PlaneGeometry(2*X+14,2*Z+12,28,24).rotateX(-Math.PI/2),v=side.attributes.position;
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),z=v.getZ(i),rr=Math.max(Math.abs(x)-X-.5,Math.abs(z)-Z-.5);
  if(rr>0)v.setY(i,.059*Math.sin(x*.84+z*.42)*Math.sin(z*.41)+.032*rr*(Math.sin(x*3.5)*.51+Math.cos(z*2.4)*.6));
 }
 side.computeVertexNormals();m(clearing,side,ridge,0,-.172,0);
 const ring=new T.MeshBasicMaterial({color:mood.fern[2],opacity:.19,transparent:true,depthWrite:false,side:T.DoubleSide});
 m(clearing,mossDisk,ring,0,-.019,0,2.06,1,2.05);
 const stone=surface('stone',mood.rock,1,1,{roughness:.91,bump:.067});
 for(let i=0;i<13;i++){
  const a=rnd()*TAU,rr=1.87+rnd()*.25,sz=.10+rnd()*.115;
  const m0=m(clearing,shard,stone,Math.cos(a)*rr,.036,Math.sin(a)*rr,sz,sz*.32,sz*.86);
  m0.rotation.y=a;
 }
 passingLeaves(root,mood,rnd,X,Z);
 for(let side of [-1,1]){
  waterPool(root,mood,side*(X+2.7),.56+side*Z*.24,1.20+rnd()*.69,2.1+rnd()*.76,rnd);
  glows.push(glowCaps(root,mood,side*2.27,-Z+.23,rnd,7));
  glows.push(glowCaps(root,mood,side*(X+.36),Z*.58,rnd,7));
  for(let i=0;i<4;i++){
   const z=-Z+(i*.61)*Z+.51, x=side*(X+1.2+rnd()*1.07);
   const rad=.75+rnd()*.48;
   trees.push(ancientTree(root,mood,x,z,rad,7.0+rnd()*5.4,rnd,i!==1));
   if(i<3){
    plants.push(fern(root,mood,side*(X+.84+rnd()*.40),z-.37,1.15+rnd()*.57,.8+rnd()*.71,rnd,7));
   }
  }
  for(let j=0;j<12;j++){
   const z=(j/11-.5)*(2*Z+1.49)+rnd()*.42, x=side*(X+.42+rnd()*.42);
   if(j%3===0)glows.push(glowCaps(root,mood,x,z,rnd,3));
   if(j%2===0)plants.push(fern(root,mood,x,z,.48+rnd()*.43,0,rnd,5));
   else fanPlant(root,mood,x,z,.8+rnd()*.44,rnd);
   if(j%3===0){const ob=m(root,shard,stone,x+side*.27,.074,z+.15,.33+rnd()*.30,.26+rnd()*.33,.30+rnd()*.32);ob.rotation.y=4*rnd();}
  }
 }
 for(let i=0;i<8;i++){
  const x=(i-3.5)*(2*X+1.8)/7+(rnd()-.5)*.63,z=-Z-2.08-rnd()*2.8, rad=.45+rnd()*.61,h=7.6+rnd()*6.8;
  trees.push(ancientTree(root,mood,x,z,rad,h,rnd,i%3===0));
  if(i%3!==1)plants.push(fern(root,mood,x-(rnd()-.5)*.91,-Z-.40,.86+rnd()*.41,.54+rnd()*1.17,rnd,6));
 }
 return {root,trees,plants,glows,mood};
}
export function animateForest(s,time,camera,player,tactical){
 const ax=player.x-camera.position.x,az=player.y-camera.position.z,d=ax*ax+az*az;
 for(const {tree,x,z,r} of s.trees){
  let rx=x-camera.position.x,rz=z-camera.position.z,u=(rx*ax+rz*az)/Math.max(d,.01),
   near=Math.hypot(rx-ax*u,rz-az*u);
  tree.visible=tactical||u<.045||u>.87||near>r+.41;
 }
 for(let i=0;i<s.plants.length;i++)s.plants[i].rotation.z=Math.sin(time*1.64+i*3.17)*.017;
 for(let i=0;i<s.glows.length;i++)for(let j=0;j<s.glows[i].bulbs.length;j++){
  const o=s.glows[i].bulbs[j];o.scale.y=.020+.009*Math.cos(time*3.8+i*.57+j);
 }
}
export function softDisc(root,opacity=.20){
 const n=new T.Mesh(outerDisk,new T.MeshBasicMaterial({color:0x1a2720,transparent:true,opacity,depthWrite:false}));
 n.position.y=.002;root.add(n);return n;
}
export const keepMathBounds=(w,h)=>{const a=w/Math.max(h,1),portrait=a<.80;return {x:portrait?4.85:clamp(5.65+a*1.52,6.15,9.64),z:portrait?6.98:clamp(6.40-(a-1)*.34,5.35,6.40)}};


function routeTree(p,mood,x,z,rad,h,rnd){
 const q=group(p,x,-.15,z);
 q.rotation.y=rnd()*TAU;
 const bark=surface('bark',mood.bark,1.14,h/5.2,{roughness:.94,bump:.089});
 const trunk=m(q,trunkGeometry(rad,rad*.39,h,Math.floor(rnd()*100000),.11),bark,0,0,0);
 trunk.castShadow=true;
 for(let j=0;j<3;j++){
  const k=j*TAU/3+rnd()*.45, u=Math.cos(k),v=Math.sin(k);
  const limb=cyl(q,bark,u*rad*.69,.30,v*rad*.70,rad*.29,rad*1.55,rad*.055);
  const a=new T.Vector3(-u,.60,-v).normalize();
  limb.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),a);limb.receiveShadow=true;
 }
 for(let j=0;j<5;j++){
  const a=j*TAU/5,sz=rad*(1.53+rnd()*1.21);
  const leaf=m(q,clump,mood.tree[j%3],Math.sin(a)*rad,h*(.82+rnd()*.18),Math.cos(a)*rad,sz,sz*.38,sz*.78);
  leaf.rotation.y=rnd()*TAU;
  const cap=frostMound(q,leaf.position.x+.042,leaf.position.y+sz*.205,leaf.position.z-.03,sz*.93,sz*.248,sz*.735,leaf.rotation.y);cap.castShadow=false;
 }
 return {tree:q,x,z,r:rad};
}
// Modular route pieces use the same tactile forest art, not a moving illustration.
// Draw them in local route coordinates; the runner scrolls their genuine 3D meshes.
export const TRACK_LENGTH=15.25;
export function runnerChunk(scene,mood,seed){
 const rng=rndSeed(seed),g=group(scene),L=TRACK_LENGTH,X=4.24,edge=9.7;
 const earth=surface('packed',seed%2?0xe6edf2:0xe4edf3,1.10,1.94,{roughness:.97,bump:.026});
 const sides=surface('snow',0xf4f7ff,1.31,2.0,{roughness:.99,bump:.047});
 const rock=surface('stone',0x7f8b96,1,1,{roughness:.93,bump:.058});
 const bark=surface('bark',mood.bark,1.15,1.77,{roughness:.91,bump:.077});
 const route=new T.PlaneGeometry(X*2,L+.006,12,16).rotateX(-Math.PI/2);
 m(g,route,earth,0,-.043,0);
 const bank=new T.PlaneGeometry(edge*2,L+.012,26,16).rotateX(-Math.PI/2);
 const v=bank.attributes.position;
 for(let i=0;i<v.count;i++){
   const xx=v.getX(i),z=v.getZ(i),d=Math.max(0,Math.abs(xx)-X-.3);
   if(d>.01)v.setY(i,.066*d+Math.sin(xx*.91+z*.62)*Math.min(.37,d*.075));
 }
 bank.computeVertexNormals();m(g,bank,sides,0,-.204,0);
 const rim=surface('snow',0xe6f0fb,1.1,1.55,{roughness:.99,bump:.021});
 for(const side of [-1,1]){
  const strip=new T.PlaneGeometry(1.53,L+.008,6,28).rotateX(-Math.PI/2),v=strip.attributes.position;
  for(let i=0;i<v.count;i++){
   const r=v.getX(i)/1.53+.5,z=v.getZ(i);
   v.setX(i,side*(3.91+r*1.56+.11*r*Math.sin(Math.PI*2*z/L)+.045*r*Math.cos(4*Math.PI*z/L)));
   v.setY(i,-.047+Math.sin(r*Math.PI*.88)*(.17+.06*Math.sin(Math.PI*2*z/L))+r*.047);
  }
  if(side===-1){const a=strip.index.array;for(let i=0;i<a.length;i+=3)[a[i+1],a[i+2]]=[a[i+2],a[i+1]];}
  strip.computeVertexNormals();m(g,strip,rim,0,0,0);
 }
 // Subtle packed-snow tracks separate the lanes, not obstacles.
 const stripe1=new T.MeshBasicMaterial({color:0x567889,opacity:.19,transparent:true,depthWrite:false});
 const stripe2=new T.MeshBasicMaterial({color:0x6b95b0,opacity:.16,transparent:true,depthWrite:false});
 const tint=new T.PlaneGeometry(.085,L-.12).rotateX(-Math.PI/2);
 for(const x of [-1.36,1.36]){
  m(g,tint,stripe1,x,-.031,0);
  const series=[-L*.39,-L*.13,L*.13,L*.39];
  for(const tz of series){
   const t=m(g,outerDisk,stripe2,x+(rng()-.5)*.10,-.028,tz,.13,1,.23);
   t.rotation.y=rng()*TAU;
   if(rng()>.51){const a=m(g,shard,mood.fern[2],x+(rng()-.5)*.18,.012,tz+.11,.064,.012,.043);a.rotation.y=rng()*TAU;}
  }
 }
 const glows=[],plants=[],trees=[],festive=[];
 for(const side of [-1,1]){
  for(let i=0;i<2;i++){
   const x=side*(5.65+i*.96+rng()*.82),z=(i?L*.225:-L*.279)+(rng()-.50)*L*.254;
   const sz=.48+rng()*.44;
   trees.push(routeTree(g,mood,x,z,sz,6.8+rng()*5.30,rng));
  }
  const fir=frostFir(g,side*(4.93+rng()*.22),(rng()-.57)*L*.37,4.24+rng()*.73,1.02+rng()*.22,rng()*TAU,side===(seed%2?1:-1));
  festive.push(...fir.lamps);
  frostFir(g,side*8.48,L*.39,5.25+rng()*1.20,1.36,rng()*TAU);
  for(let i=0;i<7;i++){
   const x=side*(4.42+rng()*1.43),z=((i+.5)/7-.5)*L+(rng()-.5)*.44;
   if(i%2===0)plants.push(fern(g,mood,x,z,.63+rng()*.73,i%3===0?.30+rng()*.50:0,rng,5));
   else fanPlant(g,mood,x,z,.58+rng()*.56,rng);
   const drift=.42+rng()*.34;frostMound(g,side*(4.48+rng()*.32),-.027,z+.21,drift,.14+rng()*.10,.51+rng()*.42,rng()*TAU);
   if(i%3===0){
    const sx=x+side*.37,height=.27+rng()*.36,width=.31+rng()*.43,depth=.33+rng()*.50,turn=rng()*TAU;
    const a=m(g,shard,rock,sx,.132,z+.26,width,height,depth);a.rotation.y=turn;
    frostMound(g,sx-.06,.147+height*.59,z+.26,width*.85,height*.48,depth*.85,turn);
   }
  }
  const z=(rng()-.5)*L*.87;glows.push(glowCaps(g,mood,side*5.52,z,rng,4));
  if(rng()>.49){
   let p=group(g,side*(5.69+rng()*1.45),.017,(rng()-.5)*L*.71);
   p.rotation.y=rng()*TAU;
   rootWood(p,bark,[[0,0,0],[.14,.32,.67],[.22,.43,1.08],[.38,.14,1.71]],.19,.055);
  }
 }
 for(let i=0;i<19;i++){
  const x=(rng()-.5)*8.17,z=(rng()-.5)*(L-.22),d=.032+rng()*.104;
  const a=m(g,shard,i%4===1?0xc4d7df:0xa8b7c3,x,-.026+d*.086,z,d,d*.11,d*.584);a.rotation.y=rng()*TAU;
 }
 return {root:g,glows,festive,plants,trees,L};
}
export class ForestTrack{
 constructor(scene,mood,variant){
  this.root=group(scene);this.mood=mood;this.variant=variant;
  this.chunks=Array.from({length:7},(_,i)=>({id:i-5,...runnerChunk(this.root,mood,81579+variant*257+i*931)}));
 }
 update(distance,time,camera,player){
  const index=Math.floor(distance/TRACK_LENGTH);
  for(const c of this.chunks){
   while(c.id+index>1)c.id-=this.chunks.length;
   while(c.id+index<1-this.chunks.length+1)c.id+=this.chunks.length;
   c.root.position.z=c.id*TRACK_LENGTH+distance;
   c.root.visible=c.root.position.z<=32&&c.root.position.z>=-106;
   if(c.root.visible){
    for(let j=0;j<c.plants.length;j++)c.plants[j].rotation.z=Math.sin(time*1.52+j*3.17+c.id)*.016;
    for(const o of c.trees){
     const x=o.x,z=o.z+c.root.position.z;
     const dx=player.x-camera.position.x,dz=player.y-camera.position.z,
      ax=x-camera.position.x,az=z-camera.position.z,d=dx*dx+dz*dz;
     const v=(ax*dx+az*dz)/Math.max(.001,d),offset=Math.hypot(ax-v*dx,az-v*dz);
     o.tree.visible=v<.06||v>.86||offset>o.r+.44;
    }
   }
  }
 }
 *festiveGlows(){
  for(const c of this.chunks)if(c.root.visible)for(const o of c.festive)yield {x:o.x,z:o.z+c.root.position.z,y:o.y,col:o.col};
 }
 *glows(){
  for(const c of this.chunks)if(c.root.visible)for(const o of c.glows)yield {x:o.x,z:o.z+c.root.position.z,y:o.y,col:o.col};
 }
}

