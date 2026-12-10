import { clamp } from '../engine/MathUtils.js';
import { portraitSVG } from './Portraits.js';
import { LG_ICONS } from './LiquidIcons.js';
import { WORLD_RADIUS } from '../world/World.js';
const $=id=>document.getElementById(id);

const HI={
  thr:'<svg viewBox="0 0 24 24" width="13" height="13"><path d="M13 2L6 13h5l-2 9 9-12h-6z" fill="currentColor"/></svg>',
  spd:'<svg viewBox="0 0 24 24" width="13" height="13"><path d="M4 16a8 8 0 1 1 16 0" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 16l4.5-6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  alt:'<svg viewBox="0 0 24 24" width="13" height="13"><path d="M3 19L9 8l4 6 3-4 5 9z" fill="currentColor"/></svg>',
  hp:'<svg viewBox="0 0 24 24" width="13" height="13"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" fill="currentColor"/></svg>',
  wing:'<svg viewBox="0 0 24 24" width="13" height="13"><path d="M3 14Q12 4 21 6Q14 13 8 18z" fill="currentColor"/></svg>',
  leg:'<svg viewBox="0 0 24 24" width="13" height="13"><path d="M9 4v9l4 6M9 13l-4 6M13 19l4 2" stroke="currentColor" stroke-width="2.1" fill="none" stroke-linecap="round"/></svg>',
  adren:'<svg viewBox="0 0 24 24" width="13" height="13"><path d="M12 2l2.6 6.2L21 9l-5 4.3L17.5 20 12 16.5 6.5 20 8 13.3 3 9l6.4-.8z" fill="currentColor"/></svg>',
  obj:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 3l9 9-9 9-9-9z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/></svg>',
  wep:'<svg viewBox="0 0 24 24" width="13" height="13"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5" stroke="currentColor" stroke-width="2"/></svg>'
};

const CALL_SPEAKER_NAME={
  prigozhin:'Е. ПРИГОЖИН · ПЕРВЫЙ',
  utkin:'Д. УТКИН · ДЕВЯТЫЙ',
  lotus:'А. ЕЛИЗАРОВ · ЛОТОС-1',
  vks:'В. БОНДАРЕВ · БОРТ-101',
  surovikin:'С. СУРОВИКИН · ЗАКАТ-ЮГ',
  admiral:'А. ВИТКО · СЕВАСТОПОЛЬ-1',
  teplinsky:'М. ТЕПЛИНСКИЙ · БУРЯ-ВДВ',
  magyar:'Р. БРОВДИ «МАДЯР» · 414-Й БПС',
  africa:'Ю.-Б. ЕВКУРОВ · САХЕЛЬ-1',
  tuareg:'ИЯД АГ ГАЛИ · JNIM',
  hq:'ЦУП · ВЫШКА-1',
  wingman:'ВЕДОМЫЙ · БОРТ-2',
  isis:'АШ-ШИШАНИ · РАККА-7'
};

export class HUD{
  constructor(input,cameras){
    this.input=input;this.cameras=cameras;
    this.floats=[];this.onButton=null;this.onCycleWeapon=null;this.onCycleRocket=null;
    this.onCallChoice=null;
    this._joyPid=null;this._swipePid=null;this._swipeLast={x:0,y:0};
    this._radioTimer=null;this._hmTimer=null;
    this.build();
  }
  el(tag,id,cls,parent,text){
    const e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;if(text)e.textContent=text;
    (parent||document.body).appendChild(e);return e;
  }
  build(){
    // Верх слева: позывной + резерв жизней + телеметрия + ветер
    const tl=this.el('div','hud-top-left');
    const tele=this.el('div','telemetry','glass',tl);
    tele.innerHTML=`
      <div class="call-top-row"><div id="callsign">—</div><span id="lives-chip" title="Резервные возрождения в операции">♥♥♥</span></div>
      <div class="tele-row"><span class="tele-ico" title="Тяга">${HI.thr}</span><div class="thr-track"><div id="thr-fill"></div></div><span class="tele-val sm" id="t-throttle">0%</span></div>
      <div class="tele-metrics">
        <div class="tm-item" title="Скорость"><span class="tele-ico">${HI.spd}</span><span class="tele-val" id="t-speed">0</span><span class="tele-unit">КМ/Ч</span></div>
        <div class="tm-item" title="Высота"><span class="tele-ico">${HI.alt}</span><span class="tele-val" id="t-alt">0</span><span class="tele-unit">М</span></div>
      </div>
      <div class="wind-row" id="wind-chip" title="Ветер: против ветра быстрее набор высоты, по ветру — скорость">
        <span class="wind-stage"><span class="wind-arrow-3d" id="wind-arrow"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 2L18 14h-4v8h-4v-8H6z" fill="currentColor"/></svg></span></span>
        <span id="wind-spd">6 М/С</span>
        <span class="wind-tag" id="wind-tag">БОК</span>
      </div>`;

    // Верх центр: компас + цель + стелс + угроза ПВО/ракет
    const tc=this.el('div','hud-top-center');
    const comp=this.el('div','compass','glass',tc);
    comp.innerHTML=`<div id="compass-strip"></div><div id="compass-needle"></div>`;
    this.el('div','objective-line','glass',tc,'');
    const pillsRow=this.el('div','hud-pills-row','',tc);
    const sp=this.el('div','stealth-pill','glass',pillsRow,'СКРЫТНО');sp.style.display='none';
    const threat=this.el('div','threat-pill','glass',pillsRow,'');threat.style.display='none';

    // Карточка радиоэфира — под телеметрией слева, никогда не пересекается с баннерами центра
    const rc=this.el('div','radio-comm','glass',tl);
    rc.innerHTML=`<div class="rc-port" id="rc-port"></div><div class="rc-body"><div class="rc-head"><span id="rc-speaker">ШТАБ</span><span class="rc-led"><i></i>ЭФИР</span></div><div id="rc-text"></div></div>`;

    // Верх справа: fps + карта + пауза + босс + killfeed + радар
    const tr=this.el('div','hud-top-right');
    const _mmWrap=this.el('div','minimap-wrap','glass lg-panel');_mmWrap.innerHTML='<canvas id="minimap" width="240" height="240"></canvas><div class="mm-lbl">ТАКТИКА · РАДАР</div>';
    const fps=this.el('div','fps-chip','glass lg-pill',tr);
    fps.innerHTML=`<b id="fps-val">60</b> FPS <button id="hud-map-btn" class="hud-ico-btn" title="Карта [M]" aria-label="Карта">${LG_ICONS.map(15)}</button><button id="hud-pause-btn" class="hud-ico-btn" title="Пауза [Esc]" aria-label="Пауза">${LG_ICONS.pause(15)}</button>`;
    $('hud-map-btn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(this.onMapToggle)this.onMapToggle();});
    $('hud-pause-btn').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(this.onPause)this.onPause();});
    const boss=this.el('div','boss-bar','glass',tr);boss.style.display='none';
    boss.innerHTML=`<div class="boss-name" id="boss-name">БОСС</div><div class="boss-track"><div id="boss-fill"></div></div>`;
    this.el('div','killfeed','',tr);
    const rp=this.el('div','radar-panel','glass',tr);rp.style.display='none';
    rp.innerHTML=`<div class="radar-head"><span>РАДАР · R</span><span id="radar-cd"></span></div><div id="radar-list"></div>`;

