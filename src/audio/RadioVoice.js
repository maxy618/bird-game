// Военный радиотракт: локальный нейро-TTS (Silero v4 + Piper) через полосовой фильтр 340–3050 Гц, сатуратор, PTT-шумодав и фон эфира.
export class RadioVoice{
  constructor(audio){
    this.audio=audio;
    this.manifest={};
    this.buffers=new Map();
    this.queue=[];
    this.playing=false;
    this._token=0;
    this._timer=null;
    this._activeSrc=null;
    this._activeNoise=null;
    this._shaperCurve=null;
    this._noiseBuf=null;
    this._pttBuf=null;
    this._rogerBuf=null;
    this.loadManifest();
  }

  async loadManifest(){
    try{
      const r=await fetch('./assets/audio/radio/manifest.json',{cache:'no-cache'});
      if(r.ok)this.manifest=await r.json();
    }catch(e){}
  }

  _ensureDsp(){
    const ctx=this.audio&&this.audio.ctx;
    if(!ctx)return null;
    if(!this._shaperCurve){
      const n=1024,c=new Float32Array(n);
      for(let i=0;i<n;i++){
        const x=(i*2)/n-1;
        c[i]=Math.tanh(x*2.4);
      }
      this._shaperCurve=c;
    }
    if(!this._noiseBuf){
      const len=Math.floor(ctx.sampleRate*2.0);
      const b=ctx.createBuffer(1,len,ctx.sampleRate);
      const d=b.getChannelData(0);
      let last=0;
      for(let i=0;i<len;i++){
        const w=Math.random()*2-1;
        last=last*0.65+w*0.35;
        d[i]=last*0.5;
      }
      this._noiseBuf=b;
    }
    if(!this._pttBuf){
      const len=Math.floor(ctx.sampleRate*0.045);
      const b=ctx.createBuffer(1,len,ctx.sampleRate);
      const d=b.getChannelData(0);
      for(let i=0;i<len;i++){
        const t=i/ctx.sampleRate;
        const env=Math.exp(-t*95);
        d[i]=env*(Math.sin(t*2*Math.PI*620)*0.45+(Math.random()*2-1)*0.55);
      }
      this._pttBuf=b;
    }
    if(!this._rogerBuf){
      const len=Math.floor(ctx.sampleRate*0.09);
      const b=ctx.createBuffer(1,len,ctx.sampleRate);
      const d=b.getChannelData(0);
      for(let i=0;i<len;i++){
        const t=i/ctx.sampleRate;
        const f=t<0.045?1750:1380;
        const env=Math.sin(Math.min(1,t/0.09)*Math.PI);
        d[i]=env*0.28*Math.sin(t*2*Math.PI*f);
      }
      this._rogerBuf=b;
    }
    return ctx;
  }

  async _getBuffer(id){
    const ctx=this.audio&&this.audio.ctx;
    if(!ctx||!this.audio.enabled)return null;
    if(this.buffers.has(id))return this.buffers.get(id);
    const meta=this.manifest[id];
    if(!meta||!meta.file)return null;
    try{
      const r=await fetch('./'+meta.file);
      if(!r.ok)return null;
      const ab=await r.arrayBuffer();
      const buf=await ctx.decodeAudioData(ab);
      this.buffers.set(id,buf);
      return buf;
    }catch(e){return null;}
  }

  preloadIds(ids){
    if(!this.audio||!this.audio.enabled)return;
    for(const id of ids){if(id)this._getBuffer(id);}
  }

  stop(){
    this._token++;
    this.queue.length=0;
    this.playing=false;
    if(this._timer){clearTimeout(this._timer);this._timer=null;}
    try{this._activeSrc?.stop();}catch(e){}
    try{this._activeNoise?.stop();}catch(e){}
    this._activeSrc=null;
    this._activeNoise=null;
  }

  // Воспроизвести массив или одну реплику: [{ id, speaker, text }, ...]
  say(items,onShow,onDone){
    const list=Array.isArray(items)?items:[items];
    const clean=list.filter(Boolean);
    if(!clean.length){onDone?.();return;}
    for(const it of clean){
      this.queue.push({...it,onShow,onDone:it===clean[clean.length-1]?onDone:null});
    }
    if(this.audio?.enabled)this.preloadIds(clean.map(x=>x.id));
    if(!this.playing)this._next();
  }

  async _next(){
    if(!this.queue.length){this.playing=false;return;}
    this.playing=true;
    const tok=this._token;
    const item=this.queue.shift();
    const meta=item.id&&this.manifest[item.id];
    const text=item.text||(meta&&meta.text)||'';
    const speaker=item.speaker||(meta&&meta.speaker)||'hq';
    const estDur=meta&&meta.dur?Math.max(1.8,meta.dur+0.4):Math.max(2.2,Math.min(6.5,text.length*0.062));

    item.onShow?.({id:item.id,speaker,text,dur:estDur});

    let waitMs=estDur*1000;
    if(this.audio?.enabled&&this.audio.ctx&&item.id){
      const buf=await this._getBuffer(item.id);
      if(tok!==this._token)return;
      if(buf){
        this._playFiltered(buf);
        waitMs=(buf.duration+0.25)*1000;
      }
    }

    this._timer=setTimeout(()=>{
      if(tok!==this._token)return;
      item.onDone?.();
      this._next();
    },waitMs);
  }

  _playFiltered(voiceBuf){
    const ctx=this._ensureDsp();
    if(!ctx||!this.audio.buses?.radio)return;
    const now=ctx.currentTime;
    const out=this.audio.buses.radio;

    // 1. Щелчок тангенты PTT на входе
    const ptt1=ctx.createBufferSource();ptt1.buffer=this._pttBuf;
    const gPtt=ctx.createGain();gPtt.gain.value=0.35;
    ptt1.connect(gPtt);gPtt.connect(out);
    ptt1.start(now);

    // 2. Полосовой тракт военной рации: HP 340 Гц -> Peak 1450 Гц -> Сатуратор -> LP 3050 Гц
    const hp=ctx.createBiquadFilter();hp.type='highpass';hp.frequency.value=340;hp.Q.value=0.8;
    const peak=ctx.createBiquadFilter();peak.type='peaking';peak.frequency.value=1480;peak.Q.value=1.1;peak.gain.value=4.5;
    const shaper=ctx.createWaveShaper();shaper.curve=this._shaperCurve;shaper.oversample='2x';
    const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3050;lp.Q.value=0.9;
    const masterV=ctx.createGain();masterV.gain.value=0.86;

    hp.connect(peak);peak.connect(shaper);shaper.connect(lp);lp.connect(masterV);masterV.connect(out);

    const src=ctx.createBufferSource();
    src.buffer=voiceBuf;
    src.connect(hp);
    src.start(now+0.04);
    this._activeSrc=src;

    // 3. Фоновое эфирное шипение (через тот же тракт)
    const ns=ctx.createBufferSource();ns.buffer=this._noiseBuf;ns.loop=true;
    const nGain=ctx.createGain();nGain.gain.value=0.042;
    ns.connect(nGain);nGain.connect(hp);
    ns.start(now+0.02);
    ns.stop(now+voiceBuf.duration+0.12);
    this._activeNoise=ns;

    // 4. Роджер-бип + закрытие шумодава по окончании фразы
    const endT=now+voiceBuf.duration+0.07;
    const rgr=ctx.createBufferSource();rgr.buffer=this._rogerBuf;
    const rGain=ctx.createGain();rGain.gain.value=0.22;
    rgr.connect(rGain);rGain.connect(out);
    rgr.start(endT);
  }
}
