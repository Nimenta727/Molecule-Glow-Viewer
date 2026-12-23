import assert from 'node:assert/strict';
import test from 'node:test';
import { parseMmcif, parsePdb } from '../parser.mjs';
import { buildRepresentations } from '../representation.mjs';
import { importStructureScene } from '../index.mjs';
import { buildStructureLayers } from '../view-layers.mjs';
import { describeOriginal, describeAtom, depositedEvidence, originalLayers, waterChains } from '../original.mjs';
import { lookFor } from '../look.mjs';

const columns = 'group_PDB id type_symbol label_atom_id label_alt_id label_comp_id label_asym_id label_seq_id auth_asym_id auth_seq_id pdbx_PDB_ins_code Cartn_x Cartn_y Cartn_z occupancy B_iso_or_equiv pdbx_PDB_model_num'.split(' ');
let serial = 0;
const row = (record, element, name, alt, comp, asym, seq, auth, authSeq, x, y, z, occ = 1, b = 20, model = 1) => [record, ++serial, element, name, alt, comp, asym, seq, auth, authSeq, '?', x, y, z, occ, b, model].join(' ');
const ATOMS = [
  // residues 2 and 3 (bonded), 4 is missing, 5 follows; residue 3 has a side-chain atom in two places; one hydrogen
  row('ATOM', 'N', 'N', '.', 'CYS', 'A', 2, 'A', 12, 0, 0, 0), row('ATOM', 'C', 'CA', '.', 'CYS', 'A', 2, 'A', 12, 1.46, 0, 0), row('ATOM', 'C', 'C', '.', 'CYS', 'A', 2, 'A', 12, 2.0, 1.4, 0), row('ATOM', 'S', 'SG', '.', 'CYS', 'A', 2, 'A', 12, 1.9, -1.0, 1.4),
  row('ATOM', 'N', 'N', '.', 'SER', 'A', 3, 'A', 13, 3.3, 1.5, 0), row('ATOM', 'C', 'CA', '.', 'SER', 'A', 3, 'A', 13, 4.0, 2.8, 0), row('ATOM', 'H', 'HA', '.', 'SER', 'A', 3, 'A', 13, 4.0, 3.3, 0.95), row('ATOM', 'C', 'C', '.', 'SER', 'A', 3, 'A', 13, 5.5, 2.6, 0),
  row('ATOM', 'C', 'CB', 'A', 'SER', 'A', 3, 'A', 13, 3.6, 3.6, -1.2, 0.3), row('ATOM', 'C', 'CB', 'B', 'SER', 'A', 3, 'A', 13, 3.5, 3.7, 1.1, 0.7),
  row('ATOM', 'N', 'N', '.', 'CYS', 'A', 5, 'A', 15, 11, 2, 0), row('ATOM', 'C', 'CA', '.', 'CYS', 'A', 5, 'A', 15, 12.4, 2, 0), row('ATOM', 'S', 'SG', '.', 'CYS', 'A', 5, 'A', 15, 13.2, 3.4, 1),
  row('HETATM', 'K', 'K', '.', 'K', 'B', '.', 'A', 301, 6, 6, 6), row('HETATM', 'O', 'O', '.', 'HOH', 'C', '.', 'A', 401, 8, 6, 6), row('HETATM', 'O', 'O', '.', 'HOH', 'C', '.', 'A', 402, 9, 9, 6),
  row('ATOM', 'C', 'CA', '.', 'CYS', 'A', 2, 'A', 12, 50, 50, 50, 1, 20, 2),
];
const conn = 'id conn_type_id ptnr1_label_asym_id ptnr1_label_comp_id ptnr1_label_seq_id ptnr1_label_atom_id pdbx_ptnr1_label_alt_id pdbx_ptnr1_PDB_ins_code ptnr1_symmetry ptnr2_label_asym_id ptnr2_label_comp_id ptnr2_label_seq_id ptnr2_label_atom_id pdbx_ptnr2_label_alt_id pdbx_ptnr2_PDB_ins_code ptnr2_symmetry ptnr1_auth_asym_id ptnr1_auth_seq_id ptnr2_auth_asym_id ptnr2_auth_seq_id pdbx_dist_value'.split(' ');
const CIF = `data_T
_exptl.entry_id T
_exptl.method 'X-RAY DIFFRACTION'
_refine.ls_d_res_high 2.00
loop_
_struct_conn.${conn.join('\n_struct_conn.')}
disulf1 disulf A CYS 2 SG ? ? 1_555 A CYS 5 SG ? ? 1_555 A 12 A 15 2.05
metalc1 metalc B K . K ? ? 1_555 C HOH . O ? ? 1_555 A 301 A 401 2.0
metalc2 metalc B K . K ? ? 1_555 C HOH . O ? ? 4_575 A 301 A 402 2.7
#
_pdbx_unobs_or_zero_occ_residues.id 1
_pdbx_unobs_or_zero_occ_residues.PDB_model_num 1
_pdbx_unobs_or_zero_occ_residues.occupancy_flag 1
_pdbx_unobs_or_zero_occ_residues.auth_asym_id A
_pdbx_unobs_or_zero_occ_residues.auth_comp_id GLY
_pdbx_unobs_or_zero_occ_residues.auth_seq_id 14
_pdbx_unobs_or_zero_occ_residues.PDB_ins_code ?
_pdbx_unobs_or_zero_occ_residues.label_asym_id A
_pdbx_unobs_or_zero_occ_residues.label_comp_id GLY
_pdbx_unobs_or_zero_occ_residues.label_seq_id 4
loop_
_atom_site.${columns.join('\n_atom_site.')}
${ATOMS.join('\n')}
#
`;
const layersOf = (groups, role) => groups.flatMap((g) => g.layers.filter((l) => l.role === role));
const balls = (groups) => layersOf(groups, 'original-atoms').reduce((n, l) => n + l.positions.length / 3, 0);

