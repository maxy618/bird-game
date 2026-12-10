import { BIRDS,CLASSES,FACTIONS } from '../birds/BirdSpecs.js';
import { MISSIONS,MAPS,mapById,COMMANDERS } from '../missions/Missions.js';
import { portraitSVG,enemyCommanderPortrait } from './Portraits.js';
const $=id=>document.getElementById(id);

const STI={
  mission:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 21V4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M5 5h14l-4 4 4 4H5" fill="currentColor"/></svg>',
  radio:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M9 18V5l12-2v13" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="18" cy="16" r="3" fill="currentColor"/></svg>',
  audio:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 10v4h4l6 5V5L8 10H4Z" fill="currentColor"/><path d="M17 9a4 4 0 0 1 0 6" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>',
  ai:'<svg viewBox="0 0 24 24" width="14" height="14"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9.8" cy="12" r="1.3" fill="currentColor"/><circle cx="14.2" cy="12" r="1.3" fill="currentColor"/><path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  settings:'<svg viewBox="0 0 24 24" width="15" height="15"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  battle:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/></svg>',
  lock:'<svg viewBox="0 0 24 24" width="13" height="13"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  check:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  grid:'<svg viewBox="0 0 24 24" width="17" height="17"><rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" fill="currentColor" opacity=".75"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor" opacity=".75"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor"/></svg>',
  prev:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M15 5L8 12l7 7" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  next:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  spec:'<svg viewBox="0 0 24 24" width="14" height="14"><path d="M13 2L5 14h6l-1 8 9-12h-6z" fill="currentColor"/></svg>',
  ult:'<svg viewBox="0 0 24 24" width="14" height="14"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/></svg>'
};

