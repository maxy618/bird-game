import * as THREE from 'three';
import { featherMaterial,solidMaterial,featherGeometry,patchTexture,shemagTexture,factionMarkMesh } from './FeatherMaterial.js';
import { FACTIONS, BIRDS } from './BirdSpecs.js';

function mesh(geo,mat,x=0,y=0,z=0,shadow=true){
  const m=new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);
  if(shadow){m.castShadow=true;}
  m.receiveShadow=true;
  return m;
}

// Скульптурный фюзеляж птицы (головой в -Z, хвостом в +Z): выраженная грудь-киль, узкая талия к хвосту.
function latheBody(len,r,bulk){
  const pts=[];
  const prof=[
    [0.001,-0.52],[0.24,-0.46],[0.52,-0.34],[0.84,-0.16],[1.0,0.04],
    [0.95,0.22],[0.72,0.38],[0.42,0.48],[0.16,0.54],[0.001,0.56]
  ];
  for(const [pr,py] of prof)pts.push(new THREE.Vector2(Math.max(0.001,pr*r*bulk),py*len));
  const g=new THREE.LatheGeometry(pts,22);
  g.rotateX(-Math.PI/2); // вершина Lathe (+Y) → -Z (вперёд к шее)
  g.scale(0.95,0.94,1);
  // смещаем киль груди чуть вниз спереди для хищного профиля
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),y=p.getY(i);
    if(z<0&&y<0)p.setY(i,y*(1+(-z/len)*0.22));
  }
  g.computeVertexNormals();
  return g;
}

// Замкнутый 3D-профиль крыла (аэродинамический профиль с округлой передней кромкой и сужением к концу).
function wingFoil(spanLen,chord,thick,mat,side){
  const g=new THREE.BoxGeometry(spanLen,thick,chord,6,1,3);
  g.translate(side*spanLen/2,0,0);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),t=Math.abs(x)/Math.max(spanLen,0.001);
    const z=p.getZ(i),y=p.getY(i);
    const zn=z/(chord*0.5); // -1 передняя кромка, +1 задняя кромка
    const taper=1-t*0.42;
    const edgeThick=zn<0?(1-0.25*Math.abs(zn)):Math.max(0.18,1-zn*0.82);
    const sweep=t*chord*0.24; // лёгкая стреловидность назад (+Z)
    p.setZ(i,z*taper+sweep);
    p.setY(i,y*edgeThick*(1-t*0.45)+Math.sin(t*Math.PI)*thick*0.35+(zn<0.1&&zn>-0.6?thick*0.18:0));
  }
  g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;
  return m;
}

// Плавная коническая шея по кривой Безье/CatmullRom от (0,0,0) строго до headPos!
function buildCurvedNeck(neckRise,neckAdv,baseR,topR,swan,mat){
  const p0=new THREE.Vector3(0,-baseR*0.18,baseR*0.25);
  const p1=swan
    ?new THREE.Vector3(0,neckRise*0.38,neckAdv*0.18)
    :new THREE.Vector3(0,neckRise*0.42,-neckAdv*0.45);
  const p2=swan
    ?new THREE.Vector3(0,neckRise*0.82,-neckAdv*0.58)
    :new THREE.Vector3(0,neckRise*0.82,-neckAdv*0.78);
  const p3=new THREE.Vector3(0,neckRise,-neckAdv);
  const curve=new THREE.CatmullRomCurve3([p0,p1,p2,p3]);
  const tubSeg=12,radSeg=10;
  const g=new THREE.TubeGeometry(curve,tubSeg,1,radSeg,false);
  const pos=g.attributes.position;
  for(let i=0;i<=tubSeg;i++){
    const u=i/tubSeg;
    const center=curve.getPointAt(u);
    const rad=baseR*(1-u)+topR*u;
    for(let j=0;j<=radSeg;j++){
      const idx=i*(radSeg+1)+j;
      const vx=pos.getX(idx)-center.x,vy=pos.getY(idx)-center.y,vz=pos.getZ(idx)-center.z;
      pos.setXYZ(idx,center.x+vx*rad,center.y+vy*rad,center.z+vz*rad);
    }
  }
  g.computeVertexNormals();
  return mesh(g,mat,0,0,0,true);
}

// Хвост строго НАЗАД (+Z): -Math.PI/2 переводит локальную ось +X пера в +Z.
function buildTail(spec,mats){
  const g=new THREE.Group();
  const baseCovert=mesh(new THREE.ConeGeometry(spec.len*0.11,spec.len*0.22,8),mats.body,0,0,spec.len*0.06,false);
  baseCovert.rotation.x=-Math.PI/2;baseCovert.scale.set(1.2,1,0.55);g.add(baseCovert);

  const L=spec.len*0.46*(spec.anat.longTail?1.4:1)*(spec.anat.tail==='long'?1.35:spec.anat.tail==='fork'?1.15:1);
  const n=Math.max(5,spec.anat.tailN||7);
  for(let i=0;i<n;i++){
    const t=n===1?0:(i/(n-1)-0.5);
    let len=L,ang=t*(spec.anat.tail==='fan'?0.72:0.42);
    if(spec.anat.tail==='step')len=L*(1-Math.abs(t)*0.45);
    if(spec.anat.tail==='wedge')len=L*(1.12-Math.abs(t)*0.55);
    if(spec.anat.tail==='long')len=L*(1+(i===0||i===n-1?0.35:0.08));
    if(spec.anat.tail==='fork')len=L*(0.75+Math.abs(t)*0.65);
    const f=new THREE.Mesh(featherGeometry(len,spec.len*0.095),mats.tail);
    f.rotation.y=-Math.PI/2+ang; // +X -> +Z (НАЗАД!)
    f.rotation.z=-0.04;
    f.position.y=Math.abs(t)*-0.015;
    f.castShadow=false;
    g.add(f);
  }
  if(spec.anat.tail==='fork'){
    for(const s of[-1,1]){
      const f=new THREE.Mesh(featherGeometry(L*(spec.anat.forkLen||1.15),spec.len*0.075),mats.tail);
      f.rotation.y=-Math.PI/2+s*0.34;
      f.castShadow=false;
      g.add(f);
    }
  }
  return g;
}

function buildLeg(side,spec,mats){
  const hip=new THREE.Group();
  const L=spec.len;
  const thighLen=spec.anat.leg*0.45,shinLen=spec.anat.leg*0.55;
  const thigh=mesh(new THREE.CylinderGeometry(L*0.056,L*0.038,thighLen,8),mats.belly);
  thigh.position.y=-thighLen/2;hip.add(thigh);
  // Пышная муфта оперения бедра и суставной щиток колена
  const cuff=mesh(new THREE.SphereGeometry(L*0.054,8,6),mats.body,0,-thighLen*0.38,0,false);
  cuff.scale.set(1.05,1.25,1.05);hip.add(cuff);
  const knee=new THREE.Group();knee.position.y=-thighLen;hip.add(knee);
  const kneeGuard=mesh(new THREE.BoxGeometry(L*0.048,L*0.052,L*0.052),mats.dark,0,0,-L*0.012,false);
  knee.add(kneeGuard);
  const shinMat=spec.anat.featherLegs?mats.belly:mats.leg;
  const shin=mesh(new THREE.CylinderGeometry(L*0.030,L*0.022,shinLen,8),shinMat);
  shin.position.y=-shinLen/2;knee.add(shin);
  // Наголенный тактический щиток спереди и кольцо цевки
  const greave=mesh(new THREE.BoxGeometry(L*0.036,shinLen*0.56,L*0.024),mats.dark,0,-shinLen*0.44,-L*0.020,false);
  knee.add(greave);
  const tarsusRing=mesh(new THREE.CylinderGeometry(L*0.028,L*0.028,L*0.022,8),mats.dark,0,-shinLen*0.86,0,false);
  knee.add(tarsusRing);
  const foot=new THREE.Group();foot.position.y=-shinLen;knee.add(foot);
  const toeLen=L*0.18;
  const toeGeo=new THREE.CylinderGeometry(L*0.015,L*0.010,toeLen,6);
  for(let i=-1;i<=1;i++){
    const ang=i*0.44;
    const toe=mesh(toeGeo,mats.leg,Math.sin(ang)*toeLen*0.46,0,-Math.cos(ang)*toeLen*0.44,false);
    toe.rotation.x=Math.PI/2;toe.rotation.z=-ang;foot.add(toe);
    const claw=mesh(new THREE.ConeGeometry(L*0.014,L*0.085,5),mats.dark,Math.sin(ang)*toeLen*0.92,-L*0.014,-Math.cos(ang)*toeLen*0.90,false);
    claw.rotation.x=-Math.PI/2+0.52;claw.rotation.z=-ang*0.3;foot.add(claw);
  }
  const back=mesh(toeGeo,mats.leg,0,0,toeLen*0.36,false);back.rotation.x=Math.PI/2;foot.add(back);
  const backClaw=mesh(new THREE.ConeGeometry(L*0.013,L*0.075,5),mats.dark,0,-L*0.012,toeLen*0.76,false);
  backClaw.rotation.x=Math.PI/2-0.55;foot.add(backClaw);
  return {hip,knee,foot};
}

function buildBeak(spec,mats,headR){
  const g=new THREE.Group();
  const dark=mats.beak;
  const isRaptor=spec.anat.beak==='hook';
  const beakLen=(spec.anat.beak==='pouch'?spec.len*0.56:spec.anat.beak==='spear'?spec.len*0.48:spec.anat.beak==='short'?spec.len*0.18:spec.len*0.28)*(spec.anat.beakScale||1);
  // восковица у основания клюва
  const cereColor=isRaptor?(spec.anat.owl?0x262426:0xd8b040):spec.anat.beak==='parrot'?0x2a2a30:spec.anat.beak==='crow'?0x16181e:0x4a4a4e;
  const cere=mesh(new THREE.SphereGeometry(headR*0.36,10,8),solidMaterial(cereColor,{rough:.5}),0,headR*0.04,-headR*0.04,false);
  cere.scale.set(0.85,0.75,0.9);g.add(cere);

  if(spec.anat.owl){
    // Короткий загнутый совьий клюв, утопленный в лицевой диск
    const ob=mesh(new THREE.ConeGeometry(headR*0.24,headR*0.52,7),mats.dark,0,-headR*0.1,-headR*0.24,false);
    ob.rotation.x=-Math.PI/2+0.68;ob.scale.set(0.68,1,0.85);g.add(ob);
  }else if(spec.anat.beak==='parrot'){
    // Массивный загнутый клюв какаду / попугая
    const upper=mesh(new THREE.SphereGeometry(headR*0.38,10,9),mats.dark,0,headR*0.02,-headR*0.24,false);
    upper.scale.set(0.65,0.95,1.25);g.add(upper);
    const tip=mesh(new THREE.ConeGeometry(headR*0.18,headR*0.42,7),mats.dark,0,-headR*0.22,-headR*0.52,false);
    tip.rotation.x=Math.PI-0.25;tip.scale.x=0.65;g.add(tip);
  }else if(spec.anat.beak==='swan'){
    // Оранжевый лебединый клюв + чёрная шишка у лба (Cygnus olor)
    const bill=mesh(new THREE.BoxGeometry(headR*0.42,headR*0.22,beakLen*1.25),solidMaterial(0xe86c22,{rough:.42}),0,-headR*0.02,-beakLen*0.58,false);
    g.add(bill);
    const tip=mesh(new THREE.SphereGeometry(headR*0.16,8,6),mats.dark,0,-headR*0.04,-beakLen*1.2,false);g.add(tip);
    const knob=mesh(new THREE.SphereGeometry(headR*0.26,9,7),mats.dark,0,headR*0.16,-headR*0.1,false);
    knob.scale.set(0.85,0.95,0.9);g.add(knob);
  }else if(spec.anat.beak==='crow'){
    // Мощный толстый клюв ворона со щетинками у основания
    const upper=mesh(new THREE.ConeGeometry(headR*0.36,beakLen*1.28,8),mats.dark,0,0,-beakLen*0.62,false);
    upper.rotation.x=-Math.PI/2+0.05;upper.scale.set(0.76,1,1.08);g.add(upper);
    const bristle=mesh(new THREE.BoxGeometry(headR*0.48,headR*0.18,headR*0.44),mats.dark,0,headR*0.1,-headR*0.18,false);g.add(bristle);
  }else if(isRaptor){
    // Изогнутый хищный верхний клюв + нижняя челюсть
    const curve=new THREE.CatmullRomCurve3([
      new THREE.Vector3(0,headR*0.06,0),
      new THREE.Vector3(0,headR*0.03,-beakLen*0.58),
      new THREE.Vector3(0,-beakLen*0.24,-beakLen*0.95)
    ]);
    const tub=new THREE.TubeGeometry(curve,8,1,7,false);
    const pos=tub.attributes.position;
    for(let i=0;i<=8;i++){
      const u=i/8,c=curve.getPointAt(u),rad=headR*0.30*(1-u*0.86);
      for(let j=0;j<=7;j++){
        const idx=i*8+j;
        pos.setXYZ(idx,c.x+(pos.getX(idx)-c.x)*rad*0.75,c.y+(pos.getY(idx)-c.y)*rad*1.15,c.z+(pos.getZ(idx)-c.z)*rad);
      }
    }
    tub.computeVertexNormals();
    g.add(mesh(tub,dark,0,0,0,false));
    const lower=mesh(new THREE.ConeGeometry(headR*0.22,beakLen*0.62,7),dark,0,-headR*0.09,-beakLen*0.3,false);
    lower.rotation.x=-Math.PI/2+0.12;lower.scale.x=0.72;g.add(lower);
  }else if(spec.anat.pouch){
    const upper=mesh(new THREE.BoxGeometry(headR*0.44,headR*0.16,beakLen*1.18),dark,0,headR*0.05,-beakLen*0.58,false);
    g.add(upper);
    const hook=mesh(new THREE.ConeGeometry(headR*0.13,headR*0.32,6),solidMaterial(0xc83a28,{rough:.4}),0,-headR*0.07,-beakLen*1.16,false);
    hook.rotation.x=-Math.PI/2-0.72;g.add(hook);
    const pouch=mesh(new THREE.SphereGeometry(beakLen*0.46,14,10),mats.pouch,0,-headR*0.38,-beakLen*0.52,false);
    pouch.scale.set(0.36,0.48,1.25);g.add(pouch);g.userData.pouch=pouch;
  }else{
    const upper=mesh(new THREE.ConeGeometry(headR*0.26,beakLen,9),dark,0,0,-beakLen*0.5,false);
    upper.rotation.x=-Math.PI/2;upper.scale.x=0.68;g.add(upper);
    if(spec.anat.cereWattle){
      const cw=mesh(new THREE.SphereGeometry(headR*0.22,8,6),solidMaterial(0xf2efe8,{rough:.6}),0,headR*0.12,-headR*0.14,false);
      cw.scale.set(1.15,0.8,0.85);g.add(cw);
    }
  }
  if(spec.anat.beard){
    const beard=mesh(new THREE.ConeGeometry(headR*0.16,headR*0.7,6),mats.dark,0,-headR*0.28,-headR*0.12,false);
    beard.rotation.x=Math.PI-0.2;g.add(beard);
  }
  return g;
}

