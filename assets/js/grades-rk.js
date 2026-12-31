/* Баллы РК1, РК2, экзамена и Bell Curve. С сервера приходят только обобщённые данные без имён; личный балл — по e-mail и коду доступа. */
(function () {
  const $ = s => document.querySelector(s), cfg = window.STAT1 || {}, live = /^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '');
  const N = { rk1: 'РК1', rk2: 'РК2', exam: 'Экзамен', total: 'Итог' }, KEYS = Object.keys(N), MIN = 5;
  const G = [[95, 'A'], [90, 'A-'], [85, 'B+'], [80, 'B'], [75, 'B-'], [70, 'C+'], [65, 'C'], [60, 'C-'], [55, 'D+'], [50, 'D'], [25, 'FX'], [0, 'F']];
  const letter = x => G.find(g => x >= g[0])[1], f = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toString().replace('.', ',');
  const LET = ['F', 'F', 'F/FX', 'FX', 'FX', 'D, D+', 'C-, C', 'C+, B-', 'B, B+', 'A-, A'], REF = { m: 70, s: 14.5 };
  /* Учебный пример: придуманная группа из 40 человек, к реальным оценкам отношения не имеет */
  const DEMO = { rk1: { n: 40, mean: 71.4, sd: 14.2, median: 72, hist: [0, 0, 0, 1, 2, 5, 9, 12, 8, 3], low: 3, high: 3 }, rk2: { n: 40, mean: 74.8, sd: 13.1, median: 75.5, hist: [0, 0, 0, 0, 2, 3, 8, 12, 10, 5], low: 2, high: 5 }, exam: { n: 40, mean: 68.9, sd: 15.6, median: 69.5, hist: [0, 0, 0, 2, 3, 6, 10, 9, 7, 3], low: 5, high: 3 }, total: { n: 40, mean: 71.4, sd: 12.3, median: 71.8, hist: [0, 0, 0, 0, 2, 5, 11, 12, 8, 2], low: 2, high: 2 } };
  let data = null, mine = null, cur = 'rk1', demo = false, note = 'Загрузка…';
  const pdf = (x, m, s) => Math.exp(-.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));

  function chart(d, small) {
    const W = small ? 380 : 960, H = small ? 330 : 380, L = small ? 30 : 46, R = 10, T = 26, B = small ? 46 : 58, fs = small ? 11 : 13, has = d && d.hist;
    const n = has ? d.n : 40, top0 = Math.max(4, ...(has ? d.hist : [0]), n * 10 * pdf(REF.m, REF.m, REF.s), has && d.sd > 1 ? n * 10 * pdf(d.mean, d.mean, d.sd) : 0) * 1.12;
    const st = [1, 2, 5, 10, 20, 50, 100].find(s => top0 / s <= 6) || 200, top = Math.ceil(top0 / st) * st;
    const X = v => L + v / 100 * (W - L - R), Y = v => H - B - v / top * (H - T - B), cw = X(10) - X(0);
    const line = (m, s, c, dash) => { let p = ''; for (let x = 0; x <= 100; x += 1) p += (x ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(n * 10 * pdf(x, m, s)).toFixed(1); return `<path d="${p}" fill="none" stroke="${c}" stroke-width="${small ? 2.5 : 3}"${dash ? ' stroke-dasharray="8 6"' : ''}/>`; };
    let s = '';
    if (has) for (let v = 0; v <= top; v += st) s += `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="rgba(157,178,214,.16)"/><text x="${L - 7}" y="${Y(v) + 4}" text-anchor="end" font-size="${fs}">${v}</text>`;
    else s += `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" stroke="rgba(157,178,214,.3)"/>`;
    for (let i = 0; i <= 10; i++) s += `<text x="${X(i * 10)}" y="${H - B + 17}" text-anchor="${i === 10 ? 'end' : 'middle'}" font-size="${fs}">${i * 10}</text>`;
    LET.forEach((t, i) => { if (i > 4) s += `<text x="${X(i * 10 + 5)}" y="${H - B + 35}" text-anchor="middle" font-size="${small ? 9 : 12.5}">${t}</text>`; });
    s += `<text x="${X(25)}" y="${H - B + 35}" text-anchor="middle" font-size="${small ? 9 : 12.5}">F, FX</text>`;
    if (!small) s += `<text x="${(L + W) / 2}" y="${H - 5}" text-anchor="middle" font-size="12.5">Баллы и буквенная оценка</text>`;
    if (has) d.hist.forEach((c, i) => { if (!c) return; const y = Y(c); s += `<rect x="${X(i * 10) + cw * .09}" y="${y}" width="${cw * .82}" height="${Y(0) - y}" rx="4" fill="${i < 5 ? '#FF4F91' : i === 9 ? '#00E5C0' : '#00BFFF'}" fill-opacity=".55"><title>${i * 10}–${i === 9 ? 100 : i * 10 + 9}: ${c} чел.</title></rect>`; });
    s += line(REF.m, REF.s, '#FFC24B', true); if (has && d.sd >= 2) s += line(d.mean, d.sd, '#FFFFFF');
    if (has) d.hist.forEach((c, i) => { if (c) s += `<text x="${X(i * 10 + 5)}" y="${Y(0) - 8}" text-anchor="middle" font-size="${fs + 1}" font-weight="700" style="fill:#fff">${c}</text>`; });
    const me = mine && !demo ? mine[cur] : null;
    if (me != null) { const x = X(me), a = me > 75 ? 'end' : me < 25 ? 'start' : 'middle'; s += `<line x1="${x}" x2="${x}" y1="${T - 4}" y2="${Y(0)}" stroke="#00E5C0" stroke-width="2.5"/><text x="${x}" y="${T - 10}" text-anchor="${a}" font-size="${fs + 1}" font-weight="700" style="fill:#00E5C0">Вы: ${f(me)}</text>`; }
    const lab = has ? `${N[cur]}: ${d.n} человек, средний балл ${f(d.mean)}, стандартное отклонение ${f(d.sd)}. По интервалам от 0 до 100: ${d.hist.join(', ')}.` : 'Ориентир нормального распределения, баллов группы пока нет.';
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${lab}">${s}</svg>`;
  }
  function quota(d) {
    const q = [['Отлично: A и A- (90–100)', d.high, 15], ['Неудовлетворительно: FX и F (ниже 50)', d.low, 15], ['Оба края вместе', d.high + d.low, 30]];
    return '<div class="gr-q">' + q.map(([t, c, lim]) => { const p = c / d.n * 100, st = p <= lim ? ['gr-ok', 'в норме'] : p <= lim + 5 ? ['gr-mid', 'в пределах допуска'] : ['gr-bad', 'выше нормы']; return `<div>${t}<b>${f(p)}% (${c} чел.)</b>Норма: до ${lim}%, допуск +5%. <em class="${st[0]}">${st[1]}</em></div>`; }).join('') + '</div>';
  }
  function draw() {
    const D = demo ? DEMO : data, d = D && D[cur], has = d && d.hist;
    $('#gr-kpi').innerHTML = KEYS.map(k => { const x = data && data[k], h = x && x.hist; return `<div class="mt"><span>${N[k]}${k === 'total' ? ' за курс' : ''}, средний балл</span><b>${h ? f(x.mean) : '—'}</b><i>${h ? `медиана ${f(x.median)}, оценено: ${x.n}` : x && x.n ? `оценено: ${x.n}, нужно от ${MIN}` : 'баллов пока нет'}</i></div>`; }).join('');
    document.querySelectorAll('#gr-sw button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === cur));
    $('#gr-demo').hidden = !demo; $('#gr-try').textContent = demo ? 'Скрыть учебный пример' : 'Показать учебный пример'; $('#gr-try').hidden = !demo && !!has;
    $('#gr-ms').innerHTML = has ? `<span>Средний балл μ = <b>${f(d.mean)}</b></span><span>Стандартное отклонение σ = <b>${f(d.sd)}</b></span><span>n = <b>${d.n}</b></span>` : '';
    $('#gr-note').textContent = has ? '' : D ? (d && d.n ? `${N[cur]}: оценено ${d.n}. График появится, когда оценок будет не меньше ${MIN}: в маленькой группе по нему можно узнать чужой балл.` : `${N[cur]}: баллов пока нет. Показан только ориентир.`) : note;
    $('#gr-l').innerHTML = chart(d, false); $('#gr-s').innerHTML = chart(d, true); $('#gr-q').innerHTML = has ? quota(d) : '';
    $('#gr-lg').innerHTML = (has ? '<span><i style="background:#00BFFF"></i>Число студентов</span><span><i class="l" style="border-color:#fff"></i>Нормальная кривая с μ и σ группы</span>' : '') + '<span><i class="l" style="border-color:#FFC24B;border-top-style:dashed"></i>Ориентир: μ = 70, σ = 14,5</span>';
  }
  const send = b => fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) }).then(r => r.text()).then(JSON.parse);
  async function load() {
    if (!live) { note = 'Сервер оценок не подключён.'; return draw(); }
    try { const s = await send({ action: 'rksummary' }); if (s.ok && s.rk) { data = s.data; if (KEYS.some(k => data[k] && data[k].hist)) demo = false; } else note = 'Баллы РК и экзамена ещё не внесены. Показан только ориентир.'; }
    catch (e) { note = 'Не удалось получить баллы РК и экзамена. Нажмите «Обновить» позже.'; }
    draw();
  }
  function card(j) {
    const v = x => x == null ? '—' : f(x, 2), m = (t, x, i) => `<div class="mt"><span>${t}</span><b>${v(x)}</b><i>${i}</i></div>`, w = x => x == null ? 'балла пока нет' : 'из 100';
    let s = '<h3>РК1, РК2 и экзамен</h3><div class="mts">' + m('РК1', j.rk1, w(j.rk1)) + m('РК2', j.rk2, w(j.rk2)) + m('Рейтинг допуска', j.rating, '(РК1 + РК2) / 2') + m('Экзамен', j.exam, w(j.exam)) + m('Итог за курс', j.total, j.total == null ? 'после экзамена' : 'оценка ' + letter(j.total)) + '</div>';
    if (j.total != null) s += `<p class="k">${v(j.rating)} × 0,6 + ${v(j.exam)} × 0,4 = ${v(j.total)}</p>`;
    else if (j.rating != null && j.exam == null) { const need = t => Math.max(50, Math.ceil((t - j.rating * .6) / .4 - 1e-9)), a = need(90), b = need(70); s += `<p class="k">До экзамена набрано ${f(j.rating * .6)} из 60. ` + (j.rating < 50 ? 'Рейтинг ниже 50: к экзамену не допускают.' : `На экзамене нужно: для C+ (70) — ${b > 100 ? 'недостижимо' : b}, для A- (90) — ${a > 100 ? 'недостижимо' : a}.`) + '</p>'; }
    return s;
  }
  async function me() {
    const email = $('#m-email').value.trim(), code = $('#m-code').value.trim(), h = $('#m-rk'); h.innerHTML = ''; mine = null; draw(); if (!live || !email || !code) return;
    try { const j = await send({ action: 'rkme', email, code }); if (j.ok && j.rk) { mine = j; h.innerHTML = card(j); draw(); } } catch (e) { h.innerHTML = '<p class="k">Не удалось получить баллы РК и экзамена. Попробуйте ещё раз.</p>'; }
  }
  document.addEventListener('DOMContentLoaded', () => {
    $('#gr-sw').innerHTML = KEYS.map(k => `<button type="button" data-k="${k}">${N[k]}</button>`).join('');
    $('#gr-sw').onclick = e => { const b = e.target.closest('button'); if (b) { cur = b.dataset.k; draw(); } };
    $('#gr-try').onclick = () => { demo = !demo; draw(); };
    $('#m-go').addEventListener('click', me); $('#g-refresh').addEventListener('click', load); draw(); load();
  });
})();
