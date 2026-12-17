import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {surface,shinier} from './materials.mjs';
import {CHRISTMAS as X,winterMat} from './winter.mjs';
const geometries=new Map(),mats=new Map();
export const C={
  cream:0xffefdd,ink:0x1a1c20,stitch:0xd8c49b,skin:0xc88c61,cheek:0xefab83,hair:0x3b2219,highHair:0x704731,
  leather:0x795138,leaf:0x62834f,leafHi:0x9fb77a,scarf:0xc88442,linen:0xe3cca6,pants:0x434c3e,clasp:0xbab04e,ivy:0x76af89,
  red:0xc85b50,redDark:0x92453f,acorn:0x9b573f,blue:0x469bc3,blueAlt:0x67b3ce,blueDeep:0x2d688d,tongue:0xf780a1,white:0xffffee
};
const getg=(k,f)=>{let q=geometries.get(k);if(!q){q=f();geometries.set(k,q);}return q;};
export function mat(col,shine=1){
 if(col?.isMaterial)return col;
 const k=col+'/'+shine;if(mats.has(k))return mats.get(k);
 let a=shinier(col,shine);
 if(shine){
  if(col===C.red||col===C.redDark)a=surface('granite',col===C.red?0xffb5a0:0xe47f77,1,1,{roughness:.64,bump:.023});
  if(col===C.blue||col===C.blueAlt||col===C.blueDeep)a=surface('jelly',col===C.blue?0x73c8fa:col===C.blueAlt?0x9fd9fa:0x4c9cbd,1,1,{roughness:.27,bump:.006});
  if(col===C.leaf||col===C.linen||col===C.scarf||col===C.pants)a=surface('cloth',col,1,1,{roughness:.93,bump:.012});
  if(col===C.leather||col===C.acorn)a=surface('leather',col,1,1,{roughness:.80,bump:.017});
 }
 mats.set(k,a);return a;
}
export function put(parent,o,x=0,y=0,z=0){parent.add(o);o.position.set(x,y,z);return o}
export function mesh(p,g,c,x=0,y=0,z=0,s=1){return put(p,new T.Mesh(g,mat(c,s)),x,y,z)}
export function group(p,x=0,y=0,z=0){return put(p,new T.Group(),x,y,z)}
export function orb(p,c,x,y,z,a,b=a,d=a,s=1){
 const q=mesh(p,getg('orb',()=>new T.SphereGeometry(1,14,11)),c,x,y,z,s);q.scale.set(a,b,d);return q;
}
export function box(p,c,x,y,z,a,b,d,r=0,s=1){
 const geo=getg(['b',a,b,d,r].join(':'),()=>r?new RoundedBoxGeometry(a,b,d,2,r):new T.BoxGeometry(a,b,d));
 return mesh(p,geo,c,x,y,z,s)
}
export function cyl(p,c,x,y,z,r,h,b=r,s=1){
 const geo=getg(['c',r,h,b].join(':'),()=>new T.CylinderGeometry(r,b,h,12));
 return mesh(p,geo,c,x,y,z,s)
}
export function hoop(p,c,x,y,z,rad,width,s=1){
 const geo=getg('h'+rad+':'+width,()=>new T.TorusGeometry(rad,width,6,32));return mesh(p,geo,c,x,y,z,s);
}
export function tube(p,c,path,r=.04,s=1){
 const k=['t',path.join(','),r].join(':'),g=getg(k,()=>new T.TubeGeometry(new T.CatmullRomCurve3(path.map(x=>new T.Vector3(...x))),12,r,6,false));
 return mesh(p,g,c,0,0,0,s);
}
const uneven=getg('seed',()=>new T.IcosahedronGeometry(1,1));
const leafShape=getg('cape-leaf',()=>{
 const q=new T.BufferGeometry();
 q.setAttribute('position',new T.Float32BufferAttribute([
  0,.50,0,-.35,.19,.092,0,.02,.16, 0,.50,0,0,.02,.16,.35,.19,.092,
  -.35,.19,.092,-.24,-.20,.03,0,.02,.16, 0,.02,.16,.24,-.20,.03,.35,.19,.092,
  -.24,-.20,.03,0,-.50,-.06,0,.02,.16, 0,.02,.16,0,-.50,-.06,.24,-.20,.03
 ],3));q.computeVertexNormals();return q;
});
const snap=v=>Math.min(1,Math.max(0,v));
function sliceLeaf(p,color,x,y,z,s,rot=0){
 const material=mat(color,1);material.side=T.DoubleSide;
 const o=mesh(p,leafShape,material,x,y,z);o.rotation.z=rot;o.scale.set(s,s,s);
 return o;
}
function pigtail(p,j){
 const root=group(p,j*.282,.081,-.24);
 const pts=[[-.025,.044,-.023],[.066,-.061,-.07],[.100,-.17,-.089],[.120,-.285,-.096],[.125,-.405,-.103],[.095,-.478,-.11]];
 for(let i=0;i<pts.length;i++){
  let [x,y,z]=pts[i],r=Math.max(.049,.108-i*.009);
  orb(root,i%2?C.highHair:C.hair,x*j,y,z,r,.107-(i*.006),r*.80);
  orb(root,i%2?C.hair:C.highHair,(x+.038)*j,y-.038,z-.018,r*.64,.084-i*.004,r*.80);
 }
 const band=hoop(root,C.scarf,.123*j,-.421,-.098,.066,.015,2);band.rotation.x=1.57;
 const bowA=sliceLeaf(root,0xa66a3f,.174*j,-.419,-.083,.159,j*.8);
 bowA.rotation.y=j*.28;
 return root;
}
function santaHat(a){
 const {head}=a,red=winterMat('red'),fur=winterMat('fur');
 const cap=group(head,0,.370,-.055);a.cap=cap;cap.name='Christmas cap';
 const rs=[.403,.394,.350,.277,.201,.135,.091,.058,.028];
 const xs=[0,.003,.022,.063,.119,.188,.259,.316,.363];
 const ys=[0,.066,.149,.232,.302,.351,.352,.306,.247];
 const zs=[0,-.013,-.027,-.051,-.096,-.143,-.170,-.182,-.168];
 const verts=[],tri=[],uv=[],sides=26;
 for(let j=0;j<rs.length;j++)for(let i=0;i<=sides;i++){
  const angle=i/sides*Math.PI*2,r=rs[j]*(1+Math.cos(angle*3+.65)*j*.006);
  verts.push(xs[j]+Math.sin(angle)*r,ys[j]+Math.cos(angle)*j*.004,zs[j]+Math.cos(angle)*r*.806);
  uv.push(i/sides,j/(rs.length-1));
  if(j&&i){const n=j*(sides+1)+i,o=n-sides-1;tri.push(n-1,o-1,n,n,o-1,o);}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(tri);geo.computeVertexNormals();
 mesh(cap,geo,red);
 const rim=hoop(cap,fur,0,-.014,.007,.390,.044);rim.rotation.x=Math.PI/2;rim.scale.y=.802;
 orb(cap,fur,.383,.221,-.161,.089,.084,.083);
 for(let i=0;i<6;i++){
  const angle=i*Math.PI/3;orb(cap,fur,.380+.047*Math.cos(angle),.220+.056*Math.sin(angle),-.104,.034,.036,.039);
 }
 for(const j of [-1,1]){
  const a=sliceLeaf(cap,winterMat('green',j<0?X.green:X.greenHi),-.241+j*.041,.041,.248,.140,j*.61);
  a.rotation.x=-.44;
 }
 for(let i=0;i<3;i++)orb(cap,X.berry,-.237+(i-1)*.029,.044+(i===1?.025:0),.285,.024,.022,.020,2);
}
function makePerson(scene){
 const base=group(scene),doll=group(base),bob=group(doll,0,.99,0),head=group(bob,0,.762,.018);
 const a={kind:'hero',base,doll,bob,head,hands:[],arms:[],feet:[],eyes:[],eye:[],brows:[],hair:[],cape:[],lips:null,crown:null};
 const red=winterMat('red'),wine=winterMat('red',X.redDark),fur=winterMat('fur'),green=winterMat('green'),pine=winterMat('green',X.greenHi);
 const coat=orb(bob,red,0,-.16,.02,.299,.347,.227);coat.name='Christmas wool coat';
 cyl(bob,red,0,-.31,.005,.241,.423,.342);
 const hem=hoop(bob,fur,0,-.51,.005,.313,.041);hem.rotation.x=Math.PI/2;hem.scale.y=.744;
 tube(bob,fur,[[0,.079,.211],[.004,-.086,.260],[.004,-.25,.259],[.004,-.48,.220]],.024);
 for(const y of [.005,-.153,-.369])orb(bob,X.gold,-.048,y,.263,.027,.026,.019,2);
 const sash=hoop(bob,0x5d3435,0,-.274,.011,.271,.035);sash.rotation.x=Math.PI/2;sash.scale.y=.852;
 box(bob,0xbb965b,-.035,-.278,.252,.139,.114,.044,.026,2);
 box(bob,0x5b4232,-.035,-.278,.275,.075,.059,.047,.013);
 const pouch=orb(bob,C.leather,.279,-.349,-.077,.135,.135,.092);pouch.rotation.z=.18;
 tube(bob,C.stitch,[[.195,-.337,-.001],[.279,-.338,.017],[.352,-.317,-.006]],.012);
 orb(bob,C.skin,0,.176,.036,.123,.197,.113);
 const scarf=orb(bob,green,0,.192,.025,.250,.096,.197);scarf.name='Evergreen scarf';
 tube(bob,pine,[[-.201,.199,.102],[-.138,.149,.205],[.004,.147,.221],[.159,.203,.157]],.031);
 tube(bob,X.thread,[[-.210,.202,.096],[-.143,.169,.207],[.004,.169,.232],[.161,.210,.166]],.008,1);
 const tail=group(bob,-.155,.132,-.166);a.scarfTail=tail;
 const tassel=box(tail,green,-.065,-.195,-.050,.122,.396,.043,.022);tassel.rotation.z=-.21;
 for(let i=0;i<3;i++)box(tail,i%2?pine:fur,-.103+i*.027,-.376,-.052,.014,.067,.034,.006).rotation.z=-.21;
 const scarfClasp=orb(bob,C.clasp,-.121,.171,.208,.063,.064,.027,2);scarfClasp.rotation.y=-.38;
 orb(bob,C.leafHi,-.121,.172,.231,.025,.031,.019,2);
 for(let j=-2;j<=2;j++){
  const c=group(bob,j*.096,.128,-.160-Math.cos(j*.6)*.032);
  c.rotation.x=-.38;c.rotation.y=j*.144;
  const leaf=sliceLeaf(c,j%2?red:wine,0,-.253,0,.575- Math.abs(j)*.058,j*.085);
  leaf.rotation.y=Math.PI;
  const lining=sliceLeaf(c,winterMat('red',X.lining),0,-.245,-.023,.563-Math.abs(j)*.058,j*.085);
  lining.rotation.y=Math.PI;
  tube(c,j%2?X.gold:X.thread,[[0,-.02,-.046],[.001,-.195,-.069],[j*.014,-.40,-.019]],.009);
  a.cape.push(c);
 }
 for(const j of [-1,1]){
  const arm=group(bob,j*.248,.005,.04);
  orb(arm,red,j*.091,-.153,0,.107,.224,.111);
  orb(arm,wine,j*.079,-.340,.024,.085,.142,.097);
  const cuff=hoop(arm,fur,j*.077,-.409,.050,.077,.030);cuff.name='Winter coat cuff';cuff.rotation.x=Math.PI/2;
  const hand=orb(arm,C.skin,j*.074,-.462,.051,.099,.099,.087);
  orb(arm,C.skin,j*.142,-.449,.083,.042,.052,.037);
  const leg=group(bob,j*.156,-.414,0);
  orb(leg,C.pants,0,-.167,-.002,.101,.224,.099);
  orb(leg,0x5b3c3f,0,-.378,.021,.113,.176,.109);
  const gaiter=hoop(leg,fur,0,-.281,.016,.099,.022);gaiter.rotation.x=Math.PI/2;
  orb(leg,0x67533d,0,-.518,.088,.132,.080,.196);
  tube(leg,C.stitch,[[-.080,-.324,.106],[.001,-.315,.128],[.075,-.332,.103]],.017);
  a.arms.push(arm);a.hands.push(hand);a.feet.push(leg);
 }
 orb(head,C.skin,0,.014,.025,.378,.407,.346,1);
 // Hair is volumetric, draped around a separate face rather than painted on the head.
 orb(head,C.hair,0,.104,-.114,.409,.376,.302,1);
 const top=mesh(head,getg('hair-cap',()=>new T.SphereGeometry(1,19,11,0,Math.PI*2,0,Math.PI*.48)),C.hair,0,.096,-.011);
 top.scale.set(.407,.403,.352);
 for(const j of [-1,1]){
  orb(head,C.skin,j*.352,-.035,.022,.072,.086,.067);
  orb(head,C.cheek,j*.373,-.040,.061,.026,.044,.023);
  const strand=orb(head,C.highHair,j*.354,.090,.063,.070,.179,.113);
  strand.rotation.z=-j*.16;
  a.hair.push(pigtail(head,j));
 }
 for(let i=0;i<5;i++){
  const fringe=orb(head,i%3?C.hair:C.highHair,-.247+i*.107,.295+Math.sin(i*.87)*.041,.207+Math.sin(i*.65)*.063,.128,.105,.114);
  fringe.rotation.z=-.42+i*.20;
 }
 const leafclip=sliceLeaf(head,C.leafHi,-.264,.310,.319,.174,.64);
 leafclip.rotation.x=.12;orb(head,C.clasp,-.293,.265,.343,.047,.020,.022,2);
 santaHat(a);
 for(const j of [-1,1]){
  const k=j<0?.119:.128;
  const e=group(head,j*.139,.065,.282);
  orb(e,0x442920,0,.021,-.010,k*1.05,k*1.18,k*.56);
  orb(e,C.white,0,0,.016,k,k*1.057,k*.58,2);
  const e2=group(e,-j*.006,-.005,.069);
  orb(e2,0x92613f,0,0,0,k*.60,k*.68,k*.30,2);
  orb(e2,0x241f20,0,-.001,.030,k*.40,k*.47,k*.22,2);
  orb(e2,C.white,-.025,.032,.053,.025,.025,.012,0);
  orb(e2,0xc6ac98,.019,-.030,.053,.009,.011,.004,0);
  a.eyes.push(e);a.eye.push(e2);
  const brow=tube(head,C.hair,[[j*.061,.202,.317],[j*.148,.242,.318],[j*.229,.204,.279]],.023);
  a.brows.push(brow);
  const cheek=orb(head,C.cheek,j*.218,-.119,.280,.070,.043,.023);
  cheek.rotation.y=j*.27;
  for(let n=0;n<3;n++)orb(head,0xa56d56,j*(.185+n*.027),-.107-.013*(n%2),.304-.009*n,.009,.009,.006);
 }
 orb(head,0xd99a6c,0,-.045,.355,.048,.048,.052,2);
 const lips=a.lips=group(head,0,-.165,.346);
 orb(lips,0x783f37,0,0,.013,.113,.040,.037);
 orb(lips,0x421d2a,0,.001,.028,.096,.043,.029);
 orb(lips,0xde8a91,0,-.014,.046,.056,.024,.013);
 box(lips,0xffecd9,0,.028,.039,.102,.018,.020,.007);
 return a;
}
function makeMonster(scene,kind){
 const red=kind==='red',base=group(scene),doll=group(base),bob=group(doll,0,.69),head=group(bob,0,.21);
 const clr=red?C.red:C.blue,a={kind,base,doll,bob,head,eyes:[],eye:[],brows:[],feet:[],arms:[],tongues:[],lips:null,crown:null,leaves:[]};
 if(red){
  orb(head,clr,0,.010,-.015,.631,.576,.489,1);
  orb(head,C.acorn,0,.399,-.087,.551,.268,.427,2);
  for(let i=0;i<9;i++){
   const t=Math.PI*i/4.4;orb(head,i%2?0x7e493c:0xb17653,Math.cos(t)*.445,.394+Math.sin(i*.41)*.031,Math.sin(t)*.329-.08,.091,.103,.098);
  }
  // Two crooked twigs make the little acorn look surprised rather than threatening.
  for(const j of [-1,1]){
   tube(head,0xe0bf91,[[j*.350,.523,-.069],[j*.446,.652,-.062],[j*.498,.730,-.09],[j*.482,.821,-.125]],.057);
   orb(head,0xe4ca9c,j*.482,.818,-.127,.041,.049,.037);
   const root=group(head,j*.516,-.191,.053);orb(root,C.redDark,j*.075,0,0,.143,.099,.109);orb(root,clr,j*.153,.011,0,.092,.089,.086);a.arms.push(root);
   const foot=group(head,j*.316,-.506,.064);orb(foot,C.redDark,0,-.047,.036,.179,.112,.179);orb(foot,clr,0,-.038,.10,.132,.079,.103);a.feet.push(foot);
  }
  const stem=cyl(head,0x6a4c32,-.026,.656,-.099,.057,.286,.108);
  stem.rotation.z=.29;
  const leaf=sliceLeaf(head,C.leafHi,.146,.722,-.099,.31,1.04);leaf.rotation.y=.51;
  a.leaves.push(leaf);
 }else{
  orb(head,C.blueDeep,0,-.06,-.025,.606,.542,.481,1);
  orb(head,clr,0,.230,-.025,.706,.460,.555,2);
  orb(head,C.blueAlt,0,.314,.038,.612,.382,.491,2);
  for(let i=0;i<7;i++){
   const t=i*Math.PI*2/7,q=group(head,Math.cos(t)*.459,-.410,Math.sin(t)*.359-.056);
   const f=orb(q,i%2?C.blue:C.blueAlt,0,-.028,.004,.149,.218,.156,2);f.rotation.z=Math.cos(t)*.46;a.feet.push(q);
  }
  for(let i=0;i<8;i++){
   const t=i*Math.PI*2/8;orb(head,i%2?0x89d1cf:0xaae5d7,Math.cos(t)*.536,.427+(i%3)*.045,Math.sin(t)*.322,.071,.064,.059,2);
  }
  for(let j of [-1,1]){
   const root=group(head,j*.617,-.180,.047);orb(root,clr,j*.084,.009,.001,.128,.128,.110,2);a.arms.push(root);
  }
  a.leaves.push(sliceLeaf(head,0xa8b775,.022,.681,-.078,.327,.28));
 }
 for(const j of [-1,1]){
  const k=j<0?.220:.250,z=red?.395:.475;
  const outer=group(head,j*.232,.125+(j+.5)*.028,z);
  orb(outer,C.white,0,0,.018,k,k*1.028,k*.668,2);
  const ir=group(outer,0,-.018,k*.61);
  orb(ir,red?0x402833:0x263c51,0,0,0,k*.444,k*.50,k*.234,2);
  orb(ir,C.white,-.032,.052,k*.218,.035,.033,.017,0);
  a.eyes.push(outer);a.eye.push(ir);
  a.brows.push(tube(head,red?0x71382d:0x286182,[[j*.066,.306,z+.073],[j*.202,.378,z+.075],[j*.376,.31,z-.006]],.042));
  orb(head,red?0xe78b78:0x79c7cc,j*.394,-.156,z-.012,.073,.047,.035,2);
 }
 const lips=a.lips=group(head,0,-.221,red?.441:.512);
 orb(lips,red?0x943c46:0x336481,0,.003,.018,.352,.238,.089);
 orb(lips,0x452438,0,0,.055,.284,.181,.074);
 const pink=orb(lips,C.tongue,.094,red?-.106:-.155,.117,.105,red?.074:.141,.044,2);
 pink.rotation.z=.22;a.tongues.push(pink);
 for(const j of [-1,1])box(lips,C.cream,j*.069,.125,.092,.117,.11,.062,.023);
 box(lips,C.cream,-.117,-.112,.084,.075,.069,.059,.019);
 const cap=group(head,0,red?.731:.635,-.054);cap.rotation.z=-.25;a.crown=cap;cap.visible=false;
 cyl(cap,0x927c43,0,0,0,.298,.093,.264);
 for(let i=0;i<5;i++){const q=i*Math.PI*2/5,x=Math.cos(q)*.228,z=Math.sin(q)*.222;
  cyl(cap,0xcabd6e,x,.118,z,.036,.191,.092);orb(cap,i%2?0xffca8e:0xc6d190,x,.226,z,.053,.052,.052,2);
 }
 return a;
}
export function makeActor(scene,kind){
 if(kind==='hero'||kind==='duck')return makePerson(scene);
 return makeMonster(scene,kind==='red'?'red':'blue');
}
export function pencil(p){
 // Same game projectiles, now visually cast from a seed-tipped twig.
 const r=group(p);
 tube(r,0x68523d,[[.015,-.48,0],[.03,-.25,-.007],[-.031,.09,.017],[.015,.335,.021],[0,.576,0]],.054);
 tube(r,0xb1926e,[[.038,-.425,.015],[.049,-.225,.023],[.008,.075,.035],[.034,.333,.041]],.019);
 tube(r,0x577447,[[.012,.277,.013],[-.101,.413,-.016],[-.086,.544,-.001],[-.035,.586,.021]],.036);
 tube(r,0x7b854c,[[.029,.304,.023],[.094,.426,.019],[.072,.543,.015],[.035,.576,.013]],.029);
 const b=mesh(r,uneven,0xf4bd73,0,.614,.018,2);b.scale.set(.118,.146,.107);orb(r,0xffe6a1,.020,.642,.064,.056,.063,.052,0);
 for(let i=0;i<4;i++){const c=hoop(r,0xb9a26c,.006,-.273+i*.048,-.002,.066,.014);c.rotation.x=Math.PI/2;}
 const leaf=sliceLeaf(r,C.leafHi,.111,.466,-.024,.221,1.04);leaf.rotation.y=-.36;
 return r;
}
export function pose(a,t,o,_tilt,mx,mz,scale=1){
 const hero=a.kind==='hero',moving=hero?o.moving??0:1;
 const w=Math.sin(t*(hero?12.5:7.1)),kick=snap(hero?(o.kick??0)/.2:(o.hit??0)/.36);
 const hurt=snap(hero?((o.hurt??0)-1.54)/.46:(o.no??0)/.56);
 const cheer=snap(hero?(o.cheer??0)/.68:0),dead=snap((o.dead??0)/.64),fall=o.dead?1-dead:0;
 const react=Math.max(kick,hurt,cheer*.7,dead),blink=Math.sin(t*2.78+(hero?.81:.19))>.993&&!react;
 const show=hero?1:snap((o.dt??1)*5.44);
 a.base.position.set(o.x,Math.sin(Math.PI*fall)*.45, o.y);
 a.base.scale.setScalar(scale*show*(o.dead?1-fall**3:1));
 a.doll.rotation.order='YXZ';a.doll.rotation.set(-.085,0,w*.038*moving+hurt*.22*Math.sin(t*25)+fall*4.2);
 a.bob.position.y=(hero?.99:.69)+(hero?.077:.091)*Math.abs(w)*moving+kick*(hero?.073:.113)+Math.sin(t*3.8)*.027+cheer*.13;
 a.bob.scale.set(1-hurt*.086+kick*.06,1+hurt*.14+kick*.085+.026*w,1);
 a.head.rotation.z=.043*Math.sin(t*3.4)+hurt*.22*Math.sin(t*28)+cheer*.14;
 a.head.rotation.x=.071*Math.sin(t*3.1)-kick*.13+hurt*.067;
 if(a.crown)a.crown.visible=!!o.boss;
 for(let i=0;i<a.eyes.length;i++){
  const e=a.eyes[i],g=a.eye[i],sign=i?1:-1;
  e.scale.set(1+react*(i?.21:.10),blink||hero&&i===0&&cheer>.58?.142:1+react*(i?.40:.22),1+react*.20);
  if(!hero){e.position.x=sign*(.232+hurt*(i?.045:.065));e.position.z=(a.kind==='red'?.395:.475)+react*(i?.055:.087);}
  g.position.x=mx*(hero?.033:.054)+hurt*Math.cos(20*t+i)*.059;
  g.position.y=-.009+react*Math.sin(t*16+i)*.024-mz*.016;
  g.scale.setScalar(1-hurt*.46-cheer*.078);
  a.brows[i].position.y=react*.062+(hero?.013:.035)*Math.cos(t*4+i);
  a.brows[i].rotation.z=sign*(react*.091-.08)+hurt*sign*.17;
  if(a.arms[i]){
   a.arms[i].rotation.x=sign*w*.59*moving-(i?kick*1.13:.17*kick);
   a.arms[i].rotation.z=sign*(.18+react*(hero?.31:.57))+.09*Math.cos(t*5.2+i);
  }
  if(a.hair?.[i]){a.hair[i].rotation.z=sign*(.12*w*moving+.18*react);a.hair[i].rotation.x=.16*Math.cos(t*10+i)*moving+.11*kick;}
 }
 a.feet.forEach((f,i)=>{
  const j=i%2===0?1:-1;
  f.rotation.x=hero?j*w*.69*moving+.13*react:w*.48*moving*j+react*.19;
  f.rotation.z=hero?j*.057*moving:.20*w*j;
 });
 if(a.scarfTail){a.scarfTail.rotation.z=.18*Math.sin(t*7.9)*moving;a.scarfTail.rotation.x=.18+.28*moving+.12*Math.cos(t*8.4);}
 if(a.cape)a.cape.forEach((o,i)=>{o.rotation.x=-.40-.22*moving+.13*Math.sin(t*8.4+i*.52);o.rotation.z=.043*Math.cos(t*5.4+i);});
 if(a.leaves)a.leaves.forEach((o,i)=>{o.rotation.z=(a.kind==='red'?1.04:.28)+.09*w+react*.29;});
 a.lips.scale.set(1+react*.25,hero?.77+react*1.75+.08*Math.sin(t*6):.94+react*.52+.13*Math.sin(t*6),1);
 if(a.tongues?.length){a.tongues[0].rotation.z=.20+.20*w+hurt*.36;a.tongues[0].scale.y=(a.kind==='red'?.076:.146)+.055*react;}
}

