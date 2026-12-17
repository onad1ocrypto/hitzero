export const CREATURES = Object.freeze({
 red:'Grumpy Pip',
 blue:'Dazed Jelly',
 boss:'Jelly King'
});
export function monsterName(e){
 return CREATURES[e.boss?'boss':e.n>0?'red':'blue'];
}
