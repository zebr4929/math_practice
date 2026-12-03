// Accelerated Algebra II, Unit 1 - Linear, Exponential and Piecewise Models (lessons 1.6 to 1.8).
import { F, randInt, pick, nonzero, shuffle, gcd } from '../../math.js?v=3.6';
import { previewL, valueChecker } from '../precalc/logexpr.js?v=3.6';
import { clean, d3, near, lineChecker, pieceFn, pieceDomain, pieceDraw, evalPieces, tableHtml, readValue, inSet } from './unit1util.js?v=3.6';

const COURSE = ['accel'];
const G = 'Unit 1 - Linear, Exponential and Piecewise Models';
const W = { xmin: -10, xmax: 10, ymin: -10, ymax: 10 };
const sgn = (c, body) => (c === 0 ? '' : ` ${c < 0 ? '-' : '+'} ${Math.abs(c) === 1 && body ? '' : Math.abs(c)}${body}`);
const mTex = m => (m.isInt() ? (m.n === 1 ? '' : m.n === -1 ? '-' : `${m.n}`) : `${m.n < 0 ? '-' : ''}\\frac{${Math.abs(m.n)}}{${m.d}}`);
const slopeInt = (m, b) => (m.isZero() ? `${b}` : `${mTex(m)}x${sgn(b, '')}`);

// a line A x + B y = C, with lattice points inside the window
const onLine = (L, x, y) => L.A * x + L.B * y === L.C;
function latticePts(L) { const out = []; for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) if (onLine(L, x, y)) out.push({ x, y }); return out; }
function lineFromSlope(m, b) { return { A: -m.n, B: m.d, C: b * m.d }; }         // y = m x + b  ->  -p x + q y = q b
function linePart(L, label = 'Click at least two points on the line') {
  const pts = latticePts(L);
  const show = [pts[Math.floor(pts.length / 3)], pts[Math.floor(2 * pts.length / 3)]];
  return {
    type: 'graph', label, window: W, snap: 1,
    fn: L.B !== 0 ? x => (L.C - L.A * x) / L.B : undefined, vline: L.B === 0 ? L.C / L.A : undefined,
    correct: show, answerTex: 'the line shown on the graph',
    check(P) {
      if (P.length < 2) return { ok: false, format: true, msg: `Plot at least two points on the line. You have ${P.length}.` };
      const ok = P.every(p => onLine(L, p.x, p.y));
      if (ok) this.correct = P.slice();            // any correct points count; show the student's own as correct
      return { ok };
    },
  };
}
function stdTex(A, B, C, rng) {
  const xT = A ? `${A === 1 ? '' : A === -1 ? '-' : A}x` : '', yT = B ? `${B === 1 ? '' : B === -1 ? '-' : B}y` : '';
  const yFirst = rng() < 0.4 && A && B;
  const join = (p, q, qc) => (q ? `${p} ${qc < 0 ? '-' : '+'} ${q.replace(/^-/, '')}` : p);
  return `${yFirst ? join(yT, xT, A) : join(xT || yT, xT ? yT : '', B)} = ${C}`;
}

