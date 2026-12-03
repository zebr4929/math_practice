// Import with the same ?v= stamp the site uses, so there is one copy of each module.
import { CONFIG } from '../js/config.js';
const v = '?v=' + CONFIG.version;
const { SKILLS } = await import('../js/skills/index.js' + v);
const { makeRng, checkNumber, checkList, checkPoint, checkRule, Frac } = await import('../js/math.js' + v);
const { _test } = await import('../js/skills/precalc/holes.js' + v);
let errors = 0, count = 0;
const fail = (m, p) => { if (errors++ < 15) console.log('FAIL', m, JSON.stringify(p?.prompt)?.slice(0,300)); };
const fmt = a => a instanceof Frac ? a.text() : String(a);
for (const s of SKILLS) for (const L of [1,2,3]) {
  const tags = {};
  for (let seed = 1; seed <= 3000; seed++) {
    const rng = makeRng(seed * 7919 + L * 31 + s.id.length);
    let p;
    try { p = s.generate(L, rng); } catch (e) { fail(s.id+L+' throw '+e.message); continue; }
    count++; tags[p.tag] = (tags[p.tag]||0)+1;
    if (!p.prompt || !p.solution || !p.parts?.length) fail('missing fields', p);
    if (/NaN|undefined(?! there)|Infinity|\[object/.test(p.prompt + p.solution)) fail(s.id+L+' bad text', p);
    if (/—/.test(p.prompt + p.solution)) fail('em dash', p);
    for (const part of p.parts) {
      // the expected answer, typed as a student would, must be accepted
      if (part.type === 'number') { if (!checkNumber(fmt(part.answer), part.answer).ok) fail('number self-check', p); }
      if (part.type === 'list') { if (!checkList(part.answer.length ? part.answer.map(fmt).join(', ') : 'none', part.answer).ok) fail('list self', p); }
      if (part.type === 'point') { if (!checkPoint(`(${fmt(part.answer[0])}, ${fmt(part.answer[1])})`, part.answer).ok) fail('point self', p); }
      if (part.type === 'mc') { if (!(part.answer >= 0 && part.answer < part.choices.length)) fail('mc idx', p); }
      if (part.type === 'rule') {
        // the rule printed in the solution must pass the checker
        const m = p.solution.match(/simplifies to \$[a-z]_n = ([^$]+)\$/) || p.solution.match(/Rule: \$[a-z]_n = ([^$]+)\$/) || p.solution.match(/term you know[^$]*\$[^$]*\$[^$]*\$[A-Z]\(n\) = ([^$]+)\$/) || p.solution.match(/the term you know: \$[A-Z]\(n\) = ([^$]+)\$/);
        const src = m ? m[1] : part.answerTex.split('$')[1];
        const tex = src.replace(/\{,\}/g, '').replace(/\\left\(/g,'(').replace(/\\right\)/g,')').replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g,'($1)/($2)').replace(/\^\{([^}]*)\}/g,'^($1)');
        if (!checkRule(tex, part.truth, part.var || 'n').ok) fail('rule self-check: ' + tex, p);
      }
    }
    // independent checks
    if (s.id === 'geometric' && p.tag.startsWith('first term')) {
      // brute force: the first n with g_n past M, and its value
      const { g1, r, M, grow } = p._check; const g = n => g1 * Math.pow(r, n - 1);
      let n = 1; while (!(grow ? g(n) > M : g(n) < M)) n++;
      if (p.parts[1].answer.value() !== n) fail('first past n', p);
      if (!p.parts[2].check(String(g(n))).ok || !p.parts[2].check((Math.round(g(n) * 1000) / 1000).toFixed(3)).ok) fail('first past value own', p);
      if (p.parts[2].check(String(g(n - 1))).ok) fail('first past accepts previous term', p);
      const shown = [...p.prompt.matchAll(/g_\{(\d+)\} = ([\d.]+)/g)]; for (const m of shown) if (Math.abs(g(+m[1]) - +m[2]) > 1e-9) fail('first past shown term', p);
    } else if (s.id === 'arithmetic' || s.id === 'geometric') {
      const rule = p.parts[0].truth, Npart = p.parts[1];
      const N = +Npart.label.match(/_\{(\d+)\}/)[1];
      if (Math.abs(rule(N) - Frac.of(Npart.answer).value()) > 1e-6 * Math.max(1, Math.abs(rule(N)))) fail('term mismatch', p);
      // given terms in prompt must satisfy rule
      for (const m of p.prompt.matchAll(/[ag]_\{(\d+)\} = (-?[\d.]+|-?\\frac\{\d+\}\{\d+\})/g)) {
        const v = m[2].startsWith('\\frac') || m[2].startsWith('-\\frac') ? (m[2].startsWith('-')?-1:1)*(+m[2].match(/\{(\d+)\}\{(\d+)\}/)[1]/ +m[2].match(/\{(\d+)\}\{(\d+)\}/)[2]) : +m[2];
        if (Math.abs(rule(+m[1]) - v) > 1e-6 * Math.max(1, Math.abs(v))) fail('given term mismatch ' + m[0], p);
      }
      if (s.id === 'geometric' && L === 3) { const gaps = p.prompt.match(/_\{(\d+)\}/g).map(x=>+x.match(/\d+/)[0]); if ((gaps[1]-gaps[0]) % 2 === 0) fail('even gap', p); }
    }
  }
  console.log(s.id, L, JSON.stringify(tags));
}
// Holes: brute-force numeric check of analyze()
const rng = makeRng(42);
for (let t = 0; t < 3000; t++) {
  const num = {}, den = {};
  for (let i = 0; i < 3; i++) { const r = Math.floor(rng()*9)-4; num[r] = (num[r]||0) + 1; }
  for (let i = 0; i < 3; i++) { const r = Math.floor(rng()*9)-4; den[r] = (den[r]||0) + 1; }
  const K = 2;
  const f = x => { let v = K; for (const r in num) v *= Math.pow(x - r, num[r]); for (const r in den) v /= Math.pow(x - r, den[r]); return v; };
  const A = _test.analyze(K, num, den);
  for (const r of Object.keys({...num, ...den}).map(Number)) {
    const left = Math.abs(f(r - 1e-6)), right = Math.abs(f(r + 1e-6));
    const blowsUp = left > 1e4 && right > 1e4;
    const inDen = !!den[r];
    let kind = blowsUp ? 'va' : inDen ? 'hole' : 'zero';
    const got = A.vas.includes(r) ? 'va' : A.holes.includes(r) ? 'hole' : A.zeros.includes(r) ? 'zero' : 'none';
    if (kind !== got) { errors++; console.log('holes mismatch', r, num, den, kind, got); break; }
    if (kind === 'hole') { const y = A.holePts.find(h => h[0] === r)[1].value(); const approx = (f(r-1e-7)+f(r+1e-7))/2; if (Math.abs(y - approx) > 1e-3*Math.max(1,Math.abs(y))) { errors++; console.log('hole y', r, num, den, y, approx); } }
  }
}
// checker sanity
const T = (c, want) => { if (c.ok !== want) { errors++; console.log('checker', c, want); } };
T(checkNumber('-3/4', new Frac(-3,4)), true); T(checkNumber('-.75', new Frac(-3,4)), true); T(checkNumber('27.2', new Frac(245,9)), false);
T(checkNumber('27.22', new Frac(245,9)), true); T(checkList('5, -2', [-2,5]), true); T(checkList('x = 5, x=-2', [-2,5]), true); T(checkList('none', []), true);
T(checkPoint('(4, 0)', [4,0]), true); T(checkPoint('(-4, 4/9)', [4,0]), false);
T(checkRule('2+3(n-1)', n=>2+3*(n-1)), true); T(checkRule('3n-1', n=>2+3*(n-1)), true); T(checkRule('2+3n', n=>2+3*(n-1)), false);
T(checkRule('96(1/2)^(n-1)', n=>96*0.5**(n-1)), true); T(checkRule('a_n = 48(.5)^(n-2)', n=>96*0.5**(n-1)), true); T(checkRule('g(n)=12·2^(n−1)', n=>12*2**(n-1)), true);
console.log('problems', count, 'errors', errors);

// Independent numeric check of the leading-coefficient / hole skill
{
  const { skill: rs } = await import('../js/skills/precalc/rational-signs.js' + v);
  let bad = 0, negs = { lead: 0, rev: 0, flip: 0, exp: 0 };
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 4000; seed++) {
    const p = rs.generate(L, makeRng(seed * 104729 + L));
    const { num, den, sharedTop, sharedBot, K, D, sgn } = p._check;
    const val = (fs, x) => fs.reduce((s, f) => s * Math.pow(f.a * x + f.b, f.m), 1);
    const f = x => sgn * K * val([sharedTop, ...num], x) / (D * val([sharedBot, ...den], x));
    const HA = Frac.of(p.parts[0].answer).value();
    const big = f(1e7), bigNeg = f(-1e7);
    if (Math.abs(big - HA) > 1e-3 * Math.max(1, Math.abs(HA)) || Math.abs(bigNeg - HA) > 1e-3 * Math.max(1, Math.abs(HA))) { bad++; if (bad < 5) console.log('HA mismatch', L, p.prompt, HA, big); }
    const [hx, hy] = p.parts[1].answer.map(z => Frac.of(z).value());
    const near = (f(hx + 1e-6) + f(hx - 1e-6)) / 2;
    if (!isFinite(near) || Math.abs(near - hy) > 1e-4 * Math.max(1, Math.abs(hy))) { bad++; if (bad < 5) console.log('hole mismatch', L, p.prompt, hy, near); }
    if (sgn < 0) negs.lead++;
    if ([...num, ...den].some(q => q.a < 0)) negs.rev++;
    if (sharedBot.a < 0) negs.flip++;
    if ([...num, ...den].some(q => q.a < 0 && q.m > 1)) negs.exp++;
    if (L === 1 && [...num, ...den].some(q => q.a < 0)) { bad++; console.log('easy has backwards factor'); }
    if (L === 2 && ![...num, ...den].some(q => q.a < 0)) { bad++; console.log('medium lacks backwards factor'); }
    if (L === 3 && ![...num, ...den].some(q => q.a < 0 && q.m > 1)) { bad++; console.log('challenging lacks backwards exponent'); }
  }
  console.log('rational-signs numeric check: bad =', bad, JSON.stringify(negs));
  errors += bad;
}


// ---------- Algebra II ----------
{
  const { skill: fac } = await import('../js/skills/alg2/factoring.js' + v);
  let bad = 0; const tags = {};
  const plain = t => t.replace(/\$/g, '').replace(/\^\{?2\}?/g, '^2').replace(/\\cdot/g, '*');
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 4000; seed++) {
    const p = fac.generate(L, makeRng(seed * 7 + L));
    tags['fac' + L + ' ' + p.tag] = (tags['fac' + L + ' ' + p.tag] || 0) + 1;
    const ans = plain(p.parts[0].answerTex);
    const chk = p.parts[0].check;
    if (!chk(ans).ok) { bad++; if (bad < 6) console.log('factoring rejects own answer', p.prompt, ans, chk(ans)); }
    // the expanded trinomial itself must NOT be accepted
    const tri = p.prompt.match(/\$\\;(.+)\$/)[1];
    if (chk(tri).ok) { bad++; console.log('accepted unfactored', tri); }
    // reversed factor order accepted
    const fs = ans.match(/\([^)]*\)(\^2)?/g);
    if (fs.length === 2 && !chk(fs[1] + fs[0]).ok) { bad++; console.log('order', ans); }
    // level rules
    const A = +((tri.match(/^(\d*)x\^2/) || [])[1] || 1);
    const isPrime = n => n > 1 && [...Array(n).keys()].slice(2).every(d => n % d);
    if (L === 1 && A !== 1) { bad++; console.log('L1 a', tri); }
    if (L === 2 && p.tag === 'prime leading coefficient' && !isPrime(A)) { bad++; console.log('L2 prime', tri); }
    if (L === 3 && (A < 4 || isPrime(A))) { bad++; console.log('L3 composite', tri); }
  }
  // partial factoring is rejected, e.g. 2x^2+... -> (2x+4)(x-1)/2 style or leaving a quadratic
  {
    const p = fac.generate(1, makeRng(5)); const chk = p.parts[0].check;
    const tri = p.prompt.match(/\$\\;(.+)\$/)[1];
    const r = chk('(' + tri + ')'); if (r.ok) { bad++; console.log('accepted parenthesized trinomial'); }
  }
  console.log(JSON.stringify(tags, null, 0));
  console.log('algebra II check: bad =', bad);
  errors += bad;
}

