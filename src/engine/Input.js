import * as THREE from 'three';
import { clamp } from './MathUtils.js';
// Управление v3: нулевая задержка при наведении (PointerLock без стенок + виртуальный руль), плоский горизонт в режиме стрельбы/на земле.
const _right=new THREE.Vector3(),_qYaw=new THREE.Quaternion(),_qPit=new THREE.Quaternion(),_UP=new THREE.Vector3(0,1,0),_tUp=new THREE.Vector3();

export class Input{
  constructor(canvas){
    this.canvas=canvas;
    this.keys=new Set(); this.edgeKeys=new Set(); this.mouseDown={l:false,r:false,m:false}; this.edgeMouse={l:false,r:false,m:false};
    this.onScopeWheel=null;
    this.onScopePinch=null;
    this.aimDir=new THREE.Vector3(0,0,-1);
    this.rawAimDir=new THREE.Vector3(0,0,-1);
    this.aimUp=new THREE.Vector3(0,1,0);
    this.aimYaw=0; this.aimPitch=0;
    this.freeYaw=0; this.freePitch=0.05; this.freeLook=false; this.freeDX=0; this.freeDY=0;
    this.hangarMode=true; this.hangarDrag=false; this.altFree=false;
    this.flatAim=false; // true когда птица сидит или открыт режим стрельбы — 0 наклона горизонта!
    this.fov=86; this.combatFov=86; this.joy={x:0,y:0,active:false}; this.touchBtn={};
    this.pinchDist=0; this.pointers=new Map();
    this.isTouch=typeof window!=='undefined'&&(('ontouchstart' in window)||(navigator.maxTouchPoints>0));
    this.mouseX=window.innerWidth/2; this.mouseY=window.innerHeight/2;
    this.virtX=0; this.virtY=0;
    this.cursorSteer=false;
    this._prevClientX=null; this._prevClientY=null; this.hasAbs=false;
    this.onAnyInteract=null;

    document.addEventListener('pointerlockchange',()=>{
      const locked=document.pointerLockElement===canvas;
      this._prevClientX=null;this._prevClientY=null;
      if(locked){this.cursorSteer=false;this.virtX*=0.35;this.virtY*=0.35;}
    });
    const resetWindowInput=()=>{
      this.keys.clear();this.edgeKeys.clear();this.freeLook=false;this.altFree=false;
      this.mouseDown.l=false;this.mouseDown.r=false;this.mouseDown.m=false;this.hangarDrag=false;
      this._prevClientX=null;this._prevClientY=null;this.cursorSteer=false;this.virtX=0;this.virtY=0;
    };
    window.addEventListener('blur',resetWindowInput);
    window.addEventListener('focus',resetWindowInput);
    document.addEventListener('visibilitychange',()=>{if(document.hidden||!document.hidden)resetWindowInput();});

    window.addEventListener('keydown',e=>{
      if(e.code==='AltLeft'||e.code==='AltRight'){
        this.altFree=true;
        if(!this.hangarMode)e.preventDefault?.();
      }
      if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
      if(!this.keys.has(e.code)) this.edgeKeys.add(e.code);
      this.keys.add(e.code);
      if(e.code==='KeyC') this.freeLook=true;
      if(this.onAnyInteract)this.onAnyInteract();
      if(['Space','KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Tab'].includes(e.code)&&!this.hangarMode) e.preventDefault?.();
    });
    window.addEventListener('keyup',e=>{
      this.keys.delete(e.code);
      if(e.code==='AltLeft'||e.code==='AltRight'){
        this.altFree=this.keys.has('AltLeft')||this.keys.has('AltRight');
        if(!this.hangarMode)e.preventDefault?.();
      }
      if(e.code==='KeyC'&&!this.touchBtn.look) this.freeLook=false;
    });
    window.addEventListener('blur',()=>{
      this.keys.clear();this.edgeKeys.clear();this.freeLook=false;this.altFree=false;
      this.mouseDown.l=false;this.mouseDown.r=false;this.mouseDown.m=false;this.hangarDrag=false;
      this._prevClientX=null;this._prevClientY=null;this.cursorSteer=false;
    });
    window.addEventListener('mousemove',e=>{
      this.mouseX=e.clientX; this.mouseY=e.clientY; this.hasAbs=true;
      if(this._prevClientX===null){this._prevClientX=e.clientX;this._prevClientY=e.clientY;}
      const locked=document.pointerLockElement===canvas;
      let dx=e.movementX||0, dy=e.movementY||0;

      if(this.hangarMode){
        if(!locked&&dx===0&&dy===0&&this._prevClientX!==null){dx=e.clientX-this._prevClientX;dy=e.clientY-this._prevClientY;}
        this._prevClientX=e.clientX;this._prevClientY=e.clientY;
        if(this.hangarDrag){
          this.aimYaw+=dx*0.006;
          this.aimPitch=clamp(this.aimPitch-dy*0.005,-1.2,1.2);
        }
        return;
      }
      if(e.altKey||this.altFree||this.keys.has('AltLeft')||this.keys.has('AltRight')){
        this.altFree=true;this._prevClientX=e.clientX;this._prevClientY=e.clientY;
        return;
      }
      this.altFree=false;
      const isFree=this.freeLook||this.keys.has('KeyC')||this.touchBtn.look===true;
      if(isFree){
        if(!locked&&dx===0&&dy===0&&this._prevClientX!==null){dx=e.clientX-this._prevClientX;dy=e.clientY-this._prevClientY;}
        this._prevClientX=e.clientX;this._prevClientY=e.clientY;
        this.freeDX+=dx;this.freeDY+=dy;return;
      }

      if(locked){
        // Бесконечное наведение без стенок при PointerLock: прямое вращение без застревания на краю виртуального круга!
        this.cursorSteer=false;
        const zoomScale=clamp((this.combatFov||86)/86,0.12,1.0);
        const sens=0.0023*zoomScale;
        this.rotateAim(dx*sens,-dy*sens);
        const R=0.55;
        let nx=this.virtX+dx*0.0014*zoomScale, ny=this.virtY-dy*0.0014*zoomScale;
        const len=Math.hypot(nx,ny);
        if(len>R&&len>1e-6){nx*=R/len;ny*=R/len;}
        this.virtX=nx;this.virtY=ny;
      }else if(this.flatAim){
        // На земле или в режиме стрельбы (как плавный осмотр) без PointerLock: прямое плавное панорамирование по дельте мыши — БЕЗ самопроизвольного дрейфа/тряски!
        this.cursorSteer=false;
        if(this._prevClientX!==null){
          const cdx=e.clientX-this._prevClientX, cdy=e.clientY-this._prevClientY;
          const zoomScale=clamp((this.combatFov||86)/86,0.12,1.0);
          this.rotateAim(cdx*0.0032*zoomScale,-cdy*0.0030*zoomScale);
        }
        this._prevClientX=e.clientX;this._prevClientY=e.clientY;
        this.virtX*=0.5;this.virtY*=0.5;
      }else{
        // Без PointerLock в полёте: честный виртуальный руль War Thunder с мягкой мёртвой зоной 12%
        this.cursorSteer=true;
        const W=Math.max(320,window.innerWidth),H=Math.max(240,window.innerHeight);
        const scale=Math.min(W,H)*0.34;
        let vx=(e.clientX-W*0.5)/scale*0.55;
        let vy=-(e.clientY-H*0.5)/scale*0.55;
        const len=Math.hypot(vx,vy),R=0.55;
        if(len>R&&len>1e-6){vx*=R/len;vy*=R/len;}
        this.virtX=vx;this.virtY=vy;
        if(this._prevClientX!==null){
          const cdx=e.clientX-this._prevClientX,cdy=e.clientY-this._prevClientY;
          const zoomScale=clamp((this.combatFov||86)/86,0.12,1.0);
          this.rotateAim(cdx*0.0018*zoomScale,-cdy*0.0018*zoomScale);
        }
        this._prevClientX=e.clientX;this._prevClientY=e.clientY;
      }
    });
    window.addEventListener('mousedown',e=>{
      if(this.hangarMode&&e.target!==canvas)return;
      if(e.target&&(e.target.closest&&e.target.closest('button,.modal,.hud-ico-btn,#weapon-chip,#combat-dock,#call-modal')))return;
      if(e.button===0){this.mouseDown.l=true;this.edgeMouse.l=true;if(this.hangarMode)this.hangarDrag=true;}
      if(e.button===1){e.preventDefault();this.mouseDown.m=true;this.edgeMouse.m=true;}
      if(e.button===2){this.mouseDown.r=true;this.edgeMouse.r=true;}
      // После возврата из другого окна любой клик по игре мгновенно возвращает PointerLock и мышь!
      if(!navigator.webdriver&&!this.hangarMode&&!this.altFree&&document.pointerLockElement!==canvas&&!(this.pointers&&this.pointers.size)){
        try{const pr=canvas.requestPointerLock();if(pr&&pr.catch)pr.catch(()=>{});}catch(_){}
      }
      if(this.onAnyInteract)this.onAnyInteract();
    });
    window.addEventListener('mouseup',e=>{
      if(e.button===0){this.mouseDown.l=false;this.hangarDrag=false;}
      if(e.button===1)this.mouseDown.m=false;
      if(e.button===2)this.mouseDown.r=false;
    });
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    window.addEventListener('wheel',e=>{
      if(this.hangarMode&&e.target!==canvas)return;
      if(!this.hangarMode&&this.onScopeWheel&&this.onScopeWheel(Math.sign(e.deltaY)))return;
      const minFov=this.hangarMode?34:58;
      this.fov=clamp(this.fov+Math.sign(e.deltaY)*4,minFov,110);
    },{passive:true});
    canvas.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse')return;
      this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(this.pointers.size===2){const p=[...this.pointers.values()];this.pinchDist=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);}
    });
    canvas.addEventListener('pointermove',e=>{
      if(!this.pointers.has(e.pointerId))return;
      const prev=this.pointers.get(e.pointerId);
      const dx=e.clientX-prev.x, dy=e.clientY-prev.y;
      this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(this.pointers.size===2){
        const p=[...this.pointers.values()];const d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
        if(this.pinchDist>0){
          const delta=d-this.pinchDist;
          if(!this.hangarMode&&this.onScopePinch&&this.onScopePinch(delta)){/* handled by optical scope */}
          else this.fov=clamp(this.fov-delta*0.12,this.hangarMode?34:58,110);
        }
        this.pinchDist=d;
      }else if(e.pointerType==='touch'){
        const isFree=this.freeLook||this.keys.has('KeyC')||this.touchBtn.look===true;
        if(isFree){this.freeDX+=dx*1.4;this.freeDY+=dy*1.4;}
        else{
          const zoomScale=clamp((this.combatFov||86)/86,0.18,1.0);
          if(this.hangarMode){this.aimYaw+=dx*0.006;this.aimPitch=clamp(this.aimPitch-dy*0.005,-1.2,1.2);}
          else if(this.flatAim){this.rotateAim(dx*0.0055*zoomScale,-dy*0.0052*zoomScale);}
          else this.moveAimVirtual(dx*0.0055*zoomScale,-dy*0.0055*zoomScale);
        }
      }
    });
    const up=e=>{this.pointers.delete(e.pointerId);if(this.pointers.size<2)this.pinchDist=0;};
    window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  }
  moveAimVirtual(yawDelta,pitchDelta){
    const R=0.55;
    const ox=this.virtX,oy=this.virtY;
    let nx=ox+yawDelta,ny=oy+pitchDelta;
    const len=Math.hypot(nx,ny);
    if(len>R&&len>1e-6){nx*=R/len;ny*=R/len;}
    this.virtX=nx;this.virtY=ny;
    this.rotateAim(nx-ox,ny-oy);
  }
  rotateAim(yawDelta,pitchDelta){
    if(Math.abs(yawDelta)<1e-8&&Math.abs(pitchDelta)<1e-8)return;
    if(this.flatAim){
      // На земле и в режиме стрельбы — всегда строгий ровный горизонт (как плавный осмотр, без завала крена)!
      this.aimUp.set(0,1,0);
      this.syncEuler();
      this.aimYaw+=yawDelta;
      this.aimPitch=clamp(this.aimPitch+pitchDelta,-1.38,1.38);
      const cp=Math.cos(this.aimPitch);
      this.rawAimDir.set(Math.sin(this.aimYaw)*cp,Math.sin(this.aimPitch),-Math.cos(this.aimYaw)*cp).normalize();
      return;
    }
    _qYaw.setFromAxisAngle(this.aimUp,-yawDelta);
    this.rawAimDir.applyQuaternion(_qYaw).normalize();
    _right.crossVectors(this.rawAimDir,this.aimUp);
    if(_right.lengthSq()>1e-6){
      _right.normalize();
      _qPit.setFromAxisAngle(_right,pitchDelta);
      this.rawAimDir.applyQuaternion(_qPit).normalize();
      this.aimUp.applyQuaternion(_qPit).normalize();
    }
    this.syncEuler();
  }
  stepAim(dt,stabilize=true,grounded=false){
    this.flatAim=!!grounded;
    if(this.altFree||this.freeLook||grounded){const dk=Math.exp(-8*dt);this.virtX*=dk;this.virtY*=dk;}
    if(!this.hangarMode&&!this.altFree&&!this.freeLook){
      const kYaw=(this.keys.has('ArrowRight')?1:0)-(this.keys.has('ArrowLeft')?1:0);
      const kPit=(this.keys.has('ArrowUp')?1:0)-(this.keys.has('ArrowDown')?1:0);
      if(kYaw!==0||kPit!==0){
        const zScale=clamp((this.combatFov||86)/86,0.2,1.0);
        this.rotateAim(kYaw*2.2*zScale*dt,kPit*1.9*zScale*dt);
      }
      const vLen=Math.hypot(this.virtX,this.virtY),vMax=0.55;
      if(this.cursorSteer&&!grounded){
        if(vLen>0.08){
          const dead=0.08;
          const f=clamp((vLen-dead)/(vMax-dead),0,1);
          const zScale=clamp((this.combatFov||86)/86,0.18,1.0);
          const rate=2.4*Math.pow(f,1.15)*zScale*dt;
          this.rotateAim((this.virtX/vLen)*rate,(this.virtY/vLen)*rate*0.9);
        }
      }else if(!grounded){
        this.virtX*=Math.exp(-2.8*dt);
        this.virtY*=Math.exp(-2.8*dt);
      }
    }
    if(grounded){
      this.aimUp.set(0,1,0);
    }else if(stabilize){
      if(Math.abs(this.rawAimDir.y)<0.93){
        _tUp.copy(_UP).addScaledVector(this.rawAimDir,-this.rawAimDir.dot(_UP));
        if(_tUp.lengthSq()>1e-4){
          _tUp.normalize();
          const invK=this.aimUp.dot(_UP)<0?1.6:3.2;
          this.aimUp.lerp(_tUp,1-Math.exp(-invK*dt)).normalize();
        }
      }
    }
    this.aimDir.lerp(this.rawAimDir,1-Math.exp(-36*dt)).normalize();
    this.syncEuler();
  }
  syncEuler(){
    const d=this.rawAimDir;
    this.aimYaw=Math.atan2(d.x,-d.z);
    this.aimPitch=Math.asin(clamp(d.y,-1,1));
  }
  down(code){return this.keys.has(code)||this.touchBtn[code]===true;}
  consumeEdge(code){
    if(this.edgeKeys.has(code)){this.edgeKeys.delete(code);return true;}
    return false;
  }
  clearEdges(){this.edgeKeys.clear();}
  pressedBtn(name){return this.touchBtn[name]===true;}
  consumeFree(){
    const dx=this.freeDX,dy=this.freeDY;this.freeDX=0;this.freeDY=0;return[dx,dy];
  }
  setAim(yaw,pitch){
    this.aimYaw=yaw;this.aimPitch=pitch;this.virtX=0;this.virtY=0;
    const p=clamp(pitch,-1.54,1.54);
    this.rawAimDir.set(Math.sin(yaw)*Math.cos(p),Math.sin(p),-Math.cos(yaw)*Math.cos(p)).normalize();
    this.aimDir.copy(this.rawAimDir);
    if(this.flatAim){this.aimUp.set(0,1,0);return;}
    _right.set(Math.cos(yaw),0,Math.sin(yaw));
    this.aimUp.crossVectors(_right,this.rawAimDir).normalize();
    if(this.aimUp.lengthSq()<0.1)this.aimUp.set(0,1,0);
  }
  setAimDir(dir,up){
    this.rawAimDir.copy(dir).normalize();this.virtX=0;this.virtY=0;
    this.aimDir.copy(this.rawAimDir);
    if(up&&up.lengthSq()>0.1&&!this.flatAim)this.aimUp.copy(up).normalize();
    else this.aimUp.set(0,1,0);
    this.syncEuler();
  }
}
export const KEYMAP={throttle:'KeyW',brake:'KeyS',rollL:'KeyA',rollR:'KeyD',boost:'ShiftLeft',jump:'Space',land:'Space',look:'KeyC',spec:'KeyF',ult:'KeyG',lock:'KeyR',radar:'KeyR',dive:'KeyX',bombSight:'KeyB',talon:'KeyK',flare:'KeyT',map:'KeyM',help:'KeyH',weaponMode:'KeyH',pause:'Escape',weapon:'KeyV',sensor:'KeyY'};
