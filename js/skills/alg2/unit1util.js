// Shared helpers for the Accelerated Algebra II Unit 1 skills.
import { F, pick, randInt, nonzero } from '../../math.js?v=3.6';
import { parseL, evalL, varsL, readIntervals, readValue, matches } from '../precalc/logexpr.js?v=3.6';

export const clean = s => String(s).replace(/[−–]/g, '-').trim();
export const d3 = v => (Math.round(v * 1000) / 1000).toFixed(3);
export const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));

// ---------- sets of real numbers: [{ lo, hi, lc, rc }] ----------
export const inSet = (I, x) => I.some(s => (x > s.lo || (s.lc && x === s.lo)) && (x < s.hi || (s.rc && x === s.hi)));
export function unionSets(list) {
  const S = list.filter(s => s.lo < s.hi || (s.lo === s.hi && s.lc && s.rc)).map(s => ({ ...s })).sort((a, b) => a.lo - b.lo || (b.lc - a.lc));
  const out = [];
  for (const s of S) {
    const t = out[out.length - 1];
    if (t && (s.lo < t.hi || (s.lo === t.hi && (t.rc || s.lc)))) {
      if (s.hi > t.hi) { t.hi = s.hi; t.rc = s.rc; } else if (s.hi === t.hi) t.rc = t.rc || s.rc;
      if (s.lo === t.lo) t.lc = t.lc || s.lc;
    } else out.push(s);
  }
  return out;
}
const numTex = v => { for (let d = 1; d <= 12; d++) if (Math.abs(v * d - Math.round(v * d)) < 1e-9) return F(Math.round(v * d), d).tex(); return String(+v.toFixed(3)); };
export function setTex(I, v = 'x') {
  if (!I.length) return '\\varnothing';
  if (I.length === 1 && I[0].lo === -Infinity && I[0].hi === Infinity) return '(-\\infty, \\infty)';
  return I.map(s => `${s.lc ? '[' : '('}${s.lo === -Infinity ? '-\\infty' : numTex(s.lo)}, ${s.hi === Infinity ? '\\infty' : numTex(s.hi)}${s.rc ? ']' : ')'}`).join(' \\cup ');
}
// the same set written as inequalities, when that reads well
export function ineqTex(I, v = 'x') {
  if (I.length === 1 && I[0].lo === -Infinity && I[0].hi === Infinity) return 'all real numbers';
  if (I.length === 2 && I[0].lo === -Infinity && I[1].hi === Infinity && I[0].hi === I[1].lo && !I[0].rc && !I[1].lc) return `${v} \\ne ${numTex(I[0].hi)}`;
  return I.map(s => s.lo === -Infinity ? `${v} ${s.rc ? '\\le' : '<'} ${numTex(s.hi)}` : s.hi === Infinity ? `${v} ${s.lc ? '\\ge' : '>'} ${numTex(s.lo)}` : s.lo === s.hi ? `${v} = ${numTex(s.lo)}` : `${numTex(s.lo)} ${s.lc ? '\\le' : '<'} ${v} ${s.rc ? '\\le' : '<'} ${numTex(s.hi)}`).join(' \\text{ or } ');
}
// read a set: interval notation, inequalities, "all real numbers", and exclusions like "x ≠ 3" or "x ≥ -2, x ≠ 5"
export function readSet(str, v = 'x') {
  let s = clean(str).toLowerCase().replace(/=\/=|!=|<>/g, '≠').replace(/all\s*real\s*numbers?\s*(except|but)\s*/, `${v}≠`);
  const parts = s.split(/,(?![^([]*[)\]])|\band\b|;/).map(t => t.trim()).filter(Boolean);
  const excl = [], rest = [];
  for (const p of parts) {
    const m = p.replace(/\s/g, '').match(new RegExp(`^${v}≠(.+)$`));
    if (m) { for (const q of m[1].split(/≠|,/)) { const r = readValue(q); if (r.error) return { error: 'Write an exclusion like x ≠ 3.' }; excl.push(r.value); } }
    else rest.push(p);
  }
  let base = [{ lo: -Infinity, hi: Infinity, lc: false, rc: false }], decimal = false;
  if (rest.length) {
    const r = readIntervals(rest.join(','), v);
    if (r.error) return r;
    base = r.intervals; decimal = r.decimal;
  }
  for (const e of excl) {
    base = base.flatMap(I => (inSet([I], e) ? [{ ...I, hi: e, rc: false }, { ...I, lo: e, lc: false }] : [I]));
  }
  return { set: unionSets(base), decimal };
}
// compare two sets by membership at every endpoint, just beside each endpoint, and far out
export function sameSet(A, B, tol = 0) {
  const pts = new Set([-1e7, 1e7, 0]);
  for (const s of [...A, ...B]) for (const e of [s.lo, s.hi]) if (isFinite(e)) for (const d of [0, 1e-4, -1e-4, 0.5, -0.5]) pts.add(e + d);
  const ends = S => S.flatMap(s => [s.lo, s.hi]).filter(isFinite).sort((a, b) => a - b);
  if (tol) { const a = ends(A), b = ends(B); if (a.length !== b.length || a.some((x, i) => Math.abs(x - b[i]) > tol)) return false; return [...pts].every(x => [...a, ...b].some(e => Math.abs(x - e) <= tol) || inSet(A, x) === inSet(B, x)); }
  return [...pts].every(x => inSet(A, x) === inSet(B, x));
}
export function setChecker(want, v = 'x') {
  return str => {
    const r = readSet(str, v);
    if (r.error) return { ok: false, msg: r.error, format: true };
    if (sameSet(r.set, want)) return { ok: true };
    if (r.decimal && sameSet(r.set, want, 0.001)) return { ok: true };
    const ends = S => S.flatMap(s => [s.lo, s.hi]).filter(isFinite).map(x => +x.toFixed(6)).sort((a, b) => a - b).join(',');
    if (ends(r.set) === ends(want)) return { ok: false, msg: 'The endpoints are right. Check which ends are included (≤, [ ]) or not (<, ( )), and which way the set goes.' };
    return { ok: false };
  };
}
export const SET_KEYS = ['≤', '≥', '≠', '∞', '∪', '(', ')', '[', ']'];
export const setPart = (label, I, v = 'x') => ({ type: 'custom', label, check: setChecker(I, v), keys: SET_KEYS, placeholder: v === 'x' ? 'e.g. x ≥ -3, or [-3, ∞)' : 'e.g. -6 ≤ y < 10', answerTex: `$${setTex(I, v)}$${ineqTex(I, v) !== setTex(I, v) ? `, or $${ineqTex(I, v)}$` : ''}`, help: `Use interval notation like (-9, 4] ∪ (5, ∞), or inequalities like ${v} ≥ -3. Type ∞ as inf and ≠ as !=.` });

