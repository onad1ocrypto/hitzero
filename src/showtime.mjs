import * as T from 'three';
import {group,orb,box,cyl,tube} from './models.mjs';
import {attachHand} from './handcraft.mjs';

const tone=(name,phase,sky,fog,lighting,env,opts={})=>Object.freeze({
 name,phase,sky,fog,env,light:lighting[0],hemi:lighting[1],rim:lighting[2],fill:lighting[3],key:lighting[4],edge:lighting[5],hem:lighting[6],
 moon:'#ffe9b5',ray:'#f4e0a633',mist:[18,66],...opts
});
const daylight = tone('Canopy Day','day',['#516f8e','#a1becb','#e6e5db'],0xadc3d3,[1.86,1.46,1.35,.51,0xffead5,0xc7e5ff,0xd4e7ff],[.96,1.00,1.03],{terrain:0,image:.54,ray:'#f6e8d42b'});
const night = tone('Lantern Night','night',['#111b39','#355776','#7296b2'],0x4b6c92,[.63,1.03,1.71,.30,0xadcaff,0x9dcaed,0xbcd6ff],[.64,.76,.95],{terrain:0,night:true,moon:'#deedff',mist:[14,57],star:83});
const morning = tone('First Light','morning',['#677caa','#b5b7d0','#ffdcb8'],0xc2beca,[1.62,1.42,1.13,.55,0xffd5b3,0xd2e0ff,0xccdcff],[1.02,.96,1.03],{terrain:1,image:.28,moon:'#fff3df',ray:'#ffe1b94a',mist:[13,56]});

// Let the setting breathe: switch only upon entering rounds 3, 6, and 9.
export const ROUND_TIMES=Object.freeze([
 daylight,daylight,
 night,night,night,
 morning,morning,morning,
 daylight,daylight,
]);
export const forestTime=wave=>ROUND_TIMES[wave]??daylight;

