/* Симулятор M5: компоненты ряда, сглаживание, автокорреляция, экспоненциальное сглаживание, горизонт прогноза и структурный сдвиг. Данные условные. Без ключей и персональных данных. */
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
  /* ---------- воспроизводимые случайные числа и общие функции рядов ---------- */
  const seeded = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const normal = r => () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const Q4 = [-1, -.2, .3, .9], M12 = Array.from({ length: 12 }, (_, i) => Math.sin(2 * Math.PI * (i - 3) / 12) + .3 * Math.sin(4 * Math.PI * i / 12)), sq = v => v * v;
  function cma(y, w) { const n = y.length, h = Math.floor(w / 2); return y.map((_, i) => { if (i < h || i + h >= n) return null; let s = 0; if (w % 2) { for (let k = -h; k <= h; k++) s += y[i + k]; } else { s = (y[i - h] + y[i + h]) / 2; for (let k = -h + 1; k < h; k++) s += y[i + k]; } return s / w; }); }
  const back = (y, w) => y.map((_, i) => i < w - 1 ? null : sum(y.slice(i - w + 1, i + 1)) / w);
  function decomp(y, m, mul) { const c = cma(y, m), k = Array.from({ length: m }, (_, q) => mean(y.map((v, i) => c[i] == null || i % m !== q ? null : mul ? v / c[i] : v - c[i]).filter(v => v != null))), S = mul ? k.map(v => v * m / sum(k)) : k.map(v => v - mean(k)); return { c, S, f: y.map((_, i) => c[i] == null ? null : mul ? c[i] * S[i % m] : c[i] + S[i % m]) }; }
  const acf = (x, k) => { const m = mean(x), d = sum(x.map(v => sq(v - m))); let s = 0; for (let i = k; i < x.length; i++) s += (x[i] - m) * (x[i - k] - m); return s / d; };
  const diff = (x, k) => x.slice(k).map((v, i) => v - x[i]);
  function hw(y, m, a, b, g) { /* m: 1 простое, 2 Хольт, 3 Хольт – Уинтерс (аддитивная сезонность, период 4) */
    const y1 = mean(y.slice(0, 4)), y2 = mean(y.slice(4, 8)), b0 = m > 1 ? (y2 - y1) / 4 : 0, l0 = m > 1 ? y1 - 2.5 * b0 : y1, s = m > 2 ? [0, 1, 2, 3].map(q => (y[q] - l0 - b0 * (q + 1) + y[q + 4] - l0 - b0 * (q + 5)) / 2) : [0, 0, 0, 0], init = { l0, b0, s0: s.slice() }; let l = l0, t = b0; const F = [];
    y.forEach((v, i) => { const q = i % 4; F.push(l + t + s[q]); const p = l; l = a * (v - s[q]) + (1 - a) * (l + t); const lt = p + t; if (m > 1) t = b * (l - p) + (1 - b) * t; if (m > 2) s[q] = g * (v - lt) + (1 - g) * s[q]; });
    return { F, init, fc: h => Array.from({ length: h }, (_, j) => l + (j + 1) * t + s[(y.length + j) % 4]) };
  }
  SIM.m5 = { cma, back, decomp, acf, diff, hw, seeded, normal };
  function lineG(g, X, Y, a, c, w, dash, i0) { let s = '', on_ = 0; a.forEach((v, i) => { if (v == null) { on_ = 0; return; } s += (on_ ? 'L' : 'M') + X(i + (i0 || 0)).toFixed(1) + ' ' + Y(v).toFixed(1); on_ = 1; }); return E('path', { d: s, fill: 'none', stroke: c, 'stroke-width': w || 2, 'stroke-dasharray': dash || 'none', 'stroke-linejoin': 'round' }, g); }
  function frame(host, H, n, lo, hi, yl, xl, lab, xt, xf) { const W = width(host), B = H - 44, T = 12, L = 52, R = W - 12, s = mkSvg(host, W, H, lab), X = lin(0, n - 1, L, R), Y = lin(lo, hi, B, T); axisY(s, Y, L, niceTicks(lo, hi, 5), t => fmt(t, Math.abs(hi - lo) < 3 ? 1 : 0), yl, R, R); axisX(s, X, B, xt, xf || (t => t + 1), xl, T); return { s, X, Y, B, T, L, R, g: clip(s, L, T, R, B) }; }
  const span = (a, p) => { const v = a.filter(q => q != null), lo = Math.min(...v), hi = Math.max(...v), d = (hi - lo || 1) * (p || .07); return [lo - d, hi + d]; };
  const every = (n, k) => { const o = []; for (let i = 0; i < n; i += k) o.push(i); return o; };
  const set = (i, v) => { $('#' + i).value = v; }, scenes = {};

  /* ================= 1. компоненты ряда ================= */
  scenes.cp = (function () {
    const v = i => +$('#c-' + i).value, N = 40; let seed = 1;
    function calc() {
      const gen = $('#c-gen').value === 'm', md = $('#c-md').value === 'm', g = v('g'), a = v('a'), e = v('e'), z = normal(seeded(seed)), T = [], y = [];
      for (let i = 0; i < N; i++) { const t = 100 + g * i, u = z(); T.push(t); y.push(gen ? t * (1 + a / 100 * Q4[i % 4]) * (1 + e / 100 * u) : t + a * Q4[i % 4] + e * u); }
      const d = decomp(y, 4, md), er = y.map((q, i) => d.f[i] == null ? null : q - d.f[i]), ok = er.map((q, i) => q == null ? null : Math.abs(q) / y[i]).filter(q => q != null), rg = k => Math.max(...y.slice(4 * k, 4 * k + 4)) - Math.min(...y.slice(4 * k, 4 * k + 4));
      return { gen, md, g, a, e, T, y, d, er, mape: mean(ok), r1: rg(0), r9: rg(9) };
    }
    function init() {
      on(['c-g', 'c-a', 'c-e'], 'input', () => update()); on(['c-gen', 'c-md'], 'change', () => update()); $('#c-new').onclick = () => { seed++; update(); };
      $('#c-0').onclick = () => { seed = 1; set('c-gen', 'a'); set('c-md', 'a'); set('c-g', 5); set('c-a', 30); set('c-e', 0); update(); };
      quiz('c', [
        ['Размах продаж внутри года вырос со 100 до 300, а сам уровень тоже вырос втрое. Какая модель подходит?', ['Аддитивная', 'Мультипликативная', 'Любая, разницы нет'], 1, 'Колебания постоянны в процентах, а не в единицах. Это мультипликативная сезонность.'],
        ['Индекс сезонности IV квартала в мультипликативной модели равен 1,27. Как его прочитать?', ['Уровень в среднем на 27% выше тренда', 'Уровень вырос на 27% за квартал', 'IV квартал даёт 27% годовых продаж'], 0, 'Индекс сравнивает уровень с трендом того же квартала, а не с предыдущим кварталом.']
      ]);
      journal('c', ['Ряд создан', 'Модель', 'Прирост тренда', 'Сезонность', 'Шум', 'Размах, 1-й год', 'Размах, 10-й год', 'S по кварталам', 'MAPE'], () => { const r = calc(); return [r.gen ? 'умножением' : 'сложением', r.md ? 'мультипликативная' : 'аддитивная', fmt(r.g, 0), fmt(r.a, 0), fmt(r.e, 0), fmt(r.r1, 0), fmt(r.r9, 0), r.d.S.map(q => fmt(q, r.md ? 2 : 1)).join('; '), pct(r.mape)]; });
    }
    function update() {
      const r = calc(), un = r.gen ? '%' : ' ед.'; $('#c-g-o').textContent = fmt(r.g, 0) + ' ед.'; $('#c-a-o').textContent = fmt(r.a, 0) + un; $('#c-e-o').textContent = fmt(r.e, 0) + un;
      const [lo, hi] = span(r.y.concat(r.d.f, r.T)), f = frame($('#c-top'), 340, N, lo, hi, 'Продажи, ед.', 'Год', 'Ряд, тренд и модель', every(N, 4), t => t / 4 + 1);
      lineG(f.g, f.X, f.Y, r.T, C.violet, 2, '6 5'); lineG(f.g, f.X, f.Y, r.y, C.blue, 2.5); lineG(f.g, f.X, f.Y, r.d.f, C.teal, 2); r.y.forEach((q, i) => tipOn(dot(f.g, f.X(i), f.Y(q), 3.5, C.blue), () => `<b>Год ${(i >> 2) + 1}, квартал ${i % 4 + 1}</b><br>факт ${fmt(q, 1)}<br>модель ${r.d.f[i] == null ? '—' : fmt(r.d.f[i], 1)}`));
      const m = Math.max(5, ...r.er.map(q => Math.abs(q || 0))) * 1.1, b = frame($('#c-bot'), 210, N, -m, m, 'Остаток, ед.', 'Год', 'Остатки модели', every(N, 4), t => t / 4 + 1), w = (b.X(1) - b.X(0)) * .65; seg(b.s, b.L, b.Y(0), b.R, b.Y(0), C.axis, 1.5);
      r.er.forEach((q, i) => { if (q != null) E('rect', { x: b.X(i) - w / 2, y: Math.min(b.Y(0), b.Y(q)), width: w, height: Math.max(.5, Math.abs(b.Y(q) - b.Y(0))), fill: q < 0 ? C.pink : C.teal }, b.g); });
      $('#c-m').innerHTML = mt([['Размах, 1-й год', fmt(r.r1, 0) + ' ед.', 'наибольший минус наименьший квартал'], ['Размах, 10-й год', fmt(r.r9, 0) + ' ед.'], ['MAPE модели', pct(r.mape), 'чем меньше, тем лучше'], ...r.d.S.map((q, i) => ['S, ' + ['I', 'II', 'III', 'IV'][i] + ' квартал', fmt(q, r.md ? 3 : 1), r.md ? sg(q * 100 - 100, 1) + '% к тренду' : 'ед.'])]);
      const same = r.gen === r.md; let t = !r.a ? '<p>Сезонности нет: обе модели дают одно и то же.</p>' : !r.g ? '<p><b>Тренда нет, и модели почти не отличаются.</b> Уровень не меняется, поэтому «30 единиц» и «30 процентов» — это одно и то же.</p>' : same ? `<p><b class="g">Модель соответствует ряду.</b> ${r.e ? 'Остаток состоит в основном из шума, в нём нет сезонного рисунка.' : 'Шума нет, поэтому остаток близок к нулю.'}</p>` : `<p><b class="r">Модель не соответствует ряду.</b> В начале и в конце остатки повторяют сезонный рисунок, причём с противоположными знаками: модель ошибается не случайно.</p>`;
      t += r.gen ? '<p>Сезонность задана в процентах, поэтому при росте тренда размах увеличивается.</p>' : '<p>Сезонность задана в единицах: размах внутри года не зависит от уровня.</p>'; $('#c-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 2. сглаживание ================= */
  scenes.ma = (function () {
    const v = i => +$('#w-' + i).value, N = 96; let seed = 1; const per = () => +$('#w-p').value;
    function data() { const m = per(), e = v('e'), z = normal(seeded(100 + seed)), P = m === 4 ? Q4 : M12, T = [], y = []; for (let i = 0; i < N; i++) { const t = 100 + .4 * i + 14 * Math.sin(2 * Math.PI * i / 80); T.push(t); y.push(t + 20 * P[i % m] + e * z()); } return { m, e, P, T, y }; }
    const sm = (y, w) => $('#w-k').value === 'c' ? cma(y, w) : back(y, w), err = (T, c) => mean(T.map((t, i) => c[i] == null ? null : Math.abs(t - c[i])).filter(q => q != null));
    function rest(d, w) { const s = Array.from({ length: 6 * d.m + 40 }, (_, i) => 20 * d.P[i % d.m]), o = sm(s, w).filter(q => q != null).slice(0, d.m * 2); return Math.max(...o) - Math.min(...o); }
    function calc() { const d = data(), w = v('w'), c = sm(d.y, w); return Object.assign(d, { w, c, lost: c.filter(q => q == null).length, er: err(d.T, c), rs: rest(d, w), full: 20 * (Math.max(...d.P) - Math.min(...d.P)) }); }
    function init() {
      on(['w-w', 'w-e'], 'input', () => update()); on(['w-p', 'w-k'], 'change', () => update()); $('#w-new').onclick = () => { seed++; update(); }; $('#w-0').onclick = () => { seed = 1; set('w-p', 4); set('w-k', 'c'); set('w-w', 3); set('w-e', 5); update(); };
      quiz('w', [
        ['Данные месячные, сезонность годовая. Какое окно полностью уберёт сезонность?', ['6', '10', '12'], 2, 'В окно из 12 месяцев каждый месяц попадает ровно один раз. Подойдут и 24, 36, но потери по краям больше.'],
        ['Окно сделали очень длинным. Чем это плохо?', ['Сезонность вернётся', 'Сгладятся настоящие повороты тренда', 'Усилится шум'], 1, 'Среднее по многим периодам срезает вершины и впадины тренда, а по краям теряется больше уровней.']
      ]);
      journal('w', ['Период', 'Вид среднего', 'Окно', 'Шум', 'Осталось сезонности', 'Ошибка тренда', 'Потеряно уровней'], () => { const r = calc(); return [r.m, $('#w-k').selectedOptions[0].text, r.w, fmt(r.e, 0), fmt(r.rs, 1), fmt(r.er, 2), r.lost]; });
    }
    function update() {
      const r = calc(), ctr = $('#w-k').value === 'c'; $('#w-w-o').textContent = r.w; $('#w-e-o').textContent = fmt(r.e, 0); const [lo, hi] = span(r.y), f = frame($('#w-top'), 350, N, lo, hi, 'Уровень ряда', r.m === 4 ? 'Номер квартала' : 'Номер месяца', 'Ряд, истинный тренд и скользящая средняя', every(N, 12));
      lineG(f.g, f.X, f.Y, r.y, C.blue, 1.5); lineG(f.g, f.X, f.Y, r.T, Y3, 2, '7 4'); lineG(f.g, f.X, f.Y, r.c, C.teal, 3.5);
      const E_ = Array.from({ length: 24 }, (_, i) => err(r.T, sm(r.y, i + 1))), b = Math.max(...E_) * 1.08, h = frame($('#w-bot'), 220, 25, 0, b, 'Ошибка тренда', 'Длина окна', 'Ошибка при разной длине окна', [1, 4, 8, 12, 16, 20, 24], t => t), w = (h.X(1) - h.X(0)) * .6;
      E_.forEach((q, i) => { const R = E('rect', { x: h.X(i + 1) - w / 2, y: h.Y(q), width: w, height: h.B - h.Y(q), rx: 2, fill: i + 1 === r.w ? C.white : (i + 1) % r.m === 0 ? C.teal : C.blue, opacity: i + 1 === r.w ? 1 : .75 }, h.s); tipOn(R, () => `<b>Окно ${i + 1}</b><br>ошибка ${fmt(q, 2)}`); });
      const be = E_.indexOf(Math.min(...E_)) + 1;
      $('#w-m').innerHTML = mt([['Осталось сезонности', fmt(r.rs, 1), 'размах, было ' + fmt(r.full, 0)], ['Ошибка тренда', fmt(r.er, 2), 'среднее расстояние до истинного'], ['Потеряно уровней', r.lost, 'из ' + N], ['Лаг среднего', ctr ? '0' : fmt((r.w - 1) / 2, 1), ctr ? 'окно симметрично' : 'на столько периодов отстаёт']]);
      let t = r.w === 1 ? '<p>Окно из одного периода ничего не сглаживает.</p>' : r.rs < .05 ? `<p><b class="g">Сезонность убрана полностью:</b> окно ${r.w} кратно периоду ${r.m}.</p>` : `<p><b class="r">Сезонность осталась:</b> размах ${fmt(r.rs, 1)} из ${fmt(r.full, 0)}. Одни сезоны попадают в окно чаще других.</p>`;
      if (!ctr && r.w > 1) t += `<p>Среднее считается только по прошлым периодам и отстаёт от ряда примерно на ${fmt((r.w - 1) / 2, 1)} периода. Зато его можно посчитать для последнего уровня.</p>`; t += Math.abs(be - r.w) < 1 ? '<p>При этих настройках ошибка тренда самая маленькая.</p>' : `<p>Посмотрите на нижний график: где столбик самый низкий и почему?</p>`; $('#w-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 3. автокорреляция ================= */
  scenes.ac = (function () {
    const v = i => +$('#a-' + i).value, NS = [24, 48, 100, 200, 400], K = 12, n = () => NS[v('n')]; let seed = 1, runs = 0, h1 = 0, any = 0;
    function make(ty, n, z) { const y = []; let w = 0; for (let i = 0; i < n; i++) { const u = z(); w += u; y.push(ty === 'wn' ? u : ty === 'rw' ? w : ty === 'tr' ? .15 * i + u : ty === 'se' ? 2 * Q4[i % 4] + u : .15 * i + 2 * Q4[i % 4] + u); } return y; }
    const tf = y => { const k = $('#a-d').value; return k === '1' ? diff(y, 1) : k === '4' ? diff(y, 4) : y; };
    function calc() { const y = tf(make($('#a-t').value, n(), normal(seeded(200 + seed)))), r = Array.from({ length: K }, (_, i) => acf(y, i + 1)); return { y, r, b: 1.96 / Math.sqrt(y.length), k: v('k') }; }
    const clear = () => { runs = h1 = any = 0; };
    function init() {
      on(['a-n'], 'input', () => { clear(); update(); }); on(['a-k'], 'input', () => { clear(); update(); }); on(['a-t', 'a-d'], 'change', () => { clear(); update(); }); $('#a-new').onclick = () => { seed++; update(); };
      $('#a-1000').onclick = () => { times(1000, () => { const y = tf(make($('#a-t').value, n(), gauss)), b = 1.96 / Math.sqrt(y.length); let a = 0; for (let k = 1; k <= K; k++) if (Math.abs(acf(y, k)) > b) { a = 1; if (k === v('k')) h1++; } any += a; runs++; }); update(); };
      $('#a-0').onclick = () => { seed = 1; clear(); set('a-t', 'ts'); set('a-d', '0'); set('a-n', 2); set('a-k', 4); update(); };
      quiz('a', [
        ['Ряд — белый шум. Сколько из 12 столбцов в среднем выйдет за границы случайно?', ['Ни одного', 'Около 0,6', 'Около 6'], 1, 'За границы выходит примерно 5% столбцов: 12 · 0,05 = 0,6. Поэтому один выступающий столбец ещё ничего не доказывает.'],
        ['ACF уровней высокая и медленно убывает. После первых разностей все столбцы внутри границ. На что это похоже?', ['Случайное блуждание', 'Сезонность', 'Белый шум'], 0, 'Приросты случайного блуждания — белый шум. Прошлое не помогает угадать следующий шаг.']
      ]);
      journal('a', ['Ряд', 'Преобразование', 'n', 'r₁', 'r₄', 'r₈', 'Граница ±', 'Лаг k', 'Рядов', 'Лаг k за границей', 'Хотя бы один из 12'], () => { const r = calc(); return [$('#a-t').selectedOptions[0].text, $('#a-d').selectedOptions[0].text, r.y.length, fmt(r.r[0], 2), fmt(r.r[3], 2), fmt(r.r[7], 2), fmt(r.b, 2), r.k, runs || '—', runs ? pct(h1 / runs) : '—', runs ? pct(any / runs) : '—']; });
    }
    function update() {
      const r = calc(), y = r.y, m = y.length, ty = $('#a-t').value, dd = $('#a-d').value; $('#a-n-o').textContent = n(); $('#a-k-o').textContent = r.k;
      const [lo, hi] = span(y), f = frame($('#a-top'), 240, m, lo, hi, 'Значение', 'Номер периода', 'Временной ряд', every(m, m > 250 ? 50 : m > 120 ? 20 : m > 60 ? 10 : 4)); lineG(f.g, f.X, f.Y, y, C.blue, m > 150 ? 1.5 : 2.2);
      { const host = $('#a-mid'), W = width(host), H = 280, B = H - 44, T = 12, L = 52, R = W - 12, s = mkSvg(host, W, H, 'Коррелограмма'), X = lin(.4, K + .6, L, R), Y = lin(-.7, 1, B, T); axisY(s, Y, L, [-.5, 0, .5, 1], t => fmt(t, 1), 'Автокорреляция', R, R); axisX(s, X, B, Array.from({ length: K }, (_, i) => i + 1), t => t, 'Лаг', T); const w = (X(2) - X(1)) * .6;
        r.r.forEach((q, i) => { const e = E('rect', { x: X(i + 1) - w / 2, y: Math.min(Y(0), Y(q)), width: w, height: Math.max(1, Math.abs(Y(q) - Y(0))), rx: 2, fill: Math.abs(q) > r.b ? C.teal : C.mute, stroke: i + 1 === r.k ? '#fff' : 'none', 'stroke-width': 2, style: 'cursor:pointer' }, s); tipOn(e, () => `<b>Лаг ${i + 1}</b><br>r = ${fmt(q, 2)}`); e.addEventListener('click', () => { set('a-k', i + 1); clear(); update(); }); }); [r.b, -r.b].forEach(q => seg(s, L, Y(q), R, Y(q), Y3, 1.5, '6 4')); }
      { const host = $('#a-bot'); host.style.maxWidth = '480px'; const W = Math.min(480, width(host)), H = 300, B = H - 44, T = 12, L = 52, R = W - 12, s = mkSvg(host, W, H, 'Связь со своим прошлым'), X = lin(lo, hi, L, R), Y = lin(lo, hi, B, T), tk = niceTicks(lo, hi, 5), ff = t => fmt(t, hi - lo < 3 ? 1 : 0); axisY(s, Y, L, tk, ff, 'Сейчас', R, R); axisX(s, X, B, tk, ff, r.k + ' периодов назад (лаг ' + r.k + ')', T); for (let i = r.k; i < m; i++) dot(s, X(y[i - r.k]), Y(y[i]), m > 150 ? 2.5 : 3.5, C.teal, { opacity: .7 }); }
      const out = r.r.filter(q => Math.abs(q) > r.b).length, q = r.r[r.k - 1];
      $('#a-m').innerHTML = mt([['r на лаге ' + r.k, fmt(q, 2), Math.abs(q) > r.b ? 'за границей' : 'внутри границ'], ['Границы', '±' + fmt(r.b, 2), '1,96 / √' + m], ['Столбцов за границами', out + ' из ' + K], ['Пар на лаге ' + r.k, m - r.k], ['Лаг ' + r.k + ' за границей', runs ? pct(h1 / runs) : '—', runs ? 'из ' + fmt(runs, 0) + ' рядов' : 'нажмите «+1000 рядов»'], ['Хотя бы один из 12', runs ? pct(any / runs) : '—']]);
      let t = ty === 'wn' && dd === '0' ? `<p><b>Белый шум.</b> Связи с прошлым нет. ${out ? 'Но ' + (out === 1 ? 'один столбец вышел' : 'несколько столбцов вышли') + ' за границы случайно.' : 'Все столбцы внутри границ.'}</p>` : ty === 'rw' ? (dd === '0' ? '<p><b>Случайное блуждание.</b> Коррелограмма похожа на ряд с трендом: столбцы высокие и убывают медленно. Но никакого тренда здесь нет, только сумма случайных шагов.</p>' : dd === '1' ? '<p><b class="g">Первые разности — белый шум.</b> Так отличают случайное блуждание: приросты не связаны друг с другом.</p>' : '<p>Сезонная разность здесь лишняя: она складывает четыре соседних шага и сама создаёт автокорреляцию на лагах 1–3.</p>') : ty === 'tr' ? (dd === '0' ? '<p><b>Тренд.</b> Столбцы убывают медленно.</p>' : dd === '1' ? '<p><b>Тренд убран.</b> На лаге 1 появилась отрицательная связь: её создала сама разность, ведь соседние приросты содержат один и тот же шум с разными знаками.</p>' : '<p><b>Тренд убран.</b> Сезонности в ряду не было, и сезонная разность создала отрицательную связь на лаге 4.</p>') : ty === 'se' ? (dd === '4' ? '<p><b>Сезонность убрана.</b> Отрицательный столбец на лаге 4 создала сама разность.</p>' : '<p><b>Сезонность.</b> Пики на лагах 4, 8, 12: одинаковые кварталы похожи.</p>') : dd === '0' ? '<p><b>Тренд и сезонность вместе.</b> Тренд поднимает все столбцы, и пики на лагах 4, 8, 12 видны хуже. Чем длиннее ряд, тем сильнее тренд их закрывает.</p>' : dd === '1' ? '<p><b class="g">Тренд убран, сезонность стала видна:</b> пики на лагах 4, 8, 12.</p>' : '<p><b>Сезонная разность убрала и сезонность, и линейный тренд.</b> Остался отрицательный столбец на лаге 4.</p>'; $('#a-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 4. экспоненциальное сглаживание ================= */
  scenes.es = (function () {
    const v = i => +$('#e-' + i).value, N = 48, TR = 40, H = 8; let seed = 1; const M = () => +$('#e-k').value;
    function data() { const ty = $('#e-d').value, z = normal(seeded(300 + seed)), y = []; for (let i = 0; i < N; i++) { const u = z(); y.push(ty === 'n' ? 100 + 10 * u : ty === 's' ? 100 + (i >= 30 ? 40 : 0) + 4 * u : 100 + 2 * i + 20 * Q4[i % 4] + 4 * u); } return y; }
    const rm = (a, b) => Math.sqrt(mean(a.map((q, i) => sq(q - b[i]))));
    function calc() { const y = data(), tr = y.slice(0, TR), te = y.slice(TR), a = v('a'), b = v('b'), g = v('g'), k = M(), m = hw(tr, k, a, b, g), fc = m.fc(H), sn = Array.from({ length: H }, (_, i) => tr[TR - 4 + i % 4]); return { y, tr, te, a, b, g, k, m, fc, e1: rm(tr.slice(8), m.F.slice(8)), e2: rm(te, fc), e0: rm(te, sn) }; }
    function best() { const tr = data().slice(0, TR), k = M(); let B = [1e9]; for (let a = 1; a <= 20; a++) for (let b = 0; b <= (k > 1 ? 20 : 0); b++) for (let g = 0; g <= (k > 2 ? 20 : 0); g++) { const e = rm(tr.slice(8), hw(tr, k, a / 20, b / 20, g / 20).F.slice(8)); if (e < B[0] - 1e-9) B = [e, a / 20, b / 20, g / 20]; } return B; }
    function init() {
      on(['e-a', 'e-b', 'e-g'], 'input', () => update()); on(['e-d', 'e-k'], 'change', () => update()); $('#e-new').onclick = () => { seed++; update(); }; $('#e-best').onclick = () => { const b = best(); set('e-a', b[1]); if (M() > 1) set('e-b', b[2]); if (M() > 2) set('e-g', b[3]); update(); };
      $('#e-0').onclick = () => { seed = 1; set('e-d', 'n'); set('e-k', 1); set('e-a', .3); set('e-b', .1); set('e-g', .1); update(); };
      quiz('e', [
        ['α = 1 в простом сглаживании. Каким будет прогноз?', ['Среднее всех прошлых значений', 'Последнее значение ряда', 'Ноль'], 1, 'Уровень полностью заменяется новым наблюдением. Это наивный прогноз.'],
        ['Ряд колеблется вокруг постоянного уровня, шум большой. Какое α лучше?', ['Маленькое', 'Близкое к 1', 'Не важно'], 0, 'Маленькое α усредняет много наблюдений, и шум гасится. Большое α гонится за каждым случайным скачком.']
      ]);
      journal('e', ['Ряд', 'Метод', 'α', 'β', 'γ', 'RMSE, обучение', 'RMSE, тест', 'RMSE сезонного наивного'], () => { const r = calc(); return [$('#e-d').selectedOptions[0].text, $('#e-k').selectedOptions[0].text, fmt(r.a, 2), r.k > 1 ? fmt(r.b, 2) : '—', r.k > 2 ? fmt(r.g, 2) : '—', fmt(r.e1, 1), fmt(r.e2, 1), fmt(r.e0, 1)]; });
    }
    function update() {
      const r = calc(); $('#e-b').disabled = r.k < 2; $('#e-g').disabled = r.k < 3; $('#e-a-o').textContent = fmt(r.a, 2); $('#e-b-o').textContent = r.k > 1 ? fmt(r.b, 2) : '—'; $('#e-g-o').textContent = r.k > 2 ? fmt(r.g, 2) : '—';
      const [lo, hi] = span(r.y.concat(r.fc.map(q => Math.max(-50, Math.min(400, q))))), f = frame($('#e-top'), 350, N, lo, hi, 'Уровень ряда', 'Номер квартала', 'Ряд, сглаживание и прогноз', every(N, 4)); E('rect', { x: f.X(TR - .5), y: f.T, width: f.R - f.X(TR - .5), height: f.B - f.T, fill: C.mute, opacity: .1 }, f.s);
      lineG(f.g, f.X, f.Y, r.tr, C.blue, 2); lineG(f.g, f.X, f.Y, r.y.map((q, i) => i >= TR - 1 ? q : null), C.white, 2.5); lineG(f.g, f.X, f.Y, r.m.F, C.teal, 2, '5 3'); lineG(f.g, f.X, f.Y, r.fc, C.teal, 3.5, '', TR); r.fc.forEach((q, i) => tipOn(dot(f.g, f.X(TR + i), f.Y(q), 4, C.teal), () => `<b>Квартал ${TR + i + 1}</b><br>прогноз ${fmt(q, 1)}<br>факт ${fmt(r.te[i], 1)}`));
      { const host = $('#e-bot'), W = width(host), H_ = 200, B = 150, T = 14, L = 52, R = W - 12, s = mkSvg(host, W, H_, 'Веса прошлых значений'), Y = lin(0, 1, B, T), k = 13, w = (R - L) / k; axisY(s, Y, L, [0, .5, 1], t => fmt(t, 1), 'Вес', R, R); times(k, i => { const q = r.a * Math.pow(1 - r.a, i); E('rect', { x: L + i * w + w * .15, y: Y(q), width: w * .7, height: Math.max(.5, B - Y(q)), rx: 2, fill: C.violet }, s); if (q >= .005 && (w > 30 || i % 2 === 0)) text(s, L + (i + .5) * w, Y(q) - 4, fmt(q, 2), C.white, 'middle', 10); text(s, L + (i + .5) * w, B + 16, i); }); text(s, (L + R) / 2, B + 36, 'Сколько периодов назад'); }
      $('#e-m').innerHTML = mt([['RMSE, обучение', fmt(r.e1, 1), 'прогноз на 1 шаг'], ['RMSE, тест', fmt(r.e2, 1), 'прогноз на 8 шагов'], ['Сезонный наивный, тест', fmt(r.e0, 1), 'как год назад'], ['Последние 4 значения', pct(1 - Math.pow(1 - r.a, 4), 0), 'их общий вес в уровне']]);
      const d = $('#e-d').value; let t = d === 'n' ? (r.k === 1 ? `<p>Ряд колеблется вокруг постоянного уровня. ${r.a > .5 ? '<span class="r">Большое α гонится за шумом</span>: сглаженная линия скачет вслед за каждым значением.' : 'Небольшое α усредняет шум, линия спокойнее.'}</p>` : '<p><b>Лишние компоненты.</b> В этом ряду нет ни тренда, ни сезонности. Метод может принять случайные колебания за закономерность и перенести их в прогноз.</p>') : d === 's' ? `<p>В 31-м квартале уровень резко вырос. ${r.a < .25 ? '<span class="r">При малом α линия догоняет ряд медленно</span>: веса старых значений ещё велики.' : 'При таком α линия быстро переходит на новый уровень.'}</p>` : r.k === 1 ? '<p><b class="r">Простое сглаживание здесь не подходит:</b> прогноз горизонтальный, а ряд растёт и имеет сезонность.</p>' : r.k === 2 ? '<p><b class="r">Метод Хольта видит тренд, но не сезонность.</b> Сезонные подъёмы и спады он принимает за изменения уровня и тренда.</p>' : '<p><b class="g">Учтены уровень, тренд и сезонность.</b></p>';
      t += r.e2 < r.e0 ? `<p>На тесте метод точнее сезонного наивного прогноза: ${fmt(r.e2, 1)} против ${fmt(r.e0, 1)}.</p>` : `<p>На тесте метод <b>не лучше</b> сезонного наивного прогноза: ${fmt(r.e2, 1)} против ${fmt(r.e0, 1)}.</p>`; $('#e-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 5. горизонт, интервал, структурный сдвиг ================= */
  scenes.fh = (function () {
    const v = i => +$('#f-' + i).value, N = 40, HM = 12, D = 2, SB = 28, SF = 2; let last = null, runs = 0, cov, wid, ab; const ty = () => $('#f-t').value, al = () => 1 - (+$('#f-l').value) / 100, cache = {};
    const tc = df => { const k = al().toFixed(2) + '|' + df; return cache[k] || (cache[k] = Tcrit(al(), df)); };
    function sim(z) { const s = v('s'), J = v('j'), y = [200]; for (let i = 1; i < N + HM; i++) y.push(y[i - 1] + D + s * z() + (ty() === 'h' && i === SB || ty() === 'f' && i === N + SF ? -J : 0)); return y; }
    function fit(y) { const from = $('#f-u').value === 'p' ? SB : 0, h = y.slice(from, N), d = diff(h, 1), m = d.length, dr = mean(d), se = sd(d), t = tc(m - 1); return { from, m, dr, se, p: Array.from({ length: HM }, (_, i) => h[h.length - 1] + (i + 1) * dr), w: Array.from({ length: HM }, (_, i) => t * se * Math.sqrt((i + 1) * (1 + (i + 1) / m))) }; }
    function one(z) { const y = sim(z), f = fit(y); last = { y, f }; runs++; for (let i = 0; i < HM; i++) { const e = Math.abs(y[N + i] - f.p[i]); if (e <= f.w[i]) cov[i]++; wid[i] += 2 * f.w[i]; ab[i] += e; } }
    function redo() { runs = 0; cov = new Array(HM).fill(0); wid = cov.slice(); ab = cov.slice(); one(normal(seeded(7))); update(); }
    function init() {
      on(['f-s', 'f-j'], 'input', redo); on(['f-t', 'f-l', 'f-u'], 'change', redo); $('#f-h').addEventListener('input', () => update()); $('#f-1').onclick = () => { one(gauss); update(); }; $('#f-1000').onclick = () => { times(1000, () => one(gauss)); update(); };
      $('#f-0').onclick = () => { set('f-t', '0'); set('f-l', '95'); set('f-u', 'a'); set('f-s', 5); set('f-j', 60); set('f-h', 4); redo(); };
      quiz('f', [
        ['Горизонт увеличили с 1 до 4 кварталов. Во сколько примерно раз расширится интервал для такого ряда?', ['Не изменится', 'Примерно в 2 раза', 'Ровно в 4 раза'], 1, 'Дисперсия накопленных шагов растёт пропорционально горизонту, а ширина — как корень из него: √4 = 2. Ошибка в оценке тренда добавляет ещё немного.'],
        ['За два квартала до конца прогноза изменились правила учёта. Может ли интервал это предусмотреть?', ['Да, 95-процентный накроет', 'Нет, он построен по прошлому, где такого не было', 'Да, если взять 99%'], 1, 'Интервал описывает обычный разброс при неизменных условиях. Структурный сдвиг в него не заложен.']
      ]);
      journal('f', ['Сдвиг', 'Размер', 'Обучение', 'σ шага', 'Надёжность', 'Горизонт', 'Средняя ширина', 'Средняя ошибка', 'Рядов', 'Накрыли факт'], () => { const h = v('h') - 1; return [$('#f-t').selectedOptions[0].text, ty() === '0' ? '—' : v('j'), $('#f-u').selectedOptions[0].text, v('s'), $('#f-l').value + '%', h + 1, fmt(wid[h] / runs, 1), fmt(ab[h] / runs, 1), runs, runs > 1 ? pct(cov[h] / runs) : '—']; }); redo();
    }
    function update() {
      const h = v('h'), { y, f } = last, T_ = ty(); $('#f-s-o').textContent = v('s'); $('#f-j-o').textContent = v('j'); $('#f-h-o').textContent = h; $('#f-j').disabled = T_ === '0';
      const [lo, hi] = span(y.concat(f.p.map((q, i) => q + f.w[i]), f.p.map((q, i) => q - f.w[i])), .04), g = frame($('#f-top'), 350, N + HM, lo, hi, 'Уровень ряда', 'Номер квартала', 'Прогноз с интервалом', every(N + HM, 4)), X = g.X, Y = g.Y; let a = `M${X(N - 1)} ${Y(y[N - 1])}`; for (let i = 0; i < HM; i++) a += `L${X(N + i)} ${Y(f.p[i] + f.w[i])}`; for (let i = HM - 1; i >= 0; i--) a += `L${X(N + i)} ${Y(f.p[i] - f.w[i])}`;
      E('path', { d: a + 'Z', fill: C.teal, opacity: .2 }, g.g); if (f.from) E('rect', { x: X(0), y: g.T, width: X(f.from - .5) - X(0), height: g.B - g.T, fill: '#031024', opacity: .55 }, g.g); lineG(g.g, X, Y, y.slice(0, N), C.blue, 2.5); lineG(g.g, X, Y, y.map((q, i) => i >= N - 1 ? q : null), C.white, 2); lineG(g.g, X, Y, [y[N - 1]].concat(f.p), C.teal, 3, '', N - 1); seg(g.s, X(N + h - 1), g.T, X(N + h - 1), g.B, Y3, 1.5, '5 4');
      f.p.forEach((q, i) => { const ok = Math.abs(y[N + i] - q) <= f.w[i]; tipOn(dot(g.g, X(N + i), Y(y[N + i]), 4.5, ok ? C.white : C.pink), () => `<b>Горизонт ${i + 1}</b><br>факт ${fmt(y[N + i], 0)}<br>прогноз ${fmt(q, 0)} ± ${fmt(f.w[i], 0)}`); });
      { const s = $('#f-bot'), b = frame(s, 230, HM + 2, 0, 1.05, 'Доля', 'Горизонт, кварталов', 'Доля интервалов, накрывших факт', Array.from({ length: HM }, (_, i) => i + 1), t => t), w = (b.X(1) - b.X(0)) * .6; if (runs > 1) for (let i = 0; i < HM; i++) { const q = cov[i] / runs; tipOn(E('rect', { x: b.X(i + 1) - w / 2, y: b.Y(q), width: w, height: Math.max(0, b.B - b.Y(q)), rx: 2, fill: i + 1 === h ? C.white : q < 1 - al() - .03 ? C.pink : C.teal, opacity: .85 }, b.s), () => `<b>Горизонт ${i + 1}</b><br>накрыли ${pct(q)}`); } else text(b.s, (b.L + b.R) / 2, 90, 'Нажмите «+1000 рядов»', C.mute, 'middle', 14); seg(b.s, b.L, b.Y(1 - al()), b.R, b.Y(1 - al()), Y3, 2, '6 4'); }
      const c = cov[h - 1] / runs, L = $('#f-l').value + '%', inn = Math.abs(y[N + h - 1] - f.p[h - 1]) <= f.w[h - 1];
      $('#f-m').innerHTML = mt([['Прогноз на горизонт ' + h, fmt(f.p[h - 1], 0), `от ${fmt(f.p[h - 1] - f.w[h - 1], 0)} до ${fmt(f.p[h - 1] + f.w[h - 1], 0)}`], ['Факт', fmt(y[N + h - 1], 0), inn ? 'внутри интервала' : 'вне интервала'], ['Оценка роста за квартал', fmt(f.dr, 1), 'истинный рост ' + D], ['Оценка разброса шага', fmt(f.se, 1), 'истинный ' + v('s')], ['Средняя ширина', fmt(wid[h - 1] / runs, 0), 'из ' + fmt(runs, 0)], ['Накрыли факт', runs > 1 ? pct(c) : '—', 'обещано ' + L]]);
      let t = T_ === '0' ? `<p><b>Условия не меняются.</b> ${runs > 1 ? `Интервал накрыл факт в ${pct(c)} рядов: это близко к обещанным ${L}.` : 'Проведите 1000 рядов и сравните долю накрытых с обещанной.'}</p>` : T_ === 'f' ? `<p><b class="r">Сдвиг в 3-м квартале прогноза.</b> ${h <= SF ? 'До сдвига интервал работает как обычно.' : runs > 1 ? `Обещано ${L}, а накрыто ${pct(c)}. Прошлое о сдвиге ничего не знало.` : 'Модель о нём не знает: проведите 1000 рядов.'}</p>` : f.from ? `<p><b class="g">Модель учится только на данных после сдвига.</b> Наблюдений мало, ${f.m + 1}, но они однородны: сдвиг больше не искажает оценки роста и разброса.</p>` : `<p><b class="r">Сдвиг в истории, а обучение на всех данных.</b> Один обвал модель приняла за обычный разброс: он оценён в ${fmt(f.se, 1)} вместо ${v('s')}, а рост занижен. Интервал стал слишком широким и почти бесполезным.</p>`;
      t += '<p>Чем дальше горизонт, тем шире интервал: случайные шаги накапливаются.</p>'; $('#f-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ---------- запуск ---------- */
  const ORDER = ['cp', 'ma', 'ac', 'es', 'fh'];
  let cur = 'cp';
  function go(k) { cur = k; try { history.replaceState(null, '', '#scene=' + k); } catch (e) { } $$('.stab').forEach(b => { const o = b.dataset.sc === k; b.classList.toggle('on', o); b.setAttribute('aria-selected', o); }); $$('.scene').forEach(s => s.classList.toggle('on', s.id === 'sc-' + k)); scenes[k].update(); }
  document.addEventListener('DOMContentLoaded', () => {
    tipInit(); ORDER.forEach(k => scenes[k].init()); $$('.stab').forEach(b => { b.onclick = () => go(b.dataset.sc); });
    const h = new URLSearchParams(location.hash.slice(1)).get('scene'); go(ORDER.includes(h) ? h : 'cp');
    let rt, w0 = innerWidth; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== w0) { w0 = innerWidth; scenes[cur].update(); } }, 150); });
  });
})();
