import * as THREE from 'three';
import { clamp,damp,wrapAngle,deg,_v1,_v2 } from '../engine/MathUtils.js';

export function airDensityAt(spec,alt){
  const scale=spec.ceiling*0.55;
  return clamp(Math.exp(-Math.max(0,alt)/Math.max(scale,50)),0.12,1);
}
export function wingLoading(spec){
  const area=spec.span*spec.len*0.34;
  return spec.mass/Math.max(area,0.01);
}
export function stallSpeed(spec){
  const wl=wingLoading(spec);
  return spec.stall*clamp(Math.sqrt(wl/8),0.75,1.25);
}

const _right=new THREE.Vector3(),_locUp=new THREE.Vector3(),_qBank=new THREE.Quaternion(),_UP=new THREE.Vector3(0,1,0);

/**
 * War Thunder 360° полёт v2.0 + ровный горизонт бомбоприцела + swept-коллизия земли:
 * - Ошибка тангажа/рыскания считается в локальных осях птицы (нет скачков при поворотах на 180°).
 * - Ручной крен A/D симметрично закладывает вираж без потери курса.
 * - Режим levelFlight (бомбоприцел) выравнивает тангаж и крен, позволяя плавно рулить влево/вправо над землёй.
 */
export function stepFlight(state,spec,input,env,scratch){
  const dt=env.dt;
  const density=airDensityAt(spec,state.pos.y);
  const blackout=state.stamina?state.stamina.blackout:0;
  _v1.set(0,0,-1).applyQuaternion(state.quat); // текущий нос птицы
  _right.set(1,0,0).applyQuaternion(state.quat);
  _locUp.set(0,1,0).applyQuaternion(state.quat);

  const dir=scratch.dir;
  if(input.levelFlight){
    // В бомбовом прицеле птица держит горизонт: берём проекцию курса на горизонталь XZ + руление A/D/мышью
    const yawDir=input.aimDir?input.aimDir:_v1;
    dir.set(yawDir.x,0,yawDir.z);
    if(dir.lengthSq()<1e-4)dir.set(_v1.x,0,_v1.z);
    if(dir.lengthSq()<1e-4)dir.set(0,0,-1);
    dir.normalize();
  }else if(input.aimDir){
    dir.copy(input.aimDir).normalize();
  }else{
    dir.set(
      Math.sin(input.aimYaw)*Math.cos(input.aimPitch),
      Math.sin(input.aimPitch),
      -Math.cos(input.aimYaw)*Math.cos(input.aimPitch)
    ).normalize();
  }
  const upRef=input.levelFlight?_UP:(input.aimUp||scratch.up);

  const agility=clamp(spec.turn/70,0.5,1.55)*(1-blackout*0.55);
  const manualRollRate=3.4*agility;
  const manualRoll=(input.rollL?1:0)-(input.rollR?1:0);

  if(input.levelFlight){
    // В бомбовом прицеле A/D плавно поворачивают горизонтальный курс, крен мягкий и стабилизирован
    if(manualRoll!==0&&input.rawAimDir){
      _qBank.setFromAxisAngle(_UP,manualRoll*1.25*agility*dt);
      input.rawAimDir.applyQuaternion(_qBank).normalize();
      if(input.aimDir)input.aimDir.copy(input.rawAimDir);
      state.rollOffset=damp(state.rollOffset,manualRoll*0.24,6,dt);
    }else{
      const lat=_right.dot(dir);
      state.rollOffset=damp(state.rollOffset,clamp(-lat*0.6,-0.32,0.32),5,dt);
    }
  }else if(manualRoll!==0){
    state.rollOffset=wrapAngle(state.rollOffset+manualRoll*manualRollRate*dt);
    if(input.rawAimDir&&input.aimUp){
      _qBank.setFromAxisAngle(upRef,manualRoll*1.15*agility*dt);
      input.rawAimDir.applyQuaternion(_qBank).normalize();
      if(input.aimDir)input.aimDir.copy(input.rawAimDir);
    }
  }else{
    const lat=_right.dot(dir);
    const autoBank=clamp(-lat*1.45,-deg(68),deg(68));
    const errRoll=wrapAngle(autoBank-state.rollOffset);
    state.rollOffset=wrapAngle(state.rollOffset+errRoll*Math.min(1,dt*3.4));
  }
  const bankAbs=Math.abs(state.rollOffset);
  const bankTurn=clamp(bankAbs/deg(55),0,1);

  // Целевая ориентация + локальная угловая ошибка без мирового gimbal-lock
  scratch.m.lookAt(_v2.set(0,0,0),dir,upRef);
  scratch.qTarget.setFromRotationMatrix(scratch.m);
  scratch.qRoll.setFromAxisAngle(scratch.zAxis,state.rollOffset);
  scratch.qTarget.multiply(scratch.qRoll);

  const angErr=_v1.angleTo(dir);
  const locPitch=Math.abs(dir.dot(_locUp));
  const locYaw=Math.abs(dir.dot(_right));
  const sumLoc=Math.max(locPitch+locYaw,1e-4);
  const pitchShare=locPitch/sumLoc;
  const yawShare=locYaw/sumLoc;
  const baseRate=3.4*agility;
  const pitchRate=baseRate*1.55;
  const yawRate=input.levelFlight?baseRate*1.15:baseRate*(0.32+1.22*bankTurn);
  const effRate=pitchRate*pitchShare+yawRate*yawShare;
  const turnRate=state.grounded?2.8:clamp(effRate,baseRate*0.35,baseRate*1.7);
  state.quat.slerp(scratch.qTarget,1-Math.exp(-turnRate*dt));
  state.quat.normalize();

  const gForce=1+clamp((state.speed/30)*angErr*2.4,0,6);
  state.gForce=gForce;

  if(input.touchThrottle!==null&&input.touchThrottle!==undefined) state.throttle=clamp(input.touchThrottle,0,1);
  else{
    if(input.thrW) state.throttle=clamp(state.throttle+dt*(state.grounded?1.45:0.95),0,1);
    if(input.thrS) state.throttle=clamp(state.throttle-dt*1.6,0,1);
  }
  if(input.levelFlight) state.throttle=Math.max(state.throttle,0.55);

  const cruise=spec.cruise/3.6, maxV=spec.max/3.6;
  const stall=stallSpeed(spec)/3.6;
  const boostPower=input.boost?(1-blackout*0.85):0;
  let targetSpeed=state.throttle*cruise*(1+boostPower*0.48);
  if(blackout>0.45)targetSpeed*=clamp(1-blackout*0.55,0.28,1);
  if(state.grounded){
    targetSpeed=state.throttle>0.2
      ?Math.max(spec.ground,stall*1.42*state.throttle*(1+boostPower*0.25))
      :state.throttle*spec.ground*1.2;
  }

  const accel=clamp(28-wingLoading(spec)*1.4,9,24)*(state.grounded?1.8:1);
  const spdDiff=targetSpeed-state.speed;
  state.speed+=clamp(spdDiff,-accel*dt*1.75,accel*dt*0.92);

  _v1.set(0,0,-1).applyQuaternion(state.quat);
  if(!state.grounded){
    state.speed-=9.8*_v1.y*0.72*dt;
    if(blackout>0.45)state.speed-=blackout*14*dt;
  }
  state.speed=clamp(state.speed,0,maxV*1.32);

  const wv=env.windVec;
  let windClimb=0,wx=0,wz=0;
  if(wv){
    wx=wv.x;wz=wv.z;
    const headwind=-(_v1.x*wx+_v1.z*wz);
    if(state.speed>stall*0.65) windClimb=clamp(headwind*0.44,-2.4,7.2);
  }

  const ceilFrac=state.pos.y/Math.max(spec.ceiling,100);
  let ceilLiftMul=1;
  if(ceilFrac>0.92) ceilLiftMul=clamp(1-(ceilFrac-0.92)/0.38,0.06,1);
  const liftOK=clamp((state.speed-stall*0.82)/Math.max(stall*0.5,1),0,1)*clamp(density*1.55,0.25,1)*ceilLiftMul*(1-blackout*0.65);
  const sink=input.levelFlight?0:(1-liftOK)*11.5;

  state.vel.copy(_v1).multiplyScalar(state.speed);
  if(!state.grounded){
    state.vel.x+=wx*0.58;
    state.vel.z+=wz*0.58;
    state.vel.y+=windClimb-sink+(env.thermal||0);
    if(input.levelFlight){
      // Автоудержание высоты в бомбоприцеле — защита от клевка в землю
      const altAbove=state.pos.y-env.groundY;
      if(altAbove<18)state.vel.y=Math.max(state.vel.y,(18-altAbove)*1.8);
      else state.vel.y=damp(state.vel.y,0,3,dt);
    }
    if(input.flapBoost>0){
      state.vel.y+=input.flapBoost*9.2;
      input.flapBoost=Math.max(0,input.flapBoost-dt*2.4);
    }
    if(blackout>0.55)state.vel.y-=blackout*5.5;
  }

  if(ceilFrac>1.30){
    const over=state.pos.y-spec.ceiling*1.30;
    state.speed=damp(state.speed,Math.min(state.speed,stall*1.2),2.2,dt);
    state.vel.y-=Math.max(8,over*0.35);
  }else if(ceilFrac>1.0){
    state.speed=damp(state.speed,Math.min(state.speed,stall*1.6),0.9,dt);
    state.vel.y-=(state.pos.y-spec.ceiling)*0.02;
  }

  // Swept-шаг по рельефу (проверка 3 точек шага, чтобы птица на 350+ км/ч не проваливалась сквозь землю/крыши)
  const clearance=Math.max(0.15,spec.len*0.26);
  const ox=state.pos.x,oy=state.pos.y,oz=state.pos.z;
  state.pos.addScaledVector(state.vel,dt);
  let sweptGy=env.groundY;
  if(env.groundAt){
    const gx1=env.groundAt((ox+state.pos.x)*0.5,(oz+state.pos.z)*0.5);
    const gx2=env.groundAt(state.pos.x,state.pos.z);
    sweptGy=Math.max(gx1,gx2);
  }
  env.impact=null;
  if(state.pos.y<=sweptGy+clearance*0.1){
    const impactSink=state.vel.y;
    const impactSpd=state.speed;
    state.pos.y=sweptGy+0.02;
    if(!input.takeoffProtect){
      const hardHit=(impactSink<-14.5)||(impactSpd>stall*1.68&&_v1.y<-0.45)||impactSpd>maxV*0.95;
      if(hardHit){
        env.impact={lethal:true,reason:'Жёсткое столкновение с землёй на высокой скорости.'};
      }else if(impactSpd<stall*1.28){
        state.grounded=true;state.speed*=0.5;state.vel.y=0;
      }else{
        // Упругий отскок без залипания в земле и без двойного штрафа
        state.pos.y=sweptGy+1.35;
        state.vel.y=Math.max(3.5,impactSpd*0.22);state.speed*=0.76;
        if(input.rawAimDir)input.rawAimDir.y=Math.max(input.rawAimDir.y,0.12);
        env.impact={lethal:false,dmg:Math.round(clamp((impactSpd-stall)*1.1,4,26))};
      }
    }else{
      state.vel.y=Math.max(0,state.vel.y);
    }
  }
}

export function makeFlightScratch(){
  return {
    dir:new THREE.Vector3(0,0,-1),
    up:new THREE.Vector3(0,1,0),
    zAxis:new THREE.Vector3(0,0,1),
    m:new THREE.Matrix4(),
    qTarget:new THREE.Quaternion(),
    qRoll:new THREE.Quaternion()
  };
}