    // Прицельная зона (оружие, ракетный ГСН-MFD, бомбоприцел, Q/E способности)
    const aim=this.el('div','aim-wrap');
    const bv=this.el('div','blackout-veil','',aim);
    bv.innerHTML=`<div class="bw" id="blackout-warn">ПЕРЕГРУЗКА</div>`;
    this.el('div','border-warn','border-warn',aim,'⚠ ГРАНИЦА РАЙОНА — РАЗВЕРНИТЕСЬ В ЗОНУ БОЯ');
    this.el('div','seeker-boxes','',aim);
    this.el('div','aim-circle','',aim);
    this.el('div','nose-cross','',aim);
    const hm=this.el('div','hitmarker','',aim);
    hm.innerHTML=`<svg viewBox="0 0 48 48" width="48" height="48"><path d="M9 9l10 10M39 9l-10 10M9 39l10-10M39 39l-10-10" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>`;
    this.el('div','lead-dot','',aim);
    this.el('div','lock-box','',aim);
    const optics=this.el('div','optics-hud','',aim);
    optics.innerHTML=`<div class="opt-vignette"></div><svg class="opt-svg" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid meet"></svg><div class="opt-meta"><span id="opt-mode">ОПТИКА</span><span id="opt-zoom">×1.0</span><span id="opt-flir">ТВП ВЫКЛ</span></div>`;
    const smfd=this.el('div','seeker-mfd','glass',aim);
    smfd.innerHTML=`<div class="sm-head"><span id="sm-rocket">РАКЕТА</span><span class="sm-role" id="sm-role">A/A</span></div><div id="sm-status">ПКМ — LOCK · X — A/A / A/G</div>`;
    const ahud=this.el('div','ability-hud','',aim);
    ahud.innerHTML=`<svg class="ab-svg" viewBox="0 0 400 400"></svg><div class="ab-card glass"><div id="ab-title"></div><div id="ab-hint"></div></div>`;
    const tm=this.el('div','target-marker','',aim);
    tm.innerHTML=`<div class="diamond"></div><div class="t-dist" id="t-dist">0 М</div>`;
    this.el('div','edge-arrow','',aim);
    this.el('div','dmg-layer','',aim);
    this.el('div','land-ring-hint','glass',aim,'[F] ПОСАДКА');
    const banner=this.el('div','banner');
    banner.innerHTML=`<div id="banner-main"></div><div id="banner-sub"></div>`;

    // Окно входящего тактического звонка при посадке на точке
    const cm=this.el('div','call-modal','glass');
    cm.innerHTML=`
      <div class="cm-head"><span class="cm-ring"></span><span id="cm-title">ВХОДЯЩИЙ ВЫЗОВ ПО РАЦИИ</span></div>
      <div class="cm-body">
        <div id="cm-port"></div>
        <div id="cm-q"></div>
      </div>
      <div class="cm-actions">
        <button class="btn primary" id="cm-opt-a"><kbd>1</kbd><span id="cm-a-txt"></span></button>
        <button class="btn" id="cm-opt-b"><kbd>2</kbd><span id="cm-b-txt"></span></button>
      </div>`;
    $('cm-opt-a').addEventListener('click',()=>this.onCallChoice&&this.onCallChoice('A'));
    $('cm-opt-b').addEventListener('click',()=>this.onCallChoice&&this.onCallChoice('B'));

    // Низ слева: виталы
    const bl=this.el('div','hud-bottom-left');
    const vit=this.el('div','vitals','glass',bl);
    vit.innerHTML=`
      <div class="vital-row hp-row" title="Прочность"><span class="v-ico">${HI.hp}</span><div class="hp-track"><div id="hp-fill" style="width:100%"></div></div><span class="tele-val sm" id="t-hp">100%</span></div>
      <div class="vital-row" title="Крылья"><span class="v-ico">${HI.wing}</span><div class="vital-track"><div class="vital-fill" id="v-wings" style="width:100%"></div></div></div>
      <div class="vital-row" title="Лапы"><span class="v-ico">${HI.leg}</span><div class="vital-track"><div class="vital-fill" id="v-legs" style="width:100%"></div></div></div>
      <div class="vital-row" title="Адреналин (G)"><span class="v-ico">${HI.adren}</span><div class="vital-track"><div class="vital-fill" id="v-adren" style="width:30%"></div></div></div>`;

    // Низ справа: пушка + ракета + тактические кнопки (БЕЗ ДРОНОВ) + радио
    const br=this.el('div','hud-bottom-right');
    const wep=this.el('div','weapon-chip','glass lg-pill',br);
    wep.title='Переключить оружие (Z / клик)';
    wep.innerHTML=`<span class="wep-ico">${LG_ICONS.gun(15)}</span><span id="wep-name">—</span><span class="wkind" id="wep-kind"></span><span class="wkey">[Z]</span><button type="button" class="wep-rkt-pill" id="wep-rkt-pill" title="Сменить ракету В-В/В-З (X / тап)">В-В</button><span class="wflares" id="wep-flares" title="ЛТЦ (G)">ЛТЦ 8</span>`;
    wep.addEventListener('pointerdown',e=>{
      e.preventDefault();e.stopPropagation();
      if(e.target?.closest('#wep-rkt-pill')){if(this.onCycleRocket)this.onCycleRocket();}
      else if(this.onCycleWeapon)this.onCycleWeapon();
    });

