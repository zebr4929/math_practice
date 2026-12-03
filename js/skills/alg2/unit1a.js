// Accelerated Algebra II, Unit 1 - Functions (lessons 1.1 to 1.5).
import { F, randInt, pick, nonzero, shuffle, parse, evaluate, variables, toTex } from '../../math.js?v=3.6';
import { previewL, valueChecker, listChecker } from '../precalc/logexpr.js?v=3.6';
import {
  clean, d3, near, inSet, unionSets, setTex, setPart, pieceFn, pieceDomain, pieceRange, pieceDraw, graphWindow,
  polyline, polyFn, tableHtml, parseL, evalL, varsL,
} from './unit1util.js?v=3.6';

const COURSE = ['accel'];
const G = 'Unit 1 - Functions';
const sgnTerm = (c, body) => (c === 0 ? '' : ` ${c < 0 ? '-' : '+'} ${Math.abs(c) === 1 && body ? '' : Math.abs(c)}${body}`);
const lin = (m, b, v = 'x') => `${m === 1 ? '' : m === -1 ? '-' : m}${v}${sgnTerm(b, '')}`;
const quadTex = (a, b, c, v = 'x') => `${a === 1 ? '' : a === -1 ? '-' : a}${v}^2${sgnTerm(b, v)}${sgnTerm(c, '')}`;
const ptsDots = pts => pts.map(([x, y]) => ({ x, y }));

// =====================================================================
// 1. Evaluating Functions (1.1)
// =====================================================================
export const evalFunctions = {
  id: 'eval-functions', course: COURSE, group: G, lesson: '1.1',
  title: 'Evaluating Functions',
  blurb: 'Evaluate a function from its equation or graph, and work backward: for which x is g(x) = 4?',
  levels: {
    1: { name: 'Easy', desc: 'From an equation, like p(−2) for p(a) = 2a² + 5a − 10, or r(−4) for r(s) = 3(2)ˢ − 2' },
    2: { name: 'Medium', desc: 'From a graph: find g(4), and find every x with g(x) = 4' },
    3: { name: 'Challenging', desc: 'Graphs with several (or no) solutions, and g(g(a))' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildEval(level, rng); if (p) return p; }
    throw new Error('eval-functions: could not build');
  },
};
function buildEval(level, rng) {
  if (level === 1) {
    const [fn, v] = pick(rng, [['p', 'a'], ['f', 'x'], ['w', 't'], ['r', 's'], ['h', 'n']]);
    const type = pick(rng, ['quad', 'quad', 'exp', 'rational']);
    let tex, val, why;
    if (type === 'quad') { const A = nonzero(rng, -4, 4), B = randInt(rng, -7, 7), C = randInt(rng, -12, 12); tex = quadTex(A, B, C, v); val = x => F(A * x * x + B * x + C); why = (x) => `$${fn}(${x}) = ${A}(${x})^2 ${B < 0 ? '-' : '+'} ${Math.abs(B)}(${x}) ${C < 0 ? '-' : '+'} ${Math.abs(C)} = ${val(x).tex()}$`; }
    else if (type === 'exp') { const c = pick(rng, [1, 2, 3, 5, -2]), b = pick(rng, [2, 3, 4]), d = randInt(rng, -6, 6); tex = `${c === 1 ? '' : c === -1 ? '-' : c}${c === 1 ? b : `(${b})`}^{${v}}${sgnTerm(d, '')}`; val = x => F(c).mul(F(b).pow(x)).add(d); why = x => `$${fn}(${x}) = ${c === 1 ? '' : `${c}\\cdot `}${b}^{${x}}${sgnTerm(d, '')} = ${val(x).tex()}$${x < 0 ? ` (a negative exponent means a reciprocal: $${b}^{${x}} = \\tfrac{1}{${Math.pow(b, -x)}}$)` : ''}`; }
    else { const k = pick(rng, [6, 8, 12, 10, -6]), a = nonzero(rng, -5, 5); tex = `\\dfrac{${k}}{${lin(1, a, v)}}`; val = x => (x + a === 0 ? null : F(k, x + a)); why = x => `$${fn}(${x}) = \\dfrac{${k}}{${x} ${a < 0 ? '-' : '+'} ${Math.abs(a)}} = ${val(x).tex()}$`; }
    const xs = shuffle(rng, type === 'exp' ? [-4, -3, -2, -1, 2, 3] : [-5, -3, -2, -1, 2, 3, 4]).slice(0, 2);
    if (xs.some(x => val(x) === null || Math.abs(val(x).value()) > 500)) return null;
    return {
      tag: type, prompt: `Given $${fn}(${v}) = ${tex}$, evaluate each.`,
      parts: xs.map(x => ({ type: 'number', label: `$${fn}(${x}) =$`, answer: val(x) })),
      solution: xs.map(why).join('<br>'), _check: { xs, vals: xs.map(x => val(x).value()), tex, v },
    };
  }
  // graph of g: a polyline with slopes ±1 (or a parabola at Medium)
  const name = pick(rng, ['g', 'f', 'h']);
  let fn, draw, solsFor, window, xL, xR;
  if (level === 2 && rng() < 0.4) {
    const a = pick(rng, [1, -1]), h = randInt(rng, -3, 3), k = randInt(rng, -5, 5) * 1;
    fn = x => a * (x - h) * (x - h) + k; xL = h - 4; xR = h + 4;
    draw = { pieces: [{ fn, x0: xL, x1: xR, end0: 'arrow', end1: 'arrow' }] };
    solsFor = y => { const d = (y - k) / a; if (d < 0) return []; const r = Math.sqrt(d); return r === 0 ? [h] : [h - r, h + r]; };
  } else {
    xL = randInt(rng, -7, -4); xR = randInt(rng, 4, 7);
    const pts = polyline(rng, xL, xR, randInt(rng, -4, 4), { minLen: level === 3 ? 1 : 2, maxLen: level === 3 ? 3 : 5 });
    if (pts.length < 3 || pts.some(([, y]) => Math.abs(y) > 8)) return null;
    fn = polyFn(pts);
    draw = { pieces: [{ fn, x0: xL, x1: xR, end0: 'closed', end1: 'closed' }] };
    solsFor = y => { const out = new Set(); for (let x = xL; x <= xR; x++) if (Math.abs(fn(x) - y) < 1e-9) out.add(x); return [...out]; };
  }
  const xs = []; for (let x = xL; x <= xR; x++) xs.push(x);
  const a = pick(rng, xs.filter(x => Math.abs(x) <= 6));
  const ga = fn(a);
  // targets with a good number of solutions
  const cands = [];
  for (let y = -8; y <= 8; y++) { const S = solsFor(y); if (S.every(Number.isInteger) && S.every(x => x >= xL && x <= xR)) cands.push({ y, S }); }
  const many = cands.filter(c => c.S.length >= 2), none = cands.filter(c => c.S.length === 0 && c.y > -8 && c.y < 8);
  const want = level === 2 ? cands.filter(c => c.S.length >= 1 && c.S.length <= 2) : (rng() < 0.2 && none.length ? none : many);
  if (!want.length) return null;
  const T = pick(rng, want);
  const parts = [{ type: 'number', label: `$${name}(${a}) =$`, answer: F(ga) }, { type: 'custom', label: `Every $x$ with $${name}(x) = ${T.y}$:`, check: listChecker(T.S), keys: [',', '-'], placeholder: 'e.g. -3, 1  (or none)', answerTex: T.S.length ? `$x = ${T.S.join(',\\ ')}$` : 'none', help: 'Separate several answers with commas. Type none if there are none.' }];
  const steps = [`$${name}(${a})$: go to $x = ${a}$ and read the height of the graph: $${ga}$.`, `$${name}(x) = ${T.y}$: draw the horizontal line $y = ${T.y}$. ${T.S.length ? `It meets the graph at $x = ${T.S.join(',\\ ')}$.` : 'It never meets the graph, so there are no solutions.'}`];
  let tag = level === 2 ? 'read and solve' : `${T.S.length} solutions`;
  if (level === 3 && rng() < 0.5 && Number.isInteger(ga) && ga >= xL && ga <= xR) {
    parts.push({ type: 'number', label: `$${name}(${name}(${a})) =$`, answer: F(fn(ga)) });
    steps.push(`$${name}(${name}(${a})) = ${name}(${ga}) = ${fn(ga)}$: use the first answer as the new input.`);
    tag += ', g(g(a))';
  }
  window = graphWindow([{ kind: 'line', m: 0, x0: xL, x1: xR, y0: 0 }], 1);
  const ys = xs.map(fn); window.ymin = Math.min(-2, Math.floor(Math.min(...ys)) - 2); window.ymax = Math.max(2, Math.ceil(Math.max(...ys)) + 2);
  return { tag, prompt: `The graph of $${name}$ is shown. Use it to answer each question.`, displayGraph: { window, ...draw }, parts, solution: steps.join('<br>'), _check: { fn, a, T, xL, xR } };
}

