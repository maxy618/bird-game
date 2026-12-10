import * as THREE from 'three';
import { clamp,wrapAngle } from '../engine/MathUtils.js';
import { factionMarkMesh } from '../birds/FeatherMaterial.js';
// Техника v2.0: танки, БМП, ЗСУ «Шилка» (aa), Град, Техничка, Вертолёт, Джет, Катера + СОЮЗНЫЕ колонны наступления!
const _v=new THREE.Vector3(),_v2=new THREE.Vector3(),_vt=new THREE.Vector3();
function M(c,r=0.75,m=0.35){return new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,transparent:false,opacity:1,depthWrite:true});}
function box(p,w,h,d,mat,x,y,z,rx=0,ry=0,rz=0){const ms=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);ms.position.set(x,y,z);ms.rotation.set(rx,ry,rz);ms.castShadow=true;ms.receiveShadow=true;p.add(ms);return ms;}
function cyl(p,r1,r2,h,mat,x,y,z,rx=0,ry=0,rz=0,seg=12){const ms=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,seg),mat);ms.position.set(x,y,z);ms.rotation.set(rx,ry,rz);ms.castShadow=true;p.add(ms);return ms;}
const CAMO={wagner:0x4a4a38,ru:0x55604a,ukr:0x6a6a55,africa:0x9a8462,isis:0x2e2a26};
const MARKCSS={wagner:'#ff5a3c',ru:'#5aa8ff',ukr:'#ffd24d',africa:'#c9a35c',isis:'#9a9a9a'};
function addMarks(g,faction,type){
  const css=MARKCSS[faction]||MARKCSS.isis;
  const side=(x,y,z,s,ry=0)=>{const m=factionMarkMesh(faction,css,s);m.position.set(x,y,z);m.rotation.y=ry;g.add(m);};
  if(type==='tank'||type==='aa'){for(const s of[-1,1])side(0.4,2.1,s*1.72,1.5,s>0?0:Math.PI);const top=factionMarkMesh(faction,css,1.1);top.position.set(-0.6,4.62,0);top.rotation.x=-Math.PI/2;g.add(top);}
  else if(type==='bmp'){for(const s of[-1,1])side(-0.6,2.0,s*1.52,1.3,s>0?0:Math.PI);const top=factionMarkMesh(faction,css,1.0);top.position.set(-0.6,3.85,0);top.rotation.x=-Math.PI/2;g.add(top);}
  else if(type==='grad'){for(const s of[-1,1])side(-1.4,2.0,s*1.32,1.4,s>0?0:Math.PI);}
  else if(type==='technical'){for(const s of[-1,1])side(-1.6,1.7,s*1.12,1.2,s>0?0:Math.PI);}
  else if(type==='heli'){for(const s of[-1,1])side(-1.2,3.5,s*2.42,2.0,s>0?0:Math.PI);side(-12.6,4.6,0.18,1.4,0);}
  else if(type==='jet'){for(const s of[-1,1]){const m=factionMarkMesh(faction,css,2.2);m.position.set(-6.4,4.4,s*1.32);m.rotation.y=s>0?0:Math.PI;m.rotation.y+=s*0.25;g.add(m);}for(const s of[-1,1])side(-1.2,2.35,s*5.4,1.8,s>0?0:Math.PI);}
  else if(type==='boat'){for(const s of[-1,1])side(0,1.2,s*2.22,1.7,s>0?0:Math.PI);}
  else if(type==='corvette'){for(const s of[-1,1])side(-1.4,3.2,s*1.52,2.6,s>0?0:Math.PI);}
}
export const VEHICLE_HP={tank:400,bmp:240,aa:210,grad:220,technical:140,heli:300,jet:260,boat:260,corvette:480};
export const VEHICLE_NAMES={tank:'Танк',bmp:'БМП',aa:'ЗСУ «Шилка»',grad:'РСЗО «Град»',technical:'Техничка с ДШК',heli:'Вертолёт',jet:'Истребитель',boat:'Речной катер',corvette:'Корабль ПВО'};
export function buildVehicle(type,faction='isis'){
  const g=new THREE.Group();const camo=M(CAMO[faction]||CAMO.isis,0.72,0.35);
  const dark=M(0x22242a,0.7,0.4),glass=M(0x16222e,0.18,0.6),steel=M(0x6a7076,0.4,0.75);
  const ud={type,faction,group:g,turret:null,barrelPivot:null,barrelTip:null,rotor:null,tailRotor:null,wheels:[],radar:null,radius:type==='corvette'?14:type==='jet'?9:type==='boat'?7.5:type==='heli'?7:5.2};
  if(type==='tank'){
    box(g,7.5,2.2,3.4,camo,0,1.9,0);
    box(g,2.2,0.5,3.3,camo,4.1,2.2,0,0,0,-0.5);
    for(const s of[-1,1]){
      box(g,8.2,1.4,0.8,dark,0,1.1,s*1.85);
      for(let i=0;i<6;i++)ud.wheels.push(cyl(g,0.62,0.62,0.35,steel,-3.4+i*1.4,0.7,s*2.05,Math.PI/2));
      for(let i=0;i<5;i++)box(g,1,0.5,0.25,camo,-2.8+i*1.4,3.15,s*1.72,0,0,s*0.12);
    }
    const turret=new THREE.Group();turret.position.set(0.4,3.4,0);g.add(turret);ud.turret=turret;
    const tb=cyl(turret,1.9,2.3,3.6,camo,0,0.7,0);tb.scale.z=0.82;
    box(turret,2.4,1,3,camo,0,1.1,0);
    const bp=new THREE.Group();bp.position.set(1.6,0.95,0);turret.add(bp);ud.barrelPivot=bp;
    cyl(bp,0.13,0.17,6.4,steel,3.2,0,0,0,0,Math.PI/2,10);
    cyl(bp,0.24,0.24,1.1,steel,5.6,0,0,0,0,Math.PI/2,10);
    const tip=new THREE.Object3D();tip.position.set(6.6,0,0);bp.add(tip);ud.barrelTip=tip;
    for(let i=0;i<3;i++)cyl(turret,0.16,0.16,0.9,dark,-1.4+i*0.5,1.5,1.4,Math.PI/2.6);
    cyl(turret,0.02,0.03,4.4,dark,-1.2,3.2,0.8,0,0,0.2,5);
    box(g,1.6,1.2,2.6,camo,-4.4,1.8,0);
    for(const s of[-1,1])cyl(g,0.42,0.42,1.8,steel,-4.6,2.6,s*0.9,0,0,Math.PI/2,10);
    for(const s of[-1,1])box(g,0.25,0.3,0.5,M(0xffe9a8,0.3,0.2),3.9,2.4,s*1.1);
  }else if(type==='aa'){
    // ЗСУ «Шилка»: бронекорпус + 4 счетверённые 23-мм пушки + вращающаяся РЛС-тарелка
    box(g,7.2,1.9,3.2,camo,0,1.8,0);
    for(const s of[-1,1]){
      box(g,7.8,1.2,0.75,dark,0,1.0,s*1.75);
      for(let i=0;i<6;i++)ud.wheels.push(cyl(g,0.58,0.58,0.32,steel,-3.2+i*1.3,0.65,s*1.92,Math.PI/2));
    }
    const turret=new THREE.Group();turret.position.set(0.1,3.0,0);g.add(turret);ud.turret=turret;
    box(turret,3.2,1.3,2.8,camo,0,0.65,0);
    const dish=new THREE.Group();dish.position.set(-1.1,1.65,0);turret.add(dish);ud.radar=dish;
    const cone=cyl(dish,0.95,0.22,0.5,steel,0,0.45,0,0,0,Math.PI/2-0.35,12);cone.rotation.y=0.4;
    const bp=new THREE.Group();bp.position.set(1.3,0.75,0);bp.rotation.z=0.32;turret.add(bp);ud.barrelPivot=bp;
    for(const iz of[-0.46,-0.16,0.16,0.46]){
      cyl(bp,0.065,0.08,3.6,steel,1.8,0,iz,0,0,Math.PI/2,7);
    }
    const tip=new THREE.Object3D();tip.position.set(3.8,0,0);bp.add(tip);ud.barrelTip=tip;
  }else if(type==='bmp'){
    box(g,8.6,1.9,3,camo,0,1.7,0);
    box(g,3.4,0.9,2.8,camo,3.2,2.7,0,0,0,-0.35);
    for(const s of[-1,1]){box(g,9,1.2,0.7,dark,0,0.95,s*1.65);
      for(let i=0;i<6;i++)ud.wheels.push(cyl(g,0.58,0.58,0.3,steel,-3.6+i*1.5,0.6,s*1.8,Math.PI/2));}
    const turret=new THREE.Group();turret.position.set(-0.6,3,0);g.add(turret);ud.turret=turret;
    cyl(turret,0.9,1.5,1.4,camo,0,0.7,0,0,0,0,10);
    const bp=new THREE.Group();bp.position.set(1.1,0.9,0);turret.add(bp);ud.barrelPivot=bp;
    cyl(bp,0.09,0.11,4.6,steel,2.3,0,0,0,0,Math.PI/2,8);
    const tip=new THREE.Object3D();tip.position.set(4.8,0,0);bp.add(tip);ud.barrelTip=tip;
    box(turret,1.6,0.4,1.2,dark,-1,1.2,0);
    cyl(turret,0.13,0.13,1.7,steel,-1.6,1.3,0,0,0,Math.PI/2.4,8);
    cyl(turret,0.02,0.03,3.4,dark,0.6,2.8,-0.8,0,0,-0.15,5);
  }else if(type==='grad'){
    box(g,3.4,2.4,2.5,camo,3.4,2.2,0);
    box(g,2.2,1.3,2.3,glass,4.1,3,0);
    box(g,6.4,1.5,2.6,camo,-1.4,1.9,0);
    for(const s of[-1,1])for(const wx of[3.4,-1.2,-3.4])ud.wheels.push(cyl(g,0.75,0.75,0.5,dark,wx,0.75,s*1.5,Math.PI/2));
    const pack=new THREE.Group();pack.position.set(-2.4,3.4,0);g.add(pack);ud.turret=pack;
    const tubeMat=M(0x3c4046,0.5,0.6);
    for(let r=0;r<4;r++)for(let c=0;c<10;c++)cyl(pack,0.21,0.21,4.6,tubeMat,2.1,-0.75+r*0.5,-2.1+c*0.47,0,0,Math.PI/2-0.72,8);
    const tip=new THREE.Object3D();tip.position.set(4.4,1.6,0);pack.add(tip);ud.barrelTip=tip;
    cyl(g,0.02,0.03,3.2,dark,4.4,4.8,-1,0,0,-0.2,5);
  }else if(type==='technical'){
    box(g,2.2,1.7,2.2,camo,2,1.9,0);
    box(g,1.6,1,2,glass,2.6,2.5,0);
    box(g,4.4,1.1,2.2,camo,-1.6,1.6,0);
    for(const s of[-1,1])for(const wx of[2.2,-1.8])ud.wheels.push(cyl(g,0.62,0.62,0.4,dark,wx,0.62,s*1.25,Math.PI/2));
    const mount=new THREE.Group();mount.position.set(-2.2,3.1,0);g.add(mount);ud.turret=mount;
    cyl(mount,0.09,0.12,1.5,steel,0,0.4,0,0,0,0,7);
    for(let i=0;i<3;i++)cyl(mount,0.04,0.04,1.7,steel,Math.cos(i*2.1)*0.45,0.2,Math.sin(i*2.1)*0.45,Math.sin(i*2.1)*0.7,0,-Math.cos(i*2.1)*0.7,5);
    const bp=new THREE.Group();bp.position.set(0,1.15,0);mount.add(bp);ud.barrelPivot=bp;
    box(bp,1.5,0.5,0.5,dark,0.4,0,0);
    cyl(bp,0.05,0.06,2.6,steel,2.1,0.08,0,0,0,Math.PI/2,7);
    box(bp,0.6,0.45,0.3,M(0x6e6238,0.7,0.2),-0.5,0.2,0.35);
    const tip=new THREE.Object3D();tip.position.set(3.6,0.08,0);bp.add(tip);ud.barrelTip=tip;
    for(let i=0;i<6;i++)box(g,1,0.5,0.7,M(0xa8915e,0.95,0),-2.6+(i%3)*1.1,2.35,-0.6+Math.floor(i/3)*1.2,0,Math.sin(i*12.9)*0.3,0);
  }else if(type==='heli'){
    const body=new THREE.Mesh(new THREE.SphereGeometry(2.6,16,12),camo);body.scale.set(1.7,0.95,1);body.position.y=3.4;body.castShadow=true;g.add(body);
    const cockpit=new THREE.Mesh(new THREE.SphereGeometry(1.9,14,10),glass);cockpit.scale.set(1.1,0.8,0.95);cockpit.position.set(2.6,3.5,0);g.add(cockpit);
    cyl(g,0.5,0.95,11,camo,-7.5,3.8,0,0,0,Math.PI/2,10);
    box(g,0.3,3.4,2.2,camo,-12.6,4.6,0);
    const tr=new THREE.Group();tr.position.set(-12.6,4.8,0.9);g.add(tr);ud.tailRotor=tr;
    box(tr,0.18,3.4,0.3,steel,0,0,0);box(tr,0.18,0.3,3.4,steel,0,0,0);
    const rotor=new THREE.Group();rotor.position.set(0,6.2,0);g.add(rotor);ud.rotor=rotor;
    cyl(g,0.4,0.55,1.6,steel,0,5.6,0,0,0,0,9);
    for(let i=0;i<4;i++){const b=box(rotor,15,0.09,0.85,dark,0,0,0);b.rotation.y=i*Math.PI/4;}
    for(const s of[-1,1]){box(g,4.2,0.8,1.1,dark,-0.4,2.2,s*3.1);for(let i=0;i<4;i++)cyl(g,0.16,0.16,0.4,steel,1.75,2.2,s*3.1+(i-1.5)*0.28,0,0,Math.PI/2,7);}
    cyl(g,0.35,0.35,7,steel,1.4,0.6,1.6,0,0,Math.PI/2,7);cyl(g,0.35,0.35,7,steel,1.4,0.6,-1.6,0,0,Math.PI/2,7);
    for(const s of[-1,1]){cyl(g,0.12,0.12,2.4,steel,2.1,1.6,s*1.5,0,0,s*0.5,6);cyl(g,0.12,0.12,2.4,steel,-1.8,1.6,s*1.5,0,0,s*0.5,6);}
    const tip=new THREE.Object3D();tip.position.set(4.6,2.6,0);g.add(tip);ud.barrelTip=tip;ud.turret=g;
  }else if(type==='jet'){
    cyl(g,1.1,1.5,15,camo,0,2.6,0,0,0,Math.PI/2,12);
    const nose=new THREE.Mesh(new THREE.ConeGeometry(1.1,5,12),camo);nose.rotation.z=-Math.PI/2;nose.position.set(10,2.6,0);nose.castShadow=true;g.add(nose);
    const canopy=new THREE.Mesh(new THREE.SphereGeometry(1.35,12,9),glass);canopy.scale.set(1.8,0.75,0.9);canopy.position.set(4.4,3.9,0);g.add(canopy);
    for(const s of[-1,1]){
      const wing=box(g,5.4,0.22,6.5,camo,-1.2,2.2,s*4.4);wing.rotation.y=s*-0.5;
      const fin=box(g,3.4,3.6,0.22,camo,-6.4,4.4,s*1.2);fin.rotation.y=s*0.25;
      cyl(g,0.5,0.62,4.4,steel,-2,1.5,s*3.6,0,0,Math.PI/2,9);
      cyl(g,0.22,0.28,3.6,M(0xb8bcc0,0.4,0.6),0.6,1.2,s*4.6,0,0,Math.PI/2,8);
    }
    box(g,2.6,0.2,4.6,camo,-7,3.2,0);
    cyl(g,0.75,0.9,3.4,dark,-8.2,2.6,0,0,0,Math.PI/2,10);
    const tip=new THREE.Object3D();tip.position.set(12.6,2.6,0);g.add(tip);ud.barrelTip=tip;ud.turret=g;
  }else if(type==='boat'||type==='corvette'){
    const sc=type==='corvette'?1.9:1.0;
    const hullCol=M(type==='corvette'?0x48525c:0x363e44,0.58,0.42);
    const deckMat=M(0x525a60,0.72,0.25);
    box(g,14*sc,2.2*sc,4.4*sc,hullCol,0,1.0*sc,0);
    const bow=cyl(g,0.4*sc,2.2*sc,4.8*sc,hullCol,8.6*sc,1.1*sc,0,0,0,Math.PI/2,6);
    bow.scale.set(0.65,1,1.0);
    box(g,12.5*sc,0.25*sc,4.0*sc,deckMat,0,2.15*sc,0);
    box(g,4.2*sc,2.2*sc,3.0*sc,camo,-1.4*sc,3.2*sc,0);
    box(g,1.5*sc,0.9*sc,2.8*sc,glass,-0.1*sc,3.6*sc,0);
    cyl(g,0.12*sc,0.22*sc,3.6*sc,steel,-2.2*sc,5.8*sc,0,0,0,0,7);
    const rBar=box(g,0.35*sc,0.35*sc,2.6*sc,steel,-2.2*sc,7.4*sc,0);
    ud.radar=rBar;
    const turret=new THREE.Group();turret.position.set(3.8*sc,2.3*sc,0);g.add(turret);ud.turret=turret;
    cyl(turret,0.85*sc,1.05*sc,1.0*sc,steel,0,0.5*sc,0,0,0,0,10);
    const bp=new THREE.Group();bp.position.set(0.7*sc,0.65*sc,0);turret.add(bp);ud.barrelPivot=bp;
    cyl(bp,0.08*sc,0.10*sc,3.6*sc,steel,1.8*sc,0,0,0,0,Math.PI/2,8);
    if(type==='corvette'){
      cyl(bp,0.08,0.10,3.6*sc,steel,1.8*sc,0,0.36,0,0,Math.PI/2,8);
      for(let i=0;i<2;i++)box(g,2.2,1.2,1.6,steel,-5.2*sc,2.8*sc,(i?1:-1)*1.4*sc,0,0,0.42);
    }
    const tip=new THREE.Object3D();tip.position.set(3.9*sc,0,0);bp.add(tip);ud.barrelTip=tip;
    box(g,5.5*sc,0.06,2.2*sc,M(0xdff2ff,0.85,0),-9.2*sc,0.15,0);
  }
  g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  addMarks(g,faction,type);
  return ud;
}
export class VehicleAI{
  constructor(type,faction,pos,yaw,wp,groundFn,name,waterY=null,opts={}){
    this.type=type;this.faction=faction;this.ud=buildVehicle(type,faction);this.mesh=this.ud.group;
    this.mesh.position.copy(pos);
    this.hp=VEHICLE_HP[type]||220;this.maxHp=this.hp;this.name=name||VEHICLE_NAMES[type];
    this.role=opts.role||'enemy';
    this.unaware=!!opts.unaware;
    this.convoyStop=!!opts.convoyStop;
    this.yaw=yaw;this.speed=type==='jet'?95:type==='heli'?38:type==='corvette'?14:type==='boat'?19:type==='technical'?16:type==='aa'?12:type==='grad'?11:13;
    this.wp=wp&&wp.length?wp.map(p=>p.clone()):[pos.clone()];this.wpi=0;this.groundFn=groundFn;
    this.waterY=waterY;
    this.fireCd=2.5+Math.random()*2;this.burstLeft=0;this.smoking=false;this.dead=false;this.turretYaw=0;
    this.alt=(type==='jet'?170:type==='heli'?65:0);
    this.circleT=Math.random()*20;
    this.radius=this.ud.radius;
    this.vel=new THREE.Vector3();
    this.warnedUntil=0;
  }
  update(dt,ctx){
    if(this.dead)return;
    const g=this.mesh;this.circleT+=dt;
    const target=_vt;
    const advance=!this.convoyStop;
    if(this.type==='jet'){
      const c=this.wp[0];const a=this.circleT*0.14;
      target.set(c.x+Math.cos(a)*280,this.alt+Math.sin(this.circleT*0.6)*20,c.z+Math.sin(a)*280);
    }else if(this.type==='heli'){
      const c=ctx.focusPos||this.wp[0];
      target.set(c.x+Math.cos(this.circleT*0.35)*95,this.alt+40+Math.sin(this.circleT)*8,c.z+Math.sin(this.circleT*0.35)*95);
    }else{
      target.copy(this.wp[this.wpi]);
      if(Math.hypot(target.x-g.position.x,target.z-g.position.z)<24){
        if(this.role==='ally'&&this.wpi<this.wp.length-1)this.wpi++;
        else if(this.role!=='ally')this.wpi=(this.wpi+1)%this.wp.length;
      }
    }
    const dx=target.x-g.position.x,dz=target.z-g.position.z;
    const distH=Math.hypot(dx,dz);
    if(advance&&(distH>6||this.type==='jet'||this.type==='heli')){
      const desiredYaw=Math.atan2(-dz,dx);
      const dy=wrapAngle(desiredYaw-this.yaw);
      this.yaw+=clamp(dy,-dt*(this.type==='jet'?0.7:1.2),dt*(this.type==='jet'?0.7:1.2));
      const sp=this.speed*(distH<36?0.55:1);
      g.position.x+=Math.cos(this.yaw)*sp*dt;
      g.position.z+=-Math.sin(this.yaw)*sp*dt;
      this.vel.set(Math.cos(this.yaw)*sp,0,-Math.sin(this.yaw)*sp);
      if(this.type==='heli'||this.type==='jet'){
        const wantY=target.y;
        g.position.y+=(wantY-g.position.y)*Math.min(1,dt*0.8);
        this.vel.y=(wantY-g.position.y)*0.8;
      }
    }else{
      this.vel.set(0,0,0);
    }
    if(this.type==='boat'||this.type==='corvette'){
      const wy=(this.waterY!==null?this.waterY:1.6);
      g.position.y=wy-0.15+Math.sin(this.circleT*2.1)*0.16;
      g.rotation.z=Math.sin(this.circleT*1.6)*0.035;
      g.rotation.x=Math.cos(this.circleT*1.3)*0.025;
      if(this.ud.radar)this.ud.radar.rotation.y+=dt*2.4;
    }else if(this.type!=='jet'&&this.type!=='heli'){
      if(this.groundFn)g.position.y=this.groundFn(g.position.x,g.position.z);
    }
    g.rotation.y=this.yaw;
    if(this.type==='heli')g.rotation.z=clamp(wrapAngle(this.yaw)-this.yaw,-0.3,0.3);
    if(this.ud.rotor)this.ud.rotor.rotation.y+=dt*22;
    if(this.ud.tailRotor)this.ud.tailRotor.rotation.x+=dt*30;
    if(this.ud.radar&&this.type==='aa')this.ud.radar.rotation.y+=dt*3.1;
    if(advance)for(const w of this.ud.wheels)w.rotation.x+=dt*2.5;

    const tp=this.role==='ally'?ctx.allyTarget:ctx.turretTarget;
    if(tp&&!this.unaware&&this.ud.turret){
      if(this.type==='jet'){
        this.fireCd-=dt;
        _v.copy(tp).sub(g.position);
        const dist=_v.length();
        const fwdDot=_v.clone().normalize().dot(new THREE.Vector3(Math.cos(this.yaw),0,-Math.sin(this.yaw)));
        if(this.fireCd<=0&&dist<850&&fwdDot>0.25){
          this.fireCd=4.8;
          if(this.ud.barrelTip&&ctx.onFire){
            this.ud.barrelTip.getWorldPosition(_v2);
            const tgt=tp.clone();
            if(ctx.targetVel&&this.role!=='ally')tgt.addScaledVector(ctx.targetVel,dist/340*0.65);
            ctx.onFire({from:_v2.clone(),target:tgt,type:'jet',fromVehicle:this});
          }
        }
      }else{
        _v.copy(tp).sub(g.position);
        const dist=_v.length();
        const worldYaw=Math.atan2(-_v.z,_v.x);
        let local=wrapAngle(worldYaw-this.yaw);
        this.turretYaw+=clamp(local-this.turretYaw,-dt*1.5,dt*1.5);
        this.ud.turret.rotation.y=this.turretYaw;
        this.fireCd-=dt;
        // Сбалансированные дистанции ПВО: технички и танки больше не сбривают на 650 м без шансов!
        const range=this.type==='aa'?560:this.type==='corvette'?540:this.type==='grad'?480:this.type==='heli'?520:this.type==='tank'?350:this.type==='technical'?380:400;
        if(dist<range&&this.role!=='ally'&&ctx.onAaWarn&&(this.type==='aa'||this.type==='corvette')&&this.fireCd<0.8&&this.fireCd>0){
          ctx.onAaWarn(this);
        }
        if(this.fireCd<=0&&dist<range){
          if(this.type==='technical'){
            if(this.burstLeft<=0)this.burstLeft=4;
            this.burstLeft--;
            this.fireCd=this.burstLeft>0?0.22:1.75;
          }else if(this.type==='aa'){
            if(this.burstLeft<=0)this.burstLeft=3;
            this.burstLeft--;
            this.fireCd=this.burstLeft>0?0.34:2.4;
          }else{
            this.fireCd=this.type==='grad'?6.5:this.type==='tank'?3.4:this.type==='heli'?2.6:this.type==='corvette'?2.5:2.2;
          }
          if(this.ud.barrelTip&&ctx.onFire){
            this.ud.barrelTip.getWorldPosition(_v2);
            const tgt=tp.clone();
            if(ctx.targetVel&&this.role!=='ally'){tgt.addScaledVector(ctx.targetVel,dist/320*0.65);}
            ctx.onFire({from:_v2.clone(),target:tgt,type:this.type,fromVehicle:this});
          }
        }
      }
    }
    if(this.smoking&&ctx.onSmoke&&Math.random()<dt*10)ctx.onSmoke(g.position);
  }
}
