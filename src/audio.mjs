// Original synthesized bleeps and a syncopated, non-vocal marimba loop.
let ctx,bus,on=true,seq=0,beat=0;
function boot(){
 if(!on)return;
 try{if(!ctx){ctx=new(window.AudioContext||window.webkitAudioContext)();bus=ctx.createGain();bus.gain.value=.48;bus.connect(ctx.destination)}
 if(ctx.state==='suspended')ctx.resume().catch(()=>{})}catch{}
}
function tone(f,end,len,vol=.11,wave='sine',delay=0){
 if(!ctx||!on||ctx.state!=='running')return;
 const at=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain();
 o.type=wave;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+len*.81);
 g.gain.setValueAtTime(.00001,at);g.gain.exponentialRampToValueAtTime(vol,at+.009);
 g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g).connect(bus);o.start(at);o.stop(at+len+.03)
}
export const sound={
 start:boot,
 toggle(v){on=v;if(on)boot();if(bus)bus.gain.value=on?.48:0},
 play(event,n=0){
  if(!on)return;switch(event){
  case 'tap':tone(566,926,.124,.125,'sine');break;
  case 'fire':tone(670+n*32,231,.13,.09,'triangle');tone(910,573,.06,.058);break;
  case 'hit':tone(333,666,.136,.12);tone(652,862,.14,.085,'sine',.05);break;
  case 'zero':
   if(n==='red'){tone(370,990,.15,.120,'triangle');tone(138,54,.22,.15,'sine',.095);tone(830,1046,.19,.095,'triangle',.142);}
   else if(n==='blue'){tone(540,206,.26,.122,'sine');tone(315,784,.17,.116,'sine',.09);tone(1046,820,.16,.086,'triangle',.165);}
   else [523,659,784,1046,1318].forEach((f,i)=>tone(f,f*1.05,.216,.140,'triangle',.048*i));
   break;
  case 'reject':tone(234,105,.13,.105,'triangle');tone(175,98,.173,.098,'triangle',.105);break;
  case 'hurt':tone(380,70,.4,.195,'triangle');tone(180,61,.3,.13,'sine',.032);break;
  case 'intro':[393,523,659,784].forEach((f,i)=>tone(f,f,.191,.114,'sine',.075*i));break;
  case 'win':[392,523,659,784,988,1047,1318].forEach((f,i)=>tone(f,f*1.01,.46,.146,'triangle',.104*i));break;
  case 'lost':[392,370,293,196].forEach((f,i)=>tone(f,f*.86,.49,.119,'triangle',i*.125));break;
  }},
 music(dt){if(!on||!ctx)return;beat-=dt;if(beat>0)return;beat=.183;
  const i=seq++%64,r=[130.81,110,146.83,98][Math.floor(i/16)],arp=[0,7,12,16,19,12,7,14];
  if(i%4===0||i%8===7)tone(r,r,.27,.059,'triangle');if(i%8===2||i%8===5||i%8===7){
   let k=arp[(Math.floor(i/3)+Math.floor(i/16))%8];if((r===110||r>140)&&k===16)k--;
   let f=r*2*Math.pow(2,k/12);tone(f,f,.21,.045);tone(f*2,f*2,.136,.012,'triangle')}
 }
}
