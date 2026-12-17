import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Arena} from '../src/arena.mjs';
import {Runner,LANES,START_Y} from '../src/runner.mjs';
import {RunnerRig} from '../src/camera.mjs';
import {makeActor} from '../src/models.mjs';
import {HAND,makeWand,captureBolt,visualBolt,SHOT_PLANE,BOLT_BLEND_TIME} from '../src/handcraft.mjs';
import {makeLantern,forestTime} from '../src/showtime.mjs';
import {SoftRenderer} from '../src/software.mjs';
let passed=0;
const yes=(v,label)=>{assert(v,label);passed++};
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);passed++};
const v=()=>new T.Vector3();
const near=(a,b)=>a.distanceTo(b)<.00005;
const normal=(x,z)=>{const n=Math.hypot(x,z);return {x:x/n,y:z/n};};
const playable=(scene=new T.Scene())=>{
 const hero=makeActor(scene,'hero'),wand=makeWand(hero),lantern=makeLantern(scene,hero);
 return Object.assign(Object.create(Arena.prototype),{hero,wand,lantern,reduced:false,boltOrigin:new WeakMap(),time:0,castAim:null});
};
{
 const a=playable(),{hero,wand,lantern}=a;
 eq(HAND,{right:0,left:1});
 eq(wand.socket.parent,hero.hands[0].parent);
 eq(lantern.socket.parent,hero.hands[1].parent);
 yes(wand.socket.parent.position.x<0);
 yes(lantern.socket.parent.position.x>0);
 const P={x:0,y:START_Y,moving:1,kick:0,hurt:0,cheer:0,shift:0};
 const poses=[
  ['idle',{...P,moving:0},normal(0,-1)],
  ['regular run',P,normal(0,-1)],
  ['cutting left',{...P,x:LANES[0],shift:-27},normal(.53,-.94)],
  ['cutting right',{...P,x:LANES[2],shift:29},normal(-.53,-.94)],
  ['fire straight',{...P,kick:.20},normal(0,-1)],
  ['fire cross left',{...P,x:LANES[2],shift:24,kick:.20},normal(-.88,-.49)],
  ['fire right',{...P,x:LANES[0],shift:-23,kick:.20},normal(.88,-.49)],
  ['wide cross chest',{...P,kick:.20},normal(-.99,-.10)],
  ['wide outward',{...P,kick:.20},normal(.99,-.10)],
  ['recoil settle',{...P,kick:.066},normal(-.72,-.70)],
  ['taking a hit',{...P,x:LANES[0],shift:-17,hurt:1.93},normal(0,-1)],
  ['invulnerability blink',{...P,hurt:.77},normal(.41,-.72)],
  ['exact-zero cheer',{...P,cheer:.53},normal(-.37,-.8)]
 ];
 const extremes={shaft:Infinity,lamp:Infinity,directionalDot:1,rightWristOffset:0,leftWristOffset:0};
 for(const day of [true,false]){
  lantern.setNight(!day);
  for(const [label,p,aim] of poses){
   for(const time of [0,.125,.399,.741,1.3,2.7]){
    const tip=a.poseExplorer(time,p,aim);
    const r=wand.socket.getWorldPosition(v()),rp=hero.hands[0].getWorldPosition(v());
    const l=lantern.socket.getWorldPosition(v()),lp=hero.hands[1].getWorldPosition(v());
    const actualGrip=wand.rod.localToWorld(new T.Vector3(.029,-.253,-.007));
    yes(near(actualGrip,r),label+': the shaft must cross the hand pivot without a gap.');
    yes(near(tip,wand.tip.getWorldPosition(v())));
    extremes.rightWristOffset=Math.max(extremes.rightWristOffset,r.distanceTo(rp));
    extremes.leftWristOffset=Math.max(extremes.leftWristOffset,l.distanceTo(lp));
    yes(r.distanceTo(rp)<.030,label+': right grip stays inside the hand mesh.');
    yes(l.distanceTo(lp)<.031,label+': left grip stays inside the hand mesh.');
    yes(r.distanceTo(l)>.52,label+': props stay on opposite arms.');
    eq(lantern.socket.visible,!day);
    if(!day){
     const at=lantern.flame.getWorldPosition(v());
     yes(near(at,lantern.light.position));
     yes(at.y<l.y-.29,label+': lantern hangs below its hand.');
     const inBody=hero.bob.worldToLocal(at.clone());
     extremes.lamp=Math.min(extremes.lamp,inBody.x);
     yes(inBody.x>.35,label+': left lantern cage must clear the body.');
    }else eq(lantern.light.intensity,0);
    const shaftEnd=wand.heel.getWorldPosition(v()),shaftAxis=tip.clone().sub(r).normalize();
    const aimFit=shaftAxis.dot(new T.Vector3(aim.x,0,aim.y));
    if((p.kick??0)>.17){extremes.directionalDot=Math.min(extremes.directionalDot,aimFit);yes(aimFit>.970,label+': raised wand points down the intended shot line.');}
    for(let u=0;u<=10;u++){
     const q=hero.bob.worldToLocal(shaftEnd.clone().lerp(tip,u/10));
     const space=(q.x/.31)**2+((q.y+.17)/.37)**2+((q.z-.035)/.249)**2;
     extremes.shaft=Math.min(extremes.shaft,space);
     yes(space>1.0,label+': the wand passes through the tunic.');
    }
   }
  }
 }
 lantern.setNight(true);
 for(const [w,h] of [[1363,936],[390,844],[844,390]]){
  for(const wide of [false,true]){
   a.poseExplorer(.31,P,normal(0,-1));
   const rig=new RunnerRig(new T.PerspectiveCamera(54,1,.21,150));
   rig.setSize(w,h);rig.mode(wide);rig.step(P,{x:4.1,y:48},0,{instant:true});
   const point=o=>rig.project(o.x,o.z,o.y);
   const r=point(wand.socket.getWorldPosition(v())), l=point(lantern.socket.getWorldPosition(v())), c=point(hero.bob.getWorldPosition(v()));
   yes(l.x<c.x-10&&r.x>c.x+10,'When viewed from the rear, lamp is visibly left and wand visibly right.');
   yes(point(wand.tipWorld).inFront&&point(lantern.flame.getWorldPosition(v())).inFront,'Both props render in front of the camera.');
  }
 }
 console.log('Grip audit extremes:',extremes);
}
{
 const a=playable(),g=new Runner((key)=>{if(key==='fire')a.stampBolt(g.shots.at(-1));});a.g=g;g.begin();g.aimAt(.91,START_Y-12);g.fire();
 const s=g.shots[0],start=a.boltOrigin.get(s),oX=s.x,oZ=s.y;
 yes(!!start);
 yes(near(start.tip,a.wand.tip.getWorldPosition(v())));
 yes(near(visualBolt(s,start),start.tip));
 const copy=captureBolt(s,a.wand.tipWorld);
 yes(near(copy.tip,start.tip));
 eq([s.x,s.y,s.dt],[oX,oZ,0],'The renderer cannot change the original position or time.');
 g.tick(.055);
 yes(near(visualBolt(s,start,.055),start.tip),'The visible initial trail starts at the wand tip.');
 yes(!near(visualBolt(s,start),new T.Vector3(s.x,SHOT_PLANE,s.y)));
 g.tick(BOLT_BLEND_TIME+.01);
 yes(near(visualBolt(s,start),new T.Vector3(s.x,SHOT_PLANE,s.y)),'The visual discharge converges onto the unchanged shot.');
}
{
 globalThis.window={devicePixelRatio:1};
 const scene=new T.Scene(),a=playable(scene),camera=new T.PerspectiveCamera(50,1,.21,150),rig=new RunnerRig(camera);
 const p={x:0,y:START_Y,moving:1,kick:.16,hurt:0,shift:0,cheer:0};
 a.lantern.setNight(true);a.poseExplorer(.42,p,normal(.2,-.98));
 rig.setSize(410,630);rig.step(p,{x:4.1,y:48},0,{instant:true});
 const renderer=new SoftRenderer({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
 renderer.setSize(410,630);
 renderer.render(scene,camera);const both=renderer.rgba.slice();
 a.wand.socket.visible=false;renderer.render(scene,camera);const lamp=renderer.rgba.slice();
 a.wand.socket.visible=true;a.lantern.setNight(false);renderer.render(scene,camera);const wand=renderer.rgba.slice();
 let lampPixels=0,wandPixels=0;
 for(let i=0;i<both.length;i+=4){
  if(Math.abs(both[i]-lamp[i])+Math.abs(both[i+1]-lamp[i+1])+Math.abs(both[i+2]-lamp[i+2])>31)wandPixels++;
  if(Math.abs(both[i]-wand[i])+Math.abs(both[i+1]-wand[i+1])+Math.abs(both[i+2]-wand[i+2])>31)lampPixels++;
 }
 yes(lampPixels>29&&wandPixels>29,'Both props contribute visible pixels to the near shoulder view.');
 eq(Array.from({length:10},(_,i)=>!!forestTime(i).night),[false,false,true,true,true,false,false,false,false,false]);
 console.log('Night render:',{lampPixels,wandPixels});
}
const html=fs.readFileSync('dist/index.html','utf8');
yes(html.includes('Right hand grip')&&html.includes('Left hand lantern grip')&&html.includes('Wand spell origin'));
console.log('PASS:',passed,'grip, movement, aiming, visual-origin and rendered prop assertions.');

