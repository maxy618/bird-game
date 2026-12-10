import './ui/styles.css';
import { Game } from './game/Game.js';
const fatal=document.getElementById('fatal');
window.addEventListener('error',e=>{
  fatal.hidden=false;
  fatal.innerHTML=`<div style="font-family:'Chakra Petch';font-size:22px">ОШИБКА ЗАГРУЗКИ</div><div style="color:#9fb4c8;max-width:640px">${String(e.message||e.error||'unknown')}</div><button onclick="location.reload()">ПОПРОБОВАТЬ СНОВА</button>`;
});
if(window.matchMedia&&(window.matchMedia('(pointer:coarse)').matches||window.matchMedia('(any-pointer:coarse)').matches))document.body.classList.add('touch');
window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')document.body.classList.add('touch');},{passive:true});
// Material You ripple на всех кнопках (делегирование, один обработчик)
document.addEventListener('pointerdown',e=>{
  const b=e.target.closest('.btn,.fac-arrow,.st-chip,.bird-chip,.tbtn,.nav-arrow,.cd-btn,.mb-btn');if(!b)return;
  const r=b.getBoundingClientRect();const d=Math.max(r.width,r.height);
  const s=document.createElement('span');s.className='ripple';
  s.style.width=s.style.height=d+'px';
  s.style.left=(e.clientX-r.left-d/2)+'px';s.style.top=(e.clientY-r.top-d/2)+'px';
  b.appendChild(s);setTimeout(()=>s.remove(),600);
});
window.__pwaInstallPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();window.__pwaInstallPrompt=e;});
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>{});
}
function enterFullscreenLandscape(){
  if(!document.body.classList.contains('touch'))return;
  try{
    const request=document.documentElement.requestFullscreen?.({navigationUI:'hide'});
    if(request&&typeof request.then==='function'){
      request.then(()=>{
        try{screen.orientation?.lock?.('landscape')?.catch?.(()=>{});}catch(e){}
      }).catch(()=>{});
    }
  }catch(e){}
}
async function boot(){
  const fill=document.getElementById('boot-fill'),step=document.getElementById('boot-step'),btn=document.getElementById('boot-enter');
  const prog=async(pct,label)=>{fill.style.width=pct+'%';step.textContent=label;await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,10)));};
  await prog(12,'WebGL2…');
  const webgl2=!!document.createElement('canvas').getContext('webgl2');
  if(!webgl2)throw new Error('WebGL2 не поддерживается этим браузером');
  await prog(34,'Небо и свет…');
  const game=new Game(document.getElementById('game'));
  window.BIRD=game;
  window.__game=game;
  await prog(58,'Мир и карты…');
  await game.ready;
  await prog(82,'Анатомия птиц…');
  await prog(100,'Ангар готов');
  btn.disabled=false;
  btn.addEventListener('click',()=>{enterFullscreenLandscape();game.enterHangar();});
  let last=performance.now();
  const loop=(t)=>{
    const dt=(t-last)/1000;last=t;
    try{game.update(dt);}catch(err){console.error(err);}
    // FPS EMA для HUD
    game.fpsEstimate=game.fpsEstimate?game.fpsEstimate*0.92+(1/Math.max(dt,0.001))*0.08:60;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
boot().catch(err=>{
  document.getElementById('boot-error').textContent=String(err&&err.message||err);
  console.error(err);
});