// =====================================================================
// 2. Domain from an Equation (1.1)
// =====================================================================
export const domainEquation = {
  id: 'domain-equation', course: COURSE, group: G, lesson: '1.1',
  title: 'Domain from an Equation',
  blurb: 'Square roots need a nonnegative inside, and denominators cannot be 0.',
  levels: {
    1: { name: 'Easy', desc: 'Like √(x + 12) or 5/(t + 4)' },
    2: { name: 'Medium', desc: 'A coefficient on x, like √(3x − 6) or 8/(3x + 9)' },
    3: { name: 'Challenging', desc: 'Like 2/(x/2 − 4), √(8 − 2x), and roots and fractions together' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildDomainEq(level, rng); if (p) return p; }
    throw new Error('domain-equation: could not build');
  },
};
const fr = f => (f.isInt() ? `${f.n}` : f.tex());
function buildDomainEq(level, rng) {
  const [name, v] = pick(rng, [['f', 'x'], ['g', 'x'], ['h', 't'], ['p', 'x'], ['m', 'x']]);
  const ALL = { lo: -Infinity, hi: Infinity, lc: false, rc: false };
  const excl = e => [{ ...ALL, hi: e, rc: false }, { ...ALL, lo: e, lc: false }];
  // inside = a·v + b (a may be a fraction like 1/2)
  let a, b, kind;
  if (level === 1) { a = F(1); b = F(nonzero(rng, -12, 12)); kind = pick(rng, ['root', 'frac']); }
  else if (level === 2) { a = F(pick(rng, [2, 3, 4, 5, -2, -3])); b = F(nonzero(rng, -12, 12)); kind = pick(rng, ['root', 'frac']); }
  else { kind = pick(rng, ['root', 'frac', 'root-over', 'root-den', 'neg-root']); a = pick(rng, [F(1, 2), F(1, 3), F(-2), F(-3), F(1, 2), F(2)]); b = F(nonzero(rng, -9, 9)); if (kind === 'neg-root') { a = F(pick(rng, [-1, -2, -3])); b = F(randInt(rng, 2, 12)); } }
  const zero = b.neg().div(a);                   // where the inside is 0
  if (!zero.isInt() && zero.d > 4) return null;
  const inTex = a.isInt() ? lin(a.n, b.n, v) : `\\frac{${a.n === 1 ? '' : a.n === -1 ? '-' : a.n}${v}}{${a.d}}${sgnTerm(b.n, '')}`;
  const k = pick(rng, [2, 3, 5, 8, 7]);
  const right = a.sign() > 0;                    // inside ≥ 0 when v ≥ zero
  const half = (incl) => (right ? [{ lo: zero.value(), hi: Infinity, lc: incl, rc: false }] : [{ lo: -Infinity, hi: zero.value(), lc: false, rc: incl }]);
  let tex, I, steps;
  if (kind === 'root' || kind === 'neg-root') {
    tex = `\\sqrt{${inTex}}`; I = half(true);
    steps = [`The inside of a square root cannot be negative: $${inTex} \\ge 0$.`, `Solve: $${v} ${right ? '\\ge' : '\\le'} ${fr(zero)}$${right ? '' : ` (dividing by $${a.tex()}$, a negative number, flips the inequality)`}.`];
  } else if (kind === 'frac') {
    tex = `\\dfrac{${k}}{${inTex}}`; I = excl(zero.value());
    steps = [`The denominator cannot be 0: $${inTex} \\ne 0$.`, `Solve: $${v} \\ne ${fr(zero)}$. Every other number works.`];
  } else if (kind === 'root-den') {
    tex = `\\dfrac{${k}}{\\sqrt{${inTex}}}`; I = half(false);
    steps = [`The inside of the root cannot be negative, and it cannot be 0 either, because the root is in the denominator: $${inTex} > 0$.`, `Solve: $${v} ${right ? '>' : '<'} ${fr(zero)}$.`];
  } else {
    // √(v + c) / (v − d): v ≥ −c and v ≠ d
    const c = nonzero(rng, -6, 6), d = randInt(rng, -c + 1, -c + 8);
    tex = `\\dfrac{\\sqrt{${lin(1, c, v)}}}{${lin(1, -d, v)}}`;
    I = unionSets([{ lo: -c, hi: d, lc: true, rc: false }, { lo: d, hi: Infinity, lc: false, rc: false }]);
    steps = [`The square root needs $${lin(1, c, v)} \\ge 0$, so $${v} \\ge ${-c}$.`, `The denominator needs $${lin(1, -d, v)} \\ne 0$, so $${v} \\ne ${d}$.`, `Both together: $[${-c}, ${d}) \\cup (${d}, \\infty)$.`];
  }
  return {
    tag: kind, prompt: `Find the domain of $${name}(${v}) = ${tex}$.`,
    parts: [setPart('Domain:', I, v)], solution: steps.join('<br>'),
    _check: { tex, v, I },
  };
}

// =====================================================================
// 3. Domain and Range from a Graph (1.1)
// =====================================================================
export const domainRangeGraph = {
  id: 'domain-range-graph', course: COURSE, group: G, lesson: '1.1',
  title: 'Domain and Range from a Graph',
  blurb: 'Read the domain left to right and the range bottom to top. Open dots are left out; arrows keep going.',
  levels: {
    1: { name: 'Easy', desc: 'One piece with closed endpoints, or a graph with arrows' },
    2: { name: 'Medium', desc: 'Open and closed endpoints' },
    3: { name: 'Challenging', desc: 'Two pieces, with gaps, like the quiz graph' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildDRG(level, rng); if (p) return p; }
    throw new Error('domain-range-graph: could not build');
  },
};
function randPiece(rng, x0, x1, ends) {
  if (rng() < 0.55) { const m = pick(rng, [1, -1, 2, -2, 1, 0.5, -0.5]); const y0 = randInt(rng, -6, 6); if (!Number.isInteger(m * (x1 - x0))) return null; return { kind: 'line', m, x0, x1, y0, ...ends }; }
  const a = pick(rng, [1, -1, 0.5, -0.5]), h = randInt(rng, x0 + 1, Math.max(x0 + 1, x1 - 1)), k = randInt(rng, -5, 5);
  if (h >= x1) return null;
  return { kind: 'parab', a, h, k, x0, x1, ...ends };
}
function buildDRG(level, rng) {
  let pieces;
  if (level === 1) {
    if (rng() < 0.35) { const a = pick(rng, [1, -1]), h = randInt(rng, -3, 3), k = randInt(rng, -4, 4); pieces = [{ kind: 'parab', a, h, k, x0: h - 3, x1: h + 3, end0: 'arrow', end1: 'arrow' }]; }
    else { const x0 = randInt(rng, -8, -1), x1 = randInt(rng, x0 + 3, 8); const P = randPiece(rng, x0, x1, { end0: 'closed', end1: 'closed' }); if (!P) return null; pieces = [P]; }
  } else if (level === 2) {
    const x0 = randInt(rng, -8, -1), x1 = randInt(rng, x0 + 3, 8);
    const ends = pick(rng, [{ end0: 'open', end1: 'closed' }, { end0: 'closed', end1: 'open' }, { end0: 'open', end1: 'open' }, { end0: 'closed', end1: 'arrow' }, { end0: 'arrow', end1: 'open' }]);
    const P = randPiece(rng, x0, x1, ends); if (!P) return null;
    if (P.kind === 'parab' && (ends.end0 === 'arrow' || ends.end1 === 'arrow')) return null;
    pieces = [P];
  } else {
    const xa = randInt(rng, -9, -6), xb = randInt(rng, -3, 0), xc = xb + pick(rng, [0, 0, 1, 2]), xd = randInt(rng, 3, 6);
    const E = () => pick(rng, ['open', 'closed']);
    let e1 = E(), e2 = E(), e3 = E(), e4 = E();
    if (xb === xc && e2 === 'closed' && e3 === 'closed') e3 = 'open';
    const P1 = randPiece(rng, xa, xb, { end0: e1, end1: e2 }), P2 = randPiece(rng, xc, xd, { end0: e3, end1: e4 });
    if (!P1 || !P2) return null;
    pieces = [P1, P2];
  }
  const ys = pieces.flatMap(P => { const f = pieceFn(P); return [P.x0, P.x1, (P.x0 + P.x1) / 2].map(f); });
  if (ys.some(y => !Number.isInteger(y) || Math.abs(y) > 9)) return null;
  if (pieces.some(P => P.kind === 'parab' && !Number.isInteger(pieceFn(P)(P.x0)))) return null;
  const D = unionSets(pieces.map(pieceDomain)), R = unionSets(pieces.map(pieceRange));
  if (R.some(s => s.lo === s.hi)) return null;
  const window = graphWindow(pieces.map(P => ({ ...P, x0: P.end0 === 'arrow' ? P.x0 - 1 : P.x0, x1: P.end1 === 'arrow' ? P.x1 + 1 : P.x1 })), 1);
  window.xmin = Math.max(window.xmin, -11); window.xmax = Math.min(window.xmax, 11); window.ymin = Math.max(window.ymin, -11); window.ymax = Math.min(window.ymax, 11);
  const draw = pieces.map(pieceDraw);
  const steps = [
    `Domain: read the x-values from left to right. ${pieces.some(P => P.end0 === 'arrow' || P.end1 === 'arrow') ? 'An arrow means the graph keeps going in that direction. ' : ''}Open dots are not included; closed dots are. Domain: $${setTex(D)}$.`,
    `Range: read the y-values from the lowest point to the highest.${pieces.some(P => P.kind === 'parab' && P.h > P.x0 && P.h < P.x1) ? ' The vertex of a curved piece is a highest or lowest point, and it is included.' : ''} Range: $${setTex(R, 'y')}$.`,
  ];
  return {
    tag: level === 3 ? 'two pieces' : pieces[0].kind === 'parab' ? 'curve' : 'segment',
    prompt: 'Find the domain and range of the function shown. Use interval notation or inequalities.',
    displayGraph: { window, pieces: draw },
    parts: [setPart('Domain:', D, 'x'), setPart('Range:', R, 'y')],
    solution: steps.join('<br>'), _check: { pieces, D, R },
  };
}

