// LAZZY2WICE FM (§11): SoundCloud-виджет лениво, только по нажатию Play пользователем.
// iframe создаётся с реальным размером (не 1×1) вне экрана; до Play виджета нет вообще.
export class LazzyRadio{
  constructor(){
    this.playing=false;this.widget=null;this.iframe=null;this.ready=false;this.trackIndex=0;
    this.tracks=[{title:'LAZZY2WICE · стрим',url:'https://soundcloud.com/lazzy2wice'}];
    this.onState=null;
  }
  async ensureWidget(container){
    if(this.widget)return this.widget;
    if(!document.querySelector('script[src*="w.soundcloud.com/player/api.js"]')){
      await new Promise((res,rej)=>{
        const s=document.createElement('script');s.src='https://w.soundcloud.com/player/api.js';
        s.onload=res;s.onerror=res;document.head.appendChild(s);
      });
    }
    const holder=document.createElement('div');
    holder.style.cssText='position:fixed;left:-1200px;top:-1200px;width:600px;height:166px;overflow:hidden;z-index:-1';
    holder.innerHTML=`<iframe width="600" height="166" scrolling="no" frameborder="no" allow="autoplay"
      src="https://w.soundcloud.com/player/?url=https%3A//soundcloud.com/lazzy2wice&color=%23ff5500&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=true"></iframe>`;
    container.appendChild(holder);
    this.iframe=holder.querySelector('iframe');
    this.holder=holder;
    try{
      if(window.SC&&window.SC.Widget){
        this.widget=window.SC.Widget(this.iframe);
        this.widget.bind(window.SC.Widget.Events.READY,()=>{this.ready=true;});
        this.widget.bind(window.SC.Widget.Events.PLAY,()=>{this.playing=true;this.emit();});
        this.widget.bind(window.SC.Widget.Events.PAUSE,()=>{this.playing=false;this.emit();});
        this.widget.bind(window.SC.Widget.Events.FINISH,()=>{this.playing=false;this.emit();});
      }
    }catch(e){/* виджет недоступен — состояние STANDBY, ошибок в консоль не бросаем */}
    return this.widget;
  }
  emit(){if(this.onState)this.onState(this.playing?'LAZZY FM · ИГРАЕТ':'LAZZY FM · STANDBY',this.playing);}
  async toggle(container){
    try{
      if(!this.widget)await this.ensureWidget(container);
      if(this.widget&&this.ready!==false){
        if(this.playing)this.widget.pause();else this.widget.play();
        // события PLAY/PAUSE обновят состояние; страховочный таймер:
        setTimeout(()=>this.emit(),350);
        return;
      }
      throw new Error('no widget');
    }catch(e){
      this.playing=!this.playing;this.emit();
    }
  }
  next(){this.trackIndex=(this.trackIndex+1)%this.tracks.length;if(this.widget&&this.widget.next)this.widget.next();}
  prev(){this.trackIndex=(this.trackIndex-1+this.tracks.length)%this.tracks.length;if(this.widget&&this.widget.prev)this.widget.prev();}
  shuffle(){if(this.widget&&this.widget.next)this.widget.next();}
  setVolume(v){if(this.widget&&this.widget.setVolume)this.widget.setVolume(Math.round(v*100));}
}
