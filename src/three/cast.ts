import * as THREE from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createSprings, type Springs } from './springs';
import { castLight, dress } from './toon';

/**
 * The characters. Our own sculptures (`public/cast`, made by `scripts/sculpt`) go everywhere. A computer
 * that holds the owner's game models in the git-ignored `.cache/models` shows those instead; they are
 * served by `vite dev` / `vite preview` only. Both share bone names, so every rig is posed by the same
 * code; hair, skirts and ribbons follow by simulation.
 */

export const NAMES = ['anastasya', 'meta', 'pierro', 'aether', 'lumine', 'paimon', 'danica', 'vesna', 'asmoday'] as const;
export type Name = (typeof NAMES)[number];
export type Cast = Partial<Record<Name, Rig>>;

/** Set on the frame a shot begins, so nothing swings from the pose before the cut. */
export const cue = { cut: false };

const V = () => new THREE.Vector3();
const a = V();
const b = V();
const c = V();
const d = V();
const e = V();
const q = new THREE.Quaternion();
const p = new THREE.Quaternion();
const eul = new THREE.Euler();

type Side = 'L' | 'R';

export class Rig {
  readonly root = new THREE.Group();
  readonly model: THREE.Object3D;
  private bones = new Map<string, THREE.Object3D>();
  private rest: { o: THREE.Object3D; q: THREE.Quaternion; p: THREE.Vector3 }[] = [];
  private faces: THREE.Mesh[] = [];
  private curls: { o: THREE.Object3D; side: Side; axis: THREE.Vector3; thumb: boolean }[] = [];
  private springs: Springs;
  readonly materials: THREE.ShaderMaterial[];
  private shown = false;
  private bent?: boolean;

  constructor(name: Name, scene: THREE.Object3D, textures: (file: string) => THREE.Texture) {
    this.model = scene;
    this.root.name = name;
    this.root.add(scene);
    scene.traverse((o) => {
      const real = (o.userData.name as string | undefined) ?? o.name;
      if (!this.bones.has(real)) this.bones.set(real, o);
    });
    this.materials = dress(name, scene, textures);
    scene.traverse((o) => {
      if ((o as THREE.Mesh).morphTargetDictionary) this.faces.push(o as THREE.Mesh);
      if ((o as THREE.Mesh).isMesh) o.frustumCulled = false; // bounds are those of the rest pose
      else this.rest.push({ o, q: o.quaternion.clone(), p: o.position.clone() });
    });
    this.root.updateMatrixWorld(true);
    // Fingers curl towards the palm, which faces the thigh in the rest pose.
    for (const side of ['L', 'R'] as const) {
      for (const f of [0, 1, 2, 3, 4]) {
        for (const j of ['', '1', '2']) {
          const o = this.bones.get(`Bip001 ${side} Finger${f}${j}`);
          const next = o?.children.find((k) => !(k as THREE.Mesh).isMesh);
          if (!o || !next) continue;
          const along = next.getWorldPosition(V()).sub(o.getWorldPosition(a)).normalize();
          const palm = side === 'L' ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(1, 0, 0);
          const axis = f === 0 ? new THREE.Vector3(0, side === 'L' ? 1 : -1, 0) : along.cross(palm).normalize();
          this.curls.push({ o, side, axis: axis.applyQuaternion(o.getWorldQuaternion(q).invert()), thumb: f === 0 });
        }
      }
    }
    this.springs = createSprings(this.root, (n) => this.bones.get(n));
  }

  bone(name: string): THREE.Object3D {
    const o = this.bones.get(name) ?? this.bones.get(`Bip001 ${name}`);
    if (!o) throw new Error(`${this.root.name} has no bone ${name}`);
    return o;
  }

  /** Whether the head was modelled bent far forward over the chest. */
  get curled(): boolean {
    if (this.bent === undefined) {
      this.begin();
      const line = this.at('Head', this.root).sub(this.at('Neck', this.root));
      this.bent = line.z > line.y;
    }
    return this.bent;
  }

  /** Back to the rest pose; every frame's pose is built from here. */
  begin(): this {
    for (const r of this.rest) {
      r.o.quaternion.copy(r.q);
      r.o.position.copy(r.p);
    }
    this.root.updateWorldMatrix(true, true);
    return this;
  }

  /** Turns a bone about the character's own axes: x tips forward, y turns to its left, z leans to its right. */
  turn(name: string, x: number, y = 0, z = 0): this {
    return this.spin(this.bone(name), q.setFromEuler(eul.set(x, y, z)));
  }

  /** Shifts a bone, in the character's own axes and metres. */
  shift(name: string, x: number, y: number, z: number): this {
    const o = this.bone(name);
    this.root.getWorldQuaternion(q);
    o.parent!.getWorldQuaternion(p).invert();
    o.position.add(a.set(x, y, z).applyQuaternion(q).applyQuaternion(p));
    o.updateWorldMatrix(false, true);
    return this;
  }

  private spin(o: THREE.Object3D, by: THREE.Quaternion): this {
    // World turn W = R·by·R⁻¹ for the root's rotation R; then into the parent's frame.
    const r = this.root.getWorldQuaternion(new THREE.Quaternion());
    const w = r.clone().multiply(by).multiply(r.invert());
    o.parent!.getWorldQuaternion(p);
    o.quaternion.premultiply(p.clone().invert().multiply(w).multiply(p));
    o.updateWorldMatrix(false, true);
    return this;
  }

