// 30 видов · 10 классов · 5 стран · 12 подразделений/скинов · реальные калибры и ЛТХ.
// Физические характеристики калиброваны по всему авиапарку: топ-перехватчик (375 км/ч) = 100 ед. скорости.

export const COUNTRIES={
  russia:{
    id:'russia',name:'РОССИЯ',short:'РФ',color:'#ff5a3c',defaultUnit:'ru',
    units:[
      {id:'ru',label:'ВС РФ',name:'ВС РФ · ВКС / ВДВ',callsign:'БОРТ-101'},
      {id:'wagner',label:'ВАГНЕР',name:'ЧВК «Вагнер»',callsign:'ПЕРВЫЙ-1'},
      {id:'africa',label:'АФРИКА',name:'Африканский корпус МО',callsign:'САХЕЛЬ-1'}
    ]
  },
  ukraine:{
    id:'ukraine',name:'УКРАИНА',short:'ВСУ',color:'#ffd24d',defaultUnit:'ukr',
    units:[
      {id:'ukr',label:'ВСУ',name:'ВСУ · Воздушные силы',callsign:'ПТАХ-414'},
      {id:'magyar',label:'МАДЯР',name:'414-я ОБр «Птахи Мадяра»',callsign:'МАДЯР-7'},
      {id:'sso',label:'ССО',name:'ССО и ГУР МОУ',callsign:'ТИСА-1'}
    ]
  },
  usa:{
    id:'usa',name:'США',short:'США',color:'#6cb8ff',defaultUnit:'usa',
    units:[
      {id:'usa',label:'USAF',name:'USAF / SOCOM',callsign:'EAGLE-01'},
      {id:'usmc',label:'USMC',name:'USMC / ВМС США',callsign:'RAPTOR-6'}
    ]
  },
  nato:{
    id:'nato',name:'ЕВРОСОЮЗ · НАТО',short:'ЕС/НАТО',color:'#62d8b8',defaultUnit:'nato',
    units:[
      {id:'nato',label:'ФРАНЦИЯ',name:'Франция · Армия и ВКС (Бархан)',callsign:'RAFALE-2'},
      {id:'de',label:'БУНДЕСВЕР',name:'ФРГ · Люфтваффе / Еврокорпус',callsign:'LUFT-14'},
      {id:'uk',label:'RAF / SAS',name:'Великобритания · RAF / SAS',callsign:'TYPHOON-4'}
    ]
  },
  mideast:{
    id:'mideast',name:'БВ И САХЕЛЬ',short:'БВ/САХЕЛЬ',color:'#c29a5b',defaultUnit:'isis',
    units:[
      {id:'isis',label:'ИГИЛ',name:'Боевики ИГИЛ (Сирия/Ирак)',callsign:'РАККА-7'},
      {id:'tuareg',label:'ТУАРЕГИ',name:'Фронт Азавад / Мали',callsign:'АЗАВАД-1'}
    ]
  }
};

export const FACTIONS={
  ru:{id:'ru',country:'russia',unitShort:'ВС РФ',name:'ВС РФ · ВКС / ВДВ',short:'ВС РФ',callsign:'БОРТ-101',color:'#5aa8ff',accent:0x5aa8ff,sheet:'#101a2b',gear:'helmet'},
  wagner:{id:'wagner',country:'russia',unitShort:'ВАГНЕР',name:'ЧВК «Вагнер»',short:'ВАГНЕР',callsign:'ПЕРВЫЙ-1',color:'#ff5a3c',accent:0xff5a3c,sheet:'#2b1512',gear:'sledge'},
  africa:{id:'africa',country:'russia',unitShort:'АФРИКА',name:'Африканский корпус МО',short:'АФРИКА',callsign:'САХЕЛЬ-1',color:'#c9a35c',accent:0xc9a35c,sheet:'#221a0d',gear:'shemag'},
  ukr:{id:'ukr',country:'ukraine',unitShort:'ВСУ',name:'ВСУ · Воздушные силы',short:'ВСУ',callsign:'ПТАХ-414',color:'#ffd24d',accent:0xffd24d,sheet:'#1d2434',gear:'goggles'},
  magyar:{id:'magyar',country:'ukraine',unitShort:'МАДЯР',name:'414-я ОБр «Птахи Мадяра»',short:'МАДЯР',callsign:'МАДЯР-7',color:'#a8e05a',accent:0xa8e05a,sheet:'#182112',gear:'goggles'},
  sso:{id:'sso',country:'ukraine',unitShort:'ССО',name:'ССО и ГУР МОУ',short:'ССО',callsign:'ТИСА-1',color:'#74b8ff',accent:0x74b8ff,sheet:'#121822',gear:'helmet'},
  usa:{id:'usa',country:'usa',unitShort:'USAF',name:'USAF / SOCOM',short:'США · USAF',callsign:'EAGLE-01',color:'#6cb8ff',accent:0x6cb8ff,sheet:'#171d26',gear:'helmet'},
  usmc:{id:'usmc',country:'usa',unitShort:'USMC',name:'USMC / ВМС США',short:'США · USMC',callsign:'RAPTOR-6',color:'#8cb48c',accent:0x8cb48c,sheet:'#1f2419',gear:'helmet'},
  nato:{id:'nato',country:'nato',unitShort:'ФРАНЦИЯ',name:'Франция · Армия и ВКС',short:'ФРАНЦИЯ',callsign:'RAFALE-2',color:'#56d8c0',accent:0x56d8c0,sheet:'#231f17',gear:'helmet'},
  de:{id:'de',country:'nato',unitShort:'БВ ФРГ',name:'ФРГ · Бундесвер / Еврокорпус',short:'БУНДЕСВЕР',callsign:'LUFT-14',color:'#96c870',accent:0x96c870,sheet:'#242920',gear:'helmet'},
  uk:{id:'uk',country:'nato',unitShort:'RAF/SAS',name:'Великобритания · RAF/SAS',short:'RAF/SAS',callsign:'TYPHOON-4',color:'#98b8d8',accent:0x98b8d8,sheet:'#181c24',gear:'helmet'},
  isis:{id:'isis',country:'mideast',unitShort:'ИГИЛ',name:'Боевики ИГИЛ (Сирия/Ирак)',short:'ИГИЛ',callsign:'РАККА-7',color:'#9a9a9a',accent:0x222222,sheet:'#0c0c0c',gear:'black'},
  tuareg:{id:'tuareg',country:'mideast',unitShort:'ТУАРЕГИ',name:'Фронт Азавад / Мали',short:'АЗАВАД',callsign:'АЗАВАД-1',color:'#d49a48',accent:0xd49a48,sheet:'#1c2238',gear:'shemag'}
};

export function countryOfFaction(fid){
  return COUNTRIES[FACTIONS[fid]?.country||'russia']||COUNTRIES.russia;
}

// Фабрика реальных вооружений: model (3D-геометрия), kind (физическая баллистика), реальные ТТХ для UI.
const W=(id,name,kind,dmg,rof,simSpeed,spread,recoil,homing=0,aoe=0,range=1850,opts={})=>{
  const isMissile=['missile','arh','atgm','swarm','rocket','seed'].includes(kind);
  const isDrop=['bomb','cluster','mine'].includes(kind);
  const cat=isMissile?'missile':(isDrop?'drop':'gun');
  const rpm=opts.rpm??Math.round(rof*60*(opts.burstMul||1));
  const realVel=opts.realVel??Math.round(simSpeed*2.35);
  const realRange=opts.realRange??Math.round(range*2.15);
  const maxG=opts.maxG??(kind==='missile'?40:kind==='arh'?30:kind==='atgm'?18:kind==='swarm'?12:kind==='seed'?22:0);
  const warheadKg=opts.warheadKg??(isDrop?Math.round(dmg*3.2):(isMissile?Math.round(dmg*0.18*10)/10:0));
  const caliber=opts.caliber||(isDrop?`БЧ ${warheadKg} кг`:isMissile?(opts.guidance||'УР'):'23×115 мм');
  const guidance=opts.guidance||(kind==='missile'?'ИК-ГСН':kind==='arh'?'АРЛ-ГСН':kind==='atgm'?'ЛЦУ / ПТРК':kind==='swarm'||kind==='rocket'?'НАР НУРС':kind==='seed'?'Сенсор ЛЦУ':isDrop?'Свободн./УМПК':'Баллистика');
  return {
    id,name,kind,model:opts.model||kind,cat,
    dmg,rof,speed:Math.round(simSpeed*1.25),spread,recoil,homing,aoe,range:realRange,
    caliber,rpm,realVel,maxG,warheadKg,guidance,
    cooldown:rof>0?+(1/rof).toFixed(1):1,
    role:opts.role||(kind==='atgm'||kind==='rocket'||kind==='swarm'?'ground':kind==='missile'||kind==='arh'?'air':'multi'),
    ir:opts.ir??(kind==='missile'||kind==='swarm'||kind==='seed'),
    maxTurn:opts.maxTurn??(kind==='missile'?2.15:kind==='arh'?1.42:kind==='atgm'?0.85:kind==='swarm'?0.95:kind==='rocket'?0.7:1.6),
    count:opts.count||1,
    dps:+(dmg*rof*(opts.count||1)).toFixed(1)
  };
};

