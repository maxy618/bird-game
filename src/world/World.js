import * as THREE from 'three';
import { mulberry32,rand } from '../engine/MathUtils.js';
import { waterMaterial } from '../shaders/Shaders.js';
import { MOODS,hashSeed } from '../missions/Missions.js';

// Аналитический рельеф: горы, уникальные овраги, судоходные реки, плотная застройка, блиндажи и 0 аллокаций в update().
function vhash(ix,iz,seed){let h=Math.imul(ix,374761393)+Math.imul(iz,668265263)+Math.imul(seed,1442695041);h=(h^(h>>13))*1274126177;return ((h^(h>>16))>>>0)/4294967295;}
function vnoise(x,z,seed){
  const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
  const sx=fx*fx*(3-2*fx),sz=fz*fz*(3-2*fz);
  const a=vhash(ix,iz,seed),b=vhash(ix+1,iz,seed),c=vhash(ix,iz+1,seed),d=vhash(ix+1,iz+1,seed);
  return a+(b-a)*sx+(c-a)*sz+(a-b-c+d)*sx*sz;
}
function fbm(x,z,seed){return vnoise(x,z,seed)*0.55+vnoise(x*2.1,z*2.1,seed+7)*0.3+vnoise(x*4.3,z*4.3,seed+13)*0.15;}

export function waterLevel(map){
  if(!map)return null;
  const b=map.biome;
  if(b==='dam')return 2.0;
  if(b==='jungle'||b==='coast')return 1.5;
  if(b==='steppe'||b==='canyon')return 1.1;
  return null;
}
export function riverZ(map,x){
  const b=map.biome;
  if(b==='dam')return 40+Math.sin(x*0.004)*58;
  if(b==='jungle')return Math.sin(x*0.0055)*135;
  if(b==='steppe')return -95+Math.sin(x*0.0042)*115;
  if(b==='canyon')return Math.sin(x*0.0048)*72;
  return null;
}

export function terrainHeight(map,x,z){
  const b=map.biome;let h=0;
  const seed=hashSeed(map.id)%999;
  const n=fbm(x*0.0042+31,z*0.0042-17,seed);
  const ridge=Math.abs(fbm(x*0.003-11,z*0.003+23,seed+51)-0.5)*2;
  const rDist=Math.hypot(x,z);
  const rimHills=THREE.MathUtils.clamp((rDist-680)/420,0,1)*(34+ridge*68);

  // Локальные естественные овраги (уникальный профиль рельефа вне города/ВПП)
  const ravLine=180+Math.sin(z*0.007+seed)*130;
  const ravine=Math.exp(-Math.pow((x-ravLine)/38,2))*16;

  if(b==='desert'){
    const dune=Math.sin(x*0.018+z*0.009)*4.2+Math.cos(z*0.014-x*0.006)*2.4;
    h=3+n*16+dune+fbm(x*0.022,z*0.022,5)*3.5+rimHills*0.95-ravine*0.65;
  }else if(b==='city'){
    const d=Math.max(Math.abs(x),Math.abs(z));
    const flat=THREE.MathUtils.clamp((d-520)/280,0,1);
    h=n*38*flat+fbm(x*0.01,z*0.01,9)*4*flat+rimHills*0.7*flat;
  }else if(b==='canyon'){
    const rz=riverZ(map,x);
    const channel=Math.exp(-Math.pow((z-rz)/58,2));
    const wall=THREE.MathUtils.clamp((Math.abs(z-rz)-120)/240,0,1);
    h=4.5+Math.pow(wall,1.45)*112+n*18*wall+fbm(x*0.011,z*0.011,3)*6-channel*14;
  }else if(b==='airbase'||b==='arctic'){
    const d=Math.max(Math.abs(x+40),Math.abs(z));
    const flat=THREE.MathUtils.clamp((d-540)/260,0,1);
    h=(b==='arctic'?4:1.5)+n*28*flat+rimHills*0.85*flat-(b==='arctic'?ravine*flat*0.5:0);
  }else if(b==='coast'){
    const shoreX=-140+Math.sin(z*0.005)*55;
    if(x<shoreX){
      h=Math.max(-10,(x-shoreX)*0.08)+fbm(x*0.015,z*0.015,2)*1.2;
    }else{
      h=Math.min(18,2.0+(x-shoreX)*0.042)+n*12+rimHills*0.65-ravine*0.4;
    }
  }else if(b==='dam'){
    const rz=riverZ(map,x);
    const river=Math.exp(-Math.pow((z-rz)/98,2));
    h=5.2+n*20+rimHills*0.85-river*19-ravine*0.45;
  }else if(b==='jungle'){
    const rz=riverZ(map,x);
    const river=Math.exp(-Math.pow((z-rz)/82,2));
    h=4.5+n*18+fbm(x*0.016,z*0.016,4)*4+rimHills*0.75-river*18;
  }else if(b==='quarry'){
    const rad=Math.hypot(x*0.85,z);
    const ter=Math.floor(THREE.MathUtils.clamp((rad-90)/85,0,5));
    h=ter*6.5+n*9+rimHills*0.7-ravine*0.4;
  }else{ // steppe — холмы, овраги и река с бродом и мостами!
    const rz=riverZ(map,x);
    const river=Math.exp(-Math.pow((z-rz)/68,2));
    h=4.8+n*26+fbm(x*0.008,z*0.008,6)*8+rimHills*0.95-ravine-river*17;
  }
  return h;
}

function canvasTexture(draw,w=512,h=512,rep){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep[0],rep[1]);}
  return t;
}

function terrainDetailTexture(biome){
  return canvasTexture((x,w,h)=>{
    x.fillStyle='#dfdfdf';x.fillRect(0,0,w,h);
    if(biome==='desert'){
      for(let y=0;y<h;y+=6){
        x.fillStyle=y%12===0?'rgba(255,248,230,0.18)':'rgba(120,95,60,0.14)';
        x.fillRect(0,y,w,3);
      }
      for(let i=0;i<1600;i++){x.fillStyle=`rgba(90,70,40,${Math.random()*0.16})`;x.fillRect(Math.random()*w,Math.random()*h,2,2);}
    }else if(biome==='city'||biome==='airbase'){
      x.fillStyle='#cfcfcf';x.fillRect(0,0,w,h);
      x.strokeStyle='rgba(60,70,80,0.24)';x.lineWidth=2;
      for(let i=0;i<=w;i+=32){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(w,i);x.stroke();}
      for(let i=0;i<1200;i++){x.fillStyle=`rgba(0,0,0,${Math.random()*0.11})`;x.fillRect(Math.random()*w,Math.random()*h,2,2);}
    }else{
      for(let i=0;i<2400;i++){
        x.fillStyle=Math.random()<0.5?`rgba(255,255,255,${Math.random()*0.13})`:`rgba(20,30,15,${Math.random()*0.16})`;
        x.fillRect(Math.random()*w,Math.random()*h,3+Math.random()*5,2+Math.random()*4);
      }
    }
  },256,256,[40,40]);
}

export function facadeTexture(base,lit,rng){
  return canvasTexture((x,w,h)=>{
    x.fillStyle=base;x.fillRect(0,0,w,h);
    for(let i=0;i<700;i++){x.fillStyle=`rgba(${20+rng()*30|0},${18+rng()*25|0},${15+rng()*22|0},${rng()*0.12})`;x.fillRect(rng()*w,rng()*h,2+rng()*16,2+rng()*26);}
    x.fillStyle='rgba(0,0,0,0.18)';
    for(let y=0;y<h;y+=h/12)x.fillRect(0,y,w,3);
    const cols=7,rows=12,cw=w/cols,rh=h/rows;
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      if(j===rows-1){
        x.fillStyle='rgba(16,22,28,0.65)';
        x.fillRect(i*cw+cw*0.14,j*rh+rh*0.18,cw*0.72,rh*0.72);
        continue;
      }
      const on=rng()<lit;
      x.fillStyle=on?(rng()<0.7?'#ffd482':'#9ee2ff'):(rng()<0.5?'#1d2936':'#2a3a4a');
      x.fillRect(i*cw+cw*0.2,j*rh+rh*0.22,cw*0.6,rh*0.52);
      x.fillStyle='rgba(255,255,255,.22)';x.fillRect(i*cw+cw*0.2,j*rh+rh*0.22,cw*0.6,2);
      if(rng()<0.16){x.fillStyle='rgba(0,0,0,.38)';x.fillRect(i*cw+cw*0.16,j*rh+rh*0.78,cw*0.68,4);}
    }
    x.fillStyle='rgba(0,0,0,.55)';x.fillRect(0,h-8,w,8);
  },256,512);
}

export function roadTexture(){
  return canvasTexture((x,w,h)=>{
    x.fillStyle='#2e3238';x.fillRect(0,0,w,h);
    for(let i=0;i<1600;i++){x.fillStyle=`rgba(255,255,255,${Math.random()*0.05})`;x.fillRect(Math.random()*w,Math.random()*h,2,2);}
    x.fillStyle='#e8d86a';for(let y=0;y<h;y+=64)x.fillRect(w/2-3,y,6,34);
    x.fillStyle='#e8e8e8';x.fillRect(8,0,5,h);x.fillRect(w-13,0,5,h);
  },128,512,[1,24]);
}

