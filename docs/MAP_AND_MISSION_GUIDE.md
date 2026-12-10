# Гайд по созданию карт и миссий для «BIRD GAME»

Краткий справочник для быстрого добавления новых исторических карт и операций (в том числе силами более лёгких моделей).

---

## 1. Добавление новой карты (`MAPS` в `src/missions/Missions.js`)

Добавьте запись в массив `MAPS` через хелпер `M({...})`:

```js
M({
  id: 'soledar',                        // уникальный латинский ID карты
  name: 'Соледар · Соляные шахты',       // отображаемое название
  biome: 'quarry',                      // тип ландшафта (см. список ниже)
  mood: 'dawn',                         // освещение/погода (см. список ниже)
  timeName: 'Морозный рассвет',         // подпись времени суток на брифинге
  spawn: { x: 240, z: 240, yaw: 2.35 }, // стартовая точка игрока и курсовой угол (рад)
  buildings: 42,                        // ориентировочная плотность застройки
  trees: 70,                            // плотность растительности
  props: 1.35,                          // множитель мелких объектов (от 0.8 до 1.6)
  desc: 'Террасы карьера, копры шахт и плотная промзона.'
})
```

### Доступные значения `biome` (`World.js`)
- `desert` — пустыня и барханы
- `steppe` — открытая степь и лесопосадки
- `city` — городская застройка с кварталами и магистралями
- `airbase` — аэродром с ВПП и ангарами
- `dam` — водохранилище, бетонная дамба и река
- `canyon` — каньон/канал с высокими скалами и мостом
- `arctic` — арктическая база и снежные хребты
- `jungle` — тропические джунгли, река и посты
- `coast` — морское побережье, порт и рейд
- `quarry` — промышленный карьер, терриконы и цеха

### Доступные значения `mood`
`day`, `dawn`, `golden`, `sunset`, `night`, `arctic`, `jungle`, `storm`

### Обязательно укажите центр карты в `src/game/Game.js`
В методе `mapCenter(map)` добавьте `[x, z]` для нового `map.id`, иначе центр сражения окажется в `[0, 0]`:
```js
const c = { ..., your_map_id: [120, -40] }[map.id] || [0, 0];
```

---

## 2. Портреты и командиры (`COMMANDERS` + `src/ui/Portraits.js`)

1. Если добавляете новый портрет, положите JPEG (рекомендуется `480×480` / ~40 КБ) в `public/portraits/<id>.jpg`.
2. Зарегистрируйте `<id>` в `PORTRAIT_FILES` и `NAMES` в `src/ui/Portraits.js`, а также в `CALL_SPEAKER_NAME` в `src/ui/HUD.js`.
3. Добавьте объект командира в `COMMANDERS` в `src/missions/Missions.js`:
```js
my_cmd: {
  name: 'Командир',
  role: 'Должность / подразделение',
  callsign: 'ПОЗЫВНОЙ-1',
  faction: 'ru', // 'wagner' | 'ru' | 'ukr' | 'africa' | 'isis'
  quote: 'Короткая реплика без пафосного слопа.'
}
```

Доступные портреты в `public/portraits/`:
`prigozhin`, `utkin`, `lotus`, `vks`, `surovikin`, `admiral`, `teplinsky`, `magyar`, `africa`, `tuareg`, `isis`, `bossvalk`, `bossfrig`.

---

## 3. Добавление операции (`MISSIONS` в `src/missions/Missions.js`)

Операция создаётся хелпером `mi(id, act, title, mapId, commander, playerFaction, steps, enemy, brief, rec, extra)`:

```js
mi(
  81,
  'ГЛАВА II · ВКС РФ',
  'Название операции (год)',
  'steppe',          // map.id из MAPS
  'teplinsky',       // ключ из COMMANDERS
  'ru',              // фракция игрока: 'wagner' | 'ru' | 'ukr' | 'africa'
  [
    { type: 'kill_tag', tag: 'aa', count: 2, text: 'снять 2 «Шилки» у переправы' },
    { type: 'kill_tag', tag: 'tank', count: 3, text: 'уничтожить 3 танка прорыва' },
    { type: 'reach', text: 'довести колонну к западной окраине', radius: 75 }
  ],
  'ukr',             // фракция противника: 'wagner' | 'ru' | 'ukr' | 'africa' | 'isis'
  '1–2 коротких конкретных предложения о реальном бое, без воды и нейросетевого пафоса.',
  { birds: ['kondor', 'sapsan'], why: 'Короткое пояснение выбора птиц.' },
  {
    stealth: false,  // true для ночных стелс-рейдов (враги не агрятся сразу)
    squad: {
      allyAir: 1,
      allyConvoy: [{ type: 'tank', name: 'Штурм-1' }, { type: 'bmp', name: 'Пехота-2' }],
      enemyAir: 2,
      enemyGroundBirds: 3
    },
    radio: {
      start: [
        { id: 'op81_s1', speaker: 'teplinsky', text: 'Короткая реплика по рации при старте.' }
      ]
    }
  }
)
```

### Поддерживаемые типы шагов (`steps`)
- `kill_tag`: `{ type: 'kill_tag', tag, count, text }`
  - допустимые `tag`: `'technical'`, `'aa'`, `'tank'`, `'bmp'`, `'grad'`, `'boat'`, `'groundBird'`, `'heli'`, `'corvette'`, `'jet'`
  - *Важно*: `'boat'` и `'corvette'` ставьте только на картах с водой (`dam`, `coast`, `canyon`, `jungle`, `steppe`).
- `kill_target`: `{ type: 'kill_target', name: 'Позывной', text }` — уничтожение именной воздушной цели
- `stealth_kill`: `{ type: 'stealth_kill', count, text }` — скрытное снятие наземных часовых/целей
- `perch`: `{ type: 'perch', text, radius }` — посадка на высоту/крышу (`[Shift/F]`)
- `perch_call`: `{ type: 'perch_call', text, radius }` — посадка для вызова по рации (`callEvent` с выбором `optA` / `optB`)
- `reach`: `{ type: 'reach', text, radius }` — прорыв колонны или дойти до контрольной точки
- `defend`: `{ type: 'defend', text, radius, duration }` — удержание сектора `duration` секунд
- `boss_nodes`: `{ type: 'boss_nodes', text }` — сбить узлы/турели босса (совместно с `bossKind`)
- `boss`: `{ type: 'boss', text }` — добить босса (`bossKind: 'valkyria' | 'frigate'`)

### Порядок нумерации и главы кампании
В меню операций миссии сгруппированы по главам, но игрок может переходить между кампаниями фракций. При добавлении новой миссии:
- задавайте уникальный возрастающий `id`;
- проверяйте наличие `mapId` в `MAPS`, `commander` в `COMMANDERS` и рекомендованных `rec.birds` в `BIRDS` (`src/birds/BirdSpecs.js`).

---

## 4. Радио-озвучка и автоматическая валидация

1. Каждый объект `{ id, speaker, text }` в `radio` должен иметь **уникальный** `id`. Не используйте чужие `mXX_s1` в новых операциях — задавайте `op<id>_s1` (и `op<id>_cq/ca/cb` для ветвлений).
2. После правок обязательно прогоните проверку целостности:
   ```bash
   node scripts/validate_content.mjs
   ```
   Скрипт проверяет все ссылки на карты, воду для катеров/корветов, командиров, портреты, ID птиц, уникальность `id` миссий и радиоклипов, а также наличие соответствующих `.ogg` файлов в `public/assets/audio/radio/manifest.json`.
