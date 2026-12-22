/**
 * Which part of its residue an atom belongs to, for atom-level colouring (the space-filling representation):
 *   'backbone'   nucleotides: the sugar-phosphate backbone (P, OP1/OP2/OP3, every primed sugar atom); amino acids: N, CA, C, O, OXT
 *   'base'       the base of a nucleotide (every other heavy atom of it)
 *   'sidechain'  the side chain of an amino acid (every other heavy atom of it)
 * Decided by atom names alone (PDB / mmCIF conventions), so it works for modified residues that keep the standard names. Hydrogens are not asked about (they are not drawn).
 */
export const ATOM_PARTS = Object.freeze(['backbone', 'base', 'sidechain']);
export const ATOM_PART_LABELS = Object.freeze({ backbone: '主链（核酸为磷酸＋糖）', base: '碱基', sidechain: '侧链' });
const NUCLEIC_BACKBONE = new Set(['P', 'OP1', 'OP2', 'OP3', 'O1P', 'O2P', 'O3P']);
const PROTEIN_BACKBONE = new Set(['N', 'CA', 'C', 'O', 'OXT']);

/** `nucleotide`: whether the residue is a nucleotide (it has a C1' or a P atom); see `isNucleotideResidue`. */
export function atomPart(name, nucleotide) {
  const n = String(name ?? '').trim().toUpperCase();
  if (nucleotide) return NUCLEIC_BACKBONE.has(n) || n.includes("'") || n.includes('*') ? 'backbone' : 'base';
  return PROTEIN_BACKBONE.has(n) ? 'backbone' : 'sidechain';
}

/** A residue is a nucleotide when one of its atoms is the sugar's C1' (or the old C1*). `names`: the atom names of the residue. */
export const isNucleotideResidue = (names) => names.some((name) => { const n = String(name).trim().toUpperCase(); return n === "C1'" || n === 'C1*'; });