// ---------- equations of lines (any form): y = 2/3x + 1, 2x - 3y = 6, x = 4 ----------
export function lineChecker(on, off) {           // on: points on the line; off: a point not on it
  return str => {
    const s = clean(str);
    if (!s.includes('=')) return { ok: false, msg: 'Write an equation, like y = 2x - 3 or x = 4.', format: true };
    const [L, R] = s.split('=');
    let a, b; try { a = parseL(L); b = parseL(R); } catch { return { ok: false, msg: 'Could not read that. Example: y = -2/3x + 1', format: true }; }
    for (const t of [a, b]) for (const w of varsL(t)) if (w !== 'x' && w !== 'y') return { ok: false, msg: 'Use x and y.', format: true };
    const G = (x, y) => evalL(a, { x, y }) - evalL(b, { x, y });
    try {
      if (!on.every(([x, y]) => Math.abs(G(x, y)) < 1e-9)) return { ok: false };
      return { ok: Math.abs(G(...off)) > 1e-9 };
    } catch { return { ok: false }; }
  };
}

// ---------- graph pieces ----------
// piece: { kind: 'line' | 'parab' | 'const', ..., x0, x1, end0, end1 } with ends 'closed' | 'open' | 'arrow'
export const pieceFn = P => (P.kind === 'line' ? x => P.y0 + P.m * (x - P.x0) : P.kind === 'parab' ? x => P.a * (x - P.h) * (x - P.h) + P.k : () => P.c);
export function pieceDomain(P) {
  return { lo: P.end0 === 'arrow' ? -Infinity : P.x0, hi: P.end1 === 'arrow' ? Infinity : P.x1, lc: P.end0 === 'closed', rc: P.end1 === 'closed' };
}
export function pieceRange(P) {
  const f = pieceFn(P);
  const ends = [{ x: P.x0, e: P.end0, dir: -1 }, { x: P.x1, e: P.end1, dir: 1 }];
  const vals = [];                                       // candidate extreme values with whether they are reached
  for (const t of ends) {
    if (t.e === 'arrow') {
      // value keeps going: which way, as x moves outward?
      const slopeOut = f(t.x + t.dir) - f(t.x);
      vals.push({ v: slopeOut > 0 ? Infinity : slopeOut < 0 ? -Infinity : f(t.x), inc: slopeOut === 0 });
    } else vals.push({ v: f(t.x), inc: t.e === 'closed' });
  }
  if (P.kind === 'parab' && P.h > P.x0 && P.h < P.x1) vals.push({ v: P.k, inc: true });
  let lo = Math.min(...vals.map(q => q.v)), hi = Math.max(...vals.map(q => q.v));
  const reached = v => vals.some(q => q.v === v && q.inc);
  return { lo, hi, lc: isFinite(lo) && reached(lo), rc: isFinite(hi) && reached(hi) };
}
export const pieceDraw = P => ({ fn: pieceFn(P), x0: P.x0, x1: P.x1, end0: P.end0, end1: P.end1 });
export function graphWindow(pieces, pad = 2) {
  const xs = [], ys = [];
  for (const P of pieces) { const f = pieceFn(P); for (let i = 0; i <= 40; i++) { const x = P.x0 + (i / 40) * (P.x1 - P.x0); xs.push(x); ys.push(f(x)); } }
  return { xmin: Math.min(-2, Math.floor(Math.min(...xs)) - pad), xmax: Math.max(2, Math.ceil(Math.max(...xs)) + pad), ymin: Math.min(-2, Math.floor(Math.min(...ys)) - pad), ymax: Math.max(2, Math.ceil(Math.max(...ys)) + pad) };
}
// a value-on-the-graph f(x), choosing the piece whose domain holds x
export function evalPieces(pieces, x) { for (const P of pieces) if (inSet([pieceDomain(P)], x)) return pieceFn(P)(x); return NaN; }

// a polyline through integer points with slopes ±1 (so integer inputs give integer outputs, and the reverse)
export function polyline(rng, x0, x1, y0, { slopes = [1, -1], minLen = 1, maxLen = 4 } = {}) {
  const pts = [[x0, y0]];
  let x = x0, y = y0, last = 0;
  while (x < x1) {
    const len = Math.min(randInt(rng, minLen, maxLen), x1 - x);
    let m = pick(rng, slopes); if (m === last && rng() < 0.6) m = -m;
    x += len; y += m * len; pts.push([x, y]); last = m;
  }
  return pts;
}
export const polyFn = pts => x => {
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1]; if (x >= a - 1e-12 && x <= c + 1e-12) return b + (d - b) * (x - a) / (c - a); }
  return NaN;
};
export const tableHtml = (rows) => `<table class="seq-table">${rows.map((r, i) => `<tr>${r.map((c, j) => (j === 0 ? `<th>${c}</th>` : i === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</table>`;
export { F, matches, readValue, parseL, evalL, varsL };
void nonzero;
