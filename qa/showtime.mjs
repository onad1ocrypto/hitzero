import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {Runner} from '../src/runner.mjs';
import {makeActor,pose} from '../src/models.mjs';
import {HAND} from '../src/handcraft.mjs';
import {SoftRenderer} from '../src/software.mjs';
import {ROUND_TIMES,forestTime,defeatKind,bodyKind,defeatShape,applyDefeat,resetDefeat,DEFEATS,makeLantern,ZERO_REACTION_SECONDS} from '../src/showtime.mjs';
let tests=0;
const eq=(a,b,message)=>{assert.deepEqual(a,b,message);tests++};
const yes=(a,message)=>{assert(a,message);tests++};
eq(ROUND_TIMES.length,10);
eq(new Set(ROUND_TIMES.map(x=>x.name)).size,3);
eq(new Set(ROUND_TIMES.map(x=>x.sky.join(','))).size,3);
eq(ROUND_TIMES.map(x=>x.phase),['day','day','night','night','night','morning','morning','morning','day','day']);
eq(ROUND_TIMES.flatMap((x,i)=>x.night?[i+1]:[]),[3,4,5]);
eq(ROUND_TIMES.flatMap((x,i)=>i>0&&x!==ROUND_TIMES[i-1]?[i+1]:[]),[3,6,9],'No new environment is created mid-block.');
eq(ROUND_TIMES.map(x=>x.terrain),[0,0,0,0,0,1,1,1,0,0],'Track palette stays consistent inside each block.');
eq(ROUND_TIMES[0],ROUND_TIMES[8],'Return to the same daylight after morning.');
eq(forestTime(-1),ROUND_TIMES[0]);
for(const o of ROUND_TIMES){
 yes(o.hemi>=.85&&o.rim>=1.08,'Preserve enough ambient light to see the models.');
 yes(o.sky.length===3&&o.mist[1]>o.mist[0]&&o.env.length===3,'Projection theme is complete.');
}
const scene=new T.Scene(),hero=makeActor(scene,'hero'),lamp=makeLantern(scene,hero);
eq(lamp.socket.parent,hero.arms[HAND.left],'Lamp grip belongs to the anatomical left hand.');
eq(lamp.socket.parent,hero.hands[HAND.left].parent);
yes(lamp.socket.position.distanceTo(hero.hands[HAND.left].position)<.035);
eq(lamp.socket.visible,false);eq(lamp.light.intensity,0);
const heroPos={x:0,y:2.65,moving:1,kick:0,hurt:0,cheer:0};
for(const i of [0,1,2,3,4,5,6,7,8,9,0]){
 const m=forestTime(i);lamp.setNight(m.night);
 pose(hero,.67,heroPos,.26,0,-1,1.13);lamp.update(.67,heroPos);
 eq(lamp.socket.visible,!!m.night);
 if(m.night){
  yes(lamp.light.intensity>45&&lamp.light.distance>=12&&!lamp.light.castShadow);
  yes(lamp.light.position.distanceTo(lamp.flame.getWorldPosition(new T.Vector3()))<.0001);
  const old=lamp.light.position.clone();
  pose(hero,1.14,{...heroPos,x:2.72},.26,0,-1,1.13);lamp.update(1.14,{...heroPos,x:2.72,shift:2.72});
  yes(old.distanceTo(lamp.light.position)>2.2,'Light follows the hand down another lane.');
  yes(lamp.flame.getWorldPosition(new T.Vector3()).y<lamp.socket.getWorldPosition(new T.Vector3()).y-.2,'Lamp hangs below the actual hand.');
 }else eq(lamp.light.intensity,0);
}
const shot=val=>({val,dx:0,dy:-1});
for(const [value,expected] of [[5,'red'],[-5,'blue'],[-50,'boss']]){
 const events=[],g=new Runner((n,o)=>events.push([n,o]));g.begin();
 const target=g.enemies[0];target.n=value;target.entry.value=value;target.boss=expected==='boss';
 if(expected!=='boss'){
  g.hit(target,shot(10));eq(target.n,value);eq(target.dead,0);
  g.hit(target,shot(1));eq(Math.abs(target.n),4);eq(target.dead,0);
  for(let j=0;j<4;j++)g.hit(target,shot(1));
 }else for(let j=0;j<5;j++)g.hit(target,shot(10));
 eq(target.n,0);eq(target.dead,ZERO_REACTION_SECONDS);eq(defeatKind(target),expected);
 eq(bodyKind(target),expected==='red'?'red':'blue');eq(events.filter(([n])=>n==='zero').length,1);eq(g.total,1);
 yes(g.nearest()!==target,'Animated defeated monster must not receive another shot.');
 g.tick(.12);yes(target.dead>1.1&&target.dead<1.3,'The expressive pose remains on screen long enough.');
 const model=makeActor(scene,bodyKind(target));const crown=model.crown.position.clone();
 pose(model,.40,{...target,dead:0,dt:1},.26,0,-1,1);
 const s=applyDefeat(model,target,.16,0);
 yes(model.eyes[0].scale.y>1.56);yes(model.lips.scale.y>1.9,'Exaggerate the gasp with actual face meshes.');
 if(expected==='boss'){yes(model.crown.position.y>crown.y);resetDefeat(model);yes(model.crown.position.equals(crown));}
 yes(s.gasp>.66);
}
eq(Object.values(DEFEATS).map(o=>o.word),['EEP!','BLORP!','MY CROWN!']);
yes(defeatShape('red',.48).spin>defeatShape('blue',.48).spin+1);
yes(defeatShape('blue',.80).scaleY<.65);
yes(defeatShape('boss',.47).crown>.9);
yes(defeatShape('red',.49,true).y<defeatShape('red',.49,false).y);

