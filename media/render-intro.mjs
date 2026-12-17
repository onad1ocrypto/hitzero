// Local offline render: original Three.js models, CPU rasterizer and replay input.
import {spawnSync} from 'node:child_process';
import {once} from 'node:events';
import * as T from 'three';
import {STORY_CUES,INTRO_SECONDS,currentStoryCue} from '../src/tavi-story.mjs';
globalThis.window={devicePixelRatio:1};
const fakeContext=()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4),width:w,height:h}),putImageData(){}});
globalThis.document={createElement:()=>({width:1,height:1,getContext:fakeContext})};
const {Runner,LANES,START_Y}=await import('../src/runner.mjs');
const {RunnerRig}=await import('../src/camera.mjs');
const {SoftRenderer}=await import('../src/software.mjs');
const {ForestTrack,moods,softDisc}=await import('../src/forest.mjs');
const {makeActor,pose,group,box,cyl,orb,hoop,tube}=await import('../src/models.mjs');
const {Arena}=await import('../src/arena.mjs');
const {forestTime,makeLantern,defeatKind,applyDefeat,ZERO_REACTION_SECONDS}=await import('../src/showtime.mjs');
const {makeWand,visualBolt,SHOT_PLANE}=await import('../src/handcraft.mjs');
const {TrailEffects}=await import('../src/forest-challenges.mjs');
const {surface}=await import('../src/materials.mjs');
const {winterMat,CHRISTMAS,frostMound,frostFir,snowSample}=await import('../src/winter.mjs');

