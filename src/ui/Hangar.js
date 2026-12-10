import { BIRDS,CLASSES,FACTIONS,COUNTRIES,countryOfFaction } from '../birds/BirdSpecs.js';
import { MISSIONS,MAPS,mapById,COMMANDERS } from '../missions/Missions.js';
import { portraitSVG,enemyCommanderPortrait } from './Portraits.js';
import { LG_ICONS } from './LiquidIcons.js';
import { WORLD_RADIUS } from '../world/World.js';
const $=id=>document.getElementById(id);

const STI={
  mission:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 21V4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5 5h14l-4 4 4 4H5" fill="currentColor"/></svg>',
  audio:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 10v4h4l6 5V5L8 10H4Z" fill="currentColor"/><path d="M17 9a4 4 0 0 1 0 6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
  ai:'<svg viewBox="0 0 24 24" width="14" height="14"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9.8" cy="12" r="1.3" fill="currentColor"/><circle cx="14.2" cy="12" r="1.3" fill="currentColor"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  settings:LG_ICONS.settings(17),
  battle:LG_ICONS.fire(18),
  lock:'<svg viewBox="0 0 24 24" width="13" height="13"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  check:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  grid:'<svg viewBox="0 0 24 24" width="17" height="17"><rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" fill="currentColor" opacity=".75"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor" opacity=".75"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor"/></svg>',
  prev:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M15 5L8 12l7 7" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  spec:LG_ICONS.spec(14),
  ult:LG_ICONS.ult(14)
};

const FAC_ICON={
  wagner:'<svg viewBox="0 0 24 24" width="19" height="19"><circle cx="12" cy="10" r="6" fill="currentColor"/><rect x="9" y="15" width="6" height="4" rx="1" fill="currentColor"/><circle cx="9.8" cy="10" r="1.4" fill="#141414"/><circle cx="14.2" cy="10" r="1.4" fill="#141414"/></svg>',
  ru:'<svg viewBox="0 0 24 24" width="19" height="19"><path d="M12 3l2.4 5.5 6 .6-4.5 4 1.4 5.9L12 16l-5.3 3 1.4-5.9-4.5-4 6-.6z" fill="currentColor"/></svg>',
  africa:'<svg viewBox="0 0 24 24" width="19" height="19"><path d="M7 4h10l3 5-5 12-5-4-4-7z" fill="currentColor"/></svg>',
  ukr:'<svg viewBox="0 0 24 24" width="19" height="19"><path d="M12 3v17M7 6v7c0 3 2.5 5 5 5s5-2 5-5V6M4 4v6M20 4v6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  magyar:'<svg viewBox="0 0 24 24" width="19" height="19"><path d="M3 16Q12 4 21 7Q14 14 7 18z" fill="currentColor"/><circle cx="15" cy="9" r="1.8" fill="#111"/></svg>',
  sso:'<svg viewBox="0 0 24 24" width="19" height="19"><path d="M12 2l7 6-3 12-4-3-4 3-3-12z" fill="currentColor"/></svg>',
  usa:'<svg viewBox="0 0 24 24" width="19" height="19"><path d="M12 2l2.8 6.2 6.8.7-5 4.4 1.5 6.7-6.1-3.4-6.1 3.4 1.5-6.7-5-4.4 6.8-.7z" fill="currentColor"/></svg>',
  usmc:'<svg viewBox="0 0 24 24" width="19" height="19"><circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3v18M6 12h12" stroke="currentColor" stroke-width="1.8"/></svg>',
  nato:'<svg viewBox="0 0 24 24" width="19" height="19"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 2v20M2 12h20" stroke="currentColor" stroke-width="1.8"/></svg>',
  de:'<svg viewBox="0 0 24 24" width="19" height="19"><path d="M9 3h6l-1.5 6.5 6.5-1.5v6l-6.5-1.5L15 21H9l1.5-6.5L4 16v-6l6.5 1.5z" fill="currentColor"/></svg>',
  uk:'<svg viewBox="0 0 24 24" width="19" height="19"><circle cx="12" cy="12" r="8" fill="currentColor" opacity=".3"/><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg>',
  isis:'<svg viewBox="0 0 24 24" width="19" height="19"><path d="M12 3l8 16H4z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  tuareg:'<svg viewBox="0 0 24 24" width="19" height="19"><path d="M12 2v20M7 7l5-5 5 5M6 13h12" stroke="currentColor" stroke-width="2" fill="none"/></svg>'
};

const CLS_COLOR={assault:'#ff9a3c',interceptor:'#7ad0ff',bomber:'#ffd24d',sniper:'#d2b4ff',ew:'#66d9ff',scout:'#5effa0',dive:'#3ce8d8',glider:'#9ad67a',night:'#9cb8ff',ground:'#e88a5a'};
const CLS_ICON={
  assault:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 14L20 9l-7 8-1-4z" fill="currentColor"/></svg>',
  interceptor:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M3 13Q12 4 21 6Q14 12 8 17z" fill="currentColor"/></svg>',
  bomber:'<svg viewBox="0 0 24 24" width="14" height="14"><ellipse cx="10" cy="15" rx="6" ry="7" fill="currentColor" transform="rotate(-30 10 15)"/></svg>',
  sniper:'<svg viewBox="0 0 24 24" width="14" height="14"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="currentColor" stroke-width="2"/></svg>',
  ew:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 20a8 8 0 0 1 8-8M12 20a12 12 0 0 1 12-6M12 20a4 4 0 0 1 4-4" stroke="currentColor" stroke-width="2" fill="none" transform="translate(-3 2)"/><circle cx="12" cy="18" r="2" fill="currentColor"/></svg>',
  scout:'<svg viewBox="0 0 24 24" width="14" height="14"><circle cx="11" cy="11" r="6" stroke="currentColor" stroke-width="2" fill="none"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  dive:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M12 3v12M6 10l6 6 6-6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M5 21h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  glider:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M2 15Q12 6 22 9Q13 13 9 18z" fill="currentColor"/></svg>',
  night:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M20 14A8 8 0 1 1 10 4a10 10 0 0 0 10 10z" fill="currentColor"/></svg>',
  ground:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 21Q12 8 20 10L12 21z" fill="currentColor"/></svg>'
};

const COUNTRY_OF_MISSION={
  wagner:'russia',ru:'russia',africa:'russia',
  ukr:'ukraine',magyar:'ukraine',sso:'ukraine',
  usa:'usa',usmc:'usa',
  nato:'nato',de:'nato',uk:'nato',
  isis:'mideast',tuareg:'mideast'
};

