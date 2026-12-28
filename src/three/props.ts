import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { local } from './cast';

/**
 * Real set pieces, under the same rule as the characters in `cast.ts`: they exist only on a computer
 * that holds the model cache, and every scene keeps a sculpted stand-in. Sizes are the game's metres.
 */
export const PROPS = ['spike', 'castle2', 'towerD', 'pillarD'] as const;
export type Prop = (typeof PROPS)[number];
export type Props = Partial<Record<Prop, THREE.Group>>;

/** Shared by everything built of stone: the colour the distance fades to, and how thick the air is. */
export const air = { uHaze: { value: new THREE.Color(0.22, 0.5, 0.92) }, uThick: { value: 0.22 }, uDim: { value: 1 }, uFog: { value: 0 } };
/** The same for the hall, where mist thickens with every metre and thins with height. */
export const hallAir = { uHaze: { value: new THREE.Color(0.066, 0.18, 0.49) }, uThick: { value: 0 }, uDim: { value: 0.34 }, uFog: { value: 0.0085 } };
type Air = typeof air;

const vertex = /* glsl */ `
  varying vec2 u; varying vec3 n, w;
  void main() {
    u = uv; n = normalize(mat3(modelMatrix) * normal);
    vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p;
  }`;

/** Masonry as it is painted from afar: its own texture, two tones of light, and air in front of it. */
export const masonry = (map: THREE.Texture | null, around: Air = air) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...around, map: { value: map }, uMap: { value: map ? 1 : 0 } },
    vertexShader: vertex,
    fragmentShader: /* glsl */ `
      varying vec2 u; varying vec3 n, w; uniform sampler2D map; uniform vec3 uHaze; uniform float uThick, uDim, uFog, uMap;
      void main() {
        vec3 t = mix(vec3(0.3, 0.33, 0.4), pow(texture2D(map, u).rgb, vec3(2.2)), uMap); vec3 m = normalize(n) * (gl_FrontFacing ? 1.0 : -1.0);
        float l = smoothstep(-0.15, 0.55, dot(m, normalize(vec3(-0.55, 0.6, 0.5))));
        vec3 c = t * mix(vec3(0.3, 0.44, 0.95), vec3(1.2, 1.3, 1.5), l);
        c += vec3(0.75, 0.86, 1.0) * smoothstep(0.55, 0.9, m.y) * 0.25;
        vec3 hz = uHaze * mix(1.0, 0.12, step(0.0001, uFog) * smoothstep(10.0, 120.0, w.y));
        gl_FragColor = vec4(mix(c * uDim, hz, max(uThick, 1.0 - exp(-length(w - cameraPosition) * uFog))), 1.0);
      }`,
  });

/** Ice: clear blue seen square on, white where it turns away. */
export const ice = (map: THREE.Texture | null, glow: number, tint = 0x4a9bf0) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...air, map: { value: map }, uMap: { value: map ? 1 : 0 }, uGlow: { value: glow }, uTint: { value: new THREE.Color(tint) } },
    vertexShader: vertex,
    fragmentShader: /* glsl */ `
      varying vec2 u; varying vec3 n, w; uniform sampler2D map; uniform vec3 uHaze; uniform vec3 uTint; uniform float uThick, uMap, uGlow;
      void main() {
        vec3 v = normalize(cameraPosition - w); vec3 m = normalize(n); float f = 1.0 - abs(dot(m, v));
        vec3 body = mix(uTint, pow(texture2D(map, u).rgb, vec3(2.2)) * 0.8, uMap);
        vec3 r = reflect(-v, m); float facet = smoothstep(0.35, 0.95, 0.5 + 0.5 * sin(dot(r, vec3(5.1, 7.3, 4.2))));
        vec3 c = body + vec3(0.3, 0.6, 1.0) * facet * 0.16 + vec3(0.6, 0.85, 1.0) * pow(f, 2.6) * 0.38 + body * uGlow;
        c += (0.5 + 0.5 * cos(6.28 * (f * 1.6 + vec3(0.0, 0.33, 0.67)))) * pow(f, 1.5) * 0.07;
        gl_FragColor = vec4(mix(c, uHaze, uThick * 0.6), 1.0);
      }`,
  });

export async function loadProps(names: readonly Prop[]): Promise<Props> {
  if (!local()) return {};
  const base = `${import.meta.env.BASE_URL}local-models/`;
  const listed: string[] = await fetch(`${base}index.json`).then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : []), () => []);
  const loader = new GLTFLoader();
  const images = new THREE.TextureLoader();
  const out: Props = {};
  await Promise.all(
    names.filter((n) => listed.includes(n)).map(async (name) => {
      try {
        const { scene } = await loader.loadAsync(`${base}${name}.glb`);
        const made = new Map<string, Promise<THREE.Material>>();
        const jobs: Promise<void>[] = [];
        const drop: THREE.Object3D[] = [];
        scene.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          const raw = mesh.material as THREE.Material;
          if (/Shadow/i.test(raw.name) || /Shadow/i.test(o.name)) return void drop.push(o);
          const tex = (raw.userData.tex ?? {}) as Record<string, { file: string }>;
          const file = (tex._SbpDiffuseTex ?? tex._MainTex ?? tex._DiffuseTex)?.file;
          if (!made.has(raw.name)) {
            made.set(raw.name, (async () => {
              const map = file && !/Glass|_Crystal$/i.test(raw.name) ? await images.loadAsync(`${base}${name}/${file}`) : null;
              if (map) {
                map.flipY = false;
                map.wrapS = map.wrapT = THREE.RepeatWrapping;
                map.anisotropy = 4;
              }
              if (/_Ring$/.test(raw.name)) return new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
              return !map || /Spike/.test(raw.name) ? ice(map, 0, 0x8fd0ff) : masonry(map, name === 'towerD' || name === 'pillarD' ? hallAir : air);
            })());
          }
          jobs.push(made.get(raw.name)!.then((m) => void (mesh.material = m)));
        });
        await Promise.all(jobs);
        drop.forEach((o) => o.removeFromParent());
        const g = new THREE.Group();
        g.name = name;
        g.add(scene);
        out[name] = g;
      } catch (error) {
        console.warn(`Set piece ${name} could not be read; its sculpted form stands in.`, error);
      }
    }),
  );
  return out;
}
