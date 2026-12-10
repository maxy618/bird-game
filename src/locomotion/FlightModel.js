import * as THREE from 'three';
import { clamp,damp,wrapAngle,deg,_v1,_v2 } from '../engine/MathUtils.js';

export function airDensityAt(spec,alt){
  const scale=spec.ceiling*0.58;
  return clamp(Math.exp(-Math.max(0,alt)/Math.max(scale,50)),0.14,1);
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
 * Честная аэродинамика по видам:
 * - Индивидуальное ускорение (spec.accel): лёгкие истребители стремительно набирают крейсерскую,
 *   тяжёлые глайдеры/бомбардировщики разгоняются плавно, но отлично планируют (spec.glide L/D).
 * - Потеря энергии на виражах пропорциональна перегрузке G.
 * - При критической перегрузке (>= 0.92 blackout / GLOC) — потеря сознания, резкий хаотичный заворот и аэродинамическое торможение/остановка.
 * - Мягкое огибание природных склонов (terrainAt), но честные столкновения со зданиями.
 */
export function stepFlight(state,spec,input,env,scratch){
  const dt=env.dt;
  const density=airDensityAt(spec,state.pos.y);
  const blackout=state.stamina?state.stamina.blackout:0;
  const gloc=(state.stamina?.glocT||0)>0;
  _v1.set(0,0,-1).applyQuaternion(state.quat);
  _right.set(1,0,0).applyQuaternion(state.quat);
  _locUp.set(0,1,0).applyQuaternion(state.quat);

  const dir=scratch.dir;
  if(gloc){
    // Критический блэкаут на высокой скорости: хаотичный крен-заворот и срыв тяги!
    dir.copy(_v1);
    dir.y=clamp(dir.y-0.55*dt,-0.82,0.25);
    const spinSide=Math.sin((state.walkPhase||0)*0.7+state.speed*0.1)>=0?1:-1;
    _qBank.setFromAxisAngle(_UP,spinSide*2.8*dt);
    dir.applyQuaternion(_qBank).normalize();
  }else if(input.levelFlight){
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

  const agility=clamp(spec.turn/66,0.48,1.62)*(gloc?0.45:(1-blackout*0.42));
  const manualRollRate=deg(spec.roll||Math.round(spec.turn*1.6))*0.95*(1-blackout*0.35);
  const manualRoll=gloc?0:((input.rollL?1:0)-(input.rollR?1:0));

  if(gloc){
    state.rollOffset=wrapAngle(state.rollOffset+4.8*dt);
  }else if(input.levelFlight){
    if(manualRoll!==0&&input.rawAimDir){
      _qBank.setFromAxisAngle(_UP,manualRoll*1.35*agility*dt);
      input.rawAimDir.applyQuaternion(_qBank).normalize();
      if(input.aimDir)input.aimDir.copy(input.rawAimDir);
      state.rollOffset=damp(state.rollOffset,manualRoll*0.22,7,dt);
    }else{
      const lat=_right.dot(dir);
      state.rollOffset=damp(state.rollOffset,clamp(-lat*0.55,-0.28,0.28),6,dt);
    }
  }else if(manualRoll!==0){
    state.rollOffset=wrapAngle(state.rollOffset+manualRoll*manualRollRate*dt);
    if(input.rawAimDir&&input.aimUp){
      _qBank.setFromAxisAngle(upRef,manualRoll*1.2*agility*dt);
      input.rawAimDir.applyQuaternion(_qBank).normalize();
      if(input.aimDir)input.aimDir.copy(input.rawAimDir);
    }
  }else{
    const lat=_right.dot(dir);
    const autoBank=clamp(-lat*1.48,-deg(72),deg(72));
    const errRoll=wrapAngle(autoBank-state.rollOffset);
    state.rollOffset=wrapAngle(state.rollOffset+errRoll*Math.min(1,dt*4.8));
  }
  const bankAbs=Math.abs(state.rollOffset);
  const bankTurn=clamp(bankAbs/deg(50),0,1);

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
  const baseRate=4.0*agility;
  const pitchRate=baseRate*1.6;
  const yawRate=input.levelFlight?baseRate*1.25:baseRate*(0.42+1.25*bankTurn);
  const effRate=pitchRate*pitchShare+yawRate*yawShare;
  const turnRate=state.grounded?3.2:clamp(effRate,baseRate*0.45,baseRate*1.85);
  state.quat.slerp(scratch.qTarget,1-Math.exp(-turnRate*dt));
  state.quat.normalize();

  // Честная перегрузка (G) из ФАКТИЧЕСКОГО углового поворота вектора носа за этот кадр (без ложного всплеска на взлёте!)
  const newFwd=_v2.set(0,0,-1).applyQuaternion(state.quat);
  const actualOmega=(state.grounded||input.takeoffProtect)?0:Math.min(_v1.angleTo(newFwd)/Math.max(dt,1e-3),4.5);
  const centripetalG=(state.speed*actualOmega)/9.81;
  const gForce=1+clamp(centripetalG,0,11.5);
  state.gForce=damp(state.gForce||1,gForce,6.5,dt);

  if(gloc){
    state.throttle=clamp(state.throttle-dt*2.4,0,1);
  }else{
    if(input.thrW) state.throttle=clamp(state.throttle+dt*(state.grounded?1.5:1.1),0,1);
    if(input.thrS) state.throttle=clamp(state.throttle-dt*1.8,0,1);
    if(input.levelFlight&&state.speed<stallSpeed(spec)/3.6*1.05) state.throttle=Math.max(state.throttle,0.62);
  }

  const cruise=spec.cruise/3.6, maxV=spec.max/3.6, diveMaxV=(spec.dive||Math.round(spec.max*1.18))/3.6;
  const stall=stallSpeed(spec)/3.6;
  const boostPower=(!gloc&&input.boost)?(1-blackout*0.7):0;
  // Нормальная максимальная тяга выводит до крейсерской, полный газ + форсаж выжимают до спекового maxV!
  let targetSpeed=lerpSpeed(cruise,maxV,state.throttle,boostPower);
  if(gloc){
    targetSpeed=stall*0.65; // резкая остановка тяги при блэкауте
  }else if(blackout>0.55){
    targetSpeed*=clamp(1-(blackout-0.55)*0.85,0.42,1);
  }
  if(state.grounded){
    targetSpeed=state.throttle>0.2
      ?Math.max(spec.ground,stall*1.42*state.throttle*(1+boostPower*0.25))
      :state.throttle*spec.ground*1.2;
  }

  // Биологический реалистичный разгон вида (2.6..8.8 м/с²) + гравитация на вертикальном наборе высоты
  const specAccel=(spec.accel||5.2)*(state.grounded?1.15:1.0)*(1+boostPower*0.34);
  const spdDiff=targetSpeed-state.speed;
  const decelRate=gloc?specAccel*3.2:(input.thrS?specAccel*1.6:specAccel*0.9);
  state.speed+=clamp(spdDiff,-decelRate*dt,specAccel*dt);

  _v1.set(0,0,-1).applyQuaternion(state.quat);
  if(!state.grounded){
    // Честная физика энергии: горка вверх заметно съедает скорость, пике вниз разгоняет до diveMaxV
    const diveGain=clamp((spec.glide||12)/15,0.72,1.25);
    const slopeMul=_v1.y>0?1.18:diveGain;
    state.speed-=9.81*_v1.y*slopeMul*dt;
    // Индуцированное сопротивление на крутом вираже (высокая перегрузка жрёт скорость!)
    if(state.gForce>2.8){
      const turnBleed=(state.gForce-2.8)*clamp(wingLoading(spec)/9,0.6,1.6)*0.78;
      state.speed-=turnBleed*dt;
    }
    if(gloc){
      state.speed=damp(state.speed,stall*0.55,1.6,dt);
    }
  }
  // Мягкий потолок пике: выше diveMaxV — аэродинамическое сопротивление, жёсткий предел ×1.25!
  if(state.speed>diveMaxV)state.speed-=Math.min((state.speed-diveMaxV)*2.2*dt,(state.speed-diveMaxV)*0.9);
  state.speed=clamp(state.speed,0,diveMaxV*1.25);

  const wv=env.windVec;
  let windClimb=0,wx=0,wz=0;
  if(wv){
    wx=wv.x;wz=wv.z;
    const headwind=-(_v1.x*wx+_v1.z*wz);
    if(state.speed>stall*0.6) windClimb=clamp(headwind*0.42,-2.2,6.8);
  }

  const ceilFrac=state.pos.y/Math.max(spec.ceiling,100);
  let ceilLiftMul=1;
  if(ceilFrac>0.92) ceilLiftMul=clamp(1-(ceilFrac-0.92)/0.38,0.06,1);
  const liftOK=clamp((state.speed-stall*0.80)/Math.max(stall*0.5,1),0,1)*clamp(density*1.55,0.28,1)*ceilLiftMul*(gloc?0.25:(1-blackout*0.55));
  const glideMinSink=clamp(13.5/Math.max(spec.glide||12,6),0.45,2.2);
  const sink=(input.levelFlight&&state.speed>=stall*1.05)?0:(1-liftOK)*10.5+glideMinSink*(1-state.throttle)*0.35;

  state.vel.copy(_v1).multiplyScalar(state.speed);
  if(!state.grounded){
    state.vel.x+=wx*0.58;
    state.vel.z+=wz*0.58;
    state.vel.y+=windClimb-sink+(env.thermal||0);
    if(input.levelFlight&&!gloc){
      const altAbove=state.pos.y-env.groundY;
      if(state.speed<stall*1.05){
        // Ниже скорости сваливания в режиме стрельбы птица честно проседает — висеть на месте нельзя!
        state.vel.y=Math.min(state.vel.y,-(stall*1.05-state.speed)*0.55);
      }else if(altAbove<18)state.vel.y=Math.max(state.vel.y,(18-altAbove)*1.8);
      else state.vel.y=damp(state.vel.y,0,3,dt);
    }
    if(input.flapBoost>0&&!gloc){
      state.vel.y+=input.flapBoost*9.2;
      input.flapBoost=Math.max(0,input.flapBoost-dt*2.4);
    }
    if(gloc)state.vel.y-=8.5;
    else if(blackout>0.65)state.vel.y-=(blackout-0.65)*5.5;
  }

  // Естественное мягкое огибание природных склонов (ТОЛЬКО terrainAt; здания честные!)
  if(!state.grounded&&!input.takeoffProtect&&!input.landing&&!gloc&&env.terrainAt&&state.speed>stall*0.58){
    const hSpd=Math.hypot(_v1.x,_v1.z);
    if(hSpd>0.18){
      const hx=_v1.x/hSpd, hz=_v1.z/hSpd;
      let worstNeed=0;
      for(const distAhead of[22,52,92]){
        const px=state.pos.x+hx*distAhead, pz=state.pos.z+hz*distAhead;
        const slopeH=env.terrainAt(px,pz);
        const lookT=distAhead/Math.max(state.speed,10);
        const predY=state.pos.y+Math.min(state.vel.y,8)*lookT*0.55;
        const clearMargin=slopeH+6.5-predY;
        if(clearMargin>worstNeed)worstNeed=clearMargin;
      }
      if(worstNeed>0){
        const avoid=clamp(worstNeed/22,0,1);
        const targetClimb=clamp(worstNeed*0.55,1.5,19)*avoid;
        if(state.vel.y<targetClimb)state.vel.y=damp(state.vel.y,targetClimb,4.2,dt);
        if(input.rawAimDir&&input.rawAimDir.y<0.32){
          input.rawAimDir.y=clamp(input.rawAimDir.y+avoid*0.95*dt,-0.88,0.42);
          input.rawAimDir.normalize();
          if(input.aimDir)input.aimDir.copy(input.rawAimDir);
        }
      }
    }
  }

  if(ceilFrac>1.30){
    const over=state.pos.y-spec.ceiling*1.30;
    state.speed=damp(state.speed,Math.min(state.speed,stall*1.2),2.2,dt);
    state.vel.y-=Math.max(8,over*0.35);
  }else if(ceilFrac>1.0){
    state.speed=damp(state.speed,Math.min(state.speed,stall*1.6),0.9,dt);
    state.vel.y-=(state.pos.y-spec.ceiling)*0.02;
  }

  // Swept-шаг по рельефу (защита от туннелирования на 375+ км/ч)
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

function lerpSpeed(cruise,maxV,throttle,boostPower){
  if(throttle<=0.02)return 0;
  // Тяга 0..0.75 даёт разгон до крейсерской, 0.75..1.0 + форсаж открывает весь потенциал maxV!
  const base=throttle<=0.75
    ?(throttle/0.75)*cruise
    :cruise+((throttle-0.75)/0.25)*(maxV-cruise)*0.65;
  return base+(maxV-base)*boostPower*0.95;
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
