/* Лекция M5, часть 1: интерактивные блоки (без внешних библиотек) */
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


  /* ВВП Казахстана, трлн тенге, I кв. 2010 – II кв. 2026. Y – текущие цены, R – средние цены 2010 года. Источник: stat.gov.kz */
  const Y = [4.98869,5.54603,6.27049,7.0691,6.4843,7.08275,7.95759,8.56187,7.15255,7.8126,8.51724,9.34979,8.14526,8.83717,9.81828,10.4183,8.84232,9.97243,10.764,11.3123,8.86783,10.0569,10.8417,11.7815,10.2489,11.2296,12.1056,13.4443,11.5575,12.4006,13.6993,15.2844,12.8391,14.5603,15.6613,16.9949,14.6371,16.3428,17.4135,19.1057,15.7513,15.1141,17.8909,20.4484,17.6669,19.8782,21.432,23.6599,22.8191,24.0127,26.344,29.0179,25.683,28.0769,31.0206,34.6619,27.9688,31.2743,36.5123,40.9378,32.6732,36.505,42.1567,48.2737,36.4922,43.8228],
    R = [4.91103,5.4597,6.17288,6.95906,5.21519,6.34844,6.73134,6.91491,5.60047,6.60467,6.91561,7.14058,5.86665,7.03719,7.37956,7.49666,6.08554,7.13938,7.67598,7.89346,6.05402,7.437,7.64013,7.85889,6.15274,7.3561,7.78625,7.96696,6.39323,7.73717,8.09125,8.20273,6.74445,8.03239,8.42781,8.45254,6.94234,8.34674,9.06645,8.74687,6.88016,7.79531,9.11169,8.82787,6.91439,8.46061,9.44616,9.31053,7.22921,8.67604,9.63168,9.78892,7.91236,9.11603,9.93216,10.177,8.17741,9.38016,10.5516,10.9101,8.54936,10.2174,11.125,11.6688,8.67261,11.0516];
  const N = Y.length, sum = a => a.reduce((s, v) => s + v, 0), RIM = ['I', 'II', 'III', 'IV'], per = i => RIM[i % 4] + ' кв. ' + (2010 + (i >> 2)), sg = (v, d) => (v > 0 ? '+' : '') + fmt(v, d == null ? 1 : d);
  const yrs = (a, b, s) => { const o = []; for (let v = a; v <= b; v += s) o.push(v); return o; }, stepY = () => window.innerWidth < 620 ? 4 : 2;
  function axis(c, x0, x1, yr, yt, yl) {
    const P = plot({ box: canvas(c), xr: [x0, x1], yr: yr, yt: yt, yl: yl, l: 44 }), g = P.g; g.fillStyle = C.mute; g.textAlign = 'center';
    yrs(Math.ceil(x0), Math.floor(x1), stepY()).forEach(v => { g.strokeStyle = C.line; g.beginPath(); g.moveTo(P.X(v), P.B); g.lineTo(P.X(v), P.B + 4); g.stroke(); g.fillText(v, P.X(v), P.B + 17); });
    P.path = (f, a, b, c2, lw, dash) => { g.save(); g.strokeStyle = c2; g.lineWidth = lw || 2.5; g.setLineDash(dash || []); g.beginPath(); let on = 0; for (let i = a; i <= b; i++) { const v = f(i); if (v == null || !isFinite(v)) { on = 0; continue; } const X = P.X(2010 + i / 4), y = P.Y(v); on ? g.lineTo(X, y) : g.moveTo(X, y); on = 1; } g.stroke(); g.restore(); };
    return P;
  }
  const pick = (id, fn) => $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; $$('button', $(id)).forEach(x => x.classList.toggle('right', x === b)); fn(b.dataset); });

  /* ---------- обзор ---------- */
  (function () { function draw() { const P = axis($('#ov-c'), 2009.8, 2026.6, [0, 50], [0, 10, 20, 30, 40, 50], 'трлн тенге'); P.path(i => Y[i], 0, N - 1, C.teal); for (let i = 0; i < N; i += 4) P.dot(2010 + i / 4, Y[i], C.pink, 4); } redraw.push(draw); draw(); })();

  /* ---------- 2. темпы ---------- */
  (function () {
    let k = 1; const cv = $('#dy-c');
    function draw() {
      const v = Y.map((y, i) => i < k ? null : (y / Y[i - k] - 1) * 100), z = v.filter(x => x != null), P = axis(cv, 2009.8, 2026.6, k === 1 ? [-30, 30] : [-10, 35], k === 1 ? [-30, -20, -10, 0, 10, 20, 30] : [-10, 0, 10, 20, 30], '%'), g = P.g, w = Math.max(2, (P.X(2010.25) - P.X(2010)) * .7);
      v.forEach((x, i) => { if (x == null) return; g.fillStyle = x < 0 ? C.pink : C.teal; const a = P.Y(0), b = P.Y(x); g.fillRect(P.X(2010 + i / 4) - w / 2, Math.min(a, b), w, Math.abs(b - a)); });
      const neg = v.map((x, i) => x != null && x < 0 ? i : -1).filter(i => i >= 0), q1 = neg.filter(i => i % 4 === 0).length;
      $('#dy-o').innerHTML = k === 1 ? 'Снижений: <b>' + neg.length + '</b> из ' + z.length + ', из них в I квартале <b>' + q1 + '</b>. Столбцы повторяют сезонный рисунок, и увидеть за ним развитие экономики трудно.' : 'Снижений: <b>' + neg.length + '</b> из ' + z.length + ' (' + neg.map(per).join(', ') + '). Сезонность ушла: сравниваются одинаковые кварталы. Но это рост в текущих ценах, он включает повышение цен (раздел 9).';
    }
    pick('#dy-b', d => { k = +d.k; draw(); }); redraw.push(draw); draw();
  })();

  /* ---------- 5. скользящая средняя ---------- */
  function ma(w) { return Y.map((_, i) => { if (w % 2) { const h = (w - 1) / 2; return i < h || i + h >= N ? null : sum(Y.slice(i - h, i + h + 1)) / w; } const h = w / 2; return i < h || i + h >= N ? null : (Y[i - h] / 2 + sum(Y.slice(i - h + 1, i + h)) + Y[i + h] / 2) / w; }); }
  const MA4 = ma(4);
  (function () {
    const s = $('#ma-w');
    function draw() {
      const w = +s.value, m = ma(w), P = axis($('#ma-c'), 2017.8, 2026.6, [10, 50], [10, 20, 30, 40, 50], 'трлн тенге'); P.path(i => Y[i], 32, N - 1, C.blue, 2); P.path(i => m[i], 32, N - 1, C.teal, 3);
      const r = [0, 1, 2, 3].map(q => { const a = []; m.forEach((v, i) => { if (v != null && MA4[i] != null && i % 4 === q) a.push(v / MA4[i]); }); return mean(a); }), am = (Math.max(...r) - Math.min(...r)) * 100;
      $('#ma-v').textContent = w; $('#ma-s').innerHTML = [['Потеряно уровней', m.filter(v => v == null).length], ['Осталось сезонности', fmt(am, 1) + ' п. п.']].map(box).join('');
      $('#ma-o').innerHTML = w === 1 ? 'Окно из одного квартала ничего не сглаживает: это исходный ряд.' : w % 4 === 0 ? '<span class="ok">Окно кратно 4: сезонность исчезла.</span> ' + (w === 4 ? 'Это лучший выбор: сезонов нет, а уровней потеряно меньше всего.' : 'Но потеряно больше уровней, и линия хуже следует за изменениями тренда.') : 'Окно не кратно 4: одни кварталы входят в него чаще других, и <span class="bad">часть сезонности остаётся</span>. Попробуйте 4, 8 или 12.';
    }
    s.addEventListener('input', draw); redraw.push(draw); draw();
  })();

  /* ---------- 7. модель ряда ---------- */
  function seas(k) { const m = [0, 1, 2, 3].map(q => { const a = []; Y.forEach((v, i) => { if (MA4[i] != null && i % 4 === q) a.push(k === 'm' ? v / MA4[i] : v - MA4[i]); }); return mean(a); }); return k === 'm' ? m.map(v => v * 4 / sum(m)) : m.map(v => v - mean(m)); }
  function ols(z, deg) { /* МНК для многочлена, t центрировано */ const p = deg + 1, X = z.map((_, i) => { const t = (i - (N - 1) / 2) / N; return [1, t, t * t].slice(0, p); }), M = X[0].map((_, a) => X[0].map((_, b) => sum(X.map(r => r[a] * r[b]))).concat(sum(X.map((r, i) => r[a] * z[i])))); for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let c = i; c <= p; c++) M[j][c] -= f * M[i][c]; } const b = M.map((r, i) => r[p] / r[i]); return X.map(r => sum(r.map((v, i) => v * b[i]))); }
  (function () {
    let k = 'm', u = 'e'; const SS = sum(Y.map(v => (v - mean(Y)) ** 2));
    const model = (k, u) => { const S = seas(k), z = Y.map((v, i) => k === 'm' ? v / S[i % 4] : v - S[i % 4]), T = u === 'e' ? ols(z.map(Math.log), 1).map(Math.exp) : ols(z, +u), F = T.map((v, i) => k === 'm' ? v * S[i % 4] : v + S[i % 4]); return { S, T, F, r2: 1 - sum(Y.map((v, i) => (v - F[i]) ** 2)) / SS, mape: mean(Y.map((v, i) => Math.abs(v - F[i]) / v)) * 100 }; };
    function draw() {
      const m = model(k, u), P = axis($('#dc-c'), 2009.8, 2026.6, [-2, 50], [0, 10, 20, 30, 40, 50], 'трлн тенге'); P.path(i => m.T[i], 0, N - 1, C.violet, 1.5, [6, 5]); P.path(i => Y[i], 0, N - 1, C.blue, 2.5); P.path(i => m.F[i], 0, N - 1, C.teal, 2);
      const e = Y.map((v, i) => (v - m.F[i]) / v * 100), mx = Math.max(20, Math.ceil(Math.max(...e.map(Math.abs)) / 20) * 20), Q = axis($('#dc-e'), 2009.8, 2026.6, [-mx, mx], [-mx, 0, mx], 'ошибка, % от факта'), g = Q.g, w = Math.max(2, (Q.X(2010.25) - Q.X(2010)) * .7);
      e.forEach((x, i) => { g.fillStyle = x < 0 ? C.pink : C.teal; const a = Q.Y(0), b = Q.Y(x); g.fillRect(Q.X(2010 + i / 4) - w / 2, Math.min(a, b), w, Math.abs(b - a)); });
      $('#dc-s').innerHTML = [['R²', fmt(m.r2, 3)], ['MAPE', fmt(m.mape, 1) + '%'], ...m.S.map((s, i) => ['S, ' + RIM[i] + ' квартал', fmt(s, 3)])].map(box).join('');
      $('#dc-o').innerHTML = u === '1' ? '<span class="bad">Прямая не подходит:</span> в начале и в конце она ниже факта, в середине выше. Ошибка в отдельных кварталах больше 50%.' : u === 'e' ? 'Экспонента описывает рост с постоянным темпом. Самая маленькая MAPE у неё в сочетании с мультипликативной сезонностью. Полосы ошибок одного знака остаются: темп роста на деле менялся.' : 'Парабола лучше всех следует за последними, самыми крупными уровнями, поэтому R² выше. Но в начале ряда ошибка в процентах велика. А ещё парабола разворачивается: в 2010–2011 годах её линия идёт вниз, хотя ВВП рос.';
    }
    pick('#dc-k', d => { k = d.k; draw(); }); pick('#dc-u', d => { u = d.u; draw(); }); redraw.push(draw); draw();
  })();

  /* ---------- 8. автокорреляция ---------- */
  (function () {
    const Sm = seas('m'), L = Y.map(Math.log), dl = a => a.slice(1).map((v, i) => v - a[i]), H = 16;
    const V = [Y, dl(L).map(v => v * 100), dl(Y.map((v, i) => Math.log(v / Sm[i % 4]))).map(v => v * 100)], U = ['ВВП, трлн тг', 'прирост ln y · 100', 'прирост без сезонности · 100'];
    const ac = (x, k) => { const m = mean(x); return sum(x.slice(k).map((v, i) => (v - m) * (x[i] - m))) / sum(x.map(v => (v - m) ** 2)); };
    let m = 0, k = 4, P; const cv = $('#ac-c');
    function draw() {
      const x = V[m], r = Array.from({ length: H }, (_, i) => ac(x, i + 1)), b = 1.96 / Math.sqrt(x.length); P = plot({ box: canvas(cv), xr: [.3, H + .7], yr: [-.5, 1], xt: [1, 4, 8, 12, 16], yt: [-.5, 0, .5, 1], yl: 'автокорреляция', xl: 'лаг, кварталов' }); const g = P.g, w = (P.X(2) - P.X(1)) * .6;
      r.forEach((v, i) => { g.fillStyle = i + 1 === k ? C.pink : Math.abs(v) > b ? C.teal : C.mute; const a = P.Y(0), c = P.Y(v); g.fillRect(P.X(i + 1) - w / 2, Math.min(a, c), w, Math.abs(c - a)); });
      [b, -b].forEach(v => P.line(() => v, .3, H + .7, C.blue, [6, 5], 1.5));
      const lo = Math.min(...x), hi = Math.max(...x), pd = (hi - lo) * .06, st = m ? 10 : 10, tk = yrs(Math.ceil(lo / st) * st, hi, st), Q = plot({ box: canvas($('#ac-p')), xr: [lo - pd, hi + pd], yr: [lo - pd, hi + pd], xt: tk, yt: tk, yl: U[m] + ': сейчас', xl: k + ' кв. назад' });
      for (let i = k; i < x.length; i++) Q.dot(x[i - k], x[i], C.teal, 4);
      const v = r[k - 1]; $('#ac-o').innerHTML = 'Лаг <b>' + k + '</b>: r = <b>' + fmt(v, 2) + '</b>, пар ' + (x.length - k) + ', ' + (Math.abs(v) > b ? 'за границами ±' : 'внутри границ ±') + fmt(b, 2) + '. ' + ['Столбцы плавно убывают: так выглядит тренд. Сезонность за ним не видна.', 'Тренд убран, и на лагах 4, 8, 12, 16 видны пики: <span class="ok">это сезонность</span>.', 'Сезонность убрана индексами из раздела 6. ' + (Math.abs(r[3]) > b ? 'На лаге 4 осталось ' + fmt(r[3], 2) + ': сезонность со временем менялась, и постоянные индексы убрали её не полностью.' : 'Пик на лаге 4 исчез.')][m];
    }
    cv.style.cursor = 'pointer'; cv.addEventListener('click', e => { const x = e.clientX - cv.getBoundingClientRect().left; k = Math.max(1, Math.min(H, Math.round(.3 + (x - P.X(.3)) / (P.X(H + .7) - P.X(.3)) * (H + .4)))); draw(); });
    pick('#ac-b', d => { m = +d.m; draw(); }); redraw.push(draw); draw();
  })();

  /* ---------- 9. номинальный и реальный ---------- */
  (function () {
    const yr = a => Array.from({ length: 16 }, (_, i) => sum(a.slice(4 * i, 4 * i + 4))), A = yr(Y), B = yr(R); let m = 0; const s = $('#nr-y');
    function draw() {
      const i = +s.value - 2010, gr = (a, j) => (a[j] / a[j - 1] - 1) * 100, P = axis($('#nr-c'), 2009.6, 2025.6, m ? [-5, 30] : [0, 700], m ? [0, 10, 20, 30] : [0, 100, 200, 300, 400, 500, 600, 700], m ? '% к предыдущему году' : '2010 = 100'), f = (a, j) => m ? (j ? gr(a, j) : null) : a[j] / a[0] * 100;
      P.path(j => j % 4 ? null : 0, 0, 0, C.mute); [[A, C.blue], [B, C.teal]].forEach(q => { const g = P.g; g.strokeStyle = q[1]; g.lineWidth = 2.5; g.beginPath(); let on = 0; for (let j = 0; j < 16; j++) { const v = f(q[0], j); if (v == null) continue; on ? g.lineTo(P.X(2010 + j), P.Y(v)) : g.moveTo(P.X(2010 + j), P.Y(v)); on = 1; } g.stroke(); P.dot(2010 + i, f(q[0], i), q[1], 6); });
      $('#nr-v').textContent = s.value; const a = gr(A, i), b = gr(B, i), p = ((A[i] / B[i]) / (A[i - 1] / B[i - 1]) - 1) * 100;
      $('#nr-s').innerHTML = [['Номинальный рост', sg(a) + '%'], ['Реальный рост', sg(b) + '%'], ['Рост цен (дефлятор)', sg(p) + '%'], ['Номинальный, 2010 = 100', fmt(A[i] / A[0] * 100, 0)], ['Реальный, 2010 = 100', fmt(B[i] / B[0] * 100, 0)]].map(box).join('');
      $('#nr-o').innerHTML = b < 0 ? '<span class="bad">Реальный ВВП сократился</span>, хотя номинальный вырос: рост дали только цены.' : 'Проверка: ' + fmt(1 + b / 100, 3) + ' · ' + fmt(1 + p / 100, 3) + ' = ' + fmt(1 + a / 100, 3) + '. Коэффициенты роста объёма и цен <b>перемножаются</b>, а не складываются.';
    }
    pick('#nr-b', d => { m = +d.m; draw(); }); s.addEventListener('input', draw); redraw.push(draw); draw();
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
      if (end) { fb.textContent = s === Q.length ? 'Всё верно.' : 'Перечитайте разделы 2–9 и попробуйте ещё раз.'; nx.hidden = false; nx.textContent = 'Начать заново'; } else nx.textContent = 'Далее';
    }
    gb.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || done) return; done = true;
      const ok = +b.dataset.i === Q[i][1]; if (ok) s++; else b.classList.add('wrong');
      $$('button', gb).forEach(x => { x.disabled = true; if (+x.dataset.i === Q[i][1]) x.classList.add('right'); });
      fb.innerHTML = (ok ? '<span class="ok">Верно.</span> ' : '<span class="bad">Нет.</span> ') + Q[i][2]; score(); nx.hidden = false;
    });
    nx.addEventListener('click', () => { if (i >= Q.length) { i = 0; s = 0; } else i++; show(); }); show();
  }
  game('#g1', ['Верно', 'Неверно'], [
    ['Выручка магазина в январе на 40% ниже, чем в декабре. «Дела магазина ухудшились».', 1, 'Декабрь у магазинов сезонно высокий. Сравните с январём прошлого года или уберите сезонность.'],
    ['Индекс сезонности для IV квартала равен 1,10. «В IV квартале уровень в среднем на 10% выше тренда».', 0, 'Так и читают индекс мультипликативной модели.'],
    ['Темпы роста за два года: 120% и 80%. «В среднем уровень не изменился».', 1, '1,2 · 0,8 = 0,96: уровень снизился на 4%. Темпы усредняют геометрически.'],
    ['«Чтобы убрать сезонность из месячных данных, подойдёт окно из 12 месяцев с центрированием».', 0, 'Длина окна равна периоду сезонности, а чётное окно центрируют.'],
    ['Коэффициент автокорреляции на лаге 1 равен 0,9. «Значит, ряд растёт».', 1, 'У равномерно убывающего ряда он тоже высокий и положительный. Направление видно на графике.'],
    ['Номинальный ВВП вырос на 2,5%, цены на 4%. «Реальный ВВП сократился».', 0, '1,025 / 1,04 = 0,986: объём производства снизился примерно на 1,4%.']
  ]);

  /* ---------- самопроверка ---------- */
  const Q = [
    ['Какой из рядов моментный?', ['ВВП за квартал', 'Продажи за месяц', 'Число сотрудников на 1 января', 'Выпуск продукции за год'], 2, 'Уровень относится к дате, и складывать такие уровни нельзя.'],
    ['Уровни ряда: 200, 220, 264. Чему равен цепной темп прироста для третьего уровня?', ['20%', '32%', '120%', '44%'], 0, '264 / 220 = 1,2, то есть +20%. Базисный прирост равен 32%.'],
    ['За 4 года показатель вырос в 1,4641 раза. Средний темп прироста за год?', ['11,6%', '10%', '46,4%', '14,6%'], 1, 'Корень четвёртой степени из 1,4641 равен 1,1.'],
    ['Летом продажи мороженого выше среднего на 5 тонн и 10 лет назад, и сейчас, хотя общий уровень удвоился. Какая модель подходит?', ['Мультипликативная', 'Никакая', 'Нужен логарифм', 'Аддитивная'], 3, 'Сезонные колебания постоянны в единицах и не зависят от уровня.'],
    ['Какое окно уберёт сезонность из квартальных данных?', ['3', '4 с центрированием', '5', '6'], 1, 'Окно должно содержать каждый квартал поровну.'],
    ['Факт I квартала 18 трлн, индекс сезонности 0,9. Чему равен уровень без сезонности?', ['16,2', '17,1', '20', '18,9'], 2, '18 / 0,9 = 20.'],
    ['На коррелограмме приростов пики на лагах 12 и 24. Данные месячные. О чём это говорит?', ['Есть годовая сезонность', 'Есть только тренд', 'Ряд случаен', 'В данных ошибка'], 0, 'Одинаковые месяцы соседних лет похожи друг на друга.'],
    ['R² модели тренда на всех данных равен 0,98. Какой вывод верен?', ['Прогноз будет точным на 98%', 'Тренд линейный', 'Сезонности нет', 'Модель близка к имеющимся данным, но прогноз нужно проверить отдельно'], 3, 'Качество прогноза проверяют на периодах, которых модель не видела.']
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
