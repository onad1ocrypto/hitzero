import * as T from 'three';
import {group,tube,orb,mesh} from './models.mjs';
import {surface} from './materials.mjs';
import {LANES,laneName} from './runner.mjs';
import {rootRise,rootSecondsLeft,ROOT_MESH_HEIGHT} from './challenges.mjs';

const limit=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const smooth=x=>{x=limit(x);return x*x*(3-2*x)};
const TAU=Math.PI*2;
const groundDisc=new T.CircleGeometry(1,30).rotateX(-Math.PI*.5);
const groundRing=new T.RingGeometry(.87,1,32).rotateX(-Math.PI*.5);
const bark=surface('bark',0xa17b5c,.64,1.60,{roughness:.93,bump:.043});
const barkLight=surface('bark',0xe1ad72,.90,1.90,{roughness:.89,bump:.025});
const ivoryWood=surface('bark',0xf1bf82,.81,1.46,{roughness:.92,bump:.018});
function roundDot(ctx,x,y,r,fill){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=fill;ctx.fill();
}
function setText(el,t){if(el.textContent!==t)el.textContent=t;}
export function isFireflyCue(night,root){return !!night&&!!root&&!root.passed;}
export class TrailEffects{
 constructor(parent,d=document){
  this.d=d;this.hud=d.getElementById('root-readout');this.trackTag=d.getElementById('world-root');
  this.safeTag=d.getElementById('world-safe');this.safeText=d.getElementById('world-safe-text');
  this.rootWord=d.getElementById('root-lane-text');this.safeWord=d.getElementById('safe-lane-text');
  this.nudge=d.getElementById('root-nudge');
  this.base=group(parent);this.base.visible=false;
  this.earth=group(this.base);this.tangle=group(this.base);
  const dusky=new T.MeshBasicMaterial({color:0x3c291d,opacity:.66,transparent:true,depthWrite:false});
  const amber=new T.MeshBasicMaterial({color:0xffcf80,opacity:.83,transparent:true,depthWrite:false});
  const safe=new T.MeshBasicMaterial({color:0xffec9b,opacity:.50,transparent:true,depthWrite:false});
  this.soil=mesh(this.earth,groundDisc,dusky,0,.012,0);this.soil.scale.set(1.05,1,.79);
  this.ring=mesh(this.earth,groundRing,amber,0,.019,0);this.ring.scale.set(1.10,1,.81);
  this.path=group(parent);this.path.visible=false;
  for(let i=0;i<4;i++){
   const q=mesh(this.path,groundRing,safe,0,.025,-i*.63);q.scale.set(.29+i*.07,1,.20);
  }
  // Exposed timber branches; the spread stays inside the one dangerous lane.
  tube(this.tangle,bark,[[-.94,.06,.11],[-.60,.43,.01],[-.21,.75,.02],[.14,.49,.04],[.49,.41,.03],[.91,.09,.10]],.126);
  tube(this.tangle,barkLight,[[-.61,.327,.07],[-.28,.47,.17],[.039,.43,.22],[.35,.25,.21],[.68,.16,.18]],.051);
  tube(this.tangle,bark,[[.70,.021,-.32],[.42,.30,-.18],[.14,.67,-.16],[-.091,.49,-.12],[-.63,.045,-.23]],.104);
  tube(this.tangle,bark,[[.17,.56,-.08],[.32,.80,-.02],[.36,.95,.116],[.29,ROOT_MESH_HEIGHT,.24]],.071);
  tube(this.tangle,ivoryWood,[[-.77,.21,.20],[-.54,.46,.115],[-.19,.79,.13],[.14,.55,.15]],.047);
  tube(this.tangle,barkLight,[[.32,.70,.04],[.344,.91,.128],[.29,ROOT_MESH_HEIGHT-.04,.24]],.027);
  tube(this.tangle,bark,[[-.23,.50,.04],[-.37,.66,.20],[-.52,.72,.32],[-.64,.71,.38]],.060);
  tube(this.tangle,bark,[[.44,.31,.08],[.63,.42,.13],[.78,.46,.36],[.89,.39,.52]],.060);
  for(const [x,z,sz] of [[-.81,-.12,.12],[.63,.40,.12],[-.56,.54,.08],[.72,-.37,.08],[.45,-.54,.098]]){
   orb(this.earth,0x867563,x,.017,z,sz,sz*.34,sz*.78);
  }
  this.tangle.traverse(o=>{if(o.isMesh)o.receiveShadow=true;});
 }
 reset(){
  this.base.visible=false;this.path.visible=false;
  for(const e of [this.hud,this.trackTag,this.safeTag])e.hidden=true;
  this.hud.removeAttribute('data-blocked');this.hud.removeAttribute('data-escape');
 }
 layout(el,p,w,h,offset,margin){if(!p.inFront){el.hidden=true;return;}
  el.hidden=false;
  el.style.left=Math.round(limit(p.x,margin,w-margin))+'px';
  el.style.top=Math.round(limit(p.y+offset,116,h-86))+'px';
 }
 update(arena,root,t){
  if(!root){if(this.base.visible||!this.hud.hidden)this.reset();return;}
  this.base.visible=true;
  const x=LANES[root.lane],safeX=LANES[root.safe],night=isFireflyCue(arena.theme.night&&arena.lantern.light.intensity>0,root);
  const seconds=rootSecondsLeft(root),up=rootRise(root);
  const fade=root.passed?smooth(1-root.removed/.54):1;
  this.base.position.set(x,.014,root.y);
  this.tangle.scale.set(1,Math.max(.034,up*fade),1);
  this.tangle.position.y=.012;
  const tremor=arena.reduced?0:(1-up)*Math.sin(t*39)*(.022+.034*Math.sin(t*12));
  this.earth.position.x=tremor;
  this.earth.scale.setScalar(.92+(.08+Math.abs(tremor))*fade);
  this.ring.material.opacity=root.passed?fade*.62:.65+Math.abs(tremor)*3.3;
  this.path.visible=night;this.path.position.set(safeX,0,root.y-.09);
  if(root.passed){
   this.hud.hidden=this.trackTag.hidden=this.safeTag.hidden=true;
   return;
  }
  setText(this.rootWord,laneName(root.lane));
  setText(this.safeWord,laneName(root.safe));
  setText(this.safeText,'Safe: '+laneName(root.safe));
  this.hud.hidden=false;
  this.hud.dataset.blocked=String(root.lane);this.hud.dataset.escape=String(root.safe);
  const danger=arena.g.lane===root.lane;
  this.hud.dataset.urgent=String(danger&&seconds<=1.70);
  this.hud.dataset.night=String(night);
  this.nudge.hidden=!danger||night;
  this.layout(this.trackTag,arena.at(x,root.y,.07),arena.w,arena.h,15,42);
  if(night)this.layout(this.safeTag,arena.at(safeX,root.y,.44),arena.w,arena.h,-8,51);
  else this.safeTag.hidden=true;
 }
 draw(arena,c,root,t){
  if(!root||root.passed)return;
  const light=arena.lantern.light,x=LANES[root.lane],s=LANES[root.safe],n=isFireflyCue(arena.theme.night&&light.intensity>0,root);
  const z=root.y,anim=arena.reduced?0:t;
  if(!arena.reduced){
   for(let i=0;i<5;i++){
    const u=(i*.226+t*(.61+i*.045))%1,d=.40+(i%3)*.11;
    const p=arena.at(x+Math.cos(i*2.47)*u*d,z+Math.sin(i*2.47)*u*d,.06+Math.sin(u*Math.PI)*(.14+(i%4)*.04));
    if(!p.inFront)continue;
    c.save();c.globalAlpha=(1-u)*.65;roundDot(c,p.x,p.y,limit(p.k*.031,1.3,4),'#e7bb8c');c.restore();
   }
  }
  if(!n)return;
  c.save();c.globalCompositeOperation='screen';
  for(let i=0;i<12;i++){
   const a=anim*(.59+i*.019)+i*2.39996;
   // The nearest fireflies sweep out from the lit hand, then settle over
   // the selected lane. The readable label is immediate, not animation-gated.
   const gather=arena.reduced||i>4?1:smooth((root.lead-root.ahead+i*.27)/3.4);
   const flyX=light.position.x+(s-light.position.x)*gather,flyZ=light.position.z+(z-light.position.z)*gather;
   const y=light.position.y+(.95+(i%5)*.24-light.position.y)*gather+Math.sin(a*1.25)*.13;
   const q=arena.at(flyX+Math.cos(a)*(.14+(i%4)*.16),flyZ+.48*Math.sin(a*.77)+.11*i,y);
   if(!q.inFront||q.x<0||q.x>arena.w||q.y<0||q.y>arena.h)continue;
   const r=limit(q.k*.05,1.45,4.1);c.globalAlpha=.52+.45*Math.sin(a*1.71)**2;
   const gl=c.createRadialGradient(q.x,q.y,0,q.x,q.y,r*3.65);
   gl.addColorStop(0,'#fffadbab');gl.addColorStop(1,'#ccfd9b00');
   roundDot(c,q.x,q.y,r*3.65,gl);roundDot(c,q.x,q.y,r,i%3===0?'#fbfff5':'#ffe9a1');
  }
  c.restore();
 }
}