// =====================================================================
// 4. Average Rate of Change (1.2)
// =====================================================================
export const avgRate = {
  id: 'avg-rate', course: COURSE, group: G, lesson: '1.2',
  title: 'Average Rate of Change',
  blurb: 'Average rate of change = change in output ÷ change in input. Use it to predict, assuming the rate continues.',
  levels: {
    1: { name: 'Easy', desc: 'From a table of values' },
    2: { name: 'Medium', desc: 'Between two points on a graph' },
    3: { name: 'Challenging', desc: 'Word problems: find the rate, then predict a later value' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildRate(level, rng); if (p) return p; }
    throw new Error('avg-rate: could not build');
  },
};
const ratePart = (label, val, tex) => ({ type: 'custom', label, check: valueChecker(val), preview: previewL, keys: ['/', '-'], placeholder: 'e.g. 5.4 or 27/5', answerTex: `$${tex}$`, help: 'Exact fractions, or decimals rounded to 3 places, both count.' });
function buildRate(level, rng) {
  if (level === 1) {
    const name = pick(rng, ['f', 'g', 'h']), step = pick(rng, [1, 2, 5]), x0 = randInt(rng, -4, 3) * step;
    const xs = [0, 1, 2, 3, 4].map(i => x0 + i * step);
    const ys = xs.map(() => randInt(rng, -20, 40));
    const [i, j] = shuffle(rng, [0, 1, 2, 3, 4]).slice(0, 2).sort((p, q) => p - q);
    const r = F(ys[j] - ys[i], xs[j] - xs[i]);
    return {
      tag: 'table', prompt: `Use the table to find the average rate of change of $${name}$ from $x = ${xs[i]}$ to $x = ${xs[j]}$.`,
      visual: tableHtml([['$x$', ...xs], [`$${name}(x)$`, ...ys]]),
      parts: [ratePart('Average rate of change:', r.value(), r.tex())],
      solution: `$\\dfrac{${name}(${xs[j]}) - ${name}(${xs[i]})}{${xs[j]} - (${xs[i]})} = \\dfrac{${ys[j]} - (${ys[i]})}{${xs[j] - xs[i]}} = ${r.tex()}$.`,
      _check: { xs, ys, i, j, r: r.value() },
    };
  }
  if (level === 2) {
    const a = pick(rng, [1, -1, 0.5, -0.5]), h = randInt(rng, -3, 3), k = randInt(rng, -4, 4);
    const f = x => a * (x - h) * (x - h) + k;
    const x1 = randInt(rng, h - 4, h + 2), x2 = randInt(rng, x1 + 1, h + 4);
    const y1 = f(x1), y2 = f(x2);
    if (![y1, y2].every(Number.isInteger) || Math.abs(y1) > 9 || Math.abs(y2) > 9) return null;
    const r = F(y2 - y1, x2 - x1);
    return {
      tag: 'graph', prompt: 'Find the average rate of change between the two labeled points on the graph.',
      displayGraph: { window: { xmin: Math.min(-2, h - 6), xmax: Math.max(2, h + 6), ymin: Math.min(-2, Math.min(y1, y2, k) - 2), ymax: Math.max(2, Math.max(y1, y2, k) + 2) }, fn: f, labels: [{ x: x1, y: y1, text: `A(${x1}, ${y1})` }, { x: x2, y: y2, text: `B(${x2}, ${y2})` }] },
      parts: [ratePart('Average rate of change:', r.value(), r.tex())],
      solution: `Slope between the points: $\\dfrac{${y2} - (${y1})}{${x2} - (${x1})} = \\dfrac{${y2 - y1}}{${x2 - x1}} = ${r.tex()}$.`,
      _check: { f, x1, x2, r: r.value() },
    };
  }
  const type = pick(rng, ['table', 'two points', 'battery']);
  if (type === 'table') {
    const d0 = pick(rng, [5, 4, 10]), days = [1, 2, 3, 4].map(i => i * d0), h0 = randInt(rng, 20, 40);
    const hs = [h0]; for (let i = 1; i < 4; i++) hs.push(hs[i - 1] + randInt(rng, 20, 40));
    const [i, j] = pick(rng, [[1, 3], [0, 2], [0, 3], [1, 2]]), r = F(hs[j] - hs[i], days[j] - days[i]);
    const T = days[3] + randInt(rng, 3, 9), pred = r.mul(T - days[j]).add(hs[j]);
    return {
      tag: 'table, predict', prompt: `A bamboo plant's height is tracked over several days. (a) Find the average rate of change between day ${days[i]} and day ${days[j]}. (b) Use that rate, starting from day ${days[j]}, to predict the height on day ${T}.`,
      visual: tableHtml([['Day, $t$', ...days], ['Height, $h(t)$ (cm)', ...hs]]),
      parts: [ratePart('(a) Rate (cm per day):', r.value(), r.tex()), ratePart(`(b) Height on day ${T} (cm):`, pred.value(), pred.tex())],
      solution: `(a) $\\dfrac{${hs[j]} - ${hs[i]}}{${days[j]} - ${days[i]}} = \\dfrac{${hs[j] - hs[i]}}{${days[j] - days[i]}} = ${r.tex()}$ cm per day.<br>(b) From day ${days[j]} to day ${T} is ${T - days[j]} days: $${hs[j]} + ${r.tex()}\\cdot ${T - days[j]} = ${pred.tex()}$ cm${pred.isInt() ? '' : ` $\\approx ${d3(pred.value())}$`}.`,
      _check: { r: r.value(), pred: pred.value() },
    };
  }
  if (type === 'two points') {
    const y1 = pick(rng, [2016, 2018, 2019]), y2 = y1 + pick(rng, [4, 5, 6]), Y = y2 + pick(rng, [3, 4, 7]);
    const p1 = randInt(rng, 80, 160) * 100, p2 = p1 + randInt(rng, 5, 40) * 100 * pick(rng, [1, 1, -1]);
    const r = F(p2 - p1, y2 - y1), pred = r.mul(Y - y2).add(p2);
    if (!pred.isInt()) return null;
    return {
      tag: 'two points, predict', prompt: `A town's population was ${p1.toLocaleString('en-US')} in ${y1} and ${p2.toLocaleString('en-US')} in ${y2}. (a) Find the average rate of change. (b) If this rate continues, what will the population be in ${Y}?`,
      parts: [ratePart('(a) Rate (people per year):', r.value(), r.tex()), ratePart(`(b) Population in ${Y}:`, pred.value(), String(pred.n))],
      solution: `(a) $\\dfrac{${p2} - ${p1}}{${y2} - ${y1}} = \\dfrac{${p2 - p1}}{${y2 - y1}} = ${r.tex()}$ people per year.<br>(b) ${Y} is ${Y - y2} years after ${y2}: $${p2} + ${r.tex()}\\cdot ${Y - y2} = ${pred.n}$ people.`,
      _check: { r: r.value(), pred: pred.value() },
    };
  }
  const h1 = pick(rng, [8, 9, 10]), m1 = pick(rng, [0, 30]), dh = pick(rng, [3, 4, 5, 2]), m2 = pick(rng, [0, 30]);
  const b1 = randInt(rng, 85, 100), b2 = b1 - randInt(rng, 25, 65);
  const hours = dh + (m2 - m1) / 60; if (hours <= 0) return null;
  const r = (b2 - b1) / hours;
  const t2 = h1 + dh, fmt = (h, m) => `${((h - 1) % 12) + 1}:${m === 0 ? '00' : m} ${h < 12 ? 'AM' : 'PM'}`;
  const rF = F(Math.round((b2 - b1) * 60), Math.round(hours * 60));
  return {
    tag: 'battery', prompt: `At ${fmt(h1, m1)}, your phone battery was at ${b1}%. By ${fmt(t2, m2)}, it had dropped to ${b2}%. Find the average rate of change, in percent per hour.`,
    parts: [ratePart('Rate (percent per hour):', r, rF.tex())],
    solution: `Elapsed time: ${hours} hours. Change: $${b2} - ${b1} = ${b2 - b1}$ percent.<br>Rate: $\\dfrac{${b2 - b1}}{${hours}} = ${rF.tex()}${rF.isInt() ? '' : ` \\approx ${d3(r)}`}$ percent per hour. It is negative because the battery is going down.`,
    _check: { r },
  };
}

