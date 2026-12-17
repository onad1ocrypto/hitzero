export const INTRO_SECONDS=26;
export const STORY_CUES=Object.freeze([
 {at:0,tag:'A short story',title:'Tavi’s way home',caption:'Home is on the other side of the old forest. Tavi will need your help to get there.'},
 {at:5,tag:'01 / Move',title:'Switch lanes',caption:'Tavi runs forward on her own. Use A/D or the arrow keys. On touch, swipe or tap the arrows.'},
 {at:9.7,tag:'02 / Aim',title:'Hit exactly zero',caption:'Choose ±1, ±5, or ±10. Click or tap a monster to cast. Red subtracts; blue adds.'},
 {at:13.3,tag:'02 / Aim',title:'Hit exactly zero',caption:'For +16, subtract 10, then 5, then 1. Stop at zero to clear the path.'},
 {at:17.1,tag:'03 / Night',title:'Follow the fireflies',caption:'Switch lanes when roots rise. At night, Tavi’s lantern draws fireflies to a safe lane.'},
 {at:22.35,tag:'Your turn',title:'Bring Tavi home',caption:'Clear all 10 rounds to reach the cottage.'}
].map(Object.freeze));
export function currentStoryCue(sec){
 let result=STORY_CUES[0];
 for(const cue of STORY_CUES){if(sec<cue.at)break;result=cue;}
 return result;
}

