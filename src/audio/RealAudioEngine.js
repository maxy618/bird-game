// Только реальные сэмплы (§11): события без файла в манифесте молча пропускаются. Осцилляторов нет вообще.
// Аудио выключено по умолчанию; контекст создаётся только по явному действию пользователя (enable()).
export class RealAudioEngine{
  constructor(){
    this.enabled=false;this.ctx=null;this.manifest={birds:{},sfx:{}};this.buffers=new Map();this.roundRobin={};
    this.buses=null;this.loaded=false;this.playingStarted=false;
  }
  async loadManifest(){
    try{
      const r=await fetch('./assets/audio/audio_manifest.json',{cache:'no-cache'});
      if(r.ok)this.manifest=await r.json();
    }catch(e){/* офлайн: манифест пуст, звук молчит — и это корректное поведение */}
    this.loaded=true;
    return this.manifest;
  }
  enable(){
    if(this.enabled)return true;
    if(!this.ctx){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return false;
      this.ctx=new AC();
    }
    if(this.ctx.state==='suspended')this.ctx.resume();
    const mk=(name,g)=>{const n=this.ctx.createGain();n.gain.value=g;n.connect(this.ctx.destination);return n;};
    const comp=this.ctx.createDynamicsCompressor();
    comp.threshold.value=-18;comp.connect(this.ctx.destination);
    this.buses={sfx:mk('sfx',0.9),birds:mk('birds',0.8),radio:mk('radio',0.7),music:mk('music',0.6),ui:mk('ui',0.6)};
    for(const k of Object.keys(this.buses)){const n=this.buses[k];n.disconnect();n.connect(comp);}
    this.enabled=true;this.playingStarted=true;
    return true;
  }
  disable(){this.enabled=false;if(this.ctx)this.ctx.suspend();}
  setListener(pos,fwd){
    if(!this.enabled||!this.ctx)return;
    const l=this.ctx.listener;
    try{
      if(l.positionX){l.positionX.value=pos.x;l.positionY.value=pos.y;l.positionZ.value=pos.z;
        l.forwardX.value=fwd.x;l.forwardY.value=fwd.y;l.forwardZ.value=fwd.z;
        l.upX.value=0;l.upY.value=1;l.upZ.value=0;}
      else{l.setPosition(pos.x,pos.y,pos.z);l.setOrientation(fwd.x,fwd.y,fwd.z,0,1,0);}
    }catch(e){}
  }
  async preload(url){
    if(!this.ctx||this.buffers.has(url))return;
    try{
      const r=await fetch(url);if(!r.ok)return;
      const ab=await r.arrayBuffer();
      const buf=await this.ctx.decodeAudioData(ab);
      this.buffers.set(url,buf);
    }catch(e){/* битый/недоступный файл — событие пропускается */}
  }
  playBird(speciesId,pos,{vol=0.7,pitchJitter=0.06}={}){
    if(!this.enabled||!this.ctx)return false;
    const list=(this.manifest.birds&&this.manifest.birds[speciesId])||[];
    if(!list.length)return false; // нет сэмпла — тишина, никакой замены осциллятором
    this.roundRobin[speciesId]=((this.roundRobin[speciesId]||0)+1)%list.length;
    const url=list[this.roundRobin[speciesId]];
    const buf=this.buffers.get(url);
    if(!buf){this.preload(url);return false;}
    return this.playBuffer(buf,pos,this.buses.birds,vol,pitchJitter);
  }
  playSfx(event,pos,{vol=0.8}={}){
    if(!this.enabled||!this.ctx)return false;
    const url=this.manifest.sfx&&this.manifest.sfx[event];
    if(!url)return false;
    const buf=this.buffers.get(url);
    if(!buf){this.preload(url);return false;}
    return this.playBuffer(buf,pos,this.buses.sfx,vol,0.03);
  }
  playBuffer(buf,pos,bus,vol,jitter){
    const src=this.ctx.createBufferSource();src.buffer=buf;
    src.playbackRate.value=1+(Math.random()-0.5)*2*jitter;
    const g=this.ctx.createGain();g.gain.value=vol;
    let out=g;
    if(pos&&this.ctx.listener){
      const p=this.ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';
      p.refDistance=18;p.maxDistance=900;
      p.positionX.value=pos.x;p.positionY.value=pos.y;p.positionZ.value=pos.z;
      g.connect(p);out=p;
    }
    src.connect(g);out.connect(bus);
    src.start();
    return true;
  }
}
