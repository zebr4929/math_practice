// Accelerated Algebra II, Unit 3 - Logarithms.
//  1. Logarithmic form to exponential form (3.5)
//  2. Exponential form to logarithmic form (3.5)
//  3. Evaluating logarithms without a calculator (3.5)
//  4. Logarithmic word problems
import { F, randInt, pick, shuffle } from '../../math.js?v=3.6';
import { parseL, evalL, varsL, stripL, logsIn, previewL, readValue } from '../precalc/logexpr.js?v=3.6';

const COURSE = ['accel'];
const G = 'Unit 3 - Logarithms';
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const clean = s => String(s).replace(/[−–—]/g, '-').trim();

// tex helpers. A statement is { b, c, a }: b^c = a, log_b a = c. Each piece has tex and typed text.
const logT = (b, a) => (b.t === '10' ? `\\log ${a.wrap ? `\\left(${a.t}\\right)` : a.t}` : b.t === 'e' ? `\\ln ${a.wrap ? `\\left(${a.t}\\right)` : a.t}` : `\\log_{${b.t}} ${a.wrap ? `\\left(${a.t}\\right)` : a.t}`);
const powT = (b, c) => `${b.t}^{${c.t}}`;
const P = (t, s, wrap = false) => ({ t, s, wrap });        // tex, typed string (for checking), needs parentheses in a log
const num = n => P(String(n), String(n));
const frac = (n, d) => P(`${n < 0 ? '-' : ''}\\frac{${Math.abs(n)}}{${d}}`, `(${n}/${d})`);

// random positive values for the letters, to compare expressions
const ENVS = [{ x: 2.3, y: 5.7, t: 1.4, b: 3.1, r: 2.6 }, { x: 4.1, y: 2.2, t: 0.6, b: 5.3, r: 1.7 }, { x: 1.7, y: 9.4, t: 2.9, b: 2.4, r: 3.8 }];
function same(tree, str) {
  let other; try { other = parseL(str); } catch { return false; }
  return ENVS.every(env => { try { const u = evalL(tree, env), w = evalL(other, env); return Number.isFinite(u) && near(u, w, 1e-9); } catch { return false; } });
}
function sides(str) {
  const s = clean(str);
  const k = s.split('=');
  if (k.length !== 2 || !k[0].trim() || !k[1].trim()) return { error: 'Type a whole equation with one equals sign, like 2^3 = 8.' };
  try { return { L: parseL(k[0]), R: parseL(k[1]) }; } catch { return { error: 'Could not read that. Examples: 3^(-2) = 1/9, log_3(81) = 4, ln(y) = 2t' }; }
}
const baseTree = n => (n.base ? stripL(n.base) : { num: '10' });
const isPow = n => stripL(n).op === '^';

// exponential form wanted: one side is base^exponent, the other the result; no logs
function expChecker(S) {
  return str => {
    const r = sides(str); if (r.error) return { ok: false, msg: r.error, format: true };
    if (logsIn(r.L).length || logsIn(r.R).length) return { ok: false, msg: 'Exponential form has no log in it. Write it as base^exponent = number.', format: true };
    for (const [pw, other] of [[r.L, r.R], [r.R, r.L]]) {
      if (!isPow(pw)) continue;
      const p = stripL(pw);
      if (same(p.a, S.b.s) && same(p.b, S.c.s) && same(other, S.a.s)) return { ok: true };
    }
    if (!isPow(r.L) && !isPow(r.R)) return { ok: false, msg: 'Write one side as a power, like 3^4. Put an exponent with more than one piece in parentheses, like e^(2t).', format: true };
    return { ok: false };
  };
}
// log form wanted: one side is a single log, the other its value
function logChecker(S) {
  return str => {
    const r = sides(str); if (r.error) return { ok: false, msg: r.error, format: true };
    for (const [lg, other] of [[r.L, r.R], [r.R, r.L]]) {
      const n = stripL(lg);
      if (n.fn !== 'log' || logsIn(other).length) continue;
      if (same(baseTree(n), S.b.s) && same(n.arg, S.a.s) && same(other, S.c.s)) return { ok: true };
      return { ok: false };
    }
    return { ok: false, msg: 'Logarithmic form has one log on one side, like log_3(81) = 4 or ln(y) = 2t.', format: true };
  };
}
const EXP_KEYS = ['^', '(', ')', '/', 'e', '='];
const LOG_KEYS = ['log_', 'log', 'ln', '(', ')', '/', '='];