export class Hangar{
  constructor(callbacks){
    this.cb=callbacks;
    this.selectedBird='berkut';this.faction='wagner';this.country='russia';
    this.weaponIdx=0;this.rocketIdx=0;this.comboIdx=0;this.loadoutTab='guns';this.selectedMission=1;
    this.stripPage=0;this.missionPage=0;this.missionFilter='train';this.briefTab='dossier';
    this.build();
  }
  el(tag,id,cls,parent,text){const e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;if(text)e.textContent=text;(parent||document.body).appendChild(e);return e;}
  build(){
    const root=this.el('div','hangar');

    // --- Верх: центральный переключатель СТРАНЫ + скины подразделений (фиксированная ширина -> 0 сдвига!)
    const top=this.el('div','hangar-top','',root);
    this.el('div','ht-spacer','ht-spacer',top);

    const fswWrap=this.el('div','faction-cluster','',top);
    const fsw=this.el('div','faction-switcher','glass lg-capsule',fswWrap);
    fsw.innerHTML=`
      <button class="nav-arrow sw-arrow" id="fac-prev" title="Предыдущая страна" aria-label="Предыдущая страна">${STI.prev}</button>
      <button class="fac-center" id="fac-center" title="Переключить страну / подразделение">
        <span class="ab-ico" id="ab-ico">${FAC_ICON.wagner}</span>
        <span class="fac-texts">
          <strong id="ab-name">РОССИЯ · ЧВК «ВАГНЕР»</strong>
          <small id="ab-call">ВАГНЕР-1</small>
        </span>
      </button>
      <button class="nav-arrow sw-arrow" id="fac-next" title="Следующая страна" aria-label="Следующая страна">${STI.next}</button>`;
    const unitPills=this.el('div','unit-pills','glass lg-capsule',fswWrap);
    $('fac-prev').addEventListener('click',()=>this.stepCountry(-1));
    $('fac-next').addEventListener('click',()=>this.stepCountry(1));
    $('fac-center').addEventListener('click',()=>this.stepUnitInCountry(1));

    const status=this.el('div','hangar-status','glass lg-pill',top);
    status.innerHTML=`
      <button class="status-chip" id="st-audio" title="Звук и рация">${STI.audio}<span class="sc-lbl">ЗВУК</span><b>ВЫКЛ</b></button>
      <button class="status-chip" id="st-diff" title="Сложность ИИ ботов">${STI.ai}<span class="sc-lbl">ИИ</span><b>НОРМА</b></button>
      <button class="status-chip" id="st-settings" title="Настройки игры и графики">${STI.settings}<span class="sc-lbl">НАСТРОЙКИ</span></button>`;
    $('st-audio').addEventListener('click',()=>this.cb.onToggleAudio&&this.cb.onToggleAudio());
    $('st-diff').addEventListener('click',()=>this.cb.onCycleDifficulty&&this.cb.onCycleDifficulty());
    $('st-settings').addEventListener('click',()=>this.openSettings());

    // --- Левая стеклянная карточка: характеристики вида + расширенная физика + F/G
    const card=this.el('div','bird-card','glass lg-panel',root);
    card.innerHTML=`
      <div class="bc-head">
        <div class="bc-titles">
          <h2 id="bc-name">—</h2>
          <div class="latin" id="bc-latin"></div>
        </div>
        <button class="info-btn" id="bc-info" title="Описание вида" aria-label="Описание">i</button>
      </div>
      <div class="bc-tags">
        <span id="bc-class-chip"></span>
        <span id="bc-flare-chip" title="Ложные тепловые цели (клавиша T)"></span>
      </div>
      <div class="bc-perk" id="bc-perk"></div>
      <div class="bc-desc-always" id="bc-desc"></div>
      <div class="bc-use" id="bc-use"></div>
      <div id="bc-stats"></div>
      <div class="phys-grid" id="bc-phys"></div>
      <div id="bc-abilities"></div>`;
    $('bc-info').addEventListener('click',()=>card.classList.toggle('revealed'));

    // --- Правая стеклянная панель: вооружение (ПУШКА / РАКЕТЫ)
    const side=this.el('div','hangar-side','',root);
    side.innerHTML=`<div id="weapon-box" class="glass lg-panel"><div class="combo-head"><button class="nav-arrow combo-nav" id="combo-prev" title="Предыдущая комбинация [Z]" aria-label="Предыдущая комбинация">◀</button><div class="combo-title" id="combo-title">КОМБИНАЦИЯ 1/1</div><button class="nav-arrow combo-nav" id="combo-next" title="Следующая комбинация [X]" aria-label="Следующая комбинация">▶</button></div><div id="weapon-list"></div></div>`;

    // --- Низ: монолитный Liquid Glass док со стрелками ◀ ▶ (0px сдвига при листании!)
    const bottom=this.el('div','hangar-bottom','',root);
    const switcher=this.el('div','bird-switcher','glass lg-capsule',bottom);
    switcher.innerHTML=`
      <button class="nav-arrow sw-arrow" id="bird-prev" title="Предыдущая птица (←)" aria-label="Предыдущая птица">${STI.prev}</button>
      <button class="sw-center" id="bird-picker-btn" title="Открыть каталог всех 30 птиц">
        <span class="sw-top">
          <strong id="sw-name">—</strong>
          <span class="sw-badge" id="sw-count">01 / 30</span>
        </span>
        <span class="sw-sub" id="sw-cls"></span>
      </button>
      <button class="nav-arrow sw-arrow" id="bird-next" title="Следующая птица (→)" aria-label="Следующая птица">${STI.next}</button>`;
    $('bird-prev').addEventListener('click',()=>this.stepBird(-1));
    $('bird-next').addEventListener('click',()=>this.stepBird(1));
    $('bird-picker-btn').addEventListener('click',()=>this.openModal('catalog-modal'));

    const actions=this.el('div','hangar-actions','glass lg-capsule',bottom);
    const toBattle=this.el('button','btn-battle','btn primary lg-cta',actions);
    toBattle.innerHTML=`<span class="btn-battle-ico">${STI.battle}</span><span>В БОЙ</span>`;
    const free=this.el('button','btn-free','btn lg-ghost',actions);
    free.innerHTML=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" stroke="currentColor" stroke-width="1.6"/></svg><span>СВОБОДНЫЙ МИР</span>`;
    const catBtn=this.el('button','btn-catalog','btn icon-only lg-icon',actions);
    catBtn.title='Все 30 птиц';catBtn.setAttribute('aria-label','Все 30 птиц');catBtn.innerHTML=STI.grid;
    catBtn.addEventListener('click',()=>this.openModal('catalog-modal'));
    const ctrlBtn=this.el('button','btn-controls','btn icon-only lg-icon',actions);
    ctrlBtn.title='Управление';ctrlBtn.setAttribute('aria-label','Управление');ctrlBtn.innerHTML=LG_ICONS.controls(18);
    ctrlBtn.addEventListener('click',()=>this.openModal('controls-modal'));

    const rot=this.el('div','rotate-overlay','glass');
    rot.innerHTML=`<div class="rot-card glass lg-modal">
      <div class="rot-ico">${LG_ICONS.rotatePhone(60)}</div>
      <h2>АЛЬБОМНЫЙ РЕЖИМ</h2>
      <p>BIRD GAME работает только в горизонтальной ориентации на всех устройствах.</p>
      <button class="btn primary lg-cta" id="rot-fs-btn">ВКЛЮЧИТЬ АЛЬБОМНЫЙ ЭКРАН</button>
    </div>`;
    $('rot-fs-btn').addEventListener('click',()=>{
      try{
        const el=document.documentElement;
        if(!document.fullscreenElement&&el.requestFullscreen)el.requestFullscreen().catch(()=>{});
        if(screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});
      }catch(_){}
    });
    const setBtn=this.el('button','btn-settings','btn icon-only lg-icon',actions);
    setBtn.title='Настройки';setBtn.setAttribute('aria-label','Настройки');
    setBtn.innerHTML=STI.settings;
    setBtn.addEventListener('click',()=>this.openSettings());
    toBattle.addEventListener('click',()=>this.openMissions());
    free.addEventListener('click',()=>this.startFreeRoam());

