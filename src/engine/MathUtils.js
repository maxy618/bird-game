import * as THREE from 'three';
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,l,dt)=>lerp(a,b,1-Math.exp(-l*dt));
export const wrapAngle=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};
export const deg=d=>d*Math.PI/180;
export function mulberry32(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
export const rand=(rng,a,b)=>a+rng()*(b-a);
// scratch objects — no allocation in hot loop
export const _v1=new THREE.Vector3(),_v2=new THREE.Vector3(),_v3=new THREE.Vector3(),_v4=new THREE.Vector3(),_v5=new THREE.Vector3();
export const _q1=new THREE.Quaternion(),_q2=new THREE.Quaternion();
export const _m1=new THREE.Matrix4();
export const UP=new THREE.Vector3(0,1,0);
export function safeNormalize(v){const l=Math.max(v.length(),1e-5);v.multiplyScalar(1/l);return v;}
export function quatFromDir(dir,out){_v5.copy(dir).normalize();_m1.lookAt(_v5,_v1.set(0,0,0),UP);out.setFromRotationMatrix(_m1);return out;}
export function dirFromYawPitch(yaw,pitch,out){const cp=Math.cos(pitch);out.set(Math.sin(yaw)*cp,Math.sin(pitch),-Math.cos(yaw)*cp);return out;}
export function yawOfDir(dir){return Math.atan2(dir.x,-dir.z);}
