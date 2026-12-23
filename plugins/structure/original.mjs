/**
 * "原始结构": the coordinate file drawn as it was deposited. Every atom of the first model is one ball — hydrogens, waters, ions and every alternate position included — with the connections the file lists.
 * Nothing is simplified, smoothed or predicted. Two things are not in the file and are said to be so (describeOriginal): the sticks between neighbouring atoms (drawn from covalent distances, as every
 * molecular viewer does) and the grey dashes that only mark where residues are missing.
 * The size of the balls is a drawing size, not a measurement.
 */
import { bondsByDistance } from './chemical-component.mjs';
import { CONNECTION_TYPES } from './deposited.mjs';

const WATER = new Set(['HOH', 'WAT', 'DOD', 'H2O']), HYDROGEN = new Set(['H', 'D']);
const CARBON = '#8d99a6';
/** Usual element colours (CPK family). Carbon takes the colour of its chain or residue when the author gave one. */
export const ELEMENT_COLORS = Object.freeze({ H: '#e8ebef', D: '#e8ebef', N: '#4e79d6', O: '#e05a4a', S: '#e0b83a', P: '#e58a3a', SE: '#d9902f', K: '#8f5fd0', NA: '#7d6fe0', MG: '#4fae5a', CA: '#5aa85f',
  ZN: '#7c86b8', FE: '#c9682f', MN: '#a06cc4', CU: '#c07a45', CO: '#d77c9b', NI: '#5fae8c', CL: '#58b85c', BR: '#a5483c', I: '#8446a8', F: '#86c96a', BA: '#3f9f4a' });
const OTHER = '#d077b4';
const CONNECTION_COLORS = Object.freeze({ disulfide: '#c9a11f', metal: '#8f5fd0', covalent: '#5b6673', hydrogen: '#4e9bd6' });
/** Above FULL atoms the balls are coarser; above BALLS only the bonds are drawn (atoms without a bond keep their ball). No atom is ever left out. */
export const ORIGINAL_LIMITS = Object.freeze({ full: 12000, balls: 60000 });
/** Hydrogens are only visible in very sharp maps; at a coarser resolution than this their positions come from geometry. */
const HYDROGEN_RESOLUTION = 1.2;

const up = (value) => (value == null ? '' : String(value).trim().toUpperCase());
const trim = (value) => (value == null ? '' : String(value).trim());
export const isWaterAtom = (atom) => WATER.has(up(atom.residueName));
const chainOf = (atom) => [trim(atom.authChainId), trim(atom.labelChainId), atom.assemblyCopy ?? ''].join('\u0000');
const authChainOf = (atom) => `${trim(atom.authChainId) || trim(atom.labelChainId)}\u0000${atom.assemblyCopy ?? ''}`;
const siteKey = (s, copy) => [trim(s.labelChainId) || trim(s.authChainId), trim(s.authSeqId), trim(s.insertionCode), up(s.residueName), copy ?? ''].join('\u0001');
const finite = (atom) => Array.isArray(atom.position) && atom.position.length >= 3 && atom.position.every(Number.isFinite);
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const lighten = (color) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(color.slice(i, i + 2), 16) * 0.45 + 255 * 0.55).toString(16).padStart(2, '0')).join('');

