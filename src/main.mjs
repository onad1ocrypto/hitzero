import {Runner,LANES,laneName} from './runner.mjs';
import {rounds} from './rules.mjs';
import {Arena} from './arena.mjs';
import {sound} from './audio.mjs';
import {defeatKind} from './showtime.mjs';
import {makeStoryScreen} from './tavi-screen.mjs';
const $=id=>document.getElementById(id),all=q=>Array.from(document.querySelectorAll(q));
const text=Object.freeze({
 play:"Start running",
 how:"How to play",
 best:"Best",
 score:"Score",
 wave:"Round",
 pause:"Pause",
 resume:"Resume run",
 menu:"Main menu",
 lost:"You ran out of lives!",
 won:"Tavi made it home!",
 arrival:"The cottage lights are on. Tavi is safe at home after crossing all 10 forest rounds.",
 again:"Run again",
 retry:"Retry round",
 clear:"Round clear!",
 last:"Exactly zero!",
 mute:"Mute",
 muted:"Unmute",
 distance:"Distance",
 camShoulder:"Shoulder",
 camArena:"Wide",
 camLabel:"Camera: ",
 camHelp:"Press C or the camera button for a wider view.",
 intro:"You run forward automatically. Switch lanes to dodge monsters, then bring each monster’s number to exactly zero.",
 minus:"Red: subtract",
 plus:"Blue: add",
 pick:"Choose ±1, ±5, or ±10. Red targets subtract and blue targets add. Shots that pass zero bounce off.",
 recycle:"A dodged monster comes back with its remaining number.",
 hazards:"Tricky Roots grow in one marked lane. Switch lanes before they reach you. At night, a Firefly Trail marks a safe lane.",
 perfectHelp:"Perfect Count medals are optional. Use the fewest hits to reach zero without overshooting. For +16, hit with 10, 5, and 1. Misses don’t count.",
 perfectLabel:"Perfect Count medals",
 rootHurt:"Watch for the marked roots!", 
 pc:"A/D or left/right arrows: change lanes. Click or hold the mouse to shoot a target, or hold Space to auto-aim. Pick a number with 1, 2, or 3. P: pause.",
 mobile:"Swipe or press the left/right buttons to change lanes. Tap a monster to shoot, or hold Fire to auto-aim.",
 hintDesk:"A/D or ←/→: change lanes  •  Click: shoot  •  Space: auto-aim",
 hintTouch:"Swipe to change lanes  •  Tap a monster to fire",
 initial:"Aim at Grumpy Pip. 5 − 5 = 0!",
 initialTouch:"Tap Grumpy Pip. 5 − 5 = 0!",
 blue:"Pick ±1 for Dazed Jelly. Add up to zero!",
 reject:"Too big! Try ±",
 oops:"Change lanes to avoid bumping into monsters!",
 dodge:"Dodged! This monster will come back.",
 bonk:"YIKES!",
 total:"Monsters cleared",
 combo:"Best combo",
 home:"Back",
 lostText:"Retry with three lives. Your score and distance reset to the start of this round.",
 boss:"The Jelly King is coming!",
 life:"Lives",
 metricLane:"Lane",
});
const save=(k,v)=>{try{localStorage.setItem('tn.prun.'+k,v)}catch{}};
const read=k=>{try{return localStorage.getItem('tn.prun.'+k)}catch{return null}};
let best=Number(read('best'))||0,audio=read('audio')!=='0',arena,modal='',storySeen=read('taviStory')==='1';
let touch=navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches||innerWidth<550;
let cursor=null,cursorScreen=null,lockedId=0,pressed=false,quick=false,autoPulse=false,shootHeld=null,holdId=null,gesture=null;
let hintTimer=0,hintKey='',hintNumber='',last=0,raf=0,currentMid=0,lastDistance=-1,lastLane=-1,repeatAt=0,medalTimer=0;
const keyboard=new Set(),laneHolds=new Map();
const game=new Runner(events);
const tr=k=>text[k]??k;
const fmt=n=>String(n).replace('-','−');
const isPlaying=()=>!modal&&game.mode==='play';
const canSteer=()=>!modal&&(game.mode==='play'||game.mode==='clear');
const inGame=()=>game.mode!=='menu';
const story=makeStoryScreen({
 canOpen:()=>!inGame(),
 seen:()=>storySeen,
 remember:()=>{storySeen=true;save('taviStory','1');},
 onOpen:()=>{if(modal)closeModal();resetInput();},
 onStart:()=>begin()
});
function syncAudio(){
 sound.toggle(audio&&!!arena);
 $('sound').ariaLabel=tr(audio?'mute':'muted');$('muteGlyph').setAttribute('href',audio?'#sound-on':'#sound-off');
}
function initUI(){
 $('best').textContent=best;
 syncAudio();syncCam();stats();updateRoute(true);paintHint();
}
function syncCam(){
 const key=arena?.tactical?'camArena':'camShoulder';$('camera').setAttribute('aria-pressed',String(!!arena?.tactical));
 $('camera').ariaLabel=tr('camLabel')+tr(key);$('camText').textContent=tr(key);
}
function changeCamera(){if(!arena||modal)return;arena.toggleCamera();syncCam();sound.play('tap');}
function paintHint(){
 const key=hintTimer>0?hintKey:touch?'hintTouch':'hintDesk';
 const msg=tr(key)+(hintTimer>0?hintNumber:'');$('hint').classList.toggle('hot',hintTimer>0);
 if($('hint').textContent!==msg)$('hint').textContent=msg;
}
function hint(key,duration=2.8,num=''){hintKey=key;hintTimer=duration;hintNumber=num;paintHint();}
function celebrate(key,seconds=1.2){currentMid=seconds;$('mid').textContent=tr(key);$('mid').classList.remove('hide');}
function stats(){
 $('score').textContent=game.score;$('wave').textContent=(game.wave+1)+'/'+rounds.length;
 $('medal-count').textContent=game.medals;$('medal-countbox').ariaLabel=tr('perfectLabel')+': '+game.medals;
 $('hearts').ariaLabel=tr('life')+': '+game.hearts;all('#hearts svg').forEach((el,i)=>el.classList.toggle('empty',i>=game.hearts));
 const progress=$('progress');progress.replaceChildren();
 for(let i=0;i<game.sum;i++){const a=document.createElement('i');if(i<game.kills)a.className='filled';progress.append(a);}
 for(const el of all('[data-n]')){let s=Number(el.dataset.n)===game.choice;el.classList.toggle('chosen',s);el.setAttribute('aria-pressed',String(s));}
 if(game.score>best){best=game.score;save('best',best);$('best').textContent=best;}
}
function updateRoute(force=false){
 const d=Math.floor(game.distance),l=game.lane;
 if(d!==lastDistance||force){$('distance').textContent=d+' m';lastDistance=d;}
 if(l!==lastLane||force){
  $('lane-counter').setAttribute('aria-label',tr('metricLane')+': '+laneName(l));
  all('#lane-counter i').forEach((x,j)=>x.classList.toggle('on',l===j));lastLane=l;
  $('run-left').classList.toggle('lane-limit',l===0);$('run-right').classList.toggle('lane-limit',l===2);
 }
}
function events(k,o){
 const a=arena;
 if(k==='lane'){sound.play('tap');updateRoute();return;}
 if(k==='fire'){quick=false;autoPulse=false;a.stampBolt(game.shots[game.shots.length-1]);sound.play(k,o.val);return;}
 if(k==='hit'||k==='zero'||k==='reject'){
  const zero=k==='zero',bad=k==='reject';
  if(zero)a.markDefeat(o);else a.burst(o.x,o.y,bad?4:7,bad?'#ff9b8a':'#8cffe3');
  if(bad){hint('reject',2.8,o.step);a.emit(o.x,o.y,'±'+o.step+' !','#ffe383',1.73,.53);}
  else{
   const text=fmt(o.old)+(o.old>0?' − ':' + ')+o.val+' = '+fmt(o.n);
   a.emit(o.x,o.y,text,zero?'#aaffdc':'#fff3d5',zero?2.35:1.70,zero?.95:.59);
   if(zero){
    a.shake=.17;
    if(game.wave===0&&o.old>0)hint('blue',6.2);
   }
  }
  sound.play(k,zero?defeatKind(o):0);
 }else if(k==='dodge'){
  if(hintTimer<.8)hint('dodge',2.63);
  a.burst(game.player.x,game.player.y,5,'#ebefd0',false);
 }else if(k==='perfect'){
  $('medal-note').textContent=fmt(o.original)+' in '+o.hits+(o.hits===1?' hit':' hits');
  $('medal-toast').hidden=false;medalTimer=1.85;
 }else if(k==='root-hit'){
  a.burst(LANES[o.lane],o.y,13,'#d1ac69',true);
 }else if(k==='root-pass'){
  a.burst(LANES[o.lane],o.y,5,'#ddc791');
 }else if(k==='hurt'){
  a.shake=.91;a.flash=.55;hint(o.cause==='root'?'rootHurt':'oops',2.25);
  a.emit(o.x,o.y,o.cause==='root'?'ROOT!':tr('bonk'),'#ffae99',2.35,.69);sound.play(k);
 }else if(k==='round'){
  a.clear();a.drawStage();$('mid').classList.add('hide');currentMid=0;medalTimer=0;$('medal-toast').hidden=true;resetInput();updateRoute(true);
  if(o.idx===0)hint(touch?'initialTouch':'initial',5.5);
  else{hintTimer=0;paintHint();if(o.idx===9)celebrate('boss',1.28);}
  sound.play('intro');
 }else if(k==='clear'){
  celebrate(o.last?'last':'clear',1.48);hintTimer=0;paintHint();resetInput();
 }else if(k==='lost'||k==='win'){sound.play(k);openModal(k);}
 stats();
}
function fillModal(){
 const help=modal==='how'||modal==='pause',won=modal==='win';
 $('heading').textContent=tr(won?'won':modal);
 $('goText').textContent=tr(help?modal==='how'?'play':'resume':won?'again':'retry');
 $('leave').textContent=tr(modal==='how'?'home':'menu');
 if(help){
  $('explain').innerHTML='<p>'+tr('intro')+'</p><div class="sample"><div>'+tr('minus')+'<b>5 − 5 = 0</b></div><div>'+tr('plus')+'<b>−5 + 5 = 0</b></div></div><p>'+tr('pick')+' '+tr('recycle')+'</p><div class="challenge-notes"><p>'+tr('hazards')+'</p><p>'+tr('perfectHelp')+'</p></div><p class="note">'+tr(touch?'mobile':'pc')+' '+tr('camHelp')+'</p>';
 }else{
  const home=won?'<div class="home-payoff"><svg viewBox="0 0 124 60" aria-hidden="true"><defs><radialGradient id="porch"><stop stop-color="#ffc36e" stop-opacity=".65"/><stop offset="1" stop-color="#e19155" stop-opacity="0"/></radialGradient></defs><ellipse cx="62" cy="44" rx="48" ry="21" fill="url(#porch)"/><path fill="#d8e9f7" d="M0 52l19-7 15 3 15-6 25 6 20-6 30 9v9H0z"/><path fill="#367261" d="m21 15-6 11h3L10 40h19l-5-14h3z m80 7-5 10h2l-7 12h19l-7-12h3z"/><path fill="#f7fcff" d="m21 15-6 11 5-1 2-2 5 3z m80 7-5 10 5-2 5 2z"/><path fill="#845932" stroke="#e0a974" stroke-width="1.4" d="M38 48V29l24-19 24 19v19z"/><path fill="#553529" stroke="#dbaa71" stroke-width="1.5" d="M33 30 62 7l30 23-5 4-25-20-24 20zm37-18V5h8v14z"/><path fill="#ffcd7d" d="M46 32h9v8h-9zm23 0h9v8h-9z"/><path stroke="#8a5d34" stroke-width="1" d="M50 32v8m-4-4h9m18-4v8m-4-4h9"/><path fill="#4d3128" d="M58 47V33q4-5 8 0v14z"/><path fill="#f6d294" d="m65 40-1 1v2l1-1z"/><path fill="none" stroke="#f6f4ed" stroke-width="3" stroke-linecap="round" d="m33 30 29-23 30 23M70 5h8"/><circle cx="62" cy="36" r="2.5" fill="#4c805b" stroke="#b3ce82" stroke-width=".8"/><circle cx="62" cy="34" r=".9" fill="#e65e64"/><path fill="#dc5670" d="M25 47h6v5h-6z"/><path fill="#f2ce81" d="M27 46h2v7h-2z"/><circle cx="47" cy="23" r="1.05" fill="#ffb675"/><circle cx="75" cy="22" r="1.05" fill="#ffb675"/><circle cx="57" cy="16" r="1.05" fill="#ffb675"/></svg><p>'+tr('arrival')+'</p></div>':'';
  $('explain').innerHTML=home+'<p>'+tr('score')+'</p><div class="big">'+game.score+'</div><p>'+tr('wave')+' '+(game.wave+1)+'/'+rounds.length+' &nbsp; • &nbsp; '+tr('total')+': '+game.total+'</p><p>'+tr('distance')+': '+Math.floor(game.distance)+' m &nbsp; • &nbsp; '+tr('combo')+': ×'+game.maxCombo+' &nbsp; • &nbsp; '+tr('best')+': '+best+'</p><p>'+tr('perfectLabel')+': '+game.medals+'</p>'+(won?'':'<p class="note">'+tr('lostText')+'</p>');
 }
}
function resetInput(){
 keyboard.clear();laneHolds.clear();cursor=null;cursorScreen=null;lockedId=0;pressed=false;quick=false;autoPulse=false;shootHeld=null;holdId=null;gesture=null;repeatAt=0;
 for(const k of ['left','right','shoot'])$('run-'+k).classList.remove('held');
}
function openModal(m){
 modal=m;resetInput();document.body.classList.add('modal');
 $('cover').inert=true;$('game').inert=true;$('shade').hidden=false;fillModal();$('resume').focus({preventScroll:true});
}
function closeModal(){
 modal='';document.body.classList.remove('modal');$('cover').inert=false;$('game').inert=false;$('shade').hidden=true;
 document.activeElement?.blur();last=performance.now();
}
function begin(retry=false){
 closeModal();document.body.classList.remove('home');resetInput();sound.toggle(audio);sound.start();
 if(!arena)arena=new Arena(game);else arena.resize();
 syncCam();retry?game.retry():game.begin();last=performance.now();if(!raf)raf=requestAnimationFrame(frame);
}
function menu(){
 resetInput();closeModal();game.mode='menu';document.body.classList.add('home');
 arena?.turnOffLantern();cancelAnimationFrame(raf);raf=0;$('start').focus({preventScroll:true});
}
function pause(){if(!modal&&canSteer())openModal('pause');else if(modal==='pause')closeModal();}
function go(){if(modal==='pause')closeModal();else if(modal==='how')story.start();else begin(modal==='lost');}
function select(i){
 if(!isPlaying()||game.choice===i)return;
 game.choice=i;sound.play('tap');hintTimer=0;paintHint();stats();
}
function dir(){let first=0;for(const [,hold] of laneHolds)first=hold;return first;}
function pushLane(d){if(canSteer()&&d){game.stepLane(d);repeatAt=game.clock+.38;}}
function frame(now){
 raf=0;if(!inGame())return;
 let delta=Math.max(0,Math.min(.09,(now-last)/1000));last=now;
 if(!modal){
  const direction=dir();
  if(direction&&game.clock>=repeatAt){game.stepLane(direction);repeatAt=game.clock+.235;}
  const target=game.enemies.find(e=>e.id===lockedId&&!e.dead&&!e.passed);
  const auto=keyboard.has('Space')||autoPulse||shootHeld!==null;
  const controls={cursor:target||(cursorScreen?arena.world(...cursorScreen):cursor),hold:pressed||quick,auto};
  let d=delta;while(d>0&&!modal){const sub=Math.min(d,1/75);game.tick(sub,controls);d-=sub;}
  if(currentMid>0){currentMid-=delta;if(currentMid<=0)$('mid').classList.add('hide');}
  if(hintTimer>0){hintTimer-=delta;if(hintTimer<=0)paintHint();}
  if(medalTimer>0){medalTimer-=delta;if(medalTimer<=0)$('medal-toast').hidden=true;}
  sound.music(delta);arena.draw(delta);updateRoute();
 }
 raf=requestAnimationFrame(frame);
}
function setTouch(){
 if(!touch){touch=true;document.body.classList.add('touch');if(inGame())arena?.resize();paintHint();}
}
function point(x,y,id=0){
 const a=arena.fromPointer(x,y,id);cursor=a.pos;cursorScreen=[x,y];lockedId=a.locked;
}
window.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch')setTouch();
 if(!isPlaying()||e.button!==0)return;
 const button=e.target.closest('button'),tag=e.target.closest('[data-target]');
 if(button&&!tag||e.target.closest('#shade'))return;
 if(e.pointerType==='touch'||(touch&&!tag)){
  if(gesture===null){gesture={id:e.pointerId,x:e.clientX,y:e.clientY,tag:Number(tag?.dataset.target??0),swiped:false};e.preventDefault();}
  return;
 }
 if(holdId!==null)return;
 point(e.clientX,e.clientY,Number(tag?.dataset.target??0));pressed=true;quick=true;holdId=e.pointerId;e.preventDefault();
});
window.addEventListener('pointermove',e=>{
 if(!canSteer())return;
 if(e.pointerId===gesture?.id){
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  if(!gesture.swiped&&Math.abs(dx)>25&&Math.abs(dx)>Math.abs(dy)*.76){gesture.swiped=true;pushLane(Math.sign(dx));}
  e.preventDefault();return;
 }
 if(!isPlaying()||e.target.closest('#runner-controls,#ammo'))return;
 if(e.pointerId===holdId||e.pointerType==='mouse'&&holdId===null)point(e.clientX,e.clientY,Number(e.target.closest('[data-target]')?.dataset.target??0));
});
function lift(e){
 if(e.pointerId===gesture?.id){
  if(!gesture.swiped&&e.type!=='pointercancel'&&isPlaying()){
   point(e.clientX,e.clientY,gesture.tag);quick=true;
  }
  gesture=null;
 }
 if(e.pointerId===holdId){holdId=null;pressed=false;if(e.type==='pointercancel')quick=false;}
 if(e.pointerId===shootHeld){shootHeld=null;$('run-shoot').classList.remove('held');}
 if(laneHolds.has(e.pointerId)){const k=laneHolds.get(e.pointerId);laneHolds.delete(e.pointerId);$('run-'+(k>0?'right':'left')).classList.remove('held');}
}
window.addEventListener('pointerup',lift);window.addEventListener('pointercancel',lift);
for(const [label,d] of [['left',-1],['right',1]]){
 const n=$('run-'+label);
 n.addEventListener('pointerdown',e=>{
  if(!canSteer())return;
  e.preventDefault();n.setPointerCapture(e.pointerId);laneHolds.set(e.pointerId,d);n.classList.add('held');pushLane(d);
 });
 n.addEventListener('lostpointercapture',lift);
 n.addEventListener('click',e=>{if(e.detail===0)pushLane(d);});
}
$('run-shoot').addEventListener('pointerdown',e=>{
 if(!isPlaying()||shootHeld!==null)return;
 e.preventDefault();$('run-shoot').setPointerCapture(e.pointerId);
 shootHeld=e.pointerId;autoPulse=true;$('run-shoot').classList.add('held');
});
$('run-shoot').addEventListener('lostpointercapture',lift);
$('run-shoot').addEventListener('click',e=>{if(e.detail===0&&isPlaying())autoPulse=true;});
$('targets').addEventListener('click',e=>{
 const tag=e.target.closest('[data-target]');
 if(tag&&e.detail===0&&isPlaying()){lockedId=Number(tag.dataset.target);cursor=null;cursorScreen=null;quick=true;}
});
const directionKeys={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1};
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey)return;
 if(story.onKey(e))return;
 if(e.code==='KeyP'||e.code==='Escape'){if(!e.repeat){if(modal==='how')menu();else pause();}return;}
 if(e.code==='Enter'&&e.target?.tagName!=='BUTTON'){if(e.repeat)return;if(modal)go();else if(!inGame())story.start();return;}
 if(canSteer()&&directionKeys[e.code]){
  e.preventDefault();if(!keyboard.has(e.code)){keyboard.add(e.code);laneHolds.set(e.code,directionKeys[e.code]);pushLane(directionKeys[e.code]);}return;
 }
 if(!isPlaying())return;
 if(e.code==='KeyC'&&!e.repeat){e.preventDefault();changeCamera();return;}
 if(e.code==='Space'){e.preventDefault();if(!keyboard.has('Space'))autoPulse=true;keyboard.add(e.code);return;}
 if(/^(Digit|Numpad)[123]$/.test(e.code)){e.preventDefault();select(Number(e.code.at(-1))-1);}
});
window.addEventListener('keyup',e=>{keyboard.delete(e.code);laneHolds.delete(e.code);});
window.addEventListener('blur',()=>{resetInput();if(inGame()&&!modal)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&inGame()&&!modal)pause()});
window.addEventListener('resize',()=>{if(innerWidth<550)setTouch();resetInput();if(arena&&inGame()){arena.resize();arena.draw(0);}});
window.addEventListener('contextmenu',e=>{if(inGame())e.preventDefault();});
for(const b of all('[data-n]'))b.onclick=()=>{select(Number(b.dataset.n));b.blur();};
$('start').onclick=story.start;$('how').onclick=()=>openModal('how');$('pause').onclick=pause;
$('resume').onclick=go;$('leave').onclick=menu;$('camera').onclick=()=>{changeCamera();$('camera').blur();};
$('sound').onclick=()=>{audio=!audio;save('audio',audio?'1':'0');syncAudio();if(audio){sound.toggle(true);sound.start();sound.play('tap');}};
document.body.classList.toggle('touch',touch);initUI();