// =====================================================================
// 1. Graphing Linear Equations (1.6)
// =====================================================================
export const graphLinear = {
  id: 'graph-linear', course: COURSE, group: G, lesson: '1.6',
  title: 'Graphing Linear Equations',
  blurb: 'Plot the y-intercept, then use the slope (rise over run) to find more points.',
  levels: {
    1: { name: 'Easy', desc: 'Slope-intercept form, like y = −¾x + 3' },
    2: { name: 'Medium', desc: 'Standard form, like 3y − 9x = −6' },
    3: { name: 'Challenging', desc: 'Horizontal and vertical lines, and writing the equation of a graphed line' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildLinear(level, rng); if (p) return p; }
    throw new Error('graph-linear: could not build');
  },
};
function buildLinear(level, rng) {
  if (level === 3 && rng() < 0.5) {
    // write the equation of a graphed line
    const kind = pick(rng, ['slope', 'slope', 'horizontal', 'vertical']);
    let L, ans;
    if (kind === 'horizontal') { const c = nonzero(rng, -7, 7); L = { A: 0, B: 1, C: c }; ans = `y = ${c}`; }
    else if (kind === 'vertical') { const c = nonzero(rng, -7, 7); L = { A: 1, B: 0, C: c }; ans = `x = ${c}`; }
    else { const m = F(nonzero(rng, -5, 5), pick(rng, [1, 2, 3, 4])), b = randInt(rng, -6, 6); if (m.d === 1 && Math.abs(m.n) > 3) return null; L = lineFromSlope(m, b); ans = `y = ${slopeInt(m, b)}`; }
    const pts = latticePts(L); if (pts.length < 3) return null;
    const two = [pts[Math.floor(pts.length / 4)], pts[Math.floor(3 * pts.length / 4)]];
    const on = pts.slice(0, 4).map(p => [p.x, p.y]), off = L.B === 0 ? [L.C / L.A + 1, 0] : [0, L.C / L.B + 1];
    return {
      tag: `write, ${kind}`, prompt: 'Write the equation of the line shown.',
      displayGraph: { window: W, fn: L.B ? x => (L.C - L.A * x) / L.B : undefined, vlines: L.B ? [] : [L.C / L.A], dots: two },
      parts: [{ type: 'custom', label: 'Equation:', check: lineChecker(on, off), preview: previewL, keys: ['=', 'y', 'x', '/', '-'], placeholder: 'e.g. y = -2/3x + 1', answerTex: `$${ans}$`, help: 'Type the whole equation, like y = -2/3x + 1 or x = 4.' }],
      solution: kind === 'horizontal' ? `Every point has the same y-value, ${L.C}: $y = ${L.C}$.` : kind === 'vertical' ? `Every point has the same x-value, ${L.C}: $x = ${L.C}$.` : `Two points on the line: $(${two[0].x}, ${two[0].y})$ and $(${two[1].x}, ${two[1].y})$. Slope $= \\dfrac{${two[1].y} - (${two[0].y})}{${two[1].x} - (${two[0].x})}$, and the line crosses the y-axis at the y-intercept. Equation: $${ans}$.`,
      _check: { L },
    };
  }
  let L, given, steps;
  if (level === 1) {
    const m = F(nonzero(rng, -5, 5), pick(rng, [1, 2, 3, 4])), b = randInt(rng, -6, 6);
    if (m.d === 1 && Math.abs(m.n) > 3) return null;
    L = lineFromSlope(m, b); given = `y = ${slopeInt(m, b)}`;
    steps = [`Start at the y-intercept $(0, ${b})$.`, `Slope $${m.tex()}$: ${m.isInt() ? `go up ${m.n} for every 1 to the right` : `go ${m.n > 0 ? 'up' : 'down'} ${Math.abs(m.n)} and right ${m.d}`} to reach the next point, $(${m.d}, ${b + m.n})$.`];
  } else if (level === 2) {
    const m = F(nonzero(rng, -4, 4), pick(rng, [1, 2, 3])), b = randInt(rng, -5, 5), k = pick(rng, [1, 2, 3, -1, -2]);
    const base = lineFromSlope(m, b); L = { A: base.A * k, B: base.B * k, C: base.C * k };
    if (L.A === 0) return null;
    given = stdTex(L.A, L.B, L.C, rng);
    steps = [`Solve for $y$: $${L.B}y = ${-L.A}x ${L.C < 0 ? '-' : '+'} ${Math.abs(L.C)}$, so $y = ${slopeInt(m, b)}$.`, `Or use the intercepts: set $x = 0$ to get $y = ${F(L.C, L.B).tex()}$, and set $y = 0$ to get $x = ${F(L.C, L.A).tex()}$.`];
  } else {
    const vert = rng() < 0.5, c = nonzero(rng, -8, 8);
    L = vert ? { A: 1, B: 0, C: c } : { A: 0, B: 1, C: c };
    given = vert ? `x = ${c}` : `y = ${c}`;
    steps = [vert ? `$x = ${c}$ means every point has x-value ${c}: a vertical line through $(${c}, 0)$.` : `$y = ${c}$ means every point has y-value ${c}: a horizontal line through $(0, ${c})$.`];
  }
  if (latticePts(L).length < 3) return null;
  return { tag: level === 1 ? 'slope-intercept' : level === 2 ? 'standard form' : `graph, ${L.B === 0 ? 'vertical' : 'horizontal'}`, prompt: `Graph $${given}$.`, parts: [linePart(L)], solution: steps.join('<br>'), _check: { L } };
}

