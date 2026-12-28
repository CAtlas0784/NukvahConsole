# The sculpted cast

The characters and the spear of the opening, modelled and painted in code. `public/cast` holds the result and is what
the public site shows.

| File | What it is |
|---|---|
| `kit.py` | The tools: a body as a solid field, blades of hair, bands, plates, cut stones, painting, skinning, writing GLB |
| `people.py` | What every character shares: skeleton, head and face with its expressions, hands, garments |
| `<name>.py` | One figure each: proportions, face, hair, clothes, jewellery |
| `pack.mjs` | Drops the triangles nobody would miss, compresses (meshopt) and writes `public/cast/index.json` |

```bash
python -m venv .cache/sculpt/venv
.cache/sculpt/venv/Scripts/python -m pip install -r scripts/sculpt/requirements.txt
.cache/sculpt/venv/Scripts/python -X utf8 scripts/sculpt/vesna.py
npm run sculpt:pack -- vesna
```

A build takes well under a minute a figure; the raw GLB lands in `.cache/sculpt/raw`.

On a computer that also holds the owner's game models (`.cache/models`), `npm run dev` shows those. Add `?own` to the
address to see these figures, as visitors do.

## Conventions

- Metres, feet at y = 0, facing +z, her left is +x, arms lowered in an A.
- Bones carry the names the poses in `src/three/crew.ts` use. A bone starting with `Bone_Hair`, `Bone_Skirt`,
  `Bone_Cloak` … is moved by `src/three/springs.ts`; one with `Root` or `HairSide` in its name stays with the body.
  Long strips need eight or nine bones with the first few held (`chain(..., hold=4)`), or they fold like planks.
- `src/three/toon.ts` reads the light map: red is metal and gloss, green is crease (0.5 is neutral), blue is shine.
- No mesh, texture or motion from the game goes in here. The figures are drawn while looking at pictures of the
  characters; the characters themselves belong to HoYoverse.
