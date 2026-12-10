// Ассет-пайплайн §11: реальные сэмплы Xeno-Canto по латинским именам (3–5 на вид, round-robin в движке).
// Без сети: пишет валидный пустой манифест — движок молчит корректно (никаких осцилляторов).
import { writeFileSync,mkdirSync,readFileSync } from 'node:fs';
const src=readFileSync(new URL('../src/birds/BirdSpecs.js',import.meta.url),'utf8');
const latins=[...src.matchAll(/'([A-Z][a-z]+ [a-z]+)(?: [a-z]+)?'/g)].map(m=>m[1]);
const unique=[...new Set(latins)];
const manifest={generated:new Date().toISOString(),note:'Xeno-Canto API (CC). Пустой список = событие пропускается движком молча.',birds:{},sfx:{}};
let ok=0;
for(const bin of unique){
  const id=Object.keys(manifest.birds).length;
  try{
    const url=`https://xeno-canto.org/api/2/recordings?query=${encodeURIComponent(bin)}&page=1`;
    const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),8000);
    const r=await fetch(url,{signal:ctl.signal});clearTimeout(t);
    if(!r.ok)continue;
    const j=await r.json();
    const files=(j.recordings||[]).slice(0,5).map(rec=>rec.file).filter(Boolean);
    if(files.length){manifest.birds[bin.split(' ')[0].toLowerCase()+'_'+id]=files;ok++;}
  }catch(e){/* офлайн — пропускаем */}
}
mkdirSync(new URL('../public/assets/audio/',import.meta.url),{recursive:true});
writeFileSync(new URL('../public/assets/audio/audio_manifest.json',import.meta.url),JSON.stringify(manifest,null,2));
console.log(`manifest: видов с аудио ${ok}/${unique.length}`);
