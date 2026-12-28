import * as THREE from 'three';

/**
 * Hair, skirts, sleeves and ribbons as chains of damped springs. Each bone's far end is a point with
 * inertia, pulled back towards the shape it was modelled in, pushed by wind and by gravity once the
 * body tips, and kept out of the body and off the floor.
 */

export interface Springs {
  step(t: number, wind: readonly [number, number, number], floor: number, fresh: boolean): void;
  readonly count: number;
}

const LOOSE = /^(Bone_|\+)(Hair|Skirt|Sleeve|Amice|Bowknot|Ribbon|Shawl|Accessories|Earrings|Eardrop|Scarf|Cloak|Cape|Crystal|Tassel|Belt|Tail|Bracelet|Pendant|Coat|Feather|Strip|Band|Braid|Dress|Collar|Flower)/i;
const STIFF = /Let\d|Twist|Root|HairSide|Collar/i;

/** Body shapes the chains may not enter: from bone, to bone, radius in metres. */
const BODY: [string, string, number][] = [
  ['Pelvis', 'Spine1', 0.12],
  ['Spine1', 'Neck', 0.115],
  ['Neck', 'Head', 0.05],
  ['L Thigh', 'L Calf', 0.085],
  ['R Thigh', 'R Calf', 0.085],
  ['L Calf', 'L Foot', 0.055],
  ['R Calf', 'R Foot', 0.055],
  ['L UpperArm', 'L Forearm', 0.045],
  ['R UpperArm', 'R Forearm', 0.045],
];

interface Link {
  o: THREE.Object3D;
  /** Index of the link above, or -1 when it hangs from the body. */
  up: number;
  pos: THREE.Vector3;
  rest: THREE.Quaternion;
  axis: THREE.Vector3;
  len: number;
  /** Squared natural frequency, damping, and how much the wind takes hold. */
  k: number;
  drag: number;
  sail: number;
  /** Per body shape: the most room it may demand, so the modelled pose is never pushed about. */
  room: number[];
  tail: THREE.Vector3;
  vel: THREE.Vector3;
  wq: THREE.Quaternion;
  wp: THREE.Vector3;
  phase: number;
}

const STEP = 1 / 60;
/** Steps run before a new shot is seen. Long scarves need more, to finish swinging out into the wind. */
const SETTLE = 40;
const SETTLE_LONG = 110;
const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();
const v3 = new THREE.Vector3();
const restDir = new THREE.Vector3();
const goal = new THREE.Vector3();
const force = new THREE.Vector3();
const away = new THREE.Vector3();
const pq = new THREE.Quaternion();
const rq = new THREE.Quaternion();
const pull = new THREE.Vector3();
const scl = new THREE.Vector3();

function nearest(point: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, out: THREE.Vector3) {
  out.subVectors(b, a);
  const l = out.lengthSq();
  const k = l > 1e-9 ? THREE.MathUtils.clamp(v3.subVectors(point, a).dot(out) / l, 0, 1) : 0;
  return out.multiplyScalar(k).add(a);
}

