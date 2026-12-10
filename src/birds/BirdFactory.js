import * as THREE from 'three';
import { featherMaterial,solidMaterial,featherGeometry,shemagTexture,factionMarkMesh,legTagTexture } from './FeatherMaterial.js';
import { FACTIONS, BIRDS } from './BirdSpecs.js';

function mesh(geo,mat,x=0,y=0,z=0,shadow=true){
  const m=new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);
  if(shadow){m.castShadow=true;}
  m.receiveShadow=true;
  return m;
}

function latheBody(len,r,bulk){
  const pts=[];
  const prof=[
    [0.001,-0.52],[0.24,-0.46],[0.52,-0.34],[0.84,-0.16],[1.0,0.04],
    [0.95,0.22],[0.72,0.38],[0.42,0.48],[0.16,0.54],[0.001,0.56]
  ];
  for(const [pr,py] of prof)pts.push(new THREE.Vector2(Math.max(0.001,pr*r*bulk),py*len));
  const g=new THREE.LatheGeometry(pts,22);
  g.rotateX(-Math.PI/2);
  g.scale(0.95,0.94,1);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i),y=p.getY(i);
    if(z<0&&y<0)p.setY(i,y*(1+(-z/len)*0.22));
  }
  g.computeVertexNormals();
  return g;
}

function wingFoil(spanLen,chord,thick,mat,side){
  const g=new THREE.BoxGeometry(spanLen,thick,chord,6,1,3);
  g.translate(side*spanLen/2,0,0);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),t=Math.abs(x)/Math.max(spanLen,0.001);
    const z=p.getZ(i),y=p.getY(i);
    const zn=z/(chord*0.5);
    const taper=1-t*0.42;
    const edgeThick=zn<0?(1-0.25*Math.abs(zn)):Math.max(0.18,1-zn*0.82);
    const sweep=t*chord*0.24;
    p.setZ(i,z*taper+sweep);
    p.setY(i,y*edgeThick*(1-t*0.45)+Math.sin(t*Math.PI)*thick*0.35+(zn<0.1&&zn>-0.6?thick*0.18:0));
  }
  g.computeVertexNormals();
  const m=new THREE.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;
  return m;
}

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
    f.rotation.y=-Math.PI/2+ang;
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

