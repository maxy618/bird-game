import * as THREE from 'three';
import { clamp,wrapAngle } from '../engine/MathUtils.js';
import { buildBird } from '../birds/BirdFactory.js';
import { BirdAnimator,POSES } from '../birds/BirdAnimator.js';
import { birdById } from '../birds/BirdSpecs.js';
const _v=new THREE.Vector3(),_v2=new THREE.Vector3(),_q=new THREE.Quaternion(),_m=new THREE.Matrix4(),_UP=new THREE.Vector3(0,1,0);
// ИИ птиц v2.0: воздушный бой + ПЕШИЕ наземные бойцы (groundMode) с походкой и турельным огнём + стелс-обнаружение (unaware).
export class BirdAI{
  constructor(specId,faction,pos,opts={}){
    this.spec=birdById(specId);this.faction=faction;
    this.bird=buildBird(this.spec,faction,{detail:0.78});
    this.bird.setWeapon(opts.weapon||this.spec.weapons[0]?.kind||'burst',opts.rocket||this.spec.loadout?.rockets?.[0]?.kind);
    this.animator=new BirdAnimator(this.bird);
    this.mesh=this.bird.root;
    {let sh=0;this.mesh.traverse(o=>{if(o.isMesh)o.castShadow=(sh++<3);});}
    this.mesh.position.copy(pos);
    this.pos=pos.clone();this.vel=new THREE.Vector3(0,0,26);
    this.yaw=opts.yaw||0;this.hp=Math.round(80+this.spec.armor*2.2);this.maxHp=this.hp;
    this.name=opts.name||this.spec.name;this.role=opts.role||'enemy';
    this.groundMode=!!opts.groundMode;
    this.unaware=!!opts.unaware;
    this.state=this.groundMode?'GROUND_PATROL':'PATROL';
    this.stateT=0;this.fireCd=1+Math.random()*2;this.burst=0;
    this.center=opts.center?opts.center.clone():pos.clone();
    this.restTarget=opts.restTarget?opts.restTarget.clone():null;
    this.dead=false;this.radius=Math.max(1.6,this.spec.len*2.2);
    this.flapPhase=Math.random()*10;this.walkPhase=Math.random()*10;
    this.speed=this.groundMode?(this.spec.ground||6):this.spec.cruise/3.6;
    this.onShoot=null;this.onWarn=null;this.onAlert=null;
    this.warnMesh=new THREE.Mesh(new THREE.SphereGeometry(1.6,10,8),
      new THREE.MeshBasicMaterial({color:0xff2222,wireframe:true,transparent:true,opacity:0.9}));
    this.warnMesh.visible=false;this.mesh.add(this.warnMesh);
    this.warnMesh.position.set(0,this.spec.len*0.4,-this.spec.len*0.8);
    this.kamikaze=opts.kamikaze||false;this.diff=opts.diff||{aggro:1,turnMul:1};
    this.restTimer=0;this.shootCd=0;this.stun=0;
    this.getWorldPos=()=>this.pos;
  }
  setState(s){this.state=s;this.stateT=0;this.warnMesh.visible=(s==='ATTACK_RUN'||s==='GROUND_FIRE');}
  alert(){
    if(!this.unaware)return;
    this.unaware=false;
    if(this.onAlert)this.onAlert(this);
  }
  update(dt,ctx){
    if(this.dead)return;
    this.stateT+=dt;
    this.shootCd-=dt;
    const playerPos=ctx.playerPos;
    const distP=this.pos.distanceTo(playerPos);

    // Стелс-проверка для тыловых отрядов: в тылу (>120° от носа бота или на малой высоте <44м) не видят игрока!
    if(this.unaware&&this.role==='enemy'&&ctx.stealthOpen){
      const lowAlt=(playerPos.y-(ctx.groundFn?ctx.groundFn(playerPos.x,playerPos.z):0))<44;
      _v2.copy(playerPos).sub(this.pos).normalize();
      const lookDir=_v.set(Math.sin(this.yaw),0,-Math.cos(this.yaw));
      const inCone=lookDir.dot(_v2)>0.52&&distP<(lowAlt?95:210);
      if(inCone&&!ctx.playerStealth){
        this.alert();
      }
    }

    if(this.groundMode){
      // Пеший боец-птица: ходит по земле вокруг опорного пункта и стреляет с турели/головы
      const tp=this.role==='ally'?ctx.allyTarget:(this.unaware?null:playerPos);
      const tgt=_v.set(this.center.x+Math.cos(this.stateT*0.35+this.radius)*18,this.center.y,this.center.z+Math.sin(this.stateT*0.35+this.radius)*18);
      if(tp&&this.pos.distanceTo(tp)<380){
        if(this.state!=='GROUND_FIRE')this.setState('GROUND_FIRE');
        const dirToTgt=_v2.copy(tp).sub(this.pos);
        const targetYaw=Math.atan2(dirToTgt.x,-dirToTgt.z);
        const pitch=clamp(Math.atan2(dirToTgt.y,Math.max(1,Math.hypot(dirToTgt.x,dirToTgt.z))),-0.5,0.85);
        this.yaw+=wrapAngle(targetYaw-this.yaw)*Math.min(1,dt*3.5);
        const tur=this.bird.parts.mount?.getObjectByName('turret');
        if(tur){tur.rotation.y=0;tur.rotation.x=pitch;}
        this.animator.setHeadLook(0,pitch);
        if(this.stun<=0&&this.shootCd<=0){
          this.shootCd=this.role==='ally'?0.95:(1.35/(this.diff?.aggro||1));
          if(this.onShoot)this.onShoot(this);
        }
        this.speed=0;
      }else{
        if(this.state!=='GROUND_PATROL')this.setState('GROUND_PATROL');
        const dx=tgt.x-this.pos.x,dz=tgt.z-this.pos.z,d=Math.hypot(dx,dz);
        if(d>2){
          const wy=Math.atan2(dx,-dz);
          this.yaw+=wrapAngle(wy-this.yaw)*Math.min(1,dt*4);
          this.speed=Math.min(this.spec.ground||6,5.5);
          this.pos.x+=(dx/d)*this.speed*dt;
          this.pos.z+=(dz/d)*this.speed*dt;
          this.walkPhase+=dt*this.speed*3.2;
        }else this.speed=0;
      }
      if(this.stun>0)this.stun-=dt;
      const gy=ctx.groundFn?ctx.groundFn(this.pos.x,this.pos.z):0;
      this.pos.y=gy;
      this.vel.set(Math.sin(this.yaw)*this.speed,0,-Math.cos(this.yaw)*this.speed);
      this.mesh.position.copy(this.pos);
      this.mesh.rotation.set(0,this.yaw,0);
      this.animator.setPose(POSES.GROUNDED);
      this.animator.update(dt,0,this.walkPhase,clamp(this.speed/6,0,1),0.75);
      this.mesh.updateMatrixWorld(true);
      return;
    }

    this.flapPhase+=dt*this.spec.anim.flapFreq*4*(this.state==='LAND_REST'?0.3:1);
    let target=_v.copy(this.center);target.y+=40+Math.sin(this.stateT*0.5)*10;
    let desiredSpeed=this.spec.cruise/3.6;
    if(this.stun>0){this.stun-=dt;desiredSpeed*=0.35;}
    const patrolTarget=this.role==='ally'?ctx.allyTarget:playerPos;
    switch(this.state){
      case 'PATROL':
        target.set(this.center.x+Math.cos(this.stateT*0.25)*140,this.center.y+55,this.center.z+Math.sin(this.stateT*0.25)*140);
        if(!this.unaware&&patrolTarget&&this.pos.distanceTo(patrolTarget)<440)this.setState('APPROACH');
        break;
      case 'APPROACH':
        if(!patrolTarget){this.setState('PATROL');break;}
        target.copy(patrolTarget);target.y+=14;
        if(this.pos.distanceTo(patrolTarget)<210)this.setState('ATTACK_RUN');
        else if(this.pos.distanceTo(patrolTarget)>620)this.setState('PATROL');
        break;
      case 'ATTACK_RUN':
        if(!patrolTarget){this.setState('PATROL');break;}
        target.copy(patrolTarget);
        if(this.stateT>0.5&&this.shootCd<=0){
          this.shootCd=0.20/(this.diff?.aggro||1);this.burst++;
          if(this.onShoot)this.onShoot(this);
          if(this.burst>=6){this.burst=0;this.shootCd=1.8/(this.diff?.aggro||1);this.setState('EVADE');
            if(this.onWarn)this.onWarn(this);}
        }
        if(this.pos.distanceTo(patrolTarget)>340)this.setState('EVADE');
        break;
      case 'EVADE':
        target.copy(this.pos);target.x+=Math.cos(this.yaw+2.4)*180;target.y+=90;target.z+=Math.sin(this.yaw+2.4)*180;
        desiredSpeed*=1.25;
        if(this.stateT>2.2){
          if(this.hp<this.maxHp*0.45&&this.restTarget)this.setState('LAND_REST');
          else this.setState('PATROL');
        }
        break;
      case 'LAND_REST':{
        const rt=this.restTarget||this.center;
        target.set(rt.x,(rt.y||(ctx.groundFn?ctx.groundFn(rt.x,rt.z):0))+4,rt.z);
        desiredSpeed*=0.5;
        if(this.pos.distanceTo(target)<9){
          this.state='RESTING';this.restTimer=4;
        }
        break;}
      case 'RESTING':
        this.hp=Math.min(this.maxHp,this.hp+dt*9);
        this.restTimer-=dt;
        target.copy(this.pos);
        if(this.restTimer<=0)this.setState('PATROL');
        break;
    }
    if(this.kamikaze&&!this.unaware&&this.hp<this.maxHp*0.35&&this.state!=='KAMIKAZE'&&this.state!=='RESTING')this.setState('KAMIKAZE');
    if(this.state==='KAMIKAZE'){
      target.copy(playerPos);desiredSpeed=this.spec.max/3.6*1.05;
    }
    _v2.copy(target).sub(this.pos);
    const horiz=Math.atan2(_v2.x,-_v2.z);
    const pitch=clamp(Math.atan2(_v2.y,Math.max(Math.hypot(_v2.x,_v2.z),1)),-0.9,0.9);
    const desiredYaw=horiz;
    const dy=wrapAngle(desiredYaw-this.yaw);
    this.yaw+=clamp(dy,-dt*clamp(this.spec.turn/60,0.5,1.8),dt*clamp(this.spec.turn/60,0.5,1.8));
    _v2.set(Math.sin(this.yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(this.yaw)*Math.cos(pitch));
    _m.lookAt(_v.set(0,0,0),_v2,_UP);
    _q.setFromRotationMatrix(_m);
    this.mesh.quaternion.slerp(_q,Math.min(1,dt*3));
    this.speed+=(desiredSpeed-this.speed)*Math.min(1,dt*1.4);
    const gy=Math.max(ctx.groundFn?ctx.groundFn(this.pos.x,this.pos.z):0,(ctx.waterY??-99)+3.5);
    if(this.state!=='RESTING'){
      this.vel.copy(_v2).multiplyScalar(this.speed);
      if(this.pos.y<gy+3.5&&this.state!=='LAND_REST')this.vel.y=Math.max(this.vel.y,4);
      this.pos.addScaledVector(this.vel,dt);
      {const cdx=this.pos.x-this.center.x,cdz=this.pos.z-this.center.z,crr=Math.hypot(cdx,cdz);if(crr>2600){const k=2600/crr;this.pos.x=this.center.x+cdx*k;this.pos.z=this.center.z+cdz*k;}const wrr=Math.hypot(this.pos.x,this.pos.z);if(wrr>7000){const k=7000/wrr;this.pos.x*=k;this.pos.z*=k;}}
      this.mesh.position.copy(this.pos);
      this.animator.setPose(this.state==='ATTACK_RUN'&&this.vel.y<-6?POSES.DIVE:POSES.FLIGHT);
    }else{
      const g2=ctx.groundFn?ctx.groundFn(this.pos.x,this.pos.z):0;
      this.pos.y=g2;this.mesh.position.copy(this.pos);
      this.mesh.rotation.set(0,this.yaw,0);
      this.animator.setPose(POSES.GROUNDED);
    }
    this.animator.update(dt,this.flapPhase,0,0.6,0.75);
    this.mesh.updateMatrixWorld(true);
  }
  damage(amount,fromPos){
    if(this.dead)return 0;
    this.hp-=amount;
    if(this.hp<=0)this.dead=true;
    return amount;
  }
  muzzlePos(out){
    out.copy(this.pos);
    if(this.groundMode){
      out.y+=this.spec.len*0.45;
      _v.set(Math.sin(this.yaw),0,-Math.cos(this.yaw));
    }else{
      _v.set(0,0,-1).applyQuaternion(this.mesh.quaternion);
    }
    out.addScaledVector(_v,this.spec.len*0.9);
    return out;
  }
  dispose(scene){scene.remove(this.mesh);}
}
export const RADIO_PHRASES={
  wagner:['Вагнер-один, работаем по цели!','Цель на курсе, заходим плотно.','Открываю огонь по квадрату!','Держу сопровождение цели.'],
  ru:['Гроза-один, цель на курсе!','Подтверждаю боевой заход.','Воздух прикрыт, работаем по броне.'],
  ukr:['Сокол-два, цель в секторе!','Работаем чётко по квадрату.','Наводим удар по координатам.'],
  magyar:['Птахи Мадяра, цель захвачена!','Наводим огонь по технике в квадрате.'],
  sso:['Фантом-два, работаю скрытно на курсе.','Сектор под наблюдением, открываю огонь.'],
  africa:['Саванна-один, держим строй!','Выходим на цель над пустыней.','Рубеж под контролем, атака!'],
  usa:['EAGLE-02, engaging hostile target!','Weapons free, tracking bandit on vector.'],
  usmc:['DEVIL-DOG, diving hot on armor!','Rolling in, cleared hot!'],
  nato:['EU-TAC-2, intercepting hostile flight!','Tracking radar lock, engaging!'],
  de:['LUFTWAFFE-2, Ziel erfasst, greife an!'],
  uk:['RAF-TORNADO, tally target, engaging!'],
  tuareg:['Азавад, перехватить вражеский борт!'],
  isis:['Внимание, враг в воздухе!','Огонь из всех стволов, сбить!','Блокируем сектор ПВО!']
};
