// BIRD GAME v3 QA suite — landscape only (1280x720, 568x320, 844x390).
// Real browser, real keys/mouse where possible + QA hooks (window.__game) for positions.
// Usage: npm run dev (separate terminal) && npm run qa
// Env: QA_URL (default http://127.0.0.1:5173/), QA_HEADLESS=0 to watch.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const QA = 'qa';
mkdirSync(QA, { recursive: true });
const BASE = process.env.QA_URL || 'http://127.0.0.1:5173/';
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const report = { started: new Date().toISOString(), consoleErrors: [], pageErrors: [], shots: 0, checks: {}, fps: null };
const log = (...a) => console.log('[qa]', ...a);
const fail = (name, msg) => { report.checks[name] = { pass: false, msg }; log('FAIL', name, msg); };
const pass = (name, data) => { report.checks[name] = { pass: true, ...(data || {}) }; log('PASS', name); };

async function shot(page, name) {
  const f = `${QA}/${name}.png`;
  await page.screenshot({ path: f });
  report.shots++;
  log('shot', f);
  return f;
}

const browser = await chromium.launch({
  executablePath: existsSync(chromePath) ? chromePath : undefined,
  headless: process.env.QA_HEADLESS !== '0',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox', '--disable-frame-rate-limit', '--disable-gpu-vsync'],
}).catch(async () => chromium.launch({ headless: true }));

async function newPage(w, h, touch = false) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage();
  page.on('pageerror', e => report.pageErrors.push(String(e).slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error') report.consoleErrors.push(m.text().slice(0, 300)); });
  await page.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('#boot-enter:not([disabled])', { timeout: 60000 });
  if (touch) await page.evaluate(() => document.body.classList.add('touch'));
  await page.click('#boot-enter');
  await page.waitForSelector('#hangar.on', { timeout: 15000 });
  await page.waitForTimeout(300);
  return { ctx, page };
}

function overlapsOf(rects) {
  const out = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j], pad = 2;
    if (a.x + pad < b.right && a.right - pad > b.x && a.y + pad < b.bottom && a.bottom - pad > b.y)
      out.push(`${a.id}<->${b.id}`);
  }
  return out;
}