  /** World turn that takes direction `from` to `to`. */
  private aim(o: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
    const w = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize());
    o.parent!.getWorldQuaternion(p);
    o.quaternion.premultiply(p.clone().invert().multiply(w).multiply(p));
    o.updateWorldMatrix(false, true);
  }

  /**
   * Puts a hand or foot at `target` (the character's own axes and metres), the joint between
   * bending towards `pole`. Out of reach, the limb straightens towards it.
   */
  reach(limb: 'Arm' | 'Leg', side: Side, target: THREE.Vector3 | readonly [number, number, number], pole: readonly [number, number, number]): this {
    const upper = this.bone(limb === 'Arm' ? `${side} UpperArm` : `${side} Thigh`);
    const lower = this.bone(limb === 'Arm' ? `${side} Forearm` : `${side} Calf`);
    const end = this.bone(limb === 'Arm' ? `${side} Hand` : `${side} Foot`);
    const from = upper.getWorldPosition(a);
    const mid = lower.getWorldPosition(b);
    const tip = end.getWorldPosition(c);
    const goal = this.root.localToWorld(Array.isArray(target) ? d.set(...(target as [number, number, number])) : d.copy(target as THREE.Vector3));
    const l1 = from.distanceTo(mid);
    const l2 = mid.distanceTo(tip);
    const line = goal.clone().sub(from);
    const far = Math.min(Math.max(line.length(), Math.abs(l1 - l2) * 1.02), (l1 + l2) * 0.999);
    line.normalize();
    const cos = (l1 * l1 + far * far - l2 * l2) / (2 * l1 * far);
    const out = e.set(...pole).applyQuaternion(this.root.getWorldQuaternion(q));
    out.addScaledVector(line, -out.dot(line)).normalize();
    const joint = from.clone().addScaledVector(line, l1 * cos).addScaledVector(out, l1 * Math.sqrt(Math.max(0, 1 - cos * cos)));
    const reached = from.clone().addScaledVector(line, far);
    this.aim(upper, mid.clone().sub(from), joint.clone().sub(from));
    lower.getWorldPosition(b);
    end.getWorldPosition(c);
    this.aim(lower, c.clone().sub(b), reached.sub(b));
    return this;
  }

  /** Points a bone (hand, foot, neck) so that the line to its first child follows `dir`, in the character's axes. */
  point(name: string, child: string, dir: readonly [number, number, number]): this {
    const o = this.bone(name);
    const from = this.bone(child).getWorldPosition(V()).sub(o.getWorldPosition(a));
    this.aim(o, from, new THREE.Vector3(...dir).applyQuaternion(this.root.getWorldQuaternion(q)));
    return this;
  }

  /** Closes a hand: 0 as modelled, 1 a fist. */
  grip(side: Side, k: number): this {
    for (const f of this.curls) if (f.side === side) f.o.quaternion.multiply(q.setFromAxisAngle(f.axis, k * (f.thumb ? 0.45 : 1.25)));
    return this;
  }

  /** Blend shapes by name, e.g. `Eye_WinkB_L`; anything not named returns to neutral. */
  face(shapes: Record<string, number>): this {
    for (const m of this.faces) {
      m.morphTargetInfluences!.fill(0);
      for (const [k, v] of Object.entries(shapes)) {
        const i = m.morphTargetDictionary![k];
        if (i !== undefined) m.morphTargetInfluences![i] = v;
      }
    }
    return this;
  }

  /** Where a bone is, in the space of `space` (world if omitted). */
  at(name: string, space?: THREE.Object3D): THREE.Vector3 {
    const v = this.bone(name).getWorldPosition(V());
    return space ? space.worldToLocal(v) : v;
  }

  /**
   * Lets hair and cloth follow the pose. `wind` is an acceleration in metres per second squared, in
   * world axes; `floor` is the height of the ground in the character's own metres.
   */
  finish(t: number, wind: readonly [number, number, number] = [0, 0, 0], floor = -99): this {
    this.springs.step(t, wind, floor, cue.cut || !this.shown);
    this.shown = true;
    return this;
  }

  set visible(v: boolean) {
    this.root.visible = v;
    if (!v) this.shown = false;
  }
}

/** True on the machine that may hold the model cache; a public site never even asks. `?own` shows the site's own sculptures there too. */
export const local = () => (import.meta.env.DEV || ['localhost', '127.0.0.1'].includes(location.hostname)) && !new URLSearchParams(location.search).has('own');

/** What a folder of models holds, by its index. */
export const listing = (base: string): Promise<string[]> =>
  fetch(`${base}index.json`).then((r) => (r.ok && r.headers.get('content-type')?.includes('json') ? r.json() : []), () => []);

export async function loadCast(names: readonly Name[]): Promise<Cast> {
  const root = import.meta.env.BASE_URL;
  const [real, own] = await Promise.all([local() ? listing(`${root}local-models/`) : Promise.resolve<string[]>([]), listing(`${root}cast/`)]);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const images = new THREE.TextureLoader();
  const pending: Promise<unknown>[] = [];
  const cast: Cast = {};
  await Promise.all(
    names.map(async (name) => {
      const base = real.includes(name) ? `${root}local-models/` : own.includes(name) ? `${root}cast/` : null;
      if (!base) return;
      try {
        const gltf = await loader.loadAsync(`${base}${name}.glb`);
        const seen = new Map<string, THREE.Texture>();
        cast[name] = new Rig(name, gltf.scene, (file) => {
          let tex = seen.get(file);
          if (!tex) {
            tex = new THREE.Texture();
            const target = tex;
            pending.push(images.loadAsync(`${base}${name}/${file}`).then((got) => { target.image = got.image; target.needsUpdate = true; }, () => undefined));
            tex.flipY = false;
            tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
            tex.anisotropy = 4;
            seen.set(file, tex);
          }
          return tex;
        });
      } catch (error) {
        console.warn(`Model ${name} could not be read; its sculpted figure stands in.`, error);
      }
    }),
  );
  await Promise.all(pending);
  return cast;
}

export { castLight };
