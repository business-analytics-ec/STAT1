/* Симулятор M4: сигмоида, правдоподобие, отношение шансов, порог и ROC, обучающая и тестовая выборки. Без ключей и персональных данных. */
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
  /* ---------- логистическая регрессия: X — строки факторов без константы ---------- */
  const sig = z => z > 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)), l1 = z => z > 30 ? z : Math.log(1 + Math.exp(z));
  function logit(X, y, lam) {
    const n = y.length, k = X[0].length + 1, b = new Array(k).fill(0); let L = 0;
    for (let it = 0; it < 25; it++) {
      const A = Array.from({ length: k }, () => new Array(k + 1).fill(0)); L = 0;
      for (let i = 0; i < n; i++) { const x = X[i]; let z = b[0]; for (let j = 1; j < k; j++) z += b[j] * x[j - 1]; const p = sig(z), w = p * (1 - p), e = y[i] - p; L += y[i] * z - l1(z); for (let r = 0; r < k; r++) { const xr = r ? x[r - 1] : 1, wr = w * xr; A[r][k] += e * xr; for (let c = r; c < k; c++) A[r][c] += wr * (c ? x[c - 1] : 1); } }
      for (let r = 0; r < k; r++) { if (r) A[r][k] -= lam * b[r]; A[r][r] += (r ? lam : 0) + 1e-9; for (let c = 0; c < r; c++) A[r][c] = A[c][r]; }
      for (let i = 0; i < k; i++) { let p = i; for (let r = i + 1; r < k; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; for (let r = i + 1; r < k; r++) { const f = A[r][i] / A[i][i]; if (f) for (let c = i; c <= k; c++) A[r][c] -= f * A[i][c]; } }
      const d = new Array(k); for (let i = k - 1; i >= 0; i--) { let s = A[i][k]; for (let c = i + 1; c < k; c++) s -= A[i][c] * d[c]; d[i] = s / A[i][i]; }
      let m = 0; for (let i = 0; i < k; i++) { b[i] += d[i]; m = Math.max(m, Math.abs(d[i])); } if (m < 1e-7) break;
    }
    return { b, L };
  }
  SIM.m4 = { logit, sig, Phi, qn };
  const num = (v, d) => v >= 1000 ? fmt(v, 0) : fmt(v, d == null ? (v < .1 ? 3 : v < 10 ? 2 : 1) : d), PT = [0, .25, .5, .75, 1], t2 = t => fmt(t, t * 10 % 1 ? 2 : t % 1 ? 1 : 0);
  const scenes = {};

  /* ================= 1. сигмоида ================= */
  scenes.sg = (function () {
    const v = i => +$('#s-' + i).value;
    const calc = () => { const b0 = v('b0'), b1 = v('b1'), x = v('x'), z = q => b0 + b1 * q, p = sig(z(x)), q = sig(z(x + 1)); return { b0, b1, x, z, p, q, o: Math.exp(z(x)), o1: Math.exp(z(x + 1)), or: Math.exp(b1), half: b1 ? -b0 / b1 : NaN }; };
    function init() {
      on(['s-b0', 's-b1', 's-x'], 'input', () => update()); $('#s-0').onclick = () => { $('#s-b0').value = -5; $('#s-b1').value = 1; $('#s-x').value = 4; update(); }; $('#s-flip').onclick = () => { $('#s-b1').value = -v('b1'); $('#s-b0').value = -v('b0'); update(); };
      quiz('s', [
        ['Доход вырос на 1 (100 тыс. тенге). Что останется одинаковым и для бедного, и для богатого клиента?', ['Прибавка к вероятности', 'Во сколько раз выросли шансы', 'Новая вероятность'], 1, 'Шансы всегда умножаются на e в степени b₁. Прибавка к вероятности разная: в середине кривой большая, у краёв почти нулевая.'],
        ['Коэффициент b₁ равен нулю. Как выглядит кривая?', ['Горизонтальная линия', 'Крутая ступенька', 'Прямая под углом 45°'], 0, 'Вероятность не зависит от x, отношение шансов равно 1. Именно это утверждает H₀: β₁ = 0.']
      ]);
      journal('s', ['b₀', 'b₁', 'x', 'p при x', 'p при x + 1', 'Прибавка', 'Шансы при x', 'Шансы при x + 1', 'OR'], () => { const r = calc(); return [fmt(r.b0, 1), fmt(r.b1, 1), fmt(r.x, 1), fmt(r.p, 3), fmt(r.q, 3), sg((r.q - r.p) * 100, 1) + ' п. п.', num(r.o), num(r.o1), fmt(r.or, 2)]; });
    }
    function update() {
      const r = calc(); ['b0', 'b1', 'x'].forEach(i => { $(`#s-${i}-o`).textContent = fmt(v(i), 1); });
      const draw = (host, H, lo, hi, f, ty, fy, yl, lab) => {
        const W = width(host), B = H - 44, T = 12, L = 50, R = W - 14, s = mkSvg(host, W, H, lab), X = lin(0, 10, L, R), Y = lin(lo, hi, B, T); axisY(s, Y, L, ty, fy, yl, R, R); axisX(s, X, B, [0, 2, 4, 6, 8, 10], t => t, 'Доход x, сотни тыс. тенге', T);
        const g = clip(s, L, T, R, B); E('path', { d: path(f, 0, 10, X, Y), fill: 'none', stroke: C.teal, 'stroke-width': 3 }, g);
        if (r.half > 0 && r.half < 10) { seg(g, X(r.half), T, X(r.half), B, Y3, 1.5, '5 4'); }
        seg(g, X(r.x), Y(f(r.x)), X(r.x + 1), Y(f(r.x)), C.mute, 2, '4 3'); seg(g, X(r.x + 1), Y(f(r.x)), X(r.x + 1), Y(f(r.x + 1)), C.pink, 3.5); dot(g, X(r.x), Y(f(r.x)), 7, C.blue, { stroke: '#fff', 'stroke-width': 2 }); dot(g, X(r.x + 1), Y(f(r.x + 1)), 7, C.violet, { stroke: '#fff', 'stroke-width': 2 });
      };
      draw($('#s-top'), 330, 0, 1, q => sig(r.z(q)), PT, t2, 'Вероятность покупки', 'Сигмоида');
      const ends = [r.z(0), r.z(10), -3, 3], a = Math.min(...ends), b = Math.max(...ends); draw($('#s-bot'), 240, a, b, r.z, niceTicks(a, b, 5), t => fmt(t, 0), 'Логит z', 'Логит: прямая линия');
      $('#s-m').innerHTML = mt([['Вероятность при x', fmt(r.p, 3), 'x = ' + fmt(r.x, 1)], ['Вероятность при x + 1', fmt(r.q, 3), 'x = ' + fmt(r.x + 1, 1)], ['Прибавка', sg((r.q - r.p) * 100, 1) + ' п. п.', 'зависит от места на кривой'], ['Шансы при x', num(r.o)], ['Шансы при x + 1', num(r.o1)], ['Отношение шансов', fmt(r.or, 2), 'e^b₁, одинаково при любом x']]);
      let t = r.b1 === 0 ? `<p><b>b₁ = 0:</b> доход не связан с покупкой. Вероятность везде ${fmt(r.p, 3)}, OR = 1.</p>` : `<p><b>${r.b1 > 0 ? 'Кривая растёт' : 'Кривая убывает'}:</b> при увеличении дохода на 100 тыс. тенге шансы умножаются на ${fmt(r.or, 2)}. Вероятность при этом меняется на ${sg((r.q - r.p) * 100, 1)} п. п.</p>`;
      if (r.b1) t += r.half > 0 && r.half < 10 ? `<p>Вероятность равна 0,5 при x = −b₀ / b₁ = ${fmt(r.half, 1)} (жёлтый пунктир). Это самое крутое место кривой.</p>` : '<p>Точка, где p = 0,5, лежит за пределами графика: в этом диапазоне видна только часть кривой.</p>';
      $('#s-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 2. правдоподобие ================= */
  scenes.ml = (function () {
    const DS = { exam: [[1, 0], [2, 0], [2.5, 0], [3, 0], [3.5, 1], [4, 0], [4.5, 1], [5, 0], [5.5, 1], [6, 1], [7, 1], [8, 1]], sep: [[1, 0], [1.5, 0], [2, 0], [3, 0], [3.5, 0], [4, 0], [5, 1], [5.5, 1], [6, 1], [7, 1], [7.5, 1], [8, 1]] };
    let open = false; const v = i => +$('#k-' + i).value, K = () => $('#k-ds').value;
    const LL = (b0, b1) => sum(DS[K()].map(q => q[1] * (b0 + b1 * q[0]) - l1(b0 + b1 * q[0])));
    function calc() { const P = DS[K()], b1 = v('b'), t = v('t'), b0 = -b1 * t, L0 = P.length * Math.log(.5), sep = K() === 'sep', M = sep ? null : logit(P.map(q => [q[0]]), P.map(q => q[1]), 0); return { P, b1, t, b0, L: LL(b0, b1), L0, M, sep, pr: P.map(q => { const p = sig(b0 + b1 * q[0]); return q[1] ? p : 1 - p; }) }; }
    function reset() { open = false; $('#k-t').value = 3; $('#k-b').value = .3; update(); }
    function init() {
      on(['k-ds'], 'change', reset); on(['k-t', 'k-b'], 'input', () => { open = false; update(); }); $('#k-0').onclick = reset;
      $('#k-best').onclick = () => { const r = calc(); open = true; if (r.M) { $('#k-t').value = -r.M.b[0] / r.M.b[1]; $('#k-b').value = r.M.b[1]; } else { $('#k-t').value = 4.5; $('#k-b').value = 20; } update(); };
      quiz('k', [
        ['Какой прогноз модели накажет правдоподобие сильнее всего?', ['Уверенный и неверный: p = 0,99, а студент не сдал', 'Осторожный: p = 0,5', 'Уверенный и верный: p = 0,99, студент сдал'], 0, 'Вклад такого наблюдения ln(0,01) = −4,6. Осторожный прогноз даёт −0,69, верный — почти 0.'],
        ['Что будет с b₁, если фактор безошибочно делит «сдал» и «не сдал»?', ['Будет равен 1', 'Будет расти без предела', 'Станет равен нулю'], 1, 'Чем круче ступенька, тем ближе ln L к нулю, и максимума нет. Это полное разделение.']
      ]);
      journal('k', ['Данные', 'p = 0,5 при x', 'b₀', 'b₁', 'ln L', 'R² Макфаддена', 'Худший вклад'], () => { const r = calc(); return [$('#k-ds').selectedOptions[0].text, fmt(r.t, 2), fmt(r.b0, 2), fmt(r.b1, 2), fmt(r.L, 2), fmt(1 - r.L / r.L0, 3), fmt(Math.log(Math.min(...r.pr)), 2)]; });
      reset();
    }
    function update() {
      const r = calc(); $('#k-t-o').textContent = fmt(r.t, 2); $('#k-b-o').textContent = fmt(r.b1, 2);
      {
        const host = $('#k-top'), W = width(host), H = 350, B = H - 46, T = 14, L = 50, R = W - 14, s = mkSvg(host, W, H, 'Подбор логистической кривой'), X = lin(0, 9, L, R), Y = lin(-.04, 1.04, B, T); axisY(s, Y, L, PT, t2, 'Вероятность сдать', R, R); axisX(s, X, B, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], t => t, 'Часы подготовки x', T); const g = clip(s, L, T, R, B), f = q => sig(r.b0 + r.b1 * q);
        r.P.forEach((q, i) => { const c = r.pr[i] >= .5 ? C.teal : C.pink; seg(g, X(q[0]), Y(q[1] ? 0 : 1), X(q[0]), Y(f(q[0])), c, 5, '', .45); }); E('path', { d: path(f, 0, 9, X, Y, 400), fill: 'none', stroke: '#fff', 'stroke-width': 3 }, g);
        r.P.forEach((q, i) => tipOn(dot(g, X(q[0]), Y(q[1]), 7, q[1] ? C.teal : C.pink, { stroke: '#031024' }), () => `<b>${q[1] ? 'Сдал' : 'Не сдал'}, ${fmt(q[0], 1)} ч</b><br>модель дала этому исходу ${fmt(r.pr[i], 3)}<br>вклад в ln L: ${fmt(Math.log(r.pr[i]), 2)}`));
      }
      {
        const host = $('#k-bot'), W = width(host), H = 230, B = 184, T = 14, L = 46, R = W - 10, s = mkSvg(host, W, H, 'Вклад каждого студента'), c = r.pr.map(p => -Math.log(p)), top = Math.max(2.5, Math.min(12, Math.max(...c) * 1.1)), Y = lin(0, top, B, T), w = (R - L) / c.length; axisY(s, Y, L, niceTicks(0, top, 4), t => t ? fmt(-t, t % 1 ? 1 : 0) : '0', '', R, R);
        seg(s, L, Y(Math.log(2)), R, Y(Math.log(2)), Y3, 1.5, '5 4'); c.forEach((q, i) => { const y = Y(Math.min(q, top)); E('rect', { x: L + i * w + w * .18, y, width: w * .64, height: Math.max(1, B - y), rx: 3, fill: r.P[i][1] ? C.teal : C.pink, opacity: .85 }, s); text(s, L + (i + .5) * w, B + 16, fmt(r.P[i][0], r.P[i][0] % 1 ? 1 : 0)); }); text(s, (L + R) / 2, B + 36, 'Часы подготовки студента');
      }
      const gap = r.M ? r.M.L - r.L : -r.L;
      $('#k-m').innerHTML = mt([['Ваш ln L', fmt(r.L, 2), 'сумма всех столбиков'], ['До максимума', gap < .005 ? '0' : fmt(gap, 2), r.sep ? 'предел ln L равен 0' : open ? 'максимум ' + fmt(r.M.L, 2) : 'максимум скрыт'], ['Уравнение', `z = ${fmt(r.b0, 2)} ${r.b1 < 0 ? '−' : '+'} ${fmt(Math.abs(r.b1), 2)}x`], ['ln L «пустой» модели', fmt(r.L0, 2), 'всем вероятность 0,5'], ['R² Макфаддена', fmt(1 - r.L / r.L0, 3)], ['OR за час', num(Math.exp(r.b1))]]);
      let t = '';
      if (r.sep && r.b1 > 6 && gap < 1) t = '<p><b class="r">Полное разделение.</b> Чем круче кривая, тем ближе ln L к нулю, и предела росту b₁ нет. Программа выдаст огромные коэффициент и стандартную ошибку или предупреждение. Верить такому b₁ нельзя.</p>';
      else if (r.L < r.L0) t = '<p><b>Кривая хуже «пустой» модели:</b> R² Макфаддена отрицательный. Честнее было бы дать всем вероятность 0,5.</p>';
      else if (r.M && gap < .05) t = '<p><b class="g">Это почти максимум правдоподобия.</b> ' + (open ? 'Именно такую кривую находит программа.' : 'Проверьте себя кнопкой «Показать лучшую».') + '</p>';
      else t = `<p>До максимума не хватает ${fmt(gap, 2)}. Ищите самый высокий столбик: этому студенту модель дала слишком маленькую вероятность того, что произошло на самом деле.</p>`;
      const i = r.pr.indexOf(Math.min(...r.pr)); t += `<p>Больше всего ln L снижает студент, который готовился ${fmt(r.P[i][0], 1)} ч и ${r.P[i][1] ? 'сдал' : 'не сдал'}: модель дала этому вероятность ${fmt(r.pr[i], 3)}.</p>`; $('#k-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 3. отношение шансов ================= */
  scenes.or = (function () {
    const NS = [10, 20, 30, 50, 80, 100, 150, 200, 300, 500, 1000]; let last = null, hist = [], ls = [], cov = 0, rej = 0; const v = i => +$('#o-' + i).value, N = () => NS[v('n')], Z = 1.959964;
    const tr = () => { const a = v('a') / 100, b = v('b') / 100; return { a, b, or: b / (1 - b) / (a / (1 - a)), rr: b / a }; };
    const bin = (n, p) => { let k = 0; for (let i = 0; i < n; i++) if (rnd() < p) k++; return k; };
    function one() { const t = tr(), n = N(), a = bin(n, t.a), b = bin(n, t.b), h = a && b && a < n && b < n ? 0 : .5, l = Math.log((b + h) / (n - b + h) / ((a + h) / (n - a + h))), se = Math.sqrt(1 / (a + h) + 1 / (n - a + h) + 1 / (b + h) + 1 / (n - b + h)); last = { a, b, n, l, se, lo: l - Z * se, hi: l + Z * se, h }; ls.push(l); const L = Math.log(t.or); if (last.lo <= L && L <= last.hi) cov++; if (Math.abs(l / se) > Z) rej++; hist.push(last); if (hist.length > 25) hist.shift(); }
    const clear = () => { hist = []; ls = []; cov = rej = 0; one(); }, redo = () => { clear(); update(); };
    function init() {
      on(['o-a', 'o-b', 'o-n'], 'input', redo); $('#o-1').onclick = () => { one(); update(); }; $('#o-1000').onclick = () => { times(1000, one); update(); }; $('#o-eq').onclick = () => { $('#o-b').value = v('a'); redo(); }; $('#o-rare').onclick = () => { $('#o-a').value = 1; $('#o-b').value = 3; $('#o-n').value = 10; redo(); }; $('#o-0').onclick = () => { $('#o-a').value = 20; $('#o-b').value = 70; $('#o-n').value = 3; redo(); };
      quiz('o', [
        ['Вероятности 0,20 и 0,70. Чему равно отношение шансов?', ['3,5', '9,3', '0,5'], 1, 'Шансы 0,25 и 2,33, их отношение 9,33. А 3,5 — это отношение вероятностей.'],
        ['95-процентный интервал OR: от 0,8 до 3,1. Что это значит?', ['Связи нет, это доказано', 'Шансы точно выше', 'Данные совместимы и с отсутствием связи, H₀ не отклоняется'], 2, 'Интервал содержит 1. Связь может быть, но выборка её не показала: возможно, она мала.']
      ]);
      journal('o', ['p в группе A', 'p в группе B', 'n в группе', 'Истинное OR', 'Отношение вероятностей', 'OR выборки и интервал', 'Выборок', 'Накрыли OR', 'Отклонили H₀'], () => { const t = tr(), k = ls.length; return [fmt(t.a, 2), fmt(t.b, 2), N(), fmt(t.or, 2), fmt(t.rr, 2), `${num(Math.exp(last.l))} (${num(Math.exp(last.lo))}; ${num(Math.exp(last.hi))})`, k, k > 1 ? pct(cov / k) : '—', k > 1 ? pct(rej / k) : '—']; }); clear();
    }
    function update() {
      const t = tr(), n = N(), L0 = Math.log(t.or), k = ls.length, r = last; $('#o-a-o').textContent = fmt(t.a, 2); $('#o-b-o').textContent = fmt(t.b, 2); $('#o-n-o').textContent = n;
      const TK = [.01, .03, .1, .3, 1, 3, 10, 30, 100, 300, 1000], se = Math.sqrt(1 / (n * t.a) + 1 / (n * (1 - t.a)) + 1 / (n * t.b) + 1 / (n * (1 - t.b))), lo = Math.min(-.4, L0 - 4.2 * se), hi = Math.max(.4, L0 + 4.2 * se), tk = TK.filter(q => Math.log(q) >= lo && Math.log(q) <= hi), fk = q => q < 1 ? fmt(q, q < .1 ? 2 : 1) : String(q);
      if (tk.length < 3) [.5, .7, 1.5, 2, 5].forEach(q => { if (Math.log(q) >= lo && Math.log(q) <= hi) tk.push(q); });
      const axis = (s, X, B, T, lab) => { tk.forEach(q => { const x = X(Math.log(q)); seg(s, x, T, x, B, C.grid, 1); text(s, x, B + 17, fk(q)); }); text(s, (X(lo) + X(hi)) / 2, B + 35, lab); };
      {
        const host = $('#o-top'), W = width(host), H = 330, B = H - 44, T = 10, s = mkSvg(host, W, H, 'Доверительные интервалы отношения шансов'), X = lin(lo, hi, 14, W - 14); axis(s, X, B, T, 'Отношение шансов, логарифмическая шкала'); vline(s, X(0), T, B, C.white, '3 4', 1.5); vline(s, X(L0), T, B, Y3, '7 4', 2); const g = clip(s, 14, T, W - 14, B), st = (B - T - 8) / 25;
        hist.forEach((q, i) => { const y = T + 8 + i * st, ok = q.lo <= L0 && L0 <= q.hi, c = ok ? C.teal : C.pink, cur = i === hist.length - 1; seg(g, X(q.lo), y, X(q.hi), y, c, cur ? 5 : 2.5, '', cur ? 1 : .6); dot(g, X(q.l), y, cur ? 6 : 3.5, c, cur ? { stroke: '#fff', 'stroke-width': 2 } : null); });
      }
      {
        const host = $('#o-bot'), W = width(host), H = 200, B = 150, T = 12, s = mkSvg(host, W, H, 'Распределение оценок отношения шансов'), X = lin(lo, hi, 14, W - 14), h = bins(ls, lo, hi, 45), m = Math.max(...h.h, 1), Y = lin(0, m * 1.1, B, T); axis(s, X, B, T, k > 1 ? 'OR в ' + fmt(k, 0) + ' выборках' : 'Нажмите «+1000 выборок»');
        if (k > 1) h.h.forEach((c, i) => { if (c) E('rect', { x: X(lo + i * h.w) + .5, y: Y(c), width: Math.max(1, X(lo + h.w) - X(lo) - 1), height: B - Y(c), fill: C.blue, opacity: .65 }, s); }); vline(s, X(0), T, B, C.white, '3 4', 1.5); vline(s, X(L0), T, B, Y3, '7 4', 2);
      }
      $('#o-tab').innerHTML = `<table class="tb"><thead><tr><th>Группа</th><th>Купили</th><th>Нет</th><th>Доля</th><th>Шансы</th></tr></thead><tbody>${[['A', r.a], ['B', r.b]].map(q => `<tr><td>${q[0]}</td><td>${q[1]}</td><td>${n - q[1]}</td><td>${fmt(q[1] / n, 3)}</td><td>${n - q[1] ? num(q[1] / (n - q[1])) : '—'}</td></tr>`).join('')}</tbody></table>`;
      const p = 2 * (1 - Phi(Math.abs(r.l / r.se))), S = q => k > 1 ? pct(q / k) : '—';
      $('#o-m').innerHTML = mt([['Истинное OR', fmt(t.or, 2), 'известно только нам'], ['Отношение вероятностей', fmt(t.rr, 2), 'для сравнения'], ['OR выборки', num(Math.exp(r.l)), `${num(Math.exp(r.lo))}…${num(Math.exp(r.hi))}`], ['p-значение', pf(p), 'H₀: OR = 1'], ['Интервал накрыл OR', S(cov), 'из ' + fmt(k, 0)], ['Отклонили H₀', S(rej), t.a === t.b ? 'ложные тревоги' : 'мощность']]);
      let q = `<p><b>Последняя выборка:</b> OR = ${num(Math.exp(r.l))}, H₀ ${p < .05 ? 'отклоняется, интервал не содержит 1.' : 'не отклоняется, интервал содержит 1.'} ${t.a === t.b ? (p < .05 ? '<span class="r">Это ошибка I рода: шансы на самом деле равны.</span>' : 'Шансы действительно равны, решение верное.') : p < .05 ? '' : '<span class="r">Это ошибка II рода: различие есть, но выборка его не показала.</span>'}</p>`;
      q += t.a === t.b ? '<p>Вероятности равны, поэтому и OR, и отношение вероятностей равны 1.</p>' : Math.abs(Math.log(t.or / t.rr)) < .06 ? '<p>Событие редкое: OR почти совпадает с отношением вероятностей.</p>' : `<p>Шансы различаются в ${fmt(t.or, 2)} раза, а вероятности — в ${fmt(t.rr, 2)}. Подменять одно другим нельзя.</p>`; if (r.h) q += '<p class="k">В таблице есть нулевая ячейка, поэтому ко всем ячейкам добавлено по 0,5: иначе OR не посчитать.</p>'; $('#o-concl').innerHTML = q;
    }
    return { init, update };
  })();

  /* ================= 4. порог, ROC, цена ошибок ================= */
  scenes.th = (function () {
    const v = i => +$('#h-' + i).value;
    const mod = () => { const auc = v('q') / 100, pi = v('p') / 100, d = Math.SQRT2 * qn(auc), a = Math.log(pi / (1 - pi)); return { auc, pi, d, m0: a - d * d / 2, m1: a + d * d / 2 }; }, lo_ = p => Math.log(p / (1 - p));
    function at(m, t) { const z = lo_(t), fpr = 1 - Phi((z - m.m0) / m.d), tpr = 1 - Phi((z - m.m1) / m.d); return { fpr, tpr, tp: 1000 * m.pi * tpr, fn: 1000 * m.pi * (1 - tpr), fp: 1000 * (1 - m.pi) * fpr, tn: 1000 * (1 - m.pi) * (1 - fpr) }; }
    function calc() { const m = mod(), t = v('t') / 100, c = v('c'), e = at(m, t), R = {}; ['tp', 'fn', 'fp', 'tn'].forEach(k => { R[k] = Math.round(e[k]); }); const P = Math.round(1000 * m.pi); R.fn = P - R.tp; R.tn = 1000 - P - R.fp; const pr = R.tp + R.fp ? R.tp / (R.tp + R.fp) : NaN, rc = R.tp / P; return { m, t, c, e, R, P, acc: (R.tp + R.tn) / 1000, maj: Math.max(P, 1000 - P) / 1000, pr, rc, sp: R.tn / (1000 - P), f1: 2 * R.tp / (2 * R.tp + R.fp + R.fn), cost: R.fp + c * R.fn }; }
    const G = Array.from({ length: 99 }, (_, i) => (i + 1) / 100);
    function init() {
      on(['h-q', 'h-p', 'h-t', 'h-c'], 'input', () => update()); $('#h-0').onclick = () => { $('#h-q').value = 80; $('#h-p').value = 30; $('#h-t').value = 50; $('#h-c').value = 1; update(); }; $('#h-rare').onclick = () => { $('#h-p').value = 5; $('#h-t').value = 50; update(); }; $('#h-opt').onclick = () => { $('#h-t').value = Math.max(1, Math.round(100 / (1 + v('c')))); update(); };
      quiz('h', [
        ['Порог снизили. Что точно не уменьшится?', ['Точность (precision)', 'Полнота (recall)', 'Доля верных ответов (accuracy)'], 1, 'Модель чаще говорит «да», поэтому пропусков становится меньше или столько же. Точность обычно падает.'],
        ['Доля должников снизилась с 30% до 5%, а модель различает клиентов так же. Что будет с ROC-кривой?', ['Не изменится', 'Прижмётся к диагонали', 'Поднимется к углу (0; 1)'], 0, 'TPR и FPR считают отдельно внутри каждого класса, поэтому доля классов на кривую не влияет. А вот precision заметно упадёт.']
      ]);
      journal('h', ['AUC', 'Доля должников', 'Порог', 'TN', 'FP', 'FN', 'TP', 'Accuracy', 'Большинство', 'Precision', 'Recall', 'F1', 'c', 'Цена'], () => { const r = calc(); return [fmt(r.m.auc, 2), pct(r.m.pi, 0), fmt(r.t, 2), r.R.tn, r.R.fp, r.R.fn, r.R.tp, fmt(r.acc, 3), fmt(r.maj, 3), isFinite(r.pr) ? fmt(r.pr, 3) : '—', fmt(r.rc, 3), fmt(r.f1, 3), r.c, r.cost]; });
    }
    function update() {
      const r = calc(), m = r.m, zt = lo_(r.t); $('#h-q-o').textContent = fmt(m.auc, 2); $('#h-p-o').textContent = pct(m.pi, 0); $('#h-t-o').textContent = fmt(r.t, 2); $('#h-c-o').textContent = r.c;
      {
        const host = $('#h-top'), W = width(host), H = 280, B = H - 46, T = 24, s = mkSvg(host, W, H, 'Распределение вероятностей у двух классов'), lo = Math.max(-9, m.m0 - 3.2 * m.d), hi = Math.min(9, m.m1 + 3.2 * m.d), X = lin(lo, hi, 14, W - 14), f0 = z => (1 - m.pi) * phi((z - m.m0) / m.d) / m.d, f1 = z => m.pi * phi((z - m.m1) / m.d) / m.d, top = Math.max(f0(m.m0), f1(m.m1), ...G.map(p => 0)) * 1.12, Y = lin(0, top, B, T), z = Math.max(lo, Math.min(hi, zt));
        E('path', { d: area(f0, lo, z, X, Y), fill: C.blue, opacity: .25 }, s); E('path', { d: area(f0, z, hi, X, Y), fill: C.blue, opacity: .6 }, s); E('path', { d: area(f1, z, hi, X, Y), fill: C.pink, opacity: .3 }, s); E('path', { d: area(f1, lo, z, X, Y), fill: C.pink, opacity: .75 }, s); [[f0, C.blue], [f1, C.pink]].forEach(q => E('path', { d: path(q[0], lo, hi, X, Y), fill: 'none', stroke: q[1], 'stroke-width': 2.5 }, s)); vline(s, X(z), T - 8, B, '#fff', '6 4', 2.5); text(s, X(z), T - 12, 'порог ' + fmt(r.t, 2), C.white);
        let px = -99; [.01, .05, .1, .2, .3, .5, .7, .8, .9, .95, .99].forEach(p => { const x = X(lo_(p)); if (lo_(p) > lo && lo_(p) < hi && x - px > 34) { px = x; seg(s, x, B, x, B + 5, C.mute, 1); text(s, x, B + 18, fmt(p, 2)); } }); seg(s, 14, B, W - 14, B, C.mute, 1); text(s, W / 2, B + 37, 'Вероятность невозврата по модели');
      }
      {
        const host = $('#h-mid'), W = width(host), sd_ = Math.min(W - 70, 300), L = (W - sd_) / 2 + 20, T = 12, B = T + sd_ - 10, H = B + 44, R = L + sd_, s = mkSvg(host, W, H, 'ROC-кривая'), X = lin(0, 1, L, R), Y = lin(0, 1, B, T); axisY(s, Y, L, PT, t2, 'TPR', R, R); axisX(s, X, B, PT, t2, 'FPR: доля ложных тревог', T); seg(s, X(0), Y(0), X(1), Y(1), C.mute, 1.5, '5 4'); let p = `M${X(0)} ${Y(0)}`; for (let i = 0; i <= 160; i++) { const z = m.m1 + m.d * 4.5 - (m.m1 - m.m0 + 9 * m.d) * i / 160; p += `L${X(1 - Phi((z - m.m0) / m.d)).toFixed(1)} ${Y(1 - Phi((z - m.m1) / m.d)).toFixed(1)}`; } E('path', { d: p + `L${X(1)} ${Y(1)}`, fill: 'none', stroke: C.teal, 'stroke-width': 3 }, s); dot(s, X(r.e.fpr), Y(r.e.tpr), 8, '#fff', { stroke: C.violet, 'stroke-width': 3 });
      }
      const cs = G.map(t => { const e = at(m, t); return e.fp + r.c * e.fn; }), bi = cs.indexOf(Math.min(...cs));
      {
        const host = $('#h-bot'), W = width(host), H = 230, B = H - 46, T = 14, L = 56, R = W - 14, top = Math.max(...cs) * 1.05, s = mkSvg(host, W, H, 'Цена ошибок при разных порогах'), X = lin(0, 1, L, R), Y = lin(0, top, B, T); axisY(s, Y, L, niceTicks(0, top, 4), t => fmt(t, 0), '', R, R); axisX(s, X, B, PT, t2, 'Порог', T); let p = ''; cs.forEach((c, i) => { p += (i ? 'L' : 'M') + X(G[i]).toFixed(1) + ' ' + Y(c).toFixed(1); }); E('path', { d: p, fill: 'none', stroke: Y3, 'stroke-width': 3 }, s); vline(s, X(1 / (1 + r.c)), T, B, C.teal, '6 4', 2); dot(s, X(r.t), Y(r.cost), 7, '#fff', { stroke: C.violet, 'stroke-width': 3 });
      }
      const cell = (k, n, tot, ok) => `<td style="text-align:center;background:rgba(${ok ? '0,229,192' : '255,79,145'},${(.1 + .55 * n / tot).toFixed(2)})"><span style="color:#D3E1F7">${k}</span><br><b style="font-size:20px;color:#fff">${n}</b></td>`;
      $('#h-tab').innerHTML = `<table class="tb"><thead><tr><th></th><th style="text-align:center">Прогноз 0</th><th style="text-align:center">Прогноз 1</th></tr></thead><tbody><tr><td>Факт 0,<br>вернул</td>${cell('TN', r.R.tn, 1000 - r.P, 1)}${cell('FP', r.R.fp, 1000 - r.P, 0)}</tr><tr><td>Факт 1,<br>не вернул</td>${cell('FN', r.R.fn, r.P, 0)}${cell('TP', r.R.tp, r.P, 1)}</tr></tbody></table>`;
      $('#h-m').innerHTML = mt([['Accuracy', fmt(r.acc, 3), 'правило большинства ' + fmt(r.maj, 3)], ['Precision', isFinite(r.pr) ? fmt(r.pr, 3) : '—', isFinite(r.pr) ? '' : 'прогнозов «не вернёт» нет'], ['Recall (TPR)', fmt(r.rc, 3), 'FPR ' + fmt(1 - r.sp, 3)], ['F1', fmt(r.f1, 3)], ['Цена ошибок', r.cost, `FP + ${r.c} · FN`], ['Выгодный порог', fmt(1 / (1 + r.c), 2), '1 / (1 + c)']]);
      let t = r.acc <= r.maj + .002 ? `<p><b class="r">Accuracy не лучше правила большинства</b> (${fmt(r.maj, 3)}). По ней пользы от модели не видно, хотя AUC равен ${fmt(m.auc, 2)}: смотрите на полноту и точность.</p>` : `<p>Accuracy ${fmt(r.acc, 3)} против ${fmt(r.maj, 3)} у правила большинства.</p>`;
      t += `<p>Модель нашла ${r.R.tp} из ${r.P} должников и ошибочно отказала бы ${r.R.fp} надёжным клиентам.</p>`; t += r.cost <= cs[bi] * 1.03 + 1 ? '<p><b class="g">Порог близок к самому дешёвому.</b></p>' : `<p>При цене пропуска ${r.c} ошибки обходятся в ${r.cost}, а могли бы в ${fmt(cs[bi], 0)}.</p>`; $('#h-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 5. обучающая и тестовая ================= */
  scenes.tt = (function () {
    const NS = [30, 50, 80, 100, 150, 200, 300, 500], NT = 400, BST = .725; let tr = [], te = [], curve = null; const v = i => +$('#t-' + i).value, N = () => NS[v('n')];
    function run(n, K) {
      const mk = m => { const X = [], y = []; for (let i = 0; i < m; i++) { const x = Array.from({ length: 2 + K }, gauss); X.push(x); y.push(rnd() < sig(x[0] + x[1]) ? 1 : 0); } return { X, y }; }, A = mk(n), B = mk(NT), M = logit(A.X, A.y, .05), acc = D => { let c = 0; for (let i = 0; i < D.y.length; i++) { let z = M.b[0]; const x = D.X[i]; for (let j = 0; j < x.length; j++) z += M.b[j + 1] * x[j]; if ((z >= 0 ? 1 : 0) === D.y[i]) c++; } return c / D.y.length; }; return [acc(A), acc(B)];
    }
    const add = k => { times(k, () => { const r = run(N(), v('k')); tr.push(r[0]); te.push(r[1]); }); update(); }, clear = () => { tr = []; te = []; curve = null; };
    function init() {
      on(['t-n', 't-k'], 'input', () => { const keep = curve && curve.n === N() ? curve : null; clear(); curve = keep; add(1); }); $('#t-1').onclick = () => add(1); $('#t-200').onclick = () => add(200); $('#t-cur').onclick = () => { const n = N(); curve = { n, p: [0, 2, 5, 10, 15, 20].map(K => { let a = 0, b = 0; times(60, () => { const r = run(n, K); a += r[0]; b += r[1]; }); return [K, a / 60, b / 60]; }) }; update(); }; $('#t-0').onclick = () => { $('#t-n').value = 1; $('#t-k').value = 0; clear(); add(1); };
      quiz('t', [
        ['К двум полезным факторам добавили 20 случайных. Что будет с accuracy на обучающей выборке?', ['Упадёт', 'Вырастет', 'Не изменится'], 1, 'Модель подгоняется под случайности обучающих данных. На тестовой выборке эти «находки» не работают, и accuracy там падает.'],
        ['Как честнее всего уменьшить переобучение, не меняя факторов?', ['Собрать больше наблюдений', 'Проверять модель на обучающей выборке', 'Повысить порог'], 0, 'С ростом n случайные совпадения сглаживаются, и две кривые сближаются.']
      ]);
      journal('t', ['n обучающей', 'Лишних факторов', 'Повторений', 'Обучающая, среднее', 'Тестовая, среднее', 'Разрыв', 'Размах тестовой'], () => { const k = tr.length, a = mean(tr), b = mean(te); return [N(), v('k'), k, fmt(a, 3), fmt(b, 3), sg((a - b) * 100, 1) + ' п. п.', fmt(Math.min(...te), 2) + '–' + fmt(Math.max(...te), 2)]; }); clear(); const r = run(N(), v('k')); tr.push(r[0]); te.push(r[1]);
    }
    function update() {
      const n = N(), K = v('k'), k = tr.length, a = mean(tr), b = mean(te); $('#t-n-o').textContent = n; $('#t-k-o').textContent = K;
      {
        const host = $('#t-top'), W = width(host), H = 330, s = mkSvg(host, W, H, 'Accuracy на обучающей и тестовой выборках'), X = lin(.45, 1.01, 14, W - 14); [[tr, C.blue, 'Обучающая', a], [te, C.violet, 'Тестовая', b]].forEach((q, i) => {
          const T = 26 + i * 158, B = T + 104, h = bins(q[0], .45, 1.01, 40), m = Math.max(...h.h, 1); h.h.forEach((c, j) => { if (c) { const y = B - c / m * (B - T - 6); E('rect', { x: X(.45 + j * h.w) + .5, y, width: Math.max(1, X(.45 + h.w) - X(.45) - 1), height: B - y, fill: q[1], opacity: .8 }, s); } }); seg(s, 14, B, W - 14, B, C.mute, 1); vline(s, X(BST), T, B, Y3, '6 4', 2); vline(s, X(q[3]), T, B, '#fff', '', 2); [.5, .6, .7, .8, .9, 1].forEach(t => text(s, X(t), B + 17, fmt(t, 1))); text(s, 14, T - 10, `${q[2]}: среднее ${fmt(q[3], 3)}`, C.white, 'start', 13);
        });
      }
      {
        const host = $('#t-bot'), W = width(host), H = 270, B = H - 46, T = 14, L = 50, R = W - 14, s = mkSvg(host, W, H, 'Accuracy в зависимости от числа лишних факторов'), X = lin(-.5, 20.5, L, R), Y = lin(.55, 1, B, T); axisY(s, Y, L, [.6, .7, .8, .9, 1], t => fmt(t, 1), 'Accuracy', R, R); axisX(s, X, B, [0, 2, 5, 10, 15, 20], t => t, 'Число лишних факторов', T); seg(s, L, Y(BST), R, Y(BST), Y3, 2, '6 4');
        if (curve) [[1, C.blue], [2, C.violet]].forEach(q => { E('path', { d: curve.p.map((p, i) => (i ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[q[0]])).join(''), fill: 'none', stroke: q[1], 'stroke-width': 3 }, s); curve.p.forEach(p => dot(s, X(p[0]), Y(p[q[0]]), 5, q[1])); }); else text(s, (L + R) / 2, (T + B) / 2 + 26, 'Нажмите «Построить кривую»', C.white, 'middle', 14); dot(s, X(K), Y(Math.max(.55, a)), 6, '#fff', { stroke: C.blue, 'stroke-width': 3 }); dot(s, X(K), Y(Math.max(.55, b)), 6, '#fff', { stroke: C.violet, 'stroke-width': 3 });
      }
      const mn = Math.round(n / 2);
      $('#t-m').innerHTML = mt([['Обучающая', fmt(a, 3), k > 1 ? 'среднее из ' + fmt(k, 0) : 'одна выборка'], ['Тестовая', fmt(b, 3), 'новые ' + NT + ' клиентов'], ['Разрыв', sg((a - b) * 100, 1) + ' п. п.', 'обучающая минус тестовая'], ['Потолок', fmt(BST, 3), 'если знать истинную модель'], ['Случаев на фактор', fmt(mn / (2 + K), 1), 'меньший класс ≈ ' + mn], ['Размах тестовой', k > 1 ? fmt(Math.min(...te), 2) + '–' + fmt(Math.max(...te), 2) : '—']]);
      const g = (a - b) * 100; let t = k < 30 ? '<p>Пока мало повторений: проведите 200, чтобы увидеть закономерность, а не случай.</p>' : g > 6 ? `<p><b class="r">Переобучение.</b> На обучающей выборке ${fmt(a, 3)}, на новых клиентах ${fmt(b, 3)}. Модель выучила случайности: на один фактор приходится ${fmt(mn / (2 + K), 1)} случая меньшего класса.</p>` : g > 2.5 ? '<p><b>Разрыв заметен, но невелик.</b> Обучающая выборка немного завышает качество.</p>' : '<p><b class="g">Переобучения почти нет.</b> Оценки на обучающей и тестовой выборках близки.</p>';
      if (a > BST + .02 && k >= 30) t += `<p>Обучающая оценка выше потолка ${fmt(BST, 3)}. Так хорошо не предсказывает даже истинная модель, значит, числу верить нельзя.</p>`; $('#t-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ---------- запуск ---------- */
  const ORDER = ['sg', 'ml', 'or', 'th', 'tt'];
  let cur = 'sg';
  function go(k) { cur = k; try { history.replaceState(null, '', '#scene=' + k); } catch (e) { } $$('.stab').forEach(b => { const o = b.dataset.sc === k; b.classList.toggle('on', o); b.setAttribute('aria-selected', o); }); $$('.scene').forEach(s => s.classList.toggle('on', s.id === 'sc-' + k)); scenes[k].update(); }
  document.addEventListener('DOMContentLoaded', () => {
    tipInit(); ORDER.forEach(k => scenes[k].init()); $$('.stab').forEach(b => { b.onclick = () => go(b.dataset.sc); });
    const h = new URLSearchParams(location.hash.slice(1)).get('scene'); go(ORDER.includes(h) ? h : 'sg');
    let rt, w0 = innerWidth; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== w0) { w0 = innerWidth; scenes[cur].update(); } }, 150); });
  });
})();
