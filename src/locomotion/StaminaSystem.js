import { clamp } from '../engine/MathUtils.js';
export class StaminaSystem{
  constructor(spec){this.wings=100;this.legs=100;this.adren=30;this.blackout=0;this.gLoad=1;this.spec=spec;}
  update(dt,{boost,flapping,grounded,walking,sprinting,gForce=1}){
    this.gLoad=gForce;
    const highG=Math.max(0,gForce-2.6);
    const wingDrain=boost?28:(flapping?5.5:1.0)+highG*4.5;
    const regen=grounded?(walking?2:16):(boost?0:5.5);
    this.wings=clamp(this.wings-wingDrain*dt+regen*dt*(this.spec.cls==='ground'?0.6:1),0,100);
    // При низких крыльях + рывке на Shift или перегрузке G — блэкаут (темнеет в глазах)
    if(!grounded&&((boost&&this.wings<22)||highG>1.2||(this.wings<8&&flapping))){
      const strain=(boost&&this.wings<22?0.58:0)+highG*0.32;
      this.blackout=clamp(this.blackout+strain*dt,0,1);
    }else{
      this.blackout=clamp(this.blackout-dt*(grounded?0.65:0.35),0,1);
    }
    const legDrain=walking?(sprinting?16:6):0;
    this.legs=clamp(this.legs-legDrain*dt+(grounded&&!walking?18*dt:flapping?2*dt:0),0,100);
    this.adren=clamp(this.adren,0,100);
  }
  gainAdren(x){this.adren=clamp(this.adren+x,0,100);}
  spendUlt(){if(this.adren>=100){this.adren=0;return true;}return false;}
  canBoost(){return this.wings>2;}
}
