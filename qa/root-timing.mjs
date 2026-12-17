import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Runner,LANES,START_Y,RUN_PACE} from '../src/runner.mjs';
import {RunnerRig} from '../src/camera.mjs';
import {ROOT_LEAD_SECONDS,ROOT_REACH_FULL_SECONDS,ROOT_CONTACT_BACK,ROOT_MESH_HEIGHT,rootRise,rootContact,rootSecondsLeft} from '../src/challenges.mjs';
let count=0;
const yes=(x,s)=>{assert(x,s);count++};
const eq=(x,y,s)=>{assert.deepEqual(x,y,s);count++};
const DT=1/120;
const notes=[];
for(let wave=0;wave<10;wave++){
 const [rate] = [RUN_PACE[wave]],lead=rate*ROOT_LEAD_SECONDS;
 const initial={lead,ahead:lead,lane:1,passed:false};
 yes(rootRise(initial)*ROOT_MESH_HEIGHT>.48,'A raised root is visible at the first warning, not just a flat circle.');
 const full=lead-rate*ROOT_REACH_FULL_SECONDS;
 eq(rootRise({...initial,ahead:full}),1);
 yes(rootSecondsLeft({...initial,ahead:full})>=2.96);
 const meaningful=rate*3.46;
 yes(rootRise({...initial,ahead:meaningful})*ROOT_MESH_HEIGHT>=.70);
 const interval=(meaningful+ROOT_CONTACT_BACK)/rate;
 yes(interval>=3.50,'Visible wood has over 3.5 seconds before damage at every speed.');
 for(const [w,h] of [[340,590],[390,844],[844,390],[1363,936]]){
  for(const wide of [false,true])for(const l of LANES)for(const x of LANES){
   const cam=new T.PerspectiveCamera(52,1,.21,150),rig=new RunnerRig(cam);
   rig.mode(wide);rig.setSize(w,h);rig.step({x:l,y:START_Y},{x:4.1,y:48},0,{instant:true});
   const far=START_Y-meaningful;
   const foot=rig.project(x,far,.02),tip=rig.project(x,far,rootRise({...initial,ahead:meaningful})*ROOT_MESH_HEIGHT);
   const left=rig.project(x-.88,far,.13),right=rig.project(x+.88,far,.13);
   yes(left.inFront&&right.inFront&&tip.inFront,'The wood is in front of the camera, regardless of lane.');
   yes(left.x>=7&&right.x<=w-7&&tip.y>=96&&foot.y<=h-78,'Visible root fits the field, not behind the HUD or controls.');
   yes(foot.y-tip.y>=5.7&&right.x-left.x>=14,'The real silhouette, not just the overlay, occupies meaningful pixels on every view.');
  }
 }
 for(const choice of ['stay','late','early']){
  const log=[],g=new Runner((k,o)=>log.push([k,{...o}]));g.begin();
  g.startRound(wave);g.enemies=[];g.queue=[];
  yes(g.planRoot());const root=g.rootObstacle;
  yes(root.y<START_Y-17.5);
  let visible=null,fullTime=null,stepAt=0,healthAtCenter=null;
  while(!root.passed&&g.time<12){
   if(rootRise(root)*ROOT_MESH_HEIGHT>=.70&&visible===null)visible=g.clock;
   if(rootRise(root)>=.999&&fullTime===null)fullTime=g.clock;
   const at=choice==='late'?.30:choice==='early'?3:0;
   if(choice!=='stay'&&!stepAt&&root.ahead<=at){stepAt=g.clock;g.setLane(root.safe);}
   if(root.ahead<=.10&&root.ahead>=0)healthAtCenter=g.hearts;
   g.tick(DT);
  }
  yes(root.passed,'The event resolves once.');
  eq(healthAtCenter,3,'No life is lost while the visible roots are still ahead.');
  eq(g.hearts,choice==='stay'?2:3);
  eq(log.filter(([k])=>k==='root-hit').length,choice==='stay'?1:0);
  eq(log.filter(([k])=>k==='root-pass').length,choice==='stay'?0:1);
  yes(g.clock-visible>=3.45,'Meaningfully visible geometry precedes any possible collision by enough time.');
  yes(g.clock-fullTime>=2.95,'The root is fully tall for roughly three seconds before contact.');
  if(choice==='late')yes(g.clock-stepAt<.24,'A genuinely last-moment move already underway is accepted.');
  if(wave===9)notes.push({choice,visualSeconds:Number((g.clock-visible).toFixed(2)),fullSeconds:Number((g.clock-fullTime).toFixed(2)),damageDist:Number(root.ahead.toFixed(2)),hearts:g.hearts});
 }
}
const stand={ahead:-.53,lane:1,passed:false};
eq(rootContact({...stand,ahead:.22},0,1,0,false),false);
eq(rootContact(stand,0,1,0,false),true);
eq(rootContact(stand,.17,0,0,false),true);
eq(rootContact(stand,.31,0,0,false),false);
eq(rootContact(stand,.89,1,0,false),false);
eq(rootContact(stand,0,1,0,true),false);
const bundle=fs.readFileSync('dist/index.html','utf8');
yes(bundle.includes('Switch lanes'));
console.log('PASS:',count,'root visibility, late sidestep, and across-speed collision assertions',notes);