function buildEquipment(factionId,mats,spec,hullR){
  const fac=FACTIONS[factionId]||FACTIONS.wagner;
  const g=new THREE.Group();
  const dark=solidMaterial(0x22252b,{rough:.82,metal:.2});
  const pouchMat=solidMaterial(fac.sheet,{rough:.9});
  const steelM=solidMaterial(0x5a6270,{rough:.3,metal:.84});
  const brassM=solidMaterial(0xc89a32,{rough:.32,metal:.8});
  const L=spec.len;
  const r=hullR;
  // Контурный разгрузочный жилет + плечевые лямки + нагрудная плита (спереди -Z, снизу -Y, по бокам)
  const vest=mesh(new THREE.CylinderGeometry(r*1.04,r*0.98,L*0.26,16),dark,0,-r*0.04,-L*0.13);
  vest.rotation.x=Math.PI/2;vest.scale.set(1.01,1,0.92);g.add(vest);
  for(const s of[-1,1]){
    const sling=mesh(new THREE.BoxGeometry(r*0.18,r*0.10,L*0.42),pouchMat,s*r*0.46,r*0.72,-L*0.06,false);
    sling.rotation.z=s*-0.28;sling.rotation.x=0.18;g.add(sling);
  }
  const chestArmor=mesh(new THREE.BoxGeometry(r*0.86,r*0.48,L*0.12),dark,0,-r*0.18,-L*0.28,false);
  chestArmor.rotation.x=-0.22;g.add(chestArmor);
  const chestPlate=mesh(new THREE.BoxGeometry(r*0.64,r*0.32,L*0.04),steelM,0,-r*0.18,-L*0.34,false);
  chestPlate.rotation.x=-0.22;g.add(chestPlate);
  // Передний грудной шеврон + тактический маяк/лазер спереди (-Z)
  const frontPatch=new THREE.Mesh(new THREE.PlaneGeometry(r*0.44,r*0.44),
    new THREE.MeshStandardMaterial({map:patchTexture(factionId,fac.color),roughness:.85,transparent:false}));
  frontPatch.position.set(0,-r*0.18,-L*0.365);frontPatch.rotation.y=Math.PI;g.add(frontPatch);
  const noseLamp=mesh(new THREE.SphereGeometry(r*0.09,8,6),solidMaterial(0x111111,{emissive:fac.accent,emissiveI:1.7}),0,-r*0.56,-L*0.29,false);
  g.add(noseLamp);
  for(let i=-1;i<=1;i++){
    const pouch=mesh(new THREE.BoxGeometry(r*0.32,r*0.36,r*0.20),pouchMat,i*r*0.38,-r*0.58,-L*0.20,false);
    g.add(pouch);
  }
  // Нижняя брюшная бронеплита + пряжка подвеса (вид снизу)
  const bellyPlate=mesh(new THREE.BoxGeometry(r*0.74,r*0.09,L*0.34),dark,0,-r*0.95,-L*0.02,false);g.add(bellyPlate);
  const bellyBuckle=mesh(new THREE.BoxGeometry(r*0.36,r*0.11,L*0.10),brassM,0,-r*0.98,-L*0.06,false);g.add(bellyBuckle);
  const ventFin=mesh(new THREE.BoxGeometry(r*0.08,r*0.14,L*0.22),steelM,0,-r*0.92,L*0.24,false);g.add(ventFin);
  // Компактная рация на спине за шарниром + задний габарит + шевроны на ОБОИХ плечах
  const pack=mesh(new THREE.BoxGeometry(r*0.66,r*0.38,L*0.18),dark,0,r*0.90,L*0.22);
  g.add(pack);
  const tailBeacon=mesh(new THREE.SphereGeometry(r*0.08,7,6),solidMaterial(0x111111,{emissive:0xff3322,emissiveI:2.0}),0,r*1.04,L*0.31,false);
  g.add(tailBeacon);
  for(const s of[-1,1]){
    const patch=new THREE.Mesh(new THREE.PlaneGeometry(r*0.54,r*0.54),
      new THREE.MeshStandardMaterial({map:patchTexture(factionId,fac.color),roughness:.85,transparent:false}));
    patch.position.set(s*r*1.00,r*0.22,-L*0.12);patch.rotation.y=s*Math.PI/2;g.add(patch);
    // Крупные опознавательные знаки на обоих боках фюзеляжа (256px текстура)
    const mark=factionMarkMesh(factionId,fac.color,r*0.92);
    mark.position.set(s*r*1.02,r*0.16,L*0.12);
    mark.rotation.y=s*Math.PI/2;g.add(mark);
  }
  // --- Бортовой номер 01..30 для ВСЕХ 30 реальных птиц + классовая полоса ---
  const bIdx=Math.max(0,BIRDS.findIndex(b=>b.id===spec.id));
  const birdNo=String(bIdx+1).padStart(2,'0');
  const noTex=(()=>{const c=document.createElement('canvas');c.width=256;c.height=96;const x=c.getContext('2d');x.clearRect(0,0,256,96);x.fillStyle=fac.color;x.font='800 64px monospace';x.textAlign='center';x.fillText(birdNo,128,68);x.fillRect(38,78,180,6);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;})();
  for(const s of[-1,1]){
    const no=new THREE.Mesh(new THREE.PlaneGeometry(r*0.72,r*0.27),new THREE.MeshStandardMaterial({map:noTex,transparent:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-3,depthWrite:false}));
    no.position.set(s*r*1.03,-r*0.26,-L*0.02);no.rotation.y=s*Math.PI/2;no.renderOrder=6;g.add(no);
  }
  // Классовая полоса на хвостовом оперении/корпусе (охватывает и верх, и бока)
  const CLS_STRIPE={assault:0xff5a3c,interceptor:0x5aa8ff,bomber:0xc9a35c,sniper:0x66ffcc,ew:0x9a6aff,scout:0xffd24d,dive:0xff7ad9,glider:0x7ad0ff,night:0x8a7aff,ground:0xffaa44};
  const stripeMat=solidMaterial(CLS_STRIPE[spec.cls]||fac.accent,{rough:.6,metal:.25,emissive:CLS_STRIPE[spec.cls]||fac.accent,emissiveI:0.35});
  const stripe=mesh(new THREE.BoxGeometry(r*1.86,r*0.12,L*0.07),stripeMat,0,r*0.42,L*0.32,false);g.add(stripe);
  const stripe2=mesh(new THREE.BoxGeometry(r*1.66,r*0.08,L*0.05),stripeMat,0,r*0.30,L*0.40,false);g.add(stripe2);
  // Видовые узлы: плотно прижаты к корпусу (r*0.97), без щелей и висения в воздухе
  const addSide=(s,builder)=>{const grp=new THREE.Group();builder(grp,s);g.add(grp);};
  if(spec.cls==='sniper'){
    addSide(1,(grp,s)=>{const rng=mesh(new THREE.CylinderGeometry(r*0.07,r*0.07,L*0.30,8),dark,s*r*0.97,r*0.05,-L*0.16,false);rng.rotation.x=Math.PI/2;grp.add(rng);const lens=mesh(new THREE.CircleGeometry(r*0.05,8),solidMaterial(0x0a2216,{emissive:0x36ff88,emissiveI:1.4}),s*r*0.97,r*0.05,-L*0.32,false);lens.rotation.y=Math.PI;grp.add(lens);});
    addSide(-1,(grp,s)=>{const sup=mesh(new THREE.CylinderGeometry(r*0.09,r*0.09,L*0.26,8),steelM,s*r*0.97,-r*0.10,-L*0.14,false);sup.rotation.x=Math.PI/2;grp.add(sup);const bip=mesh(new THREE.BoxGeometry(r*0.06,r*0.32,L*0.06),dark,s*r*0.99,-r*0.32,-L*0.28,false);bip.rotation.z=s*0.35;grp.add(bip);});
  }else if(spec.cls==='bomber'){
    for(const s of[-1,1])addSide(s,(grp)=>{const hatch=mesh(new THREE.BoxGeometry(r*0.08,r*0.40,L*0.32),steelM,s*r*0.97,-r*0.12,L*0.02,false);grp.add(hatch);const tank=mesh(new THREE.CylinderGeometry(r*0.10,r*0.10,L*0.28,8),brassM,s*r*0.98,r*0.28,L*0.14,false);tank.rotation.x=Math.PI/2;grp.add(tank);});
    const winch=mesh(new THREE.CylinderGeometry(r*0.09,r*0.09,r*0.5,8),dark,0,r*0.98,L*0.06,false);winch.rotation.z=Math.PI/2;g.add(winch);
  }else if(spec.cls==='ew'){
    for(const s of[-1,1])addSide(s,(grp)=>{for(let i=0;i<3;i++){const dip=mesh(new THREE.CylinderGeometry(0.006,0.008,L*0.22,5),steelM,s*r*0.98,r*(0.14+i*0.15),-L*0.10+i*L*0.08,false);dip.rotation.x=Math.PI/2-0.3;grp.add(dip);}const jam=mesh(new THREE.BoxGeometry(r*0.10,r*0.28,L*0.22),dark,s*r*0.97,-r*0.16,L*0.16,false);grp.add(jam);});
  }else if(spec.cls==='interceptor'){
    for(const s of[-1,1])addSide(s,(grp)=>{const noz=mesh(new THREE.CylinderGeometry(r*0.10,r*0.13,L*0.12,9),dark,s*r*0.48,-r*0.05,L*0.40,false);noz.rotation.x=Math.PI/2;grp.add(noz);});
    const radar=mesh(new THREE.SphereGeometry(r*0.15,10,8),solidMaterial(0x222a38,{rough:.25,metal:.6,emissive:0x44d8ff,emissiveI:0.7}),0,r*0.48,-L*0.40,false);g.add(radar);
  }else if(spec.cls==='scout'){
    const camBall=mesh(new THREE.SphereGeometry(r*0.19,10,8),dark,0,-r*0.86,-L*0.22,false);g.add(camBall);
    const camLens=mesh(new THREE.CircleGeometry(r*0.10,9),solidMaterial(0x0a1a2a,{emissive:0x66ccff,emissiveI:1.6}),0,-r*0.95,-L*0.30,false);camLens.rotation.x=0.7;g.add(camLens);
    const lrf=mesh(new THREE.BoxGeometry(r*0.14,r*0.10,L*0.16),steelM,r*0.66,r*0.28,-L*0.30,false);g.add(lrf);
  }else if(spec.cls==='night'){
    const nvgArm=mesh(new THREE.BoxGeometry(r*0.10,r*0.26,L*0.10),dark,0,r*1.04,-L*0.05,false);g.add(nvgArm);
    const irLamp=mesh(new THREE.SphereGeometry(r*0.11,9,7),solidMaterial(0x1a0a2a,{emissive:0xaa44ff,emissiveI:1.5}),0,r*0.44,-L*0.38,false);g.add(irLamp);
    for(const s of[-1,1])addSide(s,(grp)=>{const panel=mesh(new THREE.BoxGeometry(r*0.05,r*0.34,L*0.28),solidMaterial(0x14161c,{rough:.95}),s*r*0.98,r*0.05,L*0.05,false);grp.add(panel);});
  }else if(spec.cls==='dive'){
    for(const s of[-1,1])addSide(s,(grp)=>{const brake=mesh(new THREE.BoxGeometry(r*0.06,r*0.28,L*0.18),steelM,s*r*0.98,r*0.10,L*0.20,false);brake.rotation.z=s*0.25;grp.add(brake);});
    const weight=mesh(new THREE.SphereGeometry(r*0.15,8,6),dark,0,-r*0.84,L*0.06,false);weight.scale.set(1,1.25,1);g.add(weight);
  }else if(spec.cls==='ground'){
    for(const s of[-1,1])addSide(s,(grp)=>{const plate=mesh(new THREE.BoxGeometry(r*0.08,r*0.42,L*0.34),steelM,s*r*0.98,-r*0.05,L*0.0,false);grp.add(plate);const smoke=mesh(new THREE.CylinderGeometry(r*0.06,r*0.06,L*0.16,7),dark,s*r*0.98,r*0.34,L*0.24,false);smoke.rotation.x=Math.PI/2;grp.add(smoke);});
  }else if(spec.cls==='glider'){
    for(const s of[-1,1])addSide(s,(grp)=>{const boom=mesh(new THREE.CylinderGeometry(0.006,0.009,L*0.44,5),steelM,s*r*0.86,r*0.34,L*0.28,false);boom.rotation.x=Math.PI/2-0.15;grp.add(boom);});
    const hook=mesh(new THREE.TorusGeometry(r*0.11,r*0.03,6,12),brassM,0,-r*0.82,-L*0.05,false);g.add(hook);
  }else{
    for(const s of[-1,1])addSide(s,(grp)=>{const plate=mesh(new THREE.BoxGeometry(r*0.07,r*0.32,L*0.26),steelM,s*r*0.98,r*0.02,-L*0.05,false);grp.add(plate);const tank=mesh(new THREE.CylinderGeometry(r*0.09,r*0.09,L*0.24,8),brassM,s*r*0.96,-r*0.28,L*0.15,false);tank.rotation.x=Math.PI/2;grp.add(tank);});
  }
  const techBox=mesh(new THREE.BoxGeometry(r*0.12,r*0.22,L*0.18),dark,r*0.97,-r*0.05,L*0.28,false);g.add(techBox);
  const techLed=mesh(new THREE.BoxGeometry(r*0.05,r*0.05,0.01),solidMaterial(0x111111,{emissive:fac.accent,emissiveI:1.8}),r*1.04,-r*0.05,L*0.28,false);techLed.rotation.y=Math.PI/2;g.add(techLed);
  const led=mesh(new THREE.BoxGeometry(r*0.11,r*0.11,0.01),solidMaterial(0x111111,{emissive:0x33ff88,emissiveI:2}),r*0.2,r*1.06,L*0.28,false);
  g.add(led);
  const ant=mesh(new THREE.CylinderGeometry(0.005,0.007,L*0.28,5),dark,r*0.26,r*1.24,L*0.23,false);
  ant.rotation.z=-0.2;g.add(ant);
  if(fac.gear==='sledge'){
    const h=mesh(new THREE.CylinderGeometry(r*0.06,r*0.07,L*0.50,7),solidMaterial(0x6e4a26,{rough:.8}),-r*0.30,r*1.02,L*0.12);
    h.rotation.x=Math.PI/2-0.25;h.rotation.z=0.35;g.add(h);
    const head=mesh(new THREE.BoxGeometry(r*0.42,r*0.30,r*0.30),solidMaterial(0x464b54,{rough:.4,metal:.75}),-r*0.44,r*1.10,-L*0.08);
    head.rotation.y=0.35;g.add(head);
  }
  g.userData.led=led;
  return g;
}

