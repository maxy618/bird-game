// Портреты командиров и боссов v2.0: реальные фото-иллюстрации с фоллбэком на тактический SVG.
const F={wagner:'#ff5a3c',ru:'#5aa8ff',ukr:'#ffd24d',africa:'#c9a35c',isis:'#8a8a8a'};
export const PORTRAIT_FILES={
  prigozhin:'./portraits/prigozhin.jpg',
  utkin:'./portraits/utkin.jpg',
  vks:'./portraits/vks.jpg',
  surovikin:'./portraits/surovikin.jpg',
  admiral:'./portraits/admiral.jpg',
  magyar:'./portraits/magyar.jpg',
  africa:'./portraits/africa.jpg',
  isis:'./portraits/isis.jpg',
  bossvalk:'./portraits/bossvalk.jpg',
  bossfrig:'./portraits/bossfrig.jpg',
};
if(typeof Image!=='undefined'){
  for(const u of Object.values(PORTRAIT_FILES)){const im=new Image();im.src=u;}
}
const NAMES={
  prigozhin:'Евгений Пригожин',utkin:'Дмитрий Уткин «Вагнер»',vks:'Командир ВКС РФ',
  surovikin:'Командующий ОГВ',admiral:'Командир флотилии',magyar:'«Мадяр» · Отряд «Крыло»',
  africa:'Командир Африканского корпуса',isis:'Полевой командир',bossvalk:'Валькирия',bossfrig:'Дредноут'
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
  return {prigozhin:'wagner',utkin:'wagner',vks:'ru',surovikin:'ru',admiral:'ru',magyar:'ukr',africa:'africa',isis:'isis',bossvalk:'isis',bossfrig:'isis'}[id]||'wagner';
}
export function enemyCommanderPortrait(enemyFaction,missionId){
  if(missionId===23||missionId===39)return 'bossvalk';
  if(missionId===24||missionId===40)return 'bossfrig';
  if(enemyFaction==='isis')return 'isis';
  if(enemyFaction==='ukr')return 'magyar';
  if(enemyFaction==='ru')return 'vks';
  if(enemyFaction==='africa')return 'africa';
  return 'isis';
}
