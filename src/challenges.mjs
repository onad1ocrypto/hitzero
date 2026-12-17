// Deterministic side challenges for the runner. No effects, DOM, score, or input dependencies.
export const ROOT_LEAD_SECONDS=4.15;
export const ROOT_SAFE_WINDOW=9.40;
export const ROOT_RADIUS=.79;
export const ROOT_MESH_HEIGHT=1.14;
export const ROOT_CONTACT_BACK=.52;
export const ROOT_REACH_FULL_SECONDS=1.18;
const clip01=x=>Math.max(0,Math.min(1,x));
export function rootSecondsLeft(root){
 return Math.max(0,ROOT_LEAD_SECONDS*(root.ahead/root.lead));
}
export function rootRise(root){
 // A clearly raised ridge exists from the first warning frame, and finishes
 // unfolding by roughly three seconds before crossing, even at top pace.
 const age=ROOT_LEAD_SECONDS-rootSecondsLeft(root),t=clip01(age/ROOT_REACH_FULL_SECONDS);
 return .43+.57*t*t*(3-2*t);
}
export function rootContact(root,playerX,desiredLane,rootX,invulnerable=false){
 if(root.passed||root.ahead>-ROOT_CONTACT_BACK||invulnerable)return false;
 const clearance=Math.abs(playerX-rootX);
 if(clearance>=ROOT_RADIUS)return false;
 // Give a committed, visibly started sidestep a little clearance along the
 // narrow branch tips. Merely having a held key before motion is not enough.
 return desiredLane===root.lane||clearance<.26;
}
const lanes=Object.freeze([0,1,2]);

// Ten and five are exact multiples of each next denomination. Replacing any
// 10-value or 5-value portion with smaller coins cannot lower the hit count.
export function perfectMinimum(value){
 const whole=Math.abs(value);
 if(!Number.isSafeInteger(whole)||whole===0)return 0;
 const remainder=whole%10;
 return Math.floor(whole/10)+Math.floor(remainder/5)+remainder%5;
}
export const approachDistance=(start,z,boss=false)=>(start-z)/(boss?.92:1);
export function protectedAt(root,travel){
 return !!root&&!root.passed&&Math.abs(travel-root.ahead)<ROOT_SAFE_WINDOW;
}
export function chooseRootLanes(preferred,blocked){
 const ordered=lanes.slice().sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred)||a-b);
 for(const lane of ordered){
  if(blocked.has(lane))continue;
  const safe=ordered.find(i=>Math.abs(i-lane)===1&&!blocked.has(i));
  if(safe!==undefined)return {lane,safe};
 }
 return null;
}

