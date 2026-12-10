import * as THREE from 'three';

const cache=new Map();
let sharedBump=null;

function getFeatherBump(){
  if(sharedBump)return sharedBump;
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.fillStyle='#808080';x.fillRect(0,0,128,128);
  for(let row=0;row<4;row++){
    const y0=row*32;
    x.fillStyle='#a8a8a8';x.fillRect(0,y0+14,128,3);
    x.strokeStyle='rgba(220,220,220,0.28)';x.lineWidth=1.2;
    for(let i=0;i<128;i+=5){
      x.beginPath();x.moveTo(i,y0+15);x.lineTo(i+9,y0+2);x.stroke();
      x.beginPath();x.moveTo(i,y0+16);x.lineTo(i+9,y0+30);x.stroke();
    }
  }
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);
  sharedBump=t;
  return t;
}

function plumageTexture(color){
  const col=new THREE.Color(color);
  const base='#'+col.getHexString();
  const dark='#'+col.clone().multiplyScalar(0.72).getHexString();
  const light='#'+col.clone().lerp(new THREE.Color(0xffffff),0.18).getHexString();
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.fillStyle=base;x.fillRect(0,0,128,128);
  const cols=4,rows=6,cw=128/cols,rh=128/rows;
  for(let r=0;r<=rows;r++){
    const off=(r%2)*(cw*0.5);
    for(let q=-1;q<=cols;q++){
      const cx=q*cw+off,cy=r*rh;
      const g=x.createLinearGradient(cx,cy-rh*0.6,cx,cy+rh*0.6);
      g.addColorStop(0,dark);g.addColorStop(0.55,base);g.addColorStop(1,light);
      x.fillStyle=g;
      x.beginPath();x.ellipse(cx,cy,cw*0.54,rh*0.65,0,0,Math.PI*2);x.fill();
      x.strokeStyle=dark;x.lineWidth=0.9;x.globalAlpha=0.35;x.stroke();x.globalAlpha=1;
    }
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);
  return t;
}

export function featherMaterial(color,{irid=0,rough=0.78}={}){
  const k=color+'_'+irid+'_'+rough;
  if(cache.has(k))return cache.get(k);
  const m=new THREE.MeshPhysicalMaterial({
    color:0xffffff,
    map:plumageTexture(color),
    bumpMap:getFeatherBump(),
    bumpScale:0.016,
    roughness:rough,
    metalness:0.04,
    sheen:0.7,
    sheenRoughness:0.5,
    sheenColor:new THREE.Color(color).lerp(new THREE.Color(0xffffff),0.38),
    iridescence:irid?0.85:0,
    iridescenceIOR:1.32,
    transparent:false,opacity:1,depthWrite:true,depthTest:true,side:THREE.DoubleSide
  });
  cache.set(k,m);return m;
}

export function solidMaterial(color,{rough=0.82,metal=0.08,emissive=0x000000,emissiveI=0}={}){
  const k=`s${color}_${rough}_${metal}_${emissive}_${emissiveI}`;
  if(cache.has(k))return cache.get(k);
  const m=new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,emissive,emissiveIntensity:emissiveI,transparent:false,opacity:1,depthWrite:true,depthTest:true});
  cache.set(k,m);return m;
}

const featherGeoCache=new Map();
export function featherGeometry(len,wid){
  const key=len.toFixed(2)+'_'+wid.toFixed(2);
  if(featherGeoCache.has(key))return featherGeoCache.get(key);
  const g=new THREE.PlaneGeometry(len,wid,7,2);
  g.translate(len/2,0,0);
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),t=x/Math.max(len,0.001);
    const y0=pos.getY(i);
    const taper=t<0.15?(0.55+t*3.0):(t>0.55?Math.max(0.08,1-(t-0.55)*2.0):1);
    pos.setZ(i,y0*taper);
    pos.setY(i,Math.sin(t*Math.PI)*0.025*len-t*t*0.045*len);
  }
  g.computeVertexNormals();
  featherGeoCache.set(key,g);
  return g;
}

