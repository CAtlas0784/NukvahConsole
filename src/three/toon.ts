import * as THREE from 'three';

/**
 * Draws the real characters with their own painted maps: light map (metal, creases, shine, material
 * number), shadow ramps, face shadow field and smoothed outline normals.
 */

/** Light on every character. `tint` is the colour of the hour; `back` is how strongly the rim burns. */
export const castLight = {
  uSun: { value: new THREE.Vector3(0.55, 0.6, -0.35).normalize() },
  uTint: { value: new THREE.Color(1, 1, 1) },
  uRim: { value: new THREE.Color(0.75, 0.9, 1.1) },
  uBack: { value: 0.35 },
  uCool: { value: 1 },
  uClock: { value: 0 },
};

interface Extras {
  tex: Record<string, { file: string; scale: number[]; offset: number[] }>;
  float: Record<string, number>;
  color: Record<string, number[]>;
}

const VERTEX = /* glsl */ `
  #include <skinning_pars_vertex>
  #include <morphtarget_pars_vertex>
  attribute vec4 _tint;
  #ifdef INK
    attribute vec3 _outline; uniform float uInk;
  #endif
  #ifdef SHELL
    uniform float uShell, uFur;
  #endif
  #ifdef HAS_UV1
    attribute vec2 uv1;
  #endif
  #ifdef HAS_UV2
    attribute vec2 uv2;
  #endif
  varying vec2 q, q1, q2; varying vec3 n, w, vn; varying vec4 tint;
  void main() {
    q = uv; tint = _tint; q1 = uv; q2 = uv;
    #ifdef HAS_UV1
      q1 = uv1;
    #endif
    #ifdef HAS_UV2
      q2 = uv2;
    #endif
    #include <skinbase_vertex>
    vec3 transformed = position; vec3 objectNormal = normal;
    #ifdef INK
      objectNormal = _outline;
    #endif
    #include <morphtarget_vertex>
    #ifdef SHELL
      transformed += normal * uFur * uShell;
    #endif
    #ifdef USE_SKINNING
      mat4 skin = skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW;
      skin = bindMatrixInverse * skin * bindMatrix;
      transformed = (skin * vec4(transformed, 1.0)).xyz; objectNormal = mat3(skin) * objectNormal;
    #endif
    vec4 g = modelMatrix * vec4(transformed, 1.0); n = normalize(mat3(modelMatrix) * objectNormal);
    #ifdef INK
      // Even line on screen, but never thicker than a hair up close.
      float depth = -(viewMatrix * g).z; float size = length(modelMatrix[0].xyz);
      g.xyz += n * uInk * size * clamp(depth * 0.16, 0.35, 3.0) * _tint.a;
    #endif
    w = g.xyz; vn = mat3(viewMatrix) * n; gl_Position = projectionMatrix * viewMatrix * g;
  }`;

const COMMON = /* glsl */ `
  varying vec2 q, q1, q2; varying vec3 n, w, vn; varying vec4 tint;
  uniform vec3 uSun, uTint, uRim; uniform float uBack, uCool, uClock;
  uniform sampler2D uMap;
  // One undefined pixel would be spread over the whole picture by the bloom.
  vec3 safe(vec3 c) { return vec3(c.r >= 0.0 ? min(c.r, 4.0) : 0.0, c.g >= 0.0 ? min(c.g, 4.0) : 0.0, c.b >= 0.0 ? min(c.b, 4.0) : 0.0); }`;