// Реальный национальный арсенал под каждую страну/род войск + класс птицы!
export function classWeapons(cls,tag,factionId='ru'){
  const nat=(FACTIONS[factionId]?.country||'russia');

  const GUNS_BY_NAT={
    russia:{
      assault:[
        W('gsh23',`${tag} — ГШ-23Л (23×115 мм)`,'burst',17,3.1,295,0.010,6.0,0,0,980,{model:'gsh23',caliber:'23×115 мм ОФЗТ',rpm:3000,realVel:715,realRange:2400}),
        W('gsh301',`${tag} — ГШ-30-1 / 2А42 (30 мм)`,'burst',28,1.9,325,0.006,7.5,0,3,1150,{model:'2a42',caliber:'30×165 мм БТ',rpm:1500,realVel:860,realRange:3000}),
        W('zu23',`${tag} — ЗУ-23-2М шрапнель ×4`,'flak',12.5,1.9,295,0.048,5.2,0,4,820,{model:'zu23',count:4,caliber:'23×152 мм ОФ',rpm:2000,realVel:970,realRange:2500})
      ],
      interceptor:[
        W('gsh630',`${tag} — ГШ-6-30 Гатлинг (30 мм)`,'rapid',5.2,11.5,375,0.014,2.4,0,0,1050,{model:'gsh630',caliber:'30×165 мм 6-ств.',rpm:5000,realVel:845,realRange:2600}),
        W('gsh23i',`${tag} — ГШ-23-2 подвесной (23 мм)`,'burst',15,3.4,320,0.009,5.0,0,0,980,{model:'gsh23',caliber:'23×115 мм ОФЗ',rpm:3400,realVel:740,realRange:2400})
      ],
      bomber:[
        W('fab500',`${tag} — ФАБ-500 М-62`,'bomb',86,0.58,125,0.004,0,0,18,1050,{model:'fab500',warheadKg:500,realVel:260,guidance:'ОФ авиабомба',realRange:3200}),
        W('umpk',`${tag} — ФАБ-500 УМПК (планир.)`,'bomb',96,0.48,165,0.002,0,0.22,19,1500,{model:'umpk',warheadKg:500,realVel:310,guidance:'Спутник / крыло УМПК',maxG:6,realRange:4800}),
        W('rbk500',`${tag} — РБК-500 СПБЭ-Д кассет.`,'cluster',16,2.1,180,0.032,0,0.3,11,1050,{model:'rbk500',count:2,warheadKg:425,realVel:270,guidance:'Самоприцел. БЭ'})
      ],
      sniper:[
        W('osv96',`${tag} — ОСВ-96 / БР-12.7 комплекса`,'rail',74,0.68,540,0.001,7.5,0,3,1550,{model:'osv96',caliber:'12.7×108 мм Б-32 / БР',rpm:45,realVel:1420,realRange:4200}),
        W('vss',`${tag} — АСВК-М «Корд» (безгильз.)`,'rapid',8.2,5.6,410,0.004,2.8,0,0,1200,{model:'dshkm',caliber:'12.7×108 мм СН',rpm:340,realVel:910,realRange:3100})
      ],
      ew:[
        W('khibiny',`${tag} — ОДС РЭБ «Хибины-М»`,'emp',16,2.8,300,0.018,0,0,9,1050,{model:'emp_pod',caliber:'РЭБ С/Х-диапаз.',rpm:170,realVel:680,guidance:'Постановка помех'}),
        W('kpm3',`${tag} — блок противорадарн. БЭ`,'mine',40,1.1,210,0.005,0,0.48,8,1000,{model:'mine_rack',warheadKg:45,realVel:240,guidance:'Радио-ловушка'})
      ],
      scout:[
        W('kord',`${tag} — ПКТ / Корд 7.62×54R`,'rapid',3.4,13.5,380,0.013,1.3,0,0,920,{model:'ak12',caliber:'7.62×54R мм',rpm:810,realVel:860,realRange:2100}),
        W('lcu_ru',`${tag} — ЛЦУ-маркеры «Грань»`,'seed',8.5,4.2,320,0.005,0,0.84,3,1100,{model:'seed_pod',caliber:'Лазер. целеуказ.',rpm:250,realVel:480,maxG:16,guidance:'ЛЦУ целеуказание'})
      ],
      dive:[
        W('saiga12',`${tag} — Сайга-12К / Вепрь-12 (12 кл.)`,'shotgun',9,1.6,300,0.085,3.4,0,0,650,{model:'shotgun',count:8,caliber:'12 калибр · картечь',rpm:95,realVel:410,realRange:650}),
        W('bopss_ru',`${tag} — БР-болт «Манго» 30 мм`,'rail',64,0.86,480,0.002,6.2,0,3,1350,{model:'osv96',caliber:'30 мм ОБПС-игла',rpm:52,realVel:1480,realRange:3400}),
        W('gsh30_dive',`${tag} — ГШ-30-2 в пике`,'burst',13.5,4.6,320,0.008,4.0,0,0,1050,{model:'gsh23',caliber:'30×165 мм ОФ',rpm:2760,realVel:870,realRange:2600})
      ],
      glider:[
        W('shipunov',`${tag} — 2А42Б (30×165 мм)`,'burst',18.5,2.7,300,0.007,4.8,0,3,1150,{model:'2a42',caliber:'30×165 мм',rpm:550,realVel:960,realRange:3200}),
        W('fab500_gl',`${tag} — ФАБ-500 УМПК`,'bomb',94,0.52,155,0.003,0,0.2,17,1400,{model:'umpk',warheadKg:500,realVel:295,guidance:'Крылатый сброс'})
      ],
      night:[
        W('val_p',`${tag} — 9×39 мм СР-3М / бесшум.`,'rapid',6.8,7.4,375,0.006,2.2,0,0,1050,{model:'vintorez',caliber:'9×39 мм СП-6',rpm:900,realVel:680,realRange:2200}),
        W('osv_n',`${tag} — ТПВ-снайпа ВКС 12.7`,'rail',68,0.72,510,0.001,6.5,0,3,1500,{model:'osv96',caliber:'12.7×108 мм БР',rpm:43,realVel:1390,realRange:4000})
      ],
      ground:[
        W('kpvt',`${tag} — КПВТ 14.5×114 мм`,'burst',15,3.4,295,0.010,4.2,0,0,1000,{model:'dshkm',caliber:'14.5×114 мм Б-32',rpm:600,realVel:1005,realRange:2800}),
        W('zu23_gr',`${tag} — ЗУ-23-2М шрапнель ×4`,'flak',12.5,1.9,295,0.048,5.2,0,4,820,{model:'zu23',count:4,caliber:'23×152 мм',rpm:2000,realVel:970}),
        W('gm94',`${tag} — ГМ-94 «Шмель» (43 мм)`,'bomb',66,0.78,160,0.006,0,0,14,900,{model:'fab500',warheadKg:40,realVel:210,guidance:'Термобарич. граната'})
      ]
    },
    ukraine:{
      assault:[
        W('ztm1',`${tag} — ЗТМ-1 (30×165 мм)`,'burst',17.5,3.0,300,0.010,5.8,0,0,1020,{model:'2a42',caliber:'30×165 мм',rpm:480,realVel:960,realRange:2800}),
        W('gepard35',`${tag} — Oerlikon KDA 35 мм (спарка)`,'flak',14,2.0,335,0.036,4.8,0,4,1050,{model:'zu23',count:4,caliber:'35×228 мм AHEAD',rpm:1100,realVel:1175,realRange:3500})
      ],
      interceptor:[
        W('m61u',`${tag} — M61A2 Vulcan 20 мм`,'rapid',4.8,12.0,380,0.015,2.1,0,0,1050,{model:'gsh630',caliber:'20×102 мм M56',rpm:6000,realVel:1050,realRange:2600})
      ],
      bomber:[
        W('storm',`${tag} — Storm Shadow / JDAM-ER`,'bomb',98,0.48,185,0.002,0,0.28,18,1600,{model:'stormshadow',warheadKg:450,realVel:320,guidance:'ИНС / GPS / TERPROM',maxG:8,realRange:5200}),
        W('dsm',`${tag} — ДП-41 кассета FPV`,'cluster',15.5,2.1,180,0.030,0,0.34,11,1050,{model:'rbk500',count:2,warheadKg:180,realVel:265,guidance:'Роевой суббоепр.'})
      ],
      sniper:[
        W('hornet',`${tag} — Snipex Alligator 14.5 мм`,'rail',72,0.68,530,0.001,7.2,0,3,1550,{model:'osv96',caliber:'14.5×114 мм Аллигатор',rpm:40,realVel:1380,realRange:4200}),
        W('m2hb',`${tag} — Browning M2HB (12.7×99 мм)`,'rapid',8.0,5.5,400,0.004,2.6,0,0,1200,{model:'dshkm',caliber:'12.7×99 мм NATO',rpm:550,realVel:890,realRange:2900})
      ],
      ew:[
        W('bukovel',`${tag} — «Буковель-AD» РЭБ`,'emp',15.5,2.9,295,0.018,0,0,9,1050,{model:'emp_pod',caliber:'РЭБ VHF/UHF',rpm:180,guidance:'Купольное подавление'}),
        W('ptm_u',`${tag} — ПТМ-3 кассет. мина`,'mine',39,1.08,205,0.005,0,0.46,8,980,{model:'mine_rack',warheadKg:40,guidance:'Магнитная БЧ'})
      ],
      scout:[
        W('magyar_cam',`${tag} — Ретранслятор + 5.56`,'rapid',3.3,13.5,380,0.013,1.2,0,0,900,{model:'ar15',caliber:'5.56×45 мм SS109',rpm:850,realVel:940}),
        W('excal_mark',`${tag} — ЛЦУ «Мадяр-Метка»`,'seed',8.5,4.4,325,0.005,0,0.85,3,1150,{model:'seed_pod',caliber:'Лазер 1064 нм',rpm:260,maxG:18,guidance:'ЦУ для HIMARS/JDAM'})
      ],
      dive:[
        W('m4super90',`${tag} — Benelli M4 Super 90 (12 кл.)`,'shotgun',9,1.6,300,0.085,3.4,0,0,650,{model:'shotgun',count:8,caliber:'12 калибр · картечь',rpm:95,realVel:410,realRange:650}),
        W('sn_dive',`${tag} — БР-пробойник 25 мм`,'rail',62,0.86,475,0.002,6.0,0,3,1320,{model:'osv96',caliber:'25×137 мм APFSDS',rpm:52,realVel:1410}),
        W('m242_d',`${tag} — M242 Bushmaster 25 мм`,'burst',13.5,4.5,315,0.008,4.0,0,0,1040,{model:'gsh23',caliber:'25×137 мм HEI',rpm:500,realVel:1100})
      ],
      glider:[
        W('kba2',`${tag} — КБА-2 / 2А42 (30 мм)`,'burst',18,2.6,300,0.008,4.8,0,3,1100,{model:'2a42',caliber:'30×165 мм',rpm:520,realVel:960}),
        W('jdam_g',`${tag} — JDAM-ER 500`,'bomb',90,0.55,160,0.003,0,0.24,16,1380,{model:'umpk',warheadKg:454,realVel:295,guidance:'GPS планирование'})
      ],
      night:[
        W('bren2',`${tag} — CZ Bren + ТПВ глуш.`,'rapid',6.5,7.4,375,0.006,2.2,0,0,1050,{model:'ar15',caliber:'7.62×39 мм Sub',rpm:850,realVel:730}),
        W('alig_n',`${tag} — ТПВ-снайпа ГУР 14.5`,'rail',67,0.72,510,0.001,6.4,0,3,1480,{model:'osv96',caliber:'14.5×114 мм',rpm:43,realVel:1360})
      ],
      ground:[
        W('m2_gr',`${tag} — Browning M2HB (12.7 мм)`,'burst',14.5,3.5,295,0.010,4.1,0,0,1000,{model:'dshkm',caliber:'12.7×99 мм',rpm:550,realVel:890}),
        W('gepard_gr',`${tag} — KDA 35 мм шрапнель ×4`,'flak',14,2.0,335,0.036,4.8,0,4,1050,{model:'zu23',count:4,caliber:'35 мм AHEAD',rpm:1100,realVel:1175}),
        W('mgl_gr',`${tag} — 40 мм гранатомёт Mk19`,'bomb',64,0.82,160,0.006,0,0,13,880,{model:'fab500',warheadKg:22,realVel:240,guidance:'Осколочн. М430'})
      ]
    },
    usa:{
      assault:[
        W('gau8',`${tag} — GAU-8/A Avenger (30×173 мм)`,'burst',22,3.4,340,0.008,5.8,0,3,1250,{model:'gsh630',caliber:'30×173 мм PGU-14',rpm:3900,realVel:1070,realRange:3400}),
        W('m230',`${tag} — M230LF Chain Gun (30 мм)`,'burst',20,2.8,315,0.007,5.2,0,4,1150,{model:'2a42',caliber:'30×113 мм HEDP',rpm:625,realVel:805,realRange:3000}),
        W('gau12',`${tag} — GAU-12/U Шрапнель-ПВО ×4`,'flak',13,2.0,320,0.042,4.6,0,4,900,{model:'zu23',count:4,caliber:'25×137 мм HEI',rpm:3600,realVel:1100})
      ],
      interceptor:[
        W('m61a2',`${tag} — M61A2 Vulcan (20×102 мм)`,'rapid',5.1,12.5,390,0.013,2.0,0,0,1150,{model:'gsh630',caliber:'20×102 мм PGU-28',rpm:6600,realVel:1050,realRange:2800}),
        W('gau22',`${tag} — GAU-22/A (25 мм F-35)`,'burst',16.5,3.5,345,0.007,4.5,0,2,1120,{model:'gsh23',caliber:'25×137 мм APEX',rpm:3300,realVel:1085})
      ],
      bomber:[
        W('gbu39',`${tag} — GBU-39/B SDB ×4 (планир.)`,'bomb',94,0.62,175,0.002,0,0.28,16,1550,{model:'umpk',warheadKg:250,realVel:330,guidance:'GPS/INS планир.',maxG:10,realRange:5000}),
        W('gbu31',`${tag} — GBU-31 JDAM (2000 lb)`,'bomb',112,0.44,125,0.004,0,0,22,1200,{model:'fab500',warheadKg:907,realVel:265,guidance:'JDAM JD-31'}),
        W('cbu105',`${tag} — CBU-105 WCMD кассета`,'cluster',17,2.1,185,0.030,0,0.35,12,1100,{model:'rbk500',count:2,warheadKg:450,guidance:'Сенсорные БЭ BLU-108'})
      ],
      sniper:[
        W('m82a1',`${tag} — Barrett M82A1 / Railgun`,'rail',76,0.68,555,0.001,7.0,0,3,1650,{model:'osv96',caliber:'12.7×99 мм Mk211',rpm:48,realVel:1510,realRange:4500}),
        W('mk48',`${tag} — M134D Minigun 7.62×51`,'rapid',6.6,8.2,400,0.005,2.1,0,0,1150,{model:'gsh630',caliber:'7.62×51 мм NATO',rpm:4000,realVel:853})
      ],
      ew:[
        W('growler',`${tag} — AN/ALQ-249 NGJ РЭБ`,'emp',17,2.9,310,0.017,0,0,10,1150,{model:'emp_pod',caliber:'РЭБ AESA-помеха',rpm:180,guidance:'Активн. фазир. РЭБ'}),
        W('mald',`${tag} — ADM-160B MALD-ловушка`,'mine',41,1.1,215,0.005,0,0.52,8,1050,{model:'mine_rack',warheadKg:48,guidance:'Ложная цель'})
      ],
      scout:[
        W('sniper_atp',`${tag} — Sniper ATP + M240H`,'rapid',3.5,14,385,0.012,1.1,0,0,980,{model:'ak12',caliber:'7.62×51 мм',rpm:950,realVel:855}),
        W('jdam_mark',`${tag} — ЛЦУ Sniper XR`,'seed',9.0,4.5,335,0.005,0,0.88,3,1250,{model:'seed_pod',caliber:'Лазер 1064 нм',rpm:270,maxG:20,guidance:'Спутниковое ЦУ'})
      ],
      dive:[
        W('m870',`${tag} — Remington 870 MCS (12 кл.)`,'shotgun',9,1.6,300,0.085,3.4,0,0,650,{model:'shotgun',count:8,caliber:'12 калибр · картечь',rpm:95,realVel:410,realRange:650}),
        W('av_dive',`${tag} — БР-лом AGM-154 / Rail`,'rail',66,0.86,490,0.002,6.0,0,3,1400,{model:'osv96',caliber:'30 мм DU/APFSDS',rpm:54,realVel:1520}),
        W('vulc_d',`${tag} — M197 20 мм Cobra`,'burst',14,4.6,330,0.008,3.8,0,0,1100,{model:'gsh630',caliber:'20×102 мм 3-ств.',rpm:1500,realVel:1030})
      ],
      glider:[
        W('ac130_g',`${tag} — GAU-23/A 30 мм`,'burst',19.5,2.7,315,0.007,4.6,0,3,1220,{model:'2a42',caliber:'30×173 мм Bushmaster II',rpm:600,realVel:1080}),
        W('sdb_gl',`${tag} — GBU-39/B SDB`,'bomb',96,0.54,175,0.003,0,0.28,17,1550,{model:'umpk',warheadKg:250,realVel:330,guidance:'Крылатое наведение'})
      ],
      night:[
        W('socom_sup',`${tag} — SOCOM 300BLK ТПВ`,'rapid',7.0,7.5,380,0.005,2.0,0,0,1100,{model:'vintorez',caliber:'7.62×35 мм Subsonic',rpm:900,realVel:720}),
        W('socom_rail',`${tag} — Stealth Railgun 12.7`,'rail',70,0.72,525,0.001,6.2,0,3,1550,{model:'osv96',caliber:'12.7 мм SABOT',rpm:44,realVel:1460})
      ],
      ground:[
        W('m2_us',`${tag} — M2A1 Quick-Change 12.7`,'burst',15.5,3.5,305,0.009,4.0,0,0,1050,{model:'dshkm',caliber:'12.7×99 мм SLAP',rpm:600,realVel:930}),
        W('phalanx_gr',`${tag} — M61 20 мм шрапнель ×4`,'flak',14,2.0,340,0.038,4.6,0,4,1050,{model:'zu23',count:4,caliber:'20 мм HEI-T',rpm:3000,realVel:1100}),
        W('mk19_us',`${tag} — Mk 47 Striker 40 мм`,'bomb',68,0.82,165,0.005,0,0,14,950,{model:'fab500',warheadKg:24,realVel:245,guidance:'Программир. 40 мм'})
      ]
    },
    nato:{
      assault:[
        W('giat30',`${tag} — GIAT 30M791 (30 мм)`,'burst',19,3.0,320,0.008,5.4,0,2,1150,{model:'2a42',caliber:'30×150 мм DEFA',rpm:2500,realVel:1025}),
        W('bk27',`${tag} — Mauser BK-27 (27×145 мм)`,'flak',13.5,2.0,325,0.040,4.8,0,4,950,{model:'zu23',count:4,caliber:'27×145 мм FAP',rpm:1700,realVel:1025})
      ],
      interceptor:[
        W('defa_i',`${tag} — DEFA 554 (30 мм)`,'rapid',5.0,11.5,375,0.014,2.2,0,0,1080,{model:'gsh630',caliber:'30×113 мм',rpm:1800,realVel:820})
      ],
      bomber:[
        W('scalp',`${tag} — SCALP-EG / AASM Hammer`,'bomb',98,0.50,180,0.002,0,0.28,18,1600,{model:'stormshadow',warheadKg:450,realVel:315,guidance:'AASM / ИК-ИНС'}),
        W('paveway',`${tag} — Paveway IV (500 lb)`,'cluster',16,2.1,182,0.030,0,0.34,11,1100,{model:'rbk500',count:2,warheadKg:227,guidance:'Лазер/GPS'})
      ],
      sniper:[
        W('hecate',`${tag} — PGM Hécate II (12.7 мм)`,'rail',74,0.68,540,0.001,7.0,0,3,1600,{model:'osv96',caliber:'12.7×99 мм HECATE',rpm:45,realVel:1440}),
        W('fnmag',`${tag} — FN MAG / M3M (12.7)`,'rapid',8.0,5.5,395,0.004,2.6,0,0,1180,{model:'dshkm',caliber:'12.7×99 мм',rpm:650,realVel:900})
      ],
      ew:[
        W('spectra',`${tag} — SPECTRA РЭБ-комплекс`,'emp',16.5,2.9,305,0.018,0,0,9.5,1100,{model:'emp_pod',caliber:'РЭБ Thales SPECTRA',rpm:180,guidance:'ИК/РЛС-подавление'}),
        W('mbda_m',`${tag} — MBDA ловушка РЛС`,'mine',40,1.08,210,0.005,0,0.48,8,1000,{model:'mine_rack',warheadKg:42})
      ],
      scout:[
        W('damocles',`${tag} — Pod Damoclès + 7.62`,'rapid',3.4,13.5,380,0.013,1.2,0,0,950,{model:'ar15',caliber:'7.62×51 мм',rpm:900,realVel:850}),
        W('talios',`${tag} — Talios ЛЦУ-маркер`,'seed',8.8,4.4,330,0.005,0,0.86,3,1200,{model:'seed_pod',caliber:'Лазер Talios',rpm:265,maxG:19})
      ],
      dive:[
        W('moss500',`${tag} — Mossberg 500 (12 кл.)`,'shotgun',9,1.6,300,0.085,3.4,0,0,650,{model:'shotgun',count:8,caliber:'12 калибр · картечь',rpm:95,realVel:410,realRange:650}),
        W('storm_r',`${tag} — БР-болт Meteor`,'rail',65,0.86,485,0.002,6.0,0,3,1360,{model:'osv96',caliber:'27 мм APFSDS',rpm:52,realVel:1470}),
        W('giat_d',`${tag} — GIAT 30 в пике`,'burst',13.5,4.6,320,0.008,4.0,0,0,1060,{model:'gsh23',caliber:'30×150 мм',rpm:2500,realVel:1025})
      ],
      glider:[
        W('nexter30',`${tag} — Nexter 30M 781`,'burst',18.5,2.7,305,0.007,4.8,0,3,1150,{model:'2a42',caliber:'30×113 мм',rpm:750,realVel:810}),
        W('aasm_gl',`${tag} — AASM-250 Hammer`,'bomb',92,0.55,165,0.003,0,0.26,16,1450,{model:'umpk',warheadKg:250,realVel:305,guidance:'Ракето-планир.'})
      ],
      night:[
        W('hk416_s',`${tag} — HK416 SAS + ПБС`,'rapid',6.8,7.4,375,0.006,2.1,0,0,1080,{model:'ar15',caliber:'5.56×45 мм',rpm:850,realVel:880}),
        W('hecate_n',`${tag} — L115A3 / Hécate ТПВ`,'rail',68,0.72,515,0.001,6.3,0,3,1520,{model:'osv96',caliber:'12.7×99 мм',rpm:43,realVel:1400})
      ],
      ground:[
        W('m3m_gr',`${tag} — FN M3M 12.7×99 мм`,'burst',15,3.5,300,0.009,4.1,0,0,1020,{model:'dshkm',caliber:'12.7×99 мм',rpm:1100,realVel:910}),
        W('oerlikon_gr',`${tag} — Oerlikon 35 мм шрапнель ×4`,'flak',14,2.0,335,0.036,4.8,0,4,1050,{model:'zu23',count:4,caliber:'35 мм',rpm:1100,realVel:1175}),
        W('l123_gr',`${tag} — 40 мм GMG`,'bomb',66,0.80,162,0.006,0,0,13,900,{model:'fab500',warheadKg:22,realVel:240})
      ]
    },
    mideast:{
      assault:[
        W('zu23_me',`${tag} — ЗУ-23-2 на станине (23 мм)`,'burst',16,3.0,285,0.012,6.4,0,2,940,{model:'zu23',caliber:'23×152 мм ОФЗ',rpm:2000,realVel:970}),
        W('dshkm_me',`${tag} — ДШКМ 12.7×108 мм`,'flak',12,1.85,290,0.052,5.5,0,3,800,{model:'dshkm',count:4,caliber:'12.7×108 мм МДЗ',rpm:600,realVel:850})
      ],
      interceptor:[
        W('kord_i',`${tag} — КПВТ спаренный (14.5 мм)`,'rapid',4.5,11.0,355,0.016,2.5,0,0,980,{model:'gsh23',caliber:'14.5×114 мм',rpm:1200,realVel:1005})
      ],
      bomber:[
        W('barrel_b',`${tag} — Бочка-фугас ОДАБ-350`,'bomb',88,0.56,120,0.006,0,0,19,920,{model:'fab500',warheadKg:350,realVel:215,guidance:'Свободн. сброс'}),
        W('impro_c',`${tag} — Сброс ВОГ-17 / М82 кассета`,'cluster',15,2.0,175,0.034,0,0.25,11,920,{model:'rbk500',count:2,warheadKg:140,guidance:'Осколочн. сброс'})
      ],
      sniper:[
        W('osv_me',`${tag} — ПТРС-41 / БР-винт 14.5`,'rail',70,0.65,515,0.002,7.8,0,3,1450,{model:'osv96',caliber:'14.5×114 мм БС-41',rpm:38,realVel:1350}),
        W('pk_me',`${tag} — ПКМ / НСВ «Утёс» 12.7`,'rapid',7.4,5.4,390,0.006,2.9,0,0,1150,{model:'dshkm',caliber:'12.7×108 мм',rpm:700,realVel:845})
      ],
      ew:[
        W('spoof_me',`${tag} — Глушилка GPS/РЭБ-блок`,'emp',15,2.7,285,0.020,0,0,8,920,{model:'emp_pod',caliber:'Самод. РЭБ-передатч.',rpm:160}),
        W('ied_me',`${tag} — Воздушный фугас-мина`,'mine',39,1.0,195,0.006,0,0.45,8,880,{model:'mine_rack',warheadKg:48})
      ],
      scout:[
        W('aks_me',`${tag} — АКС-74У / РПК`,'rapid',3.1,13.0,365,0.015,1.4,0,0,860,{model:'ak12',caliber:'5.45×39 мм',rpm:650,realVel:900}),
        W('tag_me',`${tag} — Споттер-метка налёта`,'seed',8.0,4.1,305,0.006,0,0.8,3,1000,{model:'seed_pod',caliber:'ИК-маяк налёта',rpm:240,maxG:15})
      ],
      dive:[
        W('tozm',`${tag} — ТОЗ-106 / Сайга-12 (12 кл.)`,'shotgun',9,1.6,300,0.085,3.4,0,0,650,{model:'shotgun',count:8,caliber:'12 калибр · картечь',rpm:95,realVel:410,realRange:650}),
        W('spg9_d',`${tag} — СПГ-9М «Копьё» 73 мм`,'rail',62,0.82,455,0.003,6.8,0,4,1250,{model:'spg9',caliber:'73 мм ПГ-9С кум.',rpm:48,realVel:1280}),
        W('zu_dive',`${tag} — ЗУ-23 в пике`,'burst',12.5,4.4,300,0.010,4.3,0,0,960,{model:'zu23',caliber:'23×152 мм',rpm:2000,realVel:970})
      ],
      glider:[
        W('spg9_g',`${tag} — СПГ-9М + 23 мм`,'burst',17,2.6,290,0.009,5.0,0,3,1000,{model:'spg9',caliber:'73 мм ОГ-9',rpm:480,realVel:700}),
        W('fab_me',`${tag} — Бомба 250 кг`,'bomb',86,0.58,132,0.005,0,0,16,950,{model:'fab500',warheadKg:250,realVel:230})
      ],
      night:[
        W('as_me',`${tag} — Бесшумн. 7.62 ПБС`,'rapid',6.2,7.2,360,0.007,2.4,0,0,980,{model:'vintorez',caliber:'7.62×39 мм УС',rpm:600,realVel:650}),
        W('spg_n',`${tag} — Ночная БР-труба 14.5`,'rail',64,0.68,490,0.002,7.2,0,3,1380,{model:'spg9',caliber:'14.5 мм БС',rpm:40,realVel:1320})
      ],
      ground:[
        W('dshk_gr',`${tag} — ДШКМ на тачанке 12.7`,'burst',14,3.3,285,0.011,4.4,0,0,940,{model:'dshkm',caliber:'12.7×108 мм',rpm:600,realVel:850}),
        W('zu_gr',`${tag} — ЗУ-23-2 шрапнель ×4`,'flak',12.5,1.8,295,0.052,5.4,0,4,820,{model:'zu23',count:4,caliber:'23×152 мм',rpm:2000,realVel:970}),
        W('ags_gr',`${tag} — АГС-17 «Пламя» (30 мм)`,'bomb',62,0.82,155,0.007,0,0,13,850,{model:'fab500',warheadKg:25,realVel:185})
      ]
    }
  };

  // Ракетное вооружение для каждой страны + класса птицы (разные ТТХ, скорость, макс. G и калибры!)
  const RK_BY_NAT={
    russia:[
      W('r73m',`${tag} — УРВВ Р-73М (ИК-ГСН)`,'missile',54,0.82,320,0.002,0,1.0,6,1150,{model:'r73m',ir:true,maxTurn:2.35,warheadKg:7.4,realVel:850,maxG:40,guidance:'ИК-ГСН (В-В)'}),
      W('r77',`${tag} — УРВВ Р-77-1 (АРЛ-ГСН)`,'arh',70,0.58,415,0.0015,0,0.78,7,1400,{model:'r77',ir:false,maxTurn:1.48,warheadKg:22.5,realVel:1360,maxG:30,guidance:'АРЛ-ГСН (В-В)'}),
      W('kornet',`${tag} — ПТУР 9М133 «Корнет»`,'atgm',114,0.44,210,0.002,0,0.94,11,1300,{model:'kornet',ir:false,maxTurn:0.85,warheadKg:10.0,realVel:300,maxG:16,guidance:'ЛЦУ ПТРК (В-З)'}),
      W('s8_pod',`${tag} — Блок Б-8В20 НАР С-8 ×6`,'rocket',19,1.4,280,0.02,0,0,4.5,950,{model:'s8_pod',count:6,ir:false,maxTurn:1.2,warheadKg:3.6,realVel:650,maxG:0,guidance:'НАР НУРС (В-З)'}),
      W('vihr',`${tag} — Кассета НУРС 9М127 ×3`,'swarm',22,0.95,255,0.024,0,0.52,5.5,1050,{model:'s8_pod',count:3,ir:true,maxTurn:0.95,warheadKg:8.0,realVel:610,maxG:14,guidance:'Лазер/ИК залп'})
    ],
    ukraine:[
      W('aim9xu',`${tag} — AIM-9X Sidewinder`,'missile',56,0.84,330,0.002,0,1.0,6,1200,{model:'aim9x',ir:true,maxTurn:2.45,warheadKg:9.4,realVel:860,maxG:45,guidance:'IIR ИК-ГСН (В-В)'}),
      W('amraam_u',`${tag} — AIM-120C AMRAAM`,'arh',72,0.58,420,0.0015,0,0.80,7,1450,{model:'aim120d',ir:false,maxTurn:1.50,warheadKg:20.0,realVel:1370,maxG:32,guidance:'АРЛ-ГСН (В-В)'}),
      W('stugna',`${tag} — «Стугна-П» / Javelin`,'atgm',112,0.45,215,0.002,0,0.94,10,1300,{model:'javelin',ir:false,maxTurn:0.88,warheadKg:8.4,realVel:290,maxG:18,guidance:'ЛЦУ/Тандем (В-З)'}),
      W('hydra_u',`${tag} — Hydra-70 / APKWS ×6`,'rocket',18.5,1.42,275,0.02,0,0,4.5,950,{model:'hydra_pod',count:6,ir:false,maxTurn:1.2,warheadKg:4.2,realVel:739,maxG:0,guidance:'НАР НУРС (В-З)'}),
      W('apkws_s',`${tag} — Блок APKWS II ×3`,'swarm',22,0.95,260,0.022,0,0.56,5.5,1050,{model:'hydra_pod',count:3,ir:true,maxTurn:0.95,warheadKg:4.2,realVel:700,maxG:15,guidance:'ЛЦУ залп'})
    ],
    usa:[
      W('aim9x',`${tag} — AIM-9X Block II Sidewinder`,'missile',58,0.85,340,0.002,0,1.0,6,1250,{model:'aim9x',ir:true,maxTurn:2.55,warheadKg:9.4,realVel:890,maxG:50,guidance:'IIR / УВТ (В-В)'}),
      W('aim120d',`${tag} — AIM-120D AMRAAM`,'arh',74,0.60,435,0.0012,0,0.82,7.5,1550,{model:'aim120d',ir:false,maxTurn:1.54,warheadKg:20.4,realVel:1420,maxG:35,guidance:'ДРЛО/АРЛ-ГСН (В-В)'}),
      W('hellfire',`${tag} — AGM-114L Longbow Hellfire`,'atgm',118,0.46,230,0.002,0,0.95,11,1400,{model:'hellfire',ir:false,maxTurn:0.9,warheadKg:9.0,realVel:450,maxG:20,guidance:'ММВ РЛС (В-З)'}),
      W('hydra70',`${tag} — LAU-61 Hydra-70 ×6`,'rocket',20,1.45,290,0.018,0,0,5,1000,{model:'hydra_pod',count:6,ir:false,maxTurn:1.2,warheadKg:4.2,realVel:739,maxG:0,guidance:'НАР LAU-61 (В-З)'}),
      W('agr20',`${tag} — Рой APKWS / Brimstone ×3`,'swarm',23,0.96,265,0.02,0,0.60,5.5,1100,{model:'hydra_pod',count:3,ir:true,maxTurn:0.95,warheadKg:6.3,realVel:740,maxG:16,guidance:'Микро-ГСН залп'})
    ],
    nato:[
      W('mica_ir',`${tag} — MBDA MICA IR`,'missile',56,0.84,335,0.002,0,1.0,6,1250,{model:'aim9x',ir:true,maxTurn:2.48,warheadKg:12.0,realVel:1360,maxG:45,guidance:'ИК + УВТ (В-В)'}),
      W('meteor',`${tag} — MBDA Meteor (ПВРД)`,'arh',75,0.56,440,0.0012,0,0.82,7.5,1600,{model:'aim120d',ir:false,maxTurn:1.52,warheadKg:22.0,realVel:1500,maxG:34,guidance:'ПВРД АРЛ-ГСН (В-В)'}),
      W('brimstone',`${tag} — MBDA Brimstone 2`,'atgm',115,0.46,225,0.002,0,0.95,10.5,1400,{model:'hellfire',ir:false,maxTurn:0.9,warheadKg:6.3,realVel:450,maxG:22,guidance:'ММВ + ЛЦУ (В-З)'}),
      W('sneba68',`${tag} — TDA SNEB 68 мм ×6`,'rocket',19,1.42,285,0.02,0,0,4.5,960,{model:'hydra_pod',count:6,ir:false,maxTurn:1.2,warheadKg:4.0,realVel:710,maxG:0,guidance:'НАР 68 мм (В-З)'}),
      W('milan_s',`${tag} — Милан / MMP рой ×3`,'swarm',22,0.95,255,0.022,0,0.56,5.5,1080,{model:'hydra_pod',count:3,ir:true,maxTurn:0.95,warheadKg:7.0,realVel:620,maxG:15,guidance:'ИК залп'})
    ],
    mideast:[
      W('iglas',`${tag} — ПЗРК 9К338 «Игла-С»`,'missile',48,0.84,295,0.003,0,0.96,5.5,1050,{model:'igla_pod',ir:true,maxTurn:2.1,warheadKg:2.5,realVel:600,maxG:30,guidance:'Двухцветн. ИК (В-В)'}),
      W('sa17',`${tag} — ЗУР 9М38 / Перехват`,'arh',64,0.56,380,0.002,0,0.74,6.5,1250,{model:'r77',ir:false,maxTurn:1.35,warheadKg:18.0,realVel:1100,maxG:24,guidance:'ПАРЛ-ГСН (В-В)'}),
      W('konkurs',`${tag} — ПТРК 9М113М «Конкурс»`,'atgm',106,0.42,195,0.003,0,0.90,10,1180,{model:'kornet',ir:false,maxTurn:0.8,warheadKg:2.7,realVel:208,maxG:12,guidance:'По проводам (В-З)'}),
      W('s5pod',`${tag} — УБ-16-57 НУРС С-5 ×6`,'rocket',17,1.45,255,0.024,0,0,4.5,850,{model:'s8_pod',count:6,ir:false,maxTurn:1.2,warheadKg:1.1,realVel:590,maxG:0,guidance:'НАР С-5 (В-З)'}),
      W('gradm',`${tag} — Мини-Град 122 мм ×3`,'swarm',21,0.90,235,0.026,0,0.45,5.5,950,{model:'s8_pod',count:3,ir:true,maxTurn:0.9,warheadKg:6.4,realVel:540,maxG:10,guidance:'Залп 122 мм'})
    ]
  };

  const guns=(GUNS_BY_NAT[nat]||GUNS_BY_NAT.russia)[cls]||GUNS_BY_NAT.russia.assault;
  const rkAll=RK_BY_NAT[nat]||RK_BY_NAT.russia;
  // Подбор профильного набора ракет (В-В / В-З / НАР) для каждого класса птицы:
  const roleRockets={
    assault:[rkAll[2],rkAll[4],rkAll[0]],       // ПТУР, рой, ИК В-В
    interceptor:[rkAll[0],rkAll[1],rkAll[3]],   // ИК В-В, АРЛ В-В, НАР
    bomber:[rkAll[2],rkAll[1],rkAll[3]],        // ПТУР, АРЛ, НАР
    sniper:[rkAll[0],rkAll[1]],                 // FLIR ИК В-В, АРЛ В-В
    ew:[rkAll[4],rkAll[0],rkAll[3]],            // рой, ИК, НАР
    scout:[rkAll[0],rkAll[4]],                  // мини-ИК, рой
    dive:[rkAll[0],rkAll[1],rkAll[2]],          // ИК, АРЛ, ПТУР
    glider:[rkAll[4],rkAll[2],rkAll[3]],        // залп, ПТУР, НАР
    night:[rkAll[0],rkAll[1],rkAll[2]],         // стелс-ИК, АРЛ ДБВ, ПТУР (для тёмного сапсана!)
    ground:[rkAll[2],rkAll[4]]                  // ПТУР, НУРС залп
  };
  const rockets=roleRockets[cls]||[rkAll[0],rkAll[2],rkAll[3]];
  // Степень развития группировки: сколько пушек/ракет реально стоит на борту (1/1 .. 3/3).
  const DEV={ru:[1,2],wagner:[2,2],africa:[1,1],ukr:[2,2],magyar:[1,2],sso:[1,1],usa:[2,3],usmc:[2,2],nato:[2,2],de:[1,2],uk:[1,2],isis:[1,1],tuareg:[1,2]};
  const [maxG,maxR]=DEV[factionId]||[2,2];
  const gLim=guns.slice(0,Math.max(1,Math.min(maxG,guns.length)));
  const rLim=rockets.slice(0,Math.max(1,Math.min(maxR,rockets.length)));
  const nComb=Math.max(gLim.length,rLim.length);
  const combos=[];
  for(let i=0;i<nComb;i++)combos.push({gun:gLim[i%gLim.length],rocket:rLim[i%rLim.length]});
  return {guns:gLim,rockets:rLim,combos,factionId};
}

