import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

// Сверхбыстрый 4-проходный HDR-Блюм (quarter-res Extract + Separable H/V Blur + Additive): в ~4x быстрее UnrealBloomPass при мягком реалистичном ореоле.
class FastBloomPass extends Pass{
  constructor(w,h,strength=0.16,threshold=0.88){
    super();
    this.strength=strength;
    this.threshold=threshold;
    this.needsSwap=false;
    const rw=Math.max(64,Math.floor(w/4)),rh=Math.max(64,Math.floor(h/4));
    this.rtA=new THREE.WebGLRenderTarget(rw,rh,{type:THREE.HalfFloatType});
    this.rtB=new THREE.WebGLRenderTarget(rw,rh,{type:THREE.HalfFloatType});
    this.invRes=new THREE.Vector2(1/rw,1/rh);

    this.extractMat=new THREE.ShaderMaterial({
      uniforms:{tDiffuse:{value:null},threshold:{value:threshold}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
      fragmentShader:`uniform sampler2D tDiffuse;uniform float threshold;varying vec2 vUv;
        void main(){
          vec4 c=texture2D(tDiffuse,vUv);
          float l=dot(c.rgb,vec3(0.2126,0.7152,0.0722));
          float w=smoothstep(threshold-0.08,threshold+0.35,l);
          gl_FragColor=vec4(c.rgb*w,1.0);
        }`
    });
    const blurFS=`uniform sampler2D tDiffuse;uniform vec2 dir;varying vec2 vUv;
      void main(){
        vec3 s=texture2D(tDiffuse,vUv).rgb*0.227027;
        vec2 o1=dir*1.384615; vec2 o2=dir*3.230769;
        s+=(texture2D(tDiffuse,vUv+o1).rgb+texture2D(tDiffuse,vUv-o1).rgb)*0.316216;
        s+=(texture2D(tDiffuse,vUv+o2).rgb+texture2D(tDiffuse,vUv-o2).rgb)*0.070270;
        gl_FragColor=vec4(s,1.0);
      }`;
    this.blurHMat=new THREE.ShaderMaterial({
      uniforms:{tDiffuse:{value:this.rtA.texture},dir:{value:new THREE.Vector2(this.invRes.x,0)}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
      fragmentShader:blurFS
    });
    this.blurVMat=new THREE.ShaderMaterial({
      uniforms:{tDiffuse:{value:this.rtB.texture},dir:{value:new THREE.Vector2(0,this.invRes.y)}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
      fragmentShader:blurFS
    });
    this.addMat=new THREE.ShaderMaterial({
      uniforms:{tBloom:{value:this.rtA.texture},strength:{value:strength}},
      vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
      fragmentShader:`uniform sampler2D tBloom;uniform float strength;varying vec2 vUv;
        void main(){gl_FragColor=vec4(texture2D(tBloom,vUv).rgb*strength,1.0);}`,
      blending:THREE.AdditiveBlending,depthTest:false,depthWrite:false,transparent:true
    });
    this.quad=new FullScreenQuad();
  }
  setSize(w,h){
    const rw=Math.max(64,Math.floor(w/4)),rh=Math.max(64,Math.floor(h/4));
    this.rtA.setSize(rw,rh);this.rtB.setSize(rw,rh);
    this.invRes.set(1/rw,1/rh);
    this.blurHMat.uniforms.dir.value.set(this.invRes.x,0);
    this.blurVMat.uniforms.dir.value.set(0,this.invRes.y);
  }
  render(renderer,writeBuffer,readBuffer){
    if(this.strength<=0.01)return;
    const oldTarget=renderer.getRenderTarget();
    const oldAutoClear=renderer.autoClear;
    renderer.autoClear=false;

    this.extractMat.uniforms.tDiffuse.value=readBuffer.texture;
    this.extractMat.uniforms.threshold.value=this.threshold;
    this.quad.material=this.extractMat;
    renderer.setRenderTarget(this.rtA);
    renderer.clear();
    this.quad.render(renderer);

    this.blurHMat.uniforms.tDiffuse.value=this.rtA.texture;
    this.quad.material=this.blurHMat;
    renderer.setRenderTarget(this.rtB);
    renderer.clear();
    this.quad.render(renderer);

    this.blurVMat.uniforms.tDiffuse.value=this.rtB.texture;
    this.quad.material=this.blurVMat;
    renderer.setRenderTarget(this.rtA);
    renderer.clear();
    this.quad.render(renderer);

    this.addMat.uniforms.tBloom.value=this.rtA.texture;
    this.addMat.uniforms.strength.value=this.strength;
    this.quad.material=this.addMat;
    renderer.setRenderTarget(this.renderToScreen?null:readBuffer);
    this.quad.render(renderer);

    renderer.autoClear=oldAutoClear;
    renderer.setRenderTarget(oldTarget);
  }
  dispose(){
    this.rtA.dispose();this.rtB.dispose();
    this.extractMat.dispose();this.blurHMat.dispose();this.blurVMat.dispose();this.addMat.dispose();
    this.quad.dispose();
  }
}

export class RenderPipeline{
  constructor(renderer){
    this.renderer=renderer;this.frame=0;
    this.bloomStrength=0.16;
    this.composer=null;this.renderPass=null;this.bloomPass=null;
    this._w=1280;this._h=720;this._dpr=1;
  }
  initComposer(scene,camera){
    try{
      const w=Math.max(1,window.innerWidth),h=Math.max(1,window.innerHeight);
      const rt=new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,samples:0});
      this.composer=new EffectComposer(this.renderer,rt);
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(w,h);
      this.renderPass=new RenderPass(scene,camera);
      this.bloomPass=new FastBloomPass(w,h,this.bloomStrength,0.88);
      const outPass=new OutputPass();
      this.composer.addPass(this.renderPass);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(outPass);
      this._w=w;this._h=h;
    }catch(_){this.composer=null;}
  }
  setBloom(strength){
    this.bloomStrength=strength;
    if(this.bloomPass)this.bloomPass.strength=strength;
  }
  resize(w,h,dpr){
    this._w=w;this._h=h;this._dpr=dpr||this.renderer.getPixelRatio();
    if(this.composer){
      this.composer.setPixelRatio(this._dpr);
      this.composer.setSize(w,h);
    }
  }
  render(scene,camera){
    if(this.bloomStrength>0.01){
      if(!this.composer)this.initComposer(scene,camera);
      if(this.composer){
        this.renderPass.scene=scene;
        this.renderPass.camera=camera;
        this.composer.render();
        this.frame++;
        return;
      }
    }
    this.renderer.render(scene,camera);
    this.frame++;
  }
}