// === ДЕТАЛИЗИРОВАННАЯ ЛАПА С ВОЕННЫМ ОРНИТОЛОГИЧЕСКИМ КОЛЬЦОМ И ЖЕТОНОМ НА ЛЕВОЙ ЦЕВКЕ ===
function buildLeg(side,spec,mats,factionId='wagner'){
  const fac=FACTIONS[factionId]||FACTIONS.wagner;
  const hip=new THREE.Group();
  const L=spec.len;
  const legLen=Math.max(L*0.22,spec.anat.leg);
  const thighLen=legLen*0.45,shinLen=legLen*0.55;
  const thigh=mesh(new THREE.CylinderGeometry(L*0.056,L*0.038,thighLen,8),mats.belly);
  thigh.position.y=-thighLen/2;hip.add(thigh);
  const cuff=mesh(new THREE.SphereGeometry(L*0.054,8,6),mats.body,0,-thighLen*0.38,0,false);
  cuff.scale.set(1.05,1.25,1.05);hip.add(cuff);
  const knee=new THREE.Group();knee.position.y=-thighLen;hip.add(knee);
  const kneeGuard=mesh(new THREE.BoxGeometry(L*0.048,L*0.052,L*0.052),mats.dark,0,0,-L*0.012,false);
  knee.add(kneeGuard);
  const shinMat=spec.anat.featherLegs?mats.belly:mats.leg;
  const shin=mesh(new THREE.CylinderGeometry(L*0.030,L*0.022,shinLen,8),shinMat);
  shin.position.y=-shinLen/2;knee.add(shin);

  // Наголенный тактический щиток спереди цевки
  const greave=mesh(new THREE.BoxGeometry(L*0.036,shinLen*0.48,L*0.022),mats.dark,0,-shinLen*0.34,-L*0.020,false);
  knee.add(greave);

  // Анодированное кольцо + транспондер + армейский металлический жетон, плотно закреплённый на лапе!
  const brassM=solidMaterial(0xc89a32,{rough:.3,metal:.84});
  const alloyM=solidMaterial(0xb4bec9,{rough:.28,metal:.82});
  const accentM=solidMaterial(fac.accent,{rough:.42,metal:.62});
  const ringY=-shinLen*0.72;
  const ringR=Math.max(L*0.029,0.012);
  const tarsusCollet=mesh(new THREE.CylinderGeometry(ringR,ringR*1.04,Math.max(L*0.042,shinLen*0.18),12),accentM,0,ringY,0,false);
  knee.add(tarsusCollet);
  const rimTop=mesh(new THREE.TorusGeometry(ringR*1.02,ringR*0.16,6,14),alloyM,0,ringY+shinLen*0.08,0,false);
  rimTop.rotation.x=Math.PI/2;knee.add(rimTop);

  if(side<0){
    // Левая лапа: GPS-транспондер с микро-маячком + навесной армейский жетон с гравировкой на ушке!
    const eyelet=mesh(new THREE.TorusGeometry(ringR*0.34,ringR*0.12,6,10),brassM,-ringR*1.05,ringY,-ringR*0.22,false);
    eyelet.rotation.y=Math.PI/2;knee.add(eyelet);
    const bIdx=Math.max(0,BIRDS.findIndex(b=>b.id===spec.id));
    const birdCode=String(bIdx+1).padStart(2,'0');
    const tagTex=legTagTexture(birdCode,fac.unitShort||fac.short,fac.color);
    const tagPivot=new THREE.Group();
    tagPivot.position.set(-ringR*1.28,ringY-shinLen*0.03,-ringR*0.16);
    tagPivot.rotation.z=0.16;tagPivot.rotation.y=-0.22;
    const tagW=Math.max(L*0.044,shinLen*0.22),tagH=Math.max(L*0.064,shinLen*0.32);
    const tagBody=mesh(new THREE.BoxGeometry(tagW*0.18,tagH,tagW),alloyM,0,-tagH*0.52,0,false);
    tagPivot.add(tagBody);
    const faceMat=new THREE.MeshStandardMaterial({map:tagTex,roughness:.35,metalness:.5,polygonOffset:true,polygonOffsetFactor:-2});
    const tagFace=new THREE.Mesh(new THREE.PlaneGeometry(tagW,tagH),faceMat);
    tagFace.position.set(-tagW*0.10,-tagH*0.52,0);tagFace.rotation.y=-Math.PI/2;
    tagPivot.add(tagFace);
    const gpsPod=mesh(new THREE.BoxGeometry(ringR*0.85,ringR*1.3,ringR*0.95),mats.dark,ringR*0.95,ringY,0,false);
    knee.add(gpsPod);
    const gpsLed=mesh(new THREE.SphereGeometry(ringR*0.25,6,5),solidMaterial(0x111111,{emissive:fac.accent,emissiveI:1.8}),ringR*1.40,ringY,0,false);
    knee.add(gpsLed);
    knee.add(tagPivot);
  }else{
    // Правая лапа: национальный шнуровой манжет / ремешок опутенки и шпорная скоба!
    const wrapBand=mesh(new THREE.TorusGeometry(ringR*1.08,ringR*0.22,6,14),accentM,0,ringY-shinLen*0.10,0,false);
    wrapBand.rotation.x=Math.PI/2;knee.add(wrapBand);
    const clasp=mesh(new THREE.BoxGeometry(ringR*0.6,ringR*1.1,ringR*1.4),brassM,ringR*0.95,ringY,ringR*0.2,false);
    knee.add(clasp);
    const spur=mesh(new THREE.ConeGeometry(L*0.015,L*0.065,5),brassM,0,-shinLen*0.58,ringR*1.1,false);
    spur.rotation.x=Math.PI/2+0.32;knee.add(spur);
  }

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
  const cereColor=isRaptor?(spec.anat.owl?0x262426:0xd8b040):spec.anat.beak==='parrot'?0x2a2a30:spec.anat.beak==='crow'?0x16181e:0x4a4a4e;
  const cere=mesh(new THREE.SphereGeometry(headR*0.36,10,8),solidMaterial(cereColor,{rough:.5}),0,headR*0.04,-headR*0.04,false);
  cere.scale.set(0.85,0.75,0.9);g.add(cere);

  if(spec.anat.owl){
    const ob=mesh(new THREE.ConeGeometry(headR*0.24,headR*0.52,7),mats.dark,0,-headR*0.1,-headR*0.24,false);
    ob.rotation.x=-Math.PI/2+0.68;ob.scale.set(0.68,1,0.85);g.add(ob);
  }else if(spec.anat.beak==='parrot'){
    const upper=mesh(new THREE.SphereGeometry(headR*0.38,10,9),mats.dark,0,headR*0.02,-headR*0.24,false);
    upper.scale.set(0.65,0.95,1.25);g.add(upper);
    const tip=mesh(new THREE.ConeGeometry(headR*0.18,headR*0.42,7),mats.dark,0,-headR*0.22,-headR*0.52,false);
    tip.rotation.x=Math.PI-0.25;tip.scale.x=0.65;g.add(tip);
  }else if(spec.anat.beak==='swan'){
    const bill=mesh(new THREE.BoxGeometry(headR*0.42,headR*0.22,beakLen*1.25),solidMaterial(0xe86c22,{rough:.42}),0,-headR*0.02,-beakLen*0.58,false);
    g.add(bill);
    const tip=mesh(new THREE.SphereGeometry(headR*0.16,8,6),mats.dark,0,-headR*0.04,-beakLen*1.2,false);g.add(tip);
    const knob=mesh(new THREE.SphereGeometry(headR*0.26,9,7),mats.dark,0,headR*0.16,-headR*0.1,false);
    knob.scale.set(0.85,0.95,0.9);g.add(knob);
  }else if(spec.anat.beak==='crow'){
    const upper=mesh(new THREE.ConeGeometry(headR*0.36,beakLen*1.28,8),mats.dark,0,0,-beakLen*0.62,false);
    upper.rotation.x=-Math.PI/2+0.05;upper.scale.set(0.76,1,1.08);g.add(upper);
    const bristle=mesh(new THREE.BoxGeometry(headR*0.48,headR*0.18,headR*0.44),mats.dark,0,headR*0.1,-headR*0.18,false);g.add(bristle);
  }else if(isRaptor){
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

// === ЧИСТАЯ ЭКИПИРОВКА ПТИЦЫ: УДАЛЕНЫ РАЗБРОСАННЫЕ НАКЛЕЙКИ-ЖЕТОНЫ, ВСТРОЕННЫЙ МЕДАЛЬОН И 12 НАЦИОНАЛЬНЫХ СИЛУЭТОВ ===
function buildEquipment(factionId,mats,spec,hullR){
  const fac=FACTIONS[factionId]||FACTIONS.wagner;
  const g=new THREE.Group();
  const dark=solidMaterial(0x22252b,{rough:.82,metal:.2});
  const pouchMat=solidMaterial(fac.sheet,{rough:.9});
  const steelM=solidMaterial(0x5a6270,{rough:.3,metal:.84});
  const brassM=solidMaterial(0xc89a32,{rough:.32,metal:.8});
  const accentM=solidMaterial(fac.accent,{rough:.45,metal:.5});
  const L=spec.len;
  const r=hullR;

  // Контурный разгрузочный жилет + плечевые лямки + передняя бронеплита со встроенным фонарём
  const vest=mesh(new THREE.CylinderGeometry(r*1.04,r*0.98,L*0.26,16),dark,0,-r*0.04,-L*0.13);
  vest.rotation.x=Math.PI/2;vest.scale.set(1.01,1,0.92);g.add(vest);
  for(const s of[-1,1]){
    const sling=mesh(new THREE.BoxGeometry(r*0.18,r*0.10,L*0.42),pouchMat,s*r*0.46,r*0.72,-L*0.06,false);
    sling.rotation.z=s*-0.28;sling.rotation.x=0.18;g.add(sling);
  }
  const chestArmor=mesh(new THREE.BoxGeometry(r*0.86,r*0.48,L*0.12),dark,0,-r*0.18,-L*0.28,false);
  chestArmor.rotation.x=-0.22;g.add(chestArmor);
  const chestPlate=mesh(new THREE.BoxGeometry(r*0.64,r*0.32,L*0.045),steelM,0,-r*0.18,-L*0.34,false);
  chestPlate.rotation.x=-0.22;g.add(chestPlate);
  // Аккуратный щиток-эмблема на грудной плите (БЕЗ висящих плоских наклеек!)
  const chestMed=mesh(new THREE.CylinderGeometry(r*0.16,r*0.18,L*0.03,12),brassM,0,-r*0.18,-L*0.36,false);
  chestMed.rotation.x=Math.PI/2-0.22;g.add(chestMed);
  const noseLamp=mesh(new THREE.SphereGeometry(r*0.09,8,6),solidMaterial(0x111111,{emissive:fac.accent,emissiveI:1.7}),0,-r*0.56,-L*0.29,false);
  g.add(noseLamp);

  for(let i=-1;i<=1;i++){
    const pouch=mesh(new THREE.BoxGeometry(r*0.32,r*0.36,r*0.20),pouchMat,i*r*0.38,-r*0.58,-L*0.20,false);
    g.add(pouch);
  }
  const bellyPlate=mesh(new THREE.BoxGeometry(r*0.74,r*0.09,L*0.34),dark,0,-r*0.95,-L*0.02,false);g.add(bellyPlate);
  const bellyBuckle=mesh(new THREE.BoxGeometry(r*0.36,r*0.11,L*0.10),brassM,0,-r*0.98,-L*0.06,false);g.add(bellyBuckle);
  const ventFin=mesh(new THREE.BoxGeometry(r*0.08,r*0.14,L*0.22),steelM,0,-r*0.92,L*0.24,false);g.add(ventFin);
  const pack=mesh(new THREE.BoxGeometry(r*0.66,r*0.38,L*0.18),dark,0,r*0.90,L*0.22);g.add(pack);
  const tailBeacon=mesh(new THREE.SphereGeometry(r*0.08,7,6),solidMaterial(0x111111,{emissive:0xff3322,emissiveI:2.0}),0,r*1.04,L*0.31,false);
  g.add(tailBeacon);

  // ОДИН чёткий опознавательный медальон в металлической оправе на каждом плечевом щитке (без наслоения квадратных жетонов!)
  for(const s of[-1,1]){
    const bezel=mesh(new THREE.CylinderGeometry(r*0.34,r*0.36,r*0.05,16),steelM,s*r*0.99,r*0.16,L*0.06,false);
    bezel.rotation.z=Math.PI/2;g.add(bezel);
    const mark=factionMarkMesh(factionId,fac.color,r*0.60);
    mark.position.set(s*(r*1.02),r*0.16,L*0.06);
    mark.rotation.y=s*Math.PI/2;g.add(mark);
  }

  const CLS_STRIPE={assault:0xff5a3c,interceptor:0x5aa8ff,bomber:0xc9a35c,sniper:0x66ffcc,ew:0x9a6aff,scout:0xffd24d,dive:0xff7ad9,glider:0x7ad0ff,night:0x8a7aff,ground:0xffaa44};
  const stripeMat=solidMaterial(CLS_STRIPE[spec.cls]||fac.accent,{rough:.6,metal:.25,emissive:CLS_STRIPE[spec.cls]||fac.accent,emissiveI:0.35});
  g.add(mesh(new THREE.BoxGeometry(r*1.86,r*0.12,L*0.07),stripeMat,0,r*0.42,L*0.32,false));
  g.add(mesh(new THREE.BoxGeometry(r*1.66,r*0.08,L*0.05),stripeMat,0,r*0.30,L*0.40,false));

  // Классовое снаряжение, прижатое к корпусу
  const addSide=(s,builder)=>{const grp=new THREE.Group();builder(grp,s);g.add(grp);};
  if(spec.cls==='sniper'){
    addSide(1,(grp,s)=>{const rng=mesh(new THREE.CylinderGeometry(r*0.07,r*0.07,L*0.30,8),dark,s*r*0.97,r*0.05,-L*0.16,false);rng.rotation.x=Math.PI/2;grp.add(rng);const lens=mesh(new THREE.CircleGeometry(r*0.05,8),solidMaterial(0x0a2216,{emissive:0x36ff88,emissiveI:1.4}),s*r*0.97,r*0.05,-L*0.32,false);lens.rotation.y=Math.PI;grp.add(lens);});
    addSide(-1,(grp,s)=>{const sup=mesh(new THREE.CylinderGeometry(r*0.09,r*0.09,L*0.26,8),steelM,s*r*0.97,-r*0.10,-L*0.14,false);sup.rotation.x=Math.PI/2;grp.add(sup);const bip=mesh(new THREE.BoxGeometry(r*0.06,r*0.32,L*0.06),dark,s*r*0.99,-r*0.32,-L*0.28,false);bip.rotation.z=s*0.35;grp.add(bip);});
  }else if(spec.cls==='bomber'){
    for(const s of[-1,1])addSide(s,(grp)=>{grp.add(mesh(new THREE.BoxGeometry(r*0.08,r*0.40,L*0.32),steelM,s*r*0.97,-r*0.12,L*0.02,false));const tank=mesh(new THREE.CylinderGeometry(r*0.10,r*0.10,L*0.28,8),brassM,s*r*0.98,r*0.28,L*0.14,false);tank.rotation.x=Math.PI/2;grp.add(tank);});
    const winch=mesh(new THREE.CylinderGeometry(r*0.09,r*0.09,r*0.5,8),dark,0,r*0.98,L*0.06,false);winch.rotation.z=Math.PI/2;g.add(winch);
  }else if(spec.cls==='ew'){
    for(const s of[-1,1])addSide(s,(grp)=>{for(let i=0;i<3;i++){const dip=mesh(new THREE.CylinderGeometry(0.006,0.008,L*0.22,5),steelM,s*r*0.98,r*(0.14+i*0.15),-L*0.10+i*L*0.08,false);dip.rotation.x=Math.PI/2-0.3;grp.add(dip);}grp.add(mesh(new THREE.BoxGeometry(r*0.10,r*0.28,L*0.22),dark,s*r*0.97,-r*0.16,L*0.16,false));});
  }else if(spec.cls==='interceptor'){
    for(const s of[-1,1])addSide(s,(grp)=>{const noz=mesh(new THREE.CylinderGeometry(r*0.10,r*0.13,L*0.12,9),dark,s*r*0.48,-r*0.05,L*0.40,false);noz.rotation.x=Math.PI/2;grp.add(noz);});
    g.add(mesh(new THREE.SphereGeometry(r*0.15,10,8),solidMaterial(0x222a38,{rough:.25,metal:.6,emissive:0x44d8ff,emissiveI:0.7}),0,r*0.48,-L*0.40,false));
  }else if(spec.cls==='scout'){
    g.add(mesh(new THREE.SphereGeometry(r*0.19,10,8),dark,0,-r*0.86,-L*0.22,false));
    const camLens=mesh(new THREE.CircleGeometry(r*0.10,9),solidMaterial(0x0a1a2a,{emissive:0x66ccff,emissiveI:1.6}),0,-r*0.95,-L*0.30,false);camLens.rotation.x=0.7;g.add(camLens);
    g.add(mesh(new THREE.BoxGeometry(r*0.14,r*0.10,L*0.16),steelM,r*0.66,r*0.28,-L*0.30,false));
  }else if(spec.cls==='night'){
    g.add(mesh(new THREE.BoxGeometry(r*0.10,r*0.26,L*0.10),dark,0,r*1.04,-L*0.05,false));
    g.add(mesh(new THREE.SphereGeometry(r*0.11,9,7),solidMaterial(0x1a0a2a,{emissive:0xaa44ff,emissiveI:1.5}),0,r*0.44,-L*0.38,false));
  }else if(spec.cls==='dive'){
    for(const s of[-1,1])addSide(s,(grp)=>{const br=mesh(new THREE.BoxGeometry(r*0.06,r*0.28,L*0.18),steelM,s*r*0.98,r*0.10,L*0.20,false);br.rotation.z=s*0.25;grp.add(br);});
    const weight=mesh(new THREE.SphereGeometry(r*0.15,8,6),dark,0,-r*0.84,L*0.06,false);weight.scale.set(1,1.25,1);g.add(weight);
  }else if(spec.cls==='glider'){
    for(const s of[-1,1])addSide(s,(grp)=>{const boom=mesh(new THREE.CylinderGeometry(0.006,0.009,L*0.44,5),steelM,s*r*0.86,r*0.34,L*0.28,false);boom.rotation.x=Math.PI/2-0.15;grp.add(boom);});
    g.add(mesh(new THREE.TorusGeometry(r*0.11,r*0.03,6,12),brassM,0,-r*0.82,-L*0.05,false));
  }else{
    for(const s of[-1,1])addSide(s,(grp)=>{grp.add(mesh(new THREE.BoxGeometry(r*0.07,r*0.32,L*0.26),steelM,s*r*0.98,r*0.02,-L*0.05,false));});
  }

  const techBox=mesh(new THREE.BoxGeometry(r*0.12,r*0.22,L*0.18),dark,r*0.97,-r*0.05,L*0.28,false);g.add(techBox);
  const techLed=mesh(new THREE.BoxGeometry(r*0.05,r*0.05,0.01),solidMaterial(0x111111,{emissive:fac.accent,emissiveI:1.8}),r*1.04,-r*0.05,L*0.28,false);techLed.rotation.y=Math.PI/2;g.add(techLed);
  const led=mesh(new THREE.BoxGeometry(r*0.11,r*0.11,0.01),solidMaterial(0x111111,{emissive:0x33ff88,emissiveI:2}),r*0.2,r*1.06,L*0.28,false);g.add(led);
  const ant=mesh(new THREE.CylinderGeometry(0.005,0.007,L*0.28,5),dark,r*0.26,r*1.24,L*0.23,false);ant.rotation.z=-0.2;g.add(ant);

  // === УНИКАЛЬНЫЙ 3D-СИЛУЭТ ДЛЯ КАЖДОГО ИЗ 12 ПОДРАЗДЕЛЕНИЙ / 5 СТРАН ===
  if(factionId==='wagner'){
    const h=mesh(new THREE.CylinderGeometry(r*0.06,r*0.07,L*0.50,7),solidMaterial(0x6e4a26,{rough:.8}),-r*0.30,r*1.02,L*0.12);
    h.rotation.x=Math.PI/2-0.25;h.rotation.z=0.35;g.add(h);
    const head=mesh(new THREE.BoxGeometry(r*0.42,r*0.30,r*0.30),solidMaterial(0x464b54,{rough:.4,metal:.75}),-r*0.44,r*1.10,-L*0.08);
    head.rotation.y=0.35;g.add(head);
    for(const s of[-1,1]){
      const cft=mesh(new THREE.BoxGeometry(r*0.26,r*0.42,L*0.44),dark,s*r*1.05,r*0.14,L*0.02,false);cft.rotation.z=s*-0.22;g.add(cft);
      const strake=mesh(new THREE.BoxGeometry(r*0.07,r*0.28,L*0.28),steelM,s*r*0.72,-r*0.78,L*0.22,false);strake.rotation.z=s*0.32;g.add(strake);
    }
  }else if(factionId==='ru'){
    const spine=mesh(new THREE.CylinderGeometry(r*0.26,r*0.34,L*0.46,10),steelM,0,r*0.86,L*0.14,false);
    spine.rotation.x=Math.PI/2;spine.scale.set(1.15,0.65,1);g.add(spine);
    for(const s of[-1,1]){
      const canard=mesh(new THREE.BoxGeometry(r*0.58,r*0.06,L*0.18),dark,s*r*1.02,r*0.32,-L*0.26,false);
      canard.rotation.y=s*-0.34;canard.rotation.z=s*0.10;g.add(canard);
    }
    const nozzle=mesh(new THREE.CylinderGeometry(r*0.24,r*0.30,L*0.12,12,1,true),dark,0,r*0.05,L*0.52,false);
    nozzle.rotation.x=Math.PI/2;g.add(nozzle);
  }else if(factionId==='africa'){
    for(const s of[-1,1]){
      const filterPod=mesh(new THREE.CylinderGeometry(r*0.22,r*0.20,L*0.38,10),pouchMat,s*r*1.08,r*0.08,-L*0.04,false);
      filterPod.rotation.x=Math.PI/2;g.add(filterPod);
      const scoop=mesh(new THREE.CylinderGeometry(r*0.24,r*0.24,L*0.05,10),brassM,s*r*1.08,r*0.08,-L*0.24,false);
      scoop.rotation.x=Math.PI/2;g.add(scoop);
    }
    for(let rf=0;rf<3;rf++)g.add(mesh(new THREE.BoxGeometry(r*0.76,r*0.08,L*0.04),steelM,0,r*0.98,L*(0.06+rf*0.09),false));
  }else if(factionId==='ukr'){
    for(const s of[-1,1]){
      const finV=mesh(new THREE.BoxGeometry(r*0.06,r*0.64,L*0.24),pouchMat,s*r*0.48,r*0.64,L*0.38,false);
      finV.rotation.z=s*-0.42;finV.rotation.x=-0.22;g.add(finV);
      g.add(mesh(new THREE.BoxGeometry(r*0.04,r*0.24,L*0.08),brassM,s*r*0.46,-r*0.98,L*0.10,false));
    }
    g.add(mesh(new THREE.BoxGeometry(r*0.44,r*0.18,L*0.32),dark,0,-r*0.92,-L*0.18,false));
  }else if(factionId==='magyar'){
    // Птахи Мадяра: двойные мачты ретрансляции FPV-дронов + подбрюшный тепловизор-шар + жёсткие боковые панели
    for(const s of[-1,1]){
      const mast=mesh(new THREE.CylinderGeometry(r*0.03,r*0.045,L*0.58,6),steelM,s*r*0.52,r*1.06,L*0.16,false);
      mast.rotation.x=-0.18;mast.rotation.z=s*-0.16;g.add(mast);
      const dish=mesh(new THREE.TorusGeometry(r*0.12,r*0.025,6,12),accentM,s*r*0.62,r*1.32,L*0.10,false);
      g.add(dish);
    }
    const camChin=mesh(new THREE.SphereGeometry(r*0.20,10,8),dark,0,-r*0.90,-L*0.24,false);g.add(camChin);
    const camGlass=mesh(new THREE.CircleGeometry(r*0.11,9),solidMaterial(0x0a221e,{emissive:0xa8e05a,emissiveI:1.5}),0,-r*0.92,-L*0.42,false);
    camGlass.rotation.y=Math.PI;g.add(camGlass);
  }else if(factionId==='sso'){
    // ССО / ГУР: низкопрофильные стелс-щитки и спаренный глушитель под хвостом
    for(const s of[-1,1]){
      const ch=mesh(new THREE.BoxGeometry(r*0.14,r*0.32,L*0.46),dark,s*r*1.02,r*0.04,-L*0.02,false);
      ch.rotation.z=s*-0.30;g.add(ch);
      const muf=mesh(new THREE.CylinderGeometry(r*0.09,r*0.09,L*0.24,8),steelM,s*r*0.36,-r*0.72,L*0.24,false);
      muf.rotation.x=Math.PI/2;g.add(muf);
    }
  }else if(factionId==='usa'){
    // США USAF / SOCOM: гранёные стелс-боковины F-22/F-35, наклонные V-кили и подчелюстной контейнер AN/AAQ-33 Sniper ATP!
    const lowGray=solidMaterial(0x525d6d,{rough:.42,metal:.55});
    for(const s of[-1,1]){
      const chine=mesh(new THREE.BoxGeometry(r*0.34,r*0.09,L*0.58),lowGray,s*r*1.04,r*0.14,-L*0.06,false);
      chine.rotation.z=s*0.18;g.add(chine);
      const vTail=mesh(new THREE.BoxGeometry(r*0.06,r*0.66,L*0.25),lowGray,s*r*0.50,r*0.64,L*0.36,false);
      vTail.rotation.z=s*-0.48;vTail.rotation.x=-0.20;g.add(vTail);
    }
    const atp=mesh(new THREE.CylinderGeometry(r*0.16,r*0.18,L*0.44,8),dark,r*0.38,-r*0.78,-L*0.24,false);
    atp.rotation.x=Math.PI/2;g.add(atp);
    const atpWin=mesh(new THREE.SphereGeometry(r*0.15,9,7),solidMaterial(0x092420,{emissive:0x36ffaa,emissiveI:1.3}),r*0.38,-r*0.78,-L*0.46,false);
    g.add(atpWin);
    const satDome=mesh(new THREE.SphereGeometry(r*0.24,10,8),lowGray,0,r*0.92,L*0.10,false);
    satDome.scale.set(1.1,0.55,1.6);g.add(satDome);
  }else if(factionId==='usmc'){
    // США USMC / ВМС: палубный тормозной гак под хвостом + узлы катапультного бриделя + конформные накладки
    const hookBeam=mesh(new THREE.CylinderGeometry(r*0.055,r*0.045,L*0.54,8),steelM,0,-r*0.62,L*0.44,false);
    hookBeam.rotation.x=Math.PI/2-0.32;g.add(hookBeam);
    const hookTip=mesh(new THREE.TorusGeometry(r*0.14,r*0.04,6,10,Math.PI*1.2),solidMaterial(0xd8442e,{rough:.45}),0,-r*0.78,L*0.68,false);
    hookTip.rotation.y=Math.PI/2;g.add(hookTip);
    for(const s of[-1,1]){
      const bridle=mesh(new THREE.BoxGeometry(r*0.10,r*0.14,L*0.24),brassM,s*r*0.58,-r*0.86,-L*0.18,false);
      g.add(bridle);
    }
  }else if(factionId==='nato'){
    // Франция / НАТО: дельтавидные наплывы Rafale + спинной гребень антенн Бархана
    const desMat=solidMaterial(0x9a8868,{rough:.68,metal:.22});
    for(const s of[-1,1]){
      const dCanard=mesh(new THREE.BoxGeometry(r*0.66,r*0.06,L*0.22),desMat,s*r*1.04,r*0.28,-L*0.22,false);
      dCanard.rotation.y=s*-0.42;g.add(dCanard);
    }
    const blade=mesh(new THREE.BoxGeometry(r*0.06,r*0.36,L*0.24),steelM,0,r*1.06,L*0.08,false);
    blade.rotation.x=0.22;g.add(blade);
  }else if(factionId==='de'){
    // Бундесвер ФРГ / ЕС: угловатые канарды Eurofighter и плоские защитные скулы-экраны + радиовысотомер
    const bwM=solidMaterial(0x3b4436,{rough:.68,metal:.34});
    for(const s of[-1,1]){
      const cnr=mesh(new THREE.BoxGeometry(r*0.62,r*0.06,L*0.20),bwM,s*r*1.04,r*0.26,-L*0.28,false);
      cnr.rotation.y=s*-0.36;g.add(cnr);
      const pod=mesh(new THREE.BoxGeometry(r*0.18,r*0.30,L*0.42),bwM,s*r*1.04,r*0.02,L*0.04,false);
      g.add(pod);
    }
  }else if(factionId==='uk'){
    // Великобритания RAF / SAS: парные прямоугольные воздухозаборники Typhoon спереди под брюхом
    const slateM=solidMaterial(0x3a4352,{rough:.45,metal:.55});
    for(const s of[-1,1]){
      const intake=mesh(new THREE.BoxGeometry(r*0.38,r*0.26,L*0.44),slateM,s*r*0.44,-r*0.76,-L*0.10,false);
      g.add(intake);
      const lip=mesh(new THREE.BoxGeometry(r*0.40,r*0.28,L*0.05),dark,s*r*0.44,-r*0.76,-L*0.32,false);
      g.add(lip);
    }
  }else if(factionId==='tuareg'){
    // Туареги / Азавад: индиговая перевязь + двойной латунный патронташ крест-накрест через грудь + сахельские баллоны
    const indigoM=new THREE.MeshStandardMaterial({map:shemagTexture(true),roughness:.9});
    const bandA=mesh(new THREE.BoxGeometry(r*1.48,r*0.16,r*0.16),indigoM,0,-r*0.06,-L*0.32,false);
    bandA.rotation.z=0.58;g.add(bandA);
    const bandB=mesh(new THREE.BoxGeometry(r*1.48,r*0.16,r*0.16),brassM,0,-r*0.06,-L*0.32,false);
    bandB.rotation.z=-0.58;g.add(bandB);
    for(const s of[-1,1]){
      const cyl=mesh(new THREE.CylinderGeometry(r*0.16,r*0.16,L*0.36,8),indigoM,s*r*1.04,r*0.08,L*0.04,false);
      cyl.rotation.x=Math.PI/2;g.add(cyl);
    }
  }else{
    // ИГИЛ: чёрная угловатая импровизированная броня + спаренные рваные выхлопные трубы сзади
    for(const s of[-1,1]){
      const plateS=mesh(new THREE.BoxGeometry(r*0.09,r*0.46,L*0.42),solidMaterial(0x141519,{rough:.9}),s*r*1.02,-r*0.06,L*0.02,false);
      plateS.rotation.y=s*0.08;g.add(plateS);
      const exhaust=mesh(new THREE.CylinderGeometry(r*0.09,r*0.11,L*0.30,7),steelM,s*r*0.56,r*0.46,L*0.38,false);
      exhaust.rotation.x=Math.PI/2-0.25;g.add(exhaust);
    }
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
      g.add(mesh(new THREE.BoxGeometry(R*0.34,R*0.18,R*0.22),dark,0,R*0.72,-R*0.36,false));
      const lens=mesh(new THREE.CircleGeometry(R*0.07,8),solidMaterial(0x0a1a12,{emissive:0x2aff7a,emissiveI:1.5}),0,R*0.70,-R*0.48,false);
      lens.rotation.y=Math.PI;g.add(lens);
      g.add(mesh(new THREE.BoxGeometry(R*0.38,R*0.22,R*0.18),dark,0,R*0.40,R*0.74,false));
    }else{
      const helmColor=factionId==='usa'||factionId==='usmc'?0x464e5a:(factionId==='nato'||factionId==='uk'?0x686050:0x23262c);
      const hMat=solidMaterial(helmColor,{rough:.72,metal:.28});
      const helm=mesh(new THREE.SphereGeometry(R*1.06,16,10,0,Math.PI*2,0,Math.PI*0.42),hMat,0,R*0.38,R*0.10,false);
      helm.scale.set(0.98,0.82,1.05);g.add(helm);
      const rim=mesh(new THREE.TorusGeometry(R*1.02,R*0.07,6,18),hMat,0,R*0.42,R*0.10,false);
      rim.rotation.x=Math.PI/2;rim.scale.set(0.98,1.16,1);g.add(rim);
      g.add(mesh(new THREE.BoxGeometry(R*0.48,R*0.28,R*0.22),dark,0,R*0.46,R*1.02,false));
      g.add(mesh(new THREE.BoxGeometry(R*0.18,R*0.08,R*0.08),solidMaterial(0x111111,{emissive:0x33ff88,emissiveI:1.8}),0,R*0.72,R*0.42,false));
      g.add(mesh(new THREE.BoxGeometry(R*0.5,R*0.26,R*0.32),dark,0,R*0.56,-R*0.86,false));
      {const chM=solidMaterial(fac.accent||0xffffff,{emissive:fac.accent||0xffffff,emissiveI:0.7,rough:.4});for(const s of[-1,1]){const ch=mesh(new THREE.BoxGeometry(R*0.34,R*0.09,R*0.05),chM,s*R*0.16,R*0.62,-R*1.02,false);ch.rotation.z=s*-0.62;g.add(ch);}}
      for(const s of[-1,1]){
        const tube=mesh(new THREE.CylinderGeometry(R*0.11,R*0.11,R*0.32,8),dark,s*R*0.22,R*0.56,-R*1.04,false);
        tube.rotation.x=Math.PI/2-0.25;g.add(tube);
        const lCol=(factionId==='usa'||factionId==='usmc')?0x44e8ff:0x2aff7a;
        const lens=mesh(new THREE.CircleGeometry(R*0.09,8),solidMaterial(0x0a1a12,{emissive:lCol,emissiveI:1.5}),s*R*0.22,R*0.51,-R*1.21,false);
        lens.rotation.y=Math.PI;g.add(lens);
      }
      if(factionId==='usa'||factionId==='usmc'){
        // Откинутый полупрозрачный визор JHMCS нашлемного целеуказания
        const visor=mesh(new THREE.BoxGeometry(R*1.12,R*0.30,R*0.22),solidMaterial(0x162c3a,{rough:.18,metal:.6,emissive:0x44d8ff,emissiveI:0.45}),0,R*0.52,-R*0.88,false);
        g.add(visor);
      }
    }
  }else if(fac.gear==='goggles'){
    const strap=mesh(new THREE.TorusGeometry(R*(isOwl?0.84:0.96),R*0.08,7,18),dark,0,R*(isOwl?0.36:0.2),isOwl?R*0.1:0,false);
    strap.rotation.x=Math.PI/2-0.15;strap.scale.set(0.96,1.12,1);g.add(strap);
    if(!isOwl){
      const vGlow=factionId==='magyar'?0xa8e05a:0xffaa22;
      g.add(mesh(new THREE.BoxGeometry(R*1.12,R*0.22,R*0.24),solidMaterial(0x121c28,{rough:.2,metal:.6,emissive:vGlow,emissiveI:0.5}),0,R*0.44,-R*1.0,false));
    }
    const ant=mesh(new THREE.CylinderGeometry(0.004,0.006,R*1.4,5),dark,R*0.66,R*0.62,R*0.22,false);ant.rotation.z=-0.45;g.add(ant);
  }else if(fac.gear==='black'&&!isOwl){
    const hood=mesh(new THREE.SphereGeometry(R*1.05,14,10,0,Math.PI*2,0,Math.PI*0.52),solidMaterial(0x0d0e12,{rough:.95}),0,R*0.30,R*0.16,false);
    hood.scale.set(0.98,0.95,1.08);g.add(hood);
  }else if(factionId==='tuareg'&&!isOwl){
    // Тюрбан Тагельмуст племени туарегов
    const indM=new THREE.MeshStandardMaterial({map:shemagTexture(true),roughness:.92});
    const wrap=mesh(new THREE.TorusGeometry(R*0.86,R*0.24,8,18),indM,0,R*0.42,R*0.05,false);
    wrap.rotation.x=Math.PI/2-0.15;wrap.scale.set(1.02,1.18,1);g.add(wrap);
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

export function turretPolicy(cls,gunArg=null,rocketArg=null){
  const gunKind=(gunArg&&typeof gunArg==='object')?gunArg.kind:gunArg;
  const rocketKind=(rocketArg&&typeof rocketArg==='object')?rocketArg.kind:rocketArg;
  const isDrop=gunKind==='bomb'||gunKind==='cluster'||gunKind==='mine';
  const unguidedPod=rocketKind==='rocket';
  if(cls==='sniper'||cls==='night')return {gun:false,rocket:false};
  if(cls==='bomber')return {gun:false,rocket:!!(rocketKind&&!unguidedPod)};
  if(cls==='assault'||cls==='interceptor'||cls==='dive'){
    return {gun:!isDrop,rocket:!!(rocketKind&&!unguidedPod)};
  }
  if(isDrop)return {gun:false,rocket:!!(rocketKind&&!unguidedPod)};
  return {gun:true,rocket:false};
}

function opticalDot(){return solidMaterial(0xffffff,{emissive:0xff3b30,emissiveI:1.6});}
function parseWArg(arg){
  if(!arg)return {kind:null,model:null};
  if(typeof arg==='string')return {kind:arg,model:arg};
  return {kind:arg.kind||null,model:arg.model||arg.kind||null};
}

// === ДЕТАЛИЗИРОВАННЫЙ ОРУЖЕЙНЫЙ КОМПЛЕКС (18+ УНИКАЛЬНЫХ 3D-МОДЕЛЕЙ + НЕЗАВИСИМЫЕ СЛОТЫ АНИМАЦИИ!) ===
export function buildWeaponMount(gunArg,spec,mats,rocketArg=null){
  const gw=parseWArg(gunArg), rw=parseWArg(rocketArg);
  const pol=turretPolicy(spec.cls,gw,rw);
  const L=spec.len;
  const hullR=L*0.21*(spec.anat.bulk||1)*(spec.anat.plump?1.12:1);
  const w=Math.max(L*0.24,Math.min(L*0.40,hullR*1.18));
  const gunOnTurret=pol.gun, rocketOnTurret=pol.rocket;
  const gunKind=gw.kind, gunModel=gw.model;
  const rocketKind=rw.kind, rocketModel=rw.model;
  const dropKind=(gunKind==='bomb'||gunKind==='cluster'||gunKind==='mine')?gunKind:null;
  const turretGunKind=(!dropKind&&gunOnTurret)?gunKind:null;
  const turretGunModel=(!dropKind&&gunOnTurret)?gunModel:null;
  const pylonGunKind=(dropKind||!gunOnTurret)?gunKind:null;
  const pylonGunModel=(dropKind||!gunOnTurret)?gunModel:null;
  const turretRocketKind=rocketOnTurret?rocketKind:null;
  const turretRocketModel=rocketOnTurret?rocketModel:null;
  const pylonRocketKind=(!rocketOnTurret&&rocketKind)?rocketKind:null;
  const pylonRocketModel=(!rocketOnTurret&&rocketKind)?rocketModel:null;

  const g=new THREE.Group();
  const animParts={cradle:[],left:[],right:[],top:[],belly:[]};
  // Регистрация узла с указанием его смыслового слота ('cradle' | 'gun' | 'rocket'): при смене ствола ракеты не дёргаются!
  const reg=(bucket,obj,stagger=0,slot='gun')=>{
    obj.userData._restPos=obj.position.clone();
    obj.userData._restRot=obj.rotation.clone();
    obj.userData._restScale=obj.scale.clone();
    obj.userData._stagger=stagger;
    obj.userData._slot=slot;
    animParts[bucket].push(obj);
    return obj;
  };
  g.userData.animParts=animParts;

  const steel=solidMaterial(0x5a6270,{rough:.3,metal:.84}),dark=solidMaterial(0x1f232b,{rough:.68,metal:.38});
  const alloy=solidMaterial(0xd4dce4,{rough:.26,metal:.74}),olive=solidMaterial(0x4b583a,{rough:.52,metal:.35});
  const brass=solidMaterial(0xc89a32,{rough:.32,metal:.8}),stealthM=solidMaterial(0x323946,{rough:.44,metal:.52});
  const noseRed=solidMaterial(0xd83d2e,{rough:.38,metal:.32}),glowCyan=solidMaterial(0x142a38,{emissive:0x44d8ff,emissiveI:1.85});
  const opticGreen=solidMaterial(0x0a2216,{rough:.15,metal:.5,emissive:0x36ff88,emissiveI:1.45});
  const bandYellow=solidMaterial(0xf2bd38,{rough:.38,metal:.35});
  const armH=w*0.78;

  // 1. Силовой каркас спина-брюхо-пилоны (cradle: анимируется только при первичной сборке/смене птицы!)
  const cradle=new THREE.Group();cradle.name='cradle';g.add(cradle);
  cradle.add(mesh(new THREE.CylinderGeometry(hullR*0.32,hullR*0.38,hullR*0.14,14),dark,0,hullR*0.03,0,false));
  cradle.add(mesh(new THREE.BoxGeometry(hullR*0.30,hullR*0.16,hullR*0.30),steel,0,hullR*0.12,0,false));
  cradle.add(mesh(new THREE.BoxGeometry(hullR*1.46,hullR*0.09,L*0.32),dark,0,hullR*0.24,L*0.02,false));
  for(const s of[-1,1]){
    const strut=mesh(new THREE.BoxGeometry(hullR*0.11,hullR*0.28,hullR*0.16),steel,s*hullR*0.30,hullR*0.16,L*0.02,false);strut.rotation.z=s*-0.28;cradle.add(strut);
  }
  for(const hz of[-L*0.09,L*0.10]){
    const strapRing=mesh(new THREE.TorusGeometry(hullR*1.01,Math.max(0.004,hullR*0.055),7,24),dark,0,-hullR*0.92,hz,false);
    strapRing.scale.set(0.99,1.02,1);cradle.add(strapRing);
    cradle.add(mesh(new THREE.BoxGeometry(hullR*0.34,hullR*0.09,hullR*0.14),brass,0,hullR*0.09,hz,false));
    cradle.add(mesh(new THREE.BoxGeometry(hullR*0.34,hullR*0.09,hullR*0.14),brass,0,-hullR*1.93,hz,false));
  }
  const bodyR_m=L*0.21*(spec.anat?.bulk||1);
  const floorRelY=-((spec.anat?.leg||0.25)+bodyR_m*0.86+hullR*0.92);
  const minClearY=floorRelY+Math.max(0.04,L*0.045);
  const keelY=Math.max(-hullR*1.88,minClearY+w*0.24);
  cradle.add(mesh(new THREE.BoxGeometry(hullR*0.42,hullR*0.10,L*0.40),steel,0,keelY,-L*0.02,false));
  const hpX=hullR*1.44,hpY=Math.max(-hullR*1.12,minClearY+w*0.42);
  const needWingHp=!!(pylonRocketKind||dropKind);
  if(needWingHp){
    for(const s of[-1,1]){
      const sx=s*hpX;
      const dxTop=sx-s*hullR*0.64,dyTop=hpY-hullR*0.24;
      const armTop=new THREE.Group();
      armTop.position.set((s*hullR*0.64+sx)*0.5,(hullR*0.24+hpY)*0.5,-L*0.02);
      armTop.rotation.z=Math.atan2(-dxTop,dyTop);
      armTop.add(mesh(new THREE.BoxGeometry(hullR*0.13,Math.hypot(dxTop,dyTop),L*0.14),dark,0,0,0,false));cradle.add(armTop);
      const dxBot=sx,dyBot=hpY-keelY;
      const armBot=new THREE.Group();
      armBot.position.set(sx*0.5,(hpY+keelY)*0.5,-L*0.02);
      armBot.rotation.z=Math.atan2(-dxBot,dyBot);
      armBot.add(mesh(new THREE.BoxGeometry(hullR*0.10,Math.hypot(dxBot,dyBot),L*0.10),steel,0,0,0,false));cradle.add(armBot);
      cradle.add(mesh(new THREE.BoxGeometry(hullR*0.36,hullR*0.12,L*0.30),alloy,sx,hpY,-L*0.02,false));
    }
  }
  reg('cradle',cradle,0,'cradle');

  // 2. Вращающаяся верхняя турель
  const turret=new THREE.Group();turret.name='turret';turret.position.set(0,hullR*0.14,0);g.add(turret);
  const bothOnTurret=!!(turretGunKind&&turretRocketKind);
  const hasTurretPayload=!!(turretGunKind||turretRocketKind);
  const bx=turretGunKind?(bothOnTurret?Math.max(hullR*0.36,w*0.44):Math.max(hullR*0.44,w*0.56)):0;
  const rx=turretRocketKind?(bothOnTurret?Math.max(hullR*0.86,w*1.12):Math.max(hullR*0.50,w*0.64)):0;
  const wHead=new THREE.Group();wHead.position.set(0,hasTurretPayload?armH*1.08:w*0.20,-L*0.04);turret.add(wHead);
  const opticsPod=new THREE.Group();wHead.add(opticsPod);
  if(hasTurretPayload){
    const armPivot=new THREE.Group();turret.add(armPivot);
    const lowerArm=mesh(new THREE.CylinderGeometry(w*0.075,w*0.095,armH*0.66,8),steel,0,armH*0.36,L*0.025,false);lowerArm.rotation.x=-0.36;armPivot.add(lowerArm);
    const piston=mesh(new THREE.CylinderGeometry(w*0.034,w*0.034,armH*0.56,6),alloy,0,armH*0.35,-L*0.02,false);piston.rotation.x=0.22;armPivot.add(piston);
    armPivot.add(mesh(new THREE.SphereGeometry(w*0.13,10,8),dark,0,armH*0.64,L*0.06,false));
    const elbowRing=mesh(new THREE.CylinderGeometry(w*0.048,w*0.048,w*0.34,8),glowCyan,0,armH*0.64,L*0.06,false);elbowRing.rotation.z=Math.PI/2;armPivot.add(elbowRing);
    const upperArm=mesh(new THREE.CylinderGeometry(w*0.08,w*0.068,armH*0.62,8),steel,0,armH*0.86,L*0.005,false);upperArm.rotation.x=0.44;armPivot.add(upperArm);
    reg('top',armPivot,0.18,'cradle');
    const yokeW=bothOnTurret?(rx*2+w*0.36):Math.max(hullR*1.12,w*1.32);
    opticsPod.add(mesh(new THREE.BoxGeometry(yokeW,w*0.12,w*0.26),dark,0,-w*0.05,0,false));
    opticsPod.add(mesh(new THREE.BoxGeometry(yokeW*0.92,w*0.09,L*0.16),steel,0,w*0.01,-L*0.02,false));
    opticsPod.add(mesh(new THREE.SphereGeometry(w*0.12,8,8),alloy,0,-w*0.03,0,false));
  }else{
    opticsPod.add(mesh(new THREE.BoxGeometry(w*0.36,w*0.16,L*0.22),dark,0,-w*0.02,0,false));
  }
  opticsPod.add(mesh(new THREE.SphereGeometry(w*0.115,9,7),dark,0,w*0.15,-L*0.04,false));
  const flirLens=mesh(new THREE.CircleGeometry(w*0.078,8),opticGreen,0,w*0.15,-L*0.04-w*0.11,false);flirLens.rotation.y=Math.PI;opticsPod.add(flirLens);
  reg('top',opticsPod,0.42,'cradle');

  // --- Хелпер сборки детального ствола под любую 3D-модель (ГШ-6-30/Вулкан, 2А42, ЗУ-23/Гепард, ГШ-23, ДШКМ/М2НВ, ОСВ-96/М82, СПГ-9) ---
  const buildDetailedCannonMesh=(sg,s,gm,gk)=>{
    if(gm==='gsh630'){
      // 6-ствольный Гатлинг ГШ-6-30 / M61A2 Vulcan / GAU-8 с цилиндрическим патронным барабаном и хомутами
      sg.add(mesh(new THREE.CylinderGeometry(w*0.22,w*0.24,L*0.36,12),dark,0,0,0).rotateX(Math.PI/2));
      for(let b=0;b<6;b++){
        const a=b/6*Math.PI*2;
        const barrel=mesh(new THREE.CylinderGeometry(w*0.030,w*0.034,L*0.74,6),alloy,Math.cos(a)*w*0.085,w*0.01+Math.sin(a)*w*0.085,-L*0.46);
        barrel.rotation.x=Math.PI/2;sg.add(barrel);
      }
      for(const zC of[-L*0.38,-L*0.66,-L*0.80]){const col=mesh(new THREE.CylinderGeometry(w*0.13,w*0.13,L*0.045,10),dark,0,w*0.01,zC,false);col.rotation.x=Math.PI/2;sg.add(col);}
      const drum=mesh(new THREE.CylinderGeometry(w*0.26,w*0.26,L*0.22,12),olive,0,-w*0.24,L*0.06,false);drum.rotation.z=Math.PI/2;sg.add(drum);
      const chute=mesh(new THREE.BoxGeometry(w*0.16,w*0.18,L*0.20),brass,s*w*0.16,-w*0.14,0,false);sg.add(chute);
      const holo=mesh(new THREE.TorusGeometry(w*0.095,w*0.02,6,14),alloy,0,w*0.25,-L*0.12,false);sg.add(holo);
    }else if(gm==='2a42'){
      // Тяжёлая 30-мм пушка 2А42 / ГШ-30-1 / M230 / GIAT с ребристым кожухом и щелевым дульником
      sg.add(mesh(new THREE.BoxGeometry(w*0.40,w*0.36,L*0.44),dark,0,0,0));
      const sleeve=mesh(new THREE.CylinderGeometry(w*0.12,w*0.14,L*0.32,10),steel,0,w*0.04,-L*0.32,false);sleeve.rotation.x=Math.PI/2;sg.add(sleeve);
      const barrel=mesh(new THREE.CylinderGeometry(w*0.072,w*0.085,L*0.86,10),dark,0,w*0.04,-L*0.56);barrel.rotation.x=Math.PI/2;sg.add(barrel);
      const brake=mesh(new THREE.BoxGeometry(w*0.18,w*0.14,L*0.15),brass,0,w*0.04,-L*0.98,false);sg.add(brake);
      const lrf=mesh(new THREE.BoxGeometry(w*0.16,w*0.14,L*0.24),alloy,s*w*0.24,w*0.20,-L*0.14,false);sg.add(lrf);
      sg.add(mesh(new THREE.BoxGeometry(w*0.28,w*0.22,L*0.22),olive,0,-w*0.24,L*0.06,false));
    }else if(gm==='zu23'||gk==='flak'){
      // Спаренная ЗУ-23-2 / Oerlikon KDA 35 мм с бронещитком, пламегасителями и коробами
      sg.add(mesh(new THREE.BoxGeometry(w*0.48,w*0.36,L*0.40),dark,0,0,0));
      sg.add(mesh(new THREE.BoxGeometry(w*0.54,w*0.32,L*0.05),olive,0,w*0.14,-L*0.18,false));
      for(const dx of[-0.12,0.12]){
        const barrel=mesh(new THREE.CylinderGeometry(w*0.068,w*0.085,L*0.62,9),steel,dx*w,w*0.04,-L*0.42);barrel.rotation.x=Math.PI/2;sg.add(barrel);
        const cone=mesh(new THREE.CylinderGeometry(w*0.115,w*0.068,L*0.14,9),brass,dx*w,w*0.04,-L*0.74,false);cone.rotation.x=Math.PI/2;sg.add(cone);
      }
      const mag=mesh(new THREE.BoxGeometry(w*0.38,w*0.20,L*0.24),olive,0,w*0.28,L*0.02,false);sg.add(mag);
      const dish=mesh(new THREE.SphereGeometry(w*0.12,8,6,0,Math.PI*2,0,Math.PI*0.5),alloy,s*w*0.24,w*0.36,L*0.06,false);sg.add(dish);
    }else if(gm==='dshkm'){
      // 12.7-мм ДШКМ / Browning M2HB с перфорированным кожухом охлаждения и коробом ленты
      sg.add(mesh(new THREE.BoxGeometry(w*0.34,w*0.28,L*0.38),dark,0,0,0));
      const jacket=mesh(new THREE.CylinderGeometry(w*0.105,w*0.105,L*0.36,10),alloy,0,w*0.04,-L*0.34,false);jacket.rotation.x=Math.PI/2;sg.add(jacket);
      const b=mesh(new THREE.CylinderGeometry(w*0.055,w*0.062,L*0.72,8),dark,0,w*0.04,-L*0.50);b.rotation.x=Math.PI/2;sg.add(b);
      for(let f=0;f<4;f++){const ring=mesh(new THREE.TorusGeometry(w*0.115,w*0.018,5,10),brass,0,w*0.04,-L*(0.24+f*0.07),false);sg.add(ring);}
      sg.add(mesh(new THREE.BoxGeometry(w*0.24,w*0.22,L*0.20),olive,s*w*0.22,-w*0.08,L*0.02,false));
    }else if(gm==='spg9'){
      // СПГ-9М «Копьё»: длинная гладкоствольная труба с раструбом Venturi и прицелом ПГО
      const tube=mesh(new THREE.CylinderGeometry(w*0.14,w*0.14,L*0.92,12),olive,0,w*0.04,-L*0.22);tube.rotation.x=Math.PI/2;sg.add(tube);
      const vent=mesh(new THREE.CylinderGeometry(w*0.14,w*0.22,L*0.22,10),steel,0,w*0.04,L*0.30,false);vent.rotation.x=Math.PI/2;sg.add(vent);
      const collar=mesh(new THREE.CylinderGeometry(w*0.16,w*0.16,L*0.08,10),brass,0,w*0.04,-L*0.56,false);collar.rotation.x=Math.PI/2;sg.add(collar);
      const pgo=mesh(new THREE.BoxGeometry(w*0.16,w*0.22,L*0.20),dark,s*w*0.18,w*0.20,-L*0.16,false);sg.add(pgo);
    }else if(gm==='osv96'||gk==='rail'||gk==='slug'){
      // Снайперский противотанковый комплекс ОСВ-96 / M82 / Railgun с прямоугольным дульным тормозом
      sg.add(mesh(new THREE.BoxGeometry(w*0.36,w*0.34,L*0.42),dark,0,0,0));
      for(const dy of[-0.085,0.085])sg.add(mesh(new THREE.BoxGeometry(w*0.12,w*0.07,L*0.86),steel,0,w*dy,-L*0.50,false));
      const core=mesh(new THREE.CylinderGeometry(w*0.045,w*0.045,L*0.78,7),glowCyan,0,0,-L*0.46,false);core.rotation.x=Math.PI/2;sg.add(core);
      sg.add(mesh(new THREE.BoxGeometry(w*0.26,w*0.18,L*0.14),dark,0,0,-L*0.92,false));
      const scope=mesh(new THREE.CylinderGeometry(w*0.095,w*0.08,L*0.44,10),dark,0,w*0.30,-L*0.12,false);scope.rotation.x=Math.PI/2;sg.add(scope);
      const lens=mesh(new THREE.CircleGeometry(w*0.085,9),opticGreen,0,w*0.30,-L*0.35,false);lens.rotation.y=Math.PI;sg.add(lens);
      sg.add(mesh(new THREE.BoxGeometry(w*0.28,w*0.20,L*0.20),brass,0,-w*0.26,L*0.06,false));
    }else if(gm==='vintorez'){
      // ВИНТОРЕЗ / СР-3М: длинный интегрированный глушитель, ПСО-прицел, изогнутый магазин 9×39
      const sup=mesh(new THREE.CylinderGeometry(w*0.115,w*0.115,L*0.62,10),dark,0,w*0.04,-L*0.42,false);sup.rotation.x=Math.PI/2;sg.add(sup);
      for(let rI=0;rI<4;rI++){const ring=mesh(new THREE.TorusGeometry(w*0.12,w*0.016,5,10),brass,0,w*0.04,-L*(0.24+rI*0.13),false);sg.add(ring);}
      sg.add(mesh(new THREE.BoxGeometry(w*0.30,w*0.26,L*0.34),dark,0,0,L*0.08,false));
      const mag=mesh(new THREE.BoxGeometry(w*0.16,w*0.34,L*0.18),steel,0,-w*0.22,-L*0.10,false);mag.rotation.x=0.35;sg.add(mag);
      const pso=mesh(new THREE.CylinderGeometry(w*0.085,w*0.075,L*0.34,9),dark,0,w*0.26,-L*0.06,false);pso.rotation.x=Math.PI/2;sg.add(pso);
      const lens=mesh(new THREE.CircleGeometry(w*0.07,8),opticGreen,0,w*0.26,-L*0.24,false);lens.rotation.y=Math.PI;sg.add(lens);
      sg.add(mesh(new THREE.BoxGeometry(w*0.22,w*0.12,L*0.20),olive,0,-w*0.14,L*0.26,false));
    }else if(gm==='ak12'){
      // АК-12 / ПКМ: газовая трубка над стволом, изогнутый магазин, планка Пикатинни, цевье
      sg.add(mesh(new THREE.BoxGeometry(w*0.32,w*0.26,L*0.40),dark,0,0,0));
      const gas=mesh(new THREE.CylinderGeometry(w*0.055,w*0.055,L*0.52,8),steel,0,w*0.20,-L*0.34,false);gas.rotation.x=Math.PI/2;sg.add(gas);
      const bar=mesh(new THREE.CylinderGeometry(w*0.052,w*0.06,L*0.66,8),dark,0,w*0.04,-L*0.48,false);bar.rotation.x=Math.PI/2;sg.add(bar);
      sg.add(mesh(new THREE.BoxGeometry(w*0.30,w*0.20,L*0.30),olive,0,w*0.02,-L*0.28,false));
      const mag=mesh(new THREE.BoxGeometry(w*0.15,w*0.36,L*0.16),steel,0,-w*0.24,-L*0.06,false);mag.rotation.x=0.42;sg.add(mag);
      sg.add(mesh(new THREE.BoxGeometry(w*0.34,w*0.06,L*0.42),alloy,0,w*0.24,-L*0.10,false));
      const dot=mesh(new THREE.CylinderGeometry(w*0.055,w*0.055,L*0.14,8),opticGreen,0,w*0.32,-L*0.10,false);dot.rotation.x=Math.PI/2;sg.add(dot);
    }else if(gm==='ar15'){
      // AR-15 / HK416 / Bren: ручка-переноска, квад-рейл цевья, прямой магазин, приклад
      sg.add(mesh(new THREE.BoxGeometry(w*0.30,w*0.24,L*0.38),dark,0,0,0));
      sg.add(mesh(new THREE.BoxGeometry(w*0.16,w*0.10,L*0.34),steel,0,w*0.20,-L*0.08,false));
      const bar=mesh(new THREE.CylinderGeometry(w*0.05,w*0.058,L*0.62,8),dark,0,w*0.04,-L*0.46,false);bar.rotation.x=Math.PI/2;sg.add(bar);
      sg.add(mesh(new THREE.BoxGeometry(w*0.28,w*0.22,L*0.28),olive,0,w*0.02,-L*0.26,false));
      for(const rx of[-0.16,0.16])sg.add(mesh(new THREE.BoxGeometry(w*0.05,w*0.16,L*0.26),alloy,rx*w,w*0.02,-L*0.26,false));
      const mag=mesh(new THREE.BoxGeometry(w*0.14,w*0.32,L*0.14),steel,0,-w*0.22,-L*0.04,false);mag.rotation.x=0.18;sg.add(mag);
      const dot=mesh(new THREE.CylinderGeometry(w*0.055,w*0.055,L*0.14,8),opticGreen,0,w*0.30,-L*0.08,false);dot.rotation.x=Math.PI/2;sg.add(dot);
      sg.add(mesh(new THREE.BoxGeometry(w*0.20,w*0.16,L*0.22),dark,0,-w*0.02,L*0.28,false));
    }else if(gm==='shotgun'||gk==='shotgun'){
      // Дробовик 12 кл.: широкий ствол, помпа, теплозащитный экран, магазин-труба
      const bar=mesh(new THREE.CylinderGeometry(w*0.085,w*0.085,L*0.72,10),dark,0,w*0.06,-L*0.40,false);bar.rotation.x=Math.PI/2;sg.add(bar);
      for(let rI=0;rI<3;rI++){const ring=mesh(new THREE.TorusGeometry(w*0.115,w*0.02,5,10),brass,0,w*0.06,-L*(0.30+rI*0.16),false);sg.add(ring);}
      const pump=mesh(new THREE.CylinderGeometry(w*0.11,w*0.11,L*0.20,9),olive,0,-w*0.08,-L*0.30,false);pump.rotation.x=Math.PI/2;sg.add(pump);
      for(let rI=0;rI<5;rI++)sg.add(mesh(new THREE.BoxGeometry(w*0.20,w*0.03,L*0.03),steel,0,w*0.16,-L*(0.34+rI*0.09),false));
      sg.add(mesh(new THREE.BoxGeometry(w*0.26,w*0.24,L*0.30),dark,0,0,L*0.10,false));
      const bead=mesh(new THREE.SphereGeometry(w*0.045,7,6),opticalDot(),0,w*0.17,-L*0.74,false);sg.add(bead);
    }else if(gm==='emp_pod'||gk==='emp'){
      sg.add(mesh(new THREE.BoxGeometry(w*0.42,w*0.26,L*0.40),dark,0,w*0.02,0,false));
      const cyl=mesh(new THREE.CylinderGeometry(w*0.14,w*0.18,L*0.34,10),brass,0,w*0.08,-L*0.20,false);cyl.rotation.x=Math.PI/2;sg.add(cyl);
      sg.add(mesh(new THREE.SphereGeometry(w*0.12,9,7),glowCyan,0,w*0.08,-L*0.42,false));
    }else if(gm==='seed_pod'||gk==='seed'){
      const dr=mesh(new THREE.CylinderGeometry(w*0.24,w*0.24,L*0.36,10),olive,0,w*0.04,-L*0.04,false);dr.rotation.x=Math.PI/2;sg.add(dr);
      sg.add(mesh(new THREE.SphereGeometry(w*0.14,9,7),opticGreen,0,w*0.04,-L*0.26,false));
    }else{
      // ГШ-23Л спарка / базовый курсовой блок
      sg.add(mesh(new THREE.BoxGeometry(w*0.42,w*0.34,L*0.42),dark,0,0,0));
      sg.add(mesh(new THREE.BoxGeometry(w*0.30,w*0.26,L*0.30),alloy,0,w*0.03,-L*0.30,false));
      for(const dx of[-0.08,0.08]){
        const bar=mesh(new THREE.CylinderGeometry(w*0.06,w*0.075,L*0.72,9),steel,dx*w,w*0.02,-L*0.46);bar.rotation.x=Math.PI/2;sg.add(bar);
        const br=mesh(new THREE.CylinderGeometry(w*0.09,w*0.09,L*0.11,8),dark,dx*w,w*0.02,-L*0.78,false);br.rotation.x=Math.PI/2;sg.add(br);
      }
      const drum=mesh(new THREE.CylinderGeometry(w*0.22,w*0.22,L*0.14,12),steel,s*w*0.26,-w*0.16,L*0.06);drum.rotation.z=Math.PI/2;sg.add(drum);
      const redDot=mesh(new THREE.CylinderGeometry(w*0.06,w*0.06,L*0.16,8),opticGreen,0,w*0.30,-L*0.06,false);redDot.rotation.x=Math.PI/2;sg.add(redDot);
    }
  };

  if(turretGunKind){
    const gunOnlyHead=new THREE.Group();gunOnlyHead.name='gunOnlyHead';wHead.add(gunOnlyHead);
    for(const s of[-1,1]){
      const sg=new THREE.Group();sg.position.set(s*bx,w*0.03,0);
      sg.add(mesh(new THREE.BoxGeometry(w*0.24,w*0.14,L*0.18),alloy,-s*w*0.12,-w*0.03,-L*0.02,false));
      buildDetailedCannonMesh(sg,s,turretGunModel,turretGunKind);
      gunOnlyHead.add(sg);
      reg(s<0?'left':'right',sg,0.34,'gun');
    }
  }

  // --- Хелпер сборки детальной ракеты/контейнера (Р-73М, Р-77 с решётками, AIM-9X, AMRAAM, Корнет, Longbow Hellfire, Javelin, НАР С-8/Hydra, Игла-С) ---
  const buildDetailedMissileMesh=(rg,rm,rk,pylonMode=false)=>{
    const yBase=pylonMode?-w*0.28:w*0.06;
    if(rm==='s8_pod'||rm==='hydra_pod'||rk==='swarm'||rk==='rocket'){
      const isHydra=rm==='hydra_pod';
      const podMat=isHydra?olive:dark;
      const pod=mesh(new THREE.CylinderGeometry(w*0.29,w*0.27,L*0.54,12),podMat,0,yBase,-L*0.08);pod.rotation.x=Math.PI/2;rg.add(pod);
      const cap=mesh(new THREE.CylinderGeometry(w*0.30,w*0.30,L*0.05,12),isHydra?olive:alloy,0,yBase,-L*0.34,false);cap.rotation.x=Math.PI/2;rg.add(cap);
      const noseCone=mesh(new THREE.ConeGeometry(w*0.24,L*0.14,10),isHydra?brass:alloy,0,yBase,-L*0.42,false);
      if(!isHydra){noseCone.rotation.x=-Math.PI/2;rg.add(noseCone);}
      const nTubes=rk==='rocket'?6:3;
      for(let i=0;i<nTubes;i++){
        const a=(i/nTubes)*Math.PI*2;
        const tube=mesh(new THREE.CylinderGeometry(w*0.055,w*0.055,L*0.07,7),dark,Math.cos(a)*w*0.16,yBase+Math.sin(a)*w*0.16,-L*0.37,false);tube.rotation.x=Math.PI/2;rg.add(tube);
        rg.add(mesh(new THREE.ConeGeometry(w*0.048,L*0.09,6),noseRed,Math.cos(a)*w*0.16,yBase+Math.sin(a)*w*0.16,-L*0.41,false).rotateX(-Math.PI/2));
      }
      const pBand=mesh(new THREE.CylinderGeometry(w*0.305,w*0.305,L*0.05,10),bandYellow,0,yBase,-L*0.16,false);pBand.rotation.x=Math.PI/2;rg.add(pBand);
    }else if(rm==='hellfire'){
      // AGM-114L Longbow Hellfire: двойная рейка на каждом крыле (массивные тупоносые ракеты с жёлтой полосой и широкими крест-крыльями!)
      const rack=mesh(new THREE.BoxGeometry(w*0.36,w*0.08,L*0.54),dark,0,yBase+w*0.12,-L*0.10,false);rg.add(rack);
      for(const dx of[-w*0.14,w*0.14]){
        const body=mesh(new THREE.CylinderGeometry(w*0.095,w*0.095,L*0.64,9),dark,dx,yBase-w*0.02,-L*0.14);body.rotation.x=Math.PI/2;rg.add(body);
        const radome=mesh(new THREE.SphereGeometry(w*0.095,8,7),alloy,dx,yBase-w*0.02,-L*0.46,false);rg.add(radome);
        const bnd=mesh(new THREE.CylinderGeometry(w*0.10,w*0.10,L*0.05,8),bandYellow,dx,yBase-w*0.02,-L*0.32,false);bnd.rotation.x=Math.PI/2;rg.add(bnd);
        for(const rF of[0,Math.PI/2]){
          const fin=mesh(new THREE.BoxGeometry(w*0.32,w*0.025,L*0.16),dark,dx,yBase-w*0.02,L*0.08,false);fin.rotation.z=rF;rg.add(fin);
        }
      }
    }else if(rm==='kornet'||rm==='javelin'||rk==='atgm'){
      // ПТУР ТПК «Корнет» / Javelin / Стугна-П: стеклопластиковый контейнер + зелёная линза ЛЦУ + амортизатор носа!
      const isJav=rm==='javelin';
      const tube=mesh(new THREE.CylinderGeometry(w*0.155,w*0.155,L*0.72,11),olive,0,yBase,-L*0.12);tube.rotation.x=Math.PI/2;rg.add(tube);
      const bumper=mesh(new THREE.CylinderGeometry(w*0.185,w*0.175,L*0.08,11),dark,0,yBase,-L*0.48,false);bumper.rotation.x=Math.PI/2;rg.add(bumper);
      const clu=mesh(new THREE.BoxGeometry(w*0.20,w*0.15,L*0.20),dark,0,yBase+w*0.18,-L*0.24,false);rg.add(clu);
      const lcu=mesh(new THREE.CircleGeometry(w*0.065,8),isJav?glowCyan:opticGreen,0,yBase+w*0.18,-L*0.35,false);lcu.rotation.y=Math.PI;rg.add(lcu);
      const strap=mesh(new THREE.CylinderGeometry(w*0.165,w*0.165,L*0.06,10),brass,0,yBase,L*0.10,false);strap.rotation.x=Math.PI/2;rg.add(strap);
    }else{
      // Авиационные УРВВ (Р-73М, Р-77 с решётчатыми рулями, AIM-9X Sidewinder, AIM-120D AMRAAM, Игла-С)
      const isArh=rk==='arh'||rm==='r77'||rm==='aim120d';
      const isR77=rm==='r77', isAim9=rm==='aim9x', isIgla=rm==='igla_pod';
      const bodyMat=isAim9?stealthM:(isIgla?olive:alloy);
      const body=mesh(new THREE.CylinderGeometry(w*0.125,w*0.125,L*(isArh?0.80:0.70),10),bodyMat,0,yBase,-L*0.16);body.rotation.x=Math.PI/2;rg.add(body);
      const band1=mesh(new THREE.CylinderGeometry(w*0.132,w*0.132,L*0.055,10),isAim9?bandYellow:brass,0,yBase,-L*0.36,false);band1.rotation.x=Math.PI/2;rg.add(band1);
      const noseCol=isArh?glowCyan:(isAim9?brass:(isIgla?olive:noseRed));
      const nose=mesh(new THREE.ConeGeometry(w*0.125,L*(isArh?0.24:0.18),10),noseCol,0,yBase,-L*(isArh?0.64:0.56),false);nose.rotation.x=-Math.PI/2;rg.add(nose);
      if(isIgla){rg.add(mesh(new THREE.CylinderGeometry(w*0.025,w*0.035,L*0.14,6),alloy,0,yBase,-L*0.68,false).rotateX(Math.PI/2));}
      else if(!isArh){rg.add(mesh(new THREE.SphereGeometry(w*0.095,8,6),isAim9?brass:noseRed,0,yBase,-L*0.52,false));}
      for(const rFin of[0,Math.PI/2]){
        if(isR77){
          // Решётчатые рули Р-77!
          const grid=mesh(new THREE.BoxGeometry(w*0.48,w*0.05,L*0.12),dark,0,yBase,L*0.16,false);grid.rotation.z=rFin;rg.add(grid);
        }else{
          const fin=mesh(new THREE.BoxGeometry(w*(isAim9?0.36:0.46),w*0.035,L*0.15),dark,0,yBase,L*0.15,false);fin.rotation.z=rFin;rg.add(fin);
        }
        const canard=mesh(new THREE.BoxGeometry(w*0.30,w*0.025,L*0.08),alloy,0,yBase,-L*0.42,false);canard.rotation.z=rFin+Math.PI/4;rg.add(canard);
      }
      rg.add(mesh(new THREE.SphereGeometry(w*0.08,6,6),solidMaterial(0x111111,{emissive:0xff7722,emissiveI:1.5}),0,yBase,L*0.21,false));
    }
  };

  if(turretRocketKind){
    const rocketHead=new THREE.Group();rocketHead.name='rocketHead';wHead.add(rocketHead);
    for(const s of[-1,1]){
      const rg=new THREE.Group();rg.position.set(s*rx,w*0.04,0);rocketHead.add(rg);
      rg.add(mesh(new THREE.BoxGeometry(w*0.36,w*0.14,L*0.38),dark,-s*w*0.18,-w*0.05,0,false));
      buildDetailedMissileMesh(rg,turretRocketModel,turretRocketKind,false);
      reg(s<0?'left':'right',rg,0.44,'rocket');
    }
  }

  // 3. Бомбы / УМПК планирующие крылья / Storm Shadow / Кассеты / Мины под крыльями и брюхом (slot = 'gun')
  if(dropKind){
    const dropMount=new THREE.Group();dropMount.name='dropMount';g.add(dropMount);
    const dm=gunModel||dropKind;
    const isUmpk=dm==='umpk', isCruise=dm==='stormshadow';
    for(const s of[-1,1]){
      const wg=new THREE.Group();wg.position.set(s*hpX,hpY,-L*0.02);dropMount.add(wg);
      wg.add(mesh(new THREE.BoxGeometry(w*0.24,w*0.18,L*0.26),dark,0,-w*0.06,0,false));
      if(dropKind==='bomb'){
        wg.add(mesh(new THREE.BoxGeometry(w*0.42,w*0.14,L*0.44),alloy,0,-w*0.18,-L*0.04,false));
        if(isCruise){
          // Storm Shadow / SCALP-EG / Taurus гранёный стелс-фюзеляж
          wg.add(mesh(new THREE.BoxGeometry(w*0.34,w*0.28,L*0.78),stealthM,0,-w*0.42,-L*0.02));
          wg.add(mesh(new THREE.BoxGeometry(w*0.86,w*0.04,L*0.20),dark,0,-w*0.36,L*0.04,false));
          wg.add(mesh(new THREE.ConeGeometry(w*0.18,L*0.18,4),stealthM,0,-w*0.42,-L*0.48,false).rotateX(-Math.PI/2));
        }else{
          const b=mesh(new THREE.SphereGeometry(w*0.33,12,10),olive,0,-w*0.48,0);b.scale.set(0.85,0.85,1.85);wg.add(b);
          wg.add(mesh(new THREE.CylinderGeometry(w*0.29,w*0.29,L*0.06,11),bandYellow,0,-w*0.48,-L*0.10,false).rotateX(Math.PI/2));
          wg.add(mesh(new THREE.CylinderGeometry(w*0.05,w*0.09,L*0.16,7),brass,0,-w*0.48,-L*0.35,false).rotateX(Math.PI/2));
          for(const rFin of[0,Math.PI/2])wg.add(mesh(new THREE.BoxGeometry(w*0.64,w*0.05,L*0.16),dark,0,-w*0.48,L*0.24,false).rotateZ(rFin));
          if(isUmpk){
            // Раскладное планирующее крыло модуля УМПК / GBU-39 SDB поверх бомбы!
            wg.add(mesh(new THREE.BoxGeometry(w*1.55,w*0.04,L*0.16),steel,0,-w*0.28,-L*0.02,false));
            wg.add(mesh(new THREE.BoxGeometry(w*0.24,w*0.10,L*0.40),alloy,0,-w*0.24,L*0.02,false));
          }
        }
      }else if(dropKind==='cluster'){
        wg.add(mesh(new THREE.BoxGeometry(w*0.60,w*0.30,L*0.34),dark,0,-w*0.26,0));
        wg.add(mesh(new THREE.BoxGeometry(w*0.64,w*0.07,L*0.36),alloy,0,-w*0.09,0,false));
        for(let iz=0;iz<3;iz++)for(let ix=0;ix<2;ix++){
          wg.add(mesh(new THREE.SphereGeometry(w*0.13,8,6),olive,(ix-0.5)*w*0.28,-w*0.48,-L*0.10+iz*L*0.10,false));
          wg.add(mesh(new THREE.ConeGeometry(w*0.045,L*0.08,6),noseRed,(ix-0.5)*w*0.28,-w*0.62,-L*0.10+iz*L*0.10,false).rotateX(Math.PI));
        }
      }else{
        wg.add(mesh(new THREE.BoxGeometry(w*0.56,w*0.30,L*0.34),dark,0,-w*0.24,0));
        wg.add(mesh(new THREE.SphereGeometry(w*0.20,9,7),solidMaterial(0x3a3348,{rough:.5,metal:.5}),0,-w*0.52,0,false));
        for(let s2=0;s2<6;s2++){const a=s2/6*Math.PI*2;const spk=mesh(new THREE.ConeGeometry(w*0.04,L*0.12,5),solidMaterial(0x9a6aff,{emissive:0x7a4aff,emissiveI:0.8}),Math.cos(a)*w*0.22,-w*0.52+Math.sin(a)*w*0.22,0,false);spk.rotation.z=a-Math.PI/2;wg.add(spk);}
      }
      reg(s<0?'left':'right',wg,0.28,'gun');
    }
    const compactBelly=minClearY>-(hullR*1.92+w*0.58);
    const bDropOff=compactBelly?Math.min(w*0.20,Math.max(0.02,(keelY-minClearY)*0.45)):w*0.34;
    const bg=new THREE.Group();bg.position.set(0,keelY-hullR*0.03,-L*0.02);dropMount.add(bg);
    bg.add(mesh(new THREE.BoxGeometry(w*0.38,w*0.12,L*0.28),alloy,0,-w*0.04,0,false));
    if(dropKind==='bomb'){
      const bScaleY=compactBelly?0.68:0.85;
      const bb=mesh(new THREE.SphereGeometry(w*0.30,12,10),olive,0,-bDropOff,0);bb.scale.set(0.92,bScaleY,1.92);bg.add(bb);
      bg.add(mesh(new THREE.CylinderGeometry(w*0.24,w*0.24,L*0.06,11),brass,0,-bDropOff,-L*0.10,false).rotateX(Math.PI/2));
      if(isUmpk)bg.add(mesh(new THREE.BoxGeometry(w*1.35,w*0.04,L*0.14),steel,0,-bDropOff*0.65,0,false));
      for(const rFin of[0,Math.PI/2])bg.add(mesh(new THREE.BoxGeometry(w*0.56,w*0.05,L*0.16),dark,0,-bDropOff,L*0.24,false).rotateZ(rFin));
    }else if(dropKind==='cluster'){
      bg.add(mesh(new THREE.BoxGeometry(w*0.95,w*0.22,L*0.32),dark,0,-bDropOff*0.72,0));
      for(let ix=-1;ix<=1;ix++)for(let iz=0;iz<3;iz++)bg.add(mesh(new THREE.SphereGeometry(w*0.11,8,6),olive,ix*w*0.30,-bDropOff*1.12,-L*0.10+iz*L*0.10,false));
    }else{
      bg.add(mesh(new THREE.BoxGeometry(w*0.86,w*0.22,L*0.32),dark,0,-bDropOff*0.72,0));
      for(let ix=-1;ix<=1;ix++)bg.add(mesh(new THREE.SphereGeometry(w*0.14,9,7),solidMaterial(0x3a3348,{rough:.5,metal:.5}),ix*w*0.29,-bDropOff*1.14,0,false));
    }
    reg('belly',bg,0.34,'gun');
  }

  // 4. Подкрыльевые ракеты на жёстких пилонах (slot = 'rocket' -> меняются НЕЗАВИСИМО от верхнего оружия!)
  if(pylonRocketKind){
    const rocketMount=new THREE.Group();rocketMount.name='rocketMount';g.add(rocketMount);
    const rOffY=dropKind?hullR*0.16:0, rOffX=dropKind?hullR*0.24:0;
    for(const s of[-1,1]){
      const pg=new THREE.Group();pg.position.set(s*(hpX+rOffX),hpY+rOffY,-L*0.02);rocketMount.add(pg);
      if(dropKind)pg.add(mesh(new THREE.BoxGeometry(hullR*0.32,hullR*0.10,L*0.18),steel,-s*hullR*0.16,hullR*0.04,0,false));
      pg.add(mesh(new THREE.BoxGeometry(w*0.32,w*0.14,L*0.56),alloy,0,-w*0.06,-L*0.06,false));
      pg.add(mesh(new THREE.BoxGeometry(w*0.16,w*0.20,L*0.12),dark,0,-w*0.14,-L*0.22,false));
      pg.add(mesh(new THREE.BoxGeometry(w*0.16,w*0.20,L*0.12),dark,0,-w*0.14,L*0.10,false));
      buildDetailedMissileMesh(pg,pylonRocketModel,pylonRocketKind,true);
      reg(s<0?'left':'right',pg,0.38,'rocket');
    }
  }

  // 5. Фиксированные верхние стволы (для снайперов / ночных типа Чёрного сапсана — slot = 'gun')
  if(pylonGunKind&&pylonGunKind!=='bomb'&&pylonGunKind!=='cluster'&&pylonGunKind!=='mine'){
    const gunMount=new THREE.Group();gunMount.name='gunMount';g.add(gunMount);
    const gx=hullR*1.12,gy=hullR*0.72;
    const dorsalBridge=mesh(new THREE.BoxGeometry(gx*2.05,hullR*0.13,L*0.20),steel,0,gy-hullR*0.14,-L*0.02,false);gunMount.add(dorsalBridge);
    const centerStem=mesh(new THREE.BoxGeometry(hullR*0.28,gy-hullR*0.18,hullR*0.30),dark,0,(gy-hullR*0.14)*0.5+hullR*0.10,0,false);gunMount.add(centerStem);
    reg('top',dorsalBridge,0.22,'gun');reg('top',centerStem,0.16,'gun');
    for(const s of[-1,1]){
      const fg=new THREE.Group();fg.position.set(s*gx,gy,-L*0.02);gunMount.add(fg);
      fg.add(mesh(new THREE.BoxGeometry(hullR*0.18,hullR*0.58,hullR*0.55),dark,0,-hullR*0.28,0,false));
      fg.add(mesh(new THREE.BoxGeometry(w*0.26,w*0.12,L*0.40),alloy,0,-w*0.10,-L*0.08,false));
      buildDetailedCannonMesh(fg,s,pylonGunModel,pylonGunKind);
      reg(s<0?'left':'right',fg,0.36,'gun');
    }
  }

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

  bodyPivot.add(mesh(latheBody(len,bodyR,an.plump?1.12:1),mats.body));
  const belly=mesh(new THREE.SphereGeometry(bodyR*0.86,16,12),mats.belly,0,-bodyR*0.22,-len*0.08);
  belly.scale.set(an.plump?0.96:0.86,an.plump?0.78:0.68,1.95);bodyPivot.add(belly);

  const neckPivot=new THREE.Group();neckPivot.position.set(0,bodyR*(an.owl?0.36:0.28),-len*(an.owl?0.30:0.36));bodyPivot.add(neckPivot);
  const neckLen=an.neck*len*(spec.id==='zhuravl'?1.45:spec.id==='lebed'?1.65:an.owl?0.68:1);
  const headR=len*0.165*(an.owl?1.32:an.disc?1.2:1)*(an.headScale||1);
  const neckRise=neckLen*(an.swanNeck?0.85:an.owl?0.52:0.70);
  const neckAdv=neckLen*(an.swanNeck?0.36:an.owl?0.35:0.54);
  const neckMat=(spec.id==='zhuravl'||spec.id==='lebed')?mats.body:mats.head;
  const skullMat=(spec.id==='zhuravl')?mats.body:mats.head;
  neckPivot.add(buildCurvedNeck(neckRise,neckAdv,bodyR*(an.owl?0.78:0.56),headR*(an.owl?0.82:0.64),!!an.swanNeck,neckMat));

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
  if((FACTIONS[factionId]||{}).gear==='shemag'&&factionId!=='tuareg'){
    const scarf=mesh(new THREE.TorusGeometry(bodyR*0.52,bodyR*0.18,8,16),
      new THREE.MeshStandardMaterial({map:shemagTexture(false),roughness:.92,transparent:false}),0,neckRise*0.18,-neckAdv*0.15,false);
    scarf.rotation.x=Math.PI/2-0.35;neckPivot.add(scarf);
  }else if(factionId==='tuareg'){
    const scarf=mesh(new THREE.TorusGeometry(bodyR*0.52,bodyR*0.19,8,16),
      new THREE.MeshStandardMaterial({map:shemagTexture(true),roughness:.92,transparent:false}),0,neckRise*0.18,-neckAdv*0.15,false);
    scarf.rotation.x=Math.PI/2-0.35;neckPivot.add(scarf);
  }

  const headPivot=new THREE.Group();headPivot.position.set(0,neckRise,-neckAdv);neckPivot.add(headPivot);
  const head=mesh(new THREE.SphereGeometry(headR,18,14),skullMat);
  if(an.owl)head.scale.set(1.36,1.12,0.92);else head.scale.set(an.disc?1.22:0.9,an.disc?1.1:0.86,1.22);
  headPivot.add(head);
  if(spec.id==='zhuravl'){
    const crown=mesh(new THREE.SphereGeometry(headR*0.62,12,8,0,Math.PI*2,0,Math.PI*0.45),mats.head,0,headR*0.48,0,false);
    crown.scale.set(0.85,0.7,1.1);headPivot.add(crown);
  }
  if(an.comb)headPivot.add(mesh(new THREE.BoxGeometry(headR*0.22,headR*0.44,headR*0.65),solidMaterial(0xb83838,{rough:.55}),0,headR*0.92,-headR*0.1,false));
  if(an.napeTuft){const nt=mesh(new THREE.ConeGeometry(headR*0.25,headR*0.8,7),mats.head,0,headR*0.5,headR*0.85,false);nt.rotation.x=Math.PI/2+0.4;headPivot.add(nt);}
  if(an.redFace){for(const s of[-1,1]){const rf=mesh(new THREE.SphereGeometry(headR*0.36,8,6),solidMaterial(0xd84622,{rough:.6}),s*headR*0.65,headR*0.12,-headR*0.52,false);rf.scale.set(0.5,0.65,1.15);headPivot.add(rf);}}
  if(an.disc){for(const s of[-1,1]){const d=mesh(new THREE.SphereGeometry(headR*0.66,14,10),mats.belly,s*headR*0.45,headR*0.06,-headR*0.62,false);d.scale.set(1.05,1.08,0.34);headPivot.add(d);headPivot.add(mesh(new THREE.TorusGeometry(headR*0.58,headR*0.075,7,18),mats.tail,s*headR*0.45,headR*0.06,-headR*0.72,false));}}
  if(an.mask){for(const s of[-1,1])headPivot.add(mesh(new THREE.BoxGeometry(headR*0.42,headR*0.26,headR*1.05),mats.dark,s*headR*0.76,headR*0.14,-headR*0.24,false));}

  const eyes=[];
  for(const s of[-1,1]){
    const eyeR=an.owl?headR*0.28:Math.min(headR*0.24,Math.max(headR*0.14,headR*(an.eye?an.eye/len*3.8:0.20)));
    const ex=an.owl?s*headR*0.44:s*headR*0.66, ey=an.owl?headR*0.14:headR*0.20, ez=an.owl?-headR*0.78:-headR*0.52;
    const eye=mesh(new THREE.SphereGeometry(eyeR,10,8),mats.eye,ex,ey,ez,false);
    headPivot.add(eye);eyes.push(eye);
    if(an.owl)headPivot.add(mesh(new THREE.SphereGeometry(eyeR*0.52,8,6),mats.dark,ex,ey,ez-eyeR*0.55,false));
    headPivot.add(mesh(new THREE.SphereGeometry(eyeR*0.28,6,5),solidMaterial(0xffffff,{emissive:0xffffff,emissiveI:2.2}),ex+s*eyeR*0.15,ey+eyeR*0.2,ez-eyeR*0.78,false));
    if((an.brow||an.beak==='hook')&&!an.owl){
      const brow=mesh(new THREE.BoxGeometry(headR*0.46,headR*0.12,headR*0.48),mats.head,s*headR*0.60,headR*0.44,-headR*0.46,false);
      brow.rotation.z=s*-0.35;brow.rotation.y=s*0.25;headPivot.add(brow);
    }
    if(an.earTufts){
      const tuft=new THREE.Group();
      for(let i=0;i<3;i++){const f=new THREE.Mesh(featherGeometry(headR*1.15,headR*0.24),mats.tail);f.rotation.z=Math.PI/2-s*(0.52+i*0.14);f.rotation.y=-s*0.2;f.castShadow=false;tuft.add(f);}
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
      f.rotation.z=Math.PI/2-0.38+(i-(n-1)/2)*0.2;f.rotation.y=-Math.PI/2+(i-(n-1)/2)*0.16;f.castShadow=false;crest.add(f);
    }
    headPivot.add(crest);
  }
  if(an.ruff){const r=mesh(new THREE.TorusGeometry(headR*1.15,headR*0.38,9,18),mats.belly,0,neckRise*0.15,-neckAdv*0.15);r.rotation.x=Math.PI/2-0.35;neckPivot.add(r);}
  headPivot.add(buildHeadGear(factionId,headR,spec));

  const hullR=bodyR*(an.plump?1.12:1);
  const tailPivot=new THREE.Group();tailPivot.position.set(0,bodyR*0.08,len*0.44);bodyPivot.add(tailPivot);
  tailPivot.add(buildTail(spec,mats));
  for(const dy of[0.06,-0.05])for(let i=-2;i<=2;i++){
    const cf=new THREE.Mesh(featherGeometry(len*0.18,len*0.055),dy>0?mats.body:mats.belly);
    cf.position.set(i*len*0.032,dy*len,0);cf.rotation.y=-Math.PI/2+i*0.11;cf.castShadow=false;tailPivot.add(cf);
  }

  const facInfo=FACTIONS[factionId]||FACTIONS.ru;
  const navMatL=solidMaterial(0x111111,{emissive:0xff2a2a,emissiveI:1.7});
  const navMatR=solidMaterial(0x111111,{emissive:0x22ff66,emissiveI:1.7});
  const tipStripeMat=solidMaterial(facInfo.accent,{rough:.55,metal:.2,emissive:facInfo.accent,emissiveI:0.25});
  function wing(side){
    const rootW=new THREE.Group();rootW.position.set(side*hullR*0.82,bodyR*0.40,-len*0.12);bodyPivot.add(rootW);
    const innerLen=Math.max(0.06,spec.span*(an.innerLen?0.34:0.41));
    const outerLen=Math.max(0.06,spec.span*0.5-innerLen);
    const chord=len*0.38*(an.chordScale||1);
    rootW.add(wingFoil(innerLen,chord,len*0.045,mats.wing,side));
    const covert=wingFoil(innerLen*0.78,chord*0.52,len*0.032,an.scapularWhite?mats.belly:mats.body,side);
    covert.position.set(0,len*0.018,-chord*0.16);rootW.add(covert);
    for(let k=0;k<3;k++){
      const sf=new THREE.Mesh(featherGeometry(chord*0.62,len*0.08),mats.body);
      sf.position.set(side*(0.02+k*innerLen*0.11),len*0.024,-chord*0.05+k*chord*0.08);
      sf.rotation.y=-Math.PI/2+side*(0.16+k*0.06);sf.castShadow=false;rootW.add(sf);
    }
    const markSize=Math.min(chord*0.58,innerLen*0.38);
    if(markSize>0.03){
      const topMark=factionMarkMesh(factionId,facInfo.color,markSize);
      topMark.rotation.x=-Math.PI/2;topMark.position.set(side*innerLen*0.54,len*0.030,chord*0.02);rootW.add(topMark);
      const botMark=factionMarkMesh(factionId,facInfo.color,markSize);
      botMark.rotation.x=Math.PI/2;botMark.position.set(side*innerLen*0.54,-len*0.028,chord*0.02);rootW.add(botMark);
    }
    const secN=Math.max(4,Math.round(an.inner||5));
    for(let i=0;i<secN;i++){
      const t=i/(secN-1);
      const f=new THREE.Mesh(featherGeometry(chord*0.72,len*0.085),mats.wing);
      f.position.set(side*(0.05+t*innerLen*0.88),-len*0.006,chord*0.24+t*chord*0.08);
      f.rotation.y=-Math.PI/2+(side>0?0.12:-0.12);f.castShadow=false;rootW.add(f);
    }
    const outer=new THREE.Group();outer.position.set(side*innerLen,0,chord*0.14);rootW.add(outer);
    outer.add(wingFoil(outerLen*0.62,chord*0.58,len*0.03,mats.wing,side));
    outer.add(mesh(new THREE.BoxGeometry(outerLen*0.11,len*0.028,chord*0.46),tipStripeMat,side*outerLen*0.52,len*0.005,chord*0.02,false));
    if(factionId==='wagner'){
      const wl=mesh(new THREE.BoxGeometry(outerLen*0.06,len*0.14,chord*0.34),tipStripeMat,side*outerLen*0.64,len*0.06,chord*0.04,false);wl.rotation.z=side*-0.42;outer.add(wl);
    }else if(factionId==='ru'||factionId==='sso'){
      outer.add(mesh(new THREE.CylinderGeometry(len*0.026,len*0.022,chord*0.72,8),mats.dark,side*outerLen*0.62,0,0,false).rotateX(Math.PI/2));
    }else if(factionId==='ukr'||factionId==='magyar'||factionId==='usa'||factionId==='usmc'){
      outer.add(mesh(new THREE.BoxGeometry(outerLen*0.07,len*0.024,chord*0.64),solidMaterial(factionId==='usa'?0x525d6d:0x3a4a5e,{rough:.4,metal:.5}),side*outerLen*0.62,0,-chord*0.05,false));
    }else if(factionId==='africa'||factionId==='tuareg'||factionId==='nato'||factionId==='uk'||factionId==='de'){
      const dTip=mesh(new THREE.BoxGeometry(outerLen*0.16,len*0.030,chord*0.44),tipStripeMat,side*outerLen*0.62,len*0.025,chord*0.04,false);dTip.rotation.z=side*0.24;outer.add(dTip);
    }else{
      outer.add(mesh(new THREE.ConeGeometry(len*0.032,chord*0.48,5),mats.dark,side*outerLen*0.62,0,chord*0.12,false).rotateX(Math.PI/2));
    }
    outer.add(mesh(new THREE.SphereGeometry(Math.max(0.008,len*0.022),7,5),side<0?navMatL:navMatR,side*outerLen*0.60,len*0.004,-chord*0.16,false));
    const primN=Math.max(5,Math.round(an.outer||7));
    for(let i=0;i<primN;i++){
      const t=i/(primN-1), fl=outerLen*(0.65+t*0.48);
      const f=new THREE.Mesh(featherGeometry(fl,len*0.088),i<2?mats.tail:mats.wing);
      f.position.set(side*outerLen*0.18,-0.008*i,t*chord*0.16);
      f.rotation.y=side>0?(-0.14-t*0.62):(Math.PI+0.14+t*0.62);f.castShadow=false;outer.add(f);
    }
    return {rootW,outer,innerLen,outerLen};
  }
  const lw=wing(-1),rw=wing(1);

  const mount=new THREE.Group();mount.position.set(0,hullR*0.92,len*0.01);bodyPivot.add(mount);
  const equip=buildEquipment(factionId,mats,spec,hullR);bodyPivot.add(equip);

  const legs=[];
  for(const s of[-1,1]){
    const leg=buildLeg(s,spec,mats,factionId);
    leg.hip.position.set(s*bodyR*0.48,bodyY-bodyR*0.32,len*0.08);
    root.add(leg.hip);legs.push(leg);
  }

  root.userData={spec,factionId,bodyR:hullR,bodyY,mount,mats};
  return {
    root,spec,factionId,
    parts:{bodyPivot,neckPivot,headPivot,tailPivot,
      lwRoot:lw.rootW,lwOuter:lw.outer,rwRoot:rw.rootW,rwOuter:rw.outer,
      legs,eyes,crest,pouch:beak.userData.pouch||null,equip,mount,beak},
    mats,
    setWeapon(gunArg,rocketArg=null,animate='all'){
      const disposeDeep=(o)=>{o.traverse(n=>{if(n.geometry)n.geometry.dispose();});};
      while(mount.children.length){const c=mount.children[0];mount.remove(c);disposeDeep(c);}
      const built=buildWeaponMount(gunArg,spec,mats,rocketArg);
      const mask=(animate===true||animate==='all')?'all':(animate==='gun'||animate==='rocket'?animate:null);
      built.userData.animMask=mask;
      built.userData.swapT=mask?0:undefined;
      mount.add(built);
    }
  };
}
