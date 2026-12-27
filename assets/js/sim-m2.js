/* Симулятор M2: ЦПТ, доверительный интервал, проверка гипотезы, ANOVA с одним и двумя факторами. Без ключей и персональных данных. */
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
  SIM.m2 = { Fsf, Fcrit, Tcrit, Phi, qn, Fpdf };

  /* ---------- совокупности ---------- */
  const Q = Array.from({ length: 4000 }, (_, i) => (i + .5) / 4000), qnT = Q.map(qn);
  const POP = [
    { k: 'kzp', l: 'Население районов и городов РК, тыс. чел.', u: 'тыс. чел.', d: 1, f: 'с длинным хвостом вправо', src: r => r.population / 1000 },
    { k: 'kzc', l: 'Доля детей 0–14 лет в районах РК, %', u: '%', d: 1, f: 'реальные данные районов', src: r => r.share_0_14_pct },
    { k: 'nor', l: 'Рост, см: нормальное (условно)', u: 'см', d: 1, f: 'нормальное', v: qnT.map(z => 170 + 8 * z) },
    { k: 'uni', l: 'Ожидание автобуса, мин: равномерное (условно)', u: 'мин', d: 2, f: 'равномерное', v: Q.map(p => 20 * p) },
    { k: 'exp', l: 'Время между звонками, мин: показательное (условно)', u: 'мин', d: 2, f: 'сильно скошенное', v: Q.map(p => -5 * Math.log(1 - p)) },
    { k: 'bi', l: 'Чек в кафе, тг: два пика (условно)', u: 'тг', d: 0, f: 'с двумя пиками', v: qnT.map((z, i) => i % 2 ? 1500 + 250 * z : 4500 + 500 * z) },
    { k: 'bin', l: 'Покупка: 1 — да, 0 — нет, доля 10% (условно)', u: '', d: 3, f: 'из нулей и единиц', v: Q.map(p => p > .9 ? 1 : 0), bin: 1 }
  ];
  function prep(p) { p.mu = mean(p.v); p.sg = Math.sqrt(mean(p.v.map(x => (x - p.mu) ** 2))); p.min = Math.min(...p.v); p.max = Math.max(...p.v); const e = (p.max - p.min) * .03; p.lo = p.bin ? -.06 : Math.max(p.min >= 0 ? 0 : -1e9, p.min - e); p.hi = p.bin ? 1.06 : p.max + e; }
  const draw = (p, n) => { const a = new Array(n); for (let i = 0; i < n; i++) a[i] = p.v[Math.floor(rnd() * p.v.length)]; return a; };
  const avail = () => POP.filter(p => p.v);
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

  const scenes = {};

  /* ================= 1. ЦПТ ================= */
  scenes.clt = (function () {
    const NS = [1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 400]; let ms = [], last = null;
    const P = () => POP.find(p => p.k === $('#c-pop').value), N = () => NS[+$('#c-n').value];
    const add = k => { const p = P(), n = N(); times(k, () => { last = draw(p, n); ms.push(mean(last)); }); update(); };
    const reset = () => { ms = []; last = null; update(); };
    function skewOf(a) { const m = mean(a), s = Math.sqrt(mean(a.map(v => (v - m) ** 2))); return s ? mean(a.map(v => ((v - m) / s) ** 3)) : 0; }
    function init() {
      avail().forEach(p => $('#c-pop').add(new Option(p.l, p.k)));
      on(['c-pop'], 'change', reset); on(['c-n'], 'input', reset); on(['c-zoom'], 'change', () => update());
      $('#c-1').onclick = () => add(1); $('#c-100').onclick = () => add(100); $('#c-1000').onclick = () => add(1000); $('#c-0').onclick = reset;
      quiz('c', [
        ['Объём выборки увеличили с 10 до 40. Как изменится разброс выборочных средних?', ['Уменьшится в 4 раза', 'Уменьшится в 2 раза', 'Не изменится, ведь совокупность та же'], 1, 'Стандартная ошибка равна σ / √n. При росте n в 4 раза она уменьшается в √4 = 2 раза.'],
        ['Население районов распределено с длинным хвостом. Что приблизится к нормальному распределению, если брать большие выборки?', ['Распределение населения районов', 'Значения внутри одной большой выборки', 'Распределение средних многих выборок'], 2, 'Сама совокупность не меняется, и большая выборка повторяет её форму. Нормальным становится распределение средних.']
      ]);
      journal('c', ['Совокупность', 'n', 'Выборок', 'μ', 'Средняя средних', 'σ/√n', 'Разброс средних', 'Асимметрия'], () => { const p = P(), n = N(); return [p.l.split(':')[0].split(',')[0], n, ms.length, fmt(p.mu, p.d), ms.length ? fmt(mean(ms), p.d) : '—', fmt(p.sg / Math.sqrt(n), 2), ms.length > 1 ? fmt(sd(ms), 2) : '—', ms.length > 30 ? fmt(skewOf(ms), 2) : '—']; });
    }
    function update() {
      const p = P(), n = N(), se = p.sg / Math.sqrt(n), zoom = $('#c-zoom').checked; $('#c-n-o').textContent = n;
      const W = width($('#c-top')), L = 14, R = W - 14;
      { // совокупность
        const H = 190, B = 150, T = 34, s = mkSvg($('#c-top'), W, H, 'Гистограмма совокупности и точки последней выборки'), X = lin(p.lo, p.hi, L, R), b = p.bin ? bins(p.v, -.06, 1.06, 28) : bins(p.v, p.lo, p.hi, 45), mx = Math.max(...b.dens);
        b.dens.forEach((d, i) => { if (d) E('rect', { x: X(p.lo + i * b.w) + .5, y: B - d / mx * (B - T), width: Math.max(1, X(b.w) - X(0) - 1), height: d / mx * (B - T), fill: C.mute, opacity: .45 }, s); });
        axisX(s, X, B, p.bin ? [0, 1] : niceTicks(p.lo, p.hi, W < 480 ? 5 : 8), v => fmt(v, 0), '', T);
        vline(s, X(p.mu), T - 8, B, C.teal); text(s, X(p.mu), T - 14, 'μ = ' + fmt(p.mu, p.d), C.teal, X(p.mu) < 60 ? 'start' : 'middle');
        if (last) { const r = n > 60 ? 2.5 : 4; last.forEach((v, i) => E('circle', { cx: X(v), cy: B - 8 - (i * 37 % 40), r, fill: C.blue, stroke: '#061B40', 'stroke-width': .7 }, s)); const xb = X(mean(last)); E('path', { d: `M${xb} ${B + 22}l-7 11h14z`, fill: C.pink }, s); text(s, xb + (xb > W - 150 ? -12 : 12), B + 34, 'средняя выборки ' + fmt(mean(last), p.d), C.pink, xb > W - 150 ? 'end' : 'start'); }
      }
      { // средние
        const H = 250, B = 205, T = 26, s = mkSvg($('#c-bot'), W, H, 'Гистограмма выборочных средних'), lo = zoom ? p.mu - 4.5 * se : p.lo, hi = zoom ? p.mu + 4.5 * se : p.hi, X = lin(lo, hi, L, R);
        let b, l0 = lo; if (p.bin) { const st = Math.max(1, Math.round((hi - lo) * n / 45)) / n; const k0 = Math.floor(lo / st) - 1; l0 = (k0 - .5) * st + (Math.round(st * n) - 1) / 2 / n; const B2 = Math.ceil((hi - l0) / st); b = bins(ms, l0, l0 + B2 * st, B2); } else b = bins(ms, lo, hi, zoom ? 45 : 90);
        const pk = phi(0) / se, mx = Math.max(pk, ...b.dens), Y = v => B - v / mx * (B - T);
        b.dens.forEach((d, i) => { const x = l0 + i * b.w; if (d && x + b.w / 2 > lo && x + b.w / 2 < hi) E('rect', { x: X(x) + .4, y: Y(d), width: Math.max(1, X(b.w) - X(0) - .8), height: B - Y(d), fill: C.blue, opacity: .85 }, s); });
        E('path', { d: path(x => phi((x - p.mu) / se) / se, lo, hi, X, Y, 400), fill: 'none', stroke: C.teal, 'stroke-width': 2 }, s);
        axisX(s, X, B, niceTicks(lo, hi, W < 480 ? 5 : 8), v => fmt(v, zoom ? Math.max(0, Math.min(3, Math.ceil(-Math.log10(se)) + 1)) : p.bin ? 1 : 0), W < 480 ? '' : 'средняя выборки' + (p.u ? ', ' + p.u : ''), T);
        text(s, R, T - 10, 'кривая: нормальная с разбросом σ/√n', C.teal, 'end', 11);
        if (last) { const xb = X(mean(last)); if (xb > L && xb < R) E('path', { d: `M${xb} ${B}l-6 -10h12z`, fill: C.pink }, s); }
        if (!ms.length) text(s, W / 2, B - 60, 'Возьмите первую выборку', C.white, 'middle', 14);
      }
      const k = ms.length > 1 ? sd(ms) : NaN, sk = ms.length >= 100 ? skewOf(ms) : NaN;
      $('#c-m').innerHTML = mt([['Взято выборок', fmt(ms.length, 0), 'объём каждой: ' + n], ['σ совокупности', fmt(p.sg, 2)], ['Средняя совокупности μ', fmt(p.mu, p.d)], ['Средняя выборочных средних', ms.length ? fmt(mean(ms), p.d) : '—'], ['Стандартная ошибка σ/√n', fmt(se, 2), 'по формуле'], ['Разброс средних', fmt(k, 2), 'по выборкам'], ['Асимметрия средних', fmt(sk, 2), '0 у нормального']]);
      const a = Math.abs(sk);
      $('#c-concl').innerHTML = `<p><b>Что видно.</b> Совокупность: ${p.f}.</p>` + (ms.length < 100 ? '<p>Возьмите хотя бы 100 выборок, чтобы увидеть форму распределения средних.</p>' :
        `<p>${n === 1 ? 'При n = 1 средняя — это само значение, поэтому распределение средних повторяет совокупность.' : a < .2 ? 'Распределение средних почти симметрично' + (n >= (p.k === 'bi' ? 20 : 5) || p.k === 'nor' ? ' и близко к нормальной кривой.' : ', но при таком малом n его форма ещё может отличаться от нормальной.') : a < .6 ? 'Распределение средних ещё немного скошено, как и совокупность. Увеличьте n.' : 'Распределение средних заметно скошено: для нормального приближения n пока мало.'}</p><p>Разброс средних ${fmt(k, 2)}, по формуле σ/√n получается ${fmt(se, 2)}.</p>`);
    }
    return { init, update };
  })();

  /* ================= 2. ДИ ================= */
  scenes.ci = (function () {
    const NS = [3, 5, 7, 10, 20, 30, 50, 100]; let L100 = [], cnt = 0, hit = 0, wsum = 0;
    const P = () => POP.find(p => p.k === $('#i-pop').value), N = () => NS[+$('#i-n').value], cl = () => +$('#i-cl').value, me = () => $('#i-me').value;
    const mult = () => me() === 't' ? Tcrit(1 - cl(), N() - 1) : qn(1 - (1 - cl()) / 2);
    const reset = () => { L100 = []; cnt = hit = wsum = 0; update(); };
    function add(k) { const p = P(), n = N(), q = mult(), z = me() === 'z'; times(k, () => { const a = draw(p, n), m = mean(a), d = q * (z ? p.sg : sd(a)) / Math.sqrt(n), ok = Math.abs(m - p.mu) <= d; cnt++; if (ok) hit++; wsum += 2 * d; L100.push([m, d, ok]); if (L100.length > 100) L100.shift(); }); update(); }
    function init() {
      avail().filter(p => !p.bin).forEach(p => $('#i-pop').add(new Option(p.l, p.k))); $('#i-pop').value = 'nor';
      on(['i-pop', 'i-cl', 'i-me'], 'change', reset); on(['i-n'], 'input', reset);
      $('#i-1').onclick = () => add(1); $('#i-100').onclick = () => add(100); $('#i-5000').onclick = () => add(5000); $('#i-0').onclick = reset;
      quiz('i', [
        ['Доверительную вероятность подняли с 95% до 99%. Что станет с интервалом?', ['Станет шире', 'Станет уже, ведь он надёжнее', 'Не изменится, если n прежний'], 0, 'За большую надёжность платим точностью: критическое значение растёт, интервал расширяется.'],
        ['По выборке построен 95-процентный интервал для среднего чека: от 4200 до 4800 тг. Как его понимать?', ['95% чеков лежат от 4200 до 4800 тг', 'Он построен способом, который накрывает μ примерно в 95% выборок', 'В 95% новых выборок средняя попадёт в эти границы'], 1, 'Доверительная вероятность описывает способ построения. Конкретный интервал либо накрыл μ, либо нет, и мы этого не знаем.']
      ]);
      journal('i', ['Совокупность', 'n', 'Доверие', 'Расчёт', 'Интервалов', 'Накрыли μ', 'Средняя ширина'], () => [P().l.split(':')[0].split(',')[0], N(), pct(cl(), 0), { t: 's и t', zs: 's и z', z: 'σ и z' }[me()], cnt, cnt ? pct(hit / cnt) : '—', cnt ? fmt(wsum / cnt, 2) : '—']);
    }
    function update() {
      const p = P(), n = N(), q = mult(); $('#i-n-o').textContent = n;
      const W = width($('#i-ch')), rows = Math.max(1, L100.length), st = rows <= 20 ? 14 : 4.6, T = 30, B = T + Math.max(200, 100 * 4.6), H = B + 26, s = mkSvg($('#i-ch'), W, H, 'Доверительные интервалы и средняя совокупности'), half = Math.max(1.9 * q * p.sg / Math.sqrt(n), .01), lo = p.mu - half, hi = p.mu + half, X = lin(lo, hi, 14, W - 14), cx = v => Math.max(8, Math.min(W - 8, X(v)));
      axisX(s, X, B, niceTicks(lo, hi, W < 480 ? 5 : 8), v => fmt(v, half > 20 ? 0 : 1), '', T);
      L100.forEach((r, i) => { const y = T + 6 + i * st, c = r[2] ? C.teal : C.pink; E('line', { x1: cx(r[0] - r[1]), x2: cx(r[0] + r[1]), y1: y, y2: y, stroke: c, 'stroke-width': rows <= 20 ? 4 : r[2] ? 1.8 : 2.8, opacity: r[2] ? .75 : 1 }, s); if (X(r[0]) > 8 && X(r[0]) < W - 8) E('circle', { cx: X(r[0]), cy: y, r: rows <= 20 ? 4 : 1.7, fill: C.white }, s); });
      vline(s, X(p.mu), T - 4, B, C.white, '5 4'); text(s, X(p.mu), T - 11, 'μ = ' + fmt(p.mu, p.d), C.white);
      if (!cnt) text(s, W / 2, T + 90, 'Постройте первый интервал', C.white, 'middle', 14);
      const cov = hit / cnt, l = L100[L100.length - 1], miss = L100.filter(r => !r[2]).length;
      $('#i-m').innerHTML = mt([['Построено интервалов', fmt(cnt, 0)], ['Накрыли μ', cnt ? pct(cov) : '—', 'обещано ' + pct(cl(), 0)], ['Промахов в последних ' + (L100.length || 100), cnt ? fmt(miss, 0) : '—'], ['Средняя ширина', cnt ? fmt(wsum / cnt, 2) : '—', p.u], ['Критическое значение', fmt(q, 3), me() === 't' ? 't, df = ' + (n - 1) : 'z'], ['Последний интервал', l ? `${fmt(l[0] - l[1], p.d)} … ${fmt(l[0] + l[1], p.d)}` : '—', l ? (l[2] ? 'накрыл μ' : 'промахнулся') : '']]);
      const er = cnt ? 2.6 * Math.sqrt(cl() * (1 - cl()) / cnt) : 0, dv = cov - cl();
      let t; if (cnt < 1000) t = '<p>Чтобы оценить надёжность способа, нужно много интервалов: добавьте 5000. На сотне доля накрытий сильно колеблется случайно.</p>';
      else if (dv < -Math.max(er, .005)) t = `<p>Накрытий меньше обещанного: ${pct(cov)} вместо ${pct(cl(), 0)}.</p><p>${me() === 'zs' ? 'Критическое значение z не учитывает, что σ оценена по малой выборке. Интервалы слишком узкие, нужно t-распределение.' : ''}${p.k !== 'nor' ? ' Совокупность не нормальная, а n мало: распределение средних ещё не стало нормальным.' : ''}</p>`;
      else if (dv > Math.max(er, .005)) t = `<p>Накрытий немного больше обещанного: ${pct(cov)}. При таком n и такой форме совокупности интервал получается с запасом.</p>`;
      else t = `<p>Способ работает как обещано: накрытий ${pct(cov)} при доверительной вероятности ${pct(cl(), 0)}.</p>`;
      $('#i-concl').innerHTML = '<p><b>Что видно.</b> Интервалы меняются от выборки к выборке, а μ стоит на месте.</p>' + t;
    }
    return { init, update };
  })();

  /* ================= 3. гипотеза ================= */
  scenes.ht = (function () {
    const M0 = 5000; let ps = [], rej = 0, last = null;
    const v = id => +$('#h-' + id).value;
    function par() { const d = v('d'), s = v('s'), n = v('n'), a = v('a'), two = v('t') === 2, se = s / Math.sqrt(n), z = qn(1 - (two ? a / 2 : a)), l = d / se, up = Phi(l - z), dn = two ? Phi(-l - z) : 0; return { d, s, n, a, two, se, z, l, pow: up + dn }; }
    const pv = (z, two) => two ? 2 * Phi(-Math.abs(z)) : Phi(-z);
    const reset = () => { ps = []; rej = 0; last = null; update(); };
    function add(k) { const q = par(); times(k, () => { const z = q.l + gauss(), p = pv(z, q.two); ps.push(p); if (p < q.a) rej++; last = { z, p, x: M0 + z * q.se }; }); update(); }
    function init() {
      on(['h-d', 'h-s', 'h-n'], 'input', reset); on(['h-a', 'h-t'], 'change', reset);
      $('#h-1').onclick = () => add(1); $('#h-1000').onclick = () => add(1000); $('#h-0').onclick = reset; $('#h-null').onclick = () => { $('#h-d').value = 0; reset(); };
      quiz('h', [
        ['H₀ верна, α = 0,05. Провели 1000 исследований. Сколько из них примерно отклонят H₀?', ['Ни одного, ведь H₀ верна', 'Около 50', 'Около 950'], 1, 'α — это и есть доля ложных тревог при верной H₀: 0,05 · 1000 = 50. Проверьте кнопкой «Сделать H₀ верной».'],
        ['Число покупателей увеличили вдвое, остальное не меняли. Что произойдёт, если эффект есть?', ['Мощность вырастет, α останется прежним', 'Мощность вырастет, α уменьшится', 'Обе вероятности останутся прежними'], 0, 'α назначает исследователь. С ростом n средняя выборки точнее, поэтому тот же эффект заметить легче.']
      ]);
      journal('h', ['Изменение', 'σ', 'n', 'α', 'H₁', 'Мощность', 'β', 'Исследований', 'Отклонили H₀'], () => { const q = par(); return [fmt(q.d, 0), q.s, q.n, fmt(q.a, 2), q.two ? '≠' : '>', q.d ? pct(q.pow) : '—', q.d ? pct(1 - q.pow) : '—', ps.length, ps.length ? pct(rej / ps.length) : '—']; });
    }
    function update() {
      const q = par(), H1 = q.d !== 0, real = H1 && (q.two || q.d > 0);
      $('#h-d-o').textContent = (q.d > 0 ? '+' : '') + fmt(q.d, 0); $('#h-s-o').textContent = fmt(q.s, 0); $('#h-n-o').textContent = q.n;
      $('#h-leg').innerHTML = '<span style="color:#fff">Белая кривая</span> — если H₀ верна. ' + (H1 ? '<span style="color:var(--blue)">Синяя</span> — как на самом деле. <span class="r">Розовое</span> — α, <span style="color:#B5AAFF">фиолетовое</span> — β, <span class="g">бирюзовое</span> — мощность.' : '<span class="r">Розовое</span> — α, ложные тревоги.');
      {
        const host = $('#h-top'), W = width(host), H = 250, B = 205, T = 34, s = mkSvg(host, W, H, 'Распределения средней выборки при верной H₀ и на самом деле'), lo = M0 - 1400, hi = M0 + 1400, X = lin(lo, hi, 14, W - 14), Y = y => B - y * (B - T), f0 = x => Math.exp(-(((x - M0) / q.se) ** 2) / 2), f1 = x => Math.exp(-(((x - M0 - q.d) / q.se) ** 2) / 2), cR = M0 + q.z * q.se, cL = q.two ? M0 - q.z * q.se : lo, cl = x => Math.max(lo, Math.min(hi, x));
        if (H1) { E('path', { d: area(f1, cl(cL), cl(cR), X, Y), fill: C.violet, opacity: .4 }, s); E('path', { d: area(f1, cl(cR), hi, X, Y), fill: C.teal, opacity: .42 }, s); if (q.two) E('path', { d: area(f1, lo, cl(cL), X, Y), fill: C.teal, opacity: .42 }, s); }
        E('path', { d: area(f0, cl(cR), hi, X, Y), fill: C.pink, opacity: .85 }, s); if (q.two) E('path', { d: area(f0, lo, cl(cL), X, Y), fill: C.pink, opacity: .85 }, s);
        if (H1) E('path', { d: path(f1, lo, hi, X, Y, 500), fill: 'none', stroke: C.blue, 'stroke-width': 2 }, s);
        E('path', { d: path(f0, lo, hi, X, Y, 500), fill: 'none', stroke: C.white, 'stroke-width': 2 }, s);
        [q.two ? cL : null, cR].forEach(c => { if (c != null && c > lo && c < hi) { vline(s, X(c), T - 6, B, C.pink, '5 4', 1.5); text(s, X(c), T - 12, fmt(c, 0), C.pink, 'middle', 11); } });
        axisX(s, X, B, niceTicks(lo, hi, W < 480 ? 4 : 7), x => fmt(x, 0), W < 480 ? '' : 'средний чек в выборке, тг', T);
        if (last && last.x > lo && last.x < hi) E('path', { d: `M${X(last.x)} ${B}l-7 -12h14z`, fill: '#FFD166' }, s);
      }
      {
        const host = $('#h-bot'), W = width(host), H = 210, B = 165, T = 24, L = 42, s = mkSvg(host, W, H, 'Гистограмма p-значений'), X = lin(0, 1, L, W - 14), a = new Array(20).fill(0), r = new Array(20).fill(0);
        ps.forEach(p => { const k = Math.min(19, Math.floor(p * 20)); (p < q.a ? r : a)[k]++; });
        const mx = Math.max(5, ...a.map((c, i) => c + r[i])), Y = c => B - c / mx * (B - T), w = X(.05) - X(0);
        axisY(s, Y, L, niceTicks(0, mx, 4).filter(t => t % 1 === 0), t => fmt(t, 0), '', W - 14, W - 14);
        a.forEach((c, i) => { E('rect', { x: X(i / 20) + 1, y: Y(r[i]), width: w - 2, height: B - Y(r[i]), fill: C.pink }, s); E('rect', { x: X(i / 20) + 1, y: Y(c + r[i]), width: w - 2, height: Y(r[i]) - Y(c + r[i]), fill: C.blue, opacity: .75 }, s); });
        axisX(s, X, B, [0, .2, .4, .6, .8, 1], x => fmt(x, 1), 'p-значение', T);
        vline(s, X(q.a), T - 6, B, C.white, '4 4', 1.5); text(s, X(q.a) + 6, T, 'α = ' + fmt(q.a, 2), C.white, 'start', 11);
        if (!ps.length) text(s, W / 2, B - 60, 'Проведите исследование', C.white, 'middle', 14);
      }
      const need = real ? Math.ceil(((q.z + qn(.8)) * q.s / q.d) ** 2) : null;
      $('#h-m').innerHTML = mt([['Мощность 1 − β', H1 ? pct(q.pow) : '—', H1 ? 'вероятность заметить эффект' : 'эффекта нет'], ['Ошибка II рода β', H1 ? pct(1 - q.pow) : '—', 'пропустить эффект'], ['Ошибка I рода α', pct(q.a, 0), 'ложная тревога'], ['Размер эффекта d', fmt(q.d / q.s, 2), 'изменение / σ'], ['n для мощности 80%', need ? fmt(need, 0) : '—'], ['Отклонили H₀', ps.length ? pct(rej / ps.length) : '—', 'из ' + fmt(ps.length, 0) + ' исследований']]);
      let t = '';
      if (last) { const R = last.p < q.a; t += `<p><b>Последнее исследование:</b> средний чек ${fmt(last.x, 0)} тг, z = ${fmt(last.z, 2)}, p ${pe(last.p)}. H₀ ${R ? 'отклоняется' : 'не отклоняется'}. ${!H1 ? (R ? '<span class="r">Ошибка I рода: изменения не было.</span>' : 'Решение верное: изменения не было.') : !real ? (R ? '<span class="r">Вывод о росте чека неверен: на деле он снизился.</span>' : 'Чек снизился, но правосторонняя проверка ищет только рост.') : R ? (last.z * q.d > 0 ? 'Решение верное: изменение есть.' : '<span class="r">Отличие найдено, но направление угадано неверно.</span>') : '<span class="r">Ошибка II рода: изменение есть, но оно не замечено.</span>'}</p>`; } else t += '<p>Проведите исследование: появится средняя выборки (жёлтый треугольник), p-значение и решение.</p>';
      if (ps.length >= 200) t += !H1 ? `<p>H₀ верна, поэтому p-значения распределены равномерно, а доля ложных тревог близка к α: ${pct(rej / ps.length)}.</p>` : `<p>Доля отклонений H₀ ${pct(rej / ps.length)}, расчётная мощность ${pct(q.pow)}. ${q.pow < .5 ? 'Большинство таких исследований эффект пропустит.' : q.pow < .8 ? 'Обычно планируют мощность не ниже 80%.' : 'Мощность достаточная.'}</p>`;
      $('#h-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ================= 4. ANOVA ================= */
  scenes.av = (function () {
    const NM = ['Центр', 'Спальный', 'Окраина', 'Новый', 'Пригород'], CL = [C.blue, C.teal, C.violet, C.pink, '#FFD166'], M = [690, 640, 610, 660, 590], LO = 400, HI = 940;
    let mu = M.slice(), Z = [], Fs = [], rej = 0;
    const v = id => +$('#a-' + id).value;
    const fresh = () => { Z = NM.map(() => Array.from({ length: 80 }, gauss)); };
    const clearSim = () => { Fs = []; rej = 0; };
    function calc(gs) { const k = gs.length, all = [].concat(...gs), N = all.length, gm = mean(all), ms = gs.map(mean), ssb = sum(gs.map((g, i) => g.length * (ms[i] - gm) ** 2)), ssw = sum(gs.map((g, i) => sum(g.map(x => (x - ms[i]) ** 2)))), a = k - 1, b = N - k, F = (ssb / a) / (ssw / b); return { k, N, gm, ms, ssb, ssw, a, b, msb: ssb / a, msw: ssw / b, F, p: Fsf(F, a, b), eta: ssb / (ssb + ssw) }; }
    const data = () => mu.slice(0, v('k')).map((m, i) => Z[i].slice(0, v('n')).map(z => m + v('s') * z));
    function sliders() { $('#a-mus').innerHTML = mu.slice(0, v('k')).map((m, i) => `<label>${NM[i]}: <output>${m}</output><input type="range" min="500" max="850" step="5" value="${m}" data-i="${i}" style="accent-color:${CL[i]}"></label>`).join(''); $$('#a-mus input').forEach(e => e.addEventListener('input', () => { mu[+e.dataset.i] = +e.value; clearSim(); update(); })); }
    const syncS = () => $$('#a-mus input').forEach(e => { const m = mu[+e.dataset.i]; e.value = m; $('output', e.parentNode).textContent = m; });
    function rep(K) { const k = v('k'), n = v('n'), s = v('s'), c = Fcrit(v('a'), k - 1, k * n - k); times(K, () => { const F = calc(mu.slice(0, k).map(m => Array.from({ length: n }, () => m + s * gauss()))).F; Fs.push(F); if (F > c) rej++; }); update(); }
    function init() {
      fresh(); sliders();
      $('#a-k').addEventListener('change', () => { clearSim(); sliders(); update(); }); on(['a-s', 'a-n'], 'input', () => { clearSim(); update(); }); on(['a-a'], 'change', () => { clearSim(); update(); });
      $('#a-1').onclick = () => { fresh(); update(); }; $('#a-1000').onclick = () => rep(1000);
      $('#a-eq').onclick = () => { mu = mu.map(() => 650); clearSim(); update(); };
      $('#a-0').onclick = () => { mu = M.slice(); $('#a-k').value = 3; $('#a-s').value = 60; $('#a-n').value = 8; $('#a-a').value = '0.05'; clearSim(); fresh(); sliders(); update(); };
      quiz('a', [
        ['Истинные средние всех районов равны. Каким в среднем будет F?', ['Около 0', 'Около 1', 'Больше критического значения'], 1, 'Даже при равных истинных средних выборочные средние немного различаются из-за случайности. Оба средних квадрата оценивают одну и ту же дисперсию, поэтому F около 1.'],
        ['Средние районов не меняли, а разброс цен внутри районов вырос вдвое. Что скорее всего произойдёт с F?', ['Вырастет', 'Не изменится: средние те же', 'Уменьшится'], 2, 'Внутригрупповой средний квадрат стоит в знаменателе. Чем больше шум внутри групп, тем труднее заметить те же различия средних.']
      ]);
      journal('a', ['Истинные средние', 'σ', 'n', 'F', 'F крит.', 'p', 'η²', 'Повторений', 'Отклонили H₀'], () => { const r = calc(data()); return [mu.slice(0, r.k).join(' / '), v('s'), v('n'), fmt(r.F, 2), fmt(Fcrit(v('a'), r.a, r.b), 2), pf(r.p), fmt(r.eta, 2), Fs.length, Fs.length ? pct(rej / Fs.length) : '—']; });
    }
    let dragI = -1;
    function update() {
      const gs = data(), r = calc(gs), al = v('a'), c = Fcrit(al, r.a, r.b), H0 = mu.slice(0, r.k).every(m => m === mu[0]); syncS();
      $('#a-s-o').textContent = v('s'); $('#a-n-o').textContent = v('n');
      {
        const host = $('#a-top'), W = width(host), H = 300, B = 262, T = 10, L = 44, R = W - 10, s = mkSvg(host, W, H, 'Цены по районам: точки, истинные и выборочные средние'), Y = lin(LO, HI, B, T), cw = (R - L) / r.k;
        axisY(s, Y, L, [400, 500, 600, 700, 800, 900], t => t, '', R, R);
        E('line', { x1: L, x2: R, y1: Y(r.gm), y2: Y(r.gm), stroke: C.mute, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, s);
        gs.forEach((g, i) => {
          const x = L + cw * (i + .5), w = Math.min(cw * .3, 60); text(s, x, B + 22, NM[i], C.white);
          g.forEach((y, j) => { if (y > LO && y < HI) E('circle', { cx: x + w * .3 + ((j * 53 % 100) / 100 - .3) * w * 1.2, cy: Y(y), r: v('n') > 20 ? 3 : 4, fill: CL[i], opacity: .75 }, s); });
          E('line', { x1: x - w, x2: x + w * 1.3, y1: Y(r.ms[i]), y2: Y(r.ms[i]), stroke: '#fff', 'stroke-width': 3 }, s);
          E('line', { x1: x - w, x2: x + w * 1.3, y1: Y(mu[i]), y2: Y(mu[i]), stroke: CL[i], 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, s);
          const h = E('circle', { cx: x - w - 4, cy: Y(mu[i]), r: 10, fill: CL[i], stroke: '#fff', 'stroke-width': dragI === i ? 4 : 2, class: 'drag', 'data-i': i }, s); E('title', {}, h, `${NM[i]}: истинная средняя ${mu[i]}. Потяните вверх или вниз`);
        });
        s.addEventListener('pointerdown', e => {
          const i = e.target.getAttribute('data-i'); if (i == null) return; e.preventDefault(); dragI = +i;
          const mv = ev => { const b = $('#a-top svg').getBoundingClientRect(), y = (ev.clientY - b.top) / b.height * H; mu[dragI] = Math.round(Math.max(500, Math.min(850, LO + (B - y) / (B - T) * (HI - LO))) / 5) * 5; clearSim(); update(); };
          const up = () => { dragI = -1; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); update(); };
          addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
        });
        s.style.touchAction = 'pan-y';
      }
      {
        const host = $('#a-bot'), W = width(host), H = 230, B = 185, T = 26, s = mkSvg(host, W, H, 'Кривая F-распределения, критическое и полученное значения'), hi = Math.min(14, Math.max(c * 1.7, r.F * 1.15)), X = lin(0, hi, 14, W - 20), f = x => Fpdf(x, r.a, r.b), b = bins(Fs, 0, hi, 40);
        let pk = 0; for (let i = 0; i <= 200; i++) pk = Math.max(pk, f(hi * i / 200)); const mx = Math.max(pk, ...b.dens) * 1.02, Y = y => B - y / mx * (B - T);
        b.dens.forEach((d, i) => { if (d) E('rect', { x: X(i * b.w) + .5, y: Y(d), width: X(b.w) - X(0) - 1, height: B - Y(d), fill: C.blue, opacity: .5 }, s); });
        E('path', { d: area(f, c, hi, X, Y), fill: C.pink, opacity: .85 }, s); E('path', { d: path(f, 0, hi, X, Y, 300), fill: 'none', stroke: C.teal, 'stroke-width': 2 }, s);
        vline(s, X(c), T + 20, B, C.pink, '5 4', 1.5); const cl = r.F > c && X(r.F) - X(c) < 110; text(s, X(c) + (cl ? -6 : 6), T + 32, 'F крит. = ' + fmt(c, 2), C.pink, cl ? 'end' : 'start', 11);
        const out = r.F > hi, xf = out ? W - 20 : X(r.F); vline(s, xf, T, B, '#FFD166', '', 3); text(s, xf, T - 8, 'F = ' + fmt(r.F, 2) + (out ? ' →' : ''), '#FFD166', xf > W - 60 ? 'end' : xf < 50 ? 'start' : 'middle');
        axisX(s, X, B, niceTicks(0, hi, 7), x => fmt(x, hi < 5 ? 1 : 0), Fs.length ? 'F; столбики — ' + fmt(Fs.length, 0) + ' повторений' : 'F', T);
      }
      $('#a-tab').innerHTML = `<table class="tb"><thead><tr><th>Источник</th><th>SS</th><th>df</th><th>MS</th><th>F</th></tr></thead><tbody><tr><td class="g">Между</td><td>${fmt(r.ssb, 0)}</td><td>${r.a}</td><td>${fmt(r.msb, 0)}</td><td><b>${fmt(r.F, 2)}</b></td></tr><tr><td class="r">Внутри</td><td>${fmt(r.ssw, 0)}</td><td>${r.b}</td><td>${fmt(r.msw, 0)}</td><td></td></tr><tr><td>Итого</td><td>${fmt(r.ssb + r.ssw, 0)}</td><td>${r.N - 1}</td><td></td><td></td></tr></tbody></table>`;
      const e = r.eta * 100; $('#a-bar').innerHTML = `<div class="ssb" role="img" aria-label="Между группами ${fmt(e, 0)}%, внутри групп ${fmt(100 - e, 0)}%"><span style="width:${e}%;background:var(--teal)">${e > 24 ? 'между ' + fmt(e, 0) + '%' : ''}</span><span style="width:${100 - e}%;background:var(--pink)">${e < 76 ? 'внутри ' + fmt(100 - e, 0) + '%' : ''}</span></div>`;
      $('#a-m').innerHTML = mt([['p-значение', pf(r.p)], ['Размер эффекта η²', fmt(r.eta, 2), 'доля разброса между'], ['Критическое F', fmt(c, 2), `df = ${r.a} и ${r.b}`], ['Отклонили H₀', Fs.length ? pct(rej / Fs.length) : '—', 'из ' + fmt(Fs.length, 0) + ' повторений']]);
      const R = r.F > c;
      $('#a-concl').innerHTML = `<p><b>Решение:</b> F = ${fmt(r.F, 2)} ${R ? '>' : '≤'} ${fmt(c, 2)}, p ${pe(r.p)}. H₀ ${R ? 'отклоняется: средние цены хотя бы двух районов различаются.' : 'не отклоняется: различие средних не доказано.'} ${H0 ? (R ? '<span class="r">Это ошибка I рода: истинные средние равны.</span>' : 'Истинные средние равны, решение верное.') : (R ? 'Какие именно районы различаются, покажет критерий Тьюки.' : '<span class="r">Это ошибка II рода: истинные средние различаются.</span>')}</p>` + (Fs.length ? `<p>${H0 ? 'При равных средних столбики ложатся на кривую F, а доля ложных тревог близка к α' : 'Средние различаются, поэтому столбики сдвинуты вправо от кривой. Доля отклонений H₀ — это мощность'}: ${pct(rej / Fs.length)}.</p>` : '');
    }
    return { init, update };
  })();

  /* ================= 5. двухфакторный ANOVA ================= */
  scenes.tw = (function () {
    const A = ['Смешной', 'Серьёзный'], B = ['рабочий день', 'выходной'], CL = [C.blue, C.pink], PR = { none: [9, 15, 11, 17], ord: [9, 12, 10, 17], cross: [9, 16, 15, 10], zero: [12, 12, 12, 12] }, LO = 0, HI = 22;
    const EF = [['Ролик, A', C.blue], ['День, B', C.teal], ['Ролик × день', C.pink]];
    let mu = PR.cross.slice(), Z = [], cnt = 0, rej = [0, 0, 0], dragI = -1;
    const v = id => +$('#w-' + id).value, fresh = () => { Z = mu.map(() => Array.from({ length: 40 }, gauss)); }, clearSim = () => { cnt = 0; rej = [0, 0, 0]; };
    /* группы: A1B1, A1B2, A2B1, A2B2, равные n */
    function calc(gs) {
      const n = gs[0].length, m = gs.map(mean), g = mean(m), a = [(m[0] + m[1]) / 2, (m[2] + m[3]) / 2], b = [(m[0] + m[2]) / 2, (m[1] + m[3]) / 2];
      const ss = [2 * n * sum(a.map(x => (x - g) ** 2)), 2 * n * sum(b.map(x => (x - g) ** 2)), n * (m[0] - m[1] - m[2] + m[3]) ** 2 / 4], sse = sum(gs.map((q, i) => sum(q.map(x => (x - m[i]) ** 2)))), df = 4 * (n - 1), mse = sse / df, F = ss.map(x => x / mse);
      return { n, m, a, b, ss, sse, df, mse, F, p: F.map(x => Fsf(x, 1, df)), sst: sum(ss) + sse };
    }
    SIM.m2.twoWay = calc;
    const data = () => mu.map((m, i) => Z[i].slice(0, v('n')).map(z => m + v('s') * z));
    const name = i => A[i >> 1] + ', ' + B[i % 2];
    function sliders() { $('#w-mus').innerHTML = mu.map((m, i) => `<label>${name(i)}: <output></output><input type="range" min="3" max="19" step="0.5" data-i="${i}" style="accent-color:${CL[i >> 1]}"></label>`).join(''); $$('#w-mus input').forEach(e => e.addEventListener('input', () => { mu[+e.dataset.i] = +e.value; own(); update(); })); }
    const own = () => { $('#w-p').value = 'own'; clearSim(); };
    function rep(K) { const n = v('n'), s = v('s'), c = Fcrit(v('a'), 1, 4 * (n - 1)); times(K, () => { calc(mu.map(m => Array.from({ length: n }, () => m + s * gauss()))).F.forEach((f, i) => { if (f > c) rej[i]++; }); cnt++; }); update(); }
    function init() {
      fresh(); sliders();
      on(['w-s', 'w-n'], 'input', () => { clearSim(); update(); }); on(['w-a'], 'change', () => { clearSim(); update(); });
      $('#w-p').addEventListener('change', e => { mu = PR[e.target.value].slice(); clearSim(); update(); });
      $('#w-1').onclick = () => { fresh(); update(); }; $('#w-1000').onclick = () => rep(1000);
      $('#w-0').onclick = () => { mu = PR.cross.slice(); $('#w-p').value = 'cross'; $('#w-s').value = 2.5; $('#w-n').value = 4; $('#w-a').value = '0.05'; clearSim(); fresh(); update(); };
      quiz('w', [
        ['На графике истинных средних две линии параллельны. Что это значит?', ['Взаимодействия нет', 'Оба фактора не влияют на оценку', 'Взаимодействие есть, но слабое'], 0, 'Параллельность означает, что разница между роликами одинакова в любой день. Сами факторы при этом могут влиять.'],
        ['В рабочий день лучше серьёзный ролик, в выходной — смешной, а общие средние роликов равны. Какой вывод верен?', ['Тип ролика не важен', 'Нужно сравнить только общие средние роликов', 'Влияние ролика зависит от дня'], 2, 'Эффекты разного знака погасили друг друга в общих средних. Поэтому при значимом взаимодействии сравнивают ролики отдельно для каждого дня.']
      ]);
      journal('w', ['Истинные средние (см. раб., см. вых., сер. раб., сер. вых.)', 'σ', 'n', 'F ролика', 'F дня', 'F взаимод.', 'Повторений', 'Откл.: ролик', 'Откл.: день', 'Откл.: взаимод.'], () => { const r = calc(data()); return [mu.map(m => String(m).replace('.', ',')).join(' / '), fmt(v('s'), 1), r.n, ...r.F.map(f => fmt(f, 2)), cnt, ...rej.map(q => cnt ? pct(q / cnt) : '—')]; });
    }
    function update() {
      const gs = data(), r = calc(gs), al = v('a'), c = Fcrit(al, 1, r.df), dd = mu[0] - mu[1] - mu[2] + mu[3], tr = [mu[0] + mu[1] !== mu[2] + mu[3], mu[0] + mu[2] !== mu[1] + mu[3], dd !== 0];
      $('#w-s-o').textContent = fmt(v('s'), 1); $('#w-n-o').textContent = r.n; $$('#w-mus input').forEach(e => { const m = mu[+e.dataset.i]; e.value = m; $('output', e.parentNode).textContent = fmt(m, 1); });
      {
        const host = $('#w-top'), W = width(host), H = 320, Bt = 280, T = 34, L = 34, R = W - 12, s = mkSvg(host, W, H, 'График средних: тип ролика и день показа'), Y = lin(LO, HI, Bt, T), X = [L + (R - L) * .25, L + (R - L) * .75];
        axisY(s, Y, L, [0, 5, 10, 15, 20], t => t, '', R, R);
        B.forEach((b, j) => text(s, X[j], Bt + 24, b, C.white)); [0, 1].forEach(k => { E('line', { x1: L + k * 130 + 4, x2: L + k * 130 + 26, y1: 14, y2: 14, stroke: CL[k], 'stroke-width': 3 }, s); text(s, L + k * 130 + 32, 18, A[k], CL[k], 'start'); });
        gs.forEach((g, i) => { const k = i >> 1, x = X[i % 2] + (k ? 24 : -24); g.forEach((y, q) => { if (y > LO && y < HI) E('circle', { cx: x + (k ? 1 : -1) * (q * 53 % 100) / 100 * 36, cy: Y(y), r: r.n > 20 ? 2.5 : 3.5, fill: CL[k], opacity: .55 }, s); }); });
        [0, 1].forEach(k => { E('line', { x1: X[0], x2: X[1], y1: Y(mu[2 * k]), y2: Y(mu[2 * k + 1]), stroke: CL[k], 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, s); E('line', { x1: X[0], x2: X[1], y1: Y(r.m[2 * k]), y2: Y(r.m[2 * k + 1]), stroke: CL[k], 'stroke-width': 3.5 }, s); [0, 1].forEach(j => E('rect', { x: X[j] - 5, y: Y(r.m[2 * k + j]) - 5, width: 10, height: 10, fill: CL[k] }, s)); });
        mu.forEach((m, i) => { const h = E('circle', { cx: X[i % 2] + (i % 2 ? 12 : -12), cy: Y(m), r: 10, fill: CL[i >> 1], stroke: '#fff', 'stroke-width': dragI === i ? 4 : 2, class: 'drag', 'data-i': i }, s); E('title', {}, h, `${name(i)}: истинная средняя ${fmt(m, 1)}. Потяните вверх или вниз`); });
        s.style.touchAction = 'pan-y';
        s.addEventListener('pointerdown', e => {
          const i = e.target.getAttribute('data-i'); if (i == null) return; e.preventDefault(); dragI = +i;
          const mv = ev => { const b = $('#w-top svg').getBoundingClientRect(), y = (ev.clientY - b.top) / b.height * H; mu[dragI] = Math.round(Math.max(3, Math.min(19, LO + (Bt - y) / (Bt - T) * (HI - LO))) * 2) / 2; own(); update(); };
          const up = () => { dragI = -1; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); update(); };
          addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
        });
      }
      {
        const host = $('#w-bot'), W = width(host), H = 160, Bt = 120, L = 112, s = mkSvg(host, W, H, 'Доля отклонений трёх гипотез в повторениях'), X = lin(0, 1, L, W - 50);
        axisX(s, X, Bt, [0, .2, .4, .6, .8, 1], x => fmt(x * 100, 0) + '%', '', 8, true);
        EF.forEach((e, i) => { const y = 14 + i * 35; text(s, L - 8, y + 16, e[0], C.white, 'end'); if (cnt) { E('rect', { x: L, y, width: Math.max(1, X(rej[i] / cnt) - L), height: 24, rx: 4, fill: e[1] }, s); text(s, X(rej[i] / cnt) + 6, y + 16, pct(rej[i] / cnt), C.white, 'start'); } });
        vline(s, X(al), 6, Bt, C.white, '4 4', 1.5); text(s, X(al), Bt + 34, 'α', C.white);
        if (!cnt) text(s, (L + W - 50) / 2, 64, 'Проведите повторения', C.white, 'middle', 14);
      }
      $('#w-tab').innerHTML = `<table class="tb"><thead><tr><th>Источник</th><th>SS</th><th>df</th><th>MS</th><th>F</th><th>p</th></tr></thead><tbody>${EF.map((e, i) => `<tr><td style="color:${e[1]}">${e[0]}</td><td>${fmt(r.ss[i], 1)}</td><td>1</td><td>${fmt(r.ss[i], 1)}</td><td><b>${fmt(r.F[i], 2)}</b></td><td>${pf(r.p[i])}</td></tr>`).join('')}<tr><td>Остаток</td><td>${fmt(r.sse, 1)}</td><td>${r.df}</td><td>${fmt(r.mse, 2)}</td><td></td><td></td></tr><tr><td>Итого</td><td>${fmt(r.sst, 1)}</td><td>${r.df + 3}</td><td></td><td></td><td></td></tr></tbody></table>`;
      const sh = [...r.ss, r.sse].map(x => x / r.sst * 100), nm = ['A', 'B', 'A×B', 'остаток'];
      $('#w-bar').innerHTML = `<div class="ssb" role="img" aria-label="Доли суммы квадратов: ${sh.map((x, i) => nm[i] + ' ' + fmt(x, 0) + '%').join(', ')}">${sh.map((x, i) => `<span style="width:${x}%;background:${[C.blue, C.teal, C.pink, C.mute][i]}">${x > (i === 3 ? 26 : 17) ? nm[i] + ' ' + fmt(x, 0) + '%' : ''}</span>`).join('')}</div>`;
      const sg = r.F.map(f => f > c), d = [r.m[2] - r.m[0], r.m[3] - r.m[1]], sgn = x => (x > 0 ? '+' : '') + fmt(x, 1);
      $('#w-m').innerHTML = mt([['Критическое F', fmt(c, 2), 'df = 1 и ' + r.df], ['Серьёзный − смешной', sgn((d[0] + d[1]) / 2), 'в среднем по дням'], ['То же, рабочий день', sgn(d[0]), 'по выборке'], ['То же, выходной', sgn(d[1]), 'по выборке']]);
      const x = d[0] * d[1] < 0; let t = '<p><b>Шаг 1. Взаимодействие.</b> ';
      if (sg[2]) t += `F = ${fmt(r.F[2], 2)}, p ${pe(r.p[2])}: H₀ отклоняется. ${tr[2] ? '' : '<span class="r">Это ошибка I рода: истинные линии параллельны.</span> '}Линии выборочных средних ${x ? 'пересекаются, взаимодействие беспорядочное' : 'не пересекаются, взаимодействие порядковое'}.</p><p><b>Шаг 2.</b> Влияние ролика зависит от дня. Разность «серьёзный − смешной»: ${sgn(d[0])} в рабочий день и ${sgn(d[1])} в выходной. ${x ? 'Общие средние роликов отдельно не толкуем.' : 'Главный эффект ролика толкуем с оговоркой: сила влияния разная.'} Значимость каждой разности проверяют отдельно (простые эффекты).</p>`;
      else t += `F = ${fmt(r.F[2], 2)}, p ${pe(r.p[2])}: взаимодействие не выявлено. ${tr[2] ? '<span class="r">Это ошибка II рода: истинные линии не параллельны.</span>' : 'Решение верное: истинные линии параллельны.'}</p><p><b>Шаг 2. Главные эффекты.</b> Влияние ролика ${sg[0] ? 'значимо' : 'не доказано'} (p ${pe(r.p[0])}), влияние дня ${sg[1] ? 'значимо' : 'не доказано'} (p ${pe(r.p[1])}).</p>`;
      if (cnt) t += `<p>По ${fmt(cnt, 0)} повторениям: ${EF.map((e, i) => `${['ролик', 'день', 'взаимодействие'][i]} — ${tr[i] ? 'мощность' : 'ложные тревоги'} ${pct(rej[i] / cnt)}`).join('; ')}.</p>`;
      $('#w-concl').innerHTML = t;
    }
    return { init, update };
  })();

  /* ---------- запуск ---------- */
  const ORDER = ['clt', 'ci', 'ht', 'av', 'tw']; let cur = 'clt';
  function go(k) { cur = k; try { history.replaceState(null, '', '#scene=' + k); } catch (e) { } $$('.stab').forEach(b => { const o = b.dataset.sc === k; b.classList.toggle('on', o); b.setAttribute('aria-selected', o); }); $$('.scene').forEach(s => s.classList.toggle('on', s.id === 'sc-' + k)); scenes[k].update(); }
  async function start() {
    tipInit();
    try {
      const j = window.SIM_DIST || await fetch('../../data/kz_district_year.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
      const rows = j.rows.map(r => { const o = {}; j.cols.forEach((c, i) => { o[c] = r[i]; }); return o; }).filter(r => r.year === 2025);
      POP.forEach(p => { if (p.src) p.v = rows.map(p.src).filter(x => x != null && isFinite(x) && x > 0); });
    } catch (e) { $('#sim-error').hidden = false; $('#sim-error').textContent = 'Данные районов не загрузились, поэтому доступны только условные совокупности. Откройте страницу с сайта.'; }
    POP.forEach(p => { if (p.v && p.v.length) prep(p); else delete p.v; });
    ORDER.forEach(k => scenes[k].init());
    $$('.stab').forEach(b => { b.onclick = () => go(b.dataset.sc); });
    const h = new URLSearchParams(location.hash.slice(1)).get('scene'); go(ORDER.includes(h) ? h : 'clt');
    let rt, w0 = innerWidth; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth !== w0) { w0 = innerWidth; scenes[cur].update(); } }, 150); });
  }
  document.addEventListener('DOMContentLoaded', start);
})();