// =====================================================================
// 2. Graphing Linear Inequalities (1.6)
// =====================================================================
export const graphIneq = {
  id: 'graph-ineq', course: COURSE, group: G, lesson: '1.6',
  title: 'Graphing Linear Inequalities',
  blurb: 'Graph the boundary line (dashed for < or >, solid for ≤ or ≥), then shade the side that works.',
  levels: {
    1: { name: 'Easy', desc: 'Slope-intercept form, like y < −⅔x + 1' },
    2: { name: 'Medium', desc: 'Standard form, like 5x − 2y ≤ 8 (dividing by a negative flips the sign)' },
    3: { name: 'Challenging', desc: 'Vertical and horizontal boundaries like x > −4, and checking with a test point' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildIneq(level, rng); if (p) return p; }
    throw new Error('graph-ineq: could not build');
  },
};
const OPS = ['<', '>', '<=', '>='], opT = o => ({ '<': '<', '>': '>', '<=': '\\le', '>=': '\\ge' }[o]);
const flip = o => ({ '<': '>', '>': '<', '<=': '>=', '>=': '<=' }[o]);
function buildIneq(level, rng) {
  let L, given, yOp, steps = [], vertical = false, xOp;
  const op = pick(rng, OPS);
  if (level === 1 || (level === 3 && rng() < 0.3)) {
    const m = F(nonzero(rng, -4, 4), pick(rng, [1, 2, 3])), b = randInt(rng, -5, 5);
    L = lineFromSlope(m, b); given = `y ${opT(op)} ${slopeInt(m, b)}`; yOp = op;
  } else if (level === 2 || rng() < 0.4) {
    const m = F(nonzero(rng, -4, 4), pick(rng, [1, 2, 3])), b = randInt(rng, -5, 5), k = pick(rng, [1, 2, -1, -2, 3]);
    const base = lineFromSlope(m, b); L = { A: base.A * k, B: base.B * k, C: base.C * k };
    given = `${stdTex(L.A, L.B, L.C, rng).replace(' = ', ` ${opT(op)} `)}`;
    yOp = L.B > 0 ? op : flip(op);
    steps.push(`Solve for $y$: $${L.B}y ${opT(op)} ${-L.A}x ${L.C < 0 ? '-' : '+'} ${Math.abs(L.C)}$.${L.B < 0 ? ' Dividing by a negative flips the inequality sign.' : ''} So $y ${opT(yOp)} ${slopeInt(m, b)}$.`);
  } else {
    const c = nonzero(rng, -7, 7);
    if (rng() < 0.5) { L = { A: 1, B: 0, C: c }; vertical = true; xOp = op; given = `x ${opT(op)} ${c}`; }
    else { L = { A: 0, B: 1, C: c }; yOp = op; given = `y ${opT(op)} ${c}`; }
  }
  if (latticePts(L).length < 3) return null;
  const strict = op === '<' || op === '>';
  const styleChoices = ['Solid', 'Dashed'];
  const shadeChoices = vertical ? ['Left of the line', 'Right of the line'] : ['Above the line', 'Below the line'];
  const shadeAns = vertical ? (xOp[0] === '>' ? 1 : 0) : (yOp[0] === '>' ? 0 : 1);
  // test point (0, 0) when it is not on the line
  if (L.C !== 0) {
    const cmp = (o, a, b) => (o === '<' ? a < b : o === '>' ? a > b : o === '<=' ? a <= b : a >= b);
    const testTrue = vertical ? cmp(xOp, 0, L.C) : given.startsWith('y') ? cmp(yOp, 0, L.C / L.B) : cmp(op, 0, L.C);
    steps.push(`Check with the test point $(0, 0)$: it ${testTrue ? 'makes the inequality true, so shade the side that contains the origin' : 'makes the inequality false, so shade the side away from the origin'}.`);
  }
  steps.unshift(`Boundary: graph $${given.replace(/\\le|\\ge|<|>/, '=')}$. ${strict ? 'The symbol is < or >, so the boundary is dashed (points on it do not count).' : 'The symbol is ≤ or ≥, so the boundary is solid (points on it count).'}`);
  steps.push(vertical ? `$x ${opT(xOp)} ${L.C}$: shade to the ${shadeAns ? 'right' : 'left'} of the line.` : `$y ${opT(yOp)} \\ldots$: shade ${shadeAns === 0 ? 'above' : 'below'} the line.`);
  return {
    tag: `${level === 1 ? 'slope-intercept' : vertical ? 'vertical' : L.A === 0 ? 'horizontal' : 'standard form'}, ${strict ? 'dashed' : 'solid'}`,
    prompt: `Graph $${given}$: plot the boundary line, then choose the line style and the side to shade.`,
    parts: [linePart(L, 'Boundary line: click at least two points on it'), { type: 'mc', label: 'Line style:', choices: styleChoices, answer: strict ? 1 : 0 }, { type: 'mc', label: 'Shade:', choices: shadeChoices, answer: shadeAns }],
    solution: steps.join('<br>'),
    _check: { L, op, yOp, xOp, vertical, strict, shadeAns },
  };
}

