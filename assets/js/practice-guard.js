/* Контроль самостоятельной работы на практике (общий для модулей): выход из окна, счётчик, закрытие на третьем выходе.
   Счётчик ведёт сервер, здесь только наблюдение за окном. Ключей и ответов здесь нет. */
(function () {
  const LIMIT = 3, GRACE = 2000; // мгновенная потеря фокуса (уведомление, клавиатура) выходом не считается
  const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function dialog(title, html, buttons) { // своё окно вместо confirm(): системное окно забирает фокус
    return new Promise(res => {
      const back = document.activeElement, w = document.createElement('div'); w.className = 'gd-back';
      w.innerHTML = '<div class="gd-win" role="alertdialog" aria-modal="true" aria-labelledby="gd-t"><h2 id="gd-t">' + esc(title) + '</h2><div>' + html + '</div><div class="ctl"></div></div>';
      buttons.forEach((b, i) => { const e = document.createElement('button'); e.type = 'button'; e.className = i ? 'ghost' : 'btn sm'; e.textContent = b[0]; e.onclick = () => { w.remove(); if (back && back.focus) back.focus({ preventScroll: true }); res(b[1]); }; w.querySelector('.ctl').appendChild(e); });
      w.addEventListener('keydown', e => { if (e.key !== 'Tab') return; const l = Array.from(w.querySelectorAll('button')), i = l.indexOf(document.activeElement); e.preventDefault(); l[(i + (e.shiftKey ? l.length - 1 : 1)) % l.length].focus(); });
      document.body.appendChild(w); w.querySelector('button').focus({ preventScroll: true });
    });
  }
  function create(o) { // o: module, post, user(), onClose(state), onStale()
    const st = { on: false, sid: '', exits: 0, away: 0, t0: 0, closed: false, resumed: false };
    let gone = 0, counted = false, timer = 0, calm = 0, win = null, chain = Promise.resolve(), lock = null, tick = 0;
    const bar = document.createElement('div'); bar.className = 'gd-bar'; bar.hidden = true; bar.setAttribute('role', 'status');
    const main = document.getElementById('work'); main.insertBefore(bar, main.firstChild);
    const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    function draw() {
      bar.hidden = !st.on && !st.closed; bar.className = 'gd-bar' + (st.exits ? ' warnd' : '') + (st.closed ? ' closed' : '');
      const h = '<b>' + (st.closed ? 'Работа закрыта' : 'Работа идёт') + '</b><span class="gd-dots" aria-hidden="true">' + [0, 1, 2].map(i => '<i class="' + (i < st.exits ? 'x' : '') + '"></i>').join('') + '</span><span>Выходов: <b>' + Math.min(st.exits, LIMIT) + ' из ' + LIMIT + '</b></span>'; if (bar.dataset.h !== h) { bar.dataset.h = h; bar.innerHTML = h + '<span class="gd-time" aria-hidden="true"></span>'; }
      bar.querySelector('.gd-time').textContent = 'вне окна ' + mmss(st.away) + ' · в работе ' + mmss(st.t0 ? (Date.now() - st.t0) / 1000 : 0);
    }
    let local = false; const lkey = u => 'stat1x_' + o.module + '_' + u.email + '_' + (o.attempt ? o.attempt() : 1);
    const lget = u => { try { return JSON.parse(localStorage.getItem(lkey(u)) || 'null'); } catch (e) { return null; } }, lput = (u, v) => { try { localStorage.setItem(lkey(u), JSON.stringify(v)); } catch (e) { } };
    function begLocal(u) { const p = lget(u), v = { exits: p ? p.exits + 1 : 0, away: p ? p.away : 0 }; lput(u, v); return { ok: true, sid: 'local', attempt: o.attempt ? o.attempt() : 1, exits: v.exits, away: v.away, resumed: !!p, closed: v.exits >= LIMIT }; }
    const send = (type, sec) => {
      if (local) { lput(o.user(), { exits: st.exits, away: st.away }); return chain; } // события уходят по очереди; при сбое связи две повторные попытки
      const sid = st.sid; chain = chain.then(async () => {
        for (let k = 0; k < 3; k++) {
          try { const u = o.user(), j = await o.post({ action: 'ctl', module: o.module, type, sec, sid, email: u.email, code: u.code }); if (j.stale) { if (st.on) { stop(); o.onStale(); } } else if (j.ok && st.sid === sid) { st.exits = Math.max(st.exits, j.exits); draw(); if (st.exits >= LIMIT) close(); } return; }
          catch (e) { await new Promise(r => setTimeout(r, 1500 * (k + 1))); }
        }
      }); return chain;
    };
    function count() { if (counted || !st.on) return; counted = true; st.exits++; draw(); send('exit'); if (st.exits >= LIMIT) close(); else warn(); }
    async function warn() {
      if (win) return; const n = st.exits; win = true;
      await dialog('Предупреждение ' + n + ' из ' + (LIMIT - 1), '<p>Вы вышли из окна работы. Выход записан.</p><p><b>' + (n === LIMIT - 1 ? 'Следующий выход закроет работу:' : 'На третьем выходе работа закроется:') + '</b> она отправится на проверку в том виде, в каком есть, и попытка будет израсходована.</p>', [['Вернуться к работе', 1]]); win = null;
      if (st.on && st.exits > n && st.exits < LIMIT) warn();
    }
    const leave = () => { if (!st.on || gone || Date.now() < calm) return; gone = Date.now(); counted = false; timer = setTimeout(count, GRACE); };
    const back = () => { if (!gone || document.hidden || !document.hasFocus()) return; clearTimeout(timer); const s = (Date.now() - gone) / 1000; if (s * 1000 >= GRACE) count(); if (counted) { st.away += s; if (st.sid) send('back', Math.round(s)); draw(); } gone = 0; wake(); };
    async function wake() { try { if (st.on && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch (e) { } } // экран телефона не гаснет, пока студент читает
    document.addEventListener('visibilitychange', () => document.hidden ? leave() : setTimeout(back, 50));
    window.addEventListener('blur', () => leave()); window.addEventListener('focus', () => setTimeout(back, 0)); document.addEventListener('pointerdown', () => back(), true);
    window.addEventListener('beforeunload', e => { if (!st.on) return; calm = Date.now() + 1000; e.preventDefault(); e.returnValue = ''; });
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (!st.on || !a || (a.getAttribute('href') || '').charAt(0) === '#') return; e.preventDefault(); e.stopPropagation(); dialog('Ссылка закрыта на время работы', '<p>Переход по ссылке засчитался бы как выход из окна. Откройте её после отправки работы.</p>', [['Понятно', 1]]); }, true);
    function stop() { st.on = false; clearTimeout(timer); clearInterval(tick); gone = 0; if (lock) { try { lock.release(); } catch (e) { } lock = null; } draw(); }
    function close() { if (st.closed) return; st.closed = true; st.exits = Math.max(st.exits, LIMIT); stop(); document.querySelectorAll('.gd-back').forEach(e => e.remove()); win = null; o.onClose(st); }
    return {
      st, dialog, stop, flush: () => chain,
      async begin() {
        const u = o.user(); let j = await o.post({ action: 'ctl', module: o.module, type: 'begin', email: u.email, code: u.code });
        local = !j.ok && /Неизвестное действие/.test(j.msg || ''); if (local) j = begLocal(u); // сервер ещё без учёта выходов: счётчик ведёт браузер
        if (!j.ok) throw new Error(j.msg || 'сервер не ответил');
        Object.assign(st, { on: true, closed: false, sid: j.sid, exits: j.exits, away: j.away || 0, t0: Date.now(), resumed: !!j.resumed }); const tk = 'stat1t_' + o.module + '_' + u.email + '_' + j.attempt; try { if (j.resumed) st.t0 = Number(localStorage.getItem(tk)) || st.t0; localStorage.setItem(tk, st.t0); } catch (e) { } // время работы считается от первого начала
        gone = 0; draw(); clearInterval(tick); tick = setInterval(draw, 1000); wake();
        if (j.closed) close(); else if (j.resumed) warn(); return st;
      },
      sec: () => Math.round((Date.now() - st.t0) / 1000)
    };
  }
  window.STAT1_GUARD = { create, dialog };
})();
