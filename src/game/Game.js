import * as THREE from 'three';
import { clamp,damp,wrapAngle,deg } from '../engine/MathUtils.js';
import { Engine,PRESETS } from '../engine/Engine.js';
import { RenderPipeline } from '../engine/RenderPipeline.js';
import { Input,KEYMAP } from '../engine/Input.js';
import { CameraRig } from '../engine/CameraRig.js';
import { ParticlePool,ProjectilePool,Shockwaves } from '../engine/FX.js';
import { World,mapGroundY,WORLD_RADIUS } from '../world/World.js';
import { MOODS,MAPS,MISSIONS,COMMON_RADIO,mapById,missionById,COMMANDERS } from '../missions/Missions.js';
import { BIRDS,birdById,FACTIONS,isRocketKind,ABILITY_AIMS,applyFactionLoadout,VEHICLE_LABELS,countryOfFaction } from '../birds/BirdSpecs.js';
import { buildBird,turretPolicy } from '../birds/BirdFactory.js';
import { BirdAnimator,POSES } from '../birds/BirdAnimator.js';
import { BirdAI } from '../ai/BirdAI.js';
import { VehicleAI } from '../vehicles/Vehicles.js';
import { Boss } from '../birds/Bosses.js';
import { stepFlight,makeFlightScratch,stallSpeed,airDensityAt } from '../locomotion/FlightModel.js';
import { StaminaSystem } from '../locomotion/StaminaSystem.js';
import { locomotionFromState } from '../locomotion/LocomotionFSM.js';
import { HUD } from '../ui/HUD.js';
import { Hangar } from '../ui/Hangar.js';
import { RealAudioEngine } from '../audio/RealAudioEngine.js';
import { RadioVoice } from '../audio/RadioVoice.js';
const _v=new THREE.Vector3(),_v2=new THREE.Vector3(),_v3=new THREE.Vector3(),_scRight=new THREE.Vector3(),_scUp=new THREE.Vector3(),_q=new THREE.Quaternion(),_aimP=new THREE.Vector3();
const ENEMY_SPECIES={
  isis:['darkfalcon','voron','kobchik','borodach','korshun','grif'],
  tuareg:['borodach','korshun','sekretar','grif','voron'],
  ukr:['sapsan','golub','sihuha','kobchik','kakadu','lebed'],
  magyar:['golub','soroka','sapsan','zimorodok','kolibri'],
  sso:['sihuha','darkfalcon','kobchik','filin'],
  ru:['berkut','krechet','sapsan','yastreb','kanyuk','drofa'],
  wagner:['berkut','filin','kondor','lun','kobchik'],
  africa:['grif','fregat','sekretar','borodach','zhuravl'],
  usa:['orlan','albatros','darkfalcon','sapsan','pelikan'],
  usmc:['fregat','albatros','orlan','pelikan'],
  nato:['korshun','pustelga','berkut','skopa'],
  de:['sapsan','berkut','krechet','filin'],
  uk:['skopa','fregat','sapsan','krechet']
};
const SAVE_KEY='birdgame-save-v3';
function loadSave(){
  try{
    const raw=localStorage.getItem(SAVE_KEY)||localStorage.getItem('birdgame-save-v2');
    return raw?JSON.parse(raw):{};
  }catch(e){return{};}
}
export class Game{
  constructor(container){
    this.container=container;this.mode='boot';this.time=0;this.timescale=1;this.bulletTime=0;
    this.save=Object.assign({unlocked:1,bird:'berkut',faction:'wagner',weapon:0,rocket:0,preset:'high',audio:true,diff:'normal',combo:0,completed:[],trainingDone:false},loadSave());
    if(!Array.isArray(this.save.completed))this.save.completed=[];
    if(this.save.trainingDone===undefined)this.save.trainingDone=[1,2,3].every(k=>this.save.completed.includes(k));
    this.engine=new Engine(container);
    this.pipeline=new RenderPipeline(this.engine.renderer);
    this.engine.pipeline=this.pipeline;
    this.scene=this.engine.scene;this.camera=this.engine.camera;
    this.input=new Input(this.engine.renderer.domElement);
    // Pointer lock только по живому клику пользователя по канвасу (никогда при webdriver/headless!)
    this.engine.renderer.domElement.addEventListener('click',()=>{
      if(!navigator.webdriver&&this.mode==='combat'&&!this.input.altFree&&!document.pointerLockElement&&!(this.input.pointers&&this.input.pointers.size)){
        try{const r=this.engine.renderer.domElement.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}
      }
    });
    this.rig=new CameraRig(this.camera);
    this.fxParticles=new ParticlePool(this.scene);
    this.projectiles=new ProjectilePool(this.scene);
    this.shockwaves=new Shockwaves(this.scene);
    this.scratch=makeFlightScratch();
    this.audio=new RealAudioEngine();
    this.radioVoice=new RadioVoice(this.audio);
    this.hud=new HUD(this.input);
    this.hangar=new Hangar({
      onSelectBird:id=>this.setBird(id),
      onSelectFaction:f=>this.setFaction(f),
      onSelectWeapon:(i,w)=>this.setWeapon(i),onSelectRocket:(i,w)=>this.setRocket(i),onSelectCombo:(i)=>this.setCombo(i),
      onStartMission:id=>this.startMission(id),
      onFreeRoam:()=>this.startFreeRoam(),
      onCyclePreset:()=>this.cyclePreset(),
      onApplyPreset:name=>this.applyPreset(name),
      onSetDifficulty:d=>this.setDifficulty(d),
      getSettingsState:()=>({preset:this.presetName||'HIGH',diff:this.save.diff||'normal',audio:!!this.audio.enabled}),
      onToggleAudio:()=>this.toggleAudio(),
      onCycleDifficulty:()=>this.cycleDifficulty(),
      onResume:()=>this.resume(),
      onToHangar:()=>this.toHangar(),
      onResetProgress:()=>this.resetProgress(),
      onNextMission:()=>{const n=(this.currentMission||1)+1;if(n<=MISSIONS.length)this.startMission(n);else this.toHangar();},
      onRetryMission:()=>this.startMission(this.currentMission||1),
      getUnlocked:()=>this.save.unlocked,
      getCompleted:()=>this.save.completed||[],
      isTrainingDone:()=>!!this.save.trainingDone
    });
    this.hangar.selectFaction(this.save.faction||'wagner');
    this.hangar.selectBird(this.save.bird||'berkut');
    this.hangar.setStatusDifficulty(({easy:'ЛЕГКО',normal:'НОРМА',ace:'АСЫ'})[this.save.diff||'normal']||'НОРМА');
    this.windVec=new THREE.Vector3(6,0,-3);
    this.waterT=0;
    this.hud.onCycleWeapon=()=>this.cycleWeapon();
    this.hud.onCycleRocket=()=>this.cycleRocket();
    this.hud.onMapToggle=()=>document.getElementById('tacmap')?.classList.toggle('on');
    this.hud.onPause=()=>this.pauseGame();
    this.hud.onCallChoice=(choice)=>this.chooseCallOption(choice);
    this.input.onScopeWheel=(dir)=>{
      if(this.bombSight&&this.player){
        this.bombZoom=clamp(this.bombZoom-dir*0.45,1.0,3.2);
        this.hud.setScopeHud(true,'bomb','×'+this.bombZoom.toFixed(1),this.flirOn,{bombMode:true,grounded:this.player.grounded});
        return true;
      }
      if(!this.player||this.mode!=='combat'||!this.weaponMode)return false;
      const s=this._scopeFor(this._scopeSrc()||this.player.weapon);
      const stepW=s.maxZoom>=6?1.15:0.55;
      if(!this.scopeOn){this.scopeOn=true;this.scopeZoom=clamp(s.step,1.2,s.maxZoom);}
      else this.scopeZoom=clamp(this.scopeZoom-dir*stepW,1.2,s.maxZoom);
      this.missionActions?.add('scope_zoom');
      this._refreshScopeHud();
      return true;
    };
    this.hud.onZoomStep=(delta)=>{
      if(this.bombSight&&this.player){
        this.bombZoom=clamp(this.bombZoom+delta*0.45,1.0,3.2);
        this._refreshScopeHud();
      }else if(this.weaponMode&&this.player){
        const s=this._scopeFor(this._scopeSrc()||this.player.weapon);
        const st=s.maxZoom>=6?1.2:0.5;
        this.scopeOn=true;
        this.scopeZoom=clamp(this.scopeZoom+delta*st,1.2,s.maxZoom);
        this.missionActions?.add('scope_zoom');
        this._refreshScopeHud();
      }
    };
    this.hud.onPinchZoom=(deltaPx)=>{
      if(this.bombSight&&this.player){
        this.bombZoom=clamp(this.bombZoom+deltaPx*0.012,1.0,3.2);
        this._refreshScopeHud();
        return true;
      }
      if(this.weaponMode&&this.player){
        const s=this._scopeFor(this._scopeSrc()||this.player.weapon);
        this.scopeOn=true;
        this.scopeZoom=clamp(this.scopeZoom+deltaPx*0.025,1.2,s.maxZoom);
        this.missionActions?.add('scope_zoom');
        this._refreshScopeHud();
        return true;
      }
      return false;
    };
    this.input.onScopePinch=this.hud.onPinchZoom;
    this.hud.onButton=(name,down)=>this.handleTouchButton(name,down);
    this.entities=[];this.aiBirds=[];this.vehicles=[];this.boss=null;this.world=null;this.currentMap=null;
    this.currentMission=0;this.missionStep=0;this.missionCounters={};this.missionDone=false;this.missionFailed=false;
    this._sessionToken=0;this.lives=3;this.maxLives=3;this.respawnTimer=-1;this.stealthAlerted=false;
    this.activeCall=null;this.callAnswered=false;
    this.bombSight=false;this.bombZoom=1.6;this._bombImpact=null;this._bombDots=[];
    this.abilityAim=null;this._aaWarnAt=-99;this._radioCooldown={};
    this.prevKeys=new Set();this.scheduled=[];this.landingAssist=null;this.rushT=0;this.stealthT=0;this.thermalBoostT=0;
    this.lockTarget=null;this.specCd=0;this.ultCd=0;this.talonCd=0;this.fireCd=0;this.deathTimer=-1;
    this.weaponMode=false;this.weaponAim={yaw:0,pitch:0};this.frozenAim={yaw:0,pitch:0};
    this.frozenAimDir=new THREE.Vector3(0,0,-1);this.frozenAimUp=new THREE.Vector3(0,1,0);
    this.hLockHeld=false;this._hDownAt=0;this._hWasEmpty=false;this._warnCd=0;
    this.scopeZoom=1;this.scopeOn=false;this.scopeSrc='gun';this.flirOn=false;this.sensorMode='off';this._revealed=new Map();this._radarPingT=-9;this._borderT=0;this._ambientT=0;this._ambientDefs=[];this._flirMats=new Map();this._flirSceneSaved=null;this._rMouseHeld=false;
    this.defendProgress=0;this.defendAbsent=0;this.artilleryTarget=null;
    this.hangarIdle=0;this.savedPresetName=null;
    const _firstAudio=()=>{try{if(this.save.audio&&!this.audio.enabled)this.audio.enable();}catch(e){}};
    window.addEventListener('pointerdown',_firstAudio,{once:true});
    window.addEventListener('keydown',_firstAudio,{once:true});
    this.buildHangarScene();
    this.buildLandingRing();
    this.player=null;
    this.rebuildPlayerBird();
    this.applyPreset(this.save.preset||'high',false);
    this.engine.setMood(MOODS.golden,new THREE.Vector3(0,4,0));
    this.audio.loadManifest();
    window.addEventListener('resize',()=>this.engine.resize());
    this.ready=this.readyPromise();
    this.lastHudDraw=0;
  }
  async readyPromise(){
    this.engine.applyPreset(PRESETS[this.save.preset]||PRESETS.high);
    await new Promise(r=>setTimeout(r,30));
    return true;
  }
  saveNow(){try{localStorage.setItem(SAVE_KEY,JSON.stringify(this.save));}catch(e){}}
  // Material You (M3): динамическая схема от seed-цвета в sRGB (primary=T80, container=T30, surface N4..N22).
  applyDynamicScheme(hex){
    const c=new THREE.Color(hex);const hsl={h:0,s:0.5,l:0.6};c.getHSL(hsl,THREE.SRGBColorSpace);
    const hslToRgb=(h,s,l)=>{
      h=((h%1)+1)%1;s=clamp(s,0,1);l=clamp(l,0,1);
      const q=l<0.5?l*(1+s):l+s-l*s, p=2*l-q;
      const hue2rgb=(t)=>{t=((t%1)+1)%1;if(t<1/6)return p+(q-p)*6*t;if(t<0.5)return q;if(t<2/3)return p+(q-p)*(2/3-t)*6;return p;};
      return [Math.round(hue2rgb(h+1/3)*255),Math.round(hue2rgb(h)*255),Math.round(hue2rgb(h-1/3)*255)];
    };
    const tone=(h,s,t)=>{const [r,g,b]=hslToRgb(h,s,t/100);return '#'+((1<<24)|(r<<16)|(g<<8)|b).toString(16).slice(1);};
    const toneRgba=(h,s,t,a)=>{const [r,g,b]=hslToRgb(h,s,t/100);return `rgba(${r},${g},${b},${a})`;};
    const P={h:hsl.h,s:clamp(hsl.s,0.52,0.9)}, S={h:hsl.h,s:clamp(hsl.s*0.38,0.12,0.34)},
          T={h:hsl.h+0.14,s:clamp(hsl.s*0.58,0.22,0.55)}, N={h:hsl.h,s:clamp(hsl.s*0.16,0.06,0.14)};
    const root=document.documentElement.style;
    const set=(k,v)=>root.setProperty(k,v);
    set('--md-primary',tone(P.h,P.s,78));set('--md-on-primary',tone(P.h,P.s,16));
    set('--md-primary-container',tone(P.h,P.s,30));set('--md-on-primary-container',tone(P.h,P.s,92));
    set('--md-secondary',tone(S.h,S.s,78));set('--md-on-secondary',tone(S.h,S.s,16));
    set('--md-secondary-container',tone(S.h,S.s,28));set('--md-on-secondary-container',tone(S.h,S.s,92));
    set('--md-tertiary',tone(T.h,T.s,78));set('--md-on-tertiary',tone(T.h,T.s,16));
    set('--md-tertiary-container',tone(T.h,T.s,28));set('--md-on-tertiary-container',tone(T.h,T.s,92));
    set('--md-surface',tone(N.h,N.s,6));set('--md-on-surface',tone(N.h,N.s,93));
    set('--md-on-surface-variant',tone(N.h,N.s,72));
    set('--md-outline','rgba(255,255,255,0.22)');set('--md-outline-variant','rgba(255,255,255,0.11)');
    set('--md-surface-container-lowest',tone(N.h,N.s,4));set('--md-surface-container-low',toneRgba(N.h,N.s,10,0.48));
    set('--md-surface-container',toneRgba(N.h,N.s,12,0.54));set('--md-surface-container-high',toneRgba(N.h,N.s,16,0.72));
    set('--md-surface-container-highest',tone(N.h,N.s,24));
    set('--md-surface-2',toneRgba(N.h,N.s,12,0.54));set('--md-surface-3',toneRgba(N.h,N.s,20,0.68));
    set('--md-error','#ffb4ab');set('--md-on-error','#690005');
    set('--md-error-container','#93000a');set('--md-on-error-container','#ffdad6');
  }
  // ---------- игрок ----------
  rebuildPlayerBird(){
    const spec=birdById(this.save.bird);const fac=this.save.faction||'wagner';
    applyFactionLoadout(spec,fac);
    if(this.player&&this.player.bird)this.scene.remove(this.player.bird.root);
    const bird=buildBird(spec,fac);
    const combos=spec.combos&&spec.combos.length?spec.combos:[{gun:spec.weapons[0],rocket:spec.loadout.rockets[0]}];
    const comboIdx=clamp(this.save.combo||0,0,combos.length-1);
    const w=combos[comboIdx].gun||spec.weapons[clamp(this.save.weapon||0,0,spec.weapons.length-1)];
    const rk=combos[comboIdx].rocket||spec.loadout.rockets[clamp(this.save.rocket||0,0,spec.loadout.rockets.length-1)];
    bird.setWeapon(w,rk,false);
    this.scene.add(bird.root);
    const animator=new BirdAnimator(bird);animator.setPose(POSES.GROUNDED);
    animator.hangarStill=(this.mode==='hangar'||this.mode==='boot');
    this.player={
      spec,bird,animator,stamina:new StaminaSystem(spec),quat:bird.root.quaternion,
      pos:bird.root.position,vel:new THREE.Vector3(),speed:0,throttle:0,grounded:true,rollOffset:0,flapBoost:0,
      flapPhase:0,walkPhase:0,hp:Math.round(120+spec.armor*3),maxHp:Math.round(120+spec.armor*3),
      flares:spec.flares||8,maxFlares:spec.flares||8,flareRegenT:0,
      fireCd:0,stalled:false,density:1,weapon:w,weaponIdx:Math.max(0,spec.weapons.indexOf(w)),rocket:rk,rocketIdx:Math.max(0,spec.loadout.rockets.indexOf(rk)),comboIdx,fireMode:'gun',alive:true,stealth:false,
      getWorldPos:()=>this.player.pos,radius:Math.max(1.8,spec.len*2.4)
    };
    this.player.pos.set(0,this.hangarPedestalTop+(this.mode==='hangar'?0.35:0),0);
    if(this.mode==='hangar')bird.root.scale.setScalar(clamp(1.12/spec.len,0.78,5.8));
    bird.root.rotation.y=Math.PI;
    this.hangar&&this.hangar.refresh();
    this.updateWeaponHud();
  }
  setBird(id){this.save.bird=id;this.save.weapon=0;this.save.rocket=0;this.scopeSrc='gun';this.scopeOn=false;this.scopeZoom=1;this.saveNow();if(this.hangar)this.hangar.selectedBird=id;this.rebuildPlayerBird();this.hangarIdle=0;}
  setFaction(f){this.save.faction=f;this.save.weapon=0;this.save.rocket=0;this.save.combo=0;this.saveNow();this._bannerDropT=0;this._bannerSwingV=(this._bannerSwingV||0)+2.2;if(this.hangar)this.hangar.faction=f;this.applyDynamicScheme((FACTIONS[f]||FACTIONS.wagner).accent);if(this.player){this.rebuildPlayerBird();}this.hangarIdle=0;}
  setWeapon(idx,silent){
    if(!this.player)return;const spec=this.player.spec;
    this.player.weaponIdx=clamp(idx,0,spec.weapons.length-1);this.player.weapon=spec.weapons[this.player.weaponIdx];
    this.player.fireMode='gun';this.lockTarget=null;
    this.scopeSrc='gun';this._weaponSwapT=0;
    this.save.weapon=this.player.weaponIdx;this.saveNow();
    this.player.bird.setWeapon(this.player.weapon,this.player.rocket,this.mode==='hangar'?'gun':false);
    this.hangar.weaponIdx=this.player.weaponIdx;
    this.updateWeaponHud();
    if(this.weaponMode)this._refreshScopeHud();
    if(!silent)this.hud.killfeed('Оружие',this.player.weapon.name,'#7ad0ff');
  }
  setRocket(idx,silent){
    if(!this.player)return;const spec=this.player.spec;
    const list=spec.loadout.rockets;
    this.player.rocketIdx=clamp(idx,0,list.length-1);this.player.rocket=list[this.player.rocketIdx];
    this.player.fireMode='rocket';this._validateLock();
    this.scopeSrc='rocket';this._weaponSwapT=0;
    this.save.rocket=this.player.rocketIdx;this.saveNow();
    this.player.bird.setWeapon(this.player.weapon,this.player.rocket,this.mode==='hangar'?'rocket':false);
    this.hangar.rocketIdx=this.player.rocketIdx;
    this.updateWeaponHud();
    if(this.weaponMode)this._refreshScopeHud();
    if(!silent)this.hud.killfeed('Ракеты',this.player.rocket.name,'#7ad0ff');
  }
  updateWeaponHud(){
    if(this.player){
      const short=this.player.weapon.name.split(' — ')[1]||this.player.weapon.name;
      const rk=this.player.rocket?(' · '+this.player.rocket.name.split(' — ')[1]+' ['+(this.player.rocket.role==='ground'?'A/G В-З':this.player.rocket.role==='air'?'A/A В-В':'В-В/В-З')+']'):'';
      this.hud.setWeapon(short+rk,this.player.weapon.kind);
    }
  }
  _validateLock(){
    const lt=this.lockTarget;if(!lt)return;
    const rk=this.player?.rocket;const role=rk?.role||'multi';
    const isAir=(lt.isBird&&!lt.groundMode)||lt.type==='heli'||lt.type==='jet'||lt.kind==='valkyria'||lt.kind==='frigate'||!!lt.nodes;
    const ltIsBird=!!(lt.pos&&lt.spec)||!!lt.nodes;
    if(role==='air'&&!isAir&&!ltIsBird)this.lockTarget=null;
    else if(role==='ground'&&(isAir||ltIsBird))this.lockTarget=null;
    if(this.player&&this.player.fireMode==='gun')this.lockTarget=null;
  }
  setCombo(idx,silent=false){
    if(!this.player)return;const spec=this.player.spec;
    const combos=spec.combos&&spec.combos.length?spec.combos:null;
    if(!combos){this.hud.killfeed('Комбинация','у птицы одна пара вооружения','#9fb4c8');return;}
    const ci=((idx%combos.length)+combos.length)%combos.length;
    this.player.comboIdx=ci;this.save.combo=ci;
    const c=combos[ci];
    const gi=spec.weapons.indexOf(c.gun),ri=spec.loadout.rockets.indexOf(c.rocket);
    if(gi>=0)this.setWeapon(gi,true);
    if(ri>=0)this.setRocket(ri,true);
    this.save.combo=ci;this.saveNow();
    this.hangar.comboIdx=ci;
    if(this.hangar.refresh)this.hangar.refresh();
    if(!silent)this.hud.killfeed('Комбинация',(ci+1)+'/'+combos.length+' · '+(c.gun?.name||'')+' + '+(c.rocket?.name||''),'#7ad0ff');
  }
  cycleCombo(dir=1){
    if(!this.player)return;const combos=this.player.spec.combos||[];
    if(combos.length<=1){this.hud.killfeed('Комбинация','в этой группировке одна пара вооружения','#ffb35c');return;}
    this.setCombo((this.player.comboIdx||0)+dir);
  }
  cycleWeapon(){const n=this.player.spec.weapons.length;this.setWeapon((this.player.weaponIdx+1)%n);}
  cycleRocket(role=null){
    if(!this.player)return;const list=this.player.spec.loadout.rockets;if(!list.length)return;
    let pool=list.map((r,i)=>({r,i})).filter(x=>!role||x.r.role===role||x.r.role==='multi');
    if(!pool.length)pool=list.map((r,i)=>({r,i}));
    const cur=pool.findIndex(x=>x.i===this.player.rocketIdx);
    const next=pool[(cur+1)%pool.length];
    this.setRocket(next.i);
    if(next.r.role==='air'||next.r.role==='multi')this.missionActions?.add('switch_rocket_air');
  }
  // ---------- ангар (тактическая вертолётная площадка и диорама) ----------
  buildHangarScene(){
    this.hangarGroup=new THREE.Group();this.scene.add(this.hangarGroup);
    this.hangarPedestalTop=2.4;

    // Текстура тактической площадки с разметкой круга и полосами безопасности
    const padC=document.createElement('canvas');padC.width=padC.height=512;const px=padC.getContext('2d');
    px.fillStyle='#3b424c';px.fillRect(0,0,512,512);
    for(let i=0;i<1800;i++){px.fillStyle=`rgba(255,255,255,${Math.random()*0.04})`;px.fillRect(Math.random()*512,Math.random()*512,3,3);}
    px.strokeStyle='#ffb35c';px.lineWidth=14;px.beginPath();px.arc(256,256,220,0,Math.PI*2);px.stroke();
    px.strokeStyle='rgba(235,244,255,0.65)';px.lineWidth=6;px.setLineDash([28,18]);
    px.beginPath();px.arc(256,256,178,0,Math.PI*2);px.stroke();px.setLineDash([]);
    px.fillStyle='rgba(255,215,140,0.8)';px.font='700 120px sans-serif';px.textAlign='center';px.textBaseline='middle';px.fillText('H',256,262);
    const padTex=new THREE.CanvasTexture(padC);padTex.colorSpace=THREE.SRGBColorSpace;padTex.anisotropy=4;

    const concrete=new THREE.MeshStandardMaterial({color:0x363c46,roughness:.88,metalness:0.08,transparent:false});
    const steel=new THREE.MeshStandardMaterial({color:0x525a66,roughness:.45,metalness:0.65,transparent:false});
    const ped=new THREE.Mesh(new THREE.CylinderGeometry(2.5,3.2,2.4,28),concrete);
    ped.position.y=1.2;ped.castShadow=ped.receiveShadow=true;this.hangarGroup.add(ped);

    const rimSteel=new THREE.Mesh(new THREE.CylinderGeometry(2.62,2.68,0.22,28),steel);
    rimSteel.position.y=2.36;rimSteel.receiveShadow=true;this.hangarGroup.add(rimSteel);

    const slab=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.25,0.28,28),new THREE.MeshStandardMaterial({map:padTex,roughness:.78,metalness:.1,transparent:false}));
    slab.position.y=2.56;slab.receiveShadow=true;this.hangarGroup.add(slab);

    this.neon1=new THREE.Mesh(new THREE.TorusGeometry(3.3,0.06,8,56),new THREE.MeshStandardMaterial({color:0x06121e,emissive:0x44ccff,emissiveIntensity:1.25,transparent:false}));
    this.neon1.rotation.x=Math.PI/2;this.neon1.position.y=0.32;this.hangarGroup.add(this.neon1);
    this.neon2=new THREE.Mesh(new THREE.TorusGeometry(2.74,0.05,8,56),new THREE.MeshStandardMaterial({color:0x1e0f06,emissive:0xff9a3c,emissiveIntensity:1.05,transparent:false}));
    this.neon2.rotation.x=Math.PI/2;this.neon2.position.y=2.38;this.hangarGroup.add(this.neon2);
    // Знамя страны за птицей: большая ткань на деревянной планке, подвешена на двух верёвках.
    // При смене страны/подразделения знамя «падает сверху» и качается как маятник; справа — герб подразделения.
    this._bannerGroup=new THREE.Group();
    const woodMat=new THREE.MeshStandardMaterial({color:0x6b4a2c,roughness:0.8,metalness:0.05,transparent:false});
    const bar=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,9.6,10),woodMat);
    bar.rotation.z=Math.PI/2;bar.castShadow=true;this._bannerGroup.add(bar);
    const finL=new THREE.Mesh(new THREE.SphereGeometry(0.17,10,8),new THREE.MeshStandardMaterial({color:0xc9a24d,roughness:0.35,metalness:0.8,transparent:false}));
    finL.position.x=-4.85;this._bannerGroup.add(finL);
    const finR=finL.clone();finR.position.x=4.85;this._bannerGroup.add(finR);
    const clothGeo=new THREE.PlaneGeometry(9.2,3.4,28,10);
    clothGeo.translate(0,-1.7,0);
    this._bannerClothGeo=clothGeo;
    this._bannerClothBase=clothGeo.attributes.position.array.slice();
    this._bannerCloth=new THREE.Mesh(clothGeo,new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.92,metalness:0.0,side:THREE.DoubleSide,transparent:false}));
    this._bannerCloth.castShadow=true;this._bannerGroup.add(this._bannerCloth);
    const ropeMat=new THREE.MeshStandardMaterial({color:0x8a7a5c,roughness:0.95,transparent:false});
    this._bannerRopes=[];
    for(const sx of[-4.4,4.4]){
      const rope=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,1,6),ropeMat);
      rope.castShadow=true;this._bannerGroup.add(rope);this._bannerRopes.push({mesh:rope,x:sx});
    }
    const crestGeo=new THREE.CylinderGeometry(0.85,0.85,0.12,24);
    crestGeo.rotateX(Math.PI/2);
    this._bannerCrest=new THREE.Mesh(crestGeo,new THREE.MeshStandardMaterial({color:0x2b2f36,roughness:0.45,metalness:0.55,transparent:false}));
    this._bannerCrest.castShadow=true;this._bannerGroup.add(this._bannerCrest);
    this._bannerCrestFace=new THREE.Mesh(new THREE.CircleGeometry(0.72,24),new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.6,metalness:0.1,transparent:false}));
    this._bannerGroup.add(this._bannerCrestFace);
    this._bannerGroup.position.set(0,7.4,-7.2);
    this._bannerGroup.visible=false;
    this.hangarGroup.add(this._bannerGroup);
    this._bannerDropT=0;this._bannerCountry=null;this._bannerFaction=null;this._bannerSwing=0;this._bannerSwingV=0;

    // Палуба крыши/авиабазы под подиумом с плиточным рисунком
    const floorC=document.createElement('canvas');floorC.width=floorC.height=256;const fx=floorC.getContext('2d');
    fx.fillStyle='#242a33';fx.fillRect(0,0,256,256);
    fx.strokeStyle='rgba(120,160,200,0.12)';fx.lineWidth=2;
    for(let i=0;i<=256;i+=64){fx.beginPath();fx.moveTo(i,0);fx.lineTo(i,256);fx.stroke();fx.beginPath();fx.moveTo(0,i);fx.lineTo(256,i);fx.stroke();}
    const floorTex=new THREE.CanvasTexture(floorC);floorTex.colorSpace=THREE.SRGBColorSpace;floorTex.wrapS=floorTex.wrapT=THREE.RepeatWrapping;floorTex.repeat.set(14,14);
    const ground=new THREE.Mesh(new THREE.CircleGeometry(65,48),new THREE.MeshStandardMaterial({map:floorTex,roughness:.9,metalness:.08,transparent:false}));
    ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;this.hangarGroup.add(ground);

    // Периметральные огни площадки и далёкие ангарные опоры (не мешают обходу 360°)
    for(let i=0;i<8;i++){
      const a=(i/8)*Math.PI*2;
      const r=7.8;
      const post=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,0.55,8),steel);
      post.position.set(Math.cos(a)*r,0.28,Math.sin(a)*r);this.hangarGroup.add(post);
      const lamp=new THREE.Mesh(new THREE.SphereGeometry(0.13,8,6),new THREE.MeshStandardMaterial({color:0x111111,emissive:i%2?0x44ccff:0xffa03c,emissiveIntensity:2.2,transparent:false}));
      lamp.position.set(Math.cos(a)*r,0.62,Math.sin(a)*r);this.hangarGroup.add(lamp);
    }
    for(let i=0;i<8;i++){
      const a=(i/8)*Math.PI*2+0.39;
      const dist=40+(i%2)*7;
      const h=11+(i%3)*4;
      const pylon=new THREE.Group();
      const post=new THREE.Mesh(new THREE.CylinderGeometry(0.45,0.75,h,8),steel);
      post.position.y=h/2;pylon.add(post);
      const head=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.5,1.2),concrete);
      head.position.y=h;pylon.add(head);
      const glowBar=new THREE.Mesh(new THREE.BoxGeometry(2.2,0.22,0.2),new THREE.MeshStandardMaterial({color:0x111111,emissive:i%2?0x44ccff:0xffa03c,emissiveIntensity:1.6,transparent:false}));
      glowBar.position.set(0,h-0.3,0.65);pylon.add(glowBar);
      pylon.position.set(Math.cos(a)*dist,-0.5,Math.sin(a)*dist);
      pylon.lookAt(0,0,0);
      this.hangarGroup.add(pylon);
    }
    const rim=new THREE.PointLight(0x66ccff,380,80,1.7);rim.position.set(-8,7,-7);this.hangarGroup.add(rim);
    const warm=new THREE.PointLight(0xffaa55,340,80,1.7);warm.position.set(8,6,7);this.hangarGroup.add(warm);
  }
  buildLandingRing(){
    this.landRing=new THREE.Mesh(new THREE.TorusGeometry(3.2,0.22,8,36),
      new THREE.MeshBasicMaterial({color:0x5effa0,transparent:true,opacity:0.95}));
    this.landRing.rotation.x=Math.PI/2;this.landRing.visible=false;this.scene.add(this.landRing);
    // 3D-маркер бомбового прицела и траекторные точки
    this.bombRing=new THREE.Group();this.bombRing.visible=false;
    const bOut=new THREE.Mesh(new THREE.RingGeometry(8.5,11,32),new THREE.MeshBasicMaterial({color:0xffd24d,side:THREE.DoubleSide,transparent:true,opacity:0.88}));
    bOut.rotation.x=-Math.PI/2;
    const bCross=new THREE.Mesh(new THREE.RingGeometry(1.5,2.6,18),new THREE.MeshBasicMaterial({color:0xff5a3c,side:THREE.DoubleSide,transparent:true,opacity:0.95}));
    bCross.rotation.x=-Math.PI/2;bCross.position.y=0.1;
    this.bombRing.add(bOut,bCross);this.scene.add(this.bombRing);
    this._bombDots=[];
    for(let i=0;i<7;i++){
      const dot=new THREE.Mesh(new THREE.SphereGeometry(0.42,6,4),new THREE.MeshBasicMaterial({color:0xffd24d,transparent:true,opacity:0.7}));
      dot.visible=false;this.scene.add(dot);this._bombDots.push(dot);
    }
    // 3D-маркер прицеливания способностей Q / E
    this.abilityRing=new THREE.Group();this.abilityRing.visible=false;
    const aOut=new THREE.Mesh(new THREE.RingGeometry(0.86,1.0,36),new THREE.MeshBasicMaterial({color:0x5aa8ff,side:THREE.DoubleSide,transparent:true,opacity:0.86}));
    aOut.rotation.x=-Math.PI/2;
    const aCol=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.45,18,12,1,true),new THREE.MeshBasicMaterial({color:0x5aa8ff,side:THREE.DoubleSide,transparent:true,opacity:0.25}));
    aCol.position.y=9;
    this.abilityRing.add(aOut,aCol);this.abilityRing.userData={out:aOut,col:aCol};
    this.scene.add(this.abilityRing);
  }
  _flagTexture(countryId){
    const c=document.createElement('canvas');c.width=512;c.height=190;const x=c.getContext('2d');
    const W=512,H=190;
    const stripe=(y0,y1,col)=>{x.fillStyle=col;x.fillRect(0,y0,W,y1-y0);};
    if(countryId==='russia'){stripe(0,H/3,'#ffffff');stripe(H/3,2*H/3,'#1f4fa8');stripe(2*H/3,H,'#d52b2b');}
    else if(countryId==='ukraine'){stripe(0,H/2,'#2f6fd6');stripe(H/2,H,'#f2c21c');}
    else if(countryId==='usa'){
      for(let i=0;i<13;i++)stripe(i*H/13,(i+1)*H/13,i%2?'#ffffff':'#b22234');
      x.fillStyle='#3c3b6e';x.fillRect(0,0,W*0.42,H*7/13);
      x.fillStyle='#ffffff';
      for(let r=0;r<5;r++)for(let col=0;col<9;col++){x.beginPath();x.arc(14+col*22,12+r*18,3.4,0,7);x.fill();}
    }else if(countryId==='nato'){
      x.fillStyle='#1b3a6b';x.fillRect(0,0,W,H);
      x.fillStyle='#ffffff';x.beginPath();x.arc(W/2,H/2,34,0,7);x.fill();
      x.strokeStyle='#ffffff';x.lineWidth=5;x.beginPath();x.moveTo(W/2-52,H/2);x.lineTo(W/2+52,H/2);x.moveTo(W/2,H/2-52);x.lineTo(W/2,H/2+52);x.stroke();
    }else{
      x.fillStyle='#14532d';x.fillRect(0,0,W,H);
      x.fillStyle='#ffffff';x.beginPath();x.arc(W/2,H/2,30,0,7);x.fill();
      x.fillStyle='#14532d';x.font='700 34px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('☪',W/2,H/2+2);
    }
    // лёгкая фактура ткани: вертикальные складки-тени
    for(let i=0;i<W;i+=16){const g=x.createLinearGradient(i,0,i+16,0);g.addColorStop(0,'rgba(0,0,0,0.10)');g.addColorStop(0.5,'rgba(255,255,255,0.05)');g.addColorStop(1,'rgba(0,0,0,0.10)');x.fillStyle=g;x.fillRect(i,0,16,H);}
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  _crestTexture(fid,accentHex){
    const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
    x.fillStyle='#14181f';x.beginPath();x.arc(128,128,126,0,7);x.fill();
    x.strokeStyle=accentHex;x.lineWidth=10;x.beginPath();x.arc(128,128,112,0,7);x.stroke();
    x.strokeStyle='rgba(255,255,255,0.55)';x.lineWidth=3;x.beginPath();x.arc(128,128,96,0,7);x.stroke();
    x.fillStyle=accentHex;x.textAlign='center';x.textBaseline='middle';
    const glyph={wagner:'W',ru:'★',africa:'A',ukr:'UA',magyar:'M',sso:'S',usa:'US',usmc:'MC',nato:'N',de:'DE',uk:'UK',isis:'☠',tuareg:'T'}[fid]||'B';
    x.font='700 84px sans-serif';x.fillText(glyph,128,118);
    x.font='700 26px sans-serif';x.fillStyle='#e8eef6';
    const lbl={wagner:'ВАГНЕР',ru:'ВС РФ',africa:'АФРИКА',ukr:'ВСУ',magyar:'МАДЬЯР',sso:'ССО',usa:'USA',usmc:'USMC',nato:'NATO',de:'DE',uk:'UK',isis:'ISIS',tuareg:'ТУАРЕГ'}[fid]||fid.toUpperCase();
    x.fillText(lbl,128,190);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
  }
  _refreshBanner(forceDrop=false){
    if(!this._bannerGroup)return;
    const facId=this.save.faction||'wagner';
    const ctry=countryOfFaction(facId);
    const cid=ctry?ctry.id:'russia';
    const fac=FACTIONS[facId]||FACTIONS.wagner;
    if(this._bannerCountry!==cid){
      if(this._bannerCloth.material.map)this._bannerCloth.material.map.dispose();
      this._bannerCloth.material.map=this._flagTexture(cid);
      this._bannerCloth.material.needsUpdate=true;
      this._bannerCountry=cid;
      if(!forceDrop)this._bannerDropT=0;
    }
    if(this._bannerFaction!==facId){
      if(this._bannerCrestFace.material.map)this._bannerCrestFace.material.map.dispose();
      this._bannerCrestFace.material.map=this._crestTexture(facId,fac.color||'#ffb35c');
      this._bannerCrestFace.material.needsUpdate=true;
      this._bannerCrest.material.color.setHex(fac.accent||0x2b2f36);
      this._bannerFaction=facId;
    }
    this._bannerGroup.visible=(this.mode==='hangar'||this.mode==='boot');
  }
  _updateBanner(dt,t){
    if(!this._bannerGroup)return;
    this._refreshBanner(false);
    const g=this._bannerGroup;
    g.visible=(this.mode==='hangar'||this.mode==='boot');
    if(!g.visible)return;
    // Знамя стоит неподвижно позади птицы: камера в ангаре не движется, крутится птица.
    const bx=0,bz=-7.2;
    // Падение сверху: ease-out с отскоком, затем маятник на верёвках.
    this._bannerDropT=Math.min(1,(this._bannerDropT||0)+dt/1.15);
    const u=this._bannerDropT;
    const easeOutBack=1+2.2*Math.pow(u-1,3)+1.2*Math.pow(u-1,2);
    const dropY=(1-easeOutBack)*5.5;
    // Маятник: угловое ускорение к нулю + лёгкое возбуждение от вращения камеры.
    const yawVel=((this._hangarBirdYaw||0)-(this._lastBannerYaw??(this._hangarBirdYaw||0)));
    this._lastBannerYaw=this._hangarBirdYaw||0;
    this._bannerSwingV+=(-this._bannerSwing*9-this._bannerSwingV*1.6+yawVel*6)*dt;
    this._bannerSwing+=this._bannerSwingV*dt;
    const swing=clamp(this._bannerSwing,-0.22,0.22);
    const hangY=7.4+dropY+Math.sin(t*0.9)*0.05;
    g.position.set(bx,hangY,bz);
    g.rotation.set(0.02+swing*0.15,swing*0.25,swing*0.3);
    // Верёвки: от верхних точек (выше планки на 2.2 м) к концам планки.
    const topY=2.3;
    for(const r of this._bannerRopes){
      const len=Math.hypot(topY,r.x*0.06);
      const m=r.mesh;
      m.scale.set(1,len,1);
      m.position.set(r.x,topY/2+0.05,0);
      m.rotation.z=Math.atan2(r.x*0.06,topY);
    }
    // Герб справа на планке.
    const crestX=4.35;
    this._bannerCrest.position.set(crestX,-0.55,0.12);
    this._bannerCrestFace.position.set(crestX,-0.55,0.19);
    // Ткань: волна по вертикали + складки, амплитуда растёт пока знамя падает/качается.
    const pos=this._bannerClothGeo.attributes.position;
    const base=this._bannerClothBase;
    const amp=0.05+Math.abs(this._bannerSwingV)*0.22+(1-u)*0.16;
    for(let i=0;i<pos.count;i++){
      const bx0=base[i*3],by0=base[i*3+1];
      const depth=clamp(-by0/3.4,0,1);
      const dd=depth*depth;
      const sway=Math.sin(t*1.6+bx0*0.7)*0.6+Math.sin(t*2.7-by0*1.4)*0.4;
      pos.array[i*3+2]=sway*amp*dd+Math.sin(bx0*2.2+t*2.2)*amp*0.35*depth;
      pos.array[i*3]=bx0+Math.sin(t*1.3+by0*1.1)*0.045*dd;
      pos.array[i*3+1]=by0+Math.sin(bx0*1.8-t*2.0)*0.02*depth;
    }
    pos.needsUpdate=true;
    this._bannerClothGeo.computeVertexNormals();
  }
  enterHangar(){
    this.mode='hangar';
    this.setThermalMode(false);this.hud&&this.hud.setScopeHud(false);
    document.body.classList.remove('alt-cursor');
    this.input.hangarMode=true;this.input.freeLook=false;this.takeoffClimbT=0;
    document.getElementById('boot').style.display='none';
    this.hangarGroup.visible=true;this._bannerDropT=0;this._refreshBanner(true);
    if(this.world)this.world.group.visible=false;
    this.clearCombatEntities(true);
    this.rebuildPlayerBird();
    this.player.pos.set(0,this.hangarPedestalTop+0.3,0);
    // превью крупно и детально: мелкие виды масштабируются в ангаре, крупные (лебедь/альбатрос) помещаются целиком
    const hs=clamp(1.12/this.player.spec.len,0.78,5.8);
    this.player.bird.root.scale.setScalar(hs);
    this.player.bird.root.rotation.set(0,Math.PI,0);
    this.player.animator.hangarStill=true;
    this.player.animator.applyImmediate(POSES.GROUNDED);
    this.rig.freeYaw=0.68;this.rig.freePitch=0.14;this.rig.dist=8.2;
    this.hangar.show(true);this.hud.show(false);
    document.body.classList.remove('in-combat','paused');
    this.camera.up.set(0,1,0);
    this.hangar.setStatusWeather('ЗАКАТ');
    if(this.engine.mood!==MOODS.golden)this.engine.setMood(MOODS.golden,_v.set(0,4,0));
    this.applyDynamicScheme((FACTIONS[this.save.faction]||FACTIONS.wagner).accent);
    document.body.classList.add('in-hangar');
    this.input.setAim(Math.PI,0);
    this._lastAimYaw=Math.PI;
  }
  // ---------- запуск боя ----------
  startFreeRoam(){this.startCombat(null);}
  startMission(id){this.startCombat(id);}
  startCombat(missionId){
    this._sessionToken++;
    this.hangar.show(false);this.hangar.closeAllModals();
    document.body.classList.remove('in-hangar','paused');
    this.input.hangarMode=false;this.input.freeLook=false;this.input.clearEdges();
    this.takeoffClimbT=0;this.waterT=0;this._borderWarn=0;this._borderT=0;this._ambientT=0;this._ambientDefs=[];if(this._revealed)this._revealed.clear();this.sensorMode='off';
    this.missionActions=new Set();
    this.clearCombatEntities(false);
    this.hangarGroup.visible=false;
    const mission=missionId?missionById(missionId):null;
    const map=mission?mapById(mission.mapId):mapById('steppe');
    this.currentMap=map;this.currentMission=mission?mission.id:0;this.missionStep=0;
    const moodW=MOODS[map.mood]?.wind||[6,-3];
    this.windVec.set(moodW[0],0,moodW[1]);
    this.missionCounters={};this.missionDone=false;this.missionFailed=false;this.defendProgress=0;this.defendAbsent=0;
    const isBossM=!!(mission&&(mission.bossKind||mission.steps?.some(s=>s.type==='boss')||mission.id===99||mission.id===100));
    this.lives=isBossM?4:3;this.maxLives=this.lives;this.respawnTimer=-1;
    this.stealthAlerted=false;this.activeCall=null;this.callAnswered=false;
    this.bombSight=false;this.abilityAim=null;this.bombRing.visible=false;this.abilityRing.visible=false;
    for(const d of this._bombDots)d.visible=false;
    this.scheduled=[];this.landingAssist=null;this.lockTarget=null;this.deathTimer=-1;this.bulletTime=0;this.timescale=1;this.flareCd=0;this.groundRollT=0;
    this.stats={shots:0,hits:0,kills:0,dmg:0,startAt:this.time};
    this.world=new World(map);
    const grp=this.world.build(this.scene);
    this.scene.add(grp);
    this.engine.setMood(MOODS[map.mood],_v.set(map.spawn.x,60,map.spawn.z));
    this.applyDynamicScheme(MOODS[map.mood].sunColor);
    this.weaponMode=false;this.lockTarget=null;this.setThermalMode(false);
    this.hud&&this.hud.setScopeHud(false);this.hud&&this.hud.setAbilityHud(null);this.hud&&this.hud.hideTacticalCall();
    document.body.classList.remove('alt-cursor');
    if(document.pointerLockElement)try{document.exitPointerLock();}catch(_){}
    // игрок
    this.rebuildPlayerBird();
    this.player.animator.hangarStill=false;
    const visScale=clamp(0.5/this.player.spec.len,1,3.5);
    this.player.bird.root.scale.setScalar(visScale);
    const p=this.player;
    p.pos.set(map.spawn.x,this.world.ground(map.spawn.x,map.spawn.z),map.spawn.z);
    p.bird.root.rotation.set(0,-map.spawn.yaw,0);
    p.vel.set(0,0,0);p.speed=0;p.throttle=0;p.grounded=true;p.alive=true;p.hp=p.maxHp;
    p.stamina=new StaminaSystem(p.spec);
    this.input.setAim(map.spawn.yaw,0);
    this.input.virtX=0;this.input.virtY=0;this.input._prevClientX=null;this.input._prevClientY=null;
    this.input.mouseX=window.innerWidth/2;this.input.mouseY=window.innerHeight/2;this.input.hasAbs=false;
    this.hangar.closeAllModals();
    this.rig.snap(p.pos,p.bird.root.quaternion);
    this.rig.freeYaw=map.spawn.yaw+Math.PI;
    p.bird.root.updateMatrixWorld(true);
    // цели/зоны миссии
    this.missionData={steps:mission?mission.steps.map(s=>({...s})):[]};
    const center=this.mapCenter(map);
    this.missionData.center=center;
    this.missionData.defendPoint=new THREE.Vector3(center.x+95,this.world.ground(center.x+95,center.z),center.z+75);
    this.missionData.reachPoint=new THREE.Vector3(map.spawn.x+Math.sin(map.spawn.yaw+0.55)*1450,0,map.spawn.z-Math.cos(map.spawn.yaw+0.55)*1450);
    this.missionData.reachPoint.y=this.world.ground(this.missionData.reachPoint.x,this.missionData.reachPoint.z)+45;
    const roofCands=this.world.platforms.filter(pl=>pl.kind==='roof');
    roofCands.sort((a,b2)=>((Math.hypot(a.x-center.x,a.z-center.z)-a.hw*a.hd*0.01)-(Math.hypot(b2.x-center.x,b2.z-center.z)-b2.hw*b2.hd*0.01)));
    const roofP=roofCands[0]||this.world.platforms[0];
    this.missionData.perchPoint=roofP?new THREE.Vector3(roofP.x,roofP.top,roofP.z):new THREE.Vector3(center.x,this.world.ground(center.x,center.z),center.z);
    // техника по шагам миссии + речные катера и сложность ботов
    const diff=DIFF_CFG[this.save.diff||'normal']||DIFF_CFG.normal;
    const enemyFac=mission?mission.enemy:'isis';
    const isStealth=!!(mission&&mission.stealth);
    const toSpawn={};
    if(mission)for(const st of mission.steps){if(st.type==='kill_tag'&&st.tag!=='groundBird')toSpawn[st.tag]=(toSpawn[st.tag]||0)+st.count;}
    if(!mission){
      toSpawn.tank=2;toSpawn.technical=2;toSpawn.bmp=1;toSpawn.heli=1;toSpawn.aa=1;
      if(this.world.waterY!==null)toSpawn.boat=2;
    }
    const riverWps=this.world.riverWaypoints();
    let vi=0;
    for(const [tag,count] of Object.entries(toSpawn)){
      for(let i=0;i<count;i++){
        let sx,sz,sy,wp,nameOverride=undefined,isMov=false;
        if((tag==='boat'||tag==='corvette')&&riverWps){
          const baseWp=riverWps[i%riverWps.length];
          sx=baseWp.x+(i*85);sz=baseWp.z;sy=this.world.waterY||1.5;
          wp=riverWps.map((w,wi)=>riverWps[(wi+i)%riverWps.length]);
        }else if(mission?.movingTargets&&tag==='technical'){
          // Полигон 01: первый пикап учебный неподвижный, второй движется по петле сбоку для отработки упреждения!
          const a=(vi/Math.max(1,Object.values(toSpawn).reduce((s,x)=>s+x,0)))*Math.PI*2+vi;
          sx=center.x+Math.cos(a)*280;sz=center.z+Math.sin(a)*280;
          sy=this.world.ground(sx,sz);
          wp=[new THREE.Vector3(sx,0,sz),new THREE.Vector3(sx+320,0,sz+180),new THREE.Vector3(sx+140,0,sz-240)];
          isMov=true;nameOverride='Учебная тачанка (движ.)';
        }else{
          const a=(vi/Math.max(1,Object.values(toSpawn).reduce((s,x)=>s+x,0)))*Math.PI*2+vi;
          sx=center.x+Math.cos(a)*(340+vi*85);sz=center.z+Math.sin(a)*(340+vi*85);
          if(this.world.waterY!==null&&this.world.ground(sx,sz)<this.world.waterY+1.2){
            const sh=this.world.nearestShore(sx,sz);sx=sh.x;sz=sh.z;
          }
          sy=this.world.ground(sx,sz);
          wp=[new THREE.Vector3(sx,0,sz),new THREE.Vector3(sx+420,0,sz+280),new THREE.Vector3(sx-290,0,sz+420)];
        }
        const veh=new VehicleAI(tag,enemyFac,new THREE.Vector3(sx,sy,sz),vi*0.8,wp,(x,z)=>this.world.ground(x,z),nameOverride,this.world.waterY,{unaware:isStealth});
        if(isMov)veh.moving=true;
        veh.hp=Math.round(veh.hp*diff.hp);veh.maxHp=veh.hp;
        veh.mesh.userData.entityRef=veh;
        this.scene.add(veh.mesh);this.vehicles.push(veh);vi++;
      }
    }
    if(mission?.movingTargets){
      // Движущийся учебный пикап для шага 4 полигона
      const mx=center.x+240,mz=center.z-210;
      const mWp=[new THREE.Vector3(mx,0,mz),new THREE.Vector3(mx+380,0,mz+220),new THREE.Vector3(mx-120,0,mz+340)];
      const mVeh=new VehicleAI('technical',enemyFac,new THREE.Vector3(mx,this.world.ground(mx,mz),mz),0.4,mWp,(x,z)=>this.world.ground(x,z),'Мишень на марше',this.world.waterY,{});
      mVeh.moving=true;mVeh.hp=Math.round(mVeh.hp*diff.hp);mVeh.maxHp=mVeh.hp;
      mVeh.mesh.userData.entityRef=mVeh;this.scene.add(mVeh.mesh);this.vehicles.push(mVeh);
    }
    // Союзная танковая/БМП колонна продвижения
    const convoyDefs=mission?.squad?.allyConvoy||[];
    convoyDefs.forEach((c,ci)=>{
      const sx=map.spawn.x+Math.cos(map.spawn.yaw)*(ci*36-18)+Math.sin(map.spawn.yaw)*65;
      const sz=map.spawn.z+Math.sin(map.spawn.yaw)*(ci*36-18)-Math.cos(map.spawn.yaw)*65;
      const sy=this.world.ground(sx,sz);
      const mid=new THREE.Vector3((sx+center.x)*0.5,0,(sz+center.z)*0.5);
      const end=new THREE.Vector3(center.x+(ci-0.5)*56,0,center.z+(ci%2?48:-48));
      const cv=new VehicleAI(c.type||'tank',this.save.faction,new THREE.Vector3(sx,sy,sz),map.spawn.yaw,[new THREE.Vector3(sx,0,sz),mid,end],(x,z)=>this.world.ground(x,z),c.name,this.world.waterY,{role:'ally',convoyStop:false});
      cv.hp=Math.round(cv.hp*1.4);cv.maxHp=cv.hp;cv.mesh.userData.entityRef=cv;
      this.scene.add(cv.mesh);this.vehicles.push(cv);
    });
    // Птицы противника (воздушные + ходящие наземные часовые) и именные цели
    const enemyPool=ENEMY_SPECIES[enemyFac]||ENEMY_SPECIES.isis;
    const namedSteps=mission?mission.steps.filter(s=>s.type==='kill_target'):[];
    const nAirBirds=mission?(mission.squad?.enemyAir??(isBossM?2:mission.id===1?0:Math.max(2,2+namedSteps.length))):(this.save.diff==='ace'?4:3);
    for(let i=0;i<nAirBirds;i++){
      const isNamed=i<namedSteps.length;
      const spId=enemyPool[i%enemyPool.length];
      const cx=center.x+(i-1)*420,cz=center.z+(i%2?380:-380);
      const c=new THREE.Vector3(cx,this.world.ground(cx,cz)+165+i*35,cz);
      const ai=new BirdAI(spId,enemyFac,c,{yaw:Math.random()*3,name:isNamed?namedSteps[i].name:undefined,center:c,restTarget:this.missionData.perchPoint,kamikaze:enemyFac==='isis'&&i===0&&mission?.id!==1&&!isStealth,unaware:isStealth,diff:{aggro:diff.aggro,turnMul:diff.aggro}});
      ai.hp=Math.round(ai.hp*diff.hp);ai.maxHp=ai.hp;
      ai.onShoot=(b)=>this.aiShoot(b);
      this.scene.add(ai.mesh);this.aiBirds.push(ai);
    }
    const gBirdStepCount=mission?mission.steps.filter(s=>s.tag==='groundBird').reduce((s,x)=>s+x.count,0):0;
    const nGroundBirds=Math.max(gBirdStepCount,mission?.squad?.enemyGroundBirds||0);
    for(let i=0;i<nGroundBirds;i++){
      const a=(i/Math.max(1,nGroundBirds))*Math.PI*2+0.5;
      const gx=center.x+Math.cos(a)*(210+i*52),gz=center.z+Math.sin(a)*(210+i*52);
      const gy=this.world.ground(gx,gz);
      const spId=enemyPool[(i+1)%enemyPool.length];
      const gai=new BirdAI(spId,enemyFac,new THREE.Vector3(gx,gy,gz),{yaw:a+Math.PI,groundMode:true,unaware:isStealth,center:new THREE.Vector3(gx,gy,gz),diff:{aggro:diff.aggro,turnMul:diff.aggro}});
      gai.hp=Math.round(gai.hp*0.8*diff.hp);gai.maxHp=gai.hp;
      gai.onShoot=(b)=>this.aiShoot(b);
      this.scene.add(gai.mesh);this.aiBirds.push(gai);
    }
    // Союзная пара/звено в воздухе
    const allyCount=mission?(mission.squad?.allyAir??1):1;
    const allySpec=this.save.bird;
    for(let i=0;i<allyCount;i++){
      const ax=map.spawn.x+85+i*65,az=map.spawn.z-120-i*55;
      const ally=new BirdAI(allySpec,this.save.faction,new THREE.Vector3(ax,this.world.ground(ax,az)+125+i*20,az),{yaw:map.spawn.yaw,role:'ally',center:new THREE.Vector3(center.x,this.world.ground(center.x,center.z)+145,center.z)});
      ally.onShoot=(b)=>this.aiShoot(b,true);
      this.scene.add(ally.mesh);this.aiBirds.push(ally);
    }
    // Фоновая жизнь сектора: патрули и колонны вне учебных миссий, чтобы небо и земля не пустовали
    if(!mission||mission.id>=4){
      const ambEnemyPool=ENEMY_SPECIES[enemyFac]||ENEMY_SPECIES.isis;
      for(let i=0;i<2;i++){
        const a=i*2.4+0.7;
        const px=center.x+Math.cos(a)*(1900+i*650),pz=center.z+Math.sin(a)*(1900+i*650);
        const rr=Math.hypot(px,pz);const kk=rr>6900?6900/rr:1;
        const cx2=px*kk,cz2=pz*kk;
        const cy2=this.world.ground(cx2,cz2)+210+i*45;
        const ai=new BirdAI(ambEnemyPool[i%ambEnemyPool.length],enemyFac,new THREE.Vector3(cx2,cy2,cz2),{yaw:a,center:new THREE.Vector3(cx2,cy2,cz2),diff:{aggro:diff.aggro,turnMul:diff.aggro}});
        ai.ambient=true;ai.hp=Math.round(ai.hp*diff.hp);ai.maxHp=ai.hp;ai.onShoot=(b)=>this.aiShoot(b);
        this.scene.add(ai.mesh);this.aiBirds.push(ai);
        this._ambientDefs.push({kind:'bird',ref:ai,specId:ambEnemyPool[i%ambEnemyPool.length],faction:enemyFac,role:'enemy',x:cx2,y:cy2,z:cz2,cx:cx2,cy:cy2,cz:cz2});
      }
      for(let i=0;i<1;i++){
        const a=3.4+i;
        const px=center.x+Math.cos(a)*2300,pz=center.z+Math.sin(a)*2300;
        const rr=Math.hypot(px,pz);const kk=rr>6900?6900/rr:1;
        const cx2=px*kk,cz2=pz*kk;
        const cy2=this.world.ground(cx2,cz2)+190;
        const ai=new BirdAI(this.save.bird,this.save.faction,new THREE.Vector3(cx2,cy2,cz2),{yaw:a,role:'ally',center:new THREE.Vector3(center.x,this.world.ground(center.x,center.z)+170,center.z)});
        ai.ambient=true;ai.onShoot=(b)=>this.aiShoot(b,true);
        this.scene.add(ai.mesh);this.aiBirds.push(ai);
        this._ambientDefs.push({kind:'bird',ref:ai,specId:this.save.bird,faction:this.save.faction,role:'ally',x:cx2,y:cy2,z:cz2,cx:center.x,cy:this.world.ground(center.x,center.z)+170,cz:center.z});
      }
      const ambConvoy=(fac,role,fromX,fromZ,tag,name)=>{
        const sx=fromX,sz=fromZ,sy=this.world.ground(sx,sz);
        const mid=new THREE.Vector3((sx+center.x)*0.5,0,(sz+center.z)*0.5);
        const end=new THREE.Vector3(center.x+(Math.random()-0.5)*120,0,center.z+(Math.random()-0.5)*120);
        const wp=[new THREE.Vector3(sx,0,sz),mid,end];
        const v=new VehicleAI(tag,fac,new THREE.Vector3(sx,sy,sz),Math.atan2(center.x-sx,-(center.z-sz)),wp,(x,z)=>this.world.ground(x,z),name,this.world.waterY,{role});
        v.ambient=true;v.mesh.userData.entityRef=v;this.scene.add(v.mesh);this.vehicles.push(v);
        this._ambientDefs.push({kind:'vehicle',ref:v,tag,faction:fac,role,x:sx,y:sy,z:sz,yaw:Math.atan2(center.x-sx,-(center.z-sz)),wp,name});
      };
      ambConvoy(this.save.faction,'ally',map.spawn.x,map.spawn.z,'tank','Фоновая колонна');
      ambConvoy(enemyFac,'enemy',center.x+2600,center.z-1800,'bmp','Фоновая колонна врага');
    }
    // Боссы (Валькирия / Дредноут — определяются по mission.bossKind или индексу 99/100)
    const bossKind=mission?.bossKind||(mission?.id===99?'valkyria':mission?.id===100?'frigate':null);
    if(bossKind){
      this.boss=new Boss(bossKind,new THREE.Vector3(center.x,0,center.z));
      const bx=center.x+480,bz=center.z-480;
      this.boss.pos.set(bx,this.world.ground(bx,bz)+195,bz);
      this.boss.mesh.position.copy(this.boss.pos);
      this.boss.onFire=(info)=>this.bossShoot(info);
      this.boss.onShockwave=(pos,r)=>{this.shockwaves.spawn(pos,r,0xffaa55);this.rig.addShake(1.2);this.explodeAt(pos,10,30,'isis','boss');};
      this.boss.onPhase=(ph)=>this.hud.banner('ФАЗА '+ph,ph===2?'Атаки плотнее':'Ядро уязвимо',2200);
      this.scene.add(this.boss.mesh);
    }
    this.mode='combat';
    document.body.classList.add('in-combat');
    this.rig.dist=clamp(p.spec.span*visScale*1.6+2.6,4.5,8);
    this.hud.show(true);
    this.hud.setLives(this.lives,this.maxLives);
    this.hud.setStealth(isStealth,false);
    this.hud.killfeed('Управление','H оружие · V оптика · ПКМ lock · Z/X комбинация · F/G способности','#7ad0ff');
    const fac=FACTIONS[this.save.faction];
    this.hud.setCallsign(fac.callsign.toUpperCase(),fac.short,fac.color);
    this.hangar.setStatusMission(mission?`ОПЕРАЦИЯ ${mission.id}`:'СВОБОДНЫЙ МИР');
    this.hangar.setStatusWeather(map.timeName.toUpperCase());
    this.updateWeaponHud();
    if(mission)this.hud.banner('ОПЕРАЦИЯ '+mission.id,mission.title.toUpperCase()+' · '+map.name.toUpperCase(),2800);
    else this.hud.banner('СВОБОДНЫЙ МИР',map.name.toUpperCase(),2400);
    this.nextMissionStep(true);
    if(mission?.radio?.start?.length){
      const tok=this._sessionToken;
      this.schedule(0.6,()=>{if(tok===this._sessionToken)this.playRadioSeq(mission.radio.start);});
    }
  }
  mapCenter(map){
    const c={oilbase:[560,140],dam:[0,160],citynight:[0,0],citysunset:[0,0],canyon:[0,180],airbase:[420,0],arctic:[0,0],jungle:[0,140],coast:[-950,0],steppe:[0,0],stormcity:[0,0],quarry:[-480,-300],debalcevo:[0,0],euphrates:[0,160],soledar:[-460,-280],azovstal:[-420,-240],hostomel:[380,0],zmiinyi:[-820,0],kidal:[520,140],bangui:[0,140]}[map.id]||[0,0];
    return new THREE.Vector3(c[0],this.world?this.world.ground(c[0],c[1]):0,c[1]);
  }
  clearCombatEntities(keepHangarDecor){
    this._sessionToken++;
    this.scheduled.length=0;
    this.radioVoice&&this.radioVoice.stop();
    for(const b of this.aiBirds||[])this.scene.remove(b.mesh);
    for(const v of this.vehicles||[])this.scene.remove(v.mesh);
    if(this.boss)this.scene.remove(this.boss.mesh);
    this.aiBirds=[];this.vehicles=[];this.boss=null;
    this.projectiles.clear();
    if(this.world){this.world.dispose(this.scene);this.world=null;}
    if(this.bombRing)this.bombRing.visible=false;
    if(this.abilityRing)this.abilityRing.visible=false;
    if(this._bombDots)for(const d of this._bombDots)d.visible=false;
    if(this.player?.bird?.root)this.player.bird.root.visible=true;
    this._touchLookToggle=false;
    this.bombSight=false;this.abilityAim=null;this.activeCall=null;
    this.hud&&this.hud.hideTacticalCall();
    this.hud&&this.hud.setAbilityHud(null);
    this.hud&&this.hud.setBoss('',0,false);
  }
  playRadioSeq(items,onDone){
    if(!items)return;
    const list=Array.isArray(items)?items:[items];
    this.radioVoice.say(list,(card)=>this.hud.showRadioComm(card),onDone);
  }
  playCommonRadio(key){
    const line=COMMON_RADIO[key];if(!line)return;
    const now=this.time||0;
    if((now-(this._radioCooldown[key]||-99))<14)return;
    this._radioCooldown[key]=now;
    this.playRadioSeq({id:key,...line});
  }
  triggerStealthAlert(){
    if(this.stealthAlerted)return;
    this.stealthAlerted=true;
    this.hud.setStealth(true,true);
    this.hud.banner('ТРЕВОГА СЕКТОРА','ОХРАНА ОБНАРУЖИЛА БОРТ!',2200);
    this.playCommonRadio('stealth_alert');
    for(const b of this.aiBirds)if(!b.dead&&b.alert)b.alert();
    for(const v of this.vehicles)if(!v.dead)v.unaware=false;
  }
  chooseCallOption(choice){
    if(!this.activeCall||this.callAnswered)return;
    this.callAnswered=true;
    const ev=this.activeCall;
    const pick=choice==='B'?ev.optB:ev.optA;
    this.activeCall=null;
    this.hud.hideTacticalCall();
    if(pick.nextStep&&this.missionData?.steps){
      this.missionData.steps[this.missionStep]=pick.nextStep;
    }
    const diff=DIFF_CFG[this.save.diff||'normal']||DIFF_CFG.normal;
    const mission=this.currentMission?missionById(this.currentMission):null;
    const enemyFac=mission?mission.enemy:'isis';
    const center=this.missionData.center;
    if(pick.spawn){
      let k=0;
      for(const [tag,cnt] of Object.entries(pick.spawn)){
        if(tag==='enemyGroundBirds'){
          const enemyPool=ENEMY_SPECIES[enemyFac]||ENEMY_SPECIES.isis;
          for(let i=0;i<cnt;i++){
            const gx=center.x+(i-0.5)*160,gz=center.z+(i%2?125:-125);
            const g=new BirdAI(enemyPool[i%enemyPool.length],enemyFac,new THREE.Vector3(gx,this.world.ground(gx,gz),gz),{groundMode:true,diff:{aggro:diff.aggro,turnMul:diff.aggro}});
            g.onShoot=(b)=>this.aiShoot(b);
            this.scene.add(g.mesh);this.aiBirds.push(g);
          }
          continue;
        }
        for(let i=0;i<cnt;i++){
          const a=(k++)*1.4;
          const sx=center.x+Math.cos(a)*360,sz=center.z+Math.sin(a)*360;
          const sy=this.world.ground(sx,sz);
          const v=new VehicleAI(tag,enemyFac,new THREE.Vector3(sx,sy,sz),a,[new THREE.Vector3(sx,0,sz),center.clone()],(x,z)=>this.world.ground(x,z),undefined,this.world.waterY);
          v.hp=Math.round(v.hp*diff.hp);v.maxHp=v.hp;v.mesh.userData.entityRef=v;
          this.scene.add(v.mesh);this.vehicles.push(v);
        }
      }
    }
    const branchArr=choice==='B'?mission?.radio?.branchB:mission?.radio?.branchA;
    if(branchArr?.length)this.playRadioSeq(branchArr);
    else if(pick.radioId)this.playRadioSeq({id:pick.radioId,speaker:ev.speaker,text:pick.label});
    this.hud.banner('КУРС УТВЕРЖДЁН',pick.label.toUpperCase(),2200);
    this.nextMissionStep(false);
  }
  respawnPlayer(){
    const p=this.player,map=this.currentMap;if(!p||!map)return;
    this.lives=Math.max(0,this.lives-1);
    this.hud.setLives(this.lives,this.maxLives);
    p.alive=true;p.hp=p.maxHp;p.flares=p.maxFlares;
    p.stamina=new StaminaSystem(p.spec);
    p.grounded=true;
    const gy=this.world.ground(map.spawn.x,map.spawn.z);
    p.pos.set(map.spawn.x,gy,map.spawn.z);
    p.vel.set(0,0,0);
    p.speed=0;p.throttle=0;p.rollOffset=0;
    this.weaponMode=false;this.bombSight=false;this.scopeOn=false;this.scopeZoom=1.0;
    this.setThermalMode(false);this.hud&&this.hud.setScopeHud(false);
    p.bird.root.visible=true;
    p.bird.root.rotation.set(0,-map.spawn.yaw,0);
    this.input.setAim(map.spawn.yaw,0);
    this.rig.snap(p.pos,p.bird.root.quaternion);
    this.lockTarget=null;
    const rk=({wagner:'respawn_wagner',ru:'respawn_ru',ukr:'respawn_ukr',magyar:'respawn_ukr',sso:'respawn_ukr',africa:'respawn_africa',usa:'respawn_usa',usmc:'respawn_usa',nato:'respawn_nato',de:'respawn_nato',uk:'respawn_nato'})[this.save.faction]||'respawn_ru';
    this.playCommonRadio(rk);
    this.hud.banner('ЗАПАСНОЙ БОРТ НА БАЗЕ',`ВЗЛЁТ С ПОЛОСЫ · ЖИЗНЕЙ: ${this.lives}/${this.maxLives}`,2400);
  }
  spawnStepWave(spawnMap){
    if(!spawnMap||!this.world)return;
    const diff=DIFF_CFG[this.save.diff||'normal']||DIFF_CFG.normal;
    const mission=this.currentMission?missionById(this.currentMission):null;
    const enemyFac=mission?mission.enemy:'isis';
    const center=this.missionData?.center||new THREE.Vector3();
    let k=this.vehicles.length;
    for(const [tag,cnt] of Object.entries(spawnMap)){
      if(tag==='enemyAir'||tag==='enemyGroundBirds'){
        const enemyPool=ENEMY_SPECIES[enemyFac]||ENEMY_SPECIES.isis;
        for(let i=0;i<cnt;i++){
          const a=(k++)*1.35;
          const bx=center.x+Math.cos(a)*460,bz=center.z+Math.sin(a)*460;
          const by=this.world.ground(bx,bz)+(tag==='enemyAir'?155:0);
          const ai=new BirdAI(enemyPool[i%enemyPool.length],enemyFac,new THREE.Vector3(bx,by,bz),{yaw:a,groundMode:tag==='enemyGroundBirds',center:new THREE.Vector3(bx,by,bz),diff:{aggro:diff.aggro,turnMul:diff.aggro}});
          ai.hp=Math.round(ai.hp*diff.hp);ai.maxHp=ai.hp;ai.onShoot=b=>this.aiShoot(b);
          this.scene.add(ai.mesh);this.aiBirds.push(ai);
        }
        continue;
      }
      for(let i=0;i<cnt;i++){
        const a=(k++)*1.4;
        const sx=center.x+Math.cos(a)*420,sz=center.z+Math.sin(a)*420;
        const sy=this.world.ground(sx,sz);
        const wp=[new THREE.Vector3(sx,0,sz),new THREE.Vector3(center.x+(i%2?260:-260),0,center.z+(i%2?-220:220))];
        const v=new VehicleAI(tag,enemyFac,new THREE.Vector3(sx,sy,sz),a,wp,(x,z)=>this.world.ground(x,z),undefined,this.world.waterY);
        v.hp=Math.round(v.hp*diff.hp);v.maxHp=v.hp;v.mesh.userData.entityRef=v;
        this.scene.add(v.mesh);this.vehicles.push(v);
      }
    }
  }
  // ---------- миссии ----------
  currentStep(){const steps=this.missionData?.steps;return(steps&&this.currentMission)?steps[this.missionStep]||null:null;}
  nextMissionStep(first){
    const mission=this.currentMission?missionById(this.currentMission):null;
    if(!mission){this.hud.setObjective(`СВОБОДНЫЙ МИР · ${this.currentMap.name}`);return;}
    const step=this.currentStep();
    if(!step){this.completeMission();return;}
    this.defendProgress=0;this.defendAbsent=0;
    if(step.spawn)this.spawnStepWave(step.spawn);
    if(!first)this.hud.banner('ЦЕЛЬ ОБНОВЛЕНА',step.text.toUpperCase(),1800);
    const stepRadio=mission.radio?.onStep?.[this.missionStep];
    if(stepRadio?.length)this.playRadioSeq(stepRadio);
    if(first&&this.vehicles.some(v=>!v.dead&&v.role==='ally')){
      const tok=this._sessionToken;
      this.schedule(4.5,()=>{if(tok===this._sessionToken)this.playCommonRadio('convoy_go');});
    }
  }
  stepProgressText(step){
    if(!step)return '';
    if(step.type==='kill_tag'){const got=this.missionCounters[step.tag]||0;return ` (${Math.min(got,step.count)}/${step.count})`;}
    if(step.type==='stealth_kill'){const got=this.missionCounters['stealth']||0;return ` (${Math.min(got,step.count)}/${step.count})`;}
    if(step.type==='defend')return ` (${Math.round(this.defendProgress)}/${step.duration} с)`;
    return '';
  }
  stepTargetPos(step){
    if(!step)return null;
    const aliveVeh=t=>this.vehicles.find(v=>!v.dead&&v.role!=='ally'&&v.type===t);
    switch(step.type){
      case 'action':{
        if(step.act==='hit_moving'){const mv=this.vehicles.find(v=>!v.dead&&v.role!=='ally'&&v.moving)||aliveVeh('technical');return mv?mv.mesh.position.clone():null;}
        if(step.act==='lock_target'){const bv=aliveVeh('bmp')||this.vehicles.find(v=>!v.dead&&v.role!=='ally');return bv?bv.mesh.position.clone():null;}
        if(step.act==='switch_rocket_air'){const h=aliveVeh('heli')||this.aiBirds.find(b=>!b.dead&&b.role==='enemy');return h?(h.pos?h.pos.clone():h.mesh.position.clone()):null;}
        if(step.act==='bomb_sight'){const a=aliveVeh('aa')||this.vehicles.find(v=>!v.dead&&v.role!=='ally');return a?a.mesh.position.clone():null;}
        const any=aliveVeh('technical')||this.vehicles.find(v=>!v.dead&&v.role!=='ally');
        return any?any.mesh.position.clone():null;
      }
      case 'kill_tag':{
        if(step.tag==='groundBird'){const g=this.aiBirds.find(x=>!x.dead&&x.role==='enemy'&&x.groundMode)||this.aiBirds.find(x=>!x.dead&&x.role==='enemy');return g?g.pos.clone():null;}
        const v=aliveVeh(step.tag)||this.vehicles.find(x=>!x.dead&&x.role!=='ally');return v?v.mesh.position.clone():null;
      }
      case 'stealth_kill':{const g=this.aiBirds.find(x=>!x.dead&&x.role==='enemy')||this.vehicles.find(x=>!x.dead&&x.role!=='ally');return g?(g.pos?g.pos.clone():g.mesh.position.clone()):null;}
      case 'kill_target':{const b=this.aiBirds.find(x=>x.name===step.name&&!x.dead)||this.aiBirds.find(x=>x.role==='enemy'&&!x.dead);return b?b.pos.clone():null;}
      case 'perch':case 'perch_call':return this.missionData.perchPoint.clone();
      case 'defend':return this.missionData.defendPoint.clone();
      case 'reach':return this.missionData.reachPoint.clone();
      case 'artillery':{const v=this.vehicles.find(x=>!x.dead&&x.role!=='ally');return v?v.mesh.position.clone():null;}
      case 'boss_nodes':case 'boss':return this.boss?this.boss.pos.clone():null;
    }
    return null;
  }
  updateMission(dt){
    if(this.missionDone||this.missionFailed||!this.currentMission)return;
    const step=this.currentStep();if(!step)return;
    let done=false;
    if(step.type==='action'){done=!!this.missionActions?.has(step.act);}
    else if(step.type==='kill_tag'){done=(this.missionCounters[step.tag]||0)>=step.count;}
    else if(step.type==='stealth_kill'){done=(this.missionCounters['stealth']||0)>=step.count;}
    else if(step.type==='kill_target'){done=this.missionCounters['target:'+step.name]||this.aiBirds.some(b=>b.name===step.name&&b.dead);}
    else if(step.type==='reach'){done=this.player.pos.distanceTo(this.missionData.reachPoint)<(step.radius||65);}
    else if(step.type==='perch'){
      const pp=this.missionData.perchPoint;
      const inWater=this.world.isInWater(this.player.pos.x,this.player.pos.y,this.player.pos.z);
      if(step.radius>=45)done=this.player.grounded&&!inWater;
      else done=this.player.grounded&&Math.hypot(this.player.pos.x-pp.x,this.player.pos.z-pp.z)<(step.radius||32)&&Math.abs(this.world.ground(this.player.pos.x,this.player.pos.z)-pp.y)<3.5;
    }
    else if(step.type==='perch_call'){
      const pp=this.missionData.perchPoint;
      const inWater=this.world.isInWater(this.player.pos.x,this.player.pos.y,this.player.pos.z);
      const near=this.player.grounded&&!inWater&&Math.hypot(this.player.pos.x-pp.x,this.player.pos.z-pp.z)<(step.radius||48);
      const mission=missionById(this.currentMission);
      if(near&&!this.activeCall&&!this.callAnswered&&mission?.callEvent){
        this.activeCall=mission.callEvent;
        this.hud.showTacticalCall(mission.callEvent);
        if(mission.radio?.onCall?.length)this.playRadioSeq(mission.radio.onCall);
      }
      done=this.callAnswered;
    }
    else if(step.type==='defend'){
      const d=Math.hypot(this.player.pos.x-this.missionData.defendPoint.x,this.player.pos.z-this.missionData.defendPoint.z);
      const inside=d<(step.radius||80)&&this.player.pos.y<this.missionData.defendPoint.y+145;
      if(inside){this.defendProgress+=dt;this.defendAbsent=0;}else{this.defendAbsent+=dt;}
      if(this.defendAbsent>35){this.failMission('Зона удерживалась недостаточно долго.');return;}
      done=this.defendProgress>=step.duration;
    }
    else if(step.type==='artillery'){done=!!this.missionCounters['artillery'];}
    else if(step.type==='boss_nodes'){done=this.boss&&this.boss.nodes.filter(n=>n.kind!=='core').every(n=>n.dead);}
    else if(step.type==='boss'){done=this.boss&&this.boss.dead;}
    // строка цели
    const tp=this.stepTargetPos(step);
    const dist=tp?Math.round(tp.distanceTo(this.player.pos)):0;
    this.hud.setObjective(`ЦЕЛЬ: <b>${step.text}</b>${this.stepProgressText(step)}${tp?' — '+dist+' М':''}`);
    this._objectiveTarget=tp;
    if(done){
      this.missionStep++;
      this.nextMissionStep(false);
    }
  }
  completeMission(){
    if(this.missionDone)return;this.missionDone=true;
    this.playCommonRadio('win_1');
    this.setThermalMode(false);this.hud&&this.hud.setScopeHud(false);this.hud&&this.hud.setAbilityHud(null);
    document.body.classList.remove('alt-cursor');
    this.input.hangarMode=true;
    if(document.pointerLockElement)try{document.exitPointerLock();}catch(_){}
    const id=this.currentMission;
    if(!this.save.completed)this.save.completed=[];
    if(!this.save.completed.includes(id))this.save.completed.push(id);
    this.save.trainingDone=[1,2,3].every(tid=>this.save.completed.includes(tid));
    this.save.unlocked=Math.max(this.save.unlocked,Math.min(MISSIONS.length,id+1));
    if(this.save.trainingDone)this.save.unlocked=Math.max(this.save.unlocked,4);
    this.saveNow();
    const secs=Math.max(1,Math.round(this.time-this.stats.startAt));
    const hpPct=this.player?Math.max(0,Math.round(this.player.hp/Math.max(1,this.player.maxHp)*100)):0;
    const stats=[[this.stats.kills,'УНИЧТОЖЕНО'],[this.stats.shots,'ВЫСТРЕЛОВ'],[this.stats.hits,'ПОПАДАНИЙ'],[Math.round(this.stats.dmg),'УРОНА'],[secs+' с','ВРЕМЯ'],[hpPct+'%','ПРОЧНОСТЬ']];
    this.mode='result';
    document.body.classList.remove('in-combat');
    document.body.classList.add('paused');
    const trUnlock=id===3&&this.save.trainingDone?' · КАМПАНИИ СТРАН ОТКРЫТЫ!':'';
    this.hangar.showResult({title:'ОПЕРАЦИЯ ЗАВЕРШЕНА',sub:`Операция ${id} · ${missionById(id).title}${trUnlock}`,stats,nextLabel:id<MISSIONS.length?'СЛЕДУЮЩАЯ ОПЕРАЦИЯ':'В АНГАР'});
    this.hud.show(false);
  }
  failMission(reason){
    if(this.missionFailed)return;this.missionFailed=true;
    this.radioVoice&&this.radioVoice.stop();
    this.setThermalMode(false);this.hud&&this.hud.setScopeHud(false);this.hud&&this.hud.setAbilityHud(null);
    document.body.classList.remove('alt-cursor');
    this.input.hangarMode=true;
    if(document.pointerLockElement)try{document.exitPointerLock();}catch(_){}
    const hpPct=this.player?Math.max(0,Math.round(this.player.hp/Math.max(1,this.player.maxHp)*100)):0;
    const stats=[[this.stats.kills,'УНИЧТОЖЕНО'],[this.stats.shots,'ВЫСТРЕЛОВ'],[Math.round(this.stats.dmg),'УРОНА'],[hpPct+'%','ПРОЧНОСТЬ']];
    this.mode='result';
    document.body.classList.remove('in-combat');
    document.body.classList.add('paused');
    this.hangar.showResult({title:'ОПЕРАЦИЯ ПРОВАЛЕНА',sub:reason,stats,nextLabel:'ЕЩЁ РАЗ'});
    this.hud.show(false);
  }
  // ---------- бой/урон ----------
  isHostileToPlayer(fac){return fac!==this.save.faction;}
  aiShoot(b,ally=false){
    const diff=DIFF_CFG[this.save.diff||'normal']||DIFF_CFG.normal;
    const from=b.muzzlePos(_v).clone();
    let target;
    if(ally){
      const foe=this.aiBirds.find(x=>x.role==='enemy'&&!x.dead)||this.vehicles.find(x=>!x.dead&&x.role!=='ally');
      if(!foe)return;
      target=(foe.pos||foe.mesh.position).clone();
    }else{
      target=this.player.pos.clone();
      if(this.stealthT>0){target.x+=(Math.random()-0.5)*90;target.y+=(Math.random()-0.5)*60;target.z+=(Math.random()-0.5)*90;}
      else{target.addScaledVector(this.player.vel,from.distanceTo(target)/380*0.75);
        target.x+=(Math.random()-0.5)*diff.miss;target.y+=(Math.random()-0.5)*diff.miss*0.8;target.z+=(Math.random()-0.5)*diff.miss;}
      if(this.player.grounded&&from.distanceTo(this.player.pos)>115)return;
    }
    const dist=from.distanceTo(target);
    const dir=target.sub(from).normalize();
    const w=b.spec.weapons[0];
    const cls=b.spec.cls;
    const airTgt=!ally&&!this.player.grounded;
    // Боевые птицы-боты используют профильное вооружение своего класса (УРВВ ИК/АРЛ, рельса, флак-шрапнель, НАР, автопушка)
    if(!ally&&airTgt&&dist>95&&Math.random()<(cls==='interceptor'||cls==='night'?0.22:0.13)*diff.aggro){
      const isIr=cls!=='ew'&&cls!=='sniper';
      const tgt={dead:false,pos:this.player.pos.clone(),vel:this.player.vel,getWorldPos:()=>this.player.pos};
      this.projectiles.spawn({pos:from,dir,speed:235,dmg:34*diff.dmg,kind:isIr?'missile':'arh',role:'air',ownerFaction:b.faction,ownerId:b.name,homing:tgt,homingStr:0.85,maxTurn:1.55,ir:isIr,aoe:4,life:5.5});
    }else if(cls==='sniper'||cls==='night'){
      this.projectiles.spawn({pos:from,dir,speed:Math.max(360,w.speed*0.9),dmg:ally?18:22*diff.dmg,kind:'slug',ownerFaction:b.faction,ownerId:b.name,life:3.2});
    }else if(cls==='bomber'||cls==='assault'){
      const k=(Math.random()<0.25)?'rocket':(w.kind==='bomb'?'burst':w.kind);
      this.projectiles.spawn({pos:from,dir,speed:k==='rocket'?215:w.speed,dmg:ally?15:w.dmg*0.58*diff.dmg,kind:k,role:k==='rocket'?'ground':'multi',ownerFaction:b.faction,ownerId:b.name,aoe:k==='rocket'?5:0,life:3.4});
    }else if(cls==='ground'||cls==='ew'){
      this.projectiles.spawn({pos:from,dir,speed:w.speed,dmg:ally?12:w.dmg*0.52*diff.dmg,kind:cls==='ground'?'flak':w.kind,ownerFaction:b.faction,ownerId:b.name,aoe:cls==='ground'?4:0,life:3.2});
    }else{
      this.projectiles.spawn({pos:from,dir,speed:w.speed,dmg:ally?12:w.dmg*0.55*diff.dmg,kind:w.kind,ownerFaction:b.faction,ownerId:b.name,life:3.2});
    }
    this.fxParticles.burst(from,0xffcc66,2,4,0.18,0,0);
  }
  bossShoot(info){
    const from=info.from.clone();
    const target=info.target.clone();
    target.addScaledVector(this.player.vel,from.distanceTo(target)/330*0.85);
    const dir=target.sub(from).normalize();
    if(Math.random()<0.18&&!this.player.grounded){
      const tgt={dead:false,pos:this.player.pos.clone(),vel:this.player.vel,getWorldPos:()=>this.player.pos};
      this.projectiles.spawn({pos:from,dir,speed:255,dmg:42,kind:'missile',ownerFaction:'isis',ownerId:'boss',homing:tgt,homingStr:0.88,maxTurn:1.5,ir:true,aoe:6,life:6});
    }else{
      this.projectiles.spawn({pos:from,dir,speed:330,dmg:26,kind:'burst',ownerFaction:'isis',ownerId:'boss',life:3.5});
    }
    this.fxParticles.burst(from,0xff9a55,3,6,0.2,0,0);
  }
  applyPlayerDamage(dmg,fromPos){
    const p=this.player;if(!p.alive||this.mode!=='combat')return;
    p.hp-=dmg;this.rig.addShake(0.5);
    this.fxParticles.burst(p.pos,0xc8b088,10,9,0.7,-2,2);
    if(p.hp<=0){
      p.alive=false;
      if(this.lives>1){this.respawnTimer=1.5;}
      else{this.deathTimer=1.1;}
      this.explodeAt(p.pos.clone(),14,0,'player','player');
    }
  }
  damageVehicle(v,dmg){
    if(v.dead)return;
    if(v.role==='ally')dmg*=0.25;
    v.hp-=dmg;this.stats.dmg+=dmg;
    if(v.unaware){v.unaware=false;this.triggerStealthAlert();}
    this.hud.showHitmarker(v.hp<=0);
    const sp=this.projectToScreen(v.mesh.position);
    if(!sp.behind&&dmg>=1)this.hud.addFloat(sp.x,sp.y-14,Math.round(dmg),'#ffd98a',dmg>=45);
    this.fxParticles.burst(_v.copy(v.mesh.position).add(_v2.set(0,3,0)),v.hp<v.maxHp*0.4?0x555555:0xffaa55,v.hp<v.maxHp*0.4?2:5,8,0.7,-2,3);
    if(v.hp<v.maxHp*0.45)v.smoking=true;
    if(v.hp<=0){
      v.dead=true;
      if(v.role!=='ally'){
        this.stats.kills++;
        if(v.moving)this.missionActions?.add('hit_moving');
        if(!v.ambient){this.missionCounters[v.type]=(this.missionCounters[v.type]||0)+1;
        if(!this.stealthAlerted)this.missionCounters['stealth']=(this.missionCounters['stealth']||0)+1;}
        this.player.stamina.gainAdren(18);
      }
      this.explodeAt(v.mesh.position.clone().add(new THREE.Vector3(0,2,0)),18,0,v.faction,'vehicle');
      this.hud.killfeed(v.name,this.player.spec.name,v.role==='ally'?'#7ad0ff':'#ff5a5a');
    }
  }
  damageBirdAI(b,dmg,backshot){
    if(b.dead)return;
    if(backshot)dmg*=2.5;
    const wasUnaware=!!b.unaware;
    b.hp-=dmg;this.stats.dmg+=dmg;
    if(b.hp>0&&b.unaware){
      b.alert&&b.alert();
      if(!backshot)this.triggerStealthAlert();
    }
    this.hud.showHitmarker(backshot||b.hp<=0);
    const sp=this.projectToScreen(b.pos);
    if(!sp.behind&&dmg>=1)this.hud.addFloat(sp.x,sp.y-12,Math.round(dmg),backshot?'#7ad0ff':'#ffd98a',backshot||dmg>=40);
    this.fxParticles.burst(b.pos,0xd8c8a8,Math.min(16,4+dmg),8,0.6,-3,2);
    if(b.hp<=0&&!b.dead){
      b.dead=true;this.stats.kills++;
      if(!b.ambient){this.missionCounters['target:'+b.name]=(this.missionCounters['target:'+b.name]||0)+1;
      if(b.groundMode)this.missionCounters['groundBird']=(this.missionCounters['groundBird']||0)+1;
      if(wasUnaware||backshot||!this.stealthAlerted)this.missionCounters['stealth']=(this.missionCounters['stealth']||0)+1;}
      this.fxParticles.burst(b.pos,0xffaa55,26,16,1,-4,4);
      this.fxParticles.burst(b.pos,0xe8dcc0,20,10,1.4,-2,2);
      this.hud.killfeed(this.player.spec.name,b.name);
      this.player.stamina.gainAdren(22);
      this.scene.remove(b.mesh);
    }
  }
  explodeAt(pos,radius,dmg,fac,ownerId){
    this.shockwaves.spawn(pos,radius*1.8,0xffaa55);
    this.fxParticles.burst(pos,0xff7a22,38,22,0.8,-4,8);
    this.fxParticles.burst(pos,0xffdd99,22,14,0.5,-1,4);
    this.fxParticles.smoke(pos,7,0x4a4a4a);
    this.engine.flashPoint(pos,0xffaa55,260,0.5,120);
    if(this.audio.enabled)this.audio.playSfx('explosion',pos,{vol:0.85});
    const distP=pos.distanceTo(this.player.pos);
    if(distP<70)this.rig.addShake(1.1*(1-distP/70));
    if( ownerId==='player'||ownerId==='fpv-owner'){
      for(const v of this.vehicles)if(!v.dead&&v.role!=='ally'&&v.mesh.position.distanceTo(pos)<radius+6)this.damageVehicle(v,dmg*(1-v.mesh.position.distanceTo(pos)/(radius+14)));
      for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy'&&b.pos.distanceTo(pos)<radius+5)this.damageBirdAI(b,dmg*0.8,false);
      if(this.boss&&!this.boss.dead)this.bossDamageAt(pos,radius,dmg);
    }
    if((ownerId==='vehicle'||ownerId==='boss')&&distP<radius+6&&ownerId!=='fpv-owner'){
      this.applyPlayerDamage(dmg*(1-distP/(radius+12)),pos);
    }
  }
  bossDamageAt(pos,radius,dmg){
    for(const node of this.boss.nodes){
      if(node.dead)continue;
      node.mesh.getWorldPosition(_v);
      if(_v.distanceTo(pos)<radius+node.radius*0.4){
        let d=dmg;
        if(node.kind==='core'&&this.boss.nodes.some(n=>n.kind!=='core'&&!n.dead))d*=0.25;
        const dealt=this.boss.damageNode(node,d);
        this.stats.dmg+=dealt;this.stats.hits++;
        this.hud.showHitmarker(node.dead);
        this.fxParticles.burst(_v.clone(),0xffcc66,16,14,0.7,-2,3);
        this.hud.killfeed('Узел',node.name+' · '+Math.max(0,Math.round(node.hp)));
        if(node.dead&&node.kind!=='core')this.hud.banner(node.name.toUpperCase()+' ВЫВЕДЕН ИЗ СТРОЯ','',1600);
      }
    }
    if(this.boss.dead){
      this.explodeAt(this.boss.pos.clone(),40,0,'isis','bossdeath');
      this.stats.kills++;
      this.hud.banner('БОСС УНИЧТОЖЕН','',3000);
      this.player.stamina.gainAdren(50);
    }
  }
  callArtillery(explicitTarget=null){
    let target=explicitTarget?explicitTarget.clone():null;
    if(!target){
      const dir=_v.set(Math.sin(this.input.aimYaw)*Math.cos(this.input.aimPitch),Math.sin(this.input.aimPitch),-Math.cos(this.input.aimYaw)*Math.cos(this.input.aimPitch));
      if(dir.y<-0.03){
        const t=(this.world.ground(this.player.pos.x+dir.x*320,this.player.pos.z+dir.z*320)-this.player.pos.y)/dir.y;
        target=this.player.pos.clone().addScaledVector(dir,clamp(t,20,850));
      }else{
        target=this.player.pos.clone().addScaledVector(dir,260);
      }
      target.y=this.world.ground(target.x,target.z);
    }
    const tok=this._sessionToken;
    for(let i=0;i<10;i++){
      this.schedule(i*0.26,()=>{
        if(tok!==this._sessionToken||!this.world)return;
        const px=target.x+(Math.random()-0.5)*75,pz=target.z+(Math.random()-0.5)*75;
        const py=this.world.ground(px,pz)+2;
        this.explodeAt(new THREE.Vector3(px,py,pz),26,185,this.save.faction,'player');
        this.rig.addShake(0.24);
      });
    }
    this.missionCounters['artillery']=1;
    return true;
  }
  schedule(delay,fn){this.scheduled.push({t:this.time+delay,fn,token:this._sessionToken});}
  // ---------- ввод боя ----------
  handleTouchButton(name,down){
    if(this.mode!=='combat')return;
    if(name==='look'){
      if(down){
        this._touchLookToggle=!this._touchLookToggle;
        if(this._touchLookToggle&&this.weaponMode)this.toggleWeaponMode();
        this.input.freeLook=!!this._touchLookToggle;
        document.getElementById('tbtn-look')?.classList.toggle('active',!!this._touchLookToggle);
      }
      return;
    }
    if(!down)return;
    if(name==='dive'||name==='exitScope'){if(this.weaponMode)this.toggleWeaponMode();return;}
    if(name==='cancel'){this.cancelAbilityAim();return;}
    if(name==='scope'){
      if(this.bombSight)this.toggleBombSight();
      this.toggleWeaponMode();
      return;
    }
    if(name==='optZoom'){this.toggleScopeZoom();return;}
    if(name==='zoomIn'){this.hud.onZoomStep&&this.hud.onZoomStep(1);return;}
    if(name==='zoomOut'){this.hud.onZoomStep&&this.hud.onZoomStep(-1);return;}
    if(name==='bombSight'){this.toggleBombSight();return;}
    if(name==='jump'){this.input.edgeKeys.add(KEYMAP.jump);return;}
    if(name==='land'){this.input.edgeKeys.add(KEYMAP.land);return;}
    if(name==='wep'){this.cycleCombo(-1);return;}
    if(name==='xmiss'){this.cycleCombo(1);return;}
    if(name==='flir'){this.cycleSensor();return;}
    if(name==='radar'){this.radarScan();return;}
    if(name==='talon'){this.meleeTalon();return;}
    if(name==='lock'){
      if(this.lockTarget){this.lockTarget=null;this.hud.killfeed('Захват','цель сброшена','#9fb4c8');}
      else this.acquireLock(false);
      return;
    }
    if(name==='spec'){this.specialAbility();return;}
    if(name==='ult'){this.ultAbility();return;}
    if(name==='flare'){this.deployFlares();return;}
  }
  deployFlares(){
    const p=this.player;if(!p||this.mode!=='combat')return;
    if(this.flareCd>0)return;
    if(p.flares<=0){this.hud.killfeed('ЛТЦ','боезапас пуст · сядьте для пополнения','#ff9a7a');return;}
    p.flares--;this.flareCd=1.6;
    this.missionActions?.add('use_flare');
    this.projectiles.spawnFlares(p.pos,p.vel,this.save.faction,'player',4);
    this.fxParticles.burst(p.pos,0xffee99,14,16,0.5,-1,3);
    this.hud.killfeed('ЛТЦ','сброшены ('+p.flares+'/'+p.maxFlares+')','#ffd98a');
  }
  pressed(code){return this.input.consumeEdge(code)||(this.input.down(code)&&!this.prevKeys.has(code));}
  setKey(code,down){
    if(down){if(!this.input.keys.has(code))this.input.edgeKeys.add(code);this.input.keys.add(code);}
    else this.input.keys.delete(code);
  }
  setThermalMode(on){
    on=!!on;
    if(on===this.flirOn)return;
    this.flirOn=on;
    if(on){
      this._flirSceneSaved={
        fogCol:this.scene.fog?this.scene.fog.color.getHex():null,
        fogDen:this.scene.fog?this.scene.fog.density:null,
        hemiI:this.engine.hemi.intensity,
        sunI:this.engine.sun.intensity
      };
      if(this.scene.fog){this.scene.fog.color.setHex(0x161d26);this.scene.fog.density=Math.min(this.scene.fog.density,0.00055);}
      this.engine.hemi.intensity=1.2;this.engine.sun.intensity=1.35;
      const markHot=(obj,intensity=2.1)=>{
        if(!obj)return;
        obj.traverse(m=>{
          if(!m.isMesh||!m.material)return;
          const mats=Array.isArray(m.material)?m.material:[m.material];
          for(const mat of mats){
            if(!mat||mat.emissive===undefined)continue;
            if(!this._flirMats.has(mat)){
              this._flirMats.set(mat,{em:mat.emissive.getHex(),ei:mat.emissiveIntensity??1,col:mat.color?mat.color.getHex():null});
            }
            mat.emissive.setHex(0xfff4e0);
            mat.emissiveIntensity=intensity;
          }
        });
      };
      for(const v of this.vehicles)if(!v.dead)markHot(v.mesh,2.15);
      for(const b of this.aiBirds)if(!b.dead)markHot(b.mesh,b.role==='enemy'?1.9:1.1);
      if(this.boss&&!this.boss.dead)markHot(this.boss.mesh,2.0);
    }else{
      for(const [mat,s] of this._flirMats.entries()){
        if(mat.emissive)mat.emissive.setHex(s.em);
        if('emissiveIntensity' in mat)mat.emissiveIntensity=s.ei;
      }
      this._flirMats.clear();
      if(this._flirSceneSaved){
        if(this.scene.fog&&this._flirSceneSaved.fogCol!==null){
          this.scene.fog.color.setHex(this._flirSceneSaved.fogCol);
          this.scene.fog.density=this._flirSceneSaved.fogDen;
        }
        this.engine.hemi.intensity=this._flirSceneSaved.hemiI;
        this.engine.sun.intensity=this._flirSceneSaved.sunI;
        this._flirSceneSaved=null;
      }
    }
    if(this.bombSight&&this.player){
      this.hud.setScopeHud(true,'bomb','×'+this.bombZoom.toFixed(1),this.flirOn,{bombMode:true,grounded:this.player.grounded,sensorMode:this.sensorMode||'off'});
    }else if((this.weaponMode||this.scopeOn)&&this.player){
      this._refreshScopeHud();
    }else{
      document.body.classList.toggle('flir-active',!!on);
    }
  }
  cycleSensor(){
    const order=['off','flir','nvg','awx'];
    const cur=order.indexOf(this.sensorMode||'off');
    const next=order[(cur+1)%order.length];
    this.setSensorMode(next);
  }
  setSensorMode(mode){
    const prev=this.sensorMode||'off';
    this.sensorMode=mode;
    if(prev==='nvg'||prev==='awx')this._clearSensorScene();
    if(mode==='off'){this.setThermalMode(false);this.flirOn=false;document.body.classList.remove('nvg-active','awx-active');if(this.weaponMode||this.bombSight)this._refreshScopeHud();return;}
    if(!(this.weaponMode||this.bombSight||this.scopeOn)){
      this.sensorMode='off';
      this.hud.killfeed('Сенсоры','работают только в прицеле [H] → [V]','#ffb35c');
      return;
    }
    if(mode==='flir'){this.setThermalMode(true);this.flirOn=true;}
    else if(mode==='nvg'){
      this.setThermalMode(false);
      if(!this._sensorSceneSaved)this._sensorSceneSaved={fogCol:this.scene.fog?this.scene.fog.color.getHex():null,fogDen:this.scene.fog?this.scene.fog.density:null,hemiI:this.engine.hemi.intensity,sunI:this.engine.sun.intensity,envI:this.scene.environmentIntensity};
      if(this.scene.fog){this.scene.fog.color.setHex(0x1d331f);this.scene.fog.density=Math.min(this.scene.fog.density,0.0007);}
      this.engine.hemi.intensity=1.35;this.engine.sun.intensity=1.6;this.scene.environmentIntensity=1.25;
      document.body.classList.add('nvg-active');
      const markSoft=(obj,intensity=0.9)=>{if(!obj)return;obj.traverse(m=>{if(!m.isMesh||!m.material)return;const mats=Array.isArray(m.material)?m.material:[m.material];for(const mat of mats){if(!mat||mat.emissive===undefined)continue;if(!this._flirMats.has(mat))this._flirMats.set(mat,{em:mat.emissive.getHex(),ei:mat.emissiveIntensity??1,col:mat.color?mat.color.getHex():null});mat.emissive.setHex(0x9fe8a8);mat.emissiveIntensity=intensity;}});};
      for(const v of this.vehicles)if(!v.dead)markSoft(v.mesh,0.85);
      for(const b of this.aiBirds)if(!b.dead)markSoft(b.mesh,b.role==='enemy'?1.0:0.5);
      if(this.boss&&!this.boss.dead)markSoft(this.boss.mesh,0.9);
    }else if(mode==='awx'){
      this.setThermalMode(true);this.flirOn=true;
      if(!this._sensorSceneSaved)this._sensorSceneSaved={fogCol:this.scene.fog?this.scene.fog.color.getHex():null,fogDen:this.scene.fog?this.scene.fog.density:null,hemiI:this.engine.hemi.intensity,sunI:this.engine.sun.intensity,envI:this.scene.environmentIntensity};
      if(this.scene.fog)this.scene.fog.density=0.00012;
      document.body.classList.add('awx-active');
    }
    const lbl={flir:'ТВП WHITE-HOT',nvg:'ПНВ · НОЧНОЕ ЗРЕНИЕ',awx:'ВСЕПОГОДНЫЙ · ТУМАН/ДОЖДЬ/СНЕГ'}[mode]||mode;
    this.hud.killfeed('Сенсоры',lbl+' [Y]','#7dffb0');
    if(this.weaponMode||this.bombSight)this._refreshScopeHud();
  }
  _clearSensorScene(){
    for(const [mat,s] of this._flirMats.entries()){if(mat.emissive)mat.emissive.setHex(s.em);if('emissiveIntensity' in mat)mat.emissiveIntensity=s.ei;}
    this._flirMats.clear();
    if(this._sensorSceneSaved){
      if(this.scene.fog&&this._sensorSceneSaved.fogCol!==null){this.scene.fog.color.setHex(this._sensorSceneSaved.fogCol);this.scene.fog.density=this._sensorSceneSaved.fogDen;}
      this.engine.hemi.intensity=this._sensorSceneSaved.hemiI;this.engine.sun.intensity=this._sensorSceneSaved.sunI;this.scene.environmentIntensity=this._sensorSceneSaved.envI;
      this._sensorSceneSaved=null;
    }
    document.body.classList.remove('nvg-active','awx-active');
  }
  _scopeFor(w,grounded=this.player?.grounded){
    const k=w?.kind||'';
    // СНАЙПЕРСКАЯ ОПТИКА ×10 для рельсы/лома — ТОЛЬКО С ЗЕМЛИ! В воздухе только открытый коллиматор ×1.8
    if(k==='rail'||k==='slug'){
      return grounded
        ?{type:'sniper',label:'СНАЙПЕРСКАЯ ОПТИКА ×10',maxZoom:10,step:6}
        :{type:'rail_air',label:'РЕЛЬСА В ПОЛЁТЕ',maxZoom:6,step:3};
    }
    if(k==='missile'||k==='arh'||k==='swarm'||k==='rocket')return{type:'seeker',label:k==='arh'?'АРЛ-ГСН':'ИК-ГСН',maxZoom:3.5,step:3.5};
    if(k==='atgm')return{type:'atgm',label:'ПТУР · ЛЦУ',maxZoom:4,step:4};
    if(k==='bomb'||k==='cluster'||k==='mine')return{type:'ballistic',label:'БАЛЛИСТИКА',maxZoom:2.8,step:2.8};
    if(k==='emp'||k==='seed')return{type:'sensor',label:'СЕНСОРЫ',maxZoom:2.5,step:2.5};
    if(k==='flak')return{type:'holo',label:'ГОЛОГРАММА',maxZoom:1.8,step:1.8};
    return{type:'reddot',label:'КОЛЛИМАТОР',maxZoom:1.6,step:1.6};
  }
  _defaultZoomFor(w){return this._scopeFor(w).maxZoom;}
  _scopeSrc(){const p=this.player;if(!p)return null;const rk=p.rocket;if(this.scopeSrc==='rocket'&&rk&&['missile','arh','swarm','rocket','atgm'].includes(rk.kind))return rk;return p.weapon;}
  _refreshScopeHud(){
    if(!this.player)return;
    if(this.bombSight){
      this.hud.setScopeHud(true,'bomb','×'+this.bombZoom.toFixed(1),this.flirOn,{bombMode:true,grounded:this.player.grounded});
      return;
    }
    if(!this.weaponMode&&!this.scopeOn){this.hud.setScopeHud(false);return;}
    const src=this._scopeSrc()||this.player.weapon;
    const lockName=this.lockTarget&&!this.lockTarget.dead?(this.lockTarget.name||this.lockTarget.type?.toUpperCase()||'ЦЕЛЬ'):null;
    const rk=this.player.rocket;
    const isRkt=this.scopeSrc==='rocket'||['missile','arh','swarm','rocket','atgm'].includes(src.kind);
    this.hud.setScopeHud(this.scopeOn,src.kind,`×${Math.max(1,this.scopeZoom).toFixed(1)}`,this.flirOn,{
      grounded:!!this.player.grounded,
      rocketMode:isRkt,
      rocketRole:rk?.role||'multi',
      rocketName:rk?.name?.split(' — ')[1]||rk?.name||'',
      lockName,sensorMode:this.sensorMode||'off'
    });
  }
  toggleScopeZoom(){
    if(!this.player||this.mode!=='combat')return;
    if(this.bombSight){
      this.bombZoom=this.bombZoom<2.1?2.3:(this.bombZoom<2.95?3.2:1.2);
      this.missionActions?.add('scope_zoom');
      this._refreshScopeHud();
      return;
    }
    // Двухэтапное разделение: оптика [V] доступна ТОЛЬКО внутри режима оружия [H] (или бомбоприцела [B])!
    if(!this.weaponMode){
      this.hud.killfeed('Оптика','доступна внутри режима оружия [H]','#ffb35c');
      return;
    }
    if(this.scopeSrc==='rocket'&&!this.player.rocket)this.scopeSrc='gun';
    const s=this._scopeFor(this._scopeSrc()||this.player.weapon);
    if(!this.scopeOn){
      this.scopeOn=true;this.scopeZoom=s.step;
    }else if(this.scopeZoom<s.maxZoom-0.05){
      this.scopeZoom=s.maxZoom;
    }else{
      this.scopeOn=false;this.scopeZoom=1.0;
    }
    if(this.scopeOn)this.missionActions?.add('scope_zoom');
    this._refreshScopeHud();
  }
  toggleBombSight(){
    const p=this.player;if(!p||this.mode!=='combat')return;
    if(p.grounded){this.hud.killfeed('Бомбоприцел','доступен в воздухе после взлёта [Space]','#ffb35c');return;}
    if(!['bomb','cluster','mine'].includes(p.weapon?.kind)){this.hud.killfeed('Бомбоприцел','нет бомб — выберите комбинацию с бомбой [Z/X]','#ffb35c');return;}
    if(!this.bombSight){
      this._touchLookToggle=false;
      document.getElementById('tbtn-look')?.classList.remove('active');
      if(this.weaponMode)this.toggleWeaponMode();
      this.bombSight=true;this.scopeOn=true;this.bombZoom=1.6;
      this.missionActions?.add('bomb_sight');
      const fwd=_v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion);
      this.input.setAim(Math.atan2(fwd.x,-fwd.z),0);
      if(!this.input.isTouch)this.hud.banner('БОМБОВЫЙ ПРИЦЕЛ [B]','Птица выровнена в горизонт · A/D — курс · Колесо/V — зум · ЛКМ — сброс',2600);
      else this.hud.killfeed('Бомбоприцел','курс — стиком · зум — щипком/панелью · ОГОНЬ — сброс','#8ce0ff');
      this._refreshScopeHud();
    }else{
      this.bombSight=false;this.scopeOn=false;this.bombRing.visible=false;
      for(const d of this._bombDots)d.visible=false;
      this.hud.setScopeHud(false);
      this.hud.banner('ВЫХОД ИЗ БОМБОПРИЦЕЛА','',1000);
    }
  }
  updateBombPrediction(){
    const p=this.player;
    if(!this.bombSight||!p||p.grounded||!this.world){
      if(this.bombRing)this.bombRing.visible=false;
      for(const d of this._bombDots)d.visible=false;
      this._bombImpact=null;
      return;
    }
    // Честный расчёт баллистической точки падения с гравитацией 10 и начальной скоростью
    const pos=p.pos.clone();pos.y-=0.8;
    const fwd=_v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion).normalize();
    const vel=fwd.multiplyScalar(Math.max(p.speed,18));vel.y-=6;
    const g=10;
    const sim=pos.clone();
    const pts=[];
    let landed=false;
    for(let i=0;i<60;i++){
      const dtSim=0.07;
      vel.y-=g*dtSim;
      sim.addScaledVector(vel,dtSim);
      if(i%8===0)pts.push(sim.clone());
      const gy=this.world.ground(sim.x,sim.z);
      if(sim.y<=gy){sim.y=gy+0.25;landed=true;break;}
    }
    this._bombImpact=sim.clone();
    this.bombRing.visible=true;
    this.bombRing.position.copy(this._bombImpact);
    const pulse=1+0.08*Math.sin(this.time*9);
    this.bombRing.scale.setScalar(pulse);
    for(let i=0;i<this._bombDots.length;i++){
      const d=this._bombDots[i];
      if(i<pts.length){d.visible=true;d.position.copy(pts[i]);}else d.visible=false;
    }
  }
  cycleScopeSrc(){if(!this.player?.rocket)return;this.scopeSrc=this.scopeSrc==='rocket'?'gun':'rocket';if(this.scopeOn){const s=this._scopeFor(this._scopeSrc());this.scopeZoom=clamp(this.scopeZoom,s.step,s.maxZoom);}this._refreshScopeHud();}
  toggleWeaponMode(){
    const p=this.player;if(!p)return;
    if(this.bombSight)this.toggleBombSight();
    const fwd=_v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion).clone();
    const up=_v2.set(0,1,0).applyQuaternion(p.bird.root.quaternion).clone();
    const headingYaw=Math.atan2(fwd.x,-fwd.z);
    const nosePitch=Math.asin(clamp(fwd.y,-1,1));
    if(!this.weaponMode){
      this._touchLookToggle=false;
      document.getElementById('tbtn-look')?.classList.remove('active');
      this.weaponMode=true;
      this.missionActions?.add('weapon_mode');
      this.frozenAim={yaw:headingYaw,pitch:nosePitch};
      this.frozenAimDir.copy(fwd);
      this.frozenAimUp.copy(up);
      this.weaponAim={yaw:headingYaw,pitch:clamp(nosePitch,-1.2,1.2)};
      this.input.setAim(headingYaw,clamp(nosePitch,-1.2,1.2));
      this.scopeSrc='gun';this.scopeOn=false;this.scopeZoom=1.0;
      this.setThermalMode(false);
      this._refreshScopeHud();
      document.getElementById('aim-circle')?.classList.add('weapon-mode');
      if(!this.input.isTouch)this.hud.banner('РЕЖИМ ОРУЖИЯ [H]','V / Колесо — оптика · ПКМ — LOCK · X — ракета · H — выход',1500);
      else this.hud.killfeed('Режим оружия','тап ОПТ для оптики · LOCK для захвата ракет','#8ce0ff');
    }else{
      this.weaponMode=false;
      this.scopeOn=false;
      this.scopeZoom=1.0;
      p.bird.root.visible=true;
      this.setThermalMode(false);
      this.hud.setScopeHud(false);
      this.input.setAimDir(fwd,up);
      document.getElementById('aim-circle')?.classList.remove('weapon-mode');
      const m=p.bird.parts.mount;if(m){m.rotation.y=0;m.rotation.x=0;}
      if(!this.input.isTouch)this.hud.banner('ПОЛЁТ ПО КУРСУ','Мышь снова ведёт птицу',1200);
    }
  }
  slewWeapon(dt){
    if(!this.weaponMode)return;
    this.input.aimUp.set(0,1,0);
    this.input.rawAimDir.y=clamp(this.input.rawAimDir.y,-0.93,0.93);
    this.input.rawAimDir.normalize();
    this.input.syncEuler();
    const wa=this.weaponAim;
    const targetPitch=clamp(this.input.aimPitch,-1.22,1.22);
    const dyaw=wrapAngle(this.input.aimYaw-wa.yaw);
    const dpitch=targetPitch-wa.pitch;
    wa.yaw+=clamp(dyaw*(1-Math.exp(-5*dt)),-dt*1.7,dt*1.7);
    wa.pitch=clamp(wa.pitch+clamp(dpitch*(1-Math.exp(-4.5*dt)),-dt*1.3,dt*1.3),-1.22,1.22);
    // Верхняя турель следует за прицелом ОТНОСИТЕЛЬНО носа птицы (локальная ротация
    // складывается с ориентацией тела): вниз — до −1.22 рад от носа, вверх — до +1.22.
    // Раньше нижний clamp −0.06 не давал турели смотреть вниз, и ракета при пикировании
    // улетала вверх мимо цели.
    const p=this.player;
    _v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion);
    const headingYaw=Math.atan2(_v.x,-_v.z);
    const nosePitch=Math.asin(clamp(_v.y,-1,1));
    const turret=p.bird.parts.mount?.getObjectByName('turret');
    if(turret){
      turret.rotation.y=clamp(-wrapAngle(wa.yaw-headingYaw),-1.45,1.45);
      turret.rotation.x=clamp(wa.pitch-nosePitch,-1.22,1.22);
    }
  }
  fireWeapon(dt){
    const p=this.player;if(!p||!p.alive||!this.world)return;
    const w=p.weapon;
    p.fireCd-=dt;p.rocketCd=Math.max(0,(p.rocketCd||0)-dt);
    const wantFire=this.input.mouseDown.l||this.input.touchBtn.fire||this.input.edgeMouse.l;
    this._rocketHeld=!!this.input.mouseDown.r;
    // Прицел Q/E активен: ЛКМ подтверждает способность вместо стрельбы!
    if(this.abilityAim){
      if(wantFire&&!this._gunLatch&&!this.input.altFree){
        this._gunLatch=true;
        const slot=this.abilityAim.slot,tgt=this.abilityAim.tgtPos?.clone();
        this.abilityAim=null;this.abilityRing.visible=false;this.hud.setAbilityHud(null);
        this.executeAbility(slot,tgt);
      }
      if(!wantFire)this._gunLatch=false;
      return;
    }
    // Режим Бомбоприцела [B]: ЛКМ сбрасывает прицельный фугас/кассету к точке упреждения!
    if(this.bombSight){
      if(wantFire&&!this._gunLatch&&p.fireCd<=0&&!this.input.altFree){
        this._gunLatch=true;
        p.fireCd=0.85;
        const fwdB=_v2.set(0,0,-1).applyQuaternion(p.bird.root.quaternion).clone();
        const dirB=fwdB.multiplyScalar(Math.max(p.speed,18));dirB.y-=6;
        const spdB=dirB.length()||18;dirB.normalize();
        const dropPos=p.pos.clone();dropPos.y-=0.8;
        this.projectiles.spawn({pos:dropPos,dir:dirB,speed:spdB,dmg:w.dmg,kind:w.kind,ownerFaction:this.save.faction,ownerId:'player',aoe:w.aoe||18,grav:10,life:9});
        this.stats.shots++;
        this.rig.addKick(2.2);
        this.fxParticles.burst(dropPos,0xffd24d,6,8,0.25,-2,2);
        this.hud.killfeed('Сброс','фугас пошёл по маркеру!','#ffd24d');
      }
      if(!wantFire)this._gunLatch=false;
      return;
    }
    // ЛКМ: если цель захвачена — пуск ракеты (один раз на клик); пока ракета в полёте — пушка молчит.
    const lockAlive=this.lockTarget&&!this.lockTarget.dead;
    const rocketInFlight=this.projectiles.items.some(it=>it.active&&it.ownerId==='player'&&['missile','arh','atgm','swarm','rocket'].includes(it.kind));
    if(p.fireMode==='rocket'&&lockAlive&&p.rocket&&p.rocketCd<=0){
      if(wantFire&&!this._gunLatch&&!this.input.altFree){
        this._gunLatch=true;
        p.rocketCd=1/Math.max(0.2,p.rocket.rof);
        const rw=p.rocket;
        const fwdR=_v2.set(0,0,-1).applyQuaternion(p.bird.root.quaternion).clone();
        const rOnTur=turretPolicy(p.spec.cls,p.weapon,rw).rocket;
        const turObj=p.bird.parts.mount?.getObjectByName('turret');
        const launchDir=fwdR.clone();
        if(rOnTur&&turObj&&(this.weaponMode||p.grounded)){
          // Турельная ракета стартует строго по ПРИЦЕЛУ (weaponAim на земле/в weaponMode),
          // а НЕ по мировой оси турели: локальная ротация турели при повороте корпуса
          // (порядок XYZ) ломает pitch — ракета улетала вверх мимо цели при пикировании.
          // В полёте без weaponMode — по носу птицы (как с пилонов).
          if(this.weaponMode)launchDir.set(Math.sin(this.weaponAim.yaw)*Math.cos(this.weaponAim.pitch),Math.sin(this.weaponAim.pitch),-Math.cos(this.weaponAim.yaw)*Math.cos(this.weaponAim.pitch)).normalize();
          else if(p.grounded)launchDir.set(Math.sin(this.input.aimYaw)*Math.cos(this.input.aimPitch),Math.sin(this.input.aimPitch),-Math.cos(this.input.aimYaw)*Math.cos(this.input.aimPitch)).normalize();
        }
        const homingRawR=(rw.homing>0)?this.lockTarget:null;
        const homingR=homingRawR?{dead:false,vel:homingRawR.vel||null,getWorldPos:()=>homingRawR.dead?null:(homingRawR.pos||homingRawR.mesh?.position||homingRawR.getWorldPos?.())}:null;
        const cntR=Math.min(6,rw.count||1);
        for(let i=0;i<cntR;i++){
          // Физический старт: ракеты с подкрыльевых пилонов уходят строго ПО КУРСУ ПТИЦЫ и лишь через armDelay доворачивают в цель!
          // Ракеты на верхней поворотной турели уходят по оси турели. Никогда не вылетают сквозь спину назад!
          const dir=launchDir.clone();
          dir.x+=(Math.random()-0.5)*2*rw.spread;dir.y+=(Math.random()-0.5)*2*rw.spread;dir.normalize();
          const side=i%2===0?-1:1;
          const offY=rOnTur?p.spec.len*0.28:-p.spec.len*0.21;
          const off=new THREE.Vector3(side*p.spec.len*(rOnTur?0.32:0.43),offY,-p.spec.len*0.66).applyQuaternion(p.bird.root.quaternion);
          this.projectiles.spawn({pos:p.pos.clone().add(off),dir,speed:rw.speed,dmg:rw.dmg,kind:rw.kind,ownerFaction:this.save.faction,ownerId:'player',homing:homingR,homingStr:rw.homing,maxTurn:rw.maxTurn||1.7,armDelay:rOnTur?0.05:0.14,ir:!!rw.ir,aoe:rw.aoe,grav:0,role:rw.role,life:(rw.kind==='atgm')?8.5:(rw.kind==='missile'||rw.kind==='arh')?6.5:4.2});
        }
        this.stats.shots+=cntR;
        if(this.audio.enabled)this.audio.playSfx('rocket',p.pos,{vol:0.6});
        this.rig.addKick(rw.recoil*0.7);
      }
      if(!wantFire)this._gunLatch=false;
      return;
    }
    if(rocketInFlight){if(!wantFire)this._gunLatch=false;return;}
    if(!wantFire){this._gunLatch=false;return;}
    if(this.input.altFree||p.fireCd>0)return;
    p.fireCd=1/Math.max(0.25,w.rof);
    const muzzle=p.pos.clone();
    _v.set(0,p.spec.len*0.18,-p.spec.len*0.68).applyQuaternion(p.bird.root.quaternion);
    muzzle.add(_v);
    const fwd=_v2.set(0,0,-1).applyQuaternion(p.bird.root.quaternion).clone();
    const freeCursorAim=this.weaponMode||p.grounded;
    const baseDir=this.weaponMode
      ?new THREE.Vector3(Math.sin(this.weaponAim.yaw)*Math.cos(this.weaponAim.pitch),Math.sin(this.weaponAim.pitch),-Math.cos(this.weaponAim.yaw)*Math.cos(this.weaponAim.pitch))
      :p.grounded
        ?new THREE.Vector3(Math.sin(this.input.aimYaw)*Math.cos(this.input.aimPitch),Math.sin(this.input.aimPitch),-Math.cos(this.input.aimYaw)*Math.cos(this.input.aimPitch))
        :fwd.clone();
    const homing=null;
    const cnt=w.count||1;
    for(let i=0;i<cnt;i++){
      const dir=baseDir.clone();
      dir.x+=(Math.random()-0.5)*2*w.spread;dir.y+=(Math.random()-0.5)*2*w.spread;
      if(cnt>1&&w.kind==='flak')dir.z+=(Math.random()-0.5)*w.spread;
      dir.normalize();
      if(w.kind==='bomb'||w.kind==='cluster'){dir.y-=0.25;dir.normalize();}
      const spOff=cnt>1?muzzle.clone().add(new THREE.Vector3((i-(cnt-1)/2)*0.45,0,0)):muzzle;
      this.projectiles.spawn({pos:spOff,dir,speed:w.speed,dmg:w.dmg,kind:w.kind,ownerFaction:this.save.faction,ownerId:'player',homing,homingStr:w.homing,maxTurn:w.maxTurn||1.7,ir:!!w.ir,aoe:w.aoe,grav:(w.kind==='bomb'||w.kind==='cluster')?10:0,life:w.kind==='shotgun'?0.9:(w.kind==='bomb'||w.kind==='atgm')?8.5:(w.kind==='missile'||w.kind==='arh')?6.5:4.2});
    }
    this.stats.shots+=cnt;
    if(this.audio.enabled)this.audio.playSfx(w.kind==='rocket'||w.kind==='missile'||w.kind==='arh'||w.kind==='atgm'||w.kind==='swarm'?'rocket':'shot',muzzle,{vol:0.55});
    if(freeCursorAim){
      if(this.weaponMode)this.weaponAim.pitch=clamp(this.weaponAim.pitch+w.recoil*0.002,-1.396,1.396);
      if(!p.grounded)p.speed=Math.max(p.speed-w.recoil*0.25,0);
      this.rig.addKick(w.recoil*0.5);
    }else{
      p.speed=Math.max(p.speed-w.recoil*0.55,0);
      p.vel.addScaledVector(fwd,-w.recoil*0.5);
      this.rig.addKick(w.recoil);
      this.input.aimPitch=clamp(this.input.aimPitch+w.recoil*0.0012,-1.396,1.396);
    }
    this.fxParticles.burst(muzzle,0xffd98a,2,5,0.12,0,0);
  }
  meleeTalon(){
    const p=this.player;if(this.talonCd>0)return;this.talonCd=0.75;
    const fwd=_v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion);
    p.speed+=7;p.vel.addScaledVector(fwd,9); // рывок с инерцией, без телепорта
    this.shockwaves.spawn(p.pos.clone().addScaledVector(fwd,p.spec.len),10,0xffe9a8);
    this.fxParticles.burst(p.pos.clone().addScaledVector(fwd,p.spec.len*1.4),0xffd98a,8,8,0.4,-1,2);
    let hit=false;
    for(const b of this.aiBirds){
      if(b.dead||b.role!=='enemy')continue;
      const d=b.pos.distanceTo(p.pos);
      if(d<26&&fwd.dot(_v2.copy(b.pos).sub(p.pos).normalize())>0.55){
        b.stun=Math.max(b.stun,1.3);
        const dmg=p.weapon.dmg*1.5+10;
        this.damageBirdAI(b,dmg,false);hit=true;
        b.vel.addScaledVector(_v2,14);
      }
    }
    for(const v of this.vehicles){
      if(v.dead)continue;
      if(v.mesh.position.distanceTo(p.pos)<30){this.damageVehicle(v,p.weapon.dmg);hit=true;}
    }
    if(hit)this.stats.hits++;
  }
  _abilityTargetPoint(range=340){
    const p=this.player;if(!p||!this.world)return new THREE.Vector3();
    const dir=_v.set(Math.sin(this.input.aimYaw)*Math.cos(this.input.aimPitch),Math.sin(this.input.aimPitch),-Math.cos(this.input.aimYaw)*Math.cos(this.input.aimPitch)).normalize();
    if(dir.y<-0.04){
      const t=clamp((this.world.ground(p.pos.x+dir.x*range*0.6,p.pos.z+dir.z*range*0.6)-p.pos.y)/dir.y,15,range);
      const pt=p.pos.clone().addScaledVector(dir,t);
      pt.y=this.world.ground(pt.x,pt.z)+0.3;
      return pt;
    }
    const pt=p.pos.clone().addScaledVector(dir,range*0.55);
    pt.y=Math.max(this.world.ground(pt.x,pt.z)+0.3,pt.y);
    return pt;
  }
  enterAbilityAim(slot){
    const p=this.player;if(!p)return;
    if(slot==='spec'&&this.specCd>0){this.hud.killfeed('Спец','перезарядка '+this.specCd.toFixed(1)+' с','#9fb4c8');return;}
    if(slot==='ult'&&p.stamina.adren<100){this.hud.banner('АДРЕНАЛИН '+Math.round(p.stamina.adren)+'%','Ульт — за 100%',1500);return;}
    if(this.abilityAim?.slot===slot){
      const tgt=this.abilityAim.tgtPos?.clone();
      this.cancelAbilityAim();
      this.executeAbility(slot,tgt);
      return;
    }
    const info=slot==='ult'?p.spec.ultAim:p.spec.specAim;
    const tgtPos=this._abilityTargetPoint(info?.range||340);
    this.abilityAim={slot,info,tgtPos};
    this.hud.setAbilityHud(info);
    if(this.abilityRing){
      this.abilityRing.visible=true;
      const r=info?.radius||18;
      this.abilityRing.scale.set(r,1,r);
      const col=new THREE.Color(info?.color||'#ffd24d');
      this.abilityRing.userData.out.material.color.copy(col);
      this.abilityRing.userData.col.material.color.copy(col);
    }
  }
  cancelAbilityAim(){
    if(!this.abilityAim)return false;
    this.abilityAim=null;
    if(this.abilityRing)this.abilityRing.visible=false;
    this.hud.setAbilityHud(null);
    return true;
  }
  specialAbility(){this.enterAbilityAim('spec');}
  ultAbility(){this.enterAbilityAim('ult');}
  executeAbility(slot,tgtPos=null){
    if(slot==='ult')return this._runUlt(tgtPos);
    if(this.specCd>0)return;
    const p=this.player,spec=p.spec;
    this.specCd=spec.cls==='ew'||spec.cls==='scout'?7:9;
    const fwd=_v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion).clone();
    if(tgtPos){const d=_v2.copy(tgtPos).sub(p.pos);if(d.lengthSq()>9)fwd.copy(d.normalize());}
    this.hud.banner(spec.specName.toUpperCase(),'СПЕЦ · '+spec.name,1600);
    this.fxParticles.burst(p.pos,0x7ad0ff,18,12,0.6,-1,3);
    switch(spec.cls){
      case 'assault':{
        p.speed+=26;p.vel.addScaledVector(fwd,30);this.rushT=0.55;
        this.shockwaves.spawn(p.pos.clone().addScaledVector(fwd,spec.len*1.6),20,0xff9a55);
        this.rig.addShake(0.7);
        break;}
      case 'interceptor':{this.input.rotateAim(0,-0.78);p.speed+=30;break;}
      case 'bomber':{
        for(let i=-1;i<=1;i++){
          const dir=fwd.clone();dir.y-=0.35;dir.x+=i*0.12;dir.normalize();
          this.projectiles.spawn({pos:p.pos.clone().add(_v2.set(i*spec.len*0.3,-spec.len*0.3,0).applyQuaternion(p.bird.root.quaternion)),dir,speed:110,dmg:44,kind:'bomb',ownerFaction:this.save.faction,ownerId:'player',aoe:15,grav:11,life:9});
        }break;}
      case 'sniper':{
        const target=this.lockTarget||this.nearestEnemy(520);
        if(target)this.fireHomingAt(target,'slug',58,470,0);
        break;}
      case 'ew':{
        for(let i=0;i<5;i++){
          const t=this.aiBirds.find(x=>x.role==='enemy'&&!x.dead);
          const tgt=t||this.nearestEnemy(600);
          if(tgt)this.fireHomingAt(tgt,'emp',12,240,0.8,8);
        }
        for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy'&&b.pos.distanceTo(p.pos)<220)b.stun=1.6;
        break;}
      case 'scout':{this.strobeFlash();break;}
      case 'dive':{
        const target=this.lockTarget||this.nearestEnemy(500);
        if(target)this.fireHomingAt(target,'slug',52,430,0.2);
        p.speed+=18;break;}
      case 'glider':{this.thermalBoostT=5;p.vel.y+=16;p.speed+=12;break;}
      case 'night':{this.stealthT=5;break;}
      case 'ground':{
        if(p.grounded){p.speed=26;p.throttle=1;}
        else for(let i=0;i<6;i++){const dir=fwd.clone();dir.x+=(Math.random()-0.5)*0.08;dir.y+=(Math.random()-0.5)*0.08;this.projectiles.spawn({pos:p.pos.clone(),dir,speed:300,dmg:8,kind:'rapid',ownerFaction:this.save.faction,ownerId:'player'});}
        break;}
    }
  }
  strobeFlash(){
    const p=this.player;
    this.fxParticles.burst(p.pos,0xffffff,30,20,0.5,0,4);
    this.engine.flashPoint(p.pos,0xffffff,300,0.35,300);
    for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy'&&b.pos.distanceTo(p.pos)<240)b.stun=Math.max(b.stun,1.6);
    const t=this.nearestEnemy(450);
    if(t){const rk=this.player.rocket;const role=rk?.role||'multi';const tIsBird=!!(t.ent?.pos&&t.ent?.spec)||!!t.ent?.nodes;if(this.player.fireMode==='rocket'&&((role==='air'&&tIsBird)||(role==='ground'&&!tIsBird)||role==='multi'))this.lockTarget=t.ent||t;}
  }
  _runUlt(tgtPos=null){
    const p=this.player;
    if(!p.stamina.spendUlt()){
      this.hud.banner('АДРЕНАЛИН '+Math.round(p.stamina.adren)+'%','Ульт — за 100%',1500);
      return;
    }
    const spec=p.spec,tok=this._sessionToken;
    this.hud.banner('УЛЬТ · '+spec.ultName.toUpperCase(),'«'+spec.name+'»',2200);
    this.shockwaves.spawn(p.pos.clone(),30,0xffd24d);
    switch(spec.cls){
      case 'assault':this.callArtillery(tgtPos);p.stamina.adren=0;break;
      case 'interceptor':this.bulletTime=4;this.timescale=0.35;break;
      case 'bomber':{
        const base=(tgtPos||p.pos).clone();
        for(let i=0;i<8;i++)this.schedule(i*0.16,()=>{
          if(tok!==this._sessionToken||!this.world)return;
          const fwd=_v.set(0,0,-1).applyQuaternion(this.player.bird.root.quaternion);
          const pos=base.clone().addScaledVector(fwd,(i-3)*16);
          pos.y=this.world.ground(pos.x,pos.z)+3;
          this.explodeAt(pos,20,125,this.save.faction,'player');
        });break;}
      case 'sniper':{
        let marked=0;
        for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy'&&b.pos.distanceTo(p.pos)<450){this.damageBirdAI(b,48,false);marked++;}
        for(const v of this.vehicles)if(!v.dead&&v.role!=='ally'&&v.mesh.position.distanceTo(p.pos)<450){this.damageVehicle(v,65);marked++;}
        if(this.boss){this.bossDamageAt(this.boss.pos.clone(),600,150);}
        this.hud.killfeed('FLIR-метки',marked+' целей');
        break;}
      case 'ew':{
        for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy'&&b.pos.distanceTo(p.pos)<320){b.stun=3;this.damageBirdAI(b,25,false);}
        for(const v of this.vehicles)if(!v.dead&&v.role!=='ally'&&v.mesh.position.distanceTo(p.pos)<320){v.fireCd=5;this.damageVehicle(v,35);}
        this.fxParticles.burst(p.pos,0x66d9ff,50,30,0.8,-1,5);
        break;}
      case 'scout':{
        this.callArtillery(tgtPos);break;}
      case 'dive':{
        const t=this.lockTarget||this.nearestEnemy(700);
        if(t)this.fireHomingAt(t,'slug',320,500,0.15,10);
        break;}
      case 'glider':{this.callArtillery(tgtPos);break;}
      case 'night':{
        for(let i=0;i<7;i++){const t=this.nearestEnemy(600);if(t)this.fireHomingAt(t,'slug',60,460,0.1);}
        this.stealthT=6;break;}
      case 'ground':{
        const gp=tgtPos||p.pos;
        this.shockwaves.spawn(gp.clone(),42,0xffd24d);
        for(const v of this.vehicles)if(!v.dead&&v.role!=='ally'&&v.mesh.position.distanceTo(gp)<65)this.damageVehicle(v,160);
        for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy'&&b.pos.distanceTo(gp)<65)this.damageBirdAI(b,120,false);
        break;}
    }
  }
  nearestEnemy(maxDist=1600){
    let best=null,bd=maxDist;
    const wrap=e=>({ent:e,pos:e.pos||e.mesh?.position,dead:e.dead});
    for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy'){const d=b.pos.distanceTo(this.player.pos);if(d<bd){bd=d;best=wrap(b);}}
    for(const v of this.vehicles)if(!v.dead&&v.role!=='ally'){const d=v.mesh.position.distanceTo(this.player.pos);if(d<bd){bd=d;best=wrap(v);}}
    if(this.boss&&!this.boss.dead){const d=this.boss.pos.distanceTo(this.player.pos);if(d<bd){bd=d;best=wrap(this.boss);}}
    return best;
  }
  fireHomingAt(target,kind,dmg,speed,homingStr,aoe=0){
    const from=this.player.pos.clone();
    const dir=_v.set(0,0,-1).applyQuaternion(this.player.bird.root.quaternion).clone();
    const tp=target.pos?target.pos.clone():(target.mesh?target.mesh.position.clone():target.getWorldPos());
    dir.copy(tp).sub(from).normalize();
    // адаптер под ProjectilePool: homing-цель с getWorldPos()/vel
    const adapter={dead:false,pos:tp.clone(),vel:(target.vel?target.vel.clone():new THREE.Vector3()),getWorldPos:()=>tp};
    this.projectiles.spawn({pos:from,dir,speed,dmg,kind,ownerFaction:this.save.faction,ownerId:'player',homing:adapter,homingStr,aoe,life:6});
    this.stats.shots++;
  }
  acquireLock(allowWide=false){
    const p=this.player;
    if(p.fireMode==='gun'){this.hud.killfeed('LOCK','только для ракет — переключите комбинацию [X]','#ffb35c');this.lockTarget=null;return;}
    const w=p.rocket&&this.scopeSrc==='rocket'?p.rocket:(p.weapon||{});
    const role=w.role||(w.kind==='atgm'||w.kind==='rocket'?'ground':w.kind==='missile'||w.kind==='arh'||w.kind==='swarm'?'air':'multi');
    const isArh=w.kind==='arh',isIr=w.kind==='missile'||w.kind==='swarm'||!!w.ir,isAtgm=w.kind==='atgm';
    const maxDistBase=isArh?2800:isAtgm?2400:isIr?2000:1900;
    const minDot=allowWide?0.15:(isArh?0.80:isIr?0.85:0.88);
    // Направление перекрестия: прицел X / земля / сферический курсор в воздухе
    const aim=_v;
    if(this.weaponMode){
      aim.set(Math.sin(this.weaponAim.yaw)*Math.cos(this.weaponAim.pitch),Math.sin(this.weaponAim.pitch),-Math.cos(this.weaponAim.yaw)*Math.cos(this.weaponAim.pitch)).normalize();
    }else if(p.grounded){
      aim.copy(this.input.rawAimDir).normalize();
    }else{
      aim.copy(this.input.aimDir).normalize();
    }
    let best=null,bestScore=-Infinity,bestDist=0,tooFar=0;
    const consider=(pos,ent,isBird,vel)=>{
      _v2.copy(pos).sub(p.pos);
      const d=_v2.length();if(d<6)return;
      const toEnt=_v2.clone().divideScalar(d);
      const dot=toEnt.dot(aim);
      if(dot<minDot)return;
      // Разделение В-В / В-З: воздушная ракета не хватает наземную технику, наземная — не хватает воздушные цели
      if(role==='air'&&!isBird)return;
      if(role==='ground'&&isBird)return;
      // Реалистичный учёт ракурса для ИК-ГСН: холодная малая цель в лоб берётся ближе, горячая/в хвост — дальше
      let maxR=maxDistBase;
      if(isIr&&isBird&&ent.mesh){
        _v3.set(0,0,-1).applyQuaternion(ent.mesh.quaternion);
        const tailAspect=toEnt.dot(_v3); // >0: смотрим в хвост цели!
        if(tailAspect<0.15)maxR=1350;
      }
      if(d>maxR){if(!tooFar||d<tooFar)tooFar=d;return;}
      const score=dot-(d/maxR)*0.07;
      if(score>bestScore){bestScore=score;best=ent;bestDist=d;}
    };
    for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy')consider(b.pos,b,!b.groundMode,b.vel);
    for(const v of this.vehicles)if(!v.dead&&v.role!=='ally')consider(v.mesh.position,v,(v.type==='heli'||v.type==='jet'),null);
    if(this.boss&&!this.boss.dead)consider(this.boss.pos,this.boss,true,null);

    this.lockTarget=best;
    if(best){
      this.missionActions?.add('lock_target');
      const lbl=best.name||(best.kind?'БОСС':(VEHICLE_LABELS[best.type]||best.type?.toUpperCase()))||'Цель';
      const tag=isArh?'ARH':isIr?'IR':isAtgm?'ATGM':'OPT';
      this.hud.killfeed('LOCK · '+tag,`${lbl} (${Math.round(bestDist)} м)`,'#ff9a9a');
    }else if(tooFar){
      this.hud.killfeed('SEEKER','вне дальности ('+Math.round(tooFar)+' > '+maxDistBase+' м)','#ffb35c');
    }else if(!allowWide){
      this.hud.killfeed('LOCK','нет подходящей цели ('+(role==='air'?'A/A':role==='ground'?'A/G':'ВСЕ')+') у перекрестия','#9fb4c8');
    }
  }
  // [ОТКЛЮЧЕНО по запросу] Циклическая смена цели (бывший Shift+R / R-лок). Код сохранён — вернуть: раскомментировать метод и обработчик в updateCombat.
  /*
  cycleLock(){
    const p=this.player;if(!p)return;
    const list=[];
    for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy')list.push(b);
    for(const v of this.vehicles)if(!v.dead)list.push(v);
    if(this.boss&&!this.boss.dead)list.push(this.boss);
    if(!list.length){this.lockTarget=null;return;}
    list.sort((a,b)=>{
      const pa=a.pos||a.mesh.position,pb=b.pos||b.mesh.position;
      return pa.distanceToSquared(p.pos)-pb.distanceToSquared(p.pos);
    });
    const idx=list.indexOf(this.lockTarget);
    this.lockTarget=list[(idx+1)%list.length];
    const lbl=this.lockTarget.name||(this.lockTarget.kind?'БОСС':'Цель');
    this.hud.killfeed('Цель',lbl+' · перекл.','#ff9a9a');
  }
  */
  radarScan(){
    const p=this.player;if(!p)return;
    const now=this.time||0;
    const cdLeft=Math.max(0,(this.radarCdUntil||0)-now);
    if(cdLeft>0){this.hud.killfeed('Радар','перезарядка '+Math.ceil(cdLeft)+' с','#ffb35c');return;}
    this.missionActions?.add('radar_scan');
    this.radarCdUntil=now+30;this._radarPingT=now;
    if(!this._revealed)this._revealed=new Map();
    const R=2600,list=[];
    const camDir=_v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion);
    const camYaw=Math.atan2(camDir.x,-camDir.z);
    const push=(pos,name,ent)=>{const d=pos.distanceTo(p.pos);if(d<R){const ang=wrapAngle(Math.atan2(pos.x-p.pos.x,-(pos.z-p.pos.z))-camYaw);list.push({name,dist:d,angle:ang});if(ent)this._revealed.set(ent,now+25);}};
    for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy')push(b.pos,b.name||'Птица врага',b);
    for(const v of this.vehicles)if(!v.dead&&v.role!=='ally')push(v.mesh.position,v.name||VEHICLE_LABELS[v.type]||'Техника',v);
    if(this.boss&&!this.boss.dead)push(this.boss.pos,'БОСС',this.boss);
    list.sort((a,b)=>a.dist-b.dist);
    const shown=list.slice(0,8);
    this.radarList=shown;this.radarUntil=now+8;
    this.hud.showRadar(shown,30);
    this.hud.killfeed('Радар',shown.length?`ближайшие цели: ${shown.length} · КД 30 с`:'целей в радиусе 2600 м нет · КД 30 с','#7ad0ff');
  }
  // ---------- главный цикл ----------
  update(dtRaw){
    if(dtRaw>0.001)this.fpsEstimate=damp(this.fpsEstimate||60,clamp(1/dtRaw,1,240),6,dtRaw);
    const rawDt=clamp(dtRaw,0,0.05);
    let dt=rawDt*this.timescale;
    if(this.bulletTime>0){this.bulletTime-=rawDt;if(this.bulletTime<=0)this.timescale=1;}
    this.time+=dt;
    this.engine.updatePoints(dt);
    if(this.mode==='hangar'){this.updateHangar(rawDt);this.pipeline.render(this.scene,this.camera);return;}
    if(this.mode==='paused'||this.mode==='result'||this.mode==='boot'){this.pipeline.render(this.scene,this.camera);return;}
    if(this.mode!=='combat'){this.pipeline.render(this.scene,this.camera);return;}
    // --- боевое обновление
    this.updateCombat(dt,rawDt);
    this.pipeline.render(this.scene,this.camera);
  }
  updateHangar(dt){
    if(this.hangar){
      if(this.input.consumeEdge('ArrowLeft'))this.hangar.stepBird(-1);
      if(this.input.consumeEdge('ArrowRight'))this.hangar.stepBird(1);
    }
    this.hangarIdle+=dt;
    const p=this.player;if(!p)return;
    p.animator.setPose(POSES.GROUNDED);
    p.animator.update(dt,p.flapPhase,0,0);
    // Анимация смены оружия в ангаре (1.6 с, 4 фазы):
    //  1) старый узел уходит ВНИЗ и назад, разворачиваясь (0–30%)
    //  2) новый узел появляется СВЕРХУ-СПЕРЕДИ высоко, наклонён носом вниз (30–65%)
    //  3) новый узел плавно опускается на спину, выравнивается, лёгкий overshoot (65–92%)
    //  4) фиксация: короткий «щелчок» масштаба + пыль/искры (92–100%)
    // Всё строго по центру (x=0): симметрично, без боковых уводов.
    const mount=p.bird.parts.mount;
    if(mount){
      for(const ch of mount.children){
        if(ch.userData.swapT===undefined)continue;
        const prevT=ch.userData.swapT;
        ch.userData.swapT=Math.min(1,(prevT||0)+dt/1.25);
        const t=ch.userData.swapT;
        const easeOut=u=>1-Math.pow(1-u,3);
        const easeBack=u=>{const c1=1.45,c3=c1+1;return 1+c3*Math.pow(u-1,3)+c1*Math.pow(u-1,2);};
        const L=p.spec.len;
        const dist=Math.max(0.45,L*1.1);
        const parts=ch.userData.animParts;
        const mask=ch.userData.animMask||'all';
        if(parts){
          const drive=(list,tStart,tEnd,offX,offY,offZ,rotX,rotY,rotZ,useBack)=>{
            for(const obj of list){
              if(mask!=='all'&&obj.userData._slot&&obj.userData._slot!==mask)continue;
              const st=obj.userData._stagger||0;
              const u=clamp((t-(tStart+st*0.14))/Math.max(0.08,tEnd-tStart),0,1);
              const e=useBack?easeBack(u):easeOut(u);
              const k=1-e;
              const rp=obj.userData._restPos,rr=obj.userData._restRot,rs=obj.userData._restScale;
              if(!rp||!rr||!rs)continue;
              obj.position.set(rp.x+offX*k,rp.y+offY*k,rp.z+offZ*k);
              obj.rotation.set(rr.x+rotX*k,rr.y+rotY*k,rr.z+rotZ*k);
              obj.scale.set(rs.x*(0.72+0.28*e),rs.y*(0.72+0.28*e),rs.z*(0.72+0.28*e));
            }
          };
          drive(parts.cradle,0.00,0.42,0,dist*0.36,0,0,0,0,false);
          drive(parts.left,0.12,0.68,-dist*0.88,dist*0.14,-dist*0.14,0.10,0.32,-0.22,true);
          drive(parts.right,0.12,0.68,dist*0.88,dist*0.14,-dist*0.14,0.10,-0.32,0.22,true);
          drive(parts.belly,0.20,0.74,0,-dist*0.56,dist*0.16,-0.12,0,0,true);
          drive(parts.top,0.34,0.90,0,dist*0.62,-dist*0.14,-0.18,0,0,true);
          if(prevT<0.88&&t>=0.88){
            this.fxParticles.burst(p.pos.clone().add(_v.set(0,L*0.42,0)),0x7ad0ff,14,6,0.45,-1,2);
          }
          if(t>=1){
            for(const grp of Object.values(parts)){
              for(const obj of grp){
                if(obj.userData._restPos)obj.position.copy(obj.userData._restPos);
                if(obj.userData._restRot)obj.rotation.copy(obj.userData._restRot);
                if(obj.userData._restScale)obj.scale.copy(obj.userData._restScale);
              }
            }
            ch.userData.swapT=undefined;
          }
        }else{
          ch.position.set(0,L*0.6*(1-easeOut(t)),0);
          if(t>=1){ch.position.set(0,0,0);ch.userData.swapT=undefined;}
        }
      }
    }
    if(this.neon1)this.neon1.rotation.z+=dt*0.35;
    if(this.neon2)this.neon2.rotation.z-=dt*0.25;
    this.fxParticles.update(dt);
    const idle=this.hangarIdle>5;
    const sc=p.bird.root.scale.y||1;
    const legH=p.spec.anat?.leg||0;
    const neckH=p.spec.anat?.neck||0.2;
    const tallK=(p.spec.id==='lebed'?1.4:p.spec.id==='zhuravl'?1.2:0.5);
    const target=_v.set(p.pos.x,p.pos.y+(legH*0.65+p.spec.len*0.36+neckH*p.spec.len*tallK*0.42)*sc,p.pos.z);
    // Камера и фон стоят неподвижно — крутится сама птица (drag по горизонтали / автовращение в простое).
    this._hangarBirdYaw=(this._hangarBirdYaw??0)+(this.input.aimYaw-(this._lastAimYaw??this.input.aimYaw));
    this._lastAimYaw=this.input.aimYaw;
    if(idle)this._hangarBirdYaw+=dt*0.25;
    p.bird.root.rotation.set(0,Math.PI+this._hangarBirdYaw,0);
    this.rig.freeYaw=0;
    this._updateBanner(dt,this.time);
    this.rig.freePitch=clamp(0.24+this.input.aimPitch*0.35,-0.08,0.95);
    const apparentSize=Math.max(p.spec.span,legH*0.95+p.spec.len*(1+neckH*tallK*0.72))*sc;
    const aspect=this.camera.aspect||(window.innerWidth/Math.max(1,window.innerHeight));
    const aspectMul=clamp(1.04/Math.max(aspect,0.45),1.0,1.72);
    const dist=clamp((apparentSize*1.16+1.85)*aspectMul,3.6,8.6);
    this.rig.dist=dist;
    _v2.set(Math.sin(this.rig.freeYaw)*Math.cos(this.rig.freePitch),Math.sin(this.rig.freePitch),Math.cos(this.rig.freeYaw)*Math.cos(this.rig.freePitch)).normalize();
    this.camera.up.set(0,1,0);
    this.camera.position.copy(target).addScaledVector(_v2,dist);
    this.camera.lookAt(target);
    this.camera.fov=damp(this.camera.fov,clamp(this.input.fov*0.58,28,62),6,dt);this.camera.updateProjectionMatrix();
    this.engine.updateSun(_v.set(0,4,0));
    if(this.audio.enabled)this.audio.setListener(p.pos,_v2.set(0,0,-1));
    this.hangarIdle=this.input.mouseDown.l||this.input.hangarDrag||this.input.keys.size?0:this.hangarIdle;
  }
  updateCombat(dt,rawDt){
    const p=this.player,inp=this.input;
    this.flareCd=Math.max(0,this.flareCd-dt);
    // Входящий тактический звонок: выбор варианта клавишами 1 / 2
    if(this.activeCall){
      if(this.pressed('Digit1')){this.chooseCallOption('A');return;}
      if(this.pressed('Digit2')){this.chooseCallOption('B');return;}
    }
    // --- клавиши-действия (edge)
    if(this.pressed('Escape')&&this.abilityAim){this.cancelAbilityAim();return;}
    if(this.pressed(KEYMAP.pause)||this.pressed('KeyP')){this.pauseGame();return;}
    if(this.pressed(KEYMAP.map))document.getElementById('tacmap').classList.toggle('on');
    const altNow=inp.down('AltLeft')||inp.down('AltRight')||inp.altFree||!!this.activeCall;
    inp.altFree=altNow;
    document.body.classList.toggle('alt-cursor',altNow);
    if(altNow&&document.pointerLockElement){try{document.exitPointerLock();}catch(_){}}
    if(this.pressed(KEYMAP.weaponMode)){this.toggleWeaponMode();}
    if(this.pressed(KEYMAP.bombSight)){this.toggleBombSight();}
    if(this.pressed(KEYMAP.flare))this.deployFlares();
    if(this.pressed(KEYMAP.radar))this.radarScan();
    if(this.pressed('KeyZ'))this.cycleCombo(-1);
    if(this.pressed('KeyX'))this.cycleCombo(1);
    if(this.pressed(KEYMAP.weapon))this.toggleScopeZoom();
    if(this.pressed(KEYMAP.sensor))this.cycleSensor();

    // --- WT-курс + свободный осмотр C / one-tap ОСМ + бомбовый режим + сферическое наведение
    const freeLookHeld=inp.down(KEYMAP.look)||this._touchLookToggle;
    inp.freeLook=!!freeLookHeld;
    document.getElementById('tbtn-look')?.classList.toggle('active',!!this._touchLookToggle);
    inp.combatFov=this.camera.fov;
    if(p.alive){
      this.updatePlayerFlight(dt);
    }else if(this.respawnTimer>0){
      this.respawnTimer-=rawDt;
      if(this.respawnTimer<=0){this.respawnTimer=-1;this.respawnPlayer();}
    }

    // Обновляем 3D-маркер прицеливания Q/E и бомбовый маркер B
    if(this.bombSight)this.updateBombPrediction();
    if(this.abilityAim&&this.abilityRing&&p.alive){
      const pt=this._abilityTargetPoint(this.abilityAim.info?.range||340);
      this.abilityAim.tgtPos=pt;
      this.abilityRing.visible=true;
      this.abilityRing.position.copy(pt);
    }

    // ПКМ: если активно прицеливание Q/E — ОТМЕНА; иначе лок/сброс цели ракеты!
    const rEdge=inp.edgeMouse.r||(inp.mouseDown.r&&!this._rMouseHeld);
    inp.edgeMouse.r=false;
    this._rMouseHeld=inp.mouseDown.r;
    this._rmbUnlocked=false;
    if(rEdge&&!altNow){
      if(this.abilityAim){
        this.cancelAbilityAim();
        this.hud.killfeed('Способность','прицеливание отменено · ПКМ','#9fb4c8');
      }else if(this.lockTarget){
        this.lockTarget=null;this._rmbUnlocked=true;
        this.hud.killfeed('Захват','цель сброшена · ПКМ','#9fb4c8');
      }else{
        this.acquireLock(false);
      }
    }
    this.slewWeapon(dt);
    if(this._weaponSwapT!==undefined&&this._weaponSwapT<1){
      this._weaponSwapT=Math.min(1,this._weaponSwapT+dt/0.45);
      const e=1-Math.pow(1-this._weaponSwapT,3);
      const tur=this.player.bird.parts.mount?.getObjectByName('turret');
      if(tur){tur.position.y=this.player.spec.len*0.21*(this.player.spec.anat.bulk||1)*(this.player.spec.anat.plump?1.12:1)*0.14-0.32*(1-e);tur.rotation.y=(1-e)*-0.9;}
      if(this._weaponSwapT>=1){const tt=this.player.bird.parts.mount?.getObjectByName('turret');if(tt){tt.position.y=this.player.spec.len*0.21*(this.player.spec.anat.bulk||1)*(this.player.spec.anat.plump?1.12:1)*0.14;tt.rotation.y=0;}}
    }
    this.fireWeapon(dt);
    inp.edgeMouse.l=false;
    if(this.pressed(KEYMAP.spec)||inp.touchBtn.spec)this.specialAbility();
    if(this.pressed(KEYMAP.ult)||inp.touchBtn.ult)this.ultAbility();
    const mEdge=inp.edgeMouse.m;inp.edgeMouse.m=false;
    if((mEdge||inp.mouseDown.m||this.pressed(KEYMAP.talon)||inp.touchBtn.talon)&&!altNow)this.meleeTalon();
    this.specCd-=dt;this.talonCd-=dt;this.rushT-=dt;
    if(this.stealthT>0)this.stealthT-=dt;
    if(this.thermalBoostT>0)this.thermalBoostT-=dt;
    if(this.rushT>0&&!p.grounded){
      for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy'&&b.pos.distanceTo(p.pos)<30){this.damageBirdAI(b,42,false);b.stun=3.5;}
      for(const v of this.vehicles)if(!v.dead&&v.role!=='ally'&&v.mesh.position.distanceTo(p.pos)<34)this.damageVehicle(v,55);
      if(this.boss&&this.boss.pos.distanceTo(p.pos)<60)this.bossDamageAt(this.boss.pos.clone(),60,90);
      this.rushT=0;
      this.shockwaves.spawn(p.pos.clone(),24,0xff9a55);
    }
    // --- сущности мира (в т.ч. границу мира с подсветкой при приближении)
    if(this.world){this.world.update(dt,this.time,this._borderWarn||0,p.pos);this.engine.updateSun(p.pos);}
    const enemiesAlive=this.vehicles.filter(x=>!x.dead&&x.role!=='ally');
    const alliesList=this.vehicles.filter(x=>!x.dead&&x.role==='ally');
    for(const v of this.vehicles){
      if(v.dead)continue;
      v.update(dt,{
        focusPos:this.missionData.center,
        turretTarget:(p.alive&&!p.grounded)?p.pos:null,
        targetVel:p.vel,
        stealthAlerted:this.stealthAlerted,
        enemyVehicles:v.role==='ally'?enemiesAlive:alliesList,
        onAaWarn:(aaV)=>{
          this._aaWarnAt=this.time;
          this.playCommonRadio('aa_warn');
        },
        onFire:(info)=>this.vehicleFire(info),
        onSmoke:(pos)=>this.fxParticles.smoke(_v.copy(pos).add(_v2.set(0,3,0)),1,0x3a3a3a)
      });
    }
    for(const b of this.aiBirds){
      if(b.dead)continue;
      if(b.state==='KAMIKAZE'&&b.pos.distanceTo(p.pos)<14){
        b.dead=true;this.explodeAt(b.pos.clone(),24,130,'isis','vehicle');
        this.scene.remove(b.mesh);continue;
      }
      let _allyTgt=null;
      if(b.role==='ally'){
        let _bd=2600;
        for(const e of this.aiBirds)if(!e.dead&&e.role==='enemy'){const d=e.pos.distanceTo(b.pos);if(d<_bd){_bd=d;_allyTgt=e.pos;}}
        if(!_allyTgt)for(const v of this.vehicles)if(!v.dead&&v.role!=='ally'){const d=v.mesh.position.distanceTo(b.pos);if(d<_bd){_bd=d;_allyTgt=v.mesh.position;}}
      }
      b.update(dt,{playerPos:p.pos.clone(),stealthAlerted:this.stealthAlerted,groundFn:(x,z)=>this.world.ground(x,z),waterY:this.world.waterY,allyTarget:_allyTgt});
      if(b.state==='RESTING'&&Math.random()<dt*2)this.fxParticles.smoke(b.pos,1,0x999999);
    }
    if(this.boss&&!this.boss.dead){
      this.boss.update(dt,{playerPos:p.pos,groundFn:(x,z)=>this.world.ground(x,z)});
      this.hud.setBoss(BOSS_LABEL[this.boss.kind]+' · Ф'+this.boss.phase,this.boss.hp/this.boss.maxHp,true);
    }else if(this.boss&&this.boss.dead){this.hud.setBoss('',0,false);}
    // --- снаряды
    this.updateProjectiles(dt);
    // --- запланированные события с защитой токеном сессии!
    const tok=this._sessionToken;
    for(let i=this.scheduled.length-1;i>=0;i--){
      const ev=this.scheduled[i];
      if(ev.token!==tok){this.scheduled.splice(i,1);continue;}
      if(this.time>=ev.t){this.scheduled.splice(i,1);ev.fn();}
    }
    this.fxParticles.update(dt);this.shockwaves.update(dt);
    this.updateMission(dt);
    if(this.deathTimer>0){
      this.deathTimer-=rawDt;
      if(this.deathTimer<=0){this.failMission('Птица сбита.');return;}
    }
    if(this.radarList&&this.radarUntil&&this.time<this.radarUntil){const cd=Math.max(0,(this.radarCdUntil||0)-this.time);this.hud.showRadar(this.radarList,cd);}
    else if(this.radarList){this.radarList=null;this.hud.hideRadar();}
    this.updateHud(dt);
    if(document.getElementById('tacmap').classList.contains('on'))this.drawTacMap();
    this._updateAmbient(dt);
    this._drawMinimap();
    this.prevKeys=new Set(this.input.keys);
    for(const k of Object.keys(this.input.touchBtn))this.prevKeys.add('btn:'+k);
    if(this.audio.enabled)this.audio.setListener(p.pos,_v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion));
  }
  updatePlayerFlight(dt){
    const p=this.player,inp=this.input;
    const freeLook=inp.down(KEYMAP.look)||this._touchLookToggle;
    inp.freeLook=!!freeLook;
    inp.stepAim(dt,!this.weaponMode&&!p.grounded,p.grounded||this.weaponMode||this.bombSight);
    // лёгкие порывы ветра
    const baseW=MOODS[this.currentMap?.mood]?.wind||[6,-3];
    this.windVec.set(baseW[0]+Math.sin(this.time*0.23)*1.6,0,baseW[1]+Math.cos(this.time*0.19)*1.6);

    // посадка ассистом: нажать F или у самой земли (<14 м) и низкой скорости нажать Shift
    let landing=false;
    const groundBelow=this.world.ground(p.pos.x,p.pos.z);
    const waterBelow=this.world.waterY;
    const effFloor=(waterBelow!==null&&groundBelow<waterBelow)?waterBelow:groundBelow;
    const altAbove=p.pos.y-effFloor;
    const stall=stallSpeed(p.spec)/3.6;
    const inWater=this.world.isInWater(p.pos.x,p.pos.y,p.pos.z);
    const wantSoftLand=!p.grounded&&(this.pressed(KEYMAP.land)||inp.touchBtn.land||(altAbove<14&&altAbove>0.25&&p.speed<stall*1.25&&this.pressed(KEYMAP.boost)));
    if(wantSoftLand&&!p.grounded&&!inWater&&altAbove<35&&p.speed<p.spec.max/3.6*0.96){
      if(this.weaponMode)this.toggleWeaponMode();
      this.takeoffClimbT=0;
      this.landingAssist={t:0,x:p.pos.x,z:p.pos.z,gy:groundBelow};
    }
    if(this.landingAssist){
      landing=true;const la=this.landingAssist;la.t+=dt;
      const f=clamp(la.t/0.6,0,1);
      p.pos.x=damp(p.pos.x,la.x,4,dt);p.pos.z=damp(p.pos.z,la.z,4,dt);
      p.pos.y=damp(p.pos.y,la.gy+(1-f)*altAbove*0.4,5,dt);
      p.speed=damp(p.speed,stall*0.95,3,dt);
      this.input.setAim(this.input.aimYaw,damp(this.input.aimPitch,0.18,6,dt));
      if(la.t>=0.6){p.grounded=true;p.pos.y=la.gy;p.speed=Math.min(p.speed,4);this.landingAssist=null;this.hud.killfeed('Посадка','касание · стамина восстанавливается','#7dffb0');}
    }
    // ввод тяги и крыльев
    const thrW=inp.down(KEYMAP.throttle)||inp.joy.y<-0.3;
    const thrS=inp.down(KEYMAP.brake)||inp.joy.y>0.3||inp.touchBtn.brake;
    if(this.takeoffClimbT>0){
      this.takeoffClimbT-=dt;
      if(altAbove>=30||thrS)this.takeoffClimbT=0;
    }
    let boost=(inp.down(KEYMAP.boost)||inp.touchBtn.boost)&&p.stamina.canBoost()&&!p.grounded&&!this.landingAssist;
    if(lessThanLed(inp))boost=false;
    thermalCompute(this.world,p);
    const thermal=thermalAt(this.world,p.pos)+(this.thermalBoostT>0?14:0);

    // Взлёт по Space с земли или с воды
    const jumpPressed=this.pressed(KEYMAP.jump);
    if((p.grounded||inWater)&&!landing&&jumpPressed){
      p.grounded=false;p.flapBoost=0.55;p.throttle=0.65;this.waterT=0;
      p.speed=Math.max(p.speed,stall*1.05);
      this.input.setAim(this.input.aimYaw,0.28);
      this.takeoffClimbT=1.2;
      p.pos.y=Math.max(groundBelow,waterBelow??groundBelow)+0.9;
      p.stamina.wings=clamp(p.stamina.wings-8,0,100);
      if(this.audio.enabled)this.audio.playBird(p.spec.id,p.pos,{vol:0.75});
    }

    const _horizAim=this.weaponMode?new THREE.Vector3(Math.sin(this.frozenAim.yaw),0,-Math.cos(this.frozenAim.yaw)).normalize():null;
    const flightInput={
      aimDir:this.weaponMode?_horizAim:this.input.aimDir,
      rawAimDir:this.weaponMode?null:this.input.rawAimDir,
      aimUp:this.weaponMode?this.frozenAimUp:this.input.aimUp,
      aimYaw:this.weaponMode?this.frozenAim.yaw:this.input.aimYaw,
      aimPitch:this.weaponMode?this.frozenAim.pitch:this.input.aimPitch,
      thrW,thrS,boost:boost&&!landing,
      rollL:inp.down(KEYMAP.rollL)||inp.joy.x<-0.65,
      rollR:inp.down(KEYMAP.rollR)||inp.joy.x>0.65,
      flapBoost:p.flapBoost,
      takeoffProtect:this.takeoffClimbT>0,
      levelFlight:this.bombSight||this.weaponMode
    };
    const wasGrounded=p.grounded;
    if(p.grounded&&!landing){
      // Наземный режим: ходьба на WASD относительно взгляда камеры, а курсор целиком в режиме свободной стрельбы!
      const wAxis=(inp.down(KEYMAP.throttle)||inp.joy.y<-0.22?1:0)-(inp.down(KEYMAP.brake)||inp.joy.y>0.22?1:0);
      const xAxis=(inp.down(KEYMAP.rollR)||inp.joy.x>0.22?1:0)-(inp.down(KEYMAP.rollL)||inp.joy.x<-0.22?1:0);
      const camYaw=inp.aimYaw;
      const fwdX=Math.sin(camYaw),fwdZ=-Math.cos(camYaw);
      const rightX=Math.cos(camYaw),rightZ=Math.sin(camYaw);
      const mvX=fwdX*wAxis+rightX*xAxis,mvZ=fwdZ*wAxis+rightZ*xAxis;
      const mvLen=Math.hypot(mvX,mvZ);
      const sprinting=(inp.down(KEYMAP.boost)||inp.touchBtn.boost)&&mvLen>0.1;

      if(wAxis>0&&Math.abs(xAxis)<0.25)this.groundRollT=(this.groundRollT||0)+dt;
      else this.groundRollT=Math.max(0,(this.groundRollT||0)-dt*3);

      const walkMax=p.spec.ground*0.5;
      const sprintMax=p.spec.ground*0.9;
      if(this.groundRollT>1.05){
        // Длительное удержание W вперёд — разбег и плавный взлёт по полосе
        p.throttle=clamp(p.throttle+dt*1.6,0,1);
        const takeoffSpd=Math.max(p.spec.ground*1.3,stall*1.38);
        p.speed=damp(p.speed,takeoffSpd,5.5,dt);
        p.flapPhase+=dt*p.spec.anim.flapFreq*5.2;
      }else{
        const tgtSpd=mvLen>0.05?(sprinting?sprintMax:walkMax):0;
        p.speed=damp(p.speed,tgtSpd,4,dt);
        p.throttle=mvLen>0.05?(sprinting?0.55:0.25):0;
      }

      const fwdNow=_v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion);
      let bodyYaw=Math.atan2(fwdNow.x,-fwdNow.z);
      if(mvLen>0.05){
        const moveYaw=Math.atan2(mvX,-mvZ);
        const turnRate=(this.groundRollT>1.05)?4.5:9.5;
        bodyYaw+=wrapAngle(moveYaw-bodyYaw)*Math.min(1,dt*turnRate);
        p.pos.x+=(mvX/mvLen)*p.speed*dt;
        p.pos.z+=(mvZ/mvLen)*p.speed*dt;
      }else if(inp.mouseDown.l||inp.touchBtn.fire){
        bodyYaw+=wrapAngle(inp.aimYaw-bodyYaw)*Math.min(1,dt*8);
      }
      p.bird.root.quaternion.setFromAxisAngle(UPV,-bodyYaw);
      p.vel.set(mvLen>0.05?(mvX/mvLen)*p.speed:0,0,mvLen>0.05?(mvZ/mvLen)*p.speed:0);
      const groundNow=this.world.ground(p.pos.x,p.pos.z);
      p.pos.y=groundNow;
      p.walkPhase+=dt*p.speed*(2.2/Math.max(0.2,p.spec.anat.leg||0.35));

      // Поворот головы и турели на спине к свободному прицелу мыши
      const relYaw=wrapAngle(inp.aimYaw-bodyYaw);
      p.animator.setHeadLook(relYaw,inp.aimPitch);
      const mount=p.bird.parts.mount;
      const turret=mount?.getObjectByName('turret');
      if(turret){turret.rotation.y=-clamp(relYaw,-1.8,1.8);turret.rotation.x=clamp(inp.aimPitch,-0.65,0.85);}

      // Медленное пополнение ЛТЦ на земле
      if(p.flares<p.maxFlares){
        p.flareRegenT=(p.flareRegenT||0)+dt;
        if(p.flareRegenT>=2.0){p.flareRegenT=0;p.flares++;}
      }

      if(p.speed>stall*1.2&&this.groundRollT>1.05){
        p.grounded=false;p.flapBoost=0.8;this.groundRollT=0;
        this.input.setAim(bodyYaw,0.28);
        this.takeoffClimbT=1.2;
        p.pos.y=groundNow+0.55;
        p.animator.setHeadLook(0,0);
        if(turret){turret.rotation.y=0;turret.rotation.x=0;}
      }
    }else{
      this.groundRollT=0;
      p.animator.setHeadLook(0,0);
      const flightEnv={groundY:groundBelow,waterY:waterBelow,thermal,windVec:this.windVec,dt,impact:null,terrainAt:(x,z)=>this.world.terrainY(x,z),landing:!!this.landingAssist};
      if(!landing){
        stepFlight(p,p.spec,flightInput,flightEnv,this.scratch);
      }else{
        p.vel.copy(_v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion)).multiplyScalar(p.speed);
      }
      if(flightEnv.impact&&this.takeoffClimbT<=0&&!inWater){
        if(flightEnv.impact.lethal){
          this.explodeAt(p.pos.clone(),14,0,'player','player');
          p.hp=0;p.alive=false;
          if(this.lives>1){this.respawnTimer=1.4;}
          else{this.failMission(flightEnv.impact.reason);}
          return;
        }else if(flightEnv.impact.dmg){
          this.applyPlayerDamage(flightEnv.impact.dmg,p.pos);
          this.fxParticles.burst(p.pos,0xcccccc,12,10,0.5,0,2);
        }
      }
    }
    p.flapBoost=flightInput.flapBoost;
    // Проверка воды: плавучесть + брызги + подплыв на ближайший берег
    if(this.world.isInWater(p.pos.x,p.pos.y,p.pos.z)&&!landing&&this.takeoffClimbT<=0){
      if(p.vel.y<-15&&p.speed>stall*1.55){
        this.fxParticles.burst(p.pos,0xd8f0ff,26,18,0.7,-3,4);
        p.hp=0;p.alive=false;
        if(this.lives>1){this.respawnTimer=1.4;}
        else{this.failMission('Жёсткий удар о воду на высокой скорости.');}
        return;
      }
      if(this.waterT===0)this.hud.killfeed('Вода','плывите к берегу или [Space] взлёт','#7ad0ff');
      this.waterT+=dt;
      p.grounded=true;p.pos.y=(waterBelow??1.5)-0.12;
      p.speed=Math.min(p.speed,4.2);p.vel.y=0;
      if(Math.random()<dt*5)this.fxParticles.burst(p.pos,0xe6f7ff,3,4,0.35,-2,1);
      const shore=this.world.nearestShore(p.pos.x,p.pos.z);
      const dx=shore.x-p.pos.x,dz=shore.z-p.pos.z,d=Math.hypot(dx,dz)||1;
      if(this.waterT>4.8){
        p.pos.set(shore.x,shore.y,shore.z);p.speed=0;this.waterT=0;
        this.fxParticles.burst(p.pos,0xe6f7ff,12,8,0.5,-1,2);
        this.hud.killfeed('Берег','птица выбралась на сушу','#7dffb0');
      }else{
        p.pos.x+=(dx/d)*3.6*dt;p.pos.z+=(dz/d)*3.6*dt;
      }
    }else{
      this.waterT=Math.max(0,this.waterT-dt*2);
    }
    // Честные скользящие коллизии со зданиями, кораблями, контейнерами, валунами и деревьями!
    const padR=p.grounded?1.15:0.95;
    for(const b of this.world.buildings){
      const bMinY=b.bottom!==undefined?b.bottom:-60;
      if(p.pos.y<b.top-0.15&&p.pos.y>=bMinY){
        const dx=p.pos.x-b.x,dz=p.pos.z-b.z;
        const ox=(b.hw+padR)-Math.abs(dx),oz=(b.hd+padR)-Math.abs(dz);
        if(ox>0&&oz>0){
          const hitX=ox<oz;
          const nx=hitX?Math.sign(dx||1):0,nz=hitX?0:Math.sign(dz||1);
          p.pos.x+=nx*ox;p.pos.z+=nz*oz;
          if(!p.grounded){
            const fwdN=_v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion);
            const headOn=-(fwdN.x*nx+fwdN.z*nz);
            if(headOn>0.72&&p.speed>p.spec.max/3.6*0.86){
              this.explodeAt(p.pos.clone(),14,0,'player','player');
              p.hp=0;p.alive=false;
              if(this.lives>1){this.respawnTimer=1.4;}
              else{this.failMission('Столкновение со зданием на высокой скорости.');}
              return;
            }
            p.speed*=0.72;
            p.vel.x+=nx*6;p.vel.z+=nz*6;
            this.applyPlayerDamage(8,p.pos);
            this.fxParticles.burst(p.pos,0xe8dcc0,8,8,0.45,0,2);
          }
        }
      }
    }
    for(const c of this.world.colliders||[]){
      if(p.pos.y>c.top||(c.bottom!==undefined&&p.pos.y<c.bottom))continue;
      const dx=p.pos.x-c.x,dz=p.pos.z-c.z,rr=c.r+padR;
      const dSq=dx*dx+dz*dz;
      if(dSq>0&&dSq<rr*rr){
        if(c.kind==='canopy'){
          if(!p.grounded){
            p.speed*=Math.max(0.88,1-dt*2.4);
            if(Math.random()<dt*9)this.fxParticles.burst(p.pos,0x3c7a34,2,5,0.4,-1,1);
          }
          continue;
        }
        const d=Math.sqrt(dSq),nx=dx/d,nz=dz/d,push=rr-d;
        p.pos.x+=nx*push;p.pos.z+=nz*push;
        if(!p.grounded&&p.speed>stall*1.1&&c.kind!=='tree'){
          p.speed*=0.76;
          this.applyPlayerDamage(c.kind==='trunk'?10:6,p.pos);
          this.fxParticles.burst(p.pos,c.kind==='trunk'?0x5c422c:0xc8b89a,6,6,0.4,0,1);
        }
      }
    }
    // Если взлетели с земли в режиме снайперской оптики — ограничиваем зум до воздушного коллиматора!
    if(wasGrounded&&!p.grounded&&this.scopeOn){
      const s=this._scopeFor(this._scopeSrc()||p.weapon,false);
      if(this.scopeZoom>s.maxZoom){this.scopeZoom=s.maxZoom;this._refreshScopeHud();}
    }else if(wasGrounded!==p.grounded&&(this.weaponMode||this.scopeOn)){
      this._refreshScopeHud();
    }
    p.bird.root.position.copy(p.pos);
    if(!p.grounded&&wasGrounded===false&&!landing&&this.takeoffClimbT<=0&&!this.world.isInWater(p.pos.x,p.pos.y,p.pos.z)){
      if(p.pos.y<=groundBelow+0.05){
        if(p.speed<stall*1.25){
          p.grounded=true;p.pos.y=groundBelow;p.speed*=0.55;
          p.stamina.wings=clamp(p.stamina.wings+10,0,100);
          this.hud.killfeed('Касание','на земле · свободный прицел','#7dffb0');
        }else{
          p.pos.y=groundBelow+1.2;p.speed*=0.7;p.hp-=12;this.rig.addShake(1.0);
          this.fxParticles.burst(p.pos,0xcccccc,12,9,0.5,0,2);
        }
      }
    }
    if(!p.grounded&&jumpPressed&&altAbove>35){
      p.flapBoost=1;
      p.stamina.wings=clamp(p.stamina.wings-6,0,100);
    }
    p.density=airDensityAt(p.spec,p.pos.y);

    // Граница мира WORLD_RADIUS (8500 м): красная полупрозрачная стена, предупреждение и плавный возврат!
    {
      const rr=Math.hypot(p.pos.x,p.pos.z);
      const softR=WORLD_RADIUS-380;
      const nx=rr>0.001?p.pos.x/rr:0, nz=rr>0.001?p.pos.z/rr:0;
      const vOut=p.vel.x*nx+p.vel.z*nz;
      // Предупреждение: близость к стене + полёт навстречу ей. Pushback уравновешивается у softR,
      // поэтому глубина проникновения не годится как мера — стена должна краснеть заранее.
      const distWall=WORLD_RADIUS-rr;
      let warnTarget=clamp(1-distWall/700,0,1);
      if(vOut>0)warnTarget=clamp(warnTarget+vOut/240*0.45,0,1);
      this._borderWarn=damp(this._borderWarn||0,warnTarget,6,dt);
      if(this._borderWarn>0.55||rr>softR){this._borderT=(this._borderT||0)+dt;}else{this._borderT=Math.max(0,(this._borderT||0)-dt*1.5);}
      if((this._borderT||0)>=8&&p.alive){
        this.hud.killfeed('ГРАНИЦА РАЙОНА','борт потерян за пределами зоны','#ff5a5a');
        p.hp=0;p.alive=false;this._borderT=0;
        if(this.lives>1)this.respawnTimer=1.4;else this.failMission('Уход за границу района боя.');
        return;
      }
      if(rr>softR){
        if(vOut>0){p.vel.x-=nx*vOut*dt*3.5;p.vel.z-=nz*vOut*dt*3.5;}
        const push=(rr-softR)*0.75;
        p.pos.x-=nx*push*dt*8; p.pos.z-=nz*push*dt*8;
        if(rr>WORLD_RADIUS){
          const k=WORLD_RADIUS/rr;p.pos.x*=k;p.pos.z*=k;
          if(this._warnCd<=0){this._warnCd=4.5;this.hud.killfeed('ГРАНИЦА РАЙОНА','развернитесь в зону боя!','#ff5a5a');}
        }
      }
      this._warnCd-=dt;
      if(p.pos.y>p.spec.ceiling*0.92&&this._warnCd<=0){this._warnCd=5;this.hud.killfeed('Потолок',Math.round(p.spec.ceiling)+' м · подъёмная сила падает','#ffb35c');}
      if(p.pos.y>p.spec.ceiling*1.3){p.vel.y-=(p.pos.y-p.spec.ceiling*1.3)*0.12;p.speed=damp(p.speed,stall*1.15,2.0,dt);}
    }
    if(!p.grounded)this.missionActions?.add('takeoff');
    const walking=p.grounded&&p.speed>0.5;
    p.stamina.update(dt,{boost:boost&&!p.grounded,flapping:!p.grounded&&this.locoPose(p,dt)!==POSES.GLIDE,grounded:p.grounded,walking,sprinting:boost&&p.grounded,gForce:p.gForce||1,speedKmh:p.speed*3.6});
    const pose=this.locoPose(p,dt);
    const flapRate=p.spec.anim.flapFreq*(pose===POSES.GLIDE?0.2:pose===POSES.DIVE?0.5:1)*(0.7+p.throttle*0.8)*(boost?1.85:1);
    if(pose===POSES.FLIGHT&&!p.grounded)p.flapPhase+=dt*flapRate*5.2;
    else if(pose===POSES.GLIDE||pose===POSES.DIVE)p.flapPhase+=dt*0.6;
    p.animator.setPose(pose);
    p.animator.setBank(p.grounded?0:(p.rollOffset||0));
    p.animator.update(dt,p.flapPhase,p.walkPhase,clamp(p.speed/(p.spec.max/3.6),0,1.4));
    p.bird.root.updateMatrixWorld(true);

    const speedKmh=p.speed*3.6;
    const fovBase=(this.weaponMode&&this.scopeOn)
      ?clamp(86/Math.max(this.scopeZoom,1),6.8,86)
      :(p.grounded?clamp(inp.fov,55,95):clamp(inp.fov+Math.max(0,speedKmh-180)*0.05,55,118));
    const [fdx,fdy]=inp.consumeFree();
    const aimOverride=this.weaponMode
      ?_aimP.set(Math.sin(this.weaponAim.yaw)*Math.cos(this.weaponAim.pitch),Math.sin(this.weaponAim.pitch),-Math.cos(this.weaponAim.yaw)*Math.cos(this.weaponAim.pitch))
      :p.grounded
        ?_aimP.copy(inp.rawAimDir)
        :null;
    const camUpHint=(p.grounded||this.weaponMode||freeLook)?null:inp.aimUp;
    if(this.bombSight&&!p.grounded){
      this.rig.updateBombSight(p.pos,p.bird.root.quaternion,this._bombImpact||p.pos,p.spec.len,this.bombZoom,dt,freeLook,fdx,fdy);
    }else{
      this.rig.updateChase(p.pos,p.bird.root.quaternion,freeLook?this.input.fov:fovBase,dt,freeLook,fdx,fdy,aimOverride,camUpHint,this.weaponMode,groundBelow);
    }
    if(this.weaponMode&&!this.bombSight&&!freeLook){
      _v3.copy(aimOverride).normalize();
      _scRight.crossVectors(_v3,_v2.set(0,1,0));
      if(_scRight.lengthSq()<1e-4)_scRight.set(1,0,0);else _scRight.normalize();
      _scUp.crossVectors(_scRight,_v3).normalize();
      const opticalPod=!!this.scopeOn;
      p.bird.root.visible=!opticalPod;
      const tgtX=opticalPod
        ?p.pos.x+_v3.x*Math.max(0.55,p.spec.len*0.65)+_scUp.x*Math.max(0.35,p.spec.len*0.42)
        :p.pos.x-_v3.x*clamp(this.rig.dist*0.60,3.8,9.2)+_scRight.x*clamp(p.spec.len*1.04,0.58,2.3)+_scUp.x*clamp(p.spec.len*0.54,0.34,1.20);
      const tgtZ=opticalPod
        ?p.pos.z+_v3.z*Math.max(0.55,p.spec.len*0.65)+_scUp.z*Math.max(0.35,p.spec.len*0.42)
        :p.pos.z-_v3.z*clamp(this.rig.dist*0.60,3.8,9.2)+_scRight.z*clamp(p.spec.len*1.04,0.58,2.3)+_scUp.z*clamp(p.spec.len*0.54,0.34,1.20);
      const camTerrainFloor=Math.max(groundBelow,this.world.ground(tgtX,tgtZ),(waterBelow??-99));
      const rawTgtY=opticalPod
        ?p.pos.y+_v3.y*Math.max(0.55,p.spec.len*0.65)+_scUp.y*Math.max(0.35,p.spec.len*0.42)
        :p.pos.y-_v3.y*clamp(this.rig.dist*0.60,3.8,9.2)+_scRight.y*clamp(p.spec.len*1.04,0.58,2.3)+_scUp.y*clamp(p.spec.len*0.54,0.34,1.20);
      const _floorClear=p.grounded?2.6:2.2;
      this._camFloorY=damp(this._camFloorY??camTerrainFloor,camTerrainFloor,5,dt);
      const tgtY=Math.max(this._camFloorY+_floorClear,rawTgtY);
      if(!this._scopeCamPos)this._scopeCamPos=new THREE.Vector3(tgtX,tgtY,tgtZ);
      if(!this._scopeCamLook)this._scopeCamLook=new THREE.Vector3();
      if(!this._scopeCamInit){
        this._scopeCamInit=true;
        this._scopeCamPos.set(tgtX,tgtY,tgtZ);
        this._scopeCamLook.set(tgtX+_v3.x*220,tgtY+_v3.y*220,tgtZ+_v3.z*220);
      }
      const kP=1-Math.exp(-12*dt);
      this._scopeCamPos.x+=(tgtX-this._scopeCamPos.x)*kP;
      this._scopeCamPos.y+=(tgtY-this._scopeCamPos.y)*kP;
      this._scopeCamPos.z+=(tgtZ-this._scopeCamPos.z)*kP;
      _aimP.set(this._scopeCamPos.x+_v3.x*220,this._scopeCamPos.y+_v3.y*220,this._scopeCamPos.z+_v3.z*220);
      this._scopeCamLook.lerp(_aimP,1-Math.exp(-24*dt));
      this.camera.position.copy(this._scopeCamPos);
      this.camera.up.copy(_scUp);
      this.camera.lookAt(this._scopeCamLook);
    }else{
      p.bird.root.visible=true;
      if(this._scopeCamPos)this._scopeCamInit=false;
    }

    const showRing=!p.grounded&&altAbove<20&&altAbove>0.5;
    this.landRing.visible=showRing;
    if(showRing){this.landRing.position.set(p.pos.x,groundBelow+0.35,p.pos.z);this.landRing.material.opacity=0.55+0.4*Math.sin(this.time*8);}
    p._groundBelow=groundBelow;p._altAbove=altAbove;p._speedKmh=speedKmh;
  }
  locoPose(p,dt){
    if(p.grounded)return POSES.GROUNDED;
    if(this.landingAssist)return POSES.GLIDE;
    _v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion);
    if(_v.y<-0.55)return POSES.DIVE;
    if(p.throttle<0.22&&p.speed>p.spec.cruise/3.6*0.45)return POSES.GLIDE;
    return POSES.FLIGHT;
  }
  vehicleFire(info){
    const from=info.from.clone();const target=info.target.clone();
    const dist=from.distanceTo(target);
    const dir=target.sub(from).normalize();
    const type=info.type;
    if(type==='grad'){
      for(let i=0;i<5;i++){
        this.schedule(i*0.22,()=>{
          const d2=dir.clone();d2.x+=(Math.random()-0.5)*0.05;d2.z+=(Math.random()-0.5)*0.05;d2.y+=0.28;d2.normalize();
          this.projectiles.spawn({pos:from.clone(),dir:d2,speed:210,dmg:34,kind:'rocket',ownerFaction:info.fromVehicle.faction,ownerId:'vehicle-grad',homing:null,homingStr:0,aoe:13,grav:7,life:6});
          this.fxParticles.smoke(from,2,0xbbbbbb);
        });
      }
      return;
    }
    if(type==='jet'){
      const isIr=Math.random()<0.6;
      const homing={dead:false,pos:this.player.pos.clone(),vel:this.player.vel,getWorldPos:()=>this.player.pos};
      this.projectiles.spawn({pos:from,dir,speed:295,dmg:58,kind:isIr?'missile':'arh',ownerFaction:info.fromVehicle.faction,ownerId:'vehicle-jet',homing,homingStr:0.88,maxTurn:1.45,ir:isIr,aoe:6,life:6.5});
      this.fxParticles.burst(from,0xff9a55,4,8,0.25,-1,1);
      return;
    }
    if(type==='heli'&&Math.random()<0.38){
      const homing={dead:false,pos:this.player.pos.clone(),vel:this.player.vel,getWorldPos:()=>this.player.pos};
      this.projectiles.spawn({pos:from,dir,speed:245,dmg:44,kind:'missile',ownerFaction:info.fromVehicle.faction,ownerId:'vehicle-heli',homing,homingStr:0.9,maxTurn:1.6,ir:true,aoe:5,life:6});
      this.fxParticles.burst(from,0xffaa44,4,8,0.25,-1,1);
      return;
    }
    if(type==='corvette'&&Math.random()<0.34){
      const homing={dead:false,pos:this.player.pos.clone(),vel:this.player.vel,getWorldPos:()=>this.player.pos};
      this.projectiles.spawn({pos:from,dir,speed:260,dmg:42,kind:'missile',ownerFaction:info.fromVehicle.faction,ownerId:'vehicle-corvette',homing,homingStr:0.86,maxTurn:1.5,ir:true,aoe:5,life:6});
      this.fxParticles.burst(from,0xffaa44,4,8,0.25,-1,1);
      return;
    }
    const diff=DIFF_CFG[this.save.diff||'normal']||DIFF_CFG.normal;
    const conf={tank:{dmg:36,speed:340,kind:'slug'},bmp:{dmg:14,speed:330,kind:'burst'},boat:{dmg:16,speed:330,kind:'burst'},corvette:{dmg:22,speed:345,kind:'flak'},technical:{dmg:5,speed:330,kind:'rapid'},heli:{dmg:16,speed:280,kind:'rocket'}}[type]||{dmg:10,speed:300,kind:'burst'};
    this.projectiles.spawn({pos:from,dir,speed:conf.speed,dmg:conf.dmg*diff.dmg,kind:conf.kind,ownerFaction:info.fromVehicle.faction,ownerId:'vehicle',homing:null,homingStr:0,aoe:type==='tank'?8:0,life:4});
    this.fxParticles.burst(from,0xffcc66,3,6,0.2,-1,1);
    this.fxParticles.smoke(from,1,0xcccccc);
  }
  updateProjectiles(dt){
    const entities=[];
    const p=this.player;
    if(p.alive)entities.push({pos:p.pos,radius:p.radius||3,dead:false,faction:this.save.faction,ownerId:'player',isPlayer:true,getWorldPos:()=>p.pos});
    for(const b of this.aiBirds)if(!b.dead){entities.push({pos:b.pos,vel:b.vel,radius:b.radius,dead:false,faction:b.faction,ownerId:b.name,aiRef:b,isBird:true,getWorldPos:()=>b.pos});}
    for(const v of this.vehicles)if(!v.dead){entities.push({pos:v.mesh.position,vel:v.vel||new THREE.Vector3(),radius:v.radius,dead:false,faction:v.faction,ownerId:'vehicle',vehRef:v,isVehicle:true,getWorldPos:()=>v.mesh.position});}
    if(this.boss&&!this.boss.dead){
      for(const node of this.boss.nodes){
        if(node.dead)continue;
        node._pos=node._pos||new THREE.Vector3();
        node.mesh.getWorldPosition(node._pos);
        entities.push({pos:node._pos,radius:node.radius,dead:false,faction:'isis',ownerId:'bossnode',bossNode:node,isBossNode:true,getWorldPos:()=>node._pos});
      }
      entities.push({pos:this.boss.pos,radius:16,dead:false,faction:'isis',ownerId:'boss',isBoss:true,getWorldPos:()=>this.boss.pos});
    }
    const hits=this.projectiles.update(dt,{groundFn:(x,z)=>this.world.ground(x,z),entities,particles:this.fxParticles,particlesX:true});
    for(const h of hits)this.handleHit(h);
  }
  handleHit(h){
    const proj=h.proj;const pos=h.pos;
    const friendly=proj.ownerFaction===this.save.faction;
    const damageEntity=(ent,mult=1)=>{
      let dmg=proj.dmg*mult;
      if(proj.ownerId==='player'&&ent.aiRef)this._revealed.set(ent.aiRef,(this.time||0)+25);
      if(proj.ownerId==='player'&&ent.vehRef)this._revealed.set(ent.vehRef,(this.time||0)+25);
      if(proj.ownerId!=='player'&&!ent.isPlayer)dmg*=0.35;
      if(ent.isPlayer){
        if(friendly)return;
        this.stats.hits+=0;
        this.applyPlayerDamage(dmg,pos);
        this.fxParticles.burst(pos,0xff5555,8,9,0.5,-2,2);
        return;
      }
      if(friendly&&proj.ownerFaction===ent.faction)return;
      if(!friendly&&ent.faction===this.save.faction&&!ent.isPlayer)return;
      // Разделение В-В / В-З: ракета воздух-воздух неэффективна по земле, воздух-земля — по воздушным целям!
      const entIsAir=(ent.isBird&&!ent.aiRef?.groundMode)||(ent.isVehicle&&(ent.vehRef?.type==='heli'||ent.vehRef?.type==='jet'))||ent.isBoss;
      if(proj.role==='air'&&!entIsAir){
        dmg*=0.12;
      }else if(proj.role==='ground'&&entIsAir){
        dmg*=0.15;
      }
      if(ent.isBird){
        let back=false;
        if(this.player.spec.cls==='sniper'||this.player.spec.cls==='night'||this.player.spec.id==='filin'||this.player.spec.id==='sihuha'){
          _v2.set(0,0,-1).applyQuaternion(ent.aiRef.mesh.quaternion);
          _v.copy(ent.pos).sub(pos).normalize();
          back=_v.dot(_v2)>0.6;
        }
        this.damageBirdAI(ent.aiRef,dmg,back);
        if(back)this.hud.killfeed('Со спины','урон ×2.5','#7ad0ff');
      }else if(ent.isVehicle){this.damageVehicle(ent.vehRef,dmg);}
      else if(ent.isBossNode){
        let d=dmg;
        if(ent.bossNode.kind==='core'&&this.boss.nodes.some(n=>n.kind!=='core'&&!n.dead))d*=0.25;
        // маршрутизация урона уз-лов: урон ближайшему живому узлу маленькой площади
        const dealt=this.boss?this.boss.damageNode(ent.bossNode,d):d;
        this.hud.showHitmarker(!!ent.bossNode.dead);
        if(this.boss){this.stats.dmg+=dealt;this.fxParticles.burst(pos,0xffcc66,12,12,0.6,-2,3);
          if(ent.bossNode.dead)this.hud.banner(ent.bossNode.name.toUpperCase()+' ВЫВЕДЕН ИЗ СТРОЯ','',1700);}
      }else if(ent.isBoss){
        this.boss.damage(dmg);this.stats.dmg+=dmg*0.35;
        this.hud.showHitmarker(false);
        this.fxParticles.burst(pos,0x999999,8,10,0.6,-2,2);
      }
      if(proj.ownerId==='player')this.stats.hits++;
    };
    if(h.ground){
      if(proj.aoe>0){
        this.explodeArea(pos,proj.aoe,proj.dmg,proj);
        if(proj.ownerId==='player')this.stats.hits++;
      }else{
        this.fxParticles.burst(pos,0xbbbbbb,3,5,0.4,-3,2);
      }
      return;
    }
    const ent=h.entity;
    if(ent){
      if(proj.aoe>0&&!ent.isPlayer){
        this.explodeArea(pos,Math.max(proj.aoe,7),proj.dmg,proj);
        return;
      }
      damageEntity(ent);
      if(proj.aoe>0)this.explodeArea(pos,proj.aoe,proj.dmg*0.5,proj,true);
    }
  }
  explodeArea(pos,radius,dmg,proj,skipPrimary){
    const ownerPlayer=proj.ownerId==='player';
    this.shockwaves.spawn(pos.clone(),radius*1.6,0xffaa55);
    this.fxParticles.burst(pos,0xff7a22,24,16,0.7,-3,5);
    this.fxParticles.smoke(pos,4,0x555555);
    this.engine.flashPoint(pos,0xffaa55,180,0.4,90);
    if(ownerPlayer){
      for(const v of this.vehicles)if(!v.dead&&v.role!=='ally'&&v.mesh.position.distanceTo(pos)<radius+6){
        const isAirV=v.type==='heli'||v.type==='jet';
        const dMul=(proj.role==='air'&&!isAirV)?0.12:(proj.role==='ground'&&isAirV)?0.15:1.0;
        this.damageVehicle(v,dmg*0.8*dMul);
      }
      for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy'&&b.pos.distanceTo(pos)<radius+5){
        const isAirB=!b.groundMode;
        const dMul=(proj.role==='air'&&!isAirB)?0.12:(proj.role==='ground'&&isAirB)?0.15:1.0;
        this.damageBirdAI(b,dmg*0.65*dMul,false);
      }
      if(this.boss&&!this.boss.dead)this.bossDamageAt(pos.clone(),radius+8,dmg*0.7);
    }else{
      const d=pos.distanceTo(this.player.pos);
      if(d<radius+5)this.applyPlayerDamage(dmg*(1-d/(radius+10)),pos);
    }
    const dpl=pos.distanceTo(this.player.pos);
    if(dpl<70)this.rig.addShake(0.8*(1-dpl/70));
  }
  updateHud(dt){
    // Критично: обновляем матрицу камеры ЗА ЭТОТ КАДР до любых projectToScreen, чтобы рамки целей и ромб LOCK не разъезжались!
    this.camera.updateMatrixWorld(true);
    const p=this.player;
    const speedKmh=p._speedKmh||p.speed*3.6;
    _v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion);
    const heading=Math.atan2(_v.x,-_v.z);
    const stall=p.stalled||(p.speed<stallSpeed(p.spec)/3.6&&!p.grounded);
    const hyper=speedKmh>250;
    let threat=this.projectiles.incomingThreats(p.pos,this.save.faction);
    if(!threat&&(this.time-(this._aaWarnAt||-99))<1.8){
      const aa=this.vehicles.find(v=>!v.dead&&v.type==='aa'&&v.role!=='ally');
      if(aa)threat={aa:true,dist:aa.mesh.position.distanceTo(p.pos)};
    }
    if(threat&&!threat.aa)this.playCommonRadio('msl_warn');
    const wx=this.windVec.x,wz=this.windVec.z,windSpd=Math.hypot(wx,wz);
    const windAng=Math.atan2(wx,-wz);
    const windRelAngle=wrapAngle(windAng-heading);
    const headwind=-(Math.sin(heading)*wx+(-Math.cos(heading))*wz);
    document.getElementById('aim-circle')?.classList.toggle('weapon-mode',this.weaponMode||p.grounded);
    this.hud.update({throttle:p.throttle,boost:(this.input.down(KEYMAP.boost)||this.input.touchBtn.boost)&&!p.grounded&&p.stamina.canBoost(),
      speedKmh,alt:p.pos.y,stall,hyper,hp:Math.max(p.hp,0),maxHp:p.maxHp,stamina:p.stamina,heading,fps:this.fpsEstimate||60,
      flares:p.flares,maxFlares:p.maxFlares,threat,blackout:p.stamina.blackout||0,gloc:(p.stamina.glocT||0)>0,borderWarn:this._borderWarn||0,borderT:this._borderT||0,windSpd,windRelAngle,headwind},dt);
    const rk=p.rocket;
    const rkRole=rk?.role==='ground'?'A/G':rk?.role==='air'?'A/A':'В-В/В-З';
    this.hud.setCombatDock({
      rocketLabel:rk?.name?.split(' — ')[1]||rk?.name||'РАКЕТА',
      rocketRole:rkRole,
      bombActive:this.bombSight,
      specReady:this.specCd<=0,
      ultReady:p.stamina.adren>=100,
      aimSlot:this.abilityAim?.slot||null,
      flirOn:this.flirOn,sensorMode:this.sensorMode||'off'
    });
    const altAbove=this.world?Math.max(0,p.pos.y-this.world.ground(p.pos.x,p.pos.z)):(p._altAbove||0);
    const inWater=this.world?this.world.isInWater(p.pos.x,p.pos.y,p.pos.z):false;
    let allowedBtns=null;
    if(this.currentMission>=1&&this.currentMission<=3){
      const st=this.missionStep||0;
      if(this.currentMission===1){
        allowedBtns=new Set(['look','scope','jump','boost','land']);
        if(st>=1){allowedBtns.add('optZoom');allowedBtns.add('zoomIn');allowedBtns.add('zoomOut');allowedBtns.add('flir');}
        if(st>=2)allowedBtns.add('fire');
        if(st>=4){allowedBtns.add('lock');allowedBtns.add('xmiss');}
      }else if(this.currentMission===2){
        allowedBtns=new Set(['look','jump','boost']);
        if(st>=2)allowedBtns.add('land');
        if(st>=3){allowedBtns.add('radar');allowedBtns.add('scope');allowedBtns.add('optZoom');allowedBtns.add('fire');allowedBtns.add('lock');allowedBtns.add('zoomIn');allowedBtns.add('zoomOut');allowedBtns.add('xmiss');}
      }else{
        allowedBtns=new Set(['look','jump','boost','land','scope','optZoom','fire','lock','xmiss','zoomIn','zoomOut','radar']);
        if(st>=2)allowedBtns.add('flare');
        if(st>=3){allowedBtns.add('bombSight');allowedBtns.add('flir');allowedBtns.add('spec');allowedBtns.add('ult');}
      }
    }
    this.hud.setTouchContext({
      grounded:!!p.grounded,inWater,altAbove,hasRocket:!!p.rocket,
      weaponCount:p.spec.weapons?.length||1,flares:p.flares||0,
      weaponMode:this.weaponMode,bombSight:this.bombSight,scopeOn:this.scopeOn,abilityAim:this.abilityAim,
      canSprint:(p.spec.ground||0)>=12,speed:p.speed||0,
      flirOn:!!this.flirOn,sensorMode:this.sensorMode||'off',lookToggle:!!this._touchLookToggle,
      zoomLabel:'×'+Math.max(1,(this.bombSight?this.bombZoom:this.scopeZoom)||1).toFixed(1),
      rocketRole:rkRole,
      allowedBtns
    });
    if(this.weaponMode&&!this.bombSight&&rk){
      const rRole=rk.role||(rk.kind==='atgm'||rk.kind==='rocket'?'ground':'air');
      const items=[];
      const pushS=(pos,tag,isAir,ent)=>{
        const sp=this.projectToScreen(pos);
        if(sp.behind||sp.ndcX<-1.05||sp.ndcX>1.05||sp.ndcY<-1.05||sp.ndcY>1.05)return;
        const valid=(rRole==='multi')||(rRole==='air'&&isAir)||(rRole==='ground'&&!isAir);
        if(!valid)return;
        items.push({x:sp.x,y:sp.y,tag,dist:pos.distanceTo(p.pos),valid,air:isAir,locked:this.lockTarget===ent});
      };
      for(const b of this.aiBirds)if(!b.dead&&b.role==='enemy')pushS(b.pos,b.name||'ПТИЦА',!b.groundMode,b);
      for(const v of this.vehicles)if(!v.dead&&v.role!=='ally')pushS(v.mesh.position,VEHICLE_LABELS[v.type]||v.type?.toUpperCase()||'ЦЕЛЬ',v.type==='heli'||v.type==='jet',v);
      if(this.boss&&!this.boss.dead)pushS(this.boss.pos,'БОСС',true,this.boss);
      this.hud.renderSeekerBoxes(items.slice(0,12));
    }else{
      this.hud.renderSeekerBoxes(null);
    }
    const markers=this.computeMarkers();
    this.hud.projectMarkers(markers);
    this.hud.killfeedThrottle=0;
  }
  projectToScreen(worldPos){
    _v3.copy(worldPos).project(this.camera);
    const behind=_v3.z>1||_v3.z<-1;
    return {x:(_v3.x*0.5+0.5)*window.innerWidth,y:(-_v3.y*0.5+0.5)*window.innerHeight,behind,ndcX:_v3.x,ndcY:_v3.y};
  }
  computeMarkers(){
    const p=this.player;
    const camDir=this.camera.getWorldDirection(_v);
    const camYaw=Math.atan2(camDir.x,-camDir.z);
    const W=window.innerWidth,H=window.innerHeight,cx=W/2,cy=H/2;
    // Сферический прицел проецируется в точку сведения на 220 м — без бокового плечевого параллакса!
    let aim;
    if(this.weaponMode||p.grounded){
      const aimPt=_aimP.copy(p.pos).addScaledVector(this.input.rawAimDir,220);
      const ap=this.projectToScreen(aimPt);
      if(!ap.behind){
        const dxA=ap.x-cx, dyA=ap.y-cy, lenA=Math.hypot(dxA,dyA), R=Math.max(40,Math.min(cx,cy)-70), sA=lenA>R?R/lenA:1;
        aim={x:cx+dxA*sA,y:cy+dyA*sA,block:true};
      }
    }
    if(!aim){
      _q.copy(this.camera.quaternion).invert();
      _aimP.copy(this.input.rawAimDir).applyQuaternion(_q);
      const tanH=Math.tan(deg(this.camera.fov*0.5));
      const aspect=W/Math.max(H,1);
      let dx,dy;
      if(-_aimP.z>0.06){
        dx=(_aimP.x/(-_aimP.z*tanH*aspect))*cx;
        dy=(-_aimP.y/(-_aimP.z*tanH))*cy;
      }else{
        const len=Math.hypot(_aimP.x,_aimP.y)||1;
        dx=(_aimP.x/len)*W*2;
        dy=(-_aimP.y/len)*H*2;
      }
      const R=Math.max(40,Math.min(cx,cy)-70),len=Math.hypot(dx,dy),s=len>R?R/len:1;
      aim={x:cx+dx*s,y:cy+dy*s,block:true};
    }

    if(this.weaponMode){
      _v2.set(Math.sin(this.weaponAim.yaw)*Math.cos(this.weaponAim.pitch),Math.sin(this.weaponAim.pitch),-Math.cos(this.weaponAim.yaw)*Math.cos(this.weaponAim.pitch));
    }else if(p.grounded){
      _v2.set(Math.sin(this.input.aimYaw)*Math.cos(this.input.aimPitch),Math.sin(this.input.aimPitch),-Math.cos(this.input.aimYaw)*Math.cos(this.input.aimPitch));
    }else{
      _v2.set(0,0,-1).applyQuaternion(p.bird.root.quaternion);
    }
    const nosePos=_aimP.copy(p.pos).addScaledVector(_v2,220);
    const np=this.projectToScreen(nosePos);
    const nose={x:np.x,y:np.y,block:!np.behind&&np.ndcX>-1.2&&np.ndcX<1.2&&np.ndcY>-1.2&&np.ndcY<1.2};

    let lead=null,lock=null;
    const lt=this.lockTarget;
    if(lt&&!lt.dead){
      const tp=lt.pos?lt.pos:(lt.mesh?lt.mesh.position:lt.getWorldPos&&lt.getWorldPos());
      if(tp){
        const tv=lt.vel||null;
        const dist=tp.distanceTo(p.pos);
        const tof=dist/Math.max(p.weapon.speed,60);
        if(tv&&tv.lengthSq()>1){
          _v.copy(tp).addScaledVector(tv,tof);
          const lp=this.projectToScreen(_v);
          if(!lp.behind)lead={x:lp.x,y:lp.y,block:true};
        }
        const sp=this.projectToScreen(tp);
        if(!sp.behind)lock={x:sp.x,y:sp.y,block:true};
      }
    }
    let target=null;
    const tp2=this._objectiveTarget;
    if(tp2){
      const sp=this.projectToScreen(tp2);
      const dir=_v.copy(tp2).sub(p.pos);
      const bearing=wrapAngle(Math.atan2(dir.x,-dir.z)-camYaw);
      const onScreen=!sp.behind&&sp.ndcX>-1&&sp.ndcX<1&&sp.ndcY>-1&&sp.ndcY<1;
      // Не накладываем второй оранжевый маркер с текстом прямо поверх уже выделенной красным рамкой цели!
      const dupWithLock=lock&&Math.hypot(sp.x-lock.x,sp.y-lock.y)<36;
      if(!dupWithLock)target={x:sp.x,y:sp.y,dist:tp2.distanceTo(p.pos),onScreen,angle:bearing};
      else if(!onScreen)target={x:sp.x,y:sp.y,dist:tp2.distanceTo(p.pos),onScreen:false,angle:bearing};
    }
    const reticle=(this.weaponMode||p.grounded||!nose.block)?aim:nose;
    const landHint=!p.grounded&&(p._altAbove||99)<20;
    return {aim,nose,reticle,lead,lock,target,landHint};
  }
  drawTacMap(){
    const enemies=[],allies=[];
    const now=this.time||0;
    if(this._revealed)for(const [e,exp] of this._revealed){if(exp<now){this._revealed.delete(e);continue;}if(e.dead)continue;const pp=e.pos||e.mesh?.position;if(pp)enemies.push(pp);}
    if(this.lockTarget&&!this.lockTarget.dead){const lp=this.lockTarget.pos||this.lockTarget.mesh?.position;if(lp&&!enemies.includes(lp))enemies.push(lp);}
    for(const b of this.aiBirds)if(!b.dead&&b.role==='ally')allies.push(b.pos);
    for(const v of this.vehicles)if(!v.dead&&v.role==='ally')allies.push(v.mesh.position);
    const camDir=this.camera.getWorldDirection(_v2);
    this.hud.drawTacMap({buildings:this.world.buildings,player:this.player.pos,enemies,allies,objective:this._objectiveTarget,headingYaw:Math.atan2(camDir.x,-camDir.z),camYaw:Math.atan2(camDir.x,-camDir.z),borderRadius:WORLD_RADIUS});
  }
  _drawMinimap(){
    if(!this.hud||!this.hud.drawMinimap||!this.player)return;
    const now=this.time||0,p=this.player;
    const enemies=[];
    if(this._revealed)for(const [e,exp] of this._revealed){if(exp<now)continue;if(e.dead)continue;const pp=e.pos||e.mesh?.position;if(pp)enemies.push(pp);}
    if(this.lockTarget&&!this.lockTarget.dead){const lp=this.lockTarget.pos||this.lockTarget.mesh?.position;if(lp&&!enemies.includes(lp))enemies.push(lp);}
    const allies=[];
    for(const b of this.aiBirds)if(!b.dead&&b.role==='ally')allies.push(b.pos);
    for(const v of this.vehicles)if(!v.dead&&v.role==='ally')allies.push(v.mesh.position);
    const fwd=_v.set(0,0,-1).applyQuaternion(p.bird.root.quaternion);
    const headingYaw=Math.atan2(fwd.x,-fwd.z);
    const camDir=this.camera.getWorldDirection(_v2);
    const camYaw=Math.atan2(camDir.x,-camDir.z);
    const ping=this._radarPingT>0?clamp((now-this._radarPingT)/1.2,0,1):-1;
    this.hud.drawMinimap({player:p.pos,enemies,allies,objective:this._objectiveTarget,headingYaw,camYaw,borderRadius:WORLD_RADIUS,ping,range:3200});
  }
  _updateAmbient(dt){
    this._ambientT=(this._ambientT||0)+dt;
    if(this._ambientT<45)return;
    this._ambientT=0;
    if(!this._ambientDefs||!this._ambientDefs.length)return;
    for(const d of this._ambientDefs){
      if(d.kind==='bird'&&d.ref&&d.ref.dead){
        const ai=new BirdAI(d.specId,d.faction,new THREE.Vector3(d.x,d.y,d.z),{yaw:Math.random()*3,role:d.role,center:new THREE.Vector3(d.cx,d.cy,d.cz),diff:{aggro:1,turnMul:1}});
        ai.ambient=true;ai.onShoot=(b)=>this.aiShoot(b,d.role==='ally');
        this.scene.add(ai.mesh);this.aiBirds.push(ai);
        const i=this.aiBirds.indexOf(d.ref);if(i>=0)this.aiBirds.splice(i,1);
        d.ref=ai;
      }else if(d.kind==='vehicle'&&d.ref&&d.ref.dead){
        const v=new VehicleAI(d.tag,d.faction,new THREE.Vector3(d.x,d.y,d.z),d.yaw,d.wp.map(w=>w.clone()),(x,z)=>this.world.ground(x,z),d.name,this.world.waterY,{role:d.role});
        v.ambient=true;v.mesh.userData.entityRef=v;this.scene.add(v.mesh);this.vehicles.push(v);
        const i=this.vehicles.indexOf(d.ref);if(i>=0)this.vehicles.splice(i,1);
        d.ref=v;
      }
    }
  }
  pauseGame(){
    this.mode='paused';
    this.setThermalMode(false);this.hud&&this.hud.setScopeHud(false);document.body.classList.remove('alt-cursor');
    document.body.classList.add('paused');
    this.input.hangarMode=true;
    if(document.pointerLockElement)try{document.exitPointerLock();}catch(_){}
    const presets=[{name:'ULTRA',desc:'DPR 1.5 · Bloom · тени 2048'},{name:'HIGH',desc:'DPR 1.0 · Bloom · 120 FPS'},{name:'PERF',desc:'DPR 0.9 · макс FPS · без HDR'}];
    this.hangar.showPause('Качество графики',presets,this.presetName||'HIGH',(p)=>this.applyPreset(p.name.toLowerCase()));
    this.hangarIdle=0;
  }
  resume(){
    this.hangar.closeAllModals();
    document.body.classList.remove('paused');
    if(this.mode==='paused'){this.mode='combat';this.input.hangarMode=false;}
  }
  applyPreset(name,announce=true){
    const key=(PRESETS[name]?name:'high');
    this.presetName=PRESETS[key].name;
    this.engine.applyPreset(PRESETS[key]);
    this.save.preset=key;this.saveNow();
    this.hangar.setStatusQuality(PRESETS[key].name);
    if(announce&&this.mode!=='boot')this.hud.killfeed('Качество',PRESETS[key].name,'#7ad0ff');
  }
  cyclePreset(){
    const order=['ultra','high','perf'];
    const cur=order.indexOf(this.save.preset||'high');
    const next=order[(cur+1)%order.length];
    this.applyPreset(next);
  }
  setDifficulty(d){
    const lbls={easy:'ЛЕГКО',normal:'НОРМА',ace:'АСЫ'};
    this.save.diff=lbls[d]?d:'normal';this.saveNow();
    this.hangar.setStatusDifficulty(lbls[this.save.diff]);
    if(this.mode!=='boot')this.hud.killfeed('ИИ',lbls[this.save.diff],'#7ad0ff');
  }
  cycleDifficulty(){
    const order=['easy','normal','ace'];
    const cur=order.indexOf(this.save.diff||'normal');
    this.setDifficulty(order[(cur+1)%order.length]);
  }
  toggleAudio(){
    if(this.audio.enabled){this.audio.disable();this.hangar.setStatusAudio(false);this.hud.killfeed('Аудио','выключено · SAFE','#9fb4c8');}
    else{
      const ok=this.audio.enable();
      this.hangar.setStatusAudio(ok);
      this.hud.killfeed('Аудио',ok?'включено по вашему действию':'нет аудиоустройства','#9fb4c8');
      if(ok){const list=this.audio.manifest.birds&&this.audio.manifest.birds[this.player.spec.id];
        if(list)for(const u of list.slice(0,3))this.audio.preload(u);
        const sfx=this.audio.manifest.sfx;if(sfx)for(const k of Object.keys(sfx).slice(0,8))this.audio.preload(sfx[k]);}
    }
    return this.audio.enabled;
  }
  toHangar(){
    this.hangar.closeAllModals();
    this.enterHangar();
  }
  resetProgress(){
    this.save.unlocked=1;this.save.completed=[];this.save.trainingDone=false;this.saveNow();
    this.toHangar();
    this.hud&&this.hud.killfeed('Прогресс','сброшен');
  }
  // ---------- публичный QA-API (реальный ввод работает параллельно) ----------
  qaSetBird(id){
    this.setBird(id);
    if(this.mode==='hangar'&&this.player){
      const hs=clamp(1.12/this.player.spec.len,0.78,5.8);
      this.player.pos.set(0,this.hangarPedestalTop+0.3,0);
      this.player.bird.root.scale.setScalar(hs);
      this.player.bird.root.rotation.set(0,Math.PI,0);
      this.player.animator.hangarStill=true;
    this.player.animator.applyImmediate(POSES.GROUNDED);
    }
  }
  qaSetFaction(f){this.setFaction(f);if(this.mode==='hangar')this.enterHangar();}
  qaSetWeapon(i){this.setWeapon(i,true);}
  qaSetRocket(i){this.setRocket(i,true);}
  qaTeleport(x,y,z,yaw){
    const p=this.player;if(!p)return;
    this.input.hasAbs=false;this.takeoffClimbT=0;
    p.pos.set(x,y,z);p.vel.set(0,0,0);p.grounded=false;p.speed=p.spec.cruise/3.6;p.throttle=0.8;
    p.bird.root.quaternion.setFromAxisAngle(UPV,-(yaw||0));
    if(yaw!==undefined)this.input.setAim(yaw,0);
    p.bird.root.position.copy(p.pos);p.bird.root.updateMatrixWorld(true);
    this.rig.snap(p.pos,p.bird.root.quaternion);
  }
  qaPress(code,down=true){this.setKey(code,down);}
  qaState(){
    const p=this.player;
    return {mode:this.mode,mission:this.currentMission,map:this.currentMap?this.currentMap.id:null,
      bird:p?p.spec.id:null,faction:this.save.faction,weapon:p?p.weapon.name:null,
      pos:p?[p.pos.x,p.pos.y,p.pos.z]:null,speedKmh:p?Math.round(p.speed*3.6):0,alt:p?Math.round(p.pos.y):0,
      hp:p?Math.round(p.hp):0,grounded:p?p.grounded:null,step:this.missionStep,missionDone:this.missionDone,missionFailed:this.missionFailed,
      lives:this.lives,bombSight:this.bombSight,abilityAim:this.abilityAim?.slot||null,radarCd:Math.max(0,Math.ceil((this.radarCdUntil||0)-(this.time||0))),radarShown:this.radarList?this.radarList.length:0,boss:this.boss?{kind:this.boss.kind,hp:Math.round(this.boss.hp),dead:this.boss.dead,phase:this.boss.phase,nodes:this.boss.nodes.map(n=>({id:n.id,dead:n.dead,hp:Math.round(n.hp)}))}:null,
      vehicles:this.vehicles.map(v=>({type:v.type,hp:Math.round(v.hp),dead:v.dead})),aiBirds:this.aiBirds.map(b=>({name:b.name,hp:Math.round(b.hp),dead:b.dead,state:b.state})),
      counters:this.missionCounters,comboIdx:p?p.comboIdx||0:0,fireMode:p?p.fireMode||'gun':null,sensorMode:this.sensorMode||'off',borderT:Math.round((this._borderT||0)*10)/10,revealedCount:this._revealed?this._revealed.size:0,combos:p?(p.spec.combos||[]).length:0,drawCalls:this.engine.renderer.info.render.calls,triangles:this.engine.renderer.info.render.triangles};
  }
  qaHudRects(){
    const ids=['hud-top-left','hud-top-center','hud-top-right','hud-bottom-left','hud-bottom-right','boss-bar','touch-left-zone','touch-btns','touch-top-utils','touch-optics-bar','scope-badge'];
    const out=[];
    for(const id of ids){
      const e=document.getElementById(id);if(!e)continue;
      const st=getComputedStyle(e);if(st.display==='none'||st.visibility==='hidden')continue;
      const r=e.getBoundingClientRect();
      if(r.width>0&&r.height>0)out.push({id,x:r.left,y:r.top,w:r.width,h:r.height,right:r.right,bottom:r.bottom,display:st.display});
    }
    return out;
  }
  qaMeasureFPS(seconds=5){
    return new Promise(res=>{
      let frames=0;const t0=performance.now();
      const tick=()=>{frames++;if(performance.now()-t0<seconds*1000)requestAnimationFrame(tick);else res({fps:+(frames/seconds).toFixed(1),frames,seconds});};
      requestAnimationFrame(tick);
    });
  }
  qaDamageAllEnemies(dmg=10000){
    for(const v of [...this.vehicles])if(!v.dead&&v.role!=='ally')this.damageVehicle(v,dmg);
    for(const b of [...this.aiBirds])if(!b.dead&&b.role==='enemy')this.damageBirdAI(b,dmg,false);
    return this.qaState();
  }
  qaBossDamageNode(idx,dmg=10000){
    if(!this.boss)return null;
    const node=this.boss.nodes[idx]||this.boss.nodes.find(n=>n.kind==='core');
    if(node)this.boss.damageNode(node,dmg);
    return this.qaState();
  }
  qaTakeoff(){
    const p=this.player;if(!p)return;
    this.setKey('Space',true);setTimeout(()=>this.setKey('Space',false),120);
    this.setKey('KeyW',true);
  }
}
const UPV=new THREE.Vector3(0,1,0);
const DIFF_CFG={
  easy:{dmg:0.58,aggro:0.62,miss:19,hp:0.8},
  normal:{dmg:1.0,aggro:1.0,miss:9,hp:1.0},
  ace:{dmg:1.4,aggro:1.45,miss:2.5,hp:1.25}
};
function lessThanLed(inp){return false;}
function thermalAt(world,pos){
  if(!world)return 0;
  for(const t of world.thermals){
    const d=Math.hypot(pos.x-t.x,pos.z-t.z);
    if(d<t.radius&&pos.y>t.y&&pos.y<t.y+380)return t.lift*(1-d/t.radius);
  }
  return 0;
}
function thermalCompute(world,p){}
const BOSS_LABEL={valkyria:'ВАЛЬКИРИЯ',frigate:'ДРЕДНОУТ'};
