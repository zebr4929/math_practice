// Accelerated Algebra II, Summer Review (Quiz 1): factoring completely, simplifying radicals,
// and linear equations with one, no, or infinitely many solutions.
import { F, randInt, pick, nonzero, shuffle, gcd, parse, evaluate, variables, toTex } from '../../math.js?v=3.6';
import { parseL, evalL, varsL, previewL } from '../precalc/logexpr.js?v=3.6';

const COURSE = ['accel'];
const GROUP = 'Summer Review';
const clean = s => String(s).replace(/[−–]/g, '-').trim();

// =====================================================================
// 1. Factoring Completely (GCF first)
// =====================================================================
export const factorGcf = {
  id: 'factor-gcf', course: COURSE, group: GROUP, lesson: '',
  title: 'Factoring Completely',
  blurb: 'Factor out the greatest common factor first, then factor what is left.',
  levels: {
    1: { name: 'Easy', desc: 'A number GCF, like 3x² + 9x − 30' },
    2: { name: 'Medium', desc: 'An x in the GCF too, like 2x³ − 10x² − 72x' },
    3: { name: 'Challenging', desc: 'A GCF, then a special product or a leading coefficient that is not 1' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildGcf(level, rng); if (p) return p; }
    throw new Error('factor-gcf: could not build');
  },
};
// polynomial helpers: coefficient arrays, highest power first
const pmul = (A, B) => { const out = Array(A.length + B.length - 1).fill(0); A.forEach((a, i) => B.forEach((b, j) => { out[i + j] += a * b; })); return out; };
const pval = (A, x) => A.reduce((s, c) => s * x + c, 0);
function polyTexArr(A) {
  const n = A.length - 1, out = [];
  A.forEach((c, i) => {
    if (!c) return;
    const k = n - i, mag = Math.abs(c), sign = c < 0 ? '-' : '+';
    const body = (mag === 1 && k > 0 ? '' : mag) + (k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`);
    out.push(out.length ? ` ${sign} ${body}` : `${c < 0 ? '-' : ''}${body}`);
  });
  return out.join('');
}
const linTex = (p, q) => `(${p === 1 ? '' : p === -1 ? '-' : p}x ${q < 0 ? '-' : '+'} ${Math.abs(q)})`;
function completeChecker(A) {
  return str => {
    const s = clean(str);
    if (!s) return { ok: false, msg: 'Enter the factored form.', format: true };
    let tree; try { tree = parse(s); } catch { return { ok: false, msg: 'Could not read that. Example: 2x(x - 9)(x + 4)', format: true }; }
    for (const v of variables(tree)) if (v !== 'x') return { ok: false, msg: 'Use x as the variable.', format: true };
    const same = [-2.3, -0.7, 0.4, 1.9, 3.1].every(x => { const g = evaluate(tree, { x }), w = pval(A, x); return Math.abs(g - w) < 1e-7 * Math.max(1, Math.abs(w)); });
    if (!same) return { ok: false };
    // a product of a constant, powers of x, and linear factors with no common factor inside
    const factors = []; let constant = 1, ok = true;
    (function flat(n) {
      if (n.op === 'paren') return flat(n.a);
      if (n.op === '*') { flat(n.a); flat(n.b); return; }
      if (n.op === 'neg') { constant *= -1; return flat(n.a); }
      if (n.op === '^') { let e = n.b; while (e.op === 'paren') e = e.a; if (e.num !== undefined && Number.isInteger(+e.num) && +e.num >= 1) { for (let i = 0; i < +e.num; i++) flat(n.a); return; } }
      factors.push(n);
    })(tree);
    let quad = false;
    for (const n of factors) {
      const g = x => evaluate(n, { x }), f0 = g(0), f1 = g(1), f2 = g(2);
      if (Math.abs(f2 - 2 * f1 + f0) > 1e-9) { quad = true; continue; }
      const a = f1 - f0, b = f0;
      if (Math.abs(a) < 1e-12) { constant *= b; continue; }
      if (!Number.isInteger(a) || !Number.isInteger(b) || gcd(Math.abs(a), Math.abs(b)) !== 1) ok = false;
    }
    if (quad) return { ok: false, msg: 'That is equal, but it is not factored completely: a factor can still be factored.' };
    if (!ok) return { ok: false, msg: 'That is equal, but a common factor is still inside a parenthesis. Pull out the whole GCF.' };
    return { ok: true };
  };
}
function buildGcf(level, rng) {
  // GCF g·x^k times a factorable quadratic (p1 x + q1)(p2 x + q2)
  let g = pick(rng, [2, 3, 4, 5, 6]), k = 0, p1 = 1, q1, p2 = 1, q2, kind = 'trinomial';
  if (level === 1) { q1 = nonzero(rng, -9, 9); q2 = nonzero(rng, -9, 9); if (q1 === -q2) return null; }
  else if (level === 2) {
    k = 1; g = pick(rng, [1, 2, 3, 4, 5, -1, -2]);
    if (rng() < 0.3) { const r = randInt(rng, 2, 9); q1 = r; q2 = -r; kind = 'difference of squares'; }
    else { q1 = nonzero(rng, -9, 9); q2 = nonzero(rng, -9, 9); if (q1 === -q2) return null; }
  } else {
    k = pick(rng, [0, 1, 1, 2]); g = pick(rng, [2, 3, 4, 5, -2, -3]);
    const type = pick(rng, ['leading', 'leading', 'squares', 'perfect']);
    if (type === 'squares') { p1 = p2 = pick(rng, [2, 3, 4, 5]); q1 = pick(rng, [1, 3, 5, 7].filter(v => gcd(v, p1) === 1)); q2 = -q1; kind = 'difference of squares'; }
    else if (type === 'perfect') { p1 = p2 = pick(rng, [1, 2, 3]); q1 = q2 = nonzero(rng, -5, 5); if (gcd(Math.abs(q1), p1) !== 1) return null; kind = 'perfect square'; }
    else { p1 = pick(rng, [2, 3, 5]); q1 = nonzero(rng, -7, 7); q2 = nonzero(rng, -7, 7); if (gcd(Math.abs(q1), p1) !== 1) return null; kind = 'leading coefficient'; }
  }
  const quad = pmul([p1, q1], [p2, q2]);
  if (gcd(gcd(Math.abs(quad[0]), Math.abs(quad[1])), Math.abs(quad[2])) !== 1) return null;
  const A = pmul([g], quad).concat(Array(k).fill(0));
  if (A.some(c => Math.abs(c) > 300)) return null;
  const gT = `${g === 1 ? '' : g === -1 ? '-' : g}${k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`}`;
  const facT = p1 === p2 && q1 === q2 ? `${linTex(p1, q1)}^{2}` : `${linTex(p1, q1)}${linTex(p2, q2)}`;
  const steps = [
    `GCF: every term has a factor of $${gT || '1'}$${g < 0 ? ' (factoring out a negative keeps the leading term positive inside)' : ''}. Pull it out: $${polyTexArr(A)} = ${gT}\\left(${polyTexArr(quad)}\\right)$.`,
    kind === 'difference of squares' ? `The inside is a difference of squares: $${polyTexArr(quad)} = ${facT}$.`
      : kind === 'perfect square' ? `The inside is a perfect square trinomial: $${polyTexArr(quad)} = ${facT}$.`
      : `Factor the inside: $${polyTexArr(quad)} = ${facT}$.`,
    `Answer: $${gT}${facT}$.`,
  ];
  return {
    tag: `${level === 1 ? 'number GCF' : k ? 'GCF with x' : 'number GCF'}, ${kind}`,
    prompt: `Factor completely: $\\;${polyTexArr(A)}$`,
    parts: [{ type: 'custom', label: 'Factored form:', check: completeChecker(A), preview: s => { try { return toTex(parse(clean(s))); } catch { return null; } }, keys: ['(', ')', '^2'], placeholder: 'e.g. 2x(x - 9)(x + 4)', answerTex: `$${gT}${facT}$`, help: 'Type a product, like 3(x + 5)(x - 2). Pull the whole GCF out front.' }],
    solution: steps.join('<br>'),
    _check: { A },
  };
}

// =====================================================================
// 2. Simplifying Radicals
// =====================================================================
export const simplifyRadicals = {
  id: 'simplify-radicals-accel', course: COURSE, group: GROUP, lesson: '',
  title: 'Simplifying Radicals',
  blurb: 'Pull every perfect square (or perfect cube) out of the radical.',
  levels: {
    1: { name: 'Easy', desc: 'Numbers, like −5√32' },
    2: { name: 'Medium', desc: 'Square roots with variables, like √(24x⁷y⁹z²⁰)' },
    3: { name: 'Challenging', desc: 'Cube roots, like ∛(8x⁹y²¹) or ∛(54x⁷y⁵)' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildRadical(level, rng); if (p) return p; }
    throw new Error('simplify-radicals: could not build');
  },
};
const FREE2 = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15];
const FREE3 = [2, 3, 4, 5, 6, 7, 9, 10, 12];
const rootT = (n, inside) => (n === 2 ? `\\sqrt{${inside}}` : `\\sqrt[3]{${inside}}`);
const vpow = (v, e) => (e === 0 ? '' : e === 1 ? v : `${v}^{${e}}`);
const expNum = b => { while (b && b.op === 'paren') b = b.a; return b && b.num !== undefined ? +b.num : undefined; };
function radicalIssue(tree, n) {
  // [neg] (numbers, variables, var^k) times at most one root of (number, variables with small exponents)
  let roots = 0, issue = '';
  const out = new Map(); let outNums = 0;
  const inside = (m, seen, nums) => {
    if (m.op === 'paren') return inside(m.a, seen, nums);
    if (m.op === '*') { inside(m.a, seen, nums); inside(m.b, seen, nums); return; }
    if (m.num !== undefined) { nums.push(+m.num); return; }
    if (m.v) { seen.set(m.v, (seen.get(m.v) || 0) + 1); return; }
    if (m.op === '^' && m.a.v && expNum(m.b) !== undefined) { const e = expNum(m.b); if (!Number.isInteger(e) || e >= n) issue = `A variable inside the radical still has a power of ${n} or more: pull it out.`; seen.set(m.a.v, (seen.get(m.a.v) || 0) + 1); return; }
    issue = 'Write the inside of the radical as one simplified product.';
  };
  const walk = m => {
    if (issue) return;
    if (m.op === 'paren') return walk(m.a);
    if (m.op === 'neg') return walk(m.a);
    if (m.op === '*') { walk(m.a); walk(m.b); return; }
    if (m.num !== undefined) { outNums++; return; }
    if (m.v) { out.set(m.v, (out.get(m.v) || 0) + 1); return; }
    if (m.op === '^' && m.a.v && Number.isInteger(expNum(m.b)) && expNum(m.b) > 0) { out.set(m.a.v, (out.get(m.a.v) || 0) + 1); return; }
    if (m.fn === 'sqrt' || m.fn === 'cbrt') {
      roots++;
      if ((m.fn === 'sqrt') !== (n === 2)) { issue = n === 2 ? 'Keep it as a square root.' : 'Keep it as a cube root.'; return; }
      const seen = new Map(), nums = []; inside(m.arg, seen, nums);
      if (issue) return;
      if ([...seen.values()].some(c => c > 1)) { issue = 'Combine the variables inside the radical.'; return; }
      if (nums.length > 1) { issue = 'Multiply the numbers inside the radical.'; return; }
      const N = nums[0] ?? 1;
      for (let k = 2; Math.pow(k, n) <= N; k++) if (N % Math.pow(k, n) === 0) { issue = `${N} still has a perfect ${n === 2 ? 'square' : 'cube'} factor (${Math.pow(k, n)}): pull it out.`; return; }
      if (N === 1 && !seen.size) issue = 'Leave out a radical of 1.';
      return;
    }
    issue = 'Write it as a number and variables times one radical, like 2x^3√(6x).';
  };
  walk(tree);
  if (issue) return issue;
  if (roots > 1) return 'Combine everything into one radical.';
  if (outNums > 1) return 'Multiply the numbers in front together.';
  if ([...out.values()].some(c => c > 1)) return 'Combine the variables in front.';
  return '';
}
function radChecker(truth, vars, n) {
  const envs = [[1.3, 0.7, 1.6], [2.1, 1.4, 0.9], [0.6, 2.3, 1.2]].map(r => Object.fromEntries(vars.map((v, i) => [v, r[i]])));
  return str => {
    const s = clean(str);
    if (!s) return { ok: false, msg: 'Enter your answer.', format: true };
    let tree; try { tree = parseL(s); } catch { return { ok: false, msg: `Could not read that. Examples: -20sqrt(2), 2x^3y√(6xy)${n === 3 ? ', 3x^2cbrt(2x)' : ''}`, format: true }; }
    for (const v of varsL(tree)) if (!vars.includes(v)) return { ok: false, msg: vars.length ? `Use only ${vars.join(', ')}.` : 'Your answer should not have variables.', format: true };
    const same = envs.every(env => { let g; try { g = evalL(tree, env); } catch { return false; } const w = truth(env); return isFinite(g) && Math.abs(g - w) < 1e-8 * Math.max(1, Math.abs(w)); });
    if (!same) return { ok: false };
    const why = radicalIssue(tree, n);
    if (why) return { ok: false, msg: 'That is equal, but not fully simplified. ' + why };
    return { ok: true };
  };
}
function buildRadical(level, rng) {
  const n = level === 3 ? 3 : 2;
  const k = level === 3 ? pick(rng, [1, 2, 2, 3]) : pick(rng, [2, 3, 4, 5, 6]);
  const m = level === 3 ? pick(rng, [1, 2, 3, 4, 5, 9]) : pick(rng, FREE2);
  const N = Math.pow(k, n) * m;
  if (N === 1 || (level === 3 && k === 1 && m === 1)) return null;
  const c = level === 1 ? pick(rng, [1, 1, 2, 3, -1, -5, -2, 4]) : level === 2 ? pick(rng, [1, 1, 1, 2, -3]) : pick(rng, [1, 1, 1, 2, -1]);
  const vars = level === 1 ? [] : pick(rng, [['x', 'y'], ['x', 'y', 'z'], ['a', 'b'], ['m', 'n']]);
  const exps = vars.map(() => randInt(rng, 1, level === 3 ? 22 : 21));
  if (level > 1 && exps.every(e => e % n === 0) && m === 1) return null;
  const outCoef = c * k, inNum = m;
  const outVars = vars.map((v, i) => vpow(v, Math.floor(exps[i] / n))).join('');
  const inVars = vars.map((v, i) => vpow(v, exps[i] % n)).join('');
  const insideT = `${inNum === 1 && inVars ? '' : inNum}${inVars}`;
  const coefT = outCoef === 1 && (outVars || insideT !== '1') ? '' : outCoef === -1 && (outVars || insideT !== '1') ? '-' : String(outCoef);
  const ans = `${coefT}${outVars}${insideT === '1' ? '' : rootT(n, insideT)}` || '1';
  const givenInside = `${N}${vars.map((v, i) => vpow(v, exps[i])).join('')}`;
  const given = `${c === 1 ? '' : c === -1 ? '-' : c}${rootT(n, givenInside)}`;
  const truth = env => c * Math.pow(N * vars.reduce((s, v, i) => s * Math.pow(env[v], exps[i]), 1), 1 / n);
  const word = n === 2 ? 'square' : 'cube';
  const steps = [`Largest perfect ${word} factor of ${N}: $${N} = ${Math.pow(k, n)}\\cdot ${m}$, so $${rootT(n, `${N}`)} = ${k}${m === 1 ? '' : rootT(n, `${m}`)}$.`];
  if (vars.length) steps.push(`For each variable, divide the exponent by ${n}: the quotient comes out, the remainder stays in. ${vars.map((v, i) => `$${vpow(v, exps[i])}$: $${exps[i]} = ${n}\\cdot ${Math.floor(exps[i] / n)} + ${exps[i] % n}$`).join('; ')}.`);
  if (c !== 1) steps.push(`Multiply by the ${c} in front: $${c}\\cdot ${k} = ${outCoef}$.`);
  steps.push(`Answer: $${ans}$.`);
  return {
    tag: level === 1 ? 'numbers' : level === 2 ? `square root, ${vars.length} variables` : 'cube root',
    prompt: `Simplify completely.${vars.length ? ' Assume all variables are positive.' : ''} $\\;${given}$`,
    parts: [{ type: 'custom', label: 'Simplified:', check: radChecker(truth, vars, n), preview: previewL, keys: n === 2 ? ['√', '(', ')', '^'] : ['cbrt(', '(', ')', '^'], placeholder: n === 2 ? 'e.g. 2x^3y√(6xy)' : 'e.g. 3x^2cbrt(2x)', answerTex: `$${ans}$`, help: n === 2 ? 'Type √ or sqrt, like -20sqrt(2) or 2x^3y√(6xy).' : 'Type a cube root as cbrt( ), like 3x^2cbrt(2xy).' }],
    solution: steps.join('<br>'),
    _check: { truth, vars, N, exps, c, n, ans },
  };
}

// =====================================================================
// 3. Linear Equations with No Solution or Infinitely Many
// =====================================================================
export const linearSolutions = {
  id: 'linear-solutions', course: COURSE, group: GROUP, lesson: '',
  title: 'Linear Equations with No Solution or Infinitely Many',
  blurb: 'Simplify both sides. Same x-terms and same constants: infinitely many. Same x-terms, different constants: no solution.',
  levels: {
    1: { name: 'Easy', desc: 'Already simplified, like 3x + 5 = 3x − 2' },
    2: { name: 'Medium', desc: 'Distribute first, like 4(x − 3) + 2 = 4x − 10' },
    3: { name: 'Challenging', desc: 'Find the constant, like 2x − 16 = a(32 − 4x) with infinitely many solutions' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildLinear(level, rng); if (p) return p; }
    throw new Error('linear-solutions: could not build');
  },
};
const KINDS = ['Exactly one solution', 'No solution', 'Infinitely many solutions'];
const sideTex = (a, b) => (a === 0 ? `${b}` : `${a === 1 ? '' : a === -1 ? '-' : a}x${b ? ` ${b < 0 ? '-' : '+'} ${Math.abs(b)}` : ''}`);
function buildLinear(level, rng) {
  if (level < 3) {
    const kind = pick(rng, [0, 1, 2]);
    const a = nonzero(rng, -7, 7), b = randInt(rng, -12, 12);
    const c = kind === 0 ? a + nonzero(rng, -4, 4) : a;
    const d = kind === 2 ? b : kind === 1 ? b + nonzero(rng, -9, 9) : randInt(rng, -12, 12);
    if (kind === 0 && c === 0) return null;
    let L, R, steps = [];
    if (level === 1) { L = sideTex(a, b); R = sideTex(c, d); }
    else {
      // left = p(qx + r) + s with p·q = a, p·r + s = b
      const p = pick(rng, [2, 3, 4, 5, -2, -3]); if (a % p) return null;
      const q = a / p, r = nonzero(rng, -6, 6), s = b - p * r;
      L = `${p}(${sideTex(q, r)})${s ? ` ${s < 0 ? '-' : '+'} ${Math.abs(s)}` : ''}`; R = sideTex(c, d);
      steps.push(`Distribute: $${L} = ${sideTex(a, b)}$.`);
    }
    steps.push(`Compare: $${sideTex(a, b)} = ${sideTex(c, d)}$.`);
    if (kind === 0) steps.push(`The x-terms are different, so there is exactly one solution: $${a - c}x = ${d - b}$, so $x = ${F(d - b, a - c).tex()}$.`);
    else if (kind === 1) steps.push(`The x-terms match but the constants do not (${b} and ${d}). Subtracting $${sideTex(a, 0)}$ leaves $${b} = ${d}$, which is false: no solution.`);
    else steps.push(`Both sides are exactly the same, so every x works: infinitely many solutions.`);
    const parts = [{ type: 'mc', label: 'The equation has:', choices: KINDS, answer: kind }];
    if (kind === 0) parts.push({ type: 'number', label: 'If there is exactly one solution, $x =$', answer: F(d - b, a - c) });
    return { tag: KINDS[kind].toLowerCase(), prompt: `How many solutions does the equation have? $\\;${L} = ${R}$`, parts, solution: steps.join('<br>'), _check: { a, b, c, d, kind } };
  }
  if (rng() < 0.6) {
    // m x + n = a (p x + q), infinitely many: a = m/p = n/q
    const p = pick(rng, [2, 3, 4, -4, -2, 5]), q = nonzero(rng, -32, 32), A = pick(rng, [F(1, 2), F(-1, 2), F(2), F(-3), F(1, 4), F(3, 2), F(-1, 3)]);
    const m = A.mul(p), n = A.mul(q);
    if (!m.isInt() || !n.isInt() || n.isZero()) return null;
    const right = rng() < 0.5 ? `a(${sideTex(p, q)})` : `a(${q} ${p < 0 ? '-' : '+'} ${Math.abs(p) === 1 ? '' : Math.abs(p)}x)`;
    return {
      tag: 'find a, infinitely many',
      prompt: `In the equation $${sideTex(m.n, n.n)} = ${right}$, $a$ is a constant. If the equation has infinitely many solutions, what is the value of $a$?`,
      parts: [{ type: 'number', label: '$a =$', answer: A }],
      solution: `Infinitely many solutions means both sides are the same expression. Distribute: the right side is $${A.eq(1) ? '' : 'a\\cdot '}${p}x + a\\cdot ${q}$ with $a$ in each term.<br>Match the x-terms: $${p}a = ${m.n}$, so $a = ${A.tex()}$. Check the constants: $${q}\\cdot\\left(${A.tex()}\\right) = ${n.n}$. ✓`,
      _check: { m: m.n, n: n.n, p, q, A: A.value() },
    };
  }
  // a x + b = c x + d with no solution: a = c
  const c = nonzero(rng, -9, 9), b = randInt(rng, -12, 12), d = b + nonzero(rng, -9, 9), p = pick(rng, [1, 2, 3]);
  const R = p === 1 ? sideTex(c, d) : `${p}(${sideTex(c, d)})`;
  const C = c * p, D = d * p;
  if (D === b || b === 0) return null;
  return {
    tag: 'find a, no solution',
    prompt: `In the equation $ax ${b < 0 ? '-' : '+'} ${Math.abs(b)} = ${R}$, $a$ is a constant. If the equation has no solution, what is the value of $a$?`,
    parts: [{ type: 'number', label: '$a =$', answer: F(C) }],
    solution: `${p === 1 ? '' : `Distribute: the right side is $${sideTex(C, D)}$. `}No solution means the x-terms match but the constants do not. So $a = ${C}$, and the constants ${b} and ${D} are different. ✓`,
    _check: { b, C, D },
  };
}

export const SUMMER_ACCEL = [factorGcf, simplifyRadicals, linearSolutions];
void shuffle;
