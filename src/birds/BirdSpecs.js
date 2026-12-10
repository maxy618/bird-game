// 30 видов · 10 классов · разнообразные ракеты (ИК/АРЛ/ПТУР/залп), рельса, флак и ЛТЦ (flares).
const W=(id,name,kind,dmg,rof,speed,spread,recoil,homing=0,aoe=0,range=950,opts={})=>
  ({id,name,kind,dmg,rof,speed,spread,recoil,homing,aoe,range,
    role:opts.role||(kind==='atgm'||kind==='rocket'?'ground':kind==='missile'||kind==='arh'||kind==='swarm'?'air':'multi'),
    ir:opts.ir??(kind==='missile'||kind==='swarm'||kind==='seed'),
    maxTurn:opts.maxTurn??(kind==='missile'?2.1:kind==='arh'?1.35:kind==='atgm'?1.55:kind==='swarm'?1.85:1.6),
    count:opts.count||1,
    dps:+(dmg*rof*(opts.count||1)).toFixed(1)});

function classWeapons(cls,tag){
  // Основное оружие (стволы/бомбы/сбросы) и ракеты (самонаводящиеся/ПТУР/залпы) — отдельные вкладки ангара.
  // Баланс: у каждого класса свой профиль — мощные ПТУР медленно, ИК быстрые, АРЛ дальние, рой дешёвый по КД.
  const T={
    assault:{
      guns:[
        W('burst',`${tag} — автопушка 23 мм`,'burst',16,2.8,280,0.011,6.5),
        W('flak',`${tag} — флак-шрапнель ×4`,'flak',11.5,1.8,295,.055,5.5,0,3,750,{count:4})
      ],
      rockets:[
        W('atgm',`${tag} — ПТУР «Корнет»`,'atgm',108,0.42,195,0.002,9,0.92,10,1150,{ir:false,maxTurn:1.5}),
        W('swarm',`${tag} — блок НУРС ×3`,'swarm',21,0.95,240,0.025,8,0.45,5,900,{count:3,ir:true,maxTurn:1.65}),
        W('missile',`${tag} — ИК-ракета Р-73`,'missile',50,0.82,300,.002,6,1.0,6,1050,{ir:true,maxTurn:2.2})
      ]
    },
    interceptor:{
      guns:[
        W('rapid',`${tag} — скорострел 20 мм`,'rapid',3.8,11,360,.016,2.2)
      ],
      rockets:[
        W('missile',`${tag} — ИК-ракета Р-73`,'missile',50,0.82,300,.002,6,1.0,6,1050,{ir:true,maxTurn:2.2}),
        W('arh',`${tag} — АРЛ-ракета Р-77`,'arh',66,0.58,390,.0015,7.5,0.75,7,1250,{ir:false,maxTurn:1.38}),
        W('rocket',`${tag} — НУРС С-8 ×6`,'rocket',17,1.4,265,.02,6,0,4,800,{count:6,ir:false,maxTurn:1.2})
      ]
    },
    bomber:{
      guns:[
        W('bomb',`${tag} — фугас 250 кг`,'bomb',76,0.62,120,.004,8,0,16,900),
        W('cluster',`${tag} — кассетный сброс`,'cluster',14,2.0,175,.032,5,0.3,10,900,{count:2})
      ],
      rockets:[
        W('seed',`${tag} — лёгкие самонаводки`,'seed',8,4.6,230,.01,3,0.88,3,900,{ir:true,maxTurn:1.8}),
        W('arh',`${tag} — АРЛ-ракета Р-77`,'arh',62,0.6,380,.0015,7,0.72,7,1200,{ir:false,maxTurn:1.35}),
        W('atgm',`${tag} — ПТУР «Корнет»`,'atgm',104,0.44,195,0.002,9,0.92,10,1150,{ir:false,maxTurn:1.5})
      ]
    },
    sniper:{
      guns:[
        W('rail',`${tag} — рельсо-игла`,'rail',68,0.65,520,.001,8,0,3,1300),
        W('rapid',`${tag} — тихие иглы`,'rapid',6.8,5.2,390,.005,2.8)
      ],
      rockets:[
        W('missile',`${tag} — FLIR ИК-ракета`,'missile',44,0.85,310,.003,5,0.95,5,1100,{ir:true,maxTurn:2.0}),
        W('arh',`${tag} — АРЛ-ракета Р-77`,'arh',64,0.6,395,.0015,7,0.75,7,1300,{ir:false,maxTurn:1.4})
      ]
    },
    ew:{
      guns:[
        W('emp',`${tag} — ЭМИ-импульс`,'emp',14,2.8,290,.018,4,0,8,950),
        W('mine',`${tag} — мины-ловушки`,'mine',36,1.05,200,.005,5,0.45,7,900,{ir:true})
      ],
      rockets:[
        W('swarm',`${tag} — рой мини-ракет ×3`,'swarm',19,0.85,290,.022,4.5,0.92,4,950,{count:3,ir:true,maxTurn:1.9}),
        W('missile',`${tag} — ИК-ракета Р-73`,'missile',48,0.85,305,.002,5.5,0.98,6,1050,{ir:true,maxTurn:2.15}),
        W('rocket',`${tag} — НУРС С-8 ×6`,'rocket',16,1.3,260,.02,5.5,0,4,800,{count:6,ir:false,maxTurn:1.2})
      ]
    },
    scout:{
      guns:[
        W('rapid',`${tag} — микродротики`,'rapid',2.8,13,370,.014,1.2),
        W('seed',`${tag} — ЛЦУ-метки`,'seed',7,4.2,310,.005,2,0.82,2,950,{ir:true})
      ],
      rockets:[
        W('missile',`${tag} — мини-ИК «Спайк»`,'missile',38,1.0,285,.004,4,0.95,5,1000,{ir:true,maxTurn:2.0}),
        W('swarm',`${tag} — рой мини-ракет ×3`,'swarm',17,0.9,280,.022,4,0.9,4,920,{count:3,ir:true,maxTurn:1.85})
      ]
    },
    dive:{
      guns:[
        W('rail',`${tag} — копьё пике`,'rail',58,0.85,460,.002,6.5,0,3,1150),
        W('burst',`${tag} — когти очередью`,'burst',11,4.6,310,.009,4)
      ],
      rockets:[
        W('missile',`${tag} — гарпун-ИК`,'missile',54,0.75,285,.003,6,0.88,6,1050,{ir:true,maxTurn:1.8}),
        W('arh',`${tag} — АРЛ-ракета Р-77`,'arh',60,0.62,375,.0015,7,0.7,7,1180,{ir:false,maxTurn:1.32})
      ]
    },
    glider:{
      guns:[
        W('burst',`${tag} — пушка 30 мм`,'burst',16,2.6,285,.008,5),
        W('bomb',`${tag} — тяжёлая бомба`,'bomb',86,0.58,130,.004,7.5,0,15,900)
      ],
      rockets:[
        W('swarm',`${tag} — залп ракет ×3`,'swarm',20,0.9,255,.02,6,0.68,5,950,{count:3,ir:true,maxTurn:1.65}),
        W('atgm',`${tag} — ПТУР «Корнет»`,'atgm',100,0.45,195,0.002,8.5,0.9,10,1120,{ir:false,maxTurn:1.48}),
        W('rocket',`${tag} — НУРС С-8 ×6`,'rocket',18,1.35,255,.02,6,0,4,800,{count:6,ir:false,maxTurn:1.2})
      ]
    },
    night:{
      guns:[
        W('rapid',`${tag} — теневые иглы`,'rapid',5.6,7.2,360,.007,2.4),
        W('rail',`${tag} — тихий лом`,'rail',62,0.68,490,.0015,7.2,0,3,1250)
      ],
      rockets:[
        W('missile',`${tag} — стелс-ИК ракета`,'missile',48,0.82,330,.0025,5,0.95,5,1100,{ir:true,maxTurn:2.1}),
        W('arh',`${tag} — АРЛ-ракета Р-77`,'arh',63,0.6,390,.0015,7,0.74,7,1280,{ir:false,maxTurn:1.38})
      ]
    },
    ground:{
      guns:[
        W('burst',`${tag} — курсовой залп`,'burst',12.5,3.2,280,.011,4.2),
        W('flak',`${tag} — флак-шрапнель ×4`,'flak',11.5,1.8,295,.055,5.5,0,3,750,{count:4}),
        W('bomb',`${tag} — навесной фугас`,'bomb',62,0.78,155,.006,7,0,13,850)
      ],
      rockets:[
        W('atgm',`${tag} — ПТУР «Корнет»`,'atgm',102,0.44,195,0.002,8.5,0.9,10,1120,{ir:false,maxTurn:1.48}),
        W('swarm',`${tag} — блок НУРС ×3`,'swarm',20,0.92,245,.024,6,0.5,5,900,{count:3,ir:true,maxTurn:1.6})
      ]
    },
  };
  return T[cls]||T.assault;
}

