import * as THREE from 'three';
import { clamp } from './MathUtils.js';
// Пулы v2.0 без аллокаций и вылетов при экстремальном спаме ракетами/бомбами/снарядами.
export class ParticlePool{
  constructor(scene,max=1800,size=0.44){
    this.max=max;this.cursor=0;
    this.pos=new Float32Array(max*3);this.col=new Float32Array(max*3);
    this.vel=new Float32Array(max*3);this.life=new Float32Array(max);this.maxLife=new Float32Array(max);
    this.grav=new Float32Array(max);this.drag=new Float32Array(max);
    this.baseCol=new Float32Array(max*3);
    for(let i=0;i<max;i++){this.pos[i*3+1]=-999;}
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(this.pos,3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color',new THREE.BufferAttribute(this.col,3).setUsage(THREE.DynamicDrawUsage));
    this.mat=new THREE.PointsMaterial({size,sizeAttenuation:true,vertexColors:true,transparent:true,opacity:0.95,depthWrite:false});
    this.points=new THREE.Points(geo,this.mat);this.points.frustumCulled=false;
    scene.add(this.points);
    this.geo=geo;
  }
  spawnOne(x,y,z,vx,vy,vz,life,r,g,b,grav=0,drag=0.6){
    if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(z))return;
    const i=this.cursor;this.cursor=(this.cursor+1)%this.max;
    this.pos[i*3]=x;this.pos[i*3+1]=y;this.pos[i*3+2]=z;
    this.vel[i*3]=Number.isFinite(vx)?vx:0;this.vel[i*3+1]=Number.isFinite(vy)?vy:0;this.vel[i*3+2]=Number.isFinite(vz)?vz:0;
    this.life[i]=life;this.maxLife[i]=life;this.grav[i]=grav;this.drag[i]=drag;
    this.baseCol[i*3]=r;this.baseCol[i*3+1]=g;this.baseCol[i*3+2]=b;
  }
  burst(p,colorHex,count,speed=14,life=0.9,grav=-3,up=4){
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z))return;
    const c=new THREE.Color(colorHex);
    for(let n=0;n<count;n++){
      const a=Math.random()*Math.PI*2,b=Math.random()*Math.PI-Math.PI/2;
      const sp=speed*(0.3+Math.random()*0.7);
      this.spawnOne(p.x,p.y,p.z,Math.cos(a)*Math.cos(b)*sp,Math.sin(b)*sp+up,Math.sin(a)*Math.cos(b)*sp,
        life*(0.5+Math.random()),c.r,c.g,c.b,grav,0.9);
    }
  }
  smoke(p,count=2,base=0x8a8a8a){
    if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z))return;
    const c=new THREE.Color(base);
    for(let n=0;n<count;n++)this.spawnOne(p.x+(Math.random()-0.5)*1.5,p.y+Math.random()*1.5,p.z+(Math.random()-0.5)*1.5,
      (Math.random()-0.5)*2,3+Math.random()*3,(Math.random()-0.5)*2,1.6+Math.random()*1.4,c.r,c.g,c.b,1.2,0.4);
  }
  update(dt){
    for(let i=0;i<this.max;i++){
      if(this.life[i]<=0){this.pos[i*3+1]=-999;continue;}
      this.life[i]-=dt;
      const dr=Math.exp(-this.drag[i]*dt);
      this.vel[i*3]*=dr;this.vel[i*3+2]*=dr;
      this.vel[i*3+1]+=this.grav[i]*dt;
      this.pos[i*3]+=this.vel[i*3]*dt;this.pos[i*3+1]+=this.vel[i*3+1]*dt;this.pos[i*3+2]+=this.vel[i*3+2]*dt;
      const f=clamp(this.life[i]/Math.max(this.maxLife[i],0.01),0,1);
      this.col[i*3]=this.baseCol[i*3]*f;this.col[i*3+1]=this.baseCol[i*3+1]*f;this.col[i*3+2]=this.baseCol[i*3+2]*f;
    }
    this.geo.attributes.position.needsUpdate=true;
    this.geo.attributes.color.needsUpdate=true;
  }
}

