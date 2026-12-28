import * as THREE from 'three';
import { inked, lathe, merge, NOISE, plain, range, rnd } from './cel';
import { METRE } from './crew';
import { hallAir, masonry, type Props } from './props';

/**
 * Where M.E.T.A takes them: a drowned hall without walls or roof, ringed columns going up into the
 * dark, arcades far behind in blue mist, and one shaft of light. The columns are the game's own ruins
 * where this computer has them.
 */

const { sin, cos, PI } = Math;
/** Where she hangs in the shaft of light. */
export const THRONE = new THREE.Vector3(0, 31, -44);

export function buildHall(props: Props) {
  const root = new THREE.Group();
  root.visible = false;
  const add = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide } as const;
  const time = { value: 0 };

  /* the dark itself: mist low down, black above, a paler glow behind the shaft */
  const dark = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { uTime: time },
    vertexShader: `varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec3 d; uniform float uTime;
      void main() {
        vec3 v = normalize(d); float a = atan(v.x, -v.z);
        float drift = noise(vec2(a * 5.0 + uTime * 0.05, v.y * 9.0)) * 0.6 + noise(vec2(a * 13.0 - uTime * 0.04, v.y * 21.0)) * 0.4;
        vec3 c = mix(rgb(74., 118., 186.), rgb(20., 38., 88.), smoothstep(-0.02, 0.4, v.y + 0.16 * (drift - 0.5))); c = mix(c, rgb(6., 11., 34.), smoothstep(0.3, 0.95, v.y));
        c += rgb(70., 120., 200.) * exp(-a * a * 5.0) * smoothstep(1.0, 0.1, v.y) * 0.35;
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  root.add(new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), dark));

  /* wet black floor: the shaft lies in it as a long smear, mist creeps over it */
  const wet = new THREE.ShaderMaterial({
    uniforms: { uTime: time },
    vertexShader: `varying vec3 w; void main() { vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec3 w; uniform float uTime;
      void main() {
        float dist = length(w - cameraPosition); vec3 v = normalize(w - cameraPosition); float graze = pow(1.0 - abs(v.y), 4.0);
        vec3 c = mix(rgb(17., 32., 72.), rgb(46., 82., 150.), graze);
        float ripple = noise(w.xz * vec2(0.5, 2.2) + uTime * 0.1) - 0.5;
        vec2 to = normalize(vec2(0.0, -44.0) - cameraPosition.xz); vec2 here = normalize(w.xz - cameraPosition.xz + 0.001); float across = 1.0 - dot(to, here);
        c += rgb(110., 168., 240.) * exp(-across * (260.0 + 160.0 * ripple)) * graze * 0.7 + rgb(120., 180., 250.) * exp(-length(w.xz - vec2(0.0, -44.0)) * 0.07) * 0.6;
        float mist = fbm(w.xz * 0.05 + vec2(uTime * 0.05, 0.0)); c = mix(c, rgb(74., 118., 186.), smoothstep(0.35, 0.8, mist) * smoothstep(8.0, 80.0, dist) * 0.7);
        gl_FragColor = vec4(mix(rgb(74., 118., 186.), c, exp(-dist * 0.009)), 1.0);
      }`,
  });
  root.add(new THREE.Mesh(new THREE.CircleGeometry(880, 48).rotateX(-PI / 2), wet));

  /* columns */
  const plainStone = masonry(null, hallAir);
  const great: [number, number, number][] = [[-50, -42, 0.2], [56, -30, 1.1], [-74, -112, 2], [78, -104, 0.7], [-30, -165, 1.6], [66, 46, 0.4], [-60, 40, 2.4], [18, 88, 1.3]];
  const slim: [number, number][] = range(12).map((i) => [(i % 2 ? 1 : -1) * (24 + 3 * rnd(i)), -58 - 21 * Math.floor(i / 2)]);
  const ringed = lathe([[13, 0], [13, 5], [10.5, 7], [9, 9], [8.6, 46], [11.5, 49], [11.5, 52], [9.5, 54], [12.5, 57], [12.5, 61], [9, 64], [8, 68], [8, 170]]);
  great.forEach(([x, z, turn]) => {
    let column: THREE.Object3D;
    if (props.towerD) {
      column = props.towerD.clone();
      column.scale.setScalar(METRE * 1.15);
      column.position.y = 25.6 * METRE * 1.15 - 2;
    } else column = inked(ringed, plainStone, null);
    column.position.x = x;
    column.position.z = z;
    column.rotation.y = turn;
    root.add(column);
  });
  slim.forEach(([x, z], i) => {
    let column: THREE.Object3D;
    if (props.pillarD) {
      column = props.pillarD.clone();
      column.scale.setScalar(METRE);
      column.position.y = 21 * METRE - 1;
    } else column = inked(lathe([[4.2, 0], [4.2, 3], [3, 5], [2.8, 40], [3.6, 42], [3.6, 45], [2.7, 47], [2.6, 100]]), plainStone, null);
    column.position.x = x;
    column.position.z = z;
    column.rotation.y = i * 0.7;
    root.add(column);
  });
  // Arcades on two storeys, and the bridge between the near columns.
  const arcade = (n: number, w: number, h: number) => {
    const s = new THREE.Shape([new THREE.Vector2(-w * 0.2, 0), new THREE.Vector2(n * w + w * 0.2, 0), new THREE.Vector2(n * w + w * 0.2, h), new THREE.Vector2(-w * 0.2, h)]);
    range(n).forEach((i) => {
      const hole = new THREE.Path();
      const [a, b] = [i * w + w * 0.16, (i + 1) * w - w * 0.16];
      hole.moveTo(a, 0.01).lineTo(a, h * 0.52).absarc((a + b) / 2, h * 0.52, (b - a) / 2, PI, 0, true).lineTo(b, 0.01);
      s.holes.push(hole);
    });
    return plain(new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false }).translate((-n * w) / 2, 0, 0));
  };
  const walls = merge([
    arcade(13, 13, 34).translate(0, 0, -150), arcade(17, 10, 26).translate(0, 36, -152), arcade(9, 13, 30).rotateY(PI / 2.3).translate(-105, 0, -80), arcade(9, 13, 30).rotateY(-PI / 2.3).translate(108, 0, -76),
    arcade(4, 6.4, 9).translate(-70, 27, -52), arcade(4, 6.4, 9).translate(74, 24, -40),
  ]);
  root.add(new THREE.Mesh(walls, plainStone));
  // The round of tall windows that stands behind her.
  const round = merge(range(16).flatMap((i) => {
    const a = (i / 16) * PI * 2;
    return [plain(new THREE.CylinderGeometry(0.8, 0.9, 58, 8).translate(cos(a) * 19, 29, sin(a) * 19))];
  }).concat([0, 27, 56, 60].map((y) => plain(new THREE.TorusGeometry(19, 1.1, 6, 48).rotateX(PI / 2).translate(0, y, 0)))));
  const rotunda = new THREE.Mesh(round, plainStone);
  rotunda.position.set(0, 0, -92);
  root.add(rotunda);

  /* light: her shaft, and slanting falls from windows nobody can see */
  const beam = new THREE.ShaderMaterial({
    ...add,
    uniforms: { uTime: time },
    vertexShader: `varying vec2 u; varying vec3 n, w; void main() { u = uv; vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; n = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      varying vec2 u; varying vec3 n, w; uniform float uTime;
      void main() {
        vec3 v = cameraPosition - w; v.y = 0.0; float f = pow(abs(dot(normalize(vec3(n.x, 0.0, n.z)), normalize(v))), 2.2);
        float dust = 0.75 + 0.25 * noise(vec2(u.x * 30.0, u.y * 3.0 + uTime * 0.12));
        gl_FragColor = vec4(rgb(96., 150., 240.) * f * dust, 0.34 * smoothstep(0.0, 0.25, u.y) + 0.1);
      }`,
  });
  for (const [r0, r1] of [[7, 13], [3.4, 6]]) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, 150, 40, 1, true), beam);
    cone.position.set(THRONE.x, 74, THRONE.z);
    root.add(cone);
  }
  const slant = new THREE.ShaderMaterial({
    ...add,
    uniforms: { uTime: time },
    vertexShader: `varying vec2 u; void main() { u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `${NOISE} varying vec2 u; uniform float uTime; void main() { float s = pow(noise(vec2(u.x * 9.0, uTime * 0.06)), 2.0) * smoothstep(0.0, 0.2, u.x) * smoothstep(1.0, 0.8, u.x); gl_FragColor = vec4(rgb(120., 176., 236.) * s, 0.42 * smoothstep(0.0, 0.5, u.y)); }`,
  });
  for (const [x, z, w, tilt] of [[-44, -64, 46, -0.42], [-70, -20, 34, -0.42], [40, -110, 50, -0.36]]) {
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(w, 130), slant);
    fall.position.set(x, 48, z);
    fall.rotation.z = tilt;
    root.add(fall);
  }

  /* broken stone adrift in the air */
  const rubble = merge(range(46).map((i) => {
    const g = new THREE.DodecahedronGeometry(0.5 + 1.9 * rnd(i + 3) ** 3, 0).scale(1, 0.7 + rnd(i), 0.8);
    const a = rnd(i + 40) * PI * 2;
    const r = 20 + 46 * rnd(i + 80);
    return plain(g.rotateX(rnd(i) * 3).translate(sin(a) * r, 9 + 40 * rnd(i + 120), -44 + cos(a) * r));
  }));
  const drift = new THREE.Mesh(rubble, plainStone);
  root.add(drift);

  return {
    root,
    set(shown: boolean, t: number) {
      root.visible = shown;
      time.value = t;
      drift.position.y = 0.8 * sin(t * 0.3);
    },
  };
}