// =====================================================================
// 3. Growth Factor and Percent Change (1.7)
// =====================================================================
export const growthPercent = {
  id: 'growth-percent', course: COURSE, group: G, lesson: '1.7',
  title: 'Growth Factor and Percent Change',
  blurb: 'A 6% increase multiplies by 1.06; a 15% decrease multiplies by 0.85. Compounding repeats the multiplication.',
  levels: {
    1: { name: 'Easy', desc: 'Percent change to growth or decay factor, and back' },
    2: { name: 'Medium', desc: 'Write the model from a starting value and percent change, then estimate' },
    3: { name: 'Challenging', desc: 'Compounding periods (24% yearly vs 2% monthly), and interest on a loan' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildGrowth(level, rng); if (p) return p; }
    throw new Error('growth-percent: could not build');
  },
};
function pctChecker(target) {
  return str => {
    const s = clean(str).replace(/%/g, '');
    const r = readValue(s);
    if (r.error) return { ok: false, msg: 'Enter the percent as a number, like 13 for 13%.', format: true };
    if (near(r.value, target) || (r.decimal && Math.abs(r.value - target) <= 0.001 + 1e-9)) return { ok: true };
    if (near(r.value * 100, target)) return { ok: false, msg: 'Give the percent, not the decimal (0.13 is 13%).', format: true };
    return { ok: false };
  };
}
function moneyChecker(target) {
  return str => {
    const r = readValue(clean(str).replace(/[$,]/g, ''));
    if (r.error) return { ok: false, msg: 'Enter a dollar amount, like 1234.56.', format: true };
    if (Math.abs(r.value - target) <= 0.01 + 1e-9) return { ok: true };
    if (Math.abs(r.value - target) <= 1) return { ok: false, msg: 'Close. Keep every decimal until the end, then round to the nearest cent.', format: true };
    return { ok: false };
  };
}
const money = v => `\\$${(Math.round(v * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/,/g, '{,}')}`;
const pct = r => +(r * 100).toFixed(4);
function buildGrowth(level, rng) {
  if (level === 1) {
    const up = rng() < 0.5, r = pick(rng, [3, 4, 5, 6, 8, 12, 15, 2.5, 7.5, 20, 35]);
    const b2 = pick(rng, [0.87, 0.92, 0.75, 1.04, 1.15, 0.98, 1.3, 0.6]), up2 = b2 > 1, r2 = pct(Math.abs(b2 - 1));
    const thing = pick(rng, ['A population', 'The value of a house', 'A town\'s water use', 'The number of subscribers']);
    return {
      tag: 'convert', prompt: `(a) ${thing} ${up ? 'increases' : 'decreases'} by ${r}% each year. What is the ${up ? 'growth' : 'decay'} factor? (b) A quantity is modeled by $y = 500(${b2})^t$. By what percent does it change each year?`,
      parts: [
        { type: 'custom', label: `(a) ${up ? 'Growth' : 'Decay'} factor:`, check: valueChecker(1 + (up ? 1 : -1) * r / 100), preview: previewL, placeholder: 'e.g. 1.06', answerTex: `$${+(1 + (up ? 1 : -1) * r / 100).toFixed(4)}$` },
        { type: 'mc', label: '(b) Each year it:', choices: ['Increases', 'Decreases'], answer: up2 ? 0 : 1 },
        { type: 'custom', label: '(b) By what percent?', check: pctChecker(r2), placeholder: 'e.g. 13', answerTex: `$${r2}\\%$` },
      ],
      solution: `(a) ${up ? 'Growth' : 'Decay'} factor $= 1 ${up ? '+' : '-'} ${r / 100} = ${+(1 + (up ? 1 : -1) * r / 100).toFixed(4)}$.<br>(b) The factor ${b2} is ${up2 ? 'more' : 'less'} than 1, so it ${up2 ? 'increases' : 'decreases'}: $${up2 ? `${b2} - 1` : `1 - ${b2}`} = ${+Math.abs(b2 - 1).toFixed(4)}$, which is ${r2}% per year.`,
      _check: { r, up, b2, r2 },
    };
  }
  if (level === 2) {
    const ctx = pick(rng, [
      { what: 'A rare trading card was bought for', a: [4.5, 12, 25, 60], up: true, rs: [12, 18, 9, 15], unit: 'year', T: [10, 15, 20, 25] },
      { what: 'A new car was bought for', a: [28000, 35000, 42000], up: false, rs: [12, 15, 18], unit: 'year', T: [5, 7, 8] },
      { what: 'A classic car is worth', a: [15000, 22000, 30000], up: true, rs: [5, 6, 7.5, 4], unit: 'year', T: [8, 12, 15] },
      { what: 'A laptop was bought for', a: [1200, 900, 1500], up: false, rs: [20, 25, 30], unit: 'year', T: [3, 4, 5] },
    ]);
    const a = pick(rng, ctx.a), r = pick(rng, ctx.rs), T = pick(rng, ctx.T), b = 1 + (ctx.up ? 1 : -1) * r / 100, V = a * Math.pow(b, T);
    return {
      tag: ctx.up ? 'growth model' : 'decay model',
      prompt: `${ctx.what} $${money(a)}$, and its value ${ctx.up ? 'increases' : 'decreases'} by ${r}% each ${ctx.unit}. Write a model $V(t) = ab^t$, then estimate the value after ${T} ${ctx.unit}s (to the nearest cent).`,
      parts: [
        { type: 'number', label: '$a =$', answer: F(Math.round(a * 100), 100) },
        { type: 'custom', label: '$b =$', check: valueChecker(b), preview: previewL, placeholder: 'e.g. 1.18', answerTex: `$${+b.toFixed(4)}$` },
        { type: 'custom', label: `Value after ${T} ${ctx.unit}s ($):`, check: moneyChecker(V), placeholder: 'e.g. 285.73', answerTex: `$${money(V)}$` },
      ],
      solution: `$a$ is the starting value, $${money(a)}$. The ${ctx.up ? 'growth' : 'decay'} factor is $b = 1 ${ctx.up ? '+' : '-'} ${r / 100} = ${+b.toFixed(4)}$.<br>$V(${T}) = ${a}(${+b.toFixed(4)})^{${T}} \\approx ${money(V)}$.`,
      _check: { a, b, T, V },
    };
  }
  if (rng() < 0.5) {
    const R = pick(rng, [24, 12, 18, 36]), P = pick(rng, [1500, 2000, 800, 1200]);
    const opts = [{ n: 1, label: `${R}% annually`, per: R }, { n: 4, label: `${R / 4}% quarterly`, per: R / 4 }, { n: 12, label: `${R / 12}% monthly`, per: R / 12 }];
    const bal = o => P * Math.pow(1 + o.per / 100, o.n);
    const ask = pick(rng, opts);
    return {
      tag: 'compounding periods', prompt: `You charge a $${money(P)}$ purchase to a credit card and make no payments for one year. The card could charge ${opts.map(o => o.label).join(', ')}. (a) What is the balance after 12 months with the ${ask.label} option? (b) Which option costs the most?`,
      parts: [
        { type: 'custom', label: `(a) Balance with ${ask.label} ($):`, check: moneyChecker(bal(ask)), placeholder: 'e.g. 1902.36', answerTex: `$${money(bal(ask))}$` },
        { type: 'mc', label: '(b) The most expensive option:', choices: opts.map(o => o.label), answer: 2 },
      ],
      solution: `(a) ${ask.label} is applied ${ask.n} time${ask.n > 1 ? 's' : ''} in a year: $${P}(1 + ${ask.per / 100})^{${ask.n}} \\approx ${money(bal(ask))}$.<br>(b) Compare the yearly factors: $${opts.map(o => `(1 + ${o.per / 100})^{${o.n}} \\approx ${(Math.pow(1 + o.per / 100, o.n)).toFixed(4)}`).join(',\\ ')}$. Interest charged more often compounds on more interest, so ${opts[2].label} costs the most.`,
      _check: { P, opts: opts.map(bal), ask: bal(ask) },
    };
  }
  const P = pick(rng, [8000, 6000, 10000, 12000]), r = pick(rng, [2.75, 3.5, 4.25, 5, 6.5]), t = pick(rng, [4, 5, 6]);
  const total = P * Math.pow(1 + r / 100, t), interest = total - P, pctUp = (Math.pow(1 + r / 100, t) - 1) * 100;
  return {
    tag: 'loan interest', prompt: `A student loan of $${money(P)}$ is charged ${r}% interest compounded annually. (a) How much interest has accrued after ${t} years? (b) By what total percent has the amount owed increased? (c) A friend says it must be a $${t} \\times ${r} = ${+(t * r).toFixed(2)}\\%$ increase. Is your friend right?`,
    parts: [
      { type: 'custom', label: '(a) Interest ($):', check: moneyChecker(interest), placeholder: 'e.g. 914.57', answerTex: `$${money(interest)}$` },
      { type: 'custom', label: '(b) Total percent increase:', check: pctChecker(+pctUp.toFixed(10)), placeholder: 'e.g. 11.462', answerTex: `$\\approx ${d3(pctUp)}\\%$` },
      { type: 'mc', label: '(c) Is the friend right?', choices: ['Yes', 'No: compounding makes it more'], answer: 1 },
    ],
    solution: `(a) Amount owed: $${P}(${1 + r / 100})^{${t}} \\approx ${money(total)}$, so the interest is $${money(total)} - ${money(P)} = ${money(interest)}$.<br>(b) $(${1 + r / 100})^{${t}} - 1 \\approx ${(pctUp / 100).toFixed(5)}$, an increase of about ${d3(pctUp)}%.<br>(c) No. Each year's ${r}% is charged on a larger amount (including earlier interest), so the total is more than ${+(t * r).toFixed(2)}%.`,
    _check: { P, r, t, interest, pctUp },
  };
}

