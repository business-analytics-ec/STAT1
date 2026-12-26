/* Лекция M2, часть 2 (ANOVA): интерактивные блоки (без внешних библиотек) */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const C = { teal: '#00E5C0', blue: '#00BFFF', pink: '#FF4F91', violet: '#8B7CFF', mute: '#9DB2D6', white: '#EAF2FF', line: 'rgba(157,178,214,.25)' };
  const fmt = (v, d) => isFinite(v) ? v.toLocaleString('ru-RU', { maximumFractionDigits: d == null ? 2 : d, minimumFractionDigits: d == null ? 0 : d }).replace('-', '−') : '—';
  const FONT = '12px ui-monospace,monospace';

  /* ---------- общее ---------- */
  const tocA = $$('.toc a[href^="#"]'), secs = tocA.map(a => $(a.getAttribute('href')));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) tocA.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-20% 0px -70% 0px' });
    secs.forEach(x => x && io.observe(x));
  }
  function tabs(sel, pref) {
    const root = $(sel); if (!root) return;
    $$('.tb', root).forEach(b => b.addEventListener('click', () => {
      $$('.tb', root).forEach(x => x.classList.toggle('on', x === b));
      $$('.tp', root.parentNode).forEach(p => { if (p.id.indexOf(pref) === 0) p.classList.toggle('on', p.id === pref + b.dataset.t); });
    }));
  }
  tabs('#code-tabs', 'c-');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function canvas(c) { if (!c.dataset.h) c.dataset.h = c.getAttribute('height'); const h = +c.dataset.h, w = c.clientWidth || 700; c.style.height = h + 'px'; c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return { g, w, h }; }
  const redraw = [];
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => redraw.forEach(f => f()), 120); });
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length, sum = a => a.reduce((s, v) => s + v, 0);
  const box = q => '<div><i>' + q[0] + '</i><b>' + q[1] + '</b></div>';
  const pf = p => p < .001 ? '< 0,001' : fmt(p, 3), pe = p => p < .001 ? '< 0,001' : '= ' + fmt(p, 3);
  /* хвост F-распределения через неполную бета-функцию */
  function lg(x) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .001208650973866179, -5.395239384953e-6]; let y = x, t = x + 5.5, s = 1.000000000190015; t -= (x + .5) * Math.log(t); c.forEach(k => { s += k / ++y; }); return -t + Math.log(2.5066282746310005 * s / x); }
  function cf(a, b, x) { let c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / d; let h = d; for (let m = 1; m < 300; m++) { let k = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)); d = 1 / (1 + k * d); c = 1 + k / c; h *= d * c; k = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 / (1 + k * d); c = 1 + k / c; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-10) break; } return h; }
  function ib(a, b, x) { if (x <= 0) return 0; if (x >= 1) return 1; const t = Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? t * cf(a, b, x) / a : 1 - t * cf(b, a, 1 - x) / b; }
  const Fsf = (F, a, b) => F <= 0 ? 1 : ib(b / 2, a / 2, b / (b + a * F));
  const Fcrit = (al, a, b) => { let l = 0, h = 1000; for (let i = 0; i < 60; i++) { const m = (l + h) / 2; if (Fsf(m, a, b) > al) l = m; else h = m; } return l; };

  /* ---------- 1. накопление ошибки ---------- */
  (function () {
    const k = $('#mc-k');
    function show() { const g = +k.value, m = g * (g - 1) / 2, p = 1 - Math.pow(.95, m); $('#mc-v').textContent = g; $('#mc-s').innerHTML = [['Попарных сравнений m', m], ['Хотя бы одна ложная тревога', fmt(p * 100, 0) + '%']].map(box).join(''); $('#mc-o').innerHTML = g === 2 ? 'Две группы, одно сравнение: достаточно t-критерия. ANOVA дал бы тот же вывод, что и t-критерий с равными дисперсиями: F = t².' : 'Вместо обещанных 5% риск ложного вывода — около <b>' + fmt(p * 100, 0) + '%</b>.'; }
    k.addEventListener('input', show); show();
  })();

  /* ---------- точки по группам ---------- */
  function strip(cv, groups, names, cols, lo, hi, step) {
    const { g, w, h } = canvas(cv), L = 46, R = 14, T = 12, B = h - 28, Y = v => B - (v - lo) / (hi - lo) * (B - T), cw = (w - L - R) / groups.length;
    g.clearRect(0, 0, w, h); g.font = FONT; g.textAlign = 'right';
    for (let v = lo; v <= hi + 1e-9; v += step) { g.strokeStyle = C.line; g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(w - R, Y(v)); g.stroke(); g.fillStyle = C.mute; g.fillText(fmt(v, 0), L - 7, Y(v) + 4); }
    const gm = mean([].concat.apply([], groups)); g.strokeStyle = C.mute; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(L, Y(gm)); g.lineTo(w - R, Y(gm)); g.stroke(); g.setLineDash([]);
    groups.forEach((a, k) => {
      const x = L + (k + .5) * cw; g.fillStyle = cols[k];
      a.forEach((v, i) => { g.globalAlpha = .75; g.beginPath(); g.arc(x + ((i * .618034) % 1 - .5) * Math.min(cw * .55, 150), Y(v), 5, 0, 7); g.fill(); }); g.globalAlpha = 1;
      const m = mean(a), r = Math.min(cw * .36, 95); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - r, Y(m)); g.lineTo(x + r, Y(m)); g.stroke(); g.lineWidth = 1;
      g.fillStyle = C.white; g.textAlign = 'center'; g.fillText(names[k], x, h - 9);
    });
  }
  const PAL = [C.blue, C.violet, C.teal];

  /* ---------- 2. идея F ---------- */
  (function () {
    const D = $('#av-d'), S = $('#av-s'), N = $('#av-n');
    // фиксированный «шум»: у каждой группы средняя 0 и стандартное отклонение ровно 1
    let seed = 77; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const raw = [0, 1, 2].map(() => Array.from({ length: 40 }, () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())));
    function show() {
      const d = +D.value, s = +S.value, n = +N.value;
      const G = raw.map((r, k) => { const a = r.slice(0, n), m = mean(a), q = Math.sqrt(sum(a.map(v => (v - m) ** 2)) / (n - 1)); return a.map(v => 100 + (k - 1) * d + (v - m) / q * s); });
      const ssb = n * 2 * d * d, ssw = 3 * (n - 1) * s * s, F = (ssb / 2) / (ssw / (3 * n - 3)), p = Fsf(F, 2, 3 * n - 3), eta = ssb / (ssb + ssw), fc = Fcrit(.05, 2, 3 * n - 3);
      $('#av-dv').textContent = d; $('#av-sv').textContent = s; $('#av-nv').textContent = n;
      strip($('#av-c'), G, ['Группа 1', 'Группа 2', 'Группа 3'], PAL, 30, 170, 20);
      $('#av-b').innerHTML = '<span style="background:' + C.pink + ';width:' + eta * 100 + '%">' + (eta > .22 ? 'между группами' : '') + '</span><span style="background:' + C.mute + ';flex:1">' + (eta < .8 ? 'внутри групп' : '') + '</span>';
      $('#av-st').innerHTML = [['SSB между', fmt(ssb, 0)], ['SSW внутри', fmt(ssw, 0)], ['F', fmt(F, 2)], ['F критическое', fmt(fc, 2)], ['p-значение', pf(p)], ['η² = SSB / SST', fmt(eta, 2)]].map(box).join('');
      $('#av-o').innerHTML = d === 0 ? 'Средние выборок совпали: межгруппового разброса нет, F = 0.' : p < .05 ? '<span class="bad">H₀ отклоняется.</span> Различия между средними велики по сравнению с разбросом внутри групп.' : '<span class="ok">H₀ не отклоняется.</span> Такие различия могли возникнуть из-за разброса внутри групп. Уменьшите s или увеличьте n: расстояние между средними не изменится, а вывод может стать другим.';
    }
    [D, S, N].forEach(e => e.addEventListener('input', show)); redraw.push(show); show();
  })();

  /* ---------- 5. цены по районам ---------- */
  (function () {
    const P = [[742, 815, 768, 701, 829, 790, 723, 776], [655, 612, 701, 638, 590, 672, 649, 627], [598, 563, 641, 617, 570, 632, 585, 606]];
    const f = () => strip($('#pr-c'), P, ['Центр', 'Спальный', 'Окраина'], PAL, 550, 850, 50); redraw.push(f); f();
  })();

  /* ---------- 7. взаимодействие ---------- */
  (function () {
    const R = $$('#ix input'), n = 10, ms = 36, df = 36;
    function show() {
      const v = R.map(r => +r.value), G = mean(v); R.forEach(r => { r.parentNode.querySelector('b').textContent = r.value; });
      const cl = [(v[0] + v[1]) / 2, (v[2] + v[3]) / 2], ds = [(v[0] + v[2]) / 2, (v[1] + v[3]) / 2];
      const sa = 2 * n * sum(cl.map(m => (m - G) ** 2)), sb = 2 * n * sum(ds.map(m => (m - G) ** 2)), sab = Math.max(0, n * sum(v.map(m => (m - G) ** 2)) - sa - sb);
      const row = [['Покупатель', sa], ['Скидка', sb], ['Покупатель × скидка', sab]].map(q => { const F = q[1] / ms; return { t: q[0], F: F, p: Fsf(F, 1, df) }; });
      $('#ix-t').innerHTML = '<thead><tr><th>Источник</th><th>F (1; 36)</th><th>p</th><th>Решение при α = 0,05</th></tr></thead><tbody>' + row.map(r => '<tr><td>' + r.t + '</td><td>' + fmt(r.F, 2) + '</td><td>' + pf(r.p) + '</td><td>' + (r.p < .05 ? 'значимо' : 'не значимо') + '</td></tr>').join('') + '</tbody>';
      const e1 = v[1] - v[0], e2 = v[3] - v[2], sg = x => (x > 0 ? '+' : '') + fmt(x, 0), cross = (v[2] - v[0]) * (v[3] - v[1]) < 0, opp = e1 * e2 < 0;
      let h = 'Эффект скидки: у новых <b>' + sg(e1) + '</b>, у постоянных <b>' + sg(e2) + '</b> тыс. тенге. ';
      if (row[2].p >= .05) h += '<span class="ok">Взаимодействие не выявлено</span> (p ' + pe(row[2].p) + '). Главные эффекты можно толковать отдельно.';
      else if (cross) h += '<span class="bad">Взаимодействие беспорядочное</span> (p ' + pe(row[2].p) + '): линии пересекаются. Главные эффекты отдельно не толкуют, решение о скидке принимают для каждой группы.';
      else h += '<span class="bad">Взаимодействие порядковое</span> (p ' + pe(row[2].p) + '): линии не пересекаются. ' + (opp ? 'Но скидка действует на группы в разные стороны, поэтому её эффект тоже толкуют отдельно для каждой группы.' : 'Порядок групп сохраняется, но сила эффекта скидки у них разная.');
      $('#ix-o').innerHTML = h;
      const { g, w, h: H } = canvas($('#ix-c')), L = 46, T = 14, B = H - 30, Y = y => B - (y - 5) / 40 * (B - T), X = [L + (w - L) * .2, L + (w - L) * .8];
      g.clearRect(0, 0, w, H); g.font = FONT; for (let y = 10; y <= 40; y += 10) { g.strokeStyle = C.line; g.beginPath(); g.moveTo(L, Y(y)); g.lineTo(w - 14, Y(y)); g.stroke(); g.fillStyle = C.mute; g.textAlign = 'right'; g.fillText(y, L - 7, Y(y) + 4); }
      g.textAlign = 'center'; g.fillStyle = C.white; g.fillText('без скидки', X[0], H - 9); g.fillText('со скидкой', X[1], H - 9);
      [[v[0], v[1], C.blue], [v[2], v[3], C.pink]].forEach(q => { g.strokeStyle = g.fillStyle = q[2]; g.lineWidth = 3; g.beginPath(); g.moveTo(X[0], Y(q[0])); g.lineTo(X[1], Y(q[1])); g.stroke(); [0, 1].forEach(i => { g.beginPath(); g.arc(X[i], Y(q[i]), 7, 0, 7); g.fill(); g.textAlign = i ? 'left' : 'right'; g.fillText(q[i], X[i] + (i ? 13 : -13), Y(q[i]) + 4); }); }); g.lineWidth = 1;
    }
    const set = b => { b.dataset.v.split(',').forEach((x, i) => { R[i].value = x; }); $$('#ix-p button').forEach(q => q.classList.toggle('right', q === b)); show(); };
    $$('#ix-p button').forEach(b => b.addEventListener('click', () => set(b)));
    R.forEach(r => r.addEventListener('input', () => { $$('#ix-p button').forEach(q => q.classList.remove('right')); show(); })); redraw.push(show); set($('#ix-p button'));
  })();

  /* ---------- тренажёры ---------- */
  function game(id, opts, Q) {
    const r = $(id); if (!r) return;
    const q = $('.gq', r), gb = $('.gb', r), fb = $('.out', r), nx = $('.gnx', r), sc = $('.gsc', r); let i = 0, s = 0, done = false;
    opts.forEach((o, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = o; b.dataset.i = k; gb.appendChild(b); });
    const score = () => { sc.textContent = 'Верно: ' + s + ' из ' + Q.length; };
    function show() {
      done = false; nx.hidden = true; fb.textContent = 'Выберите ответ.'; score();
      $$('button', gb).forEach(b => { b.disabled = false; b.className = ''; });
      const end = i >= Q.length; gb.style.display = end ? 'none' : '';
      q.textContent = end ? 'Готово: ' + s + ' из ' + Q.length : (i + 1) + '. ' + Q[i][0];
      if (end) { fb.textContent = s === Q.length ? 'Всё верно.' : 'Вернитесь к таблице выше и попробуйте ещё раз.'; nx.hidden = false; nx.textContent = 'Начать заново'; } else nx.textContent = 'Далее';
    }
    gb.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || done) return; done = true;
      const ok = +b.dataset.i === Q[i][1]; if (ok) s++; else b.classList.add('wrong');
      $$('button', gb).forEach(x => { x.disabled = true; if (+x.dataset.i === Q[i][1]) x.classList.add('right'); });
      fb.innerHTML = (ok ? '<span class="ok">Верно.</span> ' : '<span class="bad">Нет, правильно: ' + opts[Q[i][1]] + '.</span> ') + Q[i][2]; score(); nx.hidden = false;
    });
    nx.addEventListener('click', () => { if (i >= Q.length) { i = 0; s = 0; } else i++; show(); });
    show();
  }
  game('#g1', ['Однофакторный ANOVA', 'ANOVA Уэлча', 'Краскел – Уоллис', 'Двухфакторный ANOVA', 'ANOVA с повторными измерениями'], [
    ['Зарплаты в четырёх отраслях. Остатки близки к нормальным, Левен: p = 0,41.', 0, 'Один фактор с четырьмя уровнями, нарушений не обнаружено.'],
    ['Зарплаты в трёх отраслях, численность групп разная. Остатки близки к нормальным, Левен: p = 0,002.', 1, 'Дисперсии различаются, поэтому берут вариант без этого требования.'],
    ['Оценки сервиса от 1 до 5 в трёх филиалах, по 9 клиентов.', 2, 'Шкала порядковая, выборки малы: подходит ранговый критерий.'],
    ['Продажи в зависимости от вида упаковки и формата магазина.', 3, 'Два качественных фактора; заодно проверяется их взаимодействие.'],
    ['Одни и те же 30 студентов сдали тест в начале, середине и конце курса.', 4, 'Измерения зависимы: одни и те же люди в трёх моментах времени.']
  ]);

  /* ---------- 9. самопроверка ---------- */
  const Q = [
    ['Что проверяет однофакторный ANOVA?', ['Равенство дисперсий групп', 'Равенство средних нескольких групп', 'Нормальность распределения', 'Связь двух количественных переменных'], 1, 'Дисперсии он сравнивает только как инструмент: гипотеза относится к средним.'],
    ['ANOVA по четырём группам дал p = 0,01 при α = 0,05. Какой вывод верен?', ['Все четыре средние различны', 'Первая группа отличается от остальных', 'Хотя бы одна средняя отличается', 'H₀ верна с вероятностью 1%'], 2, 'Какие именно группы различаются, покажут апостериорные сравнения.'],
    ['4 группы, всего 40 наблюдений. Каковы степени свободы F?', ['3 и 36', '4 и 40', '3 и 39', '4 и 36'], 0, 'k − 1 = 3 и N − k = 36.'],
    ['F = 0,9. Что это означает?', ['Ошибка в расчётах', 'Сильное влияние фактора', 'Средние доказанно равны', 'Различия между группами не превышают обычного разброса внутри групп'], 3, 'При верной H₀ F близко к 1. Равенство средних это не доказывает.'],
    ['SSB = 200, SST = 800. Чему равна η²?', ['4', '0,33', '0,25', '0,75'], 2, '200 / 800 = 0,25: фактор объясняет 25% вариации.'],
    ['Зачем нужен критерий Тьюки?', ['Проверить нормальность', 'Сравнить все пары групп и удержать общую ошибку I рода', 'Проверить равенство дисперсий', 'Рассчитать объём выборки'], 1, 'Обычные попарные t-критерии общую ошибку не контролируют.'],
    ['Скидка повышает чек новых покупателей и снижает чек постоянных, F взаимодействия значим. Что делать?', ['Сообщить только средний эффект скидки', 'Удалить один из факторов', 'Сравнить эффект скидки отдельно в каждой группе', 'Снизить α'], 2, 'При таком взаимодействии средний эффект вводит в заблуждение, нужны простые эффекты.'],
    ['Сколько взаимодействий проверяют в полном плане с тремя факторами?', ['1', '3', '4', '7'], 2, 'Три парных и одно тройное. Вместе с тремя главными эффектами получается семь проверок.']
  ];
  const qd = $('#quiz'), qa = new Array(Q.length).fill(-1);
  Q.forEach((q, i) => { const d = document.createElement('div'); d.className = 'q'; d.innerHTML = '<p>' + (i + 1) + '. ' + q[0] + '</p>' + q[1].map((o, k) => '<label><input type="radio" name="q' + i + '" value="' + k + '"> ' + o + '</label>').join('') + '<div class="fb" id="fb' + i + '"></div>'; qd.appendChild(d); });
  $('#q-res').textContent = 'Отвечено 0 из ' + Q.length + '.';
  qd.addEventListener('change', e => {
    const m = /^q(\d+)$/.exec(e.target.name); if (!m) return; const i = +m[1], v = +e.target.value; qa[i] = v;
    $('#fb' + i).innerHTML = (v === Q[i][2] ? '<span class="ok">Верно.</span> ' : '<span class="bad">Неверно. Правильный ответ: ' + Q[i][1][Q[i][2]] + '.</span> ') + Q[i][3];
    $$('input[name=q' + i + ']').forEach(x => { x.disabled = true; });
    const done = qa.filter(x => x >= 0).length, ok = qa.filter((x, k) => x === Q[k][2]).length;
    $('#q-res').innerHTML = 'Отвечено ' + done + ' из ' + Q.length + '. Верно: <b>' + ok + '</b>.' + (done === Q.length ? (ok >= 6 ? ' Тема усвоена.' : ' Вернитесь к разделам, где были ошибки.') : '');
  });
  window.__m2 = { Fsf: Fsf, Fcrit: Fcrit };
})();
