import { clamp } from '../engine/MathUtils.js';
export class StaminaSystem{
  constructor(spec){
    this.wings=100;this.legs=100;this.adren=30;
    this.blackout=0;this.glocT=0;this.gLoad=1;this.spec=spec;
  }
  update(dt,{boost,flapping,grounded,walking,sprinting,gForce=1,speedKmh=0}){
    this.gLoad=gForce;
    // Реальная перегрузка только от жёсткого виража/пике на скорости (>= 6.8G и >= 165 км/ч), без ложных тревог на взлёте!
    const gExcess=(grounded||speedKmh<165)?0:Math.max(0,gForce-6.8);
    const highSpeed=speedKmh>230;
    const wingDrain=(boost?18:(flapping?4.6:0.8))+gExcess*3.8;
    const regen=grounded?(walking?2:16):(boost?0:6.0);
    this.wings=clamp(this.wings-wingDrain*dt+regen*dt*(this.spec.cls==='ground'?0.6:1),0,100);

    // Критический блэкаут (GLOC): только при длительной жесткой перегрузке на высокой скорости!
    if(!grounded&&gExcess>0.2&&(highSpeed||gForce>=7.6)){
      const strain=gExcess*(highSpeed?0.28:0.18);
      this.blackout=clamp(this.blackout+strain*dt,0,1);
      if(this.blackout>=0.92&&this.glocT<=0){
        this.glocT=2.2;
      }
    }else{
      this.blackout=clamp(this.blackout-dt*(grounded?0.9:0.55),0,1);
    }
    if(this.glocT>0){
      this.glocT=Math.max(0,this.glocT-dt);
      this.blackout=Math.max(this.blackout,clamp(this.glocT/1.6,0.45,1));
    }

    const legDrain=walking?(sprinting?16:6):0;
    this.legs=clamp(this.legs-legDrain*dt+(grounded&&!walking?18*dt:flapping?2*dt:0),0,100);
    this.adren=clamp(this.adren,0,100);
  }
  gainAdren(x){this.adren=clamp(this.adren+x,0,100);}
  spendUlt(){if(this.adren>=100){this.adren=0;return true;}return false;}
  canBoost(){return this.wings>2&&this.glocT<=0;}
}
