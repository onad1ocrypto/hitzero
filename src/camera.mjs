import * as T from 'three';
import {clamp} from './rules.mjs';
const DEG=Math.PI/180;
const cameraP=new T.Vector3(),v=new T.Vector3(),wpos=new T.Vector3(),u=new T.Vector2(),screen=new T.Vector3(),ray=new T.Raycaster();
const hit=new T.Plane(new T.Vector3(0,1,0),-1.10);
export function relativeInput(x,z,yaw){
 const co=Math.cos(yaw),si=Math.sin(yaw);
 return {x:x*co+z*si,y:z*co-x*si};
}
export class FollowRig{
 constructor(camera){this.camera=camera;this.center=new T.Vector2();this.yaw=.12;this.targetYaw=.12;this.tactical=0;this.plan=0;this.width=1;this.height=1;this.cap=0;this.aimHeight=1.10}
 setSize(w,h){this.width=w;this.height=h;this.camera.aspect=Math.max(.22,w/Math.max(h,1));this.camera.updateProjectionMatrix();}
 turn(dx){this.targetYaw=clamp(this.targetYaw+dx,-.70,.70);}
 mode(v){this.plan=v?1:0;if(!v)this.targetYaw=.12;}
 step(p,bounds,dt,{instant=false,shake=0,time=0}={}){
  const t=instant?1:1-Math.exp(-8.2*Math.max(0,dt)),
    r=instant?1:1-Math.exp(-5.8*Math.max(0,dt));
  const asp=this.camera.aspect,s=this.height<480,portrait=asp<.78;
  this.yaw+=(this.targetYaw-this.yaw)*t;
  this.tactical+=(this.plan-this.tactical)*r;
  const phase=this.tactical,blend=(x,y)=>x+(y-x)*phase;
  this.center.x+=(p.x-this.center.x)*t;this.center.y+=(p.y-this.center.y)*t;
  let yaw=blend(this.yaw,.025),nx=Math.sin(yaw),nz=Math.cos(yaw);
  const W=2*bounds.x+2.0,D=2*bounds.y+1.6; 
  const maybe=(w,d)=>Math.max(w*.64/Math.max(.42,asp),d*.84);
  const overhead=Math.max(18.1,maybe(W,D)*1.18,portrait?W*1.18/asp:0), y=blend(s?4.82:portrait?6.24:5.36,overhead);
  const z=blend(s?8.7:portrait?9.49:8.28,overhead*.51);
  const shoulder=blend(portrait?.61:1.22,0);
  const ahead=blend(portrait?4.05:3.45,0);
  const trackX=blend(this.center.x,0),trackZ=blend(this.center.y,0);
  cameraP.set(trackX+nx*z+nz*shoulder,y,trackZ+nz*z-nx*shoulder);
  if(shake>0){cameraP.x+=Math.sin(time*55)*shake*.092;cameraP.y+=Math.cos(time*52)*shake*.052;}
  wpos.set(trackX-nx*ahead+.11*nz,blend(1.05,.20),trackZ-nz*ahead-.11*nx);
  this.camera.position.copy(cameraP);this.camera.lookAt(wpos);
  this.camera.fov=blend(portrait?57:s?51:51.5,46);
  this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();this.worldYaw=yaw+.057*(1-phase)
 }
 project(x,z,y=0){
  const cam=this.camera;
  v.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);
  const depth=-v.z;
  screen.copy(v).applyMatrix4(cam.projectionMatrix);
  return {x:(screen.x+1)*this.width*.5,y:(1-screen.y)*this.height*.5,depth,
    inFront:depth>.32,screenX:v.x,screenY:v.y,k:this.height/(Math.max(.32,depth)*2*Math.tan(cam.fov*DEG*.5))}
 }
 point(px,py,position,bounds,height=1.10){
  const cx=this.camera;u.set(px/this.width*2-1,1-py/this.height*2);
  ray.setFromCamera(u,cx);hit.constant=-height;
  const result=ray.ray.intersectPlane(hit,v);
  if(result&&result.distanceToSquared(cameraP)<3600)return {x:clamp(result.x,-bounds.x-2,bounds.x+2),y:clamp(result.z,-bounds.y-2,bounds.y+2)};
  const d=ray.ray.direction;return {x:position.x+d.x*32,y:position.y+d.z*32}
 }
}


// Runner lens: both views face down the route. Camera eases at lane changes but the
// forward axis never changes, so a left input always means the left-hand lane.
export class RunnerRig extends FollowRig{
 constructor(camera){super(camera);this.yaw=0;this.targetYaw=0;this.worldYaw=0;}
 turn(){/* No free rotation while running. */}
 step(player,bounds,dt,{instant=false,shake=0,time=0}={}){
  const portrait=this.camera.aspect<.78,short=this.height<485;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const w=instant?1:1-Math.exp(-Math.max(0,dt)*10.7),q=instant?1:1-Math.exp(-Math.max(0,dt)*6.9);
  this.center.x=lerp(this.center.x,player.x,w);this.center.y=player.y;
  this.tactical=lerp(this.tactical,this.plan,q);
  const f=this.tactical,follow=portrait?.42:.64;
  const height=lerp(short?4.55:portrait?5.28:5.01,portrait?10.2:9.93,f);
  const setback=lerp(portrait?9.12:8.46,portrait?13.0:12.4,f);
  const offset=lerp(portrait?.28:.58,.14,f);
  const ahead=lerp(portrait?8.96:8.12,10.25,f);
  cameraP.set(this.center.x*follow+offset,height,player.y+setback);
  if(shake>0){cameraP.x+=Math.sin(time*56)*shake*.096;cameraP.y+=Math.cos(time*44)*shake*.039;}
  wpos.set(this.center.x*(portrait?.18:.25),lerp(1.06,.31,f),player.y-ahead);
  this.camera.position.copy(cameraP);this.camera.lookAt(wpos);
  this.camera.fov=lerp(portrait?57:short?53:52,portrait?59:53,f);
  this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
 }
}

