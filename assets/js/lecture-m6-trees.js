/* Лекция M6, часть 3: интерактивные блоки (без внешних библиотек) */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const C = { teal: '#00E5C0', blue: '#00BFFF', pink: '#FF4F91', violet: '#8B7CFF', mute: '#9DB2D6', white: '#EAF2FF', line: 'rgba(157,178,214,.22)' };
  const fmt = (v, d) => isFinite(v) ? v.toLocaleString('ru-RU', { maximumFractionDigits: d == null ? 2 : d, minimumFractionDigits: d == null ? 0 : d }).replace('-', '−') : '—';
  const FONT = '12px ui-monospace,monospace', box = q => '<div><i>' + q[0] + '</i><b>' + q[1] + '</b></div>';

  /* ---------- общее ---------- */
  const tocA = $$('.toc a[href^="#"]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) tocA.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-20% 0px -70% 0px' });
    tocA.forEach(a => { const x = $(a.getAttribute('href')); if (x) io.observe(x); });
  }
  $$('#cd-tabs .tb').forEach(b => b.addEventListener('click', () => {
    $$('#cd-tabs .tb').forEach(x => x.classList.toggle('on', x === b));
    ['xl', 'py', 'rr'].forEach(t => $('#c-' + t).classList.toggle('on', t === b.dataset.t));
  }));
  const dpr = Math.min(window.devicePixelRatio || 1, 2), redraw = [];
  function canvas(c) { if (!c.dataset.h) c.dataset.h = c.getAttribute('height'); const h = +c.dataset.h, w = c.clientWidth || 700; c.style.height = h + 'px'; c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.font = FONT; return { g, w, h }; }
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => redraw.forEach(f => f()), 120); });
  let seed = 20261228; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  /* поле графика: оси, сетка, подписи */
  function plot(o) {
    const { g, w, h } = o.box, L = o.l == null ? 48 : o.l, R = o.r || 12, T = 26, B = h - 40, x0 = o.x0 || 0, x1 = o.x1 || w;
    const X = v => x0 + L + (v - o.xr[0]) / (o.xr[1] - o.xr[0]) * (x1 - x0 - L - R), Y = v => B - (v - o.yr[0]) / (o.yr[1] - o.yr[0]) * (B - T);
    g.lineWidth = 1; g.strokeStyle = C.line; g.fillStyle = C.mute;
    (o.yt || []).forEach(v => { g.beginPath(); g.moveTo(X(o.xr[0]), Y(v)); g.lineTo(X(o.xr[1]), Y(v)); g.stroke(); g.textAlign = 'right'; g.fillText(fmt(v), X(o.xr[0]) - 7, Y(v) + 4); });
    (o.xt || []).forEach(v => { g.beginPath(); g.moveTo(X(v), B); g.lineTo(X(v), B + 4); g.stroke(); g.textAlign = 'center'; g.fillText(fmt(v), X(v), B + 17); });
    g.beginPath(); g.moveTo(X(o.xr[0]), B); g.lineTo(X(o.xr[1]), B); g.stroke();
    g.fillStyle = C.white; g.textAlign = 'left'; if (o.yl) g.fillText(o.yl, x0 + 8, 15); g.textAlign = 'right'; if (o.xl) g.fillText(o.xl, x1 - R, h - 6);
    return { g: g, w: w, h: h, X: X, Y: Y, T: T, B: B, dot: (x, y, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(X(x), Y(y), r || 5, 0, 7); g.fill(); }, line: (f, a, b, c, dash, lw) => { g.save(); g.beginPath(); g.rect(x0 + L, T, x1 - x0 - L - R, B - T); g.clip(); g.strokeStyle = c; g.lineWidth = lw || 2.5; g.setLineDash(dash || []); g.beginPath(); g.moveTo(X(a), Y(f(a))); g.lineTo(X(b), Y(f(b))); g.stroke(); g.restore(); } };
  }


  /* 228 районов: доля детей, log₂ численности, рост 2022–2025, 1 = train. Источник: Бюро национальной статистики РК, расчёт автора курса */
  const DS = [[25.4,8.256,1,1],[25.3,3.379,0,1],[28.0,3.828,0,0],[31.7,4.315,0,0],[30.9,6.062,0,1],[23.9,4.186,0,1],[22.1,5.079,0,1],[23.2,4.385,0,0],[27.4,5.221,0,1],[26.1,3.787,0,1],[28.7,4.776,0,1],[25.6,5.443,0,1],[24.9,7.56,1,1],[30.9,5.626,1,1],[22.3,6.109,0,1],[22.4,4.632,0,1],[22.2,4.626,1,1],[23.1,4.336,0,1],[23.1,5.459,0,0],[23.1,4.888,0,1],[23.6,2.433,0,1],[23.6,3.755,0,1],[26.0,4.733,0,1],[21.7,4.406,0,1],[25.2,4.036,0,0],[22.9,3.711,0,0],[23.0,5.15,0,1],[28.6,2.888,0,1],[20.6,4.104,0,1],[27.7,6.311,1,1],[24.1,4.797,0,1],[22.0,6.164,0,1],[30.3,9.102,1,0],[30.4,5.426,1,1],[30.6,4.385,0,1],[33.5,4.505,0,1],[24.8,3.954,0,1],[26.1,4.0,0,1],[26.5,4.883,0,1],[31.5,6.027,0,1],[33.5,4.009,0,1],[33.9,5.158,0,1],[29.6,5.53,1,1],[32.3,5.413,0,1],[34.9,3.807,0,1],[27.8,5.986,1,1],[29.9,5.647,1,1],[29.7,4.868,0,0],[30.8,8.144,1,0],[32.7,7.374,1,1],[30.5,4.858,0,0],[33.5,8.299,1,0],[31.7,4.902,0,1],[29.4,7.857,1,1],[30.0,5.995,0,1],[32.3,7.764,1,0],[34.2,8.613,1,1],[36.1,6.414,0,0],[31.9,5.027,0,1],[33.4,4.728,0,1],[31.5,5.81,0,1],[33.0,4.935,1,1],[34.7,4.883,0,1],[32.8,4.853,0,0],[27.2,8.458,1,1],[28.0,5.178,0,1],[25.7,5.873,0,0],[30.9,4.433,0,1],[27.4,3.868,0,0],[24.1,5.89,1,1],[30.4,4.776,0,1],[29.4,3.776,0,0],[29.1,3.858,0,1],[28.4,4.121,0,0],[25.3,4.036,0,1],[25.9,5.282,0,1],[26.0,3.711,0,0],[31.7,8.874,1,0],[35.0,6.544,1,1],[32.6,5.698,0,0],[32.0,5.766,0,0],[35.7,7.3,0,1],[34.3,6.075,0,0],[32.4,6.466,0,1],[31.1,4.848,0,0],[33.8,5.459,0,1],[32.4,5.609,0,1],[32.2,6.727,0,1],[29.9,7.634,1,1],[25.4,4.977,0,1],[31.5,5.24,0,1],[30.1,6.242,0,1],[28.2,5.72,0,1],[30.0,5.505,0,0],[30.2,5.403,0,0],[27.4,5.347,0,1],[33.1,7.063,1,1],[28.3,5.333,0,0],[23.7,9.0,1,1],[25.4,6.293,0,1],[32.2,3.485,0,1],[20.1,5.456,0,1],[23.4,7.478,0,1],[21.1,5.878,0,0],[22.0,5.892,0,1],[26.8,3.982,0,1],[25.8,5.76,0,1],[27.9,4.968,0,1],[25.4,4.498,0,1],[23.6,4.935,0,1],[28.8,5.267,0,1],[21.6,8.03,1,1],[29.0,5.282,0,0],[18.3,5.138,0,0],[20.3,6.952,0,1],[21.1,3.655,0,1],[30.9,3.776,0,0],[21.9,5.146,0,0],[20.4,4.079,0,1],[30.9,3.459,0,1],[17.5,5.433,0,1],[21.5,3.472,0,1],[19.2,4.632,0,1],[21.4,4.399,0,1],[22.0,6.194,0,0],[18.6,4.498,0,0],[24.3,3.248,0,1],[19.8,4.162,0,0],[20.7,4.561,0,0],[19.2,3.963,0,1],[18.9,4.603,0,1],[35.4,8.423,1,1],[30.1,5.113,0,0],[34.6,6.284,1,1],[32.2,5.158,1,0],[37.5,6.313,1,0],[33.4,6.28,1,0],[30.9,5.703,0,0],[32.6,5.24,1,1],[34.1,6.401,1,0],[34.4,8.036,1,1],[39.4,7.166,1,1],[39.0,6.164,1,1],[38.7,5.194,0,1],[40.5,5.138,0,1],[36.6,7.307,1,0],[37.7,5.244,1,1],[22.5,8.516,1,1],[23.6,6.176,1,1],[24.3,7.192,0,1],[25.5,3.711,0,1],[27.5,4.579,0,1],[21.4,3.945,0,1],[23.9,4.113,0,1],[23.1,4.336,0,1],[26.1,3.655,0,0],[26.2,3.406,0,0],[24.0,4.744,0,1],[23.4,3.655,0,1],[22.7,4.263,0,0],[20.0,7.795,0,0],[20.4,5.062,0,1],[24.1,3.776,0,1],[18.4,4.797,0,1],[19.4,4.446,0,1],[20.2,4.209,0,0],[20.3,5.536,1,1],[19.3,4.154,0,1],[20.4,4.186,0,1],[19.6,4.202,0,0],[20.6,5.358,0,0],[21.5,3.35,0,1],[27.6,3.755,0,1],[21.0,5.186,0,0],[38.6,7.734,1,1],[37.1,6.291,1,0],[35.6,6.625,1,0],[35.2,5.606,0,1],[38.4,7.537,1,0],[38.5,7.048,1,0],[37.8,6.847,1,1],[35.9,7.0,1,1],[38.1,6.972,1,1],[36.9,5.681,0,1],[36.8,7.825,1,1],[39.2,7.754,1,1],[37.0,6.612,1,1],[36.9,5.97,1,1],[35.0,6.897,1,0],[35.0,6.725,0,1],[38.2,6.391,1,1],[28.7,6.53,1,1],[30.3,4.121,0,1],[28.6,6.1,1,1],[31.1,4.959,0,1],[27.3,3.511,0,1],[21.8,8.534,1,0],[19.9,5.72,0,1],[19.1,5.848,0,1],[28.7,5.178,0,1],[18.0,5.961,0,0],[25.6,3.916,0,1],[21.4,3.35,0,0],[25.4,2.945,0,1],[22.1,3.609,0,0],[29.6,4.307,0,1],[22.3,5.092,0,1],[21.3,3.536,0,0],[17.4,5.413,0,1],[33.9,7.607,1,0],[32.9,7.786,1,0],[27.2,8.423,1,0],[21.5,7.883,0,0],[33.3,7.161,1,1],[32.0,7.302,1,0],[21.5,8.013,1,1],[31.5,8.4,1,1],[27.5,8.457,1,1],[22.8,8.278,1,0],[26.5,7.595,1,1],[25.2,7.88,1,0],[28.7,7.38,1,0],[27.3,7.953,1,1],[32.9,7.758,1,1],[32.5,8.049,1,1],[38.5,7.611,1,1],[37.7,8.04,1,1],[37.4,7.796,1,1]],
    IM = {"g":[0.098142,0.230454,0.530347,0.141056],"p":[0.023623,0.047681,0.311739,-0.012319]},
    CM = {"n":["Большинство","Логистич.","Дерево, гл. 3","Дерево полн.","Лес","Бустинг"],"a":[[0.672956,0.886792,0.886792,1.0,1.0,0.943396],[0.666667,0.942029,0.913043,0.782609,0.913043,0.913043],[0.671146,0.888498,0.856087,0.831502,0.877905,0.87]],"p":[[0.514463,0.878099,null,1.0,0.92438,0.906198],[0.280702,0.891813,null,0.849415,0.887427,0.887427],[0.536899,0.885961,null,0.839277,0.883061,0.882745]]};
  const sum = a => a.reduce((s, v) => s + v, 0), CL = [C.violet, C.teal];
  const pick = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', $(id)).forEach(x => x.classList.toggle('right', x === b)); fn(b.dataset); });
  const TR = DS.filter(r => r[3]), TE = DS.filter(r => !r[3]), trX = TR.map(r => r.slice(0, 2)), trY = TR.map(r => r[2]), teX = TE.map(r => r.slice(0, 2)), teY = TE.map(r => r[2]);
  /* CART: y – число, критерий – сумма квадратов (для 0/1 это то же, что Джини) */
  function cart(X, y, ix, dep, o) {
    const n = ix.length, S = sum(ix.map(i => y[i])), N = { v: S / n, n: n }; if (o.leaf) N.w = o.leaf(ix);
    if (dep >= o.d || n < 2 || ix.every(i => y[i] === y[ix[0]])) return N;
    let best = 1e-9, F = -1, T = 0; const fs = o.mf && o.mf < X[0].length ? [Math.floor(rnd() * X[0].length)] : X[0].map((_, j) => j);
    fs.forEach(f => { const s = ix.slice().sort((a, b) => X[a][f] - X[b][f]); let l = 0; for (let k = 1; k < n; k++) { l += y[s[k - 1]]; if (X[s[k]][f] === X[s[k - 1]][f]) continue; const g = l * l / k + (S - l) * (S - l) / (n - k) - S * S / n; if (g > best) { best = g; F = f; T = (X[s[k]][f] + X[s[k - 1]][f]) / 2; } } });
    if (F < 0) return N; N.f = F; N.t = T; N.l = cart(X, y, ix.filter(i => X[i][F] <= T), dep + 1, o); N.r = cart(X, y, ix.filter(i => X[i][F] > T), dep + 1, o); return N;
  }
  const leaf = (N, x) => { while (N.l) N = x[N.f] <= N.t ? N.l : N.r; return N; }, leaves = N => N.l ? leaves(N.l) + leaves(N.r) : 1, all = y => y.map((_, i) => i), acc = (p, y) => mean(p.map((v, i) => +((v > .5 ? 1 : 0) === y[i])));
  const curve = (P, v, x, c, dash, lw) => { const g = P.g; g.strokeStyle = c; g.lineWidth = lw || 2.5; g.setLineDash(dash || []); g.beginPath(); v.forEach((y, i) => { i ? g.lineTo(P.X(x(i)), P.Y(y)) : g.moveTo(P.X(x(i)), P.Y(y)); }); g.stroke(); g.setLineDash([]); };
  function region(P, xr, yr, f, soft) { const g = P.g, nx = 90, ny = 60, x0 = P.X(xr[0]), y1 = P.Y(yr[0]), w = (P.X(xr[1]) - x0) / nx, h = (y1 - P.Y(yr[1])) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const p = f([xr[0] + (i + .5) / nx * (xr[1] - xr[0]), yr[0] + (j + .5) / ny * (yr[1] - yr[0])]), a = soft ? .06 + Math.abs(p - .5) * .6 : .26; g.fillStyle = p > .5 ? 'rgba(0,229,192,' + a + ')' : 'rgba(139,124,255,' + a + ')'; const u = Math.round((x0 + i * w) * dpr) / dpr, u2 = Math.round((x0 + (i + 1) * w) * dpr) / dpr, q = Math.round((y1 - (j + 1) * h) * dpr) / dpr, q2 = Math.round((y1 - j * h) * dpr) / dpr; g.fillRect(u, q, u2 - u, q2 - q); } }
  const XR = [14, 47], YR = [2, 10], field = id => plot({ box: canvas($(id)), xr: XR, yr: YR, xt: [20, 30, 40], yt: [2, 4, 6, 8, 10], xl: 'доля детей, %', yl: 'log₂ численности' });
  const dots = (P, X, y) => X.forEach((p, i) => { P.dot(p[0], p[1], C.white, 5); P.dot(p[0], p[1], CL[y[i]], 4); });

  /* ---------- 2. Джини ---------- */
  (function () {
    let f = 1; const s = $('#gi-t'), gi = a => { const p = mean(a); return 1 - p * p - (1 - p) * (1 - p); }, jit = trX.map(() => rnd()), G0 = gi(trY), LIM = [[15, 45], [2, 10]], TK = [[15, 20, 25, 30, 35, 40, 45], [2, 4, 6, 8, 10]], NM = ['доля детей, %', 'log₂ численности'];
    const gain = t => { const l = trY.filter((_, i) => trX[i][f] <= t), r = trY.filter((_, i) => trX[i][f] > t); return { l, r, d: l.length && r.length ? G0 - (l.length * gi(l) + r.length * gi(r)) / trY.length : 0 }; };
    function draw() {
      const [a, b] = LIM[f], v = q => a + (b - a) * q / 100, t = v(+s.value), R = gain(t), P = plot({ box: canvas($('#gi-c')), xr: [a, b], yr: [0, 2], xt: TK[f], xl: NM[f], l: 20 }), g = P.g;
      trX.forEach((x, i) => P.dot(x[f], (trY[i] ? 1.1 : .1) + jit[i] * .75, CL[trY[i]], 4)); const c = (Q) => { Q.g.strokeStyle = C.pink; Q.g.lineWidth = 2.5; Q.g.setLineDash([6, 5]); Q.g.beginPath(); Q.g.moveTo(Q.X(t), Q.T); Q.g.lineTo(Q.X(t), Q.B); Q.g.stroke(); Q.g.setLineDash([]); }; c(P);
      const D = Array.from({ length: 101 }, (_, i) => gain(v(i)).d), mx = Math.max(...D), Q = plot({ box: canvas($('#gi-g')), xr: [a, b], yr: [0, .22], xt: TK[f], yt: [0, .1, .2], yl: 'снижение Джини', xl: NM[f] }); curve(Q, D, i => v(i), C.blue); c(Q); Q.dot(t, R.d, C.pink, 5);
      $('#gi-v').textContent = fmt(t, 2); const w = (n, q) => [n, q.length ? sum(q) + ' из ' + q.length : '—']; $('#gi-s').innerHTML = [w('«Да»: выросли', R.l), ['G «да»', R.l.length ? fmt(gi(R.l), 3) : '—'], w('«Нет»: выросли', R.r), ['G «нет»', R.r.length ? fmt(gi(R.r), 3) : '—'], ['Снижение', fmt(R.d, 3)]].map(box).join('');
      $('#gi-o').innerHTML = R.d > mx - .002 ? '<span class="ok">Лучший порог для этого признака</span> на нашей сетке: снижение ' + fmt(R.d, 3) + '. ' + (f ? 'У доли детей лучший результат меньше, поэтому первым дерево спросит о численности.' : 'Это меньше, чем у численности.') : 'Вопрос: ' + NM[f] + ' ≤ ' + fmt(t, 2) + '? Двигайте порог к вершине нижнего графика.';
    }
    pick('#gi-b', d => { f = +d.f; draw(); }); s.addEventListener('input', draw); redraw.push(draw); draw();
  })();

  /* ---------- 4. глубина ---------- */
  (function () {
    let te = 0; const s = $('#dp-k'), T = Array.from({ length: 12 }, (_, i) => cart(trX, trY, all(trY), 0, { d: i + 1 })), A = T.map(t => [acc(trX.map(x => leaf(t, x).v), trY), acc(teX.map(x => leaf(t, x).v), teY)]);
    function draw() {
      const k = +s.value, t = T[k - 1], P = field('#dp-c'); region(P, XR, YR, x => leaf(t, x).v); te ? dots(P, teX, teY) : dots(P, trX, trY);
      const Q = plot({ box: canvas($('#dp-g')), xr: [.7, 12.3], yr: [.7, 1.02], xt: [1, 2, 4, 6, 8, 10, 12], yt: [.7, .8, .9, 1], yl: 'accuracy', xl: 'глубина' }); [0, 1].forEach(j => { const c = j ? C.pink : C.blue; curve(Q, A.map(a => a[j]), i => i + 1, c); A.forEach((a, i) => Q.dot(i + 1, a[j], c, i + 1 === k ? 7 : 3.5)); });
      $('#dp-v').textContent = k; $('#dp-s').innerHTML = [['Листьев', leaves(t)], ['Accuracy, train', fmt(A[k - 1][0], 3)], ['Accuracy, test', fmt(A[k - 1][1], 3)], ['Разрыв', fmt((A[k - 1][0] - A[k - 1][1]) * 100, 1) + ' п. п.']].map(box).join('');
      const d = A[k - 1][0] - A[k - 1][1]; $('#dp-o').innerHTML = d > .1 ? '<span class="bad">Переобучение.</span> На фоне появились узкие полосы и островки: дерево подстроилось под отдельные районы.' : k < 3 ? '<span class="ok">Простая граница.</span> На train модель не идеальна, зато на test работает не хуже. Тест здесь даже лучше: выборка мала, это случайность.' : 'Граница усложняется: точность на train растёт, а на test уже нет.';
    }
    pick('#dp-b', d => { te = +d.s; draw(); }); s.addEventListener('input', draw); redraw.push(draw); draw();
  })();

  /* ---------- 6. лес ---------- */
  const boot = n => Array.from({ length: n }, () => Math.floor(rnd() * n));
  (function () {
    const NT = [1, 2, 3, 5, 10, 25, 50, 100, 200], s = $('#rf-k'); let F, A;
    function grow() {
      const n = trY.length; F = []; const vt = teY.map(() => 0), ov = trY.map(() => [0, 0]); A = [];
      for (let q = 1; q <= 200; q++) { const b = boot(n), t = cart(trX, trY, b, 0, { d: 30, mf: 1 }), In = new Set(b); F.push(t); teX.forEach((x, i) => { vt[i] += leaf(t, x).v; }); trX.forEach((x, i) => { if (!In.has(i)) { ov[i][0] += leaf(t, x).v; ov[i][1]++; } }); if (NT.includes(q)) { const h = ov.map((o, i) => i).filter(i => ov[i][1]); A.push([acc(vt.map(v => v / q), teY), acc(h.map(i => ov[i][0] / ov[i][1]), h.map(i => trY[i])), h.length]); } }
    }
    function draw() {
      const k = +s.value, q = NT[k], fs = F.slice(0, q), P = field('#rf-c'); region(P, XR, YR, x => mean(fs.map(t => leaf(t, x).v)), 1); dots(P, teX, teY);
      const Q = plot({ box: canvas($('#rf-g')), xr: [-.4, 8.4], yr: [.7, 1], yt: [.7, .8, .9, 1], yl: 'accuracy', xl: 'число деревьев' }), g = Q.g; NT.forEach((v, i) => { g.fillStyle = C.mute; g.textAlign = 'center'; g.fillText(v, Q.X(i), Q.B + 17); }); [[0, C.pink], [1, C.violet]].forEach(z => { curve(Q, A.map(a => a[z[0]]), i => i, z[1]); A.forEach((a, i) => Q.dot(i, a[z[0]], z[1], i === k ? 7 : 3.5)); });
      $('#rf-v').textContent = q; $('#rf-s').innerHTML = [['Accuracy, test', fmt(A[k][0], 3)], ['OOB', fmt(A[k][1], 3)], ['Районов с OOB-оценкой', A[k][2] + ' из ' + trY.length]].map(box).join('');
      $('#rf-o').innerHTML = q === 1 ? 'Одно дерево на бутстреп-выборке: рваная граница и случайный результат. Нажмите «Другой случайный лес» и посмотрите, как сильно он меняется.' : q < 25 ? 'Деревья голосуют, граница сглаживается. Результат ещё заметно зависит от случая.' : '<span class="ok">Граница плавная, точность стала устойчивой.</span> Новые деревья её почти не меняют и переобучения не вызывают.';
    }
    s.addEventListener('input', draw); $('#rf-n').addEventListener('click', () => { grow(); draw(); }); redraw.push(draw); grow(); draw();
  })();

  /* ---------- 7. бустинг ---------- */
  (function () {
    const tf = x => 3 * Math.sin(x * 1.1) + .5 * x, mk = n => { const X = Array.from({ length: n }, () => [rnd() * 8]); return { X: X, y: X.map(x => tf(x[0]) + gauss() * 1.3) }; }, a = mk(60), b = mk(200), RT = [.05, .3, 1], M = [], mse = (p, y) => mean(p.map((v, i) => (v - y[i]) ** 2)), gx = Array.from({ length: 161 }, (_, i) => [i / 20]);
    RT.forEach(nu => { const m = mean(a.y); let p = a.y.map(() => m), q = b.y.map(() => m), h = gx.map(() => m); const R = [[mse(p, a.y), mse(q, b.y), h]]; for (let i = 0; i < 200; i++) { const t = cart(a.X, a.y.map((v, j) => v - p[j]), all(a.y), 0, { d: 2 }), u = (w, X) => w.map((v, j) => v + nu * leaf(t, X[j]).v); p = u(p, a.X); q = u(q, b.X); h = u(h, gx); R.push([mse(p, a.y), mse(q, b.y), h]); } M.push(R); });
    let r = 1; const s = $('#bo-k');
    function draw() {
      const k = +s.value, R = M[r], P = plot({ box: canvas($('#bo-c')), xr: [0, 8], yr: [-6, 9], xt: [0, 2, 4, 6, 8], yt: [-5, 0, 5], yl: 'y', xl: 'x' }); a.X.forEach((x, i) => P.dot(x[0], a.y[i], C.blue, 4)); curve(P, gx.map(x => tf(x[0])), i => gx[i][0], C.mute, [4, 5], 1.5); curve(P, R[k][2], i => gx[i][0], C.teal);
      const te = R.map(v => v[1]), bi = te.indexOf(Math.min(...te)), Q = plot({ box: canvas($('#bo-g')), xr: [0, 200], yr: [0, 6], xt: [0, 50, 100, 150, 200], yt: [0, 2, 4, 6], yl: 'средний квадрат ошибки', xl: 'число деревьев' }); Q.line(() => 0, 0, 200, C.line); curve(Q, R.map(v => Math.min(6, v[0])), i => i, C.blue); curve(Q, te.map(v => Math.min(6, v)), i => i, C.pink); Q.dot(k, Math.min(6, R[k][0]), C.blue, 6); Q.dot(k, Math.min(6, te[k]), C.pink, 6);
      $('#bo-v').textContent = k; $('#bo-s').innerHTML = [['Ошибка, train', fmt(R[k][0], 2)], ['Ошибка, test', fmt(te[k], 2)], ['Лучшее число деревьев', bi], ['Ошибка test там', fmt(te[bi], 2)]].map(box).join('');
      $('#bo-o').innerHTML = k === 0 ? 'Пока прогноз — среднее значение y. Добавляйте деревья. Серый пунктир — настоящая зависимость.' : te[k] < te[bi] * 1.04 ? '<span class="ok">Ошибка на test близка к наименьшей:</span> здесь и стоит остановиться.' : k > bi ? '<span class="bad">Переобучение:</span> ошибка на train уменьшается, а на test растёт. Прогноз гонится за отдельными точками.' : 'Модель ещё учится: обе ошибки уменьшаются.';
    }
    pick('#bo-b', d => { r = +d.r; draw(); }); s.addEventListener('input', draw); redraw.push(draw); draw();
  })();

  /* ---------- 9. важность ---------- */
  function bars(P0, names, V, cols, mx, dg) { const q = P0, g = q.g, L = q.w < 520 ? 112 : 190, n = names.length, H = (q.h - 14) / n, k = V.length; names.forEach((t, i) => { g.fillStyle = C.white; g.font = '13px sans-serif'; g.textAlign = 'right'; g.fillText(t, L - 8, 8 + H * (i + .5) + 4); V.forEach((v, j) => { if (v[i] == null) return; const h = Math.min(24, (H - 8) / k), y = 8 + H * (i + .5) - h * k / 2 + j * h, w = Math.max(1, v[i] / mx * (q.w - L - 58)); g.fillStyle = cols[j]; g.fillRect(L, y + 1, w, h - 2); g.fillStyle = C.white; g.font = '11px sans-serif'; g.textAlign = 'left'; g.fillText(fmt(v[i], dg), L + w + 6, y + h / 2 + 4); }); }); g.font = FONT; }
  (function () {
    let m = 'g';
    function draw() { const v = IM[m].map(x => Math.max(0, x)); bars(canvas($('#im-c')), ['Город', 'Доля детей', 'log₂ числ.', 'Случайное'], [v], [m === 'g' ? C.blue : C.teal], .6, 3); $('#im-o').innerHTML = m === 'g' ? '<span class="bad">Случайный столбец получил важность ' + fmt(v[3], 3) + ',</span> больше, чем признак «город» (' + fmt(v[0], 3) + '). У случайных чисел много разных значений, и дерево находит среди них «удачные» пороги.' : 'Если перемешать численность, точность на test падает на ' + fmt(v[2] * 100, 0) + ' п. п. <span class="ok">Случайный столбец не нужен:</span> ' + fmt(IM.p[3], 3) + '. ' + (IM.p[3] < 0 ? 'Отрицательное значение означает, что без него прогноз даже чуть лучше.' : 'Небольшое отличие от нуля остаётся: тестовая выборка мала.'); }
    pick('#im-b', d => { m = d.m; draw(); }); redraw.push(draw); draw();
  })();

  /* ---------- 10. сравнение ---------- */
  (function () {
    let d = 'a'; function draw() { bars(canvas($('#cm-c')), CM.n, CM[d], [C.blue, C.pink, C.teal], 1, 3); $('#cm-o').innerHTML = d === 'a' ? 'У полного дерева и леса на train точность 1, но это ничего не говорит о прогнозе. По кросс-валидации лес и бустинг отстают от логистической регрессии на 1–2 п. п.: это меньше разброса между частями (около 6 п. п.).' : 'Здесь test — это 2023–2025 годы, а train — 2010–2020. Все хорошие модели почти равны. Только полное дерево заметно хуже. Правило большинства, выученное на прошлых годах, на новых ошибается чаще: население теперь растёт в меньшем числе районов.'; }
    pick('#cm-b', q => { d = q.d; draw(); }); redraw.push(draw); draw();
  })();

  /* ---------- 11. форма границы ---------- */
  (function () {
    const rule = [p => p[0] + .8 * p[1] > 0, p => p[0] * p[1] > 0, p => p[0] * p[0] + p[1] * p[1] < 1.45], mk = (k, n) => { const X = Array.from({ length: n }, () => [rnd() * 4 - 2, rnd() * 4 - 2]); return { X: X, y: X.map(p => +(rnd() < .06 ? !rule[k](p) : rule[k](p))) }; }, D = [0, 1, 2].map(k => ({ a: mk(k, 240), b: mk(k, 500) })), sg = z => 1 / (1 + Math.exp(-z)), cache = {};
    function model(k, m) {
      const id = k + '-' + m; if (cache[id]) return cache[id]; const X = D[k].a.X, y = D[k].a.y; let f;
      if (m === 0) { let w = [0, 0, 0]; for (let i = 0; i < 1500; i++) { const g = [0, 0, 0]; X.forEach((p, j) => { const e = y[j] - sg(w[0] + w[1] * p[0] + w[2] * p[1]); g[0] += e; g[1] += e * p[0]; g[2] += e * p[1]; }); w = w.map((v, q) => v + .5 * g[q] / X.length); } f = p => sg(w[0] + w[1] * p[0] + w[2] * p[1]); }
      else if (m === 1) { const t = cart(X, y, all(y), 0, { d: 3 }); f = p => leaf(t, p).v; }
      else if (m === 2) { const F = Array.from({ length: 120 }, () => cart(X, y, boot(y.length), 0, { d: 30, mf: 1 })); f = p => mean(F.map(t => leaf(t, p).v)); }
      else { const F = []; let z = y.map(() => 0); for (let i = 0; i < 80; i++) { const p = z.map(sg), r = y.map((v, j) => v - p[j]), t = cart(X, r, all(y), 0, { d: 3, leaf: ix => sum(ix.map(j => r[j])) / Math.max(1e-6, sum(ix.map(j => p[j] * (1 - p[j])))) }); F.push(t); z = z.map((v, j) => v + .1 * leaf(t, X[j]).w); } f = p => sg(.1 * sum(F.map(t => leaf(t, p).w))); }
      return cache[id] = { f: f, a: acc(X.map(f), y), b: acc(D[k].b.X.map(f), D[k].b.y) };
    }
    let k = 1, m = 0;
    function draw() {
      const M = model(k, m), P = plot({ box: canvas($('#xo-c')), xr: [-2, 2], yr: [-2, 2], xt: [-2, -1, 0, 1, 2], yt: [-2, -1, 0, 1, 2], xl: 'x₁', yl: 'x₂' }); region(P, [-2, 2], [-2, 2], M.f, 1); D[k].a.X.forEach((p, i) => { P.dot(p[0], p[1], C.white, 4.5); P.dot(p[0], p[1], CL[D[k].a.y[i]], 3.5); });
      $('#xo-s').innerHTML = [['Accuracy, train', fmt(M.a, 3)], ['Accuracy, test', fmt(M.b, 3)], ['Логистическая, test', fmt(model(k, 0).b, 3)]].map(box).join('');
      $('#xo-o').innerHTML = k === 0 ? (m === 0 ? '<span class="ok">Граница прямая, и логистической регрессии достаточно.</span> Проверьте, лучше ли здесь лес.' : 'Граница прямая и наклонная, а дерево умеет резать только вдоль осей. Поэтому оно рисует ступеньки.') : m === 0 ? '<span class="bad">Прямая граница не подходит:</span> ' + (k === 1 ? 'точность не лучше угадывания.' : 'точность немногим лучше правила большинства.') : k === 1 && m === 1 ? 'Дерево глубины 3 нашло только часть правила: ни один первый вопрос сам по себе не помогает, и оно начало не с того. Лес и бустинг справляются лучше.' : M.b > model(k, 0).b + .08 ? '<span class="ok">Модель нашла форму границы сама.</span> Здесь сложный метод намного лучше логистической регрессии.' : '<span class="bad">Дерево тоже ошиблось:</span> ни один первый вопрос не снижает смешанность заметно, и оно начинает не с того. Лес и бустинг справляются лучше.';
    }
    pick('#xo-d', d => { k = +d.d; draw(); }); pick('#xo-m', d => { m = +d.m; draw(); }); redraw.push(draw); draw();
  })();

  /* ---------- тренажёр ---------- */
  function game(id, opts, Q) {
    const r = $(id), q = $('.gq', r), gb = $('.gb', r), fb = $('.out', r), nx = $('.gnx', r), sc = $('.gsc', r); let i = 0, s = 0, done = false;
    opts.forEach((o, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o; b.dataset.i = k; gb.appendChild(b); });
    const score = () => { sc.textContent = 'Верно: ' + s + ' из ' + Q.length; };
    function show() {
      done = false; nx.hidden = true; fb.textContent = 'Выберите ответ.'; score();
      $$('button', gb).forEach(b => { b.disabled = false; b.className = ''; });
      const end = i >= Q.length; gb.style.display = end ? 'none' : ''; q.textContent = end ? 'Готово: ' + s + ' из ' + Q.length : (i + 1) + '. ' + Q[i][0];
      if (end) { fb.textContent = s === Q.length ? 'Всё верно.' : 'Перечитайте раздел 12 и попробуйте ещё раз.'; nx.hidden = false; nx.textContent = 'Начать заново'; } else nx.textContent = 'Далее';
    }
    gb.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || done) return; done = true;
      const ok = +b.dataset.i === Q[i][1]; if (ok) s++; else b.classList.add('wrong');
      $$('button', gb).forEach(x => { x.disabled = true; if (+x.dataset.i === Q[i][1]) x.classList.add('right'); });
      fb.innerHTML = (ok ? '<span class="ok">Верно.</span> ' : '<span class="bad">Нет.</span> ') + Q[i][2]; score(); nx.hidden = false;
    });
    nx.addEventListener('click', () => { if (i >= Q.length) { i = 0; s = 0; } else i++; show(); }); show();
  }
  game('#g1', ['Есть утечка', 'Нет утечки'], [
    ['Предсказываем, вернёт ли клиент кредит. Среди признаков — «число звонков отдела взыскания».', 0, 'Взыскание звонит уже после просрочки. При выдаче кредита этих данных нет.'],
    ['Настройки леса подобрали кросс-валидацией на train, затем один раз проверили на test.', 1, 'Тестовая выборка не участвовала в выборе настроек.'],
    ['Снимки 100 пациентов, по 10 на каждого. Снимки случайно разделены на train и test.', 0, 'Снимки одного пациента попали в обе выборки. Делить нужно по пациентам.'],
    ['Прогноз продаж на июль. Признаки: продажи за январь – июнь и цена на июль, которую уже утвердили.', 1, 'Все признаки известны до начала июля.'],
    ['Пропуски заполнили средним по всей таблице, потом разбили данные на train и test.', 0, 'Среднее посчитано и по тестовым строкам. Эффект обычно мал, но правильно считать его только по train.']
  ]);
  const Q = [
    ['В узле 10 объектов: 5 класса A и 5 класса B. Чему равен критерий Джини?', ['0', '0,25', '0,5', '1'], 2, '1 − 0,5² − 0,5² = 0,5: наибольшая смешанность для двух классов.'],
    ['Accuracy дерева: train 1,00, test 0,72. Что это?', ['Переобучение', 'Недообучение', 'Идеальная модель', 'Ошибка расчёта'], 0, 'Модель запомнила обучающую выборку, но плохо работает на новых объектах.'],
    ['Зачем в случайном лесу каждому дереву дают свою бутстреп-выборку и случайные признаки?', ['Чтобы ускорить расчёт', 'Чтобы деревья были глубже', 'Чтобы убрать выбросы', 'Чтобы деревья ошибались по-разному и ошибки гасили друг друга'], 3, 'Усреднение одинаковых деревьев ничего бы не дало.'],
    ['Чем бустинг отличается от случайного леса?', ['В нём нет деревьев', 'Деревья строятся по очереди и исправляют ошибки предыдущих', 'Он не переобучается', 'Он работает только с числами'], 1, 'В лесу деревья независимы.'],
    ['Факт 10, текущий прогноз 6, новое дерево предсказало остаток 4, скорость обучения 0,1. Новый прогноз?', ['6,4', '10', '6,1', '4,6'], 0, '6 + 0,1 · 4 = 6,4.'],
    ['По какой выборке подбирают глубину дерева?', ['По test', 'По всем данным сразу', 'По train, с кросс-валидацией', 'Глубину не подбирают'], 2, 'Test нужен только для последней проверки.'],
    ['Важность признака «возраст» в лесу самая большая. Какой вывод верен?', ['Возраст — причина результата', 'С ростом возраста вероятность растёт', 'Остальные признаки не нужны', 'Возраст сильнее других помогает модели предсказывать'], 3, 'Важность не показывает ни причину, ни направление связи.'],
    ['Лес даёт accuracy 0,88, логистическая регрессия 0,89, разброс между частями кросс-валидации 0,06. Что выбрать, если важно объяснить решение?', ['Лес: он современнее', 'Логистическую регрессию: качество то же, а объяснить её проще', 'Полное дерево', 'Ничего: обе модели плохие'], 1, 'Разница меньше разброса. При равном качестве берут более простую модель.']
  ];
  const qd = $('#quiz'), qa = new Array(Q.length).fill(-1);
  Q.forEach((q, i) => { const d = document.createElement('div'); d.className = 'q'; d.innerHTML = '<p>' + (i + 1) + '. ' + q[0] + '</p>' + q[1].map((o, k) => '<label><input type="radio" name="q' + i + '" value="' + k + '"> ' + o + '</label>').join('') + '<div class="fb" id="fb' + i + '"></div>'; qd.appendChild(d); });
  $('#q-res').textContent = 'Отвечено 0 из ' + Q.length + '.';
  qd.addEventListener('change', e => {
    const m = /^q(\d+)$/.exec(e.target.name); if (!m) return; const i = +m[1], v = +e.target.value; qa[i] = v;
    $('#fb' + i).innerHTML = (v === Q[i][2] ? '<span class="ok">Верно.</span> ' : '<span class="bad">Неверно. Правильный ответ: ' + Q[i][1][Q[i][2]] + '.</span> ') + Q[i][3];
    $$('input[name=q' + i + ']').forEach(x => { x.disabled = true; });
    const done = qa.filter(x => x >= 0).length, ok = qa.filter((x, k) => x === Q[k][2]).length;
    $('#q-res').innerHTML = 'Отвечено ' + done + ' из ' + Q.length + '. Верно: <b>' + ok + '</b>.' + (done === Q.length ? (ok >= 6 ? ' Тема усвоена.' : ' Вернитесь к разделам, где были ошибки.') : '');
  });
})();