test('the parser keeps what the file records: occupancy, method, resolution, missing residues, connections (also when a category has one row)', () => {
  const model = parseMmcif(CIF), { deposited } = model;
  assert.equal(model.atoms.find((a) => a.altLoc === 'B').occupancy, 0.7);
  assert.deepEqual(deposited.methods, ['X-RAY DIFFRACTION']); assert.equal(deposited.resolution, 2);
  assert.deepEqual(deposited.missingResidues.map((s) => [s.residueName, s.authSeqId, s.labelSeqId]), [['GLY', '14', '4']]);
  assert.deepEqual(deposited.connections.map((c) => [c.type, c.crossesSymmetry]), [['disulfide', false], ['metal', false], ['metal', true]]);
});

test('every atom of the first model is drawn once: hydrogens, water, ions and both alternate positions', () => {
  const groups = buildRepresentations(parseMmcif(CIF), { style: 'original' });
  assert.equal(balls(groups), 16);
  const targets = layersOf(groups, 'original-atoms').flatMap((l) => l.atomTargets);
  assert.equal(new Set(targets.map((t) => t.atom)).size, 16);
  assert.deepEqual([...new Set(targets.map((t) => t.kind))].sort(), ['ligand', 'residue', 'water']);
  for (const layer of layersOf(groups, 'original-atoms')) assert.equal(layer.atomTargets.length, layer.radii.length);
});

test('deposited connections are drawn, one to a neighbouring crystal copy is counted instead, the gap is dashed', () => {
  const model = parseMmcif(CIF), groups = buildRepresentations(model, { style: 'original' });
  assert.equal(layersOf(groups, 'original-connection-disulfide')[0].positions.length, 6);
  assert.ok(layersOf(groups, 'original-connection-metal')[0].positions.length > 6);
  assert.equal(layersOf(groups, 'original-gap').length, 1);
  const { facts, lines } = describeOriginal(model);
  assert.equal(facts.connectionsNotDrawn, 1); assert.equal(facts.missingResidues, 1); assert.equal(facts.waters, 2); assert.equal(facts.hydrogens, 1); assert.equal(facts.partialOccupancy, 2);
  assert.ok(lines.some((l) => l.includes('看不清氢'))); assert.ok(lines.some((l) => l.includes('A:14')));
});

test('no bond joins two different alternate positions, and the more occupied one keeps the full colour', () => {
  const model = parseMmcif(CIF), point = (p) => p;
  const drawn = originalLayers(model, ['A', 'A', ''].join('\u0000'), { point, scale: 1, isPolymer: () => true });
  const colourOf = (alt) => drawn.find(({ targets }) => targets?.some(({ atom }) => atom.altLoc === alt)).layer.color;
  assert.equal(colourOf('B'), '#8d99a6'); assert.notEqual(colourOf('A'), colourOf('B'));
  for (const { layer } of drawn.filter((d) => d.layer.role === 'original-bonds')) for (let i = 0; i < layer.positions.length; i += 6) {
    const z = [layer.positions[i + 2], layer.positions[i + 5]]; assert.ok(!(z.includes(-1.2) && z.includes(1.1)));
  }
});