export function createSprings(root: THREE.Object3D, find: (name: string) => THREE.Object3D | undefined): Springs {
  root.updateWorldMatrix(true, true);
  const body = BODY.flatMap(([from, to, r]) => {
    const a = find(`Bip001 ${from}`);
    const b = find(`Bip001 ${to}`);
    return a && b ? [{ a, b, r, pa: new THREE.Vector3(), pb: new THREE.Vector3() }] : [];
  });
  const name = (o: THREE.Object3D) => (o.userData.name as string | undefined) ?? o.name;
  const loose = (o: THREE.Object3D) => LOOSE.test(name(o)) && !STIFF.test(name(o));
  const links: Link[] = [];
  const near = new THREE.Vector3();

  const visit = (o: THREE.Object3D, up: number, depth: number) => {
    let mine = -1;
    if (loose(o) && !(o as THREE.Mesh).isMesh) {
      const next = o.children.find((c) => loose(c));
      // A chain's last bone goes on in the direction it was already taking.
      const axis = next ? next.position.clone() : up >= 0 ? o.position.clone().applyQuaternion(o.quaternion.clone().invert()) : new THREE.Vector3(0, -0.08, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()).invert());
      const len = Math.max(0.02, axis.length());
      axis.normalize();
      const n = name(o);
      const cloth = /Skirt|Coat|Dress/i.test(n);
      const heavy = /Accessor|Earring|Eardrop|Crystal|Tassel|Pendant/i.test(n);
      const w = heavy ? 11 : cloth ? 8.5 : 7.5;
      const tail = o.localToWorld(axis.clone().multiplyScalar(len));
      const link: Link = {
        o, up, len, axis,
        pos: o.position.clone(),
        rest: o.quaternion.clone(),
        // Firm at the root, looser towards the end.
        k: (w * Math.max(0.55, 1.5 - depth * 0.2)) ** 2,
        drag: heavy ? 3 : cloth ? 5.5 : 4.2,
        sail: heavy ? 0.35 : Math.min(1.3, 0.35 + depth * 0.22),
        room: body.map((s) => Math.min(s.r, tail.distanceTo(nearest(tail, s.a.getWorldPosition(s.pa), s.b.getWorldPosition(s.pb), near)) * 0.97)),
        tail, vel: new THREE.Vector3(), wq: new THREE.Quaternion(), wp: new THREE.Vector3(),
        phase: links.length * 0.7,
      };
      mine = links.push(link) - 1;
    }
    for (const child of o.children) visit(child, mine, mine >= 0 ? depth + 1 : 0);
  };
  visit(root, -1, 0);

  const settle = links.some((l) => /Scarf|Ribbon|Shawl/i.test(name(l.o))) ? SETTLE_LONG : SETTLE;
  let last = -1;
  let owed = 0;

  const solve = (t: number, wind: readonly [number, number, number], floorY: number, size: number, moving: boolean) => {
    // On a body that leans, each short link is a quick pendulum, and a chain of them cracks like a whip unless held back.
    const tilt = pull.length();
    for (const l of links) {
      if (l.up >= 0) {
        const u = links[l.up];
        pq.copy(u.wq);
        l.wp.copy(l.pos).multiplyScalar(size).applyQuaternion(pq).add(u.wp);
      } else {
        l.o.parent!.matrixWorld.decompose(v1, pq, scl);
        l.wp.copy(l.pos).applyMatrix4(l.o.parent!.matrixWorld);
      }
      rq.copy(pq).multiply(l.rest);
      restDir.copy(l.axis).applyQuaternion(rq);
      const len = l.len * size;
      goal.copy(restDir).multiplyScalar(len).add(l.wp);
      // What reaches the ground lies along it instead of springing back up.
      if (goal.y < floorY) goal.y = floorY;
      if (l.wp.y < floorY + 0.05 * size) goal.y = Math.min(goal.y, floorY + 0.015 * size);
      if (!moving) {
        l.tail.copy(goal);
        l.vel.set(0, 0, 0);
      } else {
        // Gusts roll through the chain instead of shaking it all at once.
        const gust = 0.55 + 0.3 * Math.sin(t * 1.7 - l.phase * 0.13 + l.wp.y * 0.8) + 0.25 * Math.sin(t * 3.9 + l.phase * 0.31);
        force.set(wind[0] * gust, wind[1] * gust, wind[2] * (gust + 0.18 * Math.sin(t * 2.6 + l.phase))).multiplyScalar(l.sail).add(pull).multiplyScalar(size);
        l.vel.addScaledVector(v1.subVectors(goal, l.tail).multiplyScalar(l.k), STEP).addScaledVector(force, STEP).multiplyScalar(Math.exp(-Math.max(l.drag, 0.9 * Math.sqrt(tilt / l.len)) * STEP));
        l.vel.clampLength(0, 9 * size);
        v2.copy(l.tail);
        l.tail.addScaledVector(l.vel, STEP);
        away.set(0, 0, 0);
        for (let i = 0; i < body.length; i++) {
          const s = body[i];
          const r = l.room[i] * size;
          nearest(l.tail, s.pa, s.pb, v1);
          const gap = l.tail.distanceTo(v1);
          if (gap < r && gap > 1e-5) {
            l.tail.sub(v1).multiplyScalar(1 / gap);
            away.add(l.tail);
            l.tail.multiplyScalar(r).add(v1);
          }
        }
        if (l.tail.y < floorY) l.tail.y = floorY;
        l.tail.sub(l.wp).setLength(len).add(l.wp);
        // Velocity is what actually happened after the constraints.
        l.vel.subVectors(l.tail, v2).divideScalar(STEP);
        // Being pushed out of the body is not a kick: without this, hair resting on a shoulder never stops bouncing.
        if (away.lengthSq() > 0) {
          const kick = l.vel.dot(away.normalize());
          if (kick > 0) l.vel.addScaledVector(away, -kick);
        }
      }
      l.wq.setFromUnitVectors(restDir, v1.subVectors(l.tail, l.wp).normalize()).multiply(rq);
    }
  };

  return {
    count: links.length,
    step(t, wind, floor, fresh) {
      if (!links.length) return;
      root.updateWorldMatrix(true, true);
      const size = root.getWorldScale(scl).x;
      for (const s of body) {
        s.a.getWorldPosition(s.pa);
        s.b.getWorldPosition(s.pb);
      }
      // The modelled shape already hangs under gravity, so only the change of "down" matters.
      root.getWorldQuaternion(pq);
      pull.set(0, 1, 0).applyQuaternion(pq).add(v1.set(0, -1, 0)).multiplyScalar(9.8);
      const floorY = floor < -90 ? -1e6 : root.localToWorld(v1.set(0, floor, 0)).y;
      const passed = t - last;
      last = t;
      if (fresh || passed < 0 || passed > 0.5) {
        solve(t, wind, floorY, size, false);
        for (let i = settle; i > 0; i--) solve(t - i * STEP, wind, floorY, size, true); // already streaming when the shot opens
        owed = 0;
      } else {
        owed += passed;
        // A slow computer gets fewer steps rather than a growing backlog.
        let n = Math.min(4, Math.floor(owed / STEP));
        owed = n === 4 ? 0 : owed - n * STEP;
        for (; n > 0; n--) solve(t, wind, floorY, size, true);
      }
      for (const l of links) {
        if (l.up >= 0) pq.copy(links[l.up].wq);
        else l.o.parent!.matrixWorld.decompose(v1, pq, scl);
        l.o.quaternion.copy(pq.invert().multiply(l.wq));
      }
      root.updateWorldMatrix(false, true);
    },
  };
}
