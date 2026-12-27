/* Лекция M3, часть 2: интерактивные блоки (без внешних библиотек) */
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

  /* Регионы РК, 2024: зарплата, ВРП на душу, доли сельского хозяйства, промышленности, ИКТ, горожан, детей 0–14, средний возраст. Источник: data/kz_region_year.json, kz_industry_year.json */
  const REG = [["Абай", 247.4, 5.37, 9.7, 41.0, 0.6, 61.3, 26.1, 35.6], ["Акмолинская", 259.4, 5.33, 15.1, 35.9, 0.5, 56.6, 23.9, 36.1], ["Актюбинская", 284.9, 5.25, 5.3, 32.9, 0.7, 74.9, 30.4, 31.7], ["Алматинская", 270.3, 3.91, 7.3, 26.1, 0.4, 19.6, 30.9, 31.4], ["Атырауская", 338.9, 21.18, 0.7, 56.6, 0.2, 55.4, 33.9, 29.5], ["Западно-Казахстанская", 252.9, 6.8, 3.8, 49.5, 0.6, 56.5, 27.0, 34.3], ["Жамбылская", 242.7, 2.58, 8.8, 17.8, 0.5, 47.3, 32.3, 30.8], ["Жетісу", 233.6, 3.2, 13.6, 10.2, 0.8, 45.3, 29.9, 32.9], ["Карагандинская", 306.0, 7.98, 3.1, 46.8, 0.6, 81.6, 23.6, 36.2], ["Костанайская", 260.9, 6.0, 9.9, 33.9, 0.7, 62.4, 20.9, 38.0], ["Кызылординская", 259.5, 3.64, 6.5, 27.3, 0.5, 46.9, 34.2, 29.6], ["Мангистауская", 350.3, 6.29, 1.0, 47.8, 0.5, 45.5, 36.6, 27.8], ["Павлодарская", 306.4, 6.85, 6.0, 42.6, 0.7, 70.7, 22.9, 37.0], ["Северо-Казахстанская", 231.2, 4.98, 23.9, 18.3, 1.0, 48.9, 19.8, 39.2], ["Туркестанская", 242.3, 2.18, 13.8, 21.2, 0.3, 24.8, 36.8, 27.8], ["Ұлытау", 404.1, 11.23, 1.5, 68.7, 0.2, 79.2, 29.4, 33.0], ["Восточно-Казахстанская", 292.4, 6.94, 6.2, 41.1, 0.6, 66.6, 21.2, 38.9], ["г. Астана", 327.6, 10.17, 0.0, 9.0, 7.0, 100.0, 28.9, 30.7], ["г. Алматы", 325.6, 13.84, 0.0, 4.4, 5.5, 100.0, 25.7, 33.1], ["г. Шымкент", 248.6, 3.82, 0.7, 22.2, 0.5, 100.0, 35.4, 27.9]];
  const Y = REG.map(r => r[1]);

  /* ---------- 1. при прочих равных ---------- */
  (function () {
    const s = $('#cp-a'), M = mreg(REG.map(r => [r[2], r[3]]), Y), P1 = mreg(REG.map(r => [r[2]]), Y);
    function draw() {
      const a = +s.value, P = plot({ box: canvas($('#cp-c')), xr: [0, 24], yr: [180, 450], xt: [0, 5, 10, 15, 20], yt: [200, 250, 300, 350, 400, 450], xl: 'ВРП на душу, млн тенге', yl: 'Медианная зарплата, тыс. тенге' });
      P.line(x => P1.b0 + P1.b[0] * x, 0, 24, C.mute, [6, 5], 2); P.line(x => M.b0 + M.b[1] * a + M.b[0] * x, 0, 24, C.teal, null, 3);
      REG.forEach(r => P.dot(r[2], r[1], r[3] < 5 ? C.blue : r[3] <= 10 ? C.violet : C.pink, 6)); $('#cp-v').textContent = a + '%';
      $('#cp-o').innerHTML = 'При доле сельского хозяйства ' + a + '%: <b>ŷ = ' + fmt(M.b0 + M.b[1] * a, 1) + ' + 4,80x₁</b>. ' + (a === 0 ? 'Двигайте ползунок: линия будет опускаться параллельно самой себе.' : 'Линия сдвинулась вниз на ' + fmt(-M.b[1] * a, 1) + ' тыс. тенге, а наклон 4,80 не изменился. Это и есть «при прочих равных». Пунктир круче: в нём влияние двух факторов смешано.');
    }
    s.addEventListener('input', draw); redraw.push(draw); draw();
  })();

  /* ---------- 4. мультиколлинеарность ---------- */
  (function () {
    const N = 40, S = 300, s = $('#mc-r'), G = Array.from({ length: S }, () => Array.from({ length: N }, () => [gauss(), gauss(), gauss()]));
    function draw() {
      const r = +s.value, q = Math.sqrt(1 - r * r), B = G.map(D => { const m = mreg(D.map(d => [d[0], r * d[0] + q * d[1]]), D.map(d => 2 * d[0] + 2 * (r * d[0] + q * d[1]) + 3 * d[2])); return m.b; });
      const P = plot({ box: canvas($('#mc-c')), xr: [-4, 8], yr: [-4, 8], xt: [-4, -2, 0, 2, 4, 6, 8], yt: [-4, -2, 0, 2, 4, 6, 8], xl: 'Оценка b₁', yl: 'Оценка b₂' }), g = P.g;
      g.save(); g.beginPath(); g.rect(48, P.T, P.w - 60, P.B - P.T); g.clip(); g.globalAlpha = .6; B.forEach(b => P.dot(b[0], b[1], b[0] < 0 || b[1] < 0 ? C.pink : C.blue, 3.5)); g.restore(); P.dot(2, 2, '#fff', 6);
      const sd = Math.sqrt(mean(B.map(b => (b[0] - mean(B.map(v => v[0]))) ** 2))), neg = B.filter(b => b[0] < 0 || b[1] < 0).length / S * 100, vif = 1 / (1 - r * r), sum = B.map(b => b[0] + b[1]);
      $('#mc-v').textContent = fmt(r, 2);
      $('#mc-s').innerHTML = [['VIF', fmt(vif, 1)], ['Ошибка выросла в √VIF', fmt(Math.sqrt(vif), 1) + ' раза'], ['Разброс оценок b₁', fmt(sd, 2)], ['Выборок с неверным знаком', fmt(neg, 0) + '%']].map(box).join('');
      $('#mc-o').innerHTML = 'Каждая точка — оценки по одной из 300 выборок (n = 40), белая точка — истина: оба коэффициента равны 2. ' + (r < .5 ? 'Факторы почти не связаны, оценки держатся рядом с истиной.' : r < .85 ? 'Облако вытягивается: если b₁ завышен, b₂ занижен.' : '<span class="bad">Оценки ненадёжны.</span> Часть коэффициентов сменила знак (розовые точки). При этом сумма b₁ + b₂ в среднем равна ' + fmt(mean(sum), 1) + ': общее влияние модель видит, а разделить его не может.');
    }
    s.addEventListener('input', draw); redraw.push(draw); draw();
  })();

  /* ---------- 5. гетероскедастичность ---------- */
  (function () {
    const N = 60, xs = Array.from({ length: N }, (_, i) => 1 + 9 * Math.pow((i + .5) / N, 2)), k = $('#ht-k'), T = 2.0017; let ys, cov;
    const sd = x => { const p = +k.value; return 4 * Math.pow(x / 10, p) / Math.sqrt(mean(xs.map(v => Math.pow(v / 10, 2 * p)))); }, gen = () => xs.map(x => 5 + 2 * x + sd(x) * gauss()), X = xs.map(x => [x]);
    function sim() { let a = 0, b = 0; const S = 1000; for (let i = 0; i < S; i++) { const m = mreg(X, gen()); if (Math.abs(m.b[0] - 2) < T * m.se[0]) a++; if (Math.abs(m.b[0] - 2) < T * m.hc[0]) b++; } cov = [a / S * 100, b / S * 100]; }
    function draw() {
      const m = mreg(X, ys), P = plot({ box: canvas($('#ht-c')), xr: [0, 10.5], yr: [-8, 42], xt: [0, 2, 4, 6, 8, 10], yt: [0, 10, 20, 30, 40], xl: 'x', yl: 'y' }), f = x => m.b0 + m.b[0] * x;
      P.g.fillStyle = 'rgba(139,124,255,.16)'; P.g.beginPath(); for (let i = 0; i <= 40; i++) { const x = 1 + 9 * i / 40; P.g.lineTo(P.X(x), P.Y(f(x) + 2 * sd(x))); } for (let i = 40; i >= 0; i--) { const x = 1 + 9 * i / 40; P.g.lineTo(P.X(x), P.Y(f(x) - 2 * sd(x))); } P.g.fill();
      P.line(f, 1, 10, C.teal); xs.forEach((x, i) => P.dot(x, ys[i], C.blue, 4.5)); $('#ht-v').textContent = +k.value ? fmt(+k.value, 1) : 'нет';
      $('#ht-s').innerHTML = [['Наклон b₁', fmt(m.b[0], 2)], ['Обычная ошибка', fmt(m.se[0], 3)], ['Ошибка HC3', fmt(m.hc[0], 3)], ['Накрыли 2, обычный интервал', fmt(cov[0], 0) + '%'], ['Накрыли 2, интервал HC3', fmt(cov[1], 0) + '%']].map(box).join('');
      $('#ht-o').innerHTML = 'Две последние доли получены по 1000 смоделированным выборкам, должно быть около 95%. ' + (+k.value === 0 ? 'Разброс постоянный: оба интервала работают.' : cov[0] < 91.5 ? '<span class="bad">Обычный интервал слишком узок:</span> он обещает 95%, а накрывает истинный наклон реже. Интервал HC3 ближе к обещанному.' : 'Разброс растёт, и обычный интервал начинает ошибаться чаще. Усильте рост разброса.');
    }
    function all() { ys = gen(); sim(); draw(); }
    k.addEventListener('input', all); $('#ht-go').addEventListener('click', () => { ys = gen(); draw(); }); redraw.push(draw); all();
  })();

  /* ---------- 6. конструктор модели ---------- */
  (function () {
    const F = [['ВРП на душу, млн тенге', 2], ['Сельское хозяйство, %', 3], ['Промышленность, %', 4], ['ИКТ, %', 5], ['Горожане, %', 6], ['Дети 0–14 лет, %', 7], ['Средний возраст', 8]], box0 = $('#bd-f');
    box0.innerHTML = F.map((f, i) => '<label><input type="checkbox" value="' + i + '"' + (i < 2 ? ' checked' : '') + '> ' + f[0] + '</label>').join('');
    let best = null;
    function show() {
      const on = $$('input:checked', box0).map(e => F[+e.value]);
      if (!on.length) { $('#bd-s').innerHTML = ''; $('#bd-t').innerHTML = ''; $('#bd-o').textContent = 'Отметьте хотя бы один фактор.'; return; }
      const m = mreg(REG.map(r => on.map(f => r[f[1]])), Y), p = m.b.map((b, i) => tp(b / m.se[i], m.df)), ns = p.filter(v => v >= .05).length, mv = Math.max.apply(null, m.vif), cm = Math.max.apply(null, m.cook), ci = m.cook.indexOf(cm);
      $('#bd-s').innerHTML = [['R²', fmt(m.r2, 3)], ['R² скорректированный', fmt(m.adj, 3)], ['p по F-критерию', pf(fp(m.F, m.k, m.df))], ['AIC', fmt(m.aic, 1)], ['BIC', fmt(m.bic, 1)]].map(box).join('');
      $('#bd-t').innerHTML = '<thead><tr><th>Фактор</th><th>b</th><th>Ст. ошибка</th><th>p</th><th>VIF</th></tr></thead><tbody>' + on.map((f, i) => '<tr><td>' + f[0] + '</td><td>' + fmt(m.b[i], 2) + '</td><td>' + fmt(m.se[i], 2) + '</td><td class="' + (p[i] < .05 ? 'g' : 'x') + '">' + pf(p[i]) + '</td><td class="' + (m.vif[i] > 5 ? 'x' : '') + '">' + fmt(m.vif[i], 1) + '</td></tr>').join('') + '</tbody>';
      const t = []; if (mv > 5) t.push('<span class="bad">Мультиколлинеарность:</span> VIF до ' + fmt(mv, 1) + '. Исключите один из дублирующих факторов.'); if (ns) t.push('Незначимых факторов при α = 0,05: ' + ns + '.'); else t.push('<span class="ok">Все факторы значимы.</span>'); if (m.k > 3) t.push('Для 20 наблюдений факторов слишком много.'); if (cm > 1) t.push('Влиятельное наблюдение: ' + REG[ci][0] + ', расстояние Кука ' + fmt(cm, 1) + '.');
      if (best == null || m.bic < best[0]) best = [m.bic, on.map(f => f[0].replace(/,.*/, '')).join(', ')]; t.push('Лучший BIC из просмотренных вами: ' + fmt(best[0], 1) + ' (' + best[1] + ').'); $('#bd-o').innerHTML = t.join(' ');
    }
    box0.addEventListener('change', show); show();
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
      if (end) { fb.textContent = s === Q.length ? 'Всё верно.' : 'Перечитайте разделы 4–6 и попробуйте ещё раз.'; nx.hidden = false; nx.textContent = 'Начать заново'; } else nx.textContent = 'Далее';
    }
    gb.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || done) return; done = true;
      const ok = +b.dataset.i === Q[i][1]; if (ok) s++; else b.classList.add('wrong');
      $$('button', gb).forEach(x => { x.disabled = true; if (+x.dataset.i === Q[i][1]) x.classList.add('right'); });
      fb.innerHTML = (ok ? '<span class="ok">Верно.</span> ' : '<span class="bad">Скорее другое: ' + opts[Q[i][1]].toLowerCase() + '.</span> ') + Q[i][2]; score(); nx.hidden = false;
    });
    nx.addEventListener('click', () => { if (i >= Q.length) { i = 0; s = 0; } else i++; show(); }); show();
  }
  game('#g1', ['Мультиколлинеарность', 'Гетероскедастичность', 'Пропущена переменная', 'Лишний фактор'], [
    ['Модель значима (p < 0,001), но ни один из двух факторов не значим. Их корреляция между собой 0,96.', 0, 'Вместе факторы полезны, но разделить их вклад модель не может. VIF ≈ 12,8.'],
    ['Остатки у мелких магазинов около ±2 млн, у крупных доходят до ±40 млн.', 1, 'Разброс ошибок растёт с размером магазина. Помогут ошибки HC3 или переход к ln y.'],
    ['В модели цены квартиры только число комнат. После добавления площади его коэффициент упал с 6 до 0,5.', 2, 'Площадь связана и с ценой, и с числом комнат. Без неё коэффициент был завышен.'],
    ['Добавили фактор: R² вырос с 0,710 до 0,711, скорректированный R² снизился, BIC вырос.', 3, 'Прирост точности не окупает лишнего параметра.'],
    ['В модель вошли выручка в тенге и та же выручка в долларах по постоянному курсу 500.', 0, 'Это точная линейная связь: коэффициенты вообще нельзя определить. Крайний случай мультиколлинеарности.']
  ]);

  /* ---------- 8. самопроверка ---------- */
  const Q = [
    ['ŷ = 40 + 2x₁ + 5x₂, где x₁ — стаж в годах, x₂ — число проектов, y — премия в тыс. тенге. Как прочитать число 5?', ['Проекты важнее стажа в 2,5 раза', 'При одинаковом стаже один дополнительный проект связан с премией, большей в среднем на 5 тыс. тенге', 'Каждый проект повышает премию на 5%', 'Премия без проектов равна 5'], 1, 'Коэффициент читают при неизменных остальных факторах. Сравнивать 2 и 5 нельзя: единицы разные.'],
    ['В модель добавили случайный столбец чисел. Что произойдёт с обычным R²?', ['Обязательно уменьшится', 'Станет равен нулю', 'Не уменьшится, скорее всего немного вырастет', 'Изменится только b₀'], 2, 'Поэтому модели с разным числом факторов сравнивают по скорректированному R², AIC или BIC.'],
    ['Как определить, какой фактор сильнее связан с y?', ['По стандартизованным коэффициентам', 'По величине обычных коэффициентов', 'По константе', 'По алфавиту'], 0, 'Стандартизованные коэффициенты β не зависят от единиц измерения.'],
    ['VIF фактора равен 25. Что это значит?', ['Фактор объясняет 25% вариации y', 'Фактор нужно умножить на 25', 'Модель точна на 75%', 'Стандартная ошибка его коэффициента выросла в 5 раз из-за связи с другими факторами'], 3, '√25 = 5. Дисперсия оценки выросла в 25 раз.'],
    ['Чем опасна гетероскедастичность?', ['Коэффициенты становятся смещёнными', 'Обычные стандартные ошибки и p-значения неверны', 'Модель нельзя рассчитать', 'R² становится отрицательным'], 1, 'Сами коэффициенты остаются несмещёнными. Исправляют ошибки, например HC3.'],
    ['Модель A: BIC = 198,8. Модель B на тех же данных: BIC = 194,9. Какая лучше по этому критерию?', ['A, потому что больше', 'Нельзя сравнить без R²', 'B, потому что меньше', 'Они одинаковы'], 2, 'Чем меньше BIC, тем лучше. Условие: одна и та же y и одни и те же наблюдения.'],
    ['Есть 25 наблюдений. Сколько факторов разумно включить?', ['Два-три', 'Десять', 'Двадцать четыре', 'Сколько есть в таблице'], 0, 'Ориентир — не меньше 5–6, а лучше 10–20 наблюдений на фактор.'],
    ['После добавления x₂ коэффициент при x₁ упал с 7,2 до 4,8. Самое вероятное объяснение?', ['Ошибка в программе', 'x₁ не связан с y', 'Выборка стала меньше', 'x₂ связан и с y, и с x₁, раньше его влияние приписывалось x₁'], 3, 'Это смещение из-за пропущенной переменной.']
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