{
 const g=new Runner();g.begin();g.startRound(1);
 yes(!forestTime(g.wave).night,'Round 2 is still daylight.');
 for(const i of [2,3,4]){
  g.startRound(i);const nightColor=forestTime(g.wave);
  yes(nightColor.night);
  g.mode='lost';g.retry();eq(forestTime(g.wave),nightColor,'Night remains on a same-round retry.');
 }
 g.startRound(5);eq(forestTime(g.wave).phase,'morning');
 g.startRound(8);eq(forestTime(g.wave).phase,'day');
}
{
 globalThis.window={devicePixelRatio:1};
 const sc=new T.Scene(),camera=new T.PerspectiveCamera(52,1,.15,85);
 camera.position.set(0,5,8);camera.lookAt(0,0,0);
 const floor=new T.Mesh(new T.PlaneGeometry(24,24,24,24).rotateX(-Math.PI*.5),new T.MeshStandardMaterial({color:0x8f8f8f,side:T.DoubleSide}));
 sc.add(floor);
 const local=new T.PointLight(0xffb96b,58,13);local.position.set(0,1.15,0);sc.add(local);
 sc.userData.trackTints=[.67,.79,.93];
 const renderer=new SoftRenderer({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
 renderer.setSize(344,344);
 const sample=(x,z)=>{const p=new T.Vector3(x,0,z).project(camera),xx=Math.round(172*(1+p.x)),yy=Math.round(172*(1-p.y)),i=(yy*344+xx)*4;return Array.from(renderer.rgba.slice(i,i+4));};
 renderer.render(sc,camera);const nearOff=sample(0,0),farOff=sample(8,-5);
 sc.userData.trackLantern=local;renderer.render(sc,camera);const nearOn=sample(0,0),farOn=sample(8,-5);
 yes(nearOff[3]===255&&nearOn[3]===255&&farOn[3]===255);
 yes(nearOn[0]>nearOff[0]+55&&nearOn[0]>nearOn[2]+30,'The CPU fallback lights pixels with a warm glow.');
 yes(farOn[0]-farOff[0]<10,'The night lamp is a local light, not a filter on the full view.');
 local.intensity=0;renderer.render(sc,camera);eq(sample(0,0),nearOff,'Turning off the light restores the original ambience.');
}
const bundle=fs.readFileSync('dist/index.html','utf8');
for(const x of ['Canopy Day','Lantern Night','First Light','EEP!','BLORP!','MY CROWN!','Handheld lantern light'])yes(bundle.includes(x),x);
console.log('PASS:',tests,'atmosphere, exact-zero reaction, lantern rig and pixel-light assertions.');

