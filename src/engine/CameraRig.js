import * as THREE from 'three';
import { clamp,damp,_v1,_v2,_v3 } from './MathUtils.js';
// Камера v3: чёткий погонный отклик, плоский горизонт в режиме стрельбы/посадки, защита от тряски на земле.
const _UP=new THREE.Vector3(0,1,0),_tgtUp=new THREE.Vector3();

export class CameraRig{
  constructor(camera){
    this.camera=camera;this.dist=11;this.freeYaw=0;this.freePitch=0.12;this.returning=0;
    this.shake=0;this.kickPitch=0;this.kickYaw=0;
    this.smoothDir=new THREE.Vector3(0,0,-1);
    this.camUp=new THREE.Vector3(0,1,0);
    this.wasFree=false;
    this._freeDir=new THREE.Vector3(0,0,-1);
    this._bombLook=new THREE.Vector3();
  }
  orbitHangar(target,mouseDX,mouseDY,dt,idle){
    this.freeYaw+=mouseDX*0.005+(idle?dt*0.25:0);
    this.freePitch=clamp(this.freePitch+mouseDY*0.004,-0.15,1.0);
    const d=this.dist;
    _v1.set(Math.sin(this.freeYaw)*Math.cos(this.freePitch),Math.sin(this.freePitch)+0.24,Math.cos(this.freeYaw)*Math.cos(this.freePitch)).normalize();
    this.camera.up.copy(_UP);
    this.camera.position.copy(target).addScaledVector(_v1,d);
    this.camera.lookAt(target.x,target.y+0.35,target.z);
    this.camera.fov=damp(this.camera.fov,50,6,dt);this.camera.updateProjectionMatrix();
  }
  updateBombSight(playerPos,quat,impactPos,birdLen,zoom,dt,freeLook,freeDX,freeDY){
    this.kickPitch*=Math.exp(-8*dt);this.kickYaw*=Math.exp(-8*dt);
    _v1.set(0,0,-1).applyQuaternion(quat);
    _v1.y=0;
    if(_v1.lengthSq()<1e-4)_v1.set(0,0,-1);
    _v1.normalize();
    const fwdDist=clamp(birdLen*2.2,1.6,4.2);
    const upDist=clamp(birdLen*1.35,1.2,2.8);
    if(freeLook){
      if(!this.wasFree){this.freeYaw=Math.atan2(-_v1.x,-_v1.z);this.freePitch=0.35;}
      this.freeYaw-=freeDX*0.0048;
      this.freePitch=clamp(this.freePitch+freeDY*0.0038,-1.15,1.25);
      const behind=this._freeDir.set(Math.sin(this.freeYaw)*Math.cos(this.freePitch),Math.sin(this.freePitch),Math.cos(this.freeYaw)*Math.cos(this.freePitch)).normalize();
      _v2.copy(playerPos).addScaledVector(behind,this.dist*0.95);
      _v3.copy(playerPos);
    }else{
      _v2.copy(playerPos).addScaledVector(_v1,fwdDist).addScaledVector(_UP,upDist);
      if(impactPos&&Number.isFinite(impactPos.x))_v3.copy(impactPos);
      else{_v3.copy(playerPos).addScaledVector(_v1,55);_v3.y=Math.max(0,playerPos.y-42);}
    }
    this.wasFree=freeLook;
    this.camera.position.x=damp(this.camera.position.x,_v2.x,14,dt);
    this.camera.position.y=damp(this.camera.position.y,_v2.y,14,dt);
    this.camera.position.z=damp(this.camera.position.z,_v2.z,14,dt);
    this._bombLook.lerp(_v3,1-Math.exp(-16*dt));
    this.camera.up.copy(_UP);
    this.camera.lookAt(this._bombLook);
    const targetFov=clamp(78/Math.max(1,zoom),22,82);
    this.camera.fov=damp(this.camera.fov,targetFov,12,dt);
    this.camera.updateProjectionMatrix();
  }
  updateChase(playerPos,quat,fovBase,dt,freeLook,freeDX,freeDY,aimOverride=null,camUpHint=null,immediateFov=false,groundFloor=null){
    this.kickPitch*=Math.exp(-9*dt);this.kickYaw*=Math.exp(-9*dt);
    _v1.set(0,0,-1).applyQuaternion(quat);
    const desiredDir=aimOverride||_v1;
    const camRate=aimOverride?18:10.5;
    this.smoothDir.lerp(desiredDir,1-Math.exp(-camRate*dt)).normalize();

    if(camUpHint&&!freeLook&&!aimOverride){
      _tgtUp.copy(camUpHint).addScaledVector(this.smoothDir,-this.smoothDir.dot(camUpHint));
      if(_tgtUp.lengthSq()>1e-4){
        _tgtUp.normalize();
        this.camUp.lerp(_tgtUp,1-Math.exp(-7.0*dt)).normalize();
      }
    }else{
      // При сидении, осмотре И в режиме стрельбы — всегда строгий ровный горизонт (без наклона камеры)!
      this.camUp.lerp(_UP,1-Math.exp(-10.0*dt)).normalize();
    }

    if(freeLook){
      if(!this.wasFree){
        const bx=-this.smoothDir.x, by=0.22, bz=-this.smoothDir.z;
        this.freeYaw=Math.atan2(bx,bz);
        this.freePitch=clamp(Math.asin(clamp(by,-0.8,0.8)),-1.2,1.2);
      }
      this.returning=0;
      this.freeYaw-=freeDX*0.0048;
      this.freePitch=clamp(this.freePitch+freeDY*0.0038,-1.25,1.25);
    }else if(this.wasFree){
      this.returning=1;
    }
    this.wasFree=freeLook;

    const dist=this.dist;
    const upRef=(aimOverride||freeLook)?_UP:this.camUp;
    _v2.copy(playerPos).addScaledVector(this.smoothDir,-dist).addScaledVector(upRef,dist*0.24);
    _v3.copy(this.smoothDir).multiplyScalar(22).add(playerPos);

    let targetPos,targetLook;
    if(freeLook||this.returning>0.01){
      const behind=this._freeDir.set(Math.sin(this.freeYaw)*Math.cos(this.freePitch),Math.sin(this.freePitch),Math.cos(this.freeYaw)*Math.cos(this.freePitch)).normalize();
      const freePosX=playerPos.x+behind.x*dist*0.95;
      const freePosY=playerPos.y+behind.y*dist*0.95+dist*0.18;
      const freePosZ=playerPos.z+behind.z*dist*0.95;
      if(freeLook){
        targetPos=_v1.set(freePosX,freePosY,freePosZ);
        targetLook=playerPos;
      }else{
        this.returning=Math.max(0,this.returning-dt*4.5);
        const t=this.returning;
        targetPos=_v1.set(_v2.x+(freePosX-_v2.x)*t,_v2.y+(freePosY-_v2.y)*t,_v2.z+(freePosZ-_v2.z)*t);
        targetLook=_v3.lerp(playerPos,t);
      }
    }else{
      targetPos=_v2;
      targetLook=_v3;
    }

    const k=freeLook?26:(aimOverride?24:24);
    this.camera.position.x=damp(this.camera.position.x,targetPos.x,k,dt);
    this.camera.position.y=damp(this.camera.position.y,targetPos.y,k,dt);
    this.camera.position.z=damp(this.camera.position.z,targetPos.z,k,dt);
    if(groundFloor!==null&&Number.isFinite(groundFloor)){
      // Плавный пол камеры: сглаживаем саму высоту пола, чтобы смена рельефа не дёргала кадр!
      this._floorY=this._floorY===undefined?groundFloor:damp(this._floorY,groundFloor,5,dt);
      if(this.camera.position.y<this._floorY+2.0)this.camera.position.y=this._floorY+2.0;
    }

    _v2.copy(targetLook);
    if(this.kickPitch||this.kickYaw)_v2.addScaledVector(upRef,Math.tan(this.kickPitch)*8);
    this.camera.up.copy((freeLook||aimOverride)?_UP:this.camUp);
    this.camera.lookAt(_v2);

    if(this.shake>0.01){
      this.camera.position.x+=(Math.random()-0.5)*this.shake;
      this.camera.position.y+=(Math.random()-0.5)*this.shake;
      this.shake*=Math.exp(-7*dt);
    }
    const targetFov=clamp(fovBase+(freeLook?-5:0),8,115);
    this.camera.fov=damp(this.camera.fov,targetFov,immediateFov?10:12,dt);
    this.camera.updateProjectionMatrix();
  }
  addShake(a){this.shake=Math.min(1.6,this.shake+a);}
  addKick(rec){
    this.kickPitch+=rec*0.005;this.kickYaw+=(Math.random()-0.5)*rec*0.003;
    this.addShake(rec*0.02);
  }
  setDist(d){this.dist=clamp(d,5,26);}
  snap(pos,quat){
    _v1.set(0,0,-1).applyQuaternion(quat);
    this.smoothDir.copy(_v1);
    this.camUp.copy(_UP);
    this.camera.up.copy(_UP);
    this.camera.position.copy(pos).addScaledVector(_v1,-this.dist);this.camera.position.y+=this.dist*0.26;
    _v2.copy(pos).addScaledVector(_v1,16);this.camera.lookAt(_v2);
    this.freeYaw=Math.atan2(-_v1.x,-_v1.z);this.freePitch=0.14;this.returning=0;this.wasFree=false;
  }
}
