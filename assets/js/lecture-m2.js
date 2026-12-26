/* Лекция M2: интерактивные блоки (без внешних библиотек) */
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
  tabs('#one-tabs', 'o-');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function canvas(c) { if (!c.dataset.h) c.dataset.h = c.getAttribute('height'); const h = +c.dataset.h, w = c.clientWidth || 700; c.style.height = h + 'px'; c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return { g, w, h }; }
  const redraw = [];
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => redraw.forEach(f => f()), 120); });
  let seed = 20260202; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const mean = a => a.reduce((s, v) => s + v, 0) / a.length;
  const phi = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  function Phi(z) { // функция нормального распределения, погрешность < 1e-7
    const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.5 * x);
    const e = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
    return z > 0 ? 1 - e / 2 : e / 2;
  }
  function qnorm(p) { let a = -8, b = 8; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (Phi(m) < p) a = m; else b = m; } return (a + b) / 2; }
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- 1. способы отбора ---------- */
  (function () {
    const COL = 12, ROW = 10, N = 120, T = [60, 35, 25], CLR = [C.blue, C.violet, C.teal], NAME = ['физлица', 'предприниматели', 'компании'];
    const type = i => i < 60 ? 0 : i < 95 ? 1 : 2, all = Array.from({ length: N }, (_, i) => i);
    const TXT = {
      srs: 'Каждый клиент имеет равный шанс: номера выбирает генератор случайных чисел.',
      sys: 'Случайный старт, затем каждый пятый по списку. Удобно, но опасно, если в списке есть повторяющийся порядок с тем же шагом.',
      str: 'Совокупность делят на однородные группы и отбирают случайно внутри каждой, здесь по 20%. Структура выборки точно повторяет структуру совокупности.',
      cl: 'Случайно отбирают целые серии (здесь столбцы, например отделения банка) и обследуют в них всех. Дёшево, но точность обычно ниже: внутри серии люди похожи.',
      conv: 'Взяли тех, кто оказался под рукой. Это не случайный отбор: выводы нельзя распространять на всех клиентов, каким бы большим ни было n.'
    };
    let m = 'srs', sel = new Set();
    function pick() {
      let s;
      if (m === 'srs') s = shuffle(all).slice(0, 24);
      else if (m === 'sys') { const st = Math.floor(rnd() * 5); s = all.filter(i => i % 5 === st); }
      else if (m === 'str') s = [0, 1, 2].flatMap(k => shuffle(all.filter(i => type(i) === k)).slice(0, T[k] / 5));
      else if (m === 'cl') { const cs = shuffle(all.slice(0, COL)).slice(0, 2); s = all.filter(i => cs.indexOf(i % COL) >= 0); }
      else s = all.slice(0, 24);
      sel = new Set(s);
      const sh = [0, 1, 2].map(k => s.filter(i => type(i) === k).length / s.length * 100);
      $('#smp-out').innerHTML = TXT[m] + '<br><b>n = ' + s.length + '.</b> Доли в выборке (в совокупности): ' + NAME.map((q, k) => q + ' ' + fmt(sh[k], 0) + '% (' + fmt(T[k] / N * 100, 0) + '%)').join(', ') + '.';
      draw();
    }
    function draw() {
      const { g, w, h } = canvas($('#smp-c')), cw = Math.min((w - 24) / COL, 60), ch = (h - 16) / ROW, x0 = (w - cw * COL) / 2;
      g.clearRect(0, 0, w, h);
      all.forEach(i => {
        const x = x0 + (i % COL + .5) * cw, y = 8 + (Math.floor(i / COL) + .5) * ch, on = sel.has(i);
        g.globalAlpha = on ? 1 : .28; g.fillStyle = CLR[type(i)]; g.beginPath(); g.arc(x, y, on ? 8 : 5.5, 0, 7); g.fill();
        if (on) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); }
      });
      g.globalAlpha = 1;
    }
    $$('#smp-tabs .tb').forEach(b => b.addEventListener('click', () => { $$('#smp-tabs .tb').forEach(x => x.classList.toggle('on', x === b)); m = b.dataset.m; pick(); }));
    $('#smp-go').addEventListener('click', pick); redraw.push(draw); pick();
  })();

  /* ---------- 2а. распределение выборочных средних ---------- */
  (function () {
    const POP = Array.from({ length: 2000 }, () => Math.exp(4.95 + 0.6 * gauss())), MU = mean(POP), SG = Math.sqrt(mean(POP.map(v => (v - MU) * (v - MU))));
    const LO = 0, HI = 500, B = 50, bw = (HI - LO) / B;
    const hist = a => { const h = new Array(B).fill(0); a.forEach(v => { const k = Math.floor((v - LO) / bw); if (k >= 0 && k < B) h[k]++; }); return h.map(c => c / a.length / bw); };
    const hp = hist(POP), ns = $('#clt-n'); let ms = [];
    function add(k) { const n = +ns.value; for (let i = 0; i < k; i++) { let s = 0; for (let j = 0; j < n; j++) s += POP[Math.floor(rnd() * POP.length)]; ms.push(s / n); } show(); }
    function show() {
      const n = +ns.value, se = SG / Math.sqrt(n), sd = Math.sqrt(mean(ms.map(v => (v - mean(ms)) ** 2)));
      $('#clt-s').innerHTML = [['Средняя совокупности μ', fmt(MU, 1)], ['σ совокупности', fmt(SG, 1)], ['Взято выборок', fmt(ms.length, 0)], ['Средняя выборочных средних', fmt(mean(ms), 1)], ['Их разброс, факт', fmt(sd, 1)], ['Их разброс по формуле σ / √n', fmt(se, 1)]].map(q => '<div><i>' + q[0] + '</i><b>' + q[1] + '</b></div>').join('');
      $('#clt-o').textContent = n < 10 ? 'При малом n распределение средних ещё скошено вправо, как и сам признак. Увеличьте n.' : n < 40 ? 'Гистограмма средних уже почти симметрична, хотя доходы распределены несимметрично.' : 'Средние собрались узким колоколом вокруг μ: оценка стала точнее, и её разброс хорошо описывает нормальная кривая.';
      draw();
    }
    function draw() {
      const { g, w, h } = canvas($('#clt-c')), base = h - 26, top = 12, L = 14, R = 14, X = v => L + (v - LO) / (HI - LO) * (w - L - R);
      const n = +ns.value, se = SG / Math.sqrt(n), hm = hist(ms), mx = Math.max.apply(null, hm.concat(phi(0) / se)), mp = Math.max.apply(null, hp), H = base - top;
      g.clearRect(0, 0, w, h);
      hp.forEach((c, i) => { const y = c / mp * H * .45; g.fillStyle = 'rgba(157,178,214,.3)'; g.fillRect(X(LO + i * bw), base - y, X(bw) - X(0), y); });
      hm.forEach((c, i) => { const y = c / mx * H; g.fillStyle = 'rgba(0,191,255,.8)'; g.fillRect(X(LO + i * bw) + .5, base - y, X(bw) - X(0) - 1, y); });
      g.strokeStyle = C.teal; g.lineWidth = 2; g.beginPath(); for (let p = 0; p <= 300; p++) { const v = LO + (HI - LO) * p / 300, y = base - phi((v - MU) / se) / se / mx * H; p ? g.lineTo(X(v), y) : g.moveTo(X(v), y); } g.stroke();
      g.lineWidth = 1; g.strokeStyle = C.line; g.beginPath(); g.moveTo(L, base); g.lineTo(w - R, base); g.stroke();
      g.fillStyle = C.mute; g.font = FONT; g.textAlign = 'center'; for (let v = 100; v < HI; v += 100) g.fillText(v, X(v), h - 9);
    }
    ns.addEventListener('input', () => { $('#clt-nv').textContent = ns.value; ms = []; add(200); });
    $('#clt-go').addEventListener('click', () => add(200)); $('#clt-rst').addEventListener('click', () => { ms = []; add(200); });
    redraw.push(draw); add(200);
  })();

  /* ---------- 2б. объём выборки ---------- */
  (function () {
    const kind = $('#n-kind'), s = $('#n-s'), d = $('#n-d'), N = $('#n-N'), t = $('#n-t'), out = $('#n-out');
    function calc() {
      const p = kind.value === 'p', sv = +s.value, dv = +d.value, tv = +t.value, NN = +N.value;
      if (!(dv > 0) || (p ? !(sv > 0 && sv < 1) : !(sv > 0))) { out.textContent = p ? 'Введите долю от 0 до 1 и ошибку больше нуля (например, 0,05 — это 5 процентных пунктов).' : 'Введите σ и ошибку больше нуля.'; return; }
      const v = p ? sv * (1 - sv) : sv * sv, up = q => Math.ceil(q - 1e-9), rep = up(tv * tv * v / (dv * dv));
      let h = 'Повторный отбор: <b>n = ' + fmt(rep, 0) + '</b>.';
      if (N.value !== '' && NN >= 1) h += ' Бесповторный отбор: <b>n = ' + fmt(up(tv * tv * v * NN / (dv * dv * NN + tv * tv * v)), 0) + '</b> из ' + fmt(NN, 0) + '.';
      out.innerHTML = h + '<br>Если нужна ошибка вдвое меньше, повторный отбор потребует ' + fmt(up(4 * tv * tv * v / (dv * dv)), 0) + '.';
    }
    kind.addEventListener('change', () => { const p = kind.value === 'p'; $('#n-sl').textContent = p ? 'Доля w' : 'σ'; s.value = p ? 0.5 : 2.184; d.value = p ? 0.05 : 0.15; calc(); });
    [s, d, N].forEach(e => e.addEventListener('input', calc)); t.addEventListener('change', calc); calc();
  })();

  /* ---------- 3. p-значение ---------- */
  (function () {
    const a = $('#pv-a'), al = $('#pv-al'), zi = $('#pv-z');
    function draw() {
      const alt = a.value, A = +al.value, z = +zi.value, two = alt === 'two', c = two ? qnorm(1 - A / 2) : qnorm(1 - A);
      const p = two ? 2 * Phi(-Math.abs(z)) : alt === 'gt' ? Phi(-z) : Phi(z), rej = p < A;
      const { g, w, h } = canvas($('#pv-c')), base = h - 30, L = 14, R = 14, X = v => L + (v + 4.2) / 8.4 * (w - L - R), Y = v => base - phi(v) / phi(0) * (base - 34);
      g.clearRect(0, 0, w, h);
      const area = (x1, x2, f) => { if (x2 <= x1) return; g.fillStyle = f; g.beginPath(); g.moveTo(X(x1), base); for (let i = 0; i <= 80; i++) { const v = x1 + (x2 - x1) * i / 80; g.lineTo(X(v), Y(v)); } g.lineTo(X(x2), base); g.fill(); };
      const pk = 'rgba(255,79,145,.55)', tl = (() => { const q = document.createElement('canvas'); q.width = q.height = 7; const k = q.getContext('2d'); k.strokeStyle = C.teal; k.lineWidth = 1.8; k.beginPath(); [-7, 0, 7].forEach(o => { k.moveTo(o - 1, 8); k.lineTo(o + 8, -1); }); k.stroke(); return g.createPattern(q, 'repeat'); })();
      if (two || alt === 'gt') area(c, 4.2, pk); if (two || alt === 'lt') area(-4.2, -c, pk);
      if (two) { area(Math.abs(z), 4.2, tl); area(-4.2, -Math.abs(z), tl); } else if (alt === 'gt') area(z, 4.2, tl); else area(-4.2, z, tl);
      g.strokeStyle = C.blue; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 240; i++) { const v = -4.2 + 8.4 * i / 240; i ? g.lineTo(X(v), Y(v)) : g.moveTo(X(v), Y(v)); } g.stroke();
      g.lineWidth = 1; g.strokeStyle = C.line; g.beginPath(); g.moveTo(L, base); g.lineTo(w - R, base); g.stroke();
      g.font = FONT; g.textAlign = 'center';
      const mark = (v, col, y) => { g.strokeStyle = col; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(X(v), y); g.lineTo(X(v), base); g.stroke(); g.setLineDash([]); };
      (two ? [-c, c] : alt === 'gt' ? [c] : [-c]).forEach(v => { mark(v, C.pink, base - 60); g.fillStyle = C.pink; g.fillText(fmt(v, 2), X(v), base + 16); });
      g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(X(z), 22); g.lineTo(X(z), base); g.stroke(); g.lineWidth = 1;
      g.fillStyle = '#fff'; g.fillText('z = ' + fmt(z, 2), Math.min(Math.max(X(z), 40), w - 40), 15);
      $('#pv-zv').textContent = fmt(z, 2);
      $('#pv-o').innerHTML = '<b>p = ' + (p < .0001 ? '&lt; 0,0001' : fmt(p, 4)) + '</b>, α = ' + fmt(A, 2) + '. ' + (rej ? '<span class="bad">H₀ отклоняется:</span> при верной H₀ такое отклонение встречалось бы редко.' : '<span class="ok">H₀ не отклоняется:</span> при верной H₀ такое отклонение недостаточно редкое. Это не доказывает, что H₀ верна.') + (z === 1.8 && two && A === .05 ? '<br>Попробуйте сменить H₁ на правостороннюю: решение изменится. Поэтому направление выбирают заранее.' : '');
    }
    [a, al].forEach(e => e.addEventListener('change', draw)); zi.addEventListener('input', draw); redraw.push(draw); draw();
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
  game('#g1', ['Ошибка I рода', 'Ошибка II рода', 'Верное решение'], [
    ['H₀: партия качественная. Партия хорошая, но контроль её забраковал.', 0, 'Отклонили верную H₀: ложная тревога.'],
    ['H₀: реклама не влияет на продажи. Реклама работает, но тест на 20 клиентах дал p = 0,30.', 1, 'Не отклонили неверную H₀. Вероятная причина — маленькая выборка и низкая мощность.'],
    ['H₀: новый сайт не лучше старого. Он действительно не лучше, и H₀ не отклонили.', 2, 'H₀ верна и не отклонена.'],
    ['H₀: операция клиента честная. Банк заблокировал обычную покупку.', 0, 'Честную операцию приняли за мошенническую: отклонили верную H₀.'],
    ['H₀: операция клиента честная. Банк пропустил мошеннический перевод.', 1, 'H₀ неверна, но её не отклонили: пропуск эффекта.']
  ]);
  game('#g2', ['z для средней', 't для средней', 'z для доли'], [
    ['Норма расхода топлива 8 л. Проверили 12 машин, нашли среднюю и s.', 1, 'σ неизвестна, есть только s по выборке. df = 11.'],
    ['Оператор обещает, что 90% звонков принимают за минуту. Проверили 400 звонков.', 2, 'Каждый звонок либо принят вовремя, либо нет. Условие: 400 · 0,9 · 0,1 = 36 > 10.'],
    ['Станок фасует сахар с известной σ = 5 г. Взвесили 30 пачек, норма 1000 г.', 0, 'σ известна из паспорта станка.'],
    ['Средний чек в прошлом году — 9500 тенге. Есть 60 чеков этого года.', 1, 'Количественный признак, σ неизвестна, её оценивают по выборке.'],
    ['Не больше 3% заказов должны опаздывать. Проверили 1000 заказов.', 2, 'Качественный признак «опоздал или нет». Условие: 1000 · 0,03 · 0,97 = 29,1 > 10.']
  ]);
})();