// ---------------------------------------------------------------------
// statements for the two conversion skills
// ---------------------------------------------------------------------
function statement(level, rng, dir) {
  if (level === 1) {
    if (rng() < 0.2) { const n = randInt(rng, 2, 5); return { b: num(10), c: num(n), a: num(10 ** n), kind: 'common' }; }
    const b = pick(rng, [2, 3, 4, 5, 6, 7]), n = randInt(rng, 2, b === 2 ? 6 : b <= 4 ? 4 : 3);
    return { b: num(b), c: num(n), a: num(b ** n), kind: 'whole' };
  }
  if (level === 2) {
    const kind = pick(rng, ['neg', 'neg', 'unit', 'unit', 'zero', 'common', 'natural', 'natural']);
    switch (kind) {
      case 'neg': { const b = pick(rng, [2, 3, 4, 5, 6]), n = randInt(rng, 1, b === 2 ? 5 : 3); return { b: num(b), c: num(-n), a: frac(1, b ** n), kind }; }
      case 'unit': { const [base, root, sign] = pick(rng, [[4, 2, 1], [9, 3, 1], [25, 5, 1], [8, 2, 1], [27, 3, 1], [16, 2, 1], [36, 6, 1], [49, 7, 1], [4, 2, -1], [9, 3, -1], [8, 2, -1], [125, 5, 1]]);
        const p = Math.round(Math.log(base) / Math.log(root)); return { b: num(base), c: frac(sign, p), a: sign > 0 ? num(root) : frac(1, root), kind }; }
      case 'zero': { const b = pick(rng, [3, 5, 7, 12]); return { b: num(b), c: num(0), a: num(1), kind }; }
      case 'common': { const sg = pick(rng, [1, -1]), n = randInt(rng, sg > 0 ? 2 : 1, 4) * sg; return { b: num(10), c: num(n), a: n > 0 ? num(10 ** n) : P(String(10 ** n), String(10 ** n)), kind }; }
      default: { const n = randInt(rng, 2, 6), v = pick(rng, ['x', 'y']); return { b: P('e', 'e'), c: num(n), a: P(v, v), kind }; }
    }
  }
  // Challenging: letters
  const opts = dir === 'toExp'
    ? ['unknownBase', 'shiftArg', 'naturalExpr', 'commonExpr', 'fracExp']
    : ['commonVar', 'naturalVar', 'periodExp', 'unknownBase', 'naturalShift'];
  const kind = pick(rng, opts);
  switch (kind) {
    case 'unknownBase': { const [k, n] = pick(rng, [[49, 2], [64, 3], [81, 4], [125, 3], [36, 2], [32, 5]]); const v = pick(rng, ['b', 'x']); return { b: P(v, v), c: num(n), a: num(k), kind }; }
    case 'shiftArg': { const c = randInt(rng, 2, 9), n = randInt(rng, 2, 4), b = pick(rng, ['x', 'b']); return { b: P(b, b), c: num(n), a: P(`y + ${c}`, `(y + ${c})`, true), kind }; }
    case 'naturalExpr': { const k = randInt(rng, 2, 5), m = randInt(rng, 2, 4); return { b: P('e', 'e'), c: P(`${m}t`, `(${m}t)`), a: P(`${k}x`, `(${k}x)`, true), kind }; }
    case 'commonExpr': { const k = randInt(rng, 2, 6), n = randInt(rng, 2, 4); return { b: num(10), c: num(n), a: P(`${k}y`, `(${k}y)`, true), kind }; }
    case 'fracExp': { const [b, n, d] = pick(rng, [[4, 3, 2], [8, 2, 3], [9, 5, 2], [27, 4, 3], [16, 3, 4]]); return { b: num(b), c: frac(n, d), a: P('x', 'x'), kind }; }
    case 'commonVar': { const k = pick(rng, [7, 3, 15, 40, 2]); return { b: num(10), c: P('x', 'x'), a: num(k), kind }; }
    case 'naturalVar': { const m = randInt(rng, 2, 5); return { b: P('e', 'e'), c: P(`${m}t`, `(${m}t)`), a: P('y', 'y'), kind }; }
    case 'periodExp': { const [b, d] = pick(rng, [[2, 4], [3, 5], [2, 3], [5, 2]]); const half = b === 2 && rng() < 0.5; return { b: half ? frac(1, 2) : num(b), c: P(`\\frac{t}{${d}}`, `(t/${d})`), a: P('y', 'y'), kind: half ? 'halfLife' : kind }; }
    default: { const c = randInt(rng, 1, 4); return { b: P('e', 'e'), c: P(`x + ${c}`, `(x + ${c})`), a: num(pick(rng, [5, 8, 12, 20])), kind }; }
  }
}
const baseNote = S => (S.b.t === '10' ? ' A log with no base written is base 10 (a common log).' : S.b.t === 'e' ? ' $\\ln$ is the natural log, base $e$.' : '');
const powTex = S => `${S.b.t.includes('frac') ? `\\left(${S.b.t}\\right)` : S.b.t}^{${S.c.t}}`;

