import * as THREE from 'three';
import { mulberry32,rand } from '../engine/MathUtils.js';
import { waterMaterial } from '../shaders/Shaders.js';
import { MOODS,hashSeed } from '../missions/Missions.js';

export const WORLD_RADIUS=8500;
export const WORLD_SIZE=18400;

// Аналитический рельеф ~5× мира: крупные горные хребты, долины, овраги, судоходные реки, плотные города и опорники.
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
  if(b==='dam')return 120+Math.sin(x*0.0011)*240;
  if(b==='jungle')return Math.sin(x*0.0014)*440;
  if(b==='steppe')return -260+Math.sin(x*0.0011)*360;
  if(b==='canyon')return Math.sin(x*0.0012)*280;
  return null;
}

export function terrainHeight(map,x,z){
  const b=map.biome;let h=0;
  const seed=hashSeed(map.id)%999;
  const sx=x*0.26, sz=z*0.26;
  const n=fbm(sx*0.0042+31,sz*0.0042-17,seed);
  const ridge=Math.abs(fbm(sx*0.0032-11,sz*0.0032+23,seed+51)-0.5)*2;
  const mtnPeak=Math.pow(clamp01(fbm(sx*0.0022+71,sz*0.0022-41,seed+91)*1.3-0.38),1.6);
  const rDist=Math.hypot(x,z);
  const rimHills=THREE.MathUtils.clamp((rDist-3600)/3200,0,1)*(110+ridge*210);

  // Локальные естественные овраги и балки
  const ravLine=460+Math.sin(sz*0.007+seed)*340;
  const ravine=Math.exp(-Math.pow((x-ravLine)/120,2))*28;

  if(b==='desert'){
    const dune=Math.sin(x*0.005+z*0.0025)*11.5+Math.cos(z*0.004-x*0.002)*6.8;
    h=6+n*38+dune+mtnPeak*145+fbm(sx*0.015,sz*0.015,5)*7+rimHills*0.95-ravine*0.65;
  }else if(b==='city'){
    const d=Math.max(Math.abs(x),Math.abs(z));
    const flat=THREE.MathUtils.clamp((d-1950)/1100,0,1);
    h=(n*75+mtnPeak*180)*flat+fbm(sx*0.01,sz*0.01,9)*9*flat+rimHills*0.78*flat;
  }else if(b==='canyon'){
    const rz=riverZ(map,x);
    const channel=Math.exp(-Math.pow((z-rz)/165,2));
    const wall=THREE.MathUtils.clamp((Math.abs(z-rz)-320)/780,0,1);
    h=6.5+Math.pow(wall,1.35)*255+n*42*wall+mtnPeak*90*wall+fbm(sx*0.011,sz*0.011,3)*14-channel*20;
  }else if(b==='airbase'||b==='arctic'){
    const d=Math.max(Math.abs(x+140),Math.abs(z));
    const flat=THREE.MathUtils.clamp((d-1750)/1050,0,1);
    h=(b==='arctic'?5.5:2.0)+(n*64+mtnPeak*195)*flat+rimHills*0.9*flat-(b==='arctic'?ravine*flat*0.5:0);
  }else if(b==='coast'){
    const shoreX=-560+Math.sin(z*0.0014)*210;
    if(x<shoreX){
      h=Math.max(-24,(x-shoreX)*0.045)+fbm(sx*0.014,sz*0.014,2)*2.2;
    }else{
      h=Math.min(54,2.8+(x-shoreX)*0.025)+n*32+mtnPeak*130+rimHills*0.7-ravine*0.4;
    }
  }else if(b==='dam'){
    const rz=riverZ(map,x);
    const river=Math.exp(-Math.pow((z-rz)/240,2));
    h=6.8+n*48+mtnPeak*135+rimHills*0.85-river*26-ravine*0.45;
  }else if(b==='jungle'){
    const rz=riverZ(map,x);
    const river=Math.exp(-Math.pow((z-rz)/220,2));
    h=6.2+n*44+mtnPeak*110+fbm(sx*0.016,sz*0.016,4)*9+rimHills*0.8-river*24;
  }else if(b==='quarry'){
    const rad=Math.hypot(x*0.85,z);
    const ter=Math.floor(THREE.MathUtils.clamp((rad-340)/260,0,7));
    h=ter*15.5+n*16+mtnPeak*90+rimHills*0.75-ravine*0.4;
  }else{ // steppe — широкие холмы, горные гривы вдали, река и хутора
    const rz=riverZ(map,x);
    const river=Math.exp(-Math.pow((z-rz)/185,2));
    h=6.5+n*56+mtnPeak*125+fbm(sx*0.008,sz*0.008,6)*16+rimHills*0.9-ravine-river*23;
  }
  return h;
}
function clamp01(v){return v<0?0:v>1?1:v;}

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
        x.fillStyle=y%12===0?'rgba(255,248,230,0.20)':'rgba(120,95,60,0.16)';
        x.fillRect(0,y,w,3);
      }
      for(let i=0;i<2000;i++){x.fillStyle=`rgba(90,70,40,${Math.random()*0.18})`;x.fillRect(Math.random()*w,Math.random()*h,2,2);}
    }else if(biome==='city'||biome==='airbase'){
      x.fillStyle='#cfcfcf';x.fillRect(0,0,w,h);
      x.strokeStyle='rgba(60,70,80,0.26)';x.lineWidth=2;
      for(let i=0;i<=w;i+=32){x.beginPath();x.moveTo(i,0);x.lineTo(i,h);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(w,i);x.stroke();}
      for(let i=0;i<1400;i++){x.fillStyle=`rgba(0,0,0,${Math.random()*0.12})`;x.fillRect(Math.random()*w,Math.random()*h,2,2);}
    }else{
      for(let i=0;i<2800;i++){
        x.fillStyle=Math.random()<0.5?`rgba(255,255,255,${Math.random()*0.14})`:`rgba(20,30,15,${Math.random()*0.18})`;
        x.fillRect(Math.random()*w,Math.random()*h,3+Math.random()*6,2+Math.random()*5);
      }
    }
  },256,256,[110,110]);
}

export function facadeTexture(base,lit,rng){
  return canvasTexture((x,w,h)=>{
    x.fillStyle=base;x.fillRect(0,0,w,h);
    for(let i=0;i<800;i++){x.fillStyle=`rgba(${20+rng()*30|0},${18+rng()*25|0},${15+rng()*22|0},${rng()*0.14})`;x.fillRect(rng()*w,rng()*h,2+rng()*16,2+rng()*26);}
    x.fillStyle='rgba(0,0,0,0.20)';
    for(let y=0;y<h;y+=h/14)x.fillRect(0,y,w,3);
    const cols=8,rows=14,cw=w/cols,rh=h/rows;
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      if(j===rows-1){
        x.fillStyle='rgba(16,22,28,0.68)';
        x.fillRect(i*cw+cw*0.14,j*rh+rh*0.18,cw*0.72,rh*0.72);
        continue;
      }
      const on=rng()<lit;
      x.fillStyle=on?(rng()<0.7?'#ffd482':'#9ee2ff'):(rng()<0.5?'#1d2936':'#2a3a4a');
      x.fillRect(i*cw+cw*0.2,j*rh+rh*0.22,cw*0.6,rh*0.52);
      x.fillStyle='rgba(255,255,255,.22)';x.fillRect(i*cw+cw*0.2,j*rh+rh*0.22,cw*0.6,2);
      if(rng()<0.16){x.fillStyle='rgba(0,0,0,.38)';x.fillRect(i*cw+cw*0.16,j*rh+rh*0.78,cw*0.68,4);}
    }
    x.fillStyle='rgba(0,0,0,.58)';x.fillRect(0,h-8,w,8);
  },256,512);
}

export function roadTexture(){
  return canvasTexture((x,w,h)=>{
    x.fillStyle='#2c3036';x.fillRect(0,0,w,h);
    for(let i=0;i<1600;i++){x.fillStyle=`rgba(255,255,255,${Math.random()*0.05})`;x.fillRect(Math.random()*w,Math.random()*h,2,2);}
    x.fillStyle='#e8d86a';for(let y=0;y<h;y+=64)x.fillRect(w/2-3,y,6,34);
    x.fillStyle='#e8e8e8';x.fillRect(8,0,5,h);x.fillRect(w-13,0,5,h);
  },128,512,[1,48]);
}

