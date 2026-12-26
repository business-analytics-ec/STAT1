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
    m.textContent = 'Проверяем…'; $('#m-res').innerHTML = '';
    try {
      const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'me', email, code }) }), j = JSON.parse(await r.text());
      if (!j.ok) { m.textContent = j.msg || 'Не удалось.'; return; }
      if (!j.parts) { m.textContent = j.msg || 'Работ пока нет.'; return; }
      m.textContent = 'Здравствуйте, ' + (j.name || '') + '. Вариант № ' + j.variant + ', попыток: ' + j.attempts + ', обновлено: ' + j.updated + '.';
      const N = { t1: 'Задание 1', t2: 'Задание 2', t3: 'Задание 3', t4: 'Задание 4', t5: 'Задание 5', t6: 'Задание 6' };
      $('#m-res').innerHTML = '<div class="mts">' + Object.keys(N).map(k => `<div class="mt"><span>${N[k]}</span><b>${j.parts[k]} / ${j.max[k]}</b></div>`).join('') + `<div class="mt"><span>Итого (лучшая попытка)</span><b>${j.total} / 100</b></div></div>`;
    } catch (x) { m.textContent = 'Ошибка: ' + x.message; }
  }
  document.addEventListener('DOMContentLoaded', () => { $('#g-refresh').onclick = load; $('#m-go').onclick = me; load(); });
})();