// ---------- graphing, forms, exponential end behavior ----------
{
  const { graphStandard, graphVertex } = await import('../js/skills/alg2/graphing.js' + v);
  const { factoredFromGraph, toVertexForm } = await import('../js/skills/alg2/forms.js' + v);
  const { skill: expEnd } = await import('../js/skills/precalc/exp-end-behavior.js' + v);
  let bad = 0; const B = (m, p) => { bad++; if (bad < 12) console.log('FAIL', m, p && (p.prompt || '').slice(0, 160)); };
  const aSeen = {};
  for (const sk of [graphStandard, graphVertex]) for (const L of [1, 2, 3]) for (let seed = 1; seed <= 3000; seed++) {
    const p = sk.generate(L, makeRng(seed * 17 + L));
    const { a, h, k, correct, window, eq } = p._check; const part = p.parts[0];
    aSeen[sk.id + L + ':' + a] = 1;
    if (correct.length !== 7) B('7 pts', p);
    if (!correct.some(q => q.x === h && q.y === k)) B('vertex', p);
    for (const q of correct) {
      if (Math.abs(a * (q.x - h) ** 2 + k - q.y) > 1e-9) B('pt on curve', p);
      if (eq && Math.abs(eq[0] * q.x * q.x + eq[1] * q.x + eq[2] - q.y) > 1e-9) B('std eq', p);
      if (q.x < window.xmin || q.x > window.xmax || q.y < window.ymin || q.y > window.ymax) B('window', p);
      if (Math.abs(q.y / (part.snap || 1) - Math.round(q.y / (part.snap || 1))) > 1e-9) B('snap', p);
    }
    if (eq && !eq.slice(1).every(Number.isInteger)) B('std b, c whole', p);
    if (!Number.isInteger(h) || !Number.isInteger(k)) B('integer vertex', p);
    if (!part.check(correct.map(q => ({ ...q }))).ok) B('accept correct', p);
    if (!part.check(correct.slice(1)).format) B('count msg', p);
    const wrong = correct.map(q => ({ x: q.x, y: q.y + (q.x === h ? 0 : 1) }));
    if (part.check(wrong).ok) B('accept wrong', p);
    if (L === 1 && a !== 1) B('L1 a', p); if (L === 2 && Math.abs(a) !== 1) B('L2 a', p);
    if (L === 3 && ![2, 0.5, 3].includes(Math.abs(a))) B('L3 a', p);
  }
  const frac = x => { const g = (p, q) => q ? g(q, p % q) : p; for (let d = 1; d <= 12; d++) { const n = Math.round(x * d); if (Math.abs(n / d - x) < 1e-9) return d === 1 ? String(n) : `${n}/${d}`; } return String(x); };
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 3000; seed++) {
    const p = factoredFromGraph.generate(L, makeRng(seed * 23 + L));
    const { a, r, s, pt, fn } = p._check; const part = p.parts[0];
    if (Math.abs(fn(r)) > 1e-9 || Math.abs(fn(s)) > 1e-9) B('roots', p);
    if (Math.abs(fn(pt.x) - pt.y) > 1e-9) B('labeled point', p);
    const ans = `(${frac(a)})(x - (${r}))(x - (${s}))`;
    if (!part.check(ans).ok) B('accept own ' + ans, p);
    const expanded = `${frac(a)}*x^2 + ${frac(-a * (r + s))}*x + ${frac(a * r * s)}`;
    const ex = part.check(expanded); if (ex.ok || !ex.msg) B('expanded must be flagged ' + expanded, p);
    if (part.check(`(x - (${r}))(x - (${s}))`).ok && a !== 1) B('accepted missing a', p);
    if (L === 1 && Math.abs(a) !== 1) B('L1', p); if (L === 2 && (!Number.isInteger(a) || Math.abs(a) < 2)) B('L2', p);
    if (L === 3 && Number.isInteger(a)) B('L3', p);
  }
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 3000; seed++) {
    const p = toVertexForm.generate(L, makeRng(seed * 29 + L));
    const { a, h, k, fn, std } = p._check; const part = p.parts[0];
    for (const x of [-2, 0, 1.5, 3]) if (Math.abs(fn(x) - (std[0] * x * x + std[1] * x + std[2])) > 1e-9) B('vf math', p);
    const ans = `${frac(a)}(x - (${frac(h)}))^2 + (${frac(k)})`;
    if (!part.check(ans).ok) B('vf accept ' + ans, p);
    if (!part.check(`(${frac(k)}) + ${frac(a)}(x - (${frac(h)}))^2`).ok) B('vf order', p);
    const st = part.check(`${std[0]}x^2 + (${std[1]})x + (${std[2]})`); if (st.ok || !st.msg) B('vf standard flagged', p);
    if (L === 1 && (a !== 1 || !Number.isInteger(h))) B('vf L1', p);
    if (L === 2 && !(a === -1 || !Number.isInteger(h))) B('vf L2', p);
    if (L === 3 && Math.abs(a) < 2) B('vf L3', p);
  }
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 3000; seed++) {
    const p = expEnd.generate(L, makeRng(seed * 31 + L));
    if (p.tag === 'four cases') {
      const { aPos, bBig } = p._check, A = aPos ? 2 : -2, Bb = bBig ? 2 : 0.5, f = x => 3 + A * Math.pow(Bb, x);
      if (p.parts[0].answer !== (f(1) > f(0) ? 0 : 1)) B('cases inc', p);
      if (p.parts[1].answer !== (f(0) > 3 ? 0 : 1)) B('cases above', p);
      if (p.parts[2].answer !== (Math.abs(f(60) - 3) < 1e-6 ? 0 : 1)) B('cases limit', p);
      continue;
    }
    if (p.tag === 'write a function') {
      const { K, inc, right, check, ex } = p._check;
      if (!check(ex).ok) B('write own ' + ex, p);
      const aS = (inc !== right) ? 1 : -1;   // sign of a that works
      const good = `${aS > 0 ? '' : '-'}5(${right ? '1/3' : '3'})^x + ${K}`;
      if (!check(good).ok) B('write alt ' + good, p);
      for (const bad of [`${K + 1} ${aS > 0 ? '+' : '-'} 2(${right ? '0.5' : '2'})^x`, `${K} ${aS > 0 ? '-' : '+'} 2(${right ? '0.5' : '2'})^x`, `${K} ${aS > 0 ? '+' : '-'} 2(${right ? '2' : '0.5'})^x`, `${K} + 2x`])
        if (check(bad).ok) B('write accepts ' + bad, p);
      continue;
    }
    const { a, k, left, right, fn } = p._check;
    if (L > 1 && p.parts[2].answer !== (a > 0 ? 0 : 1)) B('above/below', p);
    const num = (x, want) => want.inf ? Math.sign(fn(x)) === want.inf && Math.abs(fn(x)) > 1e3 : Math.abs(fn(x) - want.value) < 1e-3;
    if (!num(-60, left) || !num(60, right)) B('limits', p);
    const str = w => w.inf ? (w.inf > 0 ? '∞' : '-∞') : String(w.value);
    if (!p.parts[0].check(str(left)).ok || !p.parts[1].check(str(right)).ok) B('accept limits', p);
    if (p.parts[0].check(str(right)).ok && str(left) !== str(right)) B('swap accepted', p);
    if (L === 2 && a < 0) B('L2 reflection', p); if (L === 3 && a > 0) B('L3 not reflected', p);
    if (L === 1 && !p.displayGraph) B('L1 graph', p);
  }
  console.log('a values seen:', Object.keys(aSeen).sort().join(' '));
  console.log('graph/forms/exp check: bad =', bad);
  errors += bad;
}

