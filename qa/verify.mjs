import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Runner,LANES,START_Y,RUN_PACE,laneName} from '../src/runner.mjs';
import {rounds,coin,compute} from '../src/rules.mjs';
import {RunnerRig} from '../src/camera.mjs';
import {ForestTrack,TRACK_LENGTH,moods} from '../src/forest.mjs';
import {SoftRenderer} from '../src/software.mjs';
import {monsterName} from '../src/names.mjs';
const D=1/75,total=rounds.flat().length;let checked=0;
function ok(c,desc='condition false'){assert(c,desc);checked++}
function eq(a,b,desc){assert.deepEqual(a,b,desc);checked++}
const tick=(g,seconds,via={})=>{for(let i=0;i<seconds/D;i++)g.tick(D,typeof via==='function'?via():via);};

for(let n=-60;n<=60;n++)for(const m of coin){
 const y=compute(n,m);
 eq(y,n&&Math.abs(n)>=m?n-Math.sign(n)*m:null,'Exact-zero arithmetic changed.');
}
{
 const e=[],g=new Runner((k,o)=>e.push([k,o]));
 g.begin();
 const e0=g.enemies[0];
 eq(e0.n,5);
 eq(g.lane,1);
 tick(g,.56);
 ok(g.distance>1.7,'Distance must advance automatically.');
 eq(g.player.y,START_Y);
 ok(e0.y>START_Y-24.5,'Monsters must approach via forward scroll.');
 eq(g.player.x,0);
 g.stepLane(-1);tick(g,.46);
 ok(Math.abs(g.player.x-LANES[0])<.01,'The left button must move to the left lane.');
 eq(g.stepLane(-1),false);
 g.setLane(2);tick(g,.54);
 ok(Math.abs(g.player.x-LANES[2])<.01,'Right lane is reachable.');
 ok(g.distance>3);
}
{
 const e=[],g=new Runner((k,o)=>e.push([k,o]));g.begin();
 g.choice=2;tick(g,1.50,()=>({cursor:g.nearest(),hold:true}));
 eq(g.score,0);eq(g.enemies[0].n,5);ok(e.some(([k])=>k==='reject'));
 g.choice=0;tick(g,.27,()=>({cursor:g.nearest()}));ok(g.fire());
 for(let i=0;i<150&&g.score===0;i++)g.tick(D,{cursor:g.nearest()});
 eq(g.score,10);eq(g.nearest()?.n,4);
 g.setLane(0);
 for(let i=0;i<700&&!e.some(([k])=>k==='dodge');i++)g.tick(D);
 eq(g.hearts,3,'A dodge must not cost a life.');
 eq(g.dodges,1);ok(g.queue.some(a=>a.index===0&&a.n===4&&a.passes===1),'Dodged creature should return with the same number.');
 eq(g.kills,0,'Dodging is not a zero hit.');
}
{
 const e=[],g=new Runner((k,o)=>e.push([k,o]));g.begin();
 for(let i=0;i<75*180&&g.mode==='play';i++)g.tick(D);
 eq(g.mode,'lost');eq(g.hearts,0);eq(e.filter(([k])=>k==='hurt').length,3);ok(g.distance>30);
 g.retry();eq(g.hearts,3);eq(g.wave,0);eq(g.distance,0);eq(g.score,0);eq(g.enemies[0].n,5);
}
for(const near of [false,true]){
 const g=new Runner();g.begin();g.startRound(1);g.setLane(2);
 tick(g,.48);
 const victim=g.enemies[0];
 eq(victim.entry.lane,0);
 if(near){
  while(victim.y<START_Y-9.0)g.tick(D);
 }
 const dry=g.aim;g.tick(D,{cursor:victim,hold:true});
 ok(dry!==g.aim,'A selected running monster should receive a lead-adjusted direction.');
 for(let i=0;i<161&&victim.n!==0;i++)g.tick(D,{cursor:victim});
 eq(victim.n,0,'Single click must hit the opposite-lane monster while it is approaching.');
 eq(g.score,100);
}
function autopilot(initial){
 const g=new Runner();g.begin();g.setLane(initial);
 let retries=0,seconds=0;const visited=new Set(),rootEvents=[];
 const listener=g.emit;g.emit=(k,o)=>{if(k==='root-warning'||k==='root-pass'||k==='root-hit')rootEvents.push(k);listener(k,o);};
 for(let i=0;i<75*470&&g.mode!=='win';i++){
  if(g.mode==='lost'){g.retry();retries++;if(retries>4)throw new Error('Too many losses during scripted end-to-end run');}
  const e=g.nearest(),worthy=e&&g.shots.length===0;
  if(e){
   const dist=START_Y-e.y;if(dist<1.62&&Math.abs(e.x-g.player.x)<1.4){const side=e.x<=.35?2:0;g.setLane(side);}
   if(worthy)g.choice=Math.abs(e.n)>=10?2:Math.abs(e.n)>=5?1:0;
  }
  const hazard=g.rootObstacle;
  if(hazard&&!hazard.passed&&hazard.ahead<7.1)g.setLane(hazard.safe);
  visited.add(g.wave);g.tick(D,{cursor:e,hold:!!worthy});seconds+=D;
  if(i%71===0)ok(g.hearts>=0&&g.hearts<=3&&LANES[Math.round(g.lane)]!==undefined);
 }
 eq(g.mode,'win','All ten waves should be beatable.');
 eq(visited.size,10);eq(g.total,total);eq(g.wave,9);ok(g.score>4100);ok(g.distance>150);ok(seconds<250);
 ok(rootEvents.filter(k=>k==='root-warning').length>=7,'Complete runs should see the new root feature.');
 ok(rootEvents.filter(k=>k==='root-pass').length>=5,'A complete run dodges the roots.');
 eq(rootEvents.filter(k=>k==='root-hit').length,0,'The marked lane stays a safe escape.');
 eq(g.medals,total,'The mathematical autopilot earns a medal on each monster without altering score.');
 return {seconds:Math.round(seconds),metres:Math.round(g.distance),score:g.score,retries,medals:g.medals,roots:rootEvents.filter(k=>k==='root-pass').length};
}
const wins=[0,1,2].map(autopilot);
for(const [w,h] of [[1363,936],[1440,900],[1920,1080],[390,844],[340,590],[844,390]]){
 const camera=new T.PerspectiveCamera(50,1,.2,150),rig=new RunnerRig(camera);rig.setSize(w,h);
 const g=new Runner();g.begin();
 for(const view of [0,1])for(const lane of LANES){
  rig.mode(view===1);rig.step({x:lane,y:START_Y},g.bounds,0,{instant:true});
  for(const z of [START_Y-6,START_Y-15,START_Y-31,START_Y-44])for(const x of LANES){
   const s=rig.project(x,z,1.10);ok(s.inFront,'A route encounter must stay in front of both cameras.');
   ok(s.x>=5&&s.x<=w-5,'Every lane must be inside the view before the final approach. '+JSON.stringify([w,h,view,lane,x,z,s.x]));
   ok(s.y>=0&&s.y<=h,'Encounter must be within the vertical frustum.');
   const q=rig.point(s.x,s.y,{x:lane,y:START_Y},g.bounds);
   if(z>=-g.bounds.y-2)ok(Math.hypot(q.x-x,q.y-z)<.0001,'Shot ray and rendered target disagree');
  }
 }
}
{
 const sc=new T.Scene(),track=new ForestTrack(sc,moods[0],0),p={x:0,y:START_Y},camera=new T.PerspectiveCamera(50,1,.21,150),rig=new RunnerRig(camera);
 rig.setSize(440,350);rig.step(p,{x:4.1,y:34},0,{instant:true});
 for(const dist of [0,.48,14.9,15.28,55,151,300,1260]){
  track.update(dist,2.4,camera,p);
  const z=track.chunks.map(c=>c.root.position.z).sort((a,b)=>a-b);
  for(let i=1;i<z.length;i++)ok(Math.abs(z[i]-z[i-1]-TRACK_LENGTH)<.00001,'A recycled segment introduces a gap.');
  ok(z[0]<=-60&&z.at(-1)>7,'The forest must extend beyond the player.');
 }
 globalThis.window={devicePixelRatio:1};
 const r=new SoftRenderer({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})});
 track.update(3,1,camera,p);r.setSize(420,340);r.render(sc,camera);
 let painted=0;for(let i=3;i<r.rgba.length;i+=4)if(r.rgba[i]>0)painted++;
 ok(painted>54000,'The real streamed 3D forest should fill the lower frame.');
}
const html=fs.readFileSync('dist/index.html','utf8');
ok(/<html lang="en">/.test(html),'The base HTML must be English without JavaScript.');
ok(/<title>Hit Zero<\/title>/.test(html));
ok(/property="og:title" content="Hit Zero"/.test(html));
ok(/<h1 id="logo" aria-label="Hit Zero">/.test(html));
ok(!/id="lang"|<html lang="id"|Bahasa Indonesia|Nara|Target Nol|Lari Rimba|Biji Ngambek|Jeli Bengong|Raja Jeli|Ronde|Jeda|Tembak|KABUT PAGI|RINTIK PAKIS|LEMBAH LUMUT|SENJA PURBA|RIMBA BULAN/.test(html),'No legacy UI, protagonist name or language toggle in the built game.');
for (const label of ['How to play','Monsters on the trail','Lane: Center','Retry round','Tavi made it home!','Camera: Shoulder','Select ±10','Grumpy Pip','Dazed Jelly','Jelly King','MORNING MIST','MOONLIT WILDS'])ok(html.includes(label),'Missing English label: '+label);
eq([0,1,2].map(laneName),['Left','Center','Right']);
eq([monsterName({n:5}),monsterName({n:-1}),monsterName({n:35,boss:true})],['Grumpy Pip','Dazed Jelly','Jelly King']);
const main=fs.readFileSync('src/main.mjs','utf8');
ok(!/read\('lang'\)|save\('lang'/.test(main),'Stored Indonesian preference must not affect Hit Zero.');
ok(main.includes("'tn.prun.'")&&main.includes("read('best')")&&main.includes("read('audio')"),'Existing high score and sound settings must retain the storage keys.');
ok(!/(?:src|href)="https?:\/\//i.test(html));
ok(!html.includes('__HERO__')&&!html.includes('__SKY__'));
console.log('PASS:',checked,'runner tests; 3 complete playthroughs:',wins); 

