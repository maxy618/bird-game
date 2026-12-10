import * as THREE from 'three';
import { clamp,wrapAngle } from '../engine/MathUtils.js';
import { buildBird,buildWeaponMount } from './BirdFactory.js';
import { BirdAnimator,POSES } from './BirdAnimator.js';
import { birdById } from './BirdSpecs.js';
import { solidMaterial } from './FeatherMaterial.js';
const _v=new THREE.Vector3(),_v2=new THREE.Vector3(),_q=new THREE.Quaternion(),_m=new THREE.Matrix4(),_UP=new THREE.Vector3(0,1,0);
function M(c,r=0.5,m=0.6){return new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,transparent:false});}
// Боссы §2.6: уникальные модели, уязвимые узлы, фазы, маршрутизация урона.
export class Boss{
  constructor(kind,anchor){
    this.kind=kind;this.anchor=anchor.clone();this.pos=anchor.clone();this.pos.y+=160;
    const specId=kind==='valkyria'?'kondor':'fregat';
    this.spec=birdById(specId);
    this.bird=buildBird(this.spec,'isis');
    this.scale=kind==='valkyria'?7:6.2; // размах ~22 м у «Валькирии»
    this.mesh=this.bird.root;this.mesh.scale.setScalar(this.scale);
    this.animator=new BirdAnimator(this.bird);
    this.nodes=[];this.hp=kind==='valkyria'?5200:4600;this.maxHp=this.hp;
    this.phase=1;this.state='APPROACH';this.stateT=0;this.yaw=0;this.speed=kind==='valkyria'?52:44;
    this.vel=new THREE.Vector3(0,0,40);this.dead=false;this.fireCd=2;this.flap=0;
    this.onFire=null;this.onShockwave=null;this.onPhase=null;
    this.buildBossExtras();
    this.getWorldPos=()=>this.pos;
  }
  addNode(id,name,mesh,kind,radius){
    this.nodes.push({id,name,mesh,kind,hp:kind==='core'?this.maxHp:900,maxHp:kind==='core'?this.maxHp:900,
      radius,dead:false,ownerId:this.id||'boss'});
  }
  buildBossExtras(){
    const fac=M(0x2c2e33,0.5,0.65),steel=M(0x6a7076,0.4,0.75),plate=M(0x3c4048,0.55,0.6);
    const glow=(c,i=2.4)=>new THREE.MeshStandardMaterial({color:0x110a04,emissive:c,emissiveIntensity:i,transparent:false});
    const parts=this.bird.parts;
    this.engineFlames=[];
    if(this.kind==='valkyria'){
      // бронеплиты на теле и крыльях
      for(const s of[-1,1]){
        const p=parts[s<0?'lwRoot':'rwRoot'];
        const plateM=new THREE.Mesh(new THREE.BoxGeometry(this.spec.len*0.5,0.04,this.spec.len*0.42),plate);
        plateM.position.set(s*this.spec.len*0.55,0.1,this.spec.len*0.05);plateM.castShadow=true;p.add(plateM);
        const engine=new THREE.Group();engine.position.set(s*this.spec.len*0.55,-this.spec.len*0.24,-this.spec.len*0.1);p.add(engine);
        const nacelle=new THREE.Mesh(new THREE.CylinderGeometry(this.spec.len*0.11,this.spec.len*0.14,this.spec.len*0.7,12),fac);
        nacelle.rotation.x=Math.PI/2;nacelle.castShadow=true;engine.add(nacelle);
        const flame=new THREE.Mesh(new THREE.ConeGeometry(this.spec.len*0.08,this.spec.len*0.5,10),
          new THREE.MeshStandardMaterial({color:0x220d00,emissive:0xff8a2a,emissiveIntensity:3,transparent:false}));
        flame.rotation.x=Math.PI/2;flame.position.z=this.spec.len*0.55;engine.add(flame);this.engineFlames.push(flame);
        this.addNode(s<0?'engL':'engR',s<0?'Левый двигатель':'Правый двигатель',engine,'engine',this.spec.len*0.55*this.scale);
      }
      // турели на спине
      for(const s of[-1,1]){
        const tur=new THREE.Group();tur.position.set(s*this.spec.len*0.3,this.spec.len*0.34,this.spec.len*0.18);parts.bodyPivot.add(tur);
        const dome=new THREE.Mesh(new THREE.SphereGeometry(this.spec.len*0.12,12,9),steel);dome.castShadow=true;tur.add(dome);
        const barrel=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.045,this.spec.len*0.55,8),steel);
        barrel.rotation.x=Math.PI/2;barrel.position.set(0,0.02,-this.spec.len*0.3);tur.add(barrel);
        const eye=new THREE.Mesh(new THREE.SphereGeometry(this.spec.len*0.04,8,6),glow(0xff3322));
        eye.position.set(0,0.05,-this.spec.len*0.12);tur.add(eye);
        this.addNode(s<0?'turL':'turR',s<0?'Левая турель':'Правая турель',tur,'turret',this.spec.len*0.5*this.scale);
        tur.userData.barrelTip=new THREE.Object3D();tur.userData.barrelTip.position.set(0,0.02,-this.spec.len*0.6);tur.add(tur.userData.barrelTip);
        (this.turrets=this.turrets||[]).push(tur);
      }
      const core=new THREE.Mesh(new THREE.SphereGeometry(this.spec.len*0.2,16,12),glow(0xff5522,3));
      core.position.set(0,-this.spec.len*0.28,-this.spec.len*0.18);parts.bodyPivot.add(core);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(this.spec.len*0.26,this.spec.len*0.035,8,24),steel);
      ring.position.copy(core.position);parts.bodyPivot.add(ring);
      this.coreRing=ring;
      this.addNode('core','Ядро',core,'core',this.spec.len*0.62*this.scale);
      // глаза-прожекторы на черепе
      const headR=this.spec.len*0.165*(this.spec.anat.headScale||1);
      for(const s of[-1,1]){
        const eye=new THREE.Mesh(new THREE.SphereGeometry(headR*0.28,10,8),glow(0xffdd66,3.2));
        eye.position.set(s*headR*0.68,headR*0.20,-headR*0.56);
        parts.headPivot.add(eye);
      }
    }else{
      // фрегат-дредноут: палуба с контейнерами, радарная башня, боковые двигатели
      const deck=new THREE.Mesh(new THREE.BoxGeometry(this.spec.len*0.75,0.06,this.spec.len*1.1),plate);
      deck.position.set(0,this.spec.len*0.34,this.spec.len*0.05);deck.castShadow=true;parts.bodyPivot.add(deck);
      for(let i=0;i<4;i++){
        const c=new THREE.Mesh(new THREE.BoxGeometry(this.spec.len*0.3,this.spec.len*0.12,this.spec.len*0.2),M([0xb0483a,0x3a6ea8,0x3a8a5a,0xc8a03c][i],0.6,0.4));
        c.position.set((i%2?1:-1)*this.spec.len*0.2,this.spec.len*0.44,-this.spec.len*0.25+Math.floor(i/2)*this.spec.len*0.4);
        c.castShadow=true;parts.bodyPivot.add(c);
      }
      const tower=new THREE.Group();tower.position.set(0,this.spec.len*0.45,-this.spec.len*0.35);parts.bodyPivot.add(tower);
      const mast=new THREE.Mesh(new THREE.CylinderGeometry(this.spec.len*0.05,this.spec.len*0.09,this.spec.len*0.55,8),fac);mast.castShadow=true;tower.add(mast);
      const radarBar=new THREE.Mesh(new THREE.BoxGeometry(this.spec.len*0.7,0.05,this.spec.len*0.08),M(0xc8ccd2,0.4,0.5));
      radarBar.position.y=this.spec.len*0.3;tower.add(radarBar);this.radarBar=radarBar;parts.bodyPivot.userData.bossRadar=radarBar;
      for(const s of[-1,1]){
        const eng=new THREE.Group();eng.position.set(s*this.spec.len*0.6,-this.spec.len*0.2,-this.spec.len*0.05);parts[s<0?'lwRoot':'rwRoot'].add(eng);
        const nac=new THREE.Mesh(new THREE.CylinderGeometry(this.spec.len*0.1,this.spec.len*0.13,this.spec.len*0.62,12),fac);
        nac.rotation.x=Math.PI/2;nac.castShadow=true;eng.add(nac);
        const flame=new THREE.Mesh(new THREE.ConeGeometry(this.spec.len*0.07,this.spec.len*0.42,10),
          new THREE.MeshStandardMaterial({color:0x220d00,emissive:0x66ccff,emissiveIntensity:3,transparent:false}));
        flame.rotation.x=Math.PI/2;flame.position.z=this.spec.len*0.5;eng.add(flame);this.engineFlames.push(flame);
        this.addNode(s<0?'engL':'engR',s<0?'Левый двигатель':'Правый двигатель',eng,'engine',this.spec.len*0.5*this.scale);
        const tur=new THREE.Group();tur.position.set(s*this.spec.len*0.42,this.spec.len*0.42,this.spec.len*0.32);parts.bodyPivot.add(tur);
        const dome=new THREE.Mesh(new THREE.SphereGeometry(this.spec.len*0.11,12,9),steel);dome.castShadow=true;tur.add(dome);
        const barrel=new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.045,this.spec.len*0.5,8),steel);
        barrel.rotation.x=Math.PI/2;barrel.position.set(0,0.02,-this.spec.len*0.28);tur.add(barrel);
        tur.userData.barrelTip=new THREE.Object3D();tur.userData.barrelTip.position.set(0,0.02,-this.spec.len*0.55);tur.add(tur.userData.barrelTip);
        (this.turrets=this.turrets||[]).push(tur);
        this.addNode(s<0?'turL':'turR',s<0?'Левая турель':'Правая турель',tur,'turret',this.spec.len*0.48*this.scale);
      }
      const core=new THREE.Mesh(new THREE.SphereGeometry(this.spec.len*0.19,16,12),glow(0x66ccff,3));
      core.position.set(0,-this.spec.len*0.3,-this.spec.len*0.22);parts.bodyPivot.add(core);
      this.addNode('core','Ядро авианосца',core,'core',this.spec.len*0.6*this.scale);
    }
    this.bird.setWeapon('rocket');
  }
  setState(s){this.state=s;this.stateT=0;}
  update(dt,ctx){
    if(this.dead)return;
    this.stateT+=dt;this.flap+=dt*2.2;
    const pp=ctx.playerPos;const dist=this.pos.distanceTo(pp);
    const frac=this.hp/this.maxHp;
    const newPhase=frac>0.66?1:frac>0.33?2:3;
    if(newPhase!==this.phase){this.phase=newPhase;if(this.onPhase)this.onPhase(newPhase);}
    let target=_v.copy(this.anchor);target.y+=150;
    let speed=this.speed*(1+(this.phase-1)*0.18);
    switch(this.state){
      case 'APPROACH':
        target.copy(pp);target.y+=36;
        if(dist<280)this.setState('STRAFE');
        break;
      case 'STRAFE':{
        const a=this.stateT*0.42;
        target.set(pp.x+Math.cos(a)*240,pp.y+48+Math.sin(this.stateT*0.75)*14,pp.z+Math.sin(a)*240);
        this.fireCd-=dt;
        if(this.fireCd<=0){this.fireCd=this.phase===3?1.1:1.7;this.fireTurret(pp);}
        if(this.stateT>7)this.setState('DIVE');
        break;}
      case 'DIVE':
        target.copy(pp);speed*=1.45;
        if(dist<64)this.setState('CLIMB');
        break;
      case 'CLIMB':
        target.copy(this.pos);target.y+=240;target.x+=Math.cos(this.yaw)*280;target.z+=-Math.sin(this.yaw)*280;
        if(this.stateT>2.6)this.setState(this.phase===3?'LAND':'STRAFE');
        break;
      case 'LAND':{
        const gy=ctx.groundFn(this.anchor.x,this.anchor.z);
        target.set(this.anchor.x,gy+this.spec.len*this.scale*0.9,this.anchor.z);
        speed*=0.55;
        if(this.pos.distanceTo(target)<14){
          this.pos.copy(target);this.mesh.position.copy(this.pos);
          if(this.onShockwave)this.onShockwave(this.pos.clone(),52);
          this.setState('TAKEOFF');
        }
        break;}
      case 'TAKEOFF':
        target.copy(this.pos);target.y+=220;
        if(this.stateT>2.2)this.setState('APPROACH');
        break;
    }
    if(this.state!=='LAND'||this.pos.distanceTo(target)>14){
      _v2.copy(target).sub(this.pos);
      const desiredYaw=Math.atan2(_v2.x,-_v2.z);
      const dy=wrapAngle(desiredYaw-this.yaw);
      this.yaw+=clamp(dy,-dt*0.85,dt*0.85);
      const pitch=clamp(Math.atan2(_v2.y,Math.max(Math.hypot(_v2.x,_v2.z),1)),-0.75,0.75);
      _v2.set(Math.sin(this.yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(this.yaw)*Math.cos(pitch));
      _m.lookAt(_v.set(0,0,0),_v2,_UP);
      _q.setFromRotationMatrix(_m);
      this.mesh.quaternion.slerp(_q,Math.min(1,dt*2.2));
      this.vel.copy(_v2).multiplyScalar(speed);
      this.pos.addScaledVector(this.vel,dt);
      this.mesh.position.copy(this.pos);
      this.mesh.updateMatrixWorld(true);
    }
    if(this.coreRing)this.coreRing.rotation.z+=dt*2.4;
    if(this.radarBar)this.radarBar.rotation.y+=dt*1.8;
    for(const f of this.engineFlames)f.scale.set(1,1+Math.sin(this.flap*7)*0.25,1);
    this.animator.setPose(this.state==='DIVE'?POSES.DIVE:this.state==='LAND'||this.state==='TAKEOFF'?POSES.GLIDE:POSES.FLIGHT);
    this.animator.update(dt,this.flap,0,0.7);
    this.mesh.updateMatrixWorld(true);
  }
  fireTurret(targetPos){
    if(!this.onFire||!this.turrets)return;
    for(const tur of this.turrets){
      const node=this.nodes.find(n=>n.mesh===tur);
      if(node&&node.dead)continue;
      tur.userData.barrelTip.getWorldPosition(_v);
      this.onFire({from:_v.clone(),target:targetPos.clone(),boss:this});
    }
  }
  nodeWorldPos(node,out){return node.mesh.getWorldPosition(out);}
  damageNode(node,amount){
    if(node.dead)return 0;
    node.hp-=amount;
    if(node.kind!=='core')this.hp-=amount*0.55; // узлы кормят общий HP частично
    if(node.hp<=0){
      node.dead=true;node.mesh.traverse(o=>{if(o.isMesh&&o.material&&o.material.emissive)o.material.emissiveIntensity=0.15;});
      if(node.kind==='core'){this.hp=0;this.dead=true;}
    }
    if(this.hp<=0)this.dead=true;
    return amount;
  }
  damage(amount){ // общий урон по телу: 35% эффективности — босса бьют через узлы
    if(this.dead)return 0;
    this.hp-=amount*0.35;
    if(this.hp<=0)this.dead=true;
    return amount;
  }
}
export const BOSS_DEFS={
  valkyria:{name:'ВАЛЬКИРИЯ',title:'22-метровый кибер-кондор'},
  frigate:{name:'ДРЕДНОУТ',title:'Фрегат-авианосец'}
};