const USE_DEFAULT={
  assault:'Тяжёлая авиапушка, ПТУР по броне и залпы НУРС.',
  interceptor:'Высокая скорость, манёвренный бой и УРВВ ближнего/дальнего боя.',
  bomber:'Самонаводящиеся рои, УМПК/JDAM и кассеты по колоннам.',
  sniper:'Сверхзвуковые бронебойные комплексы и крит со спины ×2.5.',
  ew:'ЭМИ-помехи, рой мини-ракет и усиленный блок ЛТЦ.',
  scout:'Разведка, быстрый уход от ракет и подсветка целей.',
  dive:'Высокоскоростной удар с пикирования и противотанковые комплексы.',
  glider:'Высокое аэродинамическое качество парения и точные сбросы.',
  night:'Стелс-сближение, крит со спины, УРВВ ИК/АРЛ и наземный ПТУР.',
  ground:'Максимальный спринт по земле, шрапнельные спарки и миномёт-гранаты.'
};

const DEFAULT_FLARES={assault:8,interceptor:10,bomber:10,sniper:8,ew:14,scout:8,dive:8,glider:8,night:10,ground:6};

export const ABILITY_AIMS={
  assault:{
    spec:{mode:'ram',label:'ПРИЦЕЛ ТАРАНА И ПРОРЫВА',range:380,radius:22,color:'#ff7a3a',needsPoint:false,hint:'Наведите вектор на цель · F/ЛКМ — рывок · ПКМ — отмена'},
    ult:{mode:'artillery',label:'АРТУДАР 152 ММ (НАЗЕМН./ВОЗДУХ)',range:1050,radius:52,color:'#ff3b30',needsPoint:true,hint:'Выведите кольцо на колонну · G/ЛКМ — залп · ПКМ — отмена'}
  },
  interceptor:{
    spec:{mode:'dive_dash',label:'КОРИДОР ГИПЕР-ПЕРЕХВАТА',range:580,radius:16,color:'#5aa8ff',needsPoint:false,hint:'Укажите курс перехвата · F/ЛКМ — форсаж · ПКМ — отмена'},
    ult:{mode:'air_salvo',label:'ЦЕЛЕУКАЗАНИЕ ЗАЛПА УРВВ',range:1150,radius:42,color:'#5aa8ff',needsPoint:false,hint:'Наведите рамку на авиацию · G/ЛКМ — пуск · ПКМ — отмена'}
  },
  bomber:{
    spec:{mode:'bomb_cluster',label:'ПРИЦЕЛ ТОЧЕЧНОГО СБРОСА',range:780,radius:28,color:'#ffd24d',needsPoint:true,hint:'Наведите круг на технику · F/ЛКМ — сброс · ПКМ — отмена'},
    ult:{mode:'carpet',label:'КОВРОВАЯ ДОРОЖКА СБРОСА',range:920,radius:58,color:'#ff5a3c',needsPoint:true,hint:'Укажите центр дорожки · G/ЛКМ — ковровый сброс · ПКМ — отмена'}
  },
  sniper:{
    spec:{mode:'flir_lock',label:'ТВП-ПЕРЕХВАТ И ПОДСВЕТКА',range:1200,radius:22,color:'#3aff9c',needsPoint:false,hint:'Наведите прицел на уязвимую точку · F/ЛКМ — захват · ПКМ — отмена'},
    ult:{mode:'rail_salvo',label:'СНАЙПЕРСКИЙ БР-ЗАЛП',range:1400,radius:14,color:'#3aff9c',needsPoint:false,hint:'Максимальная точность с земли · G/ЛКМ — залп · ПКМ — отмена'}
  },
  ew:{
    spec:{mode:'emp_sector',label:'РОЙ ПОДАВЛЕНИЯ / ЭМИ-СЕКТОР',range:720,radius:56,color:'#b366ff',needsPoint:false,hint:'Выберите сектор или ЗСУ/ПВО · F/ЛКМ — пуск · ПКМ — отмена'},
    ult:{mode:'emp_dome',label:'КУПОЛ ЭМИ + ВЕЕР ЛТЦ',range:480,radius:72,color:'#b366ff',needsPoint:false,hint:'Подавление ГСН вокруг позиции · G/ЛКМ — импульс · ПКМ — отмена'}
  },
  scout:{
    spec:{mode:'recon_mark',label:'ЛАЗЕРНАЯ ПОДСВЕТКА ЦЕЛИ',range:1100,radius:36,color:'#4ce0ff',needsPoint:true,hint:'Подсветите цель для союзников · F/ЛКМ — метка · ПКМ — отмена'},
    ult:{mode:'spot_strike',label:'АВИАУДАР ПО ЦЕЛЕУКАЗАНИЮ',range:1050,radius:46,color:'#4ce0ff',needsPoint:true,hint:'Укажите квадрат удара · G/ЛКМ — налёт · ПКМ — отмена'}
  },
  dive:{
    spec:{mode:'dive_strike',label:'ВЕКТОР ПИКИРОВАНИЯ',range:680,radius:20,color:'#4ce0ff',needsPoint:false,hint:'Наведите вектор броска · F/ЛКМ — пике · ПКМ — отмена'},
    ult:{mode:'harpoon_salvo',label:'ГАРПУН-ЗАЛП ПО ТЕХНИКЕ',range:950,radius:32,color:'#ffd24d',needsPoint:true,hint:'Наведите на катер/БМП · G/ЛКМ — залп · ПКМ — отмена'}
  },
  glider:{
    spec:{mode:'thermal_lift',label:'КУРС ТЕРМИЧЕСКОГО ПОДХВАТА',range:540,radius:34,color:'#5ae38a',needsPoint:false,hint:'Выберите вектор набора высоты · F/ЛКМ — поток · ПКМ — отмена'},
    ult:{mode:'heavy_barrage',label:'ЗОНА ПОЛЕВОГО АРТУДАРА',range:1020,radius:54,color:'#ff9e3d',needsPoint:true,hint:'Наведите сетку на укрепление · G/ЛКМ — удар · ПКМ — отмена'}
  },
  night:{
    spec:{mode:'stealth_stalk',label:'СТЕЛС-ВЕКТОР ЗАХОДА',range:760,radius:24,color:'#3aff9c',needsPoint:false,hint:'Укажите вектор скрытной атаки · F/ЛКМ — рывок · ПКМ — отмена'},
    ult:{mode:'night_salvo',label:'НОЧНОЙ ТЕРМО-ЗАЛП',range:920,radius:34,color:'#3aff9c',needsPoint:false,hint:'Наведите тепловой захват · G/ЛКМ — залп · ПКМ — отмена'}
  },
  ground:{
    spec:{mode:'ground_rush',label:'НАЗЕМНЫЙ ПРОРЫВ / МИНА',range:440,radius:20,color:'#ffd24d',needsPoint:true,hint:'Укажите направление прорыва · F/ЛКМ — рывок · ПКМ — отмена'},
    ult:{mode:'perimeter_flak',label:'ФЛАК-ШКВАЛ ПО ПЕРИМЕТРУ',range:620,radius:46,color:'#ff5a3c',needsPoint:true,hint:'Укажите точку зачистки · G/ЛКМ — шквал · ПКМ — отмена'}
  }
};

