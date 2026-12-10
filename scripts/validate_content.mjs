import fs from 'node:fs';
import { MAPS, COMMANDERS, MISSIONS, COMMON_RADIO } from '../src/missions/Missions.js';
import { BIRDS, FACTIONS } from '../src/birds/BirdSpecs.js';
import { PORTRAIT_FILES } from '../src/ui/Portraits.js';

const ERRORS = [];
const WARNS = [];
const WATER_BIOMES = new Set(['dam', 'coast', 'canyon', 'jungle', 'steppe']);
const VALID_BIOMES = new Set(['desert', 'steppe', 'city', 'airbase', 'dam', 'canyon', 'arctic', 'jungle', 'coast', 'quarry']);
const VALID_MOODS = new Set(['day', 'dawn', 'golden', 'sunset', 'night', 'arctic', 'jungle', 'storm','rain','fog','snow']);
const VALID_STEPS = new Set(['action', 'kill_tag', 'kill_target', 'stealth_kill', 'perch', 'perch_call', 'reach', 'defend', 'boss_nodes', 'boss']);
const VALID_TAGS = new Set(['technical', 'aa', 'tank', 'bmp', 'grad', 'boat', 'groundBird', 'heli', 'corvette', 'jet']);

const mapMap = new Map(MAPS.map(m => [m.id, m]));
const birdIds = new Set(BIRDS.map(b => b.id));
const facIds = new Set(Object.keys(FACTIONS));

for (const m of MAPS) {
  if (!VALID_BIOMES.has(m.biome)) ERRORS.push(`Map "${m.id}": unknown biome "${m.biome}"`);
  if (!VALID_MOODS.has(m.mood)) ERRORS.push(`Map "${m.id}": unknown mood "${m.mood}"`);
}

for (const [k, c] of Object.entries(COMMANDERS)) {
  if (!PORTRAIT_FILES[k]) ERRORS.push(`Commander "${k}": missing portrait entry in Portraits.js`);
  else if (!fs.existsSync(`public/${PORTRAIT_FILES[k]}`)) ERRORS.push(`Commander "${k}": portrait file public/${PORTRAIT_FILES[k]} missing`);
  if (!c.name || !c.role) ERRORS.push(`Commander "${k}": missing name/role`);
}

let manifest = {};
try {
  manifest = JSON.parse(fs.readFileSync('public/assets/audio/radio/manifest.json', 'utf8'));
} catch {
  ERRORS.push('Missing or invalid public/assets/audio/radio/manifest.json');
}

const radioTextMap = new Map();
const checkRadio = (src, arr) => {
  if (!arr) return;
  for (const item of arr) {
    if (!item.id) { ERRORS.push(`${src}: radio item without id`); continue; }
    if (radioTextMap.has(item.id) && radioTextMap.get(item.id) !== item.text) {
      ERRORS.push(`${src}: conflicting radio text for id "${item.id}"`);
    }
    radioTextMap.set(item.id, item.text);
    const man = manifest[item.id];
    if (!man) ERRORS.push(`${src}: radio "${item.id}" missing from radio manifest.json`);
    else {
      if (man.text !== item.text) WARNS.push(`${src}: manifest text differs slightly for "${item.id}"`);
      if (!fs.existsSync(`public/${man.file}`)) ERRORS.push(`${src}: audio file public/${man.file} missing on disk`);
    }
  }
};

for (const [id, item] of Object.entries(COMMON_RADIO)) checkRadio(`COMMON_RADIO.${id}`, [{ id, ...item }]);

const seenMissionIds = new Set();
for (const m of MISSIONS) {
  if (seenMissionIds.has(m.id)) ERRORS.push(`Duplicate mission id ${m.id}`);
  seenMissionIds.add(m.id);

  const map = mapMap.get(m.mapId);
  if (!map) ERRORS.push(`Mission ${m.id}: unknown mapId "${m.mapId}"`);
  if (!COMMANDERS[m.commander]) ERRORS.push(`Mission ${m.id}: unknown commander "${m.commander}"`);
  if (m.playerFaction && !facIds.has(m.playerFaction)) ERRORS.push(`Mission ${m.id}: unknown playerFaction "${m.playerFaction}"`);
  if (m.enemy && !facIds.has(m.enemy)) ERRORS.push(`Mission ${m.id}: unknown enemy "${m.enemy}"`);
  if (!m.steps?.length) ERRORS.push(`Mission ${m.id}: no steps defined`);

  for (const st of (m.steps || [])) {
    if (!VALID_STEPS.has(st.type)) ERRORS.push(`Mission ${m.id}: invalid step type "${st.type}"`);
    if (st.type === 'kill_tag') {
      if (!VALID_TAGS.has(st.tag)) ERRORS.push(`Mission ${m.id}: invalid kill_tag "${st.tag}"`);
      if ((st.tag === 'boat' || st.tag === 'corvette') && map && !WATER_BIOMES.has(map.biome)) {
        WARNS.push(`Mission ${m.id}: water unit "${st.tag}" on biome "${map.biome}" (map "${map.id}")`);
      }
    }
  }
  for (const r of (m.recList || [])) {
    if (!birdIds.has(r.id)) ERRORS.push(`Mission ${m.id}: recommended bird "${r.id}" missing in BirdSpecs.js`);
    if (!r.why) ERRORS.push(`Mission ${m.id}: recommended bird "${r.id}" missing individual why reason`);
  }
  if ((m.recList || []).length < 3) ERRORS.push(`Mission ${m.id}: expected 3 individually explained recommended birds, got ${(m.recList || []).length}`);
  const r = m.radio || {};
  checkRadio(`Mission ${m.id}.start`, r.start);
  if (r.onStep) for (const [k, arr] of Object.entries(r.onStep)) checkRadio(`Mission ${m.id}.step${k}`, arr);
  checkRadio(`Mission ${m.id}.onCall`, r.onCall);
  checkRadio(`Mission ${m.id}.branchA`, r.branchA);
  checkRadio(`Mission ${m.id}.branchB`, r.branchB);
}

console.log(`Validated ${MAPS.length} maps, ${Object.keys(COMMANDERS).length} commanders, ${MISSIONS.length} missions, ${radioTextMap.size} unique radio clips.`);
if (WARNS.length) {
  console.log(`WARNINGS (${WARNS.length}):`);
  WARNS.forEach(w => console.log('  [WARN]', w));
}
if (ERRORS.length) {
  console.error(`ERRORS (${ERRORS.length}):`);
  ERRORS.forEach(e => console.error('  [ERR]', e));
  process.exit(1);
}
console.log('CONTENT VALIDATION: PASS');