export function runwayTexture(){
  return canvasTexture((x,w,h)=>{
    x.fillStyle='#3d4148';x.fillRect(0,0,w,h);
    for(let i=0;i<2200;i++){x.fillStyle=`rgba(0,0,0,${Math.random()*0.14})`;x.fillRect(Math.random()*w,Math.random()*h,3,3);}
    x.fillStyle='#e8e8e8';
    for(let y=20;y<h-60;y+=90)x.fillRect(w/2-4,y,8,46);
    x.fillRect(10,0,6,h);x.fillRect(w-16,0,6,h);
    for(const yy of[26,h-52])for(let i=0;i<8;i++)x.fillRect(36+i*(w-72)/7,yy,26,10);
  },256,1024,[1,1]);
}

function mat(color,rough=0.9,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,transparent:false,opacity:1,depthWrite:true,depthTest:true});}

const M4=new THREE.Matrix4(),QT=new THREE.Quaternion(),EU=new THREE.Euler(),SC=new THREE.Vector3(),PS=new THREE.Vector3();
function setInst(im,i,x,y,z,ry,sx,sy,sz){
  EU.set(0,ry,0);QT.setFromEuler(EU);PS.set(x,y,z);SC.set(sx,sy,sz);M4.compose(PS,QT,SC);im.setMatrixAt(i,M4);
}
const _um=new THREE.Matrix4(),_uq=new THREE.Quaternion(),_ue=new THREE.Euler(),_uv=new THREE.Vector3(),_usc=new THREE.Vector3(1,1,1);
const PROP_PAL=[0x4e5a38,0x7d4c2c,0x3c444d,0x8f7444,0x6e2e24,0x5e655c];

