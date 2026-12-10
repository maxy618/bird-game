// Портреты командиров и боссов: реальные иллюстрации с тактическим оформлением.
const F={
  train:'#7ad0ff',wagner:'#ff5a3c',ru:'#5aa8ff',africa:'#c9a35c',
  ukr:'#ffd24d',magyar:'#a8e05a',sso:'#74b8ff',
  usa:'#6cb8ff',usmc:'#8cb48c',nato:'#56d8c0',de:'#96c870',uk:'#98b8d8',
  isis:'#8a8a8a',tuareg:'#d49a48'
};
export const PORTRAIT_FILES={
  prigozhin:'./portraits/prigozhin.jpg',
  utkin:'./portraits/utkin.jpg',
  lotus:'./portraits/lotus.jpg',
  vks:'./portraits/vks.jpg',
  surovikin:'./portraits/surovikin.jpg',
  admiral:'./portraits/admiral.jpg',
  teplinsky:'./portraits/teplinsky.jpg',
  magyar:'./portraits/magyar.jpg',
  africa:'./portraits/africa.jpg',
  tuareg:'./portraits/tuareg.jpg',
  isis:'./portraits/isis.jpg',
  usa:'./portraits/usa.jpg',
  nato:'./portraits/nato.jpg',
  train:'./portraits/vks.jpg',
  bossvalk:'./portraits/bossvalk.jpg',
  bossfrig:'./portraits/bossfrig.jpg',
};
if(typeof Image!=='undefined'){
  for(const u of Object.values(PORTRAIT_FILES)){const im=new Image();im.src=u;}
}
const NAMES={
  prigozhin:'Евгений Пригожин',utkin:'Дмитрий Уткин «Вагнер»',lotus:'Антон Елизаров «Лотос»',
  vks:'Виктор Бондарев · ВКС РФ',surovikin:'Сергей Суровикин · ОГВ',admiral:'Александр Витко · ЧФ РФ',
  teplinsky:'Михаил Теплинский · ВДВ',magyar:'Роберт Бровди «Мадяр» · 414-й БПС',
  africa:'Юнус-Бек Евкуров · Африканский корпус',tuareg:'Ияд Аг Гали · CSP/JNIM',
  isis:'Тархан Батирашвили «аш-Шишани» · ИГИЛ',
  usa:'Ген. Стивен Таунсенд · CENTCOM/JSOC',
  nato:'Ген. Брюно Гибер · ЕС / НАТО',
  train:'Старший инструктор лётного полигона',
  bossvalk:'Крейсер ИГИЛ «Валькирия»',bossfrig:'Флагман «Дредноут»'
};
export function portraitSVG(id,size=96){
  const src=PORTRAIT_FILES[id]||PORTRAIT_FILES.prigozhin;
  const fac=factionOfCommander(id);
  const accent=F[fac]||'#ff5a3c';
  const h=Math.round(size*1.18);
  const title=NAMES[id]||'Командир';
  return `<div class="portrait-frame" style="width:${size}px;height:${h}px;border-color:${accent};box-shadow:0 0 18px ${accent}33">
    <img class="portrait-img" src="${src}" alt="${title}" loading="eager"/>
    <span class="pf-scan"></span>
  </div>`;
}
export function factionOfCommander(id){
  return {
    prigozhin:'wagner',utkin:'wagner',lotus:'wagner',
    vks:'ru',surovikin:'ru',admiral:'ru',teplinsky:'ru',
    magyar:'ukr',africa:'africa',tuareg:'tuareg',isis:'isis',
    usa:'usa',nato:'nato',train:'train',bossvalk:'isis',bossfrig:'isis'
  }[id]||'ru';
}
export function enemyCommanderPortrait(enemyFaction,missionId,bossKind=null){
  if(bossKind==='valkyria'||missionId===99)return 'bossvalk';
  if(bossKind==='frigate'||missionId===100)return 'bossfrig';
  if(enemyFaction==='isis')return (missionId>=59&&missionId<=76)?'tuareg':'isis';
  if(enemyFaction==='ukr'||enemyFaction==='magyar'||enemyFaction==='sso')return 'magyar';
  if(enemyFaction==='ru'||enemyFaction==='wagner')return 'vks';
  if(enemyFaction==='usa'||enemyFaction==='usmc')return 'usa';
  if(enemyFaction==='nato'||enemyFaction==='uk'||enemyFaction==='de')return 'nato';
  if(enemyFaction==='africa')return 'africa';
  return 'isis';
}
