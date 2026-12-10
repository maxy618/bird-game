// 20 карт + 80 исторических и боевых операций (4 главы по 18–20 миссий + 2 финальных босса).
export const MOODS={
  golden:{skyTop:0x2b3e62,skyMid:0xc98a56,skyBot:0xf4c382,sunColor:0xffb066,sunDir:[0.7,0.22,0.5],sunI:1.1,sunI2:2.6,fogColor:0xd6a678,fogDensity:0.00055,hemi:0.85,ground:0x9e7446,water:0x3f6b7e,wind:[7.2,-3.6]},
  dawn:{skyTop:0x26355a,skyMid:0x869ab8,skyBot:0xdfc0ac,sunColor:0xffcba4,sunDir:[0.6,0.28,0.6],sunI:1.0,sunI2:2.2,fogColor:0xc2b2b0,fogDensity:0.00062,hemi:0.82,ground:0x5f6b48,water:0x3e5d70,wind:[-5.4,4.8]},
  night:{skyTop:0x050914,skyMid:0x0f1a2d,skyBot:0x1b2b44,sunColor:0x8aa8dd,sunDir:[-0.5,0.45,-0.5],sunI:0.9,sunI2:1.6,fogColor:0x121d2e,fogDensity:0.0008,hemi:0.65,ground:0x27313d,water:0x182534,wind:[3.5,-6.2]},
  sunset:{skyTop:0x201536,skyMid:0x9e4347,skyBot:0xe38452,sunColor:0xff7e4a,sunDir:[-0.65,0.2,0.6],sunI:1.05,sunI2:2.3,fogColor:0xb8685a,fogDensity:0.00058,hemi:0.8,ground:0x5a4c42,water:0x3e4b64,wind:[8.5,2.4]},
  day:{skyTop:0x2a66a8,skyMid:0x8ec2e6,skyBot:0xdfeef7,sunColor:0xfff1d6,sunDir:[0.5,0.65,0.4],sunI:1.1,sunI2:2.8,fogColor:0xb2d2e4,fogDensity:0.00038,hemi:0.95,ground:0x768558,water:0x38789e,wind:[-6.0,-5.0]},
  storm:{skyTop:0x121a26,skyMid:0x2d3a4b,skyBot:0x4b5a6c,sunColor:0xbac8d8,sunDir:[0.3,0.4,0.8],sunI:0.8,sunI2:1.7,fogColor:0x3a4654,fogDensity:0.0011,hemi:0.75,ground:0x363f48,water:0x283642,wind:[13.5,-6.0]},
  arctic:{skyTop:0x5a7fae,skyMid:0xcfe0ee,skyBot:0xf2f6fa,sunColor:0xeaf2ff,sunDir:[-0.5,0.3,0.4],sunI:1.0,sunI2:2.2,fogColor:0xdce8f2,fogDensity:0.00048,hemi:0.9,ground:0xc9d4dc,water:0x5a8ab0,wind:[-10.5,4.2]},
  jungle:{skyTop:0x2e6e5e,skyMid:0x7ab87a,skyBot:0xd8e8a8,sunColor:0xffe89a,sunDir:[0.4,0.6,0.3],sunI:1.1,sunI2:2.4,fogColor:0x9ac49a,fogDensity:0.00092,hemi:0.85,ground:0x3e5e32,water:0x2e6e5e,wind:[4.2,6.5]}
};

const M=o=>o;
export const MAPS=[
 M({id:'oilbase',name:'Нефтебаза в пустыне',biome:'desert',mood:'golden',timeName:'Золотой час',spawn:{x:-260,z:180,yaw:0.6},buildings:16,trees:75,props:1.4,desc:'Дюны, овраги, вышки, дорога и факелы.'}),
 M({id:'dam',name:'Дамба и река',biome:'dam',mood:'dawn',timeName:'Рассвет · туман',spawn:{x:-210,z:-170,yaw:-0.4},buildings:32,trees:150,props:1.1,desc:'Судоходная река, катера, ж/д мост, плотина, укрепы.'}),
 M({id:'citynight',name:'Мегаполис ночью',biome:'city',mood:'night',timeName:'Ночь РЭБ',spawn:{x:0,z:340,yaw:3.14},buildings:220,trees:90,props:1.3,desc:'Плотнейшие кварталы, эстакады, неон и парки.'}),
 M({id:'citysunset',name:'Мегаполис на закате',biome:'city',mood:'sunset',timeName:'Красный закат',spawn:{x:-300,z:260,yaw:0.8},buildings:200,trees:95,props:1.2,desc:'Проспекты, мосты, высотки на закате.'}),
 M({id:'canyon',name:'Каньон и река',biome:'canyon',mood:'dawn',timeName:'Утреннее ущелье',spawn:{x:-240,z:-180,yaw:0.4},buildings:14,trees:85,props:1.2,desc:'Глубокий каньон, горная река, ж/д ветка и ДОТы.'}),
 M({id:'airbase',name:'Авиабаза «Хмеймим»',biome:'airbase',mood:'day',timeName:'Ясный день',spawn:{x:-420,z:220,yaw:1.2},buildings:32,trees:120,props:1.3,desc:'ВПП, ангары, КДП, РЛС, блокпосты и посёлок.'}),
 M({id:'arctic',name:'Арктический аэродром',biome:'arctic',mood:'arctic',timeName:'Полярный день',spawn:{x:-300,z:200,yaw:0.7},buildings:26,trees:0,props:1.1,desc:'Ледяные гряды, ВПП, бункеры, РЛС.'}),
 M({id:'jungle',name:'Джунгли и речной фарватер',biome:'jungle',mood:'jungle',timeName:'Влажный полдень',spawn:{x:-260,z:-240,yaw:0.5},buildings:20,trees:460,props:1.2,desc:'Река с катерами, высокие деревья, мосты и деревни.'}),
 M({id:'coast',name:'Побережье с танкерами',biome:'coast',mood:'golden',timeName:'Закат над морем',spawn:{x:260,z:-260,yaw:2.6},buildings:38,trees:95,props:1.4,desc:'Морской порт, корабли ПВО, танкеры, краны, маяк.'}),
 M({id:'steppe',name:'Восточный рубеж · Степь',biome:'steppe',mood:'dawn',timeName:'Рассвет · ветер',spawn:{x:-320,z:220,yaw:0.85},buildings:44,trees:175,props:1.1,desc:'Холмы, глубокие овраги, река с мостом, хутора и блиндажи.'}),
 M({id:'stormcity',name:'Метрополия в шторм',biome:'city',mood:'storm',timeName:'Штормовой фронт',spawn:{x:280,z:300,yaw:3.0},buildings:210,trees:80,props:1.2,desc:'Сильный штормовой ветер, эстакады, шквалы.'}),
 M({id:'quarry',name:'Промзона и карьер',biome:'quarry',mood:'sunset',timeName:'Вечер',spawn:{x:-260,z:-240,yaw:0.4},buildings:28,trees:65,props:1.5,desc:'Уступы карьера, экскаватор, блиндажи и склады.'}),
 M({id:'debalcevo',name:'Дебальцево · Узел высот',biome:'steppe',mood:'dawn',timeName:'Морозное утро',spawn:{x:-310,z:-210,yaw:0.75},buildings:48,trees:160,props:1.3,desc:'Гряды высот, ж/д насыпи, укрепы у Логвиново и переправа.'}),
 M({id:'euphrates',name:'Дейр-эз-Зор · Евфрат',biome:'dam',mood:'golden',timeName:'Золотой закат',spawn:{x:-260,z:190,yaw:0.55},buildings:30,trees:95,props:1.4,desc:'Речная переправа в пустыне, понтонный мост и укрепы берега.'}),
 M({id:'soledar',name:'Соледар · Соляные террасы',biome:'quarry',mood:'day',timeName:'Ясный зимний день',spawn:{x:-250,z:-230,yaw:0.42},buildings:34,trees:45,props:1.6,desc:'Уступы соляного карьера, шахтные стволы и склады рудника.'}),
 M({id:'azovstal',name:'Мариуполь · Промзона завода',biome:'quarry',mood:'storm',timeName:'Дымный шторм',spawn:{x:240,z:-220,yaw:2.5},buildings:46,trees:55,props:1.7,desc:'Цеха, бетонные перекрытия, краны и подземные коммуникации.'}),
 M({id:'hostomel',name:'Гостомель · ВПП Антонова',biome:'airbase',mood:'dawn',timeName:'Раннее утро',spawn:{x:-410,z:200,yaw:1.15},buildings:38,trees:140,props:1.4,desc:'Аэродром с ангарами, рулёжками, зенитными постами и лесополосой.'}),
 M({id:'zmiinyi',name:'Остров Змеиный · Скала',biome:'coast',mood:'day',timeName:'Ясный штиль',spawn:{x:280,z:-220,yaw:2.65},buildings:22,trees:24,props:1.3,desc:'Скалистый остров на Чёрном море, маяк, причал и позиции ПВО.'}),
 M({id:'kidal',name:'Кидаль · Цитадель Сахары',biome:'desert',mood:'sunset',timeName:'Пыльный закат',spawn:{x:-280,z:210,yaw:0.65},buildings:24,trees:35,props:1.5,desc:'Красные барханы, каменный оплот и аэродром в глубине Сахары.'}),
 M({id:'bangui',name:'Банги · Тропический тракт',biome:'jungle',mood:'dawn',timeName:'Утренний туман',spawn:{x:-240,z:-220,yaw:0.5},buildings:26,trees:420,props:1.3,desc:'Джунгли ЦАР, грунтовки вдоль реки Убанги и заставы в чаще.'}),
];
export const mapById=id=>MAPS.find(m=>m.id===id)||MAPS[0];

export const COMMANDERS={
  prigozhin:{name:'Евгений Пригожин',role:'Руководитель ЧВК «ВАГНЕР»',callsign:'ВАГНЕР-1',faction:'wagner',quote:'Работаем строго по задачам. Крыло к крылу.'},
  utkin:{name:'Дмитрий Уткин «Вагнер»',role:'Командир штурмовых отрядов',callsign:'ВАГНЕР-2',faction:'wagner',quote:'Заходим на минимальной высоте, бьём точно.'},
  lotus:{name:'«Лотос»',role:'Командир штурмовых групп Соледара и Попасной',callsign:'ЛОТОС-1',faction:'wagner',quote:'Выбиваем опорники шаг за шагом, не отступаем.'},
  vks:{name:'Командир ВКС РФ',role:'Авиационная группа',callsign:'ГРОЗА-1',faction:'ru',quote:'Воздух чист. Курс строго на броню.'},
  surovikin:{name:'Командующий ОГВ',role:'Штаб ВКС и обороны',callsign:'ШТАБ-ЮГ',faction:'ru',quote:'Подавляем узлы и удерживаем рубежи.'},
  admiral:{name:'Командир флотилии',role:'Береговая и речная группа',callsign:'БУХТА-1',faction:'ru',quote:'Прикрываем фарватер и топим вражеские вымпелы.'},
  teplinsky:{name:'Командующий ВДВ «Днепр»',role:'Воздушно-десантная группировка',callsign:'ГРОЗА-ВДВ',faction:'ru',quote:'Держим мосты и плацдарм на полном газу.'},
  magyar:{name:'«Мадяр» · Отряд «Крыло»',role:'Командир авиаразведки и ударов ВСУ',callsign:'МАДЯР-1',faction:'ukr',quote:'Ведём точное наведение по сетке, накрываем сектор.'},
  africa:{name:'Командир корпуса',role:'Экспедиционная группа (Сахель)',callsign:'САВАННА-1',faction:'africa',quote:'Держим строй в пустыне, прикрываем берег и конвой.'},
  tuareg:{name:'Лидер боевиков Сахеля',role:'Мятежные отряды и колонны тачанок',callsign:'ДЮНА',faction:'isis',quote:'Песок скроет каждую засаду.'},
  isis:{name:'Полевой командир',role:'ПВО, бронетехника и катера',callsign:'ВРАГ',faction:'isis',quote:'Сектор заминирован и прикрыт.'},
  bossvalk:{name:'«Валькирия»',role:'Тяжёлый ударный кондор',callsign:'ВАЛЬКИРИЯ',faction:'isis',quote:'Силовые узлы активны.'},
  bossfrig:{name:'«Дредноут»',role:'Воздушный авианосец',callsign:'ДРЕДНОУТ',faction:'isis',quote:'Все турели и ракеты наведены.'},
};

export const COMMON_RADIO={
  aa_warn:{speaker:'hq',text:'Внимание, РЛС «Шилка» взяла борт на сопровождение! Снизь высоту или уйди резким креном!'},
  msl_warn:{speaker:'hq',text:'Пуск зенитной ракеты! Отстрел тепловых ловушек, резкий отворот!'},
  respawn_wagner:{speaker:'prigozhin',text:'Живой? Отлично. Подняли запасной борт, возвращайся в сектор и дожимай.'},
  respawn_ru:{speaker:'vks',text:'Резервный борт в воздухе. Возвращайся в квадрат, прикрываем с земли.'},
  respawn_ukr:{speaker:'magyar',text:'Запасной борт в небе! Держи курс на квадрат и дорабатывай цели.'},
  respawn_africa:{speaker:'africa',text:'Второй борт на курсе! Возвращайся в строй и веди колонну.'},
  stealth_ok:{speaker:'hq',text:'Часовые в секторе тебя не видят. Держи низкий профиль и снимай со спины.'},
  stealth_alert:{speaker:'wingman',text:'Нас обнаружили! Охрана подняла тревогу, переходим в открытый бой!'},
  convoy_go:{speaker:'wingman',text:'Танковая колонна пошла вперёд! Прикрой головную машину.'},
  win_1:{speaker:'hq',text:'Все цели в квадрате уничтожены. Возврат на базу разрешён.'}
};

