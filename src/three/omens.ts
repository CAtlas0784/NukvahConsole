import * as THREE from 'three';
import { METRE } from './crew';
import { air, masonry } from './props';
import { crystal, inked, lathe, cel, merge, shard, NOISE, outline, plain, range, rnd, strand, type Vec3 } from './cel';

/** Set pieces of the opening that surround the ice plate: the palace beneath it, the mandala, the eye and its strike. */

const { sin, PI, pow, max } = Math;
/** The heart of the palace's crowning snowflake lies this far below the plate of ice: a hundred metres. */
export const PALACE_TOP = -205;
/** The sculpted palace is modelled small, around its snowflake, and enlarged to the real one's size. */
const SPIRE = 11.5;
export const EYE_AT: Vec3 = [10, 31, -62];

export interface Omens {
  /** Ring of light forming over the spire. */
  spire: number;
  /** The snowflake mandala straight above the dais. */
  mandala: number;
  /** The eye in the sky, the bolt it fires, and the great triquetra it becomes. */
  eye: number;
  bolt: number;
  /** The same bolt seen from the country below, driving across the plate towards its heart. */
  ram: number;
  triquetra: number;
}

export function buildOmens(halo: THREE.Texture, castle?: THREE.Group) {
  const root = new THREE.Group();
  const add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide } as const;
  const flat = `varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

  /* the palace: a white spire crowned with a great snowflake; the plate of ice hangs in the air above it */
  const far = new THREE.Group();
  const palace = new THREE.Group();
  palace.scale.setScalar(SPIRE);
  palace.position.y = PALACE_TOP;
  if (castle) {
    castle.scale.setScalar(METRE);
    castle.position.y = PALACE_TOP - 80 * METRE;
    far.add(castle);
  } else far.add(palace);
  const stone = cel({ color: 0xe9ecff, shade: 0x8ea3e0, tip: 0xc9d8ff, rimPower: 0.35 });
  const roof = cel({ color: 0xf1ecfb, shade: 0x9a9fd8, tip: 0xffffff, rimPower: 0.45 });
  const glassy = cel({ color: 0x4f95ee, shade: 0x2d5fc4, tip: 0xa9dcff, rim: 0xdff4ff, rimPower: 0.7 });
  const gilt = cel({ color: 0xe6c88e, shade: 0xa9865a, rimPower: 0.4 });
  const iceblue = crystal({ deep: 0x1f7fe0, pale: 0x9fe4ff, alpha: 1, prism: 0.1, glow: 0.1 });
  const crag = masonry(null); // paled by the same air as the palace
  const walls: THREE.BufferGeometry[] = [];
  const roofs: THREE.BufferGeometry[] = [];
  const panes: THREE.BufferGeometry[] = [];
  const gilts: THREE.BufferGeometry[] = [];
  const P = 0; // height of the snowflake's heart
  const ringAt = (a: number, r: number, y: number, x = 0, z = 0): Vec3 => [x + Math.cos(a) * r, y, z + sin(a) * r];
  // Main roof: a concave tent sweeping up into a bulb and needle.
  roofs.push(lathe([[5.6, P - 18.8], [4.2, P - 17.4], [2.9, P - 15.2], [2.0, P - 12.4], [1.35, P - 9.6], [1.0, P - 7.9], [1.15, P - 7.7]]));
  roofs.push(lathe([[0.8, P - 7.8], [0.72, P - 6.6], [0.6, P - 6.1], [0.95, P - 5.7], [1.08, P - 5.2], [0.86, P - 4.7], [0.42, P - 4.4], [0.26, P - 4.0], [0.44, P - 3.7], [0.2, P - 3.4], [0.09, P - 2.6], [0.06, P - 0.4]]));
  gilts.push(lathe([[1.0, P - 7.95], [1.24, P - 7.8], [1.0, P - 7.65]]), lathe([[5.55, P - 19.0], [5.85, P - 18.75], [5.5, P - 18.5]]));
  range(16).forEach((i) => {
    const a = (i / 16) * PI * 2;
    gilts.push(strand([ringAt(a, 5.6, P - 18.7), ringAt(a, 4.22, P - 17.3), ringAt(a, 2.92, P - 15.1), ringAt(a, 2.02, P - 12.3), ringAt(a, 1.05, P - 8)], () => 0.05, () => 0.05, { segments: 26, radial: 5 }));
  });
  // Under the eaves a flared crown of pointed bays, blue glass between white ribs.
  panes.push(lathe([[4.0, P - 23.4], [4.5, P - 21.4], [5.35, P - 19.2]]), lathe([[3.7, P - 40], [3.75, P - 25.2]]));
  walls.push(lathe([[4.2, P - 25.3], [4.65, P - 24.9], [4.6, P - 24.2], [4.05, P - 23.4]]), lathe([[4.9, P - 46], [4.7, P - 38], [4.4, P - 37.4]]));
  range(12).forEach((i) => {
    const a = (i / 12) * PI * 2;
    walls.push(strand([ringAt(a, 4.05, P - 23.6), ringAt(a, 4.7, P - 21.2), ringAt(a, 5.7, P - 18.8), ringAt(a, 6.1, P - 18.0)], (v) => 0.34 - 0.12 * v, () => 0.3, { side: [-sin(a), 0, Math.cos(a)], segments: 20 }));
    walls.push(strand([ringAt(a, 4.0, P - 42), ringAt(a, 3.95, P - 33), ringAt(a, 4.15, P - 25.4)], () => 0.3, () => 0.34, { side: [-sin(a), 0, Math.cos(a)], segments: 12 }));
    for (const s of [-1, 1]) {
      // Ogee arches over each bay.
      const b = a + PI / 12;
      const o = (k: number, r: number, y: number): Vec3 => ringAt(b + s * k * 0.24, r, y);
      gilts.push(strand([o(1, 4.05, P - 34), o(1, 4.08, P - 30), o(0.75, 4.12, P - 28), o(0.2, 4.16, P - 26.9), o(0, 4.2, P - 25.8)], () => 0.1, () => 0.08, { segments: 26, radial: 6 }));
    }
  });
  // Lesser towers: striped onion domes and slim turrets, each under its own cross of ice.
  const flake = (r: number, arms: number) => {
    const g = new THREE.Group();
    range(arms).forEach((i) => {
      const long = i % 2 === 0;
      const arm = new THREE.Mesh(shard(r * (long ? 1 : 0.72), r * 0.095, r * 0.07, 0.62), iceblue);
      arm.rotation.z = (i / arms) * PI * 2;
      g.add(arm);
      if (long && arms > 4) for (const s of [-1, 1]) {
        const barb = new THREE.Mesh(shard(r * 0.3, r * 0.05, r * 0.04, 0.5), iceblue);
        const a = (i / arms) * PI * 2;
        barb.position.set(-sin(a) * r * 0.45, Math.cos(a) * r * 0.45, 0);
        barb.rotation.z = a + s * 0.7;
        g.add(barb);
      }
    });
    return g;
  };
  const crownFlake = flake(3.0, 12);
  crownFlake.position.y = P;
  palace.add(crownFlake);
  const lesser: [number, number, number, number, boolean][] = [[7.4, 3.5, -20.5, 1.35, false], [-8.6, 4.5, -24, 1.25, true], [13.5, -1, -21.5, 0.5, false], [-14, 2, -26, 0.45, false], [10.5, -9, -25, 1.3, true], [-11, -8, -25.5, 1.2, false], [2, -12, -25, 1.3, true], [17, 6, -29, 0.9, true], [-18, -4, -30, 0.9, false]];
  lesser.forEach(([x, z, top, w, onion], n) => {
    const y = P + top + 5.5;
    if (onion) {
      roofs.push(lathe([[w * 0.9, y - 4.6], [w * 1.5, y - 3.6], [w * 1.55, y - 2.8], [w * 1.1, y - 1.8], [w * 0.45, y - 1.0], [w * 0.14, y - 0.2], [0.04, y + 1.4]]).translate(x, 0, z));
      range(6).forEach((i) => panes.push(strand(range(9).map((q) => { const v = q / 8; const r = [0.92, 1.42, 1.58, 1.4, 1.08, 0.7, 0.4, 0.2, 0.08][q] * w; return ringAt((i / 6) * PI * 2 + v * 2.4, r + 0.03, y - 4.6 + v * 4.6, x, z); }), (v) => 0.26 * w * (1 - v * 0.9), () => 0.03, { side: [0, 1, 0], segments: 40, radial: 5 })));
    } else roofs.push(lathe([[w * 1.35, y - 5], [w * 0.8, y - 3.8], [w * 0.4, y - 2.2], [w * 0.14, y - 0.4], [0.04, y + 1.4]]).translate(x, 0, z), lathe([[w * 1.0, y - 6.2], [w * 1.45, y - 5.4], [w * 1.35, y - 4.9]]).translate(x, 0, z));
    walls.push(lathe([[w * 1.2, P - 46], [w * 1.02, y - 12], [w * 1.0, y - 5], [w * 1.2, y - 4.6]]).translate(x, 0, z));
    panes.push(lathe([[w * 1.06, y - 11], [w * 1.05, y - 7.2]]).translate(x, 0, z));
    const f = flake(w < 0.8 ? 1.6 : 1.0, 4);
    f.position.set(x, y + 2.3, z);
    f.scale.y = 1.25;
    f.rotation.y = 0.2 * n;
    palace.add(f);
  });
  palace.add(inked(merge(walls), stone, outline(0x6176bd, 0.03)), inked(merge(roofs), roof, outline(0x6f78c0, 0.03)), inked(merge(panes), glassy, null), inked(merge(gilts), gilt, null));
  // Snow cliffs standing out of the cloud all round.
  const peak = (x: number, z: number, h: number, w: number, n: number) => {
    const g = new THREE.ConeGeometry(w, h, 17, 11);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const q = Math.round(p.getX(i) * 5) + Math.round(p.getY(i) * 3) * 13 + Math.round(p.getZ(i) * 5) * 29 + n;
      const k = 1 + 0.62 * (rnd(q) - 0.5) + 0.3 * sin(p.getY(i) * 0.5 + n);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * 0.86 + 1.9 * (rnd(q + 7) - 0.5), p.getZ(i) * k);
    }
    return plain(g).translate(x, h / 2 - 40, z);
  };
  const hills = inked(
    merge(
      range(13).map((i) => {
        const a = PI * 1.04 + (i / 12) * PI * 0.92 + 0.1 * rnd(i);
        const r = 70 + 46 * rnd(i + 70);
        return peak(Math.cos(a) * r, sin(a) * r, 12 + 24 * pow(rnd(i + 90), 1.4), 13 + 13 * rnd(i + 120), i * 7);
      }),
    ),
    crag,
    null,
  );
  // One great mountain stands apart, behind the palace and to its right.
  const mount = new THREE.PlaneGeometry(1500, 1100, 220, 160).rotateX(-PI / 2);
  {
    const value = (x: number, y: number) => {
      const [i, j] = [Math.floor(x), Math.floor(y)];
      const s = (k: number) => k * k * (3 - 2 * k);
      const at = (p: number, q: number) => rnd(p * 57 + q * 131 + 900);
      const [u, v] = [s(x - i), s(y - j)];
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    };
    const ridge = (x: number, y: number) => [1, 2, 4, 8].reduce((t, f) => t + (1 - Math.abs(value(x * f, y * f) * 2 - 1)) / f, 0) / 1.875;
    const p = mount.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, z] = [p.getX(i), p.getZ(i)];
      const away = Math.hypot((x + 60) / 700, z / 520);
      const rise = pow(max(0, 1 - away), 1.25);
      // A crown of ridges, broken by ledges that never run level.
      const h = rise * (0.3 + 1.15 * ridge(x / 260 + 0.4, z / 260)) * 760 + rise * 90 * ridge(x / 42, z / 42);
      const step = 58;
      const tilt = 30 * value(x / 90, z / 90) + x * 0.12;
      const f = (((h + tilt) % step) + step) % step / step;
      p.setY(i, h + 0.55 * step * (Math.min(1, f * f * 2) - f));
    }
  }
  mount.computeVertexNormals();
  const rock = new THREE.ShaderMaterial({
    uniforms: { uHaze: air.uHaze, uDim: air.uDim },
    vertexShader: `varying vec3 n, w; void main() { n = normal; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec3 n, w; uniform vec3 uHaze; uniform float uDim;
      void main() {
        vec3 k = normalize(n); float grain = noise(w.xz * 0.09 + w.y * 0.05) * 0.6 + noise(vec2(w.x * 0.05 + w.z * 0.05, w.y * 0.3)) * 0.4;
        float snow = smoothstep(0.5, 0.68, k.y + (grain - 0.5) * 0.5); float sun = smoothstep(-0.1, 0.5, dot(k, normalize(vec3(-0.6, 0.5, 0.62))));
        vec3 c = mix(rgb(44., 62., 104.) * (0.55 + 0.9 * grain), rgb(206., 226., 250.), snow) * mix(vec3(0.34, 0.44, 0.7), vec3(1.0), sun);
        gl_FragColor = vec4(mix(c * uDim, uHaze, mix(0.72, 0.2, smoothstep(-620.0, -120.0, w.y))), 1.0);
      }`,
  });
  const mountain = new THREE.Mesh(plain(mount).translate(330, -690, -640), rock);
  far.add(mountain);
  hills.scale.setScalar(SPIRE);
  hills.position.y = PALACE_TOP;
  far.add(hills);
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: 0xbfeaff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  far.add(glint);
  // The pillar of the spear, and the bolt grinding over the ice towards it.
  const shaft = new THREE.ShaderMaterial({
    ...add,
    uniforms: { uShow: { value: 0 } },
    vertexShader: `varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 u; uniform float uShow; void main() { float x = abs(u.x - 0.5) * 2.0; float c = exp(-x * 7.0) * 0.8 + smoothstep(0.12, 0.0, x); gl_FragColor = vec4(vec3(0.24, 0.62, 1.0) * c, uShow * smoothstep(1.0, 0.6, u.y) * smoothstep(0.0, 0.12, u.y)); }`,
  });
  const pillar = new THREE.Mesh(new THREE.PlaneGeometry(26, 330).translate(0, -35, 0), shaft);
  far.add(pillar);
  const ramMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: { value: 0 } },
    vertexShader: `varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 u; uniform float uTime;
      void main() {
        // Burnt gold at the core, white along both edges, colours fraying beyond them.
        float x = abs(u.x - 0.5) * 2.0; float w = 0.6 + 0.08 * noise(vec2(u.y * 14.0 + uTime * 30.0, 1.0));
        vec3 c = mix(rgb(74., 52., 30.), rgb(196., 142., 76.), pow(noise(vec2(x * 9.0, u.y * 3.0 + uTime * 16.0)), 2.0));
        float edge = smoothstep(0.2, 0.0, abs(x - w)); c = mix(c, vec3(1.5, 1.46, 1.36), edge);
        vec3 hue = 0.6 + 0.4 * cos(x * 14.0 + u.y * 5.0 + vec3(0.0, 2.1, 4.2)); float fray = smoothstep(w, w + 0.06, x) * smoothstep(1.0, w, x);
        gl_FragColor = vec4(c + hue * fray, clamp(smoothstep(w + 0.12, w, x) + fray * 0.8, 0.0, 1.0));
      }`,
  });
  const ram = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), ramMat);
  {
    const p = ram.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0.5) p.setX(i, p.getX(i) * 0.14);
  }
  far.add(ram);
  const clash = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  far.add(clash);
  const chips = range(34).map((i) => {
    const m = new THREE.Mesh(shard(9 + 13 * rnd(i), 1.4, 0.8, 0.4), new THREE.MeshBasicMaterial({ ...add, color: i % 3 ? 0xbfe4ff : 0xffe6c0 }));
    far.add(m);
    return m;
  });
  const source = new THREE.Vector3(760, 262, 80);
  const tip = new THREE.Vector3();
  const along = new THREE.Vector3();
  const across = new THREE.Vector3();
  const depth = new THREE.Vector3();
  const face = new THREE.Matrix4();
  const cast = (k: number, t: number, camera: THREE.Camera) => {
    ram.visible = clash.visible = k > 0;
    chips.forEach((c) => (c.visible = k > 0 && k < 0.42));
    if (k <= 0) return;
    // First it breaks on the air in front of the rim, then it slides inwards over the ice.
    const slide = Math.min(1, max(0, (k - 0.26) / 0.7));
    tip.set(262 - (k > 0.26 ? 74 : 0) - 176 * slide * (2 - slide), k > 0.26 ? 5 : 34, 60 - 56 * slide);
    along.copy(source).sub(tip);
    const long = along.length() * Math.min(1, 0.2 + k * 6);
    along.normalize();
    depth.copy(camera.position).sub(tip).normalize();
    across.crossVectors(along, depth).normalize();
    depth.crossVectors(across, along);
    ram.quaternion.setFromRotationMatrix(face.makeBasis(across, along, depth));
    ram.position.copy(tip);
    ram.scale.set(96, long, 1);
    clash.position.copy(tip);
    clash.scale.setScalar((k < 0.3 ? 190 * (1 - 0.5 * (k / 0.3)) : 74) * (0.86 + 0.14 * sin(t * 70)));
    chips.forEach((c, i) => {
      const a = rnd(i + 9) * PI * 2;
      const far_ = (26 + 120 * rnd(i + 50)) * Math.min(1, k * 4.2) ** 0.6;
      c.position.set(262 + Math.cos(a) * far_, 34 + sin(a) * far_ - 60 * k * k, 60);
      c.rotation.z = a - PI / 2;
      c.scale.setScalar(1 - k * 2);
    });
  };
  // A thread of light rising from the snowflake to the plate, and pale veins branching across the sky.
  const flow = new THREE.ShaderMaterial({
    ...add,
    uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `attribute float tint; varying float v; varying vec3 w; void main() { v = tint; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `${NOISE} varying float v; varying vec3 w; uniform float uShow, uTime; void main() { float d = 0.6 + 0.4 * noise(vec2(v * 9.0 - uTime * 0.6, w.y)); gl_FragColor = vec4(rgb(150., 214., 255.) * d, smoothstep(uShow * 1.4, uShow * 1.4 - 0.4, v) * smoothstep(1.0, 0.75, v) * smoothstep(0.0, 0.08, v) * 0.42 * min(1.0, uShow * 3.0)); }`,
  });
  const thread = strand([[0, PALACE_TOP + 20, 0], [6, PALACE_TOP + 70, 0], [-4, -70, 0], [0, 0, 0]], (v) => 5 * (1 - 0.4 * v), () => 1, { segments: 30 });
  const veins: THREE.BufferGeometry[] = [];
  const branch = (p: Vec3, angle: number, length: number, width: number, depth: number, n: number) => {
    const pts: Vec3[] = [p];
    let [x, y] = p;
    let a = angle;
    range(4).forEach((i) => {
      a += (rnd(n * 7 + i) - 0.5) * 0.55 + 0.12;
      x += Math.cos(a) * (length / 4);
      y += sin(a) * (length / 4);
      pts.push([x, y, p[2]]);
    });
    veins.push(strand(pts, (v) => 0.5 * width * (1 - 0.7 * v), () => 0.05, { side: [0.3, 1, 0], segments: 40, radial: 6 }));
    if (depth > 0) range(3).forEach((i) => branch(pts[i + 1], a + (i % 2 ? 0.8 : -0.8) * (0.6 + rnd(n + i)), length * 0.62, width * 0.62, depth - 1, n * 3 + i + 1));
  };
  branch([-135, 60, -240], 2.9, 330, 4.6, 2, 1);
  branch([360, 255, -240], -1.1, 300, 5.0, 2, 5);
  branch([-90, 270, -264], -1.9, 195, 4.0, 1, 9);
  branch([195, 240, -264], -1.7, 360, 4.0, 1, 14);
  branch([225, 210, -288], -1.4, 360, 4.0, 1, 21);
  // The branches are only light on the air: thin, pale, and gone once the sky darkens for the strike.
  const boughs = new THREE.Mesh(merge(veins), flow.clone());
  far.add(new THREE.Mesh(thread, flow), boughs);
  root.add(far);

  /* the mandala: seen from the dais looking straight up */
  const mandala = new THREE.ShaderMaterial({
    ...add,
    uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
    vertexShader: flat,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 q; uniform float uShow, uTime;
      mat2 rot(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
      float edge(float d, float w) { return smoothstep(w, w * 0.35, abs(d)) + 0.22 * exp(-abs(d) * 7.0); }
      // A circle with stepped notches and a pierced diamond at each.
      float band(vec2 p, float R, float n, float w) {
        float a = atan(p.y, p.x), r = length(p); float s = 6.28318 / n; float m = abs(mod(a + s * 0.5, s) - s * 0.5) * R;
        float notch = 0.32 * smoothstep(0.62, 0.42, m);
        float c = edge(r - R - notch, w);
        vec2 l = vec2(r - R - 0.32, m); float dia = abs(l.x) * 0.72 + abs(l.y) * 1.25;
        return c * step(0.26, dia) + edge(dia - 0.42, w * 0.9) + smoothstep(0.16, 0.12, dia);
      }
      void main() {
        vec2 p = q; float r = length(p); float t = uTime; float c = 0.0;
        // Eight long petals with an open heart line, and eight short ones between.
        vec2 f = rot(t * 0.12) * p; float a = atan(f.y, f.x); float s = 0.785398;
        for (int i = 0; i < 2; i++) {
          float o = float(i); float m = mod(a + o * s * 0.5 + s * 0.5, s) - s * 0.5; vec2 l = r * vec2(cos(m), sin(m)); float len = mix(3.5, 2.0, o) * uShow;
          float body = abs(l.y) - 0.34 * smoothstep(0.0, 0.4, l.x / len) * smoothstep(1.0, 0.42, l.x / len);
          float on = step(l.x, len) * step(0.0, l.x);
          c += (edge(body, 0.045) + smoothstep(0.03, 0.0, abs(l.y)) * 0.8 + smoothstep(0.02, -0.1, body) * 0.3) * on;
        }
        c += band(rot(-t * 0.16) * p, 4.6 * uShow, 4.0, 0.055);
        c += smoothstep(0.07, 0.03, abs(r - 5.35 * uShow)) * step(0.34, fract(atan(p.y, p.x) * 11.0 + t * 0.7));
        c += band(rot(t * 0.09) * p, 7.6 * uShow, 6.0, 0.07);
        c += smoothstep(0.1, 0.04, abs(r - 8.9 * uShow)) * step(0.3, fract(atan(p.y, p.x) * 14.0 - t * 0.5)) * 0.8 + edge(r - 9.5 * uShow, 0.03);
        c += edge(r - 13.0 * uShow, 0.09);
        vec3 col = rgb(196., 230., 255.) * c;
        col += rgb(110., 186., 255.) * exp(-r * 0.62) * 1.5 + rgb(230., 248., 255.) * exp(-r * 2.6) * 1.6;
        float ray = pow(noise(vec2(atan(p.y, p.x) * 7.0, t * 0.3)), 3.0); col += rgb(120., 190., 255.) * ray * exp(-r * 0.24) * 0.6;
        gl_FragColor = vec4(col, uShow * smoothstep(15.0, 13.0, r));
      }`,
  });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), mandala);
  ceiling.rotation.x = PI / 2;
  ceiling.position.set(-0.3, 13, -0.4);
  root.add(ceiling);

  /* the eye: a dark triangle ringed with light, that fires a lance of gold */
  const eye = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
    vertexShader: flat,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 q; uniform float uShow, uTime;
      float tri(vec2 p, float r) { const float k = 1.7320508; p.x = abs(p.x) - r; p.y = p.y + r / k; if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0; p.x -= clamp(p.x, -2.0 * r, 0.0); return -length(p) * sign(p.y); }
      void main() {
        float r = length(q), a = atan(q.y, q.x); float d = tri(q, 1.5 * uShow);
        vec3 c = rgb(12., 10., 34.) * smoothstep(0.03, -0.03, d); float al = smoothstep(0.03, -0.03, d) * 0.9;
        float line = smoothstep(0.07, 0.02, abs(d)) + 0.45 * exp(-abs(d) * 8.0);
        float iris = smoothstep(0.05, 0.015, abs(length(q * vec2(0.62, 1.0)) - 0.46 * uShow)) + smoothstep(0.17, 0.12, r) * 1.4 + smoothstep(0.035, 0.01, abs(r - 0.3 * uShow));
        float spikes = pow(noise(vec2(a * 6.0 + 2.0, floor(uTime * 12.0))), 5.0) * exp(-r * 0.7) * smoothstep(3.6, 1.0, r) * 2.2;
        vec3 g = mix(rgb(255., 238., 214.), rgb(190., 196., 255.), smoothstep(0.4, 2.4, r)); float s = line + iris * step(d, 0.0) + spikes;
        gl_FragColor = vec4(c + g * s * 1.2, clamp(max(al, s), 0.0, 1.0) * min(1.0, uShow * 4.0));
      }`,
  });
  const eyeMesh = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), eye);
  eyeMesh.position.set(...EYE_AT);
  root.add(eyeMesh);
  const boltMat = new THREE.ShaderMaterial({
    ...add,
    uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 u; varying vec3 n, w; void main() { u = uv; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; n = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 u; varying vec3 n, w; uniform float uShow, uTime;
      void main() {
        float f = abs(dot(normalize(n), normalize(cameraPosition - w))); float core = pow(f, 5.0);
        float run = noise(vec2(u.x * 18.0, u.y * 9.0 + uTime * 26.0));
        vec3 c = mix(rgb(255., 168., 74.), rgb(255., 252., 240.), core) * (0.35 + run * 0.6) + vec3(core * 0.6);
        gl_FragColor = vec4(c, smoothstep(0.0, 0.12, uShow) * f * smoothstep(1.02 - uShow * 1.6, 1.0 - uShow * 1.6 + 0.1, u.y));
      }`,
  });
  const from = new THREE.Vector3(...EYE_AT);
  const target = new THREE.Vector3(-0.6, 2.9, 0);
  const span = target.clone().sub(from);
  const bolts = [0.32, 1.0].map((r) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.5, r * 0.55, span.length(), 32, 1, true), boltMat);
    m.position.copy(from).addScaledVector(span, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), span.clone().normalize());
    root.add(m);
    return m;
  });

  /* the great triquetra: three crossing loops inside splashing rings, high over the clouds */
  const loop = new THREE.ShaderMaterial({
    ...add,
    uniforms: { uShow: { value: 0 }, uTime: { value: 0 } },
    vertexShader: flat,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 q; uniform float uShow, uTime;
      mat2 rot(float a) { return mat2(cos(a), -sin(a), sin(a), cos(a)); }
      float vesica(vec2 p, float r, float d) { p = abs(p); float b = sqrt(r * r - d * d); return ((p.y - b) * d > p.x * b) ? length(p - vec2(0.0, b)) : length(p - vec2(-d, 0.0)) - r; }
      void main() {
        float r = length(q), a = atan(q.y, q.x); float t = uTime; float burst = 1.0 - pow(1.0 - uShow, 4.0); vec3 c = vec3(0.0);
        vec2 p = rot(t * 0.12) * q * 0.62; float knot = 1e3;
        for (int i = 0; i < 3; i++) { vec2 l = rot(float(i) * 2.0944) * p; knot = min(knot, abs(vesica(l - vec2(0.0, 1.55), 2.5, 1.5))); }
        c += vec3(1.0) * (smoothstep(0.09, 0.03, knot) * 1.3 + exp(-knot * 7.0) * 0.45) * smoothstep(0.15, 0.4, uShow);
        // Rings of crowded light, their rims torn like water.
        for (int i = 0; i < 4; i++) {
          float k = float(i); float R = (4.4 + k * 2.9) * burst; float rag = (fbm(vec2(a * (3.0 + k * 2.0), t * 0.7 + k * 4.0)) - 0.5) * (2.6 * (1.0 - uShow) + 0.32 * k);
          float d = abs(r - R - rag); vec3 hue = 0.8 + 0.28 * cos(a * 2.0 + k * 1.7 + t + vec3(0.0, 2.1, 4.2));
          float beads = 0.35 + 0.95 * pow(noise(vec2(a * 60.0, k * 9.0 + floor(r * 9.0))), 2.0);
          c += hue * (smoothstep(0.1 + 0.05 * k, 0.0, d) * (1.4 - 0.22 * k) + exp(-d * (3.4 - 0.5 * k)) * beads * 0.75);
        }
        // Spray falling outwards.
        float spray = pow(noise(vec2(a * 34.0, r * 0.5 - t * 1.6)), 4.0) * smoothstep(4.0, 7.0, r) * smoothstep(15.0, 7.0, r); c += rgb(190., 214., 255.) * spray * 1.2 * uShow;
        c += rgb(200., 220., 255.) * exp(-r * 0.5) * 0.5;
        gl_FragColor = vec4(c, min(1.0, uShow * 5.0) * smoothstep(16.0, 13.0, r));
      }`,
  });
  const triquetra = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), loop);
  triquetra.position.set(3.4, 22, -26);
  triquetra.rotation.x = 0.82; // tipped towards whoever looks up at it
  triquetra.scale.setScalar(1.35);
  root.add(triquetra);

  return {
    set(o: Omens, t: number) {
      far.visible = o.spire > 0;
      flow.uniforms.uTime.value = mandala.uniforms.uTime.value = eye.uniforms.uTime.value = boltMat.uniforms.uTime.value = loop.uniforms.uTime.value = t;
      flow.uniforms.uShow.value = o.ram > 0 ? 0.3 : o.spire;
      boughs.visible = o.ram <= 0;
      Object.assign(boughs.material.uniforms.uShow, { value: o.spire });
      boughs.material.uniforms.uTime.value = t;
      glint.scale.setScalar(max(0.01, o.spire * (150 + 14 * sin(t * 5))));
      ceiling.visible = o.mandala > 0;
      mandala.uniforms.uShow.value = o.mandala;
      eyeMesh.visible = o.eye > 0;
      eye.uniforms.uShow.value = o.eye;
      bolts.forEach((b) => (b.visible = o.bolt > 0));
      boltMat.uniforms.uShow.value = o.bolt;
      shaft.uniforms.uShow.value = o.ram > 0 ? 1 : 0.35 * o.spire;
      ramMat.uniforms.uTime.value = t;
      ram.userData.k = o.ram;
      triquetra.visible = o.triquetra > 0;
      loop.uniforms.uShow.value = o.triquetra;
    },
    face(camera: THREE.Camera) {
      eyeMesh.quaternion.copy(camera.quaternion);
      pillar.quaternion.set(0, 0, 0, 1);
      cast(far.visible ? (ram.userData.k as number) : 0, ramMat.uniforms.uTime.value as number, camera);
    },
    root,
  };
}