const PROJ_COLORS={
  rapid:0xffd98a,burst:0xffcc66,flak:0xffaa44,rocket:0xffaa55,
  slug:0xfff2cc,rail:0x88f4ff,seed:0xaee88a,
  missile:0xff7a3c,arh:0x66e8ff,atgm:0xffcc3c,swarm:0xff9a44,
  bomb:0x8a9a66,cluster:0xc8e88a,emp:0x66d9ff,mine:0x9a6aff,flir:0xffee99,default:0xffdd99
};

const _t=new THREE.Vector3(),_dirNow=new THREE.Vector3(),_axis=new THREE.Vector3();

export class ProjectilePool{
  constructor(scene,max=260){
    this.max=max;this.items=[];this.flares=[];
    const mk=(geo,extra)=>{const g=new THREE.Group();const body=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:0xffffff}));g.add(body);if(extra)extra(g,body);g.visible=false;scene.add(g);return g;};
    const tipGeo=new THREE.ConeGeometry(0.16,0.55,7);tipGeo.rotateX(Math.PI/2);
    const finGeo=new THREE.BoxGeometry(0.05,0.62,0.34);
    const models={
      bullet:mk(new THREE.SphereGeometry(0.22,7,5).scale(1,1,3.4)),
      rapid:mk(new THREE.SphereGeometry(0.20,7,5).scale(1,1,3.8)),
      flak:mk(new THREE.SphereGeometry(0.30,8,6).scale(1,1,2.6),g=>{const tip=new THREE.Mesh(tipGeo,new THREE.MeshBasicMaterial({color:0xffe0aa}));tip.position.z=-0.95;tip.scale.setScalar(1.5);g.add(tip);}),
      rail:mk(new THREE.CylinderGeometry(0.09,0.09,2.6,6).rotateX(Math.PI/2),g=>{const tip=new THREE.Mesh(tipGeo,new THREE.MeshBasicMaterial({color:0xdfffff}));tip.position.z=-1.45;tip.scale.setScalar(0.8);g.add(tip);}),
      slug:mk(new THREE.CylinderGeometry(0.17,0.19,2.2,8).rotateX(Math.PI/2),g=>{const tip=new THREE.Mesh(tipGeo,new THREE.MeshBasicMaterial({color:0xfff6dd}));tip.position.z=-1.25;tip.scale.setScalar(1.4);g.add(tip);const ring=new THREE.Mesh(new THREE.TorusGeometry(0.20,0.05,6,10),new THREE.MeshBasicMaterial({color:0xffd98a}));ring.position.z=0.55;g.add(ring);}),
      missile:mk(new THREE.CylinderGeometry(0.30,0.30,2.5,9).rotateX(Math.PI/2),g=>{const nose=new THREE.Mesh(new THREE.ConeGeometry(0.30,0.85,9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xff8866}));nose.position.z=-1.65;g.add(nose);for(const r of[0,Math.PI/2]){const f=new THREE.Mesh(finGeo,new THREE.MeshBasicMaterial({color:0xffaa77}));f.position.z=1.05;f.rotation.z=r;g.add(f);}}),
      arh:mk(new THREE.CylinderGeometry(0.28,0.28,2.7,9).rotateX(Math.PI/2),g=>{const nose=new THREE.Mesh(new THREE.ConeGeometry(0.28,0.95,9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x99f2ff}));nose.position.z=-1.8;g.add(nose);for(const r of[0,Math.PI/2]){const f=new THREE.Mesh(finGeo,new THREE.MeshBasicMaterial({color:0x77d9ff}));f.position.z=1.15;f.rotation.z=r;g.add(f);}}),
      atgm:mk(new THREE.CylinderGeometry(0.26,0.26,2.9,9).rotateX(Math.PI/2),g=>{const nose=new THREE.Mesh(new THREE.ConeGeometry(0.26,0.75,9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffe066}));nose.position.z=-1.85;g.add(nose);for(const r of[0,Math.PI/2]){const f=new THREE.Mesh(finGeo,new THREE.MeshBasicMaterial({color:0xffd166}));f.position.z=1.25;f.rotation.z=r;g.add(f);}}),
      swarm:mk(new THREE.CylinderGeometry(0.22,0.22,1.8,8).rotateX(Math.PI/2),g=>{const nose=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.6,8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffb066}));nose.position.z=-1.2;g.add(nose);for(const r of[0,Math.PI/2]){const f=new THREE.Mesh(finGeo,new THREE.MeshBasicMaterial({color:0xff9a44}));f.position.z=0.8;f.scale.setScalar(0.75);f.rotation.z=r;g.add(f);}}),
      rocket:mk(new THREE.CylinderGeometry(0.24,0.24,1.9,8).rotateX(Math.PI/2),g=>{const nose=new THREE.Mesh(new THREE.ConeGeometry(0.24,0.65,8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffcc88}));nose.position.z=-1.28;g.add(nose);for(const r of[0,Math.PI/2]){const f=new THREE.Mesh(finGeo,new THREE.MeshBasicMaterial({color:0xffaa55}));f.position.z=0.85;f.scale.setScalar(0.8);f.rotation.z=r;g.add(f);}}),
      bomb:mk(new THREE.SphereGeometry(0.52,9,7).scale(0.85,0.85,1.9),g=>{const tail=new THREE.Mesh(new THREE.BoxGeometry(0.75,0.75,0.18),new THREE.MeshBasicMaterial({color:0x77875a}));tail.position.z=0.95;g.add(tail);const fuse=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.13,0.4,7).rotateX(Math.PI/2),new THREE.MeshBasicMaterial({color:0xd8c98a}));fuse.position.z=-1.05;g.add(fuse);}),
      cluster:mk(new THREE.SphereGeometry(0.44,8,6).scale(0.9,0.9,1.7),g=>{for(const a of[0,2.1,4.2]){const sub=new THREE.Mesh(new THREE.SphereGeometry(0.16,6,5),new THREE.MeshBasicMaterial({color:0xe8ffb0}));sub.position.set(Math.cos(a)*0.4,Math.sin(a)*0.4,0.35);g.add(sub);}}),
      emp:mk(new THREE.SphereGeometry(0.34,8,6),g=>{const halo=new THREE.Mesh(new THREE.TorusGeometry(0.48,0.07,6,14),new THREE.MeshBasicMaterial({color:0xbdf3ff}));g.add(halo);}),
      mine:mk(new THREE.SphereGeometry(0.38,8,6),g=>{for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const spike=new THREE.Mesh(new THREE.ConeGeometry(0.08,0.35,5).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xc9a8ff}));spike.position.set(Math.cos(a)*0.42,Math.sin(a)*0.42,0);spike.rotation.z=a+Math.PI/2;g.add(spike);}}),
      seed:mk(new THREE.SphereGeometry(0.24,7,5).scale(1,1,2.2),g=>{const eye=new THREE.Mesh(new THREE.SphereGeometry(0.11,6,5),new THREE.MeshBasicMaterial({color:0xd8ffb0}));eye.position.z=-0.5;g.add(eye);}),
    };
    const modelFor=(kind)=>models[kind]||models.bullet;
    const poolByKind={};
    const getMesh=(kind)=>{const m=modelFor(kind);if(!poolByKind[kind])poolByKind[kind]=[];let mesh=poolByKind[kind].find(x=>!x.visible&&!x.userData.busy);if(!mesh){mesh=m.clone();mesh.visible=false;scene.add(mesh);}mesh.userData.busy=true;return mesh;};
    this._modelFor=modelFor;this._getMesh=getMesh;this._scene=scene;
    // Расширенный пул трейлов (96) с честным отслеживанием владельца — никаких гонок и исчезновения хвостов при быстром спаме
    this._trails=[];
    const TRAIL_N=26;
    for(let i=0;i<96;i++){
      const posArr=new Float32Array(TRAIL_N*6);const colArr=new Float32Array(TRAIL_N*6);const idx=[];
      for(let s=0;s<TRAIL_N-1;s++){const a=s*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
      const tg=new THREE.BufferGeometry();
      tg.setAttribute('position',new THREE.BufferAttribute(posArr,3).setUsage(THREE.DynamicDrawUsage));
      tg.setAttribute('color',new THREE.BufferAttribute(colArr,3).setUsage(THREE.DynamicDrawUsage));
      tg.setIndex(idx);
      const tm=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0.85,side:THREE.DoubleSide,depthWrite:false});
      const tmesh=new THREE.Mesh(tg,tm);tmesh.visible=false;tmesh.frustumCulled=false;scene.add(tmesh);
      this._trails.push({mesh:tmesh,hist:[],n:TRAIL_N,posArr,colArr,busy:false,owner:null,base:new THREE.Color(0xffffff)});
    }
    this._trailCursor=0;
    for(let i=0;i<max;i++){
      this.items.push({active:false,mesh:null,vel:new THREE.Vector3(),life:0,age:0,dmg:10,kind:'burst',ownerFaction:'wagner',ownerId:'x',homing:null,homingStr:0,maxTurn:1.6,ir:false,aoe:0,grav:0,trail:null,spin:0});
    }
    const flareGeo=new THREE.SphereGeometry(0.46,7,5);
    for(let i=0;i<42;i++){
      const mat=new THREE.MeshBasicMaterial({color:0xfff0b0});
      const mesh=new THREE.Mesh(flareGeo,mat);mesh.visible=false;scene.add(mesh);
      this.flares.push({active:false,mesh,pos:mesh.position,vel:new THREE.Vector3(),life:0,ownerId:'x',ownerFaction:'wagner',dead:false,isFlare:true,getWorldPos:()=>mesh.position});
    }
    this.flareCursor=0;
    this.cursor=0;
  }
  _release(it){
    if(!it)return;
    if(it.mesh){it.mesh.visible=false;it.mesh.userData.busy=false;it.mesh=null;}
    if(it.trail){it.trail.mesh.visible=false;it.trail.busy=false;it.trail.owner=null;it.trail=null;}
    it.homing=null;
    it.active=false;
  }
  spawnFlares(pos,vel,ownerFaction='wagner',ownerId='player',count=4){
    if(!pos||!Number.isFinite(pos.x))return;
    const back=_t.copy(vel||{x:0,y:0,z:-1});
    if(back.lengthSq()<1)back.set(0,0,-1);
    back.normalize();
    const side=_axis.set(-back.z,0,back.x).normalize();
    for(let n=0;n<count;n++){
      const fl=this.flares[this.flareCursor];this.flareCursor=(this.flareCursor+1)%this.flares.length;
      fl.active=true;fl.dead=false;fl.mesh.visible=true;fl.life=3.2+Math.random()*0.6;
      fl.ownerId=ownerId;fl.ownerFaction=ownerFaction;
      fl.pos.copy(pos).addScaledVector(back,-1.5);
      const s=n%2===0?1:-1;
      const lateral=(10+n*3.5)*s;
      fl.vel.copy(vel||{x:0,y:0,z:-1}).multiplyScalar(0.45).addScaledVector(side,lateral).addScaledVector(back,-8);
      fl.vel.y+=4-(n*2);
    }
  }
  spawn({pos,dir,speed=300,dmg=10,kind='burst',ownerFaction='wagner',ownerId='x',homing=null,homingStr=0,maxTurn=1.7,ir=false,aoe=0,grav=0,life=4.5,role=null,armDelay=0}={}){
    if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y)||!Number.isFinite(pos.z))return null;
    const safeDir=_t.copy(dir||{x:0,y:0,z:-1});
    if(!Number.isFinite(safeDir.x)||safeDir.lengthSq()<1e-8)safeDir.set(0,0,-1);
    else safeDir.normalize();

    let slot=null;
    for(let k=0;k<this.max;k++){
      const cand=this.items[this.cursor];this.cursor=(this.cursor+1)%this.max;
      if(!cand.active){slot=cand;break;}
    }
    if(!slot){
      // Если пул забит спамом пуль — аккуратно вытесняем старейший не-ракетный снаряд игрока/бота
      slot=this.items.find(x=>!['missile','arh','atgm','bomb','cluster'].includes(x.kind))||this.items[0];
      this._release(slot);
    }
    const it=slot;
    it.active=true;it.age=0;it.spin=0;
    it.mesh=this._getMesh(kind);it.mesh.visible=true;it.mesh.userData.busy=true;
    it.mesh.position.copy(pos);
    it.vel.copy(safeDir).multiplyScalar(Number.isFinite(speed)?speed:240);
    it.mesh.lookAt(pos.x+safeDir.x,pos.y+safeDir.y,pos.z+safeDir.z);
    it.dmg=dmg;it.kind=kind;it.ownerFaction=ownerFaction;it.ownerId=ownerId;
    it.homing=homing;it.homingStr=homingStr;it.maxTurn=maxTurn;it.ir=ir;it.aoe=aoe;it.grav=grav;it.life=life;it.armDelay=armDelay||0;
    it.role=role||(kind==='atgm'||kind==='rocket'?'ground':kind==='missile'||kind==='arh'||kind==='swarm'?'air':'multi');
    if(it.mesh.children[0]&&it.mesh.children[0].material&&it.mesh.children[0].material.color)it.mesh.children[0].material.color.set(PROJ_COLORS[kind]||PROJ_COLORS.default);
    const s=(kind==='missile'||kind==='arh'||kind==='atgm'||kind==='bomb'||kind==='rocket')?1.9:kind==='swarm'?1.45:kind==='slug'||kind==='rail'?1.3:1;
    it.mesh.scale.set(s,s,s);
    it.trail=null;
    if(['missile','arh','atgm','swarm','rocket','bomb','cluster'].includes(kind)){
      let tr=this._trails.find(t=>!t.busy);
      if(!tr){
        tr=this._trails[this._trailCursor];this._trailCursor=(this._trailCursor+1)%this._trails.length;
        if(tr.owner&&tr.owner!==it)tr.owner.trail=null;
      }
      tr.busy=true;tr.owner=it;tr.hist.length=0;tr.mesh.visible=true;tr.base.set(PROJ_COLORS[kind]||0xffcc88);it.trail=tr;
    }
    return it;
  }
  incomingThreats(targetPos,targetFaction){
    let nearest=null,minD=1e9;
    for(const it of this.items){
      if(!it.active||!it.mesh||!it.homing||it.homing.dead)continue;
      if(it.ownerFaction===targetFaction)continue;
      const d=it.mesh.position.distanceTo(targetPos);
      if(d<minD&&d<2500){
        const hp=it.homing.getWorldPos?it.homing.getWorldPos():it.homing.pos;
        if(hp&&hp.distanceToSquared(targetPos)<100){minD=d;nearest={dist:d,pos:it.mesh.position,ir:it.ir,kind:it.kind};}
      }
    }
    return nearest;
  }
  update(dt,ctx={}){
    const hits=[];
    const updTrail=(it)=>{
      if(!it.trail||!it.mesh)return;
      const tr=it.trail;const p=it.mesh.position;
      tr.hist.unshift({x:p.x,y:p.y,z:p.z});if(tr.hist.length>tr.n)tr.hist.pop();
      const side=_axis.set(-it.vel.z,0,it.vel.x);if(side.lengthSq()<1e-6)side.set(1,0,0);side.normalize();
      const w=0.55;
      for(let i=0;i<tr.n;i++){
        const h=tr.hist[Math.min(i,tr.hist.length-1)]||{x:p.x,y:p.y,z:p.z};
        const f=1-i/(tr.n-1),ww=w*f;
        tr.posArr[i*6]=h.x-side.x*ww;tr.posArr[i*6+1]=h.y-side.y*ww;tr.posArr[i*6+2]=h.z-side.z*ww;
        tr.posArr[i*6+3]=h.x+side.x*ww;tr.posArr[i*6+4]=h.y+side.y*ww;tr.posArr[i*6+5]=h.z+side.z*ww;
        const b=f*f;
        tr.colArr[i*6]=tr.base.r*b;tr.colArr[i*6+1]=tr.base.g*b;tr.colArr[i*6+2]=tr.base.b*b;
        tr.colArr[i*6+3]=tr.base.r*b;tr.colArr[i*6+4]=tr.base.g*b;tr.colArr[i*6+5]=tr.base.b*b;
      }
      tr.mesh.geometry.attributes.position.needsUpdate=true;tr.mesh.geometry.attributes.color.needsUpdate=true;
    };
    for(const fl of this.flares){
      if(!fl.active)continue;
      fl.life-=dt;
      if(fl.life<=0){fl.active=false;fl.dead=true;fl.mesh.visible=false;continue;}
      fl.vel.y-=9.8*dt;
      fl.vel.multiplyScalar(Math.exp(-0.55*dt));
      fl.pos.addScaledVector(fl.vel,dt);
      if(ctx.groundFn){const gy=ctx.groundFn(fl.pos.x,fl.pos.z);if(fl.pos.y<gy+0.3){fl.pos.y=gy+0.3;fl.vel.set(0,0,0);}}
      if(ctx.particles&&Math.random()<0.65)ctx.particles.spawnOne(fl.pos.x,fl.pos.y,fl.pos.z,0,1.5,0,0.65,1,0.92,0.55,1.2,0.6);
    }

    for(const it of this.items){
      if(!it.active)continue;
      if(!it.mesh){this._release(it);continue;}
      it.life-=dt;it.age+=dt;
      if(it.life<=0){this._release(it);continue;}

      if(it.homing&&!it.homing.dead&&it.age>=(it.armDelay||0)){
        let hp=it.homing.getWorldPos?it.homing.getWorldPos():it.homing.pos;
        if(!hp||!Number.isFinite(hp.x)||!Number.isFinite(hp.y)||!Number.isFinite(hp.z)){it.homing=null;}
        else{
          if(it.ir&&!it.homing.isFlare&&hp){
            let bestFlare=null,bdSq=72*72;
            for(const fl of this.flares){
              if(!fl.active||fl.ownerFaction===it.ownerFaction)continue;
              const dSq=fl.pos.distanceToSquared(hp);
              if(dSq<bdSq){bdSq=dSq;bestFlare=fl;}
            }
            if(bestFlare){it.homing=bestFlare;hp=bestFlare.pos;}
          }
          const hv=it.homing.vel||{x:0,y:0,z:0};
          const spd=Math.max(it.vel.length(),1);
          const dist=it.mesh.position.distanceTo(hp);
          if(dist>0.5){
            const tof=dist/spd;
            _t.set(hp.x+(hv.x||0)*tof*0.85,hp.y+(hv.y||0)*tof*0.85,hp.z+(hv.z||0)*tof*0.85).sub(it.mesh.position);
            if(_t.lengthSq()>1e-6){
              _t.normalize();
              _dirNow.copy(it.vel).divideScalar(spd);
              const dot=clamp(_dirNow.dot(_t),-1,1);
              if(it.age>0.4&&dist<55&&dot<0.22&&!(it.maxTurn>0.9)){
                it.homing=null;
              }else if(it.age>0.4&&dist<18&&dot<-0.55){
                it.homing=null;
              }else{
                const ang=Math.acos(dot);
                const maxAngle=clamp((it.maxTurn||1.6)*clamp(it.homingStr,0.35,1.3)*dt,0,ang);
                if(ang>0.001&&maxAngle>0){
                  _axis.crossVectors(_dirNow,_t);
                  if(_axis.lengthSq()>1e-6){
                    _axis.normalize();
                    _dirNow.applyAxisAngle(_axis,maxAngle).normalize();
                    it.vel.copy(_dirNow).multiplyScalar(spd);
                  }
                }
                if(it.homing&&it.homing.isFlare&&dist<5.5){
                  it.homing.life=0;
                  if(ctx.particles)ctx.particles.burst(it.mesh.position,0xffdd88,10,12,0.5,-1,2);
                  this._release(it);
                  continue;
                }
              }
            }
          }
        }
      }

      if(it.grav)it.vel.y-=it.grav*dt;
      const px0=it.mesh.position.x,py0=it.mesh.position.y,pz0=it.mesh.position.z;
      it.mesh.position.addScaledVector(it.vel,dt);
      if(it.vel.lengthSq()>1e-4)it.mesh.lookAt(_t.copy(it.mesh.position).add(it.vel));
      const isRocket=it.kind==='missile'||it.kind==='arh'||it.kind==='atgm'||it.kind==='swarm'||it.kind==='rocket';
      updTrail(it);
      if(ctx.particles&&ctx.particlesX&&(isRocket||Math.random()<0.2)){
        ctx.particles.spawnOne(it.mesh.position.x,it.mesh.position.y,it.mesh.position.z,0,0.4,0,isRocket?0.6:0.25,isRocket?0.95:1,isRocket?0.85:0.75,isRocket?0.75:0.4,0.4,0.8);
      }
      const p=it.mesh.position;
      if(ctx.groundFn&&p.y<ctx.groundFn(p.x,p.z)+0.2){
        hits.push({proj:{ownerFaction:it.ownerFaction,ownerId:it.ownerId,dmg:it.dmg,kind:it.kind,aoe:it.aoe},pos:p.clone(),ground:true});
        this._release(it);
        continue;
      }
      if(ctx.entities){
        const sx=p.x-px0,sy=p.y-py0,sz=p.z-pz0,sLenSq=sx*sx+sy*sy+sz*sz;
        for(const e of ctx.entities){
          if(!e||e.dead)continue;
          if(e.ownerId===it.ownerId)continue;
          if(e.faction&&it.ownerFaction&&e.faction===it.ownerFaction)continue;
          const ep=e.getWorldPos?e.getWorldPos():e.pos;
          if(!ep||!Number.isFinite(ep.x))continue;
          const r=e.radius||3;
          let tSeg=1;
          if(sLenSq>1e-6){
            tSeg=((ep.x-px0)*sx+(ep.y-py0)*sy+(ep.z-pz0)*sz)/sLenSq;
            tSeg=tSeg<0?0:(tSeg>1?1:tSeg);
          }
          const cx=px0+sx*tSeg-ep.x,cy=py0+sy*tSeg-ep.y,cz=pz0+sz*tSeg-ep.z;
          if(cx*cx+cy*cy+cz*cz<r*r){
            hits.push({proj:{ownerFaction:it.ownerFaction,ownerId:it.ownerId,dmg:it.dmg,kind:it.kind,aoe:it.aoe},pos:new THREE.Vector3(px0+sx*tSeg,py0+sy*tSeg,pz0+sz*tSeg),entity:e});
            this._release(it);
            break;
          }
        }
      }
    }
    return hits;
  }
  clear(){
    for(const it of this.items){if(it.active)this._release(it);}
    for(const tr of this._trails){tr.mesh.visible=false;tr.busy=false;tr.owner=null;tr.hist.length=0;}
    for(const fl of this.flares){fl.active=false;fl.dead=true;fl.mesh.visible=false;}
  }
}

