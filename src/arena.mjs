import * as T from 'three';
import {SoftRenderer} from './software.mjs';
import {makeActor,pose} from './models.mjs';
import {makeWand,captureBolt,visualBolt,SHOT_PLANE} from './handcraft.mjs';
import {clamp,coin} from './rules.mjs';
import {RunnerRig} from './camera.mjs';
import {TrailEffects} from './forest-challenges.mjs';
import {snowSample} from './winter.mjs';
import {moods,ForestTrack,softDisc} from './forest.mjs';
import {monsterName} from './names.mjs';
import {forestTime,makeLantern,defeatKind,bodyKind,applyDefeat,resetDefeat,DEFEATS,ZERO_REACTION_SECONDS} from './showtime.mjs';
const TAU=2*Math.PI,palette=['#bffbe0','#ffe39c','#b8ccff'],ink='#1b2726';
const el=id=>document.getElementById(id);
const skyURI='__SKY__';
const dot=(c,x,y,r,col)=>{if(!Number.isFinite(x)||!Number.isFinite(y)||r<.01)return;c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=col;c.fill()};
const nstr=n=>(n>0?'+':'−')+Math.abs(n);
function label(c,str,x,y,px,fill,stroke=ink,thick=.15){
 c.font='bold '+px+'px Bun, system-ui';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 if(stroke){c.strokeStyle=stroke;c.lineWidth=px*thick;c.strokeText(str,x,y)}
 c.fillStyle=fill;c.fillText(str,x,y)
}
function layer(c,w,h){
 const d=Math.min(1.55,devicePixelRatio||1);
 c.width=Math.ceil(w*d);c.height=Math.ceil(h*d);
 const ctx=c.getContext('2d');ctx.setTransform(d,0,0,d,0,0);return ctx
}
function ringGlow(c,x,y,z,w,cl){
 if(w<1||!Number.isFinite(x)||!Number.isFinite(y))return;
 const g=c.createRadialGradient(x,y,z,x,y,w);g.addColorStop(0,cl);g.addColorStop(1,'#e7b78b00');dot(c,x,y,w,g);
}
const seeded=s=>()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
export class Arena{
 constructor(g){
  this.g=g;this.time=0;this.puffs=[];this.words=[];this.shake=0;this.flash=0;this.actors=new Map();this.pool={red:[],blue:[]};this.badges=new Map();
  this.back=el('back');this.canvas=el('world');this.overlay=el('topFx');this.targets=el('targets');this.quality=true;
  this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(51,1,.21,150);this.rig=new RunnerRig(this.camera);this.tactical=false;
  this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(typeof Image==='function'){this.sky=new Image();this.sky.onload=()=>{if(this.theme)this.paintSky(this.theme);};this.sky.src=skyURI;}
  this.hemi=new T.HemisphereLight(0xbcd9c3,0x76808e,1.48);this.key=new T.DirectionalLight(0xffe5b7,2.3);this.rim=new T.DirectionalLight(0xb2dfe0,1.6);
  this.fill=new T.DirectionalLight(0xdec2a4,.51);this.fill.position.set(0,3,11);
  this.key.position.set(-8,14,7);this.rim.position.set(4,4,-8);
  this.key.castShadow=true;
  this.key.shadow.mapSize.width=this.key.shadow.mapSize.height=clamp(Math.round(innerWidth*1.15),768,1536);
  Object.assign(this.key.shadow.camera,{left:-13,right:13,top:12,bottom:-12,near:1.2,far:40});
  this.key.shadow.normalBias=.041;this.key.shadow.bias=-.00025;
  this.scene.add(this.hemi,this.key,this.rim,this.fill,this.key.target);
  this.cast=new T.Group();this.scene.add(this.cast);
  this.hero=makeActor(this.cast,'hero');this.wand=makeWand(this.hero);
  this.lantern=makeLantern(this.scene,this.hero);this.trailEffects=new TrailEffects(this.cast);this.shiftGlow=0;
  this.boltOrigin=new WeakMap();this.boltPoint=new T.Vector3();this.boltTail=new T.Vector3();
  this.castAim=null;
  this.heroShadow=softDisc(this.cast,.18);this.heroShadow.scale.set(.69,1,.47);
  this.mark=new T.Mesh(new T.RingGeometry(.96,1.03,32).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x88e2cb,opacity:.65,transparent:true,depthWrite:false}));
  this.mark.scale.set(.71,1,.71);this.cast.add(this.mark);
  this.hero.base.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  let gl;try{gl=this.canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'})}catch{}
  if(gl){
   try{
    this.renderer=new T.WebGLRenderer({canvas:this.canvas,context:gl,alpha:true,antialias:true});
    this.renderer.setClearColor(0,0);this.renderer.outputColorSpace=T.SRGBColorSpace;
    this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.22;
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
    this.canvas.addEventListener('webglcontextlost',ev=>{ev.preventDefault();this.switchCPU()},{once:true});
   }catch{this.switchCPU()}
  }else this.switchCPU();
  this.resize();
 }
 switchCPU(){
  const c=this.canvas.cloneNode(false);this.canvas.replaceWith(c);this.canvas=c;this.renderer=new SoftRenderer(c);this.cpu=true;if(this.w)this.resize();
 }
 resize(){
  const w=this.w=innerWidth,h=this.h=innerHeight;
  this.short=h<510;this.narrow=w<650&&h>w;this.rig.setSize(w,h);
  this.boundX=this.g.bounds.x;this.boundZ=this.g.bounds.y;
  if(!this.cpu)this.renderer.setPixelRatio(Math.min(w<700?1.46:1.58,devicePixelRatio||1));
  this.renderer.setSize(w,h,false);this.bg=layer(this.back,w,h);this.ctx=layer(this.overlay,w,h);
  this.rig.step(this.g.player,this.g.bounds,0,{instant:true});this.drawStage();
 }
 world(dx,dy){return this.rig.point(dx,dy,this.g.player,this.g.bounds);}
 at(x,z,y=0){return this.rig.project(x,z,y);}
 toggleCamera(){this.tactical=!this.tactical;this.rig.mode(this.tactical);return this.tactical}
 fromPointer(x,y,forced=0){
  let locked=forced&&this.g.enemies.some(e=>e.id===forced&&!e.dead&&!e.passed)?forced:0;
  const pos=this.world(x,y);if(locked)return {pos,locked};
  let best=1;
  for(const e of this.g.enemies){
   if(e.dead||e.passed)continue;
   const info=this.at(e.x,e.y,e.boss?1.43:1.14);
   if(!info.inFront)continue;
   let m=this.badges.get(e.id);
   if(m?.off===false&&Math.abs(m.x-x)<m.w*.52+3&&Math.abs(m.y-y)<m.h*.55+4){
    let a=Math.hypot(m.x-x,m.y-y)/Math.max(40,m.w);
    if(a<best){best=a;locked=e.id;}
   }
   const r=clamp(info.k*(e.boss?1.23:.87),19,80),d=Math.hypot((info.x-x)*.98,(info.y-y)*.88)/r;
   if(d<best){best=d;locked=e.id;}
  }
  return {pos,locked};
 }
 paintSky(theme){
  const c=this.bg,w=this.w,h=this.h;
  if(!c)return;
  const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,theme.sky[0]);sky.addColorStop(.60,theme.sky[1]);sky.addColorStop(.84,theme.sky[2]);sky.addColorStop(1,theme.sky[1]);
  c.fillStyle=sky;c.fillRect(0,0,w,h);
  if(theme.night){
   // Preserve the original backdrop art for the daytime. Night gets an actual night sky.
   const rnd=seeded(theme.star),moonX=w*(this.narrow?.26:.33),moonY=h*.169,r=clamp(h*.035,17,39);
   c.globalCompositeOperation='screen';
   for(let i=0;i<96;i++){
    const x=rnd()*w,y=rnd()*h*.63,d=rnd();
    c.globalAlpha=(1-y/h)*(.30+d*.45);dot(c,x,y,d>.94?1.57:.55+d*.47,i%4===0?'#f6d5dc':'#e7f2ff');
   }
   c.globalAlpha=1;c.globalCompositeOperation='source-over';
   ringGlow(c,moonX,moonY,r*.43,r*3.5,theme.moon+'70');
   dot(c,moonX,moonY,r,theme.moon);dot(c,moonX+r*.32,moonY+r*.17,r*.18,theme.sky[2]+'57');
   dot(c,moonX-r*.34,moonY-r*.18,r*.118,theme.sky[2]+'48');
   for(let i=0;i<4;i++){
    c.beginPath();const y=h*(.45+i*.051);
    c.moveTo(-1,h);for(let x=0;x<=24;x++)c.lineTo(w*x/24,y+h*(.022*Math.cos(x*.58+i*2.8)+.016*Math.sin(x*.93+i)));
    c.lineTo(w,h);c.closePath();c.fillStyle=theme.sky[i%2]+'42';c.fill();
   }
   return;
  }
  if(this.sky?.complete&&this.sky.naturalWidth){
   const im=this.sky,sw=Math.max(w/im.naturalWidth,h*.60/im.naturalHeight);
   c.globalAlpha=theme.image??.52;c.drawImage(im,(w-im.naturalWidth*sw)*.50,(h*.60-im.naturalHeight*sw)*.62,im.naturalWidth*sw,im.naturalHeight*sw);c.globalAlpha=1;
   const wash=c.createLinearGradient(0,0,0,h*.78);wash.addColorStop(0,theme.sky[0]+'69');wash.addColorStop(.44,theme.sky[2]+'34');wash.addColorStop(.93,theme.sky[1]);wash.addColorStop(1,theme.sky[1]);c.fillStyle=wash;c.fillRect(0,0,w,h*.78);return;
  }
  const r=h*.058,moonX=w*.24,moonY=h*.18;
  ringGlow(c,moonX,moonY,r*.43,r*2.80,theme.moon+'75');
  c.globalAlpha=.86;dot(c,moonX,moonY,r,theme.moon);c.globalAlpha=1;
  const random=seeded(324695);
  for(let i=0;i<17;i++){
   let x=-(w*.18)+random()*w*1.35,y=h*.25+random()*h*.54,rx=w*(.20+random()*.40),ry=h*(.032+random()*.090);
   c.save();c.translate(x,y);c.scale(rx,ry);
   const s=c.createRadialGradient(0,0,.08,0,0,1);s.addColorStop(0,theme.sky[0]+(i%3?'38':'6b'));s.addColorStop(1,theme.sky[0]+'00');
   c.fillStyle=s;c.fillRect(-1,-1,2,2);c.restore();
  }
  for(let j=0;j<5;j++){
   c.beginPath();let y=h*(.29+j*.078);c.moveTo(-1,h);
   for(let i=0;i<=20;i++){
    let x=w*(i/20),up=(Math.sin(i*.76+j*1.8)*.045+Math.cos(i*.28-j*.83)*.038)*h+(random()-.5)*h*.065;
    c.lineTo(x,y+up);
   }
   c.lineTo(w,h);c.closePath();c.fillStyle=(j%2?theme.sky[1]:theme.sky[0])+['24','38','58','74','94'][j];c.fill();
  }
 }
 drawStage(){
  if(!this.bg)return;
  const theme=forestTime(this.g.wave),moodId=theme.terrain,terrain=moods[moodId];
  const sig=[this.boundX,this.boundZ,moodId].join('|');
  if(this.modelKey!==sig&&terrain){
   if(this.keep)this.scene.remove(this.keep.root);
   this.keep=new ForestTrack(this.scene,terrain,moodId);this.modelKey=sig;
  }
  if(this.theme!==theme){
   this.shiftGlow=this.theme&&!this.reduced ? .49 : 0;
   this.theme=theme;
   this.key.color.setHex(theme.key);this.key.intensity=theme.light;
   this.hemi.color.setHex(theme.hem);this.hemi.intensity=theme.hemi;
   this.rim.color.setHex(theme.edge);this.rim.intensity=theme.rim;
   this.fill.intensity=theme.fill;
   this.scene.fog=new T.Fog(theme.fog,...theme.mist);
   this.scene.userData.trackTints=theme.env;
  }
  this.lantern.setNight(theme.night);
  this.scene.userData.trackLantern=theme.night?this.lantern.light:null;
  this.paintSky(theme);
  const region=el('arenaName');
  if(region&&region.textContent!==theme.name)region.textContent=theme.name;
  const stage=el('stage');if(stage)stage.dataset.phase=theme.phase;
  const game=el('game');if(game)game.dataset.phase=theme.phase;
 }
 clear(){
  this.words=[];this.puffs=[];this.shake=this.flash=this.shiftGlow=0;this.lastRender=-100;
  this.boltOrigin=new WeakMap();this.castAim=null;this.trailEffects.reset();
  this.targets.replaceChildren();this.badges.clear();this.rig.step(this.g.player,this.g.bounds,0,{instant:true});
  el('fx-status').textContent='';
 }
 turnOffLantern(){
  this.lantern.setNight(false);this.scene.userData.trackLantern=null;
 }
 markDefeat(e){
  const kind=defeatKind(e),look=DEFEATS[kind];
  this.burst(e.x,e.y,this.reduced?6:kind==='boss'?29:18,look.color,true);
  el('fx-status').textContent=monsterName({...e,n:e.old})+' cleared! '+look.word;
 }
 comic(c,e){
  const u=clamp(1-e.dead/ZERO_REACTION_SECONDS,0,1),kind=defeatKind(e),look=DEFEATS[kind];
  const point=this.at(e.x,e.y,e.boss?3.13:2.75);
  if(!point.inFront||point.x<-70||point.x>this.w+70)return;
  const font=clamp(point.k*.31,17,this.narrow?25:31);
  c.font='bold '+font+'px Bun, system-ui';
  const w=Math.ceil(c.measureText(look.word).width)+23,anchor=point.x<.5*this.w?1:-1;
  const x=clamp(point.x+anchor*(w*.5+clamp(point.k*.57,9,23)),w*.5+8,this.w-w*.5-8);
  const y=clamp(point.y-Math.sin(u*Math.PI)*17,this.short?69:103,this.h-(this.narrow?155:93));
  const appear=clamp(u*12+.18,0,1),fade=clamp((1-u)*4.6,0,1);
  if(!this.reduced){
   const core=this.at(e.x,e.y,e.boss?1.65:1.16);
   if(core.inFront){
    const r=clamp(core.k*.68,10,47)*(.32+u*1.75);
    c.save();c.globalAlpha=.73*clamp(1-u*1.38,0,1);c.strokeStyle=look.color;c.lineWidth=clamp(r*.065,1.6,4);
    c.setLineDash(kind==='blue'?[3,5]:[]);c.beginPath();c.ellipse(core.x,core.y,r,r*.60,kind==='red'?.13:-.13,0,TAU);c.stroke();c.setLineDash([]);
    for(let j=0;j<(kind==='boss'?8:6);j++){
     const a=TAU*j/(kind==='boss'?8:6)+u*1.18,size=clamp(r*.11,2.2,5.4);
     const px=core.x+Math.cos(a)*r*(.80+(j%3)*.16),py=core.y+Math.sin(a)*r*.64;
     c.fillStyle=j%2?look.color:look.accent;
     if(kind==='blue'){c.beginPath();c.arc(px,py,size,0,TAU);c.stroke();}
     else{c.beginPath();c.moveTo(px-size,py);c.lineTo(px,py-size*1.48);c.lineTo(px+size,py);c.lineTo(px,py+size*1.48);c.closePath();c.fill();}
    }
    c.restore();
   }
  }
  c.save();c.globalAlpha=appear*fade;
  c.strokeStyle=look.color;c.fillStyle='#211d30f1';c.lineWidth=2; c.beginPath();
  c.roundRect(x-w*.5,y-font*.69,w,font*1.42,8);c.fill();c.stroke();
  const tab=x-Math.sign(x-point.x)*(w*.5-13);
  c.beginPath();c.moveTo(tab-5,y+font*.69);c.lineTo(tab-Math.sign(x-point.x)*8,y+font*.99);c.lineTo(tab+5,y+font*.69);c.stroke();c.fill();
  label(c,look.word,x,y+.045*font,font,look.accent,null);c.restore();
 }
 drawLanternGlow(c,t){
  if(!this.theme.night)return;
  const a=this.lantern.light.position,p=this.at(a.x,a.z,a.y);
  if(!p.inFront||!this.hero.base.visible||p.x<-36||p.x>this.w+36)return;
  const size=clamp(p.k*.50,13,52)*(1+Math.sin(t*7)*.042);
  c.save();c.globalCompositeOperation='screen';ringGlow(c,p.x,p.y,2,size,'#ffc57894');
  if(!this.reduced){
   const bob=(t*.71)%1,q=this.at(a.x+.12*bob,a.z-.18*bob,a.y+bob*.35);
   if(q.inFront){c.globalAlpha=(1-bob)*.54;dot(c,q.x,q.y,1.49,'#ffdfa0');}
  }
  c.restore();
 }
 emit(x,z,str,cl='#ffe7a9',high=1.9,sec=.85){
  if(high<0||high>1.7)this.words=this.words.filter(w=>(high<0&&w.high>3.5)||Math.hypot(w.x-x,w.z-z)>1.26);
  this.words.push({x,z,str,cl,high,t:sec,sec});if(this.words.length>8)this.words.shift();
 }
 burst(x,z,count,col,large=false){
  for(let i=0;i<count;i++){
   const a=Math.random()*TAU,sp=(large?4.04:2.47)*(.34+Math.random());
   const life=large?.48+Math.random()*.50:.29+Math.random()*.20;
   this.puffs.push({x,z,y:1.21,vx:Math.cos(a)*sp,vz:Math.sin(a)*sp,vy:.9+Math.random()*(large?4.1:1.47),life,spin:Math.random()*9,sz:.035+Math.random()*.052,col:i%3===0?col:palette[i%3],large});
  }
 }
 updateBadge(e,center){
  let q=this.badges.get(e.id);
  if(!q){
   const n=document.createElement('button');n.className='targetLabel';n.type='button';n.dataset.target=e.id;
   const marker=document.createElement('i'),num=document.createElement('strong'),label=document.createElement('span');
   label.className='creature-name';n.append(marker,num,label);this.targets.append(n);
   q={n,marker,num,label,id:e.id};this.badges.set(e.id,q);
  }
  const pos=this.at(e.x,e.y,e.boss?2.67:2.14);
  const minTop=this.narrow?130:this.short?89:108, ymax=this.h-(this.narrow?151:this.short?70:108);
  const r=34,wrapX=(this.w<550?28:36),ymin=minTop;
  const empty=!pos.inFront||pos.x<wrapX||pos.x>this.w-wrapX||pos.y<ymin||pos.y>ymax;
  let x,y;
  if(!pos.inFront){x=pos.screenX>=0?this.w-wrapX:wrapX;y=clamp(.63*this.h,ymin,ymax);}
  else{x=clamp(pos.x,wrapX,this.w-wrapX);y=clamp(pos.y,ymin,ymax);}
  if(!empty&&Math.hypot(x-center.x,(y-center.y)*1.12)<45){y-=22;}
  const angle=pos.inFront?Math.atan2((pos.y-y),(pos.x-x)):pos.screenX>=0?0:Math.PI;
  const num=nstr(e.n),theme=e.n>0?' red':' blue';
  if(q.value!==num||q.off!==empty||q.boss!==e.boss){
   q.value=num;q.off=empty;q.boss=e.boss;q.num.textContent=num;
   q.n.className='targetLabel'+theme+(empty?' off':'')+(e.boss?' boss':'');
   const named=monsterName(e);q.label.textContent=named;
   q.n.setAttribute('aria-label',named+' '+num);
  }
  q.n.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px) translate(-50%,-50%)';
  q.n.style.setProperty('--ind-angle',angle+'rad');
  q.w=this.narrow?50:59;q.h=this.narrow?29:34;q.x=x;q.y=y;
 }
 profile(o,t,angle,yaw,mx,my,scale){
  pose(o,t,angle,.26,mx,my,scale);
  o.doll.rotation.y=yaw;o.doll.rotation.x=-.08+Math.sin(t*3.8)*.022;
 }
 poseExplorer(t,p,aim){
  const turn=clamp((p.shift??0)*.025,-.55,.55);
  const peek=p.hurt>1.64||p.cheer>.39?.64:0;
  const yaw=Math.PI-turn+.22-Math.sign(turn||aim.x||-1)*peek;
  this.profile(this.hero,t,p,yaw,aim.x,aim.y,1.13);
  this.hero.head.rotation.y=-aim.x*.22+turn*.28;
  this.hero.base.visible=p.hurt<=0||p.hurt>1.54||Math.sin(t*16)>-.56;
  this.lantern.update(t,p,this.reduced);
  return this.wand.update(t,p,aim,this.reduced);
 }
 stampBolt(s){
  if(!s)return;
  const {aim,player,clock}=this.g;
  this.castAim={x:aim.x,y:aim.y,clock,val:s.val};
  this.boltOrigin.set(s,captureBolt(s,this.poseExplorer(this.time,player,aim)));
 }
 draw(dt){
  this.time+=dt;const t=this.time,g=this.g,p=g.player,c=this.ctx;
  if(!c||!this.keep)return;
  this.shake=Math.max(0,this.shake-dt*2.61);
  this.rig.step(p,g.bounds,dt,{shake:this.reduced?0:this.shake,time:t});
  c.clearRect(0,0,this.w,this.h);
  const center=this.at(p.x,p.y,1.25), aim=g.aim,lastCast=this.castAim;
  const age=lastCast?g.clock-lastCast.clock:Infinity,hold=clamp((.205-age)/.16,0,1);
  const carry=hold?{x:aim.x+(lastCast.x-aim.x)*hold,y:aim.y+(lastCast.y-aim.y)*hold}:aim;
  const norm=Math.hypot(carry.x,carry.y)||1,wandAim=hold?{x:carry.x/norm,y:carry.y/norm}:aim;
  this.keep.update(g.distance,t,this.camera,p);
  const tip=this.poseExplorer(t,p,wandAim);
  this.heroShadow.position.set(p.x,.008,p.y);
  this.mark.position.set(p.x,.017,p.y);this.mark.material.color.setHex(p.hurt>0?0xffaa8b:0x91d6bc);
  for(const [id,a] of this.actors)if(!g.enemies.some(e=>e.id===id)){
   a.body.base.visible=false;a.shadow.visible=false;resetDefeat(a.body);this.pool[a.body.kind].push(a);this.actors.delete(id);
  }
  for(const [id,m] of this.badges)if(!g.enemies.some(e=>e.id===id&&!e.dead&&!e.passed)){m.n.remove();this.badges.delete(id)}
  for(const e of g.enemies){
   let a=this.actors.get(e.id);
   if(!a){
    const kind=bodyKind(e);a=this.pool[kind].pop()||{body:makeActor(this.cast,kind),shadow:softDisc(this.cast,.19)};
    a.body.base.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
    a.body.base.visible=true;a.shadow.visible=true;this.actors.set(e.id,a);
   }
   const dx=p.x-e.x,dz=p.y-e.y,d=Math.hypot(dx,dz)||1,
    ey=Math.atan2(dx,dz);
   a.shadow.position.set(e.x,.006,e.y);a.shadow.scale.set(e.boss?1.16:.92,1,e.boss?.94:.68);
   this.profile(a.body,t+e.id*1.12,e.dead?{...e,dead:0}:e,ey,dx/d,dz/d,e.boss?1.27:1.00);
   if(e.dead){
    const s=applyDefeat(a.body,e,1-e.dead/ZERO_REACTION_SECONDS,ey,this.reduced);
    a.shadow.scale.multiplyScalar(Math.max(.08,Math.min(1,s.xScale/(1+s.y))));
   }else if(!e.passed)this.updateBadge(e,center);
  }
  this.trailEffects.update(this,g.rootObstacle,t);
  const renderAt=this.lastRender??-10;
  if(!this.cpu||t-renderAt>=.032||dt===0){this.renderer.render(this.scene,this.camera);this.lastRender=t;}
  const trail=palette[g.choice];
  for(let i=0;i<10;i++){
   const d=.40+i*.36+(t*3.5%1)*.19;
   const startX=p.x+wandAim.x*.48,startZ=p.y+wandAim.y*.48;
   const move=clamp(d/3.6,0,1),w=1-move*move*(3-2*move);
   const q=this.at(startX+wandAim.x*d+(tip.x-startX)*w,startZ+wandAim.y*d+(tip.z-startZ)*w,SHOT_PLANE+(tip.y-SHOT_PLANE)*w);
   if(!q.inFront||q.x<0||q.x>this.w||q.y<0||q.y>this.h)continue;
   c.globalAlpha=(.71-i*.048);dot(c,q.x,q.y,clamp(q.k*.035,1.37,3.8),trail);c.globalAlpha=1;
  }
  if(age<.12&&this.hero.base.visible){
   const q=this.at(tip.x,tip.z,tip.y);
   if(q.inFront){
    const radius=clamp(q.k*.18,5,20)*(1.1-age*3.45);
    const col=palette[coin.indexOf(lastCast.val)]??'#ffe8b0';
    c.save();c.globalCompositeOperation='screen';c.globalAlpha=1-age/.12;
    ringGlow(c,q.x,q.y,1,radius*2.2,col+'91');dot(c,q.x,q.y,Math.max(2,radius*.36),'#fff2cb');c.restore();
   }
  }
  for(const s of g.shots){
   const origin=this.boltOrigin.get(s);
   const head=visualBolt(s,origin,0,this.boltPoint),tail=visualBolt(s,origin,.038,this.boltTail);
   const q=this.at(head.x,head.z,head.y),prev=this.at(tail.x,tail.z,tail.y);
   if(!q.inFront||!prev.inFront||q.x<-50||q.x>this.w+50||q.y<-50||q.y>this.h+50)continue;
   const px=clamp(q.k*.14,6,13),color=palette[coin.indexOf(s.val)];
   const gr=c.createLinearGradient(prev.x,prev.y,q.x,q.y);gr.addColorStop(0,color+'00');gr.addColorStop(1,color);
   c.lineWidth=px*.60;c.strokeStyle=gr;c.lineCap='round';c.beginPath();c.moveTo(prev.x,prev.y);c.lineTo(q.x,q.y);c.stroke();
   ringGlow(c,q.x,q.y,px*.10,px*2.3,color+'60');dot(c,q.x,q.y,px+1.0,'#222b2a');dot(c,q.x,q.y,px,color);
   label(c,String(s.val),q.x,q.y+.84,px*1.40,ink,null);
  }
  for(let i=this.puffs.length-1;i>=0;i--){
   const a=this.puffs[i];a.life-=dt;if(a.life<=0){this.puffs.splice(i,1);continue;}
   a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt;a.vy-=7.89*dt;
   const p=this.at(a.x,a.z,Math.max(.20,a.y));
   if(!p.inFront||p.x<0||p.x>this.w||p.y<0||p.y>this.h)continue;
   const s=clamp(a.sz*p.k,1.8,11);c.save();c.globalAlpha=Math.min(1,a.life*6);
   c.translate(p.x,p.y);c.rotate(a.life*a.spin);c.fillStyle=a.col;c.fillRect(-s*.5,-s*.5,s,s*(a.large?1.53:1));c.restore();
  }
  this.words=this.words.filter(o=>{
   o.t-=dt;if(o.t<=0)return false;
   const a=1-o.t/o.sec,h=o.high<0?1.73:o.high,pos=this.at(o.x,o.z,h+a*.85);
   if(!pos.inFront)return true;
   let fs=clamp(pos.k*.29,16,this.short?23:29);
   if(this.narrow)fs=Math.min(23,fs);
   const messageWidth=Math.min(this.w*.45,o.str.length*fs*.30),x=clamp(pos.x,messageWidth+5,this.w-messageWidth-5),y=clamp(pos.y,this.short?60:89,this.h-119);
   c.globalAlpha=Math.min(1,o.t*5);label(c,o.str,x,y,fs*(1+.11*Math.sin(a*Math.PI)),o.cl,ink,.23);c.globalAlpha=1;return true;
  });
  for(const f of this.keep.festiveGlows()){
   const q=this.at(f.x,f.z,f.y);
   if(!q.inFront||q.k<10||q.x<-20||q.x>this.w+20||q.y<-20||q.y>this.h+20)continue;
   ringGlow(c,q.x,q.y,0,clamp(q.k*.30,4,19),this.theme.night?'#ffc57972':'#ffc68443');
  }
  for(const [x,y,r,a] of snowSample(t,this.w,this.h,this.reduced)){
   c.globalAlpha=a;dot(c,x,y,r,this.theme.night?'#e7f3ff':'#fbfeff');
  }
  c.globalAlpha=1;
  this.drawLanternGlow(c,t);
  this.trailEffects.draw(this,c,g.rootObstacle,t);
  for(const e of g.enemies)if(e.dead)this.comic(c,e);
  if(this.flash>0){this.flash-=dt;const q=c.createRadialGradient(this.w*.5,this.h*.5,0,this.w*.5,this.h*.5,this.w*.67);
   q.addColorStop(0,'#f8594a00');q.addColorStop(1,'#f8594a');c.globalAlpha=Math.max(0,this.flash);c.fillStyle=q;c.fillRect(0,0,this.w,this.h);c.globalAlpha=1;}
  if(!this.reduced){
   // Diffused winter light, separate from the functional route and lantern cues.
   const h=this.h,w=this.w;
   if(!this.tactical&&!this.theme.night){
    c.save();c.globalCompositeOperation='screen';
    const footX=w*.55,footY=h*.75,x0=w*.12,y0=-10,len=Math.hypot(footX-x0,footY-y0),spread=w*.162;
    c.translate(x0,y0);c.rotate(Math.atan2(footY-y0,footX-x0)-Math.PI/2);
    const beam=c.createLinearGradient(-spread,0,spread,0);
    beam.addColorStop(0,'#f2deb500');beam.addColorStop(.17,'#f2deb505');beam.addColorStop(.47,this.theme.ray);beam.addColorStop(.60,this.theme.ray);beam.addColorStop(1,'#f2deb500');
    c.globalAlpha=.68;c.fillStyle=beam;c.beginPath();c.moveTo(-spread*.40,0);c.lineTo(spread*.34,0);c.lineTo(spread,len);c.lineTo(-spread,len);c.closePath();c.fill();
    c.restore();
   }
  }
  if(this.shiftGlow>.0){
   this.shiftGlow=Math.max(0,this.shiftGlow-dt);
   c.save();c.globalAlpha=Math.pow(this.shiftGlow/.49,1.75)*.33;c.fillStyle=this.theme.sky[0];c.fillRect(0,0,this.w,this.h);c.restore();
  }
  let i=0;for(const f of this.keep.glows()){
   i++;const p=this.at(f.x,f.z,f.y);
   if(!p.inFront||p.x<-56||p.y<-56||p.x>this.w+56||p.y>this.h+56)continue;
   const clr='#'+f.col.toString(16).padStart(6,'0');
   ringGlow(c,p.x,p.y,0,clamp(p.k*(.27+.034*Math.sin(t*4+i)),7,30),clr+'3d');
   if(this.reduced)continue;
   for(let j=0;j<4;j++){
    const u=(t*(.19+.012*j)+i*.81+j*.311)%1,d=.085+j*.042;
    const q=this.at(f.x+Math.sin(t*.51+j*6.6)*u*d,f.z+u*.21,f.y+u*.74);
    if(q.inFront){c.globalAlpha=(1-u)*.70;dot(c,q.x,q.y,clamp(q.k*.015,.87,2.28),clr);c.globalAlpha=1;}
   }
  }
 }
}