const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const ease=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const ZERO_REACTION_SECONDS=1.32;
export const defeatKind=e=>e.boss?'boss':bodyKind(e);
export const bodyKind=e=>(e.entry?.value??e.old??e.n)<0?'blue':'red';
export const DEFEATS=Object.freeze({
 red:Object.freeze({ word:'EEP!',color:'#ffd887',accent:'#fff1c5' }),
 blue:Object.freeze({ word:'BLORP!',color:'#9bf7ff',accent:'#e3ffff' }),
 boss:Object.freeze({ word:'MY CROWN!',color:'#ffe693',accent:'#ffd0f6' }),
});
export function defeatShape(kind,t,reduced=false){
 const s=clamp(t),lift=Math.sin(Math.PI*ease(0,.88,s)),surprise=1-ease(.21,.70,s),end=ease(.76,1,s);
 const tone=reduced?.49:1;
 if(kind==='red')return {
  y:lift*.98*tone,spin:(reduced?.30:1.03)*Math.PI*2*ease(.19,.89,s),
  roll:(.10*Math.sin(s*22)+ease(.58,.96,s)*1.72)*tone,
  xScale:(1+lift*.14+ease(.65,.88,s)*.35)*(1-end*.97),scaleY:(1+lift*.25-ease(.59,.89,s)*.50)*(1-end*.94),
  gasp:surprise*.98+.18,eye:surprise*.96+.19,mouth:surprise*1.97+.24,crown:.0
 };
 if(kind==='blue'){
  const wiggle=Math.sin(s*26)*(1-ease(.51,.90,s)),flat=ease(.52,.87,s);
  return {y:lift*.41*tone,spin:.26*Math.sin(s*Math.PI*1.7)*tone,roll:(wiggle*.49-.66*flat)*tone,
   xScale:(1+wiggle*.24+flat*.49)*(1-end*.98),scaleY:(1-wiggle*.32-flat*.56)*(1-end*.91),
   gasp:surprise*.78+.22,eye:surprise*1.03+.13,mouth:surprise*1.28+.24,crown:0};
 }
 return {
   y:lift*.71*tone,spin:(reduced?.33:.76)*Math.PI*2*ease(.27,.91,s),roll:(.34*Math.sin(s*14)+1.24*ease(.53,.90,s))*tone,
   xScale:(1+.18*lift)*(1-end*.97),scaleY:(1+.28*lift)*(1-end*.94),
   gasp:surprise*.89+.21,eye:surprise*.89+.24,mouth:surprise*1.42+.41,crown:lift*(reduced?.40:1)
 };
}
const neutralCrown=new WeakMap();
export function resetDefeat(body){
 if(!body.crown)return;
 const previous=neutralCrown.get(body.crown);
 if(previous){body.crown.position.copy(previous.position);body.crown.rotation.copy(previous.rotation);}
}
export function applyDefeat(body,e,u,pointAt,reduced=false){
 // Keep the original geometry. These transformations are only for the exact-zero send-off.
 const kind=defeatKind(e),s=defeatShape(kind,u,reduced);
 body.base.position.y=s.y;
 if(Math.abs(e.x)<1.08&&!reduced)body.base.position.x+=Math.sign(e.x||1)*.74*Math.sin(Math.PI*ease(0,.91,u));
 body.base.scale.multiplyScalar(1.14);
 body.bob.scale.x*=s.xScale;body.bob.scale.z*=s.xScale;body.bob.scale.y*=s.scaleY;
 body.doll.rotation.y=pointAt+s.spin;
 body.doll.rotation.z=s.roll;
 body.head.rotation.x=-.22*s.gasp+.24*Math.sin(u*10)*s.gasp;
 body.head.rotation.z+=.21*Math.sin(u*18)*s.gasp;
 for(let i=0;i<body.eyes.length;i++){
  const sign=i?1:-1,eye=body.eyes[i],iris=body.eye[i],brow=body.brows[i];
  eye.scale.x*=1+(i?.34:.64)*s.eye;
  eye.scale.y*=1+(i?.75:.91)*s.eye;
  iris.position.x+=kind==='blue'?-sign*.10*s.gasp:Math.sin(u*11+i)*.085*s.eye;
  iris.scale.setScalar(1-.46*s.gasp);
  brow.position.y+=.14*s.gasp;brow.rotation.z+=sign*.36*s.gasp;
  body.arms[i].rotation.z+=sign*(.71+s.gasp*.17);
 }
 body.lips.scale.x*=1+.47*s.gasp;body.lips.scale.y*=1+s.mouth;
 if(kind==='blue'&&body.tongues?.[0]){
  body.tongues[0].scale.y*=1+1.17*s.gasp;body.tongues[0].rotation.z+=.53*Math.sin(u*19);
 }
 if(kind==='boss'&&body.crown){
  const o=body.crown;if(!neutralCrown.has(o))neutralCrown.set(o,{position:o.position.clone(),rotation:o.rotation.clone()});
  const base=neutralCrown.get(o);o.position.copy(base.position);o.position.x+=u*.72*s.crown;o.position.y+=1.1*s.crown;
  o.rotation.copy(base.rotation);o.rotation.z+=u*3.2*s.crown;o.rotation.x+=2.1*s.crown;
 }
 return s;
}
export function makeLantern(scene,hero){
 const {socket,arm,palm}=attachHand(hero,'left',[.012,-.012,.018]);
 const hinge=group(socket);
 const iron=0x403129,brass=0x9f643a,trim=0xedbf7c;
 tube(hinge,brass,[[-.097,-.197,0],[-.130,-.106,0],[-.076,-.024,0],[0,.016,0],[.076,-.024,0],[.130,-.106,0],[.097,-.197,0]],.023,2);
 const latch=cyl(hinge,trim,0,-.198,0,.080,.044,.131,2);latch.rotation.y=.16;
 cyl(hinge,iron,0,-.235,0,.119,.075,.171,2);
 cyl(hinge,brass,0,-.477,0,.168,.070,.130,2);
 cyl(hinge,trim,0,-.445,0,.156,.032,.161,2);
 const glass=new T.MeshStandardMaterial({color:0xffc97f,emissive:0xfa9b22,emissiveIntensity:.36,transparent:true,opacity:.39,roughness:.19,depthWrite:false,side:T.DoubleSide});
 cyl(hinge,glass,0,-.342,0,.132,.218,.147);
 for(const a of [Math.PI*.25,Math.PI*.75,Math.PI*1.25,Math.PI*1.75]){
  const x=Math.cos(a)*.141,z=Math.sin(a)*.141;
  box(hinge,iron,x,-.343,z,.028,.226,.028,.010,2);
 }
 const flame=group(hinge,0,-.353,0);
 const bright=new T.MeshBasicMaterial({color:0xffe9ac,fog:false});
 const orange=new T.MeshBasicMaterial({color:0xffad55,fog:false});
 orb(flame,orange,0,-.015,0,.076,.116,.071);
 const tip=orb(flame,bright,0,.013,.008,.051,.075,.050);
 const light=new T.PointLight(0xffb96b,0,16,2);light.name='Handheld lantern light';scene.add(light);
 const rotate=new T.Quaternion(),wobble=new T.Quaternion(),euler=new T.Euler();
 let lit=false;
 socket.name='Left hand lantern grip';
 socket.visible=false;
 return {
  socket,hinge,flame,light,arm,palm,
  setNight(value){const enabled=!!value;if(enabled===lit)return;lit=enabled;socket.visible=lit;light.intensity=lit?57:0;},
  update(t,p,reduced=false){
   if(!lit)return;
   const swing=reduced?.025:1,pace=clamp(p.moving??0),hurt=clamp(((p.hurt??0)-1.54)/.46);
   const lean=clamp((p.shift??0)*-.007,-.12,.12);
   arm.rotation.x=-.56+Math.sin(t*12.5+.38)*.18*swing*pace-.12*hurt;
   arm.rotation.y=.06+lean*.22;
   arm.rotation.z=.66+lean+.06*hurt;
   arm.getWorldQuaternion(rotate);
   euler.set(.12+Math.sin(t*9.4)*.19*swing*pace,Math.sin(t*5.2)*.12*swing,.09+Math.sin(t*7.2+.7)*.18*swing*pace-lean*.24);
   wobble.setFromEuler(euler);hinge.quaternion.copy(rotate.invert()).multiply(wobble);
   const flutter=1+.065*Math.sin(t*17)+.035*Math.sin(t*31);
   tip.scale.y=.079*flutter; light.intensity=55+4*flutter;
   flame.getWorldPosition(light.position);
  }
 };
}

