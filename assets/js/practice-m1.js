/* Практическое задание M1: вход по коду, вариант, Python в браузере (Pyodide), ответы и отправка на проверку.
   Здесь нет ответов и ключей: проверка выполняется на сервере (Google Apps Script). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const cfg = window.STAT1 || {}, PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
  const IND = { population: 'Численность населения, чел.', share_65_plus_pct: 'Доля населения 65 лет и старше, %', dependency_ratio: 'Демографическая нагрузка (на 100 человек трудоспособного возраста)', share_0_14_pct: 'Доля детей 0–14 лет, %', mean_age_est: 'Средний возраст (оценка), лет' };
  const FIELDS = [
    ['kato', 'Код КАТО района или города'], ['district', 'Название района или города'], ['level', 'Тип территории (район, город областного значения, район города республиканского значения)'], ['region', 'Название региона'],
    ['year', 'Год наблюдения'], ['population', 'Численность населения, чел.'], ['share_urban_pct', 'Доля городского населения, %'], ['dependency_ratio', 'Демографическая нагрузка на 100 трудоспособных'], ['mean_age_est', 'Средний возраст (оценка), лет'], ['pop_65_plus', 'Население 65 лет и старше, чел.']
  ];
  const TYPES = ['числовой дискретный', 'числовой непрерывный', 'категориальный', 'идентификатор (код)'], SCALES = ['номинальная', 'порядковая', 'интервальная', 'отношений'];
  const GROUPS = {
    t2: ['Задание 2', [['n', 'n'], ['mean', 'Среднее'], ['median', 'Медиана'], ['mode', 'Мода'], ['sd', 'σ (ddof=1)'], ['cv', 'Коэфф. вариации, %'], ['q1', 'Q1'], ['q3', 'Q3'], ['skew', 'Асимметрия']]],
    t3: ['Задание 3', [['n_out', 'Число выбросов'], ['top_out', 'Район с наибольшим выбросом'], ['mean_wo', 'Среднее без выбросов']]],
    t4: ['Задание 4', [['urban_reg', 'Город, % (регион)'], ['urban_kz', 'Город, % (Казахстан)'], ['age_0_14', '0–14 лет, %'], ['age_15_64', '15–64 года, %'], ['age_65', '65+, %'], ['top_ind', 'Вид деятельности №1'], ['top_share', 'Его доля в ВДС, %']]]
  };
  const TEXTKEYS = { top_out: 1, top_ind: 1 };
  const CELLS = {
    c2: `# d — районы и города вашей области за ваш год; IND — название показателя вашего варианта.
# Запишите результаты в словарь ANS. Ключи: n, mean, median, mode, sd, cv, q1, q3, skew
# Например: ANS['n'] = ...

`,
    c3: `# d — районы и города вашей области, IND — показатель варианта.
# Постройте боксплот, найдите границы выбросов и сами выбросы.
# Запишите результаты в ANS. Ключи: n_out, top_out, mean_wo

`,
    c4: `# r — регионы за ваш год (код Казахстана '00'), ind — ВДС по видам деятельности вашей области.
# Запишите результаты в ANS. Ключи: urban_reg, urban_kz, age_0_14, age_15_64, age_65, top_ind, top_share

`
  };
  const HINTS = {
    c2: [
      `Подсказка 1 — какие методы нужны.
Сначала выделите столбец: x = d[IND]. Дальше у x есть готовые методы pandas:
• число наблюдений — len(x);  среднее — .mean();  медиана — .median()
• стандартное отклонение — .std() (в pandas по умолчанию ddof=1, то есть выборочное)
• коэффициент вариации — σ / среднее × 100
• квартили — .quantile(0.25) и .quantile(0.75);  асимметрия — .skew()
• мода по интервальному ряду: k = math.ceil(1 + math.log2(n)); h = (x.max() − x.min()) / k; частоты по интервалам даёт np.histogram(x, bins=k)[0]; найдите номер интервала с наибольшей частотой (.argmax()), мода — его середина: x.min() + (номер + 0,5)·h.`,
      `Подсказка 2 — пример для одного показателя (медиана):
x = d[IND]
ANS['median'] = x.median()

Остальные показатели записываются так же: ANS['ключ'] = выражение.`
    ],
    c3: [
      `Подсказка 1 — какие шаги нужны.
• Боксплот: fig, ax = plt.subplots(); ax.boxplot(x, vert=False); plt.show()
• Q1, Q3 — .quantile(0.25) и .quantile(0.75); IQR = Q3 − Q1; границы: Q1 − 1,5·IQR и Q3 + 1,5·IQR
• Выбросы — строки таблицы d, где x < нижней границы или x > верхней: d[(x < low) | (x > high)]
• Число выбросов — len() от этой таблицы. Район с наибольшим отклонением — у выбросов найти максимум abs(значение − медиана): .idxmax(), затем взять название из столбца 'district'. Если выбросов нет — ответ 'нет'.
• Среднее без выбросов — среднее по тем x, что остались внутри границ.`,
      `Подсказка 2 — пример для одного шага (квартили и IQR):
x = d[IND]
q1 = x.quantile(0.25)
q3 = x.quantile(0.75)
iqr = q3 - q1

Границы low и high и выбросы out постройте сами по тому же принципу.`
    ],
    c4: [
      `Подсказка 1 — как найти нужные строки и столбцы.
• Сначала посмотрите названия столбцов: print(r.columns.tolist()) и print(ind.columns.tolist())
• Строка вашего региона: r[r.territory_code == REG].iloc[0]; строка Казахстана — то же с '00'.
• Из строки значение берётся по названию столбца: строка['название_столбца'].
• Доля возраста 15–64 лет — население 15–64 / всё население × 100; доли 0–14 и 65+ ищите среди столбцов.
• Отрасль с наибольшим ВДС — строка ind с максимумом в столбце vds_mln_kzt (.idxmax() или .sort_values()). Её доля = её ВДС / сумма ВДС по всей таблице ind × 100.`,
      `Подсказка 2 — пример для одного показателя (доля городского населения региона):
reg = r[r.territory_code == REG].iloc[0]
ANS['urban_reg'] = reg['share_urban_pct']

Для Казахстана сделайте то же с кодом '00'.`
    ]
  };
  const SETUP = 'import json, math, ast, io, base64\nimport numpy as np, pandas as pd\nimport matplotlib\nmatplotlib.use("agg")\nimport matplotlib.pyplot as plt\nimport warnings\nwarnings.filterwarnings("ignore", message=".*non-GUI backend.*")\ndef _df(s):\n    j = json.loads(s)\n    return pd.DataFrame(j["rows"], columns=j["cols"])\ndistricts = _df(_J_dist); regions = _df(_J_reg); industry = _df(_J_ind)\nd = districts[(districts.region_code == REG) & (districts.year == YEAR)].reset_index(drop=True)\nr = regions[regions.year == YEAR].reset_index(drop=True)\nind = industry[(industry.territory_code == REG) & (industry.year == YEAR)].reset_index(drop=True)\nANS = {}\ndef _run(code):\n    tree = ast.parse(code)\n    miss = sorted({n.lineno for n in ast.walk(tree) if isinstance(n, ast.Constant) and n.value is Ellipsis})\n    if miss: print("Не заполнены строки с ... (номера строк в ячейке): " + ", ".join(map(str, miss)) + ". Замените ... своим кодом.\\n")\n    last = None\n    if tree.body and isinstance(tree.body[-1], ast.Expr):\n        last = ast.Expression(tree.body.pop().value)\n    exec(compile(tree, "<cell>", "exec"), globals())\n    if last is not None:\n        v = eval(compile(last, "<cell>", "eval"), globals())\n        if v is not None:\n            print(v.to_string() if hasattr(v, "to_string") else repr(v))\ndef _figs():\n    out = []\n    for n in plt.get_fignums():\n        b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=110, bbox_inches="tight"); out.append(base64.b64encode(b.getvalue()).decode())\n    plt.close("all"); return json.dumps(out)\ndef _export():\n    o = {}\n    for k, v in ANS.items():\n        if isinstance(v, str): o[k] = v\n        else:\n            try:\n                f = float(v)\n                if f == f: o[k] = f\n            except Exception: pass\n    return json.dumps(o)\n';

  let user = null, variant = null, data = null, py = null, regName = {};
  const msg = (t, bad) => { const m = $('#p-msg'); m.textContent = t; m.className = 'k ' + (bad ? 'msg-bad' : 'msg-ok'); };
  const post = async body => {
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '')) throw new Error('Сервер заданий не подключён');
    const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    const t = await r.text(); try { return JSON.parse(t); } catch (e) { throw new Error('сервер вернул не ответ, а страницу Google (проверьте развёртывание Apps Script)'); }
  };
  async function loadData() {
    if (data) return data;
    const g = n => fetch('../../data/' + n).then(r => { if (!r.ok) throw new Error(n); return r.text(); });
    const [dist, reg, ind] = await Promise.all([g('kz_district_year.json'), g('kz_region_year.json'), g('kz_industry_year.json')]);
    data = { dist, reg, ind, jd: JSON.parse(dist), jr: JSON.parse(reg), ji: JSON.parse(ind) };
    const ci = data.jr.cols.indexOf('territory_code'), ni = data.jr.cols.indexOf('territory'); data.jr.rows.forEach(r => { regName[r[ci]] = r[ni]; });
    return data;
  }

  /* ---------- вход ---------- */
  async function start(email, code) {
    $('#p-go').disabled = true; msg('Проверяем…');
    try {
      const j = await post({ action: 'start', email, code });
      if (!j.ok) { msg(j.msg || 'Не удалось войти.', true); return; }
      await loadData();
      user = { email, code }; variant = j; sessionStorage.setItem('stat1u', JSON.stringify(user));
      showVariant(j);
    } catch (e) { msg('Ошибка: ' + e.message, true); }
    $('#p-go').disabled = false;
  }
  function showVariant(j) {
    const v = j.variant; msg('Здравствуйте, ' + (j.name || '') + '! Вариант назначен.');
    $('#variant').hidden = false;
    $('#variant').innerHTML = [['Вариант', '№ ' + v.no], ['Регион', regName[v.regionCode] || v.regionCode], ['Год', v.year], ['Показатель', IND[v.indicator] || v.indicator], ['Попыток', j.attempts + ' из ' + (j.attempts + j.attemptsLeft)], ['Лучший результат', j.best == null || j.best === '' ? '—' : j.best + ' / 100']]
      .map(t => `<div class="mt"><span>${t[0]}</span><b style="font-size:16px">${t[1]}</b></div>`).join('');
    $$('.ivar').forEach(e => { e.textContent = IND[v.indicator] + ' (' + v.indicator + ')'; });
    $('#work').hidden = false; $('#login-form').style.display = 'none';
    $('#att').textContent = 'Осталось попыток: ' + j.attemptsLeft; $('#send').disabled = j.attemptsLeft <= 0;
    buildT1(); buildAnswers(); buildCells(); $('#t5').dispatchEvent(new Event('input'));
  }

  /* ---------- Задание 1 и ответы ---------- */
  function buildT1() {
    const tb = $('#t1tab tbody'); if (tb.children.length) return;
    FIELDS.forEach(f => { const tr = document.createElement('tr'); tr.innerHTML = `<td>${f[0]}</td><td>${f[1]}</td><td><select data-f="${f[0]}" data-k="type"><option value="">— выберите —</option>${TYPES.map(t => `<option>${t}</option>`).join('')}</select></td><td><select data-f="${f[0]}" data-k="scale"><option value="">— выберите —</option>${SCALES.map(t => `<option>${t}</option>`).join('')}</select></td>`; tb.appendChild(tr); });
  }
  function buildAnswers() {
    const g = $('#agrid'); if (g.children.length) return;
    Object.keys(GROUPS).forEach(k => { const fs = document.createElement('fieldset'); fs.innerHTML = `<legend>${GROUPS[k][0]}</legend>` + GROUPS[k][1].map(a => `<label>${a[1]}<input data-g="${k}" data-a="${a[0]}" type="text" inputmode="${TEXTKEYS[a[0]] ? 'text' : 'decimal'}" autocomplete="off"></label>`).join(''); g.appendChild(fs); });
    $('#t5').addEventListener('input', e => { $('#t5n').textContent = e.target.value.split(/[.!?…]+(?:\s|$)/).filter(z => z.trim().split(/\s+/).length >= 3).length; });
    $('#fill').onclick = fillFromPy; $('#send').onclick = submit;
  }
  async function fillFromPy() {
    if (!py) { $('#s-msg').textContent = 'Сначала запустите Python и выполните ячейки.'; return; }
    const o = JSON.parse(py.runPython('_export()')); let n = 0;
    $$('#agrid input').forEach(i => { if (o[i.dataset.a] != null) { i.value = typeof o[i.dataset.a] === 'number' ? +o[i.dataset.a].toFixed(4) : o[i.dataset.a]; n++; } });
    $('#s-msg').textContent = 'Подставлено значений: ' + n + '. Проверьте их перед отправкой.';
  }
  async function submit() {
    const ans = { t1: {}, t2: {}, t3: {}, t4: {}, text: $('#t5').value.trim() };
    $$('#t1tab select').forEach(s => { (ans.t1[s.dataset.f] = ans.t1[s.dataset.f] || {})[s.dataset.k] = s.value; });
    $$('#agrid input').forEach(i => { ans[i.dataset.g][i.dataset.a] = i.value.trim(); });
    const sm = $('#s-msg');
    if (Object.values(ans.t1).some(x => !x.type || !x.scale)) { sm.textContent = 'Заполните тип и шкалу для всех полей в задании 1.'; sm.className = 'k msg-bad'; return; }
    if ($$('#agrid input').some(i => !i.value.trim() && !(i.dataset.a === 'top_out'))) { sm.textContent = 'Заполните все поля раздела «Ответы».'; sm.className = 'k msg-bad'; return; }
    if (ans.text.length < 40) { sm.textContent = 'Напишите вывод (задание 5).'; sm.className = 'k msg-bad'; return; }
    if (!confirm('Отправить ответы на проверку? Это одна из ваших попыток.')) return;
    $('#send').disabled = true; sm.textContent = 'Проверяем…'; sm.className = 'k';
    try {
      const j = await post({ action: 'submit', email: user.email, code: user.code, answers: ans });
      if (!j.ok) { sm.textContent = j.msg || 'Не удалось отправить.'; sm.className = 'k msg-bad'; $('#send').disabled = false; return; }
      sm.textContent = 'Принято. Попытка ' + j.attempt + '.'; sm.className = 'k msg-ok';
      showResult(j); $('#att').textContent = 'Осталось попыток: ' + j.attemptsLeft; $('#send').disabled = j.attemptsLeft <= 0;
    } catch (e) { sm.textContent = 'Ошибка отправки: ' + e.message; sm.className = 'k msg-bad'; $('#send').disabled = false; }
  }
  function showResult(j) {
    const M = j.max, names = { t1: 'Задание 1', t2: 'Задание 2', t3: 'Задание 3', t4: 'Задание 4', t5: 'Задание 5 (авто)' };
    $('#result').innerHTML = '<div class="res">' + Object.keys(names).map(k => `<div class="mt"><span>${names[k]}</span><b>${j.parts[k]} / ${M[k]}</b></div>`).join('') + `<div class="mt"><span>Итого за попытку</span><b>${j.total} / 100</b></div><div class="mt"><span>Лучший результат</span><b>${j.best} / 100</b></div></div><p class="k">Верные ответы подсвечены зелёным, неверные — розовым. Верные значения не показываются: исправьте и отправьте снова (если остались попытки). ${j.t5note ? 'Задание 5: ' + j.t5note + '.' : ''}</p>`;
    $$('#agrid input').forEach(i => { const p = (j.items || {})[i.dataset.g + '.' + i.dataset.a]; i.classList.toggle('ok', p > 0); i.classList.toggle('bad', p === 0); });
    $$('#t1tab select').forEach(s => { const p = (j.items || {})['t1.' + s.dataset.f]; s.classList.toggle('ok', p === 2); s.classList.toggle('bad', p < 2); });
  }

  /* ---------- CSV для Excel ---------- */
  function csv(j, filter) { const rows = j.rows.filter(filter); const q = v => v == null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v; return '\ufeff' + [j.cols.join(',')].concat(rows.map(r => r.map(q).join(','))).join('\n'); }
  function save(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  function wireCsv() {
    const v = () => variant.variant, ix = (j, c) => j.cols.indexOf(c);
    $('#dl-d').onclick = () => save('variant' + v().no + '_districts.csv', csv(data.jd, r => r[ix(data.jd, 'region_code')] === v().regionCode && r[ix(data.jd, 'year')] === v().year));
    $('#dl-r').onclick = () => save('variant' + v().no + '_regions_' + v().year + '.csv', csv(data.jr, r => r[ix(data.jr, 'year')] === v().year));
    $('#dl-i').onclick = () => save('variant' + v().no + '_industry.csv', csv(data.ji, r => r[ix(data.ji, 'territory_code')] === v().regionCode && r[ix(data.ji, 'year')] === v().year));
  }

  /* ---------- Python ---------- */
  function buildCells() {
    $$('.cell').forEach(c => {
      if (c.children.length) return;
      c.innerHTML = `<textarea class="code" spellcheck="false" aria-label="Код Python"></textarea><div class="bar"><button type="button" class="btn sm run" disabled>▶ Выполнить</button><span class="k">Shift+Enter — выполнить</span><span class="hbtns"></span></div><pre class="hint" hidden></pre><div class="o"></div>`;
      const ta = $('textarea', c), run = $('.run', c); ta.value = CELLS[c.dataset.cell]; ta.rows = Math.max(12, ta.value.split('\n').length + 1);
      const H = HINTS[c.dataset.cell] || [], hp = $('.hint', c);
      H.forEach((t, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm ghost'; b.textContent = 'Подсказка ' + (k + 1); b.onclick = () => { if (!hp.hidden && hp.dataset.k == k) { hp.hidden = true; return; } hp.textContent = t; hp.dataset.k = k; hp.hidden = false; }; $('.hbtns', c).appendChild(b); });
      ta.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); } if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); run.click(); } });
      run.onclick = () => runCell(ta.value, $('.o', c), run);
    });
    wireCsv();
  }
  const setStatus = t => { $('#py-status').textContent = t; };
  function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('не удалось загрузить ' + src)); document.head.appendChild(s); }); }
  async function startPy() {
    const b = $('#py-start'); b.disabled = true;
    try {
      setStatus('Загружаем Python…'); await loadScript(PYODIDE + 'pyodide.js');
      py = await loadPyodide({ indexURL: PYODIDE });
      setStatus('Загружаем pandas и matplotlib…'); await py.loadPackage(['numpy', 'pandas', 'matplotlib']);
      py.globals.set('_J_dist', data.dist); py.globals.set('_J_reg', data.reg); py.globals.set('_J_ind', data.ind);
      py.globals.set('REG', variant.variant.regionCode); py.globals.set('YEAR', variant.variant.year); py.globals.set('IND', variant.variant.indicator);
      await py.runPythonAsync(SETUP);
      setStatus('Python готов. Доступны: d, r, ind, REG, YEAR, IND, словарь ANS, pandas как pd, numpy как np, matplotlib как plt.');
      $$('.run').forEach(x => { x.disabled = false; });
    } catch (e) { setStatus('Не удалось запустить Python: ' + e.message + '. Проверьте интернет или выполните задание в Excel.'); b.disabled = false; }
  }
  async function runCell(code, out, btn) {
    if (!py) return; btn.disabled = true; out.innerHTML = '';
    const buf = []; py.setStdout({ batched: s => buf.push(s) }); py.setStderr({ batched: s => buf.push(s) });
    let err = null;
    try { py.globals.set('_code', code); await py.runPythonAsync('_run(_code)'); } catch (e) { err = String(e.message || e).split('\n').slice(-6).join('\n'); if (/ellipsis|Ellipsis/.test(err)) err = 'Подсказка: в ячейке остались многоточия ... — замените каждое своим кодом или значением (шаблон нужно заполнить).\n\n' + err; }
    const pre = document.createElement('pre'); pre.className = 'out' + (err ? ' err' : ''); pre.textContent = (buf.join('\n') + (err ? '\n' + err : '')).trim() || (err ? '' : '(готово)'); out.appendChild(pre);
    try { JSON.parse(py.runPython('_figs()')).forEach(b64 => { const im = document.createElement('img'); im.alt = 'График'; im.src = 'data:image/png;base64,' + b64; out.appendChild(im); }); } catch (e) { }
    btn.disabled = false;
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#py-start').onclick = startPy;
    $('#p-go').onclick = () => { const e = $('#p-email').value.trim().toLowerCase(), c = $('#p-code').value.trim().toUpperCase(); if (!/^[^\s@]+@almau\.edu\.kz$/.test(e) || c.length < 4) return msg('Введите e-mail @almau.edu.kz и код доступа.', true); start(e, c); };
    $('#p-code').addEventListener('keydown', e => { if (e.key === 'Enter') $('#p-go').click(); });
    try { const u = JSON.parse(sessionStorage.getItem('stat1u') || 'null'); if (u) { $('#p-email').value = u.email; $('#p-code').value = u.code; start(u.email, u.code); } } catch (e) { }
  });
})();
