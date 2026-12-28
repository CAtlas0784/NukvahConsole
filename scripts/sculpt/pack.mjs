// pack.mjs <name>... : drops the triangles nobody would miss from the raw sculptures and compresses them for the web.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MeshoptEncoder as enc, MeshoptSimplifier as simp } from 'meshoptimizer';

const here = dirname(fileURLToPath(import.meta.url));
const raw = join(here, '../../.cache/sculpt/raw');
const out = join(here, '../../public/cast');
await Promise.all([enc.ready, simp.ready]);
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TYPE = { 5120: Int8Array, 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
/** How far (metres) a surface may move. Faces and lashes keep every point. */
const ERROR = 0.00045;
/** Figures only ever seen large or far off can spare more. */
const LOOSER = { meta: 2.6, anastasya: 1.3 };

for (const name of process.argv.slice(2)) {
  const file = readFileSync(join(raw, `${name}.glb`));
  const jlen = file.readUInt32LE(12);
  const g = JSON.parse(file.subarray(20, 20 + jlen).toString());
  const bin = file.subarray(28 + jlen);
  const read = (i) => {
    const a = g.accessors[i], T = TYPE[a.componentType], n = a.count * SIZE[a.type];
    return new T(bin.buffer.slice(bin.byteOffset + g.bufferViews[a.bufferView].byteOffset, bin.byteOffset + g.bufferViews[a.bufferView].byteOffset + n * T.BYTES_PER_ELEMENT));
  };
  const views = [], accessors = [], chunks = [];
  let bytes = 0, rawBytes = 0, before = 0, after = 0;
  const push = (data, acc, ext, target) => {
    const pad = (4 - (bytes % 4)) % 4;
    if (pad) { chunks.push(new Uint8Array(pad)); bytes += pad; }
    if (ext) {
      views.push({ buffer: 1, byteOffset: rawBytes, byteLength: ext.count * ext.byteStride, ...(ext.mode === 'ATTRIBUTES' ? { byteStride: ext.byteStride } : {}), target, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: bytes, byteLength: data.byteLength, ...ext } } });
      rawBytes += Math.ceil((ext.count * ext.byteStride) / 4) * 4;
    } else views.push({ buffer: 0, byteOffset: bytes, byteLength: data.byteLength });
    chunks.push(new Uint8Array(data.buffer, data.byteOffset, data.byteLength)); bytes += data.byteLength;
    accessors.push({ bufferView: views.length - 1, ...acc }); return accessors.length - 1;
  };
  const bounds = (p) => {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < p.length; i++) { lo[i % 3] = Math.min(lo[i % 3], p[i]); hi[i % 3] = Math.max(hi[i % 3], p[i]); }
    return { min: lo.map(Math.fround), max: hi.map(Math.fround) };
  };
  g.skins[0].inverseBindMatrices = push(read(g.skins[0].inverseBindMatrices), { componentType: 5126, count: g.skins[0].joints.length, type: 'MAT4' });
  for (const mesh of g.meshes) for (const prim of mesh.primitives) {
    const src = Object.fromEntries(Object.entries(prim.attributes).map(([k, i]) => [k, { data: read(i), a: g.accessors[i] }]));
    let index = Uint32Array.from(read(prim.indices));
    const P = src.POSITION.data, N = src.NORMAL.data, UV = src.TEXCOORD_0.data, count = P.length / 3;
    before += index.length / 3;
    if (!prim.targets) {
      const at = new Float32Array(count * 5);
      for (let i = 0; i < count; i++) at.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], UV[i * 2] / 65535, UV[i * 2 + 1] / 65535], i * 5);
      [index] = simp.simplifyWithAttributes(index, P, 3, at, 5, [0.0022, 0.0022, 0.0022, 0.25, 0.25], null, 0, ERROR * (LOOSER[name] ?? 1), ['ErrorAbsolute']);
    }
    after += index.length / 3;
    const [remap, unique] = enc.reorderMesh(index, true, true);
    const move = (d, n) => { const o = new d.constructor(unique * n); for (let i = 0; i < count; i++) if (remap[i] !== 0xffffffff) for (let j = 0; j < n; j++) o[remap[i] * n + j] = d[i * n + j]; return o; };
    const wide = unique > 65535;
    prim.indices = push(enc.encodeGltfBuffer(new Uint8Array((wide ? index : Uint16Array.from(index)).buffer), index.length, wide ? 4 : 2, 'TRIANGLES'), { componentType: wide ? 5125 : 5123, count: index.length, type: 'SCALAR' }, { count: index.length, byteStride: wide ? 4 : 2, mode: 'TRIANGLES' }, 34963);
    const floats = (d, b) => push(enc.encodeGltfBuffer(enc.encodeFilterExp(d, unique, 12, 15, 'SharedVector'), unique, 12, 'ATTRIBUTES'), { componentType: 5126, count: unique, type: 'VEC3', ...b }, { count: unique, byteStride: 12, mode: 'ATTRIBUTES', filter: 'EXPONENTIAL' }, 34962);
    const dirs = (d) => { const v = new Float32Array(unique * 4); for (let i = 0; i < unique; i++) v.set(d.subarray(i * 3, i * 3 + 3), i * 4); return push(enc.encodeGltfBuffer(enc.encodeFilterOct(v, unique, 4, 8), unique, 4, 'ATTRIBUTES'), { componentType: 5120, normalized: true, count: unique, type: 'VEC3' }, { count: unique, byteStride: 4, mode: 'ATTRIBUTES', filter: 'OCTAHEDRAL' }, 34962); };
    for (const [k, { data, a }] of Object.entries(src)) {
      const n = SIZE[a.type], d = move(data, n);
      if (k === 'POSITION') prim.attributes[k] = floats(d, bounds(d));
      else if (k === 'NORMAL' || k === '_OUTLINE') prim.attributes[k] = dirs(d);
      else { const stride = n * d.BYTES_PER_ELEMENT; prim.attributes[k] = push(enc.encodeGltfBuffer(new Uint8Array(d.buffer), unique, stride, 'ATTRIBUTES'), { componentType: a.componentType, normalized: a.normalized, count: unique, type: a.type }, { count: unique, byteStride: stride, mode: 'ATTRIBUTES' }, 34962); }
    }
    for (const t of prim.targets ?? []) { const d = move(read(t.POSITION), 3); t.POSITION = floats(d, bounds(d)); }
  }
  g.accessors = accessors; g.bufferViews = views;
  if (bytes % 4) { chunks.push(new Uint8Array(4 - (bytes % 4))); bytes += 4 - (bytes % 4); }
  g.buffers = [{ byteLength: bytes }, { byteLength: rawBytes, extensions: { EXT_meshopt_compression: { fallback: true } } }];
  g.extensionsUsed = g.extensionsRequired = ['EXT_meshopt_compression', 'KHR_mesh_quantization'];
  let js = Buffer.from(JSON.stringify(g)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]);
  const head = Buffer.alloc(20); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bytes, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
  const mid = Buffer.alloc(8); mid.writeUInt32LE(bytes, 0); mid.writeUInt32LE(0x004e4942, 4);
  writeFileSync(join(out, `${name}.glb`), Buffer.concat([head, js, mid, ...chunks]));
  console.log(`${name}: ${before} -> ${after} triangles, ${Math.round((28 + js.length + bytes) / 1024)} kB`);
}
writeFileSync(join(out, 'index.json'), JSON.stringify(readdirSync(out).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4))) + '\n');