export class Shockwaves{
  constructor(scene){
    this.scene=scene;this.items=[];
    const geo=new THREE.RingGeometry(0.82,1,40);geo.rotateX(-Math.PI/2);
    for(let i=0;i<10;i++){
      const mat=new THREE.MeshBasicMaterial({color:0xffcc88,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});
      const mesh=new THREE.Mesh(geo,mat);mesh.visible=false;scene.add(mesh);
      this.items.push({active:false,mesh,t:0,dur:0.5,maxR:18});
    }
  }
  spawn(pos,maxR=22,colorHex=0xffb35c,dur=0.55){
    if(!pos||!Number.isFinite(pos.x))return;
    const s=this.items.find(x=>!x.active)||this.items[0];
    s.active=true;s.t=0;s.dur=dur;s.maxR=maxR;s.mesh.visible=true;s.mesh.position.copy(pos);s.mesh.material.color.set(colorHex);s.mesh.scale.setScalar(0.5);
  }
  update(dt){
    for(const s of this.items){
      if(!s.active)continue;
      s.t+=dt;const f=s.t/s.dur;
      if(f>=1){s.active=false;s.mesh.visible=false;continue;}
      s.mesh.scale.setScalar(1+f*s.maxR);s.mesh.material.opacity=0.8*(1-f);
    }
  }
}