export function runwayTexture(){
  return canvasTexture((x,w,h)=>{
    x.fillStyle='#3b3f46';x.fillRect(0,0,w,h);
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
  terrainY(x,z){
    return terrainHeight(this.map,x,z);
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
    if(this.waterY===null)return new THREE.Vector3(x,this.ground(x,z),z);
    let best=null,bd=Infinity;
    for(let a=0;a<16;a++){
      const ang=(a/16)*Math.PI*2;
      for(let r=40;r<=1100;r+=55){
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
        new THREE.Vector3(-1250,this.waterY,-1200),
        new THREE.Vector3(-1020,this.waterY,0),
        new THREE.Vector3(-1300,this.waterY,1150),
        new THREE.Vector3(-1650,this.waterY,360)
      ];
    }
    if(this.waterY===null)return null;
    const pts=[];
    for(const px of [-1600,-600,600,1600]){
      const pz=riverZ(this.map,px);
      if(pz!==null)pts.push(new THREE.Vector3(px,this.waterY,pz));
    }
    return pts.length?pts:null;
  }
  build(scene){
    const rng=this.rng,map=this.map,b=map.biome;
    const SIZE=WORLD_SIZE,SEG=196;
    const tg=new THREE.PlaneGeometry(SIZE,SIZE,SEG,SEG);tg.rotateX(-Math.PI/2);
    const pos=tg.attributes.position;const colors=new Float32Array(pos.count*3);
    const cSand=new THREE.Color(0xd6b076),cGrass=new THREE.Color(0x5a6e39),cRock=new THREE.Color(0x887866),cSnow=new THREE.Color(0xeef2f6),cCity=new THREE.Color(0x4a5058),cJungle=new THREE.Color(0x31582a),cQuarry=new THREE.Color(0xa68662);
    const tmpC=new THREE.Color();
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i);const h=terrainHeight(map,x,z);pos.setY(i,h);
      const dry=fbm(x*0.002+80,z*0.002+40,21);
      tmpC.copy(b==='desert'?cSand:b==='arctic'?cSnow:b==='city'?cCity:b==='jungle'?cJungle:b==='quarry'?cQuarry:cGrass);
      if(b!=='city'&&b!=='arctic'&&h>52)tmpC.lerp(cRock,Math.min(1,(h-52)/95));
      if(h>190&&b!=='desert')tmpC.lerp(cSnow,Math.min(0.85,(h-190)/140));
      if(this.waterY!==null&&h<this.waterY+2.4)tmpC.lerp(cSand,0.72);
      if(b==='steppe')tmpC.lerp(cSand,dry*0.4);
      tmpC.offsetHSL(0,0,(dry-0.5)*0.10);
      colors[i*3]=tmpC.r;colors[i*3+1]=tmpC.g;colors[i*3+2]=tmpC.b;
    }
    tg.setAttribute('color',new THREE.BufferAttribute(colors,3));tg.computeVertexNormals();
    const detailTex=terrainDetailTexture(b);
    const terrain=new THREE.Mesh(tg,new THREE.MeshStandardMaterial({
      vertexColors:true,map:detailTex,bumpMap:detailTex,bumpScale:0.25,roughness:0.94,metalness:0,transparent:false
    }));
    terrain.receiveShadow=true;this.group.add(terrain);

    // Водные бассейны
    if(this.waterY!==null){
      const wm=waterMaterial(this.mood);this.waterMats.push(wm);
      const water=new THREE.Mesh(new THREE.PlaneGeometry(SIZE,SIZE,56,56),wm);
      water.rotation.x=-Math.PI/2;
      water.position.y=this.waterY;
      if(b==='coast')water.position.x=-2400;
      this.group.add(water);
    }

    this.buildCity();
    this.buildNature();
    this.buildBiomeStructures();
    this.buildRoadsAndBunkers();

    // Восходящие термики по всему расширенному миру
    const nth=b==='desert'||b==='canyon'?14:11;
    for(let i=0;i<nth;i++){
      const x=rand(rng,-4800,4800),z=rand(rng,-4800,4800);
      const gy=terrainHeight(map,x,z);
      this.thermals.push({x,z,y:gy,radius:135,lift:14});
      const col=new THREE.Mesh(new THREE.CylinderGeometry(42,56,420,12,1,true),
        new THREE.MeshBasicMaterial({color:0xfff2cc,transparent:true,opacity:0.04,depthWrite:false,side:THREE.DoubleSide}));
      col.position.set(x,gy+210,z);this.group.add(col);
    }

    this.buildClouds();
    this.buildPrecipitation();
    this.buildBackdrop();

    // Граница мира WORLD_RADIUS (8500 м): полупрозрачный барьер с полосами, краснеющий при приближении игрока!
    {
      const bTex=canvasTexture((ctx,w,h)=>{
        ctx.fillStyle='rgba(255,255,255,0.45)';ctx.fillRect(0,0,w,h);
        ctx.fillStyle='rgba(255,255,255,0.92)';
        for(let y=0;y<h;y+=64)ctx.fillRect(0,y,w,12);
        for(let x=0;x<w;x+=64)ctx.fillRect(x,0,8,h);
      },256,256,[48,8]);
      const wallMat=new THREE.MeshBasicMaterial({color:0x7ad0ff,map:bTex,transparent:true,opacity:0.03,side:THREE.DoubleSide,depthWrite:false});
      const wall=new THREE.Mesh(new THREE.CylinderGeometry(WORLD_RADIUS,WORLD_RADIUS,2400,72,1,true),wallMat);
      wall.position.y=950;this.group.add(wall);this.boundaryMat=wallMat;
      const ringMat=new THREE.MeshBasicMaterial({color:0x7ad0ff,transparent:true,opacity:0.16,depthWrite:false});
      const ringTop=new THREE.Mesh(new THREE.TorusGeometry(WORLD_RADIUS,9,6,84),ringMat);
      ringTop.rotation.x=Math.PI/2;ringTop.position.y=1800;this.group.add(ringTop);
      const floorRingMat=new THREE.MeshBasicMaterial({color:0x7ad0ff,transparent:true,opacity:0.22,depthWrite:false});
      const ringFloor=new THREE.Mesh(new THREE.TorusGeometry(WORLD_RADIUS,7,6,84),floorRingMat);
      ringFloor.rotation.x=Math.PI/2;ringFloor.position.y=60;this.group.add(ringFloor);
      this.boundaryRingMat=ringMat;this.boundaryFloorMat=floorRingMat;this._borderCyan=new THREE.Color(0x7ad0ff);this._borderRed=new THREE.Color(0xff2424);
    }

    const flock=new THREE.Group();this.flock=flock;scene.add(flock);
    this.group.userData.flock=flock;
    const birdGeo=new THREE.ConeGeometry(1.6,5.5,4);birdGeo.rotateX(Math.PI/2);
    const birdMat=new THREE.MeshBasicMaterial({color:0x1a2028});
    this.ambientBirds=new THREE.InstancedMesh(birdGeo,birdMat,48);
    this.ambientBirds.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    flock.add(this.ambientBirds);
    return this.group;
  }

  buildCity(){
    const rng=this.rng,map=this.map,b=map.biome;
    const night=map.mood==='night'||map.mood==='sunset'||map.mood==='storm';
    const lit=night?0.42:0.10;
    const facades=[
      facadeTexture('#837b70',lit,rng),
      facadeTexture('#5d6872',lit,rng),
      facadeTexture('#75675a',lit,rng)
    ];
    const mats=facades.map(t=>new THREE.MeshStandardMaterial({map:t,roughness:0.86,transparent:false}));
    const boxGeo=new THREE.BoxGeometry(1,1,1);boxGeo.translate(0,0.5,0);
    const placements=[[],[],[]];

    const isCity=b==='city';
    const blvd=[-1180,-590,0,590,1180];
    const addBuilding=(x,z,w,d,hgt,grp)=>{
      const gy=terrainHeight(map,x,z);
      if(this.waterY!==null&&gy<this.waterY+2.5)return;
      if(Math.hypot(x-map.spawn.x,z-map.spawn.z)<110)return;
      const rot90=rng()<0.5;
      const ry=rot90?Math.PI/2:0;
      const effW=rot90?d:w,effD=rot90?w:d;
      const isGable=!isCity&&hgt<26;
      const top=isGable?(gy+hgt+w*0.30):(gy+hgt+1.2);
      placements[grp].push({x,z,w,d,effW,effD,h:hgt,gy,ry,rot90,isGable});
      this.buildings.push({x,z,hw:effW*0.5,hd:effD*0.5,bottom:gy-4,top});
      this.platforms.push({x,z,hw:effW*0.5+0.4,hd:effD*0.5+0.4,top,kind:'roof'});
    };

    if(isCity){
      const step=148,lim=1780;
      for(let gx=-lim;gx<=lim;gx+=step)for(let gz=-lim;gz<=lim;gz+=step){
        if(rng()<0.14)continue;
        const x=gx+rand(rng,-20,20),z=gz+rand(rng,-20,20);
        if(Math.hypot(x,z)<110)continue;
        const w=rand(rng,44,82),d=rand(rng,44,82);
        if(blvd.some(r=>Math.abs(x-r)<w*0.5+26||Math.abs(z-r)<d*0.5+26))continue;
        const hgt=rand(rng,48,night?240:165);
        addBuilding(x,z,w,d,hgt,Math.floor(rng()*3));
      }
      // Окраинные промышленные пригороды большого 5× мегаполиса
      for(const [cx,cz] of [[-2600,-1800],[2500,-1900],[-2300,2400],[2400,2200]]){
        for(let i=0;i<14;i++){
          const x=cx+rand(rng,-360,360),z=cz+rand(rng,-360,360);
          addBuilding(x,z,rand(rng,30,54),rand(rng,30,54),rand(rng,22,72),Math.floor(rng()*3));
        }
      }
    }else{
      // Центральный посёлок / укрепрайон + удалённые спутниковые деревни и базы
      const zones=[[0,0,1250,b==='airbase'||b==='coast'?230:275,b==='desert'||b==='canyon'?0.52:0.36],
        [-2200,-1800,450,240,0.4],[2200,1900,450,240,0.4],[-2100,2200,420,240,0.45],[2350,-1950,420,240,0.45]];
      for(const [zx,zz,lim,step,drop] of zones){
        for(let gx=-lim;gx<=lim;gx+=step)for(let gz=-lim;gz<=lim;gz+=step){
          if(rng()<drop)continue;
          const x=zx+gx+rand(rng,-36,36),z=zz+gz+rand(rng,-36,36);
          if(Math.hypot(x,z)<110)continue;
          if((b==='airbase'||b==='arctic')&&Math.abs(x)<160&&Math.abs(z)<1550)continue;
          const gy=terrainHeight(map,x,z);
          if(b==='canyon'&&gy>95)continue;
          const w=rand(rng,22,44),d=rand(rng,22,44),hgt=rand(rng,14,42);
          addBuilding(x,z,w,d,hgt,Math.floor(rng()*3));
        }
      }
    }

    const total=placements.flat().length;
    if(!total)return;
    const roofMat=mat(0x3a3f46,0.92);
    const gableMat=mat(b==='desert'||b==='canyon'?0x8a6d4b:0x6d3b32,0.88);
    const roofIM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1.2,1),roofMat,total);
    const gableGeo=(()=>{
      const hw=0.5;
      const verts=new Float32Array([
        // левый скат
        -hw,0,-0.5,  0,1,-0.5,  -hw,0,0.5,
        -hw,0,0.5,   0,1,-0.5,   0,1,0.5,
        // правый скат
        hw,0,-0.5,   hw,0,0.5,   0,1,-0.5,
        hw,0,0.5,    0,1,0.5,    0,1,-0.5,
        // левый фронтон
        -hw,0,-0.5,  hw,0,-0.5,  0,1,-0.5,
        // правый фронтон
        hw,0,0.5,    -hw,0,0.5,  0,1,0.5,
        // низ (закрывает щель снизу)
        -hw,0,0.5,   hw,0,0.5,   -hw,0,-0.5,
        hw,0,0.5,    hw,0,-0.5,  -hw,0,-0.5
      ]);
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(verts,3));
      g.computeVertexNormals();
      return g;
    })();
    const gableIM=new THREE.InstancedMesh(gableGeo,gableMat,total);
    const annexIM=new THREE.InstancedMesh(boxGeo,mats[1],total);
    const fenceIM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,3.5,0.8),mat(0x524c44,0.92),total*2);
    const stepIM=new THREE.InstancedMesh(boxGeo,mat(0x505862,0.85),total);
    const acIM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat(0x8c949c,0.55,0.4),total*2);
    const antIM=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14,0.26,14,5),mat(0x555b62,0.5,0.6),total);
    let ri=0,gi2=0,ani=0,fni=0,ai=0,si=0,anti=0;
    placements.forEach((list,gi)=>{
      if(!list.length)return;
      const im=new THREE.InstancedMesh(boxGeo,mats[gi],list.length);
      im.castShadow=true;im.receiveShadow=true;
      list.forEach((p,i)=>{
        setInst(im,i,p.x,p.gy,p.z,p.ry,p.w,p.h,p.d);
        if(p.isGable){
          setInst(gableIM,gi2++,p.x,p.gy+p.h-0.15,p.z,p.ry,p.w*1.06,p.w*0.30,p.d*1.06);
          if(ani<total)setInst(annexIM,ani++,p.x+Math.cos(p.ry)*(p.w*0.46),p.gy,p.z-Math.sin(p.ry)*(p.w*0.46),p.ry,p.w*0.4,p.h*0.58,p.d*0.6);
          {const ax=p.x+Math.cos(p.ry)*(p.w*0.46),az=p.z-Math.sin(p.ry)*(p.w*0.46);this.buildings.push({x:ax,z:az,hw:p.w*0.2,hd:p.d*0.3,bottom:p.gy-2,top:p.gy+p.h*0.58});this.platforms.push({x:ax,z:az,hw:p.w*0.2,hd:p.d*0.3,top:p.gy+p.h*0.58,kind:'roof'});}
          for(let f=0;f<2&&fni<total*2;f++){
            const side=f===0?1:-1;
            setInst(fenceIM,fni++,p.x+side*p.effW*0.68,p.gy+1.6,p.z,Math.PI/2,p.effD*1.15,1,1);
          }
        }else{
          setInst(roofIM,ri++,p.x,p.gy+p.h+0.6,p.z,p.ry,p.w+1.6,1.2,p.d+1.6);
          if(p.h>48)setInst(stepIM,si++,p.x,p.gy+p.h+0.6,p.z,p.ry,p.w*0.48,Math.min(18,p.h*0.16),p.d*0.48);
          if(ai<total*2)setInst(acIM,ai++,p.x+rand(rng,-p.effW/4,p.effW/4),p.gy+p.h+2.2,p.z+rand(rng,-p.effD/4,p.effD/4),rng()*3,5.2,3.4,4.6);
          if(anti<total)setInst(antIM,anti++,p.x+rand(rng,-p.effW/3,p.effW/3),p.gy+p.h+7,p.z+rand(rng,-p.effD/3,p.effD/3),0,1,1,1);
        }
      });
      im.instanceMatrix.needsUpdate=true;this.group.add(im);
    });
    roofIM.count=ri;gableIM.count=gi2;annexIM.count=ani;fenceIM.count=fni;stepIM.count=si;acIM.count=ai;antIM.count=anti;
    roofIM.instanceMatrix.needsUpdate=gableIM.instanceMatrix.needsUpdate=annexIM.instanceMatrix.needsUpdate=fenceIM.instanceMatrix.needsUpdate=stepIM.instanceMatrix.needsUpdate=acIM.instanceMatrix.needsUpdate=antIM.instanceMatrix.needsUpdate=true;
    gableIM.castShadow=annexIM.castShadow=true;annexIM.receiveShadow=fenceIM.receiveShadow=true;
    this.group.add(roofIM,gableIM,annexIM,fenceIM,stepIM,acIM,antIM);

    const bcGeo=new THREE.SphereGeometry(1.5,8,6);
    const bcIM=new THREE.InstancedMesh(bcGeo,new THREE.MeshStandardMaterial({color:0x220000,emissive:0xff2222,emissiveIntensity:1.6,transparent:false}),Math.min(120,total));
    let bi=0;
    for(const bl of this.buildings){if(bi>=120)break;if(bl.top>75){setInst(bcIM,bi++,bl.x,bl.top+3,bl.z,0,1,1,1);}}
    bcIM.count=bi;bcIM.instanceMatrix.needsUpdate=true;this.group.add(bcIM);this.beacons.push({mat:bcIM.material,inst:bcIM});

    if(isCity){
      const roadMat=new THREE.MeshStandardMaterial({map:roadTexture(),roughness:.95,transparent:false});
      const roadGeo=new THREE.PlaneGeometry(42,3800);roadGeo.rotateX(-Math.PI/2);
      for(const off of blvd){
        const r1=new THREE.Mesh(roadGeo,roadMat);r1.position.set(off,0.25,0);r1.receiveShadow=true;this.group.add(r1);
        const r2=new THREE.Mesh(roadGeo,roadMat);r2.rotation.y=Math.PI/2;r2.position.set(0,0.25,off);r2.receiveShadow=true;this.group.add(r2);
        this.platforms.push({x:off,z:0,hw:21,hd:1900,top:0.3,kind:'road'});this.platforms.push({x:0,z:off,hw:1900,hd:21,top:0.3,kind:'road'});
      }
      // Надземные эстакады-мосты с честными опорами и дорожным полотном
      const conc=mat(0x60666e,0.88);
      for(const ez of[-880,880]){
        const ov=new THREE.Mesh(new THREE.BoxGeometry(3400,3.6,34),conc);ov.position.set(0,28,ez);ov.castShadow=ov.receiveShadow=true;this.group.add(ov);
        this.platforms.push({x:0,z:ez,hw:1700,hd:17,top:29.8,kind:'bridge'});
        this.buildings.push({x:0,z:ez,hw:1700,hd:17,bottom:25.6,top:29.8});
        for(let px=-1500;px<=1500;px+=300){
          const p=new THREE.Mesh(new THREE.CylinderGeometry(4.5,5.5,28,8),conc);p.position.set(px,14,ez);this.group.add(p);
          this.colliders.push({x:px,z:ez,r:5.2,bottom:-2,top:28,kind:'pier'});
        }
      }
      const carIM=new THREE.InstancedMesh(boxGeo,new THREE.MeshStandardMaterial({roughness:.45,metalness:.5,transparent:false}),160);
      const cabIM=new THREE.InstancedMesh(new THREE.BoxGeometry(3.2,1.5,3.2),mat(0x1c242e,0.3,0.4),160);
      const ccol=new THREE.Color();
      for(let ci=0;ci<160;ci++){
        const onRoad=rng()<0.65;
        const x=onRoad?blvd[Math.floor(rng()*blvd.length)]+rand(rng,-14,14):rand(rng,-1700,1700);
        const z=rand(rng,-1750,1750);
        setInst(carIM,ci,x,0.6,z,rng()<0.5?0:Math.PI/2,3.2,1.8,7.4);
        setInst(cabIM,ci,x,2.1,z,rng()<0.5?0:Math.PI/2,2.8,1.5,3.6);
        ccol.setHSL(rng(),0.25,rand(rng,0.22,0.52));carIM.setColorAt(ci,ccol);
      }
      carIM.instanceMatrix.needsUpdate=cabIM.instanceMatrix.needsUpdate=true;
      this.group.add(carIM,cabIM);

      const neonCols=[0xff3c78,0x33ccff,0xffaa22,0x7aff5a,0xb46aff];
      const neonMat=new THREE.MeshStandardMaterial({color:0x111111,emissive:0xffffff,emissiveIntensity:night?1.7:0.3,transparent:false});
      let ni=0;const neonCount=80;
      const neonIM=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,0.8),neonMat,neonCount);
      const nc=new THREE.Color();
      for(const bl of this.buildings){if(ni>=neonCount)break;if(rng()<0.35||bl.top<40)continue;
        const side=rng()<0.5?1:-1;
        setInst(neonIM,ni,bl.x+side*(bl.hw+0.6),rand(rng,22,Math.max(26,bl.top-12)),bl.z,side>0?Math.PI/2:-Math.PI/2,rand(rng,10,24),rand(rng,4,7),1);
        nc.set(neonCols[Math.floor(rng()*neonCols.length)]);neonIM.setColorAt(ni,nc);ni++;
      }
      neonIM.count=ni;neonIM.instanceMatrix.needsUpdate=true;this.group.add(neonIM);
      if(neonCount>0){const pl=new THREE.PointLight(0xff77aa,0,520,1.6);pl.position.set(0,120,0);this.group.add(pl);this.group.userData.cityLight=pl;}
    }
  }

  buildNature(){
    const rng=this.rng,map=this.map,b=map.biome;
    const isArctic=b==='arctic',isDesert=b==='desert'||b==='canyon',isJungle=b==='jungle';
    const treeCount=Math.min(720,Math.max(Math.round((map.trees||80)*2.8),isArctic?28:280));
    if(treeCount>0){
      const trunkIM=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32,0.72,7.2,6),mat(isArctic?0x5c4a3a:0x4c3724,0.95),treeCount);
      const leafGeo1=isDesert
        ?new THREE.CylinderGeometry(4.8,1.4,1.9,8)
        :isJungle?new THREE.IcosahedronGeometry(4.4,1):new THREE.ConeGeometry(4.0,7.0,7);
      const leafGeo2=isDesert
        ?new THREE.CylinderGeometry(3.4,0.9,1.5,7)
        :isJungle?new THREE.DodecahedronGeometry(3.2,1):new THREE.ConeGeometry(3.1,6.2,7);
      const leafGeo3=new THREE.ConeGeometry(2.1,4.6,6);
      const leafMat1=mat(isJungle?0x26632b:isDesert?0x6e6a3c:isArctic?0x2a4538:0x325b2a,0.9);
      const leafMat2=mat(isJungle?0x38843e:isDesert?0x847e49:isArctic?0x466355:0x447539,0.88);
      const leafIM1=new THREE.InstancedMesh(leafGeo1,leafMat1,treeCount);
      const leafIM2=new THREE.InstancedMesh(leafGeo2,leafMat2,treeCount);
      const leafIM3=new THREE.InstancedMesh(leafGeo3,leafMat2,treeCount);
      trunkIM.castShadow=leafIM1.castShadow=true;
      // Лесные массивы + одиночные деревья по всей 5× карте
      const groves=[[map.spawn.x+400,map.spawn.z-320],[0,420],[-1800,-1200],[1800,1400],[-1600,1900],[2100,-1500],[-2900,300],[2800,-200]];
      let placed=0,tries=0;
      while(placed<treeCount&&tries<treeCount*24){
        tries++;
        let x,z;
        if(placed<treeCount*0.55){
          const gr=groves[placed%groves.length];
          x=gr[0]+rand(rng,-650,650);z=gr[1]+rand(rng,-650,650);
        }else{
          x=rand(rng,-4400,4400);z=rand(rng,-4400,4400);
        }
        if(Math.hypot(x-map.spawn.x,z-map.spawn.z)<85)continue;
        if(b==='city'&&Math.max(Math.abs(x),Math.abs(z))<1750&&rng()<0.82)continue;
        if((b==='airbase'||b==='arctic')&&Math.abs(x)<160&&Math.abs(z)<1550)continue;
        const y=terrainHeight(map,x,z);
        if(this.waterY!==null&&y<this.waterY+1.6)continue;
        const s=rand(rng,1.9,3.8),rot=rng()*6;
        setInst(trunkIM,placed,x,y+3.6*s,z,rot,s,s,s);
        setInst(leafIM1,placed,x,y+(isDesert?6.2:7.4)*s,z,rot,s,s,s);
        setInst(leafIM2,placed,x+rand(rng,-1.5,1.5),y+(isDesert?7.8:11.4)*s,z+rand(rng,-1.5,1.5),rot+1.1,s,s,s);
        setInst(leafIM3,placed,x,y+(isDesert?8.8:14.4)*s,z,rot+2.2,isDesert?0.65*s:s,isDesert?0.5*s:s,isDesert?0.65*s:s);
        // Чёткий ствол (удар) + крона (шелест/торможение)
        this.colliders.push({x,z,r:0.75*s,bottom:y-1,top:y+7.5*s,kind:'trunk'});
        this.colliders.push({x,z,r:3.2*s,bottom:y+5.2*s,top:y+14.5*s,kind:'canopy'});
        placed++;
      }
      trunkIM.count=leafIM1.count=leafIM2.count=leafIM3.count=placed;
      trunkIM.instanceMatrix.needsUpdate=leafIM1.instanceMatrix.needsUpdate=leafIM2.instanceMatrix.needsUpdate=leafIM3.instanceMatrix.needsUpdate=true;
      this.group.add(trunkIM,leafIM1,leafIM2,leafIM3);
    }

    // Густая трава и кусты в зонах боёв и долинах
    const grassCount=isArctic?900:(isDesert?1800:4400);
    const grassGeo=new THREE.ConeGeometry(0.62,2.4,4);grassGeo.translate(0,1.2,0);
    const grassIM=new THREE.InstancedMesh(grassGeo,new THREE.MeshStandardMaterial({roughness:0.94,metalness:0,transparent:false}),grassCount);
    const gcol=new THREE.Color();
    const gBase=isArctic?0xaec2ce:isDesert?0x9e8c54:isJungle?0x2e6f2c:0x4b7434;
    let gi=0;
    for(let i=0;i<grassCount*2&&gi<grassCount;i++){
      const wide=rng()<0.35?3400:1350;
      const clusterX=rand(rng,-wide,wide),clusterZ=rand(rng,-wide,wide);
      const countCl=Math.min(7,grassCount-gi);
      for(let c=0;c<countCl;c++){
        const x=clusterX+rand(rng,-14,14),z=clusterZ+rand(rng,-14,14);
        const y=terrainHeight(map,x,z);
        if(this.waterY!==null&&y<this.waterY-0.35)continue;
        if((b==='airbase'||b==='arctic')&&Math.abs(x)<110&&Math.abs(z)<1500)continue;
        const nearW=this.waterY!==null&&y<this.waterY+2.0;
        const sc=nearW?rand(rng,1.4,2.6):rand(rng,0.8,1.9);
        setInst(grassIM,gi,x,y-0.05,z,rng()*6,sc,sc*(nearW?1.5:1),sc);
        gcol.setHex(nearW?0x3a6e42:gBase).offsetHSL(rand(rng,-0.03,0.03),rand(rng,-0.08,0.08),rand(rng,-0.1,0.1));
        grassIM.setColorAt(gi,gcol);
        gi++;
      }
    }
    grassIM.count=gi;grassIM.instanceMatrix.needsUpdate=true;if(grassIM.instanceColor)grassIM.instanceColor.needsUpdate=true;
    this.group.add(grassIM);

    const shrubCount=isArctic?320:1350;
    const shrubGeo=isDesert?new THREE.DodecahedronGeometry(1.3,0):new THREE.IcosahedronGeometry(1.45,1);
    const shrubIM=new THREE.InstancedMesh(shrubGeo,new THREE.MeshStandardMaterial({roughness:0.92,transparent:false}),shrubCount);
    let shi=0;
    for(let i=0;i<shrubCount*2&&shi<shrubCount;i++){
      const limS=rng()<0.4?3600:1450;
      const x=rand(rng,-limS,limS),z=rand(rng,-limS,limS);
      const y=terrainHeight(map,x,z);
      if(this.waterY!==null&&y<this.waterY+0.8)continue;
      if((b==='airbase'||b==='arctic')&&Math.abs(x)<120&&Math.abs(z)<1500)continue;
      const sx=rand(rng,1.2,3.4),sy=rand(rng,0.85,2.2);
      setInst(shrubIM,shi,x,y+sy*0.45,z,rng()*6,sx,sy,sx*rand(rng,0.8,1.2));
      gcol.setHex(isArctic?0xc9dae4:isDesert?0x847644:0x365b29).offsetHSL(0,0,rand(rng,-0.08,0.08));
      shrubIM.setColorAt(shi,gcol);shi++;
    }
    shrubIM.count=shi;shrubIM.instanceMatrix.needsUpdate=true;if(shrubIM.instanceColor)shrubIM.instanceColor.needsUpdate=true;
    this.group.add(shrubIM);

    // Массивные скалы, валуны и каменистые гряды с точными коллайдерами
    const rockGeo=new THREE.DodecahedronGeometry(1,0);
    {const p=rockGeo.attributes.position;for(let i=0;i<p.count;i++){const s=1+(vhash(i,7,3)-0.5)*0.55;p.setXYZ(i,p.getX(i)*s,p.getY(i)*s*0.8,p.getZ(i)*s);}rockGeo.computeVertexNormals();}
    const rockCount=b==='canyon'?620:b==='desert'?420:360;
    const rockIM=new THREE.InstancedMesh(rockGeo,mat(isArctic?0x9fb2c2:0x7d6e5a,0.96),rockCount);
    const pebbleIM=new THREE.InstancedMesh(rockGeo,mat(isArctic?0x7d8f9e:0x665a4a,0.98),rockCount*3);
    rockIM.castShadow=true;
    let rPlaced=0,pPlaced=0;
    for(let i=0;i<rockCount*2&&rPlaced<rockCount;i++){
      const limR=rng()<0.45?4200:1800;
      const x=rand(rng,-limR,limR),z=rand(rng,-limR,limR);
      if(Math.hypot(x-map.spawn.x,z-map.spawn.z)<75)continue;
      const y=terrainHeight(map,x,z);
      if(this.waterY!==null&&y<this.waterY+0.6)continue;
      const s=rand(rng,1.8,b==='canyon'?15.5:8.8),sy=s*rand(rng,0.72,1.25);
      setInst(rockIM,rPlaced++,x,y+s*0.25,z,rng()*6,s,sy,s);
      if(s>2.6)this.colliders.push({x,z,r:s*0.92,bottom:y-2,top:y+sy*1.05,kind:'rock'});
      for(let k=0;k<3&&pPlaced<rockCount*3;k++){
        const ps=s*rand(rng,0.22,0.45),pa=rng()*6,pr=s*rand(rng,0.9,1.8);
        setInst(pebbleIM,pPlaced++,x+Math.cos(pa)*pr,y+ps*0.2,z+Math.sin(pa)*pr,rng()*6,ps,ps*0.75,ps);
      }
    }
    rockIM.count=rPlaced;pebbleIM.count=pPlaced;
    rockIM.instanceMatrix.needsUpdate=pebbleIM.instanceMatrix.needsUpdate=true;
    this.group.add(rockIM,pebbleIM);

    // Военные грузы и бочки у строений
    const propCount=Math.round(520*Math.max(1,map.props));
    const barrelIM=new THREE.InstancedMesh(new THREE.CylinderGeometry(0.85,0.85,2.2,9),new THREE.MeshStandardMaterial({roughness:.62,metalness:.35,transparent:false}),propCount);
    const crateIM=new THREE.InstancedMesh(new THREE.BoxGeometry(2.2,1.6,2.2),mat(0x7a6238,0.9),propCount);
    const ccol=new THREE.Color();let bi=0,ci=0;
    for(let i=0;i<propCount;i++){
      let x,z;
      if(i<propCount*0.65&&this.buildings.length){const bl=this.buildings[Math.floor(rng()*this.buildings.length)];x=bl.x+rand(rng,-45,45);z=bl.z+rand(rng,-45,45);}
      else{x=rand(rng,-2200,2200);z=rand(rng,-2200,2200);}
      const y=terrainHeight(map,x,z);
      if(this.waterY!==null&&y<this.waterY+0.8)continue;
      if(i%2===0){
        setInst(barrelIM,bi,x,y+1.1,z,rng()*3,1,1,1);
        ccol.setHex(PROP_PAL[Math.floor(rng()*PROP_PAL.length)]);barrelIM.setColorAt(bi,ccol);bi++;
      }else{
        setInst(crateIM,ci++,x,y+0.8,z,rng()*3,rand(rng,0.8,1.7),rand(rng,0.7,1.3),rand(rng,0.8,1.7));
      }
    }
    barrelIM.count=bi;crateIM.count=ci;
    barrelIM.instanceMatrix.needsUpdate=crateIM.instanceMatrix.needsUpdate=true;
    this.group.add(barrelIM,crateIM);

    // ЛЭП через 5× долину + дальние мачты связи
    const poleGeo=new THREE.CylinderGeometry(0.28,0.45,22,6);
    const poleIM=new THREE.InstancedMesh(poleGeo,mat(0x4a3d2c,0.95),44);
    const pts=[];
    const baseZ=b==='dam'?-1350:-1650;
    for(let i=0;i<44;i++){
      const x=-3400+i*158,z=baseZ+Math.sin(i*0.4)*95;
      const y=Math.max(2.2,terrainHeight(map,x,z));
      setInst(poleIM,i,x,y+11,z,0,1,1,1);
      this.colliders.push({x,z,r:0.9,bottom:y-1,top:y+22,kind:'pole'});
      if(i>0){
        const px=-3400+(i-1)*158,pz=baseZ+Math.sin((i-1)*0.4)*95,py=Math.max(2.2,terrainHeight(map,px,pz));
        pts.push(px,py+20.5,pz,x,y+20.5,z,px,py+18.5,pz+4,x,y+18.5,z+4);
      }
    }
    poleIM.instanceMatrix.needsUpdate=true;this.group.add(poleIM);
    const wireGeo=new THREE.BufferGeometry();wireGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
    this.group.add(new THREE.LineSegments(wireGeo,new THREE.LineBasicMaterial({color:0x14181e})));

    for(const [x,z] of [[1850,-1450],[-1950,1650],[1500,2100],[-2400,-1800]]){
      const y=Math.max(2,terrainHeight(map,x,z));
      const tower=new THREE.Group();
      const legMat=mat(0x5a6068,0.5,0.6);
      for(let i=0;i<3;i++){const a=i/3*Math.PI*2;const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.9,86,5),legMat);
        leg.position.set(Math.cos(a)*8,43,Math.sin(a)*8);leg.rotation.z=Math.cos(a)*0.16;leg.rotation.x=-Math.sin(a)*0.16;tower.add(leg);}
      const dish=new THREE.Mesh(new THREE.SphereGeometry(9,12,8,0,Math.PI*2,0,Math.PI*0.35),mat(0xc8ccd2,0.4,0.5));
      dish.position.y=74;tower.add(dish);
      const bc=new THREE.Mesh(new THREE.SphereGeometry(1.5,8,6),new THREE.MeshStandardMaterial({color:0x220000,emissive:0xff3333,emissiveIntensity:2,transparent:false}));
      bc.position.y=88;tower.add(bc);this.beacons.push({mat:bc.material,mesh:bc});
      tower.position.set(x,y,z);this.group.add(tower);
      this.colliders.push({x,z,r:9.2,bottom:y-2,top:y+88,kind:'tower'});
    }
  }

  buildRoadsAndBunkers(){
    const rng=this.rng,map=this.map,b=map.biome;
    if(b==='city')return;
    const conc=mat(0x6e737b,0.9),wood=mat(0x6e5132,0.92),sand=mat(0xa8915e,0.95),steel=mat(0x4a5058,0.5,0.65);

    // Магистральная трасса на 5× мир с мостами и эстакадами
    const segN=160,roadMat=new THREE.MeshStandardMaterial({map:roadTexture(),roughness:.95,transparent:false});
    const bridgeZ=(x)=>(b==='dam'||b==='jungle')?-640+Math.sin(x*0.001)*180:Math.sin(x*0.0009)*760;
    const roadY=(x,z)=>{
      const gy=terrainHeight(map,x,z);
      if(this.waterY!==null&&gy<this.waterY+0.35)return this.waterY+12;
      const nearWater=(this.waterY!==null)&&(terrainHeight(map,x-110,bridgeZ(x-110))<this.waterY+0.35||terrainHeight(map,x+110,bridgeZ(x+110))<this.waterY+0.35);
      return nearWater?Math.max(gy+0.25,this.waterY+7.5):gy+0.25;
    };
    const roadPts=[];
    for(let i=0;i<=segN;i++){
      const x=-3800+i*(7600/segN),z=bridgeZ(x);
      roadPts.push({x,z,y:roadY(x,z),raw:terrainHeight(map,x,z)});
    }
    for(let i=0;i<segN;i++){
      const a=roadPts[i],bP=roadPts[i+1];
      const mx=(a.x+bP.x)*0.5,mz=(a.z+bP.z)*0.5,my=(a.y+bP.y)*0.5;
      const dx=bP.x-a.x,dz=bP.z-a.z,dy=bP.y-a.y;
      const horiz=Math.hypot(dx,dz),segLen=Math.hypot(horiz,dy)+0.8;
      const yaw=-Math.atan2(dz,dx),pitch=Math.atan2(dy,Math.max(1,horiz));
      const isBridge=this.waterY!==null&&Math.min(a.raw,bP.raw)<this.waterY+0.35;
      const tile=new THREE.Mesh(new THREE.BoxGeometry(segLen,isBridge?3.2:0.8,isBridge?28:26),isBridge?steel:roadMat);
      tile.position.set(mx,isBridge?my-1.2:my,mz);tile.rotation.order='YXZ';tile.rotation.y=yaw;tile.rotation.z=pitch;
      tile.receiveShadow=true;if(isBridge)tile.castShadow=true;this.group.add(tile);
      if(!isBridge)this.platforms.push({x:mx,z:mz,hw:segLen*0.5,hd:13,top:my+0.4,kind:'road'});
      if(isBridge){
        this.platforms.push({x:mx,z:mz,hw:segLen*0.5,hd:14.5,top:my+0.4,kind:'bridge'});
        this.buildings.push({x:mx,z:mz,hw:segLen*0.5,hd:14.5,bottom:my-3.0,top:my+0.4});
        if(i%2===0){
          const pier=new THREE.Mesh(new THREE.CylinderGeometry(3.8,5.2,48,8),conc);pier.position.set(mx,my-25,mz);this.group.add(pier);
          this.colliders.push({x:mx,z:mz,r:4.8,bottom:my-48,top:my-1.5,kind:'pier'});
        }
      }
    }

    // Блиндажи, укрепления, мешки, «зубы дракона»
    const bunkerIM=new THREE.InstancedMesh(new THREE.BoxGeometry(20,6,14),conc,72);
    const bagIM=new THREE.InstancedMesh(new THREE.BoxGeometry(12,2.6,3.6),sand,144);
    const logIM=new THREE.InstancedMesh(new THREE.BoxGeometry(17,2.0,15),wood,72);
    const toothIM=new THREE.InstancedMesh(new THREE.ConeGeometry(1.9,3.8,4),conc,360);
    const craterIM=new THREE.InstancedMesh(new THREE.TorusGeometry(7.2,1.6,6,14),mat(0x3a3026,0.98),160);
    const hedgeIM=new THREE.InstancedMesh(new THREE.OctahedronGeometry(2.2,0),steel,120);
    bunkerIM.castShadow=bunkerIM.receiveShadow=true;
    let bi=0,si=0,ti=0,ci=0,hi=0;
    for(let i=0;i<72;i++){
      const ang=(i/72)*Math.PI*2+rng()*0.25;
      const dist=i<36?rand(rng,220,1450):rand(rng,1450,3600);
      const x=Math.cos(ang)*dist,z=Math.sin(ang)*dist;
      const gy=terrainHeight(map,x,z);
      if(this.waterY!==null&&gy<this.waterY+1.8)continue;
      const ry=rng()*Math.PI*2;
      setInst(bunkerIM,bi,x,gy+2.8,z,ry,1,1,1);
      setInst(logIM,bi,x,gy+6.0,z,ry,1,1,1);
      this.colliders.push({x,z,r:10.5,bottom:gy-2,top:gy+7.2,kind:'bunker'});
      this.platforms.push({x,z,hw:9.5,hd:8.0,top:gy+7.0,kind:'bunker'});
      if(si<144)setInst(bagIM,si++,x+Math.cos(ry)*12,gy+1.3,z-Math.sin(ry)*12,ry,1,1,1);
      if(si<144)setInst(bagIM,si++,x-Math.cos(ry)*12,gy+1.3,z+Math.sin(ry)*12,ry+0.4,1,1,1);
      for(let k=-2;k<=2&&ti<360;k++){
        const tx=x+Math.cos(ry+Math.PI/2)*(k*5.4)+Math.cos(ry)*18,tz=z-Math.sin(ry+Math.PI/2)*(k*5.4)-Math.sin(ry)*18;
        const tgy=terrainHeight(map,tx,tz);
        if(this.waterY===null||tgy>this.waterY+0.8)setInst(toothIM,ti++,tx,tgy+1.6,tz,ry+0.78,1,1,1);
      }
      if(hi<120){
        const hx=x+Math.cos(ry)*22,hz=z-Math.sin(ry)*22,hgy=terrainHeight(map,hx,hz);
        if(this.waterY===null||hgy>this.waterY+0.8)setInst(hedgeIM,hi++,hx,hgy+1.7,hz,ry,1,1,1);
      }
      bi++;
    }
    for(let i=0;i<160;i++){
      const x=rand(rng,-3200,3200),z=rand(rng,-3200,3200);
      const gy=terrainHeight(map,x,z);
      if(this.waterY!==null&&gy<this.waterY+1.0)continue;
      const sc=rand(rng,0.8,1.8);
      const m4=new THREE.Matrix4().compose(new THREE.Vector3(x,gy+0.2,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI/2,rng()*3,0)),new THREE.Vector3(sc,sc,0.7));
      craterIM.setMatrixAt(ci++,m4);
    }
    bunkerIM.count=logIM.count=bi;bagIM.count=si;toothIM.count=ti;craterIM.count=ci;hedgeIM.count=hi;
    bunkerIM.instanceMatrix.needsUpdate=logIM.instanceMatrix.needsUpdate=bagIM.instanceMatrix.needsUpdate=toothIM.instanceMatrix.needsUpdate=craterIM.instanceMatrix.needsUpdate=hedgeIM.instanceMatrix.needsUpdate=true;
    this.group.add(bunkerIM,logIM,bagIM,toothIM,craterIM,hedgeIM);
  }

  _buildTerrainRail(map,conc,steel,alongX,offset){
    const bedMat=mat(0x5c564c,0.95),segs=76,step=6400/segs;
    const railH=(s)=>{
      const raw=alongX?terrainHeight(map,s,offset):terrainHeight(map,offset,s);
      return this.waterY!==null&&raw<this.waterY+1.8?this.waterY+9.5:raw+0.6;
    };
    for(let i=0;i<segs;i++){
      const s0=-3200+i*step,s1=s0+step,y0=railH(s0),y1=railH(s1),ym=(y0+y1)*0.5;
      const len=Math.hypot(step,y1-y0)+0.6,ang=Math.atan2(y1-y0,step),sm=(s0+s1)*0.5;
      const seg=new THREE.Mesh(new THREE.BoxGeometry(alongX?len:11,1.8,alongX?11:len),bedMat);
      seg.position.set(alongX?sm:offset,ym,alongX?offset:sm);
      if(alongX)seg.rotation.z=ang;else seg.rotation.x=-ang;
      seg.receiveShadow=true;this.group.add(seg);
      for(const rOff of[-2.8,2.8]){
        const r=new THREE.Mesh(new THREE.BoxGeometry(alongX?len:0.45,0.45,alongX?0.45:len),steel);
        r.position.set(alongX?sm:offset+rOff,ym+1.1,alongX?offset+rOff:sm);
        if(alongX)r.rotation.z=ang;else r.rotation.x=-ang;
        this.group.add(r);
      }
      const rawM=alongX?terrainHeight(map,sm,offset):terrainHeight(map,offset,sm);
      if(ym-rawM>3.0){
        const pier=new THREE.Mesh(new THREE.BoxGeometry(4.5,ym-rawM+6,4.5),conc);
        pier.position.set(alongX?sm:offset,(ym+rawM)*0.5-2.0,alongX?offset:sm);this.group.add(pier);
        this.colliders.push({x:alongX?sm:offset,z:alongX?offset:sm,r:3.2,bottom:rawM-2,top:ym-1.0,kind:'pier'});
      }
    }
  }

  buildBiomeStructures(){
    const rng=this.rng,map=this.map,b=map.biome;
    const conc=mat(0x9a9da2,0.9),steel=mat(0x5c626a,0.45,0.7),rust=mat(0x8a5a38,0.85,0.2);
    if(b==='desert'){
      for(const [x,z] of [[-420,-340],[380,190],[850,-720],[-620,280],[-1500,-1200],[1700,1100]]){
        const y=terrainHeight(map,x,z);const t=new THREE.Group();
        for(let i=0;i<4;i++){const a=i/4*Math.PI*2+0.78;const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.65,0.95,58,6),steel);
          leg.position.set(Math.cos(a)*11,29,Math.sin(a)*11);leg.rotation.z=Math.cos(a)*0.20;leg.rotation.x=-Math.sin(a)*0.20;t.add(leg);}
        for(let lvl=1;lvl<=4;lvl++){const ring=new THREE.Mesh(new THREE.BoxGeometry(24-lvl*3.6,0.9,24-lvl*3.6),steel);ring.position.y=lvl*13.5;t.add(ring);}
        const crown=new THREE.Mesh(new THREE.BoxGeometry(9,7,9),rust);crown.position.y=60;t.add(crown);
        t.position.set(x,y,z);t.traverse(o=>{o.castShadow=true;});this.group.add(t);
        this.colliders.push({x,z,r:12.5,bottom:y-2,top:y+64,kind:'tower'});
        this.platforms.push({x,z,hw:5.5,hd:5.5,top:y+63.5,kind:'tower'});
        const fx=x+32,fz=z+20,fy=terrainHeight(map,fx,fz);
        const stack=new THREE.Mesh(new THREE.CylinderGeometry(0.95,1.4,34,8),steel);stack.position.set(fx,fy+17,fz);stack.castShadow=true;this.group.add(stack);
        const flameMat=new THREE.MeshStandardMaterial({color:0x331100,emissive:0xff7a22,emissiveIntensity:2.6,transparent:false});
        const flame=new THREE.Mesh(new THREE.ConeGeometry(3.2,12,9),flameMat);flame.position.set(fx,fy+39,fz);this.group.add(flame);
        this.flames.push({mesh:flame,mat:flameMat,phase:rng()*10,x:fx,y:fy+39,z:fz});
      }
      for(let i=0;i<18;i++){
        const x=rand(rng,-1100,1100),z=rand(rng,-1100,1100),y=terrainHeight(map,x,z);
        const tank=new THREE.Mesh(new THREE.CylinderGeometry(16,16,18,18),mat(i%2?0xb8b4a8:0x9a958a,0.55,0.4));
        tank.castShadow=tank.receiveShadow=true;tank.position.set(x,y+9,z);this.group.add(tank);
        this.colliders.push({x,z,r:16.4,bottom:y-2,top:y+18,kind:'tank_prop'});
        this.platforms.push({x,z,hw:14,hd:14,top:y+18,kind:'roof'});
        const pipe=new THREE.Mesh(new THREE.CylinderGeometry(0.9,0.9,110,7),rust);
        pipe.rotation.z=Math.PI/2;pipe.rotation.y=rng()*3;pipe.position.set(x+35,y+2.2,z+10);this.group.add(pipe);
      }
    }
    if(b==='dam'){
      const damY=16,dz0=riverZ(map,0)??120;
      const dam=new THREE.Mesh(new THREE.BoxGeometry(36,44,1040),conc);
      dam.castShadow=dam.receiveShadow=true;dam.position.set(0,damY,dz0);this.group.add(dam);
      this.platforms.push({x:0,z:dz0,hw:18.5,hd:520,top:damY+22,kind:'dam'});
      this.buildings.push({x:0,z:dz0,hw:18.5,hd:520,bottom:-20,top:damY+22});
      for(let i=-4;i<=4;i++){
        const gz=dz0+i*112;
        const gate=new THREE.Mesh(new THREE.BoxGeometry(5,18,56),steel);gate.position.set(-19,damY+24,gz);gate.castShadow=true;this.group.add(gate);
        const tw=new THREE.Mesh(new THREE.CylinderGeometry(8.5,10.5,34,10),conc);tw.position.set(11,damY+28,gz);tw.castShadow=true;this.group.add(tw);
        this.colliders.push({x:11,z:gz,r:10.5,bottom:damY+10,top:damY+45,kind:'tower'});
      }
    }
    if(b==='dam'||b==='jungle'){
      for(const bx of[-950,950]){
        const cz=riverZ(map,bx)??0,span=580,deckY=28;
        const deck=new THREE.Mesh(new THREE.BoxGeometry(44,4.4,span),steel);
        deck.castShadow=deck.receiveShadow=true;deck.position.set(bx,deckY,cz);this.group.add(deck);
        this.platforms.push({x:bx,z:cz,hw:22,hd:span*0.5,top:deckY+2.2,kind:'bridge'});
        this.buildings.push({x:bx,z:cz,hw:22,hd:span*0.5,bottom:deckY-2.4,top:deckY+2.2});
        for(const pz of[-span*0.42,-span*0.14,span*0.14,span*0.42]){
          const pier=new THREE.Mesh(new THREE.CylinderGeometry(6.5,8.5,deckY+28,10),conc);pier.position.set(bx,deckY-14,cz+pz);this.group.add(pier);
          this.colliders.push({x:bx,z:cz+pz,r:8,bottom:-20,top:deckY-2,kind:'pier'});
        }
        for(const dir of[-1,1]){
          const zEdge=cz+dir*span*0.5,zBank=zEdge+dir*160,yBank=terrainHeight(map,bx,zBank)-0.4;
          const dy=yBank-deckY,rLen=Math.hypot(160,dy)+4,pitch=Math.atan2(dy*dir,160);
          const ramp=new THREE.Mesh(new THREE.BoxGeometry(42,4.0,rLen),conc);
          ramp.position.set(bx,(deckY+yBank)*0.5,(zEdge+zBank)*0.5);ramp.rotation.x=-pitch;ramp.castShadow=ramp.receiveShadow=true;this.group.add(ramp);
          const abut=new THREE.Mesh(new THREE.BoxGeometry(44,Math.max(8,deckY+20),18),conc);
          abut.position.set(bx,deckY*0.5-6,zEdge);this.group.add(abut);
          this.buildings.push({x:bx,z:zEdge,hw:22,hd:9,bottom:-10,top:deckY+1});
        }
      }
      this._buildTerrainRail(map,conc,steel,true,580);
    }
    if(b==='canyon'){
      for(const [x,z,ry] of [[-280,-360,0.3],[340,260,-0.4],[-420,760,0.8],[780,-240,-0.6],[1400,600,0.2],[-1300,-620,-0.5]]){
        const y=Math.max(4,terrainHeight(map,x,z));
        const arch=new THREE.Mesh(new THREE.TorusGeometry(62,14,8,16,Math.PI),mat(0xa87e58,0.95));
        arch.rotation.y=ry;arch.castShadow=true;arch.position.set(x,y+4,z);this.group.add(arch);
        const px=Math.cos(ry)*62,pz=-Math.sin(ry)*62;
        this.colliders.push({x:x+px,z:z+pz,r:16,bottom:y-4,top:y+42,kind:'rock'});
        this.colliders.push({x:x-px,z:z-pz,r:16,bottom:y-4,top:y+42,kind:'rock'});
      }
      this._buildTerrainRail(map,conc,steel,false,520);
    }
    if(b==='airbase'||b==='arctic'){
      const rw=new THREE.Mesh(new THREE.PlaneGeometry(86,2800),new THREE.MeshStandardMaterial({map:runwayTexture(),roughness:.95,transparent:false}));
      rw.rotation.x=-Math.PI/2;rw.position.set(0,b==='arctic'?5.5:0.35,0);rw.receiveShadow=true;this.group.add(rw);
      this.platforms.push({x:0,z:0,hw:45,hd:1400,top:rw.position.y,kind:'runway'});
      const lightIM=new THREE.InstancedMesh(new THREE.SphereGeometry(0.9,7,5),new THREE.MeshStandardMaterial({color:0x221100,emissive:0xffbb33,emissiveIntensity:1.8,transparent:false}),90);
      let li=0;for(let z=-1380;z<=1380&&li<90;z+=62){setInst(lightIM,li++,45,rw.position.y+1.0,z,0,1,1,1);if(li<90)setInst(lightIM,li++,-45,rw.position.y+1.0,z,0,1,1,1);}
      lightIM.count=li;lightIM.instanceMatrix.needsUpdate=true;this.group.add(lightIM);
      for(const [x,z] of [[-280,-560],[-280,-120],[-280,320],[290,-360],[290,340],[-280,-980],[290,820]]){
        const y=terrainHeight(map,x,z);const hg=new THREE.Group();
        const body=new THREE.Mesh(new THREE.BoxGeometry(86,18,58),mat(b==='arctic'?0xd4dde4:0x8f958f,0.7,0.25));body.position.y=9;hg.add(body);
        const roof=new THREE.Mesh(new THREE.CylinderGeometry(29,29,86,16,1,false,0,Math.PI),mat(0x6e746e,0.6,0.4));
        roof.rotation.z=Math.PI/2;roof.rotation.y=Math.PI/2;roof.position.y=18;hg.add(roof);
        const door=new THREE.Mesh(new THREE.BoxGeometry(74,16,2),mat(0x4c5252,0.55,0.5));door.position.set(0,8,29.5);hg.add(door);
        hg.position.set(x,y,z);hg.traverse(o=>{o.castShadow=true;o.receiveShadow=true;});this.group.add(hg);
        const topH=y+46;
        this.platforms.push({x,z,hw:43,hd:29,top:topH,kind:'hangar'});
        this.buildings.push({x,z,hw:43,hd:29,bottom:y-2,top:topH});
      }
      const tower=new THREE.Group();const ty=terrainHeight(map,380,140);
      const shaft=new THREE.Mesh(new THREE.CylinderGeometry(9,15,68,12),conc);shaft.position.y=34;tower.add(shaft);
      const cab=new THREE.Mesh(new THREE.BoxGeometry(34,12,34),new THREE.MeshStandardMaterial({color:0x22303e,roughness:.2,metalness:.4,transparent:false}));
      cab.position.y=74;tower.add(cab);
      const radar=new THREE.Group();radar.position.y=84;
      const bar=new THREE.Mesh(new THREE.BoxGeometry(36,2.8,4.6),mat(0xc8ccd2,0.4,0.5));radar.add(bar);
      const mast=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.55,10,6),steel);radar.add(mast);mast.position.y=5;
      tower.add(radar);this.radars.push(radar);
      tower.position.set(380,ty,140);tower.traverse(o=>o.castShadow=true);this.group.add(tower);
      this.colliders.push({x:380,z:140,r:17,bottom:ty-2,top:ty+72,kind:'tower'});
      this.buildings.push({x:380,z:140,hw:17,hd:17,bottom:ty+66,top:ty+80});
      this.platforms.push({x:380,z:140,hw:17,hd:17,top:ty+80,kind:'tower'});
    }
    if(b==='coast'){
      const hullMat=mat(0x6e2a22,0.6,0.4);
      for(const [x,z,ry] of [[-1280,-420,0.12],[-1420,560,-0.08],[-960,-110,0.22],[-1550,1200,0.05]]){
        const ship=new THREE.Group();
        const hull=new THREE.Mesh(new THREE.BoxGeometry(38,16,300),hullMat);hull.position.y=8;ship.add(hull);
        const bow=new THREE.Mesh(new THREE.CylinderGeometry(19,19,16,3),hullMat);bow.rotation.y=Math.PI;bow.position.set(0,8,160);ship.add(bow);
        const castle=new THREE.Mesh(new THREE.BoxGeometry(30,26,34),mat(0xe4e0d4,0.7));castle.position.set(0,26,-116);ship.add(castle);
        for(let i=0;i<5;i++){const box=new THREE.Mesh(new THREE.BoxGeometry(26,10,42),mat([0xb0483a,0x3a6ea8,0x3a8a5a,0xc8a03c,0x7c58a0][i],0.7));box.position.set(0,21,-45+i*46);ship.add(box);}
        ship.position.set(x,0.6,z);ship.rotation.y=ry;ship.traverse(o=>{o.castShadow=true;});this.group.add(ship);
        const sw=Math.abs(Math.cos(ry))*19+Math.abs(Math.sin(ry))*150;
        const sd=Math.abs(Math.sin(ry))*19+Math.abs(Math.cos(ry))*150;
        this.buildings.push({x,z,hw:sw,hd:sd,bottom:-4,top:26.5});
        this.platforms.push({x,z,hw:sw,hd:sd,top:26.5,kind:'ship'});
      }
      const contIM=new THREE.InstancedMesh(new THREE.BoxGeometry(22,9.5,9.5),new THREE.MeshStandardMaterial({roughness:.7,metalness:.3,transparent:false}),130);
      const cc=new THREE.Color();let ci=0;
      for(let i=0;i<130;i++){
        const x=rand(rng,-320,1250),z=rand(rng,-1350,1350);
        const y=terrainHeight(map,x,z);
        if(y<2.0)continue;
        const r90=rng()<0.5;
        setInst(contIM,ci,x,y+4.75,z,r90?Math.PI/2:0,1,1,1);
        cc.setHex(PROP_PAL[Math.floor(rng()*PROP_PAL.length)]);contIM.setColorAt(ci,cc);
        this.buildings.push({x,z,hw:r90?4.8:11,hd:r90?11:4.8,bottom:y-1,top:y+9.5});
        this.platforms.push({x,z,hw:r90?4.8:11,hd:r90?11:4.8,top:y+9.5,kind:'roof'});
        ci++;
      }
      contIM.count=ci;contIM.instanceMatrix.needsUpdate=true;contIM.castShadow=true;this.group.add(contIM);
      for(const [x,z] of [[-320,-620],[-320,620],[-320,0]]){
        const y=Math.max(2.0,terrainHeight(map,x,z));const crane=new THREE.Group();
        for(let i=0;i<2;i++){const leg=new THREE.Mesh(new THREE.BoxGeometry(5.5,120,5.5),mat(0xc87a2a,0.55,0.5));leg.position.set(i?24:-24,60,0);leg.rotation.z=i?-0.08:0.08;crane.add(leg);}
        const jib=new THREE.Mesh(new THREE.BoxGeometry(170,5.5,5.5),mat(0xc87a2a,0.55,0.5));jib.position.set(36,116,0);jib.rotation.z=0.16;crane.add(jib);
        crane.position.set(x,y,z);crane.traverse(o=>o.castShadow=true);this.group.add(crane);
        this.colliders.push({x:x-22,z,r:4.5,bottom:y-2,top:y+118,kind:'tower'});
        this.colliders.push({x:x+22,z,r:4.5,bottom:y-2,top:y+118,kind:'tower'});
      }
      const lhTex=canvasTexture((x,w,h)=>{for(let i=0;i<6;i++){x.fillStyle=i%2?'#e8e4dc':'#c43a2a';x.fillRect(0,i*h/6,w,h/6);}},64,256);
      const lhx=-360,lhz=-90,lhy=Math.max(2.2,terrainHeight(map,lhx,lhz));
      const lh=new THREE.Mesh(new THREE.CylinderGeometry(8,12,68,14),new THREE.MeshStandardMaterial({map:lhTex,roughness:.8,transparent:false}));
      lh.castShadow=true;lh.position.set(lhx,lhy+34,lhz);this.group.add(lh);
      const lamp=new THREE.Mesh(new THREE.SphereGeometry(4,10,8),new THREE.MeshStandardMaterial({color:0x332200,emissive:0xffdd88,emissiveIntensity:2.4,transparent:false}));
      lamp.position.set(lhx,lhy+71,lhz);this.group.add(lamp);
      this.beacons.push({mat:lamp.material,mesh:lamp});
      this.colliders.push({x:lhx,z:lhz,r:11.5,bottom:lhy-2,top:lhy+68,kind:'tower'});
      this.platforms.push({x:lhx,z:lhz,hw:10,hd:10,top:lhy+69,kind:'lighthouse'});
    }
    if(b==='steppe'||b==='quarry'){
      for(const [x,z] of [[-460,340],[620,-520],[-1600,1200],[1800,-1400]]){
        const y=terrainHeight(map,x,z);const wt=new THREE.Group();
        for(let i=0;i<4;i++){const a=i/4*Math.PI*2+0.78;const leg=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.75,40,6),steel);leg.position.set(Math.cos(a)*8,20,Math.sin(a)*8);leg.rotation.z=Math.cos(a)*0.16;leg.rotation.x=-Math.sin(a)*0.16;wt.add(leg);}
        const tank=new THREE.Mesh(new THREE.CylinderGeometry(13,13,13,14),rust);tank.position.y=46;wt.add(tank);
        const cone=new THREE.Mesh(new THREE.ConeGeometry(14,7.5,14),steel);cone.position.y=56;wt.add(cone);
        wt.position.set(x,y,z);wt.traverse(o=>o.castShadow=true);this.group.add(wt);
        this.colliders.push({x,z,r:13.2,bottom:y-2,top:y+56,kind:'tower'});
        this.platforms.push({x,z,hw:12,hd:12,top:y+52.5,kind:'watertower'});
      }
      if(b==='quarry'){
        for(const [qx,qz] of [[-480,-300],[280,220],[-920,420],[760,-640]]){
          const qy=terrainHeight(map,qx,qz);
          const heap=new THREE.Mesh(new THREE.ConeGeometry(78,34,11),mat(0x9a805d,0.98));
          heap.position.set(qx,qy+14,qz);heap.receiveShadow=heap.castShadow=true;this.group.add(heap);
          this.colliders.push({x:qx,z:qz,r:62,bottom:qy-2,top:qy+28,kind:'rock'});
        }
        // Шахтный копёр и бункер загрузки (для Соледара / Коксохима)
        const hx=-460,hz=-280,hy=terrainHeight(map,hx,hz);
        const headframe=new THREE.Group();
        for(const s of[-1,1]){
          const leg=new THREE.Mesh(new THREE.BoxGeometry(4,56,4),steel);leg.position.set(s*14,28,0);leg.rotation.z=s*0.18;headframe.add(leg);
        }
        const wheel=new THREE.Mesh(new THREE.TorusGeometry(9,1.4,8,18),rust);wheel.position.set(0,52,0);headframe.add(wheel);
        const shed=new THREE.Mesh(new THREE.BoxGeometry(36,16,28),conc);shed.position.set(0,8,20);headframe.add(shed);
        headframe.position.set(hx,hy,hz);headframe.traverse(o=>{o.castShadow=true;o.receiveShadow=true;});this.group.add(headframe);
        this.buildings.push({x:hx,z:hz+20,hw:18,hd:14,bottom:hy-2,top:hy+16});
        this.platforms.push({x:hx,z:hz+20,hw:18,hd:14,top:hy+16,kind:'roof'});
        this.colliders.push({x:hx,z:hz,r:16,bottom:hy-2,top:hy+54,kind:'tower'});
        const ex=-640,ez=-340,ey=terrainHeight(map,ex,ez);
        const excavator=new THREE.Group();
        const base=new THREE.Mesh(new THREE.BoxGeometry(28,12,18),mat(0xd8a02a,0.6,0.4));base.position.y=8;excavator.add(base);
        const arm=new THREE.Mesh(new THREE.BoxGeometry(44,4.2,4.2),mat(0xc88a22,0.6,0.4));arm.position.set(22,20,0);arm.rotation.z=-0.45;excavator.add(arm);
        const bucket=new THREE.Mesh(new THREE.BoxGeometry(11,9,12),steel);bucket.position.set(42,8,0);excavator.add(bucket);
        excavator.position.set(ex,ey,ez);excavator.traverse(o=>o.castShadow=true);this.group.add(excavator);
        this.buildings.push({x:ex,z:ez,hw:15,hd:10,bottom:ey-2,top:ey+14});
        this.platforms.push({x:ex,z:ez,hw:15,hd:10,top:ey+14,kind:'roof'});
      }
    }

    // Тактическая стартовая вертолётная площадка 'H' в точке старта
    const spX=map.spawn.x,spZ=map.spawn.z,spY=terrainHeight(map,spX,spZ);
    if(this.waterY===null||spY>this.waterY+0.5){
      const padTex=canvasTexture((x,w,h)=>{
        x.fillStyle='#2a3038';x.fillRect(0,0,w,h);
        x.strokeStyle='#ffb35c';x.lineWidth=10;x.beginPath();x.arc(w/2,h/2,w*0.42,0,Math.PI*2);x.stroke();
        x.fillStyle='#e8edf2';x.fillRect(w*0.33,h*0.24,w*0.09,h*0.52);x.fillRect(w*0.58,h*0.24,w*0.09,h*0.52);x.fillRect(w*0.42,h*0.45,w*0.16,h*0.1);
      },256,256);
      const pad=new THREE.Mesh(new THREE.CylinderGeometry(16,17,0.4,24),new THREE.MeshStandardMaterial({map:padTex,roughness:0.88}));
      pad.position.set(spX,spY+0.2,spZ);pad.receiveShadow=true;this.group.add(pad);
      this.platforms.push({x:spX,z:spZ,hw:16,hd:16,top:spY+0.4,kind:'helipad'});
    }
  }

  buildPrecipitation(){
    const kind=this.map?.moodPrecip||null;
    if(!kind){this.precip=null;return;}
    const N=1600;
    const pos=new Float32Array(N*3);
    for(let i=0;i<N;i++){pos[i*3]=(Math.random()-0.5)*340;pos[i*3+1]=Math.random()*120;pos[i*3+2]=(Math.random()-0.5)*340;}
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
    const mat=new THREE.PointsMaterial({color:kind==='snow'?0xffffff:0x9fc4e8,size:kind==='snow'?1.6:1.1,transparent:true,opacity:kind==='snow'?0.85:0.55,sizeAttenuation:true,depthWrite:false});
    const pts=new THREE.Points(geo,mat);
    pts.frustumCulled=false;
    this.group.add(pts);
    this.precip={pts,kind,N};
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
    const n=this.map.mood==='night'?16:28;
    this.cloudSprites=[];
    for(let i=0;i<n;i++){
      const m=new THREE.SpriteMaterial({map:tex,transparent:true,opacity:rand(rng,0.18,0.38),depthWrite:false,color:this.map.mood==='night'?0x8ea4c4:0xffffff});
      const s=new THREE.Sprite(m);
      const sc=rand(rng,750,1650);
      s.scale.set(sc,sc*0.30,1);
      s.position.set(rand(rng,-8200,8200),rand(rng,760,1650),rand(rng,-8200,8200));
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
    baseCol.lerp(new THREE.Color(this.mood.fogColor),0.34);
    const hillMat=mat(baseCol,0.98);
    const peakIM=new THREE.InstancedMesh(peakGeo,hillMat,48);
    for(let i=0;i<48;i++){
      const a=i/48*Math.PI*2+rng()*0.10;
      const r=rand(rng,9400,12200);
      const hgt=rand(rng,750,1550);
      setInst(peakIM,i,Math.cos(a)*r,hgt*0.3-80,Math.sin(a)*r,rng()*6,rand(rng,1800,2900),hgt,rand(rng,1600,2700));
    }
    peakIM.instanceMatrix.needsUpdate=true;ring.add(peakIM);
    this.group.add(ring);
  }

  update(dt,t,borderWarn=0,focusPos=null){
    for(const f of this.flames){
      const s=1+Math.sin(t*13+f.phase)*0.22+Math.sin(t*29+f.phase*2)*0.1;
      f.mesh.scale.set(1,s,1);f.mat.emissiveIntensity=2.6+Math.sin(t*17+f.phase)*0.8;
    }
    for(const r of this.radars) r.rotation.y+=dt*0.9;
    const blink=(Math.sin(t*2.4)>0)?1:0.15;
    for(const b of this.beacons){if(b.mat)b.mat.emissiveIntensity=blink*2;}
    if(this.waterMats)for(const wm of this.waterMats)wm.uniforms.time.value=t;
    if(this.cloudSprites)for(const s of this.cloudSprites){s.position.x+=dt*2.4;if(s.position.x>8400)s.position.x=-8400;}
    if(this.precip&&focusPos){
      const pr=this.precip,arr=pr.pts.geometry.attributes.position.array;
      const fall=pr.kind==='snow'?11:95, drift=pr.kind==='snow'?2.2:6;
      for(let i=0;i<pr.N;i++){
        arr[i*3+1]-=fall*dt; arr[i*3]+=drift*dt+Math.sin(t*2+i)*dt*(pr.kind==='snow'?1.4:0.3);
        if(arr[i*3+1]<0)arr[i*3+1]+=120;
        if(arr[i*3]>170)arr[i*3]-=340; else if(arr[i*3]<-170)arr[i*3]+=340;
      }
      pr.pts.geometry.attributes.position.needsUpdate=true;
      pr.pts.position.set(focusPos.x,Math.max(0,focusPos.y-55),focusPos.z);
    }
    if(this.ambientBirds){
      for(let i=0;i<48;i++){
        const a=t*0.03+i*0.65, r=1100+((i*281)%5200);
        const cx=Math.cos(a)*r+Math.sin(t*0.3+i)*80, cz=Math.sin(a)*r, cy=240+((i*67)%280)+Math.sin(t*0.9+i)*12;
        _ue.set(0,-a+Math.PI/2,Math.sin(t*6+i*2)*0.5);_uq.setFromEuler(_ue);
        _uv.set(cx,cy,cz);_um.compose(_uv,_uq,_usc);this.ambientBirds.setMatrixAt(i,_um);
      }
      this.ambientBirds.instanceMatrix.needsUpdate=true;
    }
    if(this.boundaryMat){
      const w=THREE.MathUtils.clamp(borderWarn,0,1);
      if(w>0.02){
        this.boundaryMat.color.lerpColors(this._borderCyan,this._borderRed,Math.min(1,0.35+w*0.65));
        this.boundaryMat.opacity=0.06+w*0.34+0.06*Math.sin(t*7.5);
        if(this.boundaryRingMat){this.boundaryRingMat.color.copy(this.boundaryMat.color);this.boundaryRingMat.opacity=0.45+0.45*w;}
        if(this.boundaryFloorMat){this.boundaryFloorMat.color.copy(this.boundaryMat.color);this.boundaryFloorMat.opacity=0.42+0.45*w;}
      }else{
        this.boundaryMat.color.copy(this._borderCyan);
        this.boundaryMat.opacity=0.03+0.01*Math.sin(t*1.4);
        if(this.boundaryRingMat){this.boundaryRingMat.color.copy(this._borderCyan);this.boundaryRingMat.opacity=0.22;}
        if(this.boundaryFloorMat){this.boundaryFloorMat.color.copy(this._borderCyan);this.boundaryFloorMat.opacity=0.18;}
      }
    }
  }

  dispose(scene){
    this.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const ms=Array.isArray(o.material)?o.material:[o.material];ms.forEach(m=>{if(m.map)m.map.dispose();m.dispose();});}});
    scene.remove(this.group);
    if(this.group.userData.flock){scene.remove(this.group.userData.flock);}
  }
}
export function mapGroundY(map,x,z){return terrainHeight(map,x,z);}
