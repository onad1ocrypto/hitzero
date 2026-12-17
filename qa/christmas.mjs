import assert from 'node:assert/strict';
import * as T from 'three';
import {makeActor,pose} from '../src/models.mjs';
import {CHRISTMAS,snowSample,winterMat} from '../src/winter.mjs';
import {forestTime} from '../src/showtime.mjs';
import {ForestTrack,moods,TRACK_LENGTH} from '../src/forest.mjs';
import {LANES} from '../src/runner.mjs';
let checks=0;
const same=(a,b)=>{assert.deepEqual(a,b);checks++;};
const good=(value,message)=>{assert(value,message);checks++;};
const scene=new T.Scene(),hero=makeActor(scene,'hero');
same(hero.cap.parent,hero.head);same(hero.cap.name,'Christmas cap');
same(hero.hands.length,2);same(hero.hair.length,2);same(hero.eyes.length,2);
same(hero.base.getObjectByName('Christmas wool coat').material,winterMat('red'));
same(hero.base.getObjectByName('Evergreen scarf').material.color.getHex(),CHRISTMAS.green);
good(hero.eyes.every(eye=>eye.parent===hero.head),'Hat and eyes remain on the same expressive head rig.');
good(hero.arms.every(arm=>arm.getObjectByName('Winter coat cuff')?.material===winterMat('fur')));
const head=hero.head;
pose(hero,0.67,{x:0,y:2.65,moving:1,kick:.06,hurt:0},0,0,1);
same(hero.cap.parent,head);
good(hero.scarfTail.rotation.x>.30,'Scarf follows Tavi and sways during running.');
good(hero.cap.children.some(o=>o.material===winterMat('fur')));
good(hero.cap.children.some(o=>o.material===winterMat('red')));
const route=new ForestTrack(scene,moods[0],0);
const cam=new T.PerspectiveCamera(51,1,.21,150);cam.position.set(.94,3.45,7.82);cam.lookAt(0,1,-14);cam.updateMatrixWorld();
same(route.chunks.length,7);
for (const c of route.chunks){
 good(c.festive.length&&c.festive.every(o=>Math.abs(o.x)>3.88),'Decorative lighting stays off all three playable lanes.');
 good(c.root.children.filter(o=>o.material===winterMat('snow')).length>=9,'Real snow banks and drifts per route piece.');
 const laneSurface=c.root.children.find(o=>o.geometry?.parameters?.width===8.48);
 good(laneSurface?.position.y===-.043&&laneSurface.geometry.attributes.position.array.every((v,i)=>i%3!==1||Math.abs(v)<1e-8),'Signed shots and roots keep a genuinely flat field beneath all three snow lanes.');
}
for(let i=0;i<10;i++){
 const wave=forestTime(i);same(!!wave.night,i>=2&&i<5);
 same(wave.phase,i<2||i>=8?'day':i<5?'night':'morning');
 good(wave.mist[1]>48&&wave.hemi>.92,'Longer look-ahead and lighting preserve safe obstacle detection.');
 route.update(i*TRACK_LENGTH+.517,i*2.16,cam,{x:LANES[i%3],y:2.65});
 good(Array.from(route.festiveGlows()).length>0);
}
for(const [w,h,n] of [[1363,936,42],[844,390,42],[390,800,29],[340,590,29]]){
 same(snowSample(31,w,h,true),[]);
 for(const t of [0,1/60,1.53,53.2,99]){
  const f=snowSample(t,w,h);same(f.length,n);
  for(const [x,y,r,a] of f){
   good(x>=0&&x<w&&y>=0&&y<h&&r<2&&a>0&&a<.75);
   if(x>w*.29&&x<w*.71&&y>h*.26&&y<h*.78)good(a<.41&&r<1.4,'Center snow is visually subordinate to controls and safe-lane cues.');
  }
 }
 good(JSON.stringify(snowSample(0,w,h))!==JSON.stringify(snowSample(1,w,h)),'Snow actually falls.');
}
console.log('PASS:',checks,'Christmas attire identity, snow and seasonal scene assertions.');