// ---------- solving quadratics (Algebra II) ----------
{
  const S = await import('../js/skills/alg2/solving.js' + v);
  const U = await import('../js/skills/alg2/solveutil.js' + v);
  let bad = 0; const B = (m, p) => { bad++; if (bad < 15) console.log('FAIL', m, p && p.prompt); };
  const tags = {};
  // parse the displayed equation back and confirm the roots solve it
  const sides = p => { const m = p.prompt.match(/\$\\;(.+) = (.+)\$/); return m; };
  const evalSide = (tex, x) => {
    const js = tex.replace(/x\^2/g, `(${x})**2`).replace(/(\d)x/g, '$1*x').replace(/x/g, `(${x})`);
    return Function('return ' + js)();
  };
  const skills = [S.solveSqrt, S.solveFactoring, S.ctsAccel, S.ctsHonors, S.formulaAccel, S.formulaHonors];
  for (const sk of skills) for (const L of [1, 2, 3]) for (let seed = 1; seed <= 2500; seed++) {
    const p = sk.generate(L, makeRng(seed * 41 + L + sk.id.length));
    tags[sk.id + L + ' ' + p.tag] = (tags[sk.id + L + ' ' + p.tag] || 0) + 1;
    const R = p._check.R, honors = sk.course.includes('honors');
    if (honors && R.im) B('honors imaginary', p);
    if (sk.id === 'solve-factoring' && !R.rational) B('factoring irrational', p);
    const m = sides(p); if (!m) { B('parse', p); continue; }
    for (const [re, im] of U.rootValues(R)) {
      { // plug the root into both sides
        const mul = (a, b) => [a[0]*b[0]-a[1]*b[1], a[0]*b[1]+a[1]*b[0]];
        const lhs = t => { // evaluate polynomial side for complex x
          const c = { x2: 0, x1: 0, x0: 0 };
          const s = t.replace(/\s/g, '').replace(/^(?=[^-])/, '+');
          for (const term of s.match(/[+-][^+-]+/g)) { const mm = term.match(/^([+-])(\d*)(x\^2|x)?$/); const coef = (mm[1] === '-' ? -1 : 1) * (mm[2] === '' ? 1 : +mm[2]); if (mm[3] === 'x^2') c.x2 += coef; else if (mm[3] === 'x') c.x1 += coef; else c.x0 += coef; }
          const x = [re, im], x2 = mul(x, x); return [c.x2*x2[0] + c.x1*x[0] + c.x0, c.x2*x2[1] + c.x1*x[1]];
        };
        const a1 = lhs(m[1]), a2 = lhs(m[2]);
        if (Math.abs(a1[0]-a2[0]) > 1e-6 || Math.abs(a1[1]-a2[1]) > 1e-6) B('root ' + re + ' ' + im, p);
      }
    }
    const chk = p.parts[0].check;
    const own = U.rootsPlain(R);
    if (!chk(own).ok) B('own answer ' + own + ' ' + JSON.stringify(chk(own)), p);
    if (R.rational) {
      const rev = R.roots.slice().reverse().map(f => f.text()).join(', ');
      if (!chk(rev).ok) B('order', p);
      if (!chk('x = ' + R.roots[0].text() + (R.roots[1] ? ', x = ' + R.roots[1].text() : '')).ok) B('x= prefix', p);
      if (R.roots.length === 2 && chk(R.roots[0].text()).ok) B('one of two accepted', p);
    } else {
      // expanded list form
      const rad = R.r === 1 ? `${R.B === 1 ? '' : R.B}i` : `${R.B === 1 ? '' : R.B}${R.im ? 'i' : ''}√${R.r}`;
      const list = R.d === 1 ? `${R.A} + ${rad}, ${R.A} - ${rad}` : `(${R.A} + ${rad})/${R.d}, (${R.A} - ${rad})/${R.d}`;
      if (!chk(list).ok) B('list form ' + list, p);
      // unsimplified radical rejected with message
      const kk = Math.round(Math.sqrt(Math.abs(R.D)));
      const raw = `(${-p._check.R.A * 0 + 0}`;
      const D = R.D;
      const unsimp = U.rootsPlain(R).replace(`√${R.r}`, `√${R.r * 4}`).replace(/(\d*)(i?)√/, (mm, c, i) => (c ? String(+c / 2 === Math.floor(+c / 2) ? +c / 2 : c) : '') + i + '√');
      if (R.B % 2 === 0 && R.r > 1) { const u = chk(unsimp); if (u.ok || !u.msg) B('unsimplified radical accepted ' + unsimp, p); }
      if (R.d > 1 || R.A !== 0) { const u = chk(`(${R.A * 2} ± ${R.B * 2}${R.im ? 'i' : ''}${R.r === 1 ? '' : '√' + R.r})/${R.d * 2}`); if (u.ok || !u.msg) B('unreduced accepted', p); }
      if (chk(String((R.A / R.d).toFixed(3))).ok) B('decimal', p);
    }
    if (L === 1 && /cts|formula/.test(sk.id) && !/= 0\$/.test(p.prompt) && sk.id.includes('formula')) B('formula easy std', p);
  }
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 3000; seed++) {
    const p = S.simplifyRadicals.generate(L, makeRng(seed * 43 + L));
    const { n, c, outC, r } = p._check;
    if (Math.abs(c * Math.sqrt(n) - outC * Math.sqrt(r)) > 1e-9) B('rad value', p);
    if (L < 3 && n > 150) B('too large', p); if (L === 3 && n > 98) B('too large 3', p);
    const chk = p.parts[0].check;
    if (!chk(`${outC}√${r}`).ok) B('rad own', p);
    if (!chk(`${outC}sqrt(${r})`).ok) B('rad sqrt()', p);
    const u = chk(`${c}√${n}`); if (u.ok) B('rad unsimplified accepted', p);
    if (!/√|sqrt/.test(p.prompt.replace('\\sqrt', '√'))) B('prompt', p);
  }
  console.log(JSON.stringify(tags));
  console.log('solving check: bad =', bad);
  errors += bad;
}
// Exponential models and y = ab^x rewriting
{
  const M = await import('../js/skills/precalc/exp-models.js' + v);
  let bad = 0; const B = (m, p) => { if (bad++ < 10) console.log('EXP FAIL', m, p?.prompt?.slice(0, 200)); };
  // seasons
  const sz = (y, mo, d) => M.seasonFor(new Date(y, mo - 1, d));
  if (sz(2026,10,1)!=='halloween'||sz(2026,10,31)!=='halloween'||sz(2026,11,1)!=='holiday'||sz(2026,12,31)!=='holiday'||sz(2027,1,1)!=='holiday'||sz(2027,1,2)!=='school'||sz(2026,9,30)!=='school') B('season boundaries');
  for (const [date, season] of [[new Date(2026,9,17),'halloween'],[new Date(2026,10,20),'holiday'],[new Date(2027,2,3),'school']]) {
    M.expModels.now = () => date;
    for (const L of [1,2,3]) for (let seed = 1; seed <= 1500; seed++) {
      const p = M.expModels.generate(L, makeRng(seed * 13 + L));
      const c = p._check;
      if (c.season !== season) B('season', p);
      if (/log|when will|how long/i.test(p.prompt)) B('log question', p);
      // given points in the prompt satisfy the model; all values whole numbers through N
      for (const m of p.prompt.matchAll(/[A-Z]\((\d+)\) = ([\d{},]+)\$/g)) { const val = +m[2].replace(/[{},]/g, ''); if (Math.abs(c.truth(+m[1]) - val) > 1e-6) B('given point', p); }
      for (let n = 0; n <= c.N; n++) if (Math.abs(c.truth(n) - Math.round(c.truth(n))) > 1e-9) B('non-integer term', p);
      if (L === 2 && (c.r % 1 !== 0 || c.r < 2)) B('L2 ratio', p);
      if (L === 3 && c.r % 1 === 0) B('L3 ratio', p);
      if (L > 1 && c.k - c.j < 2) B('gap', p);
      const rule = p.parts.find(x => x.type === 'rule');
      if (!checkRule(`${c.a0}(${c.r})^n`, rule.truth).ok && c.r % 1 === 0) B('rule', p);
      if (L > 1 && !checkRule(`${Math.round(c.truth(c.j))}(${new Frac(...frac(c.r)).text()})^(n-${c.j})`, rule.truth).ok) B('shifted form', p);
      if (checkRule(`${c.a0}(${c.r})^(n-1)`, rule.truth).ok) B('off-by-one accepted', p);
    }
  }
  function frac(x) { for (let d = 1; d < 2000; d++) if (Math.abs(x*d - Math.round(x*d)) < 1e-9) return [Math.round(x*d), d]; }
  const tagsR = {};
  for (const L of [1,2,3]) for (let seed = 1; seed <= 3000; seed++) {
    const p = M.expRewrite.generate(L, makeRng(seed * 17 + L));
    tagsR[L + ' ' + p.tag] = (tagsR[L + ' ' + p.tag] || 0) + 1;
    const { A, B: b } = p._check, chk = p.parts[0].check;
    const [an, ad] = frac(A), [bn, bd] = frac(b);
    const aStr = ad === 1 ? `${an}` : `(${an}/${ad})`, bStr = bd === 1 ? `${bn}` : `(${bn}/${bd})`;
    if (Math.abs(A) > 600 || ad > 400) B('a size', p);
    if (!chk(`${aStr}(${bStr})^x`).ok) B('own answer ' + aStr + bStr, p);
    if (!chk(`y = ${aStr}*${bStr}^x`).ok) B('y= form', p);
    if (!chk(`${bStr}^x * ${aStr}`).ok) B('reversed order', p);
    if (Number.isFinite(+(A.toFixed(6))) && ad && [1,2,4,5,8,10,16,20,25,40,50,100,125].includes(ad) && !chk(`${A}(${bd === 1 ? bn : b})^x`).ok && (bd === 1 || [2,4,5,10].includes(bd))) B('decimal a', p);
    // the original (unrewritten) expression must be rejected with a message
    const given = p.prompt.match(/y = ([^$]+)\$/)[1].replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1/$2)').replace(/\^\{([^}]*)\}/g, '^($1)');
    const r0 = chk(given); if (r0.ok || !r0.msg) B('given accepted: ' + given, p);
    if (chk(`${aStr}(${bStr})^(x+1)`).ok) B('wrong accepted', p);
    if (chk(`${aStr}*1*(${bStr})^x`).ok) B('uncombined accepted', p);
    if (/em|—/.test(p.prompt) && /—/.test(p.prompt)) B('dash', p);
  }
  console.log(JSON.stringify(tagsR));
  console.log('exp check: bad =', bad); errors += bad;
}
// Equivalent geometric forms and increasing/concavity
{
  const { geometricForms } = await import('../js/skills/precalc/sequences.js' + v);
  const { skill: beh } = await import('../js/skills/precalc/exp-behavior.js' + v);
  let bad = 0; const B = (m, p) => { if (bad++ < 10) console.log('FORMS FAIL', m, p?.prompt?.slice(0, 200)); };
  for (const L of [1,2,3]) for (let seed = 1; seed <= 3000; seed++) {
    const p = geometricForms.generate(L, makeRng(seed * 7919 + L * 53));
    const { g1, r, opts, answer } = p._check;
    const truth = n => g1 * Math.pow(r, n - 1);
    const eqv = opts.map(([c, rr, k]) => [1,2,3,4,5].every(n => Math.abs(c * Math.pow(rr, n - k) - truth(n)) < 1e-9 * Math.max(1, Math.abs(truth(n)))));
    if (!eqv[answer] || eqv.filter(Boolean).length !== 1) B('exactly one equivalent', p);
    if (new Set(p.parts[0].choices).size !== 4) B('dup choices', p);
    if (opts[answer][2] === 1) B('answer anchored at g1', p);
    if (/NaN|undefined/.test(p.prompt + p.solution + p.parts[0].choices.join(''))) B('text', p);
  }
  for (const L of [1,2,3]) for (let seed = 1; seed <= 3000; seed++) {
    const p = beh.generate(L, makeRng(seed * 7919 + L * 59));
    const { sign, b } = p._check, f = x => sign * Math.pow(b, x);
    const inc = f(1) > f(0), up = f(2) - 2 * f(1) + f(0) > 0;
    if (p.parts[0].answer !== (inc ? 2 : 0) + (up ? 0 : 1)) B('behavior answer', p);
    // table values must match the claimed direction and concavity
    const m = p.visual && [...p.visual.matchAll(/<td>\$(-?)(?:\\frac\{(\d+)\}\{(\d+)\}|(\d+))\$<\/td>/g)].map(x => (x[1] ? -1 : 1) * (x[4] ? +x[4] : x[2] / x[3]));
    if (m && m.length) {
      if (m.length !== 4) B('table parse', p);
      if ((m[1] > m[0]) !== inc) B('table direction', p);
      if ((m[2] - 2 * m[1] + m[0] > 0) !== up) B('table concavity', p);
    }
    if (L === 1 && sign < 0) B('easy negative', p);
  }
  console.log('forms/behavior check: bad =', bad); errors += bad;
}
// Accelerated Algebra II: forms, max/min, domain and range
{
  const Fm = await import('../js/skills/alg2/forms.js' + v);
  let bad = 0; const B = (m, p) => { if (bad++ < 12) console.log('QUAD FAIL', m, p?.prompt?.slice(0, 160)); };
  const typed = tex => tex.split('$')[1].replace(/^y = /, '').replace(/\\left\(/g, '(').replace(/\\right\)/g, ')')
    .replace(/\\t?frac\{(\d+)\}\{(\d+)\}/g, '($1/$2)').replace(/\\cdot/g, '*').replace(/\{|\}/g, '');
  for (const L of [1,2,3]) for (let seed = 1; seed <= 2000; seed++) {
    for (const sk of [Fm.factoredFromData, Fm.vertexToStandard, Fm.toVertexForm]) {
      const p = sk.generate(L, makeRng(seed * 7919 + L * 61 + sk.id.length));
      const part = p.parts[0], own = typed(part.answerTex);
      const r = part.check(own); if (!r.ok) B(sk.id + ' own answer ' + own + ' ' + JSON.stringify(r), p);
      if (sk === Fm.factoredFromData) {
        if (part.check('0').ok) B('zero accepted', p);
        if (p.visual) for (const m of p.visual.matchAll(/<tr><td>(-?\d+)<\/td><td>(-?\d+)<\/td><\/tr>/g)) if (Math.abs(p._check.fn(+m[1]) - +m[2]) > 1e-9) B('story table value', p);
        if (p.parts[0].answerTex.includes(', or $')) { const alt = typed('$' + part.answerTex.split('$')[3] + '$'); if (!part.check(alt).ok) B('alt form ' + alt, p); }
      }
      if (sk === Fm.vertexToStandard) {
        const given = typed('$' + p.prompt.split('$')[1].replace(/^\;/, '') + '$').replace(/\^2/g, '^2');
        const g = part.check(given); if (g.ok || !g.msg) B('vertex form accepted as standard: ' + given, p);
        const [A, Bc, C] = p._check.std; if ([0, 1, -2, 3].some(x => Math.abs(A*x*x + Bc*x + C - p._check.fn(x)) > 1e-9)) B('std coefficients', p);
      }
      if (sk === Fm.toVertexForm && !checkPoint(`(${p._check.h}, ${p._check.k})`, p.parts[1].answer).ok) B('vertex point', p);
    }
    const mm = Fm.maxMin.generate(L, makeRng(seed * 7919 + L * 67));
    { const { fn, a, h, k } = mm._check; if (Math.abs(fn(h) - k) > 1e-9 || (a > 0) !== (fn(h + 1) > k)) B('maxmin value', mm);
      if (mm.parts[0].answer !== (a > 0 ? 1 : 0)) B('maxmin choice', mm);
      if (L === 3 && Number.isInteger(k)) B('L3 integer k', mm);
      if (/minimum value is|maximum value is/i.test(mm.parts[1].label)) B('label gives it away', mm); }
    const dr = Fm.domainRange.generate(L, makeRng(seed * 7919 + L * 71));
    { const { k, up } = dr._check, c = dr.parts[1].check, kk = new Frac(...(Number.isInteger(k) ? [k, 1] : [Math.round(k * 4), 4])).text();
      const yes = [`y ${up ? '>=' : '<='} ${kk}`, `y${up ? '≥' : '≤'}${kk}`, `${kk} ${up ? '<=' : '>='} y`, up ? `[${kk}, ∞)` : `(-∞, ${kk}]`, up ? `[${kk},inf)` : `(-inf,${kk}]`];
      const no = [`y ${up ? '<=' : '>='} ${kk}`, `y ${up ? '>' : '<'} ${kk}`, `y ${up ? '>=' : '<='} ${k + 1}`, 'all real numbers', up ? `(${kk}, ∞)` : `(-∞, ${kk})`];
      for (const t of yes) if (!c(t).ok) B('range rejected ' + t, dr);
      for (const t of no) if (c(t).ok) B('range accepted ' + t, dr);
      if (!c(`y < ${kk}`).msg && !up) B('strict msg', dr);
      if (dr.parts[0].choices[dr.parts[0].answer] !== 'All real numbers') B('domain', dr);
      if (new Set(dr.parts[0].choices).size !== 4) B('domain dup', dr); }
  }
  // seasons for the story tables
  for (const [d, word] of [[new Date(2026, 9, 20), /pumpkin|jack|witch|zombie/i], [new Date(2026, 10, 20), /Thanksgiving|snowball|reindeer|turkey/i], [new Date(2027, 2, 1), /P\.E\.|fountain|robotics|frog/i]]) {
    Fm.factoredFromData.now = () => d;
    for (let seed = 1; seed <= 300; seed++) { const p = Fm.factoredFromData.generate(3, makeRng(seed * 7919 + 3)); if (p.tag === 'word problem table' && !word.test(p.prompt)) B('season story', p); }
  }
  console.log('quadratics check: bad =', bad); errors += bad;
}
// AP Precalc 2.5 to 2.9
{
  const D = await import('../js/skills/precalc/exp-data.js' + v);
  const C = await import('../js/skills/precalc/composition.js' + v);
  const I = await import('../js/skills/precalc/inverses.js' + v);
  const Lg = await import('../js/skills/precalc/logs.js' + v);
  let bad = 0; const B = (m, p) => { if (bad++ < 15) console.log('U2 FAIL', m, (p?.prompt || '').slice(0, 150)); };
  const typed = tex => tex.replace(/\\left\(/g, '(').replace(/\\right\)/g, ')').replace(/\\left\|/g, 'abs(').replace(/\\right\|/g, ')')
    .replace(/\\d?t?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)').replace(/\^\{([^{}]*)\}/g, '^($1)').replace(/\{,\}/g, '').replace(/\\cdot/g, '*');
  const R = (seed, L, salt) => makeRng(seed * 7919 + L * 97 + salt);
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 1500; seed++) {
    // shifted data
    { const p = D.expShifted.generate(L, R(seed, L, 1)), c = p._check;
      c.vals.forEach((y, i) => { if (Math.abs(c.truth(c.x0 + i) - y) > 1e-9) B('shifted table', p); });
      const r = c.vals.slice(1).map((y, i) => (y - c.k) / (c.vals[i] - c.k)); if (r.some(q => Math.abs(q - c.b) > 1e-9)) B('shifted ratio', p);
      if (!checkNumber(String(c.k), p.parts[0].answer).ok) B('k', p);
      if (!checkRule(`${c.a}(${new Frac(...fr(c.b)).text()})^x + ${c.k}`, c.truth, 'x').ok) B('shifted rule', p);
      if (checkRule(`${c.a}(${new Frac(...fr(c.b)).text()})^x`, c.truth, 'x').ok) B('missing k accepted', p); }
    // units
    { const p = D.expUnits.generate(L, R(seed, L, 2)), c = p._check;
      const want2 = c.a * Math.pow(c.b, c.flip ? c.N2 * c.per : c.N2 / c.per);
      if (Math.abs(want2 - c.ans2) > 1e-6 * want2) B('units conversion', p);
      const last = p.parts.filter(q => / after /.test(q.label)).pop().check;
      if (L === 3) {
        // percent rate per the new unit: exact base and from the base, and percent vs decimal
        const B2 = c.flip ? Math.pow(c.b, c.per) : Math.pow(c.b, 1 / c.per), pct = Math.abs(B2 - 1) * 100, pc = p.parts[p.parts.length - 1].check;
        if (!pc(pct.toFixed(3)).ok || !pc(pct.toFixed(3) + '%').ok) B('pct own', p);
        if (pc((pct / 100).toFixed(5)).ok) B('pct decimal accepted', p);
        if (pc((pct + 0.5).toFixed(3)).ok) B('pct wrong accepted', p);
        const orig = Math.abs(c.b - 1) * 100; if (Math.abs(orig - pct) > 0.01 && pc(orig.toFixed(3)).ok) B('pct original unit accepted', p);
      }
      if (!last(want2.toFixed(3)).ok) B('3dp rejected', p);
      if (Math.abs(want2 - Math.round(want2 * 100) / 100) > 0.0011 && last((Math.round(want2 * 100) / 100).toFixed(2)).ok) B('2dp accepted', p);
      const wrong = c.a * Math.pow(c.b, c.N2); if (Math.abs(wrong - want2) > 0.01 && last(wrong.toFixed(3)).ok) B('unit mistake accepted', p);
      if (L === 2 && !p.parts[0].check(`${c.a}(${c.b})^t`).ok) B('model', p);
      if (L === 3) { const ch = p.parts[0].check, vv = c.v;
        const exact = c.flip ? `${c.a}(${c.b})^(${c.per}${vv})` : `${c.a}(${c.b})^(${vv}/${c.per})`;
        const B2 = c.flip ? Math.pow(c.b, c.per) : Math.pow(c.b, 1 / c.per);
        if (!ch(exact).ok) B('exact model ' + exact, p);
        if (!ch(`${c.a}(${B2.toFixed(3)})^${vv}`).ok) B('rounded model', p);
        if (ch(`${c.a}(${c.b})^${vv}`).ok) B('unconverted model accepted', p); }
      if (L === 1 && !p.parts[0].check(c.ans1.toFixed(3)).ok) B('ans1', p); }
    // composition expressions
    { const p = C.compExpr.generate(L, R(seed, L, 3));
      for (const part of p.parts) { const t = typed(part.answerTex.split('$')[1]); const r = part.check(t); if (!r.ok) B('comp own ' + t + ' ' + JSON.stringify(r), p); }
      if (L < 3 && p.parts[0].check('x').ok) B('comp x accepted', p); }
    // composition reps
    { const p = C.compReps.generate(L, R(seed, L, 4));
      if (p.parts.length !== (L === 1 ? 2 : 3)) B('reps parts', p);
      if (p.parts.some(pt => !pt.answer.isInt())) B('reps int', p);
      if (/undefined|NaN/.test(p.prompt + p.solution + (p.visual || ''))) B('reps text', p); }
    // inverse table
    { const p = I.invTable.generate(L, R(seed, L, 5)), { xs, ys } = p._check;
      const inv = y => xs.filter((x, i) => ys[i] === y);
      for (const pt of p.parts) {
        const m = pt.label.match(/\^\{-1\}\((-?\d+)\) =\$$/);
        if (m && pt.type === 'number' && !pt.label.includes('left') && !pt.label.includes('+')) { const pre = inv(+m[1]); if (pre.length !== 1 || pre[0] !== pt.answer.value()) B('inv table value', p); }
        if (pt.type === 'mc') { const one = new Set(ys).size === ys.length; if (pt.answer !== (one ? 0 : 1)) B('inv table mc', p); }
      } }
    // inverse graph
    { const p = I.invGraph.generate(L, R(seed, L, 6)), c = p._check;
      c.pts.forEach((q, i) => { if (c.swapped[i].x !== q.y || c.swapped[i].y !== q.x) B('swap', p); });
      if (!p.parts[0].check(c.swapped).ok) B('graph own', p);
      if (p.parts[0].check(c.pts).ok && c.pts.some(q => q.x !== q.y)) B('original accepted', p);
      const ys = c.pts.map(q => q.y);
      const one = L === 1 ? new Set(ys).size === ys.length : (ys.every((y, i) => !i || y > ys[i - 1]) || ys.every((y, i) => !i || y < ys[i - 1]));
      if (one !== c.oneToOne) B('one-to-one', p);
      const mc = p.parts.find(q => q.type === 'mc'); if (mc && mc.answer !== (one ? 0 : 1)) B('graph mc', p); }
    // inverse algebra
    { const p = I.invAlgebra.generate(L, R(seed, L, 7)), c = p._check;
      for (const x of [-2.5, -1, 0.3, 1.7, 3.1]) { const y = c.truth(x); if (isFinite(y) && Math.abs(c.fwd(y) - x) > 1e-7) B('not an inverse', p); }
      const t = typed(p.parts[0].answerTex.split('$')[1]); if (!p.parts[0].check(t).ok) B('inv own ' + t, p);
      if (p.parts[0].check('x').ok) B('x accepted', p); }
    // log convert
    { const p = Lg.logConvert.generate(L, R(seed, L, 8)), { S } = p._check, ch = p.parts[0].choices;
      if (new Set(ch).size !== 4) B('convert dup', p);
      const right = ch[p.parts[0].answer];
      const num = q => { const t = typed(q); try { return new Function(`return ${t.replace(/\^/g, '**')}`)(); } catch { return NaN; } };
      const [bb, cc, aa] = [S.b === 'e' ? Math.E : num(S.b), num(S.c), num(S.a)];
      if ([bb, cc, aa].every(isFinite) && Math.abs(Math.pow(bb, cc) - aa) > 1e-9 * Math.max(1, aa)) B('false statement', p);
      if (p._check.toLog && !right.includes('\\log') && !right.includes('\\ln')) B('toLog form', p);
      if (!p._check.toLog && (right.includes('\\log') || right.includes('\\ln'))) B('toExp form', p); }
    // log evaluate
    { const p = Lg.logEval.generate(L, R(seed, L, 9));
      for (const pt of p.parts) {
        const tex = pt.label.slice(1, pt.label.lastIndexOf(' ='));
        const m = tex.match(/^\\(log|ln)(?:_\{(\\frac\{1\}\{\d+\}|[^}]*)\})? (.+)$/);
        if (!m) { B('parse ' + tex, p); continue; }
        const base = m[1] === 'ln' ? Math.E : m[2] ? (m[2].startsWith('\\frac') ? 1 / +m[2].match(/\{(\d+)\}$/)?.[1] || NaN : +m[2]) : 10;
        let arg = m[3].replace(/\\sqrt\{e\}/, String(Math.sqrt(Math.E))).replace(/\\frac\{1\}\{e\^\{(\d+)\}\}/, (_, k) => String(Math.exp(-k))).replace(/\\frac\{1\}\{e\}/, String(1 / Math.E)).replace(/^e\^\{(\d+)\}$/, (_, k) => String(Math.exp(+k))).replace(/^e$/, String(Math.E));
        arg = arg.replace(/\\sqrt\{(\d+)\}/, (_, k) => String(Math.sqrt(+k))).replace(/\\frac\{(\d+)\}\{(\d+)\}/, (_, a, b) => String(a / b));
        const val = Math.log(+arg) / Math.log(m[2] && m[2].startsWith('\\frac') ? 1 / +m[2].match(/\\frac\{1\}\{(\d+)/)[1] : base);
        if (!isFinite(val) || Math.abs(val - pt.answer.value()) > 1e-9) B(`log value ${tex} = ${pt.answer.text()} (got ${val})`, p);
        if (L === 1 && (!pt.answer.isInt() || pt.answer.value() < 1)) B('L1 answer', p);
        if (L === 2 && (pt.answer.value() > 0)) B('L2 answer', p);
        if (L === 3 && pt.answer.isInt() && !/frac\{1\}\{e|1\}\{2|1\}\{3/.test(tex)) B('L3 integer', p);
      } }
    // log plot
    { const p = Lg.logPlot.generate(L, R(seed, L, 10)), c = p._check;
      for (const q of c.pts) { const e = Math.floor(Math.log10(q.y) + 1e-9), m = +(q.y / Math.pow(10, e)).toFixed(6);
        if (!c.mantissas.includes(m) || e < c.emin || e >= c.emax) B('plot value off grid ' + q.y, p);
        if (Math.abs(q.x / c.xsnap - Math.round(q.x / c.xsnap)) > 1e-9) B('x snap', p); }
      if (!p.parts[0].check(c.pts.map(q => ({ x: q.x, y: q.y }))).ok) B('plot own', p);
      if (new Set(c.pts.map(q => q.x)).size !== c.pts.length) B('plot dup x', p); }
  }
  function fr(x) { for (let d = 1; d < 100; d++) if (Math.abs(x * d - Math.round(x * d)) < 1e-9) return [Math.round(x * d), d]; }
  console.log('unit 2 (2.5-2.9) check: bad =', bad); errors += bad;
}
// Accelerated Algebra II chapter 2 additions
{
  const Cx = await import('../js/skills/alg2/complex.js' + v);
  const SE = await import('../js/skills/alg2/solving-extra.js' + v);
  const Fm = await import('../js/skills/alg2/forms.js' + v);
  const Ap = await import('../js/skills/alg2/applications.js' + v);
  const Fa = await import('../js/skills/alg2/factoring.js' + v);
  const U = await import('../js/skills/alg2/solveutil.js' + v);
  let bad = 0; const B = (m, p) => { if (bad++ < 15) console.log('A2 FAIL', m, (p?.prompt || '').slice(0, 140)); };
  const typedC = tex => tex.replace(/\\left\(/g, '(').replace(/\\right\)/g, ')').replace(/\\d?t?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\sqrt\{([^{}]*)\}/g, '√($1)').replace(/\\cdot/g, '*').replace(/\{|\}/g, '').replace(/\s+/g, '');
  const typedE = tex => tex.replace(/^y = |^f\(x\) = /, '').replace(/\\left\(/g, '(').replace(/\\right\)/g, ')').replace(/\\d?t?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\^\{([^{}]*)\}/g, '^($1)').replace(/\\infty/g, '∞').replace(/\\,|\\ /g, '').replace(/\{|\}/g, '');
  const own = (part, p, name) => { const t = part.answerTex.split('$')[1]; const r = part.check(typedC(t)); if (!r.ok) B(name + ' own ' + typedC(t) + ' ' + JSON.stringify(r), p); };
  const R = (seed, L, salt) => makeRng(seed * 7919 + L * 101 + salt);
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 1500; seed++) {
    { const p = Cx.sqrtNegatives.generate(L, R(seed, L, 1));
      p.parts.forEach((pt, j) => { own(pt, p, 'sqrt');
        const label = pt.label.slice(1, -3);
        const val = U.readComplex(typedC(label).replace(/√\(-(\d+)\)/g, '(i√($1))'));
        if (val.error || Math.abs(val.value[0] - p._check.items[j][1][0]) > 1e-9 || Math.abs(val.value[1] - p._check.items[j][1][1]) > 1e-9) B('sqrt value ' + label, p);
        if (pt.check(typedC(label)).ok) B('unsimplified accepted ' + label, p); }); }
    { const p = Cx.powersOfI.generate(L, R(seed, L, 2));
      p.parts.forEach((pt, j) => { own(pt, p, 'pow');
        const tex = pt.label.slice(1, -3); const ex = [...tex.matchAll(/i\^\{(\d+)\}/g)].map(m => +m[1]);
        const P = n => [[1, 0], [0, 1], [-1, 0], [0, -1]][n % 4];
        let want = L === 1 ? P(ex[0]) : L === 2 ? P(ex[0] + ex[1]) : (tex.includes('-') ? [P(ex[0])[0] - P(ex[1])[0], P(ex[0])[1] - P(ex[1])[1]] : [P(ex[0])[0] + P(ex[1])[0], P(ex[0])[1] + P(ex[1])[1]]);
        const got = p._check.items[j][1]; if (want[0] !== got[0] || want[1] !== got[1]) B('power value ' + tex, p); }); }
    { const p = Cx.complexOps.generate(L, R(seed, L, 3));
      p.parts.forEach((pt, j) => { own(pt, p, 'ops');
        const label = pt.label.slice(1, -3);
        const val = U.readComplex(typedC(label));
        const want = p._check.items[j][1];
        if (val.error || Math.abs(val.value[0] - want[0]) > 1e-9 || Math.abs(val.value[1] - want[1]) > 1e-9) B('ops value ' + label + ' ' + JSON.stringify(val.value) + ' vs ' + want, p);
        if (L > 1 && pt.check(typedC(label)).ok) B('unsimplified ops accepted ' + label, p); }); }
    { const p = SE.perfectSquare.generate(L, R(seed, L, 4)), { b, c } = p._check;
      if (Math.abs(c - (b / 2) ** 2) > 1e-12) B('psq c', p); own(p.parts[1], p, 'psq');
      if (p.parts[1].check(`x^2 + ${b}x + ${c}`).ok) B('psq expanded accepted', p); }
    { const p = SE.discriminant.generate(L, R(seed, L, 5)), c = p._check;
      if (L < 3) { if (c.D !== c.b * c.b - 4 * c.a * c.c) B('disc D', p); if (p.parts[1].answer !== (c.D > 0 ? 0 : c.D === 0 ? 1 : 2)) B('disc type', p); }
      else {
        const part = p.parts[0];
        const D = k => (c.b === 'k' ? k * k - 4 * c.a * c.c : c.b * c.b - 4 * c.a * k);
        if (part.type === 'list') { if (part.answer.some(k => D(k.value()) !== 0)) B('k one', p); }
        else if (part.type === 'number') { if (Math.abs(D(part.answer.value())) > 1e-9) B('k one const', p); }
        else { own(part, p, 'k');
          // the endpoint must make the discriminant 0, and a point inside must make it negative
          const ends = (c.b === 'k') ? [Math.sqrt(4 * c.a * c.c)] : [c.b * c.b / (4 * c.a)];
          if (Math.abs(D(ends[0])) > 1e-9) B('k endpoint', p);
          if (D(c.b === 'k' ? 0 : ends[0] + 1) >= 0) B('k inside', p);
        } } }
    { const p = Fm.coefFromSolutions.generate(L, R(seed, L, 6)), c = p._check;
      const a = c.a || 1; const f = x => a * x * x + c.b * x + c.c;
      for (const x of [c.r, c.s ?? c.other]) if (Math.abs(f(x)) > 1e-9) B('coef root', p); }
    { const p = Fm.vertexFromPoint.generate(L, R(seed, L, 7)), c = p._check;
      if (Math.abs(c.fn(c.x) - c.y) > 1e-9 || Math.abs(c.fn(c.h) - c.k) > 1e-9) B('vfp', p); own(p.parts[0], p, 'vfp');
      if (p.parts[0].check(`${c.a}x^2`).ok) B('vfp wrong accepted', p); }
    { const p = Fm.incDec.generate(L, R(seed, L, 8)), c = p._check;
      for (const pt of p.parts) { const t = typedE(pt.answerTex.split('$')[1]); if (!pt.check(t).ok) B('incdec own ' + t, p); }
      const [inc, dec] = p.parts;
      const hs = String(c.h);
      if (!inc.check(c.up ? `x > ${hs}` : `x < ${hs}`).ok) B('inc inequality', p);
      if (inc.check(c.up ? `x < ${hs}` : `x > ${hs}`).ok) B('inc reversed accepted', p);
      if (!dec.check(c.up ? `(-∞, ${hs}]` : `[${hs}, ∞)`).ok) B('dec bracket', p); }
    { const p = Ap.projectile.generate(L, R(seed, L, 9)), c = p._check, h = t => -c.g * t * t + c.v * t + c.h0;
      if (Math.abs(h(c.T) - c.H) > 1e-6 || Math.abs(h(c.land)) > 1e-6 || c.land <= c.T) B('projectile values', p);
      for (const pt of p.parts) if (pt.type === 'custom') { const r = pt.check(pt.answerTex); if (!r.ok) B('proj own ' + pt.answerTex, p); }
        else if (pt.type === 'list') { const Y = +pt.label.match(/exactly ([\d.]+)/)[1]; for (const t of pt.answer) if (Math.abs(h(t.value()) - Y) > 1e-6) B('proj list', p); }
      for (const pt of p.parts) { const m = pt.label.match(/at or above ([\d.]+)/); if (m) { const Y = +m[1]; const dt = Math.sqrt((c.H - Y) / c.g) * 2; if (!pt.check(dt.toFixed(3)).ok) B('proj duration', p); } } }
    { const p = Ap.circles.generate(L, R(seed, L, 10)), c = p._check;
      for (const pt of p.parts) {
        if (pt.type === 'custom') { const t = typedE(pt.answerTex.split('$')[1]); if (!pt.check(t).ok) B('circle own ' + t, p);
          const exp = `x^2 + y^2 + ${-2 * c.h}x + ${-2 * c.k}y = ${c.r2 - c.h * c.h - c.k * c.k}`; if (pt.check(exp).ok) B('expanded circle accepted', p); }
        if (pt.type === 'point' && (pt.answer[0].value() !== c.h || pt.answer[1].value() !== c.k)) B('circle center', p);
        if (pt.type === 'number' && Math.abs(pt.answer.value() ** 2 - c.r2) > 1e-9) B('circle radius', p); }
      if (c.D !== undefined && (c.D !== -2 * c.h || c.E !== -2 * c.k || c.Fc !== c.h * c.h + c.k * c.k - c.r2)) B('circle general', p); }
    { const p = Fa.skill.generate(2, R(seed, L, 11), { course: 'accel' });
      const t = typedE(p.parts[0].answerTex.split('$')[1]); if (!p.parts[0].check(t).ok) B('factoring accel own ' + t, p);
      const orig = typedE(p.prompt.split('$')[1].replace(/^\;/, '')); if (p.parts[0].check(orig).ok) B('factoring orig accepted ' + orig, p); }
    if (L === 3) { const p = Fm.factoredFromData.generate(3, R(seed, L, 12));
      if (p.tag === 'table with fraction inputs') {
        for (const m of p.visual.matchAll(/<tr><td>\$([^$]+)\$<\/td><td>\$([^$]+)\$<\/td><\/tr>/g)) { const ev = q => new Function('return ' + typedE(q).replace(/\^/g, '**'))(); if (Math.abs(p._check.fn(ev(m[1])) - ev(m[2])) > 1e-9) B('frac table', p); }
        const [t1, t2] = [p.parts[0].answerTex.split('$')[1], p.parts[0].answerTex.split('$')[3]];
        for (const t of [t1, t2]) if (!p.parts[0].check(typedE(t)).ok) B('frac table own ' + typedE(t), p); } }
  }
  console.log('algebra II chapter 2 check: bad =', bad); errors += bad;
}
// y = ab^x from two points
{
  const D = await import('../js/skills/precalc/exp-data.js' + v);
  let bad = 0; const B = (m, p) => { if (bad++ < 10) console.log('TP FAIL', m, (p?.prompt || '').slice(0, 140)); };
  const fr = x => { for (let d = 1; d < 100000; d++) if (Math.abs(x * d - Math.round(x * d)) < 1e-9) return `${Math.round(x * d)}/${d}`; };
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 2000; seed++) {
    const p = D.expTwoPoints.generate(L, makeRng(seed * 7919 + L * 131)), c = p._check;
    if (p.tag === 'calculator data') {
      if (Math.abs(c.a * Math.pow(c.b, c.x1) - c.y1) > 1e-6 || Math.abs(c.a * Math.pow(c.b, c.x2) - c.y2) > 1e-6) B('calc fit', p);
      if (!p.parts[0].check(c.b.toFixed(3)).ok || !p.parts[1].check(c.a.toFixed(3)).ok || !p.parts[1].check(c.aAlt.toFixed(3)).ok) B('calc accept', p);
      continue;
    }
    if (Math.abs(c.target(c.x1) - c.y1) > 1e-9 || Math.abs(c.target(c.x2) - c.y2) > 1e-9) B('points', p);
    const part = p.parts[p.parts.length - 1];
    if (!part.check(`${fr(c.a)}(${fr(c.b)})^x`).ok) B('own', p);
    if (c.x1 !== 0) { const r = part.check(`${c.y1}(${fr(c.b)})^(x - ${c.x1})`); if (r.ok || !r.msg) B('shift accepted', p); }
    if (L === 2) { const mc = p.parts[0]; if (!mc.choices[mc.answer].startsWith(`$${c.y1} = ab^`)) B('system', p); }
  }
  console.log('two points check: bad =', bad); errors += bad;
}
// Unit T: transformations
{
  const TR = await import('../js/skills/alg2/transformations.js' + v);
  let bad = 0; const B = (m, p) => { if (bad++ < 12) console.log('T FAIL', m, (p?.prompt || '').slice(0, 150)); };
  const typed = tex => { let t = tex.replace(/\\left\|/g, '|').replace(/\\right\|/g, '|').replace(/\\left\(/g, '(').replace(/\\right\)/g, ')').replace(/\\cdot/g, '*'), prev;
    do { prev = t; t = t.replace(/\\d?t?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)').replace(/\^\{([^{}]*)\}/g, '^($1)'); } while (t !== prev);
    return t.replace(/\\,|\\ /g, '').replace(/[{}]/g, ''); };
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 1500; seed++) {
    const R = salt => makeRng(seed * 7919 + L * 151 + salt);
    { const p = TR.transTables.generate(L, R(1)), { T, xs, ys } = p._check;
      const f = x => { const i = xs.indexOf(x); return i < 0 ? undefined : ys[i]; };
      for (const pt of p.parts) {
        let m;
        if ((m = pt.label.match(/^\$f\((-?\d+)\) =\$$/))) { if (f(+m[1]) !== pt.answer.value()) B('f blank', p); }
        else if ((m = pt.label.match(/^\$g\((-?\d+)\) =\$$/))) { const X = +m[1], fx = f(T.B * (X - T.h)); if (fx === undefined || Math.abs(T.A * fx + T.k - pt.answer.value()) > 1e-9) B('g blank', p); }
        else if ((m = pt.label.match(/g\(x\) = (-?\d+)/))) { const X = pt.answer.value(), fx = f(T.B * (X - T.h)); if (fx === undefined || Math.abs(T.A * fx + T.k - +m[1]) > 1e-9) B('g x blank', p); }
        else B('label ' + pt.label, p);
      }
      if (p.parts.length < 3) B('few blanks', p); }
    { const p = TR.transIdentify.generate(L, R(2)), mc = p.parts[0];
      if (new Set(mc.choices).size !== 4 || mc.choices[mc.answer] !== p._check.right) B('identify choices', p); }
    { const p = TR.transPoint.generate(L, R(3)), c = p._check, [nx, ny] = p.parts[0].answer.map(q => q.value());
      if (c.vx !== undefined) { const g = x => c.a * (x - c.h) ** 2 + c.b * (x - c.h) + c.c + c.k; if (Math.abs(g(nx) - ny) > 1e-9 || g(nx + 0.5) > ny === (c.a < 0)) B('vertex q', p); }
      else if (Math.abs(c.B * (nx - c.h) - c.x0) > 1e-9 || Math.abs(c.A * c.y0 + c.k - ny) > 1e-9) B('point map', p); }
    { const p = TR.transWrite.generate(L, R(4)), part = p.parts[0], t = typed(part.answerTex.split('$')[1]);
      if (!part.check(t).ok) B('write own ' + t, p);
      if (p._check.h && part.check(t.replace(/x ([+-]) (\d+)/, (m, sg, n) => `x ${sg === '+' ? '-' : '+'} ${n}`)).ok) B('write wrong accepted ' + t, p); }
    { const p = TR.transDomain.generate(L, R(5)), c = p._check;
      // brute force the image of the domain and range
      const xs = [], ysv = []; for (let i = 0; i <= 400; i++) { const u = c.dom[0] + (c.dom[1] - c.dom[0]) * i / 400; xs.push(u / c.B + c.h); }
      for (let i = 0; i <= 400; i++) { const u = c.ran[0] + (c.ran[1] - c.ran[0]) * i / 400; ysv.push(c.A * u + c.k); }
      if (Math.abs(Math.min(...xs) - c.newDom[0]) > 1e-9 || Math.abs(Math.max(...xs) - c.newDom[1]) > 1e-9) B('domain ends', p);
      if (Math.abs(Math.min(...ysv) - c.newRan[0]) > 1e-9 || Math.abs(Math.max(...ysv) - c.newRan[1]) > 1e-9) B('range ends', p);
      const loIncl = c.A > 0 ? c.ran[2] : c.ran[3]; if (loIncl !== c.newRan[2]) B('range bracket', p);
      for (const pt of p.parts) { const t = typed(pt.answerTex.replace(/\\\$/g, '').split('$')[1]); if (!pt.check(t).ok) B('interval own ' + t, p);
        const sw = t.replace(/^\[/, '#').replace(/^\(/, '[').replace(/^#/, '('); const r = pt.check(sw); if (r.ok || !r.msg) B('bracket swap accepted', p); } }
  }
  console.log('transformations check: bad =', bad); errors += bad;
}
// AP Precalc 2.10–2.15
{
  const A = await import('../js/skills/precalc/logs2.js' + v);
  const Bm = await import('../js/skills/precalc/logs3.js' + v);
  let bad = 0; const B = (m, p) => { if (bad++ < 15) console.log('LOG FAIL', m, (p?.prompt || '').slice(0, 150)); };
  // answerTex -> typed text for logexpr
  const typed = tex => { let t = tex.replace(/\\left\(/g, '(').replace(/\\right\)/g, ')').replace(/\\cdot/g, '*').replace(/\\div/g, '/').replace(/\\,/g, ' ').replace(/\\infty/g, '∞').replace(/\\cup/g, '∪').replace(/\\ /g, ' ').replace(/\\le/g, '<=').replace(/\\ge/g, '>='), prev;
    do { prev = t; t = t.replace(/\\d?t?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)').replace(/\^\{([^{}]*)\}/g, '^($1)').replace(/\\log_\{([^{}]*)\}/g, 'log_($1)'); } while (t !== prev);
    return t.replace(/\\log/g, 'log').replace(/\\ln/g, 'ln').replace(/[{}]/g, ''); };
  const own = (pt, p, name) => { if (pt.type !== 'custom') return; const t = typed(pt.answerTex.replace(/\\\$/g, '').split('$')[1]); const r = pt.check(t); if (!r.ok) B(name + ' own ' + t + ' ' + JSON.stringify(r), p); };
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 1200; seed++) {
    const R = salt => makeRng(seed * 7919 + L * 173 + salt);
    { const p = A.expLogNeither.generate(L, R(1)), c = p._check;
      if (c.kind !== 'semilog') { const dx = c.xs.slice(1).map((x, i) => x - c.xs[i]), rx = c.xs.slice(1).map((x, i) => x / c.xs[i]), dy = c.ys.slice(1).map((y, i) => y - c.ys[i]), ry = c.ys.slice(1).map((y, i) => y / c.ys[i]);
        const cst = a => a.every(u => Math.abs(u - a[0]) < 1e-9);
        const want = cst(dx) && cst(ry) && !cst(dy) ? 0 : cst(rx) && cst(dy) && !cst(dx) ? 1 : 2;
        if (p.parts[0].answer !== want) B('ENL classification', p); } }
    { const p = A.expLogInversePoints.generate(L, R(2)), c = p._check;
      if (L === 1 && (p.parts[0].answer[0].value() !== Math.pow(c.b, c.p) || p.parts[0].answer[1].value() !== c.p)) B('inv point', p);
      if (L === 3) { const bb = Math.pow(c.y2 / c.y1, 1 / (c.x2 - c.x1)); if (Math.abs(Math.pow(bb, c.x1) - c.y1) > 1e-9) B('aroc base', p); } }
    { const p = A.logBehavior.generate(L, R(3)), c = p._check, f = x => c.a * Math.log(c.s * (x - c.h)) / Math.log(c.b) + c.k;
      const X = t => c.h + c.s * t;                                   // a point inside the domain, t > 0 from the edge
      const xs = [1, 1.5, 2].map(X).sort((u, w) => u - w), ys = xs.map(f);
      const inc = ys[1] > ys[0], cdown = ys[2] - 2 * ys[1] + ys[0] < 0;
      if (inc !== c.inc || cdown !== c.concaveDown) B('behavior', p);
      if (Math.sign(f(X(1e-9)) - f(X(1))) !== c.edgeVal || Math.sign(f(X(1e9)) - f(X(1))) !== c.farVal) B('behavior limits', p);
      if (p.parts[p.parts.length - 1].answer !== (inc ? 0 : 2) + (cdown ? 1 : 0)) B('behavior mc', p);
      for (const pt of p.parts) if (pt.type === 'custom') { const t = typed(pt.answerTex.replace(/\\\$/g, '').split('$')[1]).replace(/\^\(([+-])\)/, '$1'); const r = pt.check(t); if (!r.ok) B('behavior own ' + t, p); }
      if (L === 3) { const ap = p.parts[0]; if (ap.check(`${c.h}${c.s > 0 ? '-' : '+'}`).ok || !ap.check(`${c.h}`).format) B('approach side', p); } }
    { const p = A.logTableK.generate(L, R(4)); own(p.parts[0], p, 'tablek'); }
    { const p = A.logDomain.generate(L, R(5)), c = p._check; if (Math.abs(c.c * c.edge + c.d) > 1e-9) B('domain edge', p); own(p.parts[0], p, 'domain'); }
    { const p = A.logCondense.generate(L, R(6)); own(p.parts[0], p, 'condense');
      const given = typed(p.prompt.split('$')[1].replace(/^\;/, '')); if (p.parts[0].check(given).ok) B('condense given accepted ' + given, p); }
    { const p = A.logExpand.generate(L, R(7)); own(p.parts[0], p, 'expand');
      const given = typed(p.prompt.split('$')[1].replace(/^\;/, '')); if (p.parts[0].check(given).ok) B('expand given accepted ' + given, p); }
    { const p = A.logTransformK.generate(L, R(8)); own(p.parts[0], p, 'transformk'); }
    { const p = Bm.expEquations.generate(L, R(9)), c = p._check; if (Math.abs(c.res(c.x)) > 1e-7 * Math.max(1, Math.abs(c.res(c.x + 1)))) B('exp eq residual', p); own(p.parts[0], p, 'expeq'); }
    { const p = Bm.logEqOne.generate(L, R(10)), c = p._check; if (!(Math.abs(c.res(c.x)) < 1e-9)) B('log eq residual', p); own(p.parts[0], p, 'logeq1'); }
    { const p = Bm.logEqMulti.generate(L, R(11)), c = p._check, w = c.verify;
      const ok = x => { if (w.kind === 'l1') { const lb = u => Math.log(u) / Math.log(w.b === 'e' ? Math.E : w.b); const A1 = x + w.p, A2 = w.q * x + w.r; if (A1 <= 0 || A2 <= 0) return false; return Math.abs(w.sub ? lb(A2) - lb(A1) - lb(w.m) : lb(w.m) + lb(A1) - lb(A2)) < 1e-9; }
        if (w.kind === 'l2') { if (x + w.p <= 0 || x + w.q <= 0) return false; return Math.abs((x + w.p) * (x + w.q) - w.N) < 1e-9; }
        if (x <= 0 || x + w.A <= 0 || x + w.B <= 0) return false; return Math.abs(Math.log(x + w.A) - Math.log(x) - Math.log(x + w.B)) < 1e-9; };
      if (!c.sols.every(ok)) B('multi sols', p); if (c.extraneous !== undefined && ok(c.extraneous)) B('extraneous valid', p);
      if (c.extraneous !== undefined && p.parts[0].check(`${c.sols[0]}, ${c.extraneous}`).ok) B('extraneous accepted', p); }
    { const p = Bm.expLogInverses.generate(L, R(12)), c = p._check;
      if (c.inv) { for (let x = -30; x <= 30; x += 0.7) { const y = c.inv(x); if (!isFinite(y) || Math.abs(c.inv(x + 1e-3) - y) < 1e-9 || Math.abs(y) > 1e6) continue; if (Math.abs(c.fwd(y) - x) > 1e-6 * Math.max(1, Math.abs(x))) { B('inverse at ' + x, p); break; } } own(p.parts[0], p, 'inverse'); } }
    { const p = Bm.expLogInequalities.generate(L, R(13)), c = p._check;
      for (let x = -12; x <= 12; x += 0.137) { const inSet = c.I.some(s => (x > s.lo || (s.lc && x === s.lo)) && (x < s.hi || (s.rc && x === s.hi))); if (inSet !== c.pred(x)) { B('ineq set at ' + x.toFixed(3), p); break; } }
      own(p.parts[0], p, 'ineq'); }
    { const p = Bm.logLinear.generate(L, R(14)); for (const pt of p.parts) own(pt, p, 'loglinear'); }
    { const p = Bm.semiLogModel.generate(L, R(15)), c = p._check;
      if (Math.abs(c.a * Math.pow(c.b, c.x1) - c.y1) > 1e-6 || Math.abs(c.a * Math.pow(c.b, c.x2) - c.y2) > 1e-6 || Math.abs(c.m - Math.log10(c.b)) > 1e-12) B('semilog', p);
      for (const pt of p.parts) { const ap = pt.answerTex.match(/\\approx ([-\d.]+)/); const typedA = ap ? ap[1] : typed(pt.answerTex.split('$')[1]); const r = pt.check(typedA); if (!r.ok) B('semilog own ' + pt.label + ' ' + typedA + ' ' + pt.answerTex, p); } }
  }
  console.log('logs chapter check: bad =', bad); errors += bad;
}

// ---------- Unit 2 study guide skills (guide.js) and the parts added for them ----------
{
  let bad = 0; const B = (m, p) => { if (bad++ < 12) console.log('GUIDE FAIL', m, JSON.stringify(p?.prompt)?.slice(0, 220)); };
  const G = await import('../js/skills/precalc/guide.js' + v);
  const { parseL, evalL } = await import('../js/skills/precalc/logexpr.js' + v);
  const Lg2 = await import('../js/skills/precalc/logs2.js' + v), Lg3 = await import('../js/skills/precalc/logs3.js' + v), Inv = await import('../js/skills/precalc/inverses.js' + v);
  const typed = tex => { let t = tex.replace(/\\left\(/g, '(').replace(/\\right\)/g, ')').replace(/\\cdot/g, '*').replace(/\\,/g, ' ').replace(/\\infty/g, '∞').replace(/\\cup/g, '∪').replace(/\\ /g, ' '), prev;
    do { prev = t; t = t.replace(/\\d?t?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\sqrt\[3\]\{([^{}]*)\}/g, '(($1)^(1/3))').replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)').replace(/\^\{([^{}]*)\}/g, '^($1)').replace(/\\log_\{([^{}]*)\}/g, 'log_($1)'); } while (t !== prev);
    return t.replace(/\\log/g, 'log').replace(/\\ln/g, 'ln').replace(/[{}]/g, '').replace(/\\displaystyle/g, ''); };
  const ev = (tex, x) => evalL(parseL(typed(tex)), x === undefined ? {} : { x });
  const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  const inI = (I, x) => I.some(s => (x > s.lo || (s.lc && x === s.lo)) && (x < s.hi || (s.rc && x === s.hi)));
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 1500; seed++) {
    const R = salt => makeRng((seed * 2654435761 + L * 97 + salt * 7) >>> 0);
    // 1. arithmetic, geometric, or neither
    { const p = G.seqClassify.generate(L, R(1)), c = p._check, t = c.terms;
      const d = t.slice(1).map((x, i) => x - t[i]), r = t.slice(1).map((x, i) => x / t[i]), cst = a => a.every(u => near(u, a[0]));
      const kind = cst(d) ? 'arith' : cst(r) ? 'geom' : 'neither';
      if (kind !== c.kind || p.parts[0].answer !== ['arith', 'geom', 'neither'].indexOf(kind)) B('classify', p);
      const rc = p.parts[1].check;
      if (kind === 'neither') { if (!rc('none').ok || rc(String(d[0])).ok) B('classify none', p); }
      else { const want = kind === 'arith' ? d[0] : r[0]; if (!rc(String(+want.toFixed(10))).ok || rc('none').ok || rc(String(want + 1)).ok) B('classify rate', p); } }
    // 2. exponent rules as transformations
    { const p = G.expRulesTransform.generate(L, R(2)), c = p._check;
      for (const pt of p.parts) if (pt.type === 'mc' && (new Set(pt.choices).size !== pt.choices.length || !(pt.answer >= 0))) B('rules mc', p);
      if (L === 1) { for (const x of [-1.3, 0.4, 2.2]) if (!near(Math.pow(c.b, x + c.h), c.factor * Math.pow(c.b, x))) B('rules factor', p);
        if (!p.parts[0].choices[p.parts[0].answer].includes(c.h > 0 ? 'left' : 'right') || !p.parts[0].choices[p.parts[0].answer].includes('horizontal')) B('rules dir', p); }
      if (L === 2) { const mc = p.parts[0], pick0 = mc.choices[mc.answer];
        if (c.c !== undefined) { const g = x => Math.pow(c.b, c.c * x); for (const x of [-1.1, 0.7, 2.3]) if (!near(g(x), Math.pow(c.B, x))) B('rules B', p);
          if (!pick0.includes('horizontal dilation') || !pick0.includes(typedFrac(1 / c.c))) B('rules dilation ' + pick0, p);
          if (!p.parts[1].check(typed(p.parts[1].answerTex.split('$')[1])).ok) B('rules B own', p); }
        else if (!pick0.includes('$y$-axis') || !near(p.parts[1].answer.value(), c.B)) B('rules reflection', p); }
      if (L === 3) {
        if (c.k !== undefined) { const f = x => Math.pow(c.b, x); for (const x of [-0.8, 0.6, 1.9]) { const h = 1 / f(-c.k * x); if (!near(h, Math.pow(c.b, c.k * x)) || !near(h, Math.pow(c.B, x))) B('rules recip', p); }
          if (!p.parts[2].check(typed(p.parts[2].answerTex.split('$')[1])).ok) B('rules recip own', p); }
        else { for (const x of [-1, 0.5, 2]) if (!near(c.A * Math.pow(c.b, x), Math.pow(c.b, x + c.shift))) B('rules shift', p);
          if (!p.parts[0].check(String(Math.abs(c.shift))).ok || p.parts[1].answer !== (c.shift > 0 ? 0 : 1)) B('rules shift answer', p); } } }
    // 3. inverse properties
    { const p = G.inverseProps.generate(L, R(3)), c = p._check;
      for (const pt of p.parts) { const t = typed(pt.answerTex.replace(/\\\$/g, '').split('$')[1]); if (!pt.check(t).ok) B('invprops own ' + t, p); }
      if (L < 3) { const given = p.prompt.split('$')[1].replace(/^\\;/, ''); const tr = c.truth;
        for (const x of [0.6, 1.7, 3.2]) if (!near(ev(given, x), tr(x), 1e-8)) B('invprops given ' + given, p);
        if (p.parts[0].check(typed(given)).ok) B('invprops unsimplified accepted ' + given, p); }
      else { const f = parseL(typed(c.fT)), g = parseL(typed(c.gT));
        for (const x of [0.6, 1.7, 3.2]) { if (!near(evalL(f, { x: evalL(g, { x }) }), c.fg(x), 1e-8) || !near(evalL(g, { x: evalL(f, { x }) }), c.gf(x), 1e-8)) B('invprops composition', p); } } }
    // 4. change of base
    { const p = G.changeOfBase.generate(L, R(4)), c = p._check;
      if (L === 1) { const t = typed(p.parts[0].answerTex.split('$')[1]); if (!p.parts[0].check(t).ok) B('cob own ' + t, p);
        const other = t.includes('ln') ? t.replace(/ln/g, 'log') : t.replace(/log/g, 'ln'); const r = p.parts[0].check(other); if (r.ok || !r.msg) B('cob other base ' + other, p);
        if (!p.parts[1].check(c.v.toFixed(3)).ok) B('cob value', p); }
      if (L === 2 && p.tag.startsWith('exact')) { if (!near(Math.log(c.N) / Math.log(c.b), c.ans)) B('cob exact', p); }
      if (L === 2 && p.tag === 'select all') { const pt = p.parts[0];
        pt.choices.forEach((ch, i) => { const val = ev(ch.replace(/\$/g, '')); if (near(val, c.target) !== pt.answers.includes(i)) B('cob select ' + ch, p); }); }
      if (L === 3) { if (!near(c.k * Math.pow(c.b, c.x) + c.m, c.rhs)) B('cob solve', p);
        const s1 = p.parts[0].check; if (!s1(`log_${c.b}(${c.N})`).ok || s1(`ln(${c.N})/ln(${c.b})`).ok || !s1(c.x.toFixed(3)).format) B('cob single log', p);
        if (!p.parts[1].check(c.x.toFixed(3)).ok) B('cob approx', p); } }
    // 5. quadratic inequalities and log domains
    { const p = G.logDomainIneq.generate(L, R(5)), c = p._check, pt = p.parts[0];
      if (!pt.check(typed(pt.answerTex.split('$')[1])).ok) B('quad own', p);
      if (L < 3) { const poly = p.prompt.split('$')[1].replace(/^\\;/, '').split(/\\le|\\ge|<|>/)[0];
        for (let x = -10; x <= 10; x += 0.173) { if (!near(ev(poly, x), c.P(x), 1e-7)) { B('quad poly', p); break; }
          const want = c.op === '<' ? c.P(x) < 0 : c.op === '>' ? c.P(x) > 0 : c.op === '<=' ? c.P(x) <= 1e-12 : c.P(x) >= -1e-12; if (inI(c.I, x) !== want) { B('quad set at ' + x, p); break; } } }
      else { const fx = p.prompt.split('$')[1].replace(/^f\(x\) = /, '');
        for (let x = -12; x <= 12; x += 0.137) if (inI(c.I, x) !== isFinite(ev(fx, x))) { B('domain set at ' + x.toFixed(3), p); break; } } }
    // 6. exponential models from data
    { const p = G.expModelsData.generate(L, R(6)), c = p._check, tP = p.parts[p.parts.length - 1];
      if (L === 1) { if (!near(c.a * Math.pow(c.b, c.t / c.per), c.C, 1e-9)) B('models L1', p); }
      if (L === 2) { if (!near(c.a * Math.pow(c.b, c.k), c.Y, 1e-9) || !near(c.a * Math.pow(c.b, c.t), c.C, 1e-9)) B('models L2', p);
        const b3 = Math.round(c.b * 1000) / 1000; if (!tP.check((Math.log(c.C / c.a) / Math.log(b3)).toFixed(3)).ok) B('models rounded b', p); }
      if (L === 3 && c.Y1) { if (!near(c.A * Math.pow(c.b, c.t1), c.Y1, 1e-9) || !near(c.A * Math.pow(c.b, c.t2), c.Y2, 1e-9) || !near(c.A * Math.pow(c.b, c.t), c.C, 1e-9)) B('models L3', p); }
      if (L === 3 && c.p) { if (!near(Math.pow(c.b, c.T), c.p / 100) || !near(Math.pow(c.b, c.t), c.q / 100)) B('models pct', p); }
      if (!tP.check(c.t.toFixed(3)).ok || tP.check((c.t + 0.5).toFixed(3)).ok) B('models t answer', p);
      if (c.t <= 0) B('models t positive', p); }
    // added parts: log domain asymptote and write-a-log
    { const p = Lg2.logDomain.generate(L, R(7)), c = p._check;
      if (p.tag === 'write a log') { if (!p.parts[0].check(typed(c.ex)).ok) B('writelog own ' + c.ex, p);
        const inner = c.left ? `${c.K} - x` : `x - (${c.K})`, flipped = c.left ? `x - (${c.K})` : `${c.K} - x`;
        if (!p.parts[0].check(`${c.up ? '' : '-'}log_2(${inner})`).ok) B('writelog alt', p);
        if (p.parts[0].check(`${c.up ? '' : '-'}ln(${flipped})`).ok || p.parts[0].check(`${c.up ? '-' : ''}ln(${inner})`).ok) B('writelog wrong accepted', p); }
      else { const va = p.parts.find(q => q.type === 'number'); if (!va || Math.abs(c.c * va.answer.value() + c.d) > 1e-12) B('log VA', p); } }
    // added parts: inverse domain and range, self-inverse
    if (L === 3) { const p = Inv.invAlgebra.generate(3, R(8)), c = p._check;
      const nums = p.parts.filter(q => q.type === 'number').map(q => q.answer.value());
      if (nums.length !== 4) B('inv dr count', p);
      else { if (isFinite(c.fwd(nums[0])) || !near(c.fwd(1e9), nums[1], 1e-6) || isFinite(c.truth(nums[2])) || !near(c.truth(1e9), nums[3], 1e-6)) B('inv domain/range', p); }
      const self = [0.3, 1.7, -2.4].every(x => !isFinite(c.fwd(x)) || near(c.truth(x), c.fwd(x)));
      const mc = p.parts.find(q => q.type === 'mc'); if (!!mc !== self) B('inv self-inverse flag', p); if (mc && !mc.choices[mc.answer].startsWith('It is the same')) B('inv self mc', p); }
    // added: log-linear table
    { const p = Lg3.logLinear.generate(3, R(9)); if (p.tag === 'table of data') { const c = p._check;
      for (let i = 0; i <= 4; i++) if (!near(c.a * Math.pow(c.b, i * c.s), c.a * Math.pow(c.R, i))) B('loglin table', p);
      if (!near(c.m, Math.log10(c.b)) || !near(c.diff, c.m * c.s)) B('loglin table m', p); } }
  }
  console.log('study guide check: bad =', bad); errors += bad;
}
function typedFrac(v) { const f = [1, 2, 3, 4].map(d => [Math.round(v * d), d]).find(([n, d]) => Math.abs(n / d - v) < 1e-9); return f[1] === 1 ? `$${f[0]}$` : `\\frac{${f[0]}}{${f[1]}}`; }

// ---------- mock exams: every pool skill exists, generates at the exam level, and a seed rebuilds the same exam ----------
{
  let bad = 0; const B = m => { if (bad++ < 10) console.log('EXAM FAIL', m); };
  const { EXAMS, byId } = await import('../js/skills/index.js' + v);
  for (const ex of EXAMS) {
    if (ex.items.length !== 12 || ex.items.some((it, k) => it.n !== k + 1)) B(ex.id + ' numbering');
    for (const it of ex.items) for (const id of it.skills) { const sk = byId[id]; if (!sk) B('missing skill ' + id); else if (![].concat(sk.course).includes(ex.course)) B('wrong course ' + id); else if (!sk.levels[ex.level]) B('no level ' + id); }
    const build = seed => { const rng = makeRng(seed); return ex.items.map(it => { const pool = it.skills.map(id => byId[id]); const sk = pool[Math.floor(rng() * pool.length)]; return { id: sk.id, p: sk.generate(ex.level, rng, { course: ex.course }) }; }); };
    const used = new Set();
    for (let t = 0; t < 400; t++) {
      const seed = (t * 2654435761 + 12345) >>> 0;
      let a, b; try { a = build(seed); b = build(seed); } catch (e) { B('build ' + e.message); continue; }
      a.forEach(q => used.add(q.id));
      if (JSON.stringify(a.map(q => [q.id, q.p.prompt, q.p.parts.map(x => x.answerTex || x.answer)])) !== JSON.stringify(b.map(q => [q.id, q.p.prompt, q.p.parts.map(x => x.answerTex || x.answer)]))) B('not reproducible from seed ' + seed);
    }
    for (const it of ex.items) for (const id of it.skills) if (!used.has(id)) B('never drawn ' + id);
  }
  console.log('mock exam check: bad =', bad); errors += bad;
}

// ---------- Accelerated Algebra II, Unit 3 (exponentials.js): checked from the problem as displayed ----------
{
  let bad = 0; const B = (m, p) => { if (bad++ < 15) console.log('UNIT3 FAIL', m, JSON.stringify(p?.prompt)?.slice(0, 200)); };
  const X = await import('../js/skills/alg2/exponentials.js' + v);
  const { parse: mp, evaluate: me } = await import('../js/math.js' + v);
  const { parseL, evalL } = await import('../js/skills/precalc/logexpr.js' + v);
  // displayed TeX -> something the parsers read
  const typed = tex => { let t = tex.replace(/\\left\(/g, '(').replace(/\\right\)/g, ')').replace(/\\cdot/g, '*').replace(/\\[,;]/g, ' '), prev;
    do { prev = t; t = t.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\sqrt\[(\d+)\]\{([^{}]*)\}/g, '(($2)^(1/$1))').replace(/\\sqrt\{([^{}]*)\}/g, '(($1)^(1/2))').replace(/\^\{([^{}]*)\}/g, '^($1)'); } while (t !== prev);
    return t.replace(/[{}]/g, '').trim(); };
  const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  const fnOf = p => { const ms = [...p.prompt.matchAll(/\$([a-zA-Z]+)\(x\) = ([^$]+)\$/g)], nf = ms.filter(m => m[1] !== 'f' || ms.length === 1), t = nf[nf.length - 1]; return t ? (x => me(mp(typed(t[2])), { x })) : null; };
  const realRoot = (x, n) => (x < 0 ? (n % 2 ? -Math.pow(-x, 1 / n) : NaN) : Math.pow(x, 1 / n));
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 1200; seed++) {
    const R = salt => makeRng((seed * 2654435761 + L * 131 + salt * 17) >>> 0), ctx = { course: 'accel' };
    // 1. laws of exponents
    { const p = X.expLaws.generate(L, R(1), ctx), M = p._check.R, given = typed(p._check.given), vs = Object.keys(M.e);
      for (const pt of [[1.3, 0.7], [-0.8, 1.9], [2.2, -1.1]]) { const env = { [vs[0]]: pt[0], [vs[1]]: pt[1] }; const want = M.c.value() * vs.reduce((s, w) => s * Math.pow(env[w], M.e[w].value()), 1); if (!near(me(mp(given), env), want, 1e-8)) { B('laws value ' + given, p); break; } }
      const ck = p.parts[0].check; const own = typed(p.parts[0].answerTex.slice(1, -1));
      if (!ck(own).ok) B('laws own ' + own, p);
      const r = ck(given); if (r.ok || !r.msg) B('laws given accepted ' + given, p);
      if (vs.some(w => M.e[w].sign() < 0)) { const raw = `${M.c.n}/${M.c.d}*` + vs.map(w => `${w}^(${M.e[w].n})`).join('*'); const r2 = ck(raw); if (r2.ok || !r2.msg) B('laws negative exponents accepted ' + raw, p); } }
    // 2. evaluating rational exponents (odd roots of negatives handled by hand, since Math.pow returns NaN)
    { const p = X.ratExpEval.generate(L, R(2), ctx), g = p._check.givenTex;
      const m = g.match(/^(-)?(?:\(-(\d+)\)|\\left\(\\dfrac\{(\d+)\}\{(\d+)\}\\right\)|(\d+))\^\{(-)?\\frac\{(\d+)\}\{(\d+)\}\}$/);
      if (!m) B('rat parse ' + g, p); else {
        const base = m[2] ? -m[2] : m[3] ? m[3] / m[4] : +m[5], mm = +m[7], nn = +m[8];
        let val = Math.pow(realRoot(base, nn), mm); if (m[6]) val = 1 / val; if (m[1]) val = -val;
        const want = p._check.ans;
        if (want === null ? !Number.isNaN(val) : !near(val, want)) B(`rat value ${g} ${val} vs ${want}`, p);
        const ck = p.parts[0].check;
        if (want === null) { if (!ck('not real').ok || ck('4').ok) B('rat not real', p); }
        else { if (!ck(typed(p.parts[0].answerTex.slice(1, -1))).ok || ck('not real').ok || ck(String(want + 1)).ok) B('rat answer', p); } } }
    // 3. radicals and rational exponents
    { const p = X.radicalExp.generate(L, R(3), ctx);
      if (p.parts[0].type === 'mc') { const c = p._check, right = c.choiceVals.filter(v2 => near(v2, c.truthAt2)); if (right.length !== 1 || !near(c.choiceVals[p.parts[0].answer], c.truthAt2)) B('radical mc', p); }
      else { const M = p._check.R, w = Object.keys(M.e)[0], given = typed(p.prompt.split('$')[1].replace(/^\;/, '').trim());
        for (const xv of [0.6, 1.7, 3.1]) if (!near(me(mp(given), { [w]: xv }), M.c.value() * Math.pow(xv, M.e[w].value()), 1e-8)) { B('radical value ' + given, p); break; }
        if (!p.parts[0].check(typed(p.parts[0].answerTex.slice(1, -1))).ok) B('radical own', p);
        if (p.parts[0].check(`${w}^(${M.e[w].value().toFixed(4)})`).ok) B('radical decimal exponent accepted', p); } }
    // 4, 5, 10. transformations, graphing, domain and range: everything from the displayed g(x)
    for (const sk of [X.expTransformAccel, X.expGraphAccel, X.expDomainAccel]) {
      const p = sk.generate(L, R(4 + sk.id.length), ctx), T = p._check.T, g = fnOf(p);
      if (!g) { B('transform no g', p); continue; }
      const vals = []; for (let x = -60; x <= 60; x += 0.37) { const y = g(x); if (isFinite(y)) vals.push(y); }
      const above = T.A > 0;
      if (!vals.every(y => (above ? y > T.k - 1e-9 : y < T.k + 1e-9)) || !vals.some(y => Math.abs(y - T.k) > 0.5)) B('range side', p);
      if (!near(Math.min(...vals.map(y => Math.abs(y - T.k))), 0, 0.05)) B('asymptote not approached', p);
      const rp = p.parts.find(q => q.label === 'Range:');
      if (!rp.check(above ? `y > ${T.k}` : `y < ${T.k}`).ok || rp.check(above ? `y < ${T.k}` : `y > ${T.k}`).ok || !rp.check(above ? `(${T.k}, inf)` : `(-inf, ${T.k})`).ok) B('range check', p);
      if (sk === X.expTransformAccel) { const ptp = p.parts[1], [nx, ny] = ptp.answer.map(f => f.value()); if (!near(g(nx), ny)) B('point not on g', p);
        const [x0, y0] = p._check.pt; if (!near(Math.pow(T.b, x0), y0)) B('point not on f', p);
        if (p.parts[2].answer.value() !== T.k) B('asymptote', p); }
      if (sk === X.expGraphAccel) { const gp = p.parts[0]; for (const q of gp.correct) if (!near(g(q.x), q.y) || q.x < gp.window.xmin || q.x > gp.window.xmax || q.y < gp.window.ymin || q.y > gp.window.ymax) B('graph point', p);
        if (!gp.check(gp.correct).ok || gp.check(gp.correct.map(q => ({ x: q.x + 1, y: q.y }))).ok) B('graph check', p); }
      if (sk === X.expDomainAccel) { const dp = p.parts[0]; if (!dp.check('all real numbers').ok || !dp.check('(-inf, inf)').ok || dp.check(`x > ${T.k}`).ok) B('domain check', p); }
    }
    // 6. reading graphs and tables
    { const p = X.expReadAccel.generate(L, R(6), ctx), c = p._check, f = x => c.a * Math.pow(c.b, c.s * x) + c.c;
      const lim = x => { const y = f(x); return Math.abs(y - c.c) < 1e-6 ? c.c : y > 1e6 ? Infinity : y < -1e6 ? -Infinity : NaN; };
      if (lim(-80) !== c.left || lim(80) !== c.right) B('read limits', p);
      const grows = f(3) > f(2); if (grows !== c.growth || p.parts[0].answer !== (grows ? 0 : 1)) B('read growth', p);
      if (p.parts[3].answer.value() !== c.c || p.parts[4].answer !== (c.a > 0 ? 0 : 1) || p.parts[5].answer !== (c.b > 1 ? 0 : 1)) B('read a b c', p);
      if (!p.parts[1].check(c.left === Infinity ? 'inf' : c.left === -Infinity ? '-∞' : String(c.left)).ok || p.parts[1].check(c.left === Infinity ? '-inf' : 'inf').ok) B('read end check', p);
      if (L === 2) { const cells = [...p.visual.matchAll(/<th>(-?\d+)<\/th>/g)].map(m => +m[1]), vals = [...p.visual.matchAll(/<td>\$(-?[\d.]+)\$<\/td>/g)].map(m => +m[1]);
        cells.forEach((x, i) => { if (Math.abs(f(x) - vals[i]) > 0.0006) B('read table value', p); }); } }
    // 7. writing equations from a graph
    { const p = X.expWriteAccel.generate(L, R(7), ctx), c = p._check;
      for (const [x, y] of c.pts) if (!near(c.a * Math.pow(c.b, x + c.p) + c.c, y)) B('write point', p);
      if (p.parts[0].answer.value() !== c.c || p.parts[1].answer.value() !== c.a || !near(p.parts[2].answer.value(), c.b)) B('write answers', p);
      if (p.displayGraph) for (const l of p.displayGraph.labels) if (!near(p.displayGraph.fn(l.x), l.y)) B('write label', p);
      const shown = [...p.prompt.matchAll(/\((-?\d+), (-?\d+)\)/g)].map(m => [+m[1], +m[2]]); for (const [x, y] of shown) if (!near(c.a * Math.pow(c.b, x + c.p) + c.c, y)) B('write shown point', p); }
    // 8. rewriting in y = ab^x
    { const p = X.expRewriteAccel.generate(L, R(8), ctx), c = p._check;
      if (p.tag.startsWith('e law')) { const given = typed(p.prompt.split('$')[3]); const tr = parseL(given), ck = p.parts[0].check;
        for (const x of [0.3, 1.1]) if (!near(evalL(tr, { [c.v]: x }), c.truth(x), 1e-8)) B('e law given', p);
        if (!ck(typed(p.parts[0].answerTex.slice(1, -1))).ok || ck(given).ok) B('e law check', p); }
      else { const given = typed(p.prompt.split('$')[3]).replace(/^y = /, ''); const tr = parseL(given);
        for (const x of [0.3, 1.1, -0.8]) if (!near(evalL(tr, { [c.v]: x }), c.a * Math.pow(c.b, x), 1e-8)) { B('rewrite value ' + given, p); break; }
        if (p.parts[2].answer !== (c.a * Math.pow(c.b, 1.3) > c.a * Math.pow(c.b, 1.2) ? 0 : 1)) B('rewrite growth', p);
        for (const k of [0, 1]) { const t = p.parts[k].answerTex.split('$')[1]; if (!p.parts[k].check(typed(t)).ok) B('rewrite own ' + t, p); }
        if (!p.parts[1].check(c.b.toFixed(3)).ok) B('rewrite decimal b', p); } }
    // 9. two points
    { const p = X.expTwoPointsAccel.generate(L, R(9), ctx), c = p._check;
      const shown = [...p.prompt.matchAll(/\((-?\d+), (-?[\d.]+)\)/g)].map(m => [+m[1], +m[2]]).concat((p.displayGraph?.labels || []).map(l => [l.x, l.y]));
      if (shown.length < 2) B('two points shown', p);
      for (const [x, y] of shown) if (!near(c.a * Math.pow(c.b, x), y, 1e-9)) B('two points value', p);
      if (p.parts[0].answer.value() !== c.a || !near(p.parts[1].answer.value(), c.b)) B('two points answers', p); }
  }
  console.log('accel unit 3 check: bad =', bad); errors += bad;
}

// ---------- Accelerated Summer Review and Unit 1 (independent checks) ----------
{
  let bad = 0; const B = (m, p) => { if (bad++ < 20) console.log('UNIT1 FAIL', m, JSON.stringify(p?.prompt)?.slice(0, 220)); };
  const S = await import('../js/skills/alg2/summer.js' + v), U = await import('../js/skills/alg2/unit1a.js' + v), W = await import('../js/skills/alg2/unit1b.js' + v);
  const { parseL, evalL } = await import('../js/skills/precalc/logexpr.js' + v);
  const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  const typed = tex => { let t = tex.replace(/\\left\(/g, '(').replace(/\\right\)/g, ')').replace(/\\left\|/g, 'abs(').replace(/\\right\|/g, ')').replace(/\\cdot/g, '*').replace(/\\[,;]/g, ' ').replace(/\\infty/g, '∞').replace(/\\cup/g, '∪').replace(/\\ /g, ' ').replace(/\\le/g, '<=').replace(/\\ge/g, '>=').replace(/\\ne/g, '!='), prev;
    do { prev = t; t = t.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\sqrt\[3\]\{([^{}]*)\}/g, 'cbrt($1)').replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)').replace(/\^\{([^{}]*)\}/g, '^($1)'); } while (t !== prev);
    return t.replace(/[{}]/g, '').replace(/\\\$/g, '').trim(); };
  const own = (p, pt) => { if (pt.type !== 'custom' || !pt.answerTex || !pt.answerTex.startsWith('$')) return; const t = typed(pt.answerTex.replace(/\\\$/g, '').split('$')[1].replace(/\\approx\s*/, '').replace(/\\%$/, '')); const r = pt.check(t); if (!r.ok) B(`own answer rejected [${t}] ${r.msg || ''}`, p); };
  const all = [...S.SUMMER_ACCEL, ...U.UNIT1A_ACCEL, ...W.UNIT1B_ACCEL];
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 500; seed++) {
    const R = salt => makeRng((seed * 2654435761 + L * 131 + salt * 17) >>> 0), ctx = { course: 'accel' };
    // every custom answer accepts its own shown answer (graph parts accept their shown points)
    all.forEach((sk, i) => { const p = sk.generate(L, R(50 + i), ctx); for (const pt of p.parts) { if (pt.type === 'graph') { const r = pt.check.call(pt, pt.correct); if (!r.ok) B(sk.id + ' graph own', p); } else if (sk.id !== 'eval-functions' || pt.answerTex !== 'none') own(p, pt); } });
    // evaluating: equation values by parsing the shown rule; graph solutions by a fine scan
    { const p = U.evalFunctions.generate(L, R(1), ctx), c = p._check;
      if (L === 1) { const tr = parseL(typed(c.tex)); c.xs.forEach((x, i) => { const want = evalL(tr, { [c.v]: x }); if (!near(want, p.parts[i].answer.value(), 1e-9)) B('eval value', p); }); }
      else { if (!near(c.fn(c.a), p.parts[0].answer.value())) B('eval read', p);
        const hits = []; for (let x = c.xL; x <= c.xR + 1e-9; x += 0.005) if (Math.abs(c.fn(x) - c.T.y) < 1e-6) hits.push(Math.round(x * 1000) / 1000);
        const uniq = [...new Set(hits.map(h => Math.round(h)))]; if (hits.some(h => !Number.isInteger(h)) || uniq.length !== c.T.S.length || uniq.some(u => !c.T.S.includes(u))) B('eval solutions ' + JSON.stringify([uniq, c.T.S]), p);
        if (p.parts[2] && p.parts[2].answer.value() !== c.fn(c.fn(c.a))) B('eval g(g)', p); } }
    // domain from an equation: sample the function itself
    { const p = U.domainEquation.generate(L, R(2), ctx), c = p._check; const tr = parseL(typed(c.tex)); const pt = p.parts[0];
      for (let x = -30; x <= 30; x += 0.25) { let ok; try { const y = evalL(tr, { [c.v]: x }); ok = Number.isFinite(y); } catch { ok = false; }
        const inD = c.I.some(s => (x > s.lo || (s.lc && x === s.lo)) && (x < s.hi || (s.rc && x === s.hi))); if (ok !== inD) { B(`domain mismatch at ${x}`, p); break; } }
      if (pt.check('all real numbers').ok && c.I.length === 1 && c.I[0].lo !== -Infinity) B('domain accepts all reals', p); }
    // domain and range from a graph: sample the pieces
    { const p = U.domainRangeGraph.generate(L, R(3), ctx), c = p._check;
      const inS = (I, x) => I.some(s => (x > s.lo + 1e-9 || (s.lc && Math.abs(x - s.lo) < 1e-9)) && (x < s.hi - 1e-9 || (s.rc && Math.abs(x - s.hi) < 1e-9)));
      const ys = [], allY = []; for (const P of c.pieces) { const a = P.end0 === 'arrow' ? P.x0 - 40 : P.x0, b = P.end1 === 'arrow' ? P.x1 + 40 : P.x1; const f = x => (P.kind === 'line' ? P.y0 + P.m * (x - P.x0) : P.kind === 'parab' ? P.a * (x - P.h) ** 2 + P.k : P.c);
        for (let x = a; x <= b + 1e-9; x += 0.125) { const endOpen = (Math.abs(x - P.x0) < 1e-9 && P.end0 === 'open') || (Math.abs(x - P.x1) < 1e-9 && P.end1 === 'open'); if (endOpen) { allY.push(f(x)); continue; } allY.push(f(x)); if (!inS(c.D, x)) { B('drg domain misses ' + x, p); break; } ys.push(f(x)); } }
      for (const y of ys) if (!inS(c.R, y)) { B('drg range misses ' + y, p); break; }
      const lo = Math.min(...allY), hi = Math.max(...allY); for (const s of c.R) { if (s.lc && !ys.some(y => Math.abs(y - s.lo) < 1e-9)) B('drg closed lo not attained', p); if (s.rc && !ys.some(y => Math.abs(y - s.hi) < 1e-9)) B('drg closed hi not attained', p); }
      if (c.R[0].lo !== -Infinity && Math.abs(c.R[0].lo - lo) > 1e-6) B('drg range lo', p); if (c.R[c.R.length - 1].hi !== Infinity && Math.abs(c.R[c.R.length - 1].hi - hi) > 1e-6) B('drg range hi', p); }
    // average rate
    { const p = U.avgRate.generate(L, R(4), ctx), c = p._check;
      if (L === 1 && !near((c.ys[c.j] - c.ys[c.i]) / (c.xs[c.j] - c.xs[c.i]), c.r)) B('rate table', p);
      if (L === 2 && !near((c.f(c.x2) - c.f(c.x1)) / (c.x2 - c.x1), c.r)) B('rate graph', p);
      if (L === 3 && p.tag === 'battery') { const m = p.prompt.match(/At (\d+):(\d+) (AM|PM).*?was at (\d+)%.*?By (\d+):(\d+) (AM|PM).*?to (\d+)%/); const hr = (h, mm, ap) => (+h % 12 + (ap === 'PM' ? 12 : 0)) + mm / 60; const want = (+m[8] - +m[4]) / (hr(m[5], +m[6], m[7]) - hr(m[1], +m[2], m[3])); if (!near(want, c.r)) B('battery rate', p); if (!p.parts[0].check(want.toFixed(3)).ok) B('battery decimal', p); } }
    // composition from tables: recompute from the shown table / graph
    { const p = U.compTableAccel.generate(L, R(5), ctx), c = p._check; for (const q of c.use) { let x = q.x; for (let i = q.ch.length - 1; i >= 0; i--) x = q.ch[i] === '-' ? -x : (q.ch[i] === 'f' ? c.f : c.g)(x); if (x !== q.v) B('comp table', p); }
      p.parts.forEach((pt, i) => { if (pt.answer.value() !== c.use[i].v) B('comp table answer', p); }); }
    // composition as an expression: numeric answers and the expanded forms
    { const p = U.compExprAccel.generate(L, R(6), ctx), c = p._check;
      if (L === 1) c.Q.forEach((z, i) => { const want = z.ch.reduceRight((x, n) => (n === 'f' ? c.f(x) : c.g(x)), z.x); if (p.parts[i].answer.value() !== want) B('comp value', p); });
      if (L === 2) { const ck = p.parts[0].check; if (ck('(' + 'x' + ')^2').ok) B('comp accepts junk', p); }
      if (L === 3 && c.truth) { const tr = parseL(typed(c.ansT)); for (const x of c.xs) if (!near(evalL(tr, { x }), c.truth(x), 1e-8)) B('comp shown answer', p); }
      if (L === 3 && c.A !== undefined) { const m = p.prompt.match(/f\(x\) = (\d+)x \+ (\d*)a\$ and \$g\(x\) = (\d*)ax\$.*?f\(g\((\d+)\)\) = (-?\d+)\$.*?g\(f\((-?\d+)\)\)/); const [M, K, J, cc, V, d] = [+m[1], +(m[2] || 1), +(m[3] || 1), +m[4], +m[5], +m[6]]; const a = V / (M * J * cc + K); if (a !== c.A || J * a * (M * d + K * a) !== c.ans) B('comp constant', p); } }
    // inverse values
    { const p = U.inverseValuesAccel.generate(L, R(7), ctx), c = p._check;
      if (L === 1) c.ys.forEach((y, i) => { if (c.T.Y[c.T.X.indexOf(p.parts[i + 1].answer.value())] !== y) B('inv table', p); });
      if (L === 2 && c.ask) c.ask.forEach(([x, y], i) => { if (c.fn(p.parts[i].answer.value()) !== y) B('inv graph', p); }); }
    // inverses algebraically: the shown answer undoes f
    { const p = U.inverseAlgebraAccel.generate(L, R(8), ctx), c = p._check; const pt = p.parts[p.parts.length - 1]; const tr = parseL(typed(pt.answerTex.slice(1, -1)));
      for (const x of [0.6, 1.7, 2.9]) { const y = c.f(c.outs ? (x + (c.outs[0] > 0 ? 0 : 0)) && x : x); void y; }
      const xs = c.outs || [-2.3, 0.4, 3.6]; for (const y of xs) if (!near(c.f(evalL(tr, { x: y })), y, 1e-8)) { B('inverse shown ' + pt.answerTex, p); break; }
      if (pt.check('x').ok) B('inverse accepts x', p); }
    // even / odd: parity of the actual function
    { const p = U.evenOdd.generate(L, R(9), ctx), c = p._check;
      const par = f => { const xs = [0.7, 1.3, 2.2, 3.1]; if (xs.every(x => near(f(-x), f(x)))) return 0; if (xs.every(x => near(f(-x), -f(x)))) return 1; return 2; };
      if (c.fn && par(c.fn) !== c.want) B('parity graph', p);
      if (c.row) { const f = x => c.out[c.row.indexOf(x)]; const xs = c.row.filter(x => x > 0); const k = xs.every(x => f(-x) === f(x)) ? 0 : xs.every(x => f(-x) === -f(x)) && f(0) === 0 ? 1 : 2; if (k !== c.want) B('parity table', p); }
      if (c.f && c.kind !== undefined && par(c.f) !== c.kind) B('parity algebra', p);
      if (L === 2 && !p.parts[0].check(typed(p.parts[0].answerTex.slice(1, -1))).ok) B('f(-x) own', p); }
    // lines and inequalities: shown points on the line, shading by testing a point
    { const p = W.graphLinear.generate(L, R(10), ctx), c = p._check; const g = p.parts[0];
      if (g.type === 'graph') { if (g.check.call({ ...g }, [{ x: 0, y: 99 }, { x: 1, y: 99 }]).ok) B('line accepts off points', p); }
      else { const ck = g.check; if (!ck(c.L.B === 0 ? `x = ${c.L.C / c.L.A}` : `${c.L.B}y = ${c.L.C} - ${c.L.A}x`).ok) B('line write std form', p); } }
    { const p = W.graphIneq.generate(L, R(11), ctx), c = p._check;
      const test = c.vertical ? { x: c.L.C / c.L.A + 1, y: 0 } : { x: 0, y: c.L.C / c.L.B + 1 }; // a point on the + side
      const ineq = p.prompt.match(/\$(.*?)\$/)[1].replace(/\\le/g, '<=').replace(/\\ge/g, '>=');
      const [lhs, op, rhs] = ineq.split(/\s(<=|>=|<|>)\s/); const ev = e => evalL(parseL(typed(e)), { x: test.x, y: test.y });
      const holds = { '<': ev(lhs) < ev(rhs), '>': ev(lhs) > ev(rhs), '<=': ev(lhs) <= ev(rhs), '>=': ev(lhs) >= ev(rhs) }[op];
      const plusSide = c.vertical ? 1 : 0; // right / above
      if ((p.parts[2].answer === plusSide) !== holds) B('shade side', p);
      if (p.parts[1].answer !== (op.length === 1 ? 1 : 0)) B('line style', p);
      const sol = p.solution.match(/test point \$\(0, 0\)\$: it (makes the inequality (true|false))/); if (sol) { const t0 = { '<': ev2(lhs, 0, 0) < ev2(rhs, 0, 0), '>': ev2(lhs, 0, 0) > ev2(rhs, 0, 0), '<=': ev2(lhs, 0, 0) <= ev2(rhs, 0, 0), '>=': ev2(lhs, 0, 0) >= ev2(rhs, 0, 0) }[op]; if ((sol[2] === 'true') !== t0) B('test point words', p); }
      function ev2(e, x, y) { return evalL(parseL(typed(e)), { x, y }); } }
    // growth and percent
    { const p = W.growthPercent.generate(L, R(12), ctx), c = p._check;
      if (L === 3 && c.interest !== undefined) { if (!near(c.P * ((1 + c.r / 100) ** c.t - 1), c.interest)) B('interest', p); if (!p.parts[1].check(((1 + c.r / 100) ** c.t * 100 - 100).toFixed(3)).ok) B('pct 3 places', p); if (p.parts[1].check(String(c.t * c.r)).ok) B('pct naive accepted', p); }
      if (L === 3 && c.opts) { if (!(c.opts[2] > c.opts[1] && c.opts[1] > c.opts[0])) B('compound order', p); }
      if (L === 2 && !p.parts[2].check((c.a * c.b ** c.T).toFixed(2)).ok) B('money', p); }
    // piecewise from the equation: evaluate the cases independently
    { const p = W.piecewiseEval.generate(L, R(13), ctx), c = p._check;
      if (L === 1 || p.tag === 'step function') { const body = p.prompt.split('\\begin{cases}')[1].split('\\end{cases}')[0]; const rows = body.split(' \\\\ ').map(r => r.split(', & ').map(t => t.trim()));
        const sat = (cond, x) => { const toks = cond.replace(/\\le/g, '<=').replace(/\\ge/g, '>=').split(/\s*(<=|<|>=|>)\s*/); for (let i = 1; i < toks.length; i += 2) { const A = toks[i - 1] === 'x' ? x : +toks[i - 1], Bv = toks[i + 1] === 'x' ? x : +toks[i + 1], o = toks[i]; if (!(o === '<' ? A < Bv : o === '<=' ? A <= Bv : o === '>' ? A > Bv : A >= Bv)) return false; } return true; };
        p.parts.forEach(pt => { const x = +pt.label.match(/\((-?[\d.]+)\)/)[1]; const hit = rows.filter(r => sat(r[1], x)); if (hit.length !== 1) { B('cases overlap/gap at ' + x, p); return; } const want = evalL(parseL(typed(hit[0][0])), { x }); if (!near(want, pt.answer.value())) B('cases value', p); }); }
      if (L === 2) c.inputs.forEach((x, i) => { const hit = c.pieces.filter(P => { const inside = x > P.x0 && x < P.x1, at0 = x === P.x0 && P.end0 === 'closed', at1 = x === P.x1 && P.end1 === 'closed', arr = (P.end0 === 'arrow' && x < P.x0) || (P.end1 === 'arrow' && x > P.x1); return inside || at0 || at1 || arr; }); if (hit.length !== 1) B('piecewise graph not a function at ' + x, p); else if (hit[0].y0 + hit[0].m * (x - hit[0].x0) !== c.vals[i]) B('piecewise graph value', p); }); }
    // summer: linear-solutions classification by sampling
    { const p = S.linearSolutions.generate(L, R(14), ctx); const eq = p.prompt.split('$')[1].replace(/\\;/g, '');
      const aVal = L === 3 ? p.parts[0].answer.value() : 0; const [lt, rt] = eq.split('=').map(t => parseL(typed(t).replace(/a/g, `(${aVal})`)));
      const dif = x => evalL(lt, { x }) - evalL(rt, { x }); const sl = dif(1) - dif(0), k = sl !== 0 && Math.abs(sl) > 1e-9 ? 0 : Math.abs(dif(0)) < 1e-9 ? 2 : 1;
      if (L < 3) { if (p.parts[0].answer !== k) B('linear kind', p); if (k === 0 && !near(dif(p.parts[1].answer.value()), 0)) B('linear x', p); }
      else if (k !== (p.tag.includes('infinitely') ? 2 : 1)) B('linear find a', p); }
  }
  console.log('summer + unit 1 check: bad =', bad); errors += bad;
}