const USE_DEFAULT={
  assault:'Тяжёлая пушка, ПТУР по броне и залпы НУРС.',
  interceptor:'Высокая скорость, манёвренный бой и ИК/АРЛ ракеты.',
  bomber:'Самонаводящиеся рои, фугасы и кассеты по колоннам.',
  sniper:'Сверхзвуковые рельсо-иглы и крит со спины ×2.5.',
  ew:'ЭМИ-помехи, рой мини-ракет и усиленный блок ЛТЦ.',
  scout:'Разведка, быстрый уход от ракет и подсветка целей.',
  dive:'Рельсовый удар в пикировании и противокорабельный гарпун.',
  glider:'Длительное парение на термиках и тяжёлые сбросы.',
  night:'Стелс-сближение, крит со спины и ИК-перехват.',
  ground:'Высокая скорость бега, флак-дробь и навесные мины.'
};

const DEFAULT_FLARES={assault:8,interceptor:10,bomber:10,sniper:8,ew:14,scout:8,dive:8,glider:8,night:10,ground:6};

export const ABILITY_AIMS={
  assault:{
    spec:{mode:'ram',label:'ПРИЦЕЛ ТАРАНА И ПРОРЫВА',range:180,radius:14,color:'#ff7a3a',needsPoint:false,hint:'Наведите вектор на цель · Q/ЛКМ — рывок · ПКМ — отмена'},
    ult:{mode:'artillery',label:'АРТУДАР 152 ММ (НАЗЕМН./ВОЗДУХ)',range:420,radius:28,color:'#ff3b30',needsPoint:true,hint:'Выведите кольцо на колонну (C — обзор) · E/ЛКМ — залп · ПКМ — отмена'}
  },
  interceptor:{
    spec:{mode:'dive_dash',label:'КОРИДОР ГИПЕР-ПЕРЕХВАТА',range:260,radius:10,color:'#5aa8ff',needsPoint:false,hint:'Укажите курс перехвата · Q/ЛКМ — форсаж · ПКМ — отмена'},
    ult:{mode:'air_salvo',label:'ЦЕЛЕУКАЗАНИЕ ЗАЛПА Р-73/Р-77',range:380,radius:24,color:'#5aa8ff',needsPoint:false,hint:'Наведите рамку на авиацию · E/ЛКМ — пуск · ПКМ — отмена'}
  },
  bomber:{
    spec:{mode:'bomb_cluster',label:'ПРИЦЕЛ ТОЧЕЧНОГО СБРОСА',range:320,radius:16,color:'#ffd24d',needsPoint:true,hint:'Наведите круг на технику · Q/ЛКМ — сброс · ПКМ — отмена'},
    ult:{mode:'carpet',label:'КОВРОВАЯ ДОРОЖКА СБРОСА',range:360,radius:34,color:'#ff5a3c',needsPoint:true,hint:'Укажите центр дорожки · E/ЛКМ — ковровый сброс · ПКМ — отмена'}
  },
  sniper:{
    spec:{mode:'flir_lock',label:'FLIR-ПЕРЕХВАТ И ПОДСВЕТКА',range:460,radius:14,color:'#3aff9c',needsPoint:false,hint:'Наведите прицел на уязвимую точку · Q/ЛКМ — захват · ПКМ — отмена'},
    ult:{mode:'rail_salvo',label:'СНАЙПЕРСКИЙ ЗАЛП РЕЛЬСЫ',range:520,radius:8,color:'#3aff9c',needsPoint:false,hint:'Максимальная точность с земли · E/ЛКМ — залп · ПКМ — отмена'}
  },
  ew:{
    spec:{mode:'emp_sector',label:'РОЙ ПОДАВЛЕНИЯ / ЭМИ-СЕКТОР',range:300,radius:32,color:'#b366ff',needsPoint:false,hint:'Выберите сектор или ЗСУ/ПВО · Q/ЛКМ — пуск · ПКМ — отмена'},
    ult:{mode:'emp_dome',label:'КУПОЛ ЭМИ + ВЕЕР ЛТЦ',range:220,radius:42,color:'#b366ff',needsPoint:false,hint:'Подавление ГСН вокруг позиции · E/ЛКМ — импульс · ПКМ — отмена'}
  },
  scout:{
    spec:{mode:'recon_mark',label:'ЛАЗЕРНАЯ ПОДСВЕТКА ЦЕЛИ',range:420,radius:22,color:'#4ce0ff',needsPoint:true,hint:'Подсветите цель для союзников · Q/ЛКМ — метка · ПКМ — отмена'},
    ult:{mode:'spot_strike',label:'АВИАУДАР ПО ЦЕЛЕУКАЗАНИЮ',range:400,radius:26,color:'#4ce0ff',needsPoint:true,hint:'Укажите квадрат удара (C — обзор) · E/ЛКМ — налёт · ПКМ — отмена'}
  },
  dive:{
    spec:{mode:'dive_strike',label:'ВЕКТОР ПИКИРОВАНИЯ',range:300,radius:12,color:'#4ce0ff',needsPoint:false,hint:'Наведите вектор броска · Q/ЛКМ — пике · ПКМ — отмена'},
    ult:{mode:'harpoon_salvo',label:'ГАРПУН-ЗАЛП ПО ТЕХНИКЕ',range:380,radius:18,color:'#ffd24d',needsPoint:true,hint:'Наведите на катер/БМП · E/ЛКМ — залп · ПКМ — отмена'}
  },
  glider:{
    spec:{mode:'thermal_lift',label:'КУРС ТЕРМИЧЕСКОГО ПОДХВАТА',range:240,radius:20,color:'#5ae38a',needsPoint:false,hint:'Выберите вектор набора высоты · Q/ЛКМ — поток · ПКМ — отмена'},
    ult:{mode:'heavy_barrage',label:'ЗОНА ПОЛЕВОГО АРТУДАРА',range:400,radius:30,color:'#ff9e3d',needsPoint:true,hint:'Наведите сетку на укрепление · E/ЛКМ — удар · ПКМ — отмена'}
  },
  night:{
    spec:{mode:'stealth_stalk',label:'СТЕЛС-ВЕКТОР ЗАХОДА',range:320,radius:14,color:'#3aff9c',needsPoint:false,hint:'Укажите вектор скрытной атаки · Q/ЛКМ — рывок · ПКМ — отмена'},
    ult:{mode:'night_salvo',label:'НОЧНОЙ ТЕРМО-ЗАЛП',range:380,radius:20,color:'#3aff9c',needsPoint:false,hint:'Наведите тепловой захват · E/ЛКМ — залп · ПКМ — отмена'}
  },
  ground:{
    spec:{mode:'ground_rush',label:'НАЗЕМНЫЙ ПРОРЫВ / МИНА',range:200,radius:12,color:'#ffd24d',needsPoint:true,hint:'Укажите направление прорыва · Q/ЛКМ — рывок · ПКМ — отмена'},
    ult:{mode:'perimeter_flak',label:'ФЛАК-ШКВАЛ ПО ПЕРИМЕТРУ',range:260,radius:28,color:'#ff5a3c',needsPoint:true,hint:'Укажите точку зачистки · E/ЛКМ — шквал · ПКМ — отмена'}
  }
};