const BODY = /* glsl */ `
  ${COMMON}
  uniform sampler2D uLm, uRamp, uMetal, uBump, uMatcap; uniform vec3 uMtDark, uMtLight, uShade; uniform float uMtBright, uEmit, uAo;
  void main() {
    vec2 at = q;
    #ifdef HAS_UV1
      if (!gl_FrontFacing) at = q1; // linings have their own drawing
    #endif
    vec4 tex = texture2D(uMap, at);
    #ifdef CLIP
      if (tex.a < 0.5) discard;
    #endif
    vec4 lm = vec4(0.0, 0.5, 0.0, 0.0);
    #ifdef HAS_LM
      lm = texture2D(uLm, at);
    #endif
    vec3 nn = normalize(n) * (gl_FrontFacing ? 1.0 : -1.0);
    #ifdef HAS_BUMP
      vec2 bump = texture2D(uBump, at).xy * 2.0 - 1.0; bump *= step(0.02, dot(bump, bump));
      vec3 dx = dFdx(w), dy = dFdy(w); vec2 ux = dFdx(at), uy = dFdy(at);
      vec3 tx = cross(dy, nn) * ux.x + cross(nn, dx) * uy.x, ty = cross(dy, nn) * ux.y + cross(nn, dx) * uy.y; float inv = inversesqrt(max(max(dot(tx, tx), dot(ty, ty)), 1e-20));
      nn = normalize(nn + (tx * bump.x + ty * bump.y) * inv);
    #endif
    vec3 view = normalize(cameraPosition - w); vec3 vv = normalize(mat3(viewMatrix) * nn);
    // Which of the five painted materials this is.
    float id = lm.a < 0.2 ? 0.0 : lm.a < 0.4 ? 3.0 : lm.a < 0.6 ? 2.0 : lm.a < 0.8 ? 4.0 : 1.0;
    float crease = lm.g * tint.r * uAo; float half_ = dot(nn, uSun) * 0.5 + 0.5;
    float lit = crease < 0.05 ? 0.0 : crease > 0.95 ? 1.0 : (half_ + crease) * 0.5;
    float along = clamp(1.0 - (0.5 - lit) * 2.0, 0.02, 0.98);
    vec3 shade = mix(uShade * mix(vec3(1.0), vec3(0.86, 0.9, 1.04), uCool), vec3(1.0), smoothstep(0.47, 0.51, lit));
    #ifdef HAS_RAMP
      float row = (id + 0.5) * 0.1;
      shade = mix(texture2D(uRamp, vec2(along, row)).rgb, texture2D(uRamp, vec2(along, row + 0.5)).rgb, uCool);
      shade = mix(shade, vec3(1.0), step(0.5, lit));
    #endif
    vec3 c = tex.rgb * shade;
    vec3 halfway = normalize(uSun + view); float gloss = max(dot(nn, halfway), 0.0);
    #ifdef HAS_LM
      if (lm.r > 0.9) {
        vec2 mc = vv.xy * 0.49 + 0.5; float m = clamp(texture2D(uMetal, mc).r * uMtBright, 0.0, 1.0);
        c = tex.rgb * mix(uMtDark, uMtLight, m); c += c * pow(gloss, 60.0) * lm.b * 3.0; c *= mix(vec3(0.72, 0.74, 0.9), vec3(1.0), smoothstep(0.4, 0.6, lit));
      } else c += lm.r * tex.rgb * step(1.0 - lm.b, pow(gloss, 12.0)) * 0.55;
    #endif
    #ifdef GEM
      vec3 sheen = texture2D(uMatcap, vv.xy * 0.45 + 0.5 + view.xy * 0.15).rgb; float f = 1.0 - max(dot(nn, view), 0.0);
      c = mix(c, c * 0.6 + sheen * vec3(0.42, 0.62, 0.95) * 0.75, 0.55); c += vec3(0.55, 0.78, 1.0) * (pow(f, 3.0) * 0.9 + step(0.93, gloss) * 0.8);
    #endif
    float edge = 1.0 - max(dot(nn, view), 0.0);
    c *= uTint;
    #ifdef EMISSIVE
      c = mix(c, tex.rgb * uEmit, tex.a);
    #endif
    c += uRim * uBack * smoothstep(0.62, 0.78, edge) * (0.35 + 0.65 * smoothstep(-0.4, 0.5, nn.y)) * (0.35 + 0.65 * tex.rgb);
    float al = 1.0;
    #ifdef GAUZE
      al = 0.38 + 0.5 * pow(edge, 1.6); c = mix(c, vec3(0.82, 0.92, 1.0), 0.18);
      #ifdef EMISSIVE
        al = max(al, tex.a); // woven lines
      #endif
    #endif
    gl_FragColor = vec4(safe(c), al);
  }`;