function buildHeadGear(factionId,headR,spec){
  const fac=FACTIONS[factionId]||FACTIONS.ru;
  const g=new THREE.Group();
  const dark=solidMaterial(0x23262c,{rough:.82,metal:.25});
  const R=headR;
  const isOwl=!!spec.anat.owl;
  if(fac.gear==='helmet'||fac.gear==='sledge'){
    if(isOwl){
      const cap=mesh(new THREE.SphereGeometry(R*0.82,14,9,0,Math.PI*2,0,Math.PI*0.36),dark,0,R*0.42,R*0.16,false);
      cap.scale.set(0.92,0.72,0.96);g.add(cap);
      const microNvg=mesh(new THREE.BoxGeometry(R*0.34,R*0.18,R*0.22),dark,0,R*0.72,-R*0.36,false);g.add(microNvg);
      const lens=mesh(new THREE.CircleGeometry(R*0.07,8),solidMaterial(0x0a1a12,{emissive:0x2aff7a,emissiveI:1.5}),0,R*0.70,-R*0.48,false);
      lens.rotation.y=Math.PI;g.add(lens);
      const rearPack=mesh(new THREE.BoxGeometry(R*0.38,R*0.22,R*0.18),dark,0,R*0.40,R*0.74,false);g.add(rearPack);
    }else{
      const helm=mesh(new THREE.SphereGeometry(R*1.06,16,10,0,Math.PI*2,0,Math.PI*0.48),dark,0,R*0.22,R*0.04,false);
      helm.scale.set(0.98,0.82,1.16);g.add(helm);
      const rim=mesh(new THREE.TorusGeometry(R*1.02,R*0.07,6,18),dark,0,R*0.24,R*0.04,false);
      rim.rotation.x=Math.PI/2;rim.scale.set(0.98,1.16,1);g.add(rim);
      const rearPack=mesh(new THREE.BoxGeometry(R*0.48,R*0.28,R*0.22),dark,0,R*0.28,R*1.08,false);g.add(rearPack);
      const irStrobe=mesh(new THREE.BoxGeometry(R*0.18,R*0.08,R*0.08),solidMaterial(0x111111,{emissive:0x33ff88,emissiveI:1.8}),0,R*0.72,R*0.42,false);g.add(irStrobe);
      const mount=mesh(new THREE.BoxGeometry(R*0.5,R*0.26,R*0.32),dark,0,R*0.56,-R*0.86,false);g.add(mount);
      for(const s of[-1,1]){
        const tube=mesh(new THREE.CylinderGeometry(R*0.11,R*0.11,R*0.32,8),dark,s*R*0.22,R*0.56,-R*1.04,false);
        tube.rotation.x=Math.PI/2-0.25;g.add(tube);
        const lens=mesh(new THREE.CircleGeometry(R*0.09,8),solidMaterial(0x0a1a12,{emissive:0x2aff7a,emissiveI:1.5}),s*R*0.22,R*0.51,-R*1.21,false);
        lens.rotation.y=Math.PI;g.add(lens);
      }
    }
  }else if(fac.gear==='goggles'){
    const strap=mesh(new THREE.TorusGeometry(R*(isOwl?0.84:0.96),R*0.08,7,18),dark,0,R*(isOwl?0.36:0.2),isOwl?R*0.1:0,false);
    strap.rotation.x=Math.PI/2-0.15;strap.scale.set(0.96,1.12,1);g.add(strap);
    if(!isOwl){
      const visor=mesh(new THREE.BoxGeometry(R*1.12,R*0.28,R*0.24),solidMaterial(0x121c28,{rough:.2,metal:.6,emissive:0xffaa22,emissiveI:0.45}),0,R*0.26,-R*0.92,false);
      g.add(visor);
    }
    const ant=mesh(new THREE.CylinderGeometry(0.004,0.006,R*1.4,5),dark,R*0.66,R*0.62,R*0.22,false);ant.rotation.z=-0.45;g.add(ant);
  }else if(fac.gear==='black'&&!isOwl){
    const hood=mesh(new THREE.SphereGeometry(R*1.05,14,10,0,Math.PI*2,0,Math.PI*0.62),solidMaterial(0x0d0e12,{rough:.95}),0,R*0.06,R*0.12,false);
    hood.scale.set(0.98,0.95,1.18);g.add(hood);
  }
  if(fac.gear!=='black'&&fac.gear!=='shemag'){
    const cz=isOwl?R*0.18:0;
    for(const s of[-1,1]){
      const cup=mesh(new THREE.CylinderGeometry(R*(isOwl?0.19:0.24),R*(isOwl?0.19:0.24),R*0.13,9),dark,s*R*(isOwl?0.98:0.94),R*0.12,cz,false);
      cup.rotation.z=Math.PI/2;g.add(cup);
    }
    const mic=mesh(new THREE.CylinderGeometry(0.004,0.004,R*0.88,5),dark,R*0.62,-R*0.06,-R*0.52,false);
    mic.rotation.x=1.15;mic.rotation.z=0.45;g.add(mic);
  }
  return g;
}