function S(id,name,latin,cls,role,faction,perk,use,p,colors,anat,tag){
  if(typeof use==='object'&&use&&use.len!==undefined){tag=anat;anat=colors;colors=p;p=use;use=USE_DEFAULT[cls]||perk;}
  const flares=p.flares??DEFAULT_FLARES[cls]??8;
  const aims=ABILITY_AIMS[cls]||ABILITY_AIMS.assault;
  return {
    id,name,latin,cls,role,faction,desc:perk,perk,use,flares,
    len:p.len,span:p.span,mass:p.mass,ceiling:p.ceiling,cruise:p.cruise,max:p.max,stall:p.stall,turn:p.turn,armor:p.armor,
    ground:p.ground||6,climb:p.climb||14,
    colors,anat,loadout:classWeapons(cls,tag),weapons:classWeapons(cls,tag).guns,
    stats:{spd:Math.round(100*(p.max-120)/420),mnv:Math.round(p.turn/1.1),arm:p.armor,stam:Math.round(100*p.climb/26)},
    anim:{flapAmp:anat.flapAmp??.5,flapFreq:anat.flapFreq??1.4,neckPitch:anat.neckPitch??0,tailPitch:anat.tailPitch??0},
    specName:p.specName,ultName:p.ultName,specAim:aims.spec,ultAim:aims.ult
  };
}