const cache = new WeakMap();
/** The first model of the file by chain and residue, with the resolved connections and gaps. Kept per parsed model (switching styles asks again). */
function index(model) {
  if (cache.has(model)) return cache.get(model);
  const first = model.atoms[0]?.modelId, chains = new Map(), sites = new Map();
  let count = 0, waters = 0, hydrogens = 0, partial = 0;
  for (const atom of model.atoms) {
    if (atom.modelId !== first || !finite(atom)) continue;
    count++;
    if (isWaterAtom(atom)) waters++;
    if (HYDROGEN.has(up(atom.element))) hydrogens++;
    if (Number.isFinite(atom.occupancy) && atom.occupancy < 1) partial++;
    const chainKey = chainOf(atom), key = siteKey(atom, atom.assemblyCopy);
    if (!chains.has(chainKey)) chains.set(chainKey, { key: chainKey, atom, residues: new Map() });
    const { residues } = chains.get(chainKey);
    if (!residues.has(key)) { const residue = { key, atom, atoms: [], main: '' }; residues.set(key, residue); sites.set(key, residue); }
    residues.get(key).atoms.push(atom);
  }
  // of the alternate positions the one with the highest occupancy is drawn in full colour, the others lighter
  let alternates = 0;
  for (const residue of sites.values()) {
    const weight = new Map();
    for (const atom of residue.atoms) if (atom.altLoc) weight.set(atom.altLoc, Math.max(weight.get(atom.altLoc) ?? 0, atom.occupancy ?? 0));
    residue.main = [...weight].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0] ?? '';
    if (weight.size > 1) alternates++;
  }
  const deposited = model.deposited ?? { methods: [], resolution: null, missingResidues: [], missingAtoms: [], connections: [] };
  const copies = [...new Set([...chains.values()].map(({ atom }) => atom.assemblyCopy))];
  const find = (end, copy) => {
    const atoms = sites.get(siteKey(end, copy))?.atoms.filter((atom) => up(atom.name) === up(end.atomName) || up(atom.labelAtomId) === up(end.atomName));
    return atoms?.find((atom) => atom.altLoc === end.altLoc) ?? atoms?.[0];
  };
  const connections = [];
  let undrawn = 0;
  for (const link of deposited.connections) {
    let drawn = false;
    if (!link.crossesSymmetry) for (const copy of copies) {
      const a = find(link.a, copy), b = find(link.b, copy);
      if (a && b && a !== b) { connections.push({ type: link.type, a, b }); drawn = true; }
    }
    if (!drawn) undrawn++;
  }
  const result = { chains, count, waters, hydrogens, partial, alternates, deposited, connections, undrawn, gaps: gapsOf(chains, deposited.missingResidues) };
  cache.set(model, result);
  return result;
}

/** Pairs of observed residues with missing ones between them, for the dashes. Missing ends of a chain have only one neighbour and are listed in the text alone. */
function gapsOf(chains, missing) {
  const byChain = new Map(), gaps = [];
  for (const site of missing) {
    const n = Number.parseInt(site.labelSeqId, 10), chain = trim(site.labelChainId) || trim(site.authChainId);
    if (Number.isFinite(n)) (byChain.get(chain) ?? byChain.set(chain, new Set()).get(chain)).add(n);
  }
  if (!byChain.size) return gaps;
  for (const chain of chains.values()) {
    const absent = byChain.get(trim(chain.atom.labelChainId) || trim(chain.atom.authChainId));
    if (!absent) continue;
    const seen = [...chain.residues.values()].filter(({ atom }) => atom.labelSeqId && !isWaterAtom(atom)).map((residue) => ({ residue, n: Number.parseInt(residue.atom.labelSeqId, 10) }))
      .filter(({ n }) => Number.isFinite(n)).sort((a, b) => a.n - b.n);
    const pick = (residue, names) => names.map((name) => residue.atoms.find((atom) => atom.name === name)).find(Boolean) ?? residue.atoms[0];
    for (let i = 1; i < seen.length; i++) {
      const from = seen[i - 1], to = seen[i];
      let missingHere = 0;
      for (let n = from.n + 1; n < to.n; n++) if (absent.has(n)) missingHere++;
      if (missingHere) gaps.push({ a: pick(from.residue, ['C', "O3'"]), b: pick(to.residue, ['N', 'P', "O5'"]), residues: missingHere });
    }
  }
  return gaps;
}

/** Bonds of one residue: covalent distances, never between two different alternate positions. */
function residueBonds(atoms) {
  return bondsByDistance(atoms.map((atom) => ({ element: up(atom.element), position: atom.position })))
    .filter(([i, j]) => !atoms[i].altLoc || !atoms[j].altLoc || atoms[i].altLoc === atoms[j].altLoc)
    .filter(([i, j]) => !(HYDROGEN.has(up(atoms[i].element)) && HYDROGEN.has(up(atoms[j].element))));
}

