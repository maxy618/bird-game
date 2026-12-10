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

export function patchTexture(factionId,accentCss){
  const kind=factionId||'wagner';
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  const field={wagner:'#17181c',ru:'#101a2b',ukr:'#1a2436',africa:'#221a0d',isis:'#0a0a0a'}[kind]||'#17181c';
  x.fillStyle=field;x.fillRect(0,0,128,128);
  x.strokeStyle=accentCss;x.lineWidth=4;x.strokeRect(5,5,118,118);
  x.strokeStyle='rgba(255,255,255,.28)';x.lineWidth=1.5;x.strokeRect(11,11,106,106);
  const star=(cx,cy,r,col)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<10;i++){const rr=i%2?r*0.42:r,a=-Math.PI/2+i*Math.PI/5;const px=cx+Math.cos(a)*rr,py=cy+Math.sin(a)*rr;i?x.lineTo(px,py):x.moveTo(px,py);}x.closePath();x.fill();};
  if(kind==='wagner'||kind==='skull'){
    x.fillStyle='#e8e4da';
    x.beginPath();x.arc(64,50,26,0,Math.PI*2);x.fill();
    x.fillRect(48,62,32,19);
    x.fillStyle='#17181c';
    x.beginPath();x.arc(54,51,7,0,Math.PI*2);x.arc(74,51,7,0,Math.PI*2);x.fill();
    x.beginPath();x.moveTo(64,56);x.lineTo(59,66);x.lineTo(69,66);x.closePath();x.fill();
    x.fillRect(60,66,8,12);
    x.fillStyle='#c43a2a';x.fillRect(24,100,80,10);x.fillRect(24,15,80,6);
    x.fillStyle='#fff';x.font='700 10px monospace';x.textAlign='center';x.fillText('ЧВК ВАГНЕР',64,95);
  }else if(kind==='ru'){
    // Триколор-полоса + звезда ВКС РФ
    x.fillStyle='#f0f2f6';x.fillRect(22,15,84,5);
    x.fillStyle='#2a68d8';x.fillRect(22,20,84,5);
    x.fillStyle='#d8322a';x.fillRect(22,25,84,5);
    star(64,62,23,'#e83028');
    x.strokeStyle='#ffffff';x.lineWidth=2;x.stroke();
    x.fillStyle='#eef4ff';x.font='700 12px monospace';x.textAlign='center';x.fillText('ВС РФ · ВКС',64,108);
  }else if(kind==='ukr'){
    x.fillStyle='#2a5fa8';x.beginPath();x.moveTo(32,20);x.lineTo(96,20);x.lineTo(96,60);x.lineTo(64,74);x.lineTo(32,60);x.closePath();x.fill();
    x.fillStyle='#ffd24d';x.beginPath();x.moveTo(32,60);x.lineTo(96,60);x.lineTo(96,74);x.lineTo(64,94);x.lineTo(32,74);x.closePath();x.fill();
    x.strokeStyle='#eef2f8';x.lineWidth=5;x.lineCap='round';
    x.beginPath();x.moveTo(64,26);x.lineTo(64,72);x.stroke();
    x.beginPath();x.moveTo(48,34);x.quadraticCurveTo(48,56,64,56);x.quadraticCurveTo(80,56,80,34);x.stroke();
    x.beginPath();x.moveTo(41,26);x.lineTo(41,44);x.moveTo(87,26);x.lineTo(87,44);x.stroke();
    x.fillStyle='#ffd24d';x.font='700 12px monospace';x.textAlign='center';x.fillText('ВСУ',64,112);
  }else if(kind==='africa'){
    x.strokeStyle='#c9a35c';x.lineWidth=4;
    x.beginPath();x.moveTo(30,18);x.lineTo(98,18);x.lineTo(98,64);x.quadraticCurveTo(98,90,64,104);x.quadraticCurveTo(30,90,30,64);x.closePath();x.stroke();
    x.fillStyle='#e8b64d';x.beginPath();x.arc(64,46,14,0,Math.PI*2);x.fill();
    x.fillStyle='#c9a35c';
    x.beginPath();x.moveTo(38,88);x.lineTo(50,78);x.lineTo(62,88);x.lineTo(74,78);x.lineTo(88,88);x.lineTo(88,96);x.lineTo(38,96);x.closePath();x.fill();
    x.fillStyle='#f0d9a0';x.font='700 11px monospace';x.textAlign='center';x.fillText('АФРИКА',64,114);
  }else{
    x.fillStyle='#e8e8e8';
    x.beginPath();x.moveTo(24,84);x.lineTo(64,40);x.lineTo(104,84);x.lineTo(92,84);x.lineTo(64,56);x.lineTo(36,84);x.closePath();x.fill();
    x.fillRect(30,96,68,5);
  }
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}

