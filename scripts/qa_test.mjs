// BIRD GAME QA (§15): реальный браузер, реальные клавиши/мышь там, где это возможно, + QA-API для позиций.
// Использование: npm run dev (в отдельном терминале) && node scripts/qa_test.mjs
import { chromium } from 'playwright-core';
import { existsSync,mkdirSync,writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const QA='qa';mkdirSync(QA,{recursive:true});
const BASE=process.env.QA_URL||'http://127.0.0.1:5173/';
const chromePath=process.env.CHROME_PATH||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const report={started:new Date().toISOString(),consoleErrors:[],consoleWarnings:0,shots:0,checks:{},rects:{},fps:null,gpu:null,states:{}};
const log=(...a)=>console.log('[qa]',...a);
async function shot(page,name){
  const f=`${QA}/${name}.png`;
  await page.screenshot({path:f});
  report.shots++;log('shot',f);
  return f;
}
const browser=await chromium.launch({executablePath:existsSync(chromePath)?chromePath:undefined,headless:process.env.QA_HEADLESS!=='0',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}).catch(async()=>{
  return chromium.launch({headless:true});
});
const page=await browser.newPage({viewport:{width:1280,height:720}});
page.on('console',m=>{if(m.type()==='error')report.consoleErrors.push(m.text().slice(0,300));if(m.type()==='warning')report.consoleWarnings++;});
page.on('pageerror',e=>report.consoleErrors.push('PAGEERROR '+String(e).slice(0,300)));
await page.goto(BASE,{waitUntil:'domcontentloaded',timeout:60000});
await page.waitForFunction(()=>!document.getElementById('boot-enter').disabled,null,{timeout:60000,polling:150});
report.gpu=await page.evaluate(()=>{
  const c=document.createElement('canvas');const gl=c.getContext('webgl2');
  const ext=gl&&gl.getExtension('WEBGL_debug_renderer_info');
  return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unknown';
});
log('GPU:',report.gpu);
await page.click('#boot-enter');
await page.waitForFunction(()=>window.BIRD&&window.BIRD.mode==='hangar',null,{timeout:60000,polling:150});
await page.waitForTimeout(900);
// --- все 30 птиц через стрелку «вперёд», 2 ракурса
const birdIds=await page.evaluate(()=>window.BIRD.hangar?[...document.querySelectorAll('.bird-chip')].map(c=>c.id.replace('chip-','')):[]);
for(let bi=0;bi<birdIds.length;bi++){
  const id=birdIds[bi];
  await page.waitForFunction((bid)=>window.BIRD.qaState().bird===bid,id,{timeout:15000,polling:100});
  await page.waitForTimeout(260);
  await shot(page,`hangar_${id}_a`);
  await page.evaluate(()=>{window.BIRD.input.aimYaw+=1.35;});
  await page.waitForTimeout(220);
  await shot(page,`hangar_${id}_b`);
  await page.evaluate(()=>{window.BIRD.input.aimYaw-=1.35;});
  if(bi<birdIds.length-1)await page.click('#bird-next');
}
// --- каталог (30 видов) + выбор Беркута + все 4 армии
await page.click('#btn-catalog');
await page.waitForTimeout(300);
await shot(page,'hangar_catalog');
await page.click('#chip-berkut');
await page.waitForTimeout(300);
for(const f of ['wagner','ru','ukr','africa']){
  await page.click('#tab-'+f);
  await page.waitForTimeout(700);
  await shot(page,`faction_${f}`);
  // оружие: выбрать 2-е и 3-е (хэндлы пересоздаются refresh — переспрашивать каждый раз)
  let opts=await page.$$('#weapon-list .weapon-opt');
  if(opts[1]){await opts[1].click();await page.waitForTimeout(350);await shot(page,`faction_${f}_w2`);}
  opts=await page.$$('#weapon-list .weapon-opt');
  if(opts[2]){await opts[2].click();await page.waitForTimeout(350);await shot(page,`faction_${f}_w3`);}
  await page.evaluate(()=>window.BIRD.setWeapon(0,true));
}
// --- миссии и брифинг с портретами
await page.click('#btn-battle');
await page.waitForTimeout(600);
await shot(page,'missions_list');
const cards=await page.$$('.mission-card');
if(cards[0])await cards[0].click();
await page.waitForTimeout(500);
await shot(page,'briefing_mission1');
await page.click('#br-back');
await page.waitForTimeout(400);
await page.evaluate(()=>{const h=window.BIRD.hangar;h.missionPage=3;h.renderMissionsPage();});
await page.waitForTimeout(300);
const cards2=await page.$$('.mission-card');
if(cards2[0])await cards2[0].click(); // страница 4: первая карточка = операция 19
await page.waitForTimeout(500);
await shot(page,'briefing_boss19');
await page.click('#br-back');await page.waitForTimeout(300);
await page.keyboard.press('Escape');
// закрываем модалки кликом по фону
await page.evaluate(()=>window.BIRD.hangar.closeAllModals());
// --- миссия 1 через UI
await page.evaluate(()=>window.BIRD.qaSetBird('berkut'));
await page.evaluate(()=>window.BIRD.startMission(1));
await page.waitForFunction(()=>window.BIRD.mode==='combat',null,{timeout:60000,polling:150});
await page.waitForTimeout(1200);
await shot(page,'mission1_start');
// взлёт реальным Space + W
await page.keyboard.down('KeyW');
await page.keyboard.down('Space');await page.waitForTimeout(250);await page.keyboard.up('Space');
await page.waitForTimeout(2600);
await shot(page,'mission1_flight');
report.checks.takeoff=await page.evaluate(()=>{const s=window.BIRD.qaState();return {grounded:s.grounded,alt:s.alt,speed:s.speedKmh};});
// мышь-курс + C-осмотр круговым движением
await page.mouse.move(640,360);await page.mouse.move(760,300,{steps:10});
await page.keyboard.down('KeyC');
await page.mouse.move(900,420,{steps:12});await page.mouse.move(640,300,{steps:12});await page.mouse.move(420,420,{steps:12});
await page.waitForTimeout(400);
await shot(page,'mission1_clook');
await page.keyboard.up('KeyC');
await page.waitForTimeout(1200);
// захват ПКМ, огонь ЛКМ, спец Q, когти ПКМ
await page.evaluate(()=>window.BIRD.qaTeleport(window.BIRD.qaState().pos[0],220,window.BIRD.qaState().pos[2],0));
await page.waitForTimeout(300);
const hpBefore=await page.evaluate(()=>window.BIRD.qaState().vehicles.map(v=>v.hp));
await page.mouse.down({button:'right'});await page.waitForTimeout(300);await page.mouse.up({button:'right'});
await page.mouse.down({button:'left'});await page.waitForTimeout(1400);await page.mouse.up({button:'left'});
await shot(page,'mission1_fire');
await page.keyboard.press('KeyQ');
await page.waitForTimeout(500);
await page.mouse.down({button:'right'});await page.waitForTimeout(350);await page.mouse.up({button:'right'});
await page.keyboard.up('KeyW');
report.checks.hpBefore=hpBefore;
report.checks.afterFire=await page.evaluate(()=>window.BIRD.qaState().vehicles.map(v=>v.hp));
// ульт: адреналин выставлен тестом, нажата E
await page.evaluate(()=>{window.BIRD.player.stamina.adren=100;});
await page.keyboard.press('KeyE');
await page.waitForTimeout(900);
await shot(page,'mission1_ult');
// дроны: Орлан (2) + арт (E), отзыв (T); FPV (1) детонация; Баба (3)
await page.keyboard.press('Digit2');await page.waitForTimeout(900);
await shot(page,'drone_orlan');
report.checks.orlan=await page.evaluate(()=>window.BIRD.qaState().drone);
await page.keyboard.press('KeyE');
await page.waitForTimeout(1500);
await page.keyboard.press('KeyT');await page.waitForFunction(()=>window.BIRD.droneMgr.cd<=0,{timeout:6000}).catch(()=>null);
await page.keyboard.press('Digit1');await page.waitForTimeout(500);
const fpvEarly=await page.evaluate(()=>({drone:window.BIRD.qaState().drone,playerHp:window.BIRD.qaState().hp}));
await page.mouse.down({button:'left'});await page.waitForTimeout(250);await page.mouse.up({button:'left'}); // может не взорваться до взведения — это норма
await page.waitForTimeout(700);
await page.mouse.down({button:'left'});await page.waitForTimeout(250);await page.mouse.up({button:'left'});
await page.waitForTimeout(600);
await shot(page,'drone_fpv_after');
report.checks.fpv={early:fpvEarly,after:await page.evaluate(()=>({drone:window.BIRD.qaState().drone,hp:window.BIRD.qaState().hp}))};
await page.waitForFunction(()=>window.BIRD.droneMgr.cd<=0,{timeout:6000}).catch(()=>null);
await page.keyboard.press('Digit3');await page.waitForTimeout(800);
await shot(page,'drone_baba');
await page.keyboard.press('KeyT');await page.waitForTimeout(400);
// посадка на крышу по F (точка крыши из missionData)
await page.evaluate(()=>{
  const g=window.BIRD;const pp=g.missionData.perchPoint;
  g.qaTeleport(pp.x,pp.y+14,pp.z,0);
  g.input.setAim(0,-0.15);
});
await page.waitForTimeout(500);
await page.keyboard.press('KeyF');
await page.waitForTimeout(2200);
await shot(page,'landing_roof');
report.checks.landing=await page.evaluate(()=>window.BIRD.qaState());
// завершение миссии 1 (посвящение): урон по техничкам -> мягкая посадка (perch)
report.checks.mission1kill=await page.evaluate(()=>window.BIRD.qaDamageAllEnemies(10000));
await page.waitForTimeout(600);
await page.evaluate(()=>{
  const g=window.BIRD;const pp=g.missionData.perchPoint;
  g.qaTeleport(pp.x,pp.y+12,pp.z,0);g.player.grounded=true;g.player.pos.y=g.world.ground(pp.x,pp.z);g.player.speed=0;
});
await page.waitForTimeout(1200);
await shot(page,'mission1_result');
report.checks.mission1state=await page.evaluate(()=>window.BIRD.qaState());
// --- миссия 8 defend (удержание периметра над плотиной)
await page.evaluate(()=>{window.BIRD.startMission(8);});
await page.waitForFunction(()=>window.BIRD.mode==='combat'&&window.BIRD.currentMission===8,null,{timeout:60000,polling:150});
await page.waitForTimeout(900);
await page.evaluate(()=>{
  const g=window.BIRD;g.defendProgress=21;
  const dp=g.missionData.defendPoint;g.qaTeleport(dp.x,dp.y+20,dp.z,0);
});
await page.waitForTimeout(2400);
await shot(page,'mission8_defend');
report.checks.mission8=await page.evaluate(()=>window.BIRD.qaState());
// --- босс 23 «Валькирия»
await page.evaluate(()=>{window.BIRD.startMission(23);});
await page.waitForFunction(()=>window.BIRD.mode==='combat'&&window.BIRD.currentMission===23,null,{timeout:60000,polling:150});
await page.waitForTimeout(1500);
await page.evaluate(()=>{
  const g=window.BIRD;const bp=g.boss.pos;g.qaTeleport(bp.x-70,bp.y+18,bp.z+40,Math.atan2(bp.x-(bp.x-70),-(bp.z+40-bp.z)));
});
await page.waitForTimeout(1200);
await shot(page,'boss23_approach');
await page.evaluate(()=>{const g=window.BIRD;g.input.setAim(Math.atan2(g.boss.pos.x-g.player.pos.x,-(g.boss.pos.z-g.player.pos.z)),0.05);});
await page.waitForTimeout(600);
await shot(page,'boss23_close');
report.checks.bossBefore=await page.evaluate(()=>window.BIRD.qaState().boss);
await page.evaluate(()=>{const g=window.BIRD;[0,1,2,3].forEach(i=>g.qaBossDamageNode(i,10000));});
await page.waitForTimeout(800);
await shot(page,'boss23_nodesdead');
await page.evaluate(()=>{const g=window.BIRD;g.qaBossDamageNode(4,100000);});
await page.waitForTimeout(1600);
await shot(page,'boss23_finish');
report.checks.bossAfter=await page.evaluate(()=>window.BIRD.qaState());
// --- карты: по одной миссии на каждую из 12 карт
const mapMissions=[1,2,3,4,5,6,7,9,14,15,17,24];
for(const mid of mapMissions){
  await page.evaluate((id)=>window.BIRD.startMission(id),mid);
  await page.waitForFunction((id)=>window.BIRD.mode==='combat'&&window.BIRD.currentMission===id,mid,{timeout:60000,polling:150});
  await page.waitForTimeout(900);
  await page.evaluate(()=>{const g=window.BIRD;g.qaTeleport(g.player.pos.x,g.player.pos.y+120,g.player.pos.z,g.input.aimYaw);g.setKey('KeyW',true);});
  await page.waitForTimeout(1000);
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(700);
  await page.keyboard.up('KeyW');
  await shot(page,`map_mission${mid}`);
  report.states['mission'+mid]=await page.evaluate(()=>window.BIRD.qaState());
}
// --- вьюпорты: замеры прямоугольников HUD при активной миссии
await page.evaluate(()=>window.BIRD.startMission(4));
await page.waitForFunction(()=>window.BIRD.mode==='combat'&&window.BIRD.currentMission===4,null,{timeout:60000,polling:150});
await page.waitForTimeout(1000);
for(const [name,w,h] of [['360x800',360,800],['800x360',800,360],['1280x720',1280,720],['1920x1080',1920,1080]]){
  await page.setViewportSize({width:w,height:h});
  await page.waitForTimeout(700);
  const rects=await page.evaluate(()=>{
    const g=window.BIRD;g.engine.resize();
    return g.qaHudRects();
  });
  await page.waitForTimeout(300);
  await shot(page,`viewport_${name.replace('x','_')}`);
  const overlaps=[];
  const vis=rects.filter(r=>r.display!=='none'&&r.id!=='boss-bar');
  for(let i=0;i<vis.length;i++)for(let j=i+1;j<vis.length;j++){
    const a=vis[i],b=vis[j];
    const ox=Math.max(0,Math.min(a.right,b.right)-Math.max(a.x,b.x));
    const oy=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.y,b.y));
    if(ox>2&&oy>2)overlaps.push({a:a.id,b:b.id,ox:Math.round(ox),oy:Math.round(oy)});
  }
  report.rects[name]={rects,overlaps};
  log('viewport',name,'overlaps',overlaps.length);
}
// --- FPS: rAF-счётчик 5 сек на прогретой сцене (текущий вьюпорт 1920x1080)
await page.evaluate(()=>{const g=window.BIRD;g.qaTeleport(g.player.pos.x,g.player.pos.y+160,g.player.pos.z,0);g.setKey('KeyW',true);});
await page.waitForTimeout(2500);
report.fps=await page.evaluate(()=>window.BIRD.qaMeasureFPS(5));
await page.evaluate(()=>window.BIRD.setKey('KeyW',false));
await shot(page,'fps_scene_1920');
// пиксельная статистика пересвета (readPixels в том же кадре)
report.whiteFraction=await page.evaluate(()=>new Promise(res=>{
  requestAnimationFrame(()=>{
    try{
      const gl=window.BIRD.engine.renderer.getContext();
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      let white=0,n=0;
      for(let i=0;i<4096;i++){
        const x=(Math.random()*w)|0,y=(Math.random()*h)|0;
        const one=new Uint8Array(4);gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,one);
        if(one[0]>250&&one[1]>250&&one[2]>250)white++;n++;
      }
      res(white/n);
    }catch(e){res(-1);}
  });
}));
await page.close(); // освобождаем desktop WebGL2 перед мобильным контекстом
// --- телефон: touch-контекст, кнопки и стик
try{
  const mobCtx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15'});
  const mob=await mobCtx.newPage();
  mob.on('console',m=>{if(m.type()==='error')report.consoleErrors.push('MOBILE '+m.text().slice(0,240));});
  await mob.goto(BASE,{waitUntil:'domcontentloaded',timeout:60000});
  await mob.waitForFunction(()=>!document.getElementById('boot-enter').disabled,null,{timeout:60000,polling:150});
  await mob.tap('#boot-enter');
  await mob.waitForFunction(()=>window.BIRD&&window.BIRD.mode==='hangar',null,{timeout:60000,polling:150});
  await mob.waitForTimeout(900);
  await shot(mob,'mobile_hangar');
  await mob.evaluate(()=>window.BIRD.startMission(1));
  await mob.waitForFunction(()=>window.BIRD.mode==='combat',null,{timeout:60000,polling:150});
  await mob.waitForTimeout(900);
  await shot(mob,'mobile_flight_start');
  const touchVisible=await mob.evaluate(()=>{const e=document.getElementById('touch-ui');return e?getComputedStyle(e).display:'no-el';});
  report.checks.mobileTouchUI=touchVisible;
  // тап ВЗЛЁТ, затем КЛЮВ
  const jumpBox=await mob.locator('#tbtn-jump').boundingBox();
  if(jumpBox)await mob.touchscreen.tap(jumpBox.x+jumpBox.width/2,jumpBox.y+jumpBox.height/2);
  await mob.waitForTimeout(700);
  const fireBox=await mob.locator('#tbtn-fire').boundingBox();
  if(fireBox)await mob.touchscreen.tap(fireBox.x+fireBox.width/2,fireBox.y+fireBox.height/2);
  await mob.waitForTimeout(900);
  await shot(mob,'mobile_flight_tap');
  // стик: pointer-события через evaluate (pointerdown/move на joy-base)
  await mob.evaluate(()=>{
    const joy=document.getElementById('joy-base');const r=joy.getBoundingClientRect();
    const cx=r.left+r.width/2,cy=r.top+r.height/2;
    joy.dispatchEvent(new PointerEvent('pointerdown',{clientX:cx,clientY:cy-30,bubbles:true,pointerId:7}));
    joy.dispatchEvent(new PointerEvent('pointermove',{clientX:cx,clientY:cy-44,bubbles:true,pointerId:7}));
  });
  await mob.waitForTimeout(1000);
  await shot(mob,'mobile_joystick');
  report.checks.mobileState=await mob.evaluate(()=>window.BIRD.qaState());
  await mobCtx.close();
}catch(e){report.checks.mobileError=String(e).slice(0,300);log('mobile failed',e);}
report.checks.finalErrors=report.consoleErrors.length;
report.finished=new Date().toISOString();
writeFileSync(`${QA}/report.json`,JSON.stringify(report,null,2));
console.log(JSON.stringify({shots:report.shots,errors:report.consoleErrors.length,warnings:report.consoleWarnings,fps:report.fps,gpu:report.gpu,white:report.whiteFraction,checks:report.checks},null,1).slice(0,4000));
await Promise.race([browser.close(),new Promise(r=>setTimeout(r,2500))]);
process.exit(report.consoleErrors.length?2:0);