function ballRadius(atom, bonded) {
  const element = up(atom.element);
  if (HYDROGEN.has(element)) return 0.22;
  if (isWaterAtom(atom)) return 0.28;
  return bonded ? 0.38 : 0.62;   // a lone ion is drawn a little larger so that it is not lost among the residues
}

/**
 * The layers of one chain. `wants(residueAtom)` says whether a residue is drawn this way (part of the structure may be shown simplified). `colorOf` gives carbon an author's colour.
 * Returns [{ layer, targets }]; `targets` names the atom of every ball ({ kind, atom, exact: true }) so that a click can report that very atom.
 */
export function originalLayers(model, chainKey, { point, scale, isPolymer, wants = () => true, colorOf }) {
  const all = index(model), chain = all.chains.get(chainKey);
  if (!chain) return [];
  const tier = all.count <= ORIGINAL_LIMITS.full ? 'full' : all.count <= ORIGINAL_LIMITS.balls ? 'low' : 'sticks';
  const balls = new Map(), sticks = new Map(), shown = new Set();
  const bucket = (map, key, make) => map.get(key) ?? map.set(key, make()).get(key);
  const colour = (atom, residue) => {
    const element = up(atom.element), given = element === 'C' ? colorOf?.(residue.atom) : undefined;
    const base = given ? (given.startsWith('#') ? given : `#${given}`) : element === 'C' ? '' : ELEMENT_COLORS[element] ?? OTHER;
    return atom.altLoc && atom.altLoc !== residue.main ? lighten(base || CARBON) : base;   // '' = plain carbon: the one colour the chain colouring may replace
  };
  const stick = (color, radius, a, b) => bucket(sticks, `${color}|${radius}`, () => ({ color, radius, positions: [] })).positions.push(...point(a), ...point(b));
  const bond = (a, ra, b, rb, radius) => {
    const ca = colour(a, ra), cb = colour(b, rb);
    if (ca === cb) return stick(ca, radius, a.position, b.position);
    const mid = a.position.map((v, k) => (v + b.position[k]) / 2);
    stick(ca, radius, a.position, mid); stick(cb, radius, mid, b.position);
  };
  const thin = tier === 'sticks' ? 0.2 : 0.12;
  let previous;
  for (const residue of chain.residues.values()) {
    if (!wants(residue.atom)) { previous = undefined; continue; }
    const bonds = residue.atoms.length > 1 ? residueBonds(residue.atoms) : [], bonded = new Set(bonds.flatMap(([i, j]) => [i, j]));
    for (const [i, j] of bonds) bond(residue.atoms[i], residue, residue.atoms[j], residue, thin);
    // the bond to the residue before it: peptide C-N or nucleotide O3'-P, only where the two atoms are really that close
    if (previous) for (const [x, y] of [['C', 'N'], ["O3'", 'P']]) {
      for (const a of previous.atoms) if (a.name === x) for (const b of residue.atoms) {
        if (b.name === y && (!a.altLoc || !b.altLoc || a.altLoc === b.altLoc) && distance(a.position, b.position) < 1.9) bond(a, previous, b, residue, thin);
      }
    }
    residue.atoms.forEach((atom, i) => {
      shown.add(atom);
      if (tier === 'sticks' && bonded.has(i)) return;
      const color = colour(atom, residue), entry = bucket(balls, color, () => ({ color, positions: [], radii: [], targets: [] }));
      entry.positions.push(...point(atom.position)); entry.radii.push(ballRadius(atom, bonded.has(i)) * scale);
      entry.targets.push({ kind: isWaterAtom(atom) ? 'water' : isPolymer(atom) ? 'residue' : 'ligand', atom, exact: true });
    });
    previous = residue;
  }
  const out = [];
  for (const { color, positions, radii, targets } of balls.values()) out.push({ targets, layer: { mode: 'spheres', positions, radii, radius: 0.38 * scale, color: color || CARBON, ...(color ? { pinned: true } : {}),
    role: 'original-atoms', detail: tier === 'full' ? 'fine' : 'low' } });
  for (const { color, radius, positions } of sticks.values()) out.push({ layer: { mode: 'cylinders', positions, radius: radius * scale, color: color || CARBON, ...(color ? { pinned: true } : {}), role: 'original-bonds' } });
  // connections and gaps belong to the chain of their first atom; one is drawn only when both ends are (the other end may be in another chain: then it is, unless that part is shown simplified)
  const special = new Map();
  const line = (key, color, radius, a, b, dash) => {
    const { positions } = bucket(special, key, () => ({ color, radius, positions: [] }));
    const length = distance(a, b), n = dash ? Math.max(2, Math.round(length / dash)) : 1;
    for (let i = 0; i < n; i++) { const at = (t) => a.map((v, k) => v + (b[k] - v) * t); positions.push(...point(at(i / n)), ...point(at((i + (dash ? 0.55 : 1)) / n))); }
  };
  const visible = (atom) => shown.has(atom) || (chainOf(atom) !== chainKey && wants(atom));
  for (const { type, a, b } of all.connections) if (chainOf(a) === chainKey && visible(a) && visible(b)) {
    const dashed = type === 'metal' || type === 'hydrogen';
    line(`connection-${type}`, CONNECTION_COLORS[type], dashed ? 0.07 : thin * 1.15, a.position, b.position, dashed ? 0.5 : 0);
  }
  for (const { a, b } of all.gaps) if (chainOf(a) === chainKey && visible(a) && visible(b)) line('gap', '#9aa3ad', 0.1, a.position, b.position, 1.2);
  for (const [role, { color, radius, positions }] of special) out.push({ layer: { mode: 'cylinders', positions, radius: radius * scale, color, pinned: true, role: `original-${role}` } });
  return out;
}