const FACE = /* glsl */ `
  ${COMMON}
  uniform sampler2D uSdf; uniform vec3 uFore, uLeft; uniform float uPair;
  void main() {
    vec4 tex = texture2D(uMap, q); vec3 c = tex.rgb;
    // The painted field says how far the light must come round before each point is lit.
    vec2 s = normalize(vec2(dot(uSun, uLeft), dot(uSun, uFore)) + 1e-4);
    vec2 at = s.x < 0.0 ? vec2(1.0 - q.x, q.y) : q; vec4 f = texture2D(uSdf, at); float field = mix(f.r, (f.r + f.a) * 0.5, uPair);
    float lit = smoothstep(-0.03, 0.03, field - (0.5 - 0.5 * s.y));
    #ifndef SKIN
      if (max(f.r, f.a) < 0.004) lit = 1.0; // eyeballs and lashes lie outside the painted field
    #endif
    c *= mix(mix(vec3(0.93, 0.74, 0.74), vec3(0.76, 0.72, 0.9), uCool), vec3(1.0), lit) * uTint;
    vec3 view = normalize(cameraPosition - w); float edge = 1.0 - max(dot(normalize(n), view), 0.0);
    c += uRim * uBack * smoothstep(0.7, 0.86, edge) * 0.55;
    gl_FragColor = vec4(safe(c), 1.0);
  }`;

const PUPIL = /* glsl */ `
  ${COMMON}
  uniform sampler2D uL1, uL2, uL3;
  void main() {
    vec3 view = normalize(cameraPosition - w); vec2 off = (mat3(viewMatrix) * view).xy * 0.0 + (vn.xy - normalize(mat3(viewMatrix) * view).xy) * 0.05;
    vec3 c = texture2D(uMap, q).rgb;
    #ifdef LAYERS
      vec4 a = texture2D(uL1, q + off * 0.5); c = mix(c, a.rgb, a.a * 0.85);
      vec4 b = texture2D(uL2, q + off); c = mix(c, b.rgb, b.a);
      vec4 d = texture2D(uL3, q); c = mix(c, d.rgb, d.a);
    #endif
    gl_FragColor = vec4(safe(c * mix(vec3(1.0), uTint, 0.55) * 1.05), 1.0);
  }`;

/**
 * M.E.T.A's mantle: a window onto deep space. The stars stay where the sky is while the cloth moves
 * across them; constellations float above, and the cut-out stars are edged in blue light.
 */
const NIGHT = /* glsl */ `
  ${COMMON}
  uniform sampler2D uNear, uDeep, uMask, uLines; uniform float uBlend, uLace;
  void main() {
    vec3 cloth = texture2D(uMap, q).rgb; vec3 nn = normalize(n) * (gl_FrontFacing ? 1.0 : -1.0); vec3 view = normalize(cameraPosition - w);
    vec2 sky = (viewMatrix * vec4(w, 1.0)).xy / -(viewMatrix * vec4(w, 1.0)).z; vec2 bend = (mat3(viewMatrix) * nn).xy;
    vec2 flow = vec2(0.012, 0.01) * uClock;
    vec3 near = texture2D(uNear, sky * 1.35 + bend * 0.07 + flow).rgb, deep = texture2D(uDeep, sky * 0.8 + bend * 0.03 - flow * 0.45).rgb;
    vec3 stars = texture2D(uNear, sky * 3.1 + bend * 0.16 + flow * 2.0).rgb;
    vec3 c = deep * 1.5 + near * near * 2.1 + pow(stars, vec3(3.0)) * 2.6 * (0.7 + 0.3 * sin(uClock * 2.0 + sky.x * 40.0));
    c += vec3(0.03, 0.06, 0.2);
    // Constellations rock and drift on their own.
    float r = 0.34 * sin(uClock * 0.5); vec2 m = q - 0.5; m = mat2(cos(r), -sin(r), sin(r), cos(r)) * m + 0.5 + vec2(0.02 * sin(uClock * 0.31), 0.03 * sin(uClock * 0.23));
    float line = texture2D(uLines, m).a; c += vec3(1.1, 1.5, 2.2) * line * (1.0 + 0.35 * sin(uClock * 1.6 + q.x * 9.0));
    float f = 1.0 - abs(dot(nn, view)); c += vec3(0.1, 0.32, 0.9) * pow(f, 3.0) * 0.9;
    #ifdef LACE
      vec2 k = texture2D(uMask, q1).rg; c += vec3(0.29, 0.76, 1.0) * (1.0 - k.g) * 1.5 * (0.85 + 0.25 * sin(uClock * 1.3 + q1.y * 12.0)); c += vec3(0.16, 0.4, 1.0) * (1.0 - k.r) * 0.6;
    #endif
    gl_FragColor = vec4(mix(cloth * uTint, c, uBlend), 1.0);
  }`;

