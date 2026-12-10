import * as THREE from 'three';
// Шейдеры v2.0: объёмное многослойное небо с перистыми облаками и атмосферным горизонтом + живая вода.
export function skyMaterial(mood){
  return new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,
    uniforms:{
      top:{value:new THREE.Color(mood.skyTop)},mid:{value:new THREE.Color(mood.skyMid)},
      bot:{value:new THREE.Color(mood.skyBot)},sunDir:{value:new THREE.Vector3(...mood.sunDir).normalize()},
      sunColor:{value:new THREE.Color(mood.sunColor)},sunI:{value:mood.sunI??1.2},
      time:{value:0}
    },
    vertexShader:`
      varying vec3 vW;
      void main(){
        vW = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader:`
      varying vec3 vW;
      uniform vec3 top, mid, bot, sunColor, sunDir;
      uniform float sunI, time;
      float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise2(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
        return mix(mix(hash2(i),hash2(i+vec2(1.0,0.0)),f.x),mix(hash2(i+vec2(0.0,1.0)),hash2(i+vec2(1.0,1.0)),f.x),f.y);
      }
      float fbm2(vec2 p){return noise2(p)*0.55+noise2(p*2.13+3.1)*0.3+noise2(p*4.4-1.7)*0.15;}
      void main(){
        float h = clamp(vW.y, -1.0, 1.0);
        vec3 c = h > 0.14
          ? mix(mid, top, smoothstep(0.14, 0.80, h))
          : mix(bot, mid, smoothstep(-0.20, 0.14, h));
        // Лёгкая дымка атмосферного горизонта + верхние высотные облака
        float haz = exp(-abs(h)*7.5)*0.22;
        c = mix(c, bot*1.06, haz);
        if(h > 0.03){
          vec2 uv = vW.xz / max(h + 0.16, 0.18) * 1.4 + vec2(time*0.008, -time*0.004);
          float cl = smoothstep(0.48, 0.82, fbm2(uv));
          float lit = 0.55 + 0.45 * clamp(dot(vW, sunDir), 0.0, 1.0);
          vec3 clCol = mix(mid*1.12, sunColor*0.9 + vec3(0.45), lit);
          c = mix(c, clCol, cl * smoothstep(0.03, 0.25, h) * 0.42);
        }
        float s = max(dot(vW, sunDir), 0.0);
        c += sunColor * (pow(s, 1400.0) * 1.5 * sunI + pow(s, 32.0) * 0.26 * sunI + pow(s, 3.2) * 0.085);
        c = clamp(c, 0.0, 3.6);
        gl_FragColor = vec4(c, 1.0);
      }
    `
  });
}

export function waterMaterial(mood){
  return new THREE.ShaderMaterial({
    transparent:false,fog:true,
    uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{
      sunDir:{value:new THREE.Vector3(...mood.sunDir).normalize()},
      deep:{value:new THREE.Color(mood.water||0x14425e)},
      sky:{value:new THREE.Color(mood.skyMid)},
      sunColor:{value:new THREE.Color(mood.sunColor)},
      time:{value:0}
    }]),
    vertexShader:`
      #include <fog_pars_vertex>
      varying vec3 vW;
      uniform float time;
      void main(){
        vec3 p = position;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        float w1 = sin(wp.x * 0.09 + time * 1.4) * 0.13;
        float w2 = cos(wp.z * 0.13 - time * 1.1) * 0.10;
        wp.y += w1 + w2;
        vW = wp.xyz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader:`
      #include <fog_pars_fragment>
      varying vec3 vW;
      uniform vec3 deep, sky, sunColor, sunDir;
      uniform float time;
      void main(){
        vec3 V = normalize(cameraPosition - vW);
        float fres = pow(1.0 - max(V.y, 0.0), 2.5);
        float nx = sin(vW.x * 0.34 + time * 1.8) * 0.095 + cos(vW.z * 0.52 - time * 1.3) * 0.055;
        float nz = cos(vW.z * 0.31 + time * 1.5) * 0.095 + sin(vW.x * 0.48 + time * 1.1) * 0.055;
        vec3 n = normalize(vec3(nx, 1.0, nz));
        vec3 R = reflect(-V, n);
        float spec = pow(max(dot(R, sunDir), 0.0), 100.0) * 1.75;
        float ripple = sin(vW.x * 0.8 + time * 2.2) * cos(vW.z * 0.7 - time * 1.9) * 0.04;
        vec3 shallow = deep * 1.38 + vec3(0.02, 0.08, 0.09);
        vec3 base = mix(deep, shallow, 0.35 + ripple);
        vec3 c = mix(base, sky, 0.18 + 0.66 * fres) + sunColor * min(spec, 2.3);
        c = clamp(c, 0.0, 3.6);
        gl_FragColor = vec4(c, 1.0);
        #include <fog_fragment>
      }
    `
  });
}
