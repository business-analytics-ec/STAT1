/* Симулятор M3: наименьшие квадраты, интервалы, остатки, мультиколлинеарность, ANCOVA. Без ключей и персональных данных. */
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

  /* ---------- регрессия ---------- */
  /* X — массив столбцов факторов без константы. Возвращает b[0] = константа, дальше наклоны */
  function reg(X, y) {
    const n = y.length, k = X.length, my = mean(y), mx = X.map(mean), Z = X.map((c, j) => c.map(v => v - mx[j])), A = [];
    for (let i = 0; i < k; i++) { A.push([]); for (let j = 0; j < 2 * k; j++) { let s = j === k + i ? 1 : 0; if (j < k) { s = 0; for (let t = 0; t < n; t++) s += Z[i][t] * Z[j][t]; } A[i].push(s); } }
    for (let i = 0; i < k; i++) { let p = i; for (let r = i + 1; r < k; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; const d = A[i][i]; for (let j = 0; j < 2 * k; j++) A[i][j] /= d; for (let r = 0; r < k; r++) if (r !== i) { const f = A[r][i]; if (f) for (let j = 0; j < 2 * k; j++) A[r][j] -= f * A[i][j]; } }
    const V = A.map(r => r.slice(k)), g = Z.map(c => { let s = 0; for (let t = 0; t < n; t++) s += c[t] * (y[t] - my); return s; }), b = V.map(r => sum(r.map((v, j) => v * g[j])));
    let sse = 0, sst = 0; const fit = y.map((v, t) => { let f = my; for (let j = 0; j < k; j++) f += b[j] * Z[j][t]; sse += (v - f) ** 2; sst += (v - my) ** 2; return f; });
    const df = n - k - 1, s2 = sse / df, se = V.map((r, j) => Math.sqrt(s2 * r[j]));
    const q = x => { const d = x.map((v, j) => v - mx[j]); return 1 / n + sum(V.map((r, i) => d[i] * sum(r.map((v, j) => v * d[j])))); };
    const t = b.map((v, j) => v / se[j]), F = ((sst - sse) / k) / s2;
    return { n, k, df, my, mx, b: [my - sum(b.map((v, j) => v * mx[j])), ...b], se: [Math.sqrt(s2 * q(mx.map(() => 0))), ...se], t: [NaN, ...t], p: [NaN, ...t.map(v => Fsf(v * v, 1, df))], fit, sse, sst, s: Math.sqrt(s2), r2: 1 - sse / sst, F, pF: Fsf(F, k, df), q, at: x => my + sum(b.map((v, j) => v * (x[j] - mx[j]))) };
  }
  SIM.m3 = { reg, Fsf, Fcrit, Tcrit };
  const Y3 = '#FFD166';
  const seeded = s => { const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; return () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r()); };
  let cid = 0;
  const clip = (s, L, T, R, B) => { const id = 'cp' + (++cid), c = E('clipPath', { id }, s); E('rect', { x: L, y: T, width: R - L, height: B - T }, c); return E('g', { 'clip-path': `url(#${id})` }, s); };
  const seg = (g, x1, y1, x2, y2, c, w, dash, o) => E('line', { x1, y1, x2, y2, stroke: c, 'stroke-width': w || 2, 'stroke-dasharray': dash || 'none', opacity: o == null ? 1 : o }, g);
  const dot = (g, x, y, r, c, a) => E('circle', Object.assign({ cx: x, cy: y, r, fill: c }, a || {}), g);
  const sg = (v, d) => (v > 0 ? '+' : '') + fmt(v, d);
  const eq = (b0, b1, d0, d1) => `ŷ = ${fmt(b0, d0)} ${b1 < 0 ? '−' : '+'} ${fmt(Math.abs(b1), d1)}x`;
  /* перетаскивание: hit(цель) → индекс, move(индекс, x, y в единицах svg) */
  function dragger(s, host, hit, move, end) {
    s.style.touchAction = 'pan-y';
    s.addEventListener('pointerdown', e => {
      const i = hit(e.target); if (i == null) return; e.preventDefault();
      const mv = ev => { const b = $('svg', host).getBoundingClientRect(); move(i, (ev.clientX - b.left) / b.width * s._W, (ev.clientY - b.top) / b.height * s._H); };
      const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (end) end(); };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }
  /* горизонтальные столбики долей */
  function shares(host, rows, cnt, al, lab) {
    const W = width(host), L = Math.min(210, W * .42), H = rows.length * 35 + 52, B = H - 40, s = mkSvg(host, W, H, lab), X = lin(0, 1, L, W - 52);
    axisX(s, X, B, W < 500 ? [0, .5, 1] : [0, .2, .4, .6, .8, 1], x => fmt(x * 100, 0) + '%', '', 8, true);
    rows.forEach((e, i) => { const y = 12 + i * 35; text(s, L - 8, y + 16, e[0], C.white, 'end'); if (cnt) { E('rect', { x: L, y, width: Math.max(1, X(e[2] / cnt) - L), height: 24, rx: 4, fill: e[1] }, s); text(s, X(e[2] / cnt) + 6, y + 16, pct(e[2] / cnt), C.white, 'start'); } });
    if (al) { vline(s, X(al), 6, B, C.white, '4 4', 1.5); text(s, X(al), B + 34, 'α', C.white); }
    if (!cnt) text(s, (L + W - 52) / 2, B / 2 + 6, 'Проведите повторения', C.white, 'middle', 14);
  }

  const REG = [['Абай', 5.3678, 247.355], ['Акмолинская', 5.3327, 259.43], ['Актюбинская', 5.2517, 284.898], ['Алматинская', 3.9081, 270.266], ['Атырауская', 21.1776, 338.89], ['Западно-Казахстанская', 6.7985, 252.861], ['Жамбылская', 2.577, 242.728], ['Жетісу', 3.2004, 233.593], ['Карагандинская', 7.9844, 306.004], ['Костанайская', 6.0035, 260.936], ['Кызылординская', 3.6419, 259.472], ['Мангистауская', 6.2879, 350.314], ['Павлодарская', 6.8452, 306.438], ['Северо-Казахстанская', 4.9821, 231.234], ['Туркестанская', 2.1756, 242.328], ['Ұлытау', 11.2339, 404.105], ['Восточно-Казахстанская', 6.9401, 292.448], ['г. Астана', 10.1743, 327.598], ['г. Алматы', 13.8449, 325.649], ['г. Шымкент', 3.8244, 248.579]];
  const scenes = {};

  /* ================= 1. МНК ================= */
  scenes.ls = (function () {
    const DS = {
      flat: { P: [[36, 17.5], [42, 23], [45, 20.5], [52, 27.5], [58, 26], [61, 32], [67, 31.5], [74, 38], [80, 36.5], [88, 43]].map(p => ['Квартира ' + p[0] + ' м²', ...p]), xr: [30, 95], yr: [0, 60], xl: 'Площадь, м²', yl: 'Цена, млн тг', st: .5, d0: 2, d1: 3, ds: 1, u: 'Каждый дополнительный 1 м² связан с ростом цены в среднем на {b} млн тг' },
      reg: { P: REG, xr: [0, 24], yr: [150, 500], xl: 'ВРП на душу, млн тг', yl: 'Зарплата, тыс. тг', st: 1, d0: 1, d1: 2, ds: 0, u: 'Каждый дополнительный 1 млн тг ВРП на душу связан с ростом медианной зарплаты в среднем на {b} тыс. тг' }
    };
    let a = 0, z = 0, open = false;
    const D = () => DS[$('#l-ds').value];
    const line = () => { const d = D(), b1 = (z - a) / (d.xr[1] - d.xr[0]); return { b1, b0: a - b1 * d.xr[0] }; };
    function stat() { const d = D(), x = d.P.map(p => p[1]), y = d.P.map(p => p[2]), M = reg([x], y), l = line(), e = d.P.map(p => p[2] - l.b0 - l.b1 * p[1]), sse = sum(e.map(v => v * v)); return { d, x, y, M, l, e, sse, over: (sse / M.sse - 1) * 100, sxx: (M.sst - M.sse) / M.b[1] ** 2 }; }
    function flat() { const d = D(), m = mean(d.P.map(p => p[2])); a = z = m; }
    function reset() { const d = D(); open = false; a = z = d.yr[0] + (d.yr[1] - d.yr[0]) * .62; ['#l-a', '#l-z'].forEach(i => { const e = $(i); e.min = d.yr[0]; e.max = d.yr[1]; e.step = d.st; }); update(); }
    function init() {
      on(['l-ds'], 'change', reset); on(['l-a'], 'input', () => { a = +$('#l-a').value; update(); }); on(['l-z'], 'input', () => { z = +$('#l-z').value; update(); }); on(['l-sq'], 'change', () => update());
      $('#l-mean').onclick = () => { flat(); update(); }; $('#l-best').onclick = () => { open = !open; update(); }; $('#l-0').onclick = reset;
      quiz('l', [
        ['Почему отклонения точек от линии возводят в квадрат, а не просто складывают?', ['Чтобы числа стали крупнее', 'Положительные и отрицательные отклонения взаимно уничтожаются', 'Так требует Excel'], 1, 'У любой линии, проходящей через точку средних (x̄; ȳ), сумма отклонений равна нулю, даже если линия явно плохая. Квадраты не уничтожаются и сильнее наказывают за большие промахи.'],
        ['Через какую точку линия наименьших квадратов проходит всегда?', ['Через точку средних (x̄; ȳ)', 'Через начало координат', 'Через самую близкую к ней точку данных'], 0, 'При константе в уравнении линия МНК обязательно проходит через (x̄; ȳ). На графике эта точка отмечена жёлтым.']
      ]);
      journal('l', ['Данные', 'Уравнение', 'SSE', 'Больше минимума', 'Сумма остатков', 'R²'], () => { const r = stat(); return [$('#l-ds').selectedOptions[0].text, eq(r.l.b0, r.l.b1, r.d.d0, r.d.d1), fmt(r.sse, r.d.ds), 'на ' + fmt(Math.max(0, r.over), 0) + '%', fmt(sum(r.e), 1), fmt(1 - r.sse / r.M.sst, 3)]; });
      reset();
    }
    function update() {
      const r = stat(), d = r.d, l = r.l, M = r.M; $('#l-a').value = a; $('#l-z').value = z; $('#l-a-o').textContent = fmt(a, d.st < 1 ? 1 : 0); $('#l-z-o').textContent = fmt(z, d.st < 1 ? 1 : 0); $('#l-best').textContent = open ? 'Скрыть линию МНК' : 'Показать линию МНК';
      {
        const host = $('#l-top'), W = width(host), H = Math.round(Math.min(430, W * .62 + 60)), B = H - 46, T = 12, L = 50, R = W - 16, s = mkSvg(host, W, H, 'Точки, ваша линия и квадраты остатков'), X = lin(d.xr[0], d.xr[1], L, R), Y = lin(d.yr[0], d.yr[1], B, T);
        axisY(s, Y, L, niceTicks(d.yr[0], d.yr[1], 6), t => t, d.yl, R, R); axisX(s, X, B, niceTicks(d.xr[0], d.xr[1], 7), t => t, d.xl, T);
        const g = clip(s, L, T, R, B);
        d.P.forEach((p, i) => { const f = l.b0 + l.b1 * p[1], x = X(p[1]), h = Math.abs(Y(p[2]) - Y(f)), c = r.e[i] > 0 ? C.blue : C.pink; if ($('#l-sq').checked && h > .5) E('rect', { x: l.b1 > 0 === r.e[i] > 0 ? x - h : x, y: Math.min(Y(p[2]), Y(f)), width: h, height: h, fill: c, opacity: .17, stroke: c, 'stroke-opacity': .7 }, g); seg(g, x, Y(p[2]), x, Y(f), c, 2); });
        if (open) seg(g, L, Y(M.b[0] + M.b[1] * d.xr[0]), R, Y(M.b[0] + M.b[1] * d.xr[1]), C.teal, 3, '8 5');
        seg(g, L, Y(a), R, Y(z), '#fff', 3);
        d.P.forEach((p, i) => tipOn(dot(g, X(p[1]), Y(p[2]), 5.5, C.blue, { stroke: '#031024' }), () => `<b>${p[0]}</b><br>y = ${fmt(p[2], 1)}; на линии ${fmt(p[2] - r.e[i], 1)}<br>остаток ${sg(r.e[i], 1)}`));
        E('path', { d: `M${X(M.mx[0]) - 7} ${Y(M.my)}h14M${X(M.mx[0])} ${Y(M.my) - 7}v14`, stroke: Y3, 'stroke-width': 3 }, g);
        [[L, a, 0], [R, z, 1]].forEach(q => { const h = dot(s, q[0], Y(q[1]), 11, C.violet, { stroke: '#fff', 'stroke-width': 2, class: 'drag', 'data-i': q[2] }); E('title', {}, h, 'Потяните вверх или вниз'); });
        dragger(s, host, t => t.getAttribute('data-i'), (i, x, y) => { const v = Math.round(Math.max(d.yr[0], Math.min(d.yr[1], d.yr[0] + (B - y) / (B - T) * (d.yr[1] - d.yr[0]))) / d.st) * d.st; if (+i) z = v; else a = v; update(); });
      }
      {
        const host = $('#l-bot'), W = width(host), H = 230, B = 180, T = 14, L = 66, R = W - 16, bs = M.b[1], sp = Math.max(1.35 * Math.abs(bs), 1.15 * Math.abs(l.b1 - bs)), s = mkSvg(host, W, H, 'Сумма квадратов остатков в зависимости от наклона'), top = Math.max(M.sse + r.sxx * sp ** 2, r.sse) * 1.04, X = lin(bs - sp, bs + sp, L, R), Y = lin(0, top, B, T);
        axisY(s, Y, L, niceTicks(0, top, 4), t => fmt(t, 0), '', R, R); axisX(s, X, B, niceTicks(bs - sp, bs + sp, 7), t => fmt(t, d.d1 > 2 ? 1 : 0), 'Наклон линии b₁', T);
        E('path', { d: path(b => M.sse + r.sxx * (b - bs) ** 2, bs - sp, bs + sp, X, Y), fill: 'none', stroke: C.teal, 'stroke-width': 2.5 }, s);
        const lo = M.sse + r.sxx * (l.b1 - bs) ** 2; if (r.sse > lo * 1.002) { seg(s, X(l.b1), Y(r.sse), X(l.b1), Y(lo), '#fff', 1.5, '4 4'); }
        dot(s, X(l.b1), Y(r.sse), 7, '#fff', { stroke: C.violet, 'stroke-width': 3 });
        if (open) { vline(s, X(bs), T, B, C.teal, '5 4', 1.5); }
      }
      const r2 = 1 - r.sse / M.sst, o = Math.max(0, r.over);
      $('#l-m').innerHTML = mt([['Ваша линия', eq(l.b0, l.b1, d.d0, d.d1)], ['SSE вашей линии', fmt(r.sse, d.ds), 'сумма квадратов остатков'], ['Больше минимума', o < .5 ? 'меньше чем на 1%' : 'на ' + fmt(o, 0) + '%', open ? 'минимум ' + fmt(M.sse, d.ds) : 'минимум скрыт'], ['Сумма остатков', fmt(sum(r.e), 1), 'без квадратов'], ['R² = 1 − SSE / SST', fmt(r2, 3), 'SST = ' + fmt(M.sst, d.ds)]]);
      let t = '';
      if (r2 < -.001) t = '<p><b>Линия хуже простой средней:</b> R² отрицательный, то есть горизонталь на уровне ȳ ошибается меньше.</p>';
      else if (Math.abs(l.b1) < 1e-9 && r2 < .001) t = '<p><b>Это линия «все одинаковы»:</b> для любого x прогноз равен ȳ. Её сумма квадратов — SST, точка отсчёта для R².</p>';
      else if (o < 1) t = '<p><b class="g">Это почти линия МНК.</b> Улучшить её больше чем на 1% нельзя.</p>';
      else if (Math.abs(sum(r.e)) < .02 * sum(r.e.map(Math.abs))) t = `<p><b>Сумма остатков почти ноль, но линия не лучшая:</b> её SSE больше минимума на ${fmt(o, 0)}%. Поэтому обычная сумма отклонений не годится для выбора линии.</p>`;
      else t = `<p>Линия в сумме ${sum(r.e) > 0 ? 'занижает' : 'завышает'} значения y. Потяните концы так, чтобы SSE уменьшалась. На нижнем графике белая точка должна опуститься к вершине кривой.</p>`;
      if (open) t += `<p><b>Линия МНК:</b> ${eq(M.b[0], M.b[1], d.d0, d.d1)}, SSE = ${fmt(M.sse, d.ds)}, R² = ${fmt(M.r2, 3)}. ${d.u.replace('{b}', fmt(M.b[1], d.d1))}.</p>`;
      $('#l-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 2. интервалы ================= */
  scenes.inf = (function () {
    const B0 = 20, XM = 15; let Z = [], ze = 0, hist = [], bs = [], c = { b: 0, m: 0, p: 0, r: 0 };
    const v = id => +$('#f-' + id).value, NS = [4, 5, 6, 8, 10, 15, 20, 30, 50, 100, 200], N = () => NS[v('n')];
    const xs = n => Array.from({ length: n }, (_, i) => 10 * i / (n - 1));
    const clear = () => { hist = []; bs = []; c = { b: 0, m: 0, p: 0, r: 0 }; };
    const fresh = () => { Z = Array.from({ length: 200 }, gauss); ze = gauss(); };
    function calc() { const n = N(), x = xs(n), y = x.map((q, i) => B0 + v('b') * q + v('s') * Z[i]), M = reg([x], y), al = 1 - v('c'), t = Tcrit(al, M.df), x0 = v('x'), q = M.q([x0]), f = M.at([x0]); return { n, x, y, M, al, t, x0, f, hb: t * M.se[1], hm: t * M.s * Math.sqrt(q), hp: t * M.s * Math.sqrt(1 + q), yn: B0 + v('b') * x0 + v('s') * ze }; }
    function tally(r) { bs.push(r.M.b[1]); if (Math.abs(r.M.b[1] - v('b')) <= r.hb) c.b++; if (Math.abs(r.f - B0 - v('b') * r.x0) <= r.hm) c.m++; if (Math.abs(r.f - r.yn) <= r.hp) c.p++; if (r.M.p[1] < r.al) c.r++; hist.push([r.M.b[0], r.M.b[1]]); if (hist.length > 60) hist.shift(); }
    const add = k => { times(k, () => { fresh(); tally(calc()); }); update(); };
    function init() {
      fresh(); on(['f-b', 'f-s', 'f-n', 'f-x'], 'input', () => { clear(); update(); }); on(['f-c'], 'change', () => { clear(); update(); });
      $('#f-1').onclick = () => add(1); $('#f-1000').onclick = () => add(1000); $('#f-null').onclick = () => { $('#f-b').value = 0; clear(); update(); };
      $('#f-0').onclick = () => { $('#f-b').value = 2; $('#f-s').value = 8; $('#f-n').value = 5; $('#f-x').value = 5; $('#f-c').value = '0.95'; clear(); fresh(); update(); };
      quiz('f', [
        ['Наблюдений стало 200 вместо 15. Что произойдёт с интервалом прогноза для одного нового месяца?', ['Сожмётся почти до нуля', 'Немного сузится, но останется широким', 'Станет шире'], 1, 'Большая выборка точно оценивает линию, но отдельный месяц всё равно отклоняется от неё со стандартным отклонением σ. Эту часть неопределённости выборка не убирает.'],
        ['Где доверительный интервал линии самый узкий?', ['В центре данных, при x = x̄', 'При x = 0', 'Одинаков везде'], 0, 'Линия всегда проходит через (x̄; ȳ), а ошибка наклона «раскачивает» её концы. Чем дальше x₀ от x̄, тем шире оба интервала.']
      ]);
      journal('f', ['β₁', 'σ', 'n', 'Уровень', 'x₀', 'b₁ и интервал', 'ДИ линии, ±', 'Прогноз, ±', 'Повторений', 'Накрыли β₁', 'Накрыли линию', 'Накрыли новый месяц', 'Отклонили H₀'], () => { const r = calc(), k = bs.length, s = q => k ? pct(q / k) : '—'; return [fmt(v('b'), 2), v('s'), r.n, pct(v('c'), 0), fmt(r.x0, 1), `${fmt(r.M.b[1], 2)} (${fmt(r.M.b[1] - r.hb, 2)}; ${fmt(r.M.b[1] + r.hb, 2)})`, fmt(r.hm, 1), fmt(r.hp, 1), k, s(c.b), s(c.m), s(c.p), s(c.r)]; });
    }
    function update() {
      const r = calc(), M = r.M, b = v('b'), sig = v('s'), k = bs.length;
      $('#f-b-o').textContent = fmt(b, 2); $('#f-s-o').textContent = sig; $('#f-n-o').textContent = r.n; $('#f-x-o').textContent = fmt(r.x0, 1);
      {
        const host = $('#f-top'), W = width(host), H = Math.round(Math.min(400, W * .6 + 60)), Bt = H - 46, T = 12, L = 50, R = W - 14, s = mkSvg(host, W, H, 'Выборка, линия регрессии, доверительный интервал и интервал прогноза'), lo = B0 - 3 * sig - 4, hi = B0 + b * XM + 3 * sig + 4, X = lin(0, XM, L, R), Y = lin(lo, hi, Bt, T);
        E('rect', { x: X(10), y: T, width: R - X(10), height: Bt - T, fill: C.mute, opacity: .08 }, s); text(s, (X(10) + R) / 2, T + 16, 'нет данных', C.mute);
        axisY(s, Y, L, niceTicks(lo, hi, 6), t => fmt(t, 0), 'Продажи, млн тг', R, R); axisX(s, X, Bt, [0, 2.5, 5, 7.5, 10, 12.5, 15], t => fmt(t, t % 1 ? 1 : 0), 'Расходы на рекламу x, млн тг', T);
        const g = clip(s, L, T, R, Bt), band = f => { let p = ''; for (let i = 0; i <= 60; i++) { const x = XM * i / 60; p += (i ? 'L' : 'M') + X(x) + ' ' + Y(M.at([x]) + f(M.q([x]))); } for (let i = 60; i >= 0; i--) { const x = XM * i / 60; p += 'L' + X(x) + ' ' + Y(M.at([x]) - f(M.q([x]))); } return p + 'Z'; };
        E('path', { d: band(q => r.t * M.s * Math.sqrt(1 + q)), fill: C.violet, opacity: .2 }, g); E('path', { d: band(q => r.t * M.s * Math.sqrt(q)), fill: C.teal, opacity: .3 }, g);
        hist.slice(0, -1).forEach(h => seg(g, X(0), Y(h[0]), X(XM), Y(h[0] + h[1] * XM), C.blue, 1, '', .22));
        seg(g, X(0), Y(B0), X(XM), Y(B0 + b * XM), Y3, 2.5, '7 5'); seg(g, X(0), Y(M.b[0]), X(XM), Y(M.at([XM])), C.teal, 3);
        r.x.forEach((q, i) => dot(g, X(q), Y(r.y[i]), r.n > 60 ? 3 : 5, C.blue, { stroke: '#031024' }));
        seg(g, X(r.x0), Y(r.f - r.hp), X(r.x0), Y(r.f + r.hp), C.violet, 3); seg(g, X(r.x0), Y(r.f - r.hm), X(r.x0), Y(r.f + r.hm), C.teal, 7);
        const ok = Math.abs(r.f - r.yn) <= r.hp; E('path', { d: `M${X(r.x0)} ${Y(r.yn) - 9}l9 9l-9 9l-9 -9z`, fill: ok ? '#fff' : C.pink, stroke: '#031024' }, g);
      }
      {
        const host = $('#f-bot'), W = width(host), H = 200, Bt = 150, T = 14, s = mkSvg(host, W, H, 'Распределение оценок наклона b1'), n = r.n, sx = Math.sqrt(sum(r.x.map(q => (q - 5) ** 2))), se = sig / sx, lo = Math.min(-.3 * se, b - 4 * se), hi = b + 4 * se, X = lin(lo, hi, 16, W - 16), h = bins(bs, lo, hi, 41), pk = .4 / se * 1.12, Y = y => Bt - Math.min(1.15, y / pk) * (Bt - T) / 1.15;
        h.dens.forEach((d, i) => { if (d) E('rect', { x: X(lo + i * h.w) + .5, y: Y(d), width: Math.max(1, X(lo + h.w) - X(lo) - 1), height: Bt - Y(d), fill: C.blue, opacity: .6 }, s); });
        E('path', { d: path(q => phi((q - b) / se) / se, lo, hi, X, Y), fill: 'none', stroke: C.teal, 'stroke-width': 2 }, s);
        vline(s, X(b), T, Bt, Y3, '6 4', 2); if (b) vline(s, X(0), T + 30, Bt, C.mute, '3 3', 1.5);
        axisX(s, X, Bt, niceTicks(lo, hi, 6), t => fmt(t, hi - lo < 1.5 ? 2 : hi - lo < 7 ? 1 : 0), k ? 'b₁ в ' + fmt(k, 0) + ' выборках' : 'b₁: ожидаемое распределение', T);
      }
      const S = q => k ? pct(q / k) : '—';
      $('#f-m').innerHTML = mt([['Уравнение по выборке', eq(M.b[0], M.b[1], 1, 2)], ['Интервал для β₁', `${fmt(M.b[1] - r.hb, 2)}…${fmt(M.b[1] + r.hb, 2)}`, 't = ' + fmt(M.t[1], 2) + ', p ' + pe(M.p[1])], ['Средние продажи при x₀', `${fmt(r.f, 1)} ± ${fmt(r.hm, 1)}`, 'доверительный интервал'], ['Продажи одного месяца', `${fmt(r.f, 1)} ± ${fmt(r.hp, 1)}`, 'интервал прогноза'], ['Накрыли β₁', S(c.b), 'из ' + fmt(k, 0)], ['Накрыли линию в x₀', S(c.m), 'из ' + fmt(k, 0)], ['Накрыли новый месяц', S(c.p), 'из ' + fmt(k, 0)], ['Отклонили H₀: β₁ = 0', S(c.r), b ? 'мощность' : 'ложные тревоги']]);
      const sgf = M.p[1] < r.al; let t = `<p><b>Наклон:</b> H₀: β₁ = 0 ${sgf ? 'отклоняется, интервал не содержит нуля.' : 'не отклоняется, интервал содержит ноль.'} ${b === 0 ? (sgf ? '<span class="r">Это ошибка I рода: истинный наклон равен нулю.</span>' : 'Истинный наклон равен нулю, решение верное.') : (sgf ? '' : '<span class="r">Это ошибка II рода: связь есть, но выборка её не показала.</span>')}</p>`;
      t += `<p><b>Прогноз при x₀ = ${fmt(r.x0, 1)}:</b> средний уровень ${fmt(r.f, 1)} ± ${fmt(r.hm, 1)}, один новый месяц ${fmt(r.f, 1)} ± ${fmt(r.hp, 1)}. ${r.x0 > 10 ? '<span class="r">x₀ за пределами данных: интервалы верны, только если зависимость и дальше остаётся прямой. По данным это проверить нельзя.</span>' : ''}</p>`;
      if (k) t += `<p>По ${fmt(k, 0)} выборкам все три доли накрытий должны быть близки к ${pct(v('c'), 0)}.</p>`;
      $('#f-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 3. остатки ================= */
  scenes.res = (function () {
    const mk = (seed, n, x, y) => { const g = seeded(seed); return Array.from({ length: n }, (_, i) => { const q = x(i, n); return ['Точка ' + (i + 1), +q.toFixed(1), +y(q, g, i).toFixed(1)]; }); }, ev = (i, n) => 1 + 11 * i / (n - 1);
    const DS = {
      ok: () => mk(207, 24, ev, (x, g) => 20 + 5 * x + 7 * g()), curve: () => mk(1, 24, ev, (x, g) => 12 + .5 * x * x + 4 * g()),
      het: () => mk(14, 24, ev, (x, g) => 20 + 5 * x + (.5 + 1.5 * x) * g()), one: () => mk(2354, 20, (i, n) => i === n - 1 ? 12 : 1 + 5 * i / (n - 2), (x, g, i) => i === 19 ? 88 : 38 + 6 * g()), reg: () => REG.map(r => r.slice())
    };
    let P = [], sel = 0, open = false;
    const K = () => $('#r-ds').value, dom = () => K() === 'reg' ? { x: [0, 24], y: [150, 450], xl: 'ВРП на душу, млн тг', yl: 'Зарплата, тыс. тг' } : { x: [0, 13], y: [0, 110], xl: 'x', yl: 'y' };
    function load() { P = DS[K()](); sel = K() === 'reg' ? 4 : P.length - 1; open = false; const s = $('#r-i'); s.innerHTML = ''; P.forEach((p, i) => s.add(new Option(p[0], i))); update(); }
    function calc() {
      const x = P.map(p => p[1]), y = P.map(p => p[2]), M = reg([x], y), h = x.map(q => M.q([q])), e = y.map((v, i) => v - M.fit[i]), st = e.map((v, i) => v / (M.s * Math.sqrt(1 - h[i]))), D = st.map((v, i) => v * v / 2 * h[i] / (1 - h[i])), u = j => a => a.filter((_, i) => i !== j), w = u(sel), M1 = reg([w(x)], w(y));
      const Q = reg([x, x.map(q => (q - M.mx[0]) ** 2)], y), e2 = e.map(q => q * q), bp = P.length * reg([x], e2).r2; return { x, y, M, h, e, st, D, M1, pc: Q.p[2], pb: 2 * (1 - Phi(Math.sqrt(bp))) };
    }
    const pick = i => { sel = +i; update(); };
    function init() {
      on(['r-ds'], 'change', load); on(['r-i'], 'change', () => pick($('#r-i').value));
      on(['r-x'], 'input', () => { P[sel][1] = +$('#r-x').value; update(); }); on(['r-y'], 'input', () => { P[sel][2] = +$('#r-y').value; update(); });
      $('#r-show').onclick = () => { open = !open; update(); }; $('#r-0').onclick = load;
      quiz('r', [
        ['Как выглядят остатки, если модель подходит данным?', ['Лежат на прямой с наклоном', 'Беспорядочное облако вокруг нуля одинаковой ширины', 'Образуют дугу'], 1, 'Линия забрала всю закономерность, поэтому в остатках её быть не должно. Дуга указывает на кривую зависимость, раструб — на непостоянный разброс.'],
        ['Две точки подняли на одну и ту же высоту: одну в середине x, другую на краю. Какая сильнее изменит наклон?', ['Точка в середине', 'Точка на краю', 'Одинаково'], 1, 'Линия поворачивается вокруг (x̄; ȳ). Точка на краю действует как длинный рычаг, поэтому её влияние (leverage) больше.']
      ]);
      journal('r', ['Данные', 'Точка', 'Уравнение', 'R²', 'Ст. остаток', 'Рычаг h', 'Кук D', 'Без точки', 'R² без точки'], () => { const r = calc(); return [$('#r-ds').selectedOptions[0].text, P[sel][0], eq(r.M.b[0], r.M.b[1], 1, 2), fmt(r.M.r2, 3), fmt(r.st[sel], 2), fmt(r.h[sel], 3), fmt(r.D[sel], 2), eq(r.M1.b[0], r.M1.b[1], 1, 2), fmt(r.M1.r2, 3)]; });
      load();
    }
    function update() {
      const r = calc(), M = r.M, d = dom(), real = K() === 'reg', n = P.length;
      $('#r-i').value = sel; $('#r-x').value = P[sel][1]; $('#r-y').value = P[sel][2]; ['x', 'y'].forEach((q, j) => { $('#r-' + q).disabled = real; $('#r-' + q).parentNode.classList.toggle('dim', real); $(`#r-${q}-o`).textContent = fmt(P[sel][j + 1], 1); }); $('#r-show').textContent = open ? 'Скрыть разбор' : 'Показать разбор';
      const pt = (g, x, y, i) => { const c = dot(g, x, y, i === sel ? 9 : 6, i === sel ? C.pink : C.blue, { stroke: i === sel ? '#fff' : '#031024', 'stroke-width': i === sel ? 2.5 : 1, 'data-i': i, style: 'cursor:pointer' }); tipOn(c, () => `<b>${P[i][0]}</b><br>x = ${fmt(P[i][1], 1)}, y = ${fmt(P[i][2], 1)}<br>ст. остаток ${fmt(r.st[i], 2)}, рычаг ${fmt(r.h[i], 2)}, Кук ${fmt(r.D[i], 2)}`); return c; };
      const ord = P.map((_, i) => i).filter(i => i !== sel).concat(sel);
      {
        const host = $('#r-top'), W = width(host), H = Math.round(Math.min(380, W * .56 + 60)), B = H - 46, T = 12, L = 50, R = W - 14, s = mkSvg(host, W, H, 'Точки и линии регрессии со всеми точками и без выбранной'), X = lin(d.x[0], d.x[1], L, R), Y = lin(d.y[0], d.y[1], B, T);
        axisY(s, Y, L, niceTicks(d.y[0], d.y[1], 6), t => t, d.yl, R, R); axisX(s, X, B, niceTicks(d.x[0], d.x[1], 7), t => t, d.xl, T);
        const g = clip(s, L, T, R, B); seg(g, L, Y(r.M1.at([d.x[0]])), R, Y(r.M1.at([d.x[1]])), C.pink, 2.5, '7 5'); seg(g, L, Y(M.at([d.x[0]])), R, Y(M.at([d.x[1]])), C.teal, 3);
        ord.forEach(i => { const c = pt(g, X(P[i][1]), Y(P[i][2]), i); if (!real) { c.style.cursor = 'move'; c.style.touchAction = 'none'; } });
        dragger(s, host, t => t.getAttribute('data-i'), (i, x, y) => { sel = +i; if (real) { update(); return; } P[sel][1] = +Math.max(d.x[0] + .5, Math.min(d.x[1] - .5, d.x[0] + (x - L) / (R - L) * (d.x[1] - d.x[0]))).toFixed(1); P[sel][2] = +Math.max(d.y[0] + 2, Math.min(d.y[1] - 2, d.y[0] + (B - y) / (B - T) * (d.y[1] - d.y[0]))).toFixed(1); update(); });
        s.addEventListener('click', e => { const i = e.target.getAttribute('data-i'); if (i != null && +i !== sel) pick(i); });
      }
      {
        const host = $('#r-mid'), W = width(host), H = 240, B = 194, T = 12, L = 50, R = W - 14, s = mkSvg(host, W, H, 'Стандартизованные остатки и предсказанные значения'), f0 = Math.min(...M.fit), f1 = Math.max(...M.fit), pd = (f1 - f0) * .06 || 1, m = Math.max(3, ...r.st.map(Math.abs)) * 1.12, X = lin(f0 - pd, f1 + pd, L, R), Y = lin(-m, m, B, T);
        E('rect', { x: L, y: Y(2), width: R - L, height: Y(-2) - Y(2), fill: C.teal, opacity: .08 }, s); axisY(s, Y, L, niceTicks(-m, m, 6), t => fmt(t, 0), 'Ст. остаток', R, R); seg(s, L, Y(0), R, Y(0), C.white, 1.5);
        axisX(s, X, B, niceTicks(f0, f1, 7), t => fmt(t, 0), 'Предсказанное ŷ', T); ord.forEach(i => pt(s, X(M.fit[i]), Y(r.st[i]), i)); s.addEventListener('click', e => { const i = e.target.getAttribute('data-i'); if (i != null) pick(i); });
      }
      {
        const host = $('#r-bot'), W = width(host), H = 170, B = 130, T = 14, L = 50, R = W - 14, s = mkSvg(host, W, H, 'Расстояние Кука по наблюдениям'), m = Math.max(1.1, ...r.D) * 1.05, X = lin(0, n, L, R), Y = lin(0, m, B, T);
        axisY(s, Y, L, niceTicks(0, m, 3), t => fmt(t, m < 3 ? 1 : 0), '', R, R); r.D.forEach((q, i) => { const b = E('rect', { x: X(i) + 2, y: Math.min(B - 1.5, Y(q)), width: X(1) - X(0) - 4, height: Math.max(1.5, B - Y(q)), fill: i === sel ? C.pink : C.blue, 'data-i': i, style: 'cursor:pointer' }, s); tipOn(b, () => `<b>${P[i][0]}</b><br>расстояние Кука ${fmt(q, 2)}`); });
        seg(s, L, Y(1), R, Y(1), Y3, 1.5, '6 4'); seg(s, L, B, R, B, C.axis, 1); text(s, (L + R) / 2, B + 24, 'Жёлтая линия — порог 1', C.mute); s.addEventListener('click', e => { const i = e.target.getAttribute('data-i'); if (i != null) pick(i); });
      }
      const mxD = r.D.indexOf(Math.max(...r.D));
      $('#r-m').innerHTML = mt([['Все точки', eq(M.b[0], M.b[1], 1, 2), 'R² = ' + fmt(M.r2, 3)], ['Без выбранной', eq(r.M1.b[0], r.M1.b[1], 1, 2), 'R² = ' + fmt(r.M1.r2, 3)], ['Ст. остаток точки', fmt(r.st[sel], 2), 'обычно от −2 до 2'], ['Рычаг точки h', fmt(r.h[sel], 3), 'высокий, если > ' + fmt(4 / n, 2)], ['Расстояние Кука', fmt(r.D[sel], 2), 'внимание, если > 1'], ['Наибольший Кук', fmt(r.D[mxD], 2), P[mxD][0]]]);
      let t = '<p>Сначала посмотрите на графики сами и назовите нарушение. Затем нажмите «Показать разбор».</p>';
      if (open) {
        const a = [r.pc < .05, r.pb < .05, r.D[mxD] > 1];
        t = `<p><b>Форма связи:</b> ${a[0] ? '<span class="r">есть кривизна</span>' : 'кривизна не найдена'} (добавили x², p ${pe(r.pc)}). ${a[0] && !a[2] ? 'Остатки лежат дугой, прямая не подходит: попробуйте логарифм или квадрат.' : ''}</p><p><b>Разброс:</b> ${a[1] ? '<span class="r">непостоянный</span>' : 'непостоянство не найдено'} (тест Бройша – Пагана, p ${pe(r.pb)}). ${a[1] && !a[2] ? 'Остатки расходятся раструбом. Наклон оценён без смещения, но обычным ошибкам и p верить нельзя: используйте HC3.' : ''}</p><p><b>Влияние:</b> ${a[2] ? `<span class="r">${P[mxD][0]}</span>, расстояние Кука ${fmt(r.D[mxD], 2)}. Проверьте данные и приведите результаты с этой точкой и без неё. ${a[0] || a[1] ? 'Одна такая точка может сама вызвать сигналы о кривизне и разбросе.' : ''}` : 'ни одно наблюдение не превышает порог 1.'}</p>`;
        if (!a.some(Boolean)) t += '<p><b class="g">Явных нарушений нет.</b> Это не доказывает, что модель верна, но выводам по ней можно доверять больше.</p>';
      }
      $('#r-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 4. мультиколлинеарность ================= */
  scenes.mc = (function () {
    const RH = [0, .3, .5, .7, .8, .9, .95, .98, .99], NS = [10, 15, 20, 30, 40, 60, 80, 100, 150, 200, 300, 400], BT = 2; let Z = [], pts = [], c;
    const v = id => +$('#m-' + id).value, rho = () => RH[v('r')], N = () => NS[v('n')], two = () => $('#m-mod').value === '2';
    const zero = () => { pts = []; c = { a: 0, b: 0, F: 0, neg: 0, any: 0 }; };
    const fresh = () => { Z = Array.from({ length: 400 }, () => [gauss(), gauss(), gauss()]); };
    function calc() { const n = N(), q = rho(), w = Math.sqrt(1 - q * q), z = Z.slice(0, n), x1 = z.map(a => 10 + 2 * a[0]), x2 = z.map(a => 10 + 2 * (q * a[0] + w * a[1])), y = z.map((a, i) => 20 + BT * x1[i] + BT * x2[i] + v('s') * a[2]); return { n, x1, x2, y, M: reg(two() ? [x1, x2] : [x1], y), r: SIM.corr(x1, x2) }; }
    const add = k => { times(k, () => { fresh(); const M = calc().M, a = M.p[1] < .05, b = two() && M.p[2] < .05; pts.push([M.b[1], two() ? M.b[2] : null]); if (a) c.a++; if (b) c.b++; if (M.pF < .05) { c.F++; if (!a && !b) c.any++; } if (M.b[1] < 0) c.neg++; }); update(); };
    function init() {
      zero(); fresh(); on(['m-r', 'm-n', 'm-s'], 'input', () => { zero(); update(); }); on(['m-mod'], 'change', () => { zero(); update(); });
      $('#m-1').onclick = () => { fresh(); update(); }; $('#m-1000').onclick = () => add(1000); $('#m-0').onclick = () => { $('#m-r').value = 0; $('#m-n').value = 4; $('#m-s').value = 8; $('#m-mod').value = '2'; zero(); fresh(); update(); };
      quiz('m', [
        ['Факторы сильно связаны друг с другом (r = 0,99). Что пострадает больше всего?', ['R² модели', 'Точность отдельных коэффициентов', 'Прогноз внутри облака данных'], 1, 'Модель хорошо видит общий вклад факторов, поэтому R² и прогноз почти не страдают. Разделить этот вклад между факторами она не может, и ошибки коэффициентов растут в √VIF раз.'],
        ['Из модели убрали один из двух связанных факторов, хотя он влияет на y. Что станет с коэффициентом оставшегося?', ['Не изменится', 'Заберёт на себя часть влияния удалённого', 'Станет равен нулю'], 1, 'Это смещение из-за пропущенного фактора. Коэффициент станет точнее, но будет отвечать уже на другой вопрос.']
      ]);
      journal('m', ['r факторов', 'n', 'σ', 'Модель', 'VIF', 'b₁ ± SE', 'p(b₁)', 'R²', 'p(F)', 'Повторений', 'Средний b₁', 'Разброс b₁', 'b₁ значим', 'b₁ < 0', 'F значим'], () => { const r = calc(), M = r.M, k = pts.length, a = pts.map(p => p[0]), s = q => k ? pct(q / k) : '—'; return [fmt(rho(), 2), r.n, v('s'), two() ? 'x₁ и x₂' : 'только x₁', two() ? fmt(1 / (1 - r.r ** 2), 1) : '—', fmt(M.b[1], 2) + ' ± ' + fmt(M.se[1], 2), pf(M.p[1]), fmt(M.r2, 3), pf(M.pF), k, k ? fmt(mean(a), 2) : '—', k ? fmt(sd(a), 2) : '—', s(c.a), s(c.neg), s(c.F)]; });
    }
    function update() {
      const r = calc(), M = r.M, q = rho(), k = pts.length, vif = 1 / (1 - r.r ** 2);
      $('#m-r-o').textContent = fmt(q, 2); $('#m-n-o').textContent = r.n; $('#m-s-o').textContent = v('s');
      {
        const host = $('#m-top'), W = width(host), H = 300, B = 254, T = 10, L = 50, R = Math.min(W - 14, L + 420), s = mkSvg(host, W, H, 'Два фактора в выборке'), X = lin(3, 17, L, R), Y = lin(3, 17, B, T), tk = [4, 6, 8, 10, 12, 14, 16];
        axisY(s, Y, L, tk, t => t, 'Интернет-реклама x₂', R, R); axisX(s, X, B, tk, t => t, 'Телереклама x₁, млн тг', T); r.x1.forEach((a, i) => dot(s, X(a), Y(r.x2[i]), r.n > 100 ? 3 : 4.5, C.blue, { opacity: .8 })); if (W > 560) { text(s, R + 16, 60, 'r = ' + fmt(r.r, 3), C.white, 'start', 16); text(s, R + 16, 84, 'VIF = ' + fmt(vif, 1), Y3, 'start', 16); }
      }
      {
        const host = $('#m-bot'), W = width(host), H = two() ? 340 : 200, B = H - 46, T = 12, L = 50, R = two() ? Math.min(W - 14, L + 480) : W - 14;
        if (two()) {
          const s = mkSvg(host, W, H, 'Оценки b1 и b2 в повторных выборках'), m = Math.max(4, 3.4 * v('s') / 2 / Math.sqrt(Math.max(4, r.n - 3)) / Math.sqrt(1 - q * q)), X = lin(BT - m, BT + m, L, R), Y = lin(BT - m, BT + m, B, T), t = niceTicks(BT - m, BT + m, 6);
          axisY(s, Y, L, t, x => fmt(x, 0), 'b₂', R, R); axisX(s, X, B, t, x => fmt(x, 0), 'b₁', T, true); const g = clip(s, L, T, R, B); seg(g, X(0), T, X(0), B, C.mute, 1.5); seg(g, L, Y(0), R, Y(0), C.mute, 1.5);
          pts.slice(-1500).forEach(p => dot(g, X(p[0]), Y(p[1]), 2.4, C.blue, { opacity: .5 })); dot(g, X(M.b[1]), Y(M.b[2]), 7, C.teal, { stroke: '#fff', 'stroke-width': 2 }); E('path', { d: `M${X(BT) - 9} ${Y(BT)}h18M${X(BT)} ${Y(BT) - 9}v18`, stroke: Y3, 'stroke-width': 3.5 }, g);
        } else {
          const s = mkSvg(host, W, H, 'Оценки b1 без второго фактора'), a = pts.map(p => p[0]), lo = Math.min(0, M.b[1] - 1), hi = Math.max(7, M.b[1] + 1, ...a), h = bins(a, lo, hi, 50), mx = Math.max(.01, ...h.dens) * 1.08, X = lin(lo, hi, L, R), Y = lin(0, mx, B, T);
          h.dens.forEach((d, i) => { if (d) E('rect', { x: X(lo + i * h.w), y: Y(d), width: X(h.w) - X(0) - 1, height: B - Y(d), fill: C.blue, opacity: .6 }, s); }); vline(s, X(BT), T, B, Y3, '6 4', 2.5); dot(s, X(M.b[1]), B, 7, C.teal, { stroke: '#fff', 'stroke-width': 2 }); axisX(s, X, B, niceTicks(lo, hi, 8), x => fmt(x, 0), 'b₁ в модели без x₂', T);
        }
      }
      const row = (nm, j) => `<tr><td>${nm}</td><td>${fmt(M.b[j], 2)}</td><td>${fmt(M.se[j], 2)}</td><td>${fmt(M.t[j], 2)}</td><td><b>${pf(M.p[j])}</b></td></tr>`;
      $('#m-tab').innerHTML = `<table class="tb"><thead><tr><th>Фактор</th><th>b</th><th>SE</th><th>t</th><th>p</th></tr></thead><tbody>${row('Телереклама x₁', 1)}${two() ? row('Интернет x₂', 2) : ''}</tbody></table>`;
      const a = pts.map(p => p[0]);
      $('#m-m').innerHTML = mt([['R² модели', fmt(M.r2, 3), 'F: p ' + pe(M.pF)], two() ? ['VIF', fmt(vif, 1), 'SE больше в ' + fmt(Math.sqrt(vif), 1) + ' раза'] : ['Истинный эффект x₁', fmt(BT, 0), 'при том же x₂'], ['Средний b₁', k ? fmt(mean(a), 2) : '—', 'истинный β₁ = 2'], ['Разброс b₁', k ? fmt(sd(a), 2) : '—', 'ст. отклонение оценок'], ...(two() ? [['Разброс b₁ + b₂', k ? fmt(sd(pts.map(p => p[0] + p[1])), 2) : '—', 'общий эффект']] : []), ['b₁ значим', k ? pct(c.a / k) : '—', 'из ' + fmt(k, 0)], ['b₁ < 0', k ? pct(c.neg / k) : '—', 'неверный знак'], ['F значим', k ? pct(c.F / k) : '—', 'модель в целом']]);
      let t = '';
      if (two()) {
        const s1 = M.p[1] < .05, s2 = M.p[2] < .05, sf = M.pF < .05;
        t = sf && !s1 && !s2 ? '<p><b class="r">Типичный признак мультиколлинеарности:</b> модель в целом значима, а ни один коэффициент по отдельности нет. Вывод «реклама не влияет» был бы ошибкой.</p>' : `<p>Модель в целом ${sf ? 'значима' : 'не значима'}. x₁ ${s1 ? 'значим' : 'не значим'}, x₂ ${s2 ? 'значим' : 'не значим'}. ${M.b[1] < 0 || M.b[2] < 0 ? '<span class="r">Один из коэффициентов отрицательный, хотя истинные оба равны +2.</span>' : ''}</p>`;
        t += `<p>${vif > 10 ? 'VIF больше 10: отдельным коэффициентам доверять нельзя.' : vif > 5 ? 'VIF от 5 до 10: коэффициенты нужно толковать осторожно.' : 'VIF меньше 5: связь факторов умеренная.'}</p>`; if (k) t += `<p>В ${fmt(k, 0)} выборках b₁ в среднем ${fmt(mean(a), 2)}: смещения нет, но разброс ${fmt(sd(a), 2)}.</p>`;
      } else t = `<p>Модель без x₂. Коэффициент b₁ теперь отвечает на вопрос «насколько выше продажи там, где телерекламы больше <b>вместе со всем, что с ней связано</b>». ${k ? `В среднем он равен ${fmt(mean(a), 2)}, а истинный эффект x₁ равен 2.` : 'Проведите повторения и сравните средний b₁ с 2.'}</p>`;
      $('#m-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 5. ANCOVA ================= */
  scenes.an = (function () {
    const PR = { fake: [0, 0, 4], prec: [8, 0, 0], hid: [12, 0, -3], slope: [0, 3, 0], none: [0, 0, 0] }, NM = ['Разность средних (без стажа)', 'Сдвиг при том же стаже', 'Разные наклоны (D·x)', 'Тест Чоу']; let Z = [], cnt = 0, rj = [0, 0, 0, 0];
    const v = id => +$('#d-' + id).value, zero = () => { cnt = 0; rj = [0, 0, 0, 0]; };
    const fresh = () => { Z = [0, 1].map(() => Array.from({ length: 100 }, () => [gauss(), gauss()])); };
    function calc() {
      const n = v('n'), x = [], y = [], D = [], dl = v('dx'), sh = v('sh'), sl = v('sl'), sig = v('s');
      [0, 1].forEach(g => { for (let i = 0; i < n; i++) { const q = 8 + g * dl + 1.5 * Z[g][i][0]; x.push(q); D.push(g); y.push(20 + 4 * q + g * (sh + sl * (q - 8)) + sig * Z[g][i][1]); } });
      const U = reg([D], y), O = reg([x], y), S = reg([x, D], y), Dx = D.map((g, i) => g * x[i]), G = reg([x, D, Dx], y), Fc = ((O.sse - G.sse) / 2) / (G.sse / G.df); return { n, x, y, D, U, O, S, G, Fc, pc: Fsf(Fc, 2, G.df), P: [U.p[1], S.p[2], G.p[3], Fsf(Fc, 2, G.df)] };
    }
    const own = () => { $('#d-p').value = 'own'; zero(); update(); };
    function preset() { const p = PR[$('#d-p').value]; if (p) { $('#d-sh').value = p[0]; $('#d-sl').value = p[1]; $('#d-dx').value = p[2]; } zero(); update(); }
    function init() {
      fresh(); on(['d-sh', 'd-sl', 'd-dx'], 'input', own); on(['d-n', 'd-s'], 'input', () => { zero(); update(); }); on(['d-p'], 'change', preset); on(['d-mod'], 'change', () => update());
      $('#d-1').onclick = () => { fresh(); update(); }; $('#d-1000').onclick = () => { times(1000, () => { fresh(); calc().P.forEach((p, i) => { if (p < .05) rj[i]++; }); cnt++; }); update(); };
      $('#d-0').onclick = () => { $('#d-p').value = 'fake'; $('#d-n').value = 20; $('#d-s').value = 8; $('#d-mod').value = 'S'; fresh(); preset(); };
      quiz('d', [
        ['В филиале B продажи выше, но и стаж продавцов там больше. Как честно сравнить филиалы?', ['Сравнить общие средние', 'Сравнить продажи при одинаковом стаже', 'Взять только лучших продавцов'], 1, 'Общая разность смешивает два эффекта: филиал и стаж. ANCOVA сравнивает филиалы при одном и том же стаже, то есть измеряет расстояние между параллельными линиями.'],
        ['Наклоны линий в двух группах значимо различаются. Что это значит для ANCOVA с одним общим сдвигом?', ['Одного числа «разница групп» нет', 'Сдвиг станет точнее', 'Ничего: наклоны на неё не влияют'], 0, 'Расстояние между непараллельными линиями меняется с x. Нужно включить D·x и описать разницу при нескольких значениях стажа.']
      ]);
      journal('d', ['Сдвиг', 'Разница наклонов', 'Разница стажа', 'n', 'σ', 'Разность средних', 'Сдвиг ANCOVA', 'p(D·x)', 'F Чоу', 'Повторений', ...NM.map(q => 'Значимо: ' + q.toLowerCase().replace('чоу', 'Чоу').replace('(d·x)', '(D·x)'))], () => { const r = calc(); return [v('sh'), fmt(v('sl'), 1), fmt(v('dx'), 1), r.n, v('s'), fmt(r.U.b[1], 1) + ' (p ' + pe(r.U.p[1]) + ')', fmt(r.S.b[2], 1) + ' (p ' + pe(r.S.p[2]) + ')', pf(r.G.p[3]), fmt(r.Fc, 2), cnt, ...rj.map(q => cnt ? pct(q / cnt) : '—')]; });
    }
    function update() {
      const r = calc(), sh = v('sh'), sl = v('sl'), dx = v('dx'), mod = $('#d-mod').value, sgx = q => (q > 0 ? '+' : '') + fmt(q, q % 1 ? 1 : 0);
      $('#d-sh-o').textContent = sgx(sh); $('#d-sl-o').textContent = sgx(sl); $('#d-dx-o').textContent = sgx(dx); $('#d-n-o').textContent = r.n; $('#d-s-o').textContent = v('s');
      const xm = mean(r.x), tr = [sh + (4 + sl) * dx !== 0, sh !== 0 || sl !== 0, sl !== 0, sh !== 0 || sl !== 0];
      {
        const host = $('#d-top'), W = width(host), H = Math.round(Math.min(400, W * .6 + 60)), B = H - 46, T = 12, L = 50, R = W - 14, s = mkSvg(host, W, H, 'Продажи и стаж в двух филиалах'), x0 = 0, x1 = 20, X = lin(x0, x1, L, R), ys = [...r.y, 20, 100, 20 + sh - 8 * sl], lo = Math.min(0, ...r.y) - 5, hi = Math.max(100, ...r.y) + 5, Y = lin(lo, hi, B, T);
        axisY(s, Y, L, niceTicks(lo, hi, 6), t => fmt(t, 0), 'Продажи, млн тг', R, R); axisX(s, X, B, [0, 4, 8, 12, 16, 20], t => t, 'Стаж продавца, лет', T); const g = clip(s, L, T, R, B), CL = [C.blue, C.pink];
        r.x.forEach((q, i) => dot(g, X(q), Y(r.y[i]), r.n > 50 ? 3 : 4.5, CL[r.D[i]], { opacity: .75 }));
        [0, 1].forEach(k => {
          const xs = r.x.filter((_, i) => r.D[i] === k), a = Math.max(0, Math.min(...xs) - .5), b = Math.min(20, Math.max(...xs) + .5), my = mean(r.y.filter((_, i) => r.D[i] === k));
          if (mod === 'U') seg(g, X(a), Y(my), X(b), Y(my), CL[k], 3); else { const f = mod === 'S' ? q => r.S.at([q, k]) : q => r.G.at([q, k, q * k]); seg(g, X(0), Y(f(0)), X(20), Y(f(20)), CL[k], 1.5, '3 5', .6); seg(g, X(a), Y(f(a)), X(b), Y(f(b)), CL[k], 3.5); if (mod === 'S') dot(g, X(xm), Y(f(xm)), 8, CL[k], { stroke: '#fff', 'stroke-width': 2.5 }); }
        });
        if (mod === 'S') vline(g, X(xm), Y(r.S.at([xm, 0])), Y(r.S.at([xm, 1])), Y3, '', 3);
      }
      shares($('#d-bot'), (innerWidth < 600 ? ['Средние', 'Сдвиг (ANCOVA)', 'Наклоны (D·x)', 'Тест Чоу'] : NM).map((q, i) => [q, [C.mute, C.teal, C.violet, C.blue][i], rj[i]]), cnt, .05, 'Как часто находили различие');
      const h = Tcrit(.05, r.S.df) * r.S.se[2], row = (a, b, c, p) => `<tr><td>${a}</td><td>${b}</td><td>${c}</td><td><b>${pf(p)}</b></td></tr>`;
      $('#d-tab').innerHTML = `<table class="tb"><thead><tr><th>Проверка</th><th>Оценка</th><th>t или F</th><th>p</th></tr></thead><tbody>${row('Средние B − A', sg(r.U.b[1], 1), 't = ' + fmt(r.U.t[1], 2), r.U.p[1])}${row('Сдвиг, ANCOVA', sg(r.S.b[2], 1), 't = ' + fmt(r.S.t[2], 2), r.S.p[2])}${row('Наклон D·x', sg(r.G.b[3], 2), 't = ' + fmt(r.G.t[3], 2), r.G.p[3])}${row('Тест Чоу', '', 'F = ' + fmt(r.Fc, 2), r.pc)}</tbody></table>`;
      const mA = [0, 1].map(k => mean(r.x.filter((_, i) => r.D[i] === k)));
      $('#d-m').innerHTML = mt([['Средний стаж A и B', fmt(mA[0], 1) + ' и ' + fmt(mA[1], 1), 'лет'], ['Средние продажи', fmt(r.U.b[0], 1) + ' и ' + fmt(r.U.b[0] + r.U.b[1], 1), 'без поправки'], ['Скорректированные', fmt(r.S.at([xm, 0]), 1) + ' и ' + fmt(r.S.at([xm, 1]), 1), 'при стаже ' + fmt(xm, 1)], ['Сдвиг и 95% интервал', sg(r.S.b[2], 1), fmt(r.S.b[2] - h, 1) + '…' + fmt(r.S.b[2] + h, 1)]]);
      const is = r.G.p[3] < .05; let t = `<p><b>Шаг 1. Наклоны.</b> p ${pe(r.G.p[3])}: ${is ? 'линии не параллельны, один общий сдвиг использовать нельзя.' : 'различие наклонов не обнаружено, можно использовать ANCOVA.'} ${is && !tr[2] ? '<span class="r">Это ошибка I рода: истинные линии параллельны.</span>' : !is && tr[2] ? '<span class="r">Это ошибка II рода: истинные наклоны разные.</span>' : ''}</p>`;
      if (is) { const d = q => r.G.b[2] + r.G.b[3] * q, q0 = Math.round(Math.min(...r.x) + 1), q1 = Math.round(Math.max(...r.x) - 1); t += `<p><b>Шаг 2.</b> Разница филиалов зависит от стажа: ${sg(d(q0), 1)} при стаже ${q0} и ${sg(d(q1), 1)} при стаже ${q1}.</p>`; }
      else t += `<p><b>Шаг 2. Сдвиг.</b> При одинаковом стаже B отличается от A на ${sg(r.S.b[2], 1)} (p ${pe(r.S.p[2])}), ${r.S.p[2] < .05 ? 'различие значимо' : 'различие не доказано'}. Без поправки разность была ${sg(r.U.b[1], 1)}${(r.U.p[1] < .05) !== (r.S.p[2] < .05) ? ': <b class="r">поправка изменила вывод</b>' : ''}.</p>`;
      if (cnt) t += `<p>По ${fmt(cnt, 0)} повторениям без поправки различие находят в ${pct(rj[0] / cnt)} случаев, с поправкой на стаж — в ${pct(rj[1] / cnt)}.</p>`;
      $('#d-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ---------- запуск ---------- */
  const ORDER = ['ls', 'inf', 'res', 'mc', 'an']; let cur = 'ls';
  function go(k) { cur = k; try { history.replaceState(null, '', '#scene=' + k); } catch (e) { } $$('.stab').forEach(b => { const o = b.dataset.sc === k; b.classList.toggle('on', o); b.setAttribute('aria-selected', o); }); $$('.scene').forEach(s => s.classList.toggle('on', s.id === 'sc-' + k)); scenes[k].update(); }
  document.addEventListener('DOMContentLoaded', () => {
    tipInit(); ORDER.forEach(k => scenes[k].init()); $$('.stab').forEach(b => { b.onclick = () => go(b.dataset.sc); });
    const h = new URLSearchParams(location.hash.slice(1)).get('scene'); go(ORDER.includes(h) ? h : 'ls');
    let rt, w0 = innerWidth; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== w0) { w0 = innerWidth; scenes[cur].update(); } }, 150); });
  });
})();