export const logToExp = {
  id: 'log-to-exp-accel', course: COURSE, group: G, lesson: '3.5',
  title: 'Converting from Logarithmic Form to Exponential Form',
  blurb: 'log_b a = c means b^c = a. The base of the log is the base of the power.',
  levels: {
    1: { name: 'Easy', desc: 'Whole-number answers, like log₂ 8 = 3' },
    2: { name: 'Medium', desc: 'Negative and fractional answers, common logs and ln, like log₃(1/9) = −2 or ln x = 4' },
    3: { name: 'Challenging', desc: 'Letters in the base, argument or answer, like log_b 49 = 2 or ln(3x) = 2t' },
  },
  generate(level, rng) {
    for (let t = 0; t < 300; t++) {
      const S = statement(level, rng, 'toExp');
      if (S.b.t === 'e' && S.kind === 'unknownBase') continue;
      const flip = rng() < 0.25;
      const given = flip ? `${S.c.t} = ${logT(S.b, S.a)}` : `${logT(S.b, S.a)} = ${S.c.t}`;
      const ans = `${powTex(S)} = ${S.a.t}`;
      return {
        tag: S.kind, prompt: `Rewrite in exponential form: $\\;${given}$`,
        parts: [{ type: 'custom', label: 'Exponential form:', check: expChecker(S), preview: previewL, keys: EXP_KEYS, placeholder: 'e.g. 3^(-2) = 1/9', answerTex: `$${ans}$`, help: 'Type the whole equation. Put a negative, fractional or multi-part exponent in parentheses, like 2^(-3) or e^(2t).' }],
        solution: `$\\log_b a = c$ means $b^{c} = a$: the base stays the base, and the value of the log becomes the exponent.${baseNote(S)}<br>Base $${S.b.t}$, exponent $${S.c.t}$, result $${S.a.t}$: $${ans}$.`,
        _check: { S, dir: 'toExp' },
      };
    }
    throw new Error('log-to-exp-accel: could not build');
  },
};

export const expToLog = {
  id: 'exp-to-log-accel', course: COURSE, group: G, lesson: '3.5',
  title: 'Converting from Exponential Form to Logarithmic Form',
  blurb: 'b^c = a means log_b a = c. The log gives back the exponent.',
  levels: {
    1: { name: 'Easy', desc: 'Whole numbers, like 3⁴ = 81' },
    2: { name: 'Medium', desc: 'Negative and fractional exponents, base 10 and base e, like 5⁻² = 1/25 or e⁴ = y' },
    3: { name: 'Challenging', desc: 'Letters in the exponent, like 10ˣ = 7, e^(3t) = y or (1/2)^(t/4) = y' },
  },
  generate(level, rng) {
    for (let t = 0; t < 300; t++) {
      const S = statement(level, rng, 'toLog');
      const flip = rng() < 0.25;
      const given = flip ? `${S.a.t} = ${powTex(S)}` : `${powTex(S)} = ${S.a.t}`;
      const logPart = S.b.t.includes('frac') ? `\\log_{\\frac{1}{2}} ${S.a.t}` : logT(S.b, S.a);
      const ans = `${logPart} = ${S.c.t}`;
      return {
        tag: S.kind, prompt: `Rewrite in logarithmic form: $\\;${given}$`,
        parts: [{ type: 'custom', label: 'Logarithmic form:', check: logChecker(S), preview: previewL, keys: LOG_KEYS, placeholder: 'e.g. log_3(81) = 4', answerTex: `$${ans}$`, help: 'Type log_b(a) for a base b, log(a) for base 10 and ln(a) for base e. For a base like 1/2, type log_(1/2)(y).' }],
        solution: `$b^{c} = a$ means $\\log_b a = c$: the base of the power is the base of the log, and the exponent is the value of the log.${S.b.t === '10' ? ' With base 10, write $\\log$ with no base.' : S.b.t === 'e' ? ' With base $e$, write $\\ln$.' : ''}<br>Base $${S.b.t}$, exponent $${S.c.t}$, result $${S.a.t}$: $${ans}$.`,
        _check: { S, dir: 'toLog' },
      };
    }
    throw new Error('exp-to-log-accel: could not build');
  },
};