function S(id,name,latin,cls,role,faction,perk,use,p,colors,anat,tag){
  if(typeof use==='object'&&use&&use.len!==undefined){tag=anat;anat=colors;colors=p;p=use;use=USE_DEFAULT[cls]||perk;}
  const flares=p.flares??DEFAULT_FLARES[cls]??8;
  const aims=ABILITY_AIMS[cls]||ABILITY_AIMS.assault;
  const area=Math.max(0.01,p.span*p.len*0.34);
  const wl=p.mass/area;
  const rawA=p.accel??Math.min(28,Math.max(6.5,24-wl*0.95+(p.climb-14)*0.45+(cls==='interceptor'||cls==='scout'||cls==='dive'?3.2:0)));
  const accel=+(2.6+Math.min(1,Math.max(0,(rawA-7)/20))*6.2).toFixed(1);
  const diveMax=p.dive??Math.round(p.max*(cls==='interceptor'||cls==='dive'||cls==='night'?1.30:cls==='sniper'||cls==='scout'?1.18:1.14));
  const rollRate=p.roll??Math.round(p.turn*1.65+(cls==='interceptor'?35:0));
  const glideRatio=p.glide??+Math.min(24,Math.max(6,5.5+(p.span/Math.max(p.len,0.1))*3.4-(wl*0.18)+(cls==='glider'?5:0))).toFixed(1);
  const groundSpd=p.ground??6;
  const specObj={
    id,name,latin,cls,role,faction,desc:`«${name}» (${latin}) — ${role}.`,perk,use,flares,tag:tag||name,
    len:p.len,span:p.span,mass:p.mass,ceiling:p.ceiling,cruise:p.cruise,max:p.max,stall:p.stall,turn:p.turn,armor:p.armor,
    ground:groundSpd,climb:p.climb||14,accel,dive:diveMax,roll:rollRate,glide:glideRatio,
    colors,anat,loadout:classWeapons(cls,tag||name,faction),weapons:classWeapons(cls,tag||name,faction).guns,combos:classWeapons(cls,tag||name,faction).combos,
    // Калибровка шкал 0..100 от реального потолка игры: Сапсан тёмный (375 км/ч) = 100 скорости!
    stats:{
      spd:Math.round(Math.min(100,Math.max(12,100*(p.max-150)/225))),
      acc:Math.round(Math.min(100,Math.max(15,15+((accel-2.6)/6.2)*85))),
      mnv:Math.round(Math.min(100,Math.max(14,100*p.turn/110))),
      arm:Math.round(Math.min(100,p.armor)),
      stam:Math.round(Math.min(100,Math.max(18,100*p.climb/24)))
    },
    anim:{flapAmp:anat.flapAmp??.5,flapFreq:anat.flapFreq??1.4,neckPitch:anat.neckPitch??0,tailPitch:anat.tailPitch??0},
    specName:p.specName,ultName:p.ultName,specAim:aims.spec,ultAim:aims.ult
  };
  return specObj;
}

