// Target Nol 3D — deterministic arithmetic and movement in arena coordinates.
export const speeds=[0.49,0.54,0.61,0.68,0.71,0.78,0.81,0.86,0.91,1.00];
export const rounds=[[5,-3],[-10,6,4],[11,-7,10],[-15,8,12,-5],[16,-9,20,-11],[-14,23,7,-16],[26,-17,24,5,-12],[-21,32,-18,28,13],[33,15,-25,29,-14],[25,-30,35,-12,40,-50]];
export const coin=[1,5,10];
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const hypot=Math.hypot,PI=Math.PI;
export function compute(value,step){
  if(!coin.includes(step)||!Number.isInteger(value)||!value||Math.abs(value)<step)return null;
  return value-Math.sign(value)*step;
}
export class Game{
 constructor(emit=()=>{}){this.emit=emit;this.id=0;this.bounds={x:9,y:5.6};this.frozen=false;this.mode='menu';this.clear()}
 clear(){this.wave=0;this.score=0;this.checkScore=0;this.kills=0;this.total=0;this.hearts=3;this.streak=0;this.clock=0;this.aim={x:0,y:-1};this.player={x:0,y:0,hurt:0,kick:0,moving:0,cheer:0};this.choice=0;this.cool=0;this.enemies=[];this.shots=[];this.spawned=0;this.sum=0;this.time=0;this.charge=0;this.next=0;this.maxCombo=0;}
 begin(){this.clear();this.startRound(0)}
 retry(){this.score=this.checkScore;this.total=rounds.slice(0,this.wave).reduce((a,b)=>a+b.length,0);this.streak=0;this.hearts=3;this.startRound(this.wave)}
 startRound(idx){
   this.wave=idx;this.checkScore=this.score;this.mode='play';this.next=0;this.kills=0;this.spawned=0;this.sum=rounds[idx].length;
   Object.assign(this.player,{x:0,y:idx===0?.8:0,hurt:0,kick:0,moving:0,cheer:0});
   this.enemies=[];this.shots=[];this.cool=0;this.time=0;this.charge=0;this.aim={x:0,y:-1};this.choice=idx===0?1:idx===1?2:2;
   this.emit('round',{idx});this.spawn();if(idx!==0)this.spawn()
 }
 setBounds(w,h){const prev=this.bounds;this.bounds={x:w,y:h};for(const a of [this.player,...this.enemies,...this.shots]) {a.x*=w/prev.x;a.y*=h/prev.y}}
 spawn(){
   const i=this.spawned++;const n=rounds[this.wave][i],b=this.bounds,p=this.player;
   let x=0,y=0,best=-Infinity;
   for(let a=0;a<10;a++){
     const t=((i*137+this.wave*79+a*36)-123)*PI/180;
     let m=.93/Math.max(Math.abs(Math.sin(t)),Math.abs(Math.cos(t)));
     const xx=Math.cos(t)*b.x*m,yy=Math.sin(t)*b.y*m;
     let d=hypot(xx-p.x,yy-p.y);for(const k of this.enemies)d=Math.min(d,hypot(xx-k.x,yy-k.y)*1.55);
     if(d>best){x=xx;y=yy;best=d}
   }
   if(this.wave===0&&i===0){x=-b.x*.53;y=-b.y*.52}
   if(this.wave===0&&i===1){x=b.x*.65;y=-b.y*.40}
   const boss=this.wave===9&&i===5;
   this.enemies.push({id:++this.id,x,y,n,boss,r:boss?1.04:.73,dt:0,hit:0,no:0,kx:0,ky:0,dead:0,delay:.48});this.charge=this.wave===0?3.5:Math.max(1.6,3-this.wave*.15);
 }
 inside(a){let b=this.bounds;a.x=clamp(a.x,-b.x,b.x);a.y=clamp(a.y,-b.y,b.y)}
 nearest(){const p=this.player;let best=null,dist=Infinity;for(const e of this.enemies){if(e.dead)continue;const d=hypot(e.x-p.x,e.y-p.y);if(d<dist){dist=d;best=e}}return best}
 aimAt(x,y){let dx=x-this.player.x,dy=y-this.player.y;const d=hypot(dx,dy);if(d>.01)this.aim={x:dx/d,y:dy/d}}
 fire(){
  if(this.mode!=='play'||this.cool>0)return false;
  const p=this.player;this.cool=.245;p.kick=.2;
  this.shots.push({id:++this.id,x:p.x+this.aim.x*.48,y:p.y+this.aim.y*.48,dx:this.aim.x,dy:this.aim.y,val:coin[this.choice],dt:0});this.emit('fire',{val:coin[this.choice]});return true
 }
 hit(e,s){
  const old=e.n,next=compute(e.n,s.val);
  if(next===null){
   if(e.no<.21){e.no=.56;this.emit('reject',{...e,old,step:Math.abs(e.n)>=5?5:1})}
   this.streak=0;return
  }
  e.n=next;e.hit=.36;e.no=0;
  e.kx+=s.dx*1.12;e.ky+=s.dy*1.12;
  if(next===0){
   e.dead=.64;this.player.cheer=.68;this.kills++;this.total++;this.streak++;this.maxCombo=Math.max(this.streak,this.maxCombo);
   let reward=(e.boss?300:100)+Math.min(5,this.streak-1)*20;
   this.score+=reward;this.emit('zero',{...e,old,val:s.val,reward});this.charge=Math.min(this.charge,.56);
   if(this.kills===this.sum){this.shots=[];this.mode='clear';this.next=1.8;if(this.wave%2===1&&this.hearts<3&&this.wave!==9)this.hearts++;this.emit('clear',{last:this.wave===rounds.length-1})}
  }else{this.score+=10;this.emit('hit',{...e,old,val:s.val})}
 }
 tick(dt,controls={}){
  if(this.mode!=='play'&&this.mode!=='clear')return;
  this.clock+=dt;this.time+=dt;const p=this.player;
  p.hurt=Math.max(0,p.hurt-dt);p.cheer=Math.max(0,(p.cheer||0)-dt);p.kick=Math.max(0,p.kick-dt);
  for(const e of this.enemies)if(e.dead)e.dead=Math.max(.00001,e.dead-dt);
  this.enemies=this.enemies.filter(e=>e.dead!==.00001);
  if(this.mode==='clear'){
   this.next-=dt;
   if(this.next<=0){if(this.wave===rounds.length-1){this.mode='win';this.emit('win',{})}else this.startRound(this.wave+1)}
   return
  }
  this.cool=Math.max(0,this.cool-dt);this.charge-=dt;
  let {mx=0,my=0,ax=0,ay=0,hold=false,auto=false,cursor=null}=controls;
  const n=Math.max(1,hypot(mx,my)),v=5.75*dt/n;p.moving=hypot(mx,my)/n;
  p.x+=mx*v;p.y+=my*v;this.inside(p);
  if(auto){const tgt=this.nearest();if(tgt)this.aimAt(tgt.x,tgt.y)}
  else if(cursor){let tx=cursor.x,ty=cursor.y,d=1.23;
    for(const e of this.enemies){if(e.dead)continue;const ed=hypot(tx-e.x,ty-e.y);if(ed<d){d=ed;tx=e.x;ty=e.y}}
    this.aimAt(tx,ty)
  }else if(hypot(ax,ay)>.1)this.aimAt(p.x+ax,p.y+ay);
  if(hold||auto)this.fire();
  const liveCount=this.enemies.filter(e=>!e.dead).length;
  if(this.spawned<this.sum&&this.charge<=0&&liveCount<(this.wave>4?4:3))this.spawn();
  for(const e of this.enemies){
   if(e.dead)continue;e.dt+=dt;e.hit=Math.max(0,e.hit-dt);e.no=Math.max(0,e.no-dt);
   e.delay=Math.max(0,e.delay-dt);if(e.delay>0)continue;
   const dx=p.x-e.x,dy=p.y-e.y,d=Math.max(.001,hypot(dx,dy));
   const sp=speeds[this.wave]*(e.boss?.79:1)*Math.min(1.22,Math.max(.88,this.bounds.x/9));
   const weave=Math.sin(e.dt*2.2+e.id)*Math.min(.53,.19+this.wave*.045);
   e.x+=dt*(sp*(dx-weave*dy)/d+e.kx);e.y+=dt*(sp*(dy+weave*dx)/d+e.ky);
   e.kx*=Math.exp(-6*dt);e.ky*=Math.exp(-6*dt);
   for(const z of this.enemies)if(z!==e&&!z.dead){const hx=e.x-z.x,hy=e.y-z.y,q=hypot(hx,hy)||.001;
     if(q<2.36){let f=(2.36-q)*Math.min(1,3.4*dt);e.x+=hx/q*f;e.y+=hy/q*f}}
   this.inside(e);
   if(d<e.r+.55&&p.hurt<=0){
    this.hearts--;p.hurt=2.0;this.streak=0;this.emit('hurt',{x:p.x,y:p.y});
    for(const z of this.enemies){if(z.dead)continue;const hx=z.x-p.x,hy=z.y-p.y,len=hypot(hx,hy)||.1;
      if(len<4.2){z.x=p.x+hx/len*4.2;z.y=p.y+hy/len*4.2;this.inside(z);
       if(hypot(z.x-p.x,z.y-p.y)<2.3){z.x=-p.x*.9;z.y=-p.y*.9;this.inside(z)}z.delay=.45}}
    if(this.hearts<=0){this.mode='lost';this.emit('lost',{});return}
   }
  }
  for(const s of this.shots){
   s.dt+=dt;s.x+=s.dx*17.2*dt;s.y+=s.dy*17.2*dt;
   for(const e of this.enemies)if(!e.dead&&hypot(e.x-s.x,e.y-s.y)<e.r+.17){s.used=true;this.hit(e,s);break}
   if(this.mode!=='play')return
  }
  this.shots=this.shots.filter(s=>!s.used&&s.dt<2.4&&Math.abs(s.x)<this.bounds.x+1.2&&Math.abs(s.y)<this.bounds.y+1.2);
 }
}

