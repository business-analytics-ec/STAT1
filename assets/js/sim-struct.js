/* Сцена 2. Структура: отраслевая структура ВДС, сдвиги, индексы Гатева и Херфиндаля, структура населения (region_year) */
(function () {
  const { C, S, D, $, E, mkSvg, lin, niceTicks, fmt, axisX, tipOn, Pred, shortName, shortInd, SHORT } = SIM;
  let pred;

  function shares(code, year) {
    const m = {}; let tot = 0;
    D.industries.forEach(i => { const r = D.indBy[code + '|' + year + '|' + i.code]; if (r && r.vds_mln_kzt != null && r.vds_mln_kzt > 0) { m[i.code] = r.vds_mln_kzt; tot += r.vds_mln_kzt; } });
    if (!tot) return null;
    Object.keys(m).forEach(k => { m[k] = m[k] / tot * 100; });
    return m;
  }
  function init() {
    pred = Pred($('#st-pred'));
    const ys = D.regYears.filter(y => y >= 2011 && y <= 2025);
    ys.forEach(y => $('#st-y0').add(new Option(y, y)));
    $('#st-y0').value = 2015;
    ['st-y0', 'st-kind'].forEach(id => $('#' + id).addEventListener('change', update));
  }
  function update() {
    const code = S.region, y1 = S.year, y0 = +$('#st-y0').value, host = $('#st-ind');
    const s1 = shares(code, y1), s0 = shares(code, y0), sk = shares('00', y1);
    $('#st-title').textContent = 'Структура ВДС по видам деятельности: ' + (code === '00' ? 'Казахстан' : D.rname[code]) + ', ' + y1 + ' г.';
    if (!s1) { host.innerHTML = '<p class="empty">Для ' + y1 + ' года отраслевых данных нет (они доступны за 2011–2025 гг.). Выберите другой год.</p>'; $('#st-metrics').innerHTML = ''; ageBars(); return; }
    const keys = Object.keys(s1).sort((a, b) => s1[b] - s1[a]), rh = 25, W = 760, H = 38 + keys.length * rh + 34, L = 250, R = 110;
    const svg = mkSvg(host, W, H, 'Структура ВДС по отраслям');
    const mx = Math.max(...keys.map(k => Math.max(s1[k], s0 ? s0[k] || 0 : 0, code !== '00' && sk ? sk[k] || 0 : 0))) * 1.08, X = lin(0, mx, L, W - R);
    niceTicks(0, mx, 5).forEach(t => { E('line', { x1: X(t), x2: X(t), y1: 20, y2: H - 30, stroke: C.grid }, svg); E('text', { x: X(t), y: H - 14, 'text-anchor': 'middle', fill: C.mute, 'font-size': 11 }, svg, t + '%'); });
    // легенда
    E('rect', { x: L, y: 2, width: 12, height: 10, rx: 2, fill: C.teal }, svg); E('text', { x: L + 17, y: 11, fill: C.white, 'font-size': 11.5 }, svg, y1 + ' г.');
    E('rect', { x: L + 70, y: 3, width: 3, height: 10, fill: C.white }, svg); E('text', { x: L + 80, y: 11, fill: C.white, 'font-size': 11.5 }, svg, y0 + ' г.');
    if (code !== '00') { E('path', { d: `M${L + 142} 2 l5 5 -5 5 -5 -5z`, fill: C.pink }, svg); E('text', { x: L + 154, y: 11, fill: C.white, 'font-size': 11.5 }, svg, 'Казахстан ' + y1 + ' г.'); }
    keys.forEach((k, q) => {
      const y = 28 + q * rh, sel = S.industry === k, d = s0 ? s1[k] - (s0[k] || 0) : null;
      const g = E('g', { style: 'cursor:pointer', tabindex: 0, role: 'button', 'aria-label': D.iname[k] }, svg);
      if (sel) E('rect', { x: 2, y: y - 4, width: W - 4, height: rh - 2, rx: 6, fill: 'rgba(139,124,255,.18)', stroke: C.violet }, g);
      E('text', { x: L - 8, y: y + 12, 'text-anchor': 'end', fill: sel ? C.white : C.mute, 'font-size': 11.5 }, g, SHORT[k] || shortInd(D.iname[k]));
      E('rect', { x: L, y: y, width: Math.max(1, X(s1[k]) - L), height: 14, rx: 3, fill: C.teal, opacity: .9 }, g);
      if (s0 && s0[k] != null) E('rect', { x: X(s0[k]) - 1.5, y: y - 2, width: 3, height: 18, fill: C.white }, g);
      if (code !== '00' && sk && sk[k] != null) E('path', { d: `M${X(sk[k])} ${y} l5 7 -5 7 -5 -7z`, fill: C.pink }, g);
      E('text', { x: W - R + 8, y: y + 12, fill: C.white, 'font-size': 12 }, g, fmt(s1[k], 1) + '%');
      if (d != null) E('text', { x: W - 8, y: y + 12, 'text-anchor': 'end', fill: d >= 0 ? C.teal : C.pink, 'font-size': 11.5 }, g, (d >= 0 ? '+' : '−') + fmt(Math.abs(d), 1) + ' п.п.');
      tipOn(g, () => `<b>${D.iname[k]}</b><br>${y1}: ${fmt(s1[k], 1)}%` + (s0 ? `<br>${y0}: ${fmt(s0[k] || 0, 1)}%<br>сдвиг: ${fmt(d, 1)} п.п.` : '') + (sk ? `<br>Казахстан: ${fmt(sk[k] || 0, 1)}%<br>коэфф. локализации: ${fmt(sk[k] ? s1[k] / sk[k] : NaN, 2)}` : ''));
      const go = () => SIM.setIndustry(sel ? 'ALL' : k);
      g.addEventListener('click', go); g.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    });
    // метрики
    const arr = keys.map(k => s1[k] / 100), hhi = arr.reduce((s, v) => s + v * v, 0);
    const all = Array.from(new Set(Object.keys(s1).concat(s0 ? Object.keys(s0) : [])));
    let gat = null, lin1 = null;
    if (s0) { let a = 0, b = 0, c = 0; all.forEach(k => { const p = (s1[k] || 0) / 100, q = (s0[k] || 0) / 100; a += (p - q) ** 2; b += p * p + q * q; c += Math.abs(p - q); }); gat = Math.sqrt(a / b); lin1 = c / all.length * 100; }
    const top3 = arr.slice(0, 3).reduce((s, v) => s + v, 0) * 100;
    const tiles = [['Индекс Гатева', gat == null ? '—' : fmt(gat, 3), gat == null ? '' : gat < .1 ? 'сдвиги незначительные' : gat < .2 ? 'сдвиги заметные' : 'сдвиги существенные'], ['Линейный коэфф. сдвигов', lin1 == null ? '—' : fmt(lin1, 2) + ' п.п.', 'средний модуль изменения доли'], ['Индекс Херфиндаля', fmt(hhi * 10000, 0), 'эффективно ' + fmt(1 / hhi, 1) + ' отраслей'], ['Доля трёх крупнейших', fmt(top3, 1) + '%', SHORT[keys[0]]]];
    if (S.industry !== 'ALL' && s1[S.industry] != null) tiles.push(['Выбранная отрасль', fmt(s1[S.industry], 1) + '%', 'место ' + (keys.indexOf(S.industry) + 1) + ' из ' + keys.length + (sk && code !== '00' ? '; К лок. = ' + fmt(s1[S.industry] / sk[S.industry], 2) : '')]);
    $('#st-metrics').innerHTML = tiles.map(t => `<div class="mt"><span>${t[0]}</span><b>${t[1]}</b><i>${t[2]}</i></div>`).join('');
    // прогноз
    const ri = D.regions.findIndex(r => r.code === code), rot = (y1 + ri) % 3, top = keys.slice(0, 3), opts = top.map((_, q) => D.iname[top[(q + rot) % 3]]);
    pred.set('s|' + code + y1, 'Какой вид деятельности даёт наибольшую долю ВДС в этой территории?', top.map((_, q) => SHORT[top[(q + rot) % 3]]), opts.indexOf(D.iname[keys[0]]), () => `Наибольшая доля — «${D.iname[keys[0]]}»: ${fmt(s1[keys[0]], 1)}%. Структура — это относительные величины: доли частей в сумме 100%.`);
    ageBars();
  }

  function ageBars() {
    const kind = $('#st-kind').value, y = S.year, host = $('#st-age');
    const defs = { age: { parts: [['pop_0_14', '0–14 лет', C.teal], ['pop_15_64', '15–64 года', C.blue], ['pop_65_plus', '65 и старше', C.pink]], key: 'pop_65_plus' }, urb: { parts: [['population_urban', 'город', C.blue], ['population_rural', 'село', C.teal]], key: 'population_urban' }, sex: { parts: [['population_male', 'мужчины', C.blue], ['population_female', 'женщины', C.pink]], key: 'population_female' } }[kind];
    const rows = D.regions.map(r => D.regBy[r.code + '|' + y] ? { c: r.code, n: r.name, v: D.regBy[r.code + '|' + y] } : null).filter(Boolean);
    const rk = rows.find(r => r.c === '00'), rest = rows.filter(r => r.c !== '00').sort((a, b) => b.v[defs.key] / b.v.population - a.v[defs.key] / a.v.population);
    const list = (rk ? [rk] : []).concat(rest), rh = 23, W = 760, H = 44 + list.length * rh + 24, L = 150, R = 24;
    const svg = mkSvg(host, W, H, 'Структура населения по регионам');
    const X = lin(0, 100, L, W - R);
    defs.parts.forEach((p, q) => { E('rect', { x: L + q * 130, y: 4, width: 12, height: 10, rx: 2, fill: p[2] }, svg); E('text', { x: L + q * 130 + 17, y: 13, fill: C.white, 'font-size': 11.5 }, svg, p[1]); });
    [0, 25, 50, 75, 100].forEach(t => { E('line', { x1: X(t), x2: X(t), y1: 24, y2: H - 22, stroke: C.grid }, svg); E('text', { x: X(t), y: H - 6, 'text-anchor': 'middle', fill: C.mute, 'font-size': 11 }, svg, t + '%'); });
    list.forEach((o, q) => {
      const yy = 30 + q * rh, sel = S.region === o.c, g = E('g', { style: 'cursor:pointer', tabindex: 0, role: 'button', 'aria-label': o.n }, svg);
      if (sel) E('rect', { x: 2, y: yy - 3, width: W - 4, height: rh - 1, rx: 6, fill: 'rgba(0,229,192,.10)' }, g);
      E('text', { x: L - 8, y: yy + 12, 'text-anchor': 'end', fill: sel ? C.teal : C.white, 'font-size': 12 }, g, shortName(o.n));
      let acc = 0; const pops = defs.parts.map(p => o.v[p[0]] || 0), tot = pops.reduce((a, b) => a + b, 0) || 1;
      defs.parts.forEach((p, k) => { const w = pops[k] / tot * 100; E('rect', { x: X(acc), y: yy, width: Math.max(0, X(acc + w) - X(acc) - 1), height: 15, fill: p[2], opacity: .88 }, g); if (w > 7) E('text', { x: X(acc + w / 2), y: yy + 12, 'text-anchor': 'middle', fill: '#031024', 'font-size': 10.5, 'font-weight': 700 }, g, fmt(w, 1)); acc += w; });
      tipOn(g, () => `<b>${o.n}, ${y}</b><br>` + defs.parts.map((p, k) => `${p[1]}: ${fmt(pops[k] / tot * 100, 1)}% (${fmt(pops[k], 0)} чел.)`).join('<br>'));
      const go = () => SIM.setRegion(o.c); g.addEventListener('click', go); g.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
    });
  }
  SIM.scenes.struct = { init, update };
})();
