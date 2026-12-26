/* Сцена 3. Динамика: ряд, цепные и базисные показатели, тренд, скользящая средняя, прогноз (region_year, ВДС по отраслям) */
(function () {
  const { C, S, D, $, E, mkSvg, lin, niceTicks, fmt, fmtC, axisX, axisY, tipOn, Pred, ols, shortName } = SIM;
  let pred;
  const ind = () => SIM.REG_IND[+$('#dy-ind').value];

  function series(code, k) {
    const out = [];
    D.regYears.forEach(y => { const r = SIM.regRow(code, y, S.industry); if (r && r[k] != null && isFinite(r[k])) out.push({ y, v: r[k], note: r.borders_note }); });
    return out;
  }
  function init() {
    SIM.REG_IND.forEach((i, k) => $('#dy-ind').add(new Option(i.l, k)));
    $('#dy-ind').value = SIM.REG_IND.findIndex(i => i.k === 'grp_per_capita_kzt');
    pred = Pred($('#dy-pred'));
    ['dy-ind', 'dy-mode', 'dy-cmp', 'dy-trend', 'dy-ma', 'dy-base'].forEach(id => $('#' + id).addEventListener('change', update));
    $('#dy-fc').addEventListener('input', update);
  }
  function update() {
    const i = ind(), code = S.region, host = $('#dy-chart');
    $('#dy-fc-o').textContent = $('#dy-fc').value;
    let a = series(code, i.k);
    const cmpOn = $('#dy-cmp').checked && code !== '00';
    if (cmpOn && $('#dy-mode').value !== 'idx') $('#dy-mode').value = 'idx';
    const mode = $('#dy-mode').value;
    // базовый год
    const bsel = $('#dy-base'), cur = bsel.value;
    bsel.innerHTML = ''; a.forEach(p => bsel.add(new Option(p.y, p.y))); if (a.length) bsel.value = a.some(p => p.y == cur) ? cur : a[0].y;
    const byear = +bsel.value;
    if (a.length < 3) { host.innerHTML = '<p class="empty">Для этого показателя, территории и отрасли меньше трёх наблюдений. Выберите другой показатель или регион.</p>'; $('#dy-sum').innerHTML = ''; $('#dy-table').innerHTML = ''; $('#dy-note').innerHTML = ''; return; }
    const bv = (a.find(p => p.y === byear) || a[0]).v;
    const f = p => mode === 'idx' ? p.v / bv * 100 : p.v;
    let b = null;
    if (cmpOn) { const bs = series('00', i.k), bb = bs.find(p => p.y === byear); if (bs.length && bb) b = bs.filter(p => p.y >= a[0].y && p.y <= a[a.length - 1].y).map(p => ({ y: p.y, v: p.v / bb.v * 100 })); }
    // тренд
    const pts = a.map(p => ({ y: p.y, v: f(p) })), fit = ols(pts.map(p => p.y), pts.map(p => p.v)), fc = +$('#dy-fc').value;
    const W = 760, H = 360, L = 74, R = 22, T = 18, B = 46;
    const svg = mkSvg(host, W, H, 'Динамика показателя ' + i.l);
    const y0 = Math.min(...pts.map(p => p.y)), y1 = Math.max(...pts.map(p => p.y)) + fc;
    let vals = pts.map(p => p.v); if (b) vals = vals.concat(b.map(p => p.v)); if (fit && fc) for (let t = 1; t <= fc; t++) vals.push(fit.b0 + fit.b1 * (y1 - fc + t));
    let vmin = Math.min(...vals), vmax = Math.max(...vals); const pad = (vmax - vmin) * .1 || Math.abs(vmax) * .1 || 1; vmin -= pad; vmax += pad; if (mode !== 'idx' && vmin > 0 && vmin < vmax * .35) vmin = 0;
    const X = lin(y0, y1, L, W - R), Y = lin(vmin, vmax, H - B, T), yt = niceTicks(vmin, vmax, 5);
    yt.forEach(t => { E('line', { x1: L, x2: W - R, y1: Y(t), y2: Y(t), stroke: C.grid }, svg); E('text', { x: L - 8, y: Y(t) + 4, 'text-anchor': 'end', fill: C.mute, 'font-size': 11 }, svg, mode === 'idx' ? fmt(t, 0) : fmtC(t)); });
    const xt = []; const step = Math.max(1, Math.ceil((y1 - y0 + 1) / 9)); for (let y = y0; y <= y1; y += step) xt.push(y);
    xt.forEach(y => { E('line', { x1: X(y), x2: X(y), y1: H - B, y2: H - B + 4, stroke: C.axis }, svg); E('text', { x: X(y), y: H - B + 18, 'text-anchor': 'middle', fill: C.mute, 'font-size': 11 }, svg, y); });
    E('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, stroke: C.axis }, svg);
    E('text', { x: (L + W - R) / 2, y: H - 6, 'text-anchor': 'middle', fill: C.mute, 'font-size': 12 }, svg, mode === 'idx' ? 'Индекс, ' + byear + ' г. = 100' : i.l);
    if (mode === 'idx') E('line', { x1: L, x2: W - R, y1: Y(100), y2: Y(100), stroke: C.axis, 'stroke-dasharray': '3 4' }, svg);
    const line = (arr, col, w, dash) => E('path', { d: arr.map((p, q) => (q ? 'L' : 'M') + X(p.y).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join(''), fill: 'none', stroke: col, 'stroke-width': w, 'stroke-dasharray': dash || '', 'stroke-linejoin': 'round' }, svg);
    if ($('#dy-trend').checked && fit) { const ps = [y0, y1 - fc]; line(ps.map(y => ({ y, v: fit.b0 + fit.b1 * y })), C.white, 1.6, '6 4'); }
    if ($('#dy-ma').checked) { const ma = pts.map((p, q) => q >= 2 ? { y: p.y, v: (pts[q].v + pts[q - 1].v + pts[q - 2].v) / 3 } : null).filter(Boolean); if (ma.length > 1) line(ma, C.pink, 2, '2 3'); }
    if (fit && fc) { const fp = [{ y: y1 - fc, v: fit.b0 + fit.b1 * (y1 - fc) }]; for (let t = 1; t <= fc; t++) fp.push({ y: y1 - fc + t, v: fit.b0 + fit.b1 * (y1 - fc + t) }); line(fp, C.violet, 2, '1 4'); fp.slice(1).forEach(p => { const c = E('circle', { cx: X(p.y), cy: Y(p.v), r: 4.5, fill: '#061B40', stroke: C.violet, 'stroke-width': 2 }, svg); tipOn(c, () => `<b>Прогноз ${p.y}</b><br>${fmt(p.v)}<br><i>линейный тренд, иллюстрация</i>`); }); }
    if (b) { line(b, C.violet, 2.2); }
    line(pts, C.teal, 2.6);
    pts.forEach((p, q) => { const c = E('circle', { cx: X(p.y), cy: Y(p.v), r: 4, fill: C.teal, stroke: '#061B40', 'stroke-width': 1.5, tabindex: 0 }, svg); tipOn(c, () => `<b>${code === '00' ? 'Казахстан' : D.rname[code]}, ${p.y}</b><br>${fmt(p.v)}${mode === 'idx' ? '' : ''}` + (q ? `<br>к предыдущему году: ${fmt(a[q].v / a[q - 1].v * 100 - 100, 1)}%` : '')); });
    // легенда
    let lx = L + 4; [[(code === '00' ? 'Казахстан' : shortName(D.rname[code])), C.teal, ''], b ? ['Казахстан', C.violet, ''] : null, $('#dy-trend').checked ? ['линейный тренд', C.white, '6 4'] : null, $('#dy-ma').checked ? ['скользящая средняя (3)', C.pink, '2 3'] : null, fc ? ['прогноз тренда', C.violet, '1 4'] : null].filter(Boolean).forEach(l => {
      E('line', { x1: lx, x2: lx + 20, y1: 10, y2: 10, stroke: l[1], 'stroke-width': 2.5, 'stroke-dasharray': l[2] }, svg); E('text', { x: lx + 25, y: 14, fill: C.white, 'font-size': 11.5 }, svg, l[0]); lx += 40 + l[0].length * 6.4;
    });
    // сводка
    const first = a[0], last = a[a.length - 1], n = last.y - first.y, cagr = Math.pow(last.v / first.v, 1 / n) - 1, avgAbs = (last.v - first.v) / n;
    const unit = i.k.includes('pct') || i.k.includes('share') ? ' п.п.' : '';
    const tiles = [['Период', first.y + '–' + last.y, a.length + ' наблюдений'], ['Ср. абсолютный прирост', fmt(avgAbs) + unit, 'в год'], ['Среднегодовой темп роста', fmt((1 + cagr) * 100, 2) + '%', 'среднее геометрическое'], ['Рост за период', fmt(last.v / first.v * 100 - 100, 1) + '%', 'последний к первому']];
    if (fit) tiles.push(['Линейный тренд', (fit.b1 >= 0 ? '+' : '') + fmt(fit.b1) + '/год', 'R² = ' + fmt(fit.r2, 2)]);
    $('#dy-sum').innerHTML = tiles.map(t => `<div class="mt"><span>${t[0]}</span><b>${t[1]}</b><i>${t[2]}</i></div>`).join('');
    // таблица
    let h = '<table class="tb"><thead><tr><th>Год</th><th>Уровень</th><th>Абс. прирост (цепной)</th><th>Темп роста, %</th><th>Темп прироста, %</th><th>Базисный темп роста, % (' + byear + ' = 100)</th></tr></thead><tbody>';
    a.forEach((p, q) => { const pr = q ? a[q - 1] : null, gap = pr && p.y - pr.y > 1; h += `<tr class="${p.y === S.year ? 'cur' : ''}"><td>${p.y}</td><td>${fmt(p.v)}</td>` + (pr && !gap ? `<td>${fmt(p.v - pr.v)}</td><td>${fmt(p.v / pr.v * 100, 1)}</td><td>${fmt(p.v / pr.v * 100 - 100, 1)}</td>` : '<td>—</td><td>—</td><td>—</td>') + `<td>${fmt(p.v / bv * 100, 1)}</td></tr>`; });
    $('#dy-table').innerHTML = h + '</tbody></table>';
    const note = a.find(p => p.note); $('#dy-note').innerHTML = note ? '<div class="warn"><b>Внимание: границы.</b> ' + note.note + ' Сравнивайте годы осторожно.</div>' : '';
    // прогноз
    const truth = fit && fit.r2 < .3 ? 2 : fit && fit.b1 > 0 ? 0 : 1;
    pred.set('y|' + code + $('#dy-ind').value + S.industry, 'Какой тренд вы ожидаете у этого ряда?', ['Растёт', 'Снижается', 'Выраженного тренда нет'], truth, () => `Линейный тренд: ${fit ? (fit.b1 >= 0 ? '+' : '') + fmt(fit.b1) : '—'} за год, R² = ${fit ? fmt(fit.r2, 2) : '—'}. Среднегодовой темп роста — ${fmt((1 + cagr) * 100, 2)}%. Тренд считаем выраженным, если R² не меньше 0,3.`);
  }
  SIM.scenes.dyn = { init, update };
})();