// ---------- Accelerated Unit 3 - Logarithms (independent checks) ----------
{
  let bad = 0; const B = (m, p) => { if (bad++ < 20) console.log('LOGS FAIL', m, JSON.stringify(p?.prompt)?.slice(0, 200)); };
  const M = await import('../js/skills/alg2/logs-accel.js' + v);
  const { parseL, evalL } = await import('../js/skills/precalc/logexpr.js' + v);
  const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
  const typed = tex => { let t = tex.replace(/\\left\(/g, '(').replace(/\\right\)/g, ')').replace(/\\[,;]/g, ' ').replace(/\\log_\{([^{}]*(?:\{[^{}]*\}[^{}]*)*)\}/g, 'log_($1)').replace(/\\log/g, 'log').replace(/\\ln/g, 'ln'), prev;
    do { prev = t; t = t.replace(/\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}/g, '(($1)/($2))').replace(/\\sqrt\[3\]\{([^{}]*)\}/g, 'cbrt($1)').replace(/\\sqrt\{([^{}]*)\}/g, 'sqrt($1)').replace(/\^\{([^{}]*)\}/g, '^($1)'); } while (t !== prev);
    return t.replace(/[{}]/g, '').trim(); };
  const ENV = { x: 2.3, y: 5.7, t: 1.4, b: 3.1 };
  const val = str => evalL(parseL(str), ENV);
  for (const L of [1, 2, 3]) for (let seed = 1; seed <= 600; seed++) {
    const R = salt => makeRng((seed * 2654435761 + L * 131 + salt * 17) >>> 0);
    // conversions: the shown answer is accepted, is the same statement, and the given form / swapped forms are rejected
    for (const sk of [M.logToExp, M.expToLog]) {
      const p = sk.generate(L, R(sk === M.logToExp ? 1 : 2)); const pt = p.parts[0], S = p._check.S;
      const ans = typed(pt.answerTex.slice(1, -1)), given = typed(p.prompt.split('$')[1]);
      if (!pt.check(ans).ok) B(sk.id + ' own answer ' + ans, p);
      const [l, r] = ans.split('='); if (!pt.check(`${r} = ${l}`).ok) B(sk.id + ' reversed sides', p);
      if (pt.check(given).ok) B(sk.id + ' accepts the given form', p);
      // both forms describe b^c = a
      const free = /[a-df-z]/.test(S.b.s + S.c.s + S.a.s); const b = val(S.b.s), c = val(S.c.s), a = val(S.a.s); if (!free && !near(b ** c, a, 1e-9)) B('statement false', p);
      if (/\\/.test(given + ans)) { B('typed leftover ' + given + ' / ' + ans, p); continue; } const [gl, gr] = given.split('='); const gv = [val(gl), val(gr)]; const [al, ar] = ans.split('='); const av = [val(al), val(ar)];
      if (!free && (!near(gv[0], gv[1], 1e-9) || !near(av[0], av[1], 1e-9))) B('equation not true', p);
      const swapped = p._check.dir === 'toExp' ? `(${S.c.s})^(${S.b.s}) = ${S.a.s}` : `log_(${S.a.s})(${S.b.s}) = ${S.c.s}`;
      if (!near(val(S.c.s) ** val(S.b.s), a, 1e-6) && pt.check(swapped).ok) B(sk.id + ' accepts swapped', p);
    }
    // evaluating: compute the log of the argument directly
    { const p = M.logEvalAccel.generate(L, R(3)); p._check.items.forEach((it, i) => {
        const argV = evalL(parseL(typed(it.arg))), bV = it.base === 'e' ? Math.E : it.base;
        const want = Math.log(argV) / Math.log(bV); if (!near(want, it.ans, 1e-9)) B(`eval ${it.tex} = ${it.ans} vs ${want}`, p);
        const a = it.ans; if (L === 1 && !Number.isInteger(a)) B('easy not whole', p);
        if (L === 2 && !(Number.isInteger(a) ? a < 0 : Math.abs(1 / a) % 1 === 0)) B('medium kind ' + a, p);
        if (L === 3 && (Number.isInteger(a) || Number.isInteger(1 / a))) B('challenging kind ' + a, p);
        if (p.parts[i].answer.value() !== a) B('eval part', p); }); }
    // word problems: model matches the story; t solves model(t) = target
    { const p = M.logWordProblems.generate(L, R(4)); const pr = p.prompt.replace(/\{,\}/g, '').replace(/,(\d{3})/g, '$1');
      const nums = [...pr.matchAll(/(\d+(?:\.\d+)?)/g)].map(m => +m[1]); const A0 = nums[0];
      const target = +pr.split(/find (?:when|the first|how long)/)[1].match(/(\d+(?:\.\d+)?)/)[1];
      const mt = parseL(typed(p.parts[0].answerTex.slice(1, -1))); const m = t => evalL(mt, { t });
      if (!near(m(0), A0)) B('model start', p);
      const pct = pr.match(/(\d+(?:\.\d+)?)%/); const per = pr.match(/(?:every|half-life (?:in the body )?is) (\d+(?:\.\d+)?)/);
      if (/compounded continuously/.test(pr)) { if (!near(m(1) / A0, Math.exp(+pct[1] / 100))) B('continuous rate', p); }
      else if (pct) { const up = /grow|earns/.test(pr); if (!near(m(1) / A0, 1 + (up ? 1 : -1) * pct[1] / 100)) B('percent rate', p); }
      else if (/18 months/.test(pr)) { if (!near(m(1.5) / A0, 3)) B('months rate', p); }
      else { const k = /half-life/.test(pr) ? 0.5 : /doubles/.test(pr) ? 2 : 3; if (!near(m(+per[1]) / A0, k)) B('period rate', p); }
      if (!p.parts[0].check(typed(p.parts[0].answerTex.slice(1, -1))).ok) B('model own', p);
      const T = p._check.T; if (!near(m(T), target, 1e-9)) B('t does not reach target', p);
      if (p.parts[1].type === 'number') { const N = p.parts[1].answer.value(); if (!(m(N) < target && m(N - 1) >= target)) B('full years', p); }
      else { if (!p.parts[1].check(T.toFixed(2)).ok) B('t 2dp', p); if (p.parts[1].check((T + 0.3).toFixed(2)).ok) B('t accepts wrong', p); } }
  }
  console.log('logs check: bad =', bad); errors += bad;
}
console.log('total errors', errors);