export const CLASSES={
  assault:'Штурмовик',interceptor:'Перехватчик',bomber:'Бомбардировщик',sniper:'Снайпер',
  ew:'РЭБ',scout:'Разведка',dive:'Пике-охотник',glider:'Тяжёлый глайдер',night:'Ночной стелс',ground:'Наземный удар'
};

export const FACTIONS={
  wagner:{name:'ЧВК «ВАГНЕР»',short:'ВАГНЕР',callsign:'ВАГНЕР-1',color:'#ff5a3c',accent:0xff5a3c,sheet:'#2b1512',gear:'sledge'},
  ru:{name:'ВС РФ · ВКС',short:'ВС РФ',callsign:'ГРОЗА-1',color:'#5aa8ff',accent:0x5aa8ff,sheet:'#101a2b',gear:'helmet'},
  ukr:{name:'ВСУ',short:'ВСУ',callsign:'СОКОЛ-1',color:'#ffd24d',accent:0xffd24d,sheet:'#241d08',gear:'goggles'},
  africa:{name:'Африканский корпус',short:'АФРИКА',callsign:'САВАННА-1',color:'#c9a35c',accent:0xc9a35c,sheet:'#221a0d',gear:'shemag'},
  isis:{name:'Боевики',short:'ВРАГ',callsign:'ЧЁРНОЕ ЗНАМЯ',color:'#9a9a9a',accent:0x222222,sheet:'#0c0c0c',gear:'black'},
};

