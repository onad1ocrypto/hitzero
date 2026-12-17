import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Runner,LANES,START_Y,RUN_PACE} from '../src/runner.mjs';
import {rounds,coin} from '../src/rules.mjs';
import {forestTime} from '../src/showtime.mjs';
import {TrailEffects,isFireflyCue} from '../src/forest-challenges.mjs';
import {RunnerRig} from '../src/camera.mjs';
import {SoftRenderer} from '../src/software.mjs';
import {perfectMinimum,chooseRootLanes,approachDistance,protectedAt,ROOT_LEAD_SECONDS,ROOT_SAFE_WINDOW,ROOT_CONTACT_BACK} from '../src/challenges.mjs';
let n=0;
const eq=(a,b,label)=>{assert.deepEqual(a,b,label);n++};
const ok=(v,label)=>{assert(v,label);n++};
const make=()=>{const ev=[],g=new Runner((k,o)=>ev.push([k,{...o}]));return {g,ev};};
const dt=1/75;
const advance=(g,sec,cb=()=>({}))=>{for(let i=0;i<sec/dt;i++)g.tick(dt,cb(i));};
const hit=(g,e,val)=>g.hit(e,{val,dx:0,dy:-1});
const dp=[0];
for(let i=1;i<=120;i++)dp.push(1+Math.min(...coin.filter(k=>k<=i).map(k=>dp[i-k])));
for(let i=-120;i<=120;i++)eq(perfectMinimum(i),dp[Math.abs(i)]);
eq(perfectMinimum(16),3);eq(perfectMinimum(-16),3);eq(perfectMinimum(0),0);
for(let mask=0;mask<8;mask++)for(let preferred=0;preferred<3;preferred++){
 const occupied=new Set([0,1,2].filter(i=>mask&(1<<i)));
 const a=chooseRootLanes(preferred,occupied);
 if(a){ok(!occupied.has(a.safe)&&!occupied.has(a.lane));eq(Math.abs(a.safe-a.lane),1);}
 else ok(occupied.size>=2||occupied.has(1));
}
{
 const {g,ev}=make();g.begin();
 advance(g,1.95);eq(g.rootObstacle,null,'Keep the opening tutorial free of roots.');
 g.startRound(1);g.enemies[0].y=-30;
 advance(g,2.00);
 const root=g.rootObstacle;
 ok(root&&!root.passed);ok(root.ahead/root.lead>.94,'Initial warning appears before the threat reaches the runner.');
 ok(root.lead/RUN_PACE[g.wave]>=ROOT_LEAD_SECONDS-.001);
 eq(root.lane,1);ok(root.safe!==root.lane&&Math.abs(root.safe-root.lane)===1);
 eq(ev.filter(([name])=>name==='root-warning').length,1);
 const score=g.score,hearts=g.hearts;
 g.enemies=[];g.queue=[];
 g.setLane(root.safe);advance(g,ROOT_LEAD_SECONDS+.32);
 eq(g.hearts,hearts);eq(g.score,score);ok(ev.some(([name])=>name==='root-pass'));
}
{
 const {g,ev}=make();g.begin();g.startRound(1);g.enemies=[];g.queue=[];
 g.planRoot();g.rootObstacle.ahead=-ROOT_CONTACT_BACK+.01;g.stepRoots(.1);
 eq(g.hearts,2);eq(g.score,0);
 eq(ev.filter(([name])=>name==='root-hit').length,1);
 eq(ev.find(([name])=>name==='hurt')[1].cause,'root');
 g.stepRoots(.12);eq(g.hearts,2,'Root can only collide once.');
 g.planRoot();g.rootObstacle.ahead=-ROOT_CONTACT_BACK+.01;g.stepRoots(.1);eq(g.hearts,2,'Keep normal invulnerability after a hit.');
 g.hearts=1;g.player.hurt=0;g.planRoot();g.rootObstacle.ahead=-ROOT_CONTACT_BACK+.01;g.stepRoots(.1);
 eq(g.hearts,0);eq(g.mode,'lost');eq(ev.at(-1)[0],'lost');
 g.retry();eq(g.rootObstacle,null);eq(g.rootCount,0);eq(g.hearts,3);
}
{
 const {g}=make();g.begin();g.startRound(4);const lead=RUN_PACE[4]*ROOT_LEAD_SECONDS;
 for(const lane of [0,1,2]){
  g.enemies=[{entry:{lane},x:LANES[lane],n:5,y:START_Y-lead,passed:false,boss:false}];
  g.rootObstacle=null;
  if(lane===1){ok(!g.planRoot(),'Wait when the only free lanes are separated by a crossing monster.');eq(g.rootObstacle,null);}
  else{ok(g.planRoot());const r=g.rootObstacle;ok(r.lane!==lane&&r.safe!==lane);}
 }
 g.enemies=[0,1,2].map(lane=>({entry:{lane},x:LANES[lane],n:5,y:START_Y-lead,passed:false,boss:false}));
 g.rootObstacle=null;ok(!g.planRoot());eq(g.rootObstacle,null,'Postpone rather than create a root with no safe route.');
 // Test the protected escape lane for enemy spawns after warning assembly.
 g.enemies=[];ok(g.planRoot());const root=g.rootObstacle;
 const queued=g.queue[0];queued.lane=root.safe;
 const naturalDistance=Math.min(g.farLimit-2,RUN_PACE[g.wave]*(Math.max(5.8,7.1-.09*g.wave)+(Math.abs(queued.n)>=28?.82:0)));
 root.ahead=approachDistance(START_Y,START_Y-naturalDistance,queued.boss);
 ok(protectedAt(root,root.ahead+ROOT_SAFE_WINDOW-.01));ok(!protectedAt(root,root.ahead+ROOT_SAFE_WINDOW+.01));
 eq(g.spawn(),null,'Do not place a new monster in the reserved lane near impact.');eq(g.queue[0],queued);
 queued.lane=root.lane;
 eq(g.spawn(),null,'Do not stack a new monster on the raised branch.');eq(g.queue[0],queued);
 root.passed=true;eq(g.spawn().entry,queued);
}
for(const [attempt,expected] of [[[10,5,1],1],[[5,5,5,1],0],[[10,10,5,1],0],[[1,5,10],1]]){
 for(const sign of [-1,1]){
  const {g,ev}=make();g.begin();
  const monster=g.enemies[0];monster.n=monster.entry.n=monster.entry.value=16*sign;
  for(const step of attempt)hit(g,monster,step);
  eq(monster.n,0);eq(g.medals,expected);
  eq(ev.filter(([k])=>k==='perfect').length,expected);
  eq(g.score,100+(attempt.filter((_,i)=>i<attempt.length-1&&!(i===1&&attempt[1]===10&&attempt[0]===10)).length)*10,'Medals do not alter the former score rules.');
 }
}
{
 const {g}=make();g.begin();const first=g.enemies[0];
 g.fire();eq(first.entry.attempts,0,'A projectile not hitting a target cannot spoil its medal.');
 first.n=first.entry.n=first.entry.value=16;
 hit(g,first,10);eq(first.entry.attempts,1);
 g.flee(first,false);g.queue=[first.entry];const later=g.spawn();
 eq(later.n,6);eq(later.entry.attempts,1);hit(g,later,5);hit(g,later,1);
 eq(g.medals,1,'A dodged returning monster retains its correct count.');
 g.startRound(2);const e=g.enemies[0];e.n=e.entry.value=10;hit(g,e,10);eq(g.medals,2);
 g.mode='lost';g.retry();eq(g.medals,1,'A round retry restores the medal checkpoint and cannot inflate a run.');
 g.begin();eq(g.medals,0);
}
for(let wave=0;wave<10;wave++){
 const {g}=make();g.begin();if(wave!==0)g.startRound(wave);
 const fake={passed:false};eq(isFireflyCue(forestTime(wave).night,fake),wave>=2&&wave<=4);
 eq(isFireflyCue(forestTime(wave).night,{passed:true}),false);
 eq(isFireflyCue(forestTime(wave).night,null),false);
}
{
 const makeElement=()=>({hidden:true,textContent:'',style:{},dataset:{},removeAttribute(k){delete this.dataset[k.replace(/^data-/,'')]}});
 const dom={};const fake={getElementById:id=>dom[id]??(dom[id]=makeElement())};
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1,.21,150),fx=new TrailEffects(scene,fake),rig=new RunnerRig(camera);
 const p={x:0,y:START_Y};rig.setSize(420,650);rig.step(p,{x:4.1,y:48},0,{instant:true});
 const root={lane:1,safe:0,y:START_Y-2.9,ahead:2.9,lead:23,passed:false,removed:0};
 const arena={w:420,h:650,g:{lane:1},reduced:false,theme:{night:false},lantern:{light:{intensity:0,position:new T.Vector3(0,1,2)}},at:(x,z,y)=>rig.project(x,z,y)};
 fx.update(arena,root,.29);
 ok(fx.base.visible&&!dom['root-readout'].hidden);eq(dom['root-readout'].dataset.blocked,'1');eq(dom['root-lane-text'].textContent,'Center');eq(dom['world-safe'].hidden,true);ok(!fx.path.visible);
 arena.theme.night=true;arena.lantern.light.intensity=60;fx.update(arena,root,1.7);
 ok(fx.path.visible&&!dom['world-safe'].hidden);eq(dom['world-safe-text'].textContent,'Safe: Left');
 globalThis.window={devicePixelRatio:1};
 const r=new SoftRenderer({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
 r.setSize(420,650);r.render(scene,camera);
 let fog=0;for(let i=3;i<r.rgba.length;i+=4)if(r.rgba[i]>0)fog++;
 ok(fog>900,'The obstacle and safe rail draw real 3D pixels without WebGL.');
 root.passed=true;fx.update(arena,root,1.8);
 ok(dom['root-readout'].hidden&&dom['world-safe'].hidden&&!fx.path.visible);
 fx.reset();eq(fx.base.visible,false);
}
const html=fs.readFileSync('dist/index.html','utf8');
for(const s of ['Tricky Roots','Firefly Trail','Perfect Count medals','Root ahead:','Perfect Count!','Safe:'])ok(html.includes(s),s);
console.log('PASS:',n,'root fairness, collision, escape, medals, checkpoint, night cue, and 3D assertions.');