export function applyFactionLoadout(spec,factionId){
  if(!spec)return;
  const lo=classWeapons(spec.cls,spec.tag||spec.name,factionId);
  spec.loadout=lo;
  spec.weapons=lo.guns;
  spec.combos=lo.combos;
}

export const CLASSES={
  assault:'Штурмовик',interceptor:'Перехватчик',bomber:'Бомбардировщик',sniper:'Снайпер',
  ew:'РЭБ',scout:'Разведка',dive:'Пике-охотник',glider:'Тяжёлый глайдер',night:'Ночной стелс',ground:'Наземный удар'
};

export const BIRDS=[
 S('berkut','Беркут','Aquila chrysaetos','assault','Тяжёлый штурмовик','wagner','Высокая броня, ПТУР и мощный разгон с низкого старта.','Штурмовка техники и живучесть под зенитным огнём.',{len:.95,span:2.3,mass:6.7,ceiling:3200,cruise:195,max:310,stall:78,turn:42,armor:86,climb:16,accel:16.2,ground:7.8,flares:8,specName:'силовой таран',ultName:'Артзалп 152 мм'},{body:0x5a3d24,wing:0x6e4e2e,head:0x8a6a3e,tail:0x4a3018,belly:0xc9a97a},{beak:'hook',tail:'fan',tailN:8,inner:5,outer:7,neck:.28,leg:.42,eye:.05,crest:0},'Беркут'),
 S('sapsan','Сапсан','Falco peregrinus','interceptor','Перехватчик 365 км/ч','ru','Макс. скорость пикирования 365+ км/ч, мгновенный набор высоты и УРВВ.','Быстрый перехват авиации и уход от ракет на форсаже.',{len:.42,span:1.05,mass:1.1,ceiling:2800,cruise:235,max:365,stall:62,turn:78,armor:42,climb:22,accel:23.8,ground:7.2,flares:10,specName:'гипер-пике',ultName:'Штурмовой налёт'},{body:0x4a5a6e,wing:0x5d718c,head:0x22303e,tail:0x3a4a5e,belly:0xdfe6ee},{beak:'hook',tail:'step',tailN:7,inner:4,outer:6,neck:.16,leg:.26,eye:.055,crest:0,mask:1},'Сапсан'),
 S('golub','Голубь','Columba livia','bomber','Роевой бомбардировщик','ukr','Очень быстрый разгон на малых скоростях, манёвр 84°/с и 10 ЛТЦ.','Точные сбросы в плотной застройке.',{len:.33,span:.68,mass:.45,ceiling:1500,cruise:160,max:245,stall:54,turn:84,armor:38,climb:18,accel:22.4,ground:8.6,flares:10,specName:'роевые заряды',ultName:'Ковровый сброс'},{body:0x7d8aa0,wing:0x93a5bc,head:0x5f7089,tail:0x66798f,belly:0xb9c6d6},{beak:'pincer',tail:'fan',tailN:7,inner:4,outer:5,neck:.15,leg:.18,eye:.05,crest:0,cereWattle:1,iridNeck:1,plump:1},'Голубь'),
 S('filin','Филин','Bubo bubo','sniper','Рельсовый снайпер','wagner','Тяжёлый БР-комплекс 1420 м/с и двойной крит со спины ×2.5.','Дальнобойный отстрел и ночной стелс.',{len:.68,span:1.75,mass:3.4,ceiling:1800,cruise:155,max:235,stall:66,turn:50,armor:56,climb:13,accel:14.2,ground:5.8,flares:8,specName:'FLIR-захват',ultName:'Прицельный залп'},{body:0x7a5c38,wing:0x8f7046,head:0x9a7a4e,tail:0x6b4e2c,belly:0xd8c39a},{beak:'hook',tail:'fan',tailN:7,inner:5,outer:6,neck:.14,leg:.38,eye:.11,earTufts:1,disc:1,owl:1,featherLegs:1},'Филин'),
 S('voron','Ворон','Corvus corax','ew','РЭБ и залп ракет','ru','14 блоков ЛТЦ + ЭМИ-импульс, быстрый выход на крейсерскую.','Прорыв ПВО и поддержка роем мини-ракет.',{len:.62,span:1.25,mass:1.5,ceiling:3000,cruise:180,max:270,stall:60,turn:68,armor:48,climb:17,accel:19.6,ground:10.4,flares:14,specName:'рой мини-ракет',ultName:'РЭБ-заслон'},{body:0x16181e,wing:0x232733,head:0x101218,tail:0x1c2029,belly:0x2c3242},{beak:'crow',tail:'wedge',tailN:8,inner:5,outer:6,neck:.2,leg:.3,eye:.06,crest:0,irid:1,hackles:1},'Ворон'),
 S('grif','Гриф','Gyps fulvus','bomber','Высотный ракетоносец','africa','Потолок 3800 м, высокое качество парения, но плавный разгон тяжёлого планера.','Высотная бомбардировка колонн с термиков.',{len:1.1,span:2.65,mass:9.5,ceiling:3800,cruise:175,max:260,stall:74,turn:36,armor:78,climb:19,accel:9.6,ground:6.2,flares:10,specName:'сброс «Шмель»',ultName:'Тяжёлый ковёр'},{body:0x8a6a45,wing:0x9a7a52,head:0xd8c8a8,tail:0x6e5636,belly:0xe3d3ac},{beak:'hook',tail:'fan',tailN:9,inner:6,outer:8,neck:.34,leg:.34,eye:.055,ruff:1},'Гриф'),
 S('kolibri','Колибри','Archilochus colubris','scout','Микро-разведчик 110°/с','ukr','Рекордный вираж 110°/с и мгновенный старт с места, хотя максималка 210 км/ч.','Разведка, подсветка и точечное уклонение.',{len:.11,span:.24,mass:.012,ceiling:900,cruise:135,max:210,stall:36,turn:110,armor:18,climb:24,accel:27.0,ground:4.6,flares:8,specName:'ослепляющий импульс',ultName:'Сверхманёвр'},{body:0x2e8f6e,wing:0x7a5aa8,head:0xd84a7a,tail:0x245e4a,belly:0xe8f2e4},{beak:'spear',tail:'fan',tailN:6,inner:3,outer:4,innerLen:.4,neck:.09,leg:.08,eye:.07,beakScale:2.1,gorget:1,flapFreq:6,flapAmp:.9},'Колибри'),
 S('yastreb','Ястреб','Accipiter gentilis','interceptor','Ближний догфайтер','ru','Короткое широкое крыло: взрывной разгон 25 м/с² и перекрут 94°/с.','Воздушные дуэли и сброс врага с хвоста.',{len:.55,span:1.15,mass:1.4,ceiling:2200,cruise:190,max:295,stall:56,turn:94,armor:45,climb:19,accel:25.2,ground:11.8,flares:10,specName:'разворот 360°',ultName:'Вихрь Р-73'},{body:0x5c6e82,wing:0x71859c,head:0x46586c,tail:0x536a80,belly:0xe2e8ee},{beak:'hook',tail:'long',tailN:9,inner:5,outer:4,innerLen:1.15,neck:.2,leg:.34,eye:.07,brow:1},'Ястреб'),
 S('soroka','Сорока','Pica pica','ew','Постановщик помех','magyar','Шустрый бег по крышам 12.2 м/с, 14 ЛТЦ и вспышки ЭМИ.','Защита звена от ракетного огня.',{len:.5,span:.62,mass:.28,ceiling:1400,cruise:155,max:235,stall:50,turn:88,armor:30,climb:19,accel:23.0,ground:12.2,flares:14,specName:'помеха ГСН',ultName:'Веер ЛТЦ'},{body:0x1c2430,wing:0x2a4a6e,tail:0x1e6e5a,head:0x141a24,belly:0xe8ecf0},{beak:'pincer',tail:'long',longTail:1,tailN:6,inner:4,outer:5,neck:.16,leg:.24,eye:.055,irid:1,scapularWhite:1},'Сорока'),
 S('zhuravl','Журавль','Grus grus','glider','Дальний глайдер','africa','Высокое качество планирования и широкий размашистый шаг 10.6 м/с.','Дежурство над дамбами и удержание зон.',{len:1.5,span:2.4,mass:6.2,ceiling:3200,cruise:160,max:225,stall:70,turn:32,armor:62,climb:21,accel:11.5,ground:10.6,flares:8,specName:'термик-подхват',ultName:'Авиаудар'},{body:0x8d9aa8,wing:0xa8b6c4,head:0xc43a3a,tail:0x6e7c8c,belly:0xdfe6ec},{beak:'spear',tail:'fan',tailN:7,inner:6,outer:8,neck:.75,leg:1.05,eye:.05,bustle:1},'Журавль'),
 S('pelikan','Пеликан','Pelecanus onocrotalus','bomber','Тяжёлый сброс','usmc','Массивный корпус, тяжёлый разгон 8.2 м/с², но несёт 500-кг JDAM и УМПК.','Уничтожение укреплений и бронеколонн.',{len:1.7,span:3.1,mass:11,ceiling:2000,cruise:150,max:215,stall:78,turn:28,armor:72,climb:12,accel:8.2,ground:3.6,flares:10,specName:'залп из зоба',ultName:'Массированный сброс'},{body:0xf0ead8,wing:0xd8d2c0,head:0xf6efdc,tail:0xc9c2ac,belly:0xffffff},{beak:'pouch',tail:'fan',tailN:7,inner:6,outer:8,neck:.48,leg:.38,eye:.05,pouch:1,napeTuft:1,plump:1},'Пеликан'),
 S('kakadu','Какаду','Cacatua galerita','ew','Оглушающий РЭБ','ukr','14 ЛТЦ и акустический удар, уверенный вираж в застройке.','Срыв атак ботов и роевой залп.',{len:.5,span:.95,mass:.9,ceiling:1700,cruise:160,max:245,stall:56,turn:78,armor:40,climb:17,accel:20.2,ground:7.4,flares:14,specName:'ударная волна',ultName:'РЭБ-контузия'},{body:0xf4f0e6,wing:0xe8e2d2,head:0xfaf6ea,tail:0xe0d8c2,belly:0xffffff},{beak:'parrot',tail:'fan',tailN:7,inner:4,outer:6,neck:.18,leg:.24,eye:.065,crest:1},'Какаду'),
 S('kobchik','Кобчик','Falco subbuteo','interceptor','Лёгкий истребитель','wagner','Молниеносный разгон 25.8 м/с², вираж 98°/с и 325 км/ч.','Охота на вертолёты и истребители противника.',{len:.32,span:.78,mass:.32,ceiling:2400,cruise:195,max:325,stall:54,turn:98,armor:34,climb:21,accel:25.8,ground:7.8,flares:10,specName:'форсаж-рывок',ultName:'Парный Р-77'},{body:0x3e4f66,wing:0x52667f,head:0x2c3a4e,tail:0x46597a,belly:0xe6d8c8},{beak:'hook',tail:'step',tailN:7,inner:4,outer:5,neck:.15,leg:.22,eye:.06,crest:0,mask:1},'Кобчик'),
 S('pustelga','Пустельга','Falco tinnunculus','scout','Корректировщик','nato','Мгновенный набор скорости с зависания и быстрые пробежки по крыше 9.4 м/с.','Коррекция огня и посадки на узкие крыши.',{len:.34,span:.75,mass:.3,ceiling:1900,cruise:145,max:230,stall:46,turn:86,armor:34,climb:19,accel:24.0,ground:9.4,flares:8,specName:'зависание-метка',ultName:'Точечный налёт'},{body:0xa8643c,wing:0xb97848,head:0x5c7086,tail:0x9a5a34,belly:0xeeddc2},{beak:'hook',tail:'fan',tailN:8,inner:4,outer:5,neck:.16,leg:.24,eye:.06,mask:1},'Пустельга'),
 S('zimorodok','Зимородок','Alcedo atthis','dive','Пике-перехватчик воды','ukr','Вираж 105°/с и резкий старт 25 м/с² прямо над водой.','Атаки над рекой и плотиной, резкие отвороты от ракет.',{len:.17,span:.28,mass:.045,ceiling:700,cruise:140,max:240,stall:40,turn:105,armor:22,climb:22,accel:25.0,ground:4.2,flares:8,specName:'бросок у воды',ultName:'Прицельное пике'},{body:0x1e7aa8,wing:0x27a8c8,head:0x2a9ad8,tail:0x166e96,belly:0xd86a2e},{beak:'spear',tail:'step',tailN:6,inner:3,outer:4,neck:.1,leg:.1,eye:.07,beakScale:1.45},'Зимородок'),
 S('albatros','Альбатрос','Diomedea exulans','glider','Океанский носитель','usa','Планер L/D 23:1: почти не теряет высоту, хотя на разгон по земле уходит время (3.2 м/с бег).','Морской патруль и сбросы по танкерам.',{len:1.35,span:3.6,mass:10,ceiling:1800,cruise:180,max:255,stall:76,turn:24,armor:66,climb:14,accel:8.5,ground:3.2,flares:8,specName:'морской глайд',ultName:'Штормовой залп'},{body:0xf2efe4,wing:0xe2ded0,head:0xfaf8f0,tail:0xd0ccbc,belly:0xffffff},{beak:'hook',tail:'wedge',tailN:8,inner:8,outer:9,neck:.38,leg:.3,eye:.045,innerLen:1.6,beakScale:1.3},'Альбатрос'),
 S('kondor','Кондор','Vultur gryphus','assault','Сверхтяжёлый штурмовик','wagner','Макс. броня 98, медленный тяжёлый старт 7.8 м/с², но пробивает узлы боссов.','Пролом узлов боссов и танковых групп.',{len:1.35,span:3.2,mass:13,ceiling:4500,cruise:160,max:235,stall:80,turn:25,armor:98,climb:14,accel:7.8,ground:5.2,flares:10,specName:'броне-таран',ultName:'Тяжёлый артудар'},{body:0x2a2622,wing:0x3a342e,head:0xd8b8a0,tail:0x241f1c,belly:0x4a4238},{beak:'hook',tail:'fan',tailN:8,inner:6,outer:8,neck:.34,leg:.42,eye:.05,ruff:1,comb:1},'Кондор'),
 S('krechet','Кречет','Falco rusticolus','assault','Арктический штурмовик','ru','Мощная тяговооружённость: уверенный разгон до 330 км/ч с полным ПТУР-подвесом.','Арктика и скоростная штурмовка.',{len:.58,span:1.35,mass:1.9,ceiling:2800,cruise:200,max:330,stall:64,turn:60,armor:62,climb:18,accel:20.4,ground:8.2,flares:10,specName:'арктический рывок',ultName:'Удар звена'},{body:0xeef2f4,wing:0xdfe8ec,head:0xfafcfc,tail:0xcdd8dc,belly:0xffffff},{beak:'hook',tail:'step',tailN:7,inner:5,outer:6,neck:.2,leg:.3,eye:.06,featherLegs:1},'Кречет'),
 S('fregat','Фрегат','Fregata magnificens','interceptor','Океанский перехватчик','usmc','Вилочный хвост, 315 км/ч и высотное пикирование над эскадрами.','Перехват в море и контроль высоты.',{len:1.05,span:2.3,mass:1.6,ceiling:2800,cruise:195,max:315,stall:60,turn:68,armor:44,climb:19,accel:21.2,ground:4.4,flares:10,specName:'рывок перехвата',ultName:'Небесный залп'},{body:0x181a20,wing:0x242832,head:0x101216,tail:0x1c2028,belly:0x2c3138},{beak:'pincer',tail:'fork',tailN:2,inner:6,outer:7,neck:.22,leg:.16,eye:.06,forkLen:1.4,gularRed:1},'Фрегат'),
 S('darkfalcon','Сапсан тёмный','Falco peregrinus niger','night','Ночной сверхзвук 375 км/ч','isis','Абсолютный рекорд скорости игры (375 км/ч, в пике до 485 км/ч) и реальные УРВВ.','Быстрые ночные перехваты и уход от погони.',{len:.44,span:1.08,mass:1.15,ceiling:2900,cruise:240,max:375,stall:62,turn:76,armor:46,climb:22,accel:24.8,ground:7.6,flares:10,specName:'ночное пике',ultName:'Тёмный штурм'},{body:0x23262e,wing:0x2e333e,head:0x14161c,tail:0x262a32,belly:0x3c424e},{beak:'hook',tail:'step',tailN:7,inner:4,outer:6,neck:.16,leg:.26,eye:.08,night:1},'Тёмный сапсан'),
 S('borodach','Бородач','Gypaetus barbatus','bomber','Горный бомбардировщик','tuareg','Высотный потолок 3400 м и разгон в пикировании с перевалов.','Удары с большой высоты в каньонах.',{len:1.15,span:2.7,mass:6.5,ceiling:3400,cruise:170,max:255,stall:72,turn:38,armor:64,climb:17,accel:11.8,ground:6.4,flares:10,specName:'горный сброс',ultName:'Ковровый залп'},{body:0x8a7a5e,wing:0x6e5f48,head:0xf0e8d8,tail:0x5c4e3a,belly:0xe8dcc2},{beak:'hook',tail:'wedge',tailN:8,inner:6,outer:8,neck:.28,leg:.36,eye:.07,beard:1,mask:1},'Бородач'),
 S('sihuha','Сипуха','Tyto alba','night','Бесшумный ночной стелс','sso','Вираж 80°/с + 22.8 м/с² быстрый разгон, но скромная максималка 215 км/ч.','Ночные засады в городе и джунглях.',{len:.38,span:.95,mass:.55,ceiling:1500,cruise:145,max:215,stall:50,turn:80,armor:36,climb:17,accel:22.8,ground:6.8,flares:10,specName:'тихий налёт',ultName:'Ночной залп'},{body:0xd8c4a0,wing:0xc8ae84,head:0xf4ead2,tail:0xb89a70,belly:0xfaf4e2},{beak:'pincer',tail:'fan',tailN:7,inner:5,outer:6,neck:.13,leg:.34,eye:.085,disc:2,owl:1,featherLegs:1},'Сипуха'),
 S('skopa','Скопа','Pandion haliaetus','dive','Охотник побережья','uk','Резкий удар в пикировании 330+ км/ч и противокорабельные ракеты.','Атаки катеров, БМП у воды и вертолётов.',{len:.58,span:1.7,mass:1.8,ceiling:2100,cruise:175,max:280,stall:60,turn:62,armor:50,climb:17,accel:18.6,ground:6.0,flares:8,specName:'бросок скопы',ultName:'Удар гарпуном'},{body:0x4a3a28,wing:0x5c4832,head:0xf4f0e6,tail:0x6e5640,belly:0xffffff},{beak:'hook',tail:'fan',tailN:8,inner:5,outer:7,neck:.22,leg:.3,eye:.07,mask:1,crest:2},'Скопа'),
 S('orlan','Белоголовый орлан','Haliaeetus leucocephalus','assault','Флагман США USAF','usa','Броня 84, 300 км/ч и полная подвеска GAU-8 + AIM-9X/Hellfire.','Универсальный боец для любой миссии.',{len:.95,span:2.3,mass:6,ceiling:3100,cruise:190,max:300,stall:76,turn:44,armor:84,climb:16,accel:16.8,ground:8.0,flares:8,specName:'береговой удар',ultName:'Артзалп 152 мм'},{body:0x5c4026,wing:0x6e4e30,head:0xfaf6ea,tail:0xf2ecdc,belly:0x7a5a38},{beak:'hook',tail:'fan',tailN:8,inner:5,outer:7,neck:.28,leg:.42,eye:.06,yellowBeak:1},'Орлан'),
 S('korshun','Чёрный коршун','Milvus migrans','interceptor','Манёвренный перехватчик','africa','Климб 22 м/с, высокий разгон 21.5 м/с² и точные ИК-ракеты.','Набор высоты и дуэли против истребителей.',{len:.55,span:1.5,mass:1.0,ceiling:2900,cruise:170,max:280,stall:56,turn:72,armor:46,climb:22,accel:21.5,ground:7.6,flares:10,specName:'вихрь-манёвр',ultName:'Тройной перехват'},{body:0x4e3820,wing:0x62462a,head:0x6e5032,tail:0x543c24,belly:0x9a7a52},{beak:'hook',tail:'fork',tailN:7,inner:5,outer:6,neck:.2,leg:.28,eye:.06,forkLen:.8},'Коршун'),
 S('kanyuk','Мохноногий канюк','Buteo lagopus','glider','Всепогодный глайдер','ru','Термическое парение, броня 56 и уверенная пушка 2А42.','Штурм арктических баз и зависание над целью.',{len:.55,span:1.4,mass:1.3,ceiling:2600,cruise:155,max:240,stall:62,turn:54,armor:56,climb:18,accel:15.2,ground:6.6,flares:8,specName:'зимнее парение',ultName:'Шквальный залп'},{body:0x7a6248,wing:0x8f7454,head:0xd8c8a8,tail:0x9a8668,belly:0xf0e6ce},{beak:'hook',tail:'fan',tailN:8,inner:5,outer:6,neck:.2,leg:.42,eye:.06,featherLegs:1},'Канюк'),
 S('lun','Болотный лунь','Circus aeruginosus','scout','Маловысотный разведчик','wagner','Сверхманевренный низковысотный перехват и быстрый разгон по реке.','Обход ПВО по руслам рек и разведка.',{len:.52,span:1.35,mass:.85,ceiling:1200,cruise:145,max:225,stall:50,turn:72,armor:42,climb:16,accel:20.5,ground:8.8,flares:8,specName:'бреющий обход',ultName:'Ракетный подсвеч'},{body:0x6e4e30,wing:0x82603c,head:0xc8a86e,tail:0x7a5a38,belly:0xd8b888},{beak:'hook',tail:'long',tailN:8,inner:5,outer:6,neck:.2,leg:.4,eye:.07,disc:1,lowFly:1},'Лунь'),
 S('sekretar','Птица-секретарь','Sagittarius serpentarius','ground','Наземный страйкер 26 м/с','africa','Король земли (бег 26 м/с = 94 км/ч!) и стремительные короткие рывки.','Наземный прорыв с турельным огнём и шрапнелью.',{len:1.3,span:1.5,mass:4.2,ceiling:800,cruise:130,max:200,stall:74,turn:46,armor:58,climb:9,accel:19.0,ground:26.0,flares:6,specName:'рывок на лапах',ultName:'Удар по периметру'},{body:0x8d99a8,wing:0xa8b6c4,head:0xe8ecf0,tail:0x4a5a6e,belly:0xdfe6ec},{beak:'hook',tail:'long',longTail:1,tailN:6,inner:5,outer:6,neck:.42,leg:1.25,eye:.06,crest:3,quills:1,redFace:1},'Секретарь'),
 S('drofa','Дрофа','Otis tarda','glider','Тяжёлый штурм-глайдер','ru','Уверенный бег по степи (13.4 м/с), броня 84 и плавный разгон тяжёлой машины.','Прорыв укреплённых точек и живучесть.',{len:1.15,span:2.6,mass:14,ceiling:1500,cruise:150,max:215,stall:92,turn:22,armor:84,climb:9,accel:7.6,ground:13.4,flares:8,specName:'тяжёлый прорыв',ultName:'Полевой артудар'},{body:0xa87e52,wing:0x8f6a44,head:0xc8a878,tail:0x7a5c3c,belly:0xe8dcc2},{beak:'short',tail:'fan',tailN:8,inner:6,outer:8,neck:.45,leg:.55,eye:.05,beard:1,plump:1},'Дрофа'),
 S('lebed','Лебедь-шипун','Cygnus olor','bomber','Тяжёлый броненос','ukr','Броня 80, плавный тяжёлый старт (7.4 м/с²), 250–500 кг сбросы и степенный ход 4.8 м/с.','Тяжёлая бомбардировка и выносливость.',{len:1.6,span:2.4,mass:11.5,ceiling:1800,cruise:145,max:210,stall:80,turn:28,armor:80,climb:11,accel:7.4,ground:4.8,flares:10,specName:'тяжёлый сброс',ultName:'Белый ковёр'},{body:0xf6f4ee,wing:0xe8e4da,head:0xfaf8f2,tail:0xdcd8cc,belly:0xffffff},{beak:'swan',tail:'wedge',tailN:7,inner:6,outer:7,neck:.85,leg:.42,eye:.055,swanNeck:1,plump:1},'Лебедь'),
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
export const VEHICLE_LABELS={
  technical:'ТАЧАНКА ЗУ',
  tank:'ТАНК Т-72',
  bmp:'БМП-2',
  aa:'ЗСУ «ШИЛКА»',
  grad:'РСЗО «ГРАД»',
  heli:'ВЕРТОЛЁТ',
  jet:'ИСТРЕБИТЕЛЬ',
  boat:'КАТЕР',
  corvette:'КОРВЕТ'
};