// ---------------------------------------------------------------------
// 3. Evaluating logarithms without a calculator
// ---------------------------------------------------------------------
export const logEvalAccel = {
  id: 'log-evaluate-accel', course: COURSE, group: G, lesson: '3.5',
  title: 'Evaluating Logarithms Without a Calculator',
  blurb: 'Ask: what power of the base gives this number? Rewrite both as powers of the same number if you need to.',
  levels: {
    1: { name: 'Easy', desc: 'Whole-number answers, like log₂ 8, log 100 or ln e³' },
    2: { name: 'Medium', desc: 'Negative answers and fractions like ½ or ⅓, like log₃(1/9) or log₈ 2' },
    3: { name: 'Challenging', desc: 'Fractions that are not 1 over a number, often negative, like log₁₆(1/8) = −¾' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) {
      const items = [evalItem(level, rng), evalItem(level, rng), evalItem(level, rng)];
      if (items.some(x => !x) || new Set(items.map(i => i.tex)).size < 3) continue;
      return {
        tag: level === 1 ? 'whole numbers' : level === 2 ? 'negatives and unit fractions' : 'general fractions',
        prompt: 'Evaluate without a calculator.',
        parts: items.map(it => ({ type: 'number', label: `$${it.tex} =$`, answer: it.ans })),
        solution: items.map(it => `$${it.tex}$: ${it.why}`).join('<br>'),
        _check: { items: items.map(it => ({ tex: it.tex, ans: it.ans.value(), base: it.base, arg: it.arg })) },
      };
    }
    throw new Error('log-evaluate-accel: could not build');
  },
};
// a number c^k written as tex (k a Frac); roots only for k = ±1/2
function argTex(c, k) {
  if (c === 'e') {
    if (k.isInt()) return k.n === 0 ? '1' : k.n === 1 ? 'e' : k.n > 0 ? `e^{${k.n}}` : `\\frac{1}{${k.n === -1 ? 'e' : `e^{${-k.n}}`}}`;
    if (k.d === 2 && Math.abs(k.n) === 1) return k.n > 0 ? '\\sqrt{e}' : '\\frac{1}{\\sqrt{e}}';
    if (k.d === 3 && k.n > 0) return `\\sqrt[3]{${k.n === 1 ? 'e' : `e^{${k.n}}`}}`;
    return null;
  }
  if (k.isInt()) { if (k.n >= 0) return String(c ** k.n); return c === 10 && rng0() ? String(10 ** k.n) : `\\frac{1}{${c ** -k.n}}`; }
  if (k.d === 2 && Math.abs(k.n) === 1) return k.n > 0 ? `\\sqrt{${c}}` : `\\frac{1}{\\sqrt{${c}}}`;
  return null;
}
let rngRef = null; const rng0 = () => (rngRef ? rngRef() < 0.5 : false);
const headT = b => (b === 10 ? '\\log' : b === 'e' ? '\\ln' : `\\log_{${b}}`);
function evalItem(level, rng) {
  rngRef = rng;
  if (level === 1) {
    const r = rng();
    if (r < 0.15) { const b = pick(rng, [4, 7, 9, 12]); const one = rng() < 0.5; return mk(b, one ? '1' : String(b), F(one ? 0 : 1), one ? `Any base to the power 0 is 1, so the answer is $0$.` : `$${b}^1 = ${b}$, so the answer is $1$.`); }
    const b = pick(rng, [2, 3, 4, 5, 6, 10, 10, 'e']);
    const n = b === 'e' ? randInt(rng, 2, 6) : randInt(rng, 2, b === 2 ? 6 : b <= 5 ? 4 : b === 10 ? 5 : 3);
    const arg = argTex(b, F(n));
    return mk(b, arg, F(n), `${lead(b)}$${b}^{${n}} = ${arg}$, so the answer is $${n}$.`);
  }
  if (level === 2) {
    if (rng() < 0.45) {                            // negative whole-number answer
      const b = pick(rng, [2, 3, 4, 5, 6, 10, 'e']), n = -randInt(rng, 1, b === 2 ? 5 : b === 10 ? 4 : 3);
      const arg = argTex(b, F(n));
      return mk(b, arg, F(n), `${lead(b)}$${b}^{${n}} = \\frac{1}{${b === 'e' ? (n === -1 ? 'e' : `e^{${-n}}`) : b ** -n}} = ${arg}$, so the answer is $${n}$. A negative exponent makes a reciprocal.`);
    }
    // base c^p, argument c^(±1): answer ±1/p ; or ln √e, log √10
    if (rng() < 0.2) { const b = pick(rng, [10, 'e']); const s = pick(rng, [1, -1]); const arg = argTex(b, F(s, 2)); return mk(b, arg, F(s, 2), `${lead(b)}$${arg} = ${b}^{${s > 0 ? '' : '-'}1/2}$, so the answer is $${F(s, 2).tex()}$.`); }
    const c = pick(rng, [2, 3, 5, 2, 3]), p = randInt(rng, 2, c === 2 ? 5 : 3), s = pick(rng, [1, 1, -1]);
    const base = c ** p; if (base > 64 && c !== 3) return null;
    const arg = s > 0 ? String(c) : `\\frac{1}{${c}}`;
    return mk(base, arg, F(s, p), `${base} = ${c}^{${p}}$, so $${c} = ${base}^{1/${p}}$ (the ${['', '', 'square', 'cube', 'fourth', 'fifth'][p]} root).${s < 0 ? ` Then $\\frac{1}{${c}} = ${base}^{-1/${p}}$.` : ''} The answer is $${F(s, p).tex()}$.`.replace(/^/, '$'));
  }
  // Challenging: answer q/p with |q| ≠ 1, not whole
  if (rng() < 0.15) {
    const b = pick(rng, [10, 'e']), [q, p] = pick(rng, [[2, 3], [3, 2], [-3, 2], [-2, 3]]);
    let arg;
    if (b === 'e') arg = p === 3 ? (q > 0 ? `\\sqrt[3]{e^{2}}` : `\\frac{1}{\\sqrt[3]{e^{2}}}`) : (q > 0 ? `e\\sqrt{e}` : `\\frac{1}{e\\sqrt{e}}`);
    else arg = p === 3 ? (q > 0 ? `\\sqrt[3]{100}` : `\\frac{1}{\\sqrt[3]{100}}`) : (q > 0 ? `\\sqrt{1000}` : `\\frac{1}{\\sqrt{1000}}`);
    const ans = F(q, p);
    return mk(b, arg, ans, `${lead(b)}$${arg} = ${b}^{${ans.tex()}}$, so the answer is $${ans.tex()}$.`);
  }
  const c = pick(rng, [2, 3, 5, 2]), p = randInt(rng, 2, c === 2 ? 5 : 4);
  const qs = [-5, -4, -3, -2, 2, 3, 4, 5, 6, 7].filter(q => q % p !== 0 && Math.abs(F(q, p).n) !== 1 && Math.abs(q) <= (c === 2 ? 7 : 4) && (c ** Math.abs(q)) <= 243);
  const base = c ** p; if (base > 125 || !qs.length) return null;
  const q = pick(rng, rng() < 0.6 ? qs.filter(v => v < 0).concat(qs.filter(v => v < 0).length ? [] : qs) : qs);
  const ans = F(q, p);
  const arg = q > 0 ? String(c ** q) : `\\frac{1}{${c ** -q}}`;
  return mk(base, arg, ans, `Write both as powers of $${c}$: $${base} = ${c}^{${p}}$ and $${arg} = ${c}^{${q}}$.<br>&emsp;You need $\\left(${c}^{${p}}\\right)^{y} = ${c}^{${q}}$, so $${p}y = ${q}$ and $y = ${ans.tex()}$.`);
}
function mk(b, arg, ans, why) { return { tex: `${headT(b)} ${arg}`, ans, why, base: b, arg }; }
const lead = b => (b === 10 ? 'No base written means base 10. ' : b === 'e' ? '$\\ln$ is base $e$. ' : '');

