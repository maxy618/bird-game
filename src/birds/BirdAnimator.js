import { clamp,lerp } from '../engine/MathUtils.js';
// Биологическая анимация ожидания и походки v3:
// - У каждой птицы уникальная живая idle-анимация (выпады головой хищников, повороты совы, зоб пеликана, хохолок, моргание).
// - Скорость и рисунок шага привязаны к spec.ground и длине лап spec.anat.leg (важная перевалка тяжёлых / спринт секретаря / прыжки мелких).
// - В ангаре верхний узел турели не раскачивается дико — дышит и осматривается сама птица.
export const POSES={GROUNDED:0,FLIGHT:1,GLIDE:2,DIVE:3};

export class BirdAnimator{
  constructor(bird){
    this.b=bird;this.pose=POSES.GROUNDED;this.targetPose=0;
    this.flap=0;this.swim=0;this.weights=[1,0,0,0];
    this.blinkT=0;this.headLookYaw=0;this.headLookPitch=0;this.bank=0;
    this.idleT=(Math.random()*5);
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
    this.blinkT+=dt;
    const w=this.weights;
    const rate=Math.min(1,dt*6);
    for(let i=0;i<4;i++){
      const t=(i===this.targetPose)?1:0;
      w[i]+=(t-w[i])*rate;
    }
    const P=this.b.parts,spec=this.b.spec,an=spec.anat||{};
    const g=w[0],f=w[1],gl=w[2],d=w[3];
    const walking=g>0.55?clamp(speedNorm*2.4,0,1.4):0;
    const heavyWaddle=(an.plump||spec.ground<5.2||spec.cls==='bomber'||spec.cls==='glider')?1.45:1.0;
    const tinyHop=spec.len<0.24&&walking>0.06;

    // Походка: мелкие подпрыгивают, тяжёлые водоплавающие переваливаются, хищники и секретари широко шагают
    const hopLift=tinyHop?Math.abs(Math.sin(walkPhase*1.1))*0.18*spec.len*walking:0;
    const bob=walking>0.04?(tinyHop?hopLift:Math.abs(Math.sin(walkPhase))*0.048*spec.len*walking*heavyWaddle):0;
    const sway=walking>0.04?Math.cos(walkPhase)*(0.052*heavyWaddle)*walking:0;

    // Уникальная живая idle-анимация ожидания (при покое on-ground / в ангаре!)
    const atIdle=g>0.6&&walking<0.04;
    const idleFreq=spec.cls==='scout'||spec.len<0.35?2.5:(spec.ground<5?1.15:1.65);
    const breath=atIdle?Math.sin(this.idleT*idleFreq)*0.011:0;
    const weightShift=atIdle?Math.sin(this.idleT*0.72)*0.024*(this.hangarStill?0.85:1.0):0;

    // Видовые рисунки движений головы и шеи на месте (idle personality!)
    const tId=this.idleT;
    let idleYaw=0,idlePit=0,idleRoll=0,neckReach=0,tailWag=0,wingShrug=0,crestLift=0;
    if(atIdle){
      if(an.owl){
        // Совы (Филин, Сипуха): плавные повороты головы и любопытный наклон набок
        idleYaw=Math.sin(tId*0.65)*0.44+Math.sin(tId*1.9)*0.08;
        idleRoll=Math.sin(tId*0.9)*0.16;
        idlePit=Math.sin(tId*1.2)*0.06;
        wingShrug=Math.max(0,Math.sin(tId*0.55))*0.025;
      }else if(an.swanNeck||spec.id==='zhuravl'){
        // Лебедь / Журавль: грациозный изгиб длинной шеи и редкое покачивание хвостом
        idleYaw=Math.sin(tId*0.48)*0.22;
        idlePit=Math.sin(tId*0.9)*0.08;
        neckReach=Math.sin(tId*0.75)*0.10;
        tailWag=Math.sin(tId*1.6)*0.05;
      }else if(an.pouch){
        // Пеликан: покачивание и сглатывание кожистого зоба
        idleYaw=Math.sin(tId*0.52)*0.26;
        idlePit=0.05+Math.sin(tId*1.35)*0.09;
        tailWag=Math.sin(tId*1.1)*0.04;
      }else if(spec.len<0.24){
        // Колибри / Зимородок: нервный быстрый поворот головы + мелкая вибрация крыльев
        const snap=Math.sin(tId*3.8);
        idleYaw=Math.sign(snap)*Math.pow(Math.abs(snap),4)*0.36;
        idlePit=Math.sin(tId*5.2)*0.07;
        wingShrug=Math.abs(Math.sin(tId*7.2))*0.05;
        tailWag=Math.sin(tId*4.0)*0.08;
      }else if(spec.id==='voron'||spec.id==='soroka'||an.crest){
        // Ворон / Сорока / Какаду / Секретарь: любопытные рывки головой + поднятие хохолка + кач хвоста
        idleYaw=Math.sin(tId*1.15)*0.32;
        idleRoll=Math.sin(tId*1.7)*0.14;
        crestLift=Math.max(0,Math.sin(tId*1.4))*0.35;
        tailWag=Math.sin(tId*2.6)*0.10;
      }else{
        // Хищные (Беркут, Сапсан, Ястреб, Орлан, Кондор): настороженный тройной осмотр + лёгкая присадка
        const qScan=Math.sin(tId*0.85)+0.35*Math.sin(tId*2.3);
        idleYaw=clamp(qScan*0.24,-0.38,0.38);
        idleRoll=Math.sin(tId*0.85)*0.07;
        idlePit=Math.sin(tId*1.4)*0.05;
        wingShrug=Math.max(0,Math.sin(tId*0.7))*0.02;
        tailWag=Math.sin(tId*1.5)*0.04;
      }
    }

    const bank=this.bank||0;
    // Туловище дышит/переступает, не шатая жёстко турель!
    const groundTilt=g*(0.26-0.06*Math.min(1,walking)+breath*0.35)+f*0.04+gl*0.02+d*-0.10;
    P.bodyPivot.rotation.x=lerp(P.bodyPivot.rotation.x,groundTilt,Math.min(1,dt*8));
    P.bodyPivot.rotation.z=lerp(P.bodyPivot.rotation.z,sway+weightShift+(f+gl+d)*bank,Math.min(1,dt*10));
    P.bodyPivot.position.y=this.b.root.userData.bodyY+f*0.02+bob+breath*spec.len*0.22;

    // Стабилизация головы при шаге (вперёд-назад как у настоящих птиц) + idle-повороты
    const headBob=walking>0.04?(tinyHop?0:Math.sin(walkPhase*2)*0.11*Math.min(1.2,walking)):0;
    const lookFollowYaw=this.hangarStill?0:this.headLookYaw;
    const lookFollowPit=this.hangarStill?0:this.headLookPitch;
    const totalYaw=g*(clamp(lookFollowYaw*0.45,-0.55,0.55)+idleYaw*0.42);
    P.neckPivot.rotation.x=lerp(P.neckPivot.rotation.x,g*(-0.24+headBob+neckReach)+f*-0.04+gl*-0.02+d*0.20,Math.min(1,dt*9));
    P.neckPivot.rotation.y=lerp(P.neckPivot.rotation.y,totalYaw,Math.min(1,dt*8));
    P.headPivot.rotation.x=lerp(P.headPivot.rotation.x,g*(-0.04-headBob*0.65+idlePit+clamp(lookFollowPit*0.5,-0.45,0.45))+f*(0.08*Math.sin(flapPhase*0.5))+d*0.18*(1-speedNorm),Math.min(1,dt*9));
    P.headPivot.rotation.y=lerp(P.headPivot.rotation.y,g*(clamp(lookFollowYaw*0.55,-0.7,0.7)+idleYaw*0.65),Math.min(1,dt*9));
    P.headPivot.rotation.z=lerp(P.headPivot.rotation.z,g*idleRoll,Math.min(1,dt*8));

    // Моргание глаз каждые ~3.4 сек (микро-сжатие глазных сфер по Y)
    if(P.eyes&&P.eyes.length){
      const cyc=this.blinkT%3.4;
      const eyeSq=(cyc<0.12)?0.18:1.0;
      for(const em of P.eyes)em.scale.y=lerp(em.scale.y,eyeSq,Math.min(1,dt*28));
    }

    // Хвост (+Z): баланс при шаге, лёгкое подёргивание на стоянке
    const walkTail=walking>0.04?Math.sin(walkPhase*2)*0.07*walking:tailWag;
    P.tailPivot.rotation.x=lerp(P.tailPivot.rotation.x,g*(-0.16+walkTail)+f*0.04+gl*0.06+d*-0.08,Math.min(1,dt*9));
    P.tailPivot.rotation.y=lerp(P.tailPivot.rotation.y,walking>0.04?Math.cos(walkPhase)*0.08*walking:0,Math.min(1,dt*8));
    P.tailPivot.scale.set(1+gl*0.22+f*0.1-g*0.18,1,1-g*0.12);

    const flap=Math.sin(flapPhase)*spec.anim.flapAmp;
    const flapLag=Math.sin(flapPhase-0.85)*spec.anim.flapAmp*0.85;
    const glideDih=0.22;

    const yawL=g*1.24+d*0.68;
    const yawR=-yawL;
    P.lwRoot.rotation.y=lerp(P.lwRoot.rotation.y,yawL,Math.min(1,dt*7));
    P.rwRoot.rotation.y=lerp(P.rwRoot.rotation.y,yawR,Math.min(1,dt*7));

    const walkWingPump=walking>0.04?Math.sin(walkPhase)*0.045*walking:wingShrug;
    const leftRoll=f*(-flap)+gl*(-glideDih)+g*(0.24+walkWingPump)+d*0.18+(f+gl+d)*(-bank*0.55);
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

    // Ноги: перенос веса на стоянке, чёткий шаг с коленным подъёмом на ходьбе, поджатие в полёте
    const tuck=f+gl+d;
    const strideScale=tinyHop?0.35:(spec.ground>12?0.88:0.68);
    for(let i=0;i<P.legs.length;i++){
      const leg=P.legs[i],side=i===0?-1:1;
      const ph=tinyHop?walkPhase:(walkPhase+(side<0?0:Math.PI));
      const stride=Math.sin(ph)*strideScale*Math.min(1.25,walking);
      const lift=Math.max(0,Math.cos(ph))*(tinyHop?0.65:0.85)*Math.min(1.25,walking);
      const idleFootTap=(atIdle&&i===1&&spec.ground>14&&Math.sin(tId*1.8)>0.82)?0.18:0;
      leg.hip.rotation.x=lerp(leg.hip.rotation.x,-tuck*1.38+stride+idleFootTap*0.5,Math.min(1,dt*13));
      leg.knee.rotation.x=lerp(leg.knee.rotation.x,tuck*0.22+lift+Math.max(0,-stride)*0.42+idleFootTap,Math.min(1,dt*13));
      leg.foot.rotation.x=lerp(leg.foot.rotation.x,-tuck*0.35-lift*0.58+stride*0.26,Math.min(1,dt*13));
    }

    if(P.crest){
      const open=g*(0.65+crestLift)+f*0.25;
      P.crest.rotation.x=-open*0.42;
    }
    if(P.pouch){
      const gulp=atIdle?(0.06*Math.pow(Math.max(0,Math.sin(tId*1.1)),3)):0;
      P.pouch.scale.y=0.44+gulp+(!atIdle?0.05*Math.sin(flapPhase*0.5):0);
    }
  }
}
