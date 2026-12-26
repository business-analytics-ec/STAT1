/* Сцена 5. Половозрастная пирамида: регион, год, анимация, сравнение с Казахстаном или другим годом */
(function () {
  const { C, S, D, $, E, mkSvg, lin, niceTicks, fmt, fmtC, tipOn, Pred } = SIM;
  const LAB = ['0–4', '5–9', '10–14', '15–19', '20–24', '25–29', '30–34', '35–39', '40–44', '45–49', '50–54', '55–59', '60–64', '65–69', '70–74', '75–79', '80–84', '85–89', '90–94', '95+'];
  let pred, timer = null;

  function bands(code, year) {
    const d = D.pyr.data[code] && D.pyr.data[code][year]; if (!d || !d.m || !d.f) return null;
    const m = (a) => [a[0] + a[1]].concat(a.slice(2, 20)).concat([a[20] + a[21]]);
    return { m: m(d.m), f: m(d.f) };
  }
  const sm = a => a.reduce((s, v) => s + v, 0);
  function medianAge(t) { const tot = sm(t); let acc = 0; for (let i = 0; i < t.length; i++) { if (acc + t[i] >= tot / 2) return i * 5 + (tot / 2 - acc) / t[i] * 5; acc += t[i]; } return NaN; }

  function init() {
    pred = Pred($('#py-pred'));
    const ys = D.regYears; ys.forEach(y => $('#py-y2').add(new Option(y, y))); $('#py-y2').value = 2009;
    const r = $('#py-year'); r.min = ys[0]; r.max = ys[ys.length - 1];
    r.addEventListener('input', () => SIM.setYear(+r.value));
    ['py-cmp', 'py-y2', 'py-unit'].forEach(id => $('#' + id).addEventListener('change', update));
    $('#py-play').onclick = () => {
      if (timer) { stop(); return; }
      $('#py-play').textContent = '❚❚ Пауза'; $('#py-play').setAttribute('aria-pressed', 'true');
      if (S.year >= ys[ys.length - 1]) SIM.setYear(ys[0]);
      timer = setInterval(() => { if (S.year >= ys[ys.length - 1]) { stop(); return; } SIM.setYear(S.year + 1); }, 650);
    };
  }
  function stop() { clearInterval(timer); timer = null; $('#py-play').textContent = '▶ Воспроизвести 2009–2026'; $('#py-play').setAttribute('aria-pressed', 'false'); }

  function update() {
    const code = S.region, y = S.year, host = $('#py-chart'), cmp = $('#py-cmp').value;
    $('#py-year').value = y; $('#py-year-o').textContent = y;
    $('#py-y2').style.display = cmp === 'year' ? '' : 'none';
    const b = bands(code, y);
    if (!b) { host.innerHTML = '<p class="empty">Для выбранного региона и года нет возрастных данных.</p>'; $('#py-metrics').innerHTML = ''; return; }
    const tot = sm(b.m) + sm(b.f); let unit = $('#py-unit').value;
    let ov = null, ovl = '';
    if (cmp === 'rk' && code !== '00') { ov = bands('00', y); ovl = 'Казахстан, ' + y; unit = 'pct'; }
    if (cmp === 'year') { ov = bands(code, +$('#py-y2').value); ovl = (code === '00' ? 'Казахстан' : D.rname[code]) + ', ' + $('#py-y2').value; }
    const ovTot = ov ? sm(ov.m) + sm(ov.f) : 1;
    const val = (a, t) => unit === 'pct' ? a / t * 100 : a;
    const M = b.m.map(v => val(v, tot)), F = b.f.map(v => val(v, tot)), OM = ov ? ov.m.map(v => val(v, ovTot)) : null, OF = ov ? ov.f.map(v => val(v, ovTot)) : null;
    const mx = Math.max(...M, ...F, ...(OM || [0]), ...(OF || [0])) * 1.08, tk = niceTicks(0, mx, 4), top = tk[tk.length - 1];
    const W = 760, H = 540, cx = W / 2, hw = 300, T = 44, B = 36, rh = (H - T - B) / 20, X = lin(0, top, 0, hw);
    const svg = mkSvg(host, W, H, 'Половозрастная пирамида: ' + (code === '00' ? 'Казахстан' : D.rname[code]) + ', ' + y);
    const f = v => unit === 'pct' ? fmt(v, 1) + '%' : fmtC(v);
    tk.forEach(t => { [-1, 1].forEach(s => { E('line', { x1: cx + s * X(t), x2: cx + s * X(t), y1: T - 4, y2: H - B, stroke: C.grid }, svg); E('text', { x: cx + s * X(t), y: H - B + 15, 'text-anchor': 'middle', fill: C.mute, 'font-size': 11 }, svg, f(t)); }); });
    E('text', { x: cx - hw / 2, y: 16, 'text-anchor': 'middle', fill: C.blue, 'font-size': 14, 'font-weight': 700 }, svg, 'Мужчины ' + fmt(sm(b.m) / tot * 100, 1) + '%');
    E('text', { x: cx + hw / 2, y: 16, 'text-anchor': 'middle', fill: C.pink, 'font-size': 14, 'font-weight': 700 }, svg, 'Женщины ' + fmt(sm(b.f) / tot * 100, 1) + '%');
    for (let i = 0; i < 20; i++) {
      const yy = H - B - (i + 1) * rh, wm = X(M[i]), wf = X(F[i]);
      const rm = E('rect', { x: cx - wm - 1, y: yy + 1.5, width: wm, height: rh - 3, rx: 3, fill: C.blue, opacity: .88 }, svg), rf = E('rect', { x: cx + 1, y: yy + 1.5, width: wf, height: rh - 3, rx: 3, fill: C.pink, opacity: .88 }, svg);
      E('text', { x: cx, y: yy + rh / 2 + 4, 'text-anchor': 'middle', fill: C.white, 'font-size': 10.5, 'paint-order': 'stroke', stroke: '#061B40', 'stroke-width': 3 }, svg, LAB[i]);
      tipOn(rm, () => `<b>Мужчины ${LAB[i]} лет</b><br>${fmt(b.m[i], 0)} чел.<br>${fmt(b.m[i] / tot * 100, 2)}% населения`); tipOn(rf, () => `<b>Женщины ${LAB[i]} лет</b><br>${fmt(b.f[i], 0)} чел.<br>${fmt(b.f[i] / tot * 100, 2)}% населения`);
    }
    if (ov) {
      const path = (arr, s) => { let d = ''; for (let i = 0; i < 20; i++) { const yy0 = H - B - (i + 1) * rh, yy1 = yy0 + rh, xx = cx + s * X(arr[i]); d += (i ? 'L' : 'M') + xx + ' ' + yy1 + 'L' + xx + ' ' + yy0; } return d; };
      E('path', { d: path(OM, -1), fill: 'none', stroke: C.white, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, svg); E('path', { d: path(OF, 1), fill: 'none', stroke: C.white, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, svg);
      E('line', { x1: cx - 90, x2: cx - 66, y1: 34, y2: 34, stroke: C.white, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, svg); E('text', { x: cx - 60, y: 38, fill: C.white, 'font-size': 11.5 }, svg, 'контур: ' + ovl);
    }
    // метрики
    const tt = b.m.map((v, i) => v + b.f[i]), kids = sm(tt.slice(0, 3)), work = sm(tt.slice(3, 13)), old = sm(tt.slice(13)), g50 = sm(tt.slice(10)), ratio = kids / g50;
    const type = ratio > 1.2 ? 'прогрессивный (молодое население)' : ratio < .8 ? 'регрессивный (стареющее население)' : 'стационарный';
    const tiles = [['Население', fmt(tot, 0), 'чел.'], ['Мужчин на 100 женщин', fmt(sm(b.m) / sm(b.f) * 100, 1), ''], ['Медианный возраст', fmt(medianAge(tt), 1), 'лет (по 5-летним группам)'], ['Доля 0–14 / 15–64 / 65+', fmt(kids / tot * 100, 0) + ' / ' + fmt(work / tot * 100, 0) + ' / ' + fmt(old / tot * 100, 0) + '%', 'нагрузка ' + fmt((kids + old) / work * 100, 0) + ' на 100'], ['Тип пирамиды', type, 'доли 0–14 к 50+ = ' + fmt(ratio, 2)]];
    $('#py-metrics').innerHTML = tiles.map(t => `<div class="mt"><span>${t[0]}</span><b>${t[1]}</b><i>${t[2]}</i></div>`).join('');
    // прогноз
    const mi = tt.indexOf(Math.max(...tt)), cand = [mi, (mi + 6) % 20, (mi + 12) % 20], rot = y % 3, opts = cand.map((_, q) => cand[(q + rot) % 3]);
    pred.set('p|' + code + y, 'Какая пятилетняя возрастная группа самая многочисленная?', opts.map(i => LAB[i] + ' лет'), opts.indexOf(mi), () => `Самая многочисленная группа — ${LAB[mi]} лет (${fmt(tt[mi] / tot * 100, 1)}% населения). «Выступы» и «провалы» пирамиды отражают волны рождаемости и миграции прошлых десятилетий.`);
  }
  SIM.scenes.pyr = { init, update, stop };
})();