/** Chains that hold nothing but water: no other representation draws them, so the scene has no part of its own for them. [{ key, atom, hostKey }]; `hostKey` is a chain with the same author chain id. */
export function waterChains(model) {
  const { chains } = index(model), hosts = new Map(), out = [];
  const dry = [...chains.values()].filter((chain) => [...chain.residues.values()].some(({ atom }) => !isWaterAtom(atom)));
  for (const chain of dry) if (!hosts.has(authChainOf(chain.atom))) hosts.set(authChainOf(chain.atom), chain.key);
  for (const chain of chains.values()) if (!dry.includes(chain)) out.push({ key: chain.key, atom: chain.atom, hostKey: hosts.get(authChainOf(chain.atom)) ?? dry[0]?.key });
  return out;
}

const siteText = (s) => `${s.residueName} ${s.authChainId || s.labelChainId}:${s.authSeqId || s.labelSeqId}${s.insertionCode || ''}`;
/** Runs of missing residues as text: "C 1–21". */
function missingRuns(sites) {
  const runs = [];
  for (const s of sites) {
    const chain = s.authChainId || s.labelChainId, n = Number.parseInt(s.labelSeqId, 10), last = runs.at(-1);
    if (last && last.chain === chain && n === last.n + 1) { last.n = n; last.to = s.authSeqId || s.labelSeqId; } else runs.push({ chain, n, from: s.authSeqId || s.labelSeqId, to: s.authSeqId || s.labelSeqId });
  }
  return runs.map(({ chain, from, to }) => (from === to ? `${chain}:${from}` : `${chain}:${from}–${to}`));
}

