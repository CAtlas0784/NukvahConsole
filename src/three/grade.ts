import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/** Whole-picture treatment for one frame. Everything at 0 leaves the picture alone. */
export interface Grade {
  /** Impact frame: 1 stark black and white, 2 only the brightest lines on black, 3 sepia negative. */
  mode: number;
  /** Blur rushing out of (`cx`, `cy`), -1..1 across the frame. */
  blur: number;
  cx: number;
  cy: number;
  /** The picture spun about (`cx`, `cy`) while exposed, radians. */
  spin: number;
  /** Whip-pan smear, in frame widths. */
  smearX: number;
  smearY: number;
  /** Red and blue pulled apart. */
  split: number;
  /** Prismatic light bursting from the centre. */
  leak: number;
  /** Fades: to black, to white. */
  dark: number;
  white: number;
}

export const CLEAN: Grade = { mode: 0, blur: 0, spin: 0, cx: 0, cy: 0, smearX: 0, smearY: 0, split: 0, leak: 0, dark: 0, white: 0 };

export function createGrade() {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      uMode: { value: 0 },
      uBlur: { value: 0 },
      uCentre: { value: new THREE.Vector2() },
      uSmear: { value: new THREE.Vector2() },
      uSplit: { value: 0 },
      uSpin: { value: 0 },
      uLeak: { value: 0 },
      uDark: { value: 0 },
      uWhite: { value: 0 },
      uTime: { value: 0 },
      uAspect: { value: 1 },
    },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse; uniform float uMode, uSpin, uBlur, uSplit, uLeak, uDark, uWhite, uTime, uAspect; uniform vec2 uCentre, uSmear; varying vec2 vUv;
      float h1(float n) { return fract(sin(n * 91.7) * 43758.5453); }
      float n1(float x) { float i = floor(x), f = fract(x); return mix(h1(i), h1(i + 1.0), f * f * (3.0 - 2.0 * f)); }
      vec3 take(vec2 uv, vec2 off) {
        uv = clamp(uv, 0.001, 0.999);
        if (uSplit <= 0.0) return texture2D(tDiffuse, uv).rgb;
        return vec3(texture2D(tDiffuse, clamp(uv + off, 0.001, 0.999)).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, clamp(uv - off, 0.001, 0.999)).b);
      }
      void main() {
        vec2 centre = uCentre * 0.5 + 0.5; vec2 out_ = vUv - centre;
        vec2 off = out_ * uSplit * 0.05 + vec2(uSplit * 0.004, 0.0);
        vec3 c;
        if (uBlur > 0.001 || abs(uSpin) > 0.001 || dot(uSmear, uSmear) > 0.000001) {
          c = vec3(0.0); float j = h1(dot(gl_FragCoord.xy, vec2(0.0671, 0.1173)));
          for (int i = 0; i < 18; i++) { float k = (float(i) + j) / 18.0; float a = uSpin * (k - 0.5); vec2 o = out_ * vec2(uAspect, 1.0); o = vec2(o.x * cos(a) - o.y * sin(a), o.x * sin(a) + o.y * cos(a)) / vec2(uAspect, 1.0); c += take(centre + o * (1.0 - uBlur * k) + uSmear * (k - 0.5), off); }
          c /= 18.0;
        } else c = take(vUv, off);

        if (uLeak > 0.001) {
          vec2 q = out_ * vec2(uAspect, 1.0); float a = atan(q.y, q.x), r = length(q);
          float ray = pow(n1(a * 9.0 + uTime * 1.3), 3.0) + 0.7 * pow(n1(a * 27.0 - uTime * 2.1), 5.0);
          vec3 hue = 0.62 + 0.42 * cos(r * 9.0 + n1(a * 5.0) * 7.0 + vec3(0.0, 2.1, 4.2));
          c += (hue * ray * smoothstep(0.02, 0.5, r) * 1.5 + vec3(1.0, 0.96, 0.9) * exp(-r * 5.0) * 1.6) * uLeak;
          c = mix(c, vec3(0.74, 0.76, 0.78) * dot(c, vec3(0.45)), uLeak * 0.25);
        }
        float l = dot(c, vec3(0.3, 0.59, 0.11));
        if (uMode > 2.5) { float n = pow(1.0 - clamp(sqrt(l) * 1.15, 0.0, 1.0), 1.25); c = mix(vec3(0.045, 0.016, 0.003), vec3(1.0, 0.84, 0.44), n); }
        else if (uMode > 1.5) c *= smoothstep(0.32, 0.62, l) * 1.25;
        else if (uMode > 0.5) c = vec3(smoothstep(0.13, 0.42, l));
        c = mix(c, vec3(1.0, 0.985, 0.96), uWhite) * (1.0 - uDark);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const u = pass.uniforms;
  return {
    pass,
    set(g: Grade, time: number, aspect: number) {
      u.uMode.value = g.mode;
      u.uBlur.value = g.blur;
      u.uCentre.value.set(g.cx, g.cy);
      u.uSmear.value.set(g.smearX, g.smearY);
      u.uSplit.value = g.split;
      u.uSpin.value = g.spin;
      u.uLeak.value = g.leak;
      u.uDark.value = g.dark;
      u.uWhite.value = g.white;
      u.uTime.value = time;
      u.uAspect.value = aspect;
    },
  };
}