const INK = /* glsl */ `varying vec4 tint; uniform vec3 uLine, uTint; void main() { gl_FragColor = vec4(uLine * uTint, 1.0); }`;

const SHELL = /* glsl */ `
  ${COMMON}
  uniform sampler2D uHeight, uMask; uniform float uShell;
  void main() {
    float h = texture2D(uHeight, q * 8.0).r * texture2D(uMask, q).r; if (h < uShell * 0.92) discard;
    vec3 c = texture2D(uMap, q).rgb * mix(vec3(0.7, 0.77, 0.95), vec3(1.0), 0.35 + 0.65 * uShell) * uTint;
    c += uRim * uBack * 0.35 * uShell * pow(1.0 - max(dot(normalize(n), normalize(cameraPosition - w)), 0.0), 2.0);
    gl_FragColor = vec4(safe(c), 1.0);
  }`;

const HIDDEN = /EffectMesh|Body_Mesh|EyeStar|Icosphere|Mic0/;

/** Gives every mesh under `scene` its material, an ink line and (for fur) its shells. */
export function dress(who: string, scene: THREE.Object3D, load: (file: string) => THREE.Texture): THREE.ShaderMaterial[] {
  const made: THREE.ShaderMaterial[] = [];
  const cache = new Map<string, { mat: THREE.ShaderMaterial; ink: THREE.ShaderMaterial | null }>();
  const head = { fore: { value: new THREE.Vector3(0, 0, 1) }, left: { value: new THREE.Vector3(1, 0, 0) } };
  const meshes: THREE.Mesh[] = [];
  scene.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });

  for (const mesh of meshes) {
    // A mesh with several materials arrives as a group named after it.
    const part = [mesh.userData.name, mesh.name, mesh.parent?.userData.name, mesh.parent?.name].filter(Boolean).join(' ');
    if (HIDDEN.test(part)) {
      mesh.visible = false;
      continue;
    }
    const source = mesh.material as THREE.Material;
    const extras = source.userData as Partial<Extras>;
    const tex = extras.tex ?? {};
    const num = extras.float ?? {};
    const col = extras.color ?? {};
    if (!tex._MainTex) {
      mesh.visible = false;
      continue;
    }
    const geo = mesh.geometry;
    const count = geo.attributes.position.count;
    if (!geo.attributes._tint) geo.setAttribute('_tint', new THREE.BufferAttribute(new Float32Array(count * 4).fill(1).map((v, i) => (i % 4 === 0 ? 1 : i % 4 === 3 ? 0.5 : v)), 4));
    if (!geo.attributes._outline) geo.setAttribute('_outline', geo.attributes.normal);
    const has = { HAS_UV1: !!geo.attributes.uv1, HAS_UV2: !!geo.attributes.uv2 };
    const isFace = /\bFace\b|Face_Eye|Brow/.test(part) && !!(tex._FaceSdfMap ?? tex._FaceMapTex);
    const key = `${source.name}|${has.HAS_UV1}|${has.HAS_UV2}|${/\bFace\b/.test(part) && !/Face_Eye/.test(part)}`;

    let pair = cache.get(key);
    if (!pair) {
      const defines: Record<string, string> = {};
      const on = (name: string, yes: unknown) => { if (yes) defines[name] = ''; };
      on('HAS_UV1', has.HAS_UV1);
      on('HAS_UV2', has.HAS_UV2);
      const map = (prop: string, srgb = false) => {
        const file = tex[prop]?.file;
        if (!file) return { value: null };
        const t = load(file);
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        if (/Ramp/.test(file)) {
          t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
          t.generateMipmaps = false;
          t.minFilter = THREE.LinearFilter;
        }
        return { value: t };
      };
      const rgb = (prop: string, def: [number, number, number]) => ({ value: new THREE.Color(...((col[prop]?.slice(0, 3) ?? def) as [number, number, number])) });
      const uniforms: Record<string, THREE.IUniform> = { ...castLight, uMap: map('_MainTex', true) };
      let fragmentShader = BODY;
      let transparent = false;
      const night = who === 'meta' && (num._EnableParallaxV2 ?? 0) > 0 && !!tex._ParallaxV2Tex;
      if (tex._ShellHeight) {
        fragmentShader = SHELL;
        defines.SHELL = '';
        Object.assign(uniforms, { uHeight: map('_ShellHeight'), uMask: map('_ShellMask'), uShell: { value: 0 }, uFur: { value: 0.022 } });
      } else if (tex._ParallaxLayer1Tex || /Pupil/.test(part)) {
        fragmentShader = PUPIL;
        on('LAYERS', tex._ParallaxLayer1Tex);
        Object.assign(uniforms, { uL1: map('_ParallaxLayer1Tex', true), uL2: map('_ParallaxLayer2Tex', true), uL3: map('_ParallaxLayer3Tex', true) });
      } else if (isFace) {
        fragmentShader = FACE;
        on('SKIN', /\bFace\b/.test(part) && !/Face_Eye/.test(part));
        Object.assign(uniforms, { uSdf: map(tex._FaceSdfMap ? '_FaceSdfMap' : '_FaceMapTex'), uPair: { value: tex._FaceSdfMap ? 1 : 0 }, uFore: head.fore, uLeft: head.left });
      } else if (night) {
        fragmentShader = NIGHT;
        const mantle = /Dress/.test(source.name);
        on('LACE', mantle && has.HAS_UV1);
        Object.assign(uniforms, { uNear: map('_ParallaxV2Tex', true), uDeep: map('_ParallaxV2Tex2', true), uMask: map(mantle ? '_MetatronDecalMaskTex' : '_ParallaxV2MaskTex'), uLines: { value: load(tex._Constellations?.file ?? 'Monster_Metatron_S01_Mask_Rgba_Tex_Diffuse.png') }, uBlend: { value: 0.94 }, uLace: { value: 1 } });
      } else {
        on('HAS_LM', tex._LightMapTex);
        on('HAS_RAMP', tex._PackedShadowRampTex);
        on('HAS_BUMP', tex._BumpMap);
        on('GEM', /Crystal/.test(source.name) && tex._MatCap);
        on('CLIP', num._MainTexAlphaUse === 1);
        on('EMISSIVE', num._MainTexAlphaUse === 2);
        on('GAUZE', /Gauze|Veil/.test(source.name));
        transparent = 'GAUZE' in defines;
        Object.assign(uniforms, {
          uLm: map('_LightMapTex'), uRamp: map('_PackedShadowRampTex', true), uMetal: map('_MTMap'), uBump: map('_BumpMap'), uMatcap: map('_MatCap', true),
          uMtDark: rgb('_MTMapDarkColor', [0.51, 0.3, 0.19]), uMtLight: rgb('_MTMapLightColor', [1, 1, 1]), uShade: rgb('_FirstShadowMultColor', [0.8, 0.82, 0.92]), uMtBright: { value: num._MTMapBrightness ?? 3 },
          uAo: { value: who === 'asmoday' ? 2 : 1 }, // she alone was painted for halved vertex shadow
          uEmit: { value: who === 'aether' ? 1.0 : 1.35 },
        });
      }
      const mat = new THREE.ShaderMaterial({ name: `${who} ${source.name}`, uniforms, defines, vertexShader: VERTEX, fragmentShader, side: THREE.DoubleSide, transparent, depthWrite: !transparent });
      made.push(mat);
      let ink: THREE.ShaderMaterial | null = null;
      if (!transparent && !defines.SHELL && !('GEM' in defines) && !(who === 'anastasya' && (tex._MatCap || tex._StripeIriFXTex)) && fragmentShader !== PUPIL && (num._OutlineWidth ?? 0.03) > 0) {
        const line = col._OutlineColor?.slice(0, 3) as [number, number, number] | undefined;
        const colour = new THREE.Color(...(line ?? [0.2, 0.2, 0.3]));
        if (colour.r + colour.g + colour.b < 0.1) colour.setRGB(0.1, 0.13, 0.27);
        if (colour.r + colour.g + colour.b > 2.4) colour.setRGB(0.4, 0.5, 0.75);
        ink = new THREE.ShaderMaterial({ name: `${who} ink`, uniforms: { uTint: castLight.uTint, uLine: { value: colour.multiplyScalar(0.55) }, uInk: { value: isFace ? 0.0011 : 0.0016 } }, defines: { INK: '', ...('HAS_UV1' in defines ? { HAS_UV1: '' } : {}) }, vertexShader: VERTEX, fragmentShader: INK, side: THREE.BackSide });
        made.push(ink);
      }
      cache.set(key, (pair = { mat, ink }));
    }
    source.dispose();
    mesh.material = pair.mat;
    if (pair.mat.transparent) mesh.renderOrder = 1;
    const twin = (material: THREE.Material) => {
      const m = mesh.clone(false);
      if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) (m as THREE.SkinnedMesh).bind((mesh as THREE.SkinnedMesh).skeleton, (mesh as THREE.SkinnedMesh).bindMatrix);
      m.morphTargetInfluences = mesh.morphTargetInfluences; // the line follows the expression
      m.morphTargetDictionary = undefined;
      m.material = material;
      mesh.parent!.add(m);
      return m;
    };
    if (pair.ink) twin(pair.ink);
    if (pair.mat.defines?.SHELL !== undefined) {
      for (let i = 1; i <= 9; i++) {
        const layer = pair.mat.clone();
        Object.assign(layer.uniforms, castLight, { uMap: pair.mat.uniforms.uMap, uHeight: pair.mat.uniforms.uHeight, uMask: pair.mat.uniforms.uMask });
        layer.uniforms.uShell = { value: i / 9 };
        made.push(layer);
        twin(layer);
      }
    }
  }
  const bone = (() => {
    let found: THREE.Object3D | undefined;
    scene.traverse((o) => { if (((o.userData.name as string | undefined) ?? o.name) === 'Bip001 Head') found ??= o; });
    return found;
  })();
  if (bone) {
    // The face is lit by where the head looks, so its two directions follow the head bone.
    scene.updateMatrixWorld(true);
    const inv = bone.getWorldQuaternion(new THREE.Quaternion()).invert();
    const fore = new THREE.Vector3(0, 0, 1).applyQuaternion(inv);
    const left = new THREE.Vector3(1, 0, 0).applyQuaternion(inv);
    const now = new THREE.Quaternion();
    for (const m of meshes) {
      m.onBeforeRender = () => {
        bone.getWorldQuaternion(now);
        head.fore.value.copy(fore).applyQuaternion(now);
        head.left.value.copy(left).applyQuaternion(now);
      };
      if (m.visible) break;
    }
  }
  return made;
}
