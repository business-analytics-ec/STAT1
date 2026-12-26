/* Сигма: помощник по терминам. Ищет в data/glossary.json прямо в браузере: без ИИ, сервера и ключей, вопросы никуда не отправляются.
   Подключение: одна строка <script src="assets/js/sigma.js"></script>. На страницах РК и экзамена не подключать. */
(function () {
  const BASE = new URL('../../', document.currentScript.src).href, IMG = BASE + 'assets/img/sigma/';
  const STILL = IMG + 'sigma.webp', ANIM = IMG + 'sigma.gif', DATA = BASE + 'data/glossary.json', GLOSS = BASE + 'glossary.html';
  const EXAMPLES = [['1.16', 'Что такое медиана?'], ['1.20', 'Что такое стандартное отклонение?'], ['2.15', 'Что показывает p-значение?'], ['3.1', 'Что такое коэффициент корреляции?']];
  // Разговорные и сокращённые названия → номер термина
  const ALIAS = { 'ско': '1.20', 'сигма': '1.20', 'σ': '1.20', 'std': '1.20', 'стандартное отклонение': '1.20', 'среднеквадратическое отклонение': '1.20', 'среднее': '1.15', 'средняя': '1.15', 'среднее значение': '1.15', 'mean': '1.15',
    'боксплот': '1.34', 'boxplot': '1.34', 'ящик с усами': '1.34', 'iqr': '1.23', 'cv': '1.21', 'eda': '1.13', 'p value': '2.15', 'pvalue': '2.15', 'p значение': '2.15', 'p уровень': '2.15', 'пи вэлью': '2.15', 'цпт': '2.7',
    'корреляция': '3.1', 'регрессия': '3.6', 'r2': '3.11', 'r²': '3.11', 'r квадрат': '3.11', 'мнк': '3.7', 'ols': '3.7', 'vif': '3.22', 'гипотеза': '2.12', 'нулевая гипотеза': '2.12', 'хи квадрат': '2.24', 'anova': '2.32', 'выборка': '2.3', 'auc': '4.24', 'roc': '4.24' };
  const STOP = new Set('что такое это как какой какая какое какие чем и или в на о об про для от с по из к мне ли найти посчитать рассчитать считать вычислить объясни объяснить расскажи покажи поясни термин слово понятие определение значит означает показывает отличается разница между зачем нужен нужна нужно пожалуйста the a of what is'.split(' '));
  const $e = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const plain = s => s.replace(/⟦[^|⟧]+\|([^⟧]*)⟧/g, '$1');
  const rich = s => esc(s).replace(/⟦([^|⟧]+)\|([^⟧]*)⟧/g, '<button type="button" class="sg-a" data-sg="$1">$2</button>');
  const norm = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9σ²]+/g, ' ').trim();
  const stem = w => { if (!/^[а-я]{4,}$/.test(w)) return w; const s = w.replace(/(ями|ами|ого|его|ому|ему|ыми|ими|иях|иям|ах|ях|ов|ев|ей|ой|ий|ый|ая|яя|ое|ее|ые|ие|ую|юю|ом|ем|ам|ям|ых|их|ию|ия|ии|а|я|о|е|у|ю|ы|и|ь|й)$/, ''); return s.length >= 3 ? s : w; };
  const dist = (a, b) => { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; };
  const plural = (n, a, b, c) => { const d = n % 100, k = n % 10; return d > 10 && d < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; };

  let T = null, byId = {}, loading = null, hist = [], cur = null, lastRnd = null, tool = 'Python';
  function load() {
    if (T) return Promise.resolve();
    return loading = loading || fetch(DATA).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
      d.terms.forEach(t => { byId[t.id] = t; t._r = norm(t.ru); t._w = (t._r + ' ' + norm(t.en)).split(' ').map(stem); t._h = norm(plain(t.def) + ' ' + Object.values(t.tools).join(' ')).split(' ').map(stem); });
      T = d.terms;
    }).catch(e => { loading = null; throw e; });
  }
  // Близость слова запроса к слову термина: 3 — совпало, 2 — начало слова, 1 — опечатка
  function wm(q, w, typo) { if (q === w) return 3; if (q.length > 2 && w.startsWith(q)) return 2; if (typo && q.length > 4 && Math.abs(q.length - w.length) < 3 && dist(q, w) <= (q.length > 7 ? 2 : 1)) return 1; return 0; }
  function search(raw) {
    const full = norm(raw); if (!full) return [];
    const words = full.split(' ').filter(w => !STOP.has(w)), qn = words.join(' ') || full, qs = (words.length ? words : full.split(' ')).map(stem), qk = qs.join(' ');
    let al = ALIAS[full] || ALIAS[qn]; if (!al) for (const k in ALIAS) if (k.split(' ').map(stem).join(' ') === qk) { al = ALIAS[k]; break; }
    const out = [];
    T.forEach((t, i) => {
      let hit = 0, s = 0; qs.forEach(q => { const m = Math.max(...t._w.map(w => wm(q, w, true))); if (m) { hit++; s += m; } });
      let sc = 0;
      if (t.id === al) sc = 1000; else if (t._r === qn) sc = 900;
      else if (hit === qs.length) sc = 500 + 60 * s / qs.length + (stem(t._r.split(' ')[0]) === qs[0] ? 40 : 0) - t._w.length;
      else if (hit && s >= 2 * hit && qs.length > 1) sc = 220 + 60 * s / qs.length - t._w.length; // часть слов в названии: «медиана и мода»
      else if (qs.every(q => t._h.some(w => wm(q, w)))) sc = 200;
      else if (hit) sc = 100 * hit / qs.length + s;
      if (sc) out.push([sc, i, t]);
    });
    out.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    const best = out.length ? out[0][0] : 0; // если есть совпадение в названии, случайные упоминания не показываем
    return out.filter(o => best >= 500 ? o[0] >= 500 || (o[0] === 200) : true).slice(0, 7).map(o => o[2]);
  }

  /* ---------- разметка ---------- */
  document.head.appendChild(Object.assign($e('link'), { rel: 'stylesheet', href: BASE + 'assets/css/sigma.css' }));
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const fab = $e('button', 'sg-fab', '<img src="' + STILL + '" alt="" width="76" height="76"><span class="sg-lab">Объяснить термин?</span>');
  fab.type = 'button'; fab.setAttribute('aria-label', 'Сигма: объяснить термин'); fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'sg-win');
  const win = $e('section', 'sg-win', '<div class="sg-top"><img src="' + STILL + '" alt="" width="84" height="84"><h2 id="sg-h">Привет, я Сигма! <span>Какой термин объяснить?</span></h2><button type="button" class="sg-x" aria-label="Закрыть">×</button></div>' +
    '<form class="sg-f" role="search"><input type="search" id="sg-q" aria-label="Термин" placeholder="Например: дисперсия" autocomplete="off" maxlength="80" enterkeyhint="search"></form>' +
    '<div class="sg-body" aria-live="polite"></div><div class="sg-foot"><button type="button" class="sg-rnd">Случайный термин</button></div>');
  win.id = 'sg-win'; win.hidden = true; win.setAttribute('role', 'dialog'); win.setAttribute('aria-labelledby', 'sg-h');
  document.body.append(fab, win);
  const body = win.querySelector('.sg-body'), inp = win.querySelector('input'), fi = fab.querySelector('img'), wi = win.querySelector('.sg-top img');
  // Сигма машет два круга при загрузке, при наведении и пока открыто окно; в остальное время неподвижна, чтобы не отвлекать от чтения
  const move = (im, on) => { const s = on && !calm ? ANIM : STILL; if (im.src !== s) im.src = s; };
  let tm; const wave = () => { clearTimeout(tm); move(fi, true); tm = setTimeout(() => move(fi, false), 8640); };
  if (!calm) { if (document.readyState === 'complete') wave(); else addEventListener('load', wave); }
  fab.addEventListener('mouseenter', wave); fab.addEventListener('focus', wave);

  /* ---------- экраны ---------- */
  const item = (id, a, b) => '<li><button type="button" data-sg="' + id + '">' + esc(a) + (b ? '<small>' + esc(b) + '</small>' : '') + '</button></li>';
  function home() { cur = null; body.innerHTML = '<p class="sg-sub">Примеры</p><ul class="sg-list">' + EXAMPLES.map(e => item(e[0], e[1])).join('') + '</ul><p class="sg-sub">Я объясняю термины из глоссария курса. Можно искать по-русски, по-английски или по команде, например std.</p>'; body.scrollTop = 0; }
  function fail() { body.innerHTML = '<p>Не удалось загрузить глоссарий. Проверьте интернет и попробуйте ещё раз.</p><ul class="sg-list"><li><button type="button" data-retry>Повторить</button></li></ul>'; }
  function results() {
    const q = inp.value.trim(); cur = null; hist = []; if (!q) return home();
    const r = search(q);
    body.innerHTML = r.length ? '<p class="sg-sub">' + (r.length === 7 ? 'Самые близкие термины' : r.length + ' ' + plural(r.length, 'термин', 'термина', 'терминов')) + '</p><ul class="sg-list">' + r.map(t => item(t.id, t.ru, t.en)).join('') + '</ul>'
      : '<p>Термина «' + esc(q) + '» нет в глоссарии. Попробуйте одно слово, другую форму или английское название.</p><p class="sg-sub">Примеры</p><ul class="sg-list">' + EXAMPLES.slice(0, 3).map(e => item(e[0], e[1])).join('') + '</ul>';
    body.scrollTop = 0;
  }
  function show(id, back) {
    const t = byId[id]; if (!t) return;
    if (!back && cur && cur !== id) hist.push(cur); cur = id;
    const ks = ['Excel', 'R', 'Python'].filter(k => t.tools[k]), k0 = ks.includes(tool) ? tool : ks[0];
    const code = ks.length ? '<div class="sg-seg" role="group" aria-label="Инструмент">' + ks.map(k => '<button type="button" data-k="' + k + '" aria-pressed="' + (k === k0) + '">' + k + '</button>').join('') + '</div><pre class="sg-code">' + esc(t.tools[k0]) + '</pre>' : '';
    const sec = (n, v) => v ? '<h4>' + n + '</h4><p>' + rich(v) + '</p>' : '', rel = t.rel.filter(r => byId[r]);
    body.innerHTML = '<button type="button" class="sg-back">← ' + (hist.length ? esc(byId[hist[hist.length - 1]].ru) : inp.value.trim() ? 'К результатам' : 'К примерам') + '</button><article class="sg-t"><h3>' + esc(t.ru) + '</h3><p class="sg-en" lang="en">' + esc(t.en) + '</p><p>' + rich(t.def) + '</p>' +
      sec('Пример', t.ex) + sec('Когда применять', t.when) + code + sec('Обратите внимание', t.note) +
      (rel.length ? '<h4>Связанные термины</h4><div class="sg-rel">' + rel.map(r => '<button type="button" data-sg="' + r + '">' + esc(byId[r].ru) + '</button>').join('') + '</div>' : '') +
      '<a class="sg-go" href="' + GLOSS + '#t=' + id + '"' + (/glossary\.html$/.test(location.pathname) ? '' : ' target="_blank" rel="noopener"') + '>Открыть в глоссарии</a></article>';
    body.scrollTop = 0;
  }
  const need = f => load().then(f, fail);

  /* ---------- события ---------- */
  function open() { win.hidden = false; fab.setAttribute('aria-expanded', 'true'); move(wi, true); if (!cur && !inp.value) home(); if (matchMedia('(min-width:561px)').matches) inp.focus(); else win.querySelector('.sg-x').focus(); load().catch(() => {}); }
  function close() { win.hidden = true; fab.setAttribute('aria-expanded', 'false'); move(wi, false); fab.focus({ preventScroll: true }); }
  fab.addEventListener('click', open);
  inp.addEventListener('input', () => need(results));
  win.querySelector('form').addEventListener('submit', e => { e.preventDefault(); if (inp.value.trim()) need(() => { const r = search(inp.value); if (r.length) { hist = []; cur = null; show(r[0].id); } else results(); }); });
  win.addEventListener('click', e => {
    const b = e.target.closest('button,a'); if (!b) return;
    if (b.matches('.sg-x')) close();
    else if (b.matches('.sg-rnd')) need(() => { let t; do t = T[Math.floor(Math.random() * T.length)]; while (t.id === lastRnd); lastRnd = t.id; inp.value = ''; hist = []; cur = null; show(t.id); });
    else if (b.matches('.sg-back')) hist.length ? show(hist.pop(), true) : need(results);
    else if (b.dataset.sg) need(() => { show(b.dataset.sg); body.querySelector('.sg-back').focus({ preventScroll: true }); });
    else if (b.dataset.k) { tool = b.dataset.k; win.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', x === b)); body.querySelector('.sg-code').textContent = byId[cur].tools[tool]; }
    else if ('retry' in b.dataset) need(results);
    else if (b.matches('.sg-go') && !b.target) close();
  });
  win.addEventListener('keydown', e => {
    e.stopPropagation(); // чтобы горячие клавиши страницы не срабатывали при вводе
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && (document.activeElement === inp || e.target.closest('.sg-list'))) {
      const l = [...body.querySelectorAll('.sg-list button')], i = l.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
      if (l.length) { e.preventDefault(); i < 0 ? inp.focus() : l[Math.min(i, l.length - 1)].focus(); }
    }
  });
})();