// =====================================================================
// 5. Composition from Tables and Graphs (1.3)
// =====================================================================
export const compTableAccel = {
  id: 'comp-table-accel', course: COURSE, group: G, lesson: '1.3',
  title: 'Composition from Tables and Graphs',
  blurb: 'Work from the inside out: the output of the inner function is the input of the outer one.',
  levels: {
    1: { name: 'Easy', desc: 'Like g(f(5)) and f(g(−13)) from a table' },
    2: { name: 'Medium', desc: 'Like f(f(2)) and f(−f(−4))' },
    3: { name: 'Challenging', desc: 'Three layers, like f(g(f(0))), with f given as a graph' },
  },
  generate(level, rng) {
    for (let t = 0; t < 600; t++) { const p = buildCompTable(level, rng); if (p) return p; }
    throw new Error('comp-table-accel: could not build');
  },
};
function buildCompTable(level, rng) {
  let f, g, fDomain, gDomain, visual, displayGraph;
  if (level < 3) {
    const X = shuffle(rng, [-13, -9, -6, -4, -2, 0, 1, 3, 5, 8, 12]).slice(0, 6).sort((a, b) => a - b);
    const pool = [...X, ...X.map(x => -x), randInt(rng, -10, 10)];
    const fv = X.map(() => pick(rng, pool)), gv = X.map(() => pick(rng, pool));
    f = x => (X.includes(x) ? fv[X.indexOf(x)] : undefined); g = x => (X.includes(x) ? gv[X.indexOf(x)] : undefined);
    fDomain = gDomain = X;
    visual = tableHtml([['$x$', ...X], ['$f(x)$', ...fv], ['$g(x)$', ...gv]]);
  } else {
    const xL = -6, xR = 6;
    const pts = polyline(rng, xL, xR, randInt(rng, -3, 3), { minLen: 2, maxLen: 4 });
    if (pts.some(([, y]) => Math.abs(y) > 6)) return null;
    const pf = polyFn(pts);
    f = x => (Number.isInteger(x) && x >= xL && x <= xR ? pf(x) : undefined);
    fDomain = []; for (let x = xL; x <= xR; x++) fDomain.push(x);
    const X = shuffle(rng, fDomain).slice(0, 6).sort((a, b) => a - b), gv = X.map(() => randInt(rng, -6, 6));
    g = x => (X.includes(x) ? gv[X.indexOf(x)] : undefined); gDomain = X;
    visual = tableHtml([['$x$', ...X], ['$g(x)$', ...gv]]);
    displayGraph = { window: { xmin: -7, xmax: 7, ymin: -8, ymax: 8 }, pieces: [{ fn: pf, x0: xL, x1: xR, end0: 'closed', end1: 'closed' }] };
  }
  const F_ = { f, g };
  const ev = (chain, x) => { let v = x; const steps = []; for (let i = chain.length - 1; i >= 0; i--) { const c = chain[i]; if (c === '-') { v = -v; steps.push(`negate: ${v}`); continue; } const out = F_[c](v); if (out === undefined) return null; steps.push(`$${c}(${v}) = ${out}$`); v = out; } return { v, steps }; };
  const chainTex = (chain, x) => chain.reduceRight((inner, c) => (c === '-' ? `-${inner}` : `${c}(${inner})`), `${x}`);
  const templates = level === 1 ? [['g', 'f'], ['f', 'g']] : level === 2 ? [['f', 'f'], ['g', 'g'], ['f', '-', 'f'], ['g', 'f']] : [['g', 'f'], ['f', 'g'], ['f', 'g', 'f'], ['g', 'f', 'g']];
  const qs = [];
  for (const ch of templates) {
    const inner = ch[ch.length - 1], dom = inner === 'f' ? fDomain : gDomain;
    const xs = shuffle(rng, dom).filter(x => ev(ch, x));
    if (!xs.length) return null;
    qs.push({ ch, x: xs[0], r: ev(ch, xs[0]) });
  }
  const use = level === 2 ? qs.slice(0, 3) : level === 3 ? [qs[0], qs[1], pick(rng, [qs[2], qs[3]])] : qs;
  return {
    tag: level === 3 ? 'graph and table' : 'table',
    prompt: level === 3 ? 'The graph of $f$ and a table of $g$ are shown. Evaluate each composition.' : 'Use the table to evaluate each composition.',
    visual, displayGraph,
    parts: use.map(q => ({ type: 'number', label: `$${chainTex(q.ch, q.x)} =$`, answer: F(q.r.v) })),
    solution: use.map(q => `$${chainTex(q.ch, q.x)}$: start inside. ${q.r.steps.join(', then ')}. Answer: $${q.r.v}$.`).join('<br>'),
    _check: { use: use.map(q => ({ ch: q.ch, x: q.x, v: q.r.v })), f, g },
  };
}