const heroOnly=process.argv.includes('--hero');
const W=heroOnly?1440:864,H=heroOnly?810:486,FPS=24,COUNT=Math.round(INTRO_SECONDS*FPS),SAMPLE=new Set([22,151,263,326,378,461,502,579]);
const sample=process.argv.includes('--samples'),D=1/120;
const rgb=s=>[Number.parseInt(s.slice(1,3),16),Number.parseInt(s.slice(3,5),16),Number.parseInt(s.slice(5,7),16)];
const sat=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const mix=(a,b,t)=>a+(b-a)*t;
const rand=(i)=>((Math.imul(i+418,15485863)^Math.imul(i+93,68497))>>>0)/4294967296;
const canvas=()=>({width:W,height:H,getContext:fakeContext});
const image=spawnSync('ffmpeg',['-v','error','-i','src/sky.webp','-vf','scale='+W+':'+H+':force_original_aspect_ratio=increase,crop='+W+':'+H,'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:6e6});
const art=image.status===0?image.stdout:null;

function backdrop(theme,variant){
 const out=new Uint8Array(W*H*3),palette=theme.sky.map(rgb);
 const night=!!theme.night,mx=W*.73,my=H*.175,rad=H*.055;
 for(let y=0,i=0;y<H;y++){
  const u=y/H;const j=u<.66?0:1,r=j===0?u/.66:(u-.66)/.34;
  for(let x=0;x<W;x++,i+=3){
   const d=night?Math.hypot(x-mx,y-my):0,glow=night?Math.exp(-d*d/(rad*rad*5))*.37:0;
   const light=night&&d<rad?1:glow;
   for(let a=0;a<3;a++){
    let color=mix(palette[j][a],palette[j+1][a],r);
    if(art&&!night)color=mix(color,art[i+a],variant===0?.27:.51);
    if(night)color=mix(color,[220,238,252][a],light);
    out[i+a]=color;
   }
  }
 }
 if(night)for(let k=0;k<170;k++){
  const x=Math.floor(W*rand(k*7+10)),y=Math.floor(H*.76*rand(k*11+30)),i=(y*W+x)*3;
  for(let a=0;a<3;a++)out[i+a]=mix(out[i+a],246,.22+.62*rand(k*29+17));
 }
 return out;
}
const basic=color=>new T.MeshBasicMaterial({color});
function cottage(root,x,z){
 const o=group(root,x,0,z),timber=surface('bark',0xc18f5e,1.2,1.3,{roughness:.87}),stone=surface('stone',0x9a9f8e,1.1,1.2,{roughness:.87});
 const roof=surface('roof',0x79624c,1.45,1.30,{roughness:.95});
 box(o,stone,0,.20,0,3.80,.42,2.58,.06);
 box(o,timber,0,1.21,0,3.49,1.76,2.37,.075);
 for(const side of [-1,1]){
  const q=box(o,roof,side*1.00,2.55,0,2.43,.19,2.74,.045);q.rotation.z=side*-.51;
  const cap=box(o,winterMat('snow'),side*.99,2.662,0,2.46,.185,2.81,.062);cap.rotation.z=q.rotation.z;
  const border=box(o,winterMat('snow'),side*.97,.931,1.314,.78,.080,.167,.031);
  frostMound(o,side*1.60,.006,1.27,.59,.16,.52,.34*side);
  for(let i=0;i<9;i++){
   const x=side*(.13+i*.228),y=3.159-Math.abs(x)*.619;
   orb(o,basic(i%4===1?0xff8e7d:i%4===3?0xd7f6b5:0xffd197),x,y,1.447,.036,.050,.037);
  }
  tube(o,0x383a2e,[[side*.10,3.19,1.445],[side*.78,2.76,1.444],[side*1.93,1.999,1.445]],.012);
  box(o,0x795033,side*1.56,1.21,1.20,.16,1.79,.14,.026);
  box(o,0x695038,side*.97,1.35,1.205,.66,.73,.08,.035);
  box(o,basic(0xffcc7e),side*.97,1.35,1.255,.47,.55,.04,.027);
  box(o,0x7f4d32,side*.97,1.35,1.282,.051,.58,.05,.014);
  box(o,0x7f4d32,side*.97,1.35,1.282,.50,.043,.05,.014);
 }
 box(o,0x603e34,0,1.03,1.22,.80,1.61,.11,.075);
 box(o,0x9e6548,0,1.00,1.283,.61,1.42,.052,.064);
 orb(o,basic(0xf6c477),.20,.96,1.33,.050);
 const wreath=hoop(o,winterMat('green'),0,1.41,1.327,.212,.036);wreath.scale.y=1.05;
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;orb(o,i%3===0?CHRISTMAS.berry:winterMat('green',0x49835b),Math.cos(a)*.207,1.41+Math.sin(a)*.211,1.37,.049,.052,.038);
 }
 for(const sign of [-1,1]){
  const bow=orb(o,0xd12d4b,sign*.069,1.594,1.393,.073,.044,.033);bow.rotation.z=sign*.46;
 }
 orb(o,CHRISTMAS.gold,0,1.592,1.421,.041,.034,.026);
 frostFir(o,2.85,-.55,2.95,.67,2.32,true);
 for(const [x,z,w,c] of [[-1.48,1.63,.38,0xbb3650],[-1.08,1.86,.29,0x4f8562],[1.48,1.66,.24,0xba514c]]){
  box(o,c,x,w*.45,z,w,w*.92,w*.87,.028);
  box(o,0xffd49b,x,w*.48,z+.44*w,w*.18,w*.96,.026,.008);
  box(o,0xffd49b,x,w*.92,z,w*.94,.029,w*.17,.007);
 }
 const tri=new T.BufferGeometry();
 tri.setAttribute('position',new T.Float32BufferAttribute([-1.75,2.05,1.19,1.75,2.05,1.19,0,3.10,1.19],3));tri.computeVertexNormals();o.add(new T.Mesh(tri,timber));
 box(o,stone,1.08,2.90,-.36,.44,1.30,.50,.065);
 box(o,stone,1.08,3.57,-.36,.61,.15,.60,.035);
 box(o,winterMat('snow'),1.08,3.672,-.36,.60,.13,.59,.05);
 return o;
}
function dummyDoc(){
 const refs=new Map();
 return {getElementById(key){
  if(!refs.has(key))refs.set(key,{hidden:true,textContent:'',dataset:{},style:{},removeAttribute(){}});
  return refs.get(key);
 }};
}
function makeShot(index){
 const theme=index===3?forestTime(2):index===0||index===4?{...forestTime(5),sky:['#546889','#a6b3c8','#ecd2be'],fog:0xafbdca,env:[.94,.99,1.04]}:forestTime(0);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(53,W/H,.21,150),rig=new RunnerRig(camera);rig.setSize(W,H);
 const cast=group(scene),hero=makeActor(cast,'hero'),wand=makeWand(hero),lantern=makeLantern(scene,hero);
 lantern.setNight(theme.night);
 scene.fog=new T.Fog(theme.fog,...theme.mist);
 scene.userData.trackTints=theme.env;
 scene.userData.trackLantern=theme.night?lantern.light:null;
 const track=new ForestTrack(scene,moods[0],index===3?0:1),floorShadow=softDisc(cast,.17);
 floorShadow.scale.set(.70,1,.50);
 const renderer=new SoftRenderer(canvas(),heroOnly?W*H:undefined);renderer.setSize(W,H);
 const backdropRgb=backdrop(theme,index);
 const flight=Array.from({length:13},(_,i)=>orb(cast,basic(i%3===0?0xf9ffe1:0xffe492),0,0,0,.035+(i%3)*.008));
 flight.forEach(x=>x.visible=false);
 const props=(index===1||index===3)?new TrailEffects(cast,dummyDoc()):null;
 const home=index===0||index===4?cottage(scene,index===0?-.45:1.45,index===0?-14.6:-14.5):null;
 const porch=index===4?new T.PointLight(0xffb875,48,12,2):null;
 if(porch){scene.add(porch);}
 const actors=new Map(),echo=[];
 let g=null,spent=0,time=0,phase=0,beat='';
 const arena=Object.assign(Object.create(Arena.prototype),{time:0,hero,wand,lantern,theme,reduced:false,boltOrigin:new WeakMap(),castAim:null});
 if(index>0&&index<4){
  g=new Runner((event,o)=>{
   if(event==='fire')arena.stampBolt(g.shots.at(-1));
   if(event==='hit'||event==='zero'){
    if(index===2){
     const old=o.old>0?'+'+o.old:'−'+Math.abs(o.old);
     beat=old+(o.old>0?' − ':' + ')+o.val+' = '+o.n;
     echo.push({x:o.x,z:o.y,since:g.clock,hit:event});
    }
    if(event==='zero'&&index===2)phase=4;
   }
  });
  arena.g=g;g.begin();g.startRound(index===2?4:index===3?2:1);
  if(index===2){
   g.enemies[0].x=1.54;g.enemies[0].y=START_Y-24.2;g.queue=[];g.rootReady=Infinity;g.charge=Infinity;
  }
  if(index===1){g.enemies[0].y=-38;}
 }
 const fakeP={x:index===0?1.82:0,y:index===0?1.24:START_Y,moving:index===0?0:1,hurt:0,kick:0,cheer:0,shift:0};
 function project(x,z,y=0){
  const v=new T.Vector3(x,y,z).project(camera);
  return [(v.x+1)*W*.5,(1-v.y)*H*.5];
 }
 function simulate(u){
  if(!g)return;
  while(spent+D<=u+1e-8){
   arena.time=spent;const e=g.enemies.find(x=>!x.dead&&!x.passed);
   if(index===1&&spent>1.20&&phase===0){g.setLane(0);phase++;}
   if(index===1&&spent>2.53&&phase===1){g.setLane(2);phase++;}
   if(index===2&&phase<3&&spent>[.54,1.69,2.88][phase]&&e){
    g.choice=[2,1,0][phase];g.aimAtMoving(e);g.fire();phase++;
   }
   const obstacle=g.rootObstacle;
   if(index===3&&obstacle&&!obstacle.passed&&spent>2.62&&phase===0){g.setLane(obstacle.safe);phase++;}
   g.tick(D,index===2?{cursor:e}:{});
   spent+=D;
  }
 }
 return {
  index,theme,show(t){
   time=t;simulate(t);
   const p=g?.player??fakeP;
   if(index===0){
    fakeP.moving=0;fakeP.cheer=t>2.7?.15+.14*Math.sin(t*2.8):0;
    camera.position.set(mix(1.88,2.88,t/5),mix(2.13,2.37,t/5),mix(4.05,4.69,t/5));
    camera.lookAt(heroOnly?.94:.72,1.30,1.07);
    pose(hero,time,p,.26,-.20,-.55,1.12);hero.doll.rotation.y=-.12+Math.sin(t*.77)*.13;
    hero.head.rotation.y=-.23+sat((t-1.3)/2.8)*.58;wand.update(t,p,{x:.35,y:-.936},false);
    track.update(.5,t,camera,p);
   }else if(index===4){
    fakeP.y=START_Y;fakeP.x=Math.sin(t*2)*.042;
    camera.position.set(.43,3.2-t*.12,p.y+6.1);
    camera.lookAt(.12,1.61,-11.8);
    arena.poseExplorer(t,p,{x:.075,y:-.997});
    track.update(1.25+t*4.65,t,camera,p);
    home.position.z=-16.1+t*2.84;porch.position.set(home.position.x,1.75,home.position.z+2.0);scene.userData.trackLantern=porch;
   }else{
    rig.step(p,g.bounds,t<.05?.10:1/FPS,{instant:t<.05});
    track.update(g.distance,t,camera,p);
    arena.poseExplorer(t,p,g.aim);
   }
   floorShadow.position.set(p.x,.015,p.y);camera.updateMatrixWorld();
   const records=[];
   if(g)for(const e of g.enemies){
    if(!actors.has(e.id))actors.set(e.id,makeActor(cast,e.entry.value<0?'blue':'red'));
    const o=actors.get(e.id);o.base.visible=true;
    const ux=p.x-e.x,uz=p.y-e.y,m=Math.hypot(ux,uz)||1,yaw=Math.atan2(ux,uz);
    pose(o,t+e.id*.44,e.dead?{...e,dead:0}:e,.26,ux/m,uz/m,e.boss?1.27:1);
    o.doll.rotation.y=yaw;
    if(e.dead)applyDefeat(o,e,1-e.dead/ZERO_REACTION_SECONDS,yaw,false);
    if(!e.dead&&!e.passed&&e.y<p.y-.25)records.push({xy:project(e.x,e.y,2.22),n:e.n,kind:e.entry.value>0?'red':'blue'});
   }
   for(const [id,a] of actors)if(!g?.enemies.some(e=>e.id===id))a.base.visible=false;
   const obstacle=g?.rootObstacle,safe=index===3&&obstacle&&!obstacle.passed;
   if(props)props.update({g,w:W,h:H,theme,lantern,at:(x,z,y)=>{const p=project(x,z,y);return {x:p[0],y:p[1],inFront:true};}},obstacle,t);
   for(let i=0;i<flight.length;i++){
    const f=flight[i];f.visible=!!safe;
    if(safe){
     const a=t*1.42+i*2.399,dx=LANES[obstacle.safe]+Math.cos(a)*(.14+(i%4)*.11);
     f.position.set(dx,.90+(i%5)*.25+.14*Math.sin(a*1.64),obstacle.y+.70*Math.sin(a*.78)+(i%3)*.15);
    }
   }
   renderer.render(scene,camera);
   const a=renderer.rgba,out=Buffer.allocUnsafe(W*H*3);
   for(let s=0,k=0;s<a.length;s+=4,k+=3){
    const alpha=a[s+3];
    if(alpha===0){out[k]=backdropRgb[k];out[k+1]=backdropRgb[k+1];out[k+2]=backdropRgb[k+2];}
    else if(alpha===255){out[k]=a[s];out[k+1]=a[s+1];out[k+2]=a[s+2];}
    else{const r=alpha/255;out[k]=mix(backdropRgb[k],a[s],r);out[k+1]=mix(backdropRgb[k+1],a[s+1],r);out[k+2]=mix(backdropRgb[k+2],a[s+2],r);}
   }
   const bolts=g?.shots.map(s=>{const a=arena.boltOrigin.get(s),b=visualBolt(s,a),q=visualBolt(s,a,.040);return {head:project(b.x,b.z,b.y),tail:project(q.x,q.z,q.y),n:s.val};})??[];
   const impact=g?echo.filter(o=>g.clock-o.since<.60).map(o=>({at:project(o.x,o.z,1.33),age:g.clock-o.since,hit:o.hit})): [];
   const marker=obstacle&&!obstacle.passed?project(LANES[obstacle.lane],obstacle.y,.08):null;
   const safeMarker=safe?project(LANES[obstacle.safe],obstacle.y,.52):null;
   const lamps=[];
   for(const f of track.festiveGlows()){
    if(f.z>camera.position.z-.05)continue;
    const [x,y]=project(f.x,f.z,f.y);
    if(x<0||x>W||y<0||y>H)continue;
    const radius=Math.min(9,119/(Math.hypot(f.x-camera.position.x,f.z-camera.position.z)));
    if(radius>1.3)lamps.push([x,y,radius,theme.night?.28:.16]);
   }
   const snow=snowSample(t,W,H);
   if(heroOnly){
    for(const [x,y,r,a] of snow){
     for(let yy=Math.max(0,Math.round(y-r));yy<Math.min(H,y+r);yy++)
      for(let xx=Math.max(0,Math.round(x-r));xx<Math.min(W,x+r);xx++)
       if((x-xx)**2+(y-yy)**2<r*r){const i=(yy*W+xx)*3;for(let k=0;k<3;k++)out[i+k]=mix(out[i+k],247,a);}
    }
   }
   return {image:out,meta:{index,records,bolts,impact,marker,safeMarker,beat,position:g?.lane??1,night:!!theme.night,snow,lamps}};
  }
 };
}
async function write(data){if(!process.stdout.write(data))await once(process.stdout,'drain');}
if(heroOnly){
 const o=makeShot(0).show(1.65);
 await write(Buffer.from('P6\n'+W+' '+H+'\n255\n'));
 await write(o.image);
 process.exit(0);
}
const starts=[0,5,9.7,17.1,22.35];
let state=null,lastIndex=-1,lastClock=0;
for(let f=0;f<COUNT;f++){
 const absolute=f/FPS,i=starts.reduce((a,x,i)=>absolute>=x?i:a,0),u=absolute-starts[i];
 if(i!==lastIndex){state=makeShot(i);lastIndex=i;process.stderr.write('Rendering scene '+(i+1)+'\n');}
 const started=Date.now();
 const {image,meta}=state.show(u);
 if(!sample||SAMPLE.has(f)){
  await write(JSON.stringify({frame:f,absolute,width:W,height:H,fps:FPS,cue:currentStoryCue(absolute),...meta})+'\n');
  await write(image);
 }
 lastClock+=Date.now()-started;
 if(f%120===119)process.stderr.write('Rendered '+(f+1)+' / '+COUNT+' frames ('+Math.round(lastClock/1000)+'s raster)\n');
}
process.stderr.write('Rendering done\n');

