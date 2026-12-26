/* Сцена 1. Распределение: гистограмма, боксплот по шагам, сравнение регионов (district_year) */
(function () {
  const { C, S, D, $, $$, E, mkSvg, lin, niceTicks, fmt, fmtC, axisX, axisY, tipOn, desc, Pred, shortName } = SIM;
  const st = { step: 0, ex: new Set() };
  let pred;
  const STEPS = [
    'Шаг 0. Каждая точка — один район или город. Пока видно только их положение на оси.',
    'Шаг 1. Медиана делит упорядоченный ряд пополам: 50% наблюдений слева, 50% справа.',
    'Шаг 2. Коробка охватывает центральные 50% наблюдений: от первого квартиля Q1 до третьего Q3.',
    'Шаг 3. Размах коробки — межквартильный размах IQR = Q3 − Q1. Он не зависит от выбросов.',
    'Шаг 4. Границы выбросов: Q1 − 1,5·IQR и Q3 + 1,5·IQR (пунктир).',
    'Шаг 5. Усы тянутся до самых далёких наблюдений внутри границ.',
    'Шаг 6. Всё, что за границами, — выбросы (розовые). Нажмите на точку, чтобы исключить её и посмотреть, как изменятся среднее и медиана.'
  ];
  const LVL = { all: null, 'р': 'р', 'г': 'г', 'гр': 'гр' };

  function ind() { return SIM.DIST_IND[+$('#d-ind').value]; }
  function rows() {
    const i = ind(), log = $('#d-log').checked, lv = $('#d-lvl').value;
    return D.dist.filter(r => r.year === S.year && (S.region === '00' || r.region_code === S.region) && (lv === 'all' || r.level === lv) && r[i.k] != null && (!log || r[i.k] > 0))
      .map(r => ({ id: r.kato, n: r.district, reg: r.region, raw: r[i.k], v: log ? Math.log10(r[i.k]) : r[i.k] }));
  }
  const back = (v, log) => log ? Math.pow(10, v) : v;

  function init() {
    SIM.DIST_IND.forEach((i, k) => $('#d-ind').add(new Option(i.l, k)));
    pred = Pred($('#d-pred'));
    ['d-ind', 'd-lvl', 'd-log', 'd-norm'].forEach(id => $('#' + id).addEventListener('change', () => { st.ex.clear(); update(); }));
    $('#d-bins').addEventListener('input', () => update());
    $('#d-prev').onclick = () => { st.step = Math.max(0, st.step - 1); update(); };
    $('#d-next').onclick = () => { st.step = Math.min(6, st.step + 1); update(); };
    $('#d-restore').onclick = () => { st.ex.clear(); update(); };
  }

  function update() {
    const i = ind(), log = $('#d-log').checked, all = rows();
    const act = all.filter(r => !st.ex.has(r.id));
    $('#d-bins-o').textContent = $('#d-bins').value;
    $('#d-step').textContent = STEPS[st.step];
    $('#d-prev').disabled = st.step === 0; $('#d-next').disabled = st.step === 6;
    $('#d-restore').style.display = st.ex.size ? '' : 'none';
    $('#d-restore').textContent = 'Вернуть исключённые (' + st.ex.size + ')';
    const host = $('#d-hist');
    if (act.length < 5) { host.innerHTML = '<p class="empty">Для выбранного региона, года и типа территории наблюдений меньше пяти. Выберите «Казахстан» или другой тип территории.</p>'; $('#d-stats').innerHTML = ''; $('#d-concl').innerHTML = ''; return; }
    const vals = act.map(r => r.v), s = desc(vals), fv = v => fmtAx(back(v, log), i);
    // ---- общий масштаб по X
    const W = 760, H = 470, L = 46, R = 18;
    const svg = mkSvg(host, W, H, 'Гистограмма и боксплот: ' + i.l);
    const allv = all.map(r => r.v), lo = Math.min(...allv), hi = Math.max(...allv), pad = (hi - lo) * .03 || 1;
    const x0 = lo - pad, x1 = hi + pad, X = lin(x0, x1, L, W - R);
    // гистограмма
    const k = +$('#d-bins').value, bw = (hi - lo) / k || 1, cnt = Array(k).fill(0);
    act.forEach(r => { cnt[Math.min(k - 1, Math.floor((r.v - lo) / bw))]++; });
    const cmax = Math.max(...cnt), yTop = 24, yBase = 250, Y = lin(0, cmax * 1.12, yBase, yTop);
    const gid = 'hg' + Math.random().toString(36).slice(2, 6), defs = E('defs', {}, svg), g = E('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    E('stop', { offset: 0, 'stop-color': C.teal, 'stop-opacity': .95 }, g); E('stop', { offset: 1, 'stop-color': C.blue, 'stop-opacity': .45 }, g);
    niceTicks(0, cmax * 1.12, 4).forEach(t => { E('line', { x1: L, x2: W - R, y1: Y(t), y2: Y(t), stroke: C.grid }, svg); E('text', { x: L - 6, y: Y(t) + 4, 'text-anchor': 'end', fill: C.mute, 'font-size': 11 }, svg, t); });
    E('text', { x: 12, y: 140, fill: C.mute, 'font-size': 12, 'text-anchor': 'middle', transform: 'rotate(-90 12 140)' }, svg, 'Число территорий');
    cnt.forEach((c, j) => {
      const a = lo + j * bw, b = a + bw, out = (b < s.lo) || (a > s.hi);
      const bar = E('rect', { x: X(a) + 1, y: Y(c), width: Math.max(1, X(b) - X(a) - 2), height: yBase - Y(c), rx: 2, fill: out ? C.pink : `url(#${gid})`, opacity: out ? .85 : 1 }, svg);
      tipOn(bar, () => `<b>${fv(a)} – ${fv(b)}</b><br>территорий: ${c}`);
    });
    // нормальная кривая
    const sdv = s.sd;
    if ($('#d-norm').checked && sdv > 0) {
      let d = ''; for (let j = 0; j <= 120; j++) { const v = x0 + (x1 - x0) * j / 120, p = Math.exp(-((v - s.mean) ** 2) / (2 * sdv * sdv)) / (sdv * Math.sqrt(2 * Math.PI)) * act.length * bw; d += (j ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(p).toFixed(1); }
      E('path', { d, fill: 'none', stroke: C.white, 'stroke-width': 1.6, 'stroke-dasharray': '2 3', opacity: .85 }, svg);
    }
    // мода по самому высокому интервалу
    const mj = cnt.indexOf(cmax), mode = lo + (mj + .5) * bw;
    [[s.mean, C.blue, 'среднее', '5 4'], [s.med, C.pink, 'медиана', ''], [mode, C.violet, 'мода≈', '1 3']].forEach(([v, col, nm, da], q) => {
      E('line', { x1: X(v), x2: X(v), y1: yTop - 6, y2: yBase, stroke: col, 'stroke-width': 2.2, 'stroke-dasharray': da }, svg);
    });
    // легенда
    [['среднее ' + fv(s.mean), C.blue], ['медиана ' + fv(s.med), C.pink], ['мода≈ ' + fv(mode), C.violet]].forEach(([t, col], q) => {
      E('rect', { x: L + 6 + q * 178, y: 3, width: 12, height: 4, rx: 2, fill: col }, svg); E('text', { x: L + 22 + q * 178, y: 10, fill: C.white, 'font-size': 12 }, svg, t);
    });
    // ось
    const tk = log ? SIM.logTicks(x0, x1) : niceTicks(x0, x1, 7);
    axisX(svg, X, yBase, tk, fv, i.l + (log ? ' (логарифмическая шкала)' : ''), yTop, false);
    // ---- боксплот
    const by0 = 318, by1 = 440, bm = (by0 + by1) / 2, bh = 40;
    E('text', { x: L, y: by0 - 14, fill: C.mute, 'font-size': 12 }, svg, 'Боксплот («ящик с усами») построен по тем же данным');
    E('line', { x1: L, x2: W - R, y1: by1 + 6, y2: by1 + 6, stroke: C.axis }, svg);
    tk.forEach(t => { E('line', { x1: X(t), x2: X(t), y1: by1 + 6, y2: by1 + 10, stroke: C.axis }, svg); E('text', { x: X(t), y: by1 + 23, 'text-anchor': 'middle', fill: C.mute, 'font-size': 11 }, svg, fv(t)); });
    const sp = st.step;
    if (sp >= 4) [s.lo, s.hi].forEach(v => { if (v > x0 && v < x1) { E('line', { x1: X(v), x2: X(v), y1: by0, y2: by1, stroke: C.pink, 'stroke-dasharray': '5 4', opacity: .9 }, svg); E('text', { x: X(v), y: by0 - 2, 'text-anchor': 'middle', fill: C.pink, 'font-size': 11 }, svg, 'граница ' + fv(v)); } });
    if (sp >= 5) {
      E('line', { x1: X(s.wlo), x2: X(s.q1), y1: bm, y2: bm, stroke: C.white, 'stroke-width': 1.6 }, svg); E('line', { x1: X(s.q3), x2: X(s.whi), y1: bm, y2: bm, stroke: C.white, 'stroke-width': 1.6 }, svg);
      [s.wlo, s.whi].forEach(v => E('line', { x1: X(v), x2: X(v), y1: bm - 12, y2: bm + 12, stroke: C.white, 'stroke-width': 2 }, svg));
    }
    if (sp >= 2) E('rect', { x: X(s.q1), y: bm - bh / 2, width: Math.max(2, X(s.q3) - X(s.q1)), height: bh, rx: 4, fill: 'rgba(139,124,255,.28)', stroke: C.violet, 'stroke-width': 2 }, svg);
    if (sp >= 2) { E('text', { x: X(s.q1), y: by1 - 4, 'text-anchor': 'middle', fill: C.violet, 'font-size': 12 }, svg, 'Q1 ' + fv(s.q1)); E('text', { x: X(s.q3), y: by1 - 4, 'text-anchor': 'middle', fill: C.violet, 'font-size': 12 }, svg, 'Q3 ' + fv(s.q3)); }
    if (sp >= 3) { E('line', { x1: X(s.q1), x2: X(s.q3), y1: bm - bh / 2 - 9, y2: bm - bh / 2 - 9, stroke: C.teal, 'stroke-width': 2 }, svg); E('text', { x: (X(s.q1) + X(s.q3)) / 2, y: bm - bh / 2 - 14, 'text-anchor': 'middle', fill: C.teal, 'font-size': 12 }, svg, 'IQR = ' + fmt(back(s.q3, log) - back(s.q1, log))); }
    if (sp >= 1) { E('line', { x1: X(s.med), x2: X(s.med), y1: bm - bh / 2 - 4, y2: bm + bh / 2 + 4, stroke: C.pink, 'stroke-width': 3 }, svg); if (sp < 2) E('text', { x: X(s.med), y: by1 - 4, 'text-anchor': 'middle', fill: C.pink, 'font-size': 12 }, svg, 'Me ' + fv(s.med)); }
    // точки
    const jit = n => (((n * 9301 + 49297) % 233280) / 233280 - .5);
    all.forEach((r, q) => {
      const ex = st.ex.has(r.id), isOut = !ex && sp >= 6 && (r.v < s.lo || r.v > s.hi);
      const cy = bm + jit(q + 7) * (bh + 22), c = E('circle', { cx: X(r.v), cy, r: isOut ? 4.6 : 3.4, fill: ex ? 'none' : isOut ? C.pink : C.blue, 'fill-opacity': ex ? 0 : .6, stroke: ex ? C.mute : isOut ? C.pink : C.blue, 'stroke-width': 1.2, tabindex: 0, style: 'cursor:pointer' }, svg);
      tipOn(c, () => `<b>${r.n}</b><br>${r.reg}<br>${fmt(r.raw)} ${ex ? '<br><i>исключено — нажмите, чтобы вернуть</i>' : '<br><i>нажмите, чтобы исключить</i>'}`);
      const tog = () => { if (st.ex.has(r.id)) st.ex.delete(r.id); else st.ex.add(r.id); update(); };
      c.addEventListener('click', tog); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
    });
    if (sp >= 6) {
      const o = act.filter(r => r.v > s.hi || r.v < s.lo).sort((a, b) => Math.abs(b.v - s.med) - Math.abs(a.v - s.med)).slice(0, 4);
      o.forEach((r, q) => E('text', { x: Math.min(X(r.v), W - R - 4), y: by0 + 8 + q * 13, 'text-anchor': X(r.v) > W - 150 ? 'end' : 'middle', fill: C.pink, 'font-size': 11 }, svg, r.n));
    }
    // ---- таблица статистик
    const fb = v => fmt(back(v, log));
    const rowsT = [['Наблюдений n', s.n], ['Среднее', fb(s.mean)], ['Медиана', fb(s.med)], ['Станд. отклонение σ', log ? '—' : fmt(s.sd)], ['Коэфф. вариации, %', log ? '—' : fmt(s.cv, 1)], ['Асимметрия', fmt(s.skew, 2)], ['Эксцесс', fmt(s.kurt, 2)],
      ['Минимум', fb(s.min)], ['Q1', fb(s.q1)], ['Q3', fb(s.q3)], ['Максимум', fb(s.max)], ['Выбросов по правилу 1,5·IQR', s.nout + ' (' + fmt(s.nout / s.n * 100, 1) + '%)']];
    $('#d-stats').innerHTML = '<h3>Описательные статистики</h3><dl>' + rowsT.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('') + '</dl>' + (log ? '<p class="k">В логарифмической шкале среднее и медиана показаны как 10<sup>среднее(lg x)</sup>, то есть геометрическое среднее.</p>' : '');
    // ---- вывод
    const gap = (s.mean - s.med) / (s.sd || 1), shape = s.skew > .5 ? 'правосторонняя (длинный правый хвост)' : s.skew < -.5 ? 'левосторонняя (длинный левый хвост)' : 'близка к симметричной';
    $('#d-concl').innerHTML = `<h3>Вывод по данным</h3><p><b>${i.l}</b>, ${S.year} г., ${S.region === '00' ? 'Казахстан' : D.rname[S.region]}: среднее ${fb(s.mean)}, медиана ${fb(s.med)}. Асимметрия ${fmt(s.skew, 2)}: форма ${shape}. ` +
      (s.nout ? `По правилу 1,5·IQR найдено выбросов: ${s.nout}. ` : 'Выбросов по правилу 1,5·IQR нет. ') + (Math.abs(gap) > .1 ? 'Среднее ' + (gap > 0 ? 'больше' : 'меньше') + ' медианы: оно «тянется» за хвостом, поэтому для скошенных данных надёжнее медиана.' : 'Среднее и медиана близки: для такой формы подходят обе меры центра.') + '</p>';
    // ---- прогноз
    const truth = gap > .1 ? 0 : gap < -.1 ? 1 : 2;
    pred.set('d|' + S.region + S.year + $('#d-ind').value + $('#d-lvl').value + log + st.ex.size, 'Что больше для этого распределения: среднее или медиана?', ['Среднее больше медианы', 'Медиана больше среднего', 'Примерно равны'], truth,
      () => `Среднее ${fb(s.mean)}, медиана ${fb(s.med)}, асимметрия ${fmt(s.skew, 2)}. Длинный правый хвост поднимает среднее, длинный левый — опускает; медиана к хвосту почти нечувствительна.`);
    regionBoxes();
  }
  function fmtAx(v, i) { return i.k.includes('share') || i.k === 'mean_age_est' || i.k === 'dependency_ratio' ? fmt(v, v % 1 ? 1 : 0) : fmtC(v); }

  /* Сравнение регионов: боксплоты по районам каждого региона */
  function regionBoxes() {
    const i = ind(), log = $('#d-log').checked, lv = $('#d-lvl').value, host = $('#d-reg');
    const by = {};
    D.dist.forEach(r => { if (r.year === S.year && r[i.k] != null && (lv === 'all' || r.level === lv) && (!log || r[i.k] > 0) && !st.ex.has(r.kato)) (by[r.region_code] = by[r.region_code] || []).push(log ? Math.log10(r[i.k]) : r[i.k]); });
    const list = Object.keys(by).filter(c => by[c].length >= 3).map(c => ({ c, s: desc(by[c]) })).sort((a, b) => b.s.med - a.s.med);
    if (!list.length) { host.innerHTML = '<p class="empty">Нет данных.</p>'; return; }
    const rh = 22, W = 760, H = 34 + list.length * rh + 30, L = 150, R = 20, fv = v => fmtAx(back(v, log), i);
    const svg = mkSvg(host, W, H, 'Боксплоты по регионам');
    const mn = Math.min(...list.map(o => o.s.min)), mx = Math.max(...list.map(o => o.s.max)), p = (mx - mn) * .03 || 1, X = lin(mn - p, mx + p, L, W - R);
    const tk = log ? SIM.logTicks(mn - p, mx + p) : niceTicks(mn - p, mx + p, 7);
    tk.forEach(t => { E('line', { x1: X(t), x2: X(t), y1: 14, y2: H - 28, stroke: C.grid }, svg); E('text', { x: X(t), y: H - 12, 'text-anchor': 'middle', fill: C.mute, 'font-size': 11 }, svg, fv(t)); });
    list.forEach((o, q) => {
      const y = 24 + q * rh, s = o.s, sel = S.region === o.c, col = sel ? C.teal : C.blue;
      const g = E('g', { style: 'cursor:pointer', tabindex: 0, role: 'button', 'aria-label': D.rname[o.c] }, svg);
      if (sel) E('rect', { x: 4, y: y - 10, width: W - 8, height: rh - 2, rx: 6, fill: 'rgba(0,229,192,.10)' }, g);
      E('text', { x: L - 8, y: y + 4, 'text-anchor': 'end', fill: sel ? C.teal : C.white, 'font-size': 12 }, g, shortName(D.rname[o.c]));
      E('line', { x1: X(s.wlo), x2: X(s.whi), y1: y, y2: y, stroke: col, 'stroke-width': 1.5 }, g);
      E('rect', { x: X(s.q1), y: y - 6, width: Math.max(2, X(s.q3) - X(s.q1)), height: 12, rx: 3, fill: sel ? 'rgba(0,229,192,.35)' : 'rgba(0,191,255,.3)', stroke: col, 'stroke-width': 1.5 }, g);
      E('line', { x1: X(s.med), x2: X(s.med), y1: y - 7, y2: y + 7, stroke: C.pink, 'stroke-width': 2.5 }, g);
      s.sorted.filter(v => v < s.lo || v > s.hi).forEach(v => E('circle', { cx: X(v), cy: y, r: 3, fill: 'none', stroke: C.pink, 'stroke-width': 1.4 }, g));
      tipOn(g, () => `<b>${D.rname[o.c]}</b><br>территорий: ${s.n}<br>медиана ${fv(s.med)}<br>Q1 ${fv(s.q1)} — Q3 ${fv(s.q3)}<br>выбросов: ${s.nout}`);
      const go = () => { SIM.setRegion(o.c); };
      g.addEventListener('click', go); g.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    });
  }

  SIM.scenes.dist = { init, update };
})();
