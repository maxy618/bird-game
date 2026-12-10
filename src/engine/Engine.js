import * as THREE from 'three';
import { skyMaterial } from '../shaders/Shaders.js';
// Forward-рендер v2.0: чёткая PCF-тень + солнце + атмосферный контровой/rim-свет + кэшированный PMREM IBL.
export const PRESETS={
  ultra:{name:'ULTRA',dpr:1.5,shadow:2048,bloom:0.22,clouds:34},
  high:{name:'HIGH',dpr:1.0,shadow:1024,bloom:0.17,clouds:24},
  perf:{name:'PERF',dpr:0.9,shadow:1024,bloom:0.11,clouds:14}
};
export class Engine{
  constructor(container){
    this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',stencil:false});
    this.renderer.toneMapping=THREE.AgXToneMapping;
    this.renderer.toneMappingExposure=1.10;
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);
    this.scene=new THREE.Scene();
    this.camera=new THREE.PerspectiveCamera(86,1,0.28,24000);
    this.camera.position.set(0,6,14);
    this.preset=PRESETS.high;
    this.pipeline=null;
    this.sun=new THREE.DirectionalLight(0xffffff,2.8);
    this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(1024,1024);
    const sc=this.sun.shadow.camera;
    sc.left=-110;sc.right=110;sc.top=110;sc.bottom=-110;sc.near=2;sc.far=850;
    this.sun.shadow.bias=-0.00045;this.sun.shadow.normalBias=0.45;
    this.scene.add(this.sun,this.sun.target);
    // Контровой заполняющий свет (rim/bounce) — подчёркивает силуэт и детали перьев/оружия с обратной стороны
    this.rim=new THREE.DirectionalLight(0x8ac4ff,0.72);
    this.scene.add(this.rim,this.rim.target);
    this.hemi=new THREE.HemisphereLight(0xcfe2ff,0x8a7a5a,0.88);
    this.scene.add(this.hemi);
    this.pointPool=[];
    for(let i=0;i<4;i++){const p=new THREE.PointLight(0xffffff,0,100,1.7);this.scene.add(p);this.pointPool.push({light:p,ttl:0});}
    this.skyMesh=null;this.pmrem=new THREE.PMREMGenerator(this.renderer);
    this._iblCache=new Map();
    this.pointIdx=0;
    this.applyPreset(PRESETS.high);
  }
  applyPreset(p){
    this.preset=p;
    const dpr=Math.min(window.devicePixelRatio||1,p.dpr);
    this.renderer.setPixelRatio(dpr);
    if(this.sun.shadow.mapSize.x!==p.shadow){
      this.sun.shadow.mapSize.set(p.shadow,p.shadow);
      if(this.sun.shadow.map){this.sun.shadow.map.dispose();this.sun.shadow.map=null;}
    }
    if(this.pipeline)this.pipeline.setBloom(p.bloom??0.17);
    this.resize();
  }
  setMood(mood,focus){
    if(this.skyMesh){this.scene.remove(this.skyMesh);this.skyMesh.geometry.dispose();this.skyMesh.material.dispose();}
    const mat=skyMaterial(mood);
    this.skyMesh=new THREE.Mesh(new THREE.SphereGeometry(15000,32,16),mat);
    this.skyMesh.frustumCulled=false;
    this.scene.add(this.skyMesh);
    const cacheKey=`${mood.skyTop}_${mood.skyMid}_${mood.skyBot}`;
    try{
      let tex=this._iblCache.get(cacheKey);
      if(!tex){
        const tmp=new THREE.Scene();tmp.add(new THREE.Mesh(new THREE.SphereGeometry(50,24,12),skyMaterial(mood)));
        tex=this.pmrem.fromScene(tmp,0.04).texture;
        this._iblCache.set(cacheKey,tex);
      }
      this.scene.environment=tex;
      this.scene.environmentIntensity=0.85;
    }catch(e){}
    this.scene.fog=new THREE.FogExp2(mood.fogColor,Math.max(0.00009,(mood.fogDensity||0.0005)*0.30));
    this.sun.color.set(mood.sunColor);
    this.sun.intensity=(mood.sunI2??2.6)*1.08;
    const d=mood.sunDir;
    this.sunDirV=new THREE.Vector3(d[0],d[1],d[2]).normalize();
    this.rim.color.set(mood.skyMid||0x8ac4ff);
    this.rim.intensity=mood.skyTop===0x060b1c?0.55:0.78;
    this.hemi.color.set(mood.skyMid);this.hemi.groundColor.set(mood.ground||0x8a7a5a);
    this.hemi.intensity=(mood.hemi??0.75)*1.12;
    this.mood=mood;this.precipKind=mood.precip||null;
    if(focus) this.updateSun(focus);
  }
  updateSun(focus,t=0){
    if(!this.sunDirV)return;
    this.sun.position.copy(focus).addScaledVector(this.sunDirV,380);
    this.sun.target.position.copy(focus);
    this.sun.target.updateMatrixWorld();
    this.rim.position.set(focus.x-this.sunDirV.x*220,focus.y+120,focus.z-this.sunDirV.z*220);
    this.rim.target.position.copy(focus);
    this.rim.target.updateMatrixWorld();
    if(this.skyMesh){
      this.skyMesh.position.copy(focus);
      if(this.skyMesh.material?.uniforms?.time)this.skyMesh.material.uniforms.time.value=t;
    }
  }
  flashPoint(pos,color,intensity,ttl=0.5,dist=100){
    const slot=this.pointPool[this.pointIdx++%this.pointPool.length];
    slot.light.position.copy(pos);slot.light.color.set(color);slot.light.intensity=intensity;slot.light.distance=dist;slot.ttl=ttl;
  }
  updatePoints(dt){
    for(const s of this.pointPool){if(s.ttl>0){s.ttl-=dt;s.light.intensity=Math.max(0,s.light.intensity-dt*160);if(s.ttl<=0)s.light.intensity=0;}}
  }
  resize(){
    const w=window.innerWidth,h=window.innerHeight;
    const dpr=this.renderer.getPixelRatio();
    this.renderer.setSize(w,h,false);
    this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
    if(this.pipeline)this.pipeline.resize(w,h,dpr);
  }
}
