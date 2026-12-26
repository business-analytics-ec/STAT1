/* Лекция M1: интерактивные блоки (без внешних библиотек) */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const C = { teal: '#00E5C0', blue: '#00BFFF', pink: '#FF4F91', violet: '#8B7CFF', mute: '#9DB2D6', white: '#EAF2FF', line: 'rgba(157,178,214,.25)' };
  const fmt = (v, d) => (v === null || !isFinite(v)) ? '—' : v.toLocaleString('ru-RU', { maximumFractionDigits: d == null ? 2 : d });

  /* ---------- содержание: подсветка ---------- */
  const tocA = $$('.toc a'), secs = tocA.map(a => $(a.getAttribute('href')));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) tocA.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); }), { rootMargin: '-20% 0px -70% 0px' });
    secs.forEach(x => x && io.observe(x));
  }

  /* ---------- 1. карточки видов аналитики ---------- */
  $$('#analytics .flip').forEach(b => b.addEventListener('click', () => b.classList.toggle('on')));

  /* ---------- 2. таблица объект-признак ---------- */
  const INFO = {
    id: ['Код клиента', 'номинальная (идентификатор)', 'Число здесь лишь метка. Среднее кода клиента не имеет смысла. Допустимо: =, ≠, подсчёт.'],
    age: ['Возраст', 'относительная, дискретная (в целых годах)', 'Есть естественный ноль, возможны любые арифметические операции. Допустимы среднее, медиана, мода, дисперсия.'],
    mar: ['Семейное положение', 'номинальная, качественная', 'Категории нельзя упорядочить. Допустимы мода и доли категорий, диаграмма — столбчатая или секторная.'],
    inc: ['Доход', 'относительная, непрерывная', 'Количественный признак с нулём. Допустимы все показатели центра, разброса и формы, гистограмма и ящик с усами.'],
    cls: ['Класс', 'порядковая или дихотомическая (метка класса 1 или 2)', 'Две категории, это целевой признак для задач классификации. Допустимы мода и доли, среднее класса не интерпретируется.']
  };
  const ot = $('#objtbl');
  $$('th[data-k]', ot).forEach((th, ci) => th.addEventListener('click', () => {
    $$('th', ot).forEach(x => x.classList.remove('on')); th.classList.add('on');
    $$('td.hl', ot).forEach(x => x.classList.remove('hl'));
    $$('tbody tr', ot).forEach(tr => tr.children[ci + 1].classList.add('hl'));
    const i = INFO[th.dataset.k];
    $('#objout').innerHTML = '<b>' + i[0] + '</b>: ' + i[1] + '.<br>' + i[2];
  }));

  /* ---------- 3. вкладки ---------- */
  function tabs(sel, pref) {
    const root = $(sel);
    $$('.tb', root).forEach(b => b.addEventListener('click', () => {
      $$('.tb', root).forEach(x => x.classList.toggle('on', x === b));
      $$('.tp', root.parentNode).forEach(p => { if (p.id.indexOf(pref) === 0) p.classList.toggle('on', p.id === pref + b.dataset.t); });
    }));
  }
  tabs('#struct-tabs', 't-'); tabs('#code-tabs', 'c-');

  /* ---------- 4. тренажёр шкал ---------- */
  const SC = ['номинальная', 'порядковая', 'интервальная', 'относительная', 'дихотомическая'];
  const GQ = [
    ['Город проживания', 0, 'Только названия категорий, порядка нет.'],
    ['Место команды на соревновании (1, 2, 3…)', 1, 'Есть порядок, но неизвестно, насколько одна команда лучше другой.'],
    ['Температура воздуха, °C', 2, 'Разности осмысленны, но ноль условный, отношения не имеют смысла.'],
    ['Вес новорождённого, кг', 3, 'Есть естественный ноль, отношения имеют смысл: 4 кг в 1,33 раза больше 3 кг.'],
    ['Пол (мужской, женский)', 4, 'Ровно две категории.'],
    ['Уровень образования (среднее, высшее)', 1, 'Категории упорядочены, расстояния между ними неизвестны.'],
    ['Семейное положение', 0, 'Категории без порядка.'],
    ['Доход, тыс. тенге', 3, 'Есть ноль и осмысленные отношения: доход в 2 раза выше.'],
    ['Год рождения', 2, 'Разности осмысленны (разница в годах), но нуля как «отсутствия времени» нет.']
  ];
  let gi = 0, gs = 0, gdone = false;
  const gb = $('#g-btns');
  SC.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.dataset.i = i; gb.appendChild(b); });
  function gShow() {
    gdone = false; $('#g-fb').textContent = ''; $('#g-next').hidden = true;
    $$('button', gb).forEach(b => { b.disabled = false; b.className = ''; });
    if (gi >= GQ.length) { $('#g-q').textContent = 'Готово: ' + gs + ' из ' + GQ.length; $('#g-fb').innerHTML = gs === GQ.length ? '<span class="ok">Отлично, все шкалы определены верно.</span>' : 'Повторите раздел 4 и попробуйте ещё раз.'; gb.style.display = 'none'; const n = $('#g-next'); n.hidden = false; n.textContent = 'Начать заново'; return; }
    gb.style.display = ''; $('#g-q').textContent = GQ[gi][0]; $('#g-next').textContent = 'Далее';
  }
  gb.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || gdone) return; gdone = true;
    const ok = +b.dataset.i === GQ[gi][1]; if (ok) gs++;
    $$('button', gb).forEach(x => { x.disabled = true; if (+x.dataset.i === GQ[gi][1]) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    $('#g-fb').innerHTML = (ok ? '<span class="ok">Верно.</span> ' : '<span class="bad">Нет, правильно: ' + SC[GQ[gi][1]] + '.</span> ') + GQ[gi][2];
    $('#g-score').textContent = gs + ' / ' + GQ.length; $('#g-next').hidden = false;
  });
  $('#g-next').addEventListener('click', () => { if (gi >= GQ.length) { gi = 0; gs = 0; $('#g-score').textContent = '0 / ' + GQ.length; } else gi++; gShow(); });
  $('#g-score').textContent = '0 / ' + GQ.length; gShow();

  /* ---------- 5. совокупность и выборка ---------- */
  let seed = 20260101; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const POP = Array.from({ length: 2000 }, () => Math.round(Math.exp(4.4 + 0.45 * gauss()) * 10) / 10);
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const sdS = a => { const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1)); };
  const MU = mean(POP), SG = Math.sqrt(POP.reduce((s, v) => s + (v - MU) * (v - MU), 0) / POP.length);
  $('#s-mu').textContent = fmt(MU, 1); $('#s-sg').textContent = fmt(SG, 1);
  const sn = $('#sn'), shist = $('#s-hist tbody'); let sc = 0;
  sn.addEventListener('input', () => $('#sn-v').textContent = sn.value);
  $('#s-go').addEventListener('click', () => {
    const n = +sn.value, idx = new Set(); while (idx.size < n) idx.add(Math.floor(rnd() * POP.length));
    const s = Array.from(idx, i => POP[i]), m = mean(s), d = m - MU; sc++;
    const tr = document.createElement('tr'); tr.innerHTML = '<td>' + sc + '</td><td>' + n + '</td><td>' + fmt(m, 1) + '</td><td>' + fmt(sdS(s), 1) + '</td><td>' + (d >= 0 ? '+' : '') + fmt(d, 1) + '</td>';
    shist.insertBefore(tr, shist.firstChild); while (shist.children.length > 8) shist.removeChild(shist.lastChild);
  });
  $('#s-clr').addEventListener('click', () => { shist.innerHTML = ''; sc = 0; });

  /* ---------- 6. лаборатория описательной статистики ---------- */
  const DEF = [125, 100, 70, 120, 95, 60, 220, 85, 75, 90];
  let data = DEF.slice(), added = 0;
  const cd = $('#lab-dot'), ch = $('#lab-hist'), dpr = Math.min(window.devicePixelRatio || 1, 2);
  function quant(sorted, p) { const pos = (sorted.length - 1) * p, lo = Math.floor(pos), hi = Math.ceil(pos); return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo); }
  function stats(a) {
    const n = a.length, s = a.slice().sort((x, y) => x - y), m = mean(a);
    const r = { n, mean: m, median: quant(s, .5), min: s[0], max: s[n - 1] };
    const cnt = {}; a.forEach(v => cnt[v] = (cnt[v] || 0) + 1); let mx = 0, mode = null; for (const k in cnt) if (cnt[k] > mx) { mx = cnt[k]; mode = +k; }
    r.mode = mx > 1 ? mode : null; r.range = r.max - r.min; r.q1 = quant(s, .25); r.q3 = quant(s, .75); r.iqr = r.q3 - r.q1;
    r.mad = a.reduce((t, v) => t + Math.abs(v - m), 0) / n;
    if (n > 1) { r.var = a.reduce((t, v) => t + (v - m) * (v - m), 0) / (n - 1); r.sd = Math.sqrt(r.var); r.cv = m !== 0 ? r.sd / m * 100 : null; }
    if (n > 2 && r.sd > 0) r.skew = n / ((n - 1) * (n - 2)) * a.reduce((t, v) => t + Math.pow((v - m) / r.sd, 3), 0);
    if (n > 3 && r.sd > 0) r.kurt = n * (n + 1) / ((n - 1) * (n - 2) * (n - 3)) * a.reduce((t, v) => t + Math.pow((v - m) / r.sd, 4), 0) - 3 * Math.pow(n - 1, 2) / ((n - 2) * (n - 3));
    r.lo = r.q1 - 1.5 * r.iqr; r.hi = r.q3 + 1.5 * r.iqr; r.out = a.filter(v => v < r.lo || v > r.hi);
    return r;
  }
  function sizeCanvas(c) { if (!c.dataset.h) c.dataset.h = c.getAttribute('height'); const h = +c.dataset.h, w = c.clientWidth || 700; c.style.height = h + 'px'; c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return { g, w, h }; }
  let xmin = 0, xmax = 300; const PADL = 24, PADR = 24;
  const X = (v, w) => PADL + (v - xmin) / (xmax - xmin) * (w - PADL - PADR);
  const invX = (px, w) => xmin + (px - PADL) / (w - PADL - PADR) * (xmax - xmin);
  let dots = [], drag = -1;
  function axis(g, w, y) {
    g.strokeStyle = C.line; g.fillStyle = C.mute; g.font = '11px ui-monospace,monospace'; g.textAlign = 'center';
    g.beginPath(); g.moveTo(PADL, y); g.lineTo(w - PADR, y); g.stroke();
    const step = (xmax - xmin) > 200 ? 50 : 20;
    for (let v = Math.ceil(xmin / step) * step; v <= xmax; v += step) { const x = X(v, w); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 5); g.stroke(); g.fillText(fmt(v, 0), x, y + 17); }
  }
  function drawDot() {
    const { g, w, h } = sizeCanvas(cd), st = stats(data), by = 118;
    g.clearRect(0, 0, w, h);
    // стопка точек
    const order = data.map((v, i) => i).sort((a, b) => data[a] - data[b]), place = [];
    dots = []; order.forEach(i => { const x = X(data[i], w); let lvl = 0; while (place.some(p => p.l === lvl && Math.abs(p.x - x) < 15)) lvl++; place.push({ x, l: lvl }); dots[i] = { x, y: by - 10 - lvl * 15 }; });
    axis(g, w, by);
    // среднее и медиана
    const lines = [[st.mean, C.pink, 'x̄ ' + fmt(st.mean, 1)], [st.median, C.teal, 'Me ' + fmt(st.median, 1)]];
    lines.forEach((l, k) => { const x = X(l[0], w); g.strokeStyle = l[1]; g.lineWidth = 2; g.setLineDash([5, 3]); g.beginPath(); g.moveTo(x, 12); g.lineTo(x, by); g.stroke(); g.setLineDash([]); g.fillStyle = l[1]; g.font = '600 12px Inter,sans-serif'; g.textAlign = Math.abs(X(st.mean, w) - X(st.median, w)) < 50 ? (k ? 'right' : 'left') : 'center'; g.fillText(l[2], x + (g.textAlign === 'left' ? 4 : g.textAlign === 'right' ? -4 : 0), 10 + (k ? 0 : 0)); });
    g.lineWidth = 1;
    dots.forEach((d, i) => { const isOut = data[i] < st.lo || data[i] > st.hi; g.beginPath(); g.arc(d.x, d.y, 6, 0, 7); g.fillStyle = isOut ? C.pink : C.blue; g.globalAlpha = .9; g.fill(); g.globalAlpha = 1; g.strokeStyle = '#fff'; g.lineWidth = i === drag ? 2 : 0.6; g.stroke(); });
    g.lineWidth = 1;
    // ящик с усами
    const by2 = 168, bh = 22, inside = data.filter(v => v >= st.lo && v <= st.hi), wl = Math.min.apply(null, inside), wh = Math.max.apply(null, inside);
    g.strokeStyle = C.violet; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(wl, w), by2); g.lineTo(X(st.q1, w), by2); g.moveTo(X(st.q3, w), by2); g.lineTo(X(wh, w), by2); g.moveTo(X(wl, w), by2 - 7); g.lineTo(X(wl, w), by2 + 7); g.moveTo(X(wh, w), by2 - 7); g.lineTo(X(wh, w), by2 + 7); g.stroke();
    g.fillStyle = 'rgba(139,124,255,.3)'; g.fillRect(X(st.q1, w), by2 - bh / 2, X(st.q3, w) - X(st.q1, w), bh); g.strokeRect(X(st.q1, w), by2 - bh / 2, X(st.q3, w) - X(st.q1, w), bh);
    g.strokeStyle = C.teal; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(st.median, w), by2 - bh / 2); g.lineTo(X(st.median, w), by2 + bh / 2); g.stroke();
    g.strokeStyle = C.pink; g.lineWidth = 1.5; data.forEach(v => { if (v < st.lo || v > st.hi) { g.beginPath(); g.arc(X(v, w), by2, 5, 0, 7); g.stroke(); } });
    g.lineWidth = 1; g.fillStyle = C.mute; g.font = '11px ui-monospace,monospace'; g.textAlign = 'left'; g.fillText('Q1 ' + fmt(st.q1, 1) + ' · Q3 ' + fmt(st.q3, 1) + ' · IQR ' + fmt(st.iqr, 1), PADL, 200);
  }
  function drawHist() {
    const { g, w, h } = sizeCanvas(ch), st = stats(data); g.clearRect(0, 0, w, h);
    const k = Math.max(3, Math.round(1 + 3.322 * Math.log10(data.length))), lo = st.min, hi = st.max, bw = (hi - lo) / k || 1, cnt = new Array(k).fill(0);
    data.forEach(v => { let b = Math.floor((v - lo) / bw); if (b >= k) b = k - 1; cnt[b]++; });
    const mc = Math.max.apply(null, cnt), base = h - 26, top = 14;
    g.fillStyle = C.mute; g.font = '11px ui-monospace,monospace'; g.textAlign = 'center';
    cnt.forEach((c, i) => { const x0 = X(lo + i * bw, w), x1 = X(lo + (i + 1) * bw, w), bh = (c / mc) * (base - top); const grd = g.createLinearGradient(0, base - bh, 0, base); grd.addColorStop(0, C.blue); grd.addColorStop(1, 'rgba(0,191,255,.25)'); g.fillStyle = grd; g.fillRect(x0 + 1, base - bh, x1 - x0 - 2, bh); g.fillStyle = C.white; if (c) g.fillText(c, (x0 + x1) / 2, base - bh - 4); });
    g.strokeStyle = C.line; g.beginPath(); g.moveTo(PADL, base); g.lineTo(w - PADR, base); g.stroke(); g.fillStyle = C.mute; g.textAlign = 'left'; g.fillText('Гистограмма: ' + k + ' интервалов (правило Стёрджеса), шаг ' + fmt(bw, 1), PADL, h - 6);
  }
  function showStats() {
    const s = stats(data), box = [
      ['n', 'n', s.n, 0, 'СЧЁТ', 'len(x)'], ['x̄ среднее', 'm', s.mean, 2, 'СРЗНАЧ', 'x.mean()'], ['Me медиана', 'md', s.median, 2, 'МЕДИАНА', 'x.median()'], ['Mo мода', '', s.mode, 2, 'МОДА.ОДН', 'x.mode()[0]'],
      ['Минимум', '', s.min, 2, 'МИН', 'x.min()'], ['Максимум', '', s.max, 2, 'МАКС', 'x.max()'], ['Размах', '', s.range, 2, '', 'x.max()-x.min()'], ['Q1', '', s.q1, 2, 'КВАРТИЛЬ.ВКЛ', 'x.quantile(.25)'], ['Q3', '', s.q3, 2, 'КВАРТИЛЬ.ВКЛ', 'x.quantile(.75)'], ['IQR', '', s.iqr, 2, '', 'Q3-Q1'],
      ['Ср. лин. откл.', '', s.mad, 2, 'СРОТКЛ', '(x-x.mean()).abs().mean()'], ['Дисперсия s²', '', s.var, 2, 'ДИСП.В', 'x.var()'], ['Станд. откл. s', '', s.sd, 2, 'СТАНДОТКЛОН.В', 'x.std()'], ['Коэфф. вариации, %', '', s.cv, 1, '', 'x.std()/x.mean()*100'], ['Асимметрия', '', s.skew, 2, 'СКОС', 'x.skew()'], ['Эксцесс', '', s.kurt, 2, 'ЭКСЦЕСС', 'x.kurt()']];
    $('#l-stats').innerHTML = box.map(b => '<div class="' + b[1] + '"><i>' + b[0] + (b[4] ? ' · ' + b[4] : '') + '</i>' + (b[5] ? '<code class="py">' + b[5] + '</code>' : '') + '<b>' + (b[2] === null || b[2] === undefined ? '—' : fmt(b[2], b[3])) + '</b></div>').join('');
    let msg = '';
    const d = s.mean - s.median, rel = s.median ? Math.abs(d) / Math.abs(s.median) : 0;
    msg += s.out.length ? 'Выбросы по правилу 1,5·IQR: <b>' + s.out.map(v => fmt(v, 1)).join(', ') + '</b>. ' : 'Выбросов по правилу 1,5·IQR нет. ';
    if (rel > 0.05) msg += 'Среднее ' + (d > 0 ? 'больше' : 'меньше') + ' медианы на ' + fmt(Math.abs(d), 1) + ' — распределение скошено ' + (d > 0 ? 'вправо' : 'влево') + '; для описания типичного значения надёжнее медиана. ';
    else msg += 'Среднее и медиана близки — распределение почти симметрично. ';
    if (s.cv !== null && s.cv !== undefined) msg += 'Вариация ' + (s.cv < 10 ? 'слабая' : s.cv < 25 ? 'умеренная' : 'значительная') + ' (V = ' + fmt(s.cv, 1) + '%).';
    $('#l-msg').innerHTML = msg;
  }
  function labRedraw() { xmin = Math.min(0, Math.floor(Math.min.apply(null, data) / 20) * 20); xmax = Math.max(300, Math.ceil(Math.max.apply(null, data) / 50) * 50); drawDot(); drawHist(); showStats(); }
  function ptr(e) { const r = cd.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  cd.addEventListener('pointerdown', e => {
    const p = ptr(e); let best = -1, bd = 18; dots.forEach((d, i) => { const dd = Math.hypot(d.x - p.x, d.y - p.y); if (dd < bd) { bd = dd; best = i; } });
    if (best >= 0) { drag = best; cd.setPointerCapture(e.pointerId); labRedraw(); }
  });
  cd.addEventListener('pointermove', e => {
    if (drag < 0) return; const w = cd.clientWidth; let v = invX(ptr(e).x, w); v = Math.round(Math.max(xmin, Math.min(xmax, v)) * 2) / 2; data[drag] = v;
    drawDot(); drawHist(); showStats();
  });
  const endDrag = () => { if (drag >= 0) { drag = -1; labRedraw(); } };
  cd.addEventListener('pointerup', endDrag); cd.addEventListener('pointercancel', endDrag);
  $('#l-add').addEventListener('click', () => { const s = stats(data); data.push(Math.round(s.max + 2.5 * (s.iqr || 20))); added++; labRedraw(); });
  $('#l-del').addEventListener('click', () => { if (data.length > 3) { data.pop(); labRedraw(); } });
  $('#l-rst').addEventListener('click', () => { data = DEF.slice(); $('#l-txt').value = ''; labRedraw(); });
  $('#l-apply').addEventListener('click', () => {
    const v = $('#l-txt').value.replace(/,/g, '.').split(/[\s;]+/).filter(t => t !== '').map(Number).filter(x => isFinite(x));
    if (v.length >= 3 && v.length <= 60) { data = v; labRedraw(); } else $('#l-msg').textContent = 'Введите от 3 до 60 чисел через пробел.';
  });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(labRedraw, 120); });
  labRedraw();

  /* ---------- 7. выбор графика ---------- */
  const CH = {
    q1: ['Столбчатая диаграмма частот, секторная диаграмма (до 5–6 категорий)', 'Excel: сводная таблица + «Вставка → Диаграмма». Python: <code>df["col"].value_counts().plot.bar()</code>, <code>sns.countplot</code>.', 'Покажите доли (%) и подпишите категории, упорядочите столбцы по убыванию.'],
    n1: ['Гистограмма, ящик с усами (boxplot), график плотности', 'Excel: «Пакет анализа → Гистограмма», «Ящик с усами». Python: <code>sns.histplot(x, kde=True)</code>, <code>sns.boxplot(x=x)</code>.', 'Гистограмма показывает форму, пики и скошенность; boxplot — медиану, квартили и выбросы.'],
    n2: ['Диаграмма рассеяния (scatter plot), при необходимости линия тренда', 'Excel: «Точечная диаграмма», «Добавить линию тренда». Python: <code>sns.scatterplot(x=..., y=...)</code>, <code>sns.regplot</code>.', 'Показывает форму связи, кластеры и выбросы. Коэффициент корреляции считайте после просмотра графика.'],
    qn: ['Ящики с усами по группам, столбцы средних с интервалами', 'Excel: ящик с усами по нескольким столбцам, сводная таблица со средними. Python: <code>sns.boxplot(x="group", y="value", data=df)</code>.', 'Сравнивайте медианы и разброс между группами; это основа дисперсионного анализа (модуль M2).'],
    q2: ['Сгруппированные или 100%-ные столбцы, тепловая карта таблицы сопряжённости', 'Excel: сводная таблица, «Вставка → Гистограмма с накоплением». Python: <code>pd.crosstab(a, b)</code>, <code>sns.heatmap</code>.', 'Сравнивайте доли внутри строк или столбцов, а не абсолютные частоты.'],
    ts: ['Линейный график во времени', 'Excel: «Вставка → График». Python: <code>df.plot(x="year", y="value")</code>.', 'Время всегда по оси X слева направо; ищите тренд, сезонность и разрывы (модуль M5).'],
    nn: ['Матрица диаграмм рассеяния, тепловая карта корреляций', 'Excel: «Пакет анализа → Корреляция». Python: <code>sns.pairplot(df)</code>, <code>sns.heatmap(df.corr(), annot=True)</code>.', 'Помогает отобрать признаки для регрессии и найти мультиколлинеарность (модуль M3).']
  };
  function chShow() { const c = CH[$('#ch-sel').value]; $('#ch-out').innerHTML = '<div class="ch-t">' + c[0] + '</div><p>' + c[1] + '</p><p class="k">' + c[2] + '</p>'; }
  $('#ch-sel').addEventListener('change', chShow); chShow();

  /* ---------- 8. этапы EDA ---------- */
  const ST = [
    ['Понять задачу и данные', ['Какова цель анализа или вопрос исследования?', 'Откуда данные, надёжен ли источник?', 'Что обозначают строки и столбцы, сколько их, какие типы признаков и шкалы?', 'Есть ли известные ограничения и проблемы качества?']],
    ['Импортировать и проверить данные', ['Загрузите данные без усечения (Excel: «Данные → Из текста/CSV»; Python: <code>read_excel</code>).', 'Проверьте размер таблицы, типы столбцов (<code>df.info()</code>).', 'Ищите дубликаты, недопустимые значения, разные единицы измерения.']],
    ['Обработать пропуски', ['Удаление строк или столбцов: просто, но теряем данные.', 'Подстановка среднего, медианы или моды: сохраняет объём, вносит допущения.', 'Продвинутые методы (KNN, регрессия) — для сложных случаев.', 'Выбор метода зависит от природы данных и доли пропусков.']],
    ['Описать данные', ['Центр: среднее, медиана, мода.', 'Разброс: размах, дисперсия, стандартное отклонение, IQR, коэффициент вариации.', 'Форма: асимметрия, эксцесс; процентили.', 'Excel: «Описательная статистика»; Python: <code>df.describe()</code>.']],
    ['Визуализировать', ['Гистограммы и boxplot — распределения.', 'Диаграммы рассеяния — связи двух количественных признаков.', 'Столбчатые и секторные диаграммы — категории.', 'Тепловые карты — корреляции многих признаков.']],
    ['Изучить взаимосвязи', ['Корреляционный анализ для количественных признаков.', 'Таблицы сопряжённости для двух качественных.', 'Матрица диаграмм рассеяния для многих признаков сразу.']],
    ['Найти выбросы', ['Визуально: boxplot, диаграмма рассеяния.', 'Формально: правило 1,5·IQR или z-оценки.', 'Решение (удалить, исправить, исследовать) зависит от причины: ошибка ввода или реальное редкое событие.']],
    ['Преобразовать признаки и сформулировать гипотезы', ['Логарифм и другие преобразования для выравнивания скошенности.', 'Кодирование категорий, группировка непрерывных значений в интервалы.', 'Гипотезы о связях и разделение данных на обучающую и тестовую части.', 'Выводы и ограничения передайте заказчику понятным языком.']]
  ];
  const stl = $('#stl'), stp = $('#stp');
  ST.forEach((s, i) => { const li = document.createElement('li'); li.innerHTML = '<button type="button"><span class="no">' + (i + 1) + '</span>' + s[0] + '</button>'; stl.appendChild(li); });
  function stShow(i) { $$('button', stl).forEach((b, k) => b.classList.toggle('on', k === i)); stp.innerHTML = '<h3>Шаг ' + (i + 1) + '. ' + ST[i][0] + '</h3><ul>' + ST[i][1].map(t => '<li>' + t + '</li>').join('') + '</ul>'; }
  stl.addEventListener('click', e => { const b = e.target.closest('button'); if (b) stShow($$('button', stl).indexOf(b)); }); stShow(0);

  /* ---------- 10. самопроверка ---------- */
  const Q = [
    ['Какой признак измерен в порядковой шкале?', ['Город проживания', 'Место в рейтинге успеваемости', 'Вес новорождённого', 'Температура в °C'], 1, 'Место в рейтинге задаёт порядок, но не величину различий.'],
    ['Во сколько раз 30 °C «теплее», чем 15 °C?', ['В 2 раза', 'В 1,5 раза', 'Нельзя сказать: шкала интервальная', 'На 15%'], 2, 'У шкалы Цельсия нет абсолютного нуля, отношения значений не имеют смысла, только разности.'],
    ['Данные о ВРП Казахстана за 2007–2017 годы — это', ['Перекрёстные данные', 'Временной ряд', 'Панельные данные', 'Выборка из совокупности'], 1, 'Один объект (страна), много периодов времени.'],
    ['У 10 клиентов доходы: 60, 70, 75, 85, 90, 95, 100, 120, 125, 220. Среднее 104, медиана 92,5. Что вы заключите?', ['Распределение симметрично', 'Распределение скошено вправо из-за большого значения 220', 'Распределение скошено влево', 'Данных недостаточно'], 1, 'Среднее больше медианы: большое значение тянет среднее вправо.'],
    ['Q1 = 77,5 и Q3 = 115. Верхняя граница выбросов по правилу 1,5·IQR равна', ['171,25', '115', '136,25', '190'], 0, 'IQR = 37,5; 115 + 1,5 · 37,5 = 171,25. Значение 220 выше границы, это выброс.'],
    ['Когда в формуле дисперсии стоит n − 1?', ['Когда данные — вся совокупность', 'Когда данные — выборка', 'Когда в данных есть выбросы', 'Всегда'], 1, 'Для выборки используют n − 1 (ДИСП.В), для всей совокупности n (ДИСП.Г).'],
    ['Какой график лучше показывает медиану, квартили и выбросы количественного признака?', ['Секторная диаграмма', 'Линейный график', 'Ящик с усами', 'Столбчатая диаграмма частот'], 2, 'Boxplot (ящик с усами) показывает все эти характеристики.'],
    ['Что обычно делают в EDA до построения модели?', ['Сразу обучают модель', 'Проверяют качество данных, пропуски, выбросы и смотрят распределения', 'Удаляют все строки с выбросами', 'Только считают среднее'], 1, 'EDA — оценка качества данных, поиск закономерностей и подготовка гипотез.']
  ];
  const qd = $('#quiz'); let qa = new Array(Q.length).fill(-1);
  Q.forEach((q, i) => {
    const d = document.createElement('div'); d.className = 'q';
    d.innerHTML = '<p>' + (i + 1) + '. ' + q[0] + '</p>' + q[1].map((o, k) => '<label><input type="radio" name="q' + i + '" value="' + k + '"> ' + o + '</label>').join('') + '<div class="fb" id="fb' + i + '"></div>';
    qd.appendChild(d);
  });
  qd.addEventListener('change', e => {
    const m = /^q(\d+)$/.exec(e.target.name); if (!m) return; const i = +m[1], v = +e.target.value; qa[i] = v;
    $('#fb' + i).innerHTML = v === Q[i][2] ? '<span class="ok">Верно.</span> ' + Q[i][3] : '<span class="bad">Неверно.</span> ' + Q[i][3];
    $$('input[name=q' + i + ']').forEach(x => x.disabled = true);
    const done = qa.filter(x => x >= 0).length, ok = qa.filter((x, k) => x === Q[k][2]).length;
    $('#q-res').innerHTML = 'Отвечено ' + done + ' из ' + Q.length + '. Верно: <b>' + ok + '</b>.' + (done === Q.length ? (ok >= 6 ? ' Тема усвоена, переходите к практическому заданию.' : ' Вернитесь к разделам, где были ошибки.') : '');
  });
})();
