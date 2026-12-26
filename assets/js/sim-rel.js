/* Сцена 4. Взаимосвязи: диаграмма рассеяния, корреляция, регрессия, матрица корреляций, квартет Анскомба */
(function () {
  const { C, S, D, $, $$, E, mkSvg, lin, niceTicks, fmt, fmtC, tipOn, Pred, ols, corr, chaddock, shortName } = SIM;
  const st = { ex: new Set(), ans: 0, pts: null };
  let pred;
  const ANS = {
    x: [[10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5], [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5], [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5], [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8]],
    y: [[8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68], [9.14, 8.14, 8.74, 8.77, 9.26, 8.10, 6.13, 3.10, 9.13, 7.26, 4.74], [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73], [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.50, 5.56, 7.91, 6.89]]
  };
  const MAT = ['share_urban_pct', 'share_65_plus_pct', 'dependency_ratio', 'mean_age_est', 'grp_per_capita_kzt', 'median_wage_total_kzt', 'prod_index_total_pct', 'ind_vds_pc'];
  const MATL = { share_urban_pct: 'город %', share_65_plus_pct: '65+ %', dependency_ratio: 'нагрузка', mean_age_est: 'возраст', grp_per_capita_kzt: 'ВРП/душу', median_wage_total_kzt: 'зарплата', prod_index_total_pct: 'произв.', ind_vds_pc: 'ВДС отр.' };
  const lst = () => $('#rl-mode').value === 'dist' ? SIM.DIST_IND : SIM.REG_IND;

  function fillSel() {
    const l = lst(), px = $('#rl-x').value, py = $('#rl-y').value;
    [['#rl-x', 5], ['#rl-y', 8]].forEach(([id, def]) => { const s = $(id); const cur = s.value; s.innerHTML = ''; l.forEach(i => s.add(new Option(i.l, i.k))); s.value = l.some(i => i.k === cur) ? cur : l[Math.min(def, l.length - 1)].k; });
    if (!px) { $('#rl-x').value = 'share_65_plus_pct'; $('#rl-y').value = $('#rl-mode').value === 'dist' ? 'share_urban_pct' : 'median_wage_total_kzt'; }
  }
  function init() {
    pred = Pred($('#rl-pred'));
    fillSel(); $('#rl-x').value = 'share_urban_pct'; $('#rl-y').value = 'grp_per_capita_kzt'; $('#rl-logy').checked = true;
    $('#rl-mode').addEventListener('change', () => { st.ex.clear(); st.pts = null; $('#rl-logx').checked = false; $('#rl-logy').checked = $('#rl-mode').value === 'reg'; fillSel(); update(); });
    ['rl-x', 'rl-y', 'rl-logx', 'rl-logy', 'rl-line'].forEach(id => $('#' + id).addEventListener('change', () => { st.ex.clear(); update(); }));
    $('#rl-set').addEventListener('change', () => { st.ans = +$('#rl-set').value; st.pts = null; update(); });
    $('#rl-reset').onclick = () => { st.ex.clear(); st.pts = null; update(); };
  }
  function getPts() {
    const mode = $('#rl-mode').value, kx = $('#rl-x').value, ky = $('#rl-y').value;
    if (mode === 'ans') { if (!st.pts) st.pts = ANS.x[st.ans].map((x, i) => ({ id: i, n: 'точка ' + (i + 1), x, y: ANS.y[st.ans][i] })); return st.pts; }
    let out = [];
    if (mode === 'reg') D.regions.filter(r => r.code !== '00').forEach(r => { const o = SIM.regRow(r.code, S.year, S.industry); if (o && o[kx] != null && o[ky] != null) out.push({ id: r.code, n: r.name, reg: r.code, x: o[kx], y: o[ky] }); });
    else D.dist.forEach(r => { if (r.year === S.year && (S.region === '00' || r.region_code === S.region) && r[kx] != null && r[ky] != null) out.push({ id: r.kato, n: r.district, reg: r.region_code, sub: r.region, x: r[kx], y: r[ky] }); });
    return out;
  }
  function update() {
    const mode = $('#rl-mode').value, anim = mode === 'ans', host = $('#rl-chart');
    $('#rl-vars').style.display = anim ? 'none' : ''; $('#rl-ans').style.display = anim ? '' : 'none'; $('#rl-matrix-card').style.display = mode === 'reg' ? '' : 'none';
    const l = lst(), ix = l.find(i => i.k === $('#rl-x').value) || l[0], iy = l.find(i => i.k === $('#rl-y').value) || l[1];
    const lx = $('#rl-logx').checked && !anim, ly = $('#rl-logy').checked && !anim;
    let all = getPts(); if (!anim) all = all.filter(p => (!lx || p.x > 0) && (!ly || p.y > 0));
    const act = all.filter(p => !st.ex.has(p.id)), tx = v => lx ? Math.log10(v) : v, ty = v => ly ? Math.log10(v) : v;
    $('#rl-reset').style.display = anim || st.ex.size ? '' : 'none'; $('#rl-reset').textContent = anim ? 'Вернуть исходные точки' : 'Вернуть исключённые (' + st.ex.size + ')';
    if (act.length < 4) { host.innerHTML = '<p class="empty">Слишком мало наблюдений для этого года, региона и показателей. Выберите другой год или показатели.</p>'; $('#rl-stats').innerHTML = ''; $('#rl-concl').innerHTML = ''; matrix(); return; }
    const X = act.map(p => tx(p.x)), Y = act.map(p => ty(p.y)), fit = ols(X, Y);
    const W = 760, H = 430, L = 74, R = 20, T = 16, B = 52;
    let svg = host.firstChild && host.firstChild.tagName === 'svg' ? host.firstChild : null;
    if (svg && anim) { while (svg.firstChild) svg.removeChild(svg.firstChild); } else svg = mkSvg(host, W, H, 'Диаграмма рассеяния');
    const allX = all.map(p => tx(p.x)), allY = all.map(p => ty(p.y));
    let xa = Math.min(...allX), xb = Math.max(...allX), ya = Math.min(...allY), yb = Math.max(...allY);
    if (anim) { xa = 2; xb = 20; ya = 2; yb = 14; } else { const px = (xb - xa) * .06 || 1, py = (yb - ya) * .08 || 1; xa -= px; xb += px; ya -= py; yb += py; }
    const sx = lin(xa, xb, L, W - R), sy = lin(ya, yb, H - B, T), fx = t => lx ? fmtC(Math.pow(10, t)) : (anim ? t : fmtC(t)), fy = t => ly ? fmtC(Math.pow(10, t)) : (anim ? t : fmtC(t));
    (lx ? SIM.logTicks(xa, xb) : niceTicks(xa, xb, 7)).forEach(t => { E('line', { x1: sx(t), x2: sx(t), y1: T, y2: H - B, stroke: C.grid }, svg); E('text', { x: sx(t), y: H - B + 17, 'text-anchor': 'middle', fill: C.mute, 'font-size': 11 }, svg, fx(t)); });
    (ly ? SIM.logTicks(ya, yb) : niceTicks(ya, yb, 6)).forEach(t => { E('line', { x1: L, x2: W - R, y1: sy(t), y2: sy(t), stroke: C.grid }, svg); E('text', { x: L - 8, y: sy(t) + 4, 'text-anchor': 'end', fill: C.mute, 'font-size': 11 }, svg, fy(t)); });
    E('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, stroke: C.axis }, svg); E('line', { x1: L, x2: L, y1: T, y2: H - B, stroke: C.axis }, svg);
    E('text', { x: (L + W - R) / 2, y: H - 8, 'text-anchor': 'middle', fill: C.white, 'font-size': 12.5 }, svg, anim ? 'X' : ix.l + (lx ? ' (lg)' : ''));
    E('text', { x: 14, y: (T + H - B) / 2, 'text-anchor': 'middle', fill: C.white, 'font-size': 12.5, transform: `rotate(-90 14 ${(T + H - B) / 2})` }, svg, anim ? 'Y' : iy.l + (ly ? ' (lg)' : ''));
    if ($('#rl-line').checked && fit) {
      E('line', { x1: sx(xa), x2: sx(xb), y1: sy(fit.b0 + fit.b1 * xa), y2: sy(fit.b0 + fit.b1 * xb), stroke: C.pink, 'stroke-width': 2.4, 'stroke-dasharray': '7 4', 'clip-path': '' }, svg);
    }
    all.forEach(p => {
      const ex = st.ex.has(p.id), sel = !anim && mode === 'reg' && p.reg === S.region;
      const c = E('circle', { cx: sx(tx(p.x)), cy: sy(ty(p.y)), r: sel ? 7 : 5.2, fill: ex ? 'none' : sel ? C.teal : C.blue, 'fill-opacity': ex ? 0 : .72, stroke: ex ? C.mute : sel ? C.white : C.blue, 'stroke-width': sel ? 2 : 1.3, tabindex: 0, style: anim ? 'cursor:grab;touch-action:none' : 'cursor:pointer' }, svg);
      if (!anim) {
        tipOn(c, () => `<b>${p.n}</b>${p.sub ? '<br>' + p.sub : ''}<br>${ix.l}: ${fmt(p.x)}<br>${iy.l}: ${fmt(p.y)}<br><i>${ex ? 'исключено — нажмите, чтобы вернуть' : 'нажмите, чтобы исключить'}</i>`);
        const tog = () => { if (st.ex.has(p.id)) st.ex.delete(p.id); else st.ex.add(p.id); update(); };
        c.addEventListener('click', tog); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
        if (mode === 'reg' && sel) E('text', { x: sx(tx(p.x)) + 10, y: sy(ty(p.y)) - 9, fill: C.teal, 'font-size': 12 }, svg, shortName(p.n));
      } else {
        c.addEventListener('pointerdown', e => { e.preventDefault(); drag = p; svg.setPointerCapture(e.pointerId); c.style.cursor = 'grabbing'; });
      }
    });
    if (anim) {
      svg.onpointermove = e => { if (!drag) return; const m = svg.getScreenCTM().inverse(), pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(m); drag.x = Math.max(xa, Math.min(xb, xa + (q.x - L) / (W - R - L) * (xb - xa))); drag.y = Math.max(ya, Math.min(yb, ya + (H - B - q.y) / (H - B - T) * (yb - ya))); update(); };
      svg.onpointerup = svg.onpointercancel = () => { drag = null; };
    }
    // статистика
    const rows = [['n', act.length], ['Коэфф. корреляции Пирсона r', fmt(fit.r, 3)], ['R² (детерминация)', fmt(fit.r2, 3)], ['Ранговая корреляция Спирмена ρ', fmt(fit.rho, 3)], ['Наклон b₁', fmt(fit.b1, 4)], ['Свободный член b₀', fmt(fit.b0, 3)], ['Теснота связи (шкала Чеддока)', chaddock(fit.r)]];
    $('#rl-stats').innerHTML = '<h3>Корреляция и регрессия</h3><dl>' + rows.map(r => `<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('') + '</dl>' + (anim ? '<p class="k">Перетаскивайте точки и следите за r, R² и линией. Переключайте наборы I–IV.</p>' : '<p class="k">Уравнение: Y = ' + fmt(fit.b0, 3) + (fit.b1 >= 0 ? ' + ' : ' − ') + fmt(Math.abs(fit.b1), 4) + '·X' + (lx || ly ? ' (с учётом логарифмов)' : '') + '.</p>');
    const dir = fit.r > 0 ? 'прямая' : 'обратная';
    $('#rl-concl').innerHTML = anim ? `<h3>Что показывает квартет</h3><p>У всех четырёх наборов практически одинаковы среднее, дисперсия и r ≈ 0,82, но формы разные: линейная связь, дуга, один выброс, одна «рычаговая» точка. Вывод: <b>всегда смотрите на график</b>, а не только на r.</p>` :
      `<h3>Вывод по данным</h3><p>Между «${ix.l}» и «${iy.l}» (${S.year} г., ${mode === 'reg' ? 'регионы' : 'районы'}) связь ${dir}, ${chaddock(fit.r)}: r = ${fmt(fit.r, 2)}, R² = ${fmt(fit.r2, 2)}. Это означает, что вариация X объясняет около ${fmt(fit.r2 * 100, 0)}% вариации Y. Корреляция не доказывает причинность.` + (st.ex.size ? ` Исключено точек: ${st.ex.size}.` : '') + '</p>';
    const truth = Math.abs(fit.r) < .2 ? 2 : fit.r > 0 ? 0 : 1;
    $('#rl-pred').style.display = anim ? 'none' : '';
    if (!anim) pred.set('r|' + mode + S.year + S.region + S.industry + ix.k + iy.k + lx + ly + st.ex.size, 'Какой будет связь между этими показателями?', ['Прямая (r > 0)', 'Обратная (r < 0)', 'Почти нет связи (|r| < 0,2)'], truth, () => `r = ${fmt(fit.r, 2)} (${chaddock(fit.r)}), ρ Спирмена = ${fmt(fit.rho, 2)}. Если ρ заметно отличается от r — посмотрите на выбросы.`);
    else { $('#rl-pred').innerHTML = ''; $('#rl-pred').classList.remove('pred'); $('#rl-pred').style.display = 'none'; }
    matrix();
  }
  let drag = null;

  function matrix() {
    const host = $('#rl-matrix'); if ($('#rl-mode').value !== 'reg') { host.innerHTML = ''; return; }
    const codes = D.regions.filter(r => r.code !== '00').map(r => SIM.regRow(r.code, S.year, S.industry)).filter(Boolean);
    const n = MAT.length, cs = 58, L = 96, T = 98, W = L + n * cs + 10, H = T + n * cs + 10, svg = mkSvg(host, W, H, 'Матрица корреляций');
    const get = k => codes.map(r => r[k]);
    MAT.forEach((k, j) => E('text', { x: L + j * cs + cs / 2, y: T - 8, 'text-anchor': 'start', fill: C.mute, 'font-size': 11, transform: `rotate(-40 ${L + j * cs + cs / 2} ${T - 8})` }, svg, MATL[k]));
    MAT.forEach((ki, q) => {
      E('text', { x: L - 8, y: T + q * cs + cs / 2 + 4, 'text-anchor': 'end', fill: C.mute, 'font-size': 11 }, svg, MATL[ki]);
      MAT.forEach((kj, j) => {
        const xs = [], ys = []; codes.forEach(r => { if (r[ki] != null && r[kj] != null) { xs.push(r[ki]); ys.push(r[kj]); } });
        const r = xs.length >= 4 ? corr(xs, ys) : NaN, a = isNaN(r) ? 0 : Math.abs(r);
        const g = E('g', { style: 'cursor:pointer', tabindex: 0, role: 'button', 'aria-label': MATL[ki] + ' и ' + MATL[kj] }, svg);
        E('rect', { x: L + j * cs + 1, y: T + q * cs + 1, width: cs - 2, height: cs - 2, rx: 6, fill: isNaN(r) ? 'rgba(157,178,214,.08)' : r >= 0 ? C.blue : C.pink, 'fill-opacity': isNaN(r) ? 1 : .12 + a * .78, stroke: ki === $('#rl-y').value && kj === $('#rl-x').value ? C.white : 'none', 'stroke-width': 2 }, g);
        E('text', { x: L + j * cs + cs / 2, y: T + q * cs + cs / 2 + 4, 'text-anchor': 'middle', fill: a > .55 ? '#031024' : C.white, 'font-size': 12, 'font-weight': 600 }, g, isNaN(r) ? '—' : fmt(r, 2));
        tipOn(g, () => `<b>${MATL[ki]} ~ ${MATL[kj]}</b><br>r = ${fmt(r, 3)} (n = ${xs.length})<br>${isNaN(r) ? '' : chaddock(r)}<br><i>нажмите, чтобы открыть график</i>`);
        const go = () => { if (ki === kj) return; $('#rl-x').value = kj; $('#rl-y').value = ki; $('#rl-logx').checked = false; $('#rl-logy').checked = false; st.ex.clear(); update(); host.closest('.scene').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
        g.addEventListener('click', go); g.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
      });
    });
  }
  SIM.scenes.rel = { init, update };
})();