function drawStar(x,px,py,r,col){
  x.fillStyle=col;x.beginPath();
  for(let i=0;i<10;i++){
    const rr=i%2?r*0.40:r,a=-Math.PI/2+i*Math.PI/5;
    const qx=px+Math.cos(a)*rr,qy=py+Math.sin(a)*rr;
    i?x.lineTo(qx,qy):x.moveTo(qx,qy);
  }
  x.closePath();x.fill();
}

export function shemagTexture(indigo=false){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.fillStyle=indigo?'#202a46':'#c9a876';x.fillRect(0,0,128,128);
  x.strokeStyle=indigo?'#3f5488':'#8a6f45';x.lineWidth=3;
  for(let i=0;i<=128;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i,128);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(128,i);x.stroke();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}

const markCache=new Map();
export function factionMarkTexture(factionId,accentCss='#ff5a3c'){
  const kind=factionId||'wagner';
  const key=kind+'_'+accentCss;
  if(markCache.has(key))return markCache.get(key);
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  const cx=128,cy=128;
  x.clearRect(0,0,256,256);
  x.fillStyle='rgba(12,15,21,0.92)';x.beginPath();x.arc(cx,cy,106,0,Math.PI*2);x.fill();
  x.lineWidth=10;x.strokeStyle=accentCss;x.stroke();
  x.lineWidth=3;x.strokeStyle='rgba(255,255,255,0.78)';x.beginPath();x.arc(cx,cy,92,0,Math.PI*2);x.stroke();

  if(kind==='wagner'){
    x.fillStyle='#e8e4da';x.beginPath();x.arc(cx,cy-18,38,0,Math.PI*2);x.fill();x.fillRect(cx-24,cy+10,48,28);
    x.fillStyle='#17181c';x.beginPath();x.arc(cx-15,cy-20,10,0,Math.PI*2);x.arc(cx+15,cy-20,10,0,Math.PI*2);x.fill();
    x.beginPath();x.moveTo(cx,cy-8);x.lineTo(cx-7,cy+7);x.lineTo(cx+7,cy+7);x.closePath();x.fill();x.fillRect(cx-5,cy+12,10,18);
    x.fillStyle='#c43a2a';x.fillRect(cx-52,cy+52,104,13);
    x.fillStyle='#fff';x.font='700 15px monospace';x.textAlign='center';x.fillText('ВАГНЕР',cx,cy+63);
  }else if(kind==='ru'){
    x.fillStyle='#f4f6fa';x.fillRect(cx-52,cy-54,104,8);
    x.fillStyle='#2a68d8';x.fillRect(cx-52,cy-46,104,8);
    x.fillStyle='#e03428';x.fillRect(cx-52,cy-38,104,8);
    drawStar(x,cx,cy+12,38,'#ffffff');drawStar(x,cx,cy+12,31,'#e03428');
    x.font='700 16px monospace';x.textAlign='center';x.fillStyle='#ffffff';x.fillText('ВС РФ',cx,cy+70);
  }else if(kind==='africa'){
    x.strokeStyle='#d4a652';x.lineWidth=6;
    x.beginPath();x.moveTo(cx-46,cy-48);x.lineTo(cx+46,cy-48);x.lineTo(cx+46,cy+8);x.quadraticCurveTo(cx+46,cy+46,cx,cy+62);x.quadraticCurveTo(cx-46,cy+46,cx-46,cy+8);x.closePath();x.stroke();
    x.fillStyle='#f0f2f6';x.fillRect(cx-34,cy-36,68,6);
    x.fillStyle='#2a68d8';x.fillRect(cx-34,cy-30,68,6);
    x.fillStyle='#e03428';x.fillRect(cx-34,cy-24,68,6);
    drawStar(x,cx,cy+14,22,'#e8b64d');
    x.fillStyle='#f4dfb0';x.font='700 14px monospace';x.textAlign='center';x.fillText('АФРИКА',cx,cy+78);
  }else if(kind==='ukr'||kind==='magyar'||kind==='sso'){
    x.fillStyle=kind==='magyar'?'#284624':'#2a5fa8';
    x.beginPath();x.moveTo(cx-44,cy-52);x.lineTo(cx+44,cy-52);x.lineTo(cx+44,cy+2);x.lineTo(cx,cy+24);x.lineTo(cx-44,cy+2);x.closePath();x.fill();
    x.fillStyle=kind==='sso'?'#6498e0':'#ffd24d';
    x.beginPath();x.moveTo(cx-44,cy+2);x.lineTo(cx+44,cy+2);x.lineTo(cx,cy+48);x.closePath();x.fill();
    x.strokeStyle='#eef2f8';x.lineWidth=7;x.lineCap='round';
    x.beginPath();x.moveTo(cx,cy-40);x.lineTo(cx,cy+16);x.stroke();
    x.beginPath();x.moveTo(cx-24,cy-32);x.quadraticCurveTo(cx-24,cy+2,cx,cy+2);x.quadraticCurveTo(cx+24,cy+2,cx+24,cy-32);x.stroke();
    x.beginPath();x.moveTo(cx-33,cy-40);x.lineTo(cx-33,cy-20);x.moveTo(cx+33,cy-40);x.lineTo(cx+33,cy-20);x.stroke();
    x.fillStyle='#ffffff';x.font='700 15px monospace';x.textAlign='center';
    x.fillText(kind==='magyar'?'414-БПС':kind==='sso'?'ССО':'ВСУ',cx,cy+72);
  }else if(kind==='usa'||kind==='usmc'){
    // ОЗ ВВС / КМП США: звезда + боковые крылья с красной/золотой полосой
    x.fillStyle='#e8eef6';x.fillRect(cx-78,cy-18,156,36);
    x.fillStyle='#1b2e52';x.fillRect(cx-72,cy-12,144,24);
    x.fillStyle='#c8362a';x.fillRect(cx-72,cy-4,144,8);
    x.fillStyle='#1b2e52';x.beginPath();x.arc(cx,cy,36,0,Math.PI*2);x.fill();
    drawStar(x,cx,cy,32,'#f4f7fb');
    x.fillStyle=kind==='usmc'?'#b8e8a8':'#8cd0ff';x.font='700 15px monospace';x.textAlign='center';
    x.fillText(kind==='usmc'?'USMC':'USAF',cx,cy+66);
  }else if(kind==='de'){
    // Железный крест Бундесвера + флаг ФРГ
    x.fillStyle='#141414';x.fillRect(cx-48,cy-62,96,7);
    x.fillStyle='#d42a2a';x.fillRect(cx-48,cy-55,96,7);
    x.fillStyle='#e8b820';x.fillRect(cx-48,cy-48,96,7);
    x.fillStyle='#ffffff';
    x.beginPath();x.moveTo(cx-18,cy-32);x.lineTo(cx+18,cy-32);x.lineTo(cx+10,cy+6);x.lineTo(cx+44,cy-2);x.lineTo(cx+44,cy+30);x.lineTo(cx+10,cy+22);x.lineTo(cx+18,cy+54);x.lineTo(cx-18,cy+54);x.lineTo(cx-10,cy+22);x.lineTo(cx-44,cy+30);x.lineTo(cx-44,cy-2);x.lineTo(cx-10,cy+6);x.closePath();x.fill();
    x.fillStyle='#16181e';
    x.beginPath();x.moveTo(cx-13,cy-26);x.lineTo(cx+13,cy-26);x.lineTo(cx+7,cy+8);x.lineTo(cx+38,cy+2);x.lineTo(cx+38,cy+24);x.lineTo(cx+7,cy+18);x.lineTo(cx+13,cy+48);x.lineTo(cx-13,cy+48);x.lineTo(cx-7,cy+18);x.lineTo(cx-38,cy+24);x.lineTo(cx-38,cy+2);x.lineTo(cx-7,cy+8);x.closePath();x.fill();
    x.fillStyle='#c4e89a';x.font='700 14px monospace';x.textAlign='center';x.fillText('BW/EU',cx,cy+76);
  }else if(kind==='nato'||kind==='uk'){
    // Кокарда ВКС Франции / RAF Великобритании
    x.fillStyle=kind==='uk'?'#204894':'#d4322a';x.beginPath();x.arc(cx,cy-6,58,0,Math.PI*2);x.fill();
    x.fillStyle='#f4f6fa';x.beginPath();x.arc(cx,cy-6,38,0,Math.PI*2);x.fill();
    x.fillStyle=kind==='uk'?'#d4322a':'#204894';x.beginPath();x.arc(cx,cy-6,20,0,Math.PI*2);x.fill();
    x.fillStyle='#d8f8ee';x.font='700 15px monospace';x.textAlign='center';
    x.fillText(kind==='uk'?'RAF/UK':'FR/NATO',cx,cy+74);
  }else if(kind==='tuareg'){
    // Южный / Агадезский крест Туарегов + золотой щит
    x.strokeStyle='#d49a48';x.lineWidth=6;
    x.beginPath();x.arc(cx,cy-20,18,0,Math.PI*2);x.stroke();
    x.fillStyle='#e8b85a';
    x.fillRect(cx-5,cy-2,10,56);
    x.fillRect(cx-34,cy+10,68,10);
    x.fillStyle='#f4dfb0';x.font='700 14px monospace';x.textAlign='center';x.fillText('АЗАВАД',cx,cy+76);
  }else{
    x.fillStyle='#e8e8e8';
    x.beginPath();x.moveTo(cx-54,cy+30);x.lineTo(cx,cy-44);x.lineTo(cx+54,cy+30);x.lineTo(cx+38,cy+30);x.lineTo(cx,cy-10);x.lineTo(cx-38,cy+30);x.closePath();x.fill();
    x.fillRect(cx-44,cy+40,88,7);
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;markCache.set(key,t);return t;
}

export function factionMarkMesh(factionId,accentCss,size){
  const m=new THREE.Mesh(
    new THREE.PlaneGeometry(size,size),
    new THREE.MeshStandardMaterial({map:factionMarkTexture(factionId,accentCss),transparent:true,roughness:0.8,metalness:0.12,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false})
  );
  m.renderOrder=5;return m;
}

const tagCache=new Map();
export function legTagTexture(birdCode,unitShort,accentCss){
  const key=`${birdCode}_${unitShort}_${accentCss}`;
  if(tagCache.has(key))return tagCache.get(key);
  const c=document.createElement('canvas');c.width=128;c.height=192;const x=c.getContext('2d');
  // Матовый титановый армейский жетон на лапу птицы
  const g=x.createLinearGradient(0,0,128,192);
  g.addColorStop(0,'#98a2b2');g.addColorStop(0.5,'#646d7a');g.addColorStop(1,'#3c434d');
  x.fillStyle=g;x.fillRect(0,0,128,192);
  x.strokeStyle='#c8d2de';x.lineWidth=6;x.strokeRect(4,4,120,184);
  x.fillStyle=accentCss;x.fillRect(10,16,108,16);
  x.fillStyle='#141820';x.beginPath();x.arc(64,14,7,0,Math.PI*2);x.fill();
  x.fillStyle='#f4f8ff';x.font='800 38px monospace';x.textAlign='center';
  x.fillText(birdCode,64,88);
  x.font='700 18px monospace';x.fillStyle='#d8e4f4';
  x.fillText(String(unitShort||'BRD').slice(0,7),64,124);
  x.fillStyle='rgba(255,255,255,0.28)';
  for(let y=144;y<=168;y+=8)x.fillRect(22,y,84,3);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;tagCache.set(key,t);return t;
}