test('a part can be simplified inside the original view, and shown as deposited inside a simplified one', () => {
  const model = parseMmcif(CIF);
  const simple = buildRepresentations(model, { style: 'original', look: lookFor(model, { styles: [{ expr: 'protein', style: 'blob' }] }) });
  assert.ok(!layersOf(simple, 'original-atoms').some((l) => l.atomTargets.some((t) => t.kind === 'residue'))); assert.ok(simple.some((g) => g.layers.some((l) => l.mode === 'spheres' && !l.role)));
  const part = buildRepresentations(model, { style: 'blob', look: lookFor(model, { styles: [{ expr: 'resi 12', style: 'original' }] }) });
  assert.equal(balls(part), 4);
  for (const style of ['cartoon', 'backbone', 'blob', 'functional', 'surface', 'spacefill']) assert.equal(layersOf(buildRepresentations(model, { style }), 'original-atoms').length, 0, style);
});

test('in a scene the water, which has no part of its own, is drawn with its chain; hidden chains take their water along', async () => {
  const { model, scene } = await importStructureScene({ name: 't.cif', bytes: new TextEncoder().encode(CIF), mediaType: 'chemical/x-mmcif' });
  assert.deepEqual(waterChains(model).map((w) => w.atom.labelChainId), ['C']);
  const count = (styles) => {
    const layers = new Map(scene.assets.slice(1).map((asset) => [asset.id, []])), seen = [];
    buildStructureLayers({ scene, models: new Map([['source', model]]), layers, build: buildRepresentations, style: 'original', defaultStyle: 'blob', look: styles && ((m) => lookFor(m, { styles })), onTarget: (t) => seen.push(t) });
    assert.ok(seen.every((t) => !t.exact), 'the residue targets stay one per residue');
    return [...layers.values()].flat().filter((l) => l.role === 'original-atoms').reduce((n, l) => n + l.positions.length / 3, 0);
  };
  assert.equal(count(), 16);
  assert.equal(count([{ expr: 'protein', style: 'hidden' }]), 1);
});

test('PDB files: SSBOND, LINK, REMARK 2, 465 and 470 say the same things', () => {
  const pdb = `${'EXPDTA    X-RAY DIFFRACTION'}
REMARK   2 RESOLUTION.    1.80 ANGSTROMS.
REMARK 465   M RES C SSSEQI
REMARK 465     GLY A    14
REMARK 470   M RES CSSEQI  ATOMS
REMARK 470     LYS A  23    CG   CD
SSBOND   1 CYS A   12    CYS A   15                          1555   1555  2.05
LINK         K     K A 301                 O   HOH A 401     1555   4555  2.70
ATOM      1  CA  CYS A  12       0.000   0.000   0.000  0.50 10.00           C
END
`;
  const { atoms, deposited } = parsePdb(pdb);
  assert.equal(atoms[0].occupancy, 0.5); assert.equal(deposited.resolution, 1.8); assert.deepEqual(deposited.methods, ['X-RAY DIFFRACTION']);
  assert.deepEqual(deposited.missingResidues.map((s) => s.authSeqId), ['14']); assert.deepEqual(deposited.missingAtoms.map((s) => s.atomName), ['CG', 'CD']);
  assert.deepEqual(deposited.connections.map((c) => [c.type, c.a.authSeqId, c.b.authSeqId, c.crossesSymmetry]), [['disulfide', '12', '15', false], ['metal', '301', '401', true]]);
  assert.match(describeAtom(atoms[0]), /占有率 0\.50 · B 因子 10\.0/);
});

test('the evidence says experiment only when the file names one', () => {
  assert.equal(depositedEvidence(parseMmcif(CIF)).type, 'experimental');
  assert.equal(depositedEvidence({ confidenceMetric: 'pLDDT', deposited: { methods: ['X-RAY DIFFRACTION'] } }).type, 'modelled');
  assert.equal(depositedEvidence({ deposited: { methods: [] } }), null);
});