// =====================================================================
// 6. Composition as an Expression (1.3)
// =====================================================================
export const compExprAccel = {
  id: 'comp-expr-accel', course: COURSE, group: G, lesson: '1.3',
  title: 'Composition as an Expression',
  blurb: 'Replace every x in the outer function with the whole inner function, then simplify.',
  levels: {
    1: { name: 'Easy', desc: 'Values, like f(g(2)) and g(g(3)) for f(x) = 3x + 2 and g(x) = x² − 5' },
    2: { name: 'Medium', desc: 'Expressions, like g(f(x)) for f(x) = x − 4 and g(x) = x² − 3x − 2' },
    3: { name: 'Challenging', desc: 'Square roots and exponentials, and finding a missing constant' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildCompExpr(level, rng); if (p) return p; }
    throw new Error('comp-expr-accel: could not build');
  },
};
// a polynomial answer, expanded
function polyChecker(truth) {
  return str => {
    const s = clean(str).replace(/^.*=\s*/, '');
    if (!s) return { ok: false, msg: 'Enter an expression in x.', format: true };
    let tree; try { tree = parse(s); } catch { return { ok: false, msg: 'Could not read that. Example: x^2 - 11x + 26', format: true }; }
    for (const v of variables(tree)) if (v !== 'x') return { ok: false, msg: 'Use x as the variable.', format: true };
    if (![-2.5, -1, 0.5, 1.7, 3].every(x => near(evaluate(tree, { x }), truth(x), 1e-8))) return { ok: false };
    if (/\(/.test(s.replace(/\^\s*\(\s*\d+\s*\)/g, ''))) return { ok: false, msg: 'That is equal, but expand and combine like terms.' };
    return { ok: true };
  };
}
// an answer with a root or a power: simplified means no parentheses except right after √ or ^
function rootExpChecker(truth, xs) {
  return str => {
    const s = clean(str).replace(/^.*=\s*/, '');
    if (!s) return { ok: false, msg: 'Enter an expression in x.', format: true };
    let tree; try { tree = parseL(s); } catch { return { ok: false, msg: 'Could not read that. Example: sqrt(6x + 7) + 7', format: true }; }
    for (const v of varsL(tree)) if (v !== 'x') return { ok: false, msg: 'Use x as the variable.', format: true };
    if (!xs.every(x => { try { return near(evalL(tree, { x }), truth(x), 1e-8); } catch { return false; } })) return { ok: false };
    const stripped = s.replace(/(sqrt|√|cbrt|\^)\s*\(/gi, '');
    if (/\(/.test(stripped)) return { ok: false, msg: 'That is equal, but simplify: combine like terms inside the root or exponent.' };
    return { ok: true };
  };
}
const polyStr = (A) => { const n = A.length - 1, out = []; A.forEach((c, i) => { if (!c) return; const k = n - i, mag = Math.abs(c); const body = (mag === 1 && k ? '' : mag) + (k ? (k === 1 ? 'x' : `x^{${k}}`) : ''); out.push(out.length ? ` ${c < 0 ? '-' : '+'} ${body}` : `${c < 0 ? '-' : ''}${body}`); }); return out.join('') || '0'; };
function buildCompExpr(level, rng) {
  const m = nonzero(rng, -4, 4), b = nonzero(rng, -6, 6), p = randInt(rng, -4, 4), q = nonzero(rng, -6, 6);
  const fT = lin(m, b), gT = quadTex(1, p, q);
  const f = x => m * x + b, g = x => x * x + p * x + q;
  if (level === 1) {
    const Q = shuffle(rng, [['f', 'g'], ['g', 'f'], ['g', 'g'], ['f', 'f']]).slice(0, 3).map(ch => ({ ch, x: randInt(rng, -3, 3) }));
    const val = (ch, x) => ch.reduceRight((v, c) => (c === 'f' ? f(v) : g(v)), x);
    if (Q.some(z => Math.abs(val(z.ch, z.x)) > 400)) return null;
    return {
      tag: 'values', prompt: `Given $f(x) = ${fT}$ and $g(x) = ${gT}$, evaluate each.`,
      parts: Q.map(z => ({ type: 'number', label: `$${z.ch[0]}(${z.ch[1]}(${z.x})) =$`, answer: F(val(z.ch, z.x)) })),
      solution: Q.map(z => { const inner = z.ch[1] === 'f' ? f(z.x) : g(z.x); return `$${z.ch[0]}(${z.ch[1]}(${z.x}))$: first $${z.ch[1]}(${z.x}) = ${inner}$, then $${z.ch[0]}(${inner}) = ${val(z.ch, z.x)}$.`; }).join('<br>'),
      _check: { Q: Q.map(z => ({ ...z, v: val(z.ch, z.x) })), f, g },
    };
  }
  if (level === 2) {
    // g(f(x)) and f(g(x)), expanded
    const gf = [m * m, 2 * m * b + p * m, b * b + p * b + q], fg = [m, m * p, m * q + b];
    return {
      tag: 'expressions', prompt: `Given $f(x) = ${fT}$ and $g(x) = ${gT}$, find each composition. Expand and simplify.`,
      parts: [
        { type: 'custom', label: '$g(f(x)) =$', check: polyChecker(x => g(f(x))), keys: ['^2', '(', ')'], placeholder: 'e.g. x^2 - 11x + 26', answerTex: `$${polyStr(gf)}$` },
        { type: 'custom', label: '$f(g(x)) =$', check: polyChecker(x => f(g(x))), keys: ['^2', '(', ')'], placeholder: 'e.g. 3x^2 - 13', answerTex: `$${polyStr(fg)}$` },
      ],
      solution: `$g(f(x)) = (${fT})^2 ${p ? `${p < 0 ? '-' : '+'} ${Math.abs(p)}(${fT})` : ''} ${q < 0 ? '-' : '+'} ${Math.abs(q)} = ${polyStr(gf)}$.<br>$f(g(x)) = ${m === 1 ? '' : m === -1 ? '-' : m}(${gT}) ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${polyStr(fg)}$.`,
      _check: { f, g },
    };
  }
  if (rng() < 0.35) {
    // f(x) = mx + k·a, g(x) = j·a·x; f(g(c)) = V; find a, then g(f(d))
    const M = pick(rng, [2, 3, 4]), K = pick(rng, [1, 2, 4, 3]), J = pick(rng, [1, 2, 3]), c = pick(rng, [1, 2, 3]), d = pick(rng, [1, 2, -1]), A = pick(rng, [2, 3, -2, 1]);
    const V = A * (M * J * c + K);
    if (M * J * c + K === 0) return null;
    const ans = J * A * (M * d + K * A);
    const aT = (k) => `${k === 1 ? '' : k}a`;
    return {
      tag: 'missing constant', prompt: `Given $f(x) = ${M}x + ${aT(K)}$ and $g(x) = ${aT(J)}x$, where $a$ is a constant. If $f(g(${c})) = ${V}$, what is $a$, and what is $g(f(${d}))$?`,
      parts: [{ type: 'number', label: '$a =$', answer: F(A) }, { type: 'number', label: `$g(f(${d})) =$`, answer: F(ans) }],
      solution: `$g(${c}) = ${J * c === 1 ? '' : J * c}a$, so $f(g(${c})) = ${M}\\cdot ${J * c}a + ${aT(K)} = ${M * J * c + K}a$.<br>Set it equal to ${V}: $${M * J * c + K}a = ${V}$, so $a = ${A}$.<br>Then $f(${d}) = ${M * d} + ${K * A} = ${M * d + K * A}$ and $g(${M * d + K * A}) = ${J * A}\\cdot ${M * d + K * A} = ${ans}$.`,
      _check: { A, ans },
    };
  }
  const type = pick(rng, ['root-outer', 'root-inner', 'exp']);
  let oT, iT, truth, xs, ansT, why, which;
  if (type === 'root-outer') {
    const a = pick(rng, [2, 3]), c = nonzero(rng, -3, 3), k = nonzero(rng, -9, 9), M2 = pick(rng, [2, 3, 4]), B2 = randInt(rng, 1, 6);
    oT = `\\sqrt{${lin(a, -Math.abs(c))}}${sgnTerm(k, '')}`; iT = lin(M2, B2);
    truth = x => Math.sqrt(a * (M2 * x + B2) - Math.abs(c)) + k; xs = [2.3, 4.1, 7.5];
    const A2 = a * M2, C2 = a * B2 - Math.abs(c); ansT = `\\sqrt{${lin(A2, C2)}}${sgnTerm(k, '')}`; which = 'f(g(x))';
    why = `Replace $x$ in $f$ with $g(x)$: $f(g(x)) = \\sqrt{${a}(${iT}) - ${Math.abs(c)}}${sgnTerm(k, '')} = ${ansT}$.`;
  } else if (type === 'root-inner') {
    const M2 = pick(rng, [2, 3, 4]), B2 = randInt(rng, -8, -1), c = randInt(rng, 5, 12), k = nonzero(rng, -5, 5);
    oT = `\\sqrt{${c} - x}${sgnTerm(k, '')}`; iT = lin(M2, B2);
    truth = x => Math.sqrt(c - (M2 * x + B2)) + k; xs = [-3.2, -1.1, 0.4];
    ansT = `\\sqrt{${c - B2} - ${M2}x}${sgnTerm(k, '')}`; which = 'f(g(x))';
    why = `$f(g(x)) = \\sqrt{${c} - (${iT})}${sgnTerm(k, '')} = ${ansT}$. Careful: the minus sign applies to both terms of $g(x)$.`;
  } else {
    const p1 = randInt(rng, 1, 3), s = pick(rng, [-2, -1, 2, 3]), k = nonzero(rng, -7, 7), h = nonzero(rng, -5, 5);
    oT = `2^{${p1}${s < 0 ? ' - ' : ' + '}${Math.abs(s) === 1 ? '' : Math.abs(s)}x}${sgnTerm(k, '')}`; iT = lin(1, h);
    truth = x => Math.pow(2, p1 + s * (x + h)) + k; xs = [-1.5, 0.3, 1.2];
    const C = p1 + s * h; ansT = `2^{${C ? `${C}${s < 0 ? ' - ' : ' + '}${Math.abs(s) === 1 ? '' : Math.abs(s)}x` : `${s === -1 ? '-' : s}x`}}${sgnTerm(k, '')}`; which = 'f(g(x))';
    why = `$f(g(x)) = 2^{${p1} ${s < 0 ? '-' : '+'} ${Math.abs(s)}(${iT})}${sgnTerm(k, '')} = ${ansT}$.`;
  }
  return {
    tag: type, prompt: `Given $f(x) = ${oT}$ and $g(x) = ${iT}$, find $${which}$. Simplify.`,
    parts: [{ type: 'custom', label: `$${which} =$`, check: rootExpChecker(truth, xs), preview: previewL, keys: ['√', '^', '(', ')'], placeholder: 'e.g. sqrt(6x + 7) + 7', answerTex: `$${ansT}$` }],
    solution: why, _check: { truth, xs, ansT },
  };
}

// =====================================================================
// 7. Inverse Values from Tables and Graphs (1.4)
// =====================================================================
export const inverseValuesAccel = {
  id: 'inverse-values-accel', course: COURSE, group: G, lesson: '1.4',
  title: 'Inverse Values from Tables and Graphs',
  blurb: 'f⁻¹(5) asks: which input gives an output of 5? Find 5 among the outputs and read the input.',
  levels: {
    1: { name: 'Easy', desc: 'Like f⁻¹(5) from a table' },
    2: { name: 'Medium', desc: 'From a graph, and deciding whether a function is invertible' },
    3: { name: 'Challenging', desc: 'Like f⁻¹(f(2)), g(g⁻¹(1)) and f⁻¹(g(3)) from two tables' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildInvVal(level, rng); if (p) return p; }
    throw new Error('inverse-values-accel: could not build');
  },
};
function oneToOneTable(rng) {
  const X = shuffle(rng, [-3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, 6).sort((a, b) => a - b);
  const Y = shuffle(rng, [-5, -4, -2, -1, 0, 1, 2, 3, 5, 6, 8]).slice(0, 6);
  return { X, Y, f: x => Y[X.indexOf(x)], inv: y => X[Y.indexOf(y)] };
}
function buildInvVal(level, rng) {
  if (level === 1) {
    const T = oneToOneTable(rng), ys = shuffle(rng, T.Y).slice(0, 2), x = pick(rng, T.X);
    return {
      tag: 'table', prompt: 'Use the table of $f$ to find each value.', visual: tableHtml([['$x$', ...T.X], ['$f(x)$', ...T.Y]]),
      parts: [{ type: 'number', label: `$f(${x}) =$`, answer: F(T.f(x)) }, ...ys.map(y => ({ type: 'number', label: `$f^{-1}(${y}) =$`, answer: F(T.inv(y)) }))],
      solution: [`$f(${x})$: find $x = ${x}$ in the top row; the output is $${T.f(x)}$.`, ...ys.map(y => `$f^{-1}(${y})$: find the output ${y} in the bottom row; its input is $${T.inv(y)}$.`)].join('<br>'),
      _check: { T, ys, x },
    };
  }
  if (level === 2) {
    if (rng() < 0.2) {
      const kind = pick(rng, ['parab', 'vee', 'line', 'cubic']);
      const one = kind === 'line' || kind === 'cubic';
      const fn = kind === 'parab' ? x => 0.5 * x * x - 3 : kind === 'vee' ? x => Math.abs(x - 1) - 2 : kind === 'line' ? x => -0.5 * x + 1 : x => 0.1 * x * x * x;
      const choices = ['Yes: every horizontal line meets the graph at most once', 'No: some horizontal line meets the graph more than once'];
      return {
        tag: 'invertible?', prompt: 'Is the function shown invertible (does it have an inverse function)?',
        displayGraph: { window: { xmin: -6, xmax: 6, ymin: -6, ymax: 6 }, pieces: [{ fn, x0: -5, x1: 5, end0: 'arrow', end1: 'arrow' }] },
        parts: [{ type: 'mc', label: 'Invertible?', choices, answer: one ? 0 : 1 }],
        solution: one ? 'Every horizontal line crosses the graph at most once (it passes the horizontal line test), so each output comes from only one input: the inverse is a function.' : 'A horizontal line can cross the graph twice, so one output comes from two inputs. The inverse would not be a function: not invertible.',
        _check: { one },
      };
    }
    const pts = [[-6, randInt(rng, -6, -2)]];
    const dir = pick(rng, [1, -1]); if (dir < 0) pts[0][1] = randInt(rng, 2, 6);
    while (pts[pts.length - 1][0] < 6) { const [x, y] = pts[pts.length - 1]; const len = Math.min(randInt(rng, 1, 4), 6 - x), m = dir * pick(rng, [1, 1, 2]); if (m === 2 * dir && len > 2) continue; pts.push([x + len, y + m * len]); }
    if (pts.some(([, y]) => Math.abs(y) > 9)) return null;
    const fn = polyFn(pts);
    const ints = []; for (let x = -6; x <= 6; x++) if (Number.isInteger(fn(x))) ints.push([x, fn(x)]);
    const ask = shuffle(rng, ints).slice(0, 3);
    return {
      tag: 'graph', prompt: 'The graph of $f$ is shown. Find each inverse value.',
      displayGraph: { window: { xmin: -7, xmax: 7, ymin: Math.min(-2, Math.min(...pts.map(q => q[1])) - 1), ymax: Math.max(2, Math.max(...pts.map(q => q[1])) + 1) }, pieces: [{ fn, x0: -6, x1: 6, end0: 'closed', end1: 'closed' }] },
      parts: ask.map(([x, y]) => ({ type: 'number', label: `$f^{-1}(${y}) =$`, answer: F(x) })),
      solution: ask.map(([x, y]) => `$f^{-1}(${y})$: find the height $y = ${y}$ on the graph and read its x-value: $${x}$.`).join('<br>'),
      _check: { fn, ask },
    };
  }
  const A = oneToOneTable(rng), B = oneToOneTable(rng);
  const qs = [];
  const x1 = pick(rng, A.X); qs.push({ label: `f^{-1}(f(${x1}))`, v: x1, why: `$f^{-1}$ undoes $f$: $f(${x1}) = ${A.f(x1)}$ and $f^{-1}(${A.f(x1)}) = ${x1}$.` });
  const y2 = pick(rng, B.Y); qs.push({ label: `g(g^{-1}(${y2}))`, v: y2, why: `$g$ undoes $g^{-1}$: $g^{-1}(${y2}) = ${B.inv(y2)}$ and $g(${B.inv(y2)}) = ${y2}$.` });
  const okA = B.X.filter(x => A.Y.includes(B.f(x)));
  if (!okA.length) return null;
  const x3 = pick(rng, okA); qs.push({ label: `f^{-1}(g(${x3}))`, v: A.inv(B.f(x3)), why: `$g(${x3}) = ${B.f(x3)}$, then $f^{-1}(${B.f(x3)}) = ${A.inv(B.f(x3))}$ (find ${B.f(x3)} among the outputs of $f$).` });
  return {
    tag: 'two tables', prompt: 'Use the tables of $f$ and $g$ to find each value.',
    visual: tableHtml([['$x$', ...A.X], ['$f(x)$', ...A.Y]]) + '<div style="height:10px"></div>' + tableHtml([['$x$', ...B.X], ['$g(x)$', ...B.Y]]),
    parts: qs.map(q => ({ type: 'number', label: `$${q.label} =$`, answer: F(q.v) })),
    solution: qs.map(q => q.why).join('<br>'), _check: { qs: qs.map(q => q.v) },
  };
}

// =====================================================================
// 8. Finding Inverses Algebraically (1.4)
// =====================================================================
export const inverseAlgebraAccel = {
  id: 'inverse-algebra-accel', course: COURSE, group: G, lesson: '1.4',
  title: 'Finding Inverses Algebraically',
  blurb: 'Swap x and y, then solve for y.',
  levels: {
    1: { name: 'Easy', desc: 'Linear, like f(x) = −2x + 7' },
    2: { name: 'Medium', desc: 'Fractions, like (9x − 5)/4, or a line from its two intercepts' },
    3: { name: 'Challenging', desc: 'Roots, like 3√(x − 4) − 6 or −½∛(4 − 3x) + 1' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildInvAlg(level, rng); if (p) return p; }
    throw new Error('inverse-algebra-accel: could not build');
  },
};
function invChecker(f, xsOut, xsIn) {        // xsOut: inputs for the inverse (outputs of f); xsIn: inputs of f
  return str => {
    const s = clean(str).replace(/^.*=\s*/, '');
    if (!s) return { ok: false, msg: 'Enter the inverse in terms of x.', format: true };
    let tree; try { tree = parseL(s); } catch { return { ok: false, msg: 'Could not read that. Example: (7 - x)/2', format: true }; }
    for (const v of varsL(tree)) if (v !== 'x') return { ok: false, msg: 'Write the inverse in terms of x.', format: true };
    const g = x => evalL(tree, { x });
    try {
      const ok = xsOut.every(y => near(f(g(y)), y, 1e-8)) && xsIn.every(x => near(g(f(x)), x, 1e-8));
      return { ok };
    } catch { return { ok: false }; }
  };
}
const invPart = (label, f, xsOut, xsIn, tex) => ({ type: 'custom', label, check: invChecker(f, xsOut, xsIn), preview: previewL, keys: ['(', ')', '/', '^', '√'], placeholder: 'e.g. (7 - x)/2', answerTex: `$${tex}$`, help: 'Any equivalent form counts, like (7 - x)/2 or -1/2x + 7/2.' });
function buildInvAlg(level, rng) {
  const name = pick(rng, ['f', 'g', 'h']);
  if (level === 1) {
    const m = pick(rng, [2, 3, 4, 5, -2, -3, -4]), b = nonzero(rng, -9, 9);
    const f = x => m * x + b;
    return {
      tag: 'linear', prompt: `Find the inverse of $${name}(x) = ${lin(m, b)}$.`,
      parts: [invPart(`$${name}^{-1}(x) =$`, f, [-2.5, 0.7, 3.1], [-1.3, 2.2], `\\dfrac{x ${b < 0 ? '+' : '-'} ${Math.abs(b)}}{${m}}`)],
      solution: `Write $y = ${lin(m, b)}$ and swap: $x = ${lin(m, b, 'y')}$.<br>Solve: $${m}y = x ${b < 0 ? '+' : '-'} ${Math.abs(b)}$, so $${name}^{-1}(x) = \\dfrac{x ${b < 0 ? '+' : '-'} ${Math.abs(b)}}{${m}}$.`,
      _check: { f },
    };
  }
  if (level === 2) {
    if (rng() < 0.5) {
      const a = pick(rng, [9, 2, 3, 5, 7, -3]), b = nonzero(rng, -9, 9), c = pick(rng, [4, 2, 3, 5]);
      if (a % c === 0) return null;
      const f = x => (a * x + b) / c;
      return {
        tag: 'fraction', prompt: `Find the inverse of $${name}(x) = \\dfrac{${lin(a, b)}}{${c}}$.`,
        parts: [invPart(`$${name}^{-1}(x) =$`, f, [-2.5, 0.7, 3.1], [-1.3, 2.2], `\\dfrac{${c}x ${b < 0 ? '+' : '-'} ${Math.abs(b)}}{${a}}`)],
        solution: `Swap: $x = \\dfrac{${lin(a, b, 'y')}}{${c}}$. Multiply by ${c}: $${c}x = ${lin(a, b, 'y')}$. Then $${a}y = ${c}x ${b < 0 ? '+' : '-'} ${Math.abs(b)}$, so $${name}^{-1}(x) = \\dfrac{${c}x ${b < 0 ? '+' : '-'} ${Math.abs(b)}}{${a}}$.`,
        _check: { f },
      };
    }
    const p = nonzero(rng, -6, 6), q = nonzero(rng, -6, 6);
    const m = F(-q, p), f = x => m.value() * x + q;
    const gRule = { type: 'custom', label: `$${name}(x) =$`, check: (() => { const c = invChecker(x => x, [], []); return str => { const s = clean(str).replace(/^.*=\s*/, ''); let t; try { t = parseL(s); } catch { return { ok: false, msg: 'Could not read that. Example: -2/5x + 2', format: true }; } for (const v of varsL(t)) if (v !== 'x') return { ok: false, msg: 'Use x.', format: true }; return { ok: [-2, 0.5, 3].every(x => near(evalL(t, { x }), f(x), 1e-8)) }; }; void c; })(), preview: previewL, keys: ['/', '-'], placeholder: 'e.g. -2/5x + 2', answerTex: `$${m.isInt() ? (m.n === 1 ? '' : m.n === -1 ? '-' : m.n) : m.tex()}x ${q < 0 ? '-' : '+'} ${Math.abs(q)}$` };
    const inv = F(1).div(m);
    return {
      tag: 'from intercepts', prompt: `$${name}$ is a linear function with an x-intercept of ${p} and a y-intercept of ${q}. Find $${name}(x)$ and $${name}^{-1}(x)$.`,
      parts: [gRule, invPart(`$${name}^{-1}(x) =$`, f, [-2.5, 0.7, 3.1], [-1.3, 2.2], `${inv.isInt() ? (inv.n === 1 ? '' : inv.n === -1 ? '-' : inv.n) : inv.tex()}x ${p < 0 ? '-' : '+'} ${Math.abs(p)}`)],
      solution: `The line goes through $(${p}, 0)$ and $(0, ${q})$: slope $\\dfrac{${q} - 0}{0 - (${p})} = ${m.tex()}$, so $${name}(x) = ${m.tex()}x ${q < 0 ? '-' : '+'} ${Math.abs(q)}$.<br>The inverse swaps the intercepts: it goes through $(${q}, 0)$ and $(0, ${p})$, so $${name}^{-1}(x) = ${inv.tex()}x ${p < 0 ? '-' : '+'} ${Math.abs(p)}$.`,
      _check: { f },
    };
  }
  if (rng() < 0.5) {
    const a = pick(rng, [2, 3, 4, -2]), h = randInt(rng, 1, 6), k = nonzero(rng, -7, 7);
    const f = x => a * Math.sqrt(x - h) + k;
    const outs = a > 0 ? [k + 0.5, k + 3.2, k + 7] : [k - 0.5, k - 3.2, k - 7];
    return {
      tag: 'square root', prompt: `Find the inverse of $${name}(x) = ${a}\\sqrt{x - ${h}}${sgnTerm(k, '')}$.`,
      parts: [invPart(`$${name}^{-1}(x) =$`, f, outs, [h + 0.4, h + 2.7, h + 9], `\\left(\\dfrac{x ${k < 0 ? '+' : '-'} ${Math.abs(k)}}{${a}}\\right)^2 + ${h}`)],
      solution: `Swap: $x = ${a}\\sqrt{y - ${h}}${sgnTerm(k, '')}$.<br>Undo in reverse order: $x ${k < 0 ? '+' : '-'} ${Math.abs(k)} = ${a}\\sqrt{y - ${h}}$, then divide by ${a}, square, and add ${h}: $${name}^{-1}(x) = \\left(\\dfrac{x ${k < 0 ? '+' : '-'} ${Math.abs(k)}}{${a}}\\right)^2 + ${h}$, for $x ${a > 0 ? '\\ge' : '\\le'} ${k}$ (the range of $${name}$).`,
      _check: { f, outs },
    };
  }
  const c = pick(rng, [F(-1, 2), F(2), F(-3), F(1, 2)]), p = randInt(rng, 1, 8), q = pick(rng, [2, 3, 4]), d = nonzero(rng, -5, 5);
  const f = x => c.value() * Math.cbrt(p - q * x) + d;
  const cT = c.isInt() ? `${c.n}` : `${c.n < 0 ? '-' : ''}\\frac{1}{${c.d}}`;
  const ci = F(1).div(c);
  return {
    tag: 'cube root', prompt: `Find the inverse of $${name}(x) = ${cT}\\sqrt[3]{${p} - ${q}x}${sgnTerm(d, '')}$.`,
    parts: [invPart(`$${name}^{-1}(x) =$`, f, [-3.1, 0.4, 2.6], [-2.2, 0.9, 4.3], `\\dfrac{${p} - \\left(${ci.isInt() ? ci.n : ci.tex()}(x ${d < 0 ? '+' : '-'} ${Math.abs(d)})\\right)^3}{${q}}`)],
    solution: `Swap: $x = ${cT}\\sqrt[3]{${p} - ${q}y}${sgnTerm(d, '')}$.<br>${d < 0 ? `Add ${-d}` : `Subtract ${d}`}: $x ${d < 0 ? '+' : '-'} ${Math.abs(d)} = ${cT}\\sqrt[3]{${p} - ${q}y}$. Divide by $${c.tex()}$ (multiply by $${ci.tex()}$): $${ci.tex()}(x ${d < 0 ? '+' : '-'} ${Math.abs(d)}) = \\sqrt[3]{${p} - ${q}y}$.<br>Cube both sides, then solve: $${q}y = ${p} - \\left(${ci.tex()}(x ${d < 0 ? '+' : '-'} ${Math.abs(d)})\\right)^3$, so $${name}^{-1}(x) = \\dfrac{${p} - \\left(${ci.tex()}(x ${d < 0 ? '+' : '-'} ${Math.abs(d)})\\right)^3}{${q}}$.`,
    _check: { f },
  };
}

// =====================================================================
// 9. Even, Odd, or Neither (1.5)
// =====================================================================
export const evenOdd = {
  id: 'even-odd', course: COURSE, group: G, lesson: '1.5',
  title: 'Even, Odd, or Neither',
  blurb: 'Even: f(−x) = f(x), symmetric about the y-axis. Odd: f(−x) = −f(x), symmetric about the origin.',
  levels: {
    1: { name: 'Easy', desc: 'From a graph or a table' },
    2: { name: 'Medium', desc: 'Algebraically, with polynomials like 2x⁵ − 3x' },
    3: { name: 'Challenging', desc: 'Rational functions and |x|, and filling in values using symmetry' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildEvenOdd(level, rng); if (p) return p; }
    throw new Error('even-odd: could not build');
  },
};
const PAR = ['Even', 'Odd', 'Neither'];
const parity = f => { const xs = [0.7, 1.3, 2.2, 3.1]; if (xs.every(x => near(f(-x), f(x), 1e-9))) return 0; if (xs.every(x => near(f(-x), -f(x), 1e-9))) return 1; return 2; };
function buildEvenOdd(level, rng) {
  if (level === 1) {
    const want = pick(rng, [0, 1, 2]);
    if (rng() < 0.5) {
      // graph: a polyline on [0, 6], mirrored
      const half = polyline(rng, 0, 6, want === 1 ? 0 : randInt(rng, -3, 3), { minLen: 1, maxLen: 3, slopes: [1, -1, 2, -2] });
      if (half.some(([, y]) => Math.abs(y) > 8)) return null;
      let left = half.slice(1).map(([x, y]) => [-x, want === 0 ? y : -y]).reverse();
      if (want === 2) left = left.map(([x, y], i) => [x, i === 1 ? y + pick(rng, [2, -2]) : y]);
      const pts = [...left, ...half];
      const fn = polyFn(pts);
      if (parity(fn) !== want) return null;
      return {
        tag: 'graph', prompt: 'Could the function shown be even, odd, or neither?',
        displayGraph: { window: { xmin: -7, xmax: 7, ymin: -9, ymax: 9 }, pieces: [{ fn, x0: -6, x1: 6, end0: 'closed', end1: 'closed' }] },
        parts: [{ type: 'mc', label: 'The function is:', choices: PAR, answer: want }],
        solution: want === 0 ? 'The left half is a mirror image of the right half across the y-axis: even.' : want === 1 ? 'Rotating the graph 180° about the origin gives the same graph (each point (x, y) has a partner (−x, −y)): odd.' : 'It is not symmetric about the y-axis or about the origin: neither.',
        _check: { want, fn },
      };
    }
    const xs = [1, 2, 3, 4].slice(0, 3), vals = xs.map(() => nonzero(rng, -9, 9));
    const row = [...xs.map(x => -x).reverse(), 0, ...xs];
    const f0 = want === 1 ? 0 : randInt(rng, -5, 5);
    let left = vals.map(v => (want === 0 ? v : -v)).reverse();
    if (want === 2) left = left.map((v, i) => (i === 0 ? v + pick(rng, [1, 3, -2]) : v));
    const out = [...left, f0, ...vals];
    return {
      tag: 'table', prompt: 'Could the function in the table be even, odd, or neither?',
      visual: tableHtml([['$x$', ...row], ['$f(x)$', ...out]]),
      parts: [{ type: 'mc', label: 'The function is:', choices: PAR, answer: want }],
      solution: want === 0 ? 'Each output at $-x$ matches the output at $x$: $f(-x) = f(x)$. Even.' : want === 1 ? 'Each output at $-x$ is the opposite of the output at $x$, and $f(0) = 0$: odd.' : 'Some pair $x$ and $-x$ has outputs that are neither equal nor opposite: neither.',
      _check: { want, row, out },
    };
  }
  if (level === 2) {
    const kind = pick(rng, [0, 1, 2]);
    const pows = kind === 0 ? shuffle(rng, [6, 4, 2, 0]).slice(0, 2) : kind === 1 ? shuffle(rng, [7, 5, 3, 1]).slice(0, 2) : [pick(rng, [4, 2]), pick(rng, [3, 1])];
    pows.sort((a, b) => b - a);
    const cs = pows.map(() => nonzero(rng, -6, 6));
    const f = x => pows.reduce((s, p, i) => s + cs[i] * Math.pow(x, p), 0);
    const termT = (c, p, first, sx) => { const body = p === 0 ? '' : `${sx}${p === 1 ? '' : `^{${p}}`}`; const mag = Math.abs(c) === 1 && p ? '' : Math.abs(c); return first ? `${c < 0 ? '-' : ''}${mag}${body}` : ` ${c < 0 ? '-' : '+'} ${mag}${body}`; };
    const fTex = pows.map((p, i) => termT(cs[i], p, i === 0, 'x')).join('');
    const negTex = pows.map((p, i) => termT(p % 2 ? -cs[i] : cs[i], p, i === 0, 'x')).join('');
    return {
      tag: PAR[kind].toLowerCase(), prompt: `Decide algebraically whether $f(x) = ${fTex}$ is even, odd, or neither. First find $f(-x)$.`,
      parts: [
        { type: 'custom', label: '$f(-x) =$ (simplified)', check: (s0 => { const s = clean(s0).replace(/^.*=\s*/, ''); let t; try { t = parse(s); } catch { return { ok: false, msg: 'Could not read that.', format: true }; } return { ok: [-2, 0.5, 1.5, 3].every(x => near(evaluate(t, { x }), f(-x), 1e-8)) }; }), keys: ['^', '(', ')'], placeholder: 'e.g. -2x^5 + 3x', answerTex: `$${negTex}$` },
        { type: 'mc', label: 'So $f$ is:', choices: PAR, answer: kind },
      ],
      solution: `Replace $x$ with $-x$: even powers stay the same, odd powers change sign. $f(-x) = ${negTex}$.<br>${kind === 0 ? '$f(-x) = f(x)$: even.' : kind === 1 ? `$f(-x) = -(${fTex}) = -f(x)$: odd.` : '$f(-x)$ is neither $f(x)$ nor $-f(x)$: neither.'}`,
      _check: { f, kind },
    };
  }
  if (rng() < 0.6) {
    const N = pick(rng, [{ t: 'x^{2} + 1', f: x => x * x + 1, p: 0 }, { t: 'x^{4} + x', f: x => x ** 4 + x, p: 2 }, { t: 'x^{3}', f: x => x ** 3, p: 1 }, { t: '2x^{4} - 3', f: x => 2 * x ** 4 - 3, p: 0 }, { t: 'x^{3} - 4x', f: x => x ** 3 - 4 * x, p: 1 }, { t: 'x^{2} + x', f: x => x * x + x, p: 2 }]);
    const D = pick(rng, [{ t: '\\left|x\\right|', f: x => Math.abs(x), p: 0 }, { t: 'x^{2} - 1', f: x => x * x - 1, p: 0 }, { t: 'x^{3} - x', f: x => x ** 3 - x, p: 1 }, { t: 'x^{2} + 4', f: x => x * x + 4, p: 0 }, { t: 'x', f: x => x, p: 1 }]);
    const f = x => N.f(x) / D.f(x);
    const kind = parity(f);
    return {
      tag: `rational, ${PAR[kind].toLowerCase()}`, prompt: `Decide algebraically whether $f(x) = \\dfrac{${N.t}}{${D.t}}$ is even, odd, or neither.`,
      parts: [{ type: 'mc', label: 'The function is:', choices: PAR, answer: kind }],
      solution: `Replace $x$ with $-x$ in the top and the bottom. The top is ${N.p === 0 ? 'even (unchanged)' : N.p === 1 ? 'odd (it changes sign)' : 'neither, so the whole function is neither'}${N.p === 2 ? '.' : `; the bottom is ${D.p === 0 ? 'even (unchanged)' : 'odd (it changes sign)'}.`}<br>`
        + (kind === 0 ? 'The signs cancel or neither part changes, so $f(-x) = f(x)$: even.' : kind === 1 ? 'Exactly one part changes sign, so $f(-x) = -f(x)$: odd.' : '$f(-x)$ is neither $f(x)$ nor $-f(x)$: neither.'),
      _check: { f, kind },
    };
  }
  const want = pick(rng, [0, 1]), a = randInt(rng, 2, 6), fa = nonzero(rng, -9, 9);
  if (rng() < 0.5) return {
    tag: `use symmetry, ${PAR[want].toLowerCase()}`, prompt: `The function $f$ is ${PAR[want].toLowerCase()} and $f(${a}) = ${fa}$. What is $f(-${a})$?`,
    parts: [{ type: 'number', label: `$f(-${a}) =$`, answer: F(want === 0 ? fa : -fa) }],
    solution: want === 0 ? `Even: $f(-x) = f(x)$, so $f(-${a}) = f(${a}) = ${fa}$.` : `Odd: $f(-x) = -f(x)$, so $f(-${a}) = -f(${a}) = ${-fa}$.`,
    _check: { want, fa },
  };
  const xs = [1, 2, 3, 4], vals = xs.map(() => nonzero(rng, -9, 9));
  const blanks = shuffle(rng, [0, 1, 2, 3]).slice(0, 2);
  const row = [...xs.map(x => -x).reverse(), 0, ...xs];
  const left = vals.map(v => (want === 0 ? v : -v)).reverse();
  const f0 = want === 1 ? 0 : randInt(rng, -5, 5);
  const shown = [...left.map((v, i) => (blanks.includes(3 - i) ? '?' : v)), want === 1 ? '?' : f0, ...vals];
  const parts = blanks.map(i => ({ type: 'number', label: `$f(${-xs[i]}) =$`, answer: F(want === 0 ? vals[i] : -vals[i]) }));
  if (want === 1) parts.push({ type: 'number', label: '$f(0) =$', answer: F(0) });
  return {
    tag: `fill the table, ${PAR[want].toLowerCase()}`, prompt: `The function in the table is ${PAR[want].toLowerCase()}. Fill in the missing values (marked ?).`,
    visual: tableHtml([['$x$', ...row], ['$f(x)$', ...shown]]), parts,
    solution: (want === 0 ? 'Even: $f(-x) = f(x)$, so each missing value matches the value at the opposite input.' : 'Odd: $f(-x) = -f(x)$, so each missing value is the opposite of the value at the opposite input. Also $f(0) = -f(0)$, which forces $f(0) = 0$.')
      + '<br>' + blanks.map(i => `$f(${-xs[i]}) = ${want === 0 ? vals[i] : -vals[i]}$`).join(', ') + '.',
    _check: { want, vals, blanks },
  };
}

export const UNIT1A_ACCEL = [evalFunctions, domainEquation, domainRangeGraph, avgRate, compTableAccel, compExprAccel, inverseValuesAccel, inverseAlgebraAccel, evenOdd];
void toTex; void inSet; void ptsDots; void pieceFn;
