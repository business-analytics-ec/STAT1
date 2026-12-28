/* Страница «Оценки»: сводка по студентам и заданиям. Данные приходят с сервера Apps Script и не содержат имён. */
(function () {
  const $ = s => document.querySelector(s), cfg = window.STAT1 || {};
  const ok = () => /^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function bars(host, obj, total) {
    const keys = Object.keys(obj || {}).sort((a, b) => obj[b] - obj[a]); const mx = Math.max(1, ...keys.map(k => obj[k]));
    host.innerHTML = keys.length ? '<div class="bars">' + keys.map(k => `<div class="row"><span class="nm" title="${esc(k)}">${esc(k)}</span><span class="tr"><i style="width:${obj[k] / mx * 100}%"></i></span><span class="v">${obj[k]}</span></div>`).join('') + '</div>' : '<p class="empty-note">Пока нет данных.</p>';
  }
  function render(s) {
    $('#g-upd').textContent = 'Обновлено: ' + s.updated;
    const k = [['Зарегистрировано', s.registered, 'студентов'], ['Получили вариант', s.started, 'из ' + s.registered], ['Сдали задание M1', s.submitted, 'студентов, попыток: ' + s.attempts], ['Средний балл', s.avg == null ? '—' : s.avg, s.median == null ? '' : 'медиана ' + s.median + ', максимум ' + s.max], ['Использовано вариантов', s.variantsUsed + ' / ' + s.variantsTotal, 'после исчерпания варианты повторяются']];
    $('#g-kpi').innerHTML = k.map(t => `<div class="mt"><span>${t[0]}</span><b>${t[1]}</b><i>${t[2]}</i></div>`).join('');
    bars($('#g-prog'), s.byProgram); bars($('#g-excel'), s.byExcel); bars($('#g-py'), s.byPython); bars($('#g-emp'), s.byEmployment);
    const mx = Math.max(1, ...s.hist);
    $('#g-hist').innerHTML = s.submitted ? '<div class="hist" role="img" aria-label="Распределение баллов">' + s.hist.map((n, i) => `<div><b>${n || ''}</b><i style="height:${n / mx * 100}%"></i><span>${i * 10}${i === 9 ? '–100' : ''}</span></div>`).join('') + '</div>' : '<p class="empty-note">Пока никто не сдал задание.</p>';
    const names = { t1: 'Т1 Типы и шкалы', t2: 'Т2 Качеств. ряды', t3: 'Т3 Дискретный и интервальный ряды', t4: 'Т4 Описательная статистика', t5: 'Т5 Выбросы', t6: 'Т6 Вывод (авто)' };
    const o = {}; Object.keys(names).forEach(t => { if (s.perTask[t] != null) o[names[t]] = s.perTask[t]; });
    $('#g-task').innerHTML = Object.keys(o).length ? '<div class="bars">' + Object.keys(o).map(n => `<div class="row"><span class="nm">${n}</span><span class="tr"><i style="width:${o[n]}%"></i></span><span class="v">${Math.round(o[n])}</span></div>`).join('') + '</div>' : '<p class="empty-note">Пока нет данных.</p>';
  }
  /* ---------- M2 (блок виден, когда на сервере подключён модуль M2) ---------- */
  const send = b => fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b) }).then(r => r.text()).then(JSON.parse);
  const T2 = { t1: 'Т1 Выбор критерия', t2: 'Т2 Доверительный интервал', t3: 'Т3 Одна выборка', t4: 'Т4 Две группы', t5: 'Т5 Однофакторный ANOVA', t6: 'Т6 Двухфакторный ANOVA и вывод' };
  async function load2() {
    try {
      const s = await send({ action: 'm2summary' }); if (!s.ok || !s.perTask) return; $('#g-m2').hidden = false;
      $('#g2-kpi').innerHTML = [['Получили вариант', s.started, 'студентов'], ['Сдали задание M2', s.submitted, 'студентов'], ['Средний балл', s.avg == null ? '—' : s.avg, s.median == null ? '' : 'медиана ' + s.median + ', максимум ' + s.max]].map(t => `<div class="mt"><span>${t[0]}</span><b>${t[1]}</b><i>${t[2]}</i></div>`).join('');
      $('#g2-task').innerHTML = s.submitted ? '<div class="bars">' + Object.keys(T2).map(k => `<div class="row"><span class="nm">${T2[k]}</span><span class="tr"><i style="width:${s.perTask[k]}%"></i></span><span class="v">${Math.round(s.perTask[k])}</span></div>`).join('') + '</div>' : '<p class="empty-note">Пока никто не сдал задание.</p>';
    } catch (e) { }
  }
  async function me2(email, code) {
    try {
      const j = await send({ action: 'm2me', email, code }); if (!j.ok || !j.parts) return;
      $('#m-res2').innerHTML = `<h3>Задание M2</h3><p class="k">Вариант № ${j.variant}, попыток: ${j.attempts}, обновлено: ${esc(j.updated)}.</p><div class="mts">` + Object.keys(T2).map((k, i) => `<div class="mt"><span>Задание ${i + 1}</span><b>${Math.round(j.parts[k] * 10) / 10} / ${j.max[k]}</b></div>`).join('') + `<div class="mt"><span>Итого M2 (лучшая попытка)</span><b>${j.total} / 100</b></div></div>`;
    } catch (e) { }
  }
  /* ---------- M3 (так же, как M2) ---------- */
  const T3 = { t1: 'Т1 Выбор метода', t2: 'Т2 Связь показателей', t3: 'Т3 Прогноз', t4: 'Т4 Множественная регрессия', t5: 'Т5 Влиятельное наблюдение', t6: 'Т6 ANCOVA и вывод' };
  async function load3() {
    try {
      const s = await send({ action: 'm3summary' }); if (!s.ok || !s.perTask) return; $('#g-m3').hidden = false;
      $('#g3-kpi').innerHTML = [['Получили вариант', s.started, 'студентов'], ['Сдали задание M3', s.submitted, 'студентов'], ['Средний балл', s.avg == null ? '—' : s.avg, s.median == null ? '' : 'медиана ' + s.median + ', максимум ' + s.max]].map(t => `<div class="mt"><span>${t[0]}</span><b>${t[1]}</b><i>${t[2]}</i></div>`).join('');
      $('#g3-task').innerHTML = s.submitted ? '<div class="bars">' + Object.keys(T3).map(k => `<div class="row"><span class="nm">${T3[k]}</span><span class="tr"><i style="width:${s.perTask[k]}%"></i></span><span class="v">${Math.round(s.perTask[k])}</span></div>`).join('') + '</div>' : '<p class="empty-note">Пока никто не сдал задание.</p>';
    } catch (e) { }
  }
  async function me3(email, code) {
    try {
      const j = await send({ action: 'm3me', email, code }); if (!j.ok || !j.parts) return;
      $('#m-res3').innerHTML = `<h3>Задание M3</h3><p class="k">Вариант № ${j.variant}, попыток: ${j.attempts}, обновлено: ${esc(j.updated)}.</p><div class="mts">` + Object.keys(T3).map((k, i) => `<div class="mt"><span>Задание ${i + 1}</span><b>${Math.round(j.parts[k] * 10) / 10} / ${j.max[k]}</b></div>`).join('') + `<div class="mt"><span>Итого M3 (лучшая попытка)</span><b>${j.total} / 100</b></div></div>`;
    } catch (e) { }
  }
  /* ---------- M4 (так же, как M2) ---------- */
  const T4 = { t1: 'Т1 Метод или показатель', t2: 'Т2 Шансы: город и село', t3: 'Т3 Модель и прогноз', t4: 'Т4 Новые районы', t5: 'Т5 Порог и цена ошибок', t6: 'Т6 Доверие к модели и вывод' };
  async function load4() {
    try {
      const s = await send({ action: 'm4summary' }); if (!s.ok || !s.perTask) return; $('#g-m4').hidden = false;
      $('#g4-kpi').innerHTML = [['Получили вариант', s.started, 'студентов'], ['Сдали задание M4', s.submitted, 'студентов'], ['Средний балл', s.avg == null ? '—' : s.avg, s.median == null ? '' : 'медиана ' + s.median + ', максимум ' + s.max]].map(t => `<div class="mt"><span>${t[0]}</span><b>${t[1]}</b><i>${t[2]}</i></div>`).join('');
      $('#g4-task').innerHTML = s.submitted ? '<div class="bars">' + Object.keys(T4).map(k => `<div class="row"><span class="nm">${T4[k]}</span><span class="tr"><i style="width:${s.perTask[k]}%"></i></span><span class="v">${Math.round(s.perTask[k])}</span></div>`).join('') + '</div>' : '<p class="empty-note">Пока никто не сдал задание.</p>';
    } catch (e) { }
  }
  async function me4(email, code) {
    try {
      const j = await send({ action: 'm4me', email, code }); if (!j.ok || !j.parts) return;
      $('#m-res4').innerHTML = `<h3>Задание M4</h3><p class="k">Вариант № ${j.variant}, попыток: ${j.attempts}, обновлено: ${esc(j.updated)}.</p><div class="mts">` + Object.keys(T4).map((k, i) => `<div class="mt"><span>Задание ${i + 1}</span><b>${Math.round(j.parts[k] * 10) / 10} / ${j.max[k]}</b></div>`).join('') + `<div class="mt"><span>Итого M4 (лучшая попытка)</span><b>${j.total} / 100</b></div></div>`;
    } catch (e) { }
  }
  /* ---------- M5 (так же, как M2) ---------- */
  const T5 = { t1: 'Т1 Метод или показатель', t2: 'Т2 Показатели динамики', t3: 'Т3 Сезонность и тренд', t4: 'Т4 Простые прогнозы', t5: 'Т5 Результаты SARIMA', t6: 'Т6 Реальный рост и вывод' };
  async function load5() {
    try {
      const s = await send({ action: 'm5summary' }); if (!s.ok || !s.perTask) return; $('#g-m5').hidden = false;
      $('#g5-kpi').innerHTML = [['Получили вариант', s.started, 'студентов'], ['Сдали задание M5', s.submitted, 'студентов'], ['Средний балл', s.avg == null ? '—' : s.avg, s.median == null ? '' : 'медиана ' + s.median + ', максимум ' + s.max]].map(t => `<div class="mt"><span>${t[0]}</span><b>${t[1]}</b><i>${t[2]}</i></div>`).join('');
      $('#g5-task').innerHTML = s.submitted ? '<div class="bars">' + Object.keys(T5).map(k => `<div class="row"><span class="nm">${T5[k]}</span><span class="tr"><i style="width:${s.perTask[k]}%"></i></span><span class="v">${Math.round(s.perTask[k])}</span></div>`).join('') + '</div>' : '<p class="empty-note">Пока никто не сдал задание.</p>';
    } catch (e) { }
  }
  async function me5(email, code) {
    try {
      const j = await send({ action: 'm5me', email, code }); if (!j.ok || !j.parts) return;
      $('#m-res5').innerHTML = `<h3>Задание M5</h3><p class="k">Вариант № ${j.variant}, попыток: ${j.attempts}, обновлено: ${esc(j.updated)}.</p><div class="mts">` + Object.keys(T5).map((k, i) => `<div class="mt"><span>Задание ${i + 1}</span><b>${Math.round(j.parts[k] * 10) / 10} / ${j.max[k]}</b></div>`).join('') + `<div class="mt"><span>Итого M5 (лучшая попытка)</span><b>${j.total} / 100</b></div></div>`;
    } catch (e) { }
  }
  /* ---------- M6 (так же, как M2) ---------- */
  const T6 = { t1: 'Т1 Метод', t2: 'Т2 Расстояния', t3: 'Т3 k-средних и силуэт', t4: 'Т4 Факторный анализ', t5: 'Т5 Классификация: деревья и лес', t6: 'Т6 Регрессия: деревья, лес, бустинг и вывод' };
  async function load6() {
    try {
      const s = await send({ action: 'm6summary' }); if (!s.ok || !s.perTask) return; $('#g-m6').hidden = false;
      $('#g6-kpi').innerHTML = [['Получили вариант', s.started, 'студентов'], ['Сдали задание M6', s.submitted, 'студентов'], ['Средний балл', s.avg == null ? '—' : s.avg, s.median == null ? '' : 'медиана ' + s.median + ', максимум ' + s.max]].map(t => `<div class="mt"><span>${t[0]}</span><b>${t[1]}</b><i>${t[2]}</i></div>`).join('');
      $('#g6-task').innerHTML = s.submitted ? '<div class="bars">' + Object.keys(T6).map(k => `<div class="row"><span class="nm">${T6[k]}</span><span class="tr"><i style="width:${s.perTask[k]}%"></i></span><span class="v">${Math.round(s.perTask[k])}</span></div>`).join('') + '</div>' : '<p class="empty-note">Пока никто не сдал задание.</p>';
    } catch (e) { }
  }
  async function me6(email, code) {
    try {
      const j = await send({ action: 'm6me', email, code }); if (!j.ok || !j.parts) return;
      $('#m-res6').innerHTML = `<h3>Задание M6</h3><p class="k">Вариант № ${j.variant}, попыток: ${j.attempts}, обновлено: ${esc(j.updated)}.</p><div class="mts">` + Object.keys(T6).map((k, i) => `<div class="mt"><span>Задание ${i + 1}</span><b>${Math.round(j.parts[k] * 10) / 10} / ${j.max[k]}</b></div>`).join('') + `<div class="mt"><span>Итого M6 (лучшая попытка)</span><b>${j.total} / 100</b></div></div>`;
    } catch (e) { }
  }
  async function load() {
    const e = $('#g-err'); e.hidden = true;
    if (!ok()) { e.hidden = false; e.textContent = 'Сервер оценок пока не подключён.'; $('#g-upd').textContent = ''; return; }
    $('#g-upd').textContent = 'Загрузка…';
    try { const r = await fetch(cfg.REG_URL + '?action=summary'), j = JSON.parse(await r.text()); if (j.ok === false) throw new Error(j.msg); render(j); }
    catch (x) { e.hidden = false; e.textContent = 'Не удалось получить данные: ' + x.message + '. Возможно, нужно обновить развёртывание Apps Script.'; $('#g-upd').textContent = ''; }
  }
  async function me() {
    const email = $('#m-email').value.trim().toLowerCase(), code = $('#m-code').value.trim().toUpperCase(), m = $('#m-msg');
    if (!email || !code) { m.textContent = 'Введите e-mail и код.'; return; }
    m.textContent = 'Проверяем…'; $('#m-res').innerHTML = $('#m-res2').innerHTML = $('#m-res3').innerHTML = ''; $('#m-res4').innerHTML = $('#m-res5').innerHTML = $('#m-res6').innerHTML = ''; me2(email, code); me3(email, code); me4(email, code); me5(email, code); me6(email, code);
    try {
      const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'me', email, code }) }), j = JSON.parse(await r.text());
      if (!j.ok) { m.textContent = j.msg || 'Не удалось.'; return; }
      if (!j.parts) { m.textContent = j.msg || 'Работ пока нет.'; return; }
      m.textContent = 'Здравствуйте, ' + (j.name || '') + '. Вариант № ' + j.variant + ', попыток: ' + j.attempts + ', обновлено: ' + j.updated + '.';
      const N = { t1: 'Задание 1', t2: 'Задание 2', t3: 'Задание 3', t4: 'Задание 4', t5: 'Задание 5', t6: 'Задание 6' };
      $('#m-res').innerHTML = '<h3>Задание M1</h3><div class="mts">' + Object.keys(N).map(k => `<div class="mt"><span>${N[k]}</span><b>${j.parts[k]} / ${j.max[k]}</b></div>`).join('') + `<div class="mt"><span>Итого (лучшая попытка)</span><b>${j.total} / 100</b></div></div>`;
    } catch (x) { m.textContent = 'Ошибка: ' + x.message; }
  }
  document.addEventListener('DOMContentLoaded', () => { $('#g-refresh').onclick = () => { load(); if (ok()) { load2(); load3(); load4(); load5(); load6(); } }; $('#m-go').onclick = me; load(); if (ok()) { load2(); load3(); load4(); load5(); load6(); } });
})();