export const BIRDS=[
 S('berkut','Беркут','Aquila chrysaetos','assault','Тяжёлый штурмовик','wagner','Высокая броня, ПТУР по танкам и силовой таран у земли.','Штурмовка техники и живучесть под зенитным огнём.',{len:.95,span:2.3,mass:6.7,ceiling:3200,cruise:190,max:300,stall:78,turn:38,armor:86,climb:15,flares:8,specName:'силовой таран',ultName:'Артзалп 152 мм'},{body:0x5a3d24,wing:0x6e4e2e,head:0x8a6a3e,tail:0x4a3018,belly:0xc9a97a},{beak:'hook',tail:'fan',tailN:8,inner:5,outer:7,neck:.28,leg:.42,eye:.05,crest:0},'Беркут'),
 S('sapsan','Сапсан','Falco peregrinus','interceptor','Перехватчик 360+ км/ч','ru','Макс. скорость пикирования 360 км/ч + ракеты Р-73 и Р-77.','Быстрый перехват авиации и уход от ракет на форсаже.',{len:.42,span:1.05,mass:1.1,ceiling:2600,cruise:210,max:360,stall:62,turn:74,armor:42,climb:20,flares:10,specName:'гипер-пике',ultName:'Штурмовой налёт'},{body:0x4a5a6e,wing:0x5d718c,head:0x22303e,tail:0x3a4a5e,belly:0xdfe6ee},{beak:'hook',tail:'step',tailN:7,inner:4,outer:6,neck:.16,leg:.26,eye:.055,crest:0,mask:1},'Сапсан'),
 S('golub','Голубь','Columba livia','bomber','Роевой бомбардировщик','ukr','Манёвр 82°/с и плотный запас ЛТЦ для работы в городе.','Точные сбросы в плотной застройке.',{len:.33,span:.68,mass:.45,ceiling:1500,cruise:150,max:240,stall:55,turn:82,armor:38,climb:17,flares:10,specName:'роевые заряды',ultName:'Ковровый сброс'},{body:0x7d8aa0,wing:0x93a5bc,head:0x5f7089,tail:0x66798f,belly:0xb9c6d6},{beak:'pincer',tail:'fan',tailN:7,inner:4,outer:5,neck:.15,leg:.18,eye:.05,crest:0,cereWattle:1,iridNeck:1,plump:1},'Голубь'),
 S('filin','Филин','Bubo bubo','sniper','Рельсовый снайпер','wagner','Рельсо-игла 520 м/с и двойной крит со спины ×2.5.','Дальнобойный отстрел и ночной стелс.',{len:.68,span:1.75,mass:3.4,ceiling:1800,cruise:150,max:230,stall:66,turn:48,armor:55,climb:12,flares:8,specName:'FLIR-захват',ultName:'Прицельный залп'},{body:0x7a5c38,wing:0x8f7046,head:0x9a7a4e,tail:0x6b4e2c,belly:0xd8c39a},{beak:'hook',tail:'fan',tailN:7,inner:5,outer:6,neck:.14,leg:.38,eye:.11,earTufts:1,disc:1,owl:1,featherLegs:1},'Филин'),
 S('voron','Ворон','Corvus corax','ew','РЭБ и залп ракет','ru','14 блоков ЛТЦ + ЭМИ-импульс, сбивающий наведение.','Прорыв ПВО и поддержка роем мини-ракет.',{len:.62,span:1.25,mass:1.5,ceiling:3000,cruise:170,max:260,stall:60,turn:66,armor:48,climb:16,flares:14,specName:'рой мини-ракет',ultName:'РЭБ-заслон'},{body:0x16181e,wing:0x232733,head:0x101218,tail:0x1c2029,belly:0x2c3242},{beak:'crow',tail:'wedge',tailN:8,inner:5,outer:6,neck:.2,leg:.3,eye:.06,crest:0,irid:1,hackles:1},'Ворон'),
 S('grif','Гриф','Gyps fulvus','bomber','Высотный ракетоносец','africa','Потолок 3800 м и тяжелые фугасы вне зоны ПЗРК.','Высотная бомбардировка колонн с термиков.',{len:1.1,span:2.65,mass:9.5,ceiling:3800,cruise:165,max:250,stall:74,turn:34,armor:78,climb:19,flares:10,specName:'сброс «Шмель»',ultName:'Тяжёлый ковёр'},{body:0x8a6a45,wing:0x9a7a52,head:0xd8c8a8,tail:0x6e5636,belly:0xe3d3ac},{beak:'hook',tail:'fan',tailN:9,inner:6,outer:8,neck:.34,leg:.34,eye:.055,ruff:1},'Гриф'),
 S('kolibri','Колибри','Archilochus colubris','scout','Микро-разведчик 110°/с','ukr','Рекордный вираж 110°/с: уходит от любой ракеты перегрузкой.','Разведка, подсветка и точечное уклонение.',{len:.11,span:.24,mass:.012,ceiling:900,cruise:120,max:200,stall:38,turn:110,armor:18,climb:24,flares:8,specName:'ослепляющий импульс',ultName:'Сверхманёвр'},{body:0x2e8f6e,wing:0x7a5aa8,head:0xd84a7a,tail:0x245e4a,belly:0xe8f2e4},{beak:'spear',tail:'fan',tailN:6,inner:3,outer:4,innerLen:.4,neck:.09,leg:.08,eye:.07,beakScale:2.1,gorget:1,flapFreq:6,flapAmp:.9},'Колибри'),
 S('yastreb','Ястреб','Accipiter gentilis','interceptor','Ближний догфайтер','ru','Короткое широкое крыло: перекручивает любого противника в вираже.','Воздушные дуэли и сброс врага с хвоста.',{len:.55,span:1.15,mass:1.4,ceiling:2200,cruise:175,max:280,stall:58,turn:92,armor:45,climb:18,flares:10,specName:'разворот 360°',ultName:'Вихрь Р-73'},{body:0x5c6e82,wing:0x71859c,head:0x46586c,tail:0x536a80,belly:0xe2e8ee},{beak:'hook',tail:'long',tailN:9,inner:5,outer:4,innerLen:1.15,neck:.2,leg:.34,eye:.07,brow:1},'Ястреб'),
 S('soroka','Сорока','Pica pica','ew','Постановщик помех','africa','14 ЛТЦ и вспышки ЭМИ: рвёт наведение вертолётов и истребителей.','Защита звена от ракетного огня.',{len:.5,span:.62,mass:.28,ceiling:1400,cruise:145,max:230,stall:50,turn:88,armor:30,climb:19,flares:14,specName:'помеха ГСН',ultName:'Веер ЛТЦ'},{body:0x1c2430,wing:0x2a4a6e,tail:0x1e6e5a,head:0x141a24,belly:0xe8ecf0},{beak:'pincer',tail:'long',longTail:1,tailN:6,inner:4,outer:5,neck:.16,leg:.24,eye:.055,irid:1,scapularWhite:1},'Сорока'),
 S('zhuravl','Журавль','Grus grus','glider','Дальний глайдер','africa','Минимальная потеря высоты и мощная пушка 30 мм.','Дежурство над дамбами и удержание зон.',{len:1.5,span:2.4,mass:6.2,ceiling:3200,cruise:155,max:220,stall:70,turn:30,armor:62,climb:21,flares:8,specName:'термик-подхват',ultName:'Авиаудар'},{body:0x8d9aa8,wing:0xa8b6c4,head:0xc43a3a,tail:0x6e7c8c,belly:0xdfe6ec},{beak:'spear',tail:'fan',tailN:7,inner:6,outer:8,neck:.75,leg:1.05,eye:.05,bustle:1},'Журавль'),
 S('pelikan','Пеликан','Pelecanus onocrotalus','bomber','Тяжёлый сброс','ru','Огромный внутренний отсек бомб и 70 брони.','Уничтожение укреплений и бронеколонн.',{len:1.7,span:3.1,mass:11,ceiling:2000,cruise:140,max:205,stall:78,turn:26,armor:70,climb:11,flares:10,specName:'залп из зоба',ultName:'Массированный сброс'},{body:0xf0ead8,wing:0xd8d2c0,head:0xf6efdc,tail:0xc9c2ac,belly:0xffffff},{beak:'pouch',tail:'fan',tailN:7,inner:6,outer:8,neck:.48,leg:.38,eye:.05,pouch:1,napeTuft:1,plump:1},'Пеликан'),
 S('kakadu','Какаду','Cacatua galerita','ew','Оглушающий РЭБ','ukr','14 ЛТЦ и акустический удар, сбивающий вражеских стрелков.','Срыв атак ботов и роевой залп.',{len:.5,span:.95,mass:.9,ceiling:1700,cruise:150,max:240,stall:56,turn:76,armor:40,climb:17,flares:14,specName:'ударная волна',ultName:'РЭБ-контузия'},{body:0xf4f0e6,wing:0xe8e2d2,head:0xfaf6ea,tail:0xe0d8c2,belly:0xffffff},{beak:'parrot',tail:'fan',tailN:7,inner:4,outer:6,neck:.18,leg:.24,eye:.065,crest:1},'Какаду'),
 S('kobchik','Кобчик','Falco subbuteo','interceptor','Лёгкий истребитель','wagner','Вираж 98°/с и быстрый набор 320 км/ч в горизонтали.','Охота на вертолёты и истребители противника.',{len:.32,span:.78,mass:.32,ceiling:2400,cruise:185,max:320,stall:54,turn:98,armor:32,climb:21,flares:10,specName:'форсаж-рывок',ultName:'Парный Р-77'},{body:0x3e4f66,wing:0x52667f,head:0x2c3a4e,tail:0x46597a,belly:0xe6d8c8},{beak:'hook',tail:'step',tailN:7,inner:4,outer:5,neck:.15,leg:.22,eye:.06,crest:0,mask:1},'Кобчик'),
 S('pustelga','Пустельга','Falco tinnunculus','scout','Корректировщик','ru','Зависание у крыш и точные ИК-ракеты «Спайк».','Коррекция огня и посадки на узкие крыши.',{len:.34,span:.75,mass:.3,ceiling:1900,cruise:135,max:220,stall:48,turn:84,armor:34,climb:18,flares:8,specName:'зависание-метка',ultName:'Точечный налёт'},{body:0xa8643c,wing:0xb97848,head:0x5c7086,tail:0x9a5a34,belly:0xeeddc2},{beak:'hook',tail:'fan',tailN:8,inner:4,outer:5,neck:.16,leg:.24,eye:.06,mask:1},'Пустельга'),
 S('zimorodok','Зимородок','Alcedo atthis','dive','Пике-перехватчик воды','ukr','Вираж 105°/с и рельсовый пробой цели у самой воды.','Атаки над рекой и плотиной, резкие отвороты от ракет.',{len:.17,span:.28,mass:.045,ceiling:700,cruise:130,max:230,stall:42,turn:105,armor:22,climb:22,flares:8,specName:'бросок у воды',ultName:'Прицельное пике'},{body:0x1e7aa8,wing:0x27a8c8,head:0x2a9ad8,tail:0x166e96,belly:0xd86a2e},{beak:'spear',tail:'step',tailN:6,inner:3,outer:4,neck:.1,leg:.1,eye:.07,beakScale:1.45},'Зимородок'),
 S('albatros','Альбатрос','Diomedea exulans','glider','Океанский носитель','ru','Гигантский размах крыла: планирует почти без траты стамины.','Морской патруль и сбросы по танкерам.',{len:1.35,span:3.6,mass:10,ceiling:1600,cruise:170,max:240,stall:76,turn:22,armor:66,climb:13,flares:8,specName:'морской глайд',ultName:'Штормовой залп'},{body:0xf2efe4,wing:0xe2ded0,head:0xfaf8f0,tail:0xd0ccbc,belly:0xffffff},{beak:'hook',tail:'wedge',tailN:8,inner:8,outer:9,neck:.38,leg:.3,eye:.045,innerLen:1.6,beakScale:1.3},'Альбатрос'),
 S('kondor','Кондор','Vultur gryphus','assault','Сверхтяжёлый танк воздуха','wagner','Максимальная броня 98 и тяжёлые ПТУР против боссов.','Пролом узлов боссов и танковых групп.',{len:1.35,span:3.2,mass:13,ceiling:4500,cruise:150,max:225,stall:80,turn:24,armor:98,climb:14,flares:10,specName:'броне-таран',ultName:'Тяжёлый артудар'},{body:0x2a2622,wing:0x3a342e,head:0xd8b8a0,tail:0x241f1c,belly:0x4a4238},{beak:'hook',tail:'fan',tailN:8,inner:6,outer:8,neck:.34,leg:.42,eye:.05,ruff:1,comb:1},'Кондор'),
 S('krechet','Кречет','Falco rusticolus','assault','Скоростной штурмовик','ru','Сочетает скорость 320 км/ч и броню 60 + ПТУР.','Арктика и скоростная штурмовка.',{len:.58,span:1.35,mass:1.9,ceiling:2800,cruise:185,max:320,stall:64,turn:58,armor:60,climb:17,flares:10,specName:'арктический рывок',ultName:'Удар звена'},{body:0xeef2f4,wing:0xdfe8ec,head:0xfafcfc,tail:0xcdd8dc,belly:0xffffff},{beak:'hook',tail:'step',tailN:7,inner:5,outer:6,neck:.2,leg:.3,eye:.06,featherLegs:1},'Кречет'),
 S('fregat','Фрегат','Fregata magnificens','interceptor','Высотный пират','africa','Вилочный хвост, 290 км/ч и ракеты Р-73/Р-77.','Перехват в море и контроль высоты.',{len:1.05,span:2.3,mass:1.6,ceiling:2600,cruise:175,max:290,stall:60,turn:64,armor:44,climb:18,flares:10,specName:'рывок перехвата',ultName:'Небесный залп'},{body:0x181a20,wing:0x242832,head:0x101216,tail:0x1c2028,belly:0x2c3138},{beak:'pincer',tail:'fork',tailN:2,inner:6,outer:7,neck:.22,leg:.16,eye:.06,forkLen:1.4,gularRed:1},'Фрегат'),
 S('darkfalcon','Сапсан тёмный','Falco peregrinus niger','night','Ночной сверхзвук 365 км/ч','isis','Самая быстрая птица игры (365 км/ч) со стелс-ИК ракетами.','Быстрые ночные перехваты и уход от погони.',{len:.44,span:1.08,mass:1.15,ceiling:2700,cruise:205,max:365,stall:62,turn:72,armor:44,climb:20,flares:10,specName:'ночное пике',ultName:'Тёмный штурм'},{body:0x23262e,wing:0x2e333e,head:0x14161c,tail:0x262a32,belly:0x3c424e},{beak:'hook',tail:'step',tailN:7,inner:4,outer:6,neck:.16,leg:.26,eye:.08,night:1},'Тёмный сапсан'),
 S('borodach','Бородач','Gypaetus barbatus','bomber','Горный бомбардировщик','africa','Броня 64, потолок 3400 м и тяжёлые фугасы по ущелью.','Удары с большой высоты в каньонах.',{len:1.15,span:2.7,mass:6.5,ceiling:3400,cruise:160,max:245,stall:72,turn:36,armor:64,climb:16,flares:10,specName:'горный сброс',ultName:'Ковровый залп'},{body:0x8a7a5e,wing:0x6e5f48,head:0xf0e8d8,tail:0x5c4e3a,belly:0xe8dcc2},{beak:'hook',tail:'wedge',tailN:8,inner:6,outer:8,neck:.28,leg:.36,eye:.07,beard:1,mask:1},'Бородач'),
 S('sihuha','Сипуха','Tyto alba','night','Бесшумный ночной стелс','ukr','Вираж 78°/с + стелс-рельса и ИК-ракеты.','Ночные засады в городе и джунглях.',{len:.38,span:.95,mass:.55,ceiling:1500,cruise:130,max:200,stall:52,turn:78,armor:36,climb:16,flares:10,specName:'тихий налёт',ultName:'Ночной залп'},{body:0xd8c4a0,wing:0xc8ae84,head:0xf4ead2,tail:0xb89a70,belly:0xfaf4e2},{beak:'pincer',tail:'fan',tailN:7,inner:5,outer:6,neck:.13,leg:.34,eye:.085,disc:2,owl:1,featherLegs:1},'Сипуха'),
 S('skopa','Скопа','Pandion haliaetus','dive','Охотник побережья','ukr','Рельса 460 м/с и гарпун-ИК для ударов с пике.','Атаки катеров, БМП у воды и вертолётов.',{len:.58,span:1.7,mass:1.8,ceiling:2100,cruise:165,max:270,stall:60,turn:60,armor:50,climb:16,flares:8,specName:'бросок скопы',ultName:'Удар гарпуном'},{body:0x4a3a28,wing:0x5c4832,head:0xf4f0e6,tail:0x6e5640,belly:0xffffff},{beak:'hook',tail:'fan',tailN:8,inner:5,outer:7,neck:.22,leg:.3,eye:.07,mask:1,crest:2},'Скопа'),
 S('orlan','Белоголовый орлан','Haliaeetus leucocephalus','assault','Сбалансированный штурмовик','ru','Броня 82, 285 км/ч и полный арсенал ПТУР + НУРС.','Универсальный боец для любой миссии.',{len:.95,span:2.3,mass:6,ceiling:3000,cruise:180,max:285,stall:76,turn:40,armor:82,climb:15,flares:8,specName:'береговой удар',ultName:'Артзалп 152 мм'},{body:0x5c4026,wing:0x6e4e30,head:0xfaf6ea,tail:0xf2ecdc,belly:0x7a5a38},{beak:'hook',tail:'fan',tailN:8,inner:5,outer:7,neck:.28,leg:.42,eye:.06,yellowBeak:1},'Орлан'),
 S('korshun','Чёрный коршун','Milvus migrans','interceptor','Манёвренный перехватчик','africa','Лёгкая масса, климб 22 м/с и ИК/АРЛ перехват.','Набор высоты и дуэли против истребителей.',{len:.55,span:1.5,mass:1.0,ceiling:2900,cruise:155,max:265,stall:58,turn:70,armor:46,climb:22,flares:10,specName:'вихрь-манёвр',ultName:'Тройной перехват'},{body:0x4e3820,wing:0x62462a,head:0x6e5032,tail:0x543c24,belly:0x9a7a52},{beak:'hook',tail:'fork',tailN:7,inner:5,outer:6,neck:.2,leg:.28,eye:.06,forkLen:.8},'Коршун'),
 S('kanyuk','Мохноногий канюк','Buteo lagopus','glider','Всепогодный глайдер','ru','Усиленная броня 54 в классе глайдеров и пушка 30 мм.','Штурм арктических баз и зависание над целью.',{len:.55,span:1.4,mass:1.3,ceiling:2600,cruise:150,max:235,stall:62,turn:52,armor:54,climb:18,flares:8,specName:'зимнее парение',ultName:'Шквальный залп'},{body:0x7a6248,wing:0x8f7454,head:0xd8c8a8,tail:0x9a8668,belly:0xf0e6ce},{beak:'hook',tail:'fan',tailN:8,inner:5,outer:6,neck:.2,leg:.42,eye:.06,featherLegs:1},'Канюк'),
 S('lun','Болотный лунь','Circus aeruginosus','scout','Маловысотный разведчик','wagner','Стелс на бреющем над рекой и ИК-метки «Спайк».','Обход ПВО по руслам рек и разведка.',{len:.52,span:1.35,mass:.85,ceiling:1200,cruise:135,max:215,stall:52,turn:68,armor:42,climb:15,flares:8,specName:'бреющий обход',ultName:'Ракетный подсвеч'},{body:0x6e4e30,wing:0x82603c,head:0xc8a86e,tail:0x7a5a38,belly:0xd8b888},{beak:'hook',tail:'long',tailN:8,inner:5,outer:6,neck:.2,leg:.4,eye:.07,disc:1,lowFly:1},'Лунь'),
 S('sekretar','Птица-секретарь','Sagittarius serpentarius','ground','Наземный страйкер 26 м/с','africa','Лучший бегун на земле (спринт 95 км/ч) и флак-дробь.','Наземный прорыв с турельным огнём и шрапнелью.',{len:1.3,span:1.5,mass:4.2,ceiling:800,cruise:120,max:190,stall:75,turn:44,armor:58,climb:8,ground:26,flares:6,specName:'рывок на лапах',ultName:'Удар по периметру'},{body:0x8d99a8,wing:0xa8b6c4,head:0xe8ecf0,tail:0x4a5a6e,belly:0xdfe6ec},{beak:'hook',tail:'long',longTail:1,tailN:6,inner:5,outer:6,neck:.42,leg:1.25,eye:.06,crest:3,quills:1,redFace:1},'Секретарь'),
 S('drofa','Дрофа','Otis tarda','glider','Тяжёлый штурм-глайдер','ru','Броня 84 и залп ракет с пушкой 30 мм.','Прорыв укреплённых точек и живучесть.',{len:1.15,span:2.6,mass:14,ceiling:1500,cruise:145,max:210,stall:92,turn:20,armor:84,climb:9,flares:8,specName:'тяжёлый прорыв',ultName:'Полевой артудар'},{body:0xa87e52,wing:0x8f6a44,head:0xc8a878,tail:0x7a5c3c,belly:0xe8dcc2},{beak:'short',tail:'fan',tailN:8,inner:6,outer:8,neck:.45,leg:.55,eye:.05,beard:1,plump:1},'Дрофа'),
 S('lebed','Лебедь-шипун','Cygnus olor','bomber','Тяжёлый броненос','ukr','Броня 80, фугасы 250 кг и кассеты + 10 ЛТЦ.','Тяжёлая бомбардировка и выносливость.',{len:1.6,span:2.4,mass:11.5,ceiling:1800,cruise:140,max:200,stall:80,turn:28,armor:80,climb:10,flares:10,specName:'тяжёлый сброс',ultName:'Белый ковёр'},{body:0xf6f4ee,wing:0xe8e4da,head:0xfaf8f2,tail:0xdcd8cc,belly:0xffffff},{beak:'swan',tail:'wedge',tailN:7,inner:6,outer:7,neck:.85,leg:.42,eye:.055,swanNeck:1,plump:1},'Лебедь'),
];

