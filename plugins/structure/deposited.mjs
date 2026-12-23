/**
 * What a coordinate file records besides the atom positions, read as it was deposited and never completed or computed here: the residues and atoms the experiment did not show, the
 * connections the depositors listed (disulfides, metal coordination, covalent links, base-pair hydrogen bonds), the experimental method and the resolution.
 * `depositedFromCif` takes the loops of parser.mjs, `depositedFromPdb` the lines of a PDB file. Both return
 *   { methods: [text], resolution: Å | null, missingResidues: [site], missingAtoms: [{ ...site, atomName }], connections: [{ type, distance, a, b, crossesSymmetry }] }
 * with site = { labelChainId, authChainId, residueName, labelSeqId, authSeqId, insertionCode } and a, b = { ...site, atomName, altLoc }.
 * `crossesSymmetry` marks a connection to an atom of a neighbouring copy in the crystal: that atom is not in the coordinate list, so the connection cannot be drawn.
 */
export const CONNECTION_TYPES = Object.freeze({ disulfide: '二硫键', metal: '金属配位', covalent: '共价连接', hydrogen: '氢键' });
/** The mmCIF categories this module needs; a category with one row is written without `loop_`, so the parser collects those too. */
export const DEPOSITED_CATEGORIES = Object.freeze(['_struct_conn', '_pdbx_unobs_or_zero_occ_residues', '_pdbx_unobs_or_zero_occ_atoms', '_exptl', '_refine', '_em_3d_reconstruction']);

const present = (value) => { const text = value == null ? '' : String(value).trim(); return text === '.' || text === '?' ? '' : text; };
const number = (value) => { const n = Number.parseFloat(present(value)); return Number.isFinite(n) ? n : null; };
const empty = () => ({ methods: [], resolution: null, missingResidues: [], missingAtoms: [], connections: [] });

function connectionType(id) {
  const text = id.toLowerCase();
  if (text === 'disulf') return 'disulfide';
  if (text === 'metalc') return 'metal';
  if (text === 'hydrog') return 'hydrogen';
  return text.startsWith('covale') ? 'covalent' : null;   // salt bridges and mismatched pairs are not drawn as bonds
}

export function depositedFromCif(loops) {
  const out = empty();
  const rowsOf = (category) => loops.filter(({ headers }) => headers[0]?.split('.')[0] === category).flatMap(({ headers, rows }) => {
    const index = new Map(headers.map((header, i) => [header.slice(category.length + 1), i]));
    return rows.map((row) => (...names) => { for (const name of names) { const value = index.has(name) ? present(row[index.get(name)]) : ''; if (value) return value; } return ''; });
  });
  const site = (get) => ({ labelChainId: get('label_asym_id'), authChainId: get('auth_asym_id'), residueName: get('auth_comp_id', 'label_comp_id'),
    labelSeqId: get('label_seq_id'), authSeqId: get('auth_seq_id'), insertionCode: get('pdb_ins_code') });
  // occupancy_flag 1 = not observed at all; 0 = present in the coordinate list with zero occupancy (those atoms are drawn, and say so when picked)
  const missing = (category) => { const rows = rowsOf(category), first = rows[0]?.('pdb_model_num'); return rows.filter((get) => get('occupancy_flag') !== '0' && get('pdb_model_num') === first); };
  out.missingResidues = missing('_pdbx_unobs_or_zero_occ_residues').map(site);
  out.missingAtoms = missing('_pdbx_unobs_or_zero_occ_atoms').map((get) => ({ ...site(get), atomName: get('auth_atom_id', 'label_atom_id') }));
  for (const get of rowsOf('_struct_conn')) {
    const type = connectionType(get('conn_type_id'));
    if (!type) continue;
    const end = (n) => ({ labelChainId: get(`ptnr${n}_label_asym_id`), authChainId: get(`ptnr${n}_auth_asym_id`), residueName: get(`ptnr${n}_auth_comp_id`, `ptnr${n}_label_comp_id`),
      labelSeqId: get(`ptnr${n}_label_seq_id`), authSeqId: get(`ptnr${n}_auth_seq_id`), insertionCode: get(`pdbx_ptnr${n}_pdb_ins_code`), atomName: get(`ptnr${n}_label_atom_id`), altLoc: get(`pdbx_ptnr${n}_label_alt_id`) });
    out.connections.push({ type, distance: number(get('pdbx_dist_value')), a: end(1), b: end(2), crossesSymmetry: (get('ptnr1_symmetry') || '1_555') !== (get('ptnr2_symmetry') || '1_555') });
  }
  out.methods = [...new Set(rowsOf('_exptl').map((get) => get('method')).filter(Boolean))];
  for (const [category, field] of [['_refine', 'ls_d_res_high'], ['_em_3d_reconstruction', 'resolution']]) for (const get of rowsOf(category)) out.resolution ??= number(get(field));
  return out;
}