export class World{
  constructor(map){
    this.map=map;this.mood=MOODS[map.mood]||MOODS.day;
    this.rng=mulberry32(hashSeed(map.id)*7+11);
    this.group=new THREE.Group();this.buildings=[];this.platforms=[];this.colliders=[];this.thermals=[];this.flames=[];this.radars=[];this.beacons=[];this.clouds=null;this.waterMats=[];
    this.waterY=waterLevel(map);
  }
  ground(x,z){
    let g=terrainHeight(this.map,x,z);
    for(const p of this.platforms){
      if(Math.abs(x-p.x)<=p.hw&&Math.abs(z-p.z)<=p.hd&&p.top>g) g=p.top;
    }
    return g;
  }
  isInWater(x,y,z){
    if(this.waterY===null)return false;
    const solid=this.ground(x,z);
    return solid<this.waterY-0.2&&y<=this.waterY+0.35;
  }
  nearestShore(x,z){
    // Поиск ближайшего сухого берега веерным лучом
    if(this.waterY===null)return new THREE.Vector3(x,this.ground(x,z),z);
    let best=null,bd=Infinity;
    for(let a=0;a<16;a++){
      const ang=(a/16)*Math.PI*2;
      for(let r=25;r<=420;r+=35){
        const px=x+Math.cos(ang)*r,pz=z+Math.sin(ang)*r;
        const gy=this.ground(px,pz);
        if(gy>this.waterY+0.8){
          if(r<bd){bd=r;best=new THREE.Vector3(px,gy,pz);}
          break;
        }
      }
    }
    return best||new THREE.Vector3(this.map.spawn.x,this.ground(this.map.spawn.x,this.map.spawn.z),this.map.spawn.z);
  }
  riverWaypoints(){
    const b=this.map.biome;
    if(b==='coast'){
      return [
        new THREE.Vector3(-420,this.waterY,-380),
        new THREE.Vector3(-340,this.waterY,0),
        new THREE.Vector3(-440,this.waterY,360),
        new THREE.Vector3(-560,this.waterY,120)
      ];
    }
    if(this.waterY===null)return null;
    const pts=[];
    for(const px of [-520,-180,180,520]){
      const pz=riverZ(this.map,px);
      if(pz!==null)pts.push(new THREE.Vector3(px,this.waterY,pz));
    }
    return pts.length?pts:null;
  }
  build(scene){
    const rng=this.rng,map=this.map,b=map.biome;
    const SIZE=2400,SEG=148;
    const tg=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG);tg.rotateX(-Math.PI/2);
    const pos=tg.attributes.position;const colors=new Float32Array(pos.count*3);
    const cSand=new THREE.Color(0xd6b076),cGrass=new THREE.Color(0x5e723d),cRock=new THREE.Color(0x887866),cSnow=new THREE.Color(0xeef2f6),cCity=new THREE.Color(0x4e545c),cJungle=new THREE.Color(0x365e2e),cQuarry=new THREE.Color(0xa68662);
    const tmpC=new THREE.Color();
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);const h=terrainHeight(map,x,z);pos.setY(i,h);
      const dry=fbm(x*0.008+80,z*0.008+40,21);
      tmpC.copy(b==='desert'?cSand:b==='arctic'?cSnow:b==='city'?cCity:b==='jungle'?cJungle:b==='quarry'?cQuarry:cGrass);
      if(b!=='city'&&b!=='arctic'&&h>24)tmpC.lerp(cRock,Math.min(1,(h-24)/32));
      if(this.waterY!==null&&h<this.waterY+1.6)tmpC.lerp(cSand,0.72);
      if(b==='steppe')tmpC.lerp(cSand,dry*0.4);
      tmpC.offsetHSL(0,0,(dry-0.5)*0.08);
      colors[i*3]=tmpC.r;colors[i*3+1]=tmpC.g;colors[i*3+2]=tmpC.b;
    }
    tg.setAttribute('color',new THREE.BufferAttribute(colors,3));tg.computeVertexNormals();
    const detailTex=terrainDetailTexture(b);
    const terrain=new THREE.Mesh(tg,new THREE.MeshStandardMaterial({
      vertexColors:true,map:detailTex,bumpMap:detailTex,bumpScale:0.20,roughness:0.94,metalness:0,transparent:false
    }));
    terrain.receiveShadow=true;this.group.add(terrain);

    // Честная вода в реках и на побережье
    if(this.waterY!==null){
      const wm=waterMaterial(this.mood);this.waterMats.push(wm);
      const water=new THREE.Mesh(new THREE.PlaneGeometry(SIZE,SIZE,48,48),wm);
      water.rotation.x=-Math.PI/2;
      water.position.y=this.waterY;
      if(b==='coast')water.position.x=-480;
      this.group.add(water);
    }

    this.buildCity(); // Строим плотные кварталы в городах и жилые посёлки / опорники на всех картах!
    this.buildNature();
    this.buildBiomeStructures();
    this.buildRoadsAndBunkers();

    // Термики
    const nth=b==='desert'||b==='canyon'?5:4;
    for(let i=0;i<nth;i++){
      const x=rand(rng,-650,650),z=rand(rng,-650,650);
      this.thermals.push({x,z,y:terrainHeight(map,x,z),radius:55,lift:11});
      const col=new THREE.Mesh(new THREE.CylinderGeometry(24,32,220,12,1,true),
        new THREE.MeshBasicMaterial({color:0xfff2cc,transparent:true,opacity:0.045,depthWrite:false,side:THREE.DoubleSide}));
      col.position.set(x,110,z);this.group.add(col);
    }

    this.buildClouds();
    this.buildBackdrop();

    // Граница карты 1100 м
    {
      const wallMat=new THREE.MeshBasicMaterial({color:0x7ad0ff,transparent:true,opacity:0.045,side:THREE.DoubleSide,depthWrite:false});
      const wall=new THREE.Mesh(new THREE.CylinderGeometry(1100,1100,620,48,1,true),wallMat);
      wall.position.y=250;this.group.add(wall);this.boundaryMat=wallMat;
      const ringTop=new THREE.Mesh(new THREE.TorusGeometry(1100,2.2,6,64),new THREE.MeshBasicMaterial({color:0x7ad0ff,transparent:true,opacity:0.32}));
      ringTop.rotation.x=Math.PI/2;ringTop.position.y=470;this.group.add(ringTop);
    }

    const flock=new THREE.Group();this.flock=flock;scene.add(flock);
    this.group.userData.flock=flock;
    const birdGeo=new THREE.ConeGeometry(1.4,5,4);birdGeo.rotateX(Math.PI/2);
    const birdMat=new THREE.MeshBasicMaterial({color:0x1a2028});
    this.ambientBirds=new THREE.InstancedMesh(birdGeo,birdMat,36);
    this.ambientBirds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flock.add(this.ambientBirds);
    return this.group;
  }

  buildCity(){
    const rng=this.rng,map=this.map,b=map.biome;
    const night=map.mood==='night'||map.mood==='sunset'||map.mood==='storm';
    const lit=night?0.38:0.08;
    const facades=[
      facadeTexture('#837b70',lit,rng),
      facadeTexture('#5d6872',lit,rng),
      facadeTexture('#75675a',lit,rng)
    ];
    const mats=facades.map(t=>new THREE.MeshStandardMaterial({map:t,roughness:0.86,transparent:false}));
    const boxGeo=new THREE.BoxGeometry(1,1,1);boxGeo.translate(0,0.5,0);
    const placements=[[],[],[]];

    const isCity=b==='city';
    const step=isCity?62:(b==='airbase'||b==='coast'?110:125);
    const lim=isCity?560:480;
    const dropRate=isCity?0.12:(b==='desert'||b==='canyon'?0.52:0.38);

    for(let gx=-lim;gx<=lim;gx+=step)for(let gz=-lim;gz<=lim;gz+=step){
      if(rng()<dropRate)continue;
      const jitter=14;
      const x=gx+rand(rng,-jitter,jitter),z=gz+rand(rng,-jitter,jitter);
      if(Math.hypot(x,z)<65)continue;
      if(Math.hypot(x-map.spawn.x,z-map.spawn.z)<72)continue;
      if((b==='airbase'||b==='arctic')&&Math.abs(x)<70&&Math.abs(z)<530)continue;
      const gy=terrainHeight(map,x,z);
      if(this.waterY!==null&&gy<this.waterY+1.8)continue;
      if(b==='canyon'&&gy>34)continue;
      const w=isCity?rand(rng,22,42):rand(rng,12,24),d=isCity?rand(rng,22,42):rand(rng,12,24);
      if(isCity&&[-330,-165,0,165,330].some(r=>Math.abs(x-r)<w*0.5+13||Math.abs(z-r)<d*0.5+13))continue;
      const hgt=isCity?rand(rng,24,night?135:84):rand(rng,7,20);
      const grp=Math.floor(rng()*3);
      placements[grp].push({x,z,w,d,h:hgt,gy,ry:(rng()<0.5?0:Math.PI/2)});
      this.buildings.push({x,z,hw:w/2,hd:d/2,top:gy+hgt});
      this.platforms.push({x,z,hw:w/2+0.5,hd:d/2+0.5,top:gy+hgt,kind:'roof'});
    }
    const total=placements.flat().length;
    if(!total)return;
    const roofMat=mat(0x3a3f46,0.92);
    const gableMat=mat(b==='desert'||b==='canyon'?0x8a6d4b:0x6d3b32,0.88);
    const roofIM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,0.7,1),roofMat,total);
    // Двускатные крыши для деревенских домов и пристройки-крылья
    const gableGeo=new THREE.CylinderGeometry(0.72,0.72,1,3);gableGeo.rotateZ(Math.PI/2);gableGeo.rotateY(Math.PI/2);
    const gableIM=new THREE.InstancedMesh(gableGeo,gableMat,total);
    const annexIM=new THREE.InstancedMesh(boxGeo,mats[1],total*2);
    const fenceIM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,2.2,0.45),mat(0x524c44,0.92),total*4);
    const stepIM=new THREE.InstancedMesh(boxGeo,mat(0x505862,0.85),total);
    const acIM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat(0x8c949c,0.55,0.4),total*3);
    const antIM=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08,0.14,7,5),mat(0x555b62,0.5,0.6),total);
    let ri=0,gi2=0,ani=0,fni=0,ai=0,si=0;
    placements.forEach((list,gi)=>{
      if(!list.length)return;
      const im=new THREE.InstancedMesh(boxGeo,mats[gi],list.length);
      im.castShadow=true;im.receiveShadow=true;
      list.forEach((p,i)=>{
        setInst(im,i,p.x,p.gy,p.z,p.ry,p.w,p.h,p.d);
        if(!isCity&&p.h<17){
          setInst(gableIM,gi2++,p.x,p.gy+p.h+p.w*0.26,p.z,p.ry,p.w*0.95,p.w*0.48,p.d*1.04);
          // Деревенская пристройка и дымоход-труба + дворовый забор
          if(ani<total*2)setInst(annexIM,ani++,p.x+Math.cos(p.ry)*(p.w*0.48),p.gy,p.z-Math.sin(p.ry)*(p.w*0.48),p.ry,p.w*0.42,p.h*0.58,p.d*0.62);
          for(let f=0;f<3&&fni<total*4;f++){
            const side=f===0?1:(f===1?-1:0),dz=f===2?(p.d*0.75):0,dx=side*(p.w*0.76);
            setInst(fenceIM,fni++,p.x+dx,p.gy+1.0,p.z+dz,f===2?0:Math.PI/2,f===2?p.w*1.5:p.d*1.35,1,1);
          }
        }else{
          setInst(roofIM,ri++,p.x,p.gy+p.h+0.35,p.z,p.ry,p.w+1.2,1,p.d+1.2);
          if(p.h>24){setInst(stepIM,si++,p.x,p.gy+p.h+0.5,p.z,p.ry,p.w*0.48,Math.min(10,p.h*0.18),p.d*0.48);}
        }
        if(ai<total*3)setInst(acIM,ai++,p.x+rand(rng,-p.w/4,p.w/4),p.gy+p.h+1.4,p.z+rand(rng,-p.d/4,p.d/4),rng()*3,3.2,2.2,2.8);
        setInst(antIM,Math.min(ri+gi2-1,total-1),p.x+rand(rng,-p.w/3,p.w/3),p.gy+p.h+3.8,p.z+rand(rng,-p.d/3,p.d/3),0,1,1,1);
      });
      im.instanceMatrix.needsUpdate=true;this.group.add(im);
    });
    roofIM.count=ri;gableIM.count=gi2;annexIM.count=ani;fenceIM.count=fni;stepIM.count=si;acIM.count=ai;antIM.count=Math.min(ri+gi2,total);
    roofIM.instanceMatrix.needsUpdate=gableIM.instanceMatrix.needsUpdate=annexIM.instanceMatrix.needsUpdate=fenceIM.instanceMatrix.needsUpdate=stepIM.instanceMatrix.needsUpdate=acIM.instanceMatrix.needsUpdate=antIM.instanceMatrix.needsUpdate=true;
    gableIM.castShadow=annexIM.castShadow=true;annexIM.receiveShadow=fenceIM.receiveShadow=true;
    this.group.add(roofIM,gableIM,annexIM,fenceIM,stepIM,acIM,antIM);

    const bcGeo=new THREE.SphereGeometry(0.9,8,6);
    const bcIM=new THREE.InstancedMesh(bcGeo,new THREE.MeshStandardMaterial({color:0x220000,emissive:0xff2222,emissiveIntensity:1.5,transparent:false}),Math.min(80,total));
    let bi=0;
    for(const bl of this.buildings){if(bi>=80)break;if(bl.top>45){setInst(bcIM,bi++,bl.x,bl.top+2.5,bl.z,0,1,1,1);}}
    bcIM.count=bi;bcIM.instanceMatrix.needsUpdate=true;this.group.add(bcIM);this.beacons.push({mat:bcIM.material,inst:bcIM});

    if(isCity){
      const roadMat=new THREE.MeshStandardMaterial({map:roadTexture(),roughness:.95,transparent:false});
      const roadGeo=new THREE.PlaneGeometry(20,1220);roadGeo.rotateX(-Math.PI/2);
      for(const off of[-330,-165,0,165,330]){
        const r1=new THREE.Mesh(roadGeo,roadMat);r1.position.set(off,0.18,0);r1.receiveShadow=true;this.group.add(r1);
        const r2=new THREE.Mesh(roadGeo,roadMat);r2.rotation.y=Math.PI/2;r2.position.set(0,0.18,off);r2.receiveShadow=true;this.group.add(r2);
      }
      // Надземные эстакады-мосты по краям города
      const conc=mat(0x60666e,0.88);
      for(const ez of[-250,250]){
        const ov=new THREE.Mesh(new THREE.BoxGeometry(1060,2.2,16),conc);ov.position.set(0,14,ez);ov.castShadow=ov.receiveShadow=true;this.group.add(ov);
        this.platforms.push({x:0,z:ez,hw:530,hd:8,top:15.2,kind:'bridge'});
        for(let px=-450;px<=450;px+=150){const p=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.8,14,8),conc);p.position.set(px,7,ez);this.group.add(p);}
      }
      const poleIM=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14,0.2,8,6),mat(0x3a3f45,0.5,0.6),88);
      const lampIM=new THREE.InstancedMesh(new THREE.SphereGeometry(0.55,8,6),new THREE.MeshStandardMaterial({color:0x332200,emissive:this.mood.sunColor,emissiveIntensity:map.mood==='night'?2.2:0.4,transparent:false}),88);
      let li=0;
      for(let i=-440;i<=440&&li<88;i+=34){for(const off of[-330,-165,0,165,330]){if(li>=88)break;setInst(poleIM,li,i,4,off+11,0,1,1,1);setInst(lampIM,li,i,8.2,off+11,0,1,1,1);li++;}}
      poleIM.count=lampIM.count=Math.min(li,88);poleIM.instanceMatrix.needsUpdate=lampIM.instanceMatrix.needsUpdate=true;
      this.group.add(poleIM,lampIM);

      const carIM=new THREE.InstancedMesh(boxGeo,new THREE.MeshStandardMaterial({roughness:.45,metalness:.5,transparent:false}),110);
      const cabIM=new THREE.InstancedMesh(new THREE.BoxGeometry(2,0.9,1.9),mat(0x1c242e,0.3,0.4),110);
      const ccol=new THREE.Color();
      for(let ci=0;ci<110;ci++){
        const onRoad=rng()<0.65;
        const x=onRoad?[-330,-165,0,165,330][Math.floor(rng()*5)]+rand(rng,-6,6):rand(rng,-480,480);
        const z=rand(rng,-520,520);
        setInst(carIM,ci,x,0.4,z,rng()<0.5?0:Math.PI/2,1.8,1.1,4.4);
        setInst(cabIM,ci,x,1.35,z,rng()<0.5?0:Math.PI/2,1.6,0.9,2.2);
        ccol.setHSL(rng(),0.25,rand(rng,0.22,0.52));carIM.setColorAt(ci,ccol);
      }
      carIM.instanceMatrix.needsUpdate=cabIM.instanceMatrix.needsUpdate=true;
      this.group.add(carIM,cabIM);

      const neonCols=[0xff3c78,0x33ccff,0xffaa22,0x7aff5a,0xb46aff];
      const neonMat=new THREE.MeshStandardMaterial({color:0x111111,emissive:0xffffff,emissiveIntensity:night?1.7:0.3,transparent:false});
      let ni=0;const neonCount=52;
      const neonIM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,0.5),neonMat,neonCount);
      const nc=new THREE.Color();
      for(const bl of this.buildings){if(ni>=neonCount)break;if(rng()<0.35)continue;
        const side=rng()<0.5?1:-1;
        setInst(neonIM,ni,bl.x+side*(bl.hw+0.4),rand(rng,12,Math.max(14,bl.top-8)),bl.z,side>0?Math.PI/2:-Math.PI/2,rand(rng,6,14),rand(rng,2,4),1);
        nc.set(neonCols[Math.floor(rng()*neonCols.length)]);neonIM.setColorAt(ni,nc);ni++;
      }
      neonIM.count=ni;neonIM.instanceMatrix.needsUpdate=true;this.group.add(neonIM);
      if(neonCount>0){const pl=new THREE.PointLight(0xff77aa,0,260,1.6);pl.position.set(0,60,0);this.group.add(pl);this.group.userData.cityLight=pl;}
    }
  }

  buildNature(){
    const rng=this.rng,map=this.map,b=map.biome;
    const isArctic=b==='arctic',isDesert=b==='desert'||b==='canyon',isJungle=b==='jungle';
    const treeCount=Math.max(Math.round((map.trees||80)*1.9),isArctic?18:165);
    if(treeCount>0){
      const trunkIM=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22,0.54,6.4,6),mat(isArctic?0x5c4a3a:0x4c3724,0.95),treeCount);
      const leafGeo1=isDesert
        ?new THREE.CylinderGeometry(4.6,1.3,1.8,8)
        :isJungle?new THREE.IcosahedronGeometry(4.2,1):new THREE.ConeGeometry(3.8,6.5,7);
      const leafGeo2=isDesert
        ?new THREE.CylinderGeometry(3.2,0.9,1.4,7)
        :isJungle?new THREE.DodecahedronGeometry(3.1,1):new THREE.ConeGeometry(2.9,5.8,7);
      const leafGeo3=new THREE.ConeGeometry(1.9,4.2,6);
      const leafMat1=mat(isJungle?0x26632b:isDesert?0x6e6a3c:isArctic?0x2a4538:0x325b2a,0.9);
      const leafMat2=mat(isJungle?0x38843e:isDesert?0x847e49:isArctic?0x466355:0x447539,0.88);
      const leafIM1=new THREE.InstancedMesh(leafGeo1,leafMat1,treeCount);
      const leafIM2=new THREE.InstancedMesh(leafGeo2,leafMat2,treeCount);
      const leafIM3=new THREE.InstancedMesh(leafGeo3,leafMat2,treeCount);
      trunkIM.castShadow=leafIM1.castShadow=true;
      let placed=0,tries=0;
      while(placed<treeCount&&tries<treeCount*30){
        tries++;
        const x=rand(rng,-1060,1060),z=rand(rng,-1060,1060);
        if(Math.hypot(x-map.spawn.x,z-map.spawn.z)<52)continue;
        if(b==='city'&&Math.max(Math.abs(x),Math.abs(z))<520&&rng()<0.80)continue;
        if((b==='airbase'||b==='arctic')&&Math.abs(x)<70&&Math.abs(z)<530)continue;
        const y=terrainHeight(map,x,z);
        if(this.waterY!==null&&y<this.waterY+1.3)continue;
        const s=rand(rng,1.05,2.45),rot=rng()*6;
        setInst(trunkIM,placed,x,y+3.2*s,z,rot,s,s,s);
        setInst(leafIM1,placed,x,y+(isDesert?5.8:6.8)*s,z,rot,s,s,s);
        setInst(leafIM2,placed,x+rand(rng,-1.2,1.2),y+(isDesert?7.2:10.4)*s,z+rand(rng,-1.2,1.2),rot+1.1,s,s,s);
        setInst(leafIM3,placed,x,y+(isDesert?8.1:13.2)*s,z,rot+2.2,isDesert?0.6*s:s,isDesert?0.45*s:s,isDesert?0.6*s:s);
        this.colliders.push({x,z,r:1.3*s,top:y+12*s,kind:'tree'});
        placed++;
      }
      trunkIM.count=leafIM1.count=leafIM2.count=leafIM3.count=placed;
      trunkIM.instanceMatrix.needsUpdate=leafIM1.instanceMatrix.needsUpdate=leafIM2.instanceMatrix.needsUpdate=leafIM3.instanceMatrix.needsUpdate=true;
      this.group.add(trunkIM,leafIM1,leafIM2,leafIM3);
    }

    // Плотный нижний ярус в 10x: 4200 пучков травы/осоки + 1100 кустарников/папоротников + валуны со сколами
    const grassCount=isArctic?900:(isDesert?1800:4200);
    const grassGeo=new THREE.ConeGeometry(0.42,1.75,4);grassGeo.translate(0,0.85,0);
    const grassMat=new THREE.MeshStandardMaterial({roughness:0.94,metalness:0,transparent:false});
    const grassIM=new THREE.InstancedMesh(grassGeo,grassMat,grassCount);
    const gcol=new THREE.Color();
    const gBase=isArctic?0xaec2ce:isDesert?0x9e8c54:isJungle?0x2e6f2c:0x4b7434;
    let gi=0;
    for(let i=0;i<grassCount*2&&gi<grassCount;i++){
      const clusterX=rand(rng,-920,920),clusterZ=rand(rng,-920,920);
      const countCl=Math.min(6,grassCount-gi);
      for(let c=0;c<countCl;c++){
        const x=clusterX+rand(rng,-7,7),z=clusterZ+rand(rng,-7,7);
        const y=terrainHeight(map,x,z);
        if(this.waterY!==null&&y<this.waterY-0.35)continue;
        if((b==='airbase'||b==='arctic')&&Math.abs(x)<52&&Math.abs(z)<510)continue;
        const nearW=this.waterY!==null&&y<this.waterY+1.4;
        const sc=nearW?rand(rng,1.2,2.2):rand(rng,0.65,1.55);
        setInst(grassIM,gi,x,y-0.05,z,rng()*6,sc,sc*(nearW?1.4:1),sc);
        gcol.setHex(nearW?0x3a6e42:gBase).offsetHSL(rand(rng,-0.03,0.03),rand(rng,-0.08,0.08),rand(rng,-0.1,0.1));
        grassIM.setColorAt(gi,gcol);
        gi++;
      }
    }
    grassIM.count=gi;grassIM.instanceMatrix.needsUpdate=true;if(grassIM.instanceColor)grassIM.instanceColor.needsUpdate=true;
    this.group.add(grassIM);

    const shrubCount=isArctic?260:1150;
    const shrubGeo=isDesert?new THREE.DodecahedronGeometry(0.95,0):new THREE.IcosahedronGeometry(1.1,1);
    const shrubIM=new THREE.InstancedMesh(shrubGeo,new THREE.MeshStandardMaterial({roughness:0.92,transparent:false}),shrubCount);
    let shi=0;
    for(let i=0;i<shrubCount*2&&shi<shrubCount;i++){
      const x=rand(rng,-960,960),z=rand(rng,-960,960);
      const y=terrainHeight(map,x,z);
      if(this.waterY!==null&&y<this.waterY+0.8)continue;
      if((b==='airbase'||b==='arctic')&&Math.abs(x)<56&&Math.abs(z)<510)continue;
      const sx=rand(rng,0.9,2.6),sy=rand(rng,0.65,1.65);
      setInst(shrubIM,shi,x,y+sy*0.45,z,rng()*6,sx,sy,sx*rand(rng,0.8,1.2));
      gcol.setHex(isArctic?0xc9dae4:isDesert?0x847644:0x365b29).offsetHSL(0,0,rand(rng,-0.08,0.08));
      shrubIM.setColorAt(shi,gcol);shi++;
    }
    shrubIM.count=shi;shrubIM.instanceMatrix.needsUpdate=true;if(shrubIM.instanceColor)shrubIM.instanceColor.needsUpdate=true;
    this.group.add(shrubIM);

    const rockGeo=new THREE.DodecahedronGeometry(1,0);
    {const p=rockGeo.attributes.position;for(let i=0;i<p.count;i++){const s=1+(vhash(i,7,3)-0.5)*0.55;p.setXYZ(i,p.getX(i)*s,p.getY(i)*s*0.8,p.getZ(i)*s);}rockGeo.computeVertexNormals();}
    const rockCount=b==='canyon'?520:b==='desert'?320:280;
    const rockIM=new THREE.InstancedMesh(rockGeo,mat(isArctic?0x9fb2c2:0x7d6e5a,0.96),rockCount);
    const pebbleIM=new THREE.InstancedMesh(rockGeo,mat(isArctic?0x7d8f9e:0x665a4a,0.98),rockCount*3);
    rockIM.castShadow=true;
    let rPlaced=0,pPlaced=0;
    for(let i=0;i<rockCount*2&&rPlaced<rockCount;i++){
      const x=rand(rng,-1050,1050),z=rand(rng,-1050,1050);
      if(Math.hypot(x-map.spawn.x,z-map.spawn.z)<42)continue;
      const y=terrainHeight(map,x,z);
      if(this.waterY!==null&&y<this.waterY+0.6)continue;
      const s=rand(rng,0.9,b==='canyon'?7.8:4.4),sy=s*rand(rng,0.72,1.18);
      setInst(rockIM,rPlaced++,x,y+s*0.28,z,rng()*6,s,sy,s);
      if(s>1.8)this.colliders.push({x,z,r:s*1.05,top:y+sy*1.15,kind:'rock'});
      for(let k=0;k<3&&pPlaced<rockCount*3;k++){
        const ps=s*rand(rng,0.22,0.45),pa=rng()*6,pr=s*rand(rng,0.9,1.8);
        setInst(pebbleIM,pPlaced++,x+Math.cos(pa)*pr,y+ps*0.2,z+Math.sin(pa)*pr,rng()*6,ps,ps*0.75,ps);
      }
    }
    rockIM.count=rPlaced;pebbleIM.count=pPlaced;
    rockIM.instanceMatrix.needsUpdate=pebbleIM.instanceMatrix.needsUpdate=true;
    this.group.add(rockIM,pebbleIM);

    // Промышленные бочки, ящики, катушки кабеля и паллеты в 3x плотнее (без мелких теней)
    const propCount=Math.round(380*Math.max(1,map.props));
    const barrelIM=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55,0.55,1.4,9),new THREE.MeshStandardMaterial({roughness:.62,metalness:.35,transparent:false}),propCount);
    const crateIM=new THREE.InstancedMesh(new THREE.BoxGeometry(1.4,1,1.4),mat(0x7a6238,0.9),propCount);
    const ccol=new THREE.Color();let bi=0,ci=0;
    for(let i=0;i<propCount;i++){
      let x,z;
      if(i<propCount*0.55&&this.buildings.length){const bl=this.buildings[Math.floor(rng()*this.buildings.length)];x=bl.x+rand(rng,-30,30);z=bl.z+rand(rng,-30,30);}
      else{x=rand(rng,-760,760);z=rand(rng,-760,760);}
      const y=terrainHeight(map,x,z);
      if(this.waterY!==null&&y<this.waterY+0.8)continue;
      if(i%2===0){
        setInst(barrelIM,bi,x,y+0.7,z,rng()*3,1,1,1);
        ccol.setHex(PROP_PAL[Math.floor(rng()*PROP_PAL.length)]);barrelIM.setColorAt(bi,ccol);bi++;
      }else{
        setInst(crateIM,ci++,x,y+0.5,z,rng()*3,rand(rng,0.8,1.6),rand(rng,0.7,1.25),rand(rng,0.8,1.6));
      }
    }
    barrelIM.count=bi;crateIM.count=ci;
    barrelIM.instanceMatrix.needsUpdate=crateIM.instanceMatrix.needsUpdate=true;
    this.group.add(barrelIM,crateIM);

    const poleGeo=new THREE.CylinderGeometry(0.16,0.26,11,6);
    const poleIM=new THREE.InstancedMesh(poleGeo,mat(0x4a3d2c,0.95),24);
    const pts=[];
    const baseZ=b==='dam'?-460:-570;
    for(let i=0;i<24;i++){
      const x=-760+i*66,z=baseZ+Math.sin(i*0.6)*32;
      const y=Math.max(2.2,terrainHeight(map,x,z));
      setInst(poleIM,i,x,y+5.5,z,0,1,1,1);
      if(i>0){
        const px=-760+(i-1)*66,pz=baseZ+Math.sin((i-1)*0.6)*32,py=Math.max(2.2,terrainHeight(map,px,pz));
        pts.push(px,py+10.4,pz,x,y+10.4,z,px,py+9.4,pz+2,x,y+9.4,z+2);
      }
    }
    poleIM.instanceMatrix.needsUpdate=true;this.group.add(poleIM);
    const wireGeo=new THREE.BufferGeometry();wireGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    this.group.add(new THREE.LineSegments(wireGeo,new THREE.LineBasicMaterial({color:0x14181e})));

    for(const [x,z] of [[620,-520],[-650,550],[520,680]]){
      const y=Math.max(2,terrainHeight(map,x,z));
      const tower=new THREE.Group();
      const legMat=mat(0x5a6068,0.5,0.6);
      for(let i=0;i<3;i++){const a=i/3*Math.PI*2;const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.5,46,5),legMat);
        leg.position.set(Math.cos(a)*5,23,Math.sin(a)*5);leg.rotation.z=Math.cos(a)*0.18;leg.rotation.x=-Math.sin(a)*0.18;tower.add(leg);}
      const dish=new THREE.Mesh(new THREE.SphereGeometry(5,12,8,0,Math.PI*2,0,Math.PI*0.35),mat(0xc8ccd2,0.4,0.5));
      dish.position.y=40;tower.add(dish);
      const bc=new THREE.Mesh(new THREE.SphereGeometry(0.8,8,6),new THREE.MeshStandardMaterial({color:0x220000,emissive:0xff3333,emissiveIntensity:2,transparent:false}));
      bc.position.y=47;tower.add(bc);this.beacons.push({mat:bc.material,mesh:bc});
      tower.position.set(x,y,z);this.group.add(tower);
      this.colliders.push({x,z,r:5.5,top:y+46,kind:'tower'});
    }
  }

  buildRoadsAndBunkers(){
    const rng=this.rng,map=this.map,b=map.biome;
    if(b==='city')return;
    const conc=mat(0x6e737b,0.9),wood=mat(0x6e5132,0.92),sand=mat(0xa8915e,0.95),steel=mat(0x4a5058,0.5,0.65);

    // Магистральная дорога, плавно огибающая рельеф, с пандусами и мостовыми опорами над рекой
    const segN=96,roadMat=new THREE.MeshStandardMaterial({map:roadTexture(),roughness:.95,transparent:false});
    const bridgeZ=(x)=>(b==='dam'||b==='jungle')?-215+Math.sin(x*0.0032)*55:Math.sin(x*0.0028)*240;
    const roadY=(x,z)=>{
      const gy=terrainHeight(map,x,z);
      if(this.waterY!==null&&gy<this.waterY+0.35)return this.waterY+4.8;
      // Плавный переход с берега на мост в пределах 45 м от уреза воды
      const nearWater=(this.waterY!==null)&&(terrainHeight(map,x-36,bridgeZ(x-36))<this.waterY+0.35||terrainHeight(map,x+36,bridgeZ(x+36))<this.waterY+0.35);
      return nearWater?Math.max(gy+0.15,this.waterY+3.0):gy+0.15;
    };
    const roadPts=[];
    for(let i=0;i<=segN;i++){
      const x=-900+i*(1800/segN),z=bridgeZ(x);
      roadPts.push({x,z,y:roadY(x,z),raw:terrainHeight(map,x,z)});
    }
    for(let i=0;i<segN;i++){
      const a=roadPts[i],bP=roadPts[i+1];
      const mx=(a.x+bP.x)*0.5,mz=(a.z+bP.z)*0.5,my=(a.y+bP.y)*0.5;
      const dx=bP.x-a.x,dz=bP.z-a.z,dy=bP.y-a.y;
      const horiz=Math.hypot(dx,dz),segLen=Math.hypot(horiz,dy)+0.6;
      const yaw=-Math.atan2(dz,dx),pitch=Math.atan2(dy,Math.max(1,horiz));
      const isBridge=this.waterY!==null&&Math.min(a.raw,bP.raw)<this.waterY+0.35;
      const tile=new THREE.Mesh(new THREE.BoxGeometry(segLen,isBridge?1.8:0.45,isBridge?15:14),isBridge?steel:roadMat);
      tile.position.set(mx,isBridge?my-0.6:my,mz);tile.rotation.order='YXZ';tile.rotation.y=yaw;tile.rotation.z=pitch;
      tile.receiveShadow=true;if(isBridge)tile.castShadow=true;this.group.add(tile);
      if(isBridge){
        this.platforms.push({x:mx,z:mz,hw:segLen*0.5,hd:8.5,top:my+0.3,kind:'bridge'});
        if(i%2===0){const pier=new THREE.Mesh(new THREE.CylinderGeometry(2.2,3.0,26,8),conc);pier.position.set(mx,my-14,mz);this.group.add(pier);}
      }
    }

    // Блиндажи, укрепления, мешки с песком, «зубы дракона», воронки, ежи и КПП
    const bunkerIM=new THREE.InstancedMesh(new THREE.BoxGeometry(12,3.4,8),conc,36);
    const bagIM=new THREE.InstancedMesh(new THREE.BoxGeometry(8,1.6,2.2),sand,72);
    const logIM=new THREE.InstancedMesh(new THREE.BoxGeometry(10,1.2,9),wood,36);
    const toothIM=new THREE.InstancedMesh(new THREE.ConeGeometry(1.15,2.3,4),conc,180);
    const craterIM=new THREE.InstancedMesh(new THREE.TorusGeometry(4.2,0.95,6,14),mat(0x3a3026,0.98),90);
    const hedgeIM=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1.35,0),steel,70);
    bunkerIM.castShadow=bunkerIM.receiveShadow=true;
    let bi=0,si=0,ti=0,ci=0,hi=0;
    for(let i=0;i<36;i++){
      const ang=(i/36)*Math.PI*2+rng()*0.25;
      const dist=rand(rng,120,760);
      const x=Math.cos(ang)*dist,z=Math.sin(ang)*dist;
      const gy=terrainHeight(map,x,z);
      if(this.waterY!==null&&gy<this.waterY+1.4)continue;
      const ry=rng()*Math.PI*2;
      setInst(bunkerIM,bi,x,gy+1.5,z,ry,1,1,1);
      setInst(logIM,bi,x,gy+3.4,z,ry,1,1,1);
      this.colliders.push({x,z,r:6.8,top:gy+4.8,kind:'bunker'});
      if(si<72)setInst(bagIM,si++,x+Math.cos(ry)*7,gy+0.8,z-Math.sin(ry)*7,ry,1,1,1);
      if(si<72)setInst(bagIM,si++,x-Math.cos(ry)*7,gy+0.8,z+Math.sin(ry)*7,ry+0.4,1,1,1);
      // Ряд противотанковых надолбов (зубов дракона) и ежей перед позицией
      for(let k=-2;k<=2&&ti<180;k++){
        const tx=x+Math.cos(ry+Math.PI/2)*(k*3.2)+Math.cos(ry)*11,tz=z-Math.sin(ry+Math.PI/2)*(k*3.2)-Math.sin(ry)*11;
        const tgy=terrainHeight(map,tx,tz);
        if(this.waterY===null||tgy>this.waterY+0.6)setInst(toothIM,ti++,tx,tgy+1.0,tz,ry+0.78,1,1,1);
      }
      if(hi<70){
        const hx=x+Math.cos(ry)*14,hz=z-Math.sin(ry)*14,hgy=terrainHeight(map,hx,hz);
        if(this.waterY===null||hgy>this.waterY+0.6)setInst(hedgeIM,hi++,hx,hgy+1.1,hz,ry,1,1,1);
      }
      bi++;
    }
    for(let i=0;i<90;i++){
      const x=rand(rng,-780,780),z=rand(rng,-780,780);
      const gy=terrainHeight(map,x,z);
      if(this.waterY!==null&&gy<this.waterY+1.0)continue;
      const sc=rand(rng,0.75,1.65);
      // Поворотим кольцо плоско на землю
      const m4=new THREE.Matrix4().compose(new THREE.Vector3(x,gy+0.15,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,rng()*3,0)),new THREE.Vector3(sc,sc,0.7));
      craterIM.setMatrixAt(ci++,m4);
    }
    bunkerIM.count=logIM.count=bi;bagIM.count=si;toothIM.count=ti;craterIM.count=ci;hedgeIM.count=hi;
    bunkerIM.instanceMatrix.needsUpdate=logIM.instanceMatrix.needsUpdate=bagIM.instanceMatrix.needsUpdate=toothIM.instanceMatrix.needsUpdate=craterIM.instanceMatrix.needsUpdate=hedgeIM.instanceMatrix.needsUpdate=true;
    this.group.add(bunkerIM,logIM,bagIM,toothIM,craterIM,hedgeIM);
  }

  _buildTerrainRail(map,conc,steel,alongX,offset){
    const bedMat=mat(0x5c564c,0.95),segs=40,step=1600/segs;
    const railH=(s)=>{
      const raw=alongX?terrainHeight(map,s,offset):terrainHeight(map,offset,s);
      return this.waterY!==null&&raw<this.waterY+1.4?this.waterY+4.2:raw+0.35;
    };
    for(let i=0;i<segs;i++){
      const s0=-800+i*step,s1=s0+step,y0=railH(s0),y1=railH(s1),ym=(y0+y1)*0.5;
      const len=Math.hypot(step,y1-y0)+0.4,ang=Math.atan2(y1-y0,step),sm=(s0+s1)*0.5;
      const seg=new THREE.Mesh(new THREE.BoxGeometry(alongX?len:6.4,1.1,alongX?6.4:len),bedMat);
      seg.position.set(alongX?sm:offset,ym,alongX?offset:sm);
      if(alongX)seg.rotation.z=ang;else seg.rotation.x=-ang;
      seg.receiveShadow=true;this.group.add(seg);
      for(const rOff of[-1.6,1.6]){
        const r=new THREE.Mesh(new THREE.BoxGeometry(alongX?len:0.28,0.28,alongX?0.28:len),steel);
        r.position.set(alongX?sm:offset+rOff,ym+0.68,alongX?offset+rOff:sm);
        if(alongX)r.rotation.z=ang;else r.rotation.x=-ang;
        this.group.add(r);
      }
      const rawM=alongX?terrainHeight(map,sm,offset):terrainHeight(map,offset,sm);
      if(ym-rawM>2.0){
        const pier=new THREE.Mesh(new THREE.BoxGeometry(2.6,ym-rawM+4,2.6),conc);
        pier.position.set(alongX?sm:offset,(ym+rawM)*0.5-1.5,alongX?offset:sm);this.group.add(pier);
      }
    }
  }

  buildBiomeStructures(){
    const rng=this.rng,map=this.map,b=map.biome;
    const conc=mat(0x9a9da2,0.9),steel=mat(0x5c626a,0.45,0.7),rust=mat(0x8a5a38,0.85,0.2);
    if(b==='desert'){
      for(const [x,z] of [[-140,-120],[120,60],[280,-260],[-180,80]]){
        const y=terrainHeight(map,x,z);const t=new THREE.Group();
        for(let i=0;i<4;i++){const a=i/4*Math.PI*2+0.78;const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.35,0.5,30,6),steel);
          leg.position.set(Math.cos(a)*6,15,Math.sin(a)*6);leg.rotation.z=Math.cos(a)*0.22;leg.rotation.x=-Math.sin(a)*0.22;t.add(leg);}
        for(let lvl=1;lvl<=4;lvl++){const ring=new THREE.Mesh(new THREE.BoxGeometry(13-lvl*2,0.5,13-lvl*2),steel);ring.position.y=lvl*7;t.add(ring);}
        const crown=new THREE.Mesh(new THREE.BoxGeometry(5,4,5),rust);crown.position.y=31;t.add(crown);
        t.position.set(x,y,z);t.traverse(o=>{o.castShadow=true;});this.group.add(t);
        const fx=x+16,fz=z+10,fy=terrainHeight(map,fx,fz);
        const stack=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.8,18,8),steel);stack.position.set(fx,fy+9,fz);stack.castShadow=true;this.group.add(stack);
        const flameMat=new THREE.MeshStandardMaterial({color:0x331100,emissive:0xff7a22,emissiveIntensity:2.6,transparent:false});
        const flame=new THREE.Mesh(new THREE.ConeGeometry(1.8,7,9),flameMat);flame.position.set(fx,fy+21,fz);this.group.add(flame);
        this.flames.push({mesh:flame,mat:flameMat,phase:rng()*10,x:fx,y:fy+21,z:fz});
      }
      for(let i=0;i<10;i++){
        const x=rand(rng,-360,360),z=rand(rng,-360,360),y=terrainHeight(map,x,z);
        const tank=new THREE.Mesh(new THREE.CylinderGeometry(9,9,10,18),mat(i%2?0xb8b4a8:0x9a958a,0.55,0.4));
        tank.castShadow=tank.receiveShadow=true;tank.position.set(x,y+5,z);this.group.add(tank);
        const pipe=new THREE.Mesh(new THREE.CylinderGeometry(0.5,0.5,60,7),rust);
        pipe.rotation.z=Math.PI/2;pipe.rotation.y=rng()*3;pipe.position.set(x+20,y+1.2,z+6);this.group.add(pipe);
      }
    }
    if(b==='dam'||b==='jungle'){
      const damY=8;
      const dam=new THREE.Mesh(new THREE.BoxGeometry(580,22,16),conc);
      dam.castShadow=dam.receiveShadow=true;dam.position.set(0,damY,0);this.group.add(dam);
      this.platforms.push({x:0,z:0,hw:290,hd:9,top:damY+11,kind:'dam'});
      for(let i=-4;i<=4;i++){
        const gate=new THREE.Mesh(new THREE.BoxGeometry(34,9,3),steel);gate.position.set(i*58,damY+12,-9);gate.castShadow=true;this.group.add(gate);
        const tw=new THREE.Mesh(new THREE.CylinderGeometry(5,6,18,10),conc);tw.position.set(i*58,damY+15,6);tw.castShadow=true;this.group.add(tw);
      }
      for(const bx of[-350,350]){
        const cz=riverZ(map,bx)??0,span=260,deckY=15;
        const deck=new THREE.Mesh(new THREE.BoxGeometry(24,2.4,span),steel);
        deck.castShadow=deck.receiveShadow=true;deck.position.set(bx,deckY,cz);this.group.add(deck);
        this.platforms.push({x:bx,z:cz,hw:12,hd:span*0.5,top:deckY+1.3,kind:'bridge'});
        for(const pz of[-span*0.42,-span*0.14,span*0.14,span*0.42]){
          const pier=new THREE.Mesh(new THREE.CylinderGeometry(3.5,4.6,deckY+18,10),conc);pier.position.set(bx,deckY-9-9,cz+pz);this.group.add(pier);
        }
        // Бетонные береговые пандусы без висящих торцов
        for(const dir of[-1,1]){
          const zEdge=cz+dir*span*0.5,zBank=zEdge+dir*75,yBank=terrainHeight(map,bx,zBank)-0.3;
          const dy=yBank-deckY,rLen=Math.hypot(75,dy)+2,pitch=Math.atan2(dy*dir,75);
          const ramp=new THREE.Mesh(new THREE.BoxGeometry(22,2.2,rLen),conc);
          ramp.position.set(bx,(deckY+yBank)*0.5,(zEdge+zBank)*0.5);ramp.rotation.x=-pitch;ramp.castShadow=ramp.receiveShadow=true;this.group.add(ramp);
          const abut=new THREE.Mesh(new THREE.BoxGeometry(24,Math.max(4,deckY+12),10),conc);
          abut.position.set(bx,deckY*0.5-4,zEdge);this.group.add(abut);
        }
        const pts=[];
        for(let i=-10;i<=10;i++){const t=i/10;pts.push(bx-11,deckY+Math.abs(1-Math.abs(t))*18,cz+t*(span*0.48),bx+11,deckY+Math.abs(1-Math.abs(t))*18,cz+t*(span*0.48));}
        const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
        this.group.add(new THREE.LineSegments(lg,new THREE.LineBasicMaterial({color:0x3c4248})));
      }
      this._buildTerrainRail(map,conc,steel,true,195);
    }
    if(b==='canyon'){
      for(const [x,z,ry] of [[-80,-120,0.3],[110,90,-0.4],[-140,260,0.8],[260,-80,-0.6]]){
        const y=Math.max(3,terrainHeight(map,x,z));
        const arch=new THREE.Mesh(new THREE.TorusGeometry(28,7,8,14,Math.PI),mat(0xa87e58,0.95));
        arch.rotation.y=ry;arch.castShadow=true;arch.position.set(x,y+2,z);this.group.add(arch);
      }
      this._buildTerrainRail(map,conc,steel,false,180);
    }
    if(b==='airbase'||b==='arctic'){
      const rw=new THREE.Mesh(new THREE.PlaneGeometry(46,980),new THREE.MeshStandardMaterial({map:runwayTexture(),roughness:.95,transparent:false}));
      rw.rotation.x=-Math.PI/2;rw.position.set(0,b==='arctic'?4.25:0.25,0);rw.receiveShadow=true;this.group.add(rw);
      this.platforms.push({x:0,z:0,hw:24,hd:490,top:rw.position.y,kind:'runway'});
      const lightIM=new THREE.InstancedMesh(new THREE.SphereGeometry(0.5,7,5),new THREE.MeshStandardMaterial({color:0x221100,emissive:0xffbb33,emissiveIntensity:1.8,transparent:false}),44);
      let li=0;for(let z=-480;z<=480&&li<44;z+=44){setInst(lightIM,li++,24,rw.position.y+0.6,z,0,1,1,1);if(li<44)setInst(lightIM,li++,-24,rw.position.y+0.6,z,0,1,1,1);}
      lightIM.count=li;lightIM.instanceMatrix.needsUpdate=true;this.group.add(lightIM);
      for(const [x,z] of [[-140,-220],[-140,-60],[-140,120],[150,-160],[150,140]]){
        const y=terrainHeight(map,x,z);const hg=new THREE.Group();
        const body=new THREE.Mesh(new THREE.BoxGeometry(44,9,30),mat(b==='arctic'?0xd4dde4:0x8f958f,0.7,0.25));body.position.y=4.5;hg.add(body);
        const roof=new THREE.Mesh(new THREE.CylinderGeometry(15,15,44,14,1,false,0,Math.PI),mat(0x6e746e,0.6,0.4));
        roof.rotation.z=Math.PI/2;roof.rotation.y=Math.PI/2;roof.position.y=9;hg.add(roof);
        const door=new THREE.Mesh(new THREE.BoxGeometry(38,8,1),mat(0x4c5252,0.55,0.5));door.position.set(0,4,15.4);hg.add(door);
        hg.position.set(x,y,z);hg.traverse(o=>{o.castShadow=true;o.receiveShadow=true;});this.group.add(hg);
        this.platforms.push({x,z,hw:23,hd:16,top:y+13,kind:'hangar'});
        this.buildings.push({x,z,hw:23,hd:16,top:y+13});
      }
      const tower=new THREE.Group();const ty=terrainHeight(map,180,60);
      const shaft=new THREE.Mesh(new THREE.CylinderGeometry(5,8,34,12),conc);shaft.position.y=17;tower.add(shaft);
      const cab=new THREE.Mesh(new THREE.BoxGeometry(18,6,18),new THREE.MeshStandardMaterial({color:0x22303e,roughness:.2,metalness:.4,transparent:false}));
      cab.position.y=37;tower.add(cab);
      const radar=new THREE.Group();radar.position.y=42;
      const bar=new THREE.Mesh(new THREE.BoxGeometry(20,1.6,2.6),mat(0xc8ccd2,0.4,0.5));radar.add(bar);
      const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.3,6,6),steel);radar.add(mast);mast.position.y=3;
      tower.add(radar);this.radars.push(radar);
      tower.position.set(180,ty,60);tower.traverse(o=>o.castShadow=true);this.group.add(tower);
      this.platforms.push({x:180,z:60,hw:10,hd:10,top:ty+40,kind:'tower'});
    }
    if(b==='coast'){
      const hullMat=mat(0x6e2a22,0.6,0.4);
      for(const [x,z,ry] of [[-520,-180,0.15],[-560,220,-0.1],[-380,-40,0.28]]){
        const ship=new THREE.Group();
        const hull=new THREE.Mesh(new THREE.BoxGeometry(20,9,150),hullMat);hull.position.y=4;ship.add(hull);
        const bow=new THREE.Mesh(new THREE.CylinderGeometry(10,10,9,3),hullMat);bow.rotation.y=Math.PI;bow.position.set(0,4,80);ship.add(bow);
        const castle=new THREE.Mesh(new THREE.BoxGeometry(16,14,18),mat(0xe4e0d4,0.7));castle.position.set(0,14,-58);ship.add(castle);
        for(let i=0;i<4;i++){const box=new THREE.Mesh(new THREE.BoxGeometry(14,5,22),mat([0xb0483a,0x3a6ea8,0x3a8a5a,0xc8a03c][i],0.7));box.position.set(0,11.5,-16+i*24);ship.add(box);}
        ship.position.set(x,0.5,z);ship.rotation.y=ry;ship.traverse(o=>{o.castShadow=true;});this.group.add(ship);
      }
      const contIM=new THREE.InstancedMesh(new THREE.BoxGeometry(12,5,5),new THREE.MeshStandardMaterial({roughness:.7,metalness:.3,transparent:false}),90);
      const cc=new THREE.Color();let ci=0;
      for(let i=0;i<90;i++){const x=rand(rng,-100,450),z=rand(rng,-450,450);const y=Math.max(terrainHeight(map,x,z),1.8);
        setInst(contIM,ci,x,y+2.5,z,(rng()<0.5?0:Math.PI/2),1,1,1);cc.setHex(PROP_PAL[Math.floor(rng()*PROP_PAL.length)]);contIM.setColorAt(ci,cc);ci++;}
      contIM.instanceMatrix.needsUpdate=true;contIM.castShadow=true;this.group.add(contIM);
      for(const [x,z] of [[-140,-260],[-140,260]]){
        const y=Math.max(1.8,terrainHeight(map,x,z));const crane=new THREE.Group();
        for(let i=0;i<2;i++){const leg=new THREE.Mesh(new THREE.BoxGeometry(3,64,3),mat(0xc87a2a,0.55,0.5));leg.position.set(i?14:-14,32,0);leg.rotation.z=i?-0.1:0.1;crane.add(leg);}
        const jib=new THREE.Mesh(new THREE.BoxGeometry(90,3,3),mat(0xc87a2a,0.55,0.5));jib.position.set(20,62,0);jib.rotation.z=0.18;crane.add(jib);
        crane.position.set(x,y,z);crane.traverse(o=>o.castShadow=true);this.group.add(crane);
      }
      const lhTex=canvasTexture((x,w,h)=>{for(let i=0;i<6;i++){x.fillStyle=i%2?'#e8e4dc':'#c43a2a';x.fillRect(0,i*h/6,w,h/6);}},64,256);
      const lhx=-160,lhz=-40,lhy=Math.max(2,terrainHeight(map,lhx,lhz));
      const lh=new THREE.Mesh(new THREE.CylinderGeometry(4,6,34,14),new THREE.MeshStandardMaterial({map:lhTex,roughness:.8,transparent:false}));
      lh.castShadow=true;lh.position.set(lhx,lhy+17,lhz);this.group.add(lh);
      const lamp=new THREE.Mesh(new THREE.SphereGeometry(2.2,10,8),new THREE.MeshStandardMaterial({color:0x332200,emissive:0xffdd88,emissiveIntensity:2.4,transparent:false}));
      lamp.position.set(lhx,lhy+36,lhz);this.group.add(lamp);
      this.beacons.push({mat:lamp.material,mesh:lamp});
      this.platforms.push({x:lhx,z:lhz,hw:6,hd:6,top:lhy+35,kind:'lighthouse'});
    }
    if(b==='steppe'||b==='quarry'){
      for(const [x,z] of [[-160,120],[220,-180]]){
        const y=terrainHeight(map,x,z);const wt=new THREE.Group();
        for(let i=0;i<4;i++){const a=i/4*Math.PI*2+0.78;const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.3,0.4,20,6),steel);leg.position.set(Math.cos(a)*4,10,Math.sin(a)*4);leg.rotation.z=Math.cos(a)*0.16;leg.rotation.x=-Math.sin(a)*0.16;wt.add(leg);}
        const tank=new THREE.Mesh(new THREE.CylinderGeometry(7,7,7,14),rust);tank.position.y=23;wt.add(tank);
        const cone=new THREE.Mesh(new THREE.ConeGeometry(7.6,4,14),steel);cone.position.y=28.5;wt.add(cone);
        wt.position.set(x,y,z);wt.traverse(o=>o.castShadow=true);this.group.add(wt);
        this.platforms.push({x,z,hw:7,hd:7,top:y+26.5,kind:'watertower'});
      }
      if(b==='quarry'){
        for(let i=0;i<5;i++){
          const bench=new THREE.Mesh(new THREE.BoxGeometry(700-i*90,5,26),mat(0xa88a66,0.97));
          bench.position.set(-520+i*36,2+i*4.4,-320+i*70);bench.rotation.y=0.4;bench.receiveShadow=true;this.group.add(bench);
        }
        const excavator=new THREE.Group();
        const base=new THREE.Mesh(new THREE.BoxGeometry(16,7,11),mat(0xd8a02a,0.6,0.4));base.position.y=5;excavator.add(base);
        const arm=new THREE.Mesh(new THREE.BoxGeometry(24,2.4,2.4),mat(0xc88a22,0.6,0.4));arm.position.set(12,11,0);arm.rotation.z=-0.5;excavator.add(arm);
        const bucket=new THREE.Mesh(new THREE.BoxGeometry(6,5,7),steel);bucket.position.set(23,4,0);excavator.add(bucket);
        excavator.position.set(-260,terrainHeight(map,-260,-140),-140);excavator.traverse(o=>o.castShadow=true);this.group.add(excavator);
      }
    }
    const signTex=canvasTexture((x,w,h)=>{x.fillStyle='#1c2836';x.fillRect(0,0,w,h);x.strokeStyle='#7ad0ff';x.lineWidth=6;x.strokeRect(6,6,w-12,h-12);x.fillStyle='#e8f4ff';x.font='700 34px sans-serif';x.textAlign='center';x.fillText(map.name.toUpperCase(),w/2,h/2+12);},512,96);
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(30,5.6),new THREE.MeshStandardMaterial({map:signTex,roughness:.7,transparent:false}));
    sign.position.set(map.spawn.x+26,terrainHeight(map,map.spawn.x+26,map.spawn.z)+7,map.spawn.z+18);
    sign.rotation.y=Math.atan2(map.spawn.x-sign.position.x,0)+Math.PI/2;this.group.add(sign);
  }

  buildClouds(){
    const rng=this.rng;
    const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
    for(let i=0;i<14;i++){
      const gx=22+rng()*84,gy=44+rng()*44,r=12+rng()*26;
      const g=x.createRadialGradient(gx,gy,0,gx,gy,r);
      g.addColorStop(0,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');
      x.fillStyle=g;x.beginPath();x.arc(gx,gy,r,0,Math.PI*2);x.fill();
    }
    const tex=new THREE.CanvasTexture(c);
    const group=new THREE.Group();this.cloudGroup=group;
    const n=this.map.mood==='night'?10:18;
    this.cloudSprites=[];
    for(let i=0;i<n;i++){
      const m=new THREE.SpriteMaterial({map:tex,transparent:true,opacity:rand(rng,0.2,0.42),depthWrite:false,color:this.map.mood==='night'?0x8ea4c4:0xffffff});
      const s=new THREE.Sprite(m);
      const sc=rand(rng,320,760);
      s.scale.set(sc,sc*0.32,1);
      s.position.set(rand(rng,-1600,1600),rand(rng,320,560),rand(rng,-1600,1600));
      group.add(s);this.cloudSprites.push(s);
    }
    this.group.add(group);
  }

  buildBackdrop(){
    const rng=this.rng,map=this.map;
    const ring=new THREE.Group();
    const peakGeo=new THREE.ConeGeometry(1,1,12,4);
    const p=peakGeo.attributes.position;
    for(let i=0;i<p.count;i++){
      const j=1+(vhash(i,13,5)-0.5)*0.36;
      p.setX(i,p.getX(i)*j);p.setZ(i,p.getZ(i)*j);
      if(p.getY(i)>0.35)p.setY(i,0.35+(p.getY(i)-0.35)*0.55);
    }
    peakGeo.computeVertexNormals();
    const baseCol=new THREE.Color(map.biome==='arctic'?0xb0c2d0:map.biome==='desert'?0xb58e5e:0x4f5d66);
    baseCol.lerp(new THREE.Color(this.mood.fogColor),0.38);
    const hillMat=mat(baseCol,0.98);
    const peakIM=new THREE.InstancedMesh(peakGeo,hillMat,40);
    for(let i=0;i<40;i++){
      const a=i/40*Math.PI*2+rng()*0.12;
      const r=rand(rng,1580,2100);
      const hgt=rand(rng,160,340);
      setInst(peakIM,i,Math.cos(a)*r,hgt*0.32-36,Math.sin(a)*r,rng()*6,rand(rng,460,820),hgt,rand(rng,380,680));
    }
    peakIM.instanceMatrix.needsUpdate=true;ring.add(peakIM);
    this.group.add(ring);
  }

  update(dt,t){
    for(const f of this.flames){
      const s=1+Math.sin(t*13+f.phase)*0.22+Math.sin(t*29+f.phase*2)*0.1;
      f.mesh.scale.set(1,s,1);f.mat.emissiveIntensity=2.6+Math.sin(t*17+f.phase)*0.8;
    }
    for(const r of this.radars) r.rotation.y+=dt*0.9;
    const blink=(Math.sin(t*2.4)>0)?1:0.15;
    for(const b of this.beacons){if(b.mat)b.mat.emissiveIntensity=blink*2;}
    if(this.waterMats)for(const wm of this.waterMats)wm.uniforms.time.value=t;
    if(this.cloudSprites)for(const s of this.cloudSprites){s.position.x+=dt*1.2;if(s.position.x>1800)s.position.x=-1800;}
    if(this.ambientBirds){
      for(let i=0;i<36;i++){
        const a=t*0.05+i*0.7, r=500+((i*137)%500);
        const cx=Math.cos(a)*r+Math.sin(t*0.3+i)*40, cz=Math.sin(a)*r, cy=190+((i*53)%160)+Math.sin(t*0.9+i)*8;
        _ue.set(0,-a+Math.PI/2,Math.sin(t*6+i*2)*0.5);_uq.setFromEuler(_ue);
        _uv.set(cx,cy,cz);_um.compose(_uv,_uq,_usc);this.ambientBirds.setMatrixAt(i,_um);
      }
      this.ambientBirds.instanceMatrix.needsUpdate=true;
    }
    if(this.boundaryMat)this.boundaryMat.opacity=0.04+0.018*Math.sin(t*1.4);
  }

  dispose(scene){
    this.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{if(m.map)m.map.dispose();m.dispose();});}});
    scene.remove(this.group);
    if(this.group.userData.flock){scene.remove(this.group.userData.flock);}
  }
}
export function mapGroundY(map,x,z){return terrainHeight(map,x,z);}
