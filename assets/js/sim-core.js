/* Симулятор M1: ядро. Данные открытые (Бюро национальной статистики РК), без ответов и персональных данных. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const C = { blue: '#00BFFF', teal: '#00E5C0', pink: '#FF4F91', violet: '#8B7CFF', white: '#EAF2FF', mute: '#9DB2D6', grid: 'rgba(157,178,214,.16)', axis: 'rgba(157,178,214,.5)' };
  const SIM = window.SIM = { C, S: { region: '00', year: 2025, industry: 'ALL', scene: 'dist' }, D: {}, scenes: {} };

  /* ---------- DOM / SVG ---------- */
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  function E(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  function mkSvg(host, W, H, label) {
    host.innerHTML = '';
    const s = E('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label || 'График', preserveAspectRatio: 'xMidYMid meet' });
    host.appendChild(s); s._W = W; s._H = H; return s;
  }
  const lin = (d0, d1, r0, r1) => v => r0 + (v - d0) / ((d1 - d0) || 1) * (r1 - r0);
  function niceTicks(min, max, n) {
    n = n || 5;
    if (!isFinite(min) || !isFinite(max)) return [0, 1];
    if (min === max) { min -= 1; max += 1; }
    const step0 = (max - min) / n, mag = Math.pow(10, Math.floor(Math.log10(step0))), err = step0 / mag;
    const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
    const t = []; for (let v = Math.ceil(min / step - 1e-9) * step; v <= max + step * 1e-9; v += step) t.push(+v.toFixed(12));
    return t;
  }
  const nfC = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 1 });
  const fmtC = v => v == null || isNaN(v) ? '—' : nfC.format(v);
  function fmt(v, d) {
    if (v == null || isNaN(v)) return '—';
    if (d == null) d = Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 100 ? 1 : 2;
    return Number(v).toLocaleString('ru-RU', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function axisX(svg, sc, y, ticks, f, label, top, grid) {
    ticks.forEach(t => {
      const x = sc(t);
      if (grid) E('line', { x1: x, x2: x, y1: top, y2: y, stroke: C.grid }, svg);
      E('line', { x1: x, x2: x, y1: y, y2: y + 4, stroke: C.axis }, svg);
      E('text', { x, y: y + 17, 'text-anchor': 'middle', fill: C.mute, 'font-size': 11 }, svg, f(t));
    });
    E('line', { x1: sc(ticks[0]) - 0, x2: sc(ticks[ticks.length - 1]), y1: y, y2: y, stroke: C.axis }, svg);
    if (label) E('text', { x: (sc(ticks[0]) + sc(ticks[ticks.length - 1])) / 2, y: y + 34, 'text-anchor': 'middle', fill: C.mute, 'font-size': 12 }, svg, label);
  }
  function axisY(svg, sc, x, ticks, f, label, right, grid) {
    ticks.forEach(t => {
      const y = sc(t);
      if (grid) E('line', { x1: x, x2: grid, y1: y, y2: y, stroke: C.grid }, svg);
      E('text', { x: x - 6, y: y + 4, 'text-anchor': 'end', fill: C.mute, 'font-size': 11 }, svg, f(t));
    });
    if (label) { const t = E('text', { x: 12, y: (sc(ticks[0]) + sc(ticks[ticks.length - 1])) / 2, 'text-anchor': 'middle', fill: C.mute, 'font-size': 12, transform: `rotate(-90 12 ${(sc(ticks[0]) + sc(ticks[ticks.length - 1])) / 2})` }, svg, label); }
  }

  /* ---------- Подсказка ---------- */
  let tip;
  function tipInit() { tip = document.createElement('div'); tip.className = 'tip'; tip.setAttribute('role', 'status'); document.body.appendChild(tip); }
  function tipOn(node, html) {
    const show = ev => {
      tip.innerHTML = typeof html === 'function' ? html() : html; tip.style.opacity = 1;
      const w = tip.offsetWidth, x = Math.min(ev.clientX + 14, innerWidth - w - 8);
      tip.style.left = Math.max(6, x) + 'px'; tip.style.top = (ev.clientY + 16) + 'px';
    };
    node.addEventListener('mousemove', show); node.addEventListener('mouseenter', show);
    node.addEventListener('mouseleave', () => { tip.style.opacity = 0; });
    node.addEventListener('focus', ev => { const r = node.getBoundingClientRect(); show({ clientX: r.left + r.width / 2, clientY: r.top }); });
    node.addEventListener('blur', () => { tip.style.opacity = 0; });
  }

  /* ---------- Статистика ---------- */
  const sum = a => a.reduce((s, v) => s + v, 0);
  const mean = a => sum(a) / a.length;
  function quant(sorted, p) { const h = (sorted.length - 1) * p, lo = Math.floor(h), hi = Math.ceil(h); return sorted[lo] + (h - lo) * (sorted[hi] - sorted[lo]); }
  const sd = a => { const m = mean(a); return a.length > 1 ? Math.sqrt(sum(a.map(v => (v - m) ** 2)) / (a.length - 1)) : 0; };
  function skew(a) { const n = a.length; if (n < 3) return NaN; const m = mean(a), s = sd(a); if (!s) return 0; return n / ((n - 1) * (n - 2)) * sum(a.map(v => ((v - m) / s) ** 3)); }
  function kurt(a) { const n = a.length; if (n < 4) return NaN; const m = mean(a), s = sd(a); if (!s) return 0; return n * (n + 1) / ((n - 1) * (n - 2) * (n - 3)) * sum(a.map(v => ((v - m) / s) ** 4)) - 3 * (n - 1) ** 2 / ((n - 2) * (n - 3)); }
  function desc(a) {
    const s = a.slice().sort((x, y) => x - y), n = s.length, m = mean(s), q1 = quant(s, .25), q3 = quant(s, .75), iqr = q3 - q1;
    const lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr, inl = s.filter(v => v >= lo && v <= hi);
    return { n, mean: m, med: quant(s, .5), sd: sd(s), cv: m ? sd(s) / Math.abs(m) * 100 : NaN, skew: skew(s), kurt: kurt(s), min: s[0], max: s[n - 1], q1, q3, iqr, lo, hi, wlo: inl.length ? inl[0] : s[0], whi: inl.length ? inl[inl.length - 1] : s[n - 1], nout: n - inl.length, sorted: s };
  }
  function corr(x, y) {
    const n = x.length; if (n < 3) return NaN; const mx = mean(x), my = mean(y);
    let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
    return sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN;
  }
  function ranks(a) {
    const idx = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]), r = Array(a.length);
    for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; const rk = (i + j) / 2 + 1; for (let k = i; k <= j; k++) r[idx[k][1]] = rk; i = j + 1; }
    return r;
  }
  function ols(x, y) {
    const n = x.length; if (n < 3) return null; const mx = mean(x), my = mean(y);
    let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; }
    if (!sxx) return null; const b1 = sxy / sxx, b0 = my - b1 * mx, r = corr(x, y);
    return { b1, b0, r, r2: r * r, n, rho: corr(ranks(x), ranks(y)) };
  }
  const chaddock = r => { const a = Math.abs(r); return a < .1 ? 'практически отсутствует' : a < .3 ? 'слабая' : a < .5 ? 'умеренная' : a < .7 ? 'заметная' : a < .9 ? 'высокая' : 'весьма высокая'; };

  /* ---------- Виджет «Сделайте прогноз» ---------- */
  function Pred(host) {
    let key = null, done = null;
    return {
      set(k, q, opts, truth, explain) {
        if (k === key && done != null) return;
        if (k !== key) done = null; key = k;
        host.innerHTML = '';
        host.classList.add('pred');
        const h = document.createElement('div'); h.className = 'pq'; h.innerHTML = '<b>Сделайте прогноз.</b> ' + q; host.appendChild(h);
        const box = document.createElement('div'); box.className = 'po'; host.appendChild(box);
        const out = document.createElement('div'); out.className = 'pe'; host.appendChild(out);
        opts.forEach((o, i) => {
          const b = document.createElement('button'); b.type = 'button'; b.textContent = o; box.appendChild(b);
          b.onclick = () => {
            done = i; $$('button', box).forEach((x, j) => { x.disabled = true; x.classList.toggle('ok', j === truth); x.classList.toggle('bad', j === i && i !== truth); });
            out.innerHTML = (i === truth ? '<b class="g">Верно.</b> ' : '<b class="r">Не совсем.</b> ') + explain();
          };
        });
      }
    };
  }

  /* ---------- Данные ---------- */
  function tbl(j) { return j.rows.map(r => { const o = {}; j.cols.forEach((c, i) => { o[c] = r[i]; }); return o; }); }
  SIM.load = async function (base) {
    const get = n => fetch(base + n).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return r.json(); });
    const [reg, dis, ind, pyr] = await Promise.all([get('kz_region_year.json'), get('kz_district_year.json'), get('kz_industry_year.json'), get('kz_pyramid.json')]);
    const D = SIM.D;
    D.reg = tbl(reg); D.dist = tbl(dis); D.ind = tbl(ind); D.pyr = pyr;
    D.regions = []; const seen = {};
    D.reg.forEach(r => { if (!seen[r.territory_code]) { seen[r.territory_code] = 1; D.regions.push({ code: r.territory_code, name: r.territory }); } });
    D.rname = {}; D.regions.forEach(r => { D.rname[r.code] = r.name; });
    D.regYears = Array.from(new Set(D.reg.map(r => r.year))).sort((a, b) => a - b);
    D.industries = []; const si = {};
    D.ind.forEach(r => { if (!si[r.industry_code]) { si[r.industry_code] = 1; D.industries.push({ code: r.industry_code, name: r.industry }); } });
    D.iname = {}; D.industries.forEach(i => { D.iname[i.code] = i.name; });
    // индексы для быстрого доступа
    D.regBy = {}; D.reg.forEach(r => { D.regBy[r.territory_code + '|' + r.year] = r; });
    D.indBy = {}; D.ind.forEach(r => { D.indBy[r.territory_code + '|' + r.year + '|' + r.industry_code] = r; });
  };
  const shortName = n => n.replace('Республика Казахстан', 'Казахстан').replace('Западно-Казахстанская', 'Западно-Каз.').replace('Северо-Казахстанская', 'Северо-Каз.').replace('Восточно-Казахстанская', 'Восточно-Каз.');
  const SHORT = { A: 'Сельское, лесное и рыбное хозяйство', 'B-E': 'Промышленность', F: 'Строительство', G: 'Торговля; ремонт автомобилей', H: 'Транспорт и складирование', I: 'Проживание и питание', J: 'Информация и связь', K: 'Финансы и страхование', L: 'Операции с недвижимостью', M: 'Наука и проф. деятельность', N: 'Админ. и вспомогательные услуги', O: 'Госуправление и оборона', P: 'Образование', Q: 'Здравоохранение и соцуслуги', R: 'Искусство, развлечения, отдых', S: 'Прочие услуги', T: 'Домашние хозяйства' };
  function logTicks(a, b) { const t = []; for (let k = Math.floor(a) - 1; k <= Math.ceil(b); k++) [1, 2, 5].forEach(m => { const v = Math.log10(m * Math.pow(10, k)); if (v >= a - 1e-9 && v <= b + 1e-9) t.push(v); }); return t.length >= 2 ? t : niceTicks(a, b, 6); }
  const shortInd = n => n.length > 44 ? n.slice(0, 42).replace(/[ ,;]+$/, '') + '…' : n;

  /* Показатели регионального уровня; для выбранной отрасли добавляются ind_* поля. */
  SIM.REG_IND = [
    { k: 'population', l: 'Население, чел.', log: 1 },
    { k: 'share_urban_pct', l: 'Доля городского населения, %' },
    { k: 'share_female_pct', l: 'Доля женщин, %' },
    { k: 'share_0_14_pct', l: 'Доля детей 0–14 лет, %' },
    { k: 'share_65_plus_pct', l: 'Доля 65 лет и старше, %' },
    { k: 'dependency_ratio', l: 'Нагрузка на 100 трудоспособных' },
    { k: 'mean_age_est', l: 'Средний возраст (оценка), лет' },
    { k: 'grp_mln_kzt', l: 'ВРП, млн тг', log: 1 },
    { k: 'grp_per_capita_kzt', l: 'ВРП на душу, тг', log: 1 },
    { k: 'vds_per_capita_kzt', l: 'ВДС на душу, тг', log: 1 },
    { k: 'median_wage_total_kzt', l: 'Медианная зарплата, тг' },
    { k: 'prod_index_total_pct', l: 'Индекс производительности труда, %' },
    { k: 'ind_vds', l: 'ВДС отрасли, млн тг', log: 1, ind: 1 },
    { k: 'ind_vds_pc', l: 'ВДС отрасли на душу, тг', log: 1, ind: 1 },
    { k: 'ind_share', l: 'Доля отрасли в ВДС, %', ind: 1 },
    { k: 'ind_prod', l: 'Индекс производительности отрасли, %', ind: 1 },
    { k: 'ind_wage', l: 'Медианная зарплата в отрасли, тг', ind: 1 }
  ];
  SIM.DIST_IND = [
    { k: 'population', l: 'Население, чел.', log: 1 },
    { k: 'share_female_pct', l: 'Доля женщин, %' },
    { k: 'share_urban_pct', l: 'Доля городского населения, %' },
    { k: 'share_0_14_pct', l: 'Доля детей 0–14 лет, %' },
    { k: 'share_65_plus_pct', l: 'Доля 65 лет и старше, %' },
    { k: 'dependency_ratio', l: 'Нагрузка на 100 трудоспособных' },
    { k: 'mean_age_est', l: 'Средний возраст (оценка), лет' }
  ];
  /* Строка региона × год с полями отрасли; для ALL отраслевые поля берутся по итогу (ВДС всего). */
  SIM.regRow = function (code, year, ind) {
    const r = SIM.D.regBy[code + '|' + year]; if (!r) return null;
    const o = Object.assign({}, r);
    if (ind && ind !== 'ALL') {
      const x = SIM.D.indBy[code + '|' + year + '|' + ind];
      o.ind_vds = x ? x.vds_mln_kzt : null; o.ind_prod = x ? x.prod_index_pct : null; o.ind_wage = x ? x.median_wage_kzt : null;
      o.ind_vds_pc = x && x.vds_mln_kzt != null && r.population_avg !== undefined ? null : null;
      let tot = 0, any = false; SIM.D.industries.forEach(i => { const y = SIM.D.indBy[code + '|' + year + '|' + i.code]; if (y && y.vds_mln_kzt != null) { tot += y.vds_mln_kzt; any = true; } });
      o.ind_share = x && x.vds_mln_kzt != null && any ? x.vds_mln_kzt / tot * 100 : null;
      o.ind_vds_pc = x && x.vds_mln_kzt != null && r.population ? x.vds_mln_kzt * 1e6 / r.population : null;
    } else {
      o.ind_vds = r.vds_mln_kzt; o.ind_prod = r.prod_index_total_pct; o.ind_wage = r.median_wage_total_kzt; o.ind_share = r.vds_mln_kzt != null ? 100 : null;
      o.ind_vds_pc = r.vds_per_capita_kzt;
    }
    return o;
  };
  SIM.indLabel = (ind) => ind === 'ALL' ? 'все виды деятельности' : (SIM.D.iname[ind] || ind);

  Object.assign(SIM, { $, $$, E, mkSvg, lin, niceTicks, fmt, fmtC, axisX, axisY, tipOn, tipInit, desc, corr, ranks, ols, chaddock, mean, sum, sd, quant, Pred, shortName, shortInd, SHORT, logTicks });
})();
