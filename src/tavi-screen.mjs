import {STORY_CUES,INTRO_SECONDS,currentStoryCue} from './tavi-story.mjs';
const by=id=>document.getElementById(id);
const at=(seconds)=>{
 const m=Math.round(Math.max(0,seconds)*1000),n=x=>String(x).padStart(2,'0');
 return n(Math.floor(m/3600000))+':'+n(Math.floor(m/60000)%60)+':'+n(Math.floor(m/1000)%60)+'.'+String(m%1000).padStart(3,'0');
};
export function makeStoryScreen({canOpen,onOpen,onStart,seen,remember}){
 const sheet=by('tavi-intro'),player=by('tavi-video'),heading=by('tavi-heading'),start=by('tavi-start');
 const state=by('tavi-status'),title=by('tavi-cue'),caption=by('tavi-caption-text'),details=by('tavi-transcript');
 let prior=null,opened=false,timeout=0,trackUrl=null;
 const tell=message=>{state.textContent=message;state.hidden=!message;};
 const stopTimer=()=>{if(timeout){clearTimeout(timeout);timeout=0;}};
 function update(){
  const cue=currentStoryCue(Number.isFinite(player.currentTime)?player.currentTime:0);
  if(title.textContent!==cue.title)title.textContent=cue.title;
  if(caption.textContent!==cue.caption)caption.textContent=cue.caption;
  start.textContent=player.ended?'Start running':'Skip & start';
 }
 function fallback(){
  stopTimer();
  if(opened){
   tell('This video could not play. Read the tutorial below, or skip straight to the game.');
   details.open=true;
  }
 }
 function seekStart(){try{if(player.currentTime>0)player.currentTime=0;}catch{}}
 function watch(){
  stopTimer();tell('');seekStart();update();
  try{
   const attempt=player.play();
   if(attempt?.catch)attempt.catch(()=>{
    if(opened)tell('Press Play to watch, or skip straight to the game.');
   });
   timeout=setTimeout(()=>{
    if(opened&&player.readyState<2)tell('The video is still loading. You can read the tutorial or start the game.');
   },3800);
  }catch{fallback();}
 }
 function open(){
  if(opened||!canOpen())return;
  prior=document.activeElement;onOpen();opened=true;
  sheet.hidden=false;document.body.classList.add('story-open');by('cover').inert=true;by('tools').inert=true;
  player.pause();seekStart();player.muted=true;
  if(!trackUrl){
   const captions='WEBVTT\n\n'+STORY_CUES.map((c,i)=>at(c.at)+' --> '+at(STORY_CUES[i+1]?.at??INTRO_SECONDS)+'\n'+c.caption).join('\n\n');
   try{trackUrl=URL.createObjectURL(new Blob([captions],{type:'text/vtt'}));by('tavi-track').src=trackUrl;}catch{}
  }
  update();heading.focus({preventScroll:true});
  if(player.error){fallback();return;}
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)tell('Press Play to watch, or skip straight to the game.');
  else watch();
 }
 function close(play=false){
  if(!opened)return;
  opened=false;stopTimer();player.pause();sheet.hidden=true;
  document.body.classList.remove('story-open');by('cover').inert=false;by('tools').inert=false;
  if(play){remember();onStart();}
  else (prior?.isConnected&&prior.getClientRects().length?prior:by('start')).focus({preventScroll:true});
 }
 function onKey(e){
  if(!opened)return false;
  if(e.code==='Escape'){e.preventDefault();close();}
  if(e.code==='Tab'){
   const all=[...sheet.querySelectorAll('video, button, summary')];
   const first=all[0],last=all.at(-1);
   if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  }
  return true;
 }
 by('story-replay').onclick=open;
 by('tavi-restart').onclick=watch;
 by('tavi-back').onclick=()=>close();
 start.onclick=()=>close(true);
 for(const name of ['timeupdate','loadedmetadata','seeked','ended'])player.addEventListener(name,update);
 player.addEventListener('playing',()=>{stopTimer();tell('');});
 player.addEventListener('error',fallback);
 player.querySelector('source')?.addEventListener('error',fallback);
 return {start(){if(seen())onStart();else open();},onKey};
}