const FAC_ICON={
  wagner:'<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="10" r="6" fill="currentColor"/><rect x="9" y="15" width="6" height="4" rx="1" fill="currentColor"/><circle cx="9.8" cy="10" r="1.4" fill="#141414"/><circle cx="14.2" cy="10" r="1.4" fill="#141414"/></svg>',
  ru:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 3l2.4 5.5 6 .6-4.5 4 1.4 5.9L12 16l-5.3 3 1.4-5.9-4.5-4 6-.6z" fill="currentColor"/></svg>',
  ukr:'<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 3v17M7 6v7c0 3 2.5 5 5 5s5-2 5-5V6M4 4v6M20 4v6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
  africa:'<svg viewBox="0 0 24 24" width="20" height="20"><circle cx="12" cy="11" r="4.5" fill="currentColor"/><path d="M12 3v2M12 17v4M4 11h2M18 11h2M6.4 5.4l1.4 1.4M16.2 15.2l1.4 1.4M17.6 5.4l-1.4 1.4M7.8 15.2l-1.4 1.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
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

export class Hangar{
  constructor(callbacks){
    this.cb=callbacks;
    this.selectedBird='berkut';this.faction='wagner';this.weaponIdx=0;this.rocketIdx=0;this.loadoutTab='guns';this.selectedMission=1;
    this.stripPage=0;this.missionPage=0;
    this.build();
  }
  el(tag,id,cls,parent,text){const e=document.createElement(tag);if(id)e.id=id;if(cls)e.className=cls;if(text)e.textContent=text;(parent||document.body).appendChild(e);return e;}
  build(){
    const root=this.el('div','hangar');

    // --- Верх: центральный переключатель стороны (как птиц) + справа музыка, звук, ИИ и Настройки
    const top=this.el('div','hangar-top','',root);
    this.el('div','ht-spacer','ht-spacer',top);

    const fsw=this.el('div','faction-switcher','glass lg-capsule',top);
    fsw.innerHTML=`
      <button class="nav-arrow sw-arrow" id="fac-prev" title="Предыдущая сторона" aria-label="Предыдущая сторона">${STI.prev}</button>
      <button class="fac-center" id="fac-center" title="Переключить сторону">
        <span class="ab-ico" id="ab-ico">${FAC_ICON.wagner}</span>
        <span class="fac-texts">
          <strong id="ab-name">ЧВК «ВАГНЕР»</strong>
          <small id="ab-call">ВАГНЕР-1</small>
        </span>
      </button>
      <button class="nav-arrow sw-arrow" id="fac-next" title="Следующая сторона" aria-label="Следующая сторона">${STI.next}</button>`;
    $('fac-prev').addEventListener('click',()=>this.stepFaction(-1));
    $('fac-next').addEventListener('click',()=>this.stepFaction(1));
    $('fac-center').addEventListener('click',()=>this.stepFaction(1));

    const status=this.el('div','hangar-status','glass lg-pill',top);
    status.innerHTML=`
      <button class="status-chip" id="st-radio" title="Музыка LAZZY FM">${STI.radio}<span class="sc-lbl">МУЗЫКА</span><b>ВЫКЛ</b></button>
      <button class="status-chip" id="st-audio" title="Звук и рация">${STI.audio}<span class="sc-lbl">ЗВУК</span><b>ВЫКЛ</b></button>
      <button class="status-chip" id="st-diff" title="Сложность ботов (ИИ)">${STI.ai}<span class="sc-lbl">ИИ</span><b>НОРМА</b></button>
      <button class="status-chip" id="st-settings" title="Настройки игры и графики">${STI.settings}<span class="sc-lbl">НАСТРОЙКИ</span></button>`;
    $('st-audio').addEventListener('click',()=>this.cb.onToggleAudio&&this.cb.onToggleAudio());
    $('st-diff').addEventListener('click',()=>this.cb.onCycleDifficulty&&this.cb.onCycleDifficulty());
    $('st-radio').addEventListener('click',()=>this.cb.onToggleRadio&&this.cb.onToggleRadio());
    $('st-settings').addEventListener('click',()=>this.openSettings());

    // --- Левая стеклянная карточка: характеристики вида + физика + Q/E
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
        <span id="bc-flare-chip" title="Ложные тепловые цели (клавиша G)"></span>
      </div>
      <div class="bc-perk" id="bc-perk"></div>
      <div class="reveal-text"><div class="desc" id="bc-desc"></div><div class="use" id="bc-use"></div></div>
      <div id="bc-stats"></div>
      <div class="phys-grid" id="bc-phys"></div>
      <div id="bc-abilities"></div>`;
    $('bc-info').addEventListener('click',()=>card.classList.toggle('revealed'));

    // --- Правая стеклянная панель: вооружение
    const side=this.el('div','hangar-side','',root);
    side.innerHTML=`<div id="weapon-box" class="glass lg-panel"><div class="wb-tabs"><button class="wb-tab" id="wb-tab-guns">ОРУЖИЕ</button><button class="wb-tab" id="wb-tab-rockets">РАКЕТЫ</button></div><div id="weapon-list"></div></div>`;

    // --- Низ: чистый Liquid Glass скролл-док со стрелками ◀ ▶ и главными кнопками (без полосы карточек!)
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
    catBtn.title='Все 30 птиц';
    catBtn.setAttribute('aria-label','Все 30 птиц');
    catBtn.innerHTML=STI.grid;
    catBtn.addEventListener('click',()=>this.openModal('catalog-modal'));
    const ctrlBtn=this.el('button','btn-controls','btn icon-only lg-icon',actions);
    ctrlBtn.title='Управление';
    ctrlBtn.setAttribute('aria-label','Управление');
    ctrlBtn.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18"><rect x="3" y="6" width="18" height="12" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 11h.01M11 11h.01M15 11h.01M17 11h.01M8 14.5h8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    ctrlBtn.addEventListener('click',()=>this.openModal('controls-modal'));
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
    // Каталог всех 30 видов в стиле Liquid Glass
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

    const m=this.el('div','missions-modal','modal');
    m.innerHTML=`<div class="sheet glass lg-modal">
      <div class="sheet-head"><h2>ОПЕРАЦИИ · КАМПАНИЯ</h2><div class="sub">${MISSIONS.length} операций · ${MAPS.length} карт</div></div>
      <div class="sheet-body"><div id="mission-list"></div></div>
      <div class="sheet-foot brief-btns" style="align-items:center">
        <button class="nav-arrow" id="missions-prev" aria-label="Назад">${STI.prev}</button>
        <span id="missions-page">1 / 4</span>
        <button class="nav-arrow" id="missions-next" aria-label="Вперёд">${STI.next}</button>
        <button class="btn" id="missions-close">ЗАКРЫТЬ</button>
      </div></div>`;
    const b=this.el('div','brief-modal','modal');
    b.innerHTML=`<div class="sheet glass lg-modal">
      <div class="sheet-head"><h2 id="br-title">—</h2><div class="sub" id="br-sub"></div></div>
      <div class="sheet-body">
        <div class="brief-flex">
          <div class="brief-side"><div id="br-portrait"></div><div class="b-name" id="br-cname"></div><div class="b-role" id="br-crole"></div><div class="b-quote" id="br-cquote"></div></div>
          <div class="brief-side"><div id="br-eportrait"></div><div class="b-name" id="br-ename"></div><div class="b-role" id="br-erole"></div><div class="b-quote" id="br-equote"></div></div>
        </div>
        <p id="br-brief"></p>
        <div class="brief-rec" id="br-rec"></div>
        <ol class="brief-steps" id="br-steps"></ol>
        <div class="controls-grid">
          <div class="cg-title">УПРАВЛЕНИЕ</div>
          <div class="cg-row"><span>Полёт 360° / Земля</span><span><kbd>Мышь</kbd> <kbd>WASD/A-D</kbd></span></div>
          <div class="cg-row"><span>Огонь · Лок ПКМ · ЛТЦ · Когти</span><span><kbd>ЛКМ/ПКМ</kbd> <kbd>G · K</kbd></span></div>
          <div class="cg-row"><span>Пушка · Ракета · Прицел · ТВП</span><span><kbd>Z · X</kbd> <kbd>V · T</kbd></span></div>
          <div class="cg-row"><span>Бомбоприцел · Способн. Q/E</span><span><kbd>B</kbd> <kbd>Q/E → ЛКМ</kbd></span></div>
        </div>
      </div>
      <div class="sheet-foot brief-btns"><button class="btn primary lg-cta" id="br-start">В БОЙ</button><button class="btn" id="br-back">НАЗАД</button></div></div>`;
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
      <div class="sheet-head"><h2>УПРАВЛЕНИЕ</h2><div class="sub">Мышь — курс 360° · Alt — курсор · V — прицел · B — бомбоприцел · T — ТВП</div></div>
      <div class="sheet-body"><div class="controls-grid">
        <div class="cg-row"><span>Курс 360° / петли · обзор</span><span><kbd>Мышь</kbd> · <kbd>C</kbd></span></div>
        <div class="cg-row"><span>Тяга / крен-бочка / форсаж</span><kbd>W·S / A·D / Shift</kbd></div>
        <div class="cg-row"><span>Огонь / пуск ракеты в лок</span><kbd>ЛКМ</kbd></div>
        <div class="cg-row"><span>Лок / сброс цели у перекрестия</span><kbd>ПКМ</kbd></div>
        <div class="cg-row"><span>Пушка · Ракета (В-В / В-З)</span><span><kbd>Z</kbd> · <kbd>X</kbd></span></div>
        <div class="cg-row"><span>ЛТЦ (флейрс) · Когти</span><span><kbd>G</kbd> · <kbd>K / СКМ</kbd></span></div>
        <div class="cg-row"><span>Оптика/ГСН · Зум · ТВП</span><span><kbd>V</kbd> · <kbd>Колесо</kbd> · <kbd>T</kbd></span></div>
        <div class="cg-row"><span>Бомбоприцел (выравн. + упрежд.)</span><kbd>B</kbd></div>
        <div class="cg-row"><span>Способности (прицел → пуск)</span><span><kbd>Q</kbd> / <kbd>E</kbd> (→ <kbd>ЛКМ</kbd>)</span></div>
        <div class="cg-row"><span>Взлёт / Посадка · Турель · Радар</span><span><kbd>Space</kbd>/<kbd>F</kbd> · <kbd>H</kbd>/<kbd>R</kbd></span></div>
      </div></div>
      <div class="sheet-foot brief-btns"><button class="btn primary lg-cta" id="controls-close">ПОНЯТНО</button></div></div>`;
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
          <div class="set-lbl">АУДИО И МУЗЫКА</div>
          <div class="set-pills">
            <button class="btn" id="set-audio-btn">ЗВУК: ВЫКЛ</button>
            <button class="btn" id="set-radio-btn">МУЗЫКА: ВЫКЛ</button>
          </div>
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
    $('set-radio-btn').addEventListener('click',()=>{if(this.cb.onToggleRadio)this.cb.onToggleRadio();setTimeout(()=>this.refreshSettings(),250);});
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
  stepFaction(delta){
    const order=['wagner','ru','ukr','africa'];
    const i=order.indexOf(this.faction);
    const next=order[((i<0?0:i)+delta+order.length)%order.length];
    this.selectFaction(next);
  }
  selectFaction(fid){
    this.faction=fid;
    this.refresh();if(this.cb.onSelectFaction)this.cb.onSelectFaction(fid);
  }
  openSettings(){
    this.refreshSettings();
    this.openModal('settings-modal');
  }
  refreshSettings(){
    const st=this.cb.getSettingsState?this.cb.getSettingsState():{preset:'HIGH',diff:'normal',audio:false,radio:false};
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
    const rb=$('set-radio-btn');if(rb){rb.textContent='МУЗЫКА: '+(st.radio?'ЭФИР':'ВЫКЛ');rb.classList.toggle('selected',!!st.radio);}
  }
  pageForBird(id){
    const i=BIRDS.findIndex(b=>b.id===id);
    return i>=0?i:0;
  }
  renderStripPage(){/* совместимость со старыми QA-хуками */}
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
    const fac=FACTIONS[this.faction];
    $('ab-name').textContent=fac.name;$('ab-call').textContent=fac.callsign;
    $('ab-name').style.color=fac.color;
    $('ab-ico').innerHTML=FAC_ICON[this.faction]||FAC_ICON.wagner;
    $('ab-ico').style.color=fac.color;
    const fsw=$('faction-switcher');if(fsw)fsw.style.setProperty('--fac-col',fac.color);

    // Обновляем центральный свитчер со стрелками ◀ ▶
    const swName=$('sw-name'),swCount=$('sw-count'),swCls=$('sw-cls');
    if(swName)swName.textContent=b.name;
    if(swCount)swCount.textContent=`${String((idx<0?0:idx)+1).padStart(2,'0')} / ${BIRDS.length}`;
    if(swCls){
      swCls.innerHTML=`<span style="color:${CLS_COLOR[b.cls]||'#7ad0ff'};display:inline-flex;align-items:center;gap:4px">${CLS_ICON[b.cls]||''}${CLASSES[b.cls]}</span>`;
    }

    $('bc-name').textContent=b.name;$('bc-latin').textContent=b.latin;
    const perkEl=$('bc-perk');if(perkEl)perkEl.textContent=b.perk||b.desc;
    const fcEl=$('bc-flare-chip');if(fcEl)fcEl.textContent='ЛТЦ ×'+(b.flares||8);
    $('bc-desc').textContent=b.desc;$('bc-use').textContent=b.use;
    const st=b.stats;
    const SI={
      spd:'<svg viewBox="0 0 24 24" width="15" height="15"><path d="M4 15a8 8 0 1 1 16 0" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M12 15l4-5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      mnv:'<svg viewBox="0 0 24 24" width="15" height="15"><path d="M20 12a8 8 0 1 1-2.4-5.7M18 3v4h-4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      arm:'<svg viewBox="0 0 24 24" width="15" height="15"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" fill="currentColor" opacity=".9"/></svg>',
      stam:'<svg viewBox="0 0 24 24" width="15" height="15"><path d="M20 4C11 5 5 11 4 20c9-1 15-7 16-16z" fill="currentColor" opacity=".9"/></svg>'
    };
    $('bc-stats').innerHTML=[['СКОРОСТЬ',st.spd,SI.spd],['МАНЁВР',st.mnv,SI.mnv],['БРОНЯ',st.arm,SI.arm],['СТАМИНА',st.stam,SI.stam]]
      .map(([n,v,ico])=>`<div class="stat-row" title="${n}"><span class="stat-ico">${ico}</span><span class="stat-lbl">${n}</span><div class="stat-track"><div class="stat-fill" style="width:${Math.min(100,v)}%"></div></div><b>${v}</b></div>`).join('');
    const chipEl=$('bc-class-chip');
    chipEl.innerHTML=`${CLS_ICON[b.cls]||''}<span>${CLASSES[b.cls]}</span>`;
    chipEl.style.setProperty('--cls',CLS_COLOR[b.cls]||'#7ad0ff');
    const PI=[
      '<svg viewBox="0 0 24 24" width="13" height="13"><circle cx="12" cy="14" r="6" fill="currentColor"/><path d="M9 9a4 4 0 0 1 6 0" stroke="currentColor" stroke-width="2" fill="none"/></svg>',
      '<svg viewBox="0 0 24 24" width="13" height="13"><path d="M3 12h18M6 12V8M12 12V6M18 12V8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" width="13" height="13"><path d="M3 19L9 8l4 6 3-4 5 9z" fill="currentColor"/></svg>',
      '<svg viewBox="0 0 24 24" width="13" height="13"><path d="M4 15a8 8 0 1 1 16 0" stroke="currentColor" stroke-width="2" fill="none"/><path d="M12 15l5-7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" width="13" height="13"><path d="M3 8h9a3 3 0 1 1-3 3M2 12h13M4 16h8" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" width="13" height="13"><path d="M12 3v10M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M5 21h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" width="13" height="13"><path d="M20 12a8 8 0 1 1-2.4-5.7M18 3v4h-4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
      '<svg viewBox="0 0 24 24" width="13" height="13"><circle cx="9" cy="6" r="2.2" fill="currentColor"/><path d="M9 9v5l3 6M9 14l-3 6M6 11l4-1 3 3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>'
    ];
    $('bc-phys').innerHTML=[
      [b.mass+'кг','МАССА'],[b.span+'м','РАЗМАХ'],[b.ceiling+'м','ПОТОЛОК'],[b.max,'МАКС КМ/Ч'],
      [b.cruise,'КРЕЙСЕР'],[b.stall,'СВАЛ'],[b.turn+'°/с','ВИРАЖ'],[b.ground+'м/с','БЕГ']
    ].map(([v,l],i)=>`<div class="phys-tile" title="${l}">${PI[i]}<div class="pv">${v}</div><div class="pl">${l}</div></div>`).join('');
    $('bc-abilities').innerHTML=`
      <div class="ab-pill">${STI.spec}<span><b>Q</b> ${b.specName}</span></div>
      <div class="ab-pill ult">${STI.ult}<span><b>E</b> ${b.ultName}</span></div>`;
    const ICONS={
      burst:'<path d="M4 14h12M13 10l7 4-7 4" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="6" cy="14" r="2.4" fill="currentColor"/>',
      rapid:'<path d="M3 11h18M3 17h13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="11" r="2" fill="currentColor"/>',
      slug:'<path d="M4 14h11" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M15 8l7 6-7 6z" fill="currentColor"/>',
      rocket:'<path d="M3 17Q12 6 21 5Q18 16 9 20z" fill="currentColor"/>',
      missile:'<circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 2a10 10 0 0 1 8 5M12 22a10 10 0 0 1-8-5" stroke="currentColor" stroke-width="2" fill="none"/>',
      bomb:'<ellipse cx="10" cy="15" rx="6" ry="7" fill="currentColor" transform="rotate(-30 10 15)"/><path d="M14 8l5-4 2 3" stroke="currentColor" stroke-width="1.8" fill="none"/>',
      cluster:'<circle cx="8" cy="9" r="3" fill="currentColor"/><circle cx="16" cy="8" r="2.6" fill="currentColor"/><circle cx="12" cy="16" r="3.2" fill="currentColor"/>',
      seed:'<path d="M12 3Q20 12 12 21Q4 12 12 3z" fill="currentColor"/>',
      emp:'<path d="M13 2L6 13h5l-2 9 9-12h-6z" fill="currentColor"/>',
      mine:'<circle cx="12" cy="13" r="6" fill="currentColor"/><path d="M12 4v4M5 8l3 3M19 8l-3 3" stroke="currentColor" stroke-width="2"/>',
      default:'<circle cx="12" cy="12" r="5" fill="currentColor"/>'
    };
    document.querySelectorAll('.wb-tab').forEach(t=>t.classList.toggle('selected',t.id==='wb-tab-'+this.loadoutTab));
    const tg=$('wb-tab-guns'),tr=$('wb-tab-rockets');
    if(tg)tg.onclick=()=>this.setLoadoutTab('guns');
    if(tr)tr.onclick=()=>this.setLoadoutTab('rockets');
    const wl=$('weapon-list');wl.innerHTML='';
    const list=this.loadoutTab==='rockets'?b.loadout.rockets:b.weapons;
    const selIdx=this.loadoutTab==='rockets'?this.rocketIdx:this.weaponIdx;
    list.forEach((w,i)=>{
      const btn=document.createElement('button');
      btn.className='btn weapon-opt'+(i===selIdx?' selected':'');
      const bar=(label,val,max,cls)=>`<span class="wbar"><span class="wl">${label}</span><span class="wt"><span class="wf ${cls}" style="width:${Math.min(100,val/max*100)}%"></span></span><span class="wv">${val}</span></span>`;
      btn.innerHTML=`<span class="w-ico"><svg viewBox="0 0 24 24" width="20" height="20">${ICONS[w.kind]||ICONS.default}</svg></span>
        <span class="w-main"><span class="w-name">${w.name.split(' — ')[1]||w.name}</span>
        <span class="w-bars">${bar('УРН',w.dmg,60,'dmg')}${bar('ТМП',w.rof,14,'rof')}${bar('ОТД',w.recoil,10,'rec')}</span>
        <span class="w-stats">DPS ${w.dps} · ${w.speed} м/с${w.homing?' · НАВ':''}${w.aoe?' · R'+w.aoe+'м':''}${w.count>1?' · ×'+w.count:''}</span></span>`;
      btn.addEventListener('click',()=>this.loadoutTab==='rockets'?this.selectRocket(i):this.selectWeapon(i));
      wl.appendChild(btn);
    });
    document.querySelectorAll('.bird-chip').forEach(c=>c.classList.toggle('selected',c.id==='chip-'+b.id));
  }
  setStatusWeather(){}
  setStatusMission(){}
  setStatusRadio(text){
    const e=$('st-radio');if(!e)return;
    const lbl=text==='ON AIR'?'ЭФИР':'ВЫКЛ';
    e.innerHTML=`${STI.radio}<span class="sc-lbl">МУЗЫКА</span><b>${lbl}</b>`;
    e.classList.toggle('active',text==='ON AIR');
    if($('settings-modal')?.classList.contains('on'))this.refreshSettings();
  }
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
    if(!keepPage)this.missionPage=0;
    this.renderMissionsPage();
    this.setStatusMission('ОПЕРАЦИИ');
    this.openModal('missions-modal');
  }
  renderMissionsPage(){
    const list=$('mission-list');if(!list)return;
    const unlocked=this.cb.getUnlocked?this.cb.getUnlocked():99;
    const per=6,pages=Math.ceil(MISSIONS.length/per);
    this.missionPage=Math.max(0,Math.min(this.missionPage||0,pages-1));
    const slice=MISSIONS.slice(this.missionPage*per,(this.missionPage+1)*per);
    $('missions-page').textContent=`${this.missionPage+1} / ${pages}`;
    $('missions-prev').disabled=this.missionPage<=0;
    $('missions-next').disabled=this.missionPage>=pages-1;
    list.innerHTML='';
    for(const m of slice){
      const map=mapById(m.mapId);const cmd=COMMANDERS[m.commander];
      const locked=m.id>unlocked;
      const card=document.createElement('div');card.className='mission-card'+(locked?' locked':'');
      card.innerHTML=`<div class="mc-top"><span class="mc-num">${String(m.id).padStart(2,'0')} · ${m.act||map.name}</span>${locked?`<span class="mc-lock">${STI.lock}</span>`:''}</div>
        <div class="mc-title">${m.title}</div>
        <div class="mc-row"><span class="portrait-sm">${portraitSVG(m.commander,40)}</span>
        <span class="mc-cmd">${cmd.name} · ${map.name}</span></div>`;
      card.addEventListener('click',()=>{this.selectedMission=m.id;this.closeModal('missions-modal');this.openBriefing(m);});
      list.appendChild(card);
    }
  }
  openBriefing(m){
    const map=mapById(m.mapId);const cmd=COMMANDERS[m.commander];
    const enemyKey=m.bossKind==='valkyria'?'bossvalk':m.bossKind==='frigate'?'bossfrig':m.id===79?'bossvalk':m.id===80?'bossfrig':(m.enemy==='isis'?(m.id>=61&&m.id<=78?'tuareg':'isis'):m.enemy==='ukr'?'magyar':m.enemy==='ru'?'vks':'africa');
    const enemyCmd=COMMANDERS[enemyKey]||COMMANDERS.isis;
    if(m.playerFaction&&m.playerFaction!==this.faction)this.selectFaction(m.playerFaction);
    $('br-title').textContent=`ОПЕРАЦИЯ ${String(m.id).padStart(2,'0')} · ${m.title.toUpperCase()}`;
    $('br-sub').textContent=`${m.act?m.act+' · ':''}${map.name} · ${map.timeName} · ${FACTIONS[this.faction].name}`;
    $('br-portrait').innerHTML=portraitSVG(m.commander,96);
    $('br-cname').textContent=cmd.name;$('br-crole').textContent=cmd.role;$('br-cquote').textContent='«'+cmd.quote+'»';
    $('br-eportrait').innerHTML=portraitSVG(enemyCommanderPortrait(m.enemy,m.id,m.bossKind),96);
    $('br-ename').textContent=enemyCmd.name;$('br-erole').textContent=enemyCmd.role;$('br-equote').textContent='«'+enemyCmd.quote+'»';
    $('br-brief').textContent=m.brief;
    const recBox=$('br-rec');
    if(recBox){
      if(m.rec&&m.rec.birds){
        const btns=m.rec.birds.map(id=>{
          const b=BIRDS.find(x=>x.id===id);if(!b)return '';
          const sel=b.id===this.selectedBird?' active':'';
          return `<button type="button" class="rec-bird${sel}" data-bird="${b.id}">${b.name} <span>· ${CLASSES[b.cls]}</span></button>`;
        }).join('');
        recBox.innerHTML=`<div class="rec-head">РЕКОМЕНДОВАННЫЕ ПТИЦЫ</div><div class="rec-chips">${btns}</div><div class="rec-why">${m.rec.why||''}</div>`;
        recBox.querySelectorAll('.rec-bird').forEach(btn=>btn.addEventListener('click',()=>{
          this.selectBird(btn.dataset.bird);
          recBox.querySelectorAll('.rec-bird').forEach(x=>x.classList.toggle('active',x.dataset.bird===btn.dataset.bird));
        }));
      }else recBox.innerHTML='';
    }
    $('br-steps').innerHTML=m.steps.map(s=>`<li>${s.text}</li>`).join('');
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
