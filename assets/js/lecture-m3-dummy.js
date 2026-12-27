/* Лекция M3, часть 3: интерактивные блоки (без внешних библиотек) */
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
  let seed = 20260309; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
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

  /* МНК для нескольких факторов: X без столбца единиц */
  function inv(A) { const n = A.length, M = A.map((r, i) => r.concat(r.map((_, j) => i === j ? 1 : 0))); for (let c = 0; c < n; c++) { let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i; [M[c], M[p]] = [M[p], M[c]]; const d = M[c][c]; for (let j = 0; j < 2 * n; j++) M[c][j] /= d; for (let i = 0; i < n; i++) if (i !== c) { const k = M[i][c]; for (let j = 0; j < 2 * n; j++) M[i][j] -= k * M[c][j]; } } return M.map(r => r.slice(n)); }
  function mreg(X, y) {
    const n = y.length, k = X[0].length, mx = X[0].map((_, j) => mean(X.map(r => r[j]))), Z = X.map(r => [1].concat(r.map((v, j) => v - mx[j]))), p = k + 1; /* центрирование для устойчивости счёта */
    const XX = Z[0].map((_, i) => Z[0].map((_, j) => Z.reduce((s, r) => s + r[i] * r[j], 0))), V = inv(XX), xy = Z[0].map((_, i) => Z.reduce((s, r, t) => s + r[i] * y[t], 0)), c = V.map(r => r.reduce((s, v, j) => s + v * xy[j], 0));
    const e = Z.map((r, t) => y[t] - r.reduce((s, v, j) => s + v * c[j], 0)), sse = e.reduce((s, v) => s + v * v, 0), my = mean(y), sst = y.reduce((s, v) => s + (v - my) ** 2, 0), df = n - p, s2 = sse / df;
    const b = c.slice(1), h = Z.map(r => r.reduce((s, v, i) => s + v * r.reduce((q, w, j) => q + w * V[i][j], 0), 0));
    const hc = b.map((_, j) => Math.sqrt(Z.reduce((s, r, t) => { const a = r.reduce((q, w, i) => q + w * V[j + 1][i], 0); return s + (a * e[t] / (1 - h[t])) ** 2; }, 0)));
    return { n: n, k: k, df: df, b: b, b0: c[0] - b.reduce((s, v, j) => s + v * mx[j], 0), se: b.map((_, j) => Math.sqrt(s2 * V[j + 1][j + 1])), hc: hc, vif: b.map((_, j) => V[j + 1][j + 1] * XX[j + 1][j + 1]), r2: 1 - sse / sst, adj: 1 - sse / df / (sst / (n - 1)), F: (sst - sse) / k / s2, s: Math.sqrt(s2), aic: n * Math.log(2 * Math.PI * sse / n) + n + 2 * p, bic: n * Math.log(2 * Math.PI * sse / n) + n + p * Math.log(n), cook: e.map((v, t) => v * v / (p * s2) * h[t] / (1 - h[t]) ** 2) };
  }
  /* p-значения через неполную бета-функцию */
  function lg(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .001208650973866179, -5.395239384953e-6]; let y = x, t = x + 5.5, s = 1.000000000190015; t -= (x + .5) * Math.log(t); c.forEach(k => { s += k / ++y; }); return -t + Math.log(2.5066282746310005 * s / x); }
  function cf(a, b, x) { let c = 1, d = 1 / (1 - (a + b) * x / (a + 1)), h = d; for (let m = 1; m < 300; m++) { let k = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)); d = 1 / (1 + k * d); c = 1 + k / c; h *= d * c; k = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 / (1 + k * d); c = 1 + k / c; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-10) break; } return h; }
  function ib(a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; const t = Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? t * cf(a, b, x) / a : 1 - t * cf(b, a, 1 - x) / b; }
  const tp = (t, df) => ib(df / 2, .5, df / (df + t * t)), fp = (F, a, b) => ib(b / 2, a / 2, b / (b + a * F)), pf = p => p < .001 ? '< 0,001' : fmt(p, 3);

  /* Учебные данные преподавателя: [стаж, зарплата, D (1 - мужчина)] */
  const SX = [[3, 100, 0], [5.3, 141, 0], [7.3, 99, 0], [9.5, 159, 0], [9.9, 480, 0], [11.2, 116, 0], [11.2, 265, 0], [11.5, 346, 0], [12, 72, 0], [14.3, 302, 0], [15.2, 175, 0], [16.7, 113, 0], [17.4, 344, 0], [17.9, 192, 0], [18.6, 430, 0], [21.2, 369, 0], [21.5, 194, 0], [22.9, 120, 0], [24.2, 451, 0], [25.3, 235, 0], [26.6, 185, 0], [27.6, 467, 0], [28.5, 420, 0], [28.8, 289, 0], [31.4, 295, 0], [31.8, 393, 0], [33.5, 466, 0], [34.3, 370, 0], [35.1, 547, 0], [37, 499, 0], [7.3, 224, 1], [7.5, 333, 1], [9.9, 422, 1], [13, 205, 1], [14.8, 511, 1], [15.1, 425, 1], [16.5, 272, 1], [18.6, 547, 1], [18.8, 623, 1], [21.1, 496, 1], [21.3, 589, 1], [21.5, 284, 1], [24.5, 522, 1], [26.1, 349, 1], [26.1, 635, 1], [28.5, 577, 1], [30.4, 496, 1], [30.5, 674, 1], [32.8, 617, 1], [36.1, 658, 1], [10, 389, 1], [5, 320, 1], [4, 260, 1], [25, 378, 1], [31, 480, 1], [35, 490, 1], [34, 460, 1]];
  /* Регионы РК, 2024: ВРП на душу (млн тенге) и медианная зарплата по видам деятельности (тыс. тенге). Источник: data/kz_region_year.json, kz_industry_year.json */
  const GX = [5.37, 5.33, 5.25, 3.91, 21.18, 6.8, 2.58, 3.2, 7.98, 6.0, 3.64, 6.29, 6.85, 4.98, 2.18, 11.23, 6.94, 10.17, 13.84, 3.82], IND = {"A": [186.5, 187.0, 169.5, 224.2, 144.2, 233.6, 147.9, 198.5, 201.6, 176.0, 140.2, null, 220.7, 191.5, 169.6, 185.0, 314.7, 238.7, 248.5, 117.1], "B-E": [306.5, 323.4, 398.9, 331.4, 677.2, 277.5, 323.6, 216.4, 432.2, 339.6, 239.4, 928.8, 379.7, 243.1, 242.1, 572.2, 368.1, 390.6, 337.3, 254.5], "F": [395.3, 372.7, 298.8, 313.3, 483.4, 340.1, 296.7, 258.0, 375.8, 306.7, 246.8, 382.1, 346.8, 279.9, 249.2, 617.4, 348.3, 373.3, 422.1, 235.1], "G": [268.5, 228.6, 199.1, 206.1, 197.8, 225.6, 170.9, 136.4, 224.8, 248.4, 168.5, 203.9, 282.6, 168.8, 109.9, 217.0, 211.0, 259.3, 334.1, 222.5], "H": [330.4, 342.6, 368.9, 171.4, 378.4, 356.0, 301.1, 358.6, 381.7, 317.3, 359.8, 437.8, 361.1, 302.6, 245.5, 476.4, 360.6, 423.1, 328.5, 271.5], "I": [223.8, 272.5, 234.2, 126.8, 341.3, 260.1, 240.0, 185.0, 233.2, 212.2, 134.9, 230.3, 206.3, 257.5, 164.2, 228.3, 213.5, 298.6, 272.6, 164.9], "J": [316.8, 231.8, 242.0, 124.2, 236.1, 212.5, 248.9, 194.2, 292.9, 239.0, 312.2, 243.4, 289.7, 264.5, 264.5, 365.0, 283.2, 489.1, 419.7, 263.6], "K": [339.3, 288.7, 322.1, 301.6, 352.9, 338.0, 302.5, 297.8, 284.3, 232.3, 314.3, 329.3, 280.4, 302.2, 281.9, 196.1, 282.9, 516.0, 545.9, 289.8], "L": [80.0, 87.5, 201.3, 85.0, 283.3, 200.8, 122.6, 85.0, 239.5, 173.2, 241.2, 254.9, 255.2, 85.0, 102.5, 237.4, 85.0, 266.1, 326.6, 180.4], "M": [239.4, 234.4, 343.2, 267.7, 531.2, 178.5, 256.7, 170.1, 250.1, 326.1, 309.0, 426.4, 347.5, 166.4, 218.5, 220.0, 276.2, 498.9, 395.1, 148.8], "N": [145.3, 173.5, 156.4, 117.3, 334.6, 243.8, 108.7, 85.0, 151.4, 142.7, 123.1, 271.0, 188.1, 85.0, 109.7, 187.2, 150.1, 229.8, 205.8, 102.7], "O": [215.7, 236.0, 219.1, 214.2, 202.6, 244.1, 219.3, 230.0, 245.8, 241.0, 276.9, 248.2, 232.0, 231.4, 216.7, 224.1, 248.0, 323.1, 281.0, 255.3], "P": [239.5, 248.9, 222.7, 299.5, 264.6, 270.4, 245.0, 264.1, 247.5, 246.2, 254.0, 266.4, 274.7, 241.6, 260.2, 235.9, 270.0, 282.7, 312.7, 278.6], "Q": [226.8, 245.1, 243.1, 278.5, 250.2, 246.5, 231.8, 208.9, 239.7, 230.8, 264.3, 245.8, 272.1, 234.9, 246.4, 268.1, 251.3, 307.5, 275.9, 221.2], "R": [193.9, 217.7, 180.3, 173.7, 138.2, 190.9, 183.3, 182.3, 214.6, 172.4, 216.8, 195.7, 180.9, 216.1, 174.8, 182.1, 228.2, 341.2, 262.3, 156.2], "S": [292.5, 181.1, 304.8, 241.7, 371.6, 201.5, 241.2, 424.1, 319.5, 255.0, 301.2, 332.8, 242.1, 315.0, 306.0, 233.2, 302.3, 431.2, 496.2, 281.9]}, NM = {"A": "Сельское хозяйство", "B-E": "Промышленность", "F": "Строительство", "G": "Торговля", "H": "Транспорт и складирование", "I": "Гостиницы и питание", "J": "ИКТ", "K": "Финансы и страхование", "L": "Операции с недвижимостью", "M": "Наука и проф. услуги", "N": "Административные услуги", "O": "Госуправление", "P": "Образование", "Q": "Здравоохранение", "R": "Искусство и отдых", "S": "Прочие услуги"};
  const pair = c => GX.map((x, i) => [x, IND[c][i]]).filter(p => p[1] != null), t2 = p => p < .001 ? 'p < 0,001' : 'p = ' + fmt(p, 3);
  const sg = (v, d) => (v < 0 ? ' − ' : ' + ') + fmt(Math.abs(v), d);

  /* ---------- 2. одинаковый стаж ---------- */
  (function () {
    const s = $('#ad-x'), M = mreg(SX.map(r => [r[0], r[2]]), SX.map(r => r[1]));
    function draw() {
      const x = +s.value, P = plot({ box: canvas($('#ad-c')), xr: [0, 40], yr: [0, 750], xt: [0, 10, 20, 30, 40], yt: [0, 150, 300, 450, 600, 750], xl: 'Стаж, лет', yl: 'Зарплата, долл.' }), f = d => v => M.b0 + M.b[0] * v + M.b[1] * d, a = f(0)(x), b = f(1)(x), g = P.g;
      SX.forEach(r => P.dot(r[0], r[1], r[2] ? C.blue : C.pink, 4.5)); P.line(f(0), 0, 40, C.pink, null, 3); P.line(f(1), 0, 40, C.blue, null, 3);
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(P.X(x), P.Y(a)); g.lineTo(P.X(x), P.Y(b)); g.stroke(); P.dot(x, a, '#fff', 6); P.dot(x, b, '#fff', 6);
      $('#ad-v').textContent = x; $('#ad-o').innerHTML = 'Расчётная зарплата при стаже ' + x + ': женщины ' + fmt(a, 0) + ', мужчины ' + fmt(b, 0) + ' долл. <b>Разница ' + fmt(b - a, 0) + '</b> одна и та же при любом стаже: линии параллельны.';
    }
    s.addEventListener('input', draw); redraw.push(draw); draw();
  })();

  /* ---------- 3. базовая категория ---------- */
  (function () {
    const K = ['G', 'H', 'K'], N = ['Торговля', 'Транспорт', 'Финансы'], CL = [C.blue, C.violet, C.teal], s = $('#bs-b');
    const D = []; K.forEach((c, k) => pair(c).forEach(p => D.push([p[0], p[1], k])));
    function draw() {
      const b = +s.value, o = [0, 1, 2].filter(k => k !== b), M = mreg(D.map(r => [r[0]].concat(o.map(k => r[2] === k ? 1 : 0))), D.map(r => r[1]));
      const P = plot({ box: canvas($('#bs-c')), xr: [0, 24], yr: [100, 600], xt: [0, 5, 10, 15, 20], yt: [100, 200, 300, 400, 500, 600], xl: 'ВРП на душу, млн тенге', yl: 'Медианная зарплата, тыс. тенге' });
      D.forEach(r => P.dot(r[0], r[1], CL[r[2]], 4.5)); [0, 1, 2].forEach(k => { const a = M.b0 + (k === b ? 0 : M.b[1 + o.indexOf(k)]); P.line(x => a + M.b[0] * x, 0, 24, CL[k], k === b ? null : [8, 5], k === b ? 4 : 2.5); });
      const p = M.b.map((v, i) => tp(v / M.se[i], M.df));
      $('#bs-t').innerHTML = '<thead><tr><th></th><th>Коэффициент</th><th>Ст. ошибка</th><th>p</th></tr></thead><tbody><tr><td>Константа: ' + N[b].toLowerCase() + ' (база)</td><td>' + fmt(M.b0, 1) + '</td><td></td><td></td></tr><tr><td>ВРП на душу</td><td>' + fmt(M.b[0], 2) + '</td><td>' + fmt(M.se[0], 2) + '</td><td>' + pf(p[0]) + '</td></tr>' + o.map((k, i) => '<tr><td>' + N[k] + ' − база</td><td>' + fmt(M.b[i + 1], 1) + '</td><td>' + fmt(M.se[i + 1], 1) + '</td><td>' + pf(p[i + 1]) + '</td></tr>').join('') + '</tbody>';
      $('#bs-o').innerHTML = 'R² = ' + fmt(M.r2, 3) + ' при любой базе, линии и прогнозы не меняются. ' + (b === 0 ? 'Но при этой базе не видно, различаются ли транспорт и финансы между собой. Смените базу.' : 'Теперь видно, что транспорт и финансы различаются на ' + fmt(Math.abs(M.b[2]), 1) + ' тыс. тенге, но это различие незначимо (p = ' + fmt(p[2], 3) + ').');
    }
    s.addEventListener('change', draw); redraw.push(draw); draw();
  })();

  /* ---------- 4. четыре модели ---------- */
  (function () {
    const A = $('#md-a'), B = $('#md-b'), op = '<option value="SX">Женщины / мужчины (учебные данные)</option>', io = Object.keys(NM).map(c => '<option value="' + c + '">' + NM[c] + '</option>').join('');
    A.innerHTML = io + op; B.innerHTML = io; A.value = 'O'; B.value = 'F'; let m = 3;
    function draw() {
      const sx = A.value === 'SX'; B.disabled = sx; if (!sx && A.value === B.value) { B.value = A.value === 'F' ? 'O' : 'F'; }
      const D = sx ? SX : pair(A.value).map(p => p.concat(0)).concat(pair(B.value).map(p => p.concat(1))), Y = D.map(r => r[1]);
      const F = [r => [r[0]], r => [r[0], r[2]], r => [r[0], r[0] * r[2]], r => [r[0], r[2], r[0] * r[2]]], Ms = F.map(f => mreg(D.map(f), Y)), M = Ms[m];
      const co = [M.b0, M.b[0], m === 1 || m === 3 ? M.b[1] : 0, m === 2 ? M.b[1] : m === 3 ? M.b[2] : 0], mx = Math.max.apply(null, Y), st = mx > 700 ? 200 : 100, top = Math.ceil(mx * 1.04 / st) * st, yt = []; for (let v = 0; v <= top; v += st) yt.push(v);
      const P = plot({ box: canvas($('#md-c')), xr: [0, sx ? 40 : 24], yr: [0, top], xt: sx ? [0, 10, 20, 30, 40] : [0, 5, 10, 15, 20], yt: yt, xl: sx ? 'Стаж, лет' : 'ВРП на душу, млн тенге', yl: sx ? 'Зарплата, долл.' : 'Медианная зарплата, тыс. тенге' }), e = sx ? 40 : 24;
      D.forEach(r => P.dot(r[0], r[1], r[2] ? C.pink : C.blue, 5));
      if (m === 0) P.line(x => co[0] + co[1] * x, 0, e, C.teal, null, 3); else { P.line(x => co[0] + co[1] * x, 0, e, C.blue, null, 3); P.line(x => co[0] + co[2] + (co[1] + co[3]) * x, 0, e, C.pink, null, 3); }
      const U = Ms[3], sse = q => q.s * q.s * q.df, chF = (sse(Ms[0]) - sse(U)) / 2 / (sse(U) / U.df), pc = fp(chF, 2, U.df), pi = tp(U.b[2] / U.se[2], U.df), ps = tp(Ms[1].b[1] / Ms[1].se[1], Ms[1].df);
      $('#md-s').innerHTML = [['R²', fmt(M.r2, 3)], ['R² скорректированный', fmt(M.adj, 3)], ['Тест Чоу', 'F = ' + fmt(chF, 1)], ['p теста Чоу', pf(pc)], ['p для разницы наклонов', pf(pi)]].map(box).join('');
      const bestI = [0, 1, 2, 3].reduce((q, i) => Ms[i].bic < Ms[q].bic ? i : q, 0), nm = ['одна линия', 'сдвиг', 'наклон', 'сдвиг и наклон'];
      $('#md-o').innerHTML = '<b>ŷ = ' + fmt(co[0], 1) + sg(co[1], 2) + 'x' + (co[2] ? sg(co[2], 1) + 'D' : '') + (co[3] ? sg(co[3], 2) + '(D·x)' : '') + '</b>. ' + (pc >= .05 ? 'Тест Чоу не находит различий: для этих групп достаточно одной линии.' : pi < .05 ? 'Наклоны различаются: разница между группами зависит от x, и одним числом её не описать.' : ps < .05 ? 'Различие наклонов не доказано, а уровень различается: подходит модель со сдвигом, то есть ANCOVA.' : 'Группы различаются, но по отдельности сдвиг и наклон не доказаны.') + ' Лучшая по BIC: ' + nm[bestI] + '.';
    }
    [A, B].forEach(q => q.addEventListener('change', draw)); $$('#md-t .tb').forEach(b => b.addEventListener('click', () => { m = +b.dataset.m; $$('#md-t .tb').forEach(x => x.classList.toggle('on', x === b)); draw(); })); redraw.push(draw); draw();
  })();

  /* ---------- 5. калькулятор теста Чоу ---------- */
  (function () {
    const PR = [[1289.756, 509.179, 660.580, 73, 1], [2780.71, 227.45, 1737.25, 58, 1], [239408.1, 14833.7, 71132.1, 40, 1], [1022766.8, 365585.1, 292134.2, 57, 1]], I = ['t', '1', '2', 'n', 'm'].map(k => $('#ch-' + k));
    function calc() {
      const v = I.map(e => +e.value), k = v[4] + 1, d = v[3] - 2 * k, bad = !(v[4] >= 1) || !(d > 0) || !(v[1] > 0) || !(v[2] > 0) || v[0] < v[1] + v[2];
      if (bad) { $('#ch-s').innerHTML = ''; $('#ch-o').textContent = 'Проверьте данные: общая RSS не может быть меньше суммы RSS₁ и RSS₂, а наблюдений должно быть больше 2m + 2.'; return; }
      const F = (v[0] - v[1] - v[2]) / k / ((v[1] + v[2]) / d), p = fp(F, k, d); let a = 0, b = 500; for (let i = 0; i < 60; i++) { const q = (a + b) / 2; if (fp(q, k, d) > .05) a = q; else b = q; }
      $('#ch-s').innerHTML = [['F', fmt(F, 2)], ['Степени свободы', k + ' и ' + d], ['Критическое F, α = 0,05', fmt(a, 2)], ['p-значение', pf(p)]].map(box).join('');
      $('#ch-o').innerHTML = p < .05 ? '<span class="bad">H₀ отклоняется:</span> зависимости в группах различаются, одного уравнения недостаточно.' : '<span class="ok">H₀ не отклоняется:</span> различие зависимостей не доказано, группы можно описать одним уравнением.';
    }
    const set = i => { PR[i].forEach((v, k) => { I[k].value = v; }); calc(); };
    $$('#ch-p .tb').forEach(b => b.addEventListener('click', () => { $$('#ch-p .tb').forEach(x => x.classList.toggle('on', x === b)); set(+b.dataset.p); })); I.forEach(e => e.addEventListener('input', () => { $$('#ch-p .tb').forEach(x => x.classList.remove('on')); calc(); })); set(0);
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
      if (end) { fb.textContent = s === Q.length ? 'Всё верно.' : 'Перечитайте разделы 2–4 и попробуйте ещё раз.'; nx.hidden = false; nx.textContent = 'Начать заново'; } else nx.textContent = 'Далее';
    }
    gb.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || done) return; done = true;
      const ok = +b.dataset.i === Q[i][1]; if (ok) s++; else b.classList.add('wrong');
      $$('button', gb).forEach(x => { x.disabled = true; if (+x.dataset.i === Q[i][1]) x.classList.add('right'); });
      fb.innerHTML = (ok ? '<span class="ok">Верно.</span> ' : '<span class="bad">Скорее другое: ' + opts[Q[i][1]].toLowerCase() + '.</span> ') + Q[i][2]; score(); nx.hidden = false;
    });
    nx.addEventListener('click', () => { if (i >= Q.length) { i = 0; s = 0; } else i++; show(); }); show();
  }
  game('#g1', ['Сдвиг между группами', 'Разницу наклонов', 'Наклон в базовой группе', 'Уровень базовой группы при x = 0'], [
    ['ŷ = 50 + 2x + 12D. D = 1 для клиентов с картой, x — число визитов. Что показывает 12?', 0, 'При одинаковом числе визитов клиенты с картой тратят в среднем на 12 больше.'],
    ['ŷ = 80 + 3x + 5D + 1,5(D·x). Что показывает 1,5?', 1, 'Наклон второй группы равен 3 + 1,5 = 4,5.'],
    ['Та же модель: ŷ = 80 + 3x + 5D + 1,5(D·x). Что показывает 3?', 2, 'При D = 0 остаётся ŷ = 80 + 3x.'],
    ['Та же модель. Что показывает 80?', 3, 'При D = 0 и x = 0 остаётся только константа.'],
    ['Кварталы: ŷ = 200 + 4t + 30D₄, D₄ = 1 для четвёртого квартала, t — номер квартала. Что показывает 30?', 0, 'Продажи четвёртого квартала в среднем на 30 выше линии остальных кварталов.']
  ]);

  /* ---------- 8. самопроверка ---------- */
  const Q = [
    ['В анкете пять видов деятельности. Сколько фиктивных переменных нужно в модели с константой?', ['Одна', 'Четыре', 'Пять', 'Шесть'], 1, 'm − 1 = 4. Пятая категория базовая. Все пять вместе с константой дадут ловушку.'],
    ['ŷ = 300 + 8x + 40D, где D = 1 для столицы, x — стаж. Чему равна расчётная зарплата в столице при стаже 5 лет?', ['380', '340', '348', '420'], 0, '300 + 8 · 5 + 40 = 380.'],
    ['Базовую категорию сменили. Что изменится?', ['R² модели', 'Прогнозы', 'Константа и коэффициенты при D', 'Ничего не изменится'], 2, 'Меняется точка отсчёта. Линии, прогнозы и R² остаются прежними.'],
    ['Коэффициент при D·x значим. Что из этого следует?', ['Группы одинаковы', 'Нужно удалить D из модели', 'В данных ошибка', 'Связь y с x в группах разная'], 3, 'Наклоны различаются, поэтому разница между группами зависит от x.'],
    ['В модели с D·x коэффициент при D незначим. Какой вывод верен?', ['Группы не различаются', 'Не доказана разница при x = 0', 'Переменную D надо удалить', 'Модель неверна'], 1, 'b₂ в такой модели относится только к x = 0. При других x разница может быть большой.'],
    ['Тест Чоу дал p = 0,40. Что это значит?', ['Различие зависимостей не доказано', 'Зависимости точно одинаковы', 'Связи между x и y нет', 'Нужны две отдельные модели'], 0, 'H₀ о совпадении коэффициентов не отклоняется. Это не доказательство их равенства.'],
    ['Что проверяют в ANCOVA до сравнения групп?', ['Равенство средних ковариаты', 'Что R² больше 0,5', 'Что наклоны в группах одинаковы', 'Что групп ровно две'], 2, 'При разных наклонах одной скорректированной разницы нет.'],
    ['Филиал A: средние продажи 50, филиал B: 60. После поправки на стаж продавцов скорректированные средние равны 56 и 55. Как это понимать?', ['В расчётах ошибка', 'Филиал B работает лучше', 'Нужно удалить стаж', 'Преимущество B объяснялось более опытными продавцами'], 3, 'При одинаковом стаже филиалы почти не различаются.']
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
