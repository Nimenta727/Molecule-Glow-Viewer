import assert from 'node:assert/strict';
import test from 'node:test';
import { parsePdb } from '../parser.mjs';
import { buildRepresentations, PRESENTATION_METERS_PER_ANGSTROM } from '../representation.mjs';
import { lookFor } from '../look.mjs';
import { atomPart, isNucleotideResidue } from '../atom-parts.mjs';
import { LOOK_PACKS, colorStateOf } from '../look-packs.mjs';
import { validateColorState, applyColor } from '../../../apps/viewer-web/color-scheme.mjs';

const line = (serial, name, res, chain, seq, x, element, record = 'ATOM  ') =>
  `${record}${String(serial).padStart(5)} ${name.padEnd(4)} ${res.padStart(3)} ${chain}${String(seq).padStart(4)}    ${x.toFixed(3).padStart(8)}${(0).toFixed(3).padStart(8)}${(0).toFixed(3).padStart(8)}  1.00  0.00          ${element.padStart(2)}`;
/* one nucleotide (P, sugar, base atoms), one amino acid (backbone + side chain), a hydrogen, one ion and one water */
const PDB = [
  line(1, 'P', ' DA', 'B', 1, 0, 'P'), line(2, 'OP1', ' DA', 'B', 1, 1, 'O'), line(3, "C1'", ' DA', 'B', 1, 2, 'C'), line(4, "O4'", ' DA', 'B', 1, 3, 'O'),
  line(5, 'N9', ' DA', 'B', 1, 4, 'N'), line(6, 'C8', ' DA', 'B', 1, 5, 'C'), line(7, 'N6', ' DA', 'B', 1, 6, 'N'),
  line(8, 'N', 'ALA', 'A', 1, 20, 'N'), line(9, 'CA', 'ALA', 'A', 1, 21, 'C'), line(10, 'C', 'ALA', 'A', 1, 22, 'C'), line(11, 'O', 'ALA', 'A', 1, 23, 'O'), line(12, 'CB', 'ALA', 'A', 1, 24, 'C'),
  line(13, 'HA', 'ALA', 'A', 1, 25, 'H'),
  line(14, 'MN', ' MN', 'A', 501, 40, 'MN', 'HETATM'), line(15, 'O', 'HOH', 'A', 601, 50, 'O', 'HETATM'),
].join('\n') + '\nEND\n';

const spheres = (groups) => groups.flatMap((g) => g.layers.filter((l) => l.role === 'spacefill'));
const count = (layers) => layers.reduce((n, l) => n + l.positions.length / 3, 0);

test('atom parts: nucleic backbone is the phosphate and every primed sugar atom, the rest is the base; protein backbone is N CA C O', () => {
  assert.ok(isNucleotideResidue(['P', "C1'", 'N9'])); assert.ok(!isNucleotideResidue(['N', 'CA', 'C']));
  for (const name of ['P', 'OP1', 'O2P', "C1'", "O4'", "C5'", 'C1*']) assert.equal(atomPart(name, true), 'backbone', name);
  for (const name of ['N9', 'C8', 'N6', 'O6']) assert.equal(atomPart(name, true), 'base', name);
  for (const name of ['N', 'CA', 'C', 'O', 'OXT']) assert.equal(atomPart(name, false), 'backbone', name);
  for (const name of ['CB', 'CG', 'NZ']) assert.equal(atomPart(name, false), 'sidechain', name);
});

test('spacefill draws every heavy atom at its van der Waals radius (the ion too); hydrogens and water are left out', () => {
  const layers = spheres(buildRepresentations(parsePdb(PDB), { style: 'spacefill' }));
  assert.equal(count(layers), 13);
  const radii = layers.flatMap((l) => l.radii).map((r) => +(r / PRESENTATION_METERS_PER_ANGSTROM).toFixed(2)).sort();
  assert.ok(radii.includes(1.8) && radii.includes(1.7) && radii.includes(1.55) && radii.includes(1.52));
  for (const layer of layers) { assert.equal(layer.radii.length, layer.positions.length / 3); assert.match(layer.color, /^#[0-9a-f]{6}$/i); }
});

test('part colour rules colour the base apart from the backbone; residue rules colour the rest', () => {
  const model = parsePdb(PDB);
  const look = lookFor(model, { colors: { residues: [{ expr: 'nucleic', color: '#c41f14' }, { expr: 'nucleic', color: '#ead9b6', part: 'base' }, { expr: 'protein', color: '#8f3fc4' }] } });
  const layers = spheres(buildRepresentations(model, { style: 'spacefill', look }));
  const by = Object.fromEntries(layers.map((l) => [l.color, l.positions.length / 3]));
  assert.equal(by['#c41f14'], 4); assert.equal(by['#ead9b6'], 3); assert.equal(by['#8f3fc4'], 5);
  assert.ok(layers.filter((l) => l.color !== '#ead9b6' && l.color !== '#c41f14' && l.color !== '#8f3fc4').every((l) => !l.pinned), 'the ion keeps the chain colour (no rule)');
  // a part rule never recolours a whole residue in the residue-level representations
  const blob = buildRepresentations(model, { style: 'blob', look: lookFor(model, { colors: { residues: [{ expr: 'nucleic', color: '#ead9b6', part: 'base' }] } }) });
  assert.ok(!blob.flatMap((g) => g.layers).some((l) => l.color === '#ead9b6'));
});

test('a hidden residue is not drawn in spacefill', () => {
  const model = parsePdb(PDB), look = lookFor(model, { styles: [{ expr: 'protein', style: 'hidden' }] });
  assert.equal(count(spheres(buildRepresentations(model, { style: 'spacefill', look }))), 8);
});

test('colour rules keep and check `part`; the color command writes a part rule', () => {
  const state = validateColorState({ scheme: 'entity', chains: {}, residues: [{ expr: 'nucleic', color: '#ead9b6', part: 'base' }] });
  assert.deepEqual(state.residues, [{ expr: 'nucleic', color: '#ead9b6', part: 'base' }]);
  assert.throws(() => validateColorState({ scheme: 'entity', chains: {}, residues: [{ expr: 'all', color: '#ffffff', part: 'sugar' }] }), /part/);
  const { state: next } = applyColor(state, { target: 'protein', part: 'sidechain', color: '#00ff00' }, undefined, ['A'], { check: () => 1 });
  assert.deepEqual(next.residues.at(-1), { expr: 'protein', color: '#00ff00', part: 'sidechain' });
  assert.throws(() => applyColor(state, { target: 'all', part: 'tail', color: '#00ff00' }, undefined, ['A'], { check: () => 1 }), /part/);
});

test('the cinematic pack asks for spacefill and gives red backbone, cream bases and violet protein', () => {
  const pack = LOOK_PACKS['glow.cinematic-plum'];
  assert.equal(pack.style, 'spacefill'); assert.equal(pack.render.kind, 'glow');
  const colors = validateColorState(colorStateOf(pack));
  assert.ok(colors.residues.some((r) => r.expr === 'nucleic' && r.part === 'base' && r.color === '#ead9b6'));
  assert.ok(colors.residues.some((r) => r.expr === 'nucleic' && !r.part && r.color === '#c41f14'));
  assert.ok(colors.residues.some((r) => r.expr === 'protein' && r.color === '#8f3fc4'));
});
