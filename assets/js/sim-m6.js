/* Симулятор M6: k-средних, дендрограмма, число факторов, глубина дерева, лес и бустинг. Данные условные. Без ключей и персональных данных. */
(function () {
  'use strict';
  const { C, $, $$, E, mkSvg, lin, niceTicks, axisX, axisY, tipInit, tipOn, mean, sd, sum, Pred } = SIM;
  const fmt = (v, d) => SIM.fmt(v, d).replace('-', '−');
  const pct = (v, d) => fmt(v * 100, d == null ? 1 : d) + '%';
  const pf = p => p < .001 ? '< 0,001' : fmt(p, 3), pe = p => p < .001 ? '< 0,001' : '= ' + fmt(p, 3);
  const width = h => Math.max(320, Math.min(760, h.clientWidth || 700));
  const mt = a => a.map(q => `<div class="mt"><span>${q[0]}</span><b>${q[1]}</b>${q[2] ? `<i>${q[2]}</i>` : ''}</div>`).join('');
  const rnd = Math.random, gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const times = (n, f) => { for (let i = 0; i < n; i++) f(i); };

  /* ---------- распределения ---------- */
  function lg(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .001208650973866179, -5.395239384953e-6]; let y = x, t = x + 5.5, s = 1.000000000190015; t -= (x + .5) * Math.log(t); c.forEach(k => { s += k / ++y; }); return -t + Math.log(2.5066282746310005 * s / x); }
  function cf(a, b, x) { let c = 1, d = 1 / (1 - (a + b) * x / (a + 1)), h = d; for (let m = 1; m < 400; m++) { let k = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)); d = 1 / (1 + k * d); c = 1 + k / c; h *= d * c; k = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 / (1 + k * d); c = 1 + k / c; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-12) break; } return h; }
  function ib(a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; const t = Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? t * cf(a, b, x) / a : 1 - t * cf(b, a, 1 - x) / b; }
  const root = (f, l, h) => { for (let i = 0; i < 80; i++) { const m = (l + h) / 2; if (f(m) > 0) l = m; else h = m; } return (l + h) / 2; };
  const Fsf = (F, a, b) => F <= 0 ? 1 : ib(b / 2, a / 2, b / (b + a * F)), Fcrit = (al, a, b) => root(m => Fsf(m, a, b) - al, 0, 2000);
  const Fpdf = (x, a, b) => x <= 0 ? (a === 2 ? 1 : 0) : Math.exp(lg((a + b) / 2) - lg(a / 2) - lg(b / 2) + a / 2 * Math.log(a / b) + (a / 2 - 1) * Math.log(x) - (a + b) / 2 * Math.log(1 + a * x / b));
  const Tcrit = (al, df) => root(t => ib(df / 2, .5, df / (df + t * t)) - al, 0, 1000);
  const phi = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  function Phi(z) { const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + .5 * x), e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return z > 0 ? 1 - e / 2 : e / 2; }
  const qn = p => root(m => p - Phi(m), -8, 8);

  function bins(a, lo, hi, B) { const h = new Array(B).fill(0), w = (hi - lo) / B; a.forEach(v => { const k = Math.floor((v - lo) / w); if (k >= 0 && k < B) h[k]++; }); return { h, w, dens: h.map(c => a.length ? c / a.length / w : 0) }; }
  function path(f, lo, hi, X, Y, N) { let s = ''; N = N || 200; for (let i = 0; i <= N; i++) { const x = lo + (hi - lo) * i / N; s += (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(f(x)).toFixed(1); } return s; }
  function area(f, lo, hi, X, Y) { return hi <= lo ? '' : path(f, lo, hi, X, Y, 120) + `L${X(hi).toFixed(1)} ${Y(0)}L${X(lo).toFixed(1)} ${Y(0)}Z`; }
  const vline = (s, x, y1, y2, c, dash, w) => E('line', { x1: x, x2: x, y1, y2, stroke: c, 'stroke-width': w || 2, 'stroke-dasharray': dash || 'none' }, s);
  const text = (s, x, y, t, c, a, z) => E('text', { x, y, fill: c || C.mute, 'text-anchor': a || 'middle', 'font-size': z || 12, 'font-weight': 600 }, s, t);

  /* ---------- журнал и вопросы ---------- */
  function journal(k, cols, row) {
    const rows = [], host = $(`#${k}-jr`), empty = host.innerHTML, cp = $(`#${k}-copy`), cl = $(`#${k}-clr`);
    function show() {
      cp.disabled = cl.disabled = !rows.length;
      host.innerHTML = rows.length ? `<table class="tb"><thead><tr><th>№</th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>` : empty;
    }
    $(`#${k}-log`).onclick = () => { rows.push(row()); show(); };
    cl.onclick = () => { rows.length = 0; show(); };
    cp.onclick = async () => {
      const t = [['№', ...cols], ...rows.map((r, i) => [i + 1, ...r])].map(r => r.join('\t')).join('\n'), old = cp.textContent;
      let ok = true;
      try { await navigator.clipboard.writeText(t); } catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { ok = document.execCommand('copy'); } catch (x) { ok = false; } a.remove(); }
      cp.textContent = ok ? 'Скопировано' : 'Не удалось скопировать'; setTimeout(() => { cp.textContent = old; }, 1600);
    };
  }
  function quiz(k, qs) {
    const host = $(`#${k}-pred`); let i = 0;
    function show() {
      const q = qs[i]; host.innerHTML = '';
      const box = document.createElement('div'); host.appendChild(box); host.classList.add('pred');
      Pred(box).set(i, q[0], q[1], q[2], () => q[3]); box.classList.remove('pred');
      box.addEventListener('click', e => { if (e.target.tagName !== 'BUTTON' || $('.pnext', host)) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'ghost pnext'; b.textContent = 'Следующий вопрос'; b.onclick = () => { i = (i + 1) % qs.length; show(); }; host.appendChild(b); });
    }
    show();
  }
  const on = (ids, ev, f) => ids.forEach(i => $('#' + i).addEventListener(ev, f));

  const Y3 = '#FFD166';
  let cid = 0;
  const clip = (s, L, T, R, B) => { const id = 'cp' + (++cid), c = E('clipPath', { id }, s); E('rect', { x: L, y: T, width: R - L, height: B - T }, c); return E('g', { 'clip-path': `url(#${id})` }, s); };
  const seg = (g, x1, y1, x2, y2, c, w, dash, o) => E('line', { x1, y1, x2, y2, stroke: c, 'stroke-width': w || 2, 'stroke-dasharray': dash || 'none', opacity: o == null ? 1 : o }, g);
  const dot = (g, x, y, r, c, a) => E('circle', Object.assign({ cx: x, cy: y, r, fill: c }, a || {}), g);
  const sg = (v, d) => (v > 0 ? '+' : '') + fmt(v, d);
  /* ---------- воспроизводимые случайные числа, графики, общие расчёты ---------- */
  const seeded = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const normal = r => () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const sq = v => v * v, PAL = [C.blue, C.teal, C.pink, C.violet, Y3, C.white, C.mute];
  const set = (i, v) => { $('#' + i).value = v; }, val = i => $('#' + i).value, scenes = {};
  const word = (n, a, b, c) => { const d = n % 10, h = n % 100; return d === 1 && h !== 11 ? a : d > 1 && d < 5 && (h < 12 || h > 14) ? b : c; };
  const q95 = a => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * .95))]; };
  function box(id, H, xr, yr, xt, yt, xl, yl, lab, o) {
    o = o || {}; const host = $('#' + id); if (o.max) host.style.maxWidth = o.max + 'px';
    const W = Math.min(o.max || 760, width(host)), h = o.sq ? Math.min(H, W - 10) : H, B = h - 44, T = 14, L = 52, R = W - 14, s = mkSvg(host, W, h, lab), X = lin(xr[0], xr[1], L, R), Y = lin(yr[0], yr[1], B, T);
    axisY(s, Y, L, yt || niceTicks(yr[0], yr[1], 5), o.yf || (t => fmt(t, 0)), yl, R, R); if (xt && !xt.length) seg(s, L, B, R, B, C.axis, 1); else axisX(s, X, B, xt || niceTicks(xr[0], xr[1], 6), o.xf || (t => fmt(t, 0)), xl, T);
    return { s, X, Y, L, R, T, B, W, H: h, g: clip(s, L, T, R, B) };
  }
  const poly = (g, X, Y, xs, ys, c, w, dash) => E('path', { d: xs.map((x, i) => (i ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(ys[i]).toFixed(1)).join(''), fill: 'none', stroke: c, 'stroke-width': w || 2, 'stroke-dasharray': dash || 'none', 'stroke-linejoin': 'round' }, g);
  const d2 = (a, b) => sq(a[0] - b[0]) + sq(a[1] - b[1]);
  function range2(P) { const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), h = Math.max(x1 - x0, y1 - y0) / 2 * 1.08; return [[(x0 + x1) / 2 - h, (x0 + x1) / 2 + h], [(y0 + y1) / 2 - h, (y0 + y1) / 2 + h]]; }

  /* k-средних */
  function lloyd(P, c) {
    c = c.map(q => q.slice()); const k = c.length, a = new Array(P.length).fill(-1); let ch = true, it = 0;
    while (ch && it++ < 200) { ch = false; P.forEach((p, i) => { let b = 0, m = Infinity; for (let j = 0; j < k; j++) { const d = d2(p, c[j]); if (d < m) { m = d; b = j; } } if (a[i] !== b) { a[i] = b; ch = true; } }); for (let j = 0; j < k; j++) { let x = 0, y = 0, n = 0; P.forEach((p, i) => { if (a[i] === j) { x += p[0]; y += p[1]; n++; } }); if (n) c[j] = [x / n, y / n]; } }
    return { a, c, k, J: sum(P.map((p, i) => d2(p, c[a[i]]))) };
  }
  function startRnd(P, k, r) { const u = new Set(); while (u.size < k) u.add(Math.floor(r() * P.length)); return [...u].map(i => P[i]); }
  function startPP(P, k, r) { const c = [P[Math.floor(r() * P.length)]]; while (c.length < k) { const w = P.map(p => Math.min(...c.map(q => d2(p, q)))); let t = r() * sum(w), i = 0; while (i < P.length - 1 && (t -= w[i]) > 0) i++; c.push(P[i]); } return c; }
  function kbest(P, k, r, tries) { let b = null; for (let i = 0; i < tries; i++) { const q = lloyd(P, startPP(P, k, r)); if (!b || q.J < b.J - 1e-9) b = q; } return b; }
  function silh(P, a, k) {
    if (k < 2) return null; const n = P.length, N = new Array(k).fill(0); a.forEach(q => N[q]++); let S = 0;
    for (let i = 0; i < n; i++) { const m = new Array(k).fill(0); for (let j = 0; j < n; j++) m[a[j]] += Math.sqrt(d2(P[i], P[j])); if (N[a[i]] < 2) continue; const A = m[a[i]] / (N[a[i]] - 1); let B = Infinity; for (let j = 0; j < k; j++) if (j !== a[i] && N[j]) B = Math.min(B, m[j] / N[j]); S += (B - A) / Math.max(A, B); }
    return S / n;
  }

  /* иерархическая кластеризация: формулы Ланса – Уильямса, высоты как в scipy */
  function linkage(P, me) {
    const n = P.length, D = P.map(p => P.map(q => me === 'w' ? d2(p, q) : Math.sqrt(d2(p, q)))), act = P.map((_, i) => i), sz = P.map(() => 1), id = P.map((_, i) => i), Z = [];
    for (let s = 0; s < n - 1; s++) {
      let bi = -1, bj = -1, m = Infinity; for (let u = 0; u < act.length; u++) for (let v = u + 1; v < act.length; v++) { const d = D[act[u]][act[v]]; if (d < m) { m = d; bi = act[u]; bj = act[v]; } }
      Z.push([id[bi], id[bj], me === 'w' ? Math.sqrt(m) : m, sz[bi] + sz[bj]]);
      act.forEach(k => { if (k === bi || k === bj) return; const a = D[bi][k], b = D[bj][k], ni = sz[bi], nj = sz[bj], nk = sz[k]; D[bi][k] = D[k][bi] = me === 's' ? Math.min(a, b) : me === 'c' ? Math.max(a, b) : me === 'a' ? (ni * a + nj * b) / (ni + nj) : ((ni + nk) * a + (nj + nk) * b - nk * m) / (ni + nj + nk); });
      sz[bi] += sz[bj]; id[bi] = n + s; act.splice(act.indexOf(bj), 1);
    }
    return Z;
  }
  function cutTree(Z, n, k) { const pa = Array.from({ length: 2 * n - 1 }, (_, i) => i), f = i => pa[i] === i ? i : f(pa[i]); for (let s = 0; s < n - k; s++) { pa[f(Z[s][0])] = n + s; pa[f(Z[s][1])] = n + s; } const m = new Map(); return Array.from({ length: n }, (_, i) => { const r = f(i); if (!m.has(r)) m.set(r, m.size); return m.get(r); }); }
  /* доля объектов, попавших в «свои» группы при лучшем соответствии номеров */
  function agree(tr, a, k) { const ix = tr.map((q, i) => i).filter(i => tr[i] >= 0), g = Math.max(...tr) + 1, M = Array.from({ length: g }, () => new Array(k).fill(0)); ix.forEach(i => M[tr[i]][a[i]]++); const go = (r, u) => { if (r === g) return 0; let b = go(r + 1, u); for (let j = 0; j < k; j++) if (!(u >> j & 1)) b = Math.max(b, M[r][j] + go(r + 1, u | 1 << j)); return b; }; return go(0, 0) / ix.length; }

  /* матрицы: Якоби, обратная, варимакс */
  function eig(A) {
    const n = A.length, a = A.map(r => r.slice()), V = A.map((_, i) => A.map((_, j) => +(i === j)));
    for (let s = 0; s < 60; s++) {
      let o = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) o += sq(a[i][j]); if (o < 1e-18) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) { if (Math.abs(a[p][q]) < 1e-14) continue; const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), S = t * c; for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - S * y; a[k][q] = S * x + c * y; } for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - S * y; a[q][k] = S * x + c * y; } for (let k = 0; k < n; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - S * y; V[k][q] = S * x + c * y; } }
    }
    const o = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i]); return { l: o.map(i => a[i][i]), v: o.map(i => V.map(r => r[i])) };
  }
  function inv(A) { const n = A.length, m = A.map((r, i) => r.concat(A.map((_, j) => +(i === j)))); for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(m[k][i]) > Math.abs(m[p][i])) p = k; [m[i], m[p]] = [m[p], m[i]]; const d = m[i][i]; for (let j = 0; j < 2 * n; j++) m[i][j] /= d; for (let k = 0; k < n; k++) if (k !== i) { const f = m[k][i]; for (let j = 0; j < 2 * n; j++) m[k][j] -= f * m[i][j]; } } return m.map(r => r.slice(n)); }
  function cormat(X) { const n = X.length, p = X[0].length, m = Array(p).fill(0), s = Array(p).fill(0); X.forEach(r => r.forEach((v, j) => { m[j] += v / n; })); X.forEach(r => r.forEach((v, j) => { s[j] += sq(v - m[j]); })); const R = m.map(() => Array(p).fill(1)); for (let i = 0; i < p; i++) for (let j = i + 1; j < p; j++) { let c = 0; for (let k = 0; k < n; k++) c += (X[k][i] - m[i]) * (X[k][j] - m[j]); R[i][j] = R[j][i] = c / Math.sqrt(s[i] * s[j]); } return R; }
  function kmo(R) { const I = inv(R), p = R.length; let a = 0, b = 0; for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) if (i !== j) { a += sq(R[i][j]); b += sq(I[i][j]) / (I[i][i] * I[j][j]); } return a / (a + b); }
  function chi2sf(x, k) { const a = k / 2, z = x / 2; if (z <= 0) return 1; if (z < a + 1) { let t = 1 / a, s = t, n = a; for (let i = 0; i < 1000; i++) { n++; t *= z / n; s += t; if (t < s * 1e-14) break; } return 1 - s * Math.exp(-z + a * Math.log(z) - lg(a)); } let b = z + 1 - a, c = 1e300, d = 1 / b, h = d; for (let i = 1; i < 1000; i++) { const an = -i * (i - a); b += 2; d = 1 / (an * d + b); c = b + an / c; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-14) break; } return h * Math.exp(-z + a * Math.log(z) - lg(a)); }
  function bart(R, n) { const p = R.length, l = eig(R).l, x = -(n - 1 - (2 * p + 5) / 6) * sum(l.map(Math.log)), df = p * (p - 1) / 2; return { x, df, p: chi2sf(x, df) }; }
  function varimax(L) { /* нормировка Кайзера, попарные повороты */
    const p = L.length, m = L[0].length, h = L.map(r => Math.sqrt(sum(r.map(sq))) || 1), A = L.map((r, i) => r.map(v => v / h[i])); if (m > 1) for (let it = 0; it < 100; it++) { let mv = 0; for (let a = 0; a < m; a++) for (let b = a + 1; b < m; b++) { let u = 0, v = 0, c = 0, d = 0; for (let i = 0; i < p; i++) { const x = A[i][a], y = A[i][b], U = x * x - y * y, V = 2 * x * y; u += U; v += V; c += U * U - V * V; d += 2 * U * V; } const f = Math.atan2(d - 2 * u * v / p, c - (u * u - v * v) / p) / 4; mv = Math.max(mv, Math.abs(f)); const co = Math.cos(f), si = Math.sin(f); for (let i = 0; i < p; i++) { const x = A[i][a], y = A[i][b]; A[i][a] = co * x + si * y; A[i][b] = -si * x + co * y; } } if (mv < 1e-8) break; }
    const o = A[0].map((_, j) => j), ss = j => sum(A.map((r, i) => sq(r[j] * h[i]))); o.sort((a, b) => ss(b) - ss(a)); const sgn = o.map(j => sum(A.map((r, i) => (r[j] * h[i]) ** 3)) < 0 ? -1 : 1); return A.map((r, i) => o.map((j, t) => sgn[t] * r[j] * h[i]));
  }

  /* дерево CART: критерий – сумма квадратов, для ответа 0/1 это то же, что Джини */
  function cart(X, y, idx, D, dep, bx) {
    dep = dep || 0; bx = bx || [0, 10, 0, 10]; const n = idx.length; let S = 0; idx.forEach(i => { S += y[i]; }); const nd = { v: S / n, n, d: dep, bx }; let pure = true; for (let i = 1; i < n; i++) if (y[idx[i]] !== y[idx[0]]) { pure = false; break; } if (dep >= D || n < 2 || pure) return nd;
    let best = -Infinity, bf = -1, bt = 0; const p = X[0].length;
    for (let f = 0; f < p; f++) { const o = idx.slice().sort((a, b) => X[a][f] - X[b][f]); let s = 0; for (let i = 0; i < n - 1; i++) { s += y[o[i]]; const a = X[o[i]][f], b = X[o[i + 1]][f]; if (b <= a) continue; const g = s * s / (i + 1) + sq(S - s) / (n - i - 1); if (g > best + 1e-10) { best = g; bf = f; bt = (a + b) / 2; } } }
    if (bf < 0) return nd; const l = [], r = []; idx.forEach(i => (X[i][bf] <= bt ? l : r).push(i)); const L = bx.slice(), R = bx.slice(); L[2 * bf + 1] = bt; R[2 * bf] = bt; nd.f = bf; nd.t = bt; nd.l = cart(X, y, l, D, dep + 1, L); nd.r = cart(X, y, r, D, dep + 1, R); return nd;
  }
  const down = (t, x, D) => { while (t.l && t.d < D) t = x[t.f] <= t.t ? t.l : t.r; return t.v; };
  const leaves = (t, D) => t.l && t.d < D ? leaves(t.l, D).concat(leaves(t.r, D)) : [t];
  const accs = (t, X, y, M) => { const c = Array(M + 1).fill(0); X.forEach((x, i) => { let q = t; for (let D = 0; D <= M; D++) { if (q.d === D - 1 && q.l) q = x[q.f] <= q.t ? q.l : q.r; c[D] += +((q.v > .5) === (y[i] === 1)); } }); return c.map(v => v / X.length); };
  function logit(X, y) { let b = [0, 0, 0]; for (let it = 0; it < 30; it++) { const g = [0, 0, 0], H = [[1e-9, 0, 0], [0, 1e-9, 0], [0, 0, 1e-9]]; X.forEach((x, i) => { const z = [1, x[0], x[1]], p = 1 / (1 + Math.exp(-(b[0] + b[1] * x[0] + b[2] * x[1]))), w = p * (1 - p); for (let a = 0; a < 3; a++) { g[a] += (y[i] - p) * z[a]; for (let c = 0; c < 3; c++) H[a][c] += w * z[a] * z[c]; } }); const I = inv(H), d = I.map(r => sum(r.map((v, j) => v * g[j]))); b = b.map((v, j) => v + d[j]); if (Math.max(...d.map(Math.abs)) < 1e-9 || Math.max(...b.map(Math.abs)) > 200) break; } return b; }
  /* ансамбль деревьев по одному признаку */
  function ens(x, y, ev, o) {
    const n = x.length, X = x.map(v => [v]), all = x.map((_, i) => i), N = o.N, r = seeded(o.seed), m0 = mean(y), out = ev.map(() => []), acc = ev.map(e => new Float64Array(e.length).fill(o.boost ? m0 : 0)); let res = o.boost ? y.map(v => v - m0) : y;
    for (let t = 0; t < N; t++) { const tr = cart(X, res, o.boost ? all : all.map(() => Math.floor(r() * n)), o.D); ev.forEach((e, k) => { const a = acc[k]; for (let i = 0; i < e.length; i++) a[i] += (o.boost ? o.lr : 1) * down(tr, [e[i]], 99); out[k].push(o.boost ? a.slice() : a.map(v => v / (t + 1))); }); if (o.boost) res = res.map((v, i) => v - o.lr * down(tr, X[i], 99)); }
    return out;
  }
  SIM.m6 = { seeded, normal, lloyd, kbest, silh, linkage, cutTree, eig, cormat, kmo, bart, varimax, cart, accs, logit, ens };

  /* ================= 1. k-средних ================= */
  scenes.km = (function () {
    const v = i => +val('k-' + i), N = 150, KM = 7; let seed = 1, st = 0, runs = 0, bad = 0, cache = null, ref = null;
    function gen(g, sep, r) { const z = normal(r), R = g < 2 ? 0 : sep / (2 * Math.sin(Math.PI / g)); return Array.from({ length: N }, (_, i) => { const a = 2 * Math.PI * (i % g) / g + .4; return [20 + R * Math.cos(a) + z(), 20 + R * Math.sin(a) + z()]; }); }
    function noise() { if (ref) return ref; const r = seeded(77), q = Array.from({ length: KM + 1 }, () => []); for (let b = 0; b < 40; b++) { const P = gen(1, 0, r); for (let k = 2; k <= KM; k++) q[k].push(silh(P, kbest(P, k, r, 4).a, k)); } return ref = q.map(a => a.length ? q95(a) : null); }
    function base() { const g = +val('k-g'), s = v('s'), key = [g, s, seed].join(); if (cache && cache.key === key) return cache; const P = gen(g, s, seeded(seed * 100 + g)), r = seeded(5), B = [null]; for (let k = 1; k <= KM; k++) { const q = kbest(P, k, r, 40); q.s = silh(P, q.a, k); B.push(q); } let kb = 2; for (let k = 3; k <= KM; k++) if (B[k].s > B[kb].s) kb = k; return cache = { key, g, sp: s, P, B, kb }; }
    function calc() { const b = base(), k = v('k'); let q = b.B[k]; if (st) { q = lloyd(b.P, startRnd(b.P, k, seeded(9000 + st))); q.s = silh(b.P, q.a, k); } return { b, k, q, bestJ: b.B[k].J, ref: noise()[k] }; }
    const clear = () => { st = runs = bad = 0; };
    function init() {
      on(['k-s', 'k-k'], 'input', () => { clear(); update(); }); on(['k-g'], 'change', () => { clear(); update(); }); $('#k-new').onclick = () => { seed++; clear(); update(); }; $('#k-1').onclick = () => { st++; update(); }; $('#k-b').onclick = () => { st = 0; update(); };
      $('#k-100').onclick = () => { const b = base(), k = v('k'); times(100, () => { runs++; if (lloyd(b.P, startRnd(b.P, k, rnd)).J > b.B[k].J * 1.001) bad++; }); update(); };
      $('#k-0').onclick = () => { seed = 1; clear(); set('k-g', 3); set('k-s', 6); set('k-k', 2); update(); };
      quiz('k', [
        ['Инерция уменьшилась, когда k увеличили с 4 до 5. Значит, пять кластеров лучше четырёх?', ['Да, чем меньше инерция, тем лучше', 'Нет, инерция почти всегда уменьшается с ростом k', 'Да, если k-средних запускали много раз'], 1, 'При k, равном числу объектов, инерция равна нулю. Поэтому смотрят не на саму инерцию, а на то, где она перестаёт быстро падать, и на силуэт.'],
        ['k-средних запустили на данных без групп и задали k = 4. Что он вернёт?', ['Сообщит, что групп нет', 'Один кластер', 'Четыре кластера'], 2, 'Метод всегда делит данные ровно на столько частей, сколько попросили. Есть ли группы, проверяет аналитик.']
      ]);
      journal('k', ['Групп на самом деле', 'Расстояние', 'k', 'Старт', 'Инерция', 'Силуэт', 'Порог без групп', 'Лучшее k по силуэту', 'Неудачных стартов'], () => { const r = calc(); return [r.b.g === 1 ? 'нет' : r.b.g, r.b.g === 1 ? '—' : r.b.sp + 'σ', r.k, st ? 'один случайный' : 'лучший из 40', fmt(r.q.J, 0), r.k > 1 ? fmt(r.q.s, 2) : '—', r.k > 1 ? fmt(r.ref, 2) : '—', r.b.kb, runs ? pct(bad / runs, 0) : '—']; });
    }
    function update() {
      const r = calc(), { b, k, q } = r, no = b.g === 1; $('#k-s-o').textContent = no ? 'групп нет' : b.sp + 'σ'; $('#k-s').disabled = no; $('#k-k-o').textContent = k;
      const [xr, yr] = range2(b.P), f = box('k-top', 420, xr, yr, null, null, 'Покупок в год', 'Средний чек, тыс. тенге', 'Клиенты и кластеры', { max: 520, sq: 1 });
      b.P.forEach((p, i) => dot(f.g, f.X(p[0]), f.Y(p[1]), 4, PAL[q.a[i]], { opacity: .85 })); q.c.forEach((c, j) => { E('circle', { cx: f.X(c[0]), cy: f.Y(c[1]), r: 10, fill: 'none', stroke: '#031024', 'stroke-width': 7 }, f.g); E('circle', { cx: f.X(c[0]), cy: f.Y(c[1]), r: 10, fill: PAL[j], stroke: '#fff', 'stroke-width': 3 }, f.g); });
      const J = b.B.slice(1).map(z => z.J), ks = J.map((_, i) => i + 1), e = box('k-mid', 210, [.7, KM + .3], [0, J[0] * 1.08], ks, null, 'Число кластеров k', 'Инерция', 'Метод локтя'); poly(e.g, e.X, e.Y, ks, J, C.teal, 3); ks.forEach(i => tipOn(dot(e.s, e.X(i), e.Y(J[i - 1]), i === k ? 7 : 4.5, i === k ? C.white : C.teal), () => `<b>k = ${i}</b><br>инерция ${fmt(J[i - 1], 0)}`));
      const S = b.B.slice(2).map(z => z.s), rf = noise().slice(2), kk = ks.slice(1), hi = Math.max(.6, ...S) * 1.12, h = box('k-bot', 210, [.7, KM + .3], [0, hi], ks, null, 'Число кластеров k', 'Средний силуэт', 'Силуэт', { yf: t => fmt(t, 1) }), w = (h.X(2) - h.X(1)) * .5;
      kk.forEach((i, j) => tipOn(E('rect', { x: h.X(i) - w / 2, y: h.Y(Math.max(0, S[j])), width: w, height: Math.max(1, h.B - h.Y(Math.max(0, S[j]))), rx: 2, fill: i === k ? C.white : S[j] > rf[j] ? C.teal : C.mute }, h.s), () => `<b>k = ${i}</b><br>силуэт ${fmt(S[j], 2)}<br>порог ${fmt(rf[j], 2)}`)); poly(h.g, h.X, h.Y, kk, rf, Y3, 2, '6 4');
      const worse = q.J > r.bestJ * 1.001;
      $('#k-m').innerHTML = mt([['Инерция', fmt(q.J, 0), st ? 'лучшая возможная: ' + fmt(r.bestJ, 0) : 'лучшая из 40 запусков'], ['Силуэт', k > 1 ? fmt(q.s, 2) : '—', k > 1 ? 'порог без групп ' + fmt(r.ref, 2) : 'нужно хотя бы 2 кластера'], ['Лучшее k по силуэту', b.kb, 'силуэт ' + fmt(b.B[b.kb].s, 2)], ['Неудачных стартов', runs ? pct(bad / runs, 0) : '—', runs ? 'из ' + runs : 'нажмите «+100 стартов»']]);
      let t = st ? (worse ? `<p><b class="r">Неудачный старт.</b> Метод остановился, хотя есть разбиение лучше: инерция ${fmt(q.J, 0)} вместо ${fmt(r.bestJ, 0)}. Посмотрите, где два центра делят одну группу.</p>` : '<p><b class="g">Удачный старт:</b> найдено лучшее разбиение. Попробуйте ещё несколько.</p>') : '';
      t += no ? `<p><b>Групп в данных нет</b>, это одно облако. Но k-средних разделил его на ${k} ${word(k, 'часть', 'части', 'частей')}: столько его попросили. ${k > 1 ? (b.B[k].s <= r.ref ? 'Силуэт не выше порога: такой бывает и без групп, поэтому считать эти кластеры настоящими нет оснований.' : 'Силуэт чуть выше порога: такое случайно бывает примерно в 5% случаев.') : ''}</p>` : b.B[b.kb].s <= noise()[b.kb] ? '<p><b class="r">Группы есть, но силуэт их не видит:</b> они слишком близко и сливаются в одно облако.</p>' : b.kb === b.g ? `<p><b class="g">Силуэт указал верное число групп: ${b.g}.</b> ${k === b.g ? '' : k < b.g ? 'Сейчас k меньше, и разные группы попали в один кластер.' : 'Сейчас k больше, и настоящие группы разрезаны на части.'}</p>` : `<p><b class="r">Силуэт выбрал k = ${b.kb}, а групп ${b.g}.</b> Соседние группы перекрываются, и объединить их кажется выгоднее.</p>`;
      $('#k-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 2. дендрограмма ================= */
  scenes.hc = (function () {
    const v = i => +val('h-' + i); let seed = 1;
    function data() {
      const ty = val('h-t'), sp = v('s'), z = normal(seeded(400 + seed)), P = [], T = [];
      if (ty === 'l') { for (let g = 0; g < 2; g++) for (let i = 0; i < 13; i++) { P.push([i * 1.15 + .15 * z(), g * sp * .6 + .3 * z()]); T.push(g); } }
      else { const c = [[0, 0], [sp, 0], [sp / 2, sp * .87]]; for (let i = 0; i < 24; i++) { P.push([c[i % 3][0] + .75 * z(), c[i % 3][1] + .75 * z()]); T.push(i % 3); } if (ty === 'b') { const m = Math.round(sp * 1.3); for (let i = 0; i < m; i++) { P.push([sp * (i + .5) / m, .18 * z()]); T.push(-1); } } if (ty === 'o') { P.push([sp * 1.9, sp * 1.7]); T.push(-1); } }
      return { ty, sp, P, T };
    }
    function calc() { const d = data(), n = d.P.length, me = val('h-m'), Z = linkage(d.P, me), k = v('k'), a = cutTree(Z, n, k); let gk = 2, gm = -1; for (let q = 2; q <= 8; q++) { const g = Z[n - q][2] - Z[n - q - 1][2]; if (g > gm) { gm = g; gk = q; } } const sz = Array(k).fill(0); a.forEach(q => sz[q]++); return Object.assign(d, { n, me, Z, k, a, gk, sz: sz.sort((x, y) => y - x), ok: agree(d.T, a, k), tk: d.ty === 'l' ? 2 : 3 }); }
    function init() {
      on(['h-s', 'h-k'], 'input', () => update()); on(['h-t', 'h-m'], 'change', () => update()); $('#h-new').onclick = () => { seed++; update(); }; $('#h-g').onclick = () => { set('h-k', calc().gk); update(); };
      $('#h-0').onclick = () => { seed = 1; set('h-t', 'r'); set('h-m', 's'); set('h-s', 5); set('h-k', 3); update(); };
      quiz('h', [
        ['Два объекта стоят на рисунке рядом, но соединяются только на самом верху дендрограммы. Похожи ли они?', ['Да, раз стоят рядом', 'Нет: сходство показывает высота соединения', 'По дендрограмме это узнать нельзя'], 1, 'Порядок веток внизу почти произволен. Важна высота, на которой две ветки соединились.'],
        ['Какой метод связи чаще всего даёт «цепочки»: один большой кластер и несколько одиночек?', ['Одиночная связь', 'Полная связь', 'Метод Уорда'], 0, 'Одиночной связи достаточно одной близкой пары, чтобы соединить две группы. Точки-посредники выстраиваются в цепочку.']
      ]);
      journal('h', ['Данные', 'Расстояние', 'Метод связи', 'Кластеров', 'Размеры кластеров', 'Верно сгруппировано', 'Скачок указывает на k'], () => { const r = calc(); return [$('#h-t').selectedOptions[0].text, fmt(r.sp, 0), $('#h-m').selectedOptions[0].text, r.k, r.sz.join(', '), pct(r.ok, 0), r.gk]; });
    }
    function update() {
      const r = calc(), { P, Z, n, k, a } = r; $('#h-s-o').textContent = fmt(r.sp, 0); $('#h-k-o').textContent = k; const col = q => PAL[q % 7];
      const [xr, yr] = range2(P), f = box('h-top', 400, xr, yr, null, null, 'Признак 1', 'Признак 2', 'Объекты', { max: 520, sq: 1 });
      P.forEach((p, i) => { const x = f.X(p[0]), y = f.Y(p[1]); if (r.T[i] < 0) E('rect', { x: x - 6, y: y - 6, width: 12, height: 12, fill: col(a[i]), stroke: '#fff', 'stroke-width': 1.5 }, f.g); else dot(f.g, x, y, 6.5, col(a[i])); });
      const ord = [], tr = i => { if (i < n) ord.push(i); else { tr(Z[i - n][0]); tr(Z[i - n][1]); } }; tr(2 * n - 2); const pos = Array(2 * n - 1), H = i => i < n ? 0 : Z[i - n][2], top = Z[n - 2][2] * 1.06, d = box('h-bot', 330, [-1, n], [0, top], [], null, '', 'Высота соединения', 'Дендрограмма', { yf: t => fmt(t, top < 4 ? 1 : 0) });
      ord.forEach((q, i) => { pos[q] = i; if (r.T[q] < 0) E('rect', { x: d.X(i) - 5, y: d.B + 5, width: 10, height: 10, fill: col(a[q]), stroke: '#fff' }, d.s); else dot(d.s, d.X(i), d.B + 10, 5, col(a[q])); });
      const cl = i => i < n ? a[i] : cl(Z[i - n][0]); Z.forEach((z, s) => { const x1 = pos[z[0]], x2 = pos[z[1]]; pos[n + s] = (x1 + x2) / 2; const c = s < n - k ? col(cl(z[0])) : C.white, y = d.Y(z[2]); E('path', { d: `M${d.X(x1)} ${d.Y(H(z[0]))}V${y}H${d.X(x2)}V${d.Y(H(z[1]))}`, fill: 'none', stroke: c, 'stroke-width': 2 }, d.g); });
      text(d.s, (d.L + d.R) / 2, d.B + 36, 'Объекты', C.mute); const cy = k === 1 ? top * .995 : (Z[n - k][2] + Z[n - k - 1][2]) / 2; seg(d.s, d.L, d.Y(cy), d.R, d.Y(cy), Y3, 2, '7 4');
      $('#h-mt').innerHTML = mt([['Верно сгруппировано', pct(r.ok, 0), r.ty === 'b' || r.ty === 'o' ? 'квадраты не учитываются' : 'объектов'], ['Размеры кластеров', r.sz.join(', ')], ['Скачок указывает на', r.gk + ' ' + word(r.gk, 'кластер', 'кластера', 'кластеров'), 'самый большой разрыв высот'], ['Групп на самом деле', r.tk, r.ty === 'o' ? 'и один выброс' : r.ty === 'b' ? 'и мостик между двумя' : '']]);
      const s = r.me === 's', w = r.me === 'w'; let t = r.ok > .999 ? `<p><b class="g">Все группы найдены верно.</b>${r.k > r.tk && r.ty === 'o' ? ' Выброс выделен отдельно.' : ''}</p>` : `<p><b class="r">Верно сгруппировано ${pct(r.ok, 0)}.</b> ${k < r.tk ? 'Кластеров меньше, чем групп: опустите линию разреза.' : ''}</p>`;
      t += r.ty === 'b' ? (s ? '<p>Точки мостика стоят близко друг к другу. Одиночная связь идёт по ним, как по ступенькам, и соединяет две разные группы.</p>' : '<p>Этот метод смотрит на группы целиком, поэтому мостик ему мешает меньше.</p>') : r.ty === 'l' ? (s ? '<p>Внутри полосы соседи близко, и одиночная связь собирает её целиком. Здесь её склонность к цепочкам полезна.</p>' : '<p>Метод ищет компактные группы. Концы полосы далеки друг от друга, поэтому ему выгоднее резать полосы поперёк.</p>') : r.ty === 'o' ? (k === 3 && r.ok < .99 ? '<p>Выброс занял отдельный кластер, и на настоящие группы одного кластера не хватило. Попробуйте 4.</p>' : w && k === 3 ? '<p>Метод Уорда присоединил выброс к ближайшей группе. Он остался незаметным, но исказил её среднее.</p>' : '<p>Выброс легко узнать на дендрограмме: одиночная ветка, которая присоединяется очень высоко.</p>') : '<p>Группы округлые и стоят отдельно. Сравните методы и уменьшите расстояние: где они начнут ошибаться?</p>';
      $('#h-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 3. число факторов ================= */
  scenes.pc = (function () {
    const v = i => +val('p-' + i), NS = [30, 50, 100, 200, 500], p = 9, GR = [[], [9], [5, 4], [3, 3, 3]], PA = {}; let seed = 1, runs = 0, kz = 0, pl = 0, kn = 0; const n = () => NS[v('n')];
    const own = m => { const o = []; GR[m].forEach((c, j) => times(c, () => o.push(j))); return o; };
    function make(m, L, n, z) { const o = own(m), e = Math.sqrt(1 - L * L); return Array.from({ length: n }, () => { const f = [z(), z(), z()]; return Array.from({ length: p }, (_, j) => m ? L * f[o[j]] + e * z() : z()); }); }
    function par(n) { if (PA[n]) return PA[n]; const z = normal(seeded(31)), q = Array.from({ length: p }, () => []); times(300, () => eig(cormat(make(0, 0, n, z))).l.forEach((l, i) => q[i].push(l))); return PA[n] = q.map(q95); }
    const cnt = (l, t) => { let i = 0; while (i < p && l[i] > (t ? t[i] : 1)) i++; return i; };
    function calc() { const m = +val('p-f'), L = v('l') / 100, N = n(), R = cormat(make(m, L, N, normal(seeded(600 + seed)))), e = eig(R), t = par(N), k = v('k'), A = varimax(R.map((_, i) => e.l.slice(0, k).map((l, j) => e.v[j][i] * Math.sqrt(l)))); return { m, L, N, R, l: e.l, t, k, A, km: kmo(R), b: bart(R, N), kz: cnt(e.l), pl: cnt(e.l, t), ex: sum(e.l.slice(0, k)) / p }; }
    const clear = () => { runs = kz = pl = kn = 0; };
    function init() {
      on(['p-l', 'p-n'], 'input', () => { clear(); update(); }); on(['p-k'], 'input', () => update()); on(['p-f'], 'change', () => { clear(); update(); }); $('#p-new').onclick = () => { seed++; update(); };
      $('#p-500').onclick = () => { const m = +val('p-f'), L = v('l') / 100, N = n(), t = par(N); times(500, () => { const l = eig(cormat(make(m, L, N, gauss))).l, a = cnt(l); runs++; kn += a; kz += +(a === m); pl += +(cnt(l, t) === m); }); update(); };
      $('#p-0').onclick = () => { seed = 1; clear(); set('p-f', 2); set('p-l', 70); set('p-n', 2); set('p-k', 2); update(); };
      quiz('p', [
        ['Показатели никак не связаны, но выборка небольшая. Будет ли первое собственное значение больше 1?', ['Нет, все будут равны 1', 'Да, почти наверняка', 'Только при n больше 500'], 1, 'Сумма собственных значений равна числу показателей, и случайные корреляции делают их неравными. Поэтому правило «больше 1» находит факторы даже там, где их нет.'],
        ['Взяли на один фактор больше, чем нужно. Как это обычно заметно по нагрузкам?', ['У лишнего фактора одна большая нагрузка или ни одной', 'Все нагрузки станут равны', 'Доля объяснённой дисперсии уменьшится'], 0, 'Лишний фактор описывает один показатель или случайный шум. А объяснённая дисперсия с каждым новым фактором только растёт.']
      ]);
      journal('p', ['Факторов на самом деле', 'Нагрузка', 'n', 'KMO', 'Бартлетт, p', 'Правило «больше 1»', 'Параллельный анализ', 'Оставлено', 'Дисперсия', 'Выборок', '«Больше 1» верно', 'Параллельный верно'], () => { const r = calc(); return [r.m, r.m ? fmt(r.L, 2) : '—', r.N, fmt(r.km, 2), pf(r.b.p), r.kz, r.pl, r.k, pct(r.ex, 0), runs || '—', runs ? pct(kz / runs, 0) : '—', runs ? pct(pl / runs, 0) : '—']; });
    }
    function heat(host, rows, cols, f, rl, cl, lab) { const el = $('#' + host), W = Math.min(cols > 5 ? 520 : 440, width(el)), L = 34, ch = 30, cw = (W - L - 6) / cols, H = 26 + rows * ch + 4, s = mkSvg(el, W, H, lab); el.style.maxWidth = (cols > 5 ? 520 : 440) + 'px'; for (let j = 0; j < cols; j++) text(s, L + cw * (j + .5), 16, cl(j), C.mute); for (let i = 0; i < rows; i++) { text(s, L - 8, 26 + ch * (i + .5) + 4, rl(i), C.mute, 'end'); for (let j = 0; j < cols; j++) { const q = f(i, j), a = Math.min(1, Math.abs(q)); E('rect', { x: L + cw * j + 1, y: 26 + ch * i + 1, width: cw - 2, height: ch - 2, rx: 3, fill: q < 0 ? C.pink : C.teal, opacity: .06 + .74 * a * a }, s); text(s, L + cw * (j + .5), 26 + ch * (i + .5) + 4, fmt(q, 2), a > .75 ? '#031024' : a >= .5 ? '#fff' : C.mute, 'middle', cw < 44 ? 10.5 : 12.5); } } }
    function update() {
      const r = calc(); $('#p-l').disabled = !r.m; $('#p-l-o').textContent = r.m ? fmt(r.L, 2) : 'факторов нет'; $('#p-n-o').textContent = r.N; $('#p-k-o').textContent = r.k; const xs = Array.from({ length: p }, (_, i) => i + 1);
      const f = box('p-top', 280, [.6, p + .4], [0, Math.max(...r.l, 2) * 1.1], xs, null, 'Номер компоненты', 'Собственное значение', 'Каменистая осыпь', { yf: t => fmt(t, Math.max(...r.l) < 3 ? 1 : 0) }); seg(f.s, f.L, f.Y(1), f.R, f.Y(1), C.pink, 2, '3 4'); poly(f.g, f.X, f.Y, xs, r.t, Y3, 2.5, '7 4'); poly(f.g, f.X, f.Y, xs, r.l, C.teal, 3); r.l.forEach((q, i) => tipOn(dot(f.s, f.X(i + 1), f.Y(q), 5.5, i < r.k ? C.white : C.teal), () => `<b>Компонента ${i + 1}</b><br>собственное значение ${fmt(q, 2)}<br>на случайных данных ${fmt(r.t[i], 2)}`));
      heat('p-mid', p, p, (i, j) => r.R[i][j], i => 'X' + (i + 1), j => 'X' + (j + 1), 'Корреляционная матрица'); heat('p-bot', p, r.k, (i, j) => r.A[i][j], i => 'X' + (i + 1), j => 'Компонента ' + (j + 1), 'Нагрузки после вращения');
      $('#p-m').innerHTML = mt([['KMO', fmt(r.km, 2), r.km < .5 ? 'данные не подходят' : r.km < .6 ? 'слабо' : r.km < .7 ? 'удовлетворительно' : 'хорошо'], ['Критерий Бартлетта', 'p ' + pe(r.b.p), r.b.p < .05 ? 'корреляции есть' : 'H₀ не отклоняется'], ['Правило «больше 1»', r.kz, 'на самом деле ' + r.m], ['Параллельный анализ', r.pl, 'на самом деле ' + r.m], ['Объяснённая дисперсия', pct(r.ex, 0), 'первые ' + r.k], ['«Больше 1» верно', runs ? pct(kz / runs, 0) : '—', runs ? 'из ' + fmt(runs, 0) + ' выборок' : 'нажмите «+500 выборок»'], ['Параллельный верно', runs ? pct(pl / runs, 0) : '—', runs ? '' : 'нажмите «+500 выборок»']]);
      const has = r.A[0].map((_, j) => r.A.filter(q => Math.abs(q[j]) >= .5).length), a = r.kz === r.m, c = r.pl === r.m; let t = !r.m ? `<p><b>Факторов нет:</b> показатели независимы. Но правило «больше 1» нашло ${r.kz}. Оно всегда находит хотя бы один.</p>` : a && c ? '<p><b class="g">Оба правила назвали верное число факторов.</b></p>' : c ? `<p><b class="r">Правило «больше 1» ошиблось</b> (${r.kz} вместо ${r.m}). Параллельный анализ верен: он сравнивает с тем, что даёт случайность.</p>` : a ? `<p><b>Параллельный анализ нашёл ${r.pl} вместо ${r.m}.</b> Факторы слишком слабы для такой выборки, и он осторожнее.</p>` : `<p><b class="r">Ошиблись оба правила.</b> Связи слабые, выборка мала. Увеличьте n.</p>`;
      if (r.m && r.k > r.m) t += `<p>Оставлено больше компонент, чем факторов. ${has.some(q => q < 3) ? 'У одной из них меньше трёх нагрузок от 0,5: это признак лишней.' : ''}</p>`; if (r.m && r.k < r.m) t += '<p>Оставлено меньше компонент, чем факторов: показатели разных факторов смешались.</p>'; $('#p-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 4. глубина дерева ================= */
  scenes.tr = (function () {
    const v = i => +val('t-' + i), NS = [50, 100, 200, 400, 800], M = 12, n = () => NS[v('n')], F = { b: x => x[0] > 3 && x[1] > 3, l: x => x[0] + x[1] > 10, x: x => (x[0] > 5) !== (x[1] > 5), c: x => sq(x[0] - 5) + sq(x[1] - 5) < 16 }; let seed = 1, runs = 0, s1 = 0, s2 = 0, sa = 0, cache = null;
    function make(ty, n, e, r) { const X = [], y = []; for (let i = 0; i < n; i++) { const x = [10 * r(), 10 * r()], t = +F[ty](x), u = r(); X.push(x); y.push(u < e ? 1 - t : t); } return { X, y }; }
    const ix = a => a.map((_, i) => i);
    function base() {
      const ty = val('t-t'), e = v('e') / 100, N = n(), key = [ty, e, N, seed].join(); if (cache && cache.key === key) return cache; const d = make(ty, N, e, seeded(800 + seed)), te = make(ty, 2000, e, seeded(5)), T = cart(d.X, d.y, ix(d.X), M), tr = accs(T, d.X, d.y, M), ts = accs(T, te.X, te.y, M), cv = Array(M + 1).fill(0);
      times(5, k => { const a = ix(d.X).filter(i => i % 5 !== k), b = ix(d.X).filter(i => i % 5 === k), q = accs(cart(d.X, d.y, a, M), b.map(i => d.X[i]), b.map(i => d.y[i]), M); q.forEach((z, i) => { cv[i] += z * b.length / N; }); }); let cb = 1; for (let i = 2; i <= M; i++) if (cv[i] > cv[cb] + 1e-9) cb = i;
      const w = logit(d.X, d.y), la = mean(te.X.map((x, i) => +((w[0] + w[1] * x[0] + w[2] * x[1] > 0) === (te.y[i] === 1)))); return cache = { key, ty, e, N, d, te, T, tr, ts, cv, cb, la };
    }
    const clear = () => { runs = s1 = s2 = sa = 0; };
    function init() {
      on(['t-e', 't-n', 't-d'], 'input', () => { clear(); update(); }); on(['t-t'], 'change', () => { clear(); update(); }); $('#t-new').onclick = () => { seed++; update(); }; $('#t-cv').onclick = () => { set('t-d', base().cb); clear(); update(); };
      $('#t-50').onclick = () => { const b = base(), D = v('d'); times(50, () => { const d = make(b.ty, b.N, b.e, rnd), T = cart(d.X, d.y, ix(d.X), D), a = accs(T, b.te.X, b.te.y, D)[D]; runs++; s1 += a; s2 += a * a; sa += accs(T, d.X, d.y, D)[D]; }); update(); };
      $('#t-0').onclick = () => { seed = 1; clear(); set('t-t', 'c'); set('t-e', 10); set('t-n', 2); set('t-d', 2); update(); };
      quiz('t', [
        ['Accuracy на train 1,00, на test 0,79. Что произошло?', ['Недообучение', 'Переобучение', 'Модель идеальна'], 1, 'Дерево запомнило обучающие объекты вместе со случайными ошибками. На новых данных эти «знания» только мешают.'],
        ['В 10% случаев ответ записан случайно неверно. Какую accuracy на новых данных даст лучшая возможная модель?', ['Около 0,90', '1,00', 'Около 0,80'], 0, 'Случайную ошибку нельзя предсказать. Если на train точность выше этого потолка, модель запомнила шум.']
      ]);
      journal('t', ['Граница', 'Шум', 'n', 'Глубина', 'Листьев', 'Accuracy, train', 'Accuracy, test', 'Глубина по кросс-валидации', 'Логистическая, test', 'Выборок', 'Среднее test', 'Ст. отклонение test'], () => { const b = base(), D = v('d'), m = s1 / runs; return [$('#t-t').selectedOptions[0].text, pct(b.e, 0), b.N, D, leaves(b.T, D).length, fmt(b.tr[D], 3), fmt(b.ts[D], 3), b.cb, fmt(b.la, 3), runs || '—', runs ? fmt(m, 3) : '—', runs ? fmt(Math.sqrt(Math.max(0, s2 / runs - m * m)), 3) : '—']; });
    }
    function update() {
      const b = base(), D = v('d'), L = leaves(b.T, D), top = 1 - b.e; $('#t-e-o').textContent = pct(b.e, 0); $('#t-n-o').textContent = b.N; $('#t-d-o').textContent = D;
      const tk = [0, 2, 4, 6, 8, 10], f = box('t-top', 440, [0, 10], [0, 10], tk, tk, 'Признак 1', 'Признак 2', 'Области решений дерева', { max: 520, sq: 1 });
      L.forEach(q => { const x = q.bx; E('rect', { x: f.X(x[0]), y: f.Y(x[3]), width: f.X(x[1]) - f.X(x[0]), height: f.Y(x[2]) - f.Y(x[3]), fill: q.v > .5 ? C.teal : C.violet, opacity: .34, stroke: q.v > .5 ? C.teal : C.violet, 'stroke-width': .6 }, f.g); });
      const bd = { b: 'M' + [[3, 10], [3, 3], [10, 3]].map(q => f.X(q[0]) + ' ' + f.Y(q[1])).join('L'), l: `M${f.X(0)} ${f.Y(10)}L${f.X(10)} ${f.Y(0)}`, x: `M${f.X(5)} ${f.T}V${f.B}M${f.L} ${f.Y(5)}H${f.R}` }[b.ty] || `M${f.X(9)} ${f.Y(5)}A${f.X(4) - f.X(0)} ${f.Y(0) - f.Y(4)} 0 1 0 ${f.X(1)} ${f.Y(5)}A${f.X(4) - f.X(0)} ${f.Y(0) - f.Y(4)} 0 1 0 ${f.X(9)} ${f.Y(5)}`;
      b.d.X.forEach((x, i) => dot(f.g, f.X(x[0]), f.Y(x[1]), b.N > 300 ? 3 : 4, b.d.y[i] ? C.teal : C.violet, { stroke: '#031024', 'stroke-width': 1 })); E('path', { d: bd, fill: 'none', stroke: Y3, 'stroke-width': 2.5, 'stroke-dasharray': '7 4' }, f.g);
      const xs = Array.from({ length: M }, (_, i) => i + 1), sl = a => a.slice(1), lo = Math.floor(Math.min(...sl(b.ts), ...sl(b.tr), ...sl(b.cv), b.la) * 20 - .5) / 20, h = box('t-bot', 260, [.6, M + .4], [Math.max(0, lo), 1.01], xs, null, 'Глубина дерева', 'Accuracy', 'Качество и глубина', { yf: t => fmt(t, 2) });
      seg(h.s, h.X(D), h.T, h.X(D), h.B, 'rgba(255,255,255,.35)', 2); seg(h.s, h.L, h.Y(top), h.R, h.Y(top), C.mute, 1.5, '3 4'); poly(h.g, h.X, h.Y, xs, sl(b.cv), Y3, 2, '7 4'); poly(h.g, h.X, h.Y, xs, sl(b.tr), C.blue, 3); poly(h.g, h.X, h.Y, xs, sl(b.ts), C.pink, 3); xs.forEach(i => { tipOn(dot(h.s, h.X(i), h.Y(b.tr[i]), 4.5, C.blue), () => `<b>Глубина ${i}</b><br>train ${fmt(b.tr[i], 3)}`); tipOn(dot(h.s, h.X(i), h.Y(b.ts[i]), 4.5, C.pink), () => `<b>Глубина ${i}</b><br>test ${fmt(b.ts[i], 3)}<br>кросс-валидация ${fmt(b.cv[i], 3)}`); });
      const m = s1 / runs, sdv = Math.sqrt(Math.max(0, s2 / runs - m * m));
      $('#t-m').innerHTML = mt([['Accuracy, train', fmt(b.tr[D], 3)], ['Accuracy, test', fmt(b.ts[D], 3), '2000 новых объектов'], ['Потолок', fmt(top, 2), 'выше на новых данных нельзя'], ['Листьев', L.length], ['Глубина по кросс-валидации', b.cb, 'accuracy на test ' + fmt(b.ts[b.cb], 3)], ['Логистическая регрессия', fmt(b.la, 3), 'accuracy на test'], ['Среднее test', runs ? fmt(m, 3) : '—', runs ? 'из ' + runs + ' выборок, train ' + fmt(sa / runs, 3) : 'нажмите «+50 выборок»'], ['Ст. отклонение test', runs ? fmt(sdv, 3) : '—', runs ? 'насколько меняется от выборки к выборке' : '']]);
      const gap = b.tr[D] - b.ts[D], bt = Math.max(...sl(b.ts)); let t = b.tr[D] > top + .015 && gap > .06 && bt - b.ts[D] < .015 && D <= b.cb ? `<p><b>Для дерева это одна из лучших глубин,</b> но часть шума оно уже запомнило: на train ${fmt(b.tr[D], 3)}, выше потолка ${fmt(top, 2)}.</p>` : b.tr[D] > top + .015 && gap > .06 ? `<p><b class="r">Переобучение.</b> На train ${fmt(b.tr[D], 3)}: выше потолка ${fmt(top, 2)}, то есть дерево запомнило шум. На новых данных только ${fmt(b.ts[D], 3)}.</p>` : bt - b.ts[D] > .04 && b.tr[D] < top - .02 ? '<p><b class="r">Недообучение.</b> Дерево слишком простое: ошибается и на train, и на test.</p>' : `<p><b class="g">Разумная глубина.</b> До лучшего результата на test ${bt - b.ts[D] < .0005 ? 'нет разницы' : 'остаётся ' + fmt(bt - b.ts[D], 3)}.</p>`;
      t += b.ty === 'l' ? '<p>Граница наклонная, а дерево режет только вдоль осей и строит лестницу. Логистической регрессии здесь нужна одна прямая.</p>' : b.ty === 'x' ? '<p>Каждый признак в одиночку почти бесполезен, работает только их сочетание. Поэтому первые вопросы дерево выбирает почти наугад, а логистическая регрессия без взаимодействия не справляется.</p>' : b.ty === 'c' ? '<p>Круг нельзя описать одной прямой, и логистическая регрессия не справляется. Дерево приближает его прямоугольниками.</p>' : '<p>Граница состоит из двух порогов. Для дерева это идеальный случай: хватает двух вопросов.</p>'; $('#t-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 5. лес и бустинг ================= */
  scenes.en = (function () {
    const v = i => +val('e-' + i), NS = [50, 100, 200], TS = [1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 300, 500], LR = [.02, .05, .1, .3, 1], NT = 500, FULL = 8, n = () => NS[v('n')], fn = x => 50 + 18 * Math.sin(1.15 * x) + 2 * x, G = Array.from({ length: 301 }, (_, i) => i / 30); let seed = 1, T = 10, cache = null;
    function make(n, s, r) { const z = normal(r), x = Array.from({ length: n }, () => 10 * r()).sort((a, b) => a - b); return { x, y: x.map(q => fn(q) + s * z()) }; }
    const rm = (p, y) => { let s = 0; for (let i = 0; i < y.length; i++) s += sq(p[i] - y[i]); return Math.sqrt(s / y.length); };
    function base() {
      const bo = val('e-k') === 'b', D = v('d'), lr = LR[v('l')], s = v('s'), N = n(), key = [bo, D, bo ? lr : 0, s, N, seed].join(); if (cache && cache.key === key) return cache; const d = make(N, s, seeded(1200 + seed)), va = make(100, s, seeded(1500 + seed)), nw = make(1000, s, seeded(9)), o = ens(d.x, d.y, [d.x, va.x, nw.x, G], { boost: bo, D: D >= FULL ? 99 : D, lr, N: NT, seed: 3 }), tr = o[0].map(p => rm(p, d.y)), vl = o[1].map(p => rm(p, va.y)), te = o[2].map(p => rm(p, nw.y)); let es = 0; vl.forEach((q, i) => { if (q < vl[es] - 1e-9) es = i; }); return cache = { key, bo, D, lr, s, N, d, tr, vl, te, g: o[3], es: es + 1 };
    }
    const near = t => { let b = 0; TS.forEach((q, i) => { if (Math.abs(Math.log(q / t)) < Math.abs(Math.log(TS[b] / t))) b = i; }); return b; };
    function init() {
      on(['e-t'], 'input', () => { T = TS[v('t')]; update(); }); on(['e-l', 'e-d', 'e-s', 'e-n'], 'input', () => update()); on(['e-k'], 'change', () => { set('e-d', val('e-k') === 'b' ? 2 : FULL); update(); }); $('#e-new').onclick = () => { seed++; update(); };
      $('#e-es').onclick = () => { T = base().es; set('e-t', near(T)); update(); }; $('#e-0').onclick = () => { seed = 1; T = 10; set('e-k', 'f'); set('e-t', 4); set('e-l', 2); set('e-d', FULL); set('e-s', 8); set('e-n', 1); update(); };
      quiz('e', [
        ['В случайный лес добавили ещё 1000 деревьев. Чего ждать на новых данных?', ['Сильного переобучения', 'Почти ничего: ошибка уже вышла на плато', 'Ошибка снизится до нуля'], 1, 'Лес усредняет независимые деревья. Новые деревья делают среднее устойчивее, но не добавляют переобучения. Растёт только время расчёта.'],
        ['Скорость обучения уменьшили с 0,1 до 0,02. Что нужно сделать с числом деревьев?', ['Увеличить', 'Уменьшить', 'Оставить прежним'], 0, 'Каждое дерево исправляет теперь меньшую часть ошибки, поэтому деревьев понадобится больше. Точное число подбирает ранняя остановка.']
      ]);
      journal('e', ['Метод', 'Деревьев', 'Скорость', 'Глубина', 'Шум', 'n', 'RMSE, train', 'RMSE, новые данные', 'Ранняя остановка', 'RMSE при ней'], () => { const b = base(); return [b.bo ? 'бустинг' : 'лес', T, b.bo ? fmt(b.lr, 2) : '—', b.D >= FULL ? 'полная' : b.D, b.s, b.N, fmt(b.tr[T - 1], 1), fmt(b.te[T - 1], 1), b.bo ? b.es : '—', b.bo ? fmt(b.te[b.es - 1], 1) : '—']; });
    }
    function update() {
      const b = base(), p = b.g[T - 1]; $('#e-t-o').textContent = T; $('#e-l-o').textContent = b.bo ? fmt(b.lr, 2) : 'только у бустинга'; $('#e-l').disabled = $('#e-es').disabled = !b.bo; $('#e-d-o').textContent = b.D >= FULL ? 'без ограничений' : b.D; $('#e-s-o').textContent = b.s; $('#e-n-o').textContent = b.N;
      const all = b.d.y.concat(G.map(fn)), lo = Math.min(...all) - 3, hi = Math.max(...all) + 3, f = box('e-top', 340, [0, 10], [lo, hi], null, null, 'Признак', 'Продажи, ед.', 'Данные и модель'); b.d.x.forEach((x, i) => dot(f.g, f.X(x), f.Y(b.d.y[i]), 3.5, C.blue, { opacity: .8 })); poly(f.g, f.X, f.Y, G, b.g[0], C.mute, 1.3); poly(f.g, f.X, f.Y, G, G.map(fn), Y3, 2.5, '7 4'); poly(f.g, f.X, f.Y, G, p, C.teal, 3);
      const lx = t => Math.log10(t), tk = [1, 3, 10, 30, 100, 300].map(lx), mx = Math.max(...b.tr, ...b.te) * 1.08, h = box('e-bot', 260, [-.04, lx(NT) + .04], [0, mx], tk, null, 'Число деревьев (логарифмическая шкала)', 'RMSE', 'Ошибка и число деревьев', { xf: t => fmt(Math.round(10 ** t), 0) }), xs = b.tr.map((_, i) => lx(i + 1));
      seg(h.s, h.X(lx(T)), h.T, h.X(lx(T)), h.B, 'rgba(255,255,255,.35)', 2); if (b.s) seg(h.s, h.L, h.Y(b.s), h.R, h.Y(b.s), C.mute, 1.5, '3 4'); poly(h.g, h.X, h.Y, xs, b.tr, C.blue, 3); poly(h.g, h.X, h.Y, xs, b.te, C.pink, 3); dot(h.s, h.X(lx(T)), h.Y(b.tr[T - 1]), 6, C.blue); dot(h.s, h.X(lx(T)), h.Y(b.te[T - 1]), 6, C.pink);
      const mi = Math.min(...b.te), t = b.te[T - 1];
      $('#e-m').innerHTML = mt([['RMSE, train', fmt(b.tr[T - 1], 1)], ['RMSE, новые данные', fmt(t, 1), 'ниже шума ' + b.s + ' ждать не стоит'], ['Одно дерево', fmt(b.te[0], 1), b.bo ? 'первый шаг бустинга' : 'новые данные'], ['Все 500 деревьев', fmt(b.te[NT - 1], 1), 'новые данные'], ['Ранняя остановка', b.bo ? b.es + ' ' + word(b.es, 'дерево', 'дерева', 'деревьев') : '—', b.bo ? 'RMSE ' + fmt(b.te[b.es - 1], 1) : 'лесу не нужна']]);
      $('#e-concl').innerHTML = !b.bo ? `<p>${T < 10 ? '<b>Деревьев мало:</b> модель ещё неровная, повторяет случайные скачки отдельных деревьев.' : `<b class="g">Деревья усредняются.</b> Ошибка на новых данных ${fmt(t, 1)} вместо ${fmt(b.te[0], 1)} у одного дерева.`}</p><p>${b.D < 4 ? 'Деревья неглубокие, и у всех одна и та же систематическая ошибка. Усреднение её не убирает. При слабом шуме это видно лучше: поставьте σ = 2 и сравните с деревьями без ограничений.' : 'После нескольких десятков деревьев ошибка почти не меняется: вышла на плато. На train она меньше, потому что глубокие деревья видели эти точки.'}</p>` : `<p>${t > mi * 1.06 && T > b.es ? `<b class="r">Лишние деревья вредят.</b> Ошибка на train падает до ${fmt(b.tr[T - 1], 1)}, а на новых данных выросла до ${fmt(t, 1)}. Лучше было остановиться раньше.` : t > mi * 1.06 ? '<b class="r">Деревьев пока мало:</b> бустинг ещё не исправил основную ошибку.' : `<b class="g">Число деревьев подходит:</b> ошибка на новых данных ${fmt(t, 1)}, почти наименьшая.`}</p><p>Каждое новое дерево исправляет ошибки предыдущих. Когда закономерность уже найдена, остаётся исправлять шум.</p>`;
    }
    return { init, update };
  })();

  /* ---------- запуск ---------- */
  const ORDER = ['km', 'hc', 'pc', 'tr', 'en'];
  let cur = 'km';
  function go(k) { cur = k; try { history.replaceState(null, '', '#scene=' + k); } catch (e) { } $$('.stab').forEach(b => { const o = b.dataset.sc === k; b.classList.toggle('on', o); b.setAttribute('aria-selected', o); }); $$('.scene').forEach(s => s.classList.toggle('on', s.id === 'sc-' + k)); scenes[k].update(); }
  document.addEventListener('DOMContentLoaded', () => {
    tipInit(); ORDER.forEach(k => scenes[k].init()); $$('.stab').forEach(b => { b.onclick = () => go(b.dataset.sc); });
    const h = new URLSearchParams(location.hash.slice(1)).get('scene'); go(ORDER.includes(h) ? h : 'km');
    let rt, w0 = innerWidth; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== w0) { w0 = innerWidth; scenes[cur].update(); } }, 150); });
  });
})();
