import * as THREE from 'three';
import { clamp, wrapAngle } from './MathUtils.js';
// Управление v2.0: War Thunder круг 360° БЕЗ упора в край экрана (PointerLock + виртуальный руль от центра без стенок), C — осмотр, Alt — свободный курсор.
const _right=new THREE.Vector3(),_qYaw=new THREE.Quaternion(),_qPit=new THREE.Quaternion(),_UP=new THREE.Vector3(0,1,0),_tUp=new THREE.Vector3();

export class Input{
  constructor(canvas){
    this.canvas=canvas;
    this.keys=new Set(); this.edgeKeys=new Set(); this.mouseDown={l:false,r:false,m:false}; this.edgeMouse={l:false,r:false,m:false};
    this.onScopeWheel=null;
    this.aimDir=new THREE.Vector3(0,0,-1);
    this.rawAimDir=new THREE.Vector3(0,0,-1);
    this.aimUp=new THREE.Vector3(0,1,0);
    this.aimYaw=0; this.aimPitch=0;
    this.freeYaw=0; this.freePitch=0.05; this.freeLook=false; this.freeDX=0; this.freeDY=0;
    this.hangarMode=true; this.hangarDrag=false; this.altFree=false;
    this.fov=86; this.combatFov=86; this.joy={x:0,y:0,active:false}; this.touchThrottle=null; this.touchLookActive=false; this.touchBtn={};
    this.pinchDist=0; this.pointers=new Map();
    this.mouseX=window.innerWidth/2; this.mouseY=window.innerHeight/2;
    this.virtX=0; this.virtY=0; // WT-виртуальный курсор (-0.55..0.55)
    this.cursorSteer=false;     // true когда без PointerLock ведём виртуальным рулём от центра экрана
    this._prevClientX=null; this._prevClientY=null; this.hasAbs=false;
    this.onAnyInteract=null;

    document.addEventListener('pointerlockchange',()=>{
      const locked=document.pointerLockElement===canvas;
      if(locked){this.cursorSteer=false;this._prevClientX=null;this._prevClientY=null;}
    });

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
      this.keys.clear();this.edgeKeys.clear();this.freeLook=false;this.touchLookActive=false;this.altFree=false;
      this.mouseDown.l=false;this.mouseDown.r=false;this.mouseDown.m=false;this.hangarDrag=false;
      this._prevClientX=null;this._prevClientY=null;this.cursorSteer=false;
    });
    window.addEventListener('mousemove',e=>{
      this.mouseX=e.clientX; this.mouseY=e.clientY; this.hasAbs=true;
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
        // Бесконечное наведение без стенок при активном PointerLock
        this.cursorSteer=false;
        const zoomScale=clamp((this.combatFov||86)/86,0.12,1.0);
        this.moveAimVirtual(dx*0.0024*zoomScale,-dy*0.0024*zoomScale);
      }else{
        // Без PointerLock (окно/Alt-возврат/headless): честный War Thunder виртуальный руль от центра экрана.
        // Курсор у края экрана продолжает плавно крутить птицу бесконечно — ноль упора в край!
        this.cursorSteer=true;
        const W=Math.max(320,window.innerWidth),H=Math.max(240,window.innerHeight);
        const scale=Math.min(W,H)*0.34;
        let vx=(e.clientX-W*0.5)/scale*0.55;
        let vy=-(e.clientY-H*0.5)/scale*0.55;
        const len=Math.hypot(vx,vy),R=0.55;
        if(len>R&&len>1e-6){vx*=R/len;vy*=R/len;}
        this.virtX=vx;this.virtY=vy;
        // Малый мгновенный отклик на микродвижение, но основной разворот — в stepAim
        if(this._prevClientX!==null){
          const cdx=e.clientX-this._prevClientX,cdy=e.clientY-this._prevClientY;
          const zoomScale=clamp((this.combatFov||86)/86,0.12,1.0);
          this.rotateAim(cdx*0.0014*zoomScale,-cdy*0.0014*zoomScale);
        }
        this._prevClientX=e.clientX;this._prevClientY=e.clientY;
      }
    });
    canvas.addEventListener('mousedown',e=>{
      if(e.button===0){this.mouseDown.l=true;this.edgeMouse.l=true;if(this.hangarMode)this.hangarDrag=true;}
      if(e.button===1){e.preventDefault();this.mouseDown.m=true;this.edgeMouse.m=true;}
      if(e.button===2){this.mouseDown.r=true;this.edgeMouse.r=true;}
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
      const minFov=this.hangarMode?34:55;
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
        if(this.pinchDist>0) this.fov=clamp(this.fov-(d-this.pinchDist)*0.12,this.hangarMode?34:55,110);
        this.pinchDist=d;
      }else if(e.pointerType==='touch'){
        const isFree=this.freeLook||this.keys.has('KeyC')||this.touchBtn.look===true;
        if(isFree){this.freeDX+=dx*1.4;this.freeDY+=dy*1.4;}
        else{
          const zoomScale=clamp((this.combatFov||86)/86,0.18,1.0);
          if(this.hangarMode){this.aimYaw+=dx*0.006;this.aimPitch=clamp(this.aimPitch-dy*0.005,-1.2,1.2);}
          else this.moveAimVirtual(dx*0.0052*zoomScale,-dy*0.0052*zoomScale);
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
    if(this.altFree||this.freeLook){const dk=Math.exp(-6*dt);this.virtX*=dk;this.virtY*=dk;}
    if(!this.hangarMode&&!this.altFree&&!this.freeLook){
      const kYaw=(this.keys.has('ArrowRight')?1:0)-(this.keys.has('ArrowLeft')?1:0);
      const kPit=(this.keys.has('ArrowUp')?1:0)-(this.keys.has('ArrowDown')?1:0);
      if(kYaw!==0||kPit!==0){
        const zScale=clamp((this.combatFov||86)/86,0.2,1.0);
        this.rotateAim(kYaw*2.1*zScale*dt,kPit*1.8*zScale*dt);
      }
      if(!grounded&&this.joy.active){
        const zScale=clamp((this.combatFov||86)/86,0.18,1.0);
        this.rotateAim(this.joy.x*1.75*zScale*dt,-this.joy.y*1.45*zScale*dt);
      }
      const vLen=Math.hypot(this.virtX,this.virtY),vMax=0.55;
      if(this.cursorSteer){
        // Режим без PointerLock: пропорциональное руление за кружком (мёртвая зона 0.06, полная скорость до края)
        if(vLen>0.06){
          const dead=0.06;
          const f=clamp((vLen-dead)/(vMax-dead),0,1);
          const zScale=clamp((this.combatFov||86)/86,0.18,1.0);
          const rate=2.15*Math.pow(f,1.15)*zScale*dt;
          this.rotateAim((this.virtX/vLen)*rate,(this.virtY/vLen)*rate*0.9);
        }
      }else{
        // В PointerLock: у границы кружка WT (вне 78% радиуса) продолжается плавный вираж,
        // а внутри свободной зоны смещение плавно подтягивается к носу при покое мыши
        if(vLen>vMax*0.80){
          const f=clamp((vLen/vMax-0.80)/0.20,0,1);
          const zScale=clamp((this.combatFov||86)/86,0.18,1.0);
          this.rotateAim((this.virtX/vLen)*f*1.85*zScale*dt,(this.virtY/vLen)*f*1.6*zScale*dt);
        }
      }
    }
    // Плавная стабилизация aimUp к горизонту земли (всегда кроме вертикального пика петли — не застревает вверх ногами!)
    if(grounded){
      this.aimUp.set(0,1,0);
    }else if(stabilize){
      if(Math.abs(this.rawAimDir.y)<0.93){
        _tUp.copy(_UP).addScaledVector(this.rawAimDir,-this.rawAimDir.dot(_UP));
        if(_tUp.lengthSq()>1e-4){
          _tUp.normalize();
          const invK=this.aimUp.dot(_UP)<0?1.2:2.6;
          this.aimUp.lerp(_tUp,1-Math.exp(-invK*dt)).normalize();
        }
      }
    }
    this.aimDir.lerp(this.rawAimDir,1-Math.exp(-15*dt)).normalize();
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
    _right.set(Math.cos(yaw),0,Math.sin(yaw));
    this.aimUp.crossVectors(_right,this.rawAimDir).normalize();
    if(this.aimUp.lengthSq()<0.1)this.aimUp.set(0,1,0);
  }
  setAimDir(dir,up){
    this.rawAimDir.copy(dir).normalize();this.virtX=0;this.virtY=0;
    this.aimDir.copy(this.rawAimDir);
    if(up&&up.lengthSq()>0.1)this.aimUp.copy(up).normalize();
    else this.aimUp.set(0,1,0);
    this.syncEuler();
  }
}
export const KEYMAP={throttle:'KeyW',brake:'KeyS',rollL:'KeyA',rollR:'KeyD',boost:'ShiftLeft',jump:'Space',land:'KeyF',look:'KeyC',spec:'KeyQ',ult:'KeyE',lock:'KeyR',radar:'KeyR',dive:'KeyX',bombSight:'KeyB',talon:'KeyK',flare:'KeyG',map:'KeyM',help:'KeyH',weaponMode:'KeyH',pause:'Escape',weapon:'KeyV'};