    const dock=this.el('div','combat-dock','',br);
    dock.innerHTML=`
      <button class="btn cdock-btn" id="cd-rocket" title="Сменить тип ракет (X · В-В / В-З)"><kbd>X</kbd><span id="cd-rkt-lbl">РАКЕТА</span></button>
      <button class="btn cdock-btn" id="cd-bomb" title="Бомбовый прицел (B · с упреждением и зумом)"><kbd>B</kbd><span>БОМБ</span></button>
      <button class="btn cdock-btn" id="cd-spec" title="Прицел спец-способности (F)"><kbd>F</kbd><span id="cd-spec-lbl">СПЕЦ</span></button>
      <button class="btn cdock-btn" id="cd-ult" title="Прицел ульты (G)"><kbd>G</kbd><span id="cd-ult-lbl">УЛЬТ</span></button>`;
    $('cd-rocket').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(this.onCycleRocket)this.onCycleRocket();});
    $('cd-bomb').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();this.press('bombSight',true);setTimeout(()=>this.press('bombSight',false),60);});
    $('cd-spec').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();this.press('spec',true);setTimeout(()=>this.press('spec',false),60);});
    $('cd-ult').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();this.press('ult',true);setTimeout(()=>this.press('ult',false),60);});

    // Тактическая карта
    const tm2=this.el('div','tacmap','glass');
    tm2.innerHTML=`<canvas id="tacCanvas" width="600" height="440"></canvas>`;

    const hud=this.el('div','hud');
    for(const id of['hud-top-left','hud-top-center','hud-top-right','hud-bottom-left','hud-bottom-right','aim-wrap','banner','tacmap','call-modal'])hud.appendChild($(id));
    hud.id='hud';hud.style.display='none';
    this.root=hud;
    this.buildTouch();
  }

  buildTouch(){
    const ui=this.el('div','touch-ui');
    this._padPtrs=new Map();this._padPinchDist=0;

    // Центральная сенсорная зона: 1 палец — наведение/обзор, 2 пальца — непрерывный зум в прицеле
    const pad=this.el('div','touch-aim-pad','',ui);
    pad.addEventListener('pointerdown',e=>{
      if(e.target!==pad)return;
      this._padPtrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(this._padPtrs.size===1){
        this._swipePid=e.pointerId;
        this._swipeLast={x:e.clientX,y:e.clientY};
      }else if(this._padPtrs.size===2){
        this._swipePid=null;
        const pts=[...this._padPtrs.values()];
        this._padPinchDist=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
      }
      try{pad.setPointerCapture(e.pointerId);}catch(_){}
    });
    pad.addEventListener('pointermove',e=>{
      if(!this._padPtrs.has(e.pointerId))return;
      this._padPtrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if(this._padPtrs.size===2){
        const pts=[...this._padPtrs.values()];
        const d=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);
        if(this._padPinchDist>0&&this.onPinchZoom)this.onPinchZoom(d-this._padPinchDist);
        this._padPinchDist=d;
        return;
      }
      if(this._swipePid!==e.pointerId)return;
      const dx=e.clientX-this._swipeLast.x,dy=e.clientY-this._swipeLast.y;
      this._swipeLast={x:e.clientX,y:e.clientY};
      if(this.input.freeLook){this.input.freeDX+=dx*1.4;this.input.freeDY+=dy*1.4;}
      else{
        const zScale=Math.max(0.18,Math.min(1,(this.input.combatFov||86)/86));
        this.input.rotateAim(dx*0.0046*zScale,-dy*0.0046*zScale);
      }
    });
    const endSwipe=e=>{
      this._padPtrs.delete(e.pointerId);
      if(this._padPtrs.size<2)this._padPinchDist=0;
      if(this._swipePid===e.pointerId)this._swipePid=null;
    };
    pad.addEventListener('pointerup',endSwipe);pad.addEventListener('pointercancel',endSwipe);

    // Верхняя компактная панель утилит (1-тап ОСМ + РЛС)
    const topUtils=this.el('div','touch-top-utils','',ui);
    const addLgBtn=(name,ico,lbl,cls,parent)=>{
      const b=this.el('button','tbtn-'+name,'tbtn lg-glass '+cls,parent);
      b.innerHTML=`<span class="tb-ico">${ico}</span><span class="tb-lbl">${lbl}</span>`;
      const activePids=new Set();
      const down=e=>{e.preventDefault();e.stopPropagation();activePids.add(e.pointerId);b.classList.add('held');this.press(name,true);};
      const up=e=>{activePids.delete(e.pointerId);if(!activePids.size){b.classList.remove('held');this.press(name,false);}};
      b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);
      b.addEventListener('pointerleave',up);b.addEventListener('pointercancel',up);
      b.addEventListener('contextmenu',e=>e.preventDefault());
      return b;
    };
    addLgBtn('look',LG_ICONS.look(17),'ОСМ','util-pill',topUtils);
    addLgBtn('radar',LG_ICONS.radar(17),'РЛС','util-pill',topUtils);

    // Левая зона большого пальца: стик хода/тяги + единая умная кнопка над стиком (ВЗЛЁТ / ФОРС + ПОСАД)
    const leftZone=this.el('div','touch-left-zone','',ui);
    const leftPills=this.el('div','touch-left-pills','',leftZone);
    addLgBtn('jump',LG_ICONS.takeoff(18),'ВЗЛЁТ','flight-pill',leftPills);
    addLgBtn('boost',LG_ICONS.boost(18),'ФОРС','flight-pill',leftPills);
    addLgBtn('land',LG_ICONS.land(18),'ПОСАД','flight-pill',leftPills);

    const joy=this.el('div','joy-base','',leftZone);this.el('div','joy-nub','',joy);
    const nub=$('joy-nub');
    const setJoy=(cx,cy)=>{
      const r=joy.getBoundingClientRect();
      let dx=(cx-(r.left+r.width/2))/(r.width/2),dy=(cy-(r.top+r.height/2))/(r.height/2);
      const len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len;}
      this.input.joy.x=dx;this.input.joy.y=dy;this.input.joy.active=true;
      nub.style.transform=`translate(calc(-50% + ${dx*30}px),calc(-50% + ${dy*30}px))`;
    };
    joy.addEventListener('pointerdown',e=>{
      e.preventDefault();e.stopPropagation();
      this._joyPid=e.pointerId;
      try{joy.setPointerCapture(e.pointerId);}catch(_){}
      setJoy(e.clientX,e.clientY);
    });
    joy.addEventListener('pointermove',e=>{
      if(this._joyPid===e.pointerId||(this.input.joy.active&&this._joyPid===null))setJoy(e.clientX,e.clientY);
    });
    const endJoy=e=>{
      if(e&&this._joyPid!==null&&e.pointerId!==this._joyPid)return;
      this._joyPid=null;
      this.input.joy.x=0;this.input.joy.y=0;this.input.joy.active=false;
      nub.style.transform='translate(-50%,-50%)';
    };
    joy.addEventListener('pointerup',endJoy);joy.addEventListener('pointercancel',endJoy);

    // Контекстная панель оптики — появляется НАД триггером ТОЛЬКО в режиме оружия [H] / бомбоприцеле [B]
    const optBar=this.el('div','touch-optics-bar','glass lg-pill',ui);
    addLgBtn('optZoom',LG_ICONS.scope(16),'ОПТ','opt-mini lbl',optBar);
    addLgBtn('zoomOut',LG_ICONS.zoomOut(16),'','opt-mini',optBar);
    this.el('span','to-zoom-lbl','opt-zread',optBar,'×1.0');
    addLgBtn('zoomIn',LG_ICONS.zoomIn(16),'','opt-mini',optBar);
    addLgBtn('flir',LG_ICONS.flir(16),'FLIR','opt-mini lbl',optBar);
    addLgBtn('xmiss',LG_ICONS.rocket(16),'A/A','opt-mini lbl',optBar);

    // Эргономичная дуга справа (компактная раскладка без вылета за нижний край)
    const wrap=this.el('div','touch-btns','',ui);
    const arc=[
      ['spec',LG_ICONS.spec(18),'СПЕЦ','mid',16,34],
      ['ult',LG_ICONS.ult(18),'УЛЬТ','mid',68,14],
      ['flare',LG_ICONS.flare(16),'ЛТЦ','small',120,4],
      ['lock',LG_ICONS.lock(18),'LOCK','mid',56,66],
      ['cancel',LG_ICONS.cancel(18),'ОТМ','mid danger-btn',56,66],
      ['scope',LG_ICONS.weaponMode(19),'ОРУЖ','mid',6,86],
      ['bombSight',LG_ICONS.bomb(17),'БОМБ','small',118,48],
      ['talon',LG_ICONS.talon(16),'КОГТ','small',54,118],
      ['fire',LG_ICONS.fire(26),'ОГОНЬ','big',104,92]
    ];
    for(const [name,ico,lbl,cls,x,y] of arc){
      const b=addLgBtn(name,ico,lbl,cls,wrap);
      b.style.left=x+'px';b.style.top=y+'px';
    }
  }
  setTouchContext({grounded,inWater,altAbove,hasRocket,weaponCount,flares,weaponMode,bombSight,scopeOn,abilityAim,canSprint,speed,flirOn,sensorMode,lookToggle,zoomLabel,rocketRole,allowedBtns}){
    const allow=k=>!allowedBtns||allowedBtns.has(k);
    const show=(id,cond)=>{const e=$('tbtn-'+id);if(e)e.style.display=(cond&&allow(id))?'flex':'none';};
    show('jump',grounded||inWater);
    show('boost',(!grounded&&!inWater)||canSprint);
    show('land',!grounded&&!inWater&&altAbove<85);
    show('bombSight',!grounded&&!abilityAim);
    show('lock',hasRocket&&!abilityAim);
    show('cancel',!!abilityAim);
    show('flare',!grounded&&(flares||0)>0);
    show('talon',grounded||altAbove<38);
    show('scope',!abilityAim);
    show('fire',true);
    show('spec',!abilityAim);
    show('ult',!abilityAim);
    show('radar',true);
    show('look',true);
    show('xmiss',hasRocket&&(weaponMode||bombSight));
    show('flir',weaponMode||bombSight);
    show('optZoom',weaponMode||bombSight);
    show('zoomIn',weaponMode||bombSight);
    show('zoomOut',weaponMode||bombSight);
    const ob=$('touch-optics-bar');
    if(ob)ob.style.display=((weaponMode||bombSight)&&(allow('optZoom')||allow('xmiss')||allow('flir')||allow('zoomIn')))?'flex':'none';
    const zl=$('to-zoom-lbl');if(zl&&zoomLabel)zl.textContent=scopeOn?zoomLabel:'×1.0';
    const setLbl=(id,txt)=>{const e=$('tbtn-'+id)?.querySelector('.tb-lbl');if(e)e.textContent=txt;};
    setLbl('fire',bombSight?'СБРОС':abilityAim?'ЗАЛП':'ОГОНЬ');
    $('tbtn-scope')?.classList.toggle('active',!!weaponMode);
    $('tbtn-optZoom')?.classList.toggle('active',!!scopeOn);
    $('tbtn-bombSight')?.classList.toggle('active',!!bombSight);
    $('tbtn-flir')?.classList.toggle('active',!!flirOn||(sensorMode&&sensorMode!=='off'));
    if(sensorMode)setLbl('flir',{off:'FLIR',flir:'ТВП',nvg:'ПНВ',awx:'ВСЕП'}[sensorMode]||'FLIR');
    $('tbtn-look')?.classList.toggle('active',!!lookToggle);
    setLbl('look',lookToggle?'ВОЗВР':'ОСМ');
    if(rocketRole)setLbl('xmiss',rocketRole);
    const wr=$('wep-rkt-pill');
    if(wr){wr.style.display=hasRocket?'inline-flex':'none';if(rocketRole)wr.textContent=rocketRole;}
  }

  press(name,down){
    this.input.touchBtn[name]=down;
    if(this.onButton)this.onButton(name,down);
  }
  show(on){this.root.style.display=on?'grid':'none';document.body.classList.toggle('hud-on',on);}
  setCallsign(text,facShort,facColor){
    const c=$('callsign');c.innerHTML=`${text} <span class="faction-tag" style="color:${facColor}">· ${facShort}</span>`;
  }
  setLives(lives,max=3){
    const e=$('lives-chip');if(!e)return;
    let s='';for(let i=0;i<max;i++)s+=i<lives?'♥':'♡';
    e.textContent=s;e.classList.toggle('low',lives<=1);
  }
  setStealth(show,alerted){
    const e=$('stealth-pill');if(!e)return;
    e.style.display=show?'inline-flex':'none';
    if(!show)return;
    e.textContent=alerted?'! ТРЕВОГА СЕКТОРА':'СКРЫТНЫЙ ЗАХОД';
    e.classList.toggle('alert',!!alerted);
  }
  setCombatDock({rocketLabel,rocketRole,bombActive,specReady,ultReady,aimSlot,flirOn,sensorMode}){
    const rl=$('cd-rkt-lbl');if(rl)rl.textContent=(rocketLabel||'РАКЕТА').slice(0,9)+'·'+rocketRole;
    $('cd-bomb')?.classList.toggle('active',!!bombActive);
    $('cd-spec')?.classList.toggle('ready',!!specReady);
    $('cd-spec')?.classList.toggle('aim',aimSlot==='spec');
    $('cd-ult')?.classList.toggle('ready',!!ultReady);
    $('cd-ult')?.classList.toggle('aim',aimSlot==='ult');
    $('tbtn-bombSight')?.classList.toggle('active',!!bombActive);
    $('tbtn-flir')?.classList.toggle('active',!!flirOn||(sensorMode&&sensorMode!=='off'));
    if(sensorMode){const fl=$('tbtn-flir')?.querySelector('.tb-lbl');if(fl)fl.textContent={off:'FLIR',flir:'ТВП',nvg:'ПНВ',awx:'ВСЕП'}[sensorMode]||'FLIR';}
    const xm=$('tbtn-xmiss')?.querySelector('.tb-lbl');if(xm&&rocketRole)xm.textContent=rocketRole;
  }
  showRadioComm({speaker,text,dur=3.5}){
    const box=$('radio-comm');if(!box)return;
    $('rc-port').innerHTML=portraitSVG(speaker||'hq',44);
    $('rc-speaker').textContent=CALL_SPEAKER_NAME[speaker]||speaker||'РАЦИЯ';
    $('rc-text').textContent=text;
    box.classList.add('on');
    clearTimeout(this._radioTimer);
    this._radioTimer=setTimeout(()=>box.classList.remove('on'),Math.max(2400,dur*1000+600));
  }
  showTacticalCall(ev){
    const m=$('call-modal');if(!m)return;
    $('cm-title').textContent=ev.title||'ВХОДЯЩИЙ ВЫЗОВ';
    $('cm-port').innerHTML=portraitSVG(ev.speaker||'hq',64);
    $('cm-q').textContent=ev.question||'';
    $('cm-a-txt').textContent=ev.optA.label;
    $('cm-b-txt').textContent=ev.optB.label;
    m.classList.add('on');
  }
  hideTacticalCall(){$('call-modal')?.classList.remove('on');}
  setObjective(html){$('objective-line').innerHTML=`<span class="obj-ico">${HI.obj}</span><span>${html}</span>`;}
  setWeapon(name,kind){$('wep-name').textContent=name;$('wep-kind').textContent='· '+kind;}
  showHitmarker(crit=false){
    const h=$('hitmarker');if(!h)return;
    h.classList.remove('on','crit');void h.offsetWidth;
    h.classList.add('on');if(crit)h.classList.add('crit');
    clearTimeout(this._hmTimer);
    this._hmTimer=setTimeout(()=>h.classList.remove('on','crit'),320);
  }

  // Прицел оружия + бомбоприцел: строго свой стиль на каждый класс/вид!
  setScopeHud(on,kind,zoomLabel='×1.0',flirOn=false,opts={}){
    const el=$('optics-hud');if(!el)return;
    const grounded=!!opts.grounded,bombMode=!!opts.bombMode,rocketMode=!!opts.rocketMode,rocketRole=opts.rocketRole||'',rocketName=opts.rocketName||'',sensorMode=opts.sensorMode||(flirOn?'flir':'off');
    el.classList.toggle('on',!!on);
    el.classList.toggle('flir',!!flirOn);
    document.body.classList.toggle('flir-active',!!flirOn&&!!on);

    const smfd=$('seeker-mfd');
    if(smfd){
      const showMfd=(rocketMode||kind==='atgm'||kind==='missile'||kind==='arh'||kind==='swarm'||kind==='rocket')&&!bombMode;
      smfd.classList.toggle('on',!!showMfd);
      if(showMfd){
        $('sm-rocket').textContent=rocketName||kind.toUpperCase();
        const roleEl=$('sm-role');
        roleEl.textContent=rocketRole==='air'?'A/A · В-В':rocketRole==='ground'?'A/G · В-З':'УНИВЕРС.';
        roleEl.className='sm-role '+rocketRole;
        $('sm-status').textContent=opts.lockName?`LOCKED: ${opts.lockName} · ЛКМ — ПУСК`:`SEEKER READY (${rocketRole==='air'?'A/A ВОЗДУХ':rocketRole==='ground'?'A/G ЗЕМЛЯ/МОРЕ':'ВСЕ'}) · ПКМ LOCK · X`;
      }
    }
    if(!on)return;

    const svg=el.querySelector('.opt-svg');
    const isRailOrSlug=kind==='slug'||kind==='rail';
    const isAtgm=kind==='atgm';
    const isSeeker=kind==='missile'||kind==='arh'||kind==='swarm'||kind==='rocket';
    const isBallistic=bombMode||kind==='bomb'||kind==='cluster'||kind==='mine';
    const isRapid=kind==='rapid';
    const isBurst=kind==='burst';
    const isSensor=kind==='emp'||kind==='seed';
    const isHolo=kind==='flak';

    let inner='';
    let modeTitle='';

    if(bombMode){
      // Специальный БОМБОВЫЙ ПРИЦЕЛ [B]: надирная шкала выравнивания, угол сноса, баллистическая лестница
      modeTitle='БОМБОВЫЙ ПРИЦЕЛ · ГОРИЗОНТАЛЬНЫЙ ПОЛЁТ [A/D]';
      inner=`
        <circle cx="200" cy="200" r="158" fill="none" stroke="rgba(255,212,77,.42)" stroke-width="1.5" stroke-dasharray="14 8"/>
        <circle cx="200" cy="200" r="96" fill="none" stroke="rgba(255,212,77,.65)" stroke-width="1.4"/>
        <path d="M55 200h68M277 200h68M200 44v68M200 288v68" stroke="rgba(255,220,110,.88)" stroke-width="2"/>
        <path d="M126 178l12-12h124l12 12M126 222l12 12h124l12-12" fill="none" stroke="rgba(255,190,60,.65)" stroke-width="1.4"/>
        <circle cx="200" cy="200" r="10" fill="none" stroke="#ffd24d" stroke-width="2.2"/>
        <circle cx="200" cy="200" r="3" fill="#ff5a3c"/>
        ${[1,2,3,4].map(i=>`<path d="M${200-i*14} ${200+i*24}h${i*28}" stroke="rgba(255,215,90,.72)" stroke-width="1.6" stroke-dasharray="4 3"/>`).join('')}
        <text x="200" y="34" text-anchor="middle" fill="#ffd24d" font-size="11" font-family="monospace">СБРОС [ЛКМ / B — ВЫХОД]</text>`;
    }else if(isRailOrSlug){
      if(grounded){
        // ПОЛНАЯ СНАЙПЕРСКАЯ ОПТИКА — ТОЛЬКО С ЗЕМЛИ / КРЫШИ!
        modeTitle='СНАЙПЕРСКАЯ ОПТИКА (НА ЗЕМЛЕ · СТРЕЛЬБА С ТОЧКИ)';
        inner=`<circle cx="200" cy="200" r="174" fill="none" stroke="rgba(120,255,190,.68)" stroke-width="2.2"/>
          <circle cx="200" cy="200" r="134" fill="none" stroke="rgba(120,255,190,.28)" stroke-width="1" stroke-dasharray="4 5"/>
          <path d="M26 200h132M242 200h132M200 26v132M200 242v132" stroke="rgba(150,255,200,.95)" stroke-width="2.2"/>
          ${[-5,-4,-3,-2,-1,1,2,3,4,5].map(i=>`<circle cx="${200+i*22}" cy="200" r="2.2" fill="#96ffc8"/><circle cx="200" cy="${200+i*22}" r="2.2" fill="#96ffc8"/>`).join('')}
          <path d="M188 200h24M200 188v24" stroke="#ff3b30" stroke-width="1.8"/>
          <path d="M192 214l8 12 8-12" fill="none" stroke="#ff4d4d" stroke-width="1.8"/>
          <path d="M96 312h208" stroke="rgba(150,255,200,.5)" stroke-width="1" stroke-dasharray="6 4"/>
          <text x="200" y="334" text-anchor="middle" fill="#96ffc8" font-size="10.5" font-family="monospace">СТАБИЛИЗИРОВАНО · КРИТ ×2.5</text>`;
      }else{
        // В воздухе рельса/лом — только открытый лёгкий коллиматор!
        modeTitle='РЕЛЬСА В ПОЛЁТЕ (ПОЛНАЯ ОПТИКА ×10 — ПОСЛЕ ПОСАДКИ)';
        inner=`<circle cx="200" cy="200" r="108" fill="none" stroke="rgba(110,220,255,.45)" stroke-width="1.4" stroke-dasharray="10 8"/>
          <path d="M126 200h48M226 200h48M200 126v48M200 226v48" stroke="rgba(130,235,255,.85)" stroke-width="1.6"/>
          <circle cx="200" cy="200" r="4" fill="#3aff9c"/>
          <text x="200" y="346" text-anchor="middle" fill="#ffd24d" font-size="10.5" font-family="monospace">СЯДЬТЕ [F] ДЛЯ СНАЙПЕРСКОГО ПРИЦЕЛА ×10</text>`;
      }
    }else if(isAtgm){
      modeTitle='ПТУР · ЛАЗЕРНАЯ НАВОДКА [В-З]';
      inner=`<rect x="88" y="88" width="224" height="224" rx="8" fill="none" stroke="rgba(255,180,80,.62)" stroke-width="1.7" stroke-dasharray="18 8"/>
        <rect x="140" y="140" width="120" height="120" rx="4" fill="none" stroke="rgba(255,180,80,.35)" stroke-width="1"/>
        <path d="M58 200h112M230 200h112M200 58v112M200 230v112" stroke="rgba(255,205,120,.92)" stroke-width="1.8"/>
        <circle cx="200" cy="200" r="6" fill="none" stroke="#ffb35c" stroke-width="2"/>
        <circle cx="200" cy="200" r="2.5" fill="#3aff9c"/>`;
    }else if(isSeeker){
      modeTitle=`ГСН РАКЕТ (${rocketRole==='air'?'ВОЗДУХ-ВОЗДУХ':'ВОЗДУХ-ЗЕМЛЯ'})`;
      inner=`<circle cx="200" cy="200" r="154" fill="none" stroke="rgba(90,210,255,.55)" stroke-width="1.6" stroke-dasharray="24 10"/>
        <circle cx="200" cy="200" r="98" fill="none" stroke="rgba(90,210,255,.35)" stroke-width="1"/>
        <circle cx="200" cy="200" r="54" fill="none" stroke="rgba(255,120,85,.82)" stroke-width="1.7" stroke-dasharray="9 6"/>
        <path d="M116 128l-18-18M284 128l18-18M116 272l-18 18M284 272l18 18" stroke="rgba(130,235,255,.95)" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M166 200h26M208 200h26M200 166v26M200 208v26" stroke="#fff" stroke-width="1.8"/>
        <circle cx="200" cy="200" r="3.5" fill="#ff7855"/>`;
    }else if(isBallistic){
      modeTitle='БАЛЛИСТИЧЕСКИЙ ПРИЦЕЛ (ГРАНАТЫ/КАССЕТЫ)';
      inner=`<path d="M200 68v72M200 260v72M68 200h72M260 200h72" stroke="rgba(255,210,130,.9)" stroke-width="1.8"/>
        <circle cx="200" cy="200" r="10" fill="none" stroke="#ffd98a" stroke-width="1.8"/>
        ${[1,2,3,4].map(i=>`<path d="M${200-i*16} ${200+i*26}h${i*32}" stroke="rgba(255,210,130,.75)" stroke-width="1.6" stroke-dasharray="5 4"/>`).join('')}`;
    }else if(isHolo){
      modeTitle='ЗЕНИТНАЯ ГОЛОГРАММА ФЛАКА';
      inner=`<circle cx="200" cy="200" r="118" fill="none" stroke="rgba(120,255,230,.65)" stroke-width="1.6" stroke-dasharray="3 9"/>
        <path d="M200 146l54 54-54 54-54-54z" fill="none" stroke="rgba(120,255,230,.85)" stroke-width="1.8"/>
        <circle cx="200" cy="200" r="24" fill="rgba(120,255,230,.12)" stroke="rgba(120,255,230,.9)" stroke-width="1.5"/>
        <path d="M124 200h38M238 200h38M200 124v38M200 238v38" stroke="rgba(120,255,230,.9)" stroke-width="1.6"/>`;
    }else if(isRapid){
      modeTitle='РОТОРНЫЙ ПРИЦЕЛ 20 ММ';
      inner=`<circle cx="200" cy="200" r="88" fill="none" stroke="rgba(130,255,180,.55)" stroke-width="1.5"/>
        ${[0,120,240].map(a=>{const r=a*Math.PI/180;return `<line x1="${200+Math.cos(r)*36}" y1="${200+Math.sin(r)*36}" x2="${200+Math.cos(r)*88}" y2="${200+Math.sin(r)*88}" stroke="#7effb2" stroke-width="2"/>`;}).join('')}
        <circle cx="200" cy="200" r="5" fill="#7effb2"/>`;
    }else if(isBurst){
      modeTitle='АВТОПУШКА 23 ММ · БАЛЛИСТИЧЕСКАЯ СЕТКА';
      inner=`<rect x="132" y="132" width="136" height="136" fill="none" stroke="rgba(255,160,90,.42)" stroke-width="1.2"/>
        <path d="M110 200h62M228 200h62M200 110v62M200 228v62" stroke="rgba(255,185,110,.9)" stroke-width="1.8"/>
        <path d="M188 214l12-14 12 14" fill="none" stroke="#ff9a3c" stroke-width="2"/>`;
    }else if(isSensor){
      modeTitle='РЭБ / СЕНСОРНЫЙ КОНТУР';
      inner=`<circle cx="200" cy="200" r="132" fill="none" stroke="rgba(190,160,255,.55)" stroke-width="1.4" stroke-dasharray="4 7"/>
        <path d="M200 96l90 52v104l-90 52-90-52V148z" fill="none" stroke="rgba(190,160,255,.45)" stroke-width="1.4"/>
        <path d="M152 200h24M224 200h24M200 152v24M200 224v24" stroke="#d8c4ff" stroke-width="1.7"/>
        <circle cx="200" cy="200" r="4" fill="#c9a8ff"/>`;
    }else{
      modeTitle='КОЛЛИМАТОР';
      inner=`<circle cx="200" cy="200" r="96" fill="none" stroke="rgba(130,255,180,.5)" stroke-width="1.4"/>
        <path d="M132 200h38M230 200h38M200 132v38M200 230v38" stroke="rgba(130,255,180,.85)" stroke-width="1.6"/>
        <circle cx="200" cy="200" r="5" fill="#ff3b30"/>`;
    }
    svg.innerHTML=inner;
    $('opt-mode').textContent=modeTitle;
    $('opt-zoom').textContent=zoomLabel;
    const _sensLbl={off:'НОРМ · [Y] СЕНСОРЫ · [КОЛЕСО/V] ЗУМ',flir:'ТВП WHITE-HOT [Y]',nvg:'ПНВ · НОЧНОЕ ЗРЕНИЕ [Y]',awx:'ВСЕПОГОДНЫЙ · ТУМАН/ДОЖДЬ/СНЕГ [Y]'}[sensorMode]||'НОРМ · [Y] СЕНСОРЫ';
    $('opt-flir').textContent=_sensLbl;
    el.classList.toggle('nvg',sensorMode==='nvg');
    el.classList.toggle('awx',sensorMode==='awx');
  }

  // Прицел КАЖДОЙ способности [Q] и [E] (разные фигуры, цвета и 3D-маркер)
  setAbilityHud(info){
    const el=$('ability-hud');if(!el)return;
    el.classList.toggle('on',!!info);
    if(!info)return;
    const svg=el.querySelector('.ab-svg');
    const col=info.color||'#ffd24d';
    const m=info.mode||'';
    let shapes='';
    if(m.includes('artillery')||m.includes('barrage')||m.includes('carpet')||m.includes('spot')){
      shapes=`<circle cx="200" cy="200" r="144" fill="none" stroke="${col}" stroke-width="2" stroke-dasharray="14 8"/>
        <circle cx="200" cy="200" r="76" fill="none" stroke="${col}" stroke-width="1.5"/>
        <path d="M200 36v58M200 306v58M36 200h58M306 200h58" stroke="${col}" stroke-width="2.2"/>
        <path d="M180 180l40 40M220 180l-40 40" stroke="${col}" stroke-width="1.8"/>`;
    }else if(m.includes('emp')){
      shapes=`<polygon points="200,52 328,126 328,274 200,348 72,274 72,126" fill="none" stroke="${col}" stroke-width="2"/>
        <circle cx="200" cy="200" r="95" fill="none" stroke="${col}" stroke-width="1.5" stroke-dasharray="4 6"/>
        <path d="M164 200l26-26 20 26 26-26" fill="none" stroke="#fff" stroke-width="2.2"/>`;
    }else if(m.includes('salvo')||m.includes('harpoon')||m.includes('flir')){
      shapes=`<rect x="84" y="84" width="232" height="232" rx="10" fill="none" stroke="${col}" stroke-width="1.8" stroke-dasharray="22 10"/>
        <path d="M200 100v40M200 260v40M100 200h40M260 200h40" stroke="${col}" stroke-width="2.2"/>
        <circle cx="200" cy="200" r="22" fill="none" stroke="#fff" stroke-width="1.8"/>`;
    }else{
      shapes=`<path d="M90 250L200 76L310 250" fill="none" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="200" cy="200" r="64" fill="none" stroke="${col}" stroke-width="1.5" stroke-dasharray="10 8"/>
        <circle cx="200" cy="200" r="5" fill="#fff"/>`;
    }
    svg.innerHTML=shapes;
    $('ab-title').textContent=info.label||'ПРИЦЕЛ СПОСОБНОСТИ';
    $('ab-title').style.color=col;
    $('ab-hint').textContent=info.hint||'Наведите и подтвердите · C — свободный обзор · ПКМ — отмена';
  }

  // Рамки целей ГСН: чёткие угловые скобки, с индикацией LOCKED и точным русским типом техники/птицы
  renderSeekerBoxes(items){
    const box=$('seeker-boxes');if(!box)return;
    if(!items||!items.length){box.innerHTML='';return;}
    box.innerHTML=items.map(it=>{
      const cls=it.valid?'sb-item valid '+(it.air?'air':'gnd'):'sb-item invalid';
      return `<div class="${cls}${it.locked?' locked':''}" style="left:${it.x}px;top:${it.y}px"><span class="sb-tag">${it.locked?'LOCK · ':''}${it.tag}</span><span class="sb-d">${Math.round(it.dist)} м</span></div>`;
    }).join('');
  }

  killfeed(killer,victim,color='#ffb35c'){
    const f=$('killfeed');const d=document.createElement('div');d.className='kf';
    d.innerHTML=`<span class="k" style="color:${color}">${killer}</span> ▸ ${victim}`;
    f.appendChild(d);
    while(f.children.length>3)f.removeChild(f.firstChild);
    setTimeout(()=>{if(d.parentNode)d.remove();},4200);
  }
  banner(main,sub='',dur=2600){
    $('banner-main').textContent=main;$('banner-sub').textContent=sub;
    if(dur>0)setTimeout(()=>{if($('banner-main').textContent===main){$('banner-main').textContent='';$('banner-sub').textContent='';}},dur);
  }
  addFloat(x,y,text,color='#ffd98a',big=false){
    const d=document.createElement('div');d.className='dmg-num';d.textContent=text;
    d.style.left=x+'px';d.style.top=y+'px';d.style.color=color;d.style.fontSize=big?'24px':'16px';
    $('dmg-layer').appendChild(d);
    this.floats.push({el:d,t:0});
  }
  updateFloats(dt){
    for(let i=this.floats.length-1;i>=0;i--){
      const f=this.floats[i];f.t+=dt;
      f.el.style.top=(parseFloat(f.el.style.top)-dt*46)+'px';
      f.el.style.opacity=String(1-f.t/0.85);
      if(f.t>0.85){f.el.remove();this.floats.splice(i,1);}
    }
  }
  setBoss(name,frac,showBoss){
    const b=$('boss-bar');b.style.display=showBoss?'block':'none';
    if(showBoss){$('boss-name').textContent=name;$('boss-fill').style.width=(clamp(frac,0,1)*100)+'%';}
  }
  showRadar(list,cdLeft){
    const rp=$('radar-panel');if(!rp)return;
    rp.style.display='block';
    $('radar-cd').textContent=cdLeft>0?`КД ${Math.ceil(cdLeft)} С`:'ГОТОВ';
    const dirWord=a=>{const d=((a*180/Math.PI)%360+360)%360;return d<22.5||d>=337.5?'ВПЕРЁД':d<67.5?'ВПЕРЁД-ПРАВО':d<112.5?'ПРАВО':d<157.5?'НАЗАД-ПРАВО':d<202.5?'НАЗАД':d<247.5?'НАЗАД-ЛЕВО':d<292.5?'ЛЕВО':'ВПЕРЁД-ЛЕВО';};
    $('radar-list').innerHTML=list.length?list.map(t=>`<div class="radar-row"><span class="radar-dot"></span><span class="radar-name">${t.name}</span><span class="radar-dist">${Math.round(t.dist)} М</span><span class="radar-dir">${dirWord(t.angle)}</span></div>`).join(''):'<div class="radar-row empty">ЦЕЛЕЙ В РАДИУСЕ НЕТ</div>';
  }
  hideRadar(){$('radar-panel').style.display='none';}
  update(s,dt){
    const thr=Math.round(s.throttle*100);
    $('t-throttle').textContent=s.boost?'ФОРС':thr+'%';
    const tf=$('thr-fill');tf.style.width=(s.boost?100:thr)+'%';tf.classList.toggle('boost',!!s.boost);
    const sp=$('t-speed');sp.textContent=Math.round(s.speedKmh);
    sp.classList.toggle('stall',!!s.stall);sp.classList.toggle('hyper',!!s.hyper);
    $('t-alt').textContent=Math.round(Math.max(0,s.alt));
    $('t-hp').textContent=Math.max(0,Math.round(s.hp/s.maxHp*100))+'%';
    $('hp-fill').style.width=clamp(s.hp/s.maxHp*100,0,100)+'%';
    $('v-wings').style.width=s.stamina.wings+'%';
    $('v-legs').style.width=s.stamina.legs+'%';
    const adrenEl=$('v-adren');
    adrenEl.style.width=s.stamina.adren+'%';
    adrenEl.classList.toggle('ready',s.stamina.adren>=100);
    $('fps-val').textContent=Math.round(s.fps);
    const wf=$('wep-flares');
    if(wf&&s.maxFlares!==undefined){
      wf.textContent=`ЛТЦ ${s.flares}/${s.maxFlares}`;
      wf.classList.toggle('empty',s.flares<=0);
    }
    const th=$('threat-pill');
    if(th){
      if(s.threat){
        th.style.display='inline-flex';
        th.textContent=s.threat.aa
          ?`! RWR: ЗСУ «ШИЛКА» · ${Math.round(s.threat.dist)} М · КРЕН [A/D] / НИЖЕ`
          :`! ${s.threat.ir?'ПУСК ИК-РАКЕТЫ':'ПУСК ЗУР'} · ${Math.round(s.threat.dist)} М${s.threat.ir&&s.flares>0?' · ЛТЦ [T]':' · ОТВОРОТ!'}`;
      }else th.style.display='none';
    }
    const bwEl=$('border-warn');
    if(bwEl&&s.borderWarn!==undefined){
      const _bwOn=s.borderWarn>0.15||(s.borderT||0)>0.3;
      bwEl.style.display=_bwOn?'block':'none';
      if(_bwOn){
        const _left=Math.max(0,8-(s.borderT||0));
        bwEl.textContent='ГРАНИЦА РАЙОНА · РАЗВЕРНИТЕСЬ · '+_left.toFixed(1)+' с';
      }
    }
    const bv=$('blackout-veil'),bw=$('blackout-warn');
    if(bv&&s.blackout!==undefined){
      const b=clamp(s.blackout,0,1);
      bv.style.opacity=b>0.04?String(clamp(b*0.96,0,0.96)):'0';
      if(bw){
        bw.style.display=b>0.38?'block':'none';
        bw.textContent=s.gloc?'ПЕРЕГРУЗКА · ПОТЕРЯ УПРАВЛЕНИЯ':'ПЕРЕГРУЗКА';
      }
    }
    const wa=$('wind-arrow'),ws=$('wind-spd'),wt=$('wind-tag');
    if(wa&&s.windSpd!==undefined){
      const deg3d=Math.round((s.windRelAngle||0)*180/Math.PI);
      wa.style.transform=`perspective(90px) rotateX(42deg) rotateZ(${deg3d}deg)`;
      ws.textContent=Math.round(s.windSpd)+' М/С';
      if(s.headwind>2.0){wt.textContent='ВСТРЕЧ ↑ПОДЪЁМ';wt.className='wind-tag up';}
      else if(s.headwind<-2.0){wt.textContent='ПОПУТ +СКОР';wt.className='wind-tag tail';}
      else{wt.textContent='БОКОВОЙ';wt.className='wind-tag';}
    }
    const strip=$('compass-strip');
    const stepDeg=15, pxPerDeg=3.0, stepPx=stepDeg*pxPerDeg;
    const hdg=((s.heading*180/Math.PI)%360+360)%360;
    if(!strip.dataset.built){
      const card={0:'0·С',45:'45',90:'90·В',135:'135',180:'180·Ю',225:'225',270:'270·З',315:'315'};
      let html='';
      for(let d=-360;d<=720;d+=stepDeg){
        const norm=((d%360)+360)%360;
        const major=norm%45===0;
        const label=card[norm]||'|';
        html+=`<span class="c-tick${major?' maj':''}" style="width:${stepPx}px">${label}</span>`;
      }
      strip.innerHTML=html;strip.dataset.built='1';strip.style.width='max-content';
    }
    const zeroCenter=24*stepPx+stepPx*0.5;
    const cw=strip.parentElement?strip.parentElement.clientWidth:300;
    strip.style.transform=`translateX(${cw*0.5-zeroCenter-hdg*pxPerDeg}px)`;
    this.updateFloats(dt);
  }
  projectMarkers(m){
    const set=(id,p)=>{const e=$(id);if(!p){e.style.display='none';return;}e.style.display=p.block?'block':'none';if(p.block){e.style.left=p.x+'px';e.style.top=p.y+'px';}};
    set('aim-circle',m.aim);set('nose-cross',m.nose);
    const hm=$('hitmarker'),hmPt=m.reticle||m.aim;
    if(hm&&hmPt&&hmPt.block){hm.style.left=hmPt.x+'px';hm.style.top=hmPt.y+'px';}
    set('lead-dot',m.lead);set('lock-box',m.lock);
    const tm=$('target-marker'),ea=$('edge-arrow');
    if(m.target&&m.target.onScreen){
      tm.style.display='block';tm.style.left=m.target.x+'px';tm.style.top=m.target.y+'px';
      $('t-dist').textContent=Math.round(m.target.dist)+' М';
      ea.style.display='none';
    }else if(m.target){
      tm.style.display='none';
      ea.style.display='block';
      const cx=window.innerWidth/2,cy=window.innerHeight/2,rad=m.target.angle||0,narrow=window.innerWidth<720;
      const rx=Math.min(window.innerWidth*(narrow?0.36:0.42),400),ry=Math.min(window.innerHeight*(narrow?0.21:0.32),narrow?185:260);
      ea.style.left=(cx+Math.sin(rad)*rx-14)+'px';
      ea.style.top=(cy-Math.cos(rad)*ry-12)+'px';
      ea.style.transform=`rotate(${rad}rad)`;
    }else{tm.style.display='none';ea.style.display='none';}
    $('land-ring-hint').style.display=m.landHint?'block':'none';
  }
  drawMinimap(data){
    const cv=$('minimap');if(!cv||!data||!data.player)return;
    const x=cv.getContext('2d');const W=cv.width,H=cv.height,cx=W/2,cy=H/2;
    const range=data.range||3200;
    x.clearRect(0,0,W,H);
    x.fillStyle='rgba(8,14,22,0.88)';x.beginPath();x.arc(cx,cy,cx-2,0,7);x.fill();
    x.strokeStyle='rgba(122,208,255,0.35)';x.lineWidth=2;x.beginPath();x.arc(cx,cy,cx-3,0,7);x.stroke();
    const toXY=(pos)=>{
      const dx=pos.x-data.player.x,dz=pos.z-data.player.z;
      const d=Math.hypot(dx,dz);
      const sc=Math.min(1,range/Math.max(d,1));
      const rx=dx*sc,rz=dz*sc;
      const s=(cx-10)/range;
      return [cx+rx*s,cy+rz*s,d];
    };
    // граница мира
    if(data.borderRadius){
      const br=((data.borderRadius-Math.hypot(data.player.x,data.player.z))/range)*(cx-10);
      if(br>4&&br<cx){x.strokeStyle='rgba(255,90,90,0.75)';x.lineWidth=2;x.beginPath();x.arc(cx,cy,br,0,7);x.stroke();}
      else if(br<=4){x.strokeStyle='rgba(255,60,60,0.95)';x.lineWidth=3;x.beginPath();x.arc(cx,cy,cx-4,0,7);x.stroke();}
    }
    // радар-пинг
    if(data.ping>=0){
      const pr=data.ping*(cx-8);
      x.strokeStyle=`rgba(122,255,170,${0.9*(1-data.ping)})`;x.lineWidth=3;
      x.beginPath();x.arc(cx,cy,pr,0,7);x.stroke();
    }
    // клин камеры
    const camYaw=data.camYaw||0;
    x.fillStyle='rgba(122,208,255,0.18)';
    x.beginPath();x.moveTo(cx,cy);
    x.arc(cx,cy,cx-8,camYaw-Math.PI/2-0.42,camYaw-Math.PI/2+0.42);
    x.closePath();x.fill();
    const dot=(pos,col,r)=>{
      const [px,py,d]=toXY(pos);
      x.fillStyle=col;x.beginPath();x.arc(px,py,r,0,7);x.fill();
      if(d>range){x.strokeStyle=col;x.lineWidth=1.5;x.beginPath();x.arc(px,py,r+3,0,7);x.stroke();}
    };
    for(const a of data.allies||[])dot(a,'#5effa0',4);
    for(const e of data.enemies||[])dot(e,'#ff5a5a',4.5);
    if(data.objective)dot(data.objective,'#ffb35c',6);
    // игрок + курс
    const hy=data.headingYaw||0;
    x.fillStyle='#ffffff';
    x.save();x.translate(cx,cy);x.rotate(hy);
    x.beginPath();x.moveTo(0,-9);x.lineTo(6,7);x.lineTo(-6,7);x.closePath();x.fill();
    x.restore();
    x.fillStyle='rgba(200,220,240,0.9)';x.font='11px monospace';x.textAlign='center';
    x.fillText('R '+Math.round(range)+'м',cx,H-8);
  }
  drawTacMap(data){
    const cv=$('tacCanvas');if(!cv||!$('tacmap').classList.contains('on'))return;
    const x=cv.getContext('2d');const W=cv.width,H=cv.height,half=WORLD_RADIUS,scale=W/(half*2);
    x.fillStyle='#0b121c';x.fillRect(0,0,W,H);
    x.strokeStyle='rgba(122,208,255,.12)';x.lineWidth=1;
    for(let g=0;g<=W;g+=W/6){x.beginPath();x.moveTo(g,0);x.lineTo(g,H);x.stroke();}
    for(let g=0;g<=H;g+=H/4){x.beginPath();x.moveTo(0,g);x.lineTo(W,g);x.stroke();}
    x.fillStyle='#2a3e54';
    for(const b of data.buildings||[]){
      x.fillRect((b.x+half)*scale-(b.hw||8)*scale,(b.z+half)*scale-(b.hd||8)*scale,Math.max(2,(b.hw||8)*2*scale),Math.max(2,(b.hd||8)*2*scale));
    }
    if(data.borderRadius){
      x.strokeStyle='rgba(255,90,90,0.8)';x.lineWidth=2;
      x.beginPath();x.arc(half*scale,half*scale,data.borderRadius*scale,0,7);x.stroke();
    }
    const dot=(p,col,r)=>{x.fillStyle=col;x.beginPath();x.arc((p.x+half)*scale,(p.z+half)*scale,r,0,7);x.fill();};
    for(const e of data.enemies||[])dot(e,'#ff5a5a',4.5);
    for(const a of data.allies||[])dot(a,'#5effa0',4.5);
    if(data.objective)dot(data.objective,'#ffb35c',6.5);
    dot(data.player,'#ffffff',5.5);
    if(data.headingYaw!==undefined){
      const px=(data.player.x+half)*scale,py=(data.player.z+half)*scale;
      x.strokeStyle='#ffffff';x.lineWidth=2;
      x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.sin(data.headingYaw)*18,py-Math.cos(data.headingYaw)*18);x.stroke();
    }
    x.fillStyle='#a8bfd6';x.font='13px monospace';
    x.fillText(`X ${Math.round(data.player.x)} · Z ${Math.round(data.player.z)} · H ${Math.round(data.player.y)}`,10,H-10);
  }
}
