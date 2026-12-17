// Forward-scrolling runner. Arithmetic, denominations, 10 original encounter lists,
// score, combo, and round checkpoint rules come from the Rimba Purba arcade.
import {Game,rounds,clamp,compute} from './rules.mjs';
import {perfectMinimum,approachDistance,chooseRootLanes,protectedAt,rootContact,ROOT_LEAD_SECONDS,ROOT_CONTACT_BACK} from './challenges.mjs';
import {ZERO_REACTION_SECONDS} from './showtime.mjs';
export const LANES=Object.freeze([-2.72,0,2.72]);
export const START_Y=2.65;
export const RUN_PACE=Object.freeze([4.85,5.12,5.44,5.79,6.04,6.33,6.58,6.83,7.08,7.28]);
const layouts=[[1,2],[0,2,1],[2,0,1],[0,2,1,0],[1,0,2,1],[0,2,1,2],[2,1,0,0,2],[1,0,2,0,1],[0,2,1,2,0],[2,0,1,0,2,1]];
const laneLabels=Object.freeze(['Left','Center','Right']);
export const laneName=i=>laneLabels[i]??'';
export const encounterTime=(wave,n)=>Math.max(5.8,7.1-.09*wave)+(Math.abs(n)>=28?.82:0);
export const routeDepth=48;
const BOLT_SPEED=26.2;
export class Runner extends Game{
 clear(){
  super.clear();
  this.bounds={x:4.1,y:routeDepth};this.distance=0;this.checkDistance=0;this.pace=0;this.lane=1;
  this.queue=[];this.dodges=0;this.bestDodge=0;this.farLimit=48;
  this.medals=0;this.checkMedals=0;this.rootObstacle=null;this.rootReady=Infinity;this.rootCount=0;this.rootSerial=0;
 }
 startRound(idx){
  this.wave=idx;this.checkScore=this.score;this.checkDistance=this.distance;this.checkMedals=this.medals;this.mode='play';
  this.rootObstacle=null;this.rootReady=idx===0?Infinity:idx===1?1.85:1.40;this.rootCount=0;
  this.next=0;this.kills=0;this.spawned=0;this.sum=rounds[idx].length;this.time=0;
  this.enemies=[];this.shots=[];this.aim={x:0,y:-1};this.choice=idx===0?1:2;this.cool=0;this.charge=0;
  this.lane=1;this.player={x:0,y:START_Y,hurt:0,kick:0,moving:1,cheer:0,shift:0};this.pace=RUN_PACE[idx]*.73;
  this.queue=rounds[idx].map((value,i)=>({value,n:value,lane:layouts[idx][i],index:i,boss:idx===9&&i===rounds[idx].length-1,passes:0,attempts:0,overshot:false}));
  this.emit('round',{idx});this.spawn();
 }
 retry(){
  this.distance=this.checkDistance;this.medals=this.checkMedals;super.retry();
 }
 hit(enemy,shot){
  if(enemy.dead||enemy.passed)return;
  const before=enemy.n,entry=enemy.entry,valid=compute(before,shot.val);
  if(entry&&before!==0){
   entry.attempts++;if(valid===null)entry.overshot=true;
  }
  super.hit(enemy,shot);
  // Already scored and removed from targeting by Game.hit. This only leaves the model on screen.
  if(before!==0&&enemy.n===0&&enemy.dead){
   enemy.dead=ZERO_REACTION_SECONDS;
   if(entry&&!entry.overshot&&entry.attempts===perfectMinimum(entry.value)){
    this.medals++;
    this.emit('perfect',{id:enemy.id,x:enemy.x,y:enemy.y,hits:entry.attempts,original:entry.value});
   }
   if(this.mode==='clear')this.rootObstacle=null;
  }
 }
 planRoot(){
  const lead=RUN_PACE[this.wave]*ROOT_LEAD_SECONDS;
  const scan={ahead:lead,passed:false};
  const blocked=new Set(this.enemies.filter(e=>!e.dead&&!e.passed&&protectedAt(scan,approachDistance(START_Y,e.y,e.boss))).map(e=>e.entry.lane));
  const open=chooseRootLanes(this.lane,blocked);
  if(!open){this.rootReady=this.time+.33;return false;}
  const root={id:++this.rootSerial,...open,ahead:lead,lead,y:START_Y-lead,passed:false,removed:0};
  this.rootObstacle=root;this.rootCount++;
  this.emit('root-warning',root);return true;
 }
 stepRoots(dt){
  const root=this.rootObstacle;
  if(!root){
   const quota=this.wave===0?0:this.wave<5?1:2;
   if(this.rootCount<quota&&this.time>=this.rootReady)this.planRoot();
   return;
  }
  root.ahead-=this.pace*dt;root.y=START_Y-root.ahead;
  if(root.passed){
   root.removed+=dt;
   if(root.removed>=.54){this.rootObstacle=null;this.rootReady=this.time+(this.wave>7?4.00:4.85);}
   return;
  }
  // Do not deal damage while the root is still visually ahead. Sample at
  // the back of the irregular wood, after the hero has crossed its center.
  if(root.ahead>-ROOT_CONTACT_BACK)return;
  const p=this.player,bumped=rootContact(root,p.x,this.lane,LANES[root.lane],p.hurt>0);
  root.passed=true;
  this.emit(bumped?'root-hit':'root-pass',root);
  if(bumped)this.loseHeart('root');
 }
 loseHeart(cause){
  const p=this.player;
  this.hearts--;this.streak=0;p.hurt=2.0;
  this.emit('hurt',{x:p.x,y:p.y,cause});
  if(this.hearts<=0){this.mode='lost';this.emit('lost',{distance:this.distance,cause});}
 }
 stepLane(dir){
  if(this.mode!=='play'&&this.mode!=='clear')return false;
  return this.setLane(this.lane+Math.sign(dir));
 }
 setLane(requested){
  if(this.mode!=='play'&&this.mode!=='clear')return false;
  const j=Math.round(clamp(Math.round(requested),0,2));
  if(!Number.isFinite(j)||this.lane===j)return false;
  this.lane=j;this.emit('lane',{lane:j});return true;
 }
 nearest(){
  const p=this.player;let best=null,score=Infinity;
  for(const e of this.enemies){
    if(e.dead||e.passed||e.y>=p.y-.27)continue;
    let d=Math.max(.35,p.y-e.y)+Math.abs(p.x-e.x)*.19;
    if(d<score){score=d;best=e;}
  }
  return best;
 }
 aimAtMoving(e){
  const p=this.player,dx=e.x-p.x,dz=e.y-p.y;
  const vz=this.pace*(e.boss?.92:1);
  const sideSpeed=(e.boss?.09:currentWiggle(this.wave,e.entry.index))*1.69*Math.cos(e.dt*1.69+e.id*.921)+e.kx*.15;
  const B=dx*sideSpeed+dz*vz,A=BOLT_SPEED*BOLT_SPEED-vz*vz-sideSpeed*sideSpeed;
  const flight=Math.max(0,(B+Math.sqrt(B*B+A*(dx*dx+dz*dz)))/A-.48/BOLT_SPEED);
  this.aimAt(e.x+sideSpeed*flight,Math.min(p.y-.21,e.y+vz*flight));
 }
 spawn(){
  const item=this.queue[0];if(!item)return null;
  const pace=RUN_PACE[this.wave],target=LANES[item.lane];
  let d=Math.min(this.farLimit-2,pace*encounterTime(this.wave,item.n));
  if(this.wave===0&&item.index===0&&item.passes===0)d=24.5;
  if(this.wave===0&&item.index===1&&item.passes===0)d=25.6;
  // Keep enemies away from both the raised wood and its adjacent escape
  // at the crossing; the third lane can still carry a number target.
  const root=this.rootObstacle,arrival=approachDistance(START_Y,START_Y-d,item.boss);
  if(root&&(item.lane===root.safe||item.lane===root.lane)&&protectedAt(root,arrival)){this.charge=.17;return null;}
  this.queue.shift();
  const currentWindow=this.wave<1?4.35:Math.max(2.32,3.82-.139*this.wave);
  const object={id:++this.id,entry:item,x:target,y:this.player.y-d,n:item.n,boss:item.boss,
   r:item.boss?.96:.69,dt:0,no:0,hit:0,kx:0,ky:0,dead:0,passed:false};
  this.spawned++;this.enemies.push(object);this.charge=item.boss?4.28:currentWindow;
  return object;
 }
 flee(e,hurt){
  e.passed=true;e.entry.passes++;e.entry.n=e.n;
  e.entry.lane=(e.entry.lane+1+Number(e.entry.passes%2===0))%3;
  this.queue.push(e.entry);
  if(hurt)return;
  this.dodges++;this.emit('dodge',{x:e.x,y:e.y,n:e.n});
  this.charge=Math.min(this.charge,.83);
 }
 tick(dt,controls={}){
  if(this.mode!=='play'&&this.mode!=='clear')return;
  const p=this.player;this.clock+=dt;this.time+=dt;
  const base=RUN_PACE[this.wave],ease=Math.min(1,this.time/2.1);
  this.pace=base*(.73+.27*(1-(1-ease)**2));
  this.distance+=this.pace*dt;
  const target=LANES[this.lane],x=p.x;
  // Fast enough to evade, but eased so changing lanes still feels like a stride.
  p.x=target+(p.x-target)*Math.exp(-13.7*dt);p.shift=(p.x-x)/Math.max(.001,dt);
  p.moving=1;p.hurt=Math.max(0,p.hurt-dt);p.kick=Math.max(0,p.kick-dt);p.cheer=Math.max(0,(p.cheer??0)-dt);
  for(const e of this.enemies)if(e.dead){e.dead=Math.max(.00001,e.dead-dt);e.y+=this.pace*dt*.65;}
  this.enemies=this.enemies.filter(e=>e.dead!==.00001&&(!e.passed||e.y<START_Y+5.4));
  if(this.mode==='clear'){
   this.next-=dt;if(this.next<=0){
    if(this.wave===rounds.length-1){this.mode='win';this.emit('win',{distance:this.distance})}
    else this.startRound(this.wave+1);
   }
   return;
  }

  this.cool=Math.max(0,this.cool-dt);this.charge-=dt;
  const {hold=false,auto=false,cursor=null}=controls;
  if(auto){const target=this.nearest();if(target)this.aimAtMoving(target);else this.aimAt(p.x,p.y-15)}
  else if(cursor){
   let pick=null,d=1.23;
   for(const e of this.enemies)if(!e.dead&&!e.passed){const k=Math.hypot(e.x-cursor.x,e.y-cursor.y);if(k<d){d=k;pick=e;}}
   if(pick)this.aimAtMoving(pick);else this.aimAt(cursor.x,cursor.y>=p.y-.18?p.y-12:cursor.y);;
  }else this.aimAt(p.x,p.y-16);
  if(hold||auto)this.fire();

  const slots=this.wave===0?1:this.wave<5?2:3;
  if(this.queue.length&&this.charge<=0&&this.enemies.filter(e=>!e.dead&&!e.passed).length<slots)this.spawn();
  for(const e of this.enemies){
   if(e.dead)continue;
   e.dt+=dt;e.hit=Math.max(0,e.hit-dt);e.no=Math.max(0,e.no-dt);
   e.y+=dt*this.pace*(e.boss?.92:1)+(e.passed?dt*.75:0);
   const off=e.boss?.09:currentWiggle(this.wave,e.entry.index);
   const home=LANES[e.entry.lane]+Math.sin(e.dt*1.69+e.id*.921)*off;
   e.x=home+(e.x-home)*Math.exp(-8.6*dt)+e.kx*dt;
   e.kx*=Math.exp(-8.5*dt);e.ky*=Math.exp(-7.8*dt);
  }
  for(const shot of this.shots){
   shot.dt+=dt;shot.x+=shot.dx*BOLT_SPEED*dt;shot.y+=shot.dy*BOLT_SPEED*dt;
   for(const e of this.enemies)if(!e.dead&&!e.passed&&Math.hypot(e.x-shot.x,e.y-shot.y)<e.r+.15){
    shot.used=true;this.hit(e,shot);if(e.n===0)this.charge=Math.min(this.charge,.48);
    if(this.mode!=='play')return;break;
   }
  }
  this.shots=this.shots.filter(s=>!s.used&&s.dt<2.55&&s.y>START_Y-this.farLimit-3&&s.y<START_Y+3&&Math.abs(s.x)<11);
  this.stepRoots(dt);if(this.mode!=='play')return;
  for(const e of this.enemies){
   if(e.dead||e.passed||e.y<START_Y-.43)continue;
   const collision=Math.abs(e.x-p.x)<e.r+.31;
   this.flee(e,collision);
   if(!collision||p.hurt>0)continue;
   this.loseHeart('monster');if(this.mode!=='play')return;
  }
 }
}
function currentWiggle(wave,i){return .09+Math.min(.15,wave*.013)+(i%3)*.017;}