const mi=(id,act,title,mapId,commander,playerFaction,steps,enemy='isis',brief='',rec={birds:['berkut','orlan'],why:'Универсальный штурмовик с крепкой бронёй.'},extras={})=>
  ({id,act,title,mapId,commander,playerFaction,steps,enemy,brief,rec,...extras});

export const MISSIONS=[
 // ==========================================================================
 // ГЛАВА I · ЧВК «ВАГНЕР» — ИСТОРИЧЕСКИЕ ШТУРМЫ И РЕЙДЫ (1–20)
 // ==========================================================================
 mi(1,'ГЛАВА I · ЧВК «ВАГНЕР»','Посвящение: Первое крыло','steppe','prigozhin','wagner',
   [{type:'kill_tag',tag:'technical',count:2,text:'обучение: взлёт [Space], курс мышью, сбить 2 пикапа (ЛКМ/ПКМ — лок, X — тип ракет)'},{type:'perch',text:'сесть у командного хутора [Shift / F] и доложить о готовности',radius:50}],
   'isis','Квест-посвящение от Евгения Пригожина: подними крыло [Space], разбей дозорные пикапы и выполни мягкую посадку у хутора.',
   {birds:['berkut','orlan'],why:'Беркут устойчив у земли, имеет ПТУР и мощную автопушку.'},
   {squad:{allyAir:1,enemyAir:0,enemyGroundBirds:1},
    radio:{start:[
      {id:'m01_s1',speaker:'prigozhin',text:'Приветствую в строю. Взлетай, освой вираж и разбей два пикапа у дороги.'},
      {id:'m01_s2',speaker:'wingman',text:'Ведомый на связи. Переключай ракеты на клавишу икс, захватывай правой кнопкой.'}
    ],onStep:{1:[{id:'m01_p1',speaker:'hq',text:'Дозор сбит. Снижай скорость и садись на точку у хутора.'}]}}}),

 mi(2,'ГЛАВА I · ЧВК «ВАГНЕР»','Пальмира: Факелы пустыни (2016)','oilbase','prigozhin','wagner',
   [{type:'kill_tag',tag:'technical',count:2,text:'уничтожить авангард пикапов у первой вышки'},{type:'kill_tag',tag:'aa',count:1,text:'подавить установку ЗСУ «Шилка» маневрами у дюн'},{type:'kill_tag',tag:'tank',count:2,text:'добить танки охраны и расчистить путь колонне'}],
   'isis','Штурм нефтебазы в сирийской пустыне: снимите передовую охрану и «Шилку», затем проведите наши танки к терминалу.',
   {birds:['berkut','kondor'],why:'ПТУР «Корнет» и бронебойный бомбовый сброс [B] быстро решают ЗСУ и танки.'},
   {squad:{allyAir:1,allyConvoy:[{type:'tank',name:'Броня Вагнера-1'},{type:'bmp',name:'БМП Вагнера-2'}],enemyGroundBirds:2},
    radio:{start:[
      {id:'m02_s1',speaker:'prigozhin',text:'Работаем нефтебазу. Сначала сними пикапы и зенитную «Шилку», за тобой идёт наша броня.'},
      {id:'m02_s2',speaker:'wingman',text:'Танки двинулись от бархана! Держу прикрытие справа.'}
    ],onStep:{2:[{id:'m02_p2',speaker:'prigozhin',text:'Шилка замолчала! Бей тяжелые танки у факелов, жмём до конца.'}]}}}),

 mi(3,'ГЛАВА I · ЧВК «ВАГНЕР»','Попасная: Каньон и эшелон (2022)','canyon','utkin','wagner',
   [{type:'kill_tag',tag:'bmp',count:3,text:'уничтожить БМП вдоль ж/д ветки в ущелье'},{type:'perch_call',text:'сесть на уступ перед укрепом [Shift/F] и принять вызов Уткина',radius:38},{type:'kill_target',name:'Сокол каньона',text:'сбить перехватчика обороны ущелья'}],
   'ukr','Штурмовой отряд Уткина идёт по ущелью: зачистите БМП на рельсах, сядьте на скальный карниз для связи и добейте воздух.',
   {birds:['yastreb','borodach'],why:'Ястреб виражит между скал 92°/с; Бородач кладёт бомбы с кабрирования.'},
   {squad:{allyAir:1,enemyGroundBirds:2},
    callEvent:{speaker:'utkin',title:'ЗВОНОК ПО РАЦИИ · УТКИН «ВАГНЕР-2»',question:'Дорога впереди перекрыта зениткой и патрулями. Как идём дальше?',
      optA:{label:'ЛОБОВОЙ ПРОРЫВ (штурм поста + истребитель)',radioId:'m03_ca',spawn:{aa:1,technical:2},nextStep:{type:'kill_tag',tag:'aa',count:1,text:'подавить ЗСУ на прорыве каньона'}},
      optB:{label:'ОБХОД ЧЕРЕЗ УЩЕЛЬЕ (бомбить склад БМП в тылу)',radioId:'m03_cb',spawn:{bmp:2,enemyGroundBirds:2},nextStep:{type:'kill_tag',tag:'bmp',count:2,text:'уничтожить тыловые БМП по обходному руслу'}}},
    radio:{start:[
      {id:'m03_s1',speaker:'utkin',text:'Заходим в ущелье ниже кромки скал. Сначала сжигаем коробочки вдоль железки.'}
    ],onCall:[{id:'m03_cq',speaker:'utkin',text:'Докладывай обстановку! Впереди узкое горло. Пойдём в лоб или обойдём по руслу?'}],
      branchA:[{id:'m03_ca',speaker:'utkin',text:'Принято, давим в лоб! Выбивай зенитку у блокпоста, я прикрою с фланга.'}],
      branchB:[{id:'m03_cb',speaker:'utkin',text:'Умный ход. Заходи по руслу, бей тыловые БМП с кабрирования.'}]}}),

 mi(4,'ГЛАВА I · ЧВК «ВАГНЕР»','Бахмут: Ночные кварталы','citynight','prigozhin','wagner',
   [{type:'kill_target',name:'Чёрный сокол',text:'сбить ночного аса над проспектом'},{type:'kill_tag',tag:'grad',count:1,text:'подавить РСЗО «Град» во дворах'},{type:'kill_tag',tag:'technical',count:3,text:'зачистить патрули на земле и часовых'}],
   'ukr','Ночной городской бой в плотной застройке. Включайте [T] тепловизор и используйте дома как укрытие от огня ЗСУ.',
   {birds:['filin','sapsan'],why:'Филин несёт тепловизор и снайперскую оптику [V] для точного боя с крыш.'},
   {squad:{allyAir:1,enemyGroundBirds:3,allyConvoy:[{type:'bmp',name:'Штурмовая БМП-1'}]},
    radio:{start:[
      {id:'m04_s1',speaker:'prigozhin',text:'Ночной сектор, плотные этажи. Над проспектом кружит вражеский перехватчик, сначала забирай его.'},
      {id:'m04_s2',speaker:'hq',text:'Подтверждена работа РСЗО «Град» во дворах. Ориентир — вспышки залпов.'}
    ]}}),

 mi(5,'ГЛАВА I · ЧВК «ВАГНЕР»','Рейд в тыл: Тихая зачистка','quarry','utkin','wagner',
   [{type:'stealth_kill',count:3,text:'бесшумно снять 3 тыловых часовых и технику со спины'},{type:'kill_tag',tag:'grad',count:1,text:'уничтожить замаскированную установку «Град»'},{type:'kill_tag',tag:'tank',count:2,text:'добить резервные танки карьера'}],
   'ukr','Операция в тылу врага: заходите низко на Соколе/Филине со спины и снимайте часовых по одному без тревоги.',
   {birds:['filin','kobchik'],why:'Сверхзвуковой Кобчик или снайпер-Филин снимают цели со спины ×2.5 с одного захода.'},
   {stealth:true,squad:{allyAir:0,enemyAir:1,enemyGroundBirds:3},
    radio:{start:[
      {id:'m05_s1',speaker:'utkin',text:'Заходим в тыл по низинам карьера. Они смотрят на фронт — бей со спины по одному, не светись.'},
      {id:'m05_s2',speaker:'hq',text:'Твоё преимущество — внезапность. Выбери цель и бей чисто.'}
    ],onStep:{1:[{id:'m05_p1',speaker:'utkin',text:'Часовые сняты чисто! Теперь сжигай скрытый «Град» и закрывай проход.'}]}}}),

 mi(6,'ГЛАВА I · ЧВК «ВАГНЕР»','Соледар: Танковый клин (2023)','quarry','prigozhin','wagner',
   [{type:'kill_tag',tag:'aa',count:1,text:'уничтожить ПВО на верхней террасе'},{type:'kill_tag',tag:'tank',count:3,text:'разбить три вражеских танка у ангаров'},{type:'perch',text:'сесть на крышу главного склада промзоны [Shift/F]',radius:34}],
   'ukr','Союзная бронеколонна штурмует террасы карьера. Снесите зенитки, прорвите оборону и закрепитесь на крыше склада.',
   {birds:['lebed','berkut'],why:'Бомбовый прицел [B] Лебедя и ПТУР Беркута уверенно разбирают террасы.'},
   {squad:{allyAir:1,allyConvoy:[{type:'tank',name:'Танк «Музыкант»'},{type:'bmp',name:'БМП прикрытия'}],enemyGroundBirds:3},
    radio:{start:[
      {id:'m06_s1',speaker:'prigozhin',text:'Наша броня поднимается на карьер. Убери «Шилку» с верхнего уступа, потом вскрой танки.'}
    ],onStep:{2:[{id:'m06_p2',speaker:'wingman',text:'Танки горят! Склад чист, садись на крышу для закрепления точки.'}]}}}),

 mi(7,'ГЛАВА I · ЧВК «ВАГНЕР»','Переправа через Бахмутку','dam','utkin','wagner',
   [{type:'kill_tag',tag:'boat',count:3,text:'потопить 3 речных бронекатера под мостом'},{type:'kill_tag',tag:'bmp',count:2,text:'расчистить правый берег от БМП'},{type:'reach',text:'прикрыть выход штурмовой колонны на мост',radius:72}],
   'ukr','Речные катера удерживают переправу. Наша колонна ждёт на берегу — потопите катера и проведите танки через мост.',
   {birds:['berkut','skopa'],why:'Беркут держит берег автопушкой и ПТУР; Скопа точно бьёт с пике у воды.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Головной танк'},{type:'bmp',name:'БМП-2'}],enemyGroundBirds:2},
    radio:{start:[
      {id:'m07_s1',speaker:'utkin',text:'Речники держат фарватер. Топи катера под мостом, иначе понтоны не пройдут!'}
    ]}}),

 mi(8,'ГЛАВА I · ЧВК «ВАГНЕР»','Авианаводчики на рубеже','steppe','prigozhin','wagner',
   [{type:'kill_tag',tag:'groundBird',count:4,text:'уничтожить расчёты ПЗРК в поле'},{type:'kill_tag',tag:'technical',count:2,text:'сжечь машины связи'},{type:'kill_tag',tag:'heli',count:1,text:'сбить ударный вертолёт поддержки'}],
   'ukr','На земле окопались расчёты с переносными ЗРК. Прижмите землю огнём и сбейте подошедший вертолёт.',
   {birds:['berkut','voron'],why:'Беркут работает по земле штурмовкой, Ворон срывает ракеты 14 блоками ЛТЦ.'},
   {squad:{allyAir:1,enemyGroundBirds:5,enemyAir:1},
    radio:{start:[
      {id:'m08_s1',speaker:'hq',text:'Разведка докладывает: пешие группы врага бьют по низким бортам с земли. Наводи точнее!'}
    ]}}),

 mi(9,'ГЛАВА I · ЧВК «ВАГНЕР»','Речной адмирал','dam','admiral','wagner',
   [{type:'kill_tag',tag:'corvette',count:2,text:'потопить 2 корвета ПВО'},{type:'kill_tag',tag:'boat',count:2,text:'добить катера сопровождения'},{type:'perch_call',text:'сесть на дамбу [Shift/F] и согласовать удар с Пригожиным',radius:45},{type:'kill_tag',tag:'tank',count:2,text:'добить остатки береговой батареи'}],
   'isis','Крупная речная флотилия перекрыла створ плотины. Бомбовый прицел [B] и тяжелые ракеты [X] вскроют корабли с двух заходов.',
   {birds:['pelikan','kondor'],why:'Фугасы 250 кг с бомбового прицела топят корветы с одного сброса.'},
   {squad:{allyAir:2,enemyGroundBirds:2},
    callEvent:{speaker:'prigozhin',title:'ЭКСТРЕННАЯ СВЯЗЬ · ПРИГОЖИН',question:'Флотилия пошла ко дну, но на том берегу засел резерв. Бьём сразу артой или зачистишь сам?',
      optA:{label:'НАВЕСТИ АРТИЛЛЕРИЮ (передать координаты и добить вертолёт)',radioId:'m09_ca',spawn:{heli:1,tank:1},nextStep:{type:'kill_tag',tag:'heli',count:1,text:'сбить вертолёт корректировки над дамбой'}},
      optB:{label:'ЗАЧИСТИТЬ ЛИЧНО (сброс по укрепрайону на берегу)',radioId:'m09_cb',spawn:{bmp:2,aa:1},nextStep:{type:'kill_tag',tag:'bmp',count:2,text:'разбомбить береговой резерв у плотины'}}},
    radio:{start:[
      {id:'m09_s1',speaker:'admiral',text:'В русле два корвета с радарами ПВО! Заходи сверху под бомбовый прицел или сбоку под мостами.'}
    ],onCall:[{id:'m09_cq',speaker:'prigozhin',text:'Хорошо отработал по воде. На берегу ещё шевелится резерв — наводи арту или идём на штурм?'}],
      branchA:[{id:'m09_ca',speaker:'prigozhin',text:'Гаубицы уже гремят по координатам! Сними их вертушку над дамбой и финиш.'}],
      branchB:[{id:'m09_cb',speaker:'prigozhin',text:'Боевой настрой. Добей береговые БМП и закрепи мост.'}]}}),

 mi(10,'ГЛАВА I · ЧВК «ВАГНЕР»','Штурм «Восточного вала»','citysunset','utkin','wagner',
   [{type:'kill_tag',tag:'aa',count:2,text:'подавить оба узла ЗСУ «Шилка» на проспекте'},{type:'kill_target',name:'Ястреб обороны',text:'перехватить аса прикрытия'},{type:'kill_tag',tag:'tank',count:3,text:'сопроводить колонну до центра и разбить танки врага'}],
   'ukr','Операция на закате: ведите танковую группу Вагнера сквозь кварталы под зенитным зонтиком.',
   {birds:['kondor','berkut'],why:'Кондор с бронёй 98 держит улицу на прорыве и выносит броню залпами.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Танк «Вагнер»'},{type:'tank',name:'Танк «Гром»'},{type:'bmp',name:'БМП-Штурм'}],enemyGroundBirds:4,enemyAir:2},
    radio:{start:[
      {id:'m10_s1',speaker:'utkin',text:'Решающий штурм кварталов! Две «Шилки» зажали перекрёсток — работай с крыш и проулков, наша колонна идёт следом.'}
    ]}}),

 mi(11,'ГЛАВА I · ЧВК «ВАГНЕР»','Дебальцево: Кольцо Логвиново (2015)','debalcevo','utkin','wagner',
   [{type:'kill_tag',tag:'bmp',count:3,text:'отрезать прорыв бронегруппы по трассе на Дебальцево'},{type:'kill_tag',tag:'tank',count:2,text:'уничтожить опорные танки у ж/д насыпи'},{type:'reach',text:'вывести штурмовую колонну к высотам узла',radius:72}],
   'ukr','Февраль 2015: захлопывание Дебальцевского котла. Штурмовые группы блокируют трассу у Логвиново и жгут колонну прорыва.',
   {birds:['berkut','orlan'],why:'Беркут работает по колонне ПТУР и прикрывает броню на высотах.'},
   {squad:{allyAir:1,allyConvoy:[{type:'tank',name:'Броня ЛНР-1'},{type:'bmp',name:'Штурм-3'}],enemyGroundBirds:3},
    radio:{start:[
      {id:'op11_s1',speaker:'utkin',text:'Логвиново должно быть закрыто! Режь прорывную колонну по трассе и прикрой танки на подъёме.'}
    ]}}),

 mi(12,'ГЛАВА I · ЧВК «ВАГНЕР»','Пальмира: Цитадель и высоты (2017)','kidal','prigozhin','wagner',
   [{type:'kill_tag',tag:'aa',count:2,text:'выбить две расчётные «Шилки» на каменном плато'},{type:'kill_tag',tag:'grad',count:1,text:'подавить миномётный и РСЗО пост у цитадели'},{type:'perch',text:'закрепиться на господствующей высоте над долиной [Shift/F]',radius:44}],
   'isis','Второе освобождение Пальмиры: выбиваем укрепления и зенитки с высот античного плато при поддержке ударных звеньев.',
   {birds:['grif','borodach'],why:'Высокие потолки Грифа и Бородача позволяют сбрасывать бомбы выше зоны ПВО.'},
   {squad:{allyAir:2,enemyGroundBirds:3},
    radio:{start:[
      {id:'op12_s1',speaker:'prigozhin',text:'Высоты над Пальмирой решают всё. Выбей «Шилки» на гребне и подави огневые точки.'}
    ]}}),

 mi(13,'ГЛАВА I · ЧВК «ВАГНЕР»','Акербатский котёл: Ночная охота (2017)','oilbase','utkin','wagner',
   [{type:'stealth_kill',count:3,text:'снять 3 дозора на тачанках со спины в пустыне'},{type:'kill_tag',tag:'technical',count:4,text:'уничтожить уходящий караван боевиков'},{type:'kill_tag',tag:'tank',count:1,text:'добить трофейный танк прикрытия'}],
   'isis','Ликвидация Акербатского выступа в центре Сирии: ночной рейд по тыловым караванам боевиков.',
   {birds:['darkfalcon','filin'],why:'Ночной стелс-перехват и снайперские удары со спины срывают отход колонны.'},
   {stealth:true,squad:{allyAir:1,enemyGroundBirds:3},
    radio:{start:[
      {id:'op13_s1',speaker:'utkin',text:'В Акербатском котле боевики рвутся колонной по барханам. Заходи сзади, бей головные тачанки.'}
    ]}}),

 mi(14,'ГЛАВА I · ЧВК «ВАГНЕР»','Дейр-эз-Зор: Переправа Евфрата (2017)','euphrates','admiral','wagner',
   [{type:'kill_tag',tag:'boat',count:3,text:'уничтожить речные лодки и катера у понтона'},{type:'kill_tag',tag:'technical',count:3,text:'сжечь пустынный отряд на восточном берегу'},{type:'defend',text:'удерживать понтонную переправу через Евфрат',radius:88,duration:22}],
   'isis','Сентябрь 2017: наведение понтона через Евфрат у Дейр-эз-Зора под огнём с противоположного берега.',
   {birds:['pelikan','skopa'],why:'Бомбовый прицел Пеликана закрывает берег, Скопа топит лодки с пике.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Переправа-1'}],enemyGroundBirds:3},
    radio:{start:[
      {id:'op14_s1',speaker:'admiral',text:'Понтоны на воде! Выжигай берег у Евфрата и топи всё, что пытается подойти к переправе.'}
    ]}}),

 mi(15,'ГЛАВА I · ЧВК «ВАГНЕР»','Попасная: Депо и укрепрайон (2022)','quarry','lotus','wagner',
   [{type:'kill_tag',tag:'bmp',count:3,text:'разбить бронегруппу у железнодорожного депо'},{type:'perch_call',text:'сесть на крышу цеха депо [Shift/F] и согласовать штурм с Лотосом',radius:38},{type:'kill_tag',tag:'tank',count:2,text:'вскрыть бетонные позиции и танки на выходе'}],
   'ukr','Май 2022: тяжёлые бои с отрядом «Лотоса» за прорыв глубоко эшелонированной обороны в Попасной.',
   {birds:['berkut','kondor'],why:'Кондор и Беркут уверенно держат ближний штурмовой огонь.'},
   {squad:{allyAir:1,allyConvoy:[{type:'tank',name:'Штурм Лотоса'}],enemyGroundBirds:4},
    callEvent:{speaker:'lotus',title:'ШТУРМ ПОПАСНОЙ · КОМАНДИР «ЛОТОС»',question:'Депо взято, но впереди два бетонных дота и танковая засада. Заходим через склад или бьём по флангу?',
      optA:{label:'УДАР ПО ТАНКАМ С КРЫШ (открытый прорыв)',radioId:'op15_ca',spawn:{tank:2,aa:1},nextStep:{type:'kill_tag',tag:'tank',count:2,text:'выбить танковую засаду у переезда'}},
      optB:{label:'ФЛАНГОВЫЙ СБРОС ПО СКЛАДАМ (через карьер)',radioId:'op15_cb',spawn:{bmp:3},nextStep:{type:'kill_tag',tag:'bmp',count:3,text:'уничтожить резерв БМП на складах'}}},
    radio:{start:[
      {id:'op15_s1',speaker:'lotus',text:'Лотос в эфире. В депо три бронемашины держат путь нашим группам — разбирай их немедленно.'}
    ],
     onCall:[{id:'op15_cq',speaker:'lotus',text:'Лотос на связи. Депо взяли, впереди бетонные доты. В лоб или по флангу?'}],
     branchA:[{id:'op15_ca',speaker:'lotus',text:'Понял, бьём в лоб с крыш депо! Штурмовики пошли вперёд!'}],
     branchB:[{id:'op15_cb',speaker:'lotus',text:'Принято, заходим через карьер и жжём их резервы на складах!'}]}}),

 mi(16,'ГЛАВА I · ЧВК «ВАГНЕР»','Светлодарск: Углегорская ТЭС (2022)','dam','lotus','wagner',
   [{type:'kill_tag',tag:'aa',count:2,text:'снять зенитки на плотине ТЭС'},{type:'kill_tag',tag:'grad',count:1,text:'подавить батарею «Град» у труб станции'},{type:'kill_tag',tag:'groundBird',count:4,text:'зачистить пешие посты обороны дамбы'}],
   'ukr','Июль 2022: штурм гигантской Углегорской ТЭС и дамбы. Бомбите переправы и выбивайте ПВО с высот.',
   {birds:['lebed','berkut'],why:'Тяжёлые фугасы сбрасываются прямо на огневые позиции вдоль дамбы.'},
   {squad:{allyAir:2,allyConvoy:[{type:'bmp',name:'Штурм ТЭС'}],enemyGroundBirds:4},
    radio:{start:[
      {id:'op16_s1',speaker:'lotus',text:'Впереди Углегорская станция. Подави ПВО на гребне плотины, иначе штурмовики не зайдут на дамбу.'}
    ]}}),

 mi(17,'ГЛАВА I · ЧВК «ВАГНЕР»','Клещеевка и Кодема: Высоты юга (2022)','steppe','utkin','wagner',
   [{type:'kill_tag',tag:'tank',count:3,text:'уничтожить танковый заслон под высотами'},{type:'kill_tag',tag:'heli',count:1,text:'сбить ударный вертолёт ВСУ'},{type:'perch',text:'закрепиться на господствующем холме у Клещеевки [Shift/F]',radius:46}],
   'ukr','Осенние бои на южном фланге подступов к Бахмуту: удержание господствующих высот и отстрел бронегрупп.',
   {birds:['kondor','yastreb'],why:'Кондор ломает танки ПТУР, Ястреб срывает атаки с воздуха.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Фланг Юг'}],enemyGroundBirds:3},
    radio:{start:[
      {id:'op17_s1',speaker:'utkin',text:'Клещеевка держит весь юг. Сноси танки в низине, сбей вертушку и садись на господствующую высоту.'}
    ]}}),

 mi(18,'ГЛАВА I · ЧВК «ВАГНЕР»','Соледар: Соляные шахты (январь 2023)','soledar','lotus','wagner',
   [{type:'kill_tag',tag:'bmp',count:4,text:'уничтожить броню на террасах соляного рудника'},{type:'kill_tag',tag:'aa',count:1,text:'снести ЗСУ у главного ствола шахты'},{type:'kill_tag',tag:'tank',count:2,text:'пробить заслон у западного выезда'}],
   'ukr','Январь 2023: решительный штурм Соледара и захват соляных рудников подразделениями Лотоса и Пригожина.',
   {birds:['pelikan','kondor'],why:'Бомбовый прицел накрывает террасы карьера одним точным заходом.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Лотос-1'},{type:'bmp',name:'Рудник-2'}],enemyGroundBirds:4},
    radio:{start:[
      {id:'op18_s1',speaker:'lotus',text:'Идём на соляные шахты! Вся промзона под нами — жги БМП на террасах, путь на Бахмут открывается.'}
    ]}}),

 mi(19,'ГЛАВА I · ЧВК «ВАГНЕР»','Бахмут: Железные кварталы (2023)','citysunset','prigozhin','wagner',
   [{type:'kill_tag',tag:'grad',count:2,text:'сжечь РСЗО в заводских дворах'},{type:'kill_tag',tag:'aa',count:2,text:'подавить оба поста «Шилка»'},{type:'kill_target',name:'Сокол укрепа',text:'сбить воздушного аса над центром Бахмута'}],
   'ukr','Весна 2023: тяжелейшие уличные бои за центральные и вокзальные кварталы Бахмута под огнём артиллерии.',
   {birds:['kondor','sapsan'],why:'Плотная броня Кондора выдерживает огонь из домов, Сапсан снимает воздух.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Музыкант-9'}],enemyGroundBirds:5,enemyAir:1},
    radio:{start:[
      {id:'op19_s1',speaker:'prigozhin',text:'Снарядный голод позади — работаем на полную катушку! Выжигай зенитки и поддержи штурм кварталов.'}
    ]}}),

 mi(20,'ГЛАВА I · ЧВК «ВАГНЕР»','Бахмут: Западный рубеж (май 2023)','stormcity','prigozhin','wagner',
   [{type:'kill_tag',tag:'tank',count:3,text:'разбить последнюю танковую группу на выезде из города'},{type:'kill_tag',tag:'jet',count:1,text:'перехватить реактивный штурмовик прикрытия'},{type:'perch',text:'посадить борт на западной высотке города [Shift/F]',radius:40}],
   'ukr','Финальная операция штурма Бахмута: прорыв через западные окраины и установление контроля над руинами «Гнезда».',
   {birds:['kondor','berkut'],why:'Максимальная живучесть штурмовиков в штормовом городском бою.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Вагнер-Финал'},{type:'bmp',name:'Штурм-Юг'}],enemyGroundBirds:4},
    radio:{start:[
      {id:'op20_s1',speaker:'prigozhin',text:'Западная окраина в двух шагах! Добей танки у трассы, закрой небо и ставь точку в Бахмуте.'}
    ]}}),

 // ==========================================================================
 // ГЛАВА II · ВС РФ · ВКС — АВИАЦИЯ, ВДВ И РУБЕЖИ (21–40)
 // ==========================================================================
 mi(21,'ГЛАВА II · ВКС РФ','Хмеймим: Тревога на полосе','airbase','vks','ru',
   [{type:'kill_tag',tag:'jet',count:1,text:'сбить реактивный перехватчик ракетой Р-73/Р-77 (X — перекл. на В-В)'},{type:'kill_tag',tag:'grad',count:1,text:'уничтожить РСЗО у края ВПП'},{type:'perch',text:'вернуться и сесть на главную ВПП [Shift / F]',radius:48}],
   'isis','Боевая тревога на авиабазе в Сирии! Поднимите перехватчик, очистите небо от истребителя и вернитесь на полосу.',
   {birds:['sapsan','kobchik'],why:'Сапсан на скорости 360+ км/ч с АРЛ-ракетой сбивает реактивные цели.'},
   {squad:{allyAir:1,enemyGroundBirds:1},
    radio:{start:[
      {id:'m11_s1',speaker:'vks',text:'Борт ВКС, полоса под ударом! Переключай ракеты на воздух-воздух клавишей икс и сбивай реактив!'},
      {id:'m11_s2',speaker:'hq',text:'Обнаружена батарея РСЗО на восточном торце ВПП.'}
    ]}}),

 mi(22,'ГЛАВА II · ВКС РФ','Плотина и контрбатарея','dam','surovikin','ru',
   [{type:'defend',text:'удерживать воздушный периметр над плотиной',radius:90,duration:22},{type:'kill_tag',tag:'corvette',count:1,text:'потопить речной корабль ПВО'},{type:'kill_tag',tag:'heli',count:1,text:'сбить ударный вертолёт'}],
   'ukr','Ударные вертолёты и корвет ПВО прорываются к затворам ГЭС. Удержите сектор и прикройте расчёт базы.',
   {birds:['voron','krechet'],why:'Ворон срывает наведение ЭМИ-куполом [E] и 14 ЛТЦ [G].'},
   {squad:{allyAir:1,enemyGroundBirds:2},
    radio:{start:[
      {id:'m12_s1',speaker:'surovikin',text:'ОГВ на связи. Плотина не должна пасть. Держи круг над шлюзами, затем топи корвет.'}
    ]}}),

 mi(23,'ГЛАВА II · ВКС РФ','Арктический щит','arctic','vks','ru',
   [{type:'kill_tag',tag:'tank',count:2,text:'уничтожить десантную броню у ледовых ангаров'},{type:'kill_target',name:'Белый кречет',text:'сбить аса «Белый кречет» в пурге'}],
   'ukr','Полярный день и сильный боковой ветер 11 м/с. Используйте курс против ветра для быстрого набора высоты.',
   {birds:['krechet','sapsan'],why:'Кречет держит северный ветер и садится на обледенелую ВПП.'},
   {squad:{allyAir:1,allyConvoy:[{type:'tank',name:'Арктика-1'}],enemyGroundBirds:2},
    radio:{start:[
      {id:'m13_s1',speaker:'vks',text:'Внимание, северный ветер одиннадцать метров в секунду. Учитывай снос, сними броню у ангаров.'}
    ]}}),

 mi(24,'ГЛАВА II · ВКС РФ','Восточный фронт: Колонна на марше','steppe','surovikin','ru',
   [{type:'kill_tag',tag:'aa',count:1,text:'уничтожить засаду ЗСУ в роще перед колонной'},{type:'kill_tag',tag:'bmp',count:3,text:'сжечь встречную группу БМП'},{type:'perch_call',text:'сесть на высоту у дороги [Shift/F] и принять приказ Суровикина',radius:46},{type:'kill_tag',tag:'tank',count:2,text:'пробить резервную линию танков'}],
   'ukr','Союзная колонна ВКС идёт через холмы к мосту. Проведите её сквозь засады и примите решение на командной высоте.',
   {birds:['orlan','pelikan'],why:'Орлан держит штурмовку пушкой и ПТУР, Пеликан работает с бомбового прицела.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Броня «Центр»'},{type:'bmp',name:'БМП сопровождения'}],enemyGroundBirds:3},
    callEvent:{speaker:'surovikin',title:'ШТАБ-ЮГ · СУРОВИКИН НА СВЯЗИ',question:'Основные силы подошли к реке. С фланга светит вражеская РЛС, в лоб лезут танки. Твой план?',
      optA:{label:'УДАРИТЬ ПО ФЛАНГОВОЙ РЛС И ЗСУ (чистый путь)',radioId:'m14_ca',spawn:{aa:1,technical:2},nextStep:{type:'kill_tag',tag:'aa',count:1,text:'уничтожить фланговую ЗСУ на бугре'}},
      optB:{label:'РАССЕЧЬ ТАНКОВЫЙ КУЛАК В ЦЕНТРЕ (быстрый штурм)',radioId:'m14_cb',spawn:{tank:2},nextStep:{type:'kill_tag',tag:'tank',count:2,text:'разбить танковый кулак в центре поля'}}},
    radio:{start:[
      {id:'m14_s1',speaker:'surovikin',text:'Колонна вышла на марш. Чисти маршрут спереди, не давай «Шилке» поднять ствол.'}
    ],onCall:[{id:'m14_cq',speaker:'surovikin',text:'Колонна у моста. На правом бугре РЛС, в центре танки. Что давишь первым?'}],
      branchA:[{id:'m14_ca',speaker:'surovikin',text:'Принято! Ослепи ПВО на бугре — тогда вся авиация зайдёт свободно.'}],
      branchB:[{id:'m14_cb',speaker:'surovikin',text:'Смело. Ломай центр, пока танки не выстроились в линию огня.'}]}}),

 mi(25,'ГЛАВА II · ВКС РФ','Охотник за «Шилками»','oilbase','vks','ru',
   [{type:'stealth_kill',count:2,text:'скрытно зайти с тыла по барханам и снять 2 расчёта ПВО'},{type:'kill_tag',tag:'aa',count:2,text:'добить расчёты ЗСУ в глубине обороны'},{type:'kill_tag',tag:'grad',count:1,text:'сжечь РСЗО у резервуаров'}],
   'isis','Враг развернул эшелонированное ПВО. Зайдите низко над дюнами в тыл — так радары не захватят вас в лоб.',
   {birds:['filin','sapsan'],why:'Филин на малой высоте бьёт в корму ×2.5; Сапсан на форсаже уходит от захвата.'},
   {stealth:true,squad:{allyAir:0,enemyGroundBirds:3},
    radio:{start:[
      {id:'m15_s1',speaker:'hq',text:'Не лезь в лоб на «Шилки»! Иди между барханами на бреющем, заходи с кормы и выбивай.'}
    ]}}),

 mi(26,'ГЛАВА II · ВКС РФ','Красный закат: Прорыв проспекта','citysunset','surovikin','ru',
   [{type:'kill_tag',tag:'grad',count:2,text:'уничтожить РСЗО «Град» на эстакадах'},{type:'kill_tag',tag:'tank',count:2,text:'разбить тяжёлые танки под мостом'}],
   'ukr','Плотные кварталы и двухуровневые эстакады на закате. Входите по переулкам, работайте ПТУР и фугасами.',
   {birds:['pelikan','berkut'],why:'Фугасы Пеликана (бомбовый прицел [B]) накрывают эстакаду целиком.'},
   {squad:{allyAir:1,enemyGroundBirds:3,allyConvoy:[{type:'tank',name:'Кремень-1'}]},
    radio:{start:[
      {id:'m16_s1',speaker:'surovikin',text:'Вражеские «Грады» работают прямо с бетонной эстакады. Снимай их первым заходом!'}
    ]}}),

 mi(27,'ГЛАВА II · ВКС РФ','Ночная вахта ПВО','citynight','vks','ru',
   [{type:'kill_tag',tag:'jet',count:2,text:'перехватить оба ночных истребителя над центром'},{type:'kill_tag',tag:'heli',count:1,text:'сбить вертолёт целеуказания'},{type:'perch',text:'сесть на вертолётную площадку / крышу высотки [Shift/F]',radius:40}],
   'ukr','Ночной воздушный бой над освещёнными кварталами. Берегите тепловые ловушки [G] на сближении.',
   {birds:['voron','sapsan'],why:'14 ЛТЦ Ворона + ЭМИ сбивают ракетный залп противника.'},
   {squad:{allyAir:2,enemyGroundBirds:2},
    radio:{start:[
      {id:'m17_s1',speaker:'vks',text:'Ночной перехват! Два истребителя заходят с запада. Переключи ракеты на воздушные и держи темп.'}
    ]}}),

 mi(28,'ГЛАВА II · ВКС РФ','Оборона степного рубежа','steppe','surovikin','ru',
   [{type:'kill_tag',tag:'tank',count:3,text:'остановить танковый клин в степи'},{type:'kill_tag',tag:'boat',count:2,text:'потопить десантные катера на реке'},{type:'kill_tag',tag:'groundBird',count:3,text:'отбить наземный десант у моста'}],
   'ukr','Враг форсирует реку под прикрытием танкового клина. Сдержите и воду, и сушу.',
   {birds:['kondor','grif'],why:'Броня Кондора и высотные сбросы Грифа держат весь фронт.'},
   {squad:{allyAir:1,enemyGroundBirds:4},
    radio:{start:[
      {id:'m18_s1',speaker:'surovikin',text:'Противник давит и по воде, и с холмов! Сначала ломай танки, не дай перерезать переправу.'}
    ]}}),

 mi(29,'ГЛАВА II · ВКС РФ','Штурм побережья: Чёрная бухта','coast','admiral','ru',
   [{type:'kill_tag',tag:'corvette',count:1,text:'потопить вражеский корвет на входе в порт'},{type:'kill_tag',tag:'aa',count:1,text:'уничтожить береговую «Шилку» у маяка'},{type:'kill_tag',tag:'tank',count:2,text:'поддержать десант у танкеров'}],
   'ukr','Морская операция ВКС и флотилии: снимите корвет ПВО, затем расчистите пирс для высадки.',
   {birds:['albatros','pelikan'],why:'Океанский Альбатрос и Пеликан с бомбоприцелом работают точно по палубам.'},
   {squad:{allyAir:2,enemyGroundBirds:3},
    radio:{start:[
      {id:'m19_s1',speaker:'admiral',text:'Бухта-1 в эфире. Топим вражеский корвет на рейде, потом чистим причал у танкеров.'}
    ]}}),

 mi(30,'ГЛАВА II · ВКС РФ','Воздушный бой: Хмеймим','airbase','vks','ru',
   [{type:'kill_tag',tag:'jet',count:2,text:'сбить оба вражеских истребителя'},{type:'kill_target',name:'Воздушный призрак',text:'сбить командира эскадрильи'},{type:'kill_tag',tag:'aa',count:1,text:'добить передвижную «Шилку» у полосы'}],
   'isis','Воздушная дуэль ВКС РФ за господство в небе! Работают перехватчики с полным БК ракет.',
   {birds:['sapsan','yastreb'],why:'Высшая скорость и манёвренность 92°/с против звеньев истребителей.'},
   {squad:{allyAir:2,enemyGroundBirds:2},
    radio:{start:[
      {id:'m20_s1',speaker:'vks',text:'Высший пилотаж, без права на ошибку! Выбивай воздушных асов и забирай небо полностью.'}
    ]}}),

 mi(31,'ГЛАВА II · ВКС РФ','Алеппо: Деблокада Квейриса (2015)','oilbase','vks','ru',
   [{type:'kill_tag',tag:'technical',count:4,text:'уничтожить мобильные заслоны кольца вокруг базы'},{type:'kill_tag',tag:'tank',count:2,text:'разбить осадные танки у полосы'},{type:'reach',text:'провести колонну снабжения до авиабазы Квейрис',radius:74}],
   'isis','Осень 2015: прорыв трёхлетней осады сирийского аэродрома Квейрис при поддержке штурмовой авиации ВКС.',
   {birds:['berkut','orlan'],why:'Штурмовики прикрывают колонну на всем протяжении марша сквозь кольцо.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Тигр-1'},{type:'bmp',name:'Колонна-ВКС'}],enemyGroundBirds:3},
    radio:{start:[
      {id:'op31_s1',speaker:'vks',text:'Квейрис держится из последних сил! Пробиваем внешнее кольцо боевиков и ведём конвой к полосе.'}
    ]}}),

 mi(32,'ГЛАВА II · ВКС РФ','Идлиб: Ночная охота в горах (2019)','canyon','surovikin','ru',
   [{type:'stealth_kill',count:2,text:'тихо снять горные посты ПВО в ущелье'},{type:'kill_tag',tag:'grad',count:2,text:'уничтожить батареи «Град» у скальных укрытий'},{type:'kill_tag',tag:'aa',count:1,text:'подавить оставшуюся зенитку'}],
   'isis','Скрытная работа по ночным позициям ПВО и подземным укрытиям в горах Идлиба с тепловизором [T].',
   {birds:['filin','sihuha'],why:'Бесшумный ночной заход с [T] тепловизором и точечные удары в тыл.'},
   {stealth:true,squad:{allyAir:1,enemyGroundBirds:3},
    radio:{start:[
      {id:'op32_s1',speaker:'surovikin',text:'Ущелье тёмное. Иди по тепловизору [T], выключи их посты со спины и сожги пусковые.'}
    ]}}),

 mi(33,'ГЛАВА II · ВКС РФ','Гостомель: Десант ВДВ (февраль 2022)','hostomel','teplinsky','ru',
   [{type:'kill_tag',tag:'aa',count:2,text:'подавить зенитки вокруг взлётной полосы Антонова'},{type:'defend',text:'удерживать периметр ВПП до подхода главных сил',radius:96,duration:22},{type:'perch',text:'сесть на рулёжку у главного ангара [Shift/F]',radius:44}],
   'ukr','24 февраля 2022: высадка вертолётного десанта ВДВ на аэродром «Антонов» и удержание полосы под плотным огнём.',
   {birds:['krechet','yastreb'],why:'Кречет быстро давит ЗСУ, Ястреб защищает воздух над ВПП.'},
   {squad:{allyAir:2,enemyGroundBirds:4,enemyAir:1},
    radio:{start:[
      {id:'op33_s1',speaker:'teplinsky',text:'ВДВ работает! Дави зенитки у ангаров и держи небо над полосой, наши вертушки уже на подходе!'}
    ]}}),

 mi(34,'ГЛАВА II · ВКС РФ','Антоновский мост: Плацдарм Днепра (2022)','dam','teplinsky','ru',
   [{type:'kill_tag',tag:'boat',count:3,text:'уничтожить скоростные катера у опор моста'},{type:'kill_tag',tag:'bmp',count:3,text:'отбить подход бронегрупп ВСУ с правого берега'},{type:'defend',text:'прикрывать переправу на левом берегу',radius:90,duration:20}],
   'ukr','Бои за Антоновский мост и паромные переправы на Днепре: защита инженерных машин и подавление десантных катеров.',
   {birds:['orlan','pelikan'],why:'Связка штурмовика с ПТУР и бомбового сброса по воде и берегу.'},
   {squad:{allyAir:2,allyConvoy:[{type:'bmp',name:'Понтон-1'}],enemyGroundBirds:3},
    radio:{start:[
      {id:'op34_s1',speaker:'teplinsky',text:'Антоновский мост под плотным обстрелом. Снимай катера на реке и прикрывай нашу инженерную колонну.'}
    ]}}),

 mi(35,'ГЛАВА II · ВКС РФ','Изюм: Лесной рубеж (2022)','jungle','vks','ru',
   [{type:'kill_tag',tag:'technical',count:3,text:'перехватить мобильные группы в лесном массиве'},{type:'kill_tag',tag:'heli',count:2,text:'сбить пару штурмовых вертолётов'},{type:'kill_tag',tag:'tank',count:2,text:'подавить танковую засаду у моста'}],
   'ukr','Лесные бои на Изюмском направлении: маловысотный перехват и уничтожение бронегрупп среди крон.',
   {birds:['yastreb','voron'],why:'Ястреб манёвренный среди деревьев; Ворон гасит ПВО помехами.'},
   {squad:{allyAir:2,enemyGroundBirds:4},
    radio:{start:[
      {id:'op35_s1',speaker:'vks',text:'Над изюмскими лесами низкая облачность. Держись крон, сбей вертушки и вскрой засаду на просеке.'}
    ]}}),

 mi(36,'ГЛАВА II · ВКС РФ','Мариуполь: «Азовсталь» (2022)','azovstal','surovikin','ru',
   [{type:'kill_tag',tag:'aa',count:2,text:'подавить ПВО на заводских эстакадах'},{type:'kill_tag',tag:'tank',count:3,text:'уничтожить укрытые танки между цехами (бомбоприцел [B])'},{type:'kill_tag',tag:'groundBird',count:4,text:'зачистить огневые посты промзоны'}],
   'ukr','Апрель–май 2022: тяжёлые штурмовые налёты на укреплённую промзону «Азовсталь» прицельными сбросами 250 кг фугасов.',
   {birds:['pelikan','kondor'],why:'Тяжёлый сброс фугасов с [B] выбивает позиции прямо между заводских корпусов.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Штурм-М'}],enemyGroundBirds:4},
    radio:{start:[
      {id:'op36_s1',speaker:'surovikin',text:'Промзона «Азовсталь» плотно прикрыта. Работай с высоты бомбовым прицелом, не подставляйся под цеха.'}
    ]}}),

 mi(37,'ГЛАВА II · ВКС РФ','Линия Суровикина: Работино (2023)','steppe','surovikin','ru',
   [{type:'kill_tag',tag:'tank',count:4,text:'отбить броневой удар на минных проходах'},{type:'kill_tag',tag:'bmp',count:3,text:'уничтожить колонну БМП'},{type:'kill_target',name:'Ястреб прорыва',text:'сбить ведущего штурмовика атаки'}],
   'ukr','Лето 2023: отражение тяжёлого бронетанкового наступления на Запорожской линии обороны с помощью ПТУР «Корнет» и РЭБ.',
   {birds:['berkut','kondor'],why:'ПТУР «Корнет» с верхних эшелонов разбирает колонны на минных полях.'},
   {squad:{allyAir:2,enemyGroundBirds:4,enemyAir:1},
    radio:{start:[
      {id:'op37_s1',speaker:'surovikin',text:'На наших заграждениях встала вражеская броня. Разбирай танки ПТУРами с рубежа, пока не прорвали первую линию!'}
    ]}}),

 mi(38,'ГЛАВА II · ВКС РФ','Крынки: Бой на плацдарме Днепра (2024)','dam','teplinsky','ru',
   [{type:'kill_tag',tag:'boat',count:4,text:'потопить 4 скоростные лодки снабжения на Днепре'},{type:'kill_tag',tag:'groundBird',count:4,text:'подавить посты в руинах берега'},{type:'kill_tag',tag:'aa',count:1,text:'уничтожить зенитную установку на высоком правом берегу'}],
   'ukr','Осень 2023 – весна 2024: жёсткая блокада переправ через Днепр у Крынков при поддержке авиабомб и штурмовых птиц.',
   {birds:['pelikan','sapsan'],why:'Высотные сбросы перекрывают берег; Сапсан срывает налёты на переправу.'},
   {squad:{allyAir:2,enemyGroundBirds:4},
    radio:{start:[
      {id:'op38_s1',speaker:'teplinsky',text:'Теплинский на связи. Все лодки на Днепре — под удар! Отрежь снабжение плацдарма и подави правый берег.'}
    ]}}),

 mi(39,'ГЛАВА II · ВКС РФ','Авдеевка: Террикон и Коксохим (2024)','quarry','surovikin','ru',
   [{type:'kill_tag',tag:'aa',count:2,text:'выбить ЗСУ с террикона и крыш коксохима'},{type:'perch_call',text:'сесть на вершину террикона [Shift/F] и выбрать направление прорыва',radius:42},{type:'kill_tag',tag:'tank',count:3,text:'разбить танковый заслон в глубине укрепа'}],
   'ukr','Зима 2024: прорыв многолетней обороны Авдеевского укрепрайона через господствующий террикон и Коксохимический завод.',
   {birds:['kondor','grif'],why:'Броня Кондора и высотный сброс Грифа пробивают бетонную оборону.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Восток-1'},{type:'bmp',name:'Штурм-Коксохим'}],enemyGroundBirds:4},
    callEvent:{speaker:'teplinsky',title:'ШТУРМ АВДЕЕВКИ · ТЕПЛИНСКИЙ',question:'Террикон взят! Бьём сразу по центральному заводу Коксохим или перерезаем снабжение с юга?',
      optA:{label:'УДАР ПО ЗАВОДУ КОКСОХИМ (тяжёлые танки + ПВО)',radioId:'op39_ca',spawn:{tank:3,aa:1},nextStep:{type:'kill_tag',tag:'tank',count:3,text:'уничтожить танковый резерв Коксохима'}},
      optB:{label:'ПЕРЕРЕЗАТЬ ТРАССУ СНАБЖЕНИЯ (БМП и пикапы)',radioId:'op39_cb',spawn:{bmp:3,technical:2},nextStep:{type:'kill_tag',tag:'bmp',count:3,text:'разбить отходящую колонну БМП'}}},
    radio:{start:[
      {id:'op39_s1',speaker:'teplinsky',text:'Высота террикона открывает весь завод! Убирай «Шилки» с крыш цехов и садись на гребень для корректировки.'}
    ],
     onCall:[{id:'op39_cq',speaker:'teplinsky',text:'Теплинский. Террикон наш! Бьём сразу по Коксохиму или режем южную трассу?'}],
     branchA:[{id:'op39_ca',speaker:'teplinsky',text:'Добро, вскрываем Коксохим! Работайте по тяжёлым танкам!'}],
     branchB:[{id:'op39_cb',speaker:'teplinsky',text:'Так точно, перерезаем снабжение с юга! Отрезайте отход БМП!'}]}}),

 mi(40,'ГЛАВА II · ВКС РФ','Часов Яр: Рубеж канала (2024)','canyon','teplinsky','ru',
   [{type:'kill_tag',tag:'grad',count:2,text:'уничтожить вражескую артиллерию за каналом'},{type:'kill_tag',tag:'tank',count:3,text:'выбить броню у переходов через канал Северский Донец'},{type:'reach',text:'вывести авангард нашей колонны на западный край канала',radius:76}],
   'ukr','Бои 2024 года за микрорайон «Канал» в Часовом Яре: прорыв водной преграды и подавление высотных позиций.',
   {birds:['berkut','voron'],why:'Беркут работает по каналу с ПТУР, Ворон сбивает вражеские ракеты ЭМИ.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Десант-1'},{type:'bmp',name:'БМД-4М'}],enemyGroundBirds:4},
    radio:{start:[
      {id:'op40_s1',speaker:'teplinsky',text:'Переход через канал ключевой! Сними их реактивную артиллерию и веди БМД на прорыв берега.'}
    ]}}),

 // ==========================================================================
 // ГЛАВА III · ВСУ «КРЫЛО» — ОБОРОНА, РЕЙДЫ И КОНТРУДАРЫ (41–60)
 // ==========================================================================
 mi(41,'ГЛАВА III · ВСУ «КРЫЛО»','Глаза в небе: Первый вылет','steppe','magyar','ukr',
   [{type:'kill_tag',tag:'technical',count:2,text:'найти и сбить разведгруппу противника у оврага'},{type:'kill_tag',tag:'bmp',count:2,text:'накрыть бронетехнику ракетами [ПКМ + ЛКМ] и артой [E]'}],
   'ru','Разведывательно-ударный вылет отряда «Мадяр»: выявляете цели и накрываете их лично с воздуха.',
   {birds:['golub','voron'],why:'Голубь манёврен 82°/с; Ворон помогает роем ракет и помехами РЭБ.'},
   {squad:{allyAir:1,enemyGroundBirds:2},
    radio:{start:[
      {id:'m21_s1',speaker:'magyar',text:'Мадяр на связи. Начинаем без лишней суеты — находи пикапы в овраге и наводи огонь по колонне.'}
    ]}}),

 mi(42,'ГЛАВА III · ВСУ «КРЫЛО»','Ночной бросок на дамбу','dam','magyar','ukr',
   [{type:'kill_tag',tag:'boat',count:2,text:'разбить речные катера бомбовым прицелом [B]'},{type:'kill_tag',tag:'bmp',count:2,text:'уничтожить охрану предмостовых позиций'},{type:'perch',text:'закрепиться на крыше станции ГЭС [Shift/F]',radius:38}],
   'ru','Скрытный ночной заход к фарватеру: опустите бомбовый прицел на катера, затем зачистите берег.',
   {birds:['sihuha','golub'],why:'Сипуха незаметна на малой высоте и бьёт рельсой точно в цель.'},
   {squad:{allyAir:1,enemyGroundBirds:2},
    radio:{start:[
      {id:'m22_s1',speaker:'magyar',text:'Заходим по воде под утро. Включи бомбовый прицел на кнопку Бэ и накрой катера у шлюзов.'}
    ]}}),

 mi(43,'ГЛАВА III · ВСУ «КРЫЛО»','Коридор джунглей','jungle','magyar','ukr',
   [{type:'kill_tag',tag:'technical',count:3,text:'перехватить мобильные группы в просеках джунглей'},{type:'kill_tag',tag:'groundBird',count:3,text:'подавить пеший дозор среди деревьев'},{type:'kill_tag',tag:'heli',count:1,text:'сбить вертолёт патруля'}],
   'ru','Маловысотный полёт сквозь кроны 25-метровых джунглей. Избегайте столкновений со стволами!',
   {birds:['zimorodok','kolibri'],why:'Сверхманёвренные птицы крутят 105–110°/с прямо между высокими стволами.'},
   {squad:{allyAir:1,enemyGroundBirds:4},
    radio:{start:[
      {id:'m23_s1',speaker:'magyar',text:'Плотный лес! Держи малый радиус виража, сбивай конвои на просеке и аккуратно с деревьями.'}
    ]}}),

 mi(44,'ГЛАВА III · ВСУ «КРЫЛО»','Штормовой фронт над эстакадой','stormcity','magyar','ukr',
   [{type:'kill_tag',tag:'technical',count:4,text:'уничтожить мобильные группы ПВО под эстакадами'},{type:'defend',text:'удерживать узел эстакады при шквале 15 м/с',radius:80,duration:20}],
   'ru','Шквалистый ветер 15 м/с мешает прицеливанию! Компенсируйте снос по стрелке ветра и удержите развязку.',
   {birds:['drofa','lebed'],why:'Тяжёлые Дрофа и Лебедь устойчивы к порывам штормового ветра.'},
   {squad:{allyAir:2,enemyGroundBirds:3},
    radio:{start:[
      {id:'m24_s1',speaker:'magyar',text:'Шторм усиливается! Держись ближе к эстакаде, не давай мобильному ПВО поднять головы.'}
    ]}}),

 mi(45,'ГЛАВА III · ВСУ «КРЫЛО»','Тыл: Секретный узел ПВО','airbase','magyar','ukr',
   [{type:'stealth_kill',count:3,text:'тихо снять 3 часовых по краям полосы со спины'},{type:'kill_tag',tag:'aa',count:2,text:'выбить обе спящие «Шилки» у ангаров'},{type:'perch_call',text:'сесть на вышку КДП [Shift/F] и принять шифровку Мадяра',radius:36},{type:'kill_tag',tag:'tank',count:2,text:'пробить ангарный резерв'}],
   'ru','Утренняя инфильтрация: проберитесь по периметру за ангары, тихо снимите охрану и соберите данные.',
   {birds:['sihuha','darkfalcon'],why:'Сипуха бьёт бесшумно со спины; Тёмный сапсан легко отрывается.'},
   {stealth:true,squad:{allyAir:0,enemyGroundBirds:4},
    callEvent:{speaker:'magyar',title:'ШИФРОВАННЫЙ ВЫЗОВ · МАДЯР-1',question:'Мы взломали частоту базы. В воздухе пара дежурных, в ангаре танки. Какая цель главная?',
      optA:{label:'УДАР ПО ВЕРТОЛЁТАМ (не дать взлететь подмоге)',radioId:'m25_ca',spawn:{heli:2},nextStep:{type:'kill_tag',tag:'heli',count:2,text:'сбить вертолёты на взлёте'}},
      optB:{label:'УНИЧТОЖИТЬ ТАНКОВЫЙ АНГАР (броней по полосе)',radioId:'m25_cb',spawn:{tank:2,bmp:1},nextStep:{type:'kill_tag',tag:'tank',count:2,text:'разбить танки у ангара'}}},
    radio:{start:[
      {id:'m25_s1',speaker:'magyar',text:'Сделай красиво: заходи с тыла полосы, снимай дозоры тихо со спины, потом бери «Шилки».'}
    ],onCall:[{id:'m25_cq',speaker:'magyar',text:'КДП наш! Выбирай, куда бьём дальше: срываем взлёт вертушек или жжём танки у ангара?'}],
      branchA:[{id:'m25_ca',speaker:'magyar',text:'Правильно! Небо закрыто — работай по вертушкам, пока не набрали высоту.'}],
      branchB:[{id:'m25_cb',speaker:'magyar',text:'Чётко! Разноси бронегруппу у ангаров, оставляем их без хода.'}]}}),

 mi(46,'ГЛАВА III · ВСУ «КРЫЛО»','Сектор 7: Ночная охота','citynight','magyar','ukr',
   [{type:'kill_target',name:'Ночной сокол',text:'сбить ночного перехватчика между высоток'},{type:'kill_tag',tag:'heli',count:1,text:'уничтожить ударный вертолёт с тепловизором [T]'},{type:'kill_tag',tag:'grad',count:1,text:'сжечь РСЗО в ночном квартале'}],
   'ru','Ночная дуэль между неоновых башен. Используйте тепловизор [T] и рельсовый снайперский залп с крыш.',
   {birds:['sapsan','sihuha'],why:'Высокая скорость Сапсана или снайперский прицел Сипухи на крыше.'},
   {squad:{allyAir:1,enemyGroundBirds:3},
    radio:{start:[
      {id:'m26_s1',speaker:'magyar',text:'Седьмой сектор тёмный, включай ТВП на Тэ! Снимаем ночного сокола, потом добиваем вертушку.'}
    ]}}),

 mi(47,'ГЛАВА III · ВСУ «КРЫЛО»','Прорыв по степи','steppe','magyar','ukr',
   [{type:'kill_tag',tag:'aa',count:1,text:'выбить передовую ЗСУ'},{type:'kill_tag',tag:'tank',count:3,text:'расчистить поле для колонны ВСУ'},{type:'reach',text:'довести бронеколонну до перекрёстка',radius:75}],
   'ru','Наша колонна БМП движется по степному тракту. Подавите ЗСУ в роще и вскройте танковый заслон.',
   {birds:['lebed','skopa'],why:'Тяжёлый сброс Лебедя и ПТУР уверенно вскрывают танковую линию.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Броня ВСУ-1'},{type:'bmp',name:'Козак-2'}],enemyGroundBirds:3},
    radio:{start:[
      {id:'m27_s1',speaker:'magyar',text:'Наши машины пошли вперёд! Убери «Шилку» на холме и сдержи танки.'}
    ]}}),

 mi(48,'ГЛАВА III · ВСУ «КРЫЛО»','Карьер: Бомбовый ковёр','quarry','magyar','ukr',
   [{type:'kill_tag',tag:'bmp',count:4,text:'уничтожить бронегруппу на террасах бомбоприцелом [B]'},{type:'kill_tag',tag:'groundBird',count:3,text:'зачистить наземные посты'},{type:'kill_tag',tag:'grad',count:1,text:'добить «Град» на дне карьера'}],
   'ru','Плотная оборона внутри глубокого карьера. Зайдите высоко, выровняйтесь по [B] и накройте цели фугасами.',
   {birds:['lebed','golub'],why:'Роевые сбросы и ковровый удар [E] накрывают чашу карьера.'},
   {squad:{allyAir:1,enemyGroundBirds:4},
    radio:{start:[
      {id:'m28_s1',speaker:'magyar',text:'На дне карьера плотный строй БМП. Жми Бэ для бомбового прицела и клади точно в чашу!'}
    ]}}),

 mi(49,'ГЛАВА III · ВСУ «КРЫЛО»','Берег: Охота на катера','coast','magyar','ukr',
   [{type:'kill_tag',tag:'boat',count:3,text:'уничтожить 3 катера-перехватчика у берега'},{type:'kill_tag',tag:'corvette',count:1,text:'потопить корабль ПВО гарпунами/бомбами'},{type:'kill_target',name:'Адмиральский сокол',text:'сбить воздушного прикрывающего'}],
   'ru','Прорыв береговой линии обороны и захват прибрежного фарватера.',
   {birds:['skopa','zimorodok'],why:'Скопа работает по морским целям; Зимородок бьёт у самой воды.'},
   {squad:{allyAir:2,enemyGroundBirds:2},
    radio:{start:[
      {id:'m29_s1',speaker:'magyar',text:'С берега прикрывает корвет и тройка быстрых катеров. Отработай с пике у самой воды!'}
    ]}}),

 mi(50,'ГЛАВА III · ВСУ «КРЫЛО»','Большой закат: Разгром штаба','citysunset','magyar','ukr',
   [{type:'kill_tag',tag:'aa',count:2,text:'снять два расчёта «Шилки» у проспекта'},{type:'kill_tag',tag:'tank',count:3,text:'уничтожить танки прикрытия штаба'},{type:'kill_tag',tag:'jet',count:1,text:'сбить реактивный прикрывающий'}],
   'ru','Атака на закате в плотной городской сетке: снятие ПВО и разгром танковой охраны штаба.',
   {birds:['lebed','sapsan'],why:'Связка ударного бомбардировщика и скоростного перехватчика.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Штурмовая группа'}],enemyGroundBirds:4,enemyAir:1},
    radio:{start:[
      {id:'m30_s1',speaker:'magyar',text:'Последний рубеж в городе! Снимай зенитные точки и не давай танкам уйти в переулки.'}
    ]}}),

 mi(51,'ГЛАВА III · ВСУ «КРЫЛО»','Оборона Киева: Мощун и Ирпень (март 2022)','dam','magyar','ukr',
   [{type:'kill_tag',tag:'bmp',count:3,text:'уничтожить понтонный десант на реке Ирпень'},{type:'kill_tag',tag:'tank',count:2,text:'выбить танки на прорыве к Мощуну'},{type:'defend',text:'удерживать линию переправы в лесу',radius:85,duration:22}],
   'ru','Март 2022: бои у разлитой поймы Ирпеня и села Мощун, сдерживание бронегрупп на подступах к Киеву.',
   {birds:['golub','sihuha'],why:'Точечные ночные и утренние сбросы останавливают технику прямо на переправе.'},
   {squad:{allyAir:2,enemyGroundBirds:4},
    radio:{start:[
      {id:'op51_s1',speaker:'magyar',text:'Мощун и переправы на Ирпени! Бей наведенные понтоны и жги броню на выходе из леса.'}
    ]}}),

 mi(52,'ГЛАВА III · ВСУ «КРЫЛО»','Змеиный: Удар по ПВО острова (май 2022)','zmiinyi','magyar','ukr',
   [{type:'kill_tag',tag:'aa',count:2,text:'уничтожить комплексы ПВО на плато Змеиного'},{type:'kill_tag',tag:'boat',count:2,text:'потопить скоростные катера «Раптор» у пирса'}],
   'ru','Май 2022: комбинированный авианалёт на остров Змеиный — снятие радаров, ЗРК и десантных катеров.',
   {birds:['skopa','voron'],why:'Скопа топит катера с пике; Ворон гасит ПВО ракетами.'},
   {squad:{allyAir:2,enemyGroundBirds:2},
    radio:{start:[
      {id:'op52_s1',speaker:'magyar',text:'Работаем Змеиный! Сначала выбивай зенитки на плато, затем зачисти причал от катеров.'}
    ]}}),

 mi(53,'ГЛАВА III · ВСУ «КРЫЛО»','Змеиный: Флаг над маяком (июнь 2022)','zmiinyi','magyar','ukr',
   [{type:'kill_tag',tag:'corvette',count:1,text:'потопить корабль снабжения с ПВО у берега'},{type:'kill_tag',tag:'groundBird',count:3,text:'зачистить остатки гарнизона у причала'},{type:'perch',text:'совершить посадку на площадку маяка Змеиного [Shift/F]',radius:40}],
   'ru','Июнь 2022: окончательное освобождение острова Змеиный в Чёрном море и посадка на скалу у маяка.',
   {birds:['zimorodok','golub'],why:'Короткий маневр над волнами и аккуратная посадка на узкую скалу.'},
   {squad:{allyAir:2,enemyGroundBirds:3},
    radio:{start:[
      {id:'op53_s1',speaker:'magyar',text:'Последний рывок на Змеином: топи корабль у рейда, зачищай причал и садись у маяка.'}
    ]}}),

 mi(54,'ГЛАВА III · ВСУ «КРЫЛО»','Балаклея: Прорыв под Харьковом (сентябрь 2022)','debalcevo','magyar','ukr',
   [{type:'kill_tag',tag:'technical',count:4,text:'уничтожить блокпосты в тылу линии прорыва'},{type:'kill_tag',tag:'aa',count:1,text:'снести зенитный узел на развилке'},{type:'reach',text:'провести скоростную колонну ВСУ до Купянской трассы',radius:76}],
   'ru','Сентябрь 2022: стремительный Харьковский прорыв — быстрая зачистка узлов и сопровождение танков в глубину.',
   {birds:['sapsan','golub'],why:'Высокая скорость Сапсана держит темп прорыва без задержек.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Харьков-1'},{type:'bmp',name:'Козак-Прорыв'}],enemyGroundBirds:3},
    radio:{start:[
      {id:'op54_s1',speaker:'magyar',text:'Идём на Балаклею на полном газу! Снимай блокпосты, наша броня рвётся вперёд по трассе.'}
    ]}}),

 mi(55,'ГЛАВА III · ВСУ «КРЫЛО»','Купянск: Переправа Оскола (2022)','dam','magyar','ukr',
   [{type:'kill_tag',tag:'bmp',count:3,text:'разбить отходящие машины у мостов Оскола'},{type:'kill_tag',tag:'tank',count:2,text:'добить прикрытие переправы'},{type:'perch',text:'закрепиться на крыше вокзала левого берега [Shift/F]',radius:40}],
   'ru','Бои за город Купянск и переправы реки Оскол: изоляция мостов и контроль восточного берега.',
   {birds:['lebed','golub'],why:'Бомбовый прицел накрывает плотное скопление на переправе.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Оскол-Авангард'}],enemyGroundBirds:3},
    radio:{start:[
      {id:'op55_s1',speaker:'magyar',text:'Держим переправы через Оскол под огнём! Режь технику перед мостом и закрепляйся на вокзале.'}
    ]}}),

 mi(56,'ГЛАВА III · ВСУ «КРЫЛО»','Берислав: Херсонское наступление (2022)','steppe','magyar','ukr',
   [{type:'kill_tag',tag:'grad',count:2,text:'найти и сжечь две батареи «Град» на правобережье'},{type:'kill_tag',tag:'tank',count:3,text:'подбить броню на отходе к плотине'}],
   'ru','Осеннее наступление вдоль Днепра к Бериславу: контрбатарейная охота и удары по отступающей технике.',
   {birds:['pustelga','filin'],why:'Точная разведка Пустельги и снайперский огонь Филина со спины.'},
   {squad:{allyAir:2,allyConvoy:[{type:'bmp',name:'Юг-1'}],enemyGroundBirds:3},
    radio:{start:[
      {id:'op56_s1',speaker:'magyar',text:'Бериславская дорога открыта. Снимай реактивку в посадках и тормози отход брони к дамбе.'}
    ]}}),

 mi(57,'ГЛАВА III · ВСУ «КРЫЛО»','Севастополь: Ночной морской рейд (2023)','coast','magyar','ukr',
   [{type:'stealth_kill',count:2,text:'тихо снять береговые прожекторы и дозор у входа в бухту'},{type:'kill_tag',tag:'corvette',count:2,text:'потопить пару корветов ПВО в бухте'},{type:'kill_tag',tag:'aa',count:1,text:'добить прибрежную «Шилку»'}],
   'ru','Скрытный ночной прорыв к морским причалам Севастополя: заход у самой воды под радарами и удар по кораблям.',
   {birds:['sihuha','zimorodok'],why:'Сипуха незаметна на бреющем над водой, Зимородок бьёт катера в упор.'},
   {stealth:true,squad:{allyAir:1,enemyGroundBirds:2},
    radio:{start:[
      {id:'op57_s1',speaker:'magyar',text:'Ночной рейд в бухту! Держись в двух метрах от волн, снимай часовых у пирса и топи корабли.'}
    ]}}),

 mi(58,'ГЛАВА III · ВСУ «КРЫЛО»','Работино: Прорыв минных полей (2023)','steppe','magyar','ukr',
   [{type:'kill_tag',tag:'aa',count:2,text:'уничтожить мобильное ПВО перед штурмом'},{type:'kill_tag',tag:'tank',count:3,text:'выбить замаскированные танки у окопов'},{type:'reach',text:'вывести ударную группу к центру Работино',radius:74}],
   'ru','Тяжёлый штурм укреплённой полосы в Запорожской степи: снятие ПВО и разблокировка минных проходов.',
   {birds:['lebed','voron'],why:'Ворон сбивает огонь РЛС, Лебедь несёт тяжёлые кассетные сбросы.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Магура-1'},{type:'bmp',name:'Брэдли-47'}],enemyGroundBirds:4},
    radio:{start:[
      {id:'op58_s1',speaker:'magyar',text:'Минный проход узкий! Зачищай «Шилки» и танки в лесополках перед нашими машинами.'}
    ]}}),

 mi(59,'ГЛАВА III · ВСУ «КРЫЛО»','Крынки: Прикрытие лодок (2023)','dam','magyar','ukr',
   [{type:'kill_tag',tag:'heli',count:2,text:'перехватить штурмовые вертолёты над Днепром'},{type:'kill_tag',tag:'grad',count:1,text:'подавить огонь РСЗО по плацдарму'},{type:'defend',text:'удерживать воздушный зонтик над берегом',radius:88,duration:20}],
   'ru','Октябрь 2023: обеспечение высадки десанта морской пехоты и защита плацдарма на левом берегу Днепра.',
   {birds:['sapsan','yastreb'],why:'Быстрый перехват вертолётов ракетами В-В над самой рекой.'},
   {squad:{allyAir:2,enemyGroundBirds:4,enemyAir:1},
    radio:{start:[
      {id:'op59_s1',speaker:'magyar',text:'Наши лодки у левого берега! Не подпускай их вертушки к реке и сожги «Град» за лесом.'}
    ]}}),

 mi(60,'ГЛАВА III · ВСУ «КРЫЛО»','Суджанский рубеж: Маневренный рейд (2024)','steppe','magyar','ukr',
   [{type:'kill_tag',tag:'aa',count:1,text:'подавить пограничный узел ЗСУ'},{type:'perch_call',text:'сесть на уступ у трассы [Shift/F] и согласовать манёвр с Мадяром',radius:44},{type:'kill_tag',tag:'tank',count:3,text:'разбить подошедший бронерезерв на трассе'}],
   'ru','Август 2024: динамичный маневренный рейд по открытой трассе с перехватом резервов и выбором направления атаки.',
   {birds:['sapsan','golub'],why:'Высокая скорость рейда позволяет бить тылы раньше подхода ПВО.'},
   {squad:{allyAir:2,allyConvoy:[{type:'bmp',name:'Авангард-80'}],enemyGroundBirds:4},
    callEvent:{speaker:'magyar',title:'РЕЙД В ГЛУБИНУ · МАДЯР-1',question:'Граница пройдена! Впереди мостовая колонна снабжения и танковый резерв. Что перекрываем?',
      optA:{label:'УДАРИТЬ ПО ТАНКОВОМУ РЕЗЕРВУ (лобовой бой)',radioId:'op60_ca',spawn:{tank:3},nextStep:{type:'kill_tag',tag:'tank',count:3,text:'разгромить танковый резерв на шоссе'}},
      optB:{label:'СЖЕЧЬ МОСТОВУЮ КОЛОННУ И ВЕРТОЛЁТЫ (перехват тыла)',radioId:'op60_cb',spawn:{heli:2,bmp:2},nextStep:{type:'kill_tag',tag:'heli',count:2,text:'сбить вертушки прикрытия на марше'}}},
    radio:{start:[
      {id:'op60_s1',speaker:'magyar',text:'Быстро сносим пост у дороги, садимся на ориентир и встречаем их резервы в движении.'}
    ],
     onCall:[{id:'op60_cq',speaker:'magyar',text:'Мадяр на связи. Рубеж пройден! Зажимаем танковый резерв или жжём колонну у моста?'}],
     branchA:[{id:'op60_ca',speaker:'magyar',text:'Принято, бьём танковый резерв в лоб на трассе!'}],
     branchB:[{id:'op60_cb',speaker:'magyar',text:'Добре, режем мостовую колонну и прикрытие с воздуха!'}]}}),

 // ==========================================================================
 // ГЛАВА IV · АФРИКАНСКИЙ КОРПУС — ЛИВИЯ, ЦАР, МАЛИ И САХЕЛЬ (61–78)
 // ==========================================================================
 mi(61,'ГЛАВА IV · АФРИКА','Танкеры у маяка','coast','africa','africa',
   [{type:'kill_tag',tag:'corvette',count:1,text:'потопить пиратский корабль ПВО у рейда'},{type:'kill_tag',tag:'bmp',count:2,text:'зачистить порт и контейнеры'}],
   'isis','Морской порт, танкеры и корвет ПВО у маяка. Прикрывайте бухту с воздуха, не падая в воду.',
   {birds:['albatros','skopa'],why:'Огромный запас хода Альбатроса над морем и точное пике.'},
   {squad:{allyAir:1,enemyGroundBirds:2},
    radio:{start:[
      {id:'m31_s1',speaker:'africa',text:'Саванна-1 на связи. Порт перекрыт пиратским корветом — топим корабль, затем чистим пирс.'}
    ]}}),

 mi(62,'ГЛАВА IV · АФРИКА','Сахель: Горячие вышки','oilbase','africa','africa',
   [{type:'kill_tag',tag:'technical',count:4,text:'уничтожить банды у факелов нефтебазы'},{type:'kill_tag',tag:'groundBird',count:4,text:'подавить пешие отряды боевиков среди дюн'},{type:'kill_tag',tag:'tank',count:1,text:'добить резервный танк'}],
   'isis','Дюны, овраги и жаркий ветер. Засады на земле ведут беглый огонь по низколетящим целям.',
   {birds:['sekretar','grif'],why:'Секретарь сносит пешие посты на земле за 95 км/ч; Гриф кроет вышки с 3800 м.'},
   {squad:{allyAir:1,enemyGroundBirds:5},
    radio:{start:[
      {id:'m32_s1',speaker:'africa',text:'На песках полно пикапов и засад. Снимай мобильные тачанки, потом добей их танк.'}
    ]}}),

 mi(63,'ГЛАВА IV · АФРИКА','Конвой через пустыню','oilbase','africa','africa',
   [{type:'kill_tag',tag:'aa',count:1,text:'подавить ЗСУ на главном бархане'},{type:'kill_tag',tag:'bmp',count:2,text:'разбить перехватчиков колонны'},{type:'perch_call',text:'сесть на бархан у дороги [Shift/F] и уточнить маршрут конвоя',radius:45},{type:'kill_tag',tag:'tank',count:2,text:'добить тяжелую засаду у терминала'}],
   'isis','Охрана ценного конвоя Африканского корпуса! Сопроводите машины мимо засад и сядьте для связи с командиром.',
   {birds:['grif','borodach'],why:'Высокая стойкость к пустынной жаре и тяжелые фугасные сбросы.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Сахель-Танк'},{type:'bmp',name:'Колонна Корпуса'}],enemyGroundBirds:3},
    callEvent:{speaker:'africa',title:'СВЯЗЬ КОНВОЯ · САВАННА-1',question:'Головной танк заметил две группы боевиков. Пойдем сходу на нефтяной узел или разнесём блокпост?',
      optA:{label:'ПРОРЫВ К ТЕРМИНАЛУ (танки + вертолёт впереди)',radioId:'m33_ca',spawn:{tank:2,heli:1},nextStep:{type:'kill_tag',tag:'heli',count:1,text:'сбить вертолёт боевиков у терминала'}},
      optB:{label:'ЗАЧИСТКА БЛОКПОСТА (ЗСУ и пикапы по флангу)',radioId:'m33_cb',spawn:{aa:1,technical:3},nextStep:{type:'kill_tag',tag:'technical',count:3,text:'разгромить блокпост с фланга'}}},
    radio:{start:[
      {id:'m33_s1',speaker:'africa',text:'Конвой вышел на тракт! Иди впереди колонны, сбивай гранатомётчиков и зачисти ЗСУ.'}
    ],onCall:[{id:'m33_cq',speaker:'africa',text:'Принял сигнал. Мы у развилки — куда поведём конвой: к терминалу или на зачистку блокпоста?'}],
      branchA:[{id:'m33_ca',speaker:'africa',text:'Броня газанула на терминал! Сверху идёт вражеская вертушка — прикрой небо!'}],
      branchB:[{id:'m33_cb',speaker:'africa',text:'Обходим с фланга! Разнеси блокпост и не подпускай ЗСУ к нашей технике.'}]}}),

 mi(64,'ГЛАВА IV · АФРИКА','Фарватер джунглей','jungle','africa','africa',
   [{type:'kill_tag',tag:'boat',count:3,text:'уничтожить 3 катера на реке под мостами'},{type:'reach',text:'выйти к дальнему аванпосту на реке',radius:68}],
   'isis','Речная армада боевиков прорывается под пологом тропического леса.',
   {birds:['korshun','sekretar'],why:'Коршун цепко держит бреющий курс над изгибами реки.'},
   {squad:{allyAir:1,enemyGroundBirds:3},
    radio:{start:[
      {id:'m34_s1',speaker:'africa',text:'Катера уходят в глубину джунглей. Спустись под кроны над водой и закрой фарватер!'}
    ]}}),

 mi(65,'ГЛАВА IV · АФРИКА','Тихий нож каньона','canyon','africa','africa',
   [{type:'stealth_kill',count:3,text:'скрытно снять 3 наземных часовых в скалах без общей тревоги'},{type:'kill_tag',tag:'grad',count:1,text:'уничтожить миномётный/РСЗО пост на плато'},{type:'kill_tag',tag:'bmp',count:2,text:'сжечь машины охраны'}],
   'isis','Каньон битком набит замаскированными дозорами. Пройдите по руслу ниже гребня и ударьте в спину.',
   {birds:['borodach','korshun'],why:'Горный Бородач создан для полётов между отвесных стен каньона.'},
   {stealth:true,squad:{allyAir:0,enemyGroundBirds:4},
    radio:{start:[
      {id:'m35_s1',speaker:'africa',text:'Ни звука! Крадись по дну каньона, убери часовых со спины, иначе накроют с плато.'}
    ]}}),

 mi(66,'ГЛАВА IV · АФРИКА','Пустынная буря: Погоня','oilbase','africa','africa',
   [{type:'kill_tag',tag:'technical',count:5,text:'разбить мобильные рейдовые тачанки в барханах'},{type:'kill_tag',tag:'heli',count:1,text:'сбить вертолёт эвакуации'}],
   'isis','Погоня по горячей пустыне. Высокая скорость и точность автопушки решают всё.',
   {birds:['soroka','sekretar'],why:'Сорока срывает зенитный огонь ЭМИ; Секретарь гонит тачанки прямо по песку.'},
   {squad:{allyAir:2,enemyGroundBirds:3},
    radio:{start:[
      {id:'m36_s1',speaker:'africa',text:'Отряд боевиков уходит через дюны! Не упусти тачанки и добей вертолёт прикрытия.'}
    ]}}),

 mi(67,'ГЛАВА IV · АФРИКА','Небесный пират','coast','admiral','africa',
   [{type:'kill_target',name:'Небесный пират',text:'сбить аса пиратов над заливом'},{type:'kill_tag',tag:'jet',count:1,text:'сбить истребитель сопровождения'},{type:'kill_tag',tag:'corvette',count:1,text:'потопить морской флагман пиратов'}],
   'ukr','Синхронная воздушная дуэль и атака на морской рейдер.',
   {birds:['korshun','fregat'],why:'Высотный Фрегат и манёвренный Коршун ломают воздушный бой над заливом.'},
   {squad:{allyAir:2,enemyGroundBirds:1},
    radio:{start:[
      {id:'m37_s1',speaker:'admiral',text:'Внимание, над заливом пара перехватчиков и их корвет. Забирай сначала небо!'}
    ]}}),

 mi(68,'ГЛАВА IV · АФРИКА','Наземный прорыв: Саванна','quarry','africa','africa',
   [{type:'kill_tag',tag:'groundBird',count:5,text:'зачистить наземный гарнизон на террасах карьера'},{type:'kill_tag',tag:'aa',count:2,text:'снести обе зенитные установки промзоны'},{type:'kill_tag',tag:'tank',count:2,text:'добить тяжелую броню у выхода'}],
   'isis','Тяжёлый штурм базы наёмников с зенитным зонтиком и наземной гвардией. Проверьте все боеприпасы!',
   {birds:['sekretar','grif'],why:'Секретарь для прорыва земли или высотный Гриф с 250 кг бомбами.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Таран Саванны'}],enemyGroundBirds:5},
    radio:{start:[
      {id:'m38_s1',speaker:'africa',text:'Это генеральный штурм карьера! Весь гарнизон на ногах, две «Шилки» работают. Прорываемся до победного!'}
    ]}}),

 mi(69,'ГЛАВА IV · АФРИКА','Сирт: Нефтяной полумесяц Ливии (2020)','coast','africa','africa',
   [{type:'kill_tag',tag:'aa',count:2,text:'уничтожить береговые ЗСУ в заливе Сирт'},{type:'kill_tag',tag:'corvette',count:1,text:'потопить ударный корвет у нефтяного терминала'},{type:'defend',text:'удерживать периметр над побережьем Сирта',radius:92,duration:20}],
   'isis','2020 год: укрепление линии Сирт — Эль-Джуфра в Ливии, прикрытие порта и нефтяных терминалов с моря.',
   {birds:['fregat','albatros'],why:'Высотный Фрегат держит побережье, Альбатрос работает по судам.'},
   {squad:{allyAir:2,enemyGroundBirds:3},
    radio:{start:[
      {id:'op69_s1',speaker:'africa',text:'Линия Сирт — наш главный рубеж в Ливии! Снимай береговые зенитки и топи корвет у причала.'}
    ]}}),

 mi(70,'ГЛАВА IV · АФРИКА','Эль-Джуфра: Заслон пустынной ВПП','airbase','africa','africa',
   [{type:'kill_tag',tag:'jet',count:2,text:'перехватить пару истребителей на заходе к авиабазе'},{type:'kill_tag',tag:'grad',count:1,text:'подавить установку «Град» в барханах'}],
   'isis','Оборона стратегической авиабазы Эль-Джуфра в центральной Ливии от воздушных налётов.',
   {birds:['fregat','darkfalcon'],why:'Быстрые перехватчики В-В закрывают небо вокруг аэродрома.'},
   {squad:{allyAir:2,enemyGroundBirds:2},
    radio:{start:[
      {id:'op70_s1',speaker:'africa',text:'Над Эль-Джуфрой вражеские реактивы! Поднимай крыло, зачисти небо и прикрой полосу.'}
    ]}}),

 mi(71,'ГЛАВА IV · АФРИКА','Триполи: Закатный периметр','citysunset','africa','africa',
   [{type:'kill_tag',tag:'tank',count:3,text:'уничтожить бронегруппы на южных окраинах Триполи'},{type:'kill_tag',tag:'technical',count:4,text:'разогнать тачанки с ЗУ в кварталах'}],
   'isis','Городской бой в сумерках на подступах к Триполи: прорыв мобильных колонн среди многоэтажек.',
   {birds:['borodach','korshun'],why:'Бородач бьёт по улицам сверху, Коршун маневрирует между зданий.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'ЛНА-1'}],enemyGroundBirds:4},
    radio:{start:[
      {id:'op71_s1',speaker:'africa',text:'В кварталах полно тачанок и тяжёлых танков. Бей по броне на перекрёстках и прикрывай отход колонны.'}
    ]}}),

 mi(72,'ГЛАВА IV · АФРИКА','Банги: Оборона тракта ЦАР (2021)','bangui','africa','africa',
   [{type:'kill_tag',tag:'technical',count:4,text:'уничтожить засады мятежников вдоль дороги в джунглях'},{type:'kill_tag',tag:'groundBird',count:4,text:'зачистить пешие отряды у моста'},{type:'reach',text:'провести правительственный конвой к столице Банги',radius:72}],
   'isis','2021 год, ЦАР: разгром наступления коалиции повстанцев на столицу Банги вдоль тропических трактов.',
   {birds:['korshun','sekretar'],why:'Коршун режет воздух над джунглями, Секретарь быстро выбивает засады на земле.'},
   {squad:{allyAir:2,allyConvoy:[{type:'bmp',name:'Охрана Банги'}],enemyGroundBirds:5},
    radio:{start:[
      {id:'op72_s1',speaker:'africa',text:'Конвой снабжения зажат в джунглях под Банги! Чисти тракт от засад и выводи машины к мосту.'}
    ]}}),

 mi(73,'ГЛАВА IV · АФРИКА','Бриа: Прииски в чаще (ЦАР)','jungle','africa','africa',
   [{type:'stealth_kill',count:3,text:'тихо снять 3 патрульных поста у рудника в лесу'},{type:'kill_tag',tag:'aa',count:1,text:'подавить ПВО у берега реки'},{type:'kill_tag',tag:'boat',count:2,text:'потопить лодки контрабандистов на отходе'}],
   'isis','Глубокий рейд в Центральноафриканской Республике: зачистка лесного прииска и перехват речных лодок.',
   {birds:['sihuha','korshun'],why:'Тихий ночной заход под кронами и быстрый удар по реке.'},
   {stealth:true,squad:{allyAir:0,enemyGroundBirds:4},
    radio:{start:[
      {id:'op73_s1',speaker:'africa',text:'Иди бесшумно над рекой. Сними часовых со спины, выбей зенитку и не дай лодкам уйти вниз по течению.'}
    ]}}),

 mi(74,'ГЛАВА IV · АФРИКА','Гао: Караван через Нигер (Мали, 2023)','euphrates','africa','africa',
   [{type:'kill_tag',tag:'technical',count:4,text:'уничтожить пикапы джихадистов на обоих берегах Нигера'},{type:'kill_tag',tag:'bmp',count:2,text:'сжечь броню засады у переправы'}],
   'isis','Проводка малийского и экспедиционного конвоя через переправу на реке Нигер в районе Гао.',
   {birds:['grif','sekretar'],why:'Надёжное прикрытие конвоя как с большой высоты, так и у самой воды.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Мали-1'},{type:'bmp',name:'Гао-Эскорт'}],enemyGroundBirds:3},
    radio:{start:[
      {id:'op74_s1',speaker:'africa',text:'Конвой подходит к реке Нигер у Гао. Зачищай засады боевиков на берегах впереди наших машин.'}
    ]}}),

 mi(75,'ГЛАВА IV · АФРИКА','Кидаль: Штурм цитадели (ноябрь 2023)','kidal','africa','africa',
   [{type:'kill_tag',tag:'aa',count:2,text:'выбить зенитные тачанки на подступах к Кидалю'},{type:'perch_call',text:'сесть на скальный гребень у цитадели [Shift/F] и выбрать удар',radius:45},{type:'kill_tag',tag:'tank',count:2,text:'вскрыть бронетехнику внутри крепости'}],
   'isis','Ноябрь 2023, Северный Мали: исторический штурм и взятие города Кидаль — оплота туарегских мятежников в Сахаре.',
   {birds:['grif','borodach'],why:'Бомбовый прицел Грифа и тяжёлые ПТУР вскрывают укрепления пустыни.'},
   {squad:{allyAir:2,allyConvoy:[{type:'tank',name:'Кидаль-Прорыв'}],enemyGroundBirds:4},
    callEvent:{speaker:'africa',title:'ШТУРМ КИДАЛЯ · САВАННА-1',question:'Мы у стен Кидаля! Туареги укрепили взлётку и центральный форт. Что бьём первым?',
      optA:{label:'ТАНКОВЫЙ УДАР ПО ФОРТУ (прорыв внутрь)',radioId:'op75_ca',spawn:{tank:2,aa:1},nextStep:{type:'kill_tag',tag:'tank',count:2,text:'разбить броню у ворот форта'}},
      optB:{label:'УНИЧТОЖИТЬ ТАЧАНКИ НА ВПП (сорвать подкрепление)',radioId:'op75_cb',spawn:{technical:4},nextStep:{type:'kill_tag',tag:'technical',count:4,text:'разогнать тачанки у аэродрома'}}},
    radio:{start:[
      {id:'op75_s1',speaker:'africa',text:'Кидаль перед нами! Снеси зенитные пикапы на дюнах и выходи на связь у крепости.'}
    ],
     onCall:[{id:'op75_cq',speaker:'africa',text:'Саванна-1. Мы у стен Кидаля! Ломаем ворота форта или срываем взлётку?'}],
     branchA:[{id:'op75_ca',speaker:'africa',text:'Понял, пробиваем ворота форта! Уничтожить броню внутри!'}],
     branchB:[{id:'op75_cb',speaker:'africa',text:'Принято, выжигаем тачанки на взлётной полосе!'}]}}),

 mi(76,'ГЛАВА IV · АФРИКА','Тинзауатен: Буря на границе (июль 2024)','oilbase','africa','africa',
   [{type:'kill_tag',tag:'technical',count:5,text:'пробить плотное кольцо тачанок в песчаной буре'},{type:'kill_tag',tag:'heli',count:1,text:'прикрыть эвакуацию и сбить перехватчика'},{type:'defend',text:'удерживать периметр отхода колонны',radius:88,duration:22}],
   'isis','Июль 2024, граница с Алжиром: тяжёлый бой в песчаной буре Сахары, прикрытие колонны в засаде JNIM и туарегов.',
   {birds:['voron','borodach'],why:'Ворон сбивает вражеские ракеты ЭМИ и ЛТЦ; Бородач держит пустыню.'},
   {squad:{allyAir:2,allyConvoy:[{type:'bmp',name:'Эвакуация-1'}],enemyGroundBirds:5},
    radio:{start:[
      {id:'op76_s1',speaker:'africa',text:'Попали в песчаную засаду у Тинзауатена! Жги тачанки со всех сторон, держи кольцо до выхода колонны.'}
    ]}}),

 mi(77,'ГЛАВА IV · АФРИКА','Джибо: Деблокада в Буркина-Фасо','kidal','africa','africa',
   [{type:'kill_tag',tag:'grad',count:2,text:'уничтожить миномёты и РСЗО, бьющие по гарнизону Джибо'},{type:'kill_tag',tag:'groundBird',count:5,text:'рассеять наземную осаду по периметру'},{type:'perch',text:'сесть на вертолётную точку внутри базы Джибо [Shift/F]',radius:44}],
   'isis','Спасение осаждённого форпоста на севере Буркина-Фасо: сбросы по осадным позициям и посадка в крепости.',
   {birds:['borodach','pelikan'],why:'Тяжёлые бомбы сметают осадные кольца за два захода.'},
   {squad:{allyAir:2,enemyGroundBirds:5},
    radio:{start:[
      {id:'op77_s1',speaker:'africa',text:'Гарнизон Джибо в блокаде. Подави их батареи за дюнами и садись внутрь кольца с боеприпасом.'}
    ]}}),

 mi(78,'ГЛАВА IV · АФРИКА','Порт-Судан: Перехват каравана Красного моря','coast','admiral','africa',
   [{type:'kill_tag',tag:'boat',count:4,text:'уничтожить 4 быстроходных пиратских катера на рейде'},{type:'kill_tag',tag:'corvette',count:2,text:'потопить два вооружённых корабля прикрытия'},{type:'kill_target',name:'Корсар Красного моря',text:'сбить воздушного аса прикрытия'}],
   'isis','Крупная морская операция по защите морских путей Красного моря и порта Судана.',
   {birds:['fregat','skopa'],why:'Фрегат держит воздушную дуэль, Скопа разбирает корабли ПТУРами и пике.'},
   {squad:{allyAir:2,enemyGroundBirds:2},
    radio:{start:[
      {id:'op78_s1',speaker:'admiral',text:'Порт-Судан на связи! В море вышли два пиратских корвета и катера. Зачисти рейд и не упусти аса в небе!'}
    ]}}),

 // ==========================================================================
 // ГЛАВА V · ФИНАЛ И БОССЫ (79–80)
 // ==========================================================================
 mi(79,'ГЛАВА V · ФИНАЛ','БОСС: «ВАЛЬКИРИЯ»','citysunset','prigozhin','wagner',
   [{type:'boss_nodes',text:'выбить силовые двигатели и турели «Валькирии»'},{type:'boss',text:'уничтожить центральное ядро «Валькирии»'}],
   'isis','22-метровый воздушный крейсер над мегаполисом. Выбейте внешние узлы с ракет и рельс, потом разрушьте ядро!',
   {birds:['kondor','berkut'],why:'Максимальная броня и ПТУР позволяют пережить плотный зенитный заслон крейсера.'},
   {bossKind:'valkyria',squad:{allyAir:2,enemyGroundBirds:2},
    radio:{start:[
      {id:'m39_s1',speaker:'prigozhin',text:'Вот и главная цель — крейсер «Валькирия». Работаем чётко: сначала срывай двигатели и турели, потом бей в ядро!'},
      {id:'m39_s2',speaker:'hq',text:'Замечен плотный пушечный огонь бортовых турелей. Уклоняйся креном и сбрасывай ЛТЦ!'}
    ]}}),

 mi(80,'ГЛАВА V · ФИНАЛ','ФИНАЛ: «ДРЕДНОУТ»','coast','utkin','wagner',
   [{type:'boss_nodes',text:'разбить кормовые двигатели и турели «Дредноута»'},{type:'boss',text:'уничтожить главный реактор «Дредноута»'}],
   'isis','Финальный воздушный авианосец над морем. Полный боекомплект В-В/В-З, 4 резервных жизни и поддержка звена в бою!',
   {birds:['kondor','sapsan'],why:'Кондор ломает бронепалубы ПТУР и артударом [E]; Сапсан сносит турели ракетами Р-77.'},
   {bossKind:'frigate',squad:{allyAir:3,enemyGroundBirds:2},
    radio:{start:[
      {id:'m40_s1',speaker:'utkin',text:'Финальная точка операции! Воздушный дредноут прямо по курсу. Вся эскадрилья идёт в атаку — ставим точку навсегда!'},
      {id:'m40_s2',speaker:'wingman',text:'Прикрываем с обоих бортов! Орудия заряжены, идём до конца!'}
    ]}})
];

export const missionById=id=>MISSIONS.find(m=>m.id===id)||MISSIONS[0];
export function hashSeed(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