const ANAT_OVERRIDES={
  berkut:{bulk:1.15,chordScale:1.1,headScale:0.95},sapsan:{bulk:0.9,chordScale:0.8},golub:{bulk:1.1,headScale:1.1},
  filin:{bulk:1.2,headScale:1.2,chordScale:1.05},voron:{bulk:1.0},grif:{bulk:1.25,chordScale:1.1},
  kolibri:{bulk:0.72,headScale:1.35,chordScale:0.65,beakScale:1.5},yastreb:{bulk:1.0,chordScale:1.25,innerLen:1.15},
  soroka:{bulk:0.9},zhuravl:{bulk:0.85,chordScale:0.9},pelikan:{bulk:1.25,headScale:1.05,chordScale:1.15},
  kakadu:{bulk:1.05,headScale:1.15},kobchik:{bulk:0.85,chordScale:0.75},pustelga:{bulk:0.9,chordScale:0.85},
  zimorodok:{bulk:0.8,headScale:1.25,chordScale:0.7,beakScale:1.35},albatros:{bulk:0.85,chordScale:0.75,innerLen:1.7},
  kondor:{bulk:1.4,headScale:0.9,chordScale:1.15},krechet:{bulk:1.05},fregat:{bulk:0.8,chordScale:0.7},
  darkfalcon:{bulk:0.9,chordScale:0.8},borodach:{bulk:1.15},sihuha:{bulk:0.95,headScale:1.3},
  skopa:{bulk:1.1},orlan:{bulk:1.2,headScale:0.95},korshun:{bulk:0.9,chordScale:0.9},
  kanyuk:{bulk:1.1,chordScale:1.05},lun:{bulk:0.95,chordScale:0.95},sekretar:{bulk:0.8,chordScale:0.8},
  drofa:{bulk:1.45,headScale:0.85,chordScale:1.2,beakScale:0.6},lebed:{bulk:1.3,headScale:0.9,chordScale:1.1}
};
for(const b of BIRDS){const o=ANAT_OVERRIDES[b.id];if(o)Object.assign(b.anat,o);}
export const birdById=id=>BIRDS.find(b=>b.id===id)||BIRDS[0];
export const ROCKET_KINDS=new Set(['missile','arh','atgm','swarm','rocket','seed']);
export const isRocketKind=k=>ROCKET_KINDS.has(k);
export const ROCKET_ROLES={air:'В-В',ground:'В-З',multi:'В-В/В-З'};
