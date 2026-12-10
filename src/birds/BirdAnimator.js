import { clamp,lerp } from '../engine/MathUtils.js';
// Позы птиц v2.0: чёткое аккуратное сложение крыльев в ангаре (без задевания пола и болтанки оружия) + плавные полётные переходы и крен A/D.
export const POSES={GROUNDED:0,FLIGHT:1,GLIDE:2,DIVE:3};
export class BirdAnimator{
  constructor(bird){
    this.b=bird;this.pose=POSES.GROUNDED;this.targetPose=0;
    this.flap=0;this.swim=0;this.weights=[1,0,0,0];
    this.blink=0;this.headLookYaw=0;this.headLookPitch=0;this.bank=0;this.idleT=0;
    this.hangarStill=false;
    this.applyImmediate(POSES.GROUNDED);
  }
  setPose(p){this.targetPose=p;}
  setHeadLook(yaw=0,pitch=0){this.headLookYaw=yaw;this.headLookPitch=pitch;}
  setBank(bank=0){this.bank=bank;}
  applyImmediate(p){
    this.weights=[p===0?1:0,p===1?1:0,p===2?1:0,p===3?1:0];
    this.targetPose=p;
    this.update(1,0,0,0);
  }
  update(dt,flapPhase,walkPhase,speedNorm=0,detail=1){
    this.idleT+=dt;
    const w=this.weights;
    const rate=Math.min(1,dt*6);
    for(let i=0;i<4;i++){
      const t=(i===this.targetPose)?1:0;
      w[i]+=(t-w[i])*rate;
    }
    const P=this.b.parts,spec=this.b.spec;
    const g=w[0],f=w[1],gl=w[2],d=w[3];
    const walking=g>0.55&&!this.hangarStill?clamp(speedNorm*2.8,0,1.2):0;
    const bob=walking>0.04?Math.abs(Math.sin(walkPhase))*0.042*spec.len*walking:0;
    const sway=walking>0.04?Math.cos(walkPhase)*0.055*walking:0;
    // Лёгкое спокойное дыхание на стоянке без раскачивания пушек/турели
    const breath=g>0.6&&walking<0.04?Math.sin(this.idleT*1.6)*0.008:0;

    const bank=this.bank||0;
    P.bodyPivot.rotation.x=lerp(P.bodyPivot.rotation.x,g*(0.28-0.05*walking+breath*0.4)+f*0.04+gl*0.02+d*-0.10,Math.min(1,dt*8));
    P.bodyPivot.rotation.z=lerp(P.bodyPivot.rotation.z,sway+(f+gl+d)*bank,Math.min(1,dt*10));
    P.bodyPivot.position.y=this.b.root.userData.bodyY+f*0.02+bob+breath*spec.len*0.25;

    // Шея + голова: в ангаре спокойный редкий взгляд по сторонам, без нервного качания
    const headBob=walking>0.04?Math.sin(walkPhase*2)*0.08*walking:0;
    const idleYaw=this.hangarStill?Math.sin(this.idleT*0.45)*0.12:0;
    const idlePit=this.hangarStill?Math.sin(this.idleT*0.8)*0.03:0;
    P.neckPivot.rotation.x=lerp(P.neckPivot.rotation.x,g*(-0.24+headBob)+f*-0.04+gl*-0.02+d*0.20,Math.min(1,dt*9));
    P.neckPivot.rotation.y=lerp(P.neckPivot.rotation.y,g*(clamp(this.headLookYaw*0.45,-0.55,0.55)+idleYaw*0.4),Math.min(1,dt*8));
    P.headPivot.rotation.x=lerp(P.headPivot.rotation.x,g*(-0.04+headBob*0.7+idlePit+clamp(this.headLookPitch*0.5,-0.45,0.45))+f*(0.10*Math.sin(flapPhase*0.5))+d*0.18*(1-speedNorm),Math.min(1,dt*8));
    P.headPivot.rotation.y=lerp(P.headPivot.rotation.y,g*(clamp(this.headLookYaw*0.55,-0.7,0.7)+idleYaw*0.6),Math.min(1,dt*8));

    // Хвост (+Z): на земле слегка приподнят над подиумом
    P.tailPivot.rotation.x=lerp(P.tailPivot.rotation.x,g*(-0.18+Math.sin(walkPhase)*0.05*walking)+f*0.04+gl*0.06+d*-0.08,Math.min(1,dt*8));
    P.tailPivot.scale.set(1+gl*0.22+f*0.1-g*0.20,1,1-g*0.14);

    const flap=Math.sin(flapPhase)*spec.anim.flapAmp;
    const flapLag=Math.sin(flapPhase-0.85)*spec.anim.flapAmp*0.85;
    const glideDih=0.22;

    // Сложение крыльев на земле: прижимаются вдоль тела назад, НЕ опускаясь ниже лап и не задевая пол!
    const yawL=g*1.24+d*0.68;
    const yawR=-yawL;
    P.lwRoot.rotation.y=lerp(P.lwRoot.rotation.y,yawL,Math.min(1,dt*7));
    P.rwRoot.rotation.y=lerp(P.rwRoot.rotation.y,yawR,Math.min(1,dt*7));

    const leftRoll=f*(-flap)+gl*(-glideDih)+g*(0.24+Math.sin(walkPhase)*0.03*walking)+d*0.18+(f+gl+d)*(-bank*0.55);
    const rightRoll=-leftRoll;
    P.lwRoot.rotation.z=lerp(P.lwRoot.rotation.z,leftRoll,Math.min(1,dt*(f>0.5?18:8)));
    P.rwRoot.rotation.z=lerp(P.rwRoot.rotation.z,rightRoll,Math.min(1,dt*(f>0.5?18:8)));

    const outerYawL=g*0.14+d*0.52;
    P.lwOuter.rotation.y=lerp(P.lwOuter.rotation.y,outerYawL,Math.min(1,dt*7));
    P.rwOuter.rotation.y=lerp(P.rwOuter.rotation.y,-outerYawL,Math.min(1,dt*7));

    const outerRollL=f*(-flapLag*0.65)+g*-0.06+d*-0.22;
    P.lwOuter.rotation.z=lerp(P.lwOuter.rotation.z,outerRollL,Math.min(1,dt*8));
    P.rwOuter.rotation.z=lerp(P.rwOuter.rotation.z,-outerRollL,Math.min(1,dt*8));

    const foldScale=1-g*0.54-d*0.2;
    P.lwOuter.scale.set(foldScale,1,1-g*0.22);
    P.rwOuter.scale.set(foldScale,1,1-g*0.22);
    const innerScale=1-g*0.28;
    P.lwRoot.scale.set(innerScale,1,1);
    P.rwRoot.scale.set(innerScale,1,1);

    // Ноги: уверенная стойка и шаг на земле, поджатие в полёте
    const tuck=f+gl+d;
    for(let i=0;i<P.legs.length;i++){
      const leg=P.legs[i],side=i===0?-1:1;
      const ph=walkPhase+(side<0?0:Math.PI);
      const stride=Math.sin(ph)*0.68*walking;
      const lift=Math.max(0,Math.cos(ph))*0.82*walking;
      leg.hip.rotation.x=lerp(leg.hip.rotation.x,-tuck*1.38+stride,Math.min(1,dt*12));
      leg.knee.rotation.x=lerp(leg.knee.rotation.x,tuck*0.22+lift+Math.max(0,-stride)*0.45,Math.min(1,dt*12));
      leg.foot.rotation.x=lerp(leg.foot.rotation.x,-tuck*0.35-lift*0.55+stride*0.25,Math.min(1,dt*12));
    }

    if(P.crest){
      const open=g*0.65+f*0.25;
      P.crest.rotation.x=-open*0.42;
    }
    if(P.pouch)P.pouch.scale.y=0.44+(this.hangarStill?0.02:0.06*Math.sin(flapPhase*0.5));
  }
}