// Артикулированная верхняя роборука-шарнир на спине поднимает детализированное оружие над силуэтом птицы.
// Правило размещения по физике и классам:
// - На верхней установке — ТО, что может и должно вращаться за прицелом (пушки, управляемые/самонаводящиеся ракеты).
// - На неподвижных подвесах под крыльями/брюхом — ТО, что НЕ должно крутиться (сбрасываемые бомбы/кассеты/мины, блоки НУРС С-8, и фиксированные комплексы снайперов/ночных).
export function turretPolicy(cls,gunKind=null,rocketKind=null){
  const isDrop=gunKind==='bomb'||gunKind==='cluster'||gunKind==='mine';
  const unguidedPod=rocketKind==='rocket'; // 6-ствольный блок НУРС С-8 — всегда жёсткий подкрыльевой пуск вперёд
  if(cls==='sniper'||cls==='night')return {gun:false,rocket:false};
  if(cls==='bomber')return {gun:false,rocket:!!(rocketKind&&!unguidedPod)};
  if(cls==='assault'||cls==='interceptor'||cls==='dive'){
    return {gun:!isDrop,rocket:!!(rocketKind&&!unguidedPod)};
  }
  // ew / scout / glider / ground:
  // при основном стволе крутится пушка, ракеты на пилонах; при выборе сброса (bomb/mine) — управляемая ракета встаёт НА ВЕРХНЮЮ установку!
  if(isDrop)return {gun:false,rocket:!!(rocketKind&&!unguidedPod)};
  return {gun:true,rocket:false};
}
export function buildWeaponMount(kind,spec,mats,rocketKind=null){
  const pol=turretPolicy(spec.cls,kind,rocketKind);
  const L=spec.len;
  // Истинный радиус фюзеляжа (совпадает с buildBird: bulk И plump!) — ничего никогда не утонет в корпусе.
  const hullR=L*0.21*(spec.anat.bulk||1)*(spec.anat.plump?1.12:1);
  // Нормированный калибр оружия (относительно длины, с защитой от микро- колибри и гиганта-дрофы)
  const w=Math.max(L*0.17,Math.min(L*0.285,hullR));
  const gunOnTurret=pol.gun;
  const rocketOnTurret=pol.rocket;
  const gunKind=kind;
  const dropKind=(kind==='bomb'||kind==='cluster'||kind==='mine')?kind:null;
  const turretGunKind=(!dropKind&&gunOnTurret)?gunKind:null;
  const pylonGunKind=(dropKind||!gunOnTurret)?gunKind:null;
  const turretRocketKind=rocketOnTurret?rocketKind:null;
  const pylonRocketKind=(!rocketOnTurret&&rocketKind)?rocketKind:null;

  const g=new THREE.Group();
  const animParts={cradle:[],left:[],right:[],top:[],belly:[]};
  const reg=(bucket,obj,stagger=0)=>{
    obj.userData._restPos=obj.position.clone();
    obj.userData._restRot=obj.rotation.clone();
    obj.userData._restScale=obj.scale.clone();
    obj.userData._stagger=stagger;
    animParts[bucket].push(obj);
    return obj;
  };
  g.userData.animParts=animParts;

  const steel=solidMaterial(0x5a6270,{rough:.3,metal:.84}),dark=solidMaterial(0x1f232b,{rough:.68,metal:.38});
  const alloy=solidMaterial(0xd4dce4,{rough:.26,metal:.74});
  const brass=solidMaterial(0xc89a32,{rough:.32,metal:.8});
  const noseRed=solidMaterial(0xd83d2e,{rough:.38,metal:.32}),glowCyan=solidMaterial(0x142a38,{emissive:0x44d8ff,emissiveI:1.85});
  const opticGreen=solidMaterial(0x0a2216,{rough:.15,metal:.5,emissive:0x36ff88,emissiveI:1.45});
  const armH=w*0.78;

  // === 1. ЕДИНЫЙ СИЛОВОЙ КАРКАС (CRADLE): спинное седло + кольцевые ремни вокруг фюзеляжа + киль под брюхом + боковые фермы к пилонам ===
  const cradle=new THREE.Group();cradle.name='cradle';g.add(cradle);
  const base=mesh(new THREE.CylinderGeometry(hullR*0.32,hullR*0.38,hullR*0.14,14),dark,0,hullR*0.03,0,false);cradle.add(base);
  const servo=mesh(new THREE.BoxGeometry(hullR*0.30,hullR*0.16,hullR*0.30),steel,0,hullR*0.12,0,false);cradle.add(servo);
  const frameRail=mesh(new THREE.BoxGeometry(hullR*1.46,hullR*0.09,L*0.32),dark,0,hullR*0.24,L*0.02,false);cradle.add(frameRail);
  for(const s of[-1,1]){
    const strut=mesh(new THREE.BoxGeometry(hullR*0.11,hullR*0.28,hullR*0.16),steel,s*hullR*0.30,hullR*0.16,L*0.02,false);strut.rotation.z=s*-0.28;cradle.add(strut);
  }
  // Два обжимных силовых обруча вокруг корпуса (охватывают спину, оба бока и брюхо на -0.92*hullR)
  for(const hz of[-L*0.09,L*0.10]){
    const strapRing=mesh(new THREE.TorusGeometry(hullR*1.01,Math.max(0.004,hullR*0.055),7,24),dark,0,-hullR*0.92,hz,false);
    strapRing.scale.set(0.99,1.02,1);cradle.add(strapRing);
    const buckleTop=mesh(new THREE.BoxGeometry(hullR*0.34,hullR*0.09,hullR*0.14),brass,0,hullR*0.09,hz,false);cradle.add(buckleTop);
    const buckleBot=mesh(new THREE.BoxGeometry(hullR*0.34,hullR*0.09,hullR*0.14),brass,0,-hullR*1.93,hz,false);cradle.add(buckleBot);
  }
  // Нижний килевой рельс подвеса под брюхом + расчёт зазора до земли для коротконогих птиц (пеликан/лебедь/альбатрос)
  const bodyR_m=L*0.21*(spec.anat?.bulk||1);
  const floorRelY=-((spec.anat?.leg||0.25)+bodyR_m*0.86+hullR*0.92);
  const minClearY=floorRelY+Math.max(0.04,L*0.045);
  const keelY=Math.max(-hullR*1.88,minClearY+w*0.24);
  const keelRail=mesh(new THREE.BoxGeometry(hullR*0.42,hullR*0.10,L*0.40),steel,0,keelY,-L*0.02,false);cradle.add(keelRail);
  const hpX=hullR*1.44,hpY=Math.max(-hullR*1.12,minClearY+w*0.42);
  const needWingHp=!!(pylonRocketKind||dropKind);
  if(needWingHp){
    for(const s of[-1,1]){
      const sx=s*hpX;
      // Верхняя плечевая балка: от спинного кронштейна к точке подвеса под крылом
      const armTop=new THREE.Group();
      const dxTop=sx-s*hullR*0.64,dyTop=hpY-hullR*0.24;
      const lenTop=Math.hypot(dxTop,dyTop);
      const beamTop=mesh(new THREE.BoxGeometry(hullR*0.13,lenTop,L*0.14),dark,0,0,0,false);
      armTop.position.set((s*hullR*0.64+sx)*0.5,(hullR*0.24+hpY)*0.5,-L*0.02);
      armTop.rotation.z=Math.atan2(-dxTop,dyTop);
      armTop.add(beamTop);cradle.add(armTop);
      // Нижняя подкосная распорка: от точки подвеса внутрь к брюшному килю (замкнутый треугольник)
      const dxBot=sx,dyBot=hpY-keelY;
      const lenBot=Math.hypot(dxBot,dyBot);
      const armBot=new THREE.Group();
      const beamBot=mesh(new THREE.BoxGeometry(hullR*0.10,lenBot,L*0.10),steel,0,0,0,false);
      armBot.position.set(sx*0.5,(hpY+keelY)*0.5,-L*0.02);
      armBot.rotation.z=Math.atan2(-dxBot,dyBot);
      armBot.add(beamBot);cradle.add(armBot);
      // Горизонтальная полка-переходник подкрыльевой точки подвеса
      const sad=mesh(new THREE.BoxGeometry(hullR*0.36,hullR*0.12,L*0.30),alloy,sx,hpY,-L*0.02,false);
      cradle.add(sad);
    }
  }
  reg('cradle',cradle,0);

  // === 2. ВРАЩАЮЩАЯСЯ БАШНЯ (ТУРЕЛЬ): роборука сверху (top) + коромысло под пушки/ракеты (или компактный FLIR-обтекатель у фиксированных снайперов) ===
  const turret=new THREE.Group();turret.name='turret';turret.position.set(0,hullR*0.14,0);g.add(turret);
  const bothOnTurret=!!(turretGunKind&&turretRocketKind);
  const hasTurretPayload=!!(turretGunKind||turretRocketKind);
  const bx=turretGunKind?(bothOnTurret?Math.max(hullR*0.36,w*0.44):Math.max(hullR*0.44,w*0.56)):0;
  const rx=turretRocketKind?(bothOnTurret?Math.max(hullR*0.86,w*1.12):Math.max(hullR*0.50,w*0.64)):0;
  const wHead=new THREE.Group();wHead.position.set(0,hasTurretPayload?armH*1.08:w*0.20,-L*0.04);turret.add(wHead);
  const opticsPod=new THREE.Group();wHead.add(opticsPod);
  if(hasTurretPayload){
    const armPivot=new THREE.Group();turret.add(armPivot);
    const lowerArm=mesh(new THREE.CylinderGeometry(w*0.075,w*0.095,armH*0.66,8),steel,0,armH*0.36,L*0.025,false);
    lowerArm.rotation.x=-0.36;armPivot.add(lowerArm);
    for(const s of[-1,1]){
      const hose=mesh(new THREE.CylinderGeometry(w*0.025,w*0.025,armH*0.64,5),dark,s*w*0.11,armH*0.42,L*0.02,false);
      hose.rotation.x=-0.28;armPivot.add(hose);
    }
    const piston=mesh(new THREE.CylinderGeometry(w*0.034,w*0.034,armH*0.56,6),alloy,0,armH*0.35,-L*0.02,false);
    piston.rotation.x=0.22;armPivot.add(piston);
    const elbow=mesh(new THREE.SphereGeometry(w*0.13,10,8),dark,0,armH*0.64,L*0.06,false);armPivot.add(elbow);
    const elbowRing=mesh(new THREE.CylinderGeometry(w*0.048,w*0.048,w*0.34,8),glowCyan,0,armH*0.64,L*0.06,false);
    elbowRing.rotation.z=Math.PI/2;armPivot.add(elbowRing);
    const upperArm=mesh(new THREE.CylinderGeometry(w*0.08,w*0.068,armH*0.62,8),steel,0,armH*0.86,L*0.005,false);
    upperArm.rotation.x=0.44;armPivot.add(upperArm);
    reg('top',armPivot,0.18);

    const yokeW=bothOnTurret?(rx*2+w*0.36):Math.max(hullR*1.12,w*1.32);
    const yoke=mesh(new THREE.BoxGeometry(yokeW,w*0.12,w*0.26),dark,0,-w*0.05,0,false);opticsPod.add(yoke);
    const yokeBar=mesh(new THREE.BoxGeometry(yokeW*0.92,w*0.09,L*0.16),steel,0,w*0.01,-L*0.02,false);opticsPod.add(yokeBar);
    const pivotCap=mesh(new THREE.SphereGeometry(w*0.12,8,8),alloy,0,-w*0.03,0,false);opticsPod.add(pivotCap);
  }else{
    const fairing=mesh(new THREE.BoxGeometry(w*0.36,w*0.16,L*0.22),dark,0,-w*0.02,0,false);opticsPod.add(fairing);
  }
  const flirBall=mesh(new THREE.SphereGeometry(w*0.115,9,7),dark,0,w*0.15,-L*0.04,false);opticsPod.add(flirBall);
  const flirLens=mesh(new THREE.CircleGeometry(w*0.078,8),opticGreen,0,w*0.15,-L*0.04-w*0.11,false);
  flirLens.rotation.y=Math.PI;opticsPod.add(flirLens);
  reg('top',opticsPod,0.42);

  // Турельные стволы или турельные ракеты — разбиваем левый (-1) и правый (+1) полублоки в left/right бакеты для красивого схождения!
  const gunOnlyHead=new THREE.Group();gunOnlyHead.name='gunOnlyHead';wHead.add(gunOnlyHead);
  const buildSideTurret=(fn)=>{
    for(const s of[-1,1]){
      const sg=new THREE.Group();sg.position.set(s*bx,w*0.03,0);
      // Силовой зажим от поперечной балки к корпусу ствола
      const clamp=mesh(new THREE.BoxGeometry(w*0.24,w*0.14,L*0.18),alloy,-s*w*0.12,-w*0.03,-L*0.02,false);sg.add(clamp);
      fn(sg,s);
      gunOnlyHead.add(sg);
      reg(s<0?'left':'right',sg,0.34);
    }
  };

  if(turretGunKind==='burst'){
    buildSideTurret((sg,s)=>{
      const rec=mesh(new THREE.BoxGeometry(w*0.42,w*0.34,L*0.42),dark,0,0,0);sg.add(rec);
      const shroud=mesh(new THREE.BoxGeometry(w*0.30,w*0.26,L*0.30),alloy,0,w*0.03,-L*0.30,false);sg.add(shroud);
      const barrel=mesh(new THREE.CylinderGeometry(w*0.075,w*0.09,L*0.72,10),steel,0,w*0.02,-L*0.46);barrel.rotation.x=Math.PI/2;sg.add(barrel);
      const brake=mesh(new THREE.CylinderGeometry(w*0.11,w*0.11,L*0.13,8),dark,0,w*0.02,-L*0.78,false);brake.rotation.x=Math.PI/2;sg.add(brake);
      for(let v=0;v<3;v++){const slot=mesh(new THREE.BoxGeometry(w*0.05,w*0.16,L*0.03),dark,0,w*0.02,-L*(0.74+v*0.03),false);sg.add(slot);}
      const drum=mesh(new THREE.CylinderGeometry(w*0.24,w*0.24,L*0.14,12),steel,s*w*0.26,-w*0.16,L*0.06);drum.rotation.z=Math.PI/2;sg.add(drum);
      const drumHub=mesh(new THREE.CylinderGeometry(w*0.08,w*0.08,L*0.16,8),brass,s*w*0.26,-w*0.16,L*0.06,false);drumHub.rotation.z=Math.PI/2;sg.add(drumHub);
      const ammoBox=mesh(new THREE.BoxGeometry(w*0.24,w*0.20,L*0.18),brass,0,-w*0.24,L*0.10,false);sg.add(ammoBox);
      const sightPost=mesh(new THREE.BoxGeometry(w*0.05,w*0.16,w*0.05),dark,0,w*0.24,-L*0.34,false);sg.add(sightPost);
      const redDot=mesh(new THREE.CylinderGeometry(w*0.06,w*0.06,L*0.16,8),opticGreen,0,w*0.30,-L*0.06,false);redDot.rotation.x=Math.PI/2;sg.add(redDot);
      const fork=mesh(new THREE.BoxGeometry(w*0.08,w*0.30,L*0.10),steel,-s*w*0.24,-w*0.10,L*0.14,false);sg.add(fork);
    });
  }else if(turretGunKind==='rapid'){
    buildSideTurret((sg)=>{
      const rec=mesh(new THREE.BoxGeometry(w*0.36,w*0.28,L*0.36),dark,0,0,0);sg.add(rec);
      const shroud=mesh(new THREE.BoxGeometry(w*0.26,w*0.22,L*0.34),steel,0,w*0.02,-L*0.28,false);sg.add(shroud);
      for(let b=0;b<3;b++){
        const a=b/3*Math.PI*2+Math.PI/2;
        const barrel=mesh(new THREE.CylinderGeometry(w*0.038,w*0.048,L*0.66,7),alloy,Math.cos(a)*w*0.07,w*0.02+Math.sin(a)*w*0.07,-L*0.44);
        barrel.rotation.x=Math.PI/2;sg.add(barrel);
      }
      const muzzleRing=mesh(new THREE.CylinderGeometry(w*0.12,w*0.12,L*0.05,9),dark,0,w*0.02,-L*0.72,false);muzzleRing.rotation.x=Math.PI/2;sg.add(muzzleRing);
      const beltBox=mesh(new THREE.BoxGeometry(w*0.30,w*0.18,L*0.22),brass,0,-w*0.22,L*0.04,false);sg.add(beltBox);
      for(let v=0;v<4;v++){const link=mesh(new THREE.BoxGeometry(w*0.26,w*0.04,L*0.03),dark,0,-w*0.14,L*(0.10+v*0.05),false);sg.add(link);}
      const holo=mesh(new THREE.CylinderGeometry(w*0.075,w*0.075,L*0.14,8),opticGreen,0,w*0.22,-L*0.04,false);holo.rotation.x=Math.PI/2;sg.add(holo);
      const holoRing=mesh(new THREE.TorusGeometry(w*0.09,w*0.018,6,14),alloy,0,w*0.22,-L*0.10,false);sg.add(holoRing);
    });
  }else if(turretGunKind==='flak'){
    buildSideTurret((sg)=>{
      const rec=mesh(new THREE.BoxGeometry(w*0.44,w*0.36,L*0.40),dark,0,0,0);sg.add(rec);
      for(const dy of[-0.09,0.09]){
        const barrel=mesh(new THREE.CylinderGeometry(w*0.085,w*0.105,L*0.52,9),steel,0,w*dy,-L*0.36);barrel.rotation.x=Math.PI/2;sg.add(barrel);
        const bell=mesh(new THREE.CylinderGeometry(w*0.14,w*0.09,L*0.14,9),alloy,0,w*dy,-L*0.64,false);bell.rotation.x=Math.PI/2;sg.add(bell);
      }
      const topBox=mesh(new THREE.BoxGeometry(w*0.34,w*0.16,L*0.24),brass,0,w*0.26,L*0.02,false);sg.add(topBox);
      for(let v=0;v<3;v++){const shell=mesh(new THREE.CylinderGeometry(w*0.045,w*0.045,L*0.10,7),noseRed,(v-1)*w*0.10,w*0.36,-L*0.06,false);shell.rotation.x=Math.PI/2;sg.add(shell);}
      const drum=mesh(new THREE.CylinderGeometry(w*0.20,w*0.20,L*0.12,10),dark,0,-w*0.22,L*0.08);drum.rotation.z=Math.PI/2;sg.add(drum);
      const sight=mesh(new THREE.BoxGeometry(w*0.06,w*0.20,w*0.06),dark,0,w*0.30,-L*0.30,false);sg.add(sight);
      const fuze=mesh(new THREE.CylinderGeometry(w*0.05,w*0.05,L*0.08,7),noseRed,0,w*0.26,-L*0.16,false);fuze.rotation.x=Math.PI/2;sg.add(fuze);
    });
  }else if(turretGunKind==='rail'){
    buildSideTurret((sg)=>{
      const breech=mesh(new THREE.BoxGeometry(w*0.36,w*0.34,L*0.40),dark,0,0,0);sg.add(breech);
      for(let c=0;c<4;c++)for(const dy of[-0.10,0.10]){const coil=mesh(new THREE.BoxGeometry(w*0.40,w*0.15,L*0.05),brass,0,w*dy,-L*(0.20+c*0.13),false);sg.add(coil);}
      for(const dy of[-0.085,0.085]){const rail=mesh(new THREE.BoxGeometry(w*0.12,w*0.07,L*0.86),steel,0,w*dy,-L*0.50,false);sg.add(rail);}
      const core=mesh(new THREE.CylinderGeometry(w*0.045,w*0.045,L*0.78,7),glowCyan,0,0,-L*0.46,false);core.rotation.x=Math.PI/2;sg.add(core);
      const muzzle=mesh(new THREE.BoxGeometry(w*0.20,w*0.26,L*0.08),dark,0,0,-L*0.92,false);sg.add(muzzle);
      const scope=mesh(new THREE.CylinderGeometry(w*0.09,w*0.075,L*0.42,10),dark,0,w*0.30,-L*0.12,false);scope.rotation.x=Math.PI/2;sg.add(scope);
      const lens=mesh(new THREE.CircleGeometry(w*0.082,9),opticGreen,0,w*0.30,-L*0.335,false);lens.rotation.y=Math.PI;sg.add(lens);
      const eyeCup=mesh(new THREE.CylinderGeometry(w*0.10,w*0.09,L*0.06,9),dark,0,w*0.30,L*0.10,false);eyeCup.rotation.x=Math.PI/2;sg.add(eyeCup);
      for(let r=0;r<3;r++){const fin=mesh(new THREE.BoxGeometry(w*0.44,w*0.03,L*0.06),alloy,0,w*0.20,L*(0.08+r*0.07),false);sg.add(fin);}
      const capBank=mesh(new THREE.BoxGeometry(w*0.26,w*0.20,L*0.20),brass,0,-w*0.26,L*0.06,false);sg.add(capBank);
    });
  }else if(turretGunKind==='slug'){
    buildSideTurret((sg)=>{
      const breech=mesh(new THREE.BoxGeometry(w*0.46,w*0.42,L*0.44),dark,0,0,0);sg.add(breech);
      const barrel=mesh(new THREE.CylinderGeometry(w*0.11,w*0.13,L*0.80,10),steel,0,0,-L*0.50);barrel.rotation.x=Math.PI/2;sg.add(barrel);
      for(let c=0;c<3;c++){const ring=mesh(new THREE.TorusGeometry(w*0.17,w*0.045,7,14),brass,0,0,-L*(0.30+c*0.20),false);sg.add(ring);}
      const core=mesh(new THREE.CylinderGeometry(w*0.055,w*0.055,L*0.70,7),glowCyan,0,0,-L*0.48,false);core.rotation.x=Math.PI/2;sg.add(core);
      const muzzle=mesh(new THREE.CylinderGeometry(w*0.16,w*0.13,L*0.12,9),dark,0,0,-L*0.92,false);muzzle.rotation.x=Math.PI/2;sg.add(muzzle);
      const scope=mesh(new THREE.CylinderGeometry(w*0.10,w*0.085,L*0.36,10),dark,0,w*0.34,-L*0.08,false);scope.rotation.x=Math.PI/2;sg.add(scope);
      const lens=mesh(new THREE.CircleGeometry(w*0.09,9),opticGreen,0,w*0.34,-L*0.27,false);lens.rotation.y=Math.PI;sg.add(lens);
      for(const hx of[-0.16,0.16]){const grip=mesh(new THREE.TorusGeometry(w*0.12,w*0.03,6,12),dark,w*hx,-w*0.28,-L*0.10,false);grip.rotation.y=Math.PI/2;sg.add(grip);}
      const stock=mesh(new THREE.BoxGeometry(w*0.30,w*0.24,L*0.22),dark,0,-w*0.04,L*0.30,false);sg.add(stock);
    });
  }else if(turretGunKind==='seed'){
    const drumPod=new THREE.Group();wHead.add(drumPod);
    const drumM=mesh(new THREE.CylinderGeometry(w*0.40,w*0.40,L*0.30,12),solidMaterial(0x6e5a3a,{rough:.78}),0,w*0.06,0);drumM.rotation.x=Math.PI/2;drumPod.add(drumM);
    for(let i=0;i<6;i++){
      const a=i/6*Math.PI*2;
      const cell=mesh(new THREE.CylinderGeometry(w*0.09,w*0.09,L*0.08,7),dark,Math.cos(a)*w*0.28,w*0.06+Math.sin(a)*w*0.28,-L*0.17,false);cell.rotation.x=Math.PI/2;drumPod.add(cell);
      const ant=mesh(new THREE.CylinderGeometry(0.005,0.008,L*0.22,5),steel,Math.cos(a)*w*0.40,w*0.06+Math.sin(a)*w*0.40,-L*0.20,false);ant.rotation.x=Math.PI/2-0.4;drumPod.add(ant);
    }
    const eye=mesh(new THREE.SphereGeometry(w*0.13,9,7),opticGreen,0,w*0.06,-L*0.18,false);drumPod.add(eye);
    reg('top',drumPod,0.48);
  }else if(turretGunKind==='emp'){
    const empPod=new THREE.Group();wHead.add(empPod);
    const corePod=mesh(new THREE.BoxGeometry(w*0.76,w*0.28,L*0.34),dark,0,w*0.04,0,false);empPod.add(corePod);
    const coil=mesh(new THREE.CylinderGeometry(w*0.20,w*0.24,L*0.30,10),brass,0,w*0.24,-L*0.02,false);coil.rotation.x=Math.PI/2;empPod.add(coil);
    const tor=mesh(new THREE.TorusGeometry(w*0.34,w*0.07,8,18),solidMaterial(0x66d9ff,{emissive:0x33bbff,emissiveI:1.6}),0,w*0.24,-L*0.02,false);tor.rotation.x=Math.PI/2;empPod.add(tor);
    reg('top',empPod,0.45);
    for(const s of[-1,1]){
      const eg=new THREE.Group();eg.position.set(s*w*0.54,w*0.12,-L*0.06);wHead.add(eg);
      const clamp=mesh(new THREE.BoxGeometry(w*0.26,w*0.12,L*0.14),steel,-s*w*0.14,-w*0.08,L*0.06,false);eg.add(clamp);
      const rod=mesh(new THREE.CylinderGeometry(w*0.05,w*0.07,L*0.50,7),steel,0,0,-L*0.10,false);rod.rotation.x=Math.PI/2-0.18;eg.add(rod);
      const orb=mesh(new THREE.SphereGeometry(w*0.11,9,7),solidMaterial(0x111111,{emissive:s>0?0x66d9ff:0xffaa22,emissiveI:1.9}),0,w*0.12,-L*0.36,false);eg.add(orb);
      const fin=mesh(new THREE.BoxGeometry(w*0.06,w*0.28,L*0.16),alloy,0,-w*0.14,L*0.14,false);eg.add(fin);
      reg(s<0?'left':'right',eg,0.52);
    }
  }

  // Турельные ракеты (управляемые ракеты и самонаводящиеся пусковые контейнеры — всегда на общей поперечине wHead!)
  if(turretRocketKind){
    const rocketHead=new THREE.Group();rocketHead.name='rocketHead';wHead.add(rocketHead);
    const kind=turretRocketKind;
    for(const s of[-1,1]){
      const rg=new THREE.Group();rg.position.set(s*rx,w*0.04,0);rocketHead.add(rg);
      const pylon=mesh(new THREE.BoxGeometry(w*0.36,w*0.14,L*0.38),dark,-s*w*0.18,-w*0.05,0,false);rg.add(pylon);
      if(kind==='seed'){
        const drum=mesh(new THREE.CylinderGeometry(w*0.24,w*0.22,L*0.42,10),solidMaterial(0x4c583c,{rough:.52,metal:.44}),0,w*0.05,-L*0.06);drum.rotation.x=Math.PI/2;rg.add(drum);
        const cap=mesh(new THREE.CylinderGeometry(w*0.25,w*0.25,L*0.05,10),brass,0,w*0.05,-L*0.26,false);cap.rotation.x=Math.PI/2;rg.add(cap);
        for(let i=0;i<6;i++){
          const a=(i/6)*Math.PI*2;
          const cell=mesh(new THREE.CylinderGeometry(w*0.048,w*0.048,L*0.07,7),dark,Math.cos(a)*w*0.13,w*0.05+Math.sin(a)*w*0.13,-L*0.30,false);cell.rotation.x=Math.PI/2;rg.add(cell);
          const eye=mesh(new THREE.SphereGeometry(w*0.038,6,5),opticGreen,Math.cos(a)*w*0.13,w*0.05+Math.sin(a)*w*0.13,-L*0.34,false);rg.add(eye);
        }
        const opt=mesh(new THREE.CylinderGeometry(w*0.065,w*0.065,L*0.14,8),opticGreen,0,w*0.28,-L*0.08,false);opt.rotation.x=Math.PI/2;rg.add(opt);
      }else if(kind==='swarm'||kind==='rocket'){
        const nT=kind==='rocket'?6:3;
        const pod=mesh(new THREE.CylinderGeometry(w*0.29,w*0.27,L*0.54,10),dark,0,w*0.04,-L*0.08);pod.rotation.x=Math.PI/2;rg.add(pod);
        const cap=mesh(new THREE.CylinderGeometry(w*0.30,w*0.30,L*0.05,10),alloy,0,w*0.04,-L*0.34,false);cap.rotation.x=Math.PI/2;rg.add(cap);
        const back=mesh(new THREE.CylinderGeometry(w*0.27,w*0.24,L*0.06,10),steel,0,w*0.04,L*0.20,false);back.rotation.x=Math.PI/2;rg.add(back);
        for(let i=0;i<nT;i++){
          const a=(i/nT)*Math.PI*2;
          const tube=mesh(new THREE.CylinderGeometry(w*0.055,w*0.055,L*0.07,7),dark,Math.cos(a)*w*0.16,w*0.04+Math.sin(a)*w*0.16,-L*0.37,false);tube.rotation.x=Math.PI/2;rg.add(tube);
          const nose=mesh(new THREE.ConeGeometry(w*0.05,L*0.10,6),noseRed,Math.cos(a)*w*0.16,w*0.04+Math.sin(a)*w*0.16,-L*0.42,false);nose.rotation.x=-Math.PI/2;rg.add(nose);
        }
        const sightBox=mesh(new THREE.BoxGeometry(w*0.15,w*0.10,L*0.16),alloy,0,w*0.32,-L*0.20,false);rg.add(sightBox);
        const podBand=mesh(new THREE.CylinderGeometry(w*0.305,w*0.305,L*0.05,10),brass,0,w*0.04,-L*0.18,false);podBand.rotation.x=Math.PI/2;rg.add(podBand);
        if(kind==='rocket'){const podStripe=mesh(new THREE.CylinderGeometry(w*0.295,w*0.295,L*0.04,10),noseRed,0,w*0.04,L*0.02,false);podStripe.rotation.x=Math.PI/2;rg.add(podStripe);}
      }else{
        const isArh=kind==='arh',isAtgm=kind==='atgm';
        const shoe=mesh(new THREE.BoxGeometry(w*0.14,w*0.10,L*0.50),alloy,0,-w*0.06,-L*0.12,false);rg.add(shoe);
        const mLen=isArh?0.78:(isAtgm?0.66:0.68);
        const mBody=mesh(new THREE.CylinderGeometry(w*0.13,w*0.13,L*mLen,10),isArh?alloy:steel,0,w*0.06,-L*0.16);mBody.rotation.x=Math.PI/2;rg.add(mBody);
        const band=mesh(new THREE.CylinderGeometry(w*0.138,w*0.138,L*0.06,10),brass,0,w*0.06,-L*0.38,false);band.rotation.x=Math.PI/2;rg.add(band);
        const nose=mesh(new THREE.ConeGeometry(w*0.13,L*(isArh?0.24:0.19),9),isArh?glowCyan:isAtgm?opticGreen:noseRed,0,w*0.06,-L*(isArh?0.62:0.58),false);nose.rotation.x=-Math.PI/2;rg.add(nose);
        if(!isAtgm){const seeker=mesh(new THREE.SphereGeometry(w*0.09,8,6),isArh?glowCyan:noseRed,0,w*0.06,-L*0.52,false);rg.add(seeker);}
        else{const lcu=mesh(new THREE.BoxGeometry(w*0.16,w*0.12,L*0.14),dark,0,w*0.20,-L*0.30,false);rg.add(lcu);const beam=mesh(new THREE.CylinderGeometry(w*0.02,w*0.02,L*0.30,5),opticGreen,0,w*0.20,-L*0.52,false);beam.rotation.x=Math.PI/2;rg.add(beam);}
        for(const rFin of[0,Math.PI/2]){
          const fin=mesh(new THREE.BoxGeometry(w*0.46,w*0.035,L*0.14),dark,0,w*0.06,L*0.12,false);fin.rotation.z=rFin;rg.add(fin);
          const canard=mesh(new THREE.BoxGeometry(w*0.32,w*0.025,L*0.08),alloy,0,w*0.06,-L*0.44,false);canard.rotation.z=rFin+Math.PI/4;rg.add(canard);
        }
        const nozzle=mesh(new THREE.SphereGeometry(w*0.085,6,6),solidMaterial(0x111111,{emissive:0xff7722,emissiveI:1.5}),0,w*0.06,L*0.19,false);rg.add(nozzle);
        const stripe=mesh(new THREE.CylinderGeometry(w*0.135,w*0.135,L*0.04,10),isArh?glowCyan:noseRed,0,w*0.06,L*0.08,false);stripe.rotation.x=Math.PI/2;rg.add(stripe);
        if(isAtgm){const wire=mesh(new THREE.CylinderGeometry(w*0.012,w*0.012,L*0.55,4),dark,0,w*0.06,L*0.30,false);wire.rotation.x=Math.PI/2;rg.add(wire);}
        if(kind==='missile'){const dome=mesh(new THREE.SphereGeometry(w*0.115,9,7),noseRed,0,w*0.06,-L*0.50,false);rg.add(dome);}
      }
      reg(s<0?'left':'right',rg,0.44);
    }
  }

  // === 3. ГРАНАТЫ / БОМБЫ / КАССЕТЫ / МИНЫ ПОД КРЫЛЬЯМИ И ПОД БРЮХОМ (НИКОГДА не внутри тушки!) ===
  if(dropKind){
    const dropMount=new THREE.Group();dropMount.name='dropMount';g.add(dropMount);
    for(const s of[-1,1]){
      const wg=new THREE.Group();wg.position.set(s*hpX,hpY,-L*0.02);dropMount.add(wg);
      const lug=mesh(new THREE.BoxGeometry(w*0.24,w*0.18,L*0.26),dark,0,-w*0.06,0,false);wg.add(lug);
      if(dropKind==='bomb'){
        const shoe=mesh(new THREE.BoxGeometry(w*0.42,w*0.14,L*0.44),alloy,0,-w*0.18,-L*0.04,false);wg.add(shoe);
        const b=mesh(new THREE.SphereGeometry(w*0.33,12,10),solidMaterial(0x4b5538,{rough:.48,metal:.42}),0,-w*0.48,0);
        b.scale.set(0.85,0.85,1.85);wg.add(b);
        const band=mesh(new THREE.CylinderGeometry(w*0.29,w*0.29,L*0.06,11),brass,0,-w*0.48,-L*0.10,false);band.rotation.x=Math.PI/2;wg.add(band);
        const fuse=mesh(new THREE.CylinderGeometry(w*0.05,w*0.09,L*0.16,7),brass,0,-w*0.48,-L*0.35,false);fuse.rotation.x=Math.PI/2;wg.add(fuse);
        for(const rFin of[0,Math.PI/2]){const fin=mesh(new THREE.BoxGeometry(w*0.64,w*0.05,L*0.16),dark,0,-w*0.48,L*0.24,false);fin.rotation.z=rFin;wg.add(fin);}
      }else if(dropKind==='cluster'){
        const cassette=mesh(new THREE.BoxGeometry(w*0.60,w*0.30,L*0.34),dark,0,-w*0.26,0);wg.add(cassette);
        const lid=mesh(new THREE.BoxGeometry(w*0.64,w*0.07,L*0.36),alloy,0,-w*0.09,0,false);wg.add(lid);
        for(let iz=0;iz<3;iz++)for(let ix=0;ix<2;ix++){
          const sub=mesh(new THREE.SphereGeometry(w*0.13,8,6),solidMaterial(0x8a9a66,{rough:.4,metal:.5}),(ix-0.5)*w*0.28,-w*0.48,-L*0.10+iz*L*0.10,false);wg.add(sub);
          const tip=mesh(new THREE.ConeGeometry(w*0.045,L*0.08,6),noseRed,(ix-0.5)*w*0.28,-w*0.62,-L*0.10+iz*L*0.10,false);tip.rotation.x=Math.PI;wg.add(tip);
        }
      }else{
        const box=mesh(new THREE.BoxGeometry(w*0.56,w*0.30,L*0.34),dark,0,-w*0.24,0);wg.add(box);
        const ball=mesh(new THREE.SphereGeometry(w*0.20,9,7),solidMaterial(0x3a3348,{rough:.5,metal:.5}),0,-w*0.52,0,false);wg.add(ball);
        for(let s2=0;s2<6;s2++){const a=s2/6*Math.PI*2;const spike=mesh(new THREE.ConeGeometry(w*0.04,L*0.12,5),solidMaterial(0x9a6aff,{emissive:0x7a4aff,emissiveI:0.8}),Math.cos(a)*w*0.22,-w*0.52+Math.sin(a)*w*0.22,0,false);spike.rotation.z=a-Math.PI/2;wg.add(spike);}
        const feel=mesh(new THREE.CylinderGeometry(0.006,0.009,L*0.22,5),steel,0,-w*0.26,-L*0.22,false);feel.rotation.x=Math.PI/2-0.5;wg.add(feel);
      }
      reg(s<0?'left':'right',wg,0.28);
    }
    // Центральная брюшная подвеска — строго под килевым рельсом keelY, с гарантированным клиренсом от пола!
    const compactBelly=minClearY>-(hullR*1.92+w*0.58);
    const bDropOff=compactBelly?Math.min(w*0.20,Math.max(0.02,(keelY-minClearY)*0.45)):w*0.34;
    const bg=new THREE.Group();bg.position.set(0,keelY-hullR*0.03,-L*0.02);dropMount.add(bg);
    const bLug=mesh(new THREE.BoxGeometry(w*0.38,w*0.12,L*0.28),alloy,0,-w*0.04,0,false);bg.add(bLug);
    if(dropKind==='bomb'){
      const bScaleY=compactBelly?0.68:0.85;
      const bellyBomb=mesh(new THREE.SphereGeometry(w*0.30,12,10),solidMaterial(0x55663f,{rough:.48,metal:.42}),0,-bDropOff,0);
      bellyBomb.scale.set(0.92,bScaleY,1.92);bg.add(bellyBomb);
      const bbBand=mesh(new THREE.CylinderGeometry(w*0.24,w*0.24,L*0.06,11),brass,0,-bDropOff,-L*0.10,false);bbBand.rotation.x=Math.PI/2;bbBand.scale.y=bScaleY;bg.add(bbBand);
      const bbFuse=mesh(new THREE.CylinderGeometry(w*0.05,w*0.08,L*0.14,7),brass,0,-bDropOff,-L*0.33,false);bbFuse.rotation.x=Math.PI/2;bg.add(bbFuse);
      for(const rFin of[0,Math.PI/2]){const fin=mesh(new THREE.BoxGeometry(w*0.56,w*0.05,L*0.16),dark,0,-bDropOff,L*0.24,false);fin.rotation.z=rFin;bg.add(fin);}
    }else if(dropKind==='cluster'){
      const bellyCass=mesh(new THREE.BoxGeometry(w*0.95,w*0.22,L*0.32),dark,0,-bDropOff*0.72,0);bg.add(bellyCass);
      for(let ix=-1;ix<=1;ix++)for(let iz=0;iz<3;iz++){
        const sub=mesh(new THREE.SphereGeometry(w*0.11,8,6),solidMaterial(0x8a9a66,{rough:.4,metal:.5}),ix*w*0.30,-bDropOff*1.12,-L*0.10+iz*L*0.10,false);bg.add(sub);
      }
    }else{
      const bellyBox=mesh(new THREE.BoxGeometry(w*0.86,w*0.22,L*0.32),dark,0,-bDropOff*0.72,0);bg.add(bellyBox);
      for(let ix=-1;ix<=1;ix++){
        const mx=ix*w*0.29;
        const ball=mesh(new THREE.SphereGeometry(w*0.14,9,7),solidMaterial(0x3a3348,{rough:.5,metal:.5}),mx,-bDropOff*1.14,0,false);bg.add(ball);
        for(let s2=0;s2<6;s2++){const a=s2/6*Math.PI*2;const spike=mesh(new THREE.ConeGeometry(w*0.032,L*0.09,5),solidMaterial(0x9a6aff,{emissive:0x7a4aff,emissiveI:0.8}),mx+Math.cos(a)*w*0.16,-bDropOff*1.14+Math.sin(a)*w*0.14,0,false);spike.rotation.z=a-Math.PI/2;bg.add(spike);}
      }
    }
    reg('belly',bg,0.34);
  }

  // === 4. ПОДВЕСЫ РАКЕТ НА КРЫЛЬЕВЫХ ПИЛОНАХ (неподвижны на жёсткой ферме!) ===
  if(pylonRocketKind){
    const rocketMount=new THREE.Group();rocketMount.name='rocketMount';g.add(rocketMount);
    const rk=pylonRocketKind;
    const isPod=rk==='swarm'||rk==='rocket';
    const isAtgm=rk==='atgm';
    // Если одновременно и бомбы и ракеты (для drop+rocket), сдвигаем ракетный пилон слегка вверх-наружу, чтобы не слипался
    const rOffY=dropKind?hullR*0.16:0;
    const rOffX=dropKind?hullR*0.24:0;
    for(const s of[-1,1]){
      const pg=new THREE.Group();pg.position.set(s*(hpX+rOffX),hpY+rOffY,-L*0.02);rocketMount.add(pg);
      if(dropKind){
        const ext=mesh(new THREE.BoxGeometry(hullR*0.32,hullR*0.10,L*0.18),steel,-s*hullR*0.16,hullR*0.04,0,false);pg.add(ext);
      }
      const rail=mesh(new THREE.BoxGeometry(w*0.32,w*0.14,L*0.56),alloy,0,-w*0.06,-L*0.06,false);pg.add(rail);
      const lug1=mesh(new THREE.BoxGeometry(w*0.16,w*0.20,L*0.12),dark,0,-w*0.14,-L*0.22,false);pg.add(lug1);
      const lug2=mesh(new THREE.BoxGeometry(w*0.16,w*0.20,L*0.12),dark,0,-w*0.14,L*0.10,false);pg.add(lug2);
      if(isPod){
        const pod=mesh(new THREE.CylinderGeometry(w*0.28,w*0.26,L*0.50,10),dark,0,-w*0.28,-L*0.06,false);pod.rotation.x=Math.PI/2;pg.add(pod);
        const cap=mesh(new THREE.CylinderGeometry(w*0.29,w*0.29,L*0.05,10),alloy,0,-w*0.28,-L*0.30,false);cap.rotation.x=Math.PI/2;pg.add(cap);
        const backP=mesh(new THREE.CylinderGeometry(w*0.26,w*0.23,L*0.06,10),steel,0,-w*0.28,L*0.20,false);backP.rotation.x=Math.PI/2;pg.add(backP);
        const nTubes=rk==='rocket'?6:3;
        for(let i=0;i<nTubes;i++){
          const a=(i/nTubes)*Math.PI*2;
          const tube=mesh(new THREE.CylinderGeometry(w*0.052,w*0.052,L*0.06,7),dark,Math.cos(a)*w*0.16,-w*0.28+Math.sin(a)*w*0.16,-L*0.33,false);tube.rotation.x=Math.PI/2;pg.add(tube);
          const noseT=mesh(new THREE.ConeGeometry(w*0.048,L*0.09,6),noseRed,Math.cos(a)*w*0.16,-w*0.28+Math.sin(a)*w*0.16,-L*0.38,false);noseT.rotation.x=-Math.PI/2;pg.add(noseT);
        }
        const podBand=mesh(new THREE.CylinderGeometry(w*0.295,w*0.295,L*0.05,10),brass,0,-w*0.28,-L*0.16,false);podBand.rotation.x=Math.PI/2;pg.add(podBand);
        if(rk==='rocket'){const podStripe=mesh(new THREE.CylinderGeometry(w*0.285,w*0.285,L*0.04,10),noseRed,0,-w*0.28,L*0.05,false);podStripe.rotation.x=Math.PI/2;pg.add(podStripe);}
      }else{
        const isArh=rk==='arh';
        const rBody=mesh(new THREE.CylinderGeometry(w*0.145,w*0.145,L*(isAtgm?0.62:0.72),10),isArh?alloy:steel,0,-w*0.28,-L*0.10,false);rBody.rotation.x=Math.PI/2;pg.add(rBody);
        const band=mesh(new THREE.CylinderGeometry(w*0.155,w*0.155,L*0.06,10),brass,0,-w*0.28,-L*0.32,false);band.rotation.x=Math.PI/2;pg.add(band);
        const nose=mesh(new THREE.ConeGeometry(w*0.145,L*0.20,9),isArh?glowCyan:isAtgm?opticGreen:noseRed,0,-w*0.28,-L*0.52,false);nose.rotation.x=-Math.PI/2;pg.add(nose);
        if(!isAtgm){const seeker=mesh(new THREE.SphereGeometry(w*0.095,8,6),isArh?glowCyan:noseRed,0,-w*0.28,-L*0.46,false);pg.add(seeker);}
        else{const lcu=mesh(new THREE.BoxGeometry(w*0.17,w*0.12,L*0.14),dark,0,-w*0.04,-L*0.24,false);pg.add(lcu);const beam=mesh(new THREE.CylinderGeometry(w*0.02,w*0.02,L*0.26,5),opticGreen,0,-w*0.04,-L*0.46,false);beam.rotation.x=Math.PI/2;pg.add(beam);}
        for(const rFin of[0,Math.PI/2]){
          const fin=mesh(new THREE.BoxGeometry(w*0.50,w*0.035,L*0.15),dark,0,-w*0.28,L*0.18,false);fin.rotation.z=rFin;pg.add(fin);
          const canard=mesh(new THREE.BoxGeometry(w*0.34,w*0.025,L*0.08),alloy,0,-w*0.28,-L*0.38,false);canard.rotation.z=rFin+Math.PI/4;pg.add(canard);
        }
        const nozzle=mesh(new THREE.SphereGeometry(w*0.085,6,6),solidMaterial(0x111111,{emissive:0xff7722,emissiveI:1.5}),0,-w*0.28,L*0.24,false);pg.add(nozzle);
        const stripe=mesh(new THREE.CylinderGeometry(w*0.15,w*0.15,L*0.04,10),isArh?glowCyan:noseRed,0,-w*0.28,L*0.12,false);stripe.rotation.x=Math.PI/2;pg.add(stripe);
        if(isAtgm){const wire2=mesh(new THREE.CylinderGeometry(w*0.012,w*0.012,L*0.50,4),dark,0,-w*0.28,L*0.34,false);wire2.rotation.x=Math.PI/2;pg.add(wire2);}
        if(rk==='missile'){const dome2=mesh(new THREE.SphereGeometry(w*0.11,9,7),noseRed,0,-w*0.28,-L*0.46,false);pg.add(dome2);}
      }
      reg(s<0?'left':'right',pg,0.38);
    }
  }

  // === 5. ФИКСИРОВАННЫЕ СТВОЛЫ ДЛЯ СНАЙПЕРОВ/НОЧНЫХ (соединены общей аркой над спиной!) ===
  if(pylonGunKind&&pylonGunKind!=='bomb'&&pylonGunKind!=='cluster'&&pylonGunKind!=='mine'){
    const gunMount=new THREE.Group();gunMount.name='gunMount';g.add(gunMount);
    const pk=pylonGunKind;
    const gx=hullR*1.12,gy=hullR*0.72;
    const dorsalBridge=mesh(new THREE.BoxGeometry(gx*2.05,hullR*0.13,L*0.20),steel,0,gy-hullR*0.14,-L*0.02,false);gunMount.add(dorsalBridge);
    const centerStem=mesh(new THREE.BoxGeometry(hullR*0.28,gy-hullR*0.18,hullR*0.30),dark,0,(gy-hullR*0.14)*0.5+hullR*0.10,0,false);gunMount.add(centerStem);
    reg('top',dorsalBridge,0.22);reg('top',centerStem,0.16);
    for(const s of[-1,1]){
      const fg=new THREE.Group();fg.position.set(s*gx,gy,-L*0.02);gunMount.add(fg);
      const pyl=mesh(new THREE.BoxGeometry(hullR*0.18,hullR*0.58,hullR*0.55),dark,0,-hullR*0.28,0,false);fg.add(pyl);
      const shoe=mesh(new THREE.BoxGeometry(w*0.26,w*0.12,L*0.40),alloy,0,-w*0.10,-L*0.08,false);fg.add(shoe);
      if(pk==='rail'||pk==='slug'){
        const breech=mesh(new THREE.BoxGeometry(w*0.32,w*0.30,L*0.36),dark,0,w*0.06,-L*0.04,false);fg.add(breech);
        const barrel=mesh(new THREE.CylinderGeometry(w*0.06,w*0.07,L*0.76,8),steel,0,w*0.06,-L*0.48,false);barrel.rotation.x=Math.PI/2;fg.add(barrel);
        const core=mesh(new THREE.CylinderGeometry(w*0.035,w*0.035,L*0.64,6),glowCyan,0,w*0.06,-L*0.44,false);core.rotation.x=Math.PI/2;fg.add(core);
        const scope=mesh(new THREE.CylinderGeometry(w*0.075,w*0.06,L*0.32,8),dark,0,w*0.30,-L*0.08,false);scope.rotation.x=Math.PI/2;fg.add(scope);
        const lens=mesh(new THREE.CircleGeometry(w*0.06,8),opticGreen,0,w*0.30,-L*0.25,false);lens.rotation.y=Math.PI;fg.add(lens);
      }else if(pk==='burst'||pk==='rapid'||pk==='flak'){
        const rec=mesh(new THREE.BoxGeometry(w*0.34,w*0.30,L*0.36),dark,0,w*0.04,-L*0.04,false);fg.add(rec);
        const nB=pk==='rapid'?3:(pk==='flak'?2:1);
        for(let b=0;b<nB;b++){const barrel=mesh(new THREE.CylinderGeometry(w*0.05,w*0.06,L*0.62,7),steel,(nB>1?(b-(nB-1)/2)*w*0.11:0),w*0.06,-L*0.44,false);barrel.rotation.x=Math.PI/2;fg.add(barrel);}
        const drum=mesh(new THREE.CylinderGeometry(w*0.18,w*0.18,L*0.13,10),steel,0,-w*0.16,L*0.08,false);drum.rotation.z=Math.PI/2;fg.add(drum);
        const sight=mesh(new THREE.CylinderGeometry(w*0.06,w*0.06,L*0.16,8),opticGreen,0,w*0.26,-L*0.06,false);sight.rotation.x=Math.PI/2;fg.add(sight);
      }else{
        const pod=mesh(new THREE.BoxGeometry(w*0.36,w*0.28,L*0.34),dark,0,w*0.02,-L*0.04,false);fg.add(pod);
        const eye=mesh(new THREE.SphereGeometry(w*0.10,8,6),pk==='emp'?solidMaterial(0x111111,{emissive:0x66d9ff,emissiveI:1.8}):opticGreen,0,w*0.02,-L*0.24,false);fg.add(eye);
      }
      reg(s<0?'left':'right',fg,0.36);
    }
  }

  // ЛТЦ-блоки на общей задней раме
  if((spec.flares||0)>0){
    for(const s of[-1,1]){
      const disp=mesh(new THREE.BoxGeometry(hullR*0.22,hullR*0.14,L*0.18),dark,s*hullR*0.36,hullR*0.10,L*0.12,false);
      disp.rotation.y=s*-0.22;cradle.add(disp);
    }
  }
  return g;
}