    this.buildModals();
    this.refresh();
  }
  buildModals(){
    const cat=this.el('div','catalog-modal','modal');
    cat.innerHTML=`<div class="sheet glass lg-modal">
      <div class="sheet-head"><h2>АВИАПАРК · 30 ПТИЦ</h2><div class="sub">Нажмите на вид для мгновенного вызова на площадку</div></div>
      <div class="sheet-body"><div id="bird-catalog-grid"></div></div>
      <div class="sheet-foot brief-btns"><button class="btn" id="catalog-close">ЗАКРЫТЬ</button></div></div>`;
    const catGrid=$('bird-catalog-grid');
    BIRDS.forEach((b,i)=>{
      const chip=this.el('button','chip-'+b.id,'bird-chip',catGrid);
      chip.style.setProperty('--cls',CLS_COLOR[b.cls]||'#7ad0ff');
      chip.innerHTML=`
        <span class="bc-top"><span class="bc-name">${b.name}</span><span class="bc-idx">${String(i+1).padStart(2,'0')}</span></span>
        <span class="bc-lat">${b.latin}</span>
        <span class="bc-cls" style="color:${CLS_COLOR[b.cls]||'#7ad0ff'}">${CLS_ICON[b.cls]||''}<span>${CLASSES[b.cls]}</span></span>`;
      chip.addEventListener('click',()=>{this.selectBird(b.id);this.closeModal('catalog-modal');});
    });

    // ТОЛЬКО обучение + вкладки стран (никаких "ВСЕ" и "БОССЫ"!)
    const m=this.el('div','missions-modal','modal');
    m.innerHTML=`<div class="sheet glass lg-modal">
      <div class="sheet-head mh-row">
        <div><h2>ОПЕРАЦИИ · КАМПАНИЯ</h2><div class="sub" id="missions-sub">${MISSIONS.length} операций · ${MAPS.length} 3D-карт</div></div>
        <div class="mission-filters" id="mission-filters">
          <button class="mf-pill selected" data-f="train">ОБУЧЕНИЕ</button>
          <button class="mf-pill country-tab" data-f="russia">РОССИЯ</button>
          <button class="mf-pill country-tab" data-f="ukraine">УКРАИНА</button>
          <button class="mf-pill country-tab" data-f="usa">США</button>
          <button class="mf-pill country-tab" data-f="nato">ЕС / НАТО</button>
        </div>
      </div>
      <div class="sheet-body"><div id="mission-list"></div></div>
      <div class="sheet-foot brief-btns" style="align-items:center">
        <button class="nav-arrow" id="missions-prev" aria-label="Назад">${STI.prev}</button>
        <span id="missions-page">1 / 1</span>
        <button class="nav-arrow" id="missions-next" aria-label="Вперёд">${STI.next}</button>
        <button class="btn" id="missions-close">ЗАКРЫТЬ</button>
      </div></div>`;
    m.querySelectorAll('.mf-pill').forEach(pill=>pill.addEventListener('click',()=>{
      const f=pill.dataset.f||'train';
      const trainDone=this.cb.isTrainingDone?this.cb.isTrainingDone():false;
      if(f!=='train'&&!trainDone){
        const sub=$('missions-sub');
        if(sub){sub.textContent='СНАЧАЛА ПРОЙДИТЕ ПОЛИГОН 01–03 (ВСЕ МЕХАНИКИ) ДЛЯ ОТКРЫТИЯ КАМПАНИЙ СТРАН!';sub.style.color='#ff9a7a';}
        return;
      }
      this.missionFilter=f;this.missionPage=0;
      m.querySelectorAll('.mf-pill').forEach(p=>p.classList.toggle('selected',p===pill));
      this.renderMissionsPage();
    }));

    const b=this.el('div','brief-modal','modal');
    b.innerHTML=`<div class="sheet glass lg-modal brief-sheet">
      <div class="sheet-head"><h2 id="br-title">—</h2><div class="sub" id="br-sub"></div></div>
      <div class="brief-shell">
        <div class="brief-tabs" role="tablist">
          <button type="button" class="btab active" data-tab="dossier" title="Командование и сводка">${LG_ICONS.dossier(18)}<span>ДЕЛО</span></button>
          <button type="button" class="btab" data-tab="map" title="Разведка карты и района">${LG_ICONS.map(18)}<span>КАРТА</span></button>
          <button type="button" class="btab" data-tab="deploy" title="Задачи и выбор борта">${LG_ICONS.tasks(18)}<span>ЗАДАЧИ</span></button>
          <button type="button" class="btab" data-tab="controls" title="Памятка управления">${LG_ICONS.controls(18)}<span>УПР</span></button>
        </div>
        <div class="brief-panes sheet-body">
          <div class="brief-pane active" id="bp-dossier">
            <div class="brief-flex">
              <div class="brief-side"><div id="br-portrait"></div><div class="b-texts"><div class="b-name" id="br-cname"></div><div class="b-role" id="br-crole"></div><div class="b-quote" id="br-cquote"></div></div></div>
              <div class="brief-side enemy"><div id="br-eportrait"></div><div class="b-texts"><div class="b-name" id="br-ename"></div><div class="b-role" id="br-erole"></div><div class="b-quote" id="br-equote"></div></div></div>
            </div>
            <p id="br-brief"></p>
          </div>
          <div class="brief-pane" id="bp-map">
            <div class="brief-map-card">
              <img id="br-map-img" src="./maps/steppe.jpg" alt="Превью карты"/>
              <div class="bmc-overlay">
                <div class="bmc-top"><strong id="br-map-name">—</strong><span class="bmc-badge" id="br-map-mood">—</span></div>
                <div class="bmc-desc" id="br-map-desc">—</div>
                <div class="bmc-coords" id="br-map-coords">—</div>
              </div>
            </div>
          </div>
          <div class="brief-pane" id="bp-deploy">
            <ol class="brief-steps" id="br-steps"></ol>
            <div class="brief-rec" id="br-rec"></div>
          </div>
          <div class="brief-pane" id="bp-controls">
            <div class="controls-grid">
              <div class="cg-row"><span>Курс / свайп · Крен A/D</span><span><kbd>Мышь / Свайп</kbd></span></div>
              <div class="cg-row"><span>Режим оружия · Оптика/Зум</span><span><kbd>H</kbd> → <kbd>V / Колесо</kbd></span></div>
              <div class="cg-row"><span>Огонь · LOCK ПКМ · ЛТЦ · Когти</span><span><kbd>ЛКМ/ПКМ</kbd> <kbd>T·K</kbd></span></div>
              <div class="cg-row"><span>Комбинация пушка+ракета · Сенсоры Y</span><span><kbd>Z/X</kbd> <kbd>Y</kbd></span></div>
              <div class="cg-row"><span>Бомбоприцел · Способн. F/G</span><span><kbd>B</kbd> <kbd>F/G → ЛКМ</kbd></span></div>
              <div class="cg-row"><span>Взлёт / Посадка · Обзор · Радар</span><span><kbd>Space·C·R</kbd></span></div>
            </div>
          </div>
        </div>
      </div>
      <div class="sheet-foot brief-btns"><button class="btn primary lg-cta" id="br-start">${STI.battle}<span>В БОЙ</span></button><button class="btn" id="br-back">НАЗАД</button></div></div>`;
    b.querySelectorAll('.btab').forEach(tb=>tb.addEventListener('click',()=>this.setBriefTab(tb.dataset.tab)));
    const p=this.el('div','pause-modal','modal');
    p.innerHTML=`<div class="sheet glass lg-modal" style="text-align:center">
      <div class="sheet-head"><h2>ПАУЗА</h2><div class="sub" id="pause-sub"></div></div>
      <div class="sheet-body"><div class="preset-row" id="preset-row"></div></div>
      <div class="sheet-foot brief-btns"><button class="btn primary lg-cta" id="pause-resume">ДАЛЬШЕ</button><button class="btn" id="pause-retry">ЗАНОВО</button><button class="btn" id="pause-hangar">В АНГАР</button><button class="btn danger" id="pause-reset">СБРОС</button></div></div>`;
    const r=this.el('div','result-modal','modal');
    r.innerHTML=`<div class="sheet glass lg-modal" style="text-align:center">
      <div class="sheet-head"><h2 id="res-title">ОПЕРАЦИЯ ЗАВЕРШЕНА</h2><div class="sub" id="res-sub"></div></div>
      <div class="sheet-body"><div id="result-stats"></div></div>
      <div class="sheet-foot brief-btns"><button class="btn primary lg-cta" id="res-next">СЛЕДУЮЩАЯ ОПЕРАЦИЯ</button><button class="btn" id="res-hangar">В АНГАР</button><button class="btn" id="res-retry">ЕЩЁ РАЗ</button></div></div>`;
    const cm=this.el('div','controls-modal','modal');
    cm.innerHTML=`<div class="sheet glass lg-modal">
      <div class="sheet-head"><h2>УПРАВЛЕНИЕ</h2><div class="sub">Мышь — полёт · H — режим оружия · V — оптика внутри режима · Alt — курсор</div></div>
      <div class="sheet-body"><div class="controls-grid">
        <div class="cg-row"><span>Курс 360° / петли · обзор</span><span><kbd>Мышь</kbd> · <kbd>C</kbd></span></div>
        <div class="cg-row"><span>Тяга / крен-бочка / форсаж</span><kbd>W·S / A·D / Shift</kbd></div>
        <div class="cg-row"><span>Режим оружия (горизонт фиксац.)</span><kbd>H</kbd></div>
        <div class="cg-row"><span>Оптика / Зум (только в [H] / [B])</span><span><kbd>V</kbd> · <kbd>Колесо</kbd></span></div>
        <div class="cg-row"><span>Огонь · LOCK ПКМ цели ГСН</span><span><kbd>ЛКМ</kbd> · <kbd>ПКМ</kbd></span></div>
        <div class="cg-row"><span>Комбинация пушка+ракета</span><span><kbd>Z</kbd> · <kbd>X</kbd></span></div>
        <div class="cg-row"><span>ЛТЦ · Когти · Сенсоры (ТВП/ПНВ/всепог.)</span><span><kbd>T</kbd> · <kbd>K</kbd> · <kbd>Y</kbd></span></div>
        <div class="cg-row"><span>Бомбоприцел (выравн. + упрежд.)</span><kbd>B</kbd></div>
        <div class="cg-row"><span>Способности (прицел → пуск)</span><span><kbd>F</kbd> / <kbd>G</kbd> (→ <kbd>ЛКМ</kbd>)</span></div>
        <div class="cg-row"><span>Взлёт / Посадка · Радар · Карта</span><span><kbd>Space</kbd> · <kbd>R</kbd>/<kbd>M</kbd></span></div>
      </div></div>
      <div class="sheet-foot brief-btns"><button class="btn primary lg-cta" id="controls-close">ПОНЯТНО</button></div></div>`;
    const wg=this.el('div','weapon-guide-modal','modal');
    wg.innerHTML=`<div class="sheet glass lg-modal" style="text-align:left">
      <div class="sheet-head"><h2 id="wg-title">ОРУЖИЕ</h2><div class="sub" id="wg-sub"></div></div>
      <div class="sheet-body"><div id="wg-body" style="font-size:12.5px;line-height:1.45;display:flex;flex-direction:column;gap:8px"></div></div>
      <div class="sheet-foot brief-btns"><button class="btn primary lg-cta" id="wg-close">ПОНЯТНО</button></div></div>`;
    $('wg-close').addEventListener('click',()=>this.closeModal('weapon-guide-modal'));
    const sm=this.el('div','settings-modal','modal');
    sm.innerHTML=`<div class="sheet glass lg-modal">
      <div class="sheet-head"><h2>НАСТРОЙКИ</h2><div class="sub">Графика, сложность ИИ, звук и сброс кампании</div></div>
      <div class="sheet-body settings-body">
        <div class="set-group">
          <div class="set-lbl">КАЧЕСТВО ГРАФИКИ</div>
          <div class="preset-row" id="set-presets"></div>
        </div>
        <div class="set-group">
          <div class="set-lbl">СЛОЖНОСТЬ ИИ ПРОТИВНИКА</div>
          <div class="set-pills" id="set-diff-row"></div>
        </div>
        <div class="set-group">
          <div class="set-lbl">АУДИО И РАЦИЯ</div>
          <div class="set-pills"><button class="btn" id="set-audio-btn">ЗВУК: ВЫКЛ</button></div>
        </div>
      </div>
      <div class="sheet-foot brief-btns">
        <button class="btn" id="set-controls-btn">УПРАВЛЕНИЕ</button>
        <button class="btn danger" id="set-reset-btn">СБРОС ПРОГРЕССА</button>
        <button class="btn primary lg-cta" id="settings-close">ГОТОВО</button>
      </div></div>`;
    $('settings-close').addEventListener('click',()=>this.closeModal('settings-modal'));
    $('set-controls-btn').addEventListener('click',()=>{this.closeModal('settings-modal');this.openModal('controls-modal');});
    $('set-audio-btn').addEventListener('click',()=>{if(this.cb.onToggleAudio)this.cb.onToggleAudio();this.refreshSettings();});
    $('set-reset-btn').addEventListener('click',()=>{this.closeModal('settings-modal');if(this.cb.onResetProgress)this.cb.onResetProgress();});
    $('catalog-close').addEventListener('click',()=>this.closeModal('catalog-modal'));
    $('controls-close').addEventListener('click',()=>this.closeModal('controls-modal'));
    $('missions-close').addEventListener('click',()=>this.closeModal('missions-modal'));
    $('missions-prev').addEventListener('click',()=>{this.missionPage=Math.max(0,(this.missionPage||0)-1);this.renderMissionsPage();});
    $('missions-next').addEventListener('click',()=>{this.missionPage=(this.missionPage||0)+1;this.renderMissionsPage();});
    $('br-back').addEventListener('click',()=>{this.closeModal('brief-modal');this.openMissions(true);});
    $('br-start').addEventListener('click',()=>{this.closeModal('brief-modal');this.cb.onStartMission(this.selectedMission);});
    $('pause-resume').addEventListener('click',()=>this.cb.onResume&&this.cb.onResume());
    $('pause-retry').addEventListener('click',()=>this.cb.onRetryMission&&this.cb.onRetryMission());
    $('pause-hangar').addEventListener('click',()=>this.cb.onToHangar&&this.cb.onToHangar());
    $('pause-reset').addEventListener('click',()=>this.cb.onResetProgress&&this.cb.onResetProgress());
    $('res-next').addEventListener('click',()=>this.cb.onNextMission&&this.cb.onNextMission());
    $('res-hangar').addEventListener('click',()=>this.cb.onToHangar&&this.cb.onToHangar());
    $('res-retry').addEventListener('click',()=>this.cb.onRetryMission&&this.cb.onRetryMission());
    document.querySelectorAll('.modal').forEach(mo=>{
      mo.addEventListener('pointerdown',e=>{if(e.target===mo){if(mo.id==='pause-modal'&&this.cb.onResume)this.cb.onResume();else mo.classList.remove('on');}});
    });
  }
  openModal(id){$(id).classList.add('on');}
  closeModal(id){$(id).classList.remove('on');}
  closeAllModals(){document.querySelectorAll('.modal.on').forEach(m=>m.classList.remove('on'));}
  stepCountry(delta){
    const order=['russia','ukraine','usa','nato','mideast'];
    const i=order.indexOf(this.country);
    const next=order[((i<0?0:i)+delta+order.length)%order.length];
    this.country=next;
    const c=COUNTRIES[next];
    const first=c?.units?.[0];
    if(first)this.selectFaction(first.id||first);
  }
  stepUnitInCountry(delta){
    const c=countryOfFaction(this.faction);
    const units=(c?.units||['wagner']).map(u=>u.id||u);
    const i=units.indexOf(this.faction);
    this.selectFaction(units[((i<0?0:i)+delta+units.length)%units.length]);
  }
  stepFaction(delta){this.stepCountry(delta);}
  selectFaction(fid){
    this.faction=FACTIONS[fid]?fid:'wagner';
    const c=countryOfFaction(this.faction);
    this.country=c.id;
    this.refresh();if(this.cb.onSelectFaction)this.cb.onSelectFaction(this.faction);
  }
  openSettings(){this.refreshSettings();this.openModal('settings-modal');}
  refreshSettings(){
    const st=this.cb.getSettingsState?this.cb.getSettingsState():{preset:'HIGH',diff:'normal',audio:false};
    const pr=$('set-presets');
    if(pr){
      const presets=[{name:'ULTRA',desc:'DPR 1.5 · Bloom · тени 2048'},{name:'HIGH',desc:'DPR 1.0 · Bloom · 120 FPS'},{name:'PERF',desc:'DPR 0.9 · макс FPS · без HDR'}];
      pr.innerHTML='';
      for(const p of presets){
        const b=document.createElement('button');
        b.className='btn preset-opt'+(p.name===st.preset?' selected':'');
        b.innerHTML=`<span class="ps-name">${p.name}</span><span class="ps-desc">${p.desc}</span>`;
        b.addEventListener('click',()=>{if(this.cb.onApplyPreset)this.cb.onApplyPreset(p.name.toLowerCase());this.refreshSettings();});
        pr.appendChild(b);
      }
    }
    const dr=$('set-diff-row');
    if(dr){
      dr.innerHTML='';
      for(const [k,lbl] of [['easy','ЛЕГКО'],['normal','НОРМА'],['ace','АСЫ']]){
        const b=document.createElement('button');
        b.className='btn'+(st.diff===k?' selected':'');
        b.textContent=lbl;
        b.addEventListener('click',()=>{if(this.cb.onSetDifficulty)this.cb.onSetDifficulty(k);this.refreshSettings();});
        dr.appendChild(b);
      }
    }
    const ab=$('set-audio-btn');if(ab){ab.textContent='ЗВУК: '+(st.audio?'ВКЛ':'ВЫКЛ');ab.classList.toggle('selected',!!st.audio);}
  }
  pageForBird(id){const i=BIRDS.findIndex(b=>b.id===id);return i>=0?i:0;}
  renderStripPage(){}
  stepBird(delta){
    const idx=BIRDS.findIndex(b=>b.id===this.selectedBird);
    const nextIdx=((idx<0?0:idx)+delta+BIRDS.length)%BIRDS.length;
    this.selectBird(BIRDS[nextIdx].id);
  }
  selectBird(id){
    this.selectedBird=id;this.weaponIdx=0;this.rocketIdx=0;
    this.stripPage=this.pageForBird(id);
    document.querySelectorAll('.bird-chip').forEach(c=>c.classList.toggle('selected',c.id==='chip-'+id));
    this.refresh();if(this.cb.onSelectBird)this.cb.onSelectBird(id);
  }
  selectWeapon(idx){
    this.weaponIdx=idx;const b=BIRDS.find(x=>x.id===this.selectedBird);
    this.refresh();if(this.cb.onSelectWeapon)this.cb.onSelectWeapon(idx,b.weapons[idx]);
  }
  selectRocket(idx){
    this.rocketIdx=idx;const b=BIRDS.find(x=>x.id===this.selectedBird);
    this.refresh();if(this.cb.onSelectRocket)this.cb.onSelectRocket(idx,b.loadout.rockets[idx]);
  }
  setLoadoutTab(tab){this.loadoutTab=tab;this.refresh();}
  refresh(){
    const idx=BIRDS.findIndex(x=>x.id===this.selectedBird);
    const b=BIRDS[idx<0?0:idx];if(!b)return;
    const fac=FACTIONS[this.faction]||FACTIONS.wagner;
    const ctry=countryOfFaction(this.faction);
    $('ab-name').textContent=`${ctry.name} · ${fac.name}`;
    $('ab-call').textContent=fac.callsign;
    $('ab-name').style.color=fac.color;
    $('ab-ico').innerHTML=FAC_ICON[this.faction]||FAC_ICON.wagner;
    $('ab-ico').style.color=fac.color;
    const fsw=$('faction-switcher');if(fsw)fsw.style.setProperty('--fac-col',fac.color);

    const up=$('unit-pills');
    if(up){
      up.innerHTML=ctry.units.map(u=>{
        const uid=u.id||u;const f=FACTIONS[uid];if(!f)return '';
        return `<button type="button" class="unit-pill${uid===this.faction?' selected':''}" data-u="${uid}">${u.label||f.short}</button>`;
      }).join('');
      up.querySelectorAll('.unit-pill').forEach(btn=>btn.addEventListener('click',()=>this.selectFaction(btn.dataset.u)));
    }

    const swName=$('sw-name'),swCount=$('sw-count'),swCls=$('sw-cls');
    if(swName)swName.textContent=b.name;
    if(swCount)swCount.textContent=`${String((idx<0?0:idx)+1).padStart(2,'0')} / ${BIRDS.length}`;
    if(swCls)swCls.innerHTML=`<span style="color:${CLS_COLOR[b.cls]||'#7ad0ff'};display:inline-flex;align-items:center;gap:4px">${CLS_ICON[b.cls]||''}${CLASSES[b.cls]}</span>`;

    $('bc-name').textContent=b.name;$('bc-latin').textContent=b.latin;
    const perkEl=$('bc-perk');if(perkEl)perkEl.textContent=b.perk||('Класс: '+(CLASSES[b.cls]||b.cls));
    const fcEl=$('bc-flare-chip');if(fcEl)fcEl.textContent='ЛТЦ ×'+(b.flares||8)+' · T';
    $('bc-desc').textContent=b.desc;$('bc-use').textContent=b.use;
    const st=b.stats;
    const SI={
      spd:'<svg viewBox="0 0 24 24" width="15" height="15"><path d="M4 15a8 8 0 1 1 16 0" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 15l4-5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      acc:'<svg viewBox="0 0 24 24" width="15" height="15"><path d="M13 3L6 13h5l-1 8 8-11h-5z" fill="currentColor"/></svg>',
      mnv:'<svg viewBox="0 0 24 24" width="15" height="15"><path d="M20 12a8 8 0 1 1-2.4-5.7M18 3v4h-4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      arm:'<svg viewBox="0 0 24 24" width="15" height="15"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" fill="currentColor" opacity=".9"/></svg>'
    };
    $('bc-stats').innerHTML=[['СКОРОСТЬ',st.spd,SI.spd],['УСКОР.',st.acc||50,SI.acc],['МАНЁВР',st.mnv,SI.mnv],['БРОНЯ',st.arm,SI.arm]]
      .map(([n,v,ico])=>`<div class="stat-row" title="${n}"><span class="stat-ico">${ico}</span><span class="stat-lbl">${n}</span><div class="stat-track"><div class="stat-fill" style="width:${Math.min(100,v)}%"></div></div><b>${v}</b></div>`).join('');
    const chipEl=$('bc-class-chip');
    chipEl.innerHTML=`${CLS_ICON[b.cls]||''}<span>${CLASSES[b.cls]}</span>`;
    chipEl.style.setProperty('--cls',CLS_COLOR[b.cls]||'#7ad0ff');
    const PI=[
      '<svg viewBox="0 0 24 24" width="12" height="12"><circle cx="12" cy="14" r="6" fill="currentColor"/></svg>',
      '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M3 12h18M6 12V8M12 12V6M18 12V8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M3 19L9 8l4 6 3-4 5 9z" fill="currentColor"/></svg>',
      '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M4 15a8 8 0 1 1 16 0" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 15l5-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M3 8h9a3 3 0 1 1-3 3M2 12h13" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M12 3v10M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M13 2L6 13h5l-2 9 9-12h-6z" fill="currentColor"/></svg>',
      '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M4 18l8-12 8 12" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
      '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M4 12a8 8 0 1 1 8 8" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
      '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M2 14Q12 6 22 10" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
      '<svg viewBox="0 0 24 24" width="12" height="12"><path d="M20 12a8 8 0 1 1-2.4-5.7M18 3v4h-4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" width="12" height="12"><circle cx="9" cy="6" r="2" fill="currentColor"/><path d="M9 9v5l3 6M9 14l-3 6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'
    ];
    $('bc-phys').innerHTML=[
      [b.mass+'кг','МАССА'],[b.span+'м','РАЗМАХ'],[b.ceiling+'м','ПОТОЛОК'],[b.max,'МАКС КМ/Ч'],
      [b.cruise,'КРЕЙСЕР'],[b.stall,'СВАЛ'],[b.accel,'РАЗГОН М/С²'],[b.climb,'СКОРОП.'],
      [b.roll+'°/с','КРЕН'],[b.glide+':1','КАЧЕСТВО'],[b.turn+'°/с','ВИРАЖ'],[b.ground+'м/с','БЕГ']
    ].map(([v,l],i)=>`<div class="phys-tile" title="${l}">${PI[i]}<div class="pv">${v}</div><div class="pl">${l}</div></div>`).join('');
    $('bc-abilities').innerHTML=`
      <div class="ab-pill">${STI.spec}<span><b>F</b> ${b.specName}</span></div>
      <div class="ab-pill ult">${STI.ult}<span><b>G</b> ${b.ultName}</span></div>`;

    const ICONS={
      burst:'<path d="M4 14h12M13 10l7 4-7 4" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="6" cy="14" r="2.4" fill="currentColor"/>',
      rapid:'<path d="M3 11h18M3 17h13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="11" r="2" fill="currentColor"/>',
      slug:'<path d="M4 14h11" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M15 8l7 6-7 6z" fill="currentColor"/>',
      rocket:'<path d="M3 17Q12 6 21 5Q18 16 9 20z" fill="currentColor"/>',
      missile:'<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 2a10 10 0 0 1 8 5M12 22a10 10 0 0 1-8-5" stroke="currentColor" stroke-width="2" fill="none"/>',
      arh:'<circle cx="12" cy="12" r="3.5" fill="currentColor"/><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="4 3"/>',
      atgm:'<path d="M3 12h15l3-3v6l-3-3" fill="currentColor"/><path d="M6 7l3 5-3 5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
      swarm:'<circle cx="7" cy="8" r="2.5" fill="currentColor"/><circle cx="15" cy="9" r="2.5" fill="currentColor"/><circle cx="11" cy="16" r="2.5" fill="currentColor"/>',
      bomb:'<ellipse cx="10" cy="15" rx="6" ry="7" fill="currentColor" transform="rotate(-30 10 15)"/><path d="M14 8l5-4 2 3" stroke="currentColor" stroke-width="1.8" fill="none"/>',
      cluster:'<circle cx="8" cy="9" r="3" fill="currentColor"/><circle cx="16" cy="8" r="2.6" fill="currentColor"/><circle cx="12" cy="16" r="3.2" fill="currentColor"/>',
      seed:'<path d="M12 3Q20 12 12 21Q4 12 12 3z" fill="currentColor"/>',
      emp:'<path d="M13 2L6 13h5l-2 9 9-12h-6z" fill="currentColor"/>',
      mine:'<circle cx="12" cy="13" r="6" fill="currentColor"/><path d="M12 4v4M5 8l3 3M19 8l-3 3" stroke="currentColor" stroke-width="2"/>',
      default:'<circle cx="12" cy="12" r="5" fill="currentColor"/>'
    };
    const combos=b.combos&&b.combos.length?b.combos:[{gun:b.weapons[0],rocket:b.loadout.rockets[0]}];
    const cIdx=Math.min(Math.max(0,this.comboIdx||0),combos.length-1);
    const cTitle=$('combo-title');
    if(cTitle)cTitle.textContent='КОМБИНАЦИЯ '+(cIdx+1)+'/'+combos.length+' · '+((FACTIONS[this.faction]||{}).short||'');
    const cp=$('combo-prev'),cn=$('combo-next');
    if(cp)cp.onclick=()=>{if(this.cb.onSelectCombo)this.cb.onSelectCombo(cIdx-1);};
    if(cn)cn.onclick=()=>{if(this.cb.onSelectCombo)this.cb.onSelectCombo(cIdx+1);};
    const wl=$('weapon-list');wl.innerHTML='';
    const comboPair=[combos[cIdx].gun,combos[cIdx].rocket].filter(Boolean);
    const list=comboPair.map((w,i)=>({w,i,kindSlot:i===0?'gun':'rocket'}));
    list.forEach(({w,i,kindSlot})=>{
      const btn=document.createElement('button');
      btn.className='btn weapon-opt selected';
      const bar=(label,val,max,cls,unit='')=>`<span class="wbar"><span class="wl">${label}</span><span class="wt"><span class="wf ${cls}" style="width:${Math.min(100,val/max*100)}%"></span></span><span class="wv">${val}${unit}</span></span>`;
      const isMissile=['missile','arh','atgm','swarm','rocket','seed'].includes(w.kind);
      const isBomb=['bomb','cluster','mine'].includes(w.kind);
      let barsHtml='';
      let statsText='';
      if(isMissile){
        const roleTag=w.role==='air'?'A/A · В-В':w.role==='ground'?'A/G · В-З':'В-В/В-З';
        barsHtml=`${bar('БЧ',w.warheadKg||Math.round(w.dmg*0.18),28,'dmg','кг')}${bar('G',w.maxG||22,55,'rof','G')}`;
        statsText=`${roleTag} · ${w.realVel||w.speed} м/с · ${w.guidance||'ГСН'}${w.aoe?' · R'+w.aoe+'м':''}${w.count>1?' · ×'+w.count:''}`;
      }else if(isBomb){
        barsHtml=`${bar('БЧ',w.warheadKg||Math.round(w.dmg*2.2),520,'dmg','кг')}${bar('ЗОНА',w.aoe||16,24,'rof','м')}`;
        statsText=`СБРОС · БЧ ${w.warheadKg||250} кг · Фугас R${w.aoe||16}м${w.count>1?' · кассета ×'+w.count:''}`;
      }else{
        barsHtml=`${bar('УРН',w.dmg,70,'dmg')}${bar('ТЕМП',w.rpm||Math.round(w.rof*60),6000,'rof')}${bar('ОТД',w.recoil,8,'rec')}`;
        statsText=`${w.caliber||w.realVel+' м/с'} · ${w.rpm||Math.round(w.rof*60)} в/м · ${w.realVel||w.speed} м/с`;
      }
      if(!ICONS.shotgun)ICONS.shotgun='<circle cx="7" cy="9" r="2.2" fill="currentColor"/><circle cx="13" cy="7" r="2.2" fill="currentColor"/><circle cx="18" cy="10" r="2.2" fill="currentColor"/><circle cx="9" cy="15" r="2.2" fill="currentColor"/><circle cx="16" cy="16" r="2.2" fill="currentColor"/>';
      btn.innerHTML=`<span class="w-ico"><svg viewBox="0 0 24 24" width="20" height="20">${ICONS[w.kind]||ICONS.default}</svg></span>
        <span class="w-main"><span class="w-name">${w.name.split(' — ')[1]||w.name}</span>
        <span class="w-bars">${barsHtml}</span>
        <span class="w-stats">${statsText}</span></span>
        <span class="w-guide-btn" title="Подробно: запуск и ТТХ" aria-label="Подробно об оружии">i</span>`;
      btn.addEventListener('click',()=>{
        if(kindSlot==='rocket')this.selectRocket(b.loadout.rockets.indexOf(w));
        else this.selectWeapon(b.weapons.indexOf(w));
      });
      const gb=btn.querySelector('.w-guide-btn');
      if(gb)gb.addEventListener('click',ev=>{ev.stopPropagation();this.openWeaponGuide(w,kindSlot);});
      wl.appendChild(btn);
    });
    document.querySelectorAll('.bird-chip').forEach(c=>c.classList.toggle('selected',c.id==='chip-'+b.id));
  }
  openWeaponGuide(w,slot){
    if(!w)return;
    const isRocket=slot==='rocket'||['missile','arh','atgm','swarm','rocket'].includes(w.kind);
    const isBomb=['bomb','cluster','mine'].includes(w.kind);
    const title=$('wg-title'),sub=$('wg-sub'),body=$('wg-body');
    if(title)title.textContent=w.name;
    const roleLine=isRocket?('Роль: '+(w.role==='air'?'воздух–воздух (A/A) — только воздушные цели':w.role==='ground'?'воздух–земля (A/G) — только наземные цели':'универсальная')):isBomb?'Сброс с бомбоприцелом [B]':'Пушка — огонь прямой наводкой, захват цели не нужен и недоступен';
    if(sub)sub.textContent=roleLine;
    let launch='';
    if(isBomb)launch='КАК СБРАСЫВАТЬ: взлететь → [B] бомбоприцел → навести маркер упреждения → ЛКМ сброс. Без бомб в комбинации прицел не откроется.';
    else if(isRocket&&w.role==='air')launch='КАК ПУСКАТЬ: [H] режим оружия → ПКМ LOCK по воздушной цели (ромб на птице/вертолёте) → ЛКМ пуск. По наземной технике эта ракета не захватится.';
    else if(isRocket&&w.role==='ground')launch='КАК ПУСКАТЬ: [H] режим оружия → ПКМ LOCK по наземной цели (ромб на технике) → ЛКМ пуск. По воздушным целям не захватится.';
    else if(isRocket)launch='КАК ПУСКАТЬ: [H] → ПКМ LOCK по цели → ЛКМ пуск.';
    else if(w.kind==='shotgun')launch='КАК СТРЕЛЯТЬ: [H] режим оружия → ЛКМ. Дробь работает только вблизи (до ~120 м): 8 дробин веером, дальше почти без урона.';
    else launch='КАК СТРЕЛЯТЬ: [H] режим оружия → ЛКМ прямой наводкой. LOCK для пушки не работает — цельтесь сами.';
    const rows=[];
    const add=(k,v)=>{if(v!==undefined&&v!==null&&v!==0)rows.push(`<div class="cg-row"><span>${k}</span><span><kbd>${v}</kbd></span></div>`);};
    add('Урон',w.dmg);
    add('БЧ, кг',w.warheadKg||(isRocket?Math.round((w.dmg||0)*0.18):undefined));
    add('Темп, в/м',w.rpm||(w.rof?Math.round(w.rof*60):undefined));
    add('Скорость, м/с',w.realVel||w.speed);
    add('Дальность, м',w.realRange||w.range);
    add('Наведение',w.guidance);
    add('Перегрузка, G',w.maxG);
    add('Радиус взрыва, м',w.aoe);
    add('Снарядов за выстрел',w.count&&w.count>1?w.count:undefined);
    add('Калибр',w.caliber);
    add('Отдача',w.recoil);
    if(body)body.innerHTML=`<div>${launch}</div><div class="controls-grid">${rows.join('')}</div><div style="opacity:.8">Комбинация задана группировкой: пушка и ракета меняются вместе клавишами [Z]/[X] или стрелками панели. Снаряжение под конкретную страну и подразделение уже подобрано — здесь только описание.</div>`;
    this.openModal('weapon-guide-modal');
  }
  setStatusWeather(){}
  setStatusMission(){}
  setStatusAudio(on){
    const e=$('st-audio');if(!e)return;
    e.innerHTML=`${STI.audio}<span class="sc-lbl">ЗВУК</span><b>${on?'ВКЛ':'ВЫКЛ'}</b>`;
    e.classList.toggle('active',!!on);
    if($('settings-modal')?.classList.contains('on'))this.refreshSettings();
  }
  setStatusDifficulty(label){
    const e=$('st-diff');if(e)e.innerHTML=`${STI.ai}<span class="sc-lbl">ИИ</span><b>${label}</b>`;
    if($('settings-modal')?.classList.contains('on'))this.refreshSettings();
  }
  setStatusQuality(){if($('settings-modal')?.classList.contains('on'))this.refreshSettings();}
  openMissions(keepPage=false){
    const trainDone=this.cb.isTrainingDone?this.cb.isTrainingDone():false;
    if(!keepPage){
      this.missionPage=0;
      if(!trainDone)this.missionFilter='train';
      else if(!['train','russia','ukraine','usa','nato'].includes(this.missionFilter))this.missionFilter='russia';
    }
    this.renderMissionsPage();
    this.openModal('missions-modal');
  }
  setBriefTab(tab='dossier'){
    this.briefTab=tab;
    document.querySelectorAll('#brief-modal .btab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));
    document.querySelectorAll('#brief-modal .brief-pane').forEach(p=>p.classList.toggle('active',p.id==='bp-'+tab));
  }
  renderMissionsPage(){
    const list=$('mission-list');if(!list)return;
    const trainDone=this.cb.isTrainingDone?this.cb.isTrainingDone():false;
    const completed=new Set(this.cb.getCompleted?this.cb.getCompleted():[]);
    const sub=$('missions-sub');
    if(sub){
      sub.style.color='';
      sub.textContent=trainDone
        ?`Пройдено ${completed.size} / ${MISSIONS.length} операций · Выберите страну`
        :`Учебный полигон 01–03: завершите все 3 урока, чтобы разблокировать кампании стран`;
    }
    document.querySelectorAll('#mission-filters .mf-pill').forEach(p=>{
      const pf=p.dataset.f;
      p.classList.toggle('selected',pf===this.missionFilter);
      const isLockTab=pf!=='train'&&!trainDone;
      p.classList.toggle('locked-tab',isLockTab);
      const base={train:'ОБУЧЕНИЕ',russia:'РОССИЯ',ukraine:'УКРАИНА',usa:'США',nato:'ЕС / НАТО'}[pf]||pf;
      p.innerHTML=isLockTab?`${STI.lock}<span>${base}</span>`:base;
    });
    const unlocked=this.cb.getUnlocked?this.cb.getUnlocked():99;
    const f=this.missionFilter||'train';
    const filtered=MISSIONS.filter(m=>{
      if(f==='train')return m.id<=3||!m.playerFaction;
      const mc=COUNTRY_OF_MISSION[m.playerFaction]||'russia';
      return mc===f;
    });
    const per=6,pages=Math.max(1,Math.ceil(filtered.length/per));
    this.missionPage=Math.max(0,Math.min(this.missionPage||0,pages-1));
    const slice=filtered.slice(this.missionPage*per,(this.missionPage+1)*per);
    $('missions-page').textContent=`${this.missionPage+1} / ${pages}`;
    $('missions-prev').disabled=this.missionPage<=0;
    $('missions-next').disabled=this.missionPage>=pages-1;
    list.innerHTML='';
    for(const m of slice){
      const map=mapById(m.mapId);const cmd=COMMANDERS[m.commander];
      const isDone=completed.has(m.id);
      const locked=m.id>unlocked&&!isDone;
      const card=document.createElement('div');card.className='mission-card'+(locked?' locked':'')+(isDone?' done':'');
      card.innerHTML=`
        <div class="mc-thumb-wrap"><img class="mc-thumb" src="./maps/${map.id}.jpg" alt="${map.name}"/>
          <span class="mc-num">${String(m.id).padStart(2,'0')} · ${map.timeName}</span>
          ${isDone?`<span class="mc-done">${STI.check}</span>`:(locked?`<span class="mc-lock">${STI.lock}</span>`:'')}
        </div>
        <div class="mc-title">${m.title}</div>
        <div class="mc-row"><span class="portrait-sm">${portraitSVG(m.commander,38)}</span>
        <span class="mc-cmd">${cmd.name}<small>${map.name}</small></span></div>`;
      card.addEventListener('click',()=>{this.selectedMission=m.id;this.closeModal('missions-modal');this.openBriefing(m);});
      list.appendChild(card);
    }
  }
  openBriefing(m){
    const map=mapById(m.mapId);const cmd=COMMANDERS[m.commander];
    const enemyKey=m.bossKind==='valkyria'?'bossvalk':m.bossKind==='frigate'?'bossfrig':m.id===99?'bossvalk':m.id===100?'bossfrig':(m.enemy==='isis'?(m.id>=61&&m.id<=81?'tuareg':'isis'):m.enemy==='ukr'?'magyar':m.enemy==='ru'?'vks':m.enemy==='nato'?'nato':m.enemy==='usa'?'usa':'africa');
    const enemyCmd=COMMANDERS[enemyKey]||COMMANDERS.isis;
    if(m.playerFaction&&m.playerFaction!==this.faction)this.selectFaction(m.playerFaction);
    const fac=FACTIONS[this.faction]||FACTIONS.wagner;
    $('br-title').textContent=`ОПЕРАЦИЯ ${String(m.id).padStart(2,'0')} · ${m.title.toUpperCase()}`;
    $('br-sub').textContent=`${m.act?m.act+' · ':''}${map.name} · ${map.timeName} · ${m.playerFaction?fac.name:'УЧЕБНЫЙ БОРТ'}`;
    $('br-portrait').innerHTML=portraitSVG(m.commander,92);
    $('br-cname').textContent=cmd.name;$('br-crole').textContent=cmd.role;$('br-cquote').textContent='«'+cmd.quote+'»';
    $('br-eportrait').innerHTML=portraitSVG(enemyCommanderPortrait(m.enemy,m.id,m.bossKind),92);
    $('br-ename').textContent=enemyCmd.name;$('br-erole').textContent=enemyCmd.role;$('br-equote').textContent='«'+enemyCmd.quote+'»';
    $('br-brief').textContent=m.brief;
    const mi=$('br-map-img');if(mi){mi.src=`./maps/${map.id}.jpg`;mi.alt=map.name;}
    if($('br-map-name'))$('br-map-name').textContent=map.name;
    if($('br-map-mood'))$('br-map-mood').textContent=map.timeName;
    if($('br-map-desc'))$('br-map-desc').textContent=map.desc;
    const diamKm=((WORLD_RADIUS*2)/1000).toFixed(0);
    if($('br-map-coords'))$('br-map-coords').textContent=`ВЫСАДКА: X ${map.spawn.x} М · Z ${map.spawn.z} М · АРЕНА ${diamKm}×${diamKm} КМ`;
    const recBox=$('br-rec');
    if(recBox){
      const recs=m.recList?.length?m.recList:(m.rec?.birds||[]).map(id=>({id,why:m.rec?.why||''}));
      if(recs.length){
        const cards=recs.map(r=>{
          const b=BIRDS.find(x=>x.id===r.id);if(!b)return '';
          const sel=b.id===this.selectedBird?' active':'';
          return `<button type="button" class="rec-card${sel}" data-bird="${b.id}">
            <div class="rc-top"><strong>${b.name}</strong><span>${CLASSES[b.cls]}</span></div>
            <div class="rc-why">${r.why||b.perk||''}</div>
          </button>`;
        }).join('');
        recBox.innerHTML=`<div class="rec-head">РЕКОМЕНДОВАННЫЕ ПТИЦЫ (${recs.length})</div><div class="rec-cards">${cards}</div>`;
        recBox.querySelectorAll('.rec-card').forEach(btn=>btn.addEventListener('click',()=>{
          this.selectBird(btn.dataset.bird);
          recBox.querySelectorAll('.rec-card').forEach(x=>x.classList.toggle('active',x.dataset.bird===btn.dataset.bird));
        }));
      }else recBox.innerHTML='';
    }
    $('br-steps').innerHTML=m.steps.map(s=>`<li>${s.text}</li>`).join('');
    this.setBriefTab('dossier');
    this.openModal('brief-modal');
  }
  showPause(sub,presets,currentPreset,onPreset){
    $('pause-sub').textContent=sub||'';
    const row=$('preset-row');row.innerHTML='';
    for(const p of presets){
      const b=document.createElement('button');b.className='btn preset-opt'+(p.name===currentPreset?' selected':'');
      b.innerHTML=`<span class="ps-name">${p.name}</span><span class="ps-desc">${p.desc}</span>`;
      b.addEventListener('click',()=>{onPreset(p);this.showPause(sub,presets,p.name,onPreset);});
      row.appendChild(b);
    }
    this.openModal('pause-modal');
  }
  showResult({title,sub,stats,nextLabel}){
    $('res-title').textContent=title;$('res-sub').textContent=sub;
    $('result-stats').innerHTML=stats.map(([v,l])=>`<div class="rstat"><div class="rv">${v}</div><div class="rl">${l}</div></div>`).join('');
    $('res-next').textContent=nextLabel||'СЛЕДУЮЩАЯ ОПЕРАЦИЯ';
    this.openModal('result-modal');
  }
  startFreeRoam(){this.cb.onFreeRoam&&this.cb.onFreeRoam();}
  show(on){
    $('hangar').classList.toggle('on',on);
    if(!on)this.closeAllModals();
  }
}
