/* Форма регистрации: проверка на стороне страницы и отправка в Google Apps Script. Окончательная проверка всё равно выполняется на сервере. */
(function () {
  const f = document.getElementById('reg'); if (!f) return;
  const msg = document.getElementById('msg'), btn = document.getElementById('send'), cfg = window.STAT1 || {};
  const other = (sel, box) => { const el = f.elements[sel], b = document.getElementById(box); const t = () => { b.hidden = el.value !== 'Другое'; }; el.addEventListener('change', t); t(); };
  other('program', 'program-other'); other('employment', 'employment-other');
  const ta = f.elements.expectations, cnt = document.getElementById('cnt'); ta.addEventListener('input', () => { cnt.textContent = ta.value.length + ' / 600'; });
  const fail = t => { show(t, false); btn.disabled = false; btn.textContent = 'Зарегистрироваться'; };
  const show = (t, ok) => { msg.className = 'msg ' + (ok ? 'ok' : 'err'); msg.textContent = t; };
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f).entries());
    const last = (d.lastName || '').trim(), first = (d.firstName || '').trim(), email = (d.email || '').trim().toLowerCase();
    if (!last || !first) return show('Введите фамилию и имя.', false);
    if (!/^[^\s@]+@almau\.edu\.kz$/.test(email)) return show('Нужен адрес в домене ' + (cfg.EMAIL_DOMAIN || '@almau.edu.kz') + '.', false);
    const pick = (k, ko) => d[k] === 'Другое' ? 'Другое: ' + (d[ko] || '').trim() : d[k];
    const answers = { program: pick('program', 'programOther'), excel: d.excel, python: d.python, r: d.r, employment: pick('employment', 'employmentOther'), expectations: (d.expectations || '').trim() };
    if (!d.program || !d.excel || !d.python || !d.r || !d.employment) return show('Ответьте на все вопросы анкеты.', false);
    if ((d.program === 'Другое' && !(d.programOther || '').trim()) || (d.employment === 'Другое' && !(d.employmentOther || '').trim())) return show('Уточните вариант «Другое».', false);
    if (answers.expectations.length < 10) return show('Напишите ожидания от курса (хотя бы одно предложение).', false);
    if (!d.consent) return show('Подтвердите согласие на обработку данных.', false);
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '')) return show('Приём заявок пока не подключён. Сообщите преподавателю.', false);
    btn.disabled = true; btn.textContent = 'Отправляем…'; msg.className = 'msg';
    try {
      const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'register', lastName: last, firstName: first, email: email, website: d.website || '', answers: answers }) });
      const txt = await r.text(); let j;
      try { j = JSON.parse(txt); } catch (x) { return fail('Сервер вернул не ответ, а страницу Google (скорее всего, у развёртывания не включён доступ «Все» или не обновлена версия). Сообщите преподавателю.'); }
      if (j.ok) { show(j.msg || 'Вы зарегистрированы. Спасибо!', true); f.reset(); cnt.textContent = '0 / 600'; other('program', 'program-other'); other('employment', 'employment-other'); }
      else show(j.msg || 'Не удалось сохранить. Попробуйте позже.', false);
    } catch (err) { show('Браузер не смог получить ответ от сервера регистрации (' + (err && err.message || 'сеть') + '). Если интернет есть, проверьте доступ «Все» у развёртывания Apps Script.', false); }
    btn.disabled = false; btn.textContent = 'Зарегистрироваться';
  });
})();