/** What the original view shows of this file, as counts and as lines of text for the panel. */
export function describeOriginal(model) {
  const all = index(model), { deposited } = all, n = (value) => value.toLocaleString('en-US');
  const connections = Object.fromEntries(Object.keys(CONNECTION_TYPES).map((type) => [type, deposited.connections.filter((link) => link.type === type).length]));
  const facts = { atoms: all.count, waters: all.waters, hydrogens: all.hydrogens, alternates: all.alternates, partialOccupancy: all.partial, missingResidues: deposited.missingResidues.length,
    missingAtoms: deposited.missingAtoms.length, connections, connectionsNotDrawn: all.undrawn, methods: deposited.methods, resolution: deposited.resolution, atomsAs: all.count > ORIGINAL_LIMITS.balls ? 'sticks' : 'balls' };
  const lines = [`方法：${deposited.methods.join(' / ') || '文件未写明'}；分辨率：${deposited.resolution ? `${deposited.resolution} Å` : '文件未写明'}。`,
    `显示文件里的全部 ${n(all.count)} 个原子（含水 ${n(all.waters)} 个、氢 ${n(all.hydrogens)} 个）。`];
  if (facts.atomsAs === 'sticks') lines.push('原子很多，只画键，不画每个原子的球；没有成键的原子仍画成球。');
  const neutron = deposited.methods.some((method) => /neutron/i.test(method));
  if (all.hydrogens && !neutron && !(deposited.resolution && deposited.resolution <= HYDROGEN_RESOLUTION)) lines.push('注意：这个分辨率通常看不清氢原子，氢的位置多半是按几何规则加上的，不是直接观测到的。');
  if (deposited.resolution > 3.5) lines.push('注意：分辨率较低，侧链位置的可靠性有限。');
  if (all.alternates) lines.push(`${n(all.alternates)} 个残基有多个位置，全部画出；占有率最高的用正常颜色，其余用浅色。`);
  if (all.partial) lines.push(`${n(all.partial)} 个原子的占有率小于 1，点选可看数值。`);
  const listed = Object.entries(connections).filter(([, count]) => count).map(([type, count]) => `${CONNECTION_TYPES[type]} ${count}`);
  lines.push(listed.length ? `文件登记的连接：${listed.join('、')}。${all.undrawn ? `其中 ${all.undrawn} 条没有画出，因为另一端在晶体的相邻副本里，或不在当前坐标中；展开组装体后也没有逐一对应。` : ''}` : '文件没有登记二硫键、金属配位等连接。');
  if (facts.missingResidues) { const runs = missingRuns(deposited.missingResidues); lines.push(`没有测到的残基 ${n(facts.missingResidues)} 个：${runs.slice(0, 8).join('，')}${runs.length > 8 ? ' 等' : ''}。中间缺失处用灰色虚线标出，虚线不是真实走向。`); }
  if (facts.missingAtoms) { const names = [...new Set(deposited.missingAtoms.map(siteText))]; lines.push(`另有 ${n(names.length)} 个残基缺少部分原子（共 ${n(facts.missingAtoms)} 个）：${names.slice(0, 5).join('，')}${names.length > 5 ? ' 等' : ''}。`); }
  lines.push('原子之间的普通共价键按距离连线，文件没有逐条列出；球的大小只是画法。没有画推算的氢键、盐桥和疏水作用。');
  return { facts, lines };
}

/** The evidence entry for the deposited coordinates: experimental when the file names an experiment, modelled when it says it is a prediction or a theoretical model, null when it says nothing. */
export function depositedEvidence(model) {
  const { methods = [], resolution } = model.deposited ?? {}, method = methods.join(' / ');
  if (model.confidenceMetric || /theoretical|predict/i.test(method)) return { type: 'modelled', citation: '文件里的坐标是预测或理论模型，不是实验测定' };
  return method ? { type: 'experimental', citation: `沉积坐标：${method}${resolution ? `，${resolution} Å` : ''}（按实验数据搭建的原子模型）` } : null;
}

/** One picked atom in words: name, element, coordinates, occupancy, B factor. */
export function describeAtom(atom) {
  const value = (v, digits) => (Number.isFinite(v) ? v.toFixed(digits) : '未写明');
  return `原子 ${atom.name}（${atom.element || '元素未写明'}）${atom.altLoc ? ` · 位置 ${atom.altLoc}` : ''} · 坐标 ${atom.position.map((v) => v.toFixed(3)).join(', ')} Å · 占有率 ${value(atom.occupancy, 2)} · B 因子 ${value(atom.bFactor, 1)}`;
}
