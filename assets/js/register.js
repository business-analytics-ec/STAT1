/* Форма регистрации: проверка на стороне страницы и отправка в Google Apps Script. Окончательная проверка всё равно выполняется на сервере. */
(function () {
  const f = document.getElementById('reg'); if (!f) return;
  const msg = document.getElementById('msg'), btn = document.getElementById('send'), cfg = window.STAT1 || {};
  const show = (t, ok) => { msg.className = 'msg ' + (ok ? 'ok' : 'err'); msg.textContent = t; };
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f).entries());
    const last = (d.lastName || '').trim(), first = (d.firstName || '').trim(), email = (d.email || '').trim().toLowerCase();
    if (!last || !first) return show('Введите фамилию и имя.', false);
    if (!/^[^\s@]+@almau\.edu\.kz$/.test(email)) return show('Нужен адрес в домене ' + (cfg.EMAIL_DOMAIN || '@almau.edu.kz') + '.', false);
    if (!d.consent) return show('Подтвердите согласие на обработку данных.', false);
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '')) return show('Приём заявок пока не подключён. Сообщите преподавателю.', false);
    btn.disabled = true; btn.textContent = 'Отправляем…'; msg.className = 'msg';
    try {
      const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action: 'register', lastName: last, firstName: first, email: email, website: d.website || '', answers: {} }) });
      const j = JSON.parse(await r.text());
      if (j.ok) { show(j.msg || 'Вы зарегистрированы. Спасибо!', true); f.reset(); }
      else show(j.msg || 'Не удалось сохранить. Попробуйте позже.', false);
    } catch (err) { show('Нет связи с сервером. Проверьте интернет и повторите.', false); }
    btn.disabled = false; btn.textContent = 'Зарегистрироваться';
  });
})();