export function shemagTexture(){
  const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');
  x.fillStyle='#c9a876';x.fillRect(0,0,128,128);
  x.strokeStyle='#8a6f45';x.lineWidth=3;
  for(let i=0;i<=128;i+=16){x.beginPath();x.moveTo(i,0);x.lineTo(i,128);x.stroke();x.beginPath();x.moveTo(0,i);x.lineTo(128,i);x.stroke();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}

const markCache=new Map();
export function factionMarkTexture(factionId,accentCss){
  const kind=factionId||'wagner';
  const key=kind+'_'+accentCss;
  if(markCache.has(key))return markCache.get(key);
  const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  const cx=128,cy=118;
  x.clearRect(0,0,256,256);
  x.fillStyle='rgba(12,12,14,0.92)';x.beginPath();x.arc(cx,cy,92,0,Math.PI*2);x.fill();
  x.lineWidth=10;x.strokeStyle=accentCss;x.stroke();
  x.lineWidth=3;x.strokeStyle='rgba(255,255,255,0.82)';x.beginPath();x.arc(cx,cy,78,0,Math.PI*2);x.stroke();
  const star=(px,py,r,col)=>{x.fillStyle=col;x.beginPath();for(let i=0;i<10;i++){const rr=i%2?r*0.42:r,a=-Math.PI/2+i*Math.PI/5;const qx=px+Math.cos(a)*rr,qy=py+Math.sin(a)*rr;i?x.lineTo(qx,qy):x.moveTo(qx,qy);}x.closePath();x.fill();};
  if(kind==='wagner'){
    x.fillStyle='#e8e4da';x.beginPath();x.arc(cx,cy-18,42,0,Math.PI*2);x.fill();x.fillRect(cx-26,cy+12,52,30);
    x.fillStyle='#17181c';x.beginPath();x.arc(cx-17,cy-20,11,0,Math.PI*2);x.arc(cx+17,cy-20,11,0,Math.PI*2);x.fill();
    x.beginPath();x.moveTo(cx,cy-8);x.lineTo(cx-8,cy+8);x.lineTo(cx+8,cy+8);x.closePath();x.fill();x.fillRect(cx-6,cy+12,12,20);
    x.fillStyle='#e8e4da';for(let i=0;i<4;i++)x.fillRect(cx-20+i*11,cy+42,6,14);
    x.fillStyle='#c43a2a';x.fillRect(cx-54,cy+62,108,14);
    x.fillStyle='#fff';x.font='700 15px monospace';x.textAlign='center';x.fillText('ВАГНЕР',cx,cy+73);
  }else if(kind==='ru'){
    // Триколор + красная звезда ВКС в белой кайме
    x.fillStyle='#f4f6fa';x.fillRect(cx-54,cy-54,108,8);
    x.fillStyle='#2a68d8';x.fillRect(cx-54,cy-46,108,8);
    x.fillStyle='#e03428';x.fillRect(cx-54,cy-38,108,8);
    star(cx,cy+10,38,'#ffffff');star(cx,cy+10,31,'#e03428');
    x.font='700 16px monospace';x.textAlign='center';x.fillStyle='#ffffff';x.fillText('ВС РФ',cx,cy+68);
  }else if(kind==='ukr'){
    x.fillStyle='#2a5fa8';x.beginPath();x.moveTo(cx-48,cy-56);x.lineTo(cx+48,cy-56);x.lineTo(cx+48,cy+2);x.lineTo(cx,cy+24);x.lineTo(cx-48,cy+2);x.closePath();x.fill();
    x.fillStyle='#ffd24d';x.beginPath();x.moveTo(cx-48,cy+2);x.lineTo(cx+48,cy+2);x.lineTo(cx,cy+52);x.closePath();x.fill();
    x.strokeStyle='#eef2f8';x.lineWidth=8;x.lineCap='round';x.beginPath();x.moveTo(cx,cy-44);x.lineTo(cx,cy+14);x.stroke();
    x.beginPath();x.moveTo(cx-26,cy-36);x.quadraticCurveTo(cx-26,cy+2,cx,cy+2);x.quadraticCurveTo(cx+26,cy+2,cx+26,cy-36);x.stroke();
    x.beginPath();x.moveTo(cx-36,cy-44);x.lineTo(cx-36,cy-24);x.moveTo(cx+36,cy-44);x.lineTo(cx+36,cy-24);x.stroke();
    x.fillStyle='#ffd24d';x.font='700 16px monospace';x.textAlign='center';x.fillText('ВСУ',cx,cy+74);
  }else if(kind==='africa'){
    x.strokeStyle='#c9a35c';x.lineWidth=7;x.beginPath();x.moveTo(cx-48,cy-52);x.lineTo(cx+48,cy-52);x.lineTo(cx+48,cy+8);x.quadraticCurveTo(cx+48,cy+52,cx,cy+68);x.quadraticCurveTo(cx-48,cy+52,cx-48,cy+8);x.closePath();x.stroke();
    x.fillStyle='#e8b64d';x.beginPath();x.arc(cx,cy-14,22,0,Math.PI*2);x.fill();
    x.fillStyle='#c9a35c';x.beginPath();x.moveTo(cx-42,cy+56);x.lineTo(cx-28,cy+40);x.lineTo(cx-14,cy+56);x.lineTo(cx,cy+40);x.lineTo(cx+14,cy+56);x.lineTo(cx+28,cy+40);x.lineTo(cx+42,cy+56);x.lineTo(cx+42,cy+68);x.lineTo(cx-42,cy+68);x.closePath();x.fill();
    x.fillStyle='#f4dfb0';x.font='700 15px monospace';x.textAlign='center';x.fillText('АФРИКА',cx,cy+84);
  }else{
    x.fillStyle='#e8e8e8';x.beginPath();x.moveTo(cx-58,cy+34);x.lineTo(cx,cy-48);x.lineTo(cx+58,cy+34);x.lineTo(cx+42,cy+34);x.lineTo(cx,cy-8);x.lineTo(cx-42,cy+34);x.closePath();x.fill();
    x.fillRect(cx-46,cy+44,92,8);
  }
  x.fillStyle='rgba(255,255,255,0.92)';x.font='700 17px monospace';x.textAlign='center';x.fillText('07',cx,cy+106);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;markCache.set(key,t);return t;
}
export function factionMarkMesh(factionId,accentCss,size){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshStandardMaterial({map:factionMarkTexture(factionId,accentCss),transparent:true,roughness:0.82,metalness:0.08,polygonOffset:true,polygonOffsetFactor:-2,depthWrite:false}));
  m.renderOrder=5;return m;
}