const METALS = new Set(['LI', 'NA', 'K', 'RB', 'CS', 'MG', 'CA', 'SR', 'BA', 'MN', 'FE', 'CO', 'NI', 'CU', 'ZN', 'CD', 'HG', 'MO', 'W', 'V', 'PT', 'AU', 'AG', 'PB', 'TL', 'SM', 'GD', 'YB']);

export function depositedFromPdb(lines) {
  const out = empty();
  const site = (chain, residueName, seq, insertionCode = '') => ({ labelChainId: chain, authChainId: chain, residueName, labelSeqId: seq, authSeqId: seq, insertionCode });
  const cut = (line, from, to) => line.slice(from, to).trim();
  const link = (type, line, a, b) => out.connections.push({ type, distance: number(line.slice(73, 78)), a, b, crossesSymmetry: (cut(line, 59, 65) || '1555') !== (cut(line, 66, 72) || '1555') });
  for (const line of lines) {
    const record = cut(line, 0, 6);
    if (record === 'EXPDTA') out.methods.push(...line.slice(10).split(';').map((text) => text.trim()).filter(Boolean));
    else if (record === 'SSBOND') {
      link('disulfide', line, { ...site(cut(line, 15, 16), cut(line, 11, 14), cut(line, 17, 21), cut(line, 21, 22)), atomName: 'SG', altLoc: '' },
        { ...site(cut(line, 29, 30), cut(line, 25, 28), cut(line, 31, 35), cut(line, 35, 36)), atomName: 'SG', altLoc: '' });
    } else if (record === 'LINK') {
      const end = (at) => ({ ...site(cut(line, at + 9, at + 10), cut(line, at + 5, at + 8), cut(line, at + 10, at + 14), cut(line, at + 14, at + 15)), atomName: cut(line, at, at + 4), altLoc: cut(line, at + 4, at + 5) });
      const a = end(12), b = end(42);
      // the element sits right-aligned in the first two columns of the atom name: 'CA  ' is calcium, ' CA ' a carbon
      const metal = [12, 42].some((at) => METALS.has(cut(line, at, at + 2)) && !(line[at] === ' ' && cut(line, at, at + 2).length === 1 && !['K', 'V', 'W'].includes(cut(line, at, at + 2))));
      link(metal ? 'metal' : 'covalent', line, a, b);
    } else if (record === 'REMARK') {
      const kind = cut(line, 7, 10), text = line.slice(10);
      if (kind === '2') { const m = /RESOLUTION\.\s+([\d.]+)\s+ANGSTROM/i.exec(text); if (m) out.resolution ??= number(m[1]); }
      const m = kind === '465' || kind === '470' ? /^\s+(?:(\d+)\s+)?([A-Z0-9]{1,3})\s+([A-Za-z0-9])\s*(-?\d+)([A-Z]?)(?:\s+(.*))?$/.exec(text) : null;
      if (!m || (m[1] && m[1] !== '1')) continue;
      const where = site(m[3], m[2], m[4], m[5]);
      if (kind === '465' && !m[6]?.trim()) out.missingResidues.push(where);
      else if (kind === '470' && m[6]) for (const atomName of m[6].trim().split(/\s+/)) out.missingAtoms.push({ ...where, atomName });
    }
  }
  return out;
}
