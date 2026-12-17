import * as T from 'three';
import {group,orb,pencil} from './models.mjs';

// The face looks along model-local +Z. At the front of the model +X is the
// viewer's right and the explorer's LEFT; a behind-the-shoulder camera reverses that view.
export const HAND=Object.freeze({right:0,left:1});
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const GRIP=new T.Vector3(.029,-.253,-.007),TIP=new T.Vector3(.020,.642,.064);
const SHAFT=TIP.clone().sub(GRIP).normalize();
export const SHOT_PLANE=1.10;
export const BOLT_BLEND_TIME=.18;

export function attachHand(hero,side,offset=[0,0,0]){
 const index=HAND[side],arm=hero.arms[index],palm=hero.hands[index];
 const socket=group(arm,palm.position.x+offset[0],palm.position.y+offset[1],palm.position.z+offset[2]);
 socket.name=side==='right'?'Right hand grip':'Left hand grip';
 return {socket,arm,palm};
}

export function makeWand(hero){
 const {socket,arm,palm}=attachHand(hero,'right',[-.006,-.005,.019]);
 const hinge=group(socket),rod=pencil(hinge);
 rod.name='Magic wand';
 rod.scale.setScalar(.87);rod.position.copy(GRIP).multiplyScalar(-.87);
 const tip=group(rod,TIP.x,TIP.y,TIP.z),heel=group(rod,.015,-.48,0);
 tip.name='Wand spell origin';
 const tipStone=new T.MeshBasicMaterial({color:0xffdca2});
 orb(rod,tipStone,TIP.x,TIP.y,TIP.z+.025,.056,.063,.050);
 const bind=palm.position.clone().normalize(),toward=new T.Vector3(),localAim=new T.Vector3(),parentQ=new T.Quaternion();
 const worldQ=new T.Quaternion(),hingeQ=new T.Quaternion(),gripWorld=new T.Vector3();
 const aimPoint=new T.Vector3(),axis=new T.Vector3(),tipWorld=new T.Vector3();
 return {socket,arm,palm,hinge,rod,tip,heel,tipWorld,
  update(t,p,aim,reduced=false){
   // Raise the right arm into the cast and reach forward when aiming across
   // the chest, but never move the mount relative to the palm.
   const recoil=clamp((p.kick??0)/.20),reach=smooth(recoil*1.7);
   const stride=Math.sin(t*12.5)*clamp(p.moving??0)*(reduced?.09:1);
   const hurt=clamp(((p.hurt??0)-1.54)/.46);
   arm.parent.getWorldQuaternion(parentQ);
   localAim.set(aim.x,0,aim.y).applyQuaternion(parentQ.invert());
   const cross=clamp((localAim.x+.10)*.94);
   const out=clamp((p.shift??0)*.008,-.09,.09);
   toward.set(-.66+reach*.16-out-.13*hurt+localAim.x*.16,
     -.81+reach*.25+hurt*.11,
     .39+.30*reach+.32*cross+.15*stride*(1-.69*reach)-.085*recoil+.08*hurt).normalize();
   arm.quaternion.setFromUnitVectors(bind,toward);

   socket.getWorldPosition(gripWorld);
   const ahead=8.8,carryOut=5.9*(1-reach);
   aimPoint.set(p.x+aim.x*ahead-aim.y*carryOut,SHOT_PLANE+2.72*(1-reach)+.17*recoil,p.y+aim.y*ahead+aim.x*carryOut);
   axis.copy(aimPoint).sub(gripWorld).normalize();
   socket.getWorldQuaternion(worldQ);
   hingeQ.setFromUnitVectors(SHAFT,axis);
   hinge.quaternion.copy(worldQ.invert()).multiply(hingeQ);
   tip.getWorldPosition(tipWorld);
   return tipWorld;
  }
 };
}

// Preserve the exact collision ray. Only its visual starts at the hand-held tip,
// coming together with the original game trajectory in the first 180 ms.
export function captureBolt(shot,tip){
 return {tip:tip.clone(),x:shot.x,z:shot.y};
}
export function visualBolt(shot,start,past=0,out=new T.Vector3()){
 if(!start){
  const d=past>0?.88:0;
  return out.set(shot.x-shot.dx*d,SHOT_PLANE,shot.y-shot.dy*d);
 }
 const time=Math.max(0,shot.dt-past),frac=shot.dt>0?time/shot.dt:0;
 const weight=1-smooth(time/BOLT_BLEND_TIME);
 return out.set(
  start.x+(shot.x-start.x)*frac+(start.tip.x-start.x)*weight,
  SHOT_PLANE+(start.tip.y-SHOT_PLANE)*weight,
  start.z+(shot.y-start.z)*frac+(start.tip.z-start.z)*weight
 );
}