// ---------------------------------------------------------------------
// 4. Logarithmic word problems
// ---------------------------------------------------------------------
export const logWordProblems = {
  id: 'log-word-problems-accel', course: COURSE, group: G, lesson: '',
  title: 'Logarithmic Word Problems',
  blurb: 'Write the exponential model, set it equal to the target, isolate the power, then use a log to solve for the exponent.',
  levels: {
    1: { name: 'Easy', desc: 'Percent growth each year: when does it reach a target?' },
    2: { name: 'Medium', desc: 'Decay and depreciation, continuous growth with e, and "how many full years"' },
    3: { name: 'Challenging', desc: 'Half-life, doubling and tripling times, like a half-life of 4 years: (½)^(t/4)' },
  },
  generate(level, rng) {
    for (let t = 0; t < 400; t++) { const p = buildWord(level, rng); if (p) return p; }
    throw new Error('log-word-problems-accel: could not build');
  },
};
// the model as an expression in t
function modelChecker(f, hint) {
  return str => {
    const s = clean(str); const rhs = s.includes('=') ? s.slice(s.lastIndexOf('=') + 1) : s;
    if (!rhs.trim()) return { ok: false, msg: 'Enter the model, like 2000(1.05)^t.', format: true };
    let tree; try { tree = parseL(rhs); } catch { return { ok: false, msg: 'Could not read that. Example: 2000(1.05)^t or 80(1/2)^(t/4)', format: true }; }
    for (const v of varsL(tree)) if (v !== 't') return { ok: false, msg: 'Use t for the time.', format: true };
    const ts = [0, 1.3, 2.5, 7.2, 11];
    const vals = ts.map(t => { try { return evalL(tree, { t }); } catch { return NaN; } });
    if (ts.every((t, i) => near(vals[i], f(t), 1e-9))) return { ok: true };
    if (ts.every((t, i) => Math.abs(vals[i] - f(t)) <= 0.01 * Math.abs(f(t)))) return { ok: false, msg: hint || 'Close, but a rounded factor changes the model. Keep the exact numbers.', format: true };
    return { ok: false };
  };
}
// a time to 2 decimal places, or exact (like log_1.05(1.5))
function timeChecker(target) {
  return str => {
    const r = readValue(clean(str).replace(/\s*(years?|hours?|days?|months?|minutes?)\s*$/i, ''));
    if (r.error) return { ok: false, msg: r.error, format: true };
    if (!r.decimal) return { ok: near(r.value, target, 1e-9) };
    if (Math.abs(r.value - target) <= 0.005 + 1e-9) return { ok: true };
    if (Math.abs(r.value - target) <= 0.06) return { ok: false, msg: 'Close. Round to 2 decimal places, and keep every digit until the last step.', format: true };
    return { ok: false };
  };
}
const fmt = v => v.toLocaleString('en-US');
const money = v => `\\$${fmt(v).replace(/,/g, '{,}')}`;
const d2 = v => (Math.round(v * 100) / 100).toFixed(2);
const lnT = x => `\\ln ${x}`;
function buildWord(level, rng) {
  let A0, target, f, modelTex, prompt, tag, unit = 'years', steps = [], modelHint, full = false, bT, ratioT, exT, solveTex;
  if (level === 1) {
    const ctx = pick(rng, [
      { s: 'You deposit {A} in an account that earns {r}% interest compounded annually.', q: 'balance', a: [1000, 2000, 2500, 5000], m: true },
      { s: 'A town has {A} residents, and its population grows by {r}% each year.', q: 'population', a: [8000, 12000, 15000, 24000], m: false },
      { s: 'A video has {A} views, and its views grow by {r}% each day.', q: 'number of views', a: [500, 1200, 3000], m: false, unit: 'days' },
    ]);
    A0 = pick(rng, ctx.a); const r = pick(rng, [2, 3, 4, 5, 6, 8, 12]); const mult = pick(rng, [1.5, 2, 2.5, 3]);
    if (ctx.unit) unit = ctx.unit;
    target = A0 * mult; const b = 1 + r / 100;
    f = t => A0 * b ** t; bT = String(b); exT = 't';
    prompt = `${ctx.s.replace('{A}', ctx.m ? `$${money(A0)}$` : fmt(A0)).replace('{r}', r)} Write a model, then find when the ${ctx.q} reaches ${ctx.m ? `$${money(target)}$` : fmt(target)}.`;
    modelTex = `${A0}(${b})^{t}`; tag = 'growth';
  } else if (level === 2) {
    const kind = pick(rng, ['decay', 'decay', 'continuous', 'fullYears']);
    if (kind === 'continuous') {
      A0 = pick(rng, [1000, 3000, 5000, 8000]); const r = pick(rng, [3, 4, 4.5, 5, 6]); target = A0 * pick(rng, [2, 1.5, 3]);
      const k = r / 100; f = t => A0 * Math.exp(k * t);
      prompt = `$${money(A0)}$ is invested at ${r}% interest compounded continuously, so the balance is $A = Pe^{rt}$. Write the model, then find how long it takes to reach $${money(target)}$.`;
      modelTex = `${A0}e^{${k}t}`; tag = 'continuous (e)';
      const ratio = target / A0, T = Math.log(ratio) / k;
      steps = [`Model: $A(t) = ${modelTex}$.`, `Set it equal to the target and divide: $e^{${k}t} = ${ratio}$.`, `Take the natural log of both sides: $${k}t = ${lnT(ratio)}$, so $t = \\dfrac{${lnT(ratio)}}{${k}} \\approx ${d2(T)}$ years.`];
      return finish(prompt, modelTex, f, T, unit, steps, tag, modelHint);
    }
    const ctx = pick(rng, [
      { s: 'A new car costs {A} and loses {r}% of its value each year.', a: [24000, 30000, 36000, 42000], rs: [12, 15, 18, 20], m: true, what: 'its value' },
      { s: 'A lake has {A} fish, and the population decreases by {r}% each year.', a: [5000, 8000, 12000], rs: [4, 6, 8, 10], m: false, what: 'the population' },
      { s: 'A laptop bought for {A} depreciates by {r}% each year.', a: [1200, 1500, 1800], rs: [20, 25, 30], m: true, what: 'its value' },
    ]);
    A0 = pick(rng, ctx.a); const r = pick(rng, ctx.rs); const b = 1 - r / 100;
    target = Math.round(A0 * pick(rng, [0.5, 0.4, 0.25, 0.6, 0.3]));
    f = t => A0 * b ** t; bT = String(b); exT = 't'; tag = kind === 'fullYears' ? 'full years' : 'decay';
    full = kind === 'fullYears';
    const tgt = ctx.m ? `$${money(target)}$` : fmt(target);
    prompt = `${ctx.s.replace('{A}', ctx.m ? `$${money(A0)}$` : fmt(A0)).replace('{r}', r)} Write a model, then ${full ? `find the first whole number of years after which ${ctx.what} is below ${tgt}` : `find when ${ctx.what} reaches ${tgt}`}.`;
    modelTex = `${A0}(${b})^{t}`;
  } else {
    const ctx = pick(rng, [
      { kind: 'half', s: 'A radioactive sample has {A} grams, and its half-life is {p} years.', a: [80, 100, 200, 500], ps: [4, 5, 8, 12, 30], tg: [0.3, 0.15, 0.1, 0.05], b: [1, 2], what: 'the sample has {T} grams left', unit: 'years' },
      { kind: 'half', s: 'A patient takes {A} mg of a medication, and its half-life in the body is {p} hours.', a: [400, 500, 800], ps: [3, 4, 6, 8], tg: [0.2, 0.1, 0.05], b: [1, 2], what: '{T} mg remain', unit: 'hours' },
      { kind: 'double', s: 'A bacteria culture starts with {A} cells and doubles every {p} hours.', a: [500, 1000, 250], ps: [3, 4, 5, 6], tg: [10, 25, 40, 100], b: [2, 1], what: 'there are {T} cells', unit: 'hours' },
      { kind: 'triple', s: 'An investment of {A} triples every {p} years.', a: [5000, 2000, 10000], ps: [12, 15, 18], tg: [2, 5, 10], b: [3, 1], what: 'it is worth {T}', unit: 'years', m: true },
      { kind: 'months', s: 'A city\'s number of electric cars, now {A}, triples every 18 months.', a: [1200, 2500, 4000], ps: [1.5], tg: [5, 8, 20], b: [3, 1], what: 'there are {T} electric cars (give t in years)', unit: 'years' },
    ]);
    A0 = pick(rng, ctx.a); const p = pick(rng, ctx.ps); target = A0 * pick(rng, ctx.tg); unit = ctx.unit;
    if (!Number.isInteger(target) && target * 10 % 1 !== 0) return null;
    const [n, d] = ctx.b; const base = n / d;
    f = t => A0 * base ** (t / p);
    const baseTx = d === 1 ? String(n) : `\\frac{${n}}{${d}}`;
    const expTx = ctx.kind === 'months' ? '\\frac{t}{1.5}' : `\\frac{t}{${p}}`;
    modelTex = `${A0}\\left(${baseTx}\\right)^{${expTx}}`; tag = ctx.kind === 'half' ? 'half-life' : ctx.kind === 'double' ? 'doubling time' : 'tripling time';
    const show = ctx.m ? `$${money(target)}$` : fmt(target);
    prompt = `${ctx.s.replace('{A}', ctx.m ? `$${money(A0)}$` : fmt(A0)).replace('{p}', p)} Write a model with $t$ in ${unit}, then find when ${ctx.what.replace('{T}', show)}.`;
    modelHint = `Close, but keep the exponent as a fraction like t/${ctx.kind === 'months' ? '1.5' : p} instead of rounding a yearly factor.`;
    const ratio = target / A0, T = p * Math.log(ratio) / Math.log(base);
    const ratioTx = Number.isInteger(ratio) ? String(ratio) : String(+ratio.toFixed(4));
    steps = [
      `${ctx.kind === 'half' ? `Every ${p} ${unit} the amount is multiplied by $\\frac{1}{2}$` : `Every ${ctx.kind === 'months' ? '18 months (1.5 years)' : `${p} ${unit}`} the amount is multiplied by ${n}`}, and in $t$ ${unit} that happens $${expTx}$ times. Model: $A(t) = ${modelTex}$.`,
      `Set it equal to ${show} and divide by ${fmt(A0)}: $\\left(${baseTx}\\right)^{${expTx}} = ${ratioTx}$.`,
      `Rewrite as a log: $${expTx} = \\log_{${d === 1 ? n : `\\frac{1}{2}`}} ${ratioTx}$, so $t = ${ctx.kind === 'months' ? '1.5' : p}\\log_{${d === 1 ? n : `\\frac{1}{2}`}} ${ratioTx} \\approx ${d2(T)}$ ${unit}.`,
    ];
    return finish(prompt, modelTex, f, T, unit, steps, tag, modelHint);
  }
  const ratio = target / A0, T = Math.log(ratio) / Math.log(f(1) / A0);
  ratioT = Number.isInteger(ratio) ? String(ratio) : String(+ratio.toFixed(4));
  const bShown = String(+(f(1) / A0).toFixed(6));
  steps = [`Model: $A(t) = ${modelTex}$.`, `Set it equal to the target and divide by ${fmt(A0)}: $(${bShown})^{t} = ${ratioT}$.`, `Rewrite as a log: $t = \\log_{${bShown}} ${ratioT} \\approx ${d2(T)}$ ${unit}.`];
  if (full) {
    const N = Math.floor(T + 1e-9) + 1;
    steps.push(`The value reaches the target at $t \\approx ${d2(T)}$ and is below it after that, so the first whole number of years is ${N}. Check: $A(${N - 1}) \\approx ${d2(f(N - 1))}$ and $A(${N}) \\approx ${d2(f(N))}$.`);
    return {
      tag, prompt,
      parts: [modelPart(f, modelTex, modelHint), { type: 'number', label: 'Full years:', answer: F(N) }],
      solution: steps.join('<br>'), _check: { f, T, N, A0, target, full },
    };
  }
  void bT; void exT; void solveTex;
  return finish(prompt, modelTex, f, T, unit, steps, tag, modelHint);
}
const modelPart = (f, tex, hint) => ({ type: 'custom', label: 'Model, $A(t) =$', check: modelChecker(f, hint), preview: previewL, keys: ['^', '(', ')', '/', 'e', 't'], placeholder: 'e.g. 2000(1.05)^t', answerTex: `$${tex}$`, help: 'Use t for time. Put a fractional exponent in parentheses, like (1/2)^(t/4).' });
function finish(prompt, modelTex, f, T, unit, steps, tag, hint) {
  return {
    tag, prompt,
    parts: [modelPart(f, modelTex, hint), { type: 'custom', label: `$t =$ (${unit})`, check: timeChecker(T), preview: previewL, keys: ['log_', 'ln', '(', ')', '/', '.'], placeholder: 'e.g. 8.31', answerTex: `$t \\approx ${d2(T)}$`, help: 'Round to 2 decimal places. An exact answer like log_(1.05)(1.5) also counts.' }],
    solution: steps.join('<br>'), _check: { f, T },
  };
}

export const LOGS_ACCEL = [logToExp, expToLog, logEvalAccel, logWordProblems];
void shuffle;
