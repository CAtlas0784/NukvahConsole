import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** What the site ships of its characters, checked on the files themselves. */
const dir = join(import.meta.dirname, '../public/cast');
const listed = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'));
const people = listed.filter((name) => name !== 'spike');
const open = (name) => {
  const file = readFileSync(join(dir, `${name}.glb`));
  return JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString());
};

describe('the sculpted cast', () => {
  it('lists exactly the figures that are there', () => {
    expect([...listed].sort()).toEqual(readdirSync(dir).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4)).sort());
  });

  it.each(people)('%s has every bone the poses reach for', (name) => {
    const names = new Set(open(name).nodes.map((n) => n.name));
    const needed = ['', ' Pelvis', ' Spine', ' Spine1', ' Spine2', ' Neck', ' Head'].map((b) => `Bip001${b}`);
    for (const side of ['L', 'R']) needed.push(...['Clavicle', 'UpperArm', 'Forearm', 'Hand', 'Thigh', 'Calf', 'Foot', 'Toe0'].map((b) => `Bip001 ${side} ${b}`));
    expect(needed.filter((b) => !names.has(b))).toEqual([]);
  });

  it.each(listed)('%s brings every texture its materials name', (name) => {
    const files = (open(name).materials ?? []).flatMap((m) => Object.values(m.extras?.tex ?? {}).map((t) => t.file ?? t));
    expect(files.filter((f) => !existsSync(join(dir, name, f)))).toEqual([]);
  });

  it('is our own work only: nothing exported from the game, and light enough to load', () => {
    for (const name of listed) expect(JSON.stringify(open(name)), name).not.toMatch(/Avatar_|EquipObj_|Monster_|MonoBehaviour|AssetStudio/);
    const size = (d) => readdirSync(d, { withFileTypes: true }).reduce((sum, f) => sum + (f.isDirectory() ? size(join(d, f.name)) : statSync(join(d, f.name)).size), 0);
    expect(size(dir)).toBeLessThan(9_000_000);
  });
});