// =====================================================================
// 4. Evaluating Piecewise Functions (1.8)
// =====================================================================
export const piecewiseEval = {
  id: 'piecewise-eval', course: COURSE, group: G, lesson: '1.8',
  title: 'Evaluating Piecewise Functions',
  blurb: 'Find the piece whose condition the input satisfies, then use only that piece. Watch the boundaries.',
  levels: {
    1: { name: 'Easy', desc: 'From the equation, including inputs on the boundaries' },
    2: { name: 'Medium', desc: 'From a graph with open and closed dots' },
    3: { name: 'Challenging', desc: 'Step functions, like a parking garage, and writing the pieces from a graph' },
  },
  generate(level, rng) {
    const type = pick(rng, ['step', 'garage', 'write']);
    for (let t = 0; t < 600; t++) { const p = buildPiecewise(level, rng, type); if (p) return p; }
    throw new Error('piecewise-eval: could not build');
  },
};
const casesTex = rows => `\\begin{cases} ${rows.map(([e, c]) => `${e}, & ${c}`).join(' \\\\ ')} \\end{cases}`;
function buildPiecewise(level, rng, forced) {
  if (level === 1) {
    const b1 = randInt(rng, -4, -1), b2 = randInt(rng, 1, 4), left = rng() < 0.5;   // left: x ≤ b1 (else x < b1)
    const m = nonzero(rng, -3, 3), c = randInt(rng, -6, 8), q = randInt(rng, -5, 3), s = randInt(rng, 0, 4);
    const P1 = x => m * x + c, P2 = x => x * x + q, P3 = x => Math.sqrt(x + s);
    const c2right = rng() < 0.5;                // middle piece includes b2 or not
    const rows = [[`${m === 1 ? '' : m === -1 ? '-' : m}x${sgn(c, '')}`, `x ${left ? '\\le' : '<'} ${b1}`], [`x^2${sgn(q, '')}`, `${b1} ${left ? '<' : '\\le'} x ${c2right ? '\\le' : '<'} ${b2}`], [`\\sqrt{x${sgn(s, '')}}`, `x ${c2right ? '>' : '\\ge'} ${b2}`]];
    const f = x => (x < b1 || (x === b1 && left) ? P1(x) : x < b2 || (x === b2 && c2right) ? P2(x) : P3(x));
    const sq = [1, 2, 3, 4, 5].map(k => k * k - s).filter(x => x > b2);
    if (!sq.length) return null;
    const inputs = shuffle(rng, [b1, b2, b1 - randInt(rng, 1, 3), pick(rng, sq), randInt(rng, b1 + 1, b2 - 1)]).slice(0, 4);
    if (inputs.some(x => !Number.isInteger(f(x)))) return null;
    if (!inputs.includes(b1) && !inputs.includes(b2)) return null;
    return {
      tag: 'from the equation', prompt: `Evaluate the piecewise function $f(x) = ${casesTex(rows)}$`,
      parts: inputs.map(x => ({ type: 'number', label: `$f(${x}) =$`, answer: F(f(x)) })),
      solution: inputs.map(x => { const which = x < b1 || (x === b1 && left) ? 0 : x < b2 || (x === b2 && c2right) ? 1 : 2; return `$f(${x})$: ${x} fits $${rows[which][1]}$, so use $${rows[which][0]}$: $${f(x)}$.`; }).join('<br>'),
      _check: { f, inputs },
    };
  }
  if (level === 2) {
    const b1 = randInt(rng, -4, -1), b2 = randInt(rng, 1, 4);
    const mk = (x0, x1, e0, e1) => { const m = pick(rng, [1, -1, 2, -2, 0, 0.5, -0.5]); const y0 = randInt(rng, -6, 6); return { kind: 'line', m, x0, x1, y0, end0: e0, end1: e1 }; };
    const firstClosed = rng() < 0.5, secondClosed = rng() < 0.5;
    const pieces = [mk(-8, b1, 'arrow', firstClosed ? 'closed' : 'open'), mk(b1, b2, firstClosed ? 'open' : 'closed', secondClosed ? 'closed' : 'open'), mk(b2, 8, secondClosed ? 'open' : 'closed', 'arrow')];
    // ends must not sit on top of each other, so the graph is a function and the dots are readable
    for (const P of pieces) for (const x of [P.x0, P.x1]) { const y = pieceFn(P)(x); if (!Number.isInteger(y) || Math.abs(y) > 9) return null; }
    if (pieceFn(pieces[0])(b1) === pieceFn(pieces[1])(b1) || pieceFn(pieces[1])(b2) === pieceFn(pieces[2])(b2)) return null;
    const inputs = shuffle(rng, [b1, b2, randInt(rng, -7, b1 - 1), randInt(rng, b1 + 1, b2 - 1), randInt(rng, b2 + 1, 7)]).slice(0, 4);
    if (!inputs.includes(b1) && !inputs.includes(b2)) return null;
    const vals = inputs.map(x => evalPieces(pieces, x));
    if (vals.some(v => !Number.isInteger(v))) return null;
    return {
      tag: 'from a graph', prompt: 'The graph of $f$ is shown. Evaluate each value. A closed dot is on the graph; an open dot is not.',
      displayGraph: { window: W, pieces: pieces.map(pieceDraw) },
      parts: inputs.map((x, i) => ({ type: 'number', label: `$f(${x}) =$`, answer: F(vals[i]) })),
      solution: inputs.map((x, i) => `$f(${x}) = ${vals[i]}$${x === b1 || x === b2 ? ': at a boundary, use the closed dot' : ''}.`).join('<br>'),
      _check: { pieces, inputs, vals },
    };
  }
  const type = forced;
  if (type === 'step') {
    const start = randInt(rng, -6, -4), w = pick(rng, [3, 2]), vals = [randInt(rng, -6, -3)]; const d = pick(rng, [3, 2, -2]);
    for (let i = 1; i < 4; i++) vals.push(vals[i - 1] + d);
    const bs = [0, 1, 2, 3, 4].map(i => start + i * w);
    const rows = vals.map((v, i) => [`${v}`, `${bs[i]} \\le x < ${bs[i + 1]}`]);
    const g = x => { for (let i = 0; i < 4; i++) if (x >= bs[i] && x < bs[i + 1]) return vals[i]; return NaN; };
    const inputs = shuffle(rng, [bs[1], bs[2], bs[3], bs[0] + 0.5, bs[2] + 1]).slice(0, 4).filter(x => x < bs[4]);
    return {
      tag: 'step function', prompt: `Evaluate the step function $g(x) = ${casesTex(rows)}$`,
      parts: inputs.map(x => ({ type: 'number', label: `$g(${x}) =$`, answer: F(g(x)) })),
      solution: inputs.map(x => `$g(${x}) = ${g(x)}$${bs.includes(x) ? ` ($${x}$ is the start of a step, which is included: $\\le$)` : ''}.`).join('<br>'),
      _check: { g, inputs },
    };
  }
  if (type === 'garage') {
    const base = pick(rng, [15, 20, 25]), add = pick(rng, [5, 10]), costs = [0, 1, 2, 3].map(i => base + i * add);
    const ts = shuffle(rng, [0.5, 1, 1.75, 2, 2.5, 3, 4.25]).slice(0, 2);
    const cost = t => costs[Math.min(3, Math.floor(t))];
    return {
      tag: 'parking garage', prompt: 'A parking garage charges by the hour, as shown. How much does parking cost for each length of time?',
      visual: tableHtml([['Hours parked', '0 to < 1', '1 to < 2', '2 to < 3', '≥ 3'], ['Cost', ...costs.map(c => `$${c}`)]]),
      parts: ts.map(t => ({ type: 'number', label: `${t} hours: $`, answer: F(cost(t)) })),
      solution: ts.map(t => `${t} hours falls in "${t < 1 ? '0 to < 1' : t < 2 ? '1 to < 2' : t < 3 ? '2 to < 3' : '≥ 3'}", so it costs $${cost(t)}.${Number.isInteger(t) && t < 3 ? ` (Exactly ${t} hours is the start of that row, not the end of the row before.)` : ''}`).join('<br>'),
      _check: { costs, ts },
    };
  }
  // write the two pieces from a graph
  const b = randInt(rng, -2, 2);
  const m1 = F(nonzero(rng, -3, 3), pick(rng, [1, 1, 2])), m2 = F(nonzero(rng, -3, 3), pick(rng, [1, 2]));
  const y1 = randInt(rng, -5, 5), y2 = y1 + pick(rng, [-3, -2, 2, 3, 4]);
  const P1 = { kind: 'line', m: m1.value(), x0: b - 6, x1: b, y0: y1 - m1.value() * 6, end0: 'arrow', end1: 'open' };
  const P2 = { kind: 'line', m: m2.value(), x0: b, x1: b + 6, y0: y2, end0: 'closed', end1: 'arrow' };
  for (const P of [P1, P2]) for (const x of [P.x0, P.x1, P.x0 + 2, P.x1 - 2]) { const y = pieceFn(P)(x); if (!Number.isInteger(y) || Math.abs(y) > 9) return null; }
  const eqOf = (P) => { const f = pieceFn(P), k = f(0); return { on: [[P.x0, f(P.x0)], [P.x1, f(P.x1)], [0, k], [P.x0 + 2, f(P.x0 + 2)]], off: [0, k + 1], tex: `y = ${slopeInt(F(Math.round(P.m * 2), 2), k)}` }; };
  if (!Number.isInteger(pieceFn(P1)(0)) || !Number.isInteger(pieceFn(P2)(0))) return null;
  const E1 = eqOf(P1), E2 = eqOf(P2);
  return {
    tag: 'write the pieces', prompt: `Write an equation for each piece of the graph.`,
    displayGraph: { window: W, pieces: [pieceDraw(P1), pieceDraw(P2)] },
    parts: [
      { type: 'custom', label: `For $x < ${b}$:`, check: lineChecker(E1.on, E1.off), preview: previewL, keys: ['=', 'y', 'x', '/'], placeholder: 'e.g. y = -2x + 1', answerTex: `$${E1.tex}$` },
      { type: 'custom', label: `For $x \\ge ${b}$:`, check: lineChecker(E2.on, E2.off), preview: previewL, keys: ['=', 'y', 'x', '/'], placeholder: 'e.g. y = 2/3x - 3', answerTex: `$${E2.tex}$` },
    ],
    solution: `Left piece: slope $${m1.tex()}$ (rise over run between two grid points); extend it to the y-axis to read the y-intercept: $${E1.tex}$.<br>Right piece: slope $${m2.tex()}$: $${E2.tex}$.<br>The open dot at $x = ${b}$ belongs to the left piece's boundary and the closed dot to the right piece, so the right piece gets $x \\ge ${b}$.`,
    _check: { P1, P2, E1, E2 },
  };
}

export const UNIT1B_ACCEL = [graphLinear, graphIneq, growthPercent, piecewiseEval];
void gcd; void inSet; void pieceDomain;
