/* Страница «Силлабус»: вкладки, временная шкала, структура баллов, калькулятор итоговой оценки. */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  // ---- вкладки (с адресом вида #plan)
  const tabs = $$('.tab'), panels = $$('.panel');
  function open(id, push) {
    const t = tabs.find(x => x.dataset.t === id) || tabs[0];
    tabs.forEach(x => { const on = x === t; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    panels.forEach(p => p.classList.toggle('on', p.id === 'p-' + t.dataset.t));
    if (push) history.replaceState(null, '', '#' + t.dataset.t);
    t.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => open(t.dataset.t, true));
    t.addEventListener('keydown', e => {
      const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return;
      const n = tabs[(i + k + tabs.length) % tabs.length]; n.focus(); open(n.dataset.t, true); e.preventDefault();
    });
  });
  open(location.hash.slice(1), false);
  window.addEventListener('hashchange', () => open(location.hash.slice(1), false));

  // ---- временная шкала недель (17 ячеек: 16 и 17 недели — промежуточная аттестация)
  const W = [
    ['1', 'm1', 'М1 · EDA: описательная статистика, визуализация', 'w1'], ['2', 'split', 'М1 EDA и М2 вывод/ANOVA', 'w2'], ['3', 'm2', 'М2 · Инференциальная статистика, ANOVA', 'w2'],
    ['4', 'm3', 'М3 · Корреляция и регрессия', 'w4'], ['5', 'm3', 'М3 · Множественная регрессия, ANCOVA', 'w4'],
    ['6', 'm4', 'М4 · Логистическая регрессия', 'w6'], ['7', 'm4', 'М4 · Качественные зависимые переменные', 'w6'],
    ['8', 'rk', 'Рубежный контроль 1: групповой проект', 'w8'],
    ['9', 'm5', 'М5 · Временные ряды', 'w9'], ['10', 'm5', 'М5 · Анализ и прогнозирование', 'w9'], ['11', 'm5', 'М5 · Прогнозирование', 'w9'],
    ['12', 'm6', 'М6 · Машинное обучение', 'w12'], ['13', 'm6', 'М6 · Кластеризация, факторный анализ', 'w12'], ['14', 'm6', 'М6 · Бустинговые алгоритмы', 'w12'],
    ['15', 'rk', 'Рубежный контроль 2: групповой проект', 'w15'],
    ['16', 'ex', 'Промежуточная аттестация: комплексный экзамен', 'w16'], ['17', 'ex', 'Промежуточная аттестация: комплексный экзамен', 'w16']
  ];
  const tl = $('#timeline'), info = $('#tl-info');
  if (tl) W.forEach(([n, c, txt, row]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'wc ' + (c === 'split' ? 'split' : c); b.textContent = n;
    b.setAttribute('aria-label', 'Неделя ' + n + ': ' + txt);
    const show = () => { info.textContent = 'Неделя ' + n + ': ' + txt; };
    b.addEventListener('mouseenter', show); b.addEventListener('focus', show);
    b.addEventListener('click', () => { show(); const r = document.getElementById(row); if (r) { r.scrollIntoView({ behavior: 'smooth', block: 'center' }); r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); } });
    tl.appendChild(b);
  });

  // ---- структура баллов курса (сумма 100)
  const P = [['М1', 5, 'm1', 'Нед. 1–2 · EDA'], ['М2', 5, 'm2', 'Нед. 2–3 · вывод и ANOVA'], ['М3', 5, 'm3', 'Нед. 4–5 · корреляция и регрессия'], ['М4', 5, 'm4', 'Нед. 6–7 · логистическая регрессия'],
    ['РК1', 10, 'rk', 'Нед. 8 · рубежный контроль 1 (групповой проект)'], ['М5', 10, 'm5', 'Нед. 9–11 · временные ряды'], ['М6', 10, 'm6', 'Нед. 12–14 · машинное обучение'],
    ['РК2', 10, 'rk', 'Нед. 15 · рубежный контроль 2 (групповой проект)'], ['Экзамен', 40, 'ex', 'Нед. 16–17 · комплексный экзамен (30% тест, 70% контрольная работа)']];
  const bar = $('#pts'), pinfo = $('#pts-info');
  if (bar) P.forEach(([n, v, c, d]) => {
    const s = document.createElement('button'); s.type = 'button'; s.className = 'sg ' + c; s.style.flex = v; s.innerHTML = n + '<small>' + v + '%</small>';
    const show = () => { pinfo.textContent = n + ' — ' + v + ' баллов из 100. ' + d; };
    s.addEventListener('mouseenter', show); s.addEventListener('focus', show); s.addEventListener('click', show); bar.appendChild(s);
  });

  // ---- калькулятор: Итог = Рейтинг × 0,6 + Э × 0,4, Рейтинг = (Рк1 + Рк2) / 2
  const G = [[95, 'A', 4.0], [90, 'A-', 3.67], [85, 'B+', 3.33], [80, 'B', 3.0], [75, 'B-', 2.67], [70, 'C+', 2.33], [65, 'C', 2.0], [60, 'C-', 1.67], [55, 'D+', 1.33], [50, 'D', 1.0], [25, 'FX', 0], [0, 'F', 0]];
  const f1 = x => x.toFixed(1).replace('.', ','), f2 = x => String(x).replace('.', ',');
  const ins = ['c1', 'c2', 'c3'].map(i => document.getElementById(i));
  function calc() {
    if (!ins[0]) return;
    const [a, b, e] = ins.map(x => +x.value); ['o1', 'o2', 'o3'].forEach((id, i) => { document.getElementById(id).textContent = ins[i].value; });
    const r = (a + b) / 2, t = r * 0.6 + e * 0.4, g = G.find(x => Math.round(t * 100) / 100 >= x[0]);
    $('#r1').textContent = f1(r); $('#r2').textContent = f1(t); $('#r3').textContent = g[1]; $('#r4').textContent = f2(g[2]);
  }
  ins.forEach(i => i && i.addEventListener('input', calc)); calc();

  const pr = $('#print'); if (pr) pr.addEventListener('click', () => window.print());
})();