export function buildBird(spec,factionId='ru',{detail=1}={}){
  const an=spec.anat;
  const mats={
    body:featherMaterial(spec.colors.body,{irid:an.irid||0}),
    wing:featherMaterial(spec.colors.wing,{irid:an.irid||0}),
    head:featherMaterial(spec.colors.head),
    tail:featherMaterial(spec.colors.tail,{irid:an.irid?0.6:0}),
    belly:featherMaterial(spec.colors.belly),
    beak:solidMaterial(an.beak==='pouch'?0xe87e2e:an.beak==='short'?0xd86a2e:an.yellowBeak?0xe8ba2a:0x2a2b30,{rough:.4}),
    pouch:solidMaterial(0xe8a060,{rough:.68}),
    leg:solidMaterial(an.beak==='swan'?0x2a2c30:0xc8a03c,{rough:.75}),
    dark:solidMaterial(0x1a1b1f,{rough:.5}),
    eye:solidMaterial(an.owl===1?0xe86c16:0x0b0b0e,{rough:.12,emissive:an.owl===1?0xff7a12:(an.night?0xffcc33:0x000000),emissiveI:an.owl===1?0.75:(an.night?2.2:0)}),
  };
  const root=new THREE.Group();
  const len=spec.len;
  const bodyR=len*0.21*(an.bulk||1);
  const bodyY=an.leg+bodyR*0.86;
  const bodyPivot=new THREE.Group();bodyPivot.position.set(0,bodyY,len*0.06);root.add(bodyPivot);

  const body=mesh(latheBody(len,bodyR,an.plump?1.12:1),mats.body);bodyPivot.add(body);
  const belly=mesh(new THREE.SphereGeometry(bodyR*0.86,16,12),mats.belly,0,-bodyR*0.22,-len*0.08);
  belly.scale.set(an.plump?0.96:0.86,an.plump?0.78:0.68,1.95);bodyPivot.add(belly);

  // Шея + Голова строго связаны геометрией кривой (у сов шея короткая и массивная)!
  const neckPivot=new THREE.Group();neckPivot.position.set(0,bodyR*(an.owl?0.36:0.28),-len*(an.owl?0.30:0.36));bodyPivot.add(neckPivot);
  const neckLen=an.neck*len*(spec.id==='zhuravl'?1.45:spec.id==='lebed'?1.65:an.owl?0.68:1);
  const headR=len*0.165*(an.owl?1.32:an.disc?1.2:1)*(an.headScale||1);
  const neckRise=neckLen*(an.swanNeck?0.85:an.owl?0.52:0.70);
  const neckAdv=neckLen*(an.swanNeck?0.36:an.owl?0.35:0.54);
  const neckMat=(spec.id==='zhuravl'||spec.id==='lebed')?mats.body:mats.head;
  const skullMat=(spec.id==='zhuravl')?mats.body:mats.head;
  const neckMesh=buildCurvedNeck(neckRise,neckAdv,bodyR*(an.owl?0.78:0.56),headR*(an.owl?0.82:0.64),!!an.swanNeck,neckMat);
  neckPivot.add(neckMesh);

  if(an.iridNeck){
    const ring=mesh(new THREE.TorusGeometry(bodyR*0.56,bodyR*0.16,8,16),solidMaterial(0x1e8a5c,{rough:.35,metal:.55}),0,neckRise*0.4,-neckAdv*0.35,false);
    ring.rotation.x=Math.PI/2-0.3;neckPivot.add(ring);
  }
  if(an.gularRed){
    const sac=mesh(new THREE.SphereGeometry(headR*0.75,12,10),solidMaterial(0xd82828,{rough:.45}),0,neckRise*0.35,-neckAdv*0.48,false);
    sac.scale.set(0.95,1.25,1.1);neckPivot.add(sac);
  }
  if(an.gorget){
    const gor=mesh(new THREE.ConeGeometry(headR*0.68,headR*0.75,8),solidMaterial(0xd82068,{rough:.25,metal:.65,emissive:0x6e0a2a,emissiveI:0.45}),0,neckRise*0.72,-neckAdv*0.7,false);
    gor.rotation.x=Math.PI-0.4;neckPivot.add(gor);
  }
  if(an.hackles){
    for(let i=-2;i<=2;i++){
      const hk=mesh(new THREE.ConeGeometry(headR*0.2,headR*0.65,6),mats.head,i*headR*0.22,neckRise*0.55,-neckAdv*0.55,false);
      hk.rotation.x=Math.PI-0.45;neckPivot.add(hk);
    }
  }

  if((FACTIONS[factionId]||{}).gear==='shemag'){
    const scarf=mesh(new THREE.TorusGeometry(bodyR*0.52,bodyR*0.18,8,16),
      new THREE.MeshStandardMaterial({map:shemagTexture(),roughness:.92,transparent:false}),0,neckRise*0.18,-neckAdv*0.15,false);
    scarf.rotation.x=Math.PI/2-0.35;neckPivot.add(scarf);
  }

  const headPivot=new THREE.Group();headPivot.position.set(0,neckRise,-neckAdv);neckPivot.add(headPivot);
  const head=mesh(new THREE.SphereGeometry(headR,18,14),skullMat);
  if(an.owl)head.scale.set(1.36,1.12,0.92); // широкий круглый совиный череп без вытянутого клюва-морды
  else head.scale.set(an.disc?1.22:0.9,an.disc?1.1:0.86,1.22);
  headPivot.add(head);
  if(spec.id==='zhuravl'){
    const crown=mesh(new THREE.SphereGeometry(headR*0.62,12,8,0,Math.PI*2,0,Math.PI*0.45),mats.head,0,headR*0.48,0,false);
    crown.scale.set(0.85,0.7,1.1);headPivot.add(crown);
  }
  if(an.comb){
    const cb=mesh(new THREE.BoxGeometry(headR*0.22,headR*0.44,headR*0.65),solidMaterial(0xb83838,{rough:.55}),0,headR*0.92,-headR*0.1,false);
    headPivot.add(cb);
  }
  if(an.napeTuft){
    const nt=mesh(new THREE.ConeGeometry(headR*0.25,headR*0.8,7),mats.head,0,headR*0.5,headR*0.85,false);
    nt.rotation.x=Math.PI/2+0.4;headPivot.add(nt);
  }
  if(an.redFace){
    for(const s of[-1,1]){
      const rf=mesh(new THREE.SphereGeometry(headR*0.36,8,6),solidMaterial(0xd84622,{rough:.6}),s*headR*0.65,headR*0.12,-headR*0.52,false);
      rf.scale.set(0.5,0.65,1.15);headPivot.add(rf);
    }
  }

  if(an.disc){
    for(const s of[-1,1]){
      const d=mesh(new THREE.SphereGeometry(headR*0.66,14,10),mats.belly,s*headR*0.45,headR*0.06,-headR*0.62,false);
      d.scale.set(1.05,1.08,0.34);headPivot.add(d);
      const rim=mesh(new THREE.TorusGeometry(headR*0.58,headR*0.075,7,18),mats.tail,s*headR*0.45,headR*0.06,-headR*0.72,false);
      headPivot.add(rim);
    }
  }
  if(an.mask){
    for(const s of[-1,1]){
      const m=mesh(new THREE.BoxGeometry(headR*0.42,headR*0.26,headR*1.05),mats.dark,s*headR*0.76,headR*0.14,-headR*0.24,false);
      headPivot.add(m);
    }
  }

  // Глаза + надбровья (у сов большие бинокулярные глаза спереди с оранжевым зрачком/радужкой!)
  for(const s of[-1,1]){
    const eyeR=an.owl?headR*0.28:Math.min(headR*0.24,Math.max(headR*0.14,headR*(an.eye?an.eye/len*3.8:0.20)));
    const ex=an.owl?s*headR*0.44:s*headR*0.66;
    const ey=an.owl?headR*0.14:headR*0.20;
    const ez=an.owl?-headR*0.78:-headR*0.52;
    const eye=mesh(new THREE.SphereGeometry(eyeR,10,8),mats.eye,ex,ey,ez,false);
    headPivot.add(eye);
    if(an.owl){
      const pupil=mesh(new THREE.SphereGeometry(eyeR*0.52,8,6),mats.dark,ex,ey,ez-eyeR*0.55,false);
      headPivot.add(pupil);
    }
    const glint=mesh(new THREE.SphereGeometry(eyeR*0.28,6,5),solidMaterial(0xffffff,{emissive:0xffffff,emissiveI:2.2}),ex+s*eyeR*0.15,ey+eyeR*0.2,ez-eyeR*0.78,false);
    headPivot.add(glint);
    if((an.brow||an.beak==='hook')&&!an.owl){
      const brow=mesh(new THREE.BoxGeometry(headR*0.46,headR*0.12,headR*0.48),mats.head,s*headR*0.60,headR*0.44,-headR*0.46,false);
      brow.rotation.z=s*-0.35;brow.rotation.y=s*0.25;headPivot.add(brow);
    }
    if(an.earTufts){
      const tuft=new THREE.Group();
      for(let i=0;i<3;i++){
        const f=new THREE.Mesh(featherGeometry(headR*1.15,headR*0.24),mats.tail);
        f.rotation.z=Math.PI/2-s*(0.52+i*0.14);f.rotation.y=-s*0.2;f.castShadow=false;tuft.add(f);
      }
      tuft.position.set(s*headR*0.62,headR*0.74,-headR*0.1);headPivot.add(tuft);
    }
  }

  const beak=buildBeak(spec,mats,headR);beak.position.set(0,-headR*0.08,-headR*(an.owl?0.74:0.88));headPivot.add(beak);

  let crest=null;
  if(an.crest){
    crest=new THREE.Group();crest.position.set(0,headR*0.76,headR*0.15);
    const n=an.crest===3?7:6;
    for(let i=0;i<n;i++){
      const f=new THREE.Mesh(featherGeometry(headR*(an.crest===3?1.55:1.35),headR*0.24),an.crest===3?mats.tail:solidMaterial(0xffd94d,{rough:.75}));
      f.rotation.z=Math.PI/2-0.38+(i-(n-1)/2)*0.2;f.rotation.y=-Math.PI/2+(i-(n-1)/2)*0.16;f.castShadow=false;
      crest.add(f);
    }
    headPivot.add(crest);
  }
  if(an.ruff){
    const r=mesh(new THREE.TorusGeometry(headR*1.15,headR*0.38,9,18),mats.belly,0,neckRise*0.15,-neckAdv*0.15);
    r.rotation.x=Math.PI/2-0.35;neckPivot.add(r);
  }
  headPivot.add(buildHeadGear(factionId,headR,spec));

  const hullR=bodyR*(an.plump?1.12:1);
  // Хвост (+Z назад!) + верхние и нижние кроющие корня хвоста
  const tailPivot=new THREE.Group();tailPivot.position.set(0,bodyR*0.08,len*0.44);bodyPivot.add(tailPivot);
  tailPivot.add(buildTail(spec,mats));
  for(const dy of[0.06,-0.05]){
    for(let i=-2;i<=2;i++){
      const cf=new THREE.Mesh(featherGeometry(len*0.18,len*0.055),dy>0?mats.body:mats.belly);
      cf.position.set(i*len*0.032,dy*len,0);
      cf.rotation.y=-Math.PI/2+i*0.11;cf.castShadow=false;tailPivot.add(cf);
    }
  }

  // Крылья: объёмный аэродинамический профиль + наплечные перья + ОЗ сверху и снизу + АНО
  const facInfo=FACTIONS[factionId]||FACTIONS.ru;
  const navMatL=solidMaterial(0x111111,{emissive:0xff2a2a,emissiveI:1.7});
  const navMatR=solidMaterial(0x111111,{emissive:0x22ff66,emissiveI:1.7});
  const tipStripeMat=solidMaterial(facInfo.accent,{rough:.55,metal:.2,emissive:facInfo.accent,emissiveI:0.25});
  function wing(side){
    const rootW=new THREE.Group();rootW.position.set(side*hullR*0.82,bodyR*0.40,-len*0.12);bodyPivot.add(rootW);
    const innerLen=Math.max(0.06,spec.span*(an.innerLen?0.34:0.41));
    const outerLen=Math.max(0.06,spec.span*0.5-innerLen);
    const chord=len*0.38*(an.chordScale||1);

    const panel=wingFoil(innerLen,chord,len*0.045,mats.wing,side);
    rootW.add(panel);

    const covert=wingFoil(innerLen*0.78,chord*0.52,len*0.032,an.scapularWhite?mats.belly:mats.body,side);
    covert.position.set(0,len*0.018,-chord*0.16);rootW.add(covert);

    // Плечевые перьевые щитки, плотно перекрывающие стык крыла и корпуса
    for(let k=0;k<3;k++){
      const sf=new THREE.Mesh(featherGeometry(chord*0.62,len*0.08),mats.body);
      sf.position.set(side*(0.02+k*innerLen*0.11),len*0.024,-chord*0.05+k*chord*0.08);
      sf.rotation.y=-Math.PI/2+side*(0.16+k*0.06);sf.castShadow=false;rootW.add(sf);
    }

    // Верхние и нижние опознавательные знаки фракции прямо на крыльях
    const markSize=Math.min(chord*0.62,innerLen*0.42);
    if(markSize>0.03){
      const topMark=factionMarkMesh(factionId,facInfo.color,markSize);
      topMark.rotation.x=-Math.PI/2;
      topMark.position.set(side*innerLen*0.54,len*0.030,chord*0.02);
      rootW.add(topMark);
      const botMark=factionMarkMesh(factionId,facInfo.color,markSize);
      botMark.rotation.x=Math.PI/2;
      botMark.position.set(side*innerLen*0.54,-len*0.028,chord*0.02);
      rootW.add(botMark);
    }

    // Вторые маховые вдоль задней кромки (назад к +Z)
    const secN=Math.max(4,Math.round(an.inner||5));
    for(let i=0;i<secN;i++){
      const t=i/(secN-1);
      const f=new THREE.Mesh(featherGeometry(chord*0.72,len*0.085),mats.wing);
      f.position.set(side*(0.05+t*innerLen*0.88),-len*0.006,chord*0.24+t*chord*0.08);
      f.rotation.y=-Math.PI/2+(side>0?0.12:-0.12);
      f.castShadow=false;rootW.add(f);
    }

    const outer=new THREE.Group();outer.position.set(side*innerLen,0,chord*0.14);rootW.add(outer);
    const primPanel=wingFoil(outerLen*0.62,chord*0.58,len*0.03,mats.wing,side);
    outer.add(primPanel);

    // Полоса фракции + аэронавигационный огонь на законцовке крыла
    const tipBand=mesh(new THREE.BoxGeometry(outerLen*0.11,len*0.028,chord*0.46),tipStripeMat,side*outerLen*0.52,len*0.005,chord*0.02,false);
    outer.add(tipBand);
    const navLight=mesh(new THREE.SphereGeometry(Math.max(0.008,len*0.022),7,5),side<0?navMatL:navMatR,side*outerLen*0.60,len*0.004,-chord*0.16,false);
    outer.add(navLight);

    const primN=Math.max(5,Math.round(an.outer||7));
    for(let i=0;i<primN;i++){
      const t=i/(primN-1);
      const fl=outerLen*(0.65+t*0.48);
      const f=new THREE.Mesh(featherGeometry(fl,len*0.088),i<2?mats.tail:mats.wing);
      f.position.set(side*outerLen*0.18,-0.008*i,t*chord*0.16);
      f.rotation.y=side>0?(-0.14-t*0.62):(Math.PI+0.14+t*0.62);
      f.castShadow=false;outer.add(f);
    }
    return {rootW,outer,innerLen,outerLen};
  }
  const lw=wing(-1),rw=wing(1);

  // Артикулированный верхний узел роборуки на спине (ровно по hullR!)
  const mount=new THREE.Group();mount.position.set(0,hullR*0.92,len*0.01);bodyPivot.add(mount);

  const equip=buildEquipment(factionId,mats,spec,hullR);bodyPivot.add(equip);

  const legs=[];
  for(const s of[-1,1]){
    const leg=buildLeg(s,spec,mats);
    leg.hip.position.set(s*bodyR*0.48,bodyY-bodyR*0.32,len*0.08);
    root.add(leg.hip);legs.push(leg);
  }

  root.userData={spec,factionId,bodyR:hullR,bodyY,mount,mats};
  return {
    root,spec,factionId,
    parts:{bodyPivot,neckPivot,headPivot,tailPivot,
      lwRoot:lw.rootW,lwOuter:lw.outer,rwRoot:rw.rootW,rwOuter:rw.outer,
      legs,crest,pouch:beak.userData.pouch||null,equip,mount,beak},
    mats,
    setWeapon(kind,rocketKind=null,animate=true){
      const disposeDeep=(o)=>{o.traverse(n=>{if(n.geometry)n.geometry.dispose();});};
      while(mount.children.length){const c=mount.children[0];mount.remove(c);disposeDeep(c);}
      const built=buildWeaponMount(kind,spec,mats,rocketKind);
      built.userData.swapT=animate?0:undefined;
      mount.add(built);
    }
  };
}