// ============ DESKTOP 1280x720 ============
{
  const { ctx, page } = await newPage(1280, 720, false);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#boot-enter:not([disabled])', { timeout: 60000 });
  await page.click('#boot-enter');
  await page.waitForSelector('#hangar.on', { timeout: 15000 });
  await page.waitForTimeout(300);

  // Hangar zero-jitter across countries/units/birds
  const jitter = await page.evaluate(() => {
    const g = window.__game;
    const ids = ['fac-prev', 'fac-next', 'bird-prev', 'bird-next', 'btn-battle', 'btn-free', 'btn-catalog', 'btn-settings'];
    const snap = () => ids.map(id => { const r = document.getElementById(id).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    const base = snap(); const maxDelta = { x: 0, y: 0, w: 0, h: 0 };
    const diff = () => snap().forEach((c, i) => { maxDelta.x = Math.max(maxDelta.x, Math.abs(c.x - base[i].x)); maxDelta.y = Math.max(maxDelta.y, Math.abs(c.y - base[i].y)); maxDelta.w = Math.max(maxDelta.w, Math.abs(c.w - base[i].w)); maxDelta.h = Math.max(maxDelta.h, Math.abs(c.h - base[i].h)); });
    for (let i = 0; i < 6; i++) { g.hangar.stepCountry(1); diff(); }
    for (let i = 0; i < 3; i++) { g.hangar.stepUnitInCountry(1); diff(); }
    for (let i = 0; i < 12; i++) { g.hangar.stepBird(1); diff(); }
    return maxDelta;
  });
  (jitter.x === 0 && jitter.y === 0 && jitter.w === 0 && jitter.h === 0)
    ? pass('hangarZeroJitter', { jitter }) : fail('hangarZeroJitter', JSON.stringify(jitter));
  await shot(page, 'hangar_desktop');

  // Weapon combos: right panel describes current gun+rocket pair; slot isolation on swap
  const slots = await page.evaluate(() => {
    const g = window.__game;
    g.hangar.selectBird('berkut'); g.hangar.selectFaction('wagner');
    const comboText = document.getElementById('weapon-list').innerText;
    const comboTitle = document.getElementById('combo-title')?.textContent || '';
    const guideBtns = document.querySelectorAll('.w-guide-btn').length;
    document.querySelector('.w-guide-btn')?.click();
    const guideOn = document.getElementById('weapon-guide-modal')?.classList.contains('on');
    const guideText = document.getElementById('wg-body')?.textContent || '';
    document.getElementById('wg-close')?.click();
    g.setWeapon(1, true);
    const ch = g.player.bird.parts.mount.children[0];
    g.updateHangar(0.25);
    const gunMoved = ch.userData.animParts.top.concat(ch.userData.animParts.left).filter(o => o.userData._slot === 'gun').some(o => o.position.distanceTo(o.userData._restPos) > 0.005);
    const rktMoved = Object.values(ch.userData.animParts).flat().filter(o => o.userData._slot === 'rocket').some(o => o.position.distanceTo(o.userData._restPos) > 0.001);
    const counts = {};
    for (const f of ['ru','wagner','africa','ukr','magyar','sso','usa','usmc','nato','de','uk','isis','tuareg']) {
      g.setFaction(f);
      const spec = g.player.spec;
      const lo = spec.loadout;
      counts[f] = { guns: lo.guns?.length, rockets: lo.rockets?.length, combos: lo.combos?.length };
    }
    g.setFaction('wagner');
    return { comboHasWarhead: comboText.includes('БЧ'), comboHasRpm: comboText.includes('в/м'), comboTitle, guideBtns, guideOn, guideHasLaunch: /КАК/.test(guideText), animMask: ch.userData.animMask, gunMoved, rktMoved, counts };
  });
  const wantCounts = { ru:[1,2], wagner:[2,2], africa:[1,1], ukr:[2,2], magyar:[1,2], sso:[1,1], usa:[2,3], usmc:[2,2], nato:[2,2], de:[1,2], uk:[1,2], isis:[1,1], tuareg:[1,2] };
  const countsOk = Object.entries(wantCounts).every(([f,[gg,rr]]) => slots.counts[f] && slots.counts[f].guns === gg && slots.counts[f].rockets === rr && slots.counts[f].combos === Math.max(gg,rr));
  (slots.comboHasWarhead && slots.comboHasRpm && slots.guideBtns >= 1 && slots.guideOn && slots.guideHasLaunch && slots.animMask === 'gun' && slots.gunMoved && !slots.rktMoved && countsOk)
    ? pass('weaponSlotsAndTTX', slots) : fail('weaponSlotsAndTTX', JSON.stringify(slots));

  // Missions gate: country tabs locked until training done; no ALL/BOSSES tabs
  await page.click('#btn-battle');
  await page.waitForSelector('#missions-modal.on', { timeout: 5000 });
  const gate = await page.evaluate(() => {
    const tabs = [...document.querySelectorAll('#mission-filters .mf-pill')].map(el => ({ f: el.dataset.f, locked: el.classList.contains('locked-tab') }));
    document.querySelector('[data-f="russia"]')?.click();
    return { tabs, active: window.__game.hangar.missionFilter };
  });
  const wantTabs = ['train', 'russia', 'ukraine', 'usa', 'nato'];
  const gateOk = wantTabs.every(t => gate.tabs.some(x => x.f === t)) && gate.tabs.filter(x => x.f !== 'train').every(x => x.locked) && gate.active === 'train';
  gateOk ? pass('missionsGate', gate) : fail('missionsGate', JSON.stringify(gate));
  await shot(page, 'missions_gate');

  // Briefing: 3 recommended birds with individual reasons
  await page.click('#mission-list .mission-card');
  await page.waitForSelector('#brief-modal.on', { timeout: 5000 });
  await page.click('[data-tab="deploy"]');
  const recs = await page.evaluate(() => [...document.querySelectorAll('#br-rec .rec-card')].map(c => ({ bird: c.dataset.bird, text: c.innerText.trim() })));
  (recs.length === 3 && recs.every(r => r.bird && r.text.length > 20))
    ? pass('briefingRecs', { count: recs.length }) : fail('briefingRecs', JSON.stringify(recs));
  await shot(page, 'briefing_3recs');

  // Start Op01, REAL takeoff
  await page.click('#br-start');
  await page.waitForSelector('#hud', { timeout: 8000 });
  await page.waitForTimeout(400);
  await page.keyboard.down('Space');
  await page.waitForTimeout(150);
  await page.keyboard.up('Space');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(6000);
  const fly = await page.evaluate(() => window.__game.qaState());
  (!fly.grounded && fly.speedKmh > 40) ? pass('realTakeoff', { speedKmh: fly.speedKmh, alt: fly.alt }) : fail('realTakeoff', JSON.stringify(fly));
  await shot(page, 'takeoff');

  // Two-stage optics with REAL keys
  await page.keyboard.press('KeyV');
  await page.waitForTimeout(700);
  const s0 = await page.evaluate(() => ({ wm: window.__game.weaponMode, so: window.__game.scopeOn }));
  await page.keyboard.press('KeyH');
  await page.waitForTimeout(700);
  const s1 = await page.evaluate(() => ({ wm: window.__game.weaponMode, so: window.__game.scopeOn }));
  await page.keyboard.press('KeyV');
  await page.waitForTimeout(700);
  const s2 = await page.evaluate(() => ({ wm: window.__game.weaponMode, so: window.__game.scopeOn, zoom: window.__game.scopeZoom }));
  (!s0.wm && !s0.so && s1.wm && !s1.so && s2.wm && s2.so)
    ? pass('twoStageOptics', { s0, s1, s2 }) : fail('twoStageOptics', JSON.stringify({ s0, s1, s2 }));
  await shot(page, 'optics');

  // Pause cursor
  await page.keyboard.press('KeyP');
  await page.waitForTimeout(700);
  const pause = await page.evaluate(() => ({
    modalOn: document.getElementById('pause-modal').classList.contains('on'),
    bodyPaused: document.body.classList.contains('paused'),
  }));
  (pause.modalOn && pause.bodyPaused) ? pass('pauseCursor', pause) : fail('pauseCursor', JSON.stringify(pause));
  await shot(page, 'pause');
  await page.click('#pause-resume').catch(() => {});
  await page.waitForTimeout(200);
  await page.keyboard.press('KeyH'); // exit weapon mode if still on

  // Vertical accel: no 0->300 in 1s, no false overload (REAL keys, real time)
  await page.evaluate(() => {
    const g = window.__game;
    g.qaTeleport(0, 420, 0, 0);
    g.player.speed = 32; g.player.throttle = 1.0;
    g.input.setAim(0, 1.05);
  });
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ShiftLeft');
  await page.waitForTimeout(1000);
  const accel = await page.evaluate(() => {
    const g = window.__game;
    return { kmhAfter1s: +(g.player.speed * 3.6).toFixed(1), bo: +(g.player.stamina.blackout || 0).toFixed(3) };
  });
  await page.keyboard.up('ShiftLeft');
  await page.keyboard.up('KeyW');
  (accel.kmhAfter1s < 200 && accel.bo === 0) ? pass('verticalAccelNoFalseOverload', accel) : fail('verticalAccelNoFalseOverload', JSON.stringify(accel));

  // Border warning: stepped sim (real-time на риге ~1fps не долетает до зоны warn)
  await page.evaluate(() => {
    const g = window.__game;
    g.qaTeleport(8380, 300, 0, Math.PI / 2);
    g.player.speed = 40; g.player.throttle = 1.0; g.player.vel.set(40, 0, 0);
    for (let i = 0; i < 160; i++) { g.time += 0.016; g.updateCombat(0.016, 0.016); }
  });
  const border = await page.evaluate(() => {
    const g = window.__game;
    return { warn: +(g._borderWarn || 0).toFixed(2), banner: getComputedStyle(document.getElementById('border-warn')).display !== 'none', radius: Math.round(Math.hypot(g.player.pos.x, g.player.pos.z)) };
  });
  (border.warn > 0.3 && border.banner && border.radius <= 8500) ? pass('worldBorder', border) : fail('worldBorder', JSON.stringify(border));
  await shot(page, 'world_border');

  // Respawn grounded at base
  const lives0 = await page.evaluate(() => {
    const g = window.__game;
    const l0 = g.lives;
    g.player.hp = 0; g.player.alive = false; g.respawnTimer = 0.01;
    return l0;
  });
  await page.waitForTimeout(600);
  const resp = await page.evaluate(l0 => {
    const g = window.__game;
    return { grounded: g.player.grounded, speed: g.player.speed, livesDelta: l0 - g.lives };
  }, lives0);
  (resp.grounded && resp.speed === 0 && resp.livesDelta === 1) ? pass('baseRespawn', resp) : fail('baseRespawn', JSON.stringify(resp));

  // FPS sample
  report.fps = await page.evaluate(() => window.__game.qaMeasureFPS(3));
  log('FPS:', JSON.stringify(report.fps));

  await shot(page, 'combat_end');
  await ctx.close();
}

// ============ TOUCH LANDSCAPES ============
for (const [label, w, h] of [['iphone5_land', 568, 320], ['android_land', 844, 390]]) {
  const { ctx, page } = await newPage(w, h, true);
  await shot(page, `${label}_hangar`);
  await page.evaluate(() => window.__game.startMission(1));
  await page.waitForSelector('#hud', { timeout: 8000 });
  await page.waitForTimeout(300);
  const vis = id => page.evaluate(i => getComputedStyle(document.getElementById('tbtn-' + i)).display !== 'none', id);
  const step0 = { scope: await vis('scope'), jump: await vis('jump'), bombSight: await vis('bombSight'), flare: await vis('flare'), lock: await vis('lock') };
  (step0.scope && step0.jump && !step0.bombSight && !step0.flare && !step0.lock)
    ? pass(`${label}_progressiveStep0`, step0) : fail(`${label}_progressiveStep0`, JSON.stringify(step0));
  await shot(page, `${label}_train0`);

  await page.evaluate(() => { window.__game.startFreeRoam(); window.__game.qaTeleport(0, 120, 0, 0); window.__game.toggleWeaponMode(); window.__game.update(0.016); });
  await page.waitForTimeout(250);
  const rects = await page.evaluate(() => window.__game.qaHudRects());
  const overlaps = overlapsOf(rects);
  overlaps.length === 0 ? pass(`${label}_noOverlaps`, { rects: rects.length }) : fail(`${label}_noOverlaps`, overlaps.join(', '));
  await shot(page, `${label}_weapon`);
  await ctx.close();
}

await browser.close();
report.finished = new Date().toISOString();
writeFileSync(`${QA}/report.json`, JSON.stringify(report, null, 2));
const failed = Object.entries(report.checks).filter(([, v]) => !v.pass);
log(`DONE shots=${report.shots} pageErrors=${report.pageErrors.length} consoleErrors=${report.consoleErrors.length} failedChecks=${failed.length}`);
if (failed.length || report.pageErrors.length) {
  log('FAILED:', failed.map(([k]) => k).join(', '));
  process.exitCode = 1;
}
