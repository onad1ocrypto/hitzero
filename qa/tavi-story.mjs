import fs from 'node:fs';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {makeStoryScreen} from '../src/tavi-screen.mjs';
import {STORY_CUES,INTRO_SECONDS,currentStoryCue} from '../src/tavi-story.mjs';
let checks=0;
const eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++};
const yes=(a,m)=>{assert(a,m);checks++};
const nodes={};
let reduced=false;
globalThis.matchMedia=()=>({matches:reduced});
const mock=id=>nodes[id]??(nodes[id]={
 id,hidden:false,inert:false,open:false,textContent:'',isConnected:true,
 listeners:{},focused:false,
 addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);},
 emit(k){for(const fn of this.listeners[k]??[])fn();},
 focus(){this.focused=true;document.activeElement=this;},
 getClientRects(){return this.hidden?[]:[{}];},
});
globalThis.document={getElementById:mock,body:{classList:{add(){},remove(){}}},activeElement:mock('start')};
document.getElementById('tavi-intro').querySelectorAll=()=>[mock('tavi-video'),mock('tavi-start'),mock('tavi-restart'),mock('tavi-back'),mock('summary')];
const video=mock('tavi-video');
Object.assign(video,{
 currentTime:0,ended:false,muted:false,readyState:4,plays:0,pauses:0,error:null,
 play(){this.plays++;this.ended=false;return Promise.resolve();},
 pause(){this.pauses++;},
 querySelector(){return mock('source');}
});
let started=0,bookmark=false,opens=0;
const menu=makeStoryScreen({canOpen:()=>true,onOpen:()=>opens++,onStart:()=>started++,seen:()=>bookmark,remember:()=>{bookmark=true;}});
menu.start();
eq(started,0,'The actual arena has not started while video is open.');
eq(opens,1);eq(video.plays,1);eq(mock('cover').inert,true);eq(video.muted,true);
eq(mock('tavi-intro').hidden,false);yes(mock('tavi-track').src.startsWith('blob:'));
video.currentTime=12.1;video.emit('timeupdate');eq(mock('tavi-cue').textContent,'Hit exactly zero');
video.currentTime=19;video.emit('timeupdate');eq(mock('tavi-cue').textContent,'Follow the fireflies');
video.ended=true;video.emit('ended');eq(mock('tavi-start').textContent,'Start running');
mock('tavi-start').onclick();eq(started,1);eq(bookmark,true);eq(mock('cover').inert,false);eq(mock('tavi-intro').hidden,true);
menu.start();eq(started,2);eq(opens,1);
mock('story-replay').onclick();eq(opens,2);eq(video.currentTime,0);eq(started,2);
mock('tavi-restart').onclick();eq(video.plays,3);
let escaped=0;
yes(menu.onKey({code:'Escape',preventDefault(){escaped++;}}));eq(escaped,1);eq(mock('tavi-intro').hidden,true);eq(started,2);
reduced=true;mock('story-replay').onclick();eq(video.plays,3,'Respect reduced motion by not autoplaying.');
yes(mock('tavi-status').textContent.includes('Press Play'));
mock('source').emit('error');eq(mock('tavi-transcript').open,true);
yes(mock('tavi-status').textContent.includes('could not play'));
mock('tavi-start').onclick();eq(started,3,'Even unavailable playback cannot stop the game.');
eq(currentStoryCue(0).title,'Tavi’s way home');eq(currentStoryCue(9.7).title,'Hit exactly zero');eq(currentStoryCue(26).title,'Bring Tavi home');
eq(STORY_CUES.length,6);eq(INTRO_SECONDS,26);
const built=fs.readFileSync('dist/index.html','utf8'),mp4=fs.readFileSync('src/tavi-intro.mp4');
yes(!/__TAVI_VIDEO__|__TAVI_POSTER__/.test(built));
const found=built.match(/<source src="data:video\/mp4;base64,([a-zA-Z0-9+/=]+)" type="video\/mp4">/);
yes(found&&Buffer.from(found[1],'base64').equals(mp4),'Offline HTML embeds the actual video byte-for-byte.');
yes(mp4.length<4*1024*1024&&Buffer.byteLength(built)<5*1024*1024,'Both delivery files stay under 5 MiB.');
for(const t of ['Story &amp; tutorial','Tavi made it home!','Tavi is safe at home','Skip &amp; start','Read the story and controls'])yes(built.includes(t));
const probe=spawnSync('ffprobe',['-v','error','-show_entries','format=duration:stream=codec_name,width,height,nb_frames','-of','json','src/tavi-intro.mp4'],{encoding:'utf8'});
eq(probe.status,0);
const v=JSON.parse(probe.stdout);
eq(Number(v.format.duration),26);
eq(v.streams.map(s=>s.codec_name),['h264','aac']);eq(Number(v.streams[0].nb_frames),624);
console.log('PASS:',checks,'story state, playback fallback, English semantics and offline video checks.');

