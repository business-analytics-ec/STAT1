/* Лекция M3, часть 1: интерактивные блоки (без внешних библиотек) */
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
  function ols(P) {
    const n = P.length, mx = mean(P.map(p => p[0])), my = mean(P.map(p => p[1])); let xx = 0, xy = 0, yy = 0;
    P.forEach(p => { xx += (p[0] - mx) ** 2; xy += (p[0] - mx) * (p[1] - my); yy += (p[1] - my) ** 2; });
    const b = xy / xx, a = my - b * mx, sse = yy - b * xy;
    return { n: n, mx: mx, my: my, xx: xx, b: b, a: a, r: xy / Math.sqrt(xx * yy), sse: sse, s: Math.sqrt(sse / (n - 2)), f: x => a + b * x };
  }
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

  /* Регионы РК, 2024: ВРП на душу (млн тенге), медианная зарплата (тыс. тенге). Источник: data/kz_region_year.json */
  const REG = [['Абай', 5.37, 247.4], ['Акмолинская', 5.33, 259.4], ['Актюбинская', 5.25, 284.9], ['Алматинская', 3.91, 270.3], ['Атырауская', 21.18, 338.9], ['Западно-Казахстанская', 6.8, 252.9], ['Жамбылская', 2.58, 242.7], ['Жетісу', 3.2, 233.6], ['Карагандинская', 7.98, 306.0], ['Костанайская', 6.0, 260.9], ['Кызылординская', 3.64, 259.5], ['Мангистауская', 6.29, 350.3], ['Павлодарская', 6.85, 306.4], ['Северо-Казахстанская', 4.98, 231.2], ['Туркестанская', 2.18, 242.3], ['Ұлытау', 11.23, 404.1], ['Восточно-Казахстанская', 6.94, 292.4], ['г. Астана', 10.17, 327.6], ['г. Алматы', 13.84, 325.6], ['г. Шымкент', 3.82, 248.6]];
  const RP = REG.map(q => [q[1], q[2]]), RM = ols(RP);
  const T18 = 2.1009, regAx = (c, hi) => ({ box: canvas(c), xr: [0, hi], yr: [200, 480], xt: hi > 25 ? [0, 5, 10, 15, 20, 25, 30] : [0, 5, 10, 15, 20], yt: [200, 250, 300, 350, 400, 450], xl: 'ВРП на душу, млн тенге', yl: 'Медианная зарплата, тыс. тенге' });
  const tag = (p, q, col) => { const x = p.X(q[1]), left = x > p.w * .7; p.g.fillStyle = col || C.white; p.g.textAlign = left ? 'right' : 'left'; p.g.fillText(q[0], x + (left ? -10 : 10), p.Y(q[2]) + 4); };

  /* ---------- 1. регионы ---------- */
  (function () {
    const c = $('#rg-c'); let on = -1, P;
    function draw() {
      P = plot(regAx(c, 24)); REG.forEach((q, i) => P.dot(q[1], q[2], i === on ? C.pink : C.blue, i === on ? 8 : 6));
      if (on >= 0) tag(P, REG[on]); else [4, 15].forEach(i => tag(P, REG[i], C.mute));
      $('#rg-o').innerHTML = on < 0 ? 'Выберите точку, чтобы увидеть регион.' : '<b>' + REG[on][0] + '</b>: ВРП на душу ' + fmt(REG[on][1], 2) + ' млн тенге, медианная зарплата ' + fmt(REG[on][2], 1) + ' тыс. тенге.';
    }
    function pick(e) { const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let b = -1, d = 26; REG.forEach((q, i) => { const k = Math.hypot(P.X(q[1]) - x, P.Y(q[2]) - y); if (k < d) { d = k; b = i; } }); if (b >= 0 && b !== on) { on = b; draw(); } }
    c.style.touchAction = 'pan-y'; c.addEventListener('pointermove', pick); c.addEventListener('pointerdown', pick); redraw.push(draw); draw();
  })();

  /* ---------- 2. вид r ---------- */
  (function () {
    const N = 80, z = Array.from({ length: N }, gauss), e = Array.from({ length: N }, gauss), st = a => { const m = mean(a), s = Math.sqrt(mean(a.map(v => (v - m) ** 2))); return a.map(v => (v - m) / s); };
    const u = st(z), k = mean(u.map((v, i) => v * e[i])), q = st(e.map((v, i) => v - k * u[i])); /* q не коррелирует с u: r получается точно */
    const s = $('#rc-r'), bt = $('#rc-p'); let par = false;
    const word = a => a < .1 ? 'связи практически нет' : a < .3 ? 'слабая' : a < .5 ? 'умеренная' : a < .7 ? 'заметная' : a < .9 ? 'тесная' : a < 1 ? 'очень тесная' : 'функциональная';
    function draw() {
      const r = +s.value, P = plot({ box: canvas($('#rc-c')), l: 14, xr: [-3.4, 3.4], yr: [-3.4, 3.4], xl: 'x', yl: 'y' });
      $('#rc-v').textContent = par ? '0' : fmt(r, 2); bt.textContent = par ? 'Вернуть облако' : 'Показать параболу';
      if (par) { for (let i = 0; i < 61; i++) { const x = -3 + i / 10; P.dot(x, x * x * .62 - 2.8, C.pink, 4); } $('#rc-o').innerHTML = '<b>r = 0</b>, хотя y полностью определяется значением x. Связь есть, но она не линейная. Поэтому график смотрят до расчёта r.'; return; }
      u.forEach((v, i) => P.dot(v, r * v + Math.sqrt(1 - r * r) * q[i], C.blue, 4.5));
      if (Math.abs(r) >= .1) P.line(x => r * x, -3.4, 3.4, C.teal);
      const a = Math.round(Math.abs(r) * 100) / 100;
      $('#rc-o').innerHTML = 'По шкале Чеддока: <b>' + word(a) + '</b>' + (a >= .1 ? ', ' + (r > 0 ? 'прямая' : 'обратная') : '') + '. r² = ' + fmt(r * r, 2) + ': прямая объясняет ' + fmt(r * r * 100, 0) + '% вариации y.';
    }
    s.addEventListener('input', () => { par = false; draw(); }); bt.addEventListener('click', () => { par = !par; draw(); }); redraw.push(draw); draw();
  })();

  /* ---------- 3. МНК ---------- */
  (function () {
    const D = [[2.2, 3], [2.5, 3.4], [2.1, 3.8], [2.7, 4.1], [2.6, 3.9], [2.9, 4.4], [2.6, 4.5], [2.4, 4.9]], M = ols(D), A = $('#ls-a'), B = $('#ls-b'); let best = false;
    function draw() {
      const a = best ? M.a : +A.value, b = best ? M.b : +B.value, f = x => a + b * x, P = plot({ box: canvas($('#ls-c')), xr: [1.9, 3.1], yr: [2, 6], xt: [2, 2.2, 2.4, 2.6, 2.8, 3], yt: [2, 3, 4, 5, 6], xl: 'Реклама, 100 тыс. тенге', yl: 'Продажи, млн тенге' }), g = P.g;
      g.save(); g.beginPath(); g.rect(48, P.T, P.w - 60, P.B - P.T); g.clip();
      D.forEach(p => { const x = P.X(p[0]), y = P.Y(p[1]), k = P.Y(f(p[0])), d = Math.abs(y - k), left = p[0] > 2.5; g.fillStyle = 'rgba(255,79,145,.16)'; g.strokeStyle = 'rgba(255,79,145,.7)'; g.lineWidth = 1; g.fillRect(left ? x - d : x, Math.min(y, k), d, d); g.strokeRect(left ? x - d : x, Math.min(y, k), d, d); }); g.restore();
      P.line(f, 1.9, 3.1, best ? C.teal : C.violet); D.forEach(p => P.dot(p[0], p[1], C.blue, 6));
      $('#ls-av').textContent = fmt(a, best ? 3 : 2); $('#ls-bv').textContent = fmt(b, best ? 4 : 2);
      const e = D.map(p => p[1] - f(p[0])), sse = e.reduce((s, v) => s + v * v, 0), sum = e.reduce((s, v) => s + v, 0);
      $('#ls-s').innerHTML = [['Σ(y − ŷ)²', fmt(sse, 2)], ['Наименьшая возможная', fmt(M.sse, 2)], ['Σ(y − ŷ)', fmt(Math.abs(sum) < .005 ? 0 : sum, 2)]].map(box).join('');
      $('#ls-o').innerHTML = best ? '<b>ŷ = 1,344 + 1,0625x.</b> Меньшей суммы квадратов не даст никакая другая прямая. Сумма самих остатков равна нулю, а линия проходит через точку средних (2,5; 4,0).' : sse < M.sse * 1.03 ? '<span class="ok">Почти наилучшая линия.</span> Сравните с точным решением МНК.' : 'Двигайте b₀ и b₁, чтобы квадраты стали как можно меньше. Сейчас сумма больше наименьшей в ' + fmt(sse / M.sse, 1) + ' раза.';
    }
    [A, B].forEach(q => q.addEventListener('input', () => { best = false; draw(); })); $('#ls-go').addEventListener('click', () => { best = true; A.value = M.a; B.value = M.b; draw(); }); redraw.push(draw); draw();
  })();

  /* ---------- 5. прогноз ---------- */
  (function () {
    const s = $('#pr-x'), lo = Math.min.apply(null, RP.map(p => p[0])), hi = Math.max.apply(null, RP.map(p => p[0]));
    const half = (x, one) => T18 * RM.s * Math.sqrt((one ? 1 : 0) + 1 / RM.n + (x - RM.mx) ** 2 / RM.xx);
    function draw() {
      const o = regAx($('#pr-c'), 30); o.yr = [140, 580]; o.yt = [200, 300, 400, 500]; const P = plot(o), g = P.g, x = +s.value, y = RM.f(x);
      g.fillStyle = 'rgba(255,79,145,.12)'; [[0, lo], [hi, 30]].forEach(q => g.fillRect(P.X(q[0]), P.T, P.X(q[1]) - P.X(q[0]), P.B - P.T));
      const band = (one, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 60; i++) { const v = i / 2; g.lineTo(P.X(v), P.Y(RM.f(v) + half(v, one))); } for (let i = 60; i >= 0; i--) { const v = i / 2; g.lineTo(P.X(v), P.Y(RM.f(v) - half(v, one))); } g.fill(); };
      band(true, 'rgba(139,124,255,.25)'); band(false, 'rgba(0,229,192,.35)'); P.line(RM.f, 0, 30, C.teal); RP.forEach(p => P.dot(p[0], p[1], C.blue, 4.5));
      const bar = (one, col, lw) => { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(P.X(x), P.Y(y - half(x, one))); g.lineTo(P.X(x), P.Y(y + half(x, one))); g.stroke(); };
      bar(true, C.violet, 3); bar(false, C.teal, 7); P.dot(x, y, '#fff', 6);
      const c = half(x), p = half(x, true); $('#pr-v').textContent = fmt(x, 1);
      $('#pr-s').innerHTML = [['Прогноз ŷ, тыс. тенге', fmt(y, 1)], ['Для среднего', fmt(y - c, 0) + ' … ' + fmt(y + c, 0)], ['Для отдельного региона', fmt(y - p, 0) + ' … ' + fmt(y + p, 0)]].map(box).join('');
      $('#pr-o').innerHTML = x > hi ? '<span class="bad">Экстраполяция.</span> Наибольший ВРП на душу в данных — 21,2 млн тенге. Правее прямая держится только на предположении.' : x < lo ? '<span class="bad">Экстраполяция.</span> Регионов с ВРП на душу меньше 2,2 млн тенге в данных нет.' : x > 14 ? 'Формально это ещё в пределах данных, но между 13,8 и 21,2 нет ни одного региона. Линия здесь опирается на одну точку — Атыраускую область.' : 'В этой части данных много. Интервал для отдельного региона шире примерно в ' + fmt(p / c, 1) + ' раза.';
    }
    s.addEventListener('input', draw); redraw.push(draw); draw();
  })();

  /* ---------- 6. остатки ---------- */
  (function () {
    const N = 50, xs = Array.from({ length: N }, (_, i) => .4 + i * 9.4 / N), e = Array.from({ length: N }, () => Math.max(-2.3, Math.min(2.3, gauss())));
    const F = { ok: x => 0, arc: x => .32 * (x - 5) ** 2 - 2.6 }, TXT = {
      ok: 'Остатки разбросаны беспорядочно вокруг нуля, ширина полосы постоянна. Прямая подходит.',
      arc: 'Остатки образуют дугу: связь криволинейная, прямая систематически ошибается. Попробуйте ln x, степенную модель или параболу.',
      fan: 'Разброс растёт вместе с x: это гетероскедастичность. Коэффициенты остаются несмещёнными, но обычные ошибки и p-значения неверны. Что делать, разберём в части 2.',
      out: 'Одна точка далеко от остальных. Проверьте, нет ли ошибки в данных, и сравните модели с ней и без неё.'
    };
    let m = 'ok';
    function draw() {
      const D = xs.map((x, i) => [x, 4 + 1.1 * x + (F[m] || F.ok)(x) + e[i] * (m === 'fan' ? .12 + .3 * x : m === 'arc' ? .6 : .9)]); if (m === 'out') D[N - 6][1] -= 9;
      const M = ols(D), b = canvas($('#rs-c')), md = b.w / 2, hot = i => m === 'out' && i === N - 6;
      const A = plot({ box: b, l: 14, x1: md - 6, xr: [0, 10], yr: [-1, 21], xl: 'x', yl: 'y и прямая' }); A.line(M.f, 0, 10, C.teal); D.forEach((p, i) => A.dot(p[0], p[1], hot(i) ? C.pink : C.blue, hot(i) ? 6 : 4));
      const R = plot({ box: b, l: 14, x0: md + 6, xr: [0, 10], yr: [-11, 11], xl: 'x', yl: 'Остатки' }); R.line(() => 0, 0, 10, C.mute, [5, 4], 1.5); D.forEach((p, i) => R.dot(p[0], p[1] - M.f(p[0]), hot(i) ? C.pink : C.violet, hot(i) ? 6 : 4));
      $('#rs-o').textContent = TXT[m];
    }
    $$('#rs-t .tb').forEach(b => b.addEventListener('click', () => { m = b.dataset.m; $$('#rs-t .tb').forEach(x => x.classList.toggle('on', x === b)); draw(); })); redraw.push(draw); draw();
  })();

  /* ---------- 6. влиятельное наблюдение ---------- */
  (function () {
    const s = $('#inf-r'); s.innerHTML = '<option value="-1">никого</option>' + REG.map((q, i) => '<option value="' + i + '">' + q[0] + '</option>').join(''); s.value = '4';
    const cook = i => { const h = 1 / RM.n + (RP[i][0] - RM.mx) ** 2 / RM.xx, e = RP[i][1] - RM.f(RP[i][0]); return e * e / (2 * RM.s ** 2) * h / (1 - h) ** 2; };
    function draw() {
      const i = +s.value, M = i < 0 ? RM : ols(RP.filter((_, k) => k !== i)), P = plot(regAx($('#inf-c'), 24));
      if (i >= 0) P.line(RM.f, 0, 24, C.mute, [6, 5], 2); P.line(M.f, 0, 24, C.teal); REG.forEach((q, k) => { if (k !== i) P.dot(q[1], q[2], C.blue, 6); });
      if (i >= 0) { P.g.strokeStyle = C.pink; P.g.lineWidth = 2.5; P.g.beginPath(); P.g.arc(P.X(REG[i][1]), P.Y(REG[i][2]), 7, 0, 7); P.g.stroke(); tag(P, REG[i], C.pink); }
      $('#inf-s').innerHTML = [['b₁', fmt(M.b, 2)], ['b₀', fmt(M.a, 1)], ['r', fmt(M.r, 2)], ['R²', fmt(M.r ** 2, 2)]].concat(i < 0 ? [] : [['Расстояние Кука', fmt(cook(i), 2)]]).map(box).join('');
      $('#inf-o').innerHTML = i < 0 ? 'Модель по всем 20 регионам. Выберите регион, чтобы исключить его.' : i === 4 ? '<span class="bad">Влиятельная точка.</span> Наклон изменился с 7,20 до ' + fmt(M.b, 2) + ', то есть более чем в полтора раза. Одна точка из двадцати тянула линию вниз.' : i === 15 ? 'У Ұлытау самый большой остаток, +88,5 тыс. тенге, но по x она недалеко от остальных. Наклон меняется умеренно, с 7,20 до ' + fmt(M.b, 2) + '. Большой остаток ещё не означает большого влияния.' : 'Наклон почти прежний: ' + fmt(M.b, 2) + ' вместо 7,20. Точка обычная.';
    }
    s.addEventListener('change', draw); redraw.push(draw); draw();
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
      if (end) { fb.textContent = s === Q.length ? 'Всё верно.' : 'Перечитайте список объяснений выше и попробуйте ещё раз.'; nx.hidden = false; nx.textContent = 'Начать заново'; } else nx.textContent = 'Далее';
    }
    gb.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || done) return; done = true;
      const ok = +b.dataset.i === Q[i][1]; if (ok) s++; else b.classList.add('wrong');
      $$('button', gb).forEach(x => { x.disabled = true; if (+x.dataset.i === Q[i][1]) x.classList.add('right'); });
      fb.innerHTML = (ok ? '<span class="ok">Верно.</span> ' : '<span class="bad">Скорее другое: ' + opts[Q[i][1]].toLowerCase() + '.</span> ') + Q[i][2]; score(); nx.hidden = false;
    });
    nx.addEventListener('click', () => { if (i >= Q.length) { i = 0; s = 0; } else i++; show(); }); show();
  }
  game('#g1', ['Третий фактор', 'Обратная связь', 'Совпадение'], [
    ['В дни, когда продают больше мороженого, больше и солнечных ожогов.', 0, 'И то и другое растёт из-за жаркой солнечной погоды.'],
    ['Чем больше пожарных на вызове, тем больше ущерб от пожара.', 0, 'На крупный пожар отправляют больше людей, и ущерб от него тоже больше. Третий фактор — размер пожара.'],
    ['В районах, где больше полицейских, выше преступность. Значит, полиция её увеличивает?', 1, 'Вероятнее обратное: туда, где преступлений больше, направляют больше полиции.'],
    ['Аналитик сравнил курс акций с 500 случайными рядами и нашёл один с r = 0,9.', 2, 'При сотнях сравнений какая-нибудь пара окажется похожей случайно. Нужна проверка на новых данных.'],
    ['Компании с большей прибылью больше тратят на обучение. Значит, обучение создаёт прибыль?', 1, 'Возможно и это, но проверить нужно и обратное: на обучение тратит тот, у кого уже есть прибыль.']
  ]);

  /* ---------- 8. самопроверка ---------- */
  const Q = [
    ['Какая связь самая тесная?', ['r = −0,82', 'r = 0,65', 'r = 0,10', 'r = −0,40'], 0, 'Тесноту показывает модуль: |−0,82| больше остальных. Знак говорит только о направлении.'],
    ['r = 0. Что это значит?', ['Признаки не связаны никак', 'Нет линейной связи, но может быть криволинейная', 'В расчёте ошибка', 'Связь функциональная'], 1, 'У симметричной параболы r = 0, хотя y полностью определяется значением x.'],
    ['ŷ = 50 + 3x, где x — стаж в годах, y — зарплата в тыс. тенге. Как прочитать число 3?', ['Зарплата растёт на 3% в год', 'Стаж объясняет 3% зарплаты', 'При стаже на год больше зарплата в среднем выше на 3 тыс. тенге', 'Через 3 года зарплата удвоится'], 2, 'b₁ — среднее изменение y в его единицах при увеличении x на единицу.'],
    ['R² = 0,64. Какая формулировка верна?', ['64% значений y предсказаны точно', 'x вызывает 64% изменений y', 'Вероятность верного прогноза 64%', 'Модель объясняет 64% вариации y'], 3, 'R² — доля объяснённой вариации. О причинах и точности отдельных прогнозов он не говорит.'],
    ['b₁ = 1,06, p = 0,26, n = 8. Какой вывод верен?', ['Связи нет', 'Связь доказана', 'Связь статистически не доказана, данных мало', 'x уменьшает y'], 2, 'H₀ не отклоняется, но это не доказывает отсутствие связи.'],
    ['Нужно предсказать зарплату в одном конкретном регионе. Какой интервал взять?', ['Интервал прогноза', 'Доверительный для среднего', 'Любой, они совпадают', 'Интервал для β₁'], 0, 'Для отдельного наблюдения нужен интервал прогноза. Он шире: учитывает разброс самих значений.'],
    ['На графике остатков видна дуга. Что делать?', ['Ничего, это норма', 'Увеличить α', 'Удалить крайние точки', 'Попробовать другую форму связи'], 3, 'Дуга означает, что прямая не описывает связь. Преобразуйте переменную или возьмите параболу.'],
    ['Одна точка меняет наклон с 7,2 до 11,7. Как поступить в отчёте?', ['Удалить её без пояснений', 'Не упоминать', 'Проверить данные, объяснить причину и показать оба результата', 'Заменить её средним значением'], 2, 'Влиятельную точку изучают, а не прячут.']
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
