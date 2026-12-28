/* Практическое задание M1: вход по коду, вариант, Python в браузере (Pyodide), ответы и отправка на проверку.
   Здесь нет ответов и ключей: проверка выполняется на сервере (Google Apps Script). */
(function () {
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const cfg = window.STAT1 || {}, PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
  const IND = { population: 'Численность населения, чел.', share_65_plus_pct: 'Доля населения 65 лет и старше, %', dependency_ratio: 'Демографическая нагрузка (на 100 человек трудоспособного возраста)', share_0_14_pct: 'Доля детей 0–14 лет, %', mean_age_est: 'Средний возраст (оценка), лет' };
  const FIELDS = [
    ['district', 'Название района или города'], ['level', 'Тип территории (район, город областного значения, район города республиканского значения)'], ['population', 'Численность населения, чел.'], ['share_urban_pct', 'Доля городского населения, %'], ['mean_age_est', 'Средний возраст (оценка), лет']
  ];
  const TYPES = ['числовой дискретный', 'числовой непрерывный', 'категориальный', 'идентификатор (код)'], SCALES = ['номинальная', 'порядковая', 'интервальная', 'отношений'];
  const GROUPS = {
    t2: ['Задание 2. Структура населения региона', [['female_pct', 'Женщины, %'], ['sex_ratio', 'Женщин на 1000 мужчин'], ['urban_pct', 'Городское население, %'], ['age_0_14', '0–14 лет, %'], ['age_15_64', '15–64 года, %'], ['age_65', '65 лет и старше, %']]],
    t3: ['Задание 3. Ряды распределения', [['dk_mode', 'Дискретный ряд: наиболее частое число районов'], ['dk_mode_freq', 'Его частота (число регионов)'], ['dk_mean', 'Среднее число районов в регионе'], ['dk_share_ge10', 'Регионы с ≥10 районами, %'], ['k', 'Интервальный ряд: число интервалов k'], ['h', 'Ширина интервала h'], ['f_max', 'Частота модального интервала'], ['w_max', 'Её доля, %'], ['n_out_kz', 'Число выбросов по районам РК']]],
    t4: ['Задание 4. Описательная статистика', [['n', 'n'], ['mean', 'Среднее'], ['median', 'Медиана'], ['mode', 'Мода'], ['sd', 'σ (ddof=1)'], ['cv', 'Коэфф. вариации, %'], ['q1', 'Q1'], ['q3', 'Q3'], ['skew', 'Асимметрия']]],
    t5: ['Задание 5. Выбросы', [['n_out', 'Число выбросов'], ['top_out', 'Район с наибольшим выбросом'], ['mean_wo', 'Среднее без выбросов']]]
  };
  const CELLS = {
    c2: `# r — регионы за ваш год (код Казахстана '00'); REG — код вашего региона.
# Постройте для пола, места проживания и возрастных групп таблицы частот и относительных частот (структура, %),
# столбиковые диаграммы и секторную диаграмму.
# Результаты запишите в ANS. Ключи: female_pct, sex_ratio, urban_pct, age_0_14, age_15_64, age_65

`,
    c3: `# dkz — все районы и города Казахстана за ваш год; IND — показатель варианта.
# а) дискретный ряд: число районов и городов в регионах (столбиковая диаграмма);
# б) интервальный ряд показателя IND по всем районам РК (гистограмма, секторная диаграмма, боксплот).
# Результаты запишите в ANS. Ключи: dk_mode, dk_mode_freq, dk_mean, dk_share_ge10, k, h, f_max, w_max, n_out_kz

`,
    c4: `# d — районы и города вашей области за ваш год; IND — название показателя вашего варианта.
# Запишите результаты в словарь ANS. Ключи: n, mean, median, mode, sd, cv, q1, q3, skew
# Например: ANS['n'] = ...

`,
    c5: `# d — районы и города вашей области, IND — показатель варианта.
# Постройте боксплот, найдите границы выбросов и сами выбросы.
# Запишите результаты в ANS. Ключи: n_out, top_out, mean_wo

`
  };
  const HINTS = {
    c2: [
      `Подсказка 1 — что нужно.
• Строка региона: reg = r[r.territory_code == REG].iloc[0]. Нужные столбцы: population_male, population_female, population_urban, population_rural, pop_0_14, pop_15_64, pop_65_plus, population (посмотрите print(r.columns.tolist())).
• Таблица ряда: pd.DataFrame({'Группа': [...], 'Частота, чел.': [...]}); относительная частота: df['Доля, %'] = df['Частота, чел.'] / df['Частота, чел.'].sum() * 100.
• Столбиковая диаграмма: ax.bar(df['Группа'], df['Частота, чел.']); секторная: ax.pie(df['Частота, чел.'], labels=df['Группа'], autopct='%1.1f%%'); после построения plt.show().
• Женщин на 1000 мужчин = женщины / мужчины × 1000.`,
      `Подсказка 2 — пример для одного признака (пол):
reg = r[r.territory_code == REG].iloc[0]
sex = pd.DataFrame({'Пол': ['Мужчины', 'Женщины'], 'Частота': [reg['population_male'], reg['population_female']]})
sex['Доля, %'] = sex['Частота'] / sex['Частота'].sum() * 100
print(sex)
fig, ax = plt.subplots(); ax.bar(sex['Пол'], sex['Частота']); plt.show()
ANS['female_pct'] = sex.loc[1, 'Доля, %']

Место проживания и возрастные группы делаются так же.`
    ],
    c3: [
      `Подсказка 1 — что нужно.
а) Дискретная переменная:
• число районов в каждом регионе: n_d = dkz.groupby('region_code').size()
• дискретный ряд (значение → частота): freq = n_d.value_counts().sort_index(); относительные частоты: freq / freq.sum() * 100
• мода — значение с наибольшей частотой (freq.idxmax(); при равенстве берётся меньшее значение); среднее — n_d.mean(); доля регионов с ≥10 районами — (n_d >= 10).mean() * 100.
б) Интервальная переменная:
• x = dkz[IND].dropna(); k = math.ceil(1 + math.log2(len(x))); h = (x.max() − x.min()) / k
• частоты: f, edges = np.histogram(x, bins=k); доли: f / f.sum() * 100; модальный интервал — f.argmax()
• гистограмма — ax.hist(x, bins=k); секторная — ax.pie(f, labels=...); боксплот — ax.boxplot(x, vert=False)
• выбросы: значения за пределами Q1 − 1,5·IQR и Q3 + 1,5·IQR.`,
      `Подсказка 2 — пример для одного шага (дискретный ряд):
n_d = dkz.groupby('region_code').size()
freq = n_d.value_counts().sort_index()
print(pd.DataFrame({'Частота': freq, 'Доля, %': freq / freq.sum() * 100}))
fig, ax = plt.subplots(); ax.bar(freq.index.astype(str), freq.values); plt.show()

Мода, среднее, доля и весь интервальный ряд (задание б) — по подсказке 1, сами.`
    ],
    c4: [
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
    c5: [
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
    ]
  };
  const SETUP = 'import json, math, ast, io, base64\nimport numpy as np, pandas as pd\nimport matplotlib\nmatplotlib.use("agg")\nimport matplotlib.pyplot as plt\nimport warnings\nwarnings.filterwarnings("ignore", message=".*non-GUI backend.*")\ndef _df(s):\n    j = json.loads(s)\n    return pd.DataFrame(j["rows"], columns=j["cols"])\ndistricts = _df(_J_dist); regions = _df(_J_reg)\nd = districts[(districts.region_code == REG) & (districts.year == YEAR)].reset_index(drop=True)\nr = regions[regions.year == YEAR].reset_index(drop=True)\ndkz = districts[districts.year == YEAR].reset_index(drop=True)\nANS = {}\ndef _run(code):\n    tree = ast.parse(code)\n    miss = sorted({n.lineno for n in ast.walk(tree) if isinstance(n, ast.Constant) and n.value is Ellipsis})\n    if miss: print("Не заполнены строки с ... (номера строк в ячейке): " + ", ".join(map(str, miss)) + ". Замените ... своим кодом.\\n")\n    last = None\n    if tree.body and isinstance(tree.body[-1], ast.Expr):\n        last = ast.Expression(tree.body.pop().value)\n    exec(compile(tree, "<cell>", "exec"), globals())\n    if last is not None:\n        v = eval(compile(last, "<cell>", "eval"), globals())\n        if v is not None:\n            print(v.to_string() if hasattr(v, "to_string") else repr(v))\ndef _figs():\n    out = []\n    for n in plt.get_fignums():\n        b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=110, bbox_inches="tight"); out.append(base64.b64encode(b.getvalue()).decode())\n    plt.close("all"); return json.dumps(out)\ndef _export():\n    o = {}\n    for k, v in ANS.items():\n        if isinstance(v, str): o[k] = v\n        else:\n            try:\n                f = float(v)\n                if f == f: o[k] = f\n            except Exception: pass\n    return json.dumps(o)\n';

  /* проверка, что число получено расчётом: код повторяется на таблицах с другими числами */
  const AUDIT = "import contextlib as _ctx, random as _rnd\nclass _Ans(dict):\n    def __init__(s, *a, **k):\n        dict.__init__(s); s.touched = set(); s.update(*a, **k)\n    def __setitem__(s, k, v):\n        s.touched.add(k); dict.__setitem__(s, k, v)\n    def update(s, *a, **k):\n        for q, v in dict(*a, **k).items(): s[q] = v\n    def setdefault(s, k, v=None):\n        if k not in s: s[k] = v\n        return s[k]\n    def __ior__(s, o):\n        s.update(o); return s\ndef _ans(g):\n    a = g.get(\"ANS\")\n    if not isinstance(a, _Ans): a = _Ans(a if isinstance(a, dict) else {}); g[\"ANS\"] = a\n    return a\ndef _val(v):\n    if v is None or v is Ellipsis: return None\n    if isinstance(v, str): return v.strip() or None\n    try:\n        f = float(v); return f if f == f and abs(f) != float(\"inf\") else None\n    except Exception: return None\ndef _same(a, b):\n    if isinstance(a, str) or isinstance(b, str): return a == b\n    return abs(a - b) <= 1e-9 * max(1, abs(a), abs(b))\ndef _literal(code, key):\n    hit = False\n    try: tree = ast.parse(code)\n    except Exception: return False\n    for n in ast.walk(tree):\n        if isinstance(n, ast.Assign):\n            for t in n.targets:\n                if isinstance(t, ast.Subscript) and isinstance(t.slice, ast.Constant) and t.slice.value == key:\n                    hit = not any(isinstance(x, ast.Name) and x.id not in (\"float\", \"int\", \"round\", \"str\") for x in ast.walk(n.value))\n    return hit\n_SH = None\ndef _before():\n    _ans(globals()).touched.clear()\ndef _audit(code, ok=True):\n    global _SH\n    if _SH is None: _SH = [_make_shadow(i) for i in range(3)]\n    main = _ans(globals()); keys = set(main.touched) if ok else set(); got = {k: [] for k in keys}\n    for g in _SH:\n        a = _ans(g); a.touched.clear()\n        try:\n            with _ctx.redirect_stdout(io.StringIO()), _ctx.redirect_stderr(io.StringIO()): exec(compile(ast.parse(code), \"<cell>\", \"exec\"), g)\n        except BaseException: pass\n        plt.close(\"all\"); a = _ans(g)\n        for k in keys:\n            if k in a.touched and _val(a[k]) is not None: got[k].append(_val(a[k]))\n    res = {\"ok\": {}, \"bad\": {}}\n    for k in keys:\n        v = _val(main[k])\n        if v is None: continue\n        s = got[k]\n        res[\"ok\" if (any(not _same(v, x) for x in s) if s else not _literal(code, k)) else \"bad\"][str(k)] = v\n    return json.dumps(res)\ndef _make_shadow(i):\n    # те же таблицы с изменёнными числами: настоящий расчёт даст другой ответ, вписанное число не изменится\n    R = np.random.default_rng(100 + i); reg = [REG, REG, \"11\" if REG != \"11\" else \"39\"][i]\n    D = districts[districts.year == YEAR].copy(); G = regions.copy()\n    for t, keep in ((D, (\"kato\", \"year\")), (G, (\"year\",))):\n        for c in t.columns:\n            if c in keep or not pd.api.types.is_numeric_dtype(t[c]): continue\n            v = t[c] * np.exp(R.normal(0, .12 + .05 * i, len(t))); t[c] = v.round().astype(\"int64\") if pd.api.types.is_integer_dtype(t[c]) else v.round(4)\n    codes = [c for c in sorted(D.region_code.unique()) if c != reg]; gone = set(R.choice(codes, 3 + i, replace=False))\n    own = D[D.region_code == reg]; top = (own[IND] - own[IND].median()).abs().idxmax()\n    if i and len(own) > 5: own = own.drop(top)\n    own = own.drop(own.index[R.choice(len(own), 1 + i if len(own) > 9 else 1, replace=False)])\n    oth = D[(D.region_code != reg) & ~D.region_code.isin(gone)]; oth = oth.sample(frac=[.42, .5, .36][i], random_state=i)\n    x = own[IND]; q1, q3 = x.quantile(.25), x.quantile(.75); w = own.index[R.choice(len(own), min([1, 3, 4][i], max(1, len(own) // 4)), replace=False)]\n    f = own[IND].astype(float); f[w] = [q3 + (q3 - q1 + abs(q3) * .05) * (6 + 2 * j + R.random()) for j in range(len(w))]; own = own.assign(**{IND: f.round().astype(\"int64\") if IND == \"population\" else f})\n    D = pd.concat([own, oth]).sort_index().reset_index(drop=True); g = {k: v for k, v in globals().items() if k in (\"json\", \"math\", \"np\", \"pd\", \"matplotlib\", \"plt\", \"warnings\")}\n    g.update(__name__=\"__main__\", __builtins__=__builtins__, REG=reg, YEAR=YEAR, IND=IND, districts=D, regions=G, d=D[D.region_code == reg].reset_index(drop=True), r=G[G.year == YEAR].reset_index(drop=True), dkz=D.copy(), ANS=_Ans())\n    return g\n";

  let user = null, variant = null, data = null, py = null, regName = {};
  const msg = (t, bad) => { const m = $('#p-msg'); m.textContent = t; m.className = 'k ' + (bad ? 'msg-bad' : 'msg-ok'); };
  const post = async body => {
    if (window.STAT1_LOCAL) return window.STAT1_LOCAL(body);
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '')) throw new Error('Сервер заданий не подключён');
    const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    const t = await r.text(); try { return JSON.parse(t); } catch (e) { throw new Error('сервер вернул не ответ, а страницу Google (проверьте развёртывание Apps Script)'); }
  };
  async function loadData() {
    if (data) return data;
    const g = n => fetch('../../data/' + n).then(r => { if (!r.ok) throw new Error(n); return r.text(); });
    const [dist, reg] = await Promise.all([g('kz_district_year.json'), g('kz_region_year.json')]);
    data = { dist, reg, jd: JSON.parse(dist), jr: JSON.parse(reg) };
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
    $('#att').textContent = 'Осталось попыток: ' + j.attemptsLeft; $('#py-start').disabled = j.attemptsLeft <= 0;
    buildT1(); buildAnswers(); buildCells(); wireT6(); left = j.attemptsLeft; initGuard(); restore(); setOpen(false); $('#t6').dispatchEvent(new Event('input'));
  }

  /* ---------- Задание 1 и ответы ---------- */
  function buildT1() {
    const tb = $('#t1tab tbody'); if (tb.children.length) return;
    FIELDS.forEach(f => { const tr = document.createElement('tr'); tr.innerHTML = `<td>${f[0]}</td><td>${f[1]}</td><td><select data-f="${f[0]}" data-k="type"><option value="">— выберите —</option>${TYPES.map(t => `<option>${t}</option>`).join('')}</select></td><td><select data-f="${f[0]}" data-k="scale"><option value="">— выберите —</option>${SCALES.map(t => `<option>${t}</option>`).join('')}</select></td>`; tb.appendChild(tr); });
  }
  function buildAnswers() {
    const g = $('#agrid'); if (g.children.length) return;
    Object.keys(GROUPS).forEach(k => { const fs = document.createElement('fieldset'); fs.innerHTML = `<legend>${GROUPS[k][0]}</legend>` + GROUPS[k][1].map(a => `<label>${a[1]}<output data-g="${k}" data-a="${a[0]}"></output></label>`).join(''); g.appendChild(fs); });
    $('#send').onclick = () => submit(false);
  }
  /* ---------- Задание 6: текст только набирается вручную ---------- */
  const typing = { typed: 0, blocked: 0, code: 0 }; let clip = null;
  /* ---------- код набирается вручную: вставить можно только то, что скопировано в этих же окнах ---------- */
  const flat = s => String(s || '').replace(/\r\n?/g, '\n');
  function wireCode(ta, note) {
    const no = e => { e.preventDefault(); typing.code++; note.textContent = 'Вставка отключена: наберите код вручную. Копировать и вставлять можно только внутри окон Python.'; };
    ['copy', 'cut'].forEach(v => ta.addEventListener(v, () => { clip = flat(ta.value.slice(ta.selectionStart, ta.selectionEnd)); }));
    const mine = d => clip && flat(d && d.getData('text/plain')) === clip; let ok = false;
    ta.addEventListener('paste', e => { ok = mine(e.clipboardData); if (ok) note.textContent = ''; else no(e); });
    ['drop', 'dragover'].forEach(v => ta.addEventListener(v, e => { if (v === 'drop') no(e); else e.preventDefault(); }));
    ta.addEventListener('beforeinput', e => { if (/^insertFrom(Drop|Yank|PasteAsQuotation)$/.test(e.inputType) || e.inputType === 'insertFromPaste' && !ok || /^insert(Text|ReplacementText)$/.test(e.inputType) && (e.data || '').length > 30) no(e); if (e.inputType === 'insertFromPaste') ok = false; });
  }
  let t6wired = false;
  function wireT6() {
    if (t6wired) return; t6wired = true;
    const ta = $('#t6'), warn = $('#t6w'); let prev = ta.value.length;
    const block = e => { e.preventDefault(); typing.blocked++; warn.textContent = 'Вставка отключена: наберите текст вручную.'; };
    ['paste', 'drop', 'dragover'].forEach(ev => ta.addEventListener(ev, block));
    ta.addEventListener('beforeinput', e => { if (/^insertFrom(Paste|Drop|Yank|PasteAsQuotation)$/.test(e.inputType) || e.inputType === 'insertReplacementText' && e.dataTransfer && (e.dataTransfer.getData('text/plain') || '').length > 3) block(e); });
    ta.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' || e.shiftKey && e.key === 'Insert') block(e); });
    ta.addEventListener('input', e => {
      const len = ta.value.length; if (!/^delete/.test(e.inputType || '') && len > prev) typing.typed += len - prev; prev = len;
      $('#t6n').textContent = ta.value.split(/[.!?…]+(?:\s|$)/).filter(z => z.trim().split(/\s+/).length >= 3).length;
    });
  }
  const ranCode = {};
  const stripC = c => String(c || '').split('\n').map(l => l.replace(/#.*$/, '')).join('\n');
  /* ---------- числа попадают в ответы только из выполненного кода ---------- */
  const vals = {}, lit = []; let allCode = [], left = 0, guard = null, open = false, busy = false;
  const show = v => typeof v === 'number' ? String(+v.toFixed(4)).replace('.', ',') : v;
  const field = k => $('#agrid output[data-a="' + k + '"]');
  function take(res, out) {
    const bad = [];
    Object.keys(res.ok).forEach(k => { const e = field(k); if (!e) return; vals[k] = res.ok[k]; e.textContent = show(vals[k]); e.className = ''; });
    Object.keys(res.bad).forEach(k => { const e = field(k); if (!e) return; delete vals[k]; e.textContent = ''; e.className = 'lit'; bad.push(k); const t = k + ' = ' + show(res.bad[k]); if (lit.indexOf(t) < 0) lit.push(t); });
    if (bad.length) { const p = document.createElement('p'); p.className = 'warn'; p.style.margin = '8px 0 0'; p.textContent = 'Не засчитано: ' + bad.join(', ') + '. Значение не зависит от данных, то есть вписано, а не рассчитано. Это записано. Замените число выражением, например ANS[\'n\'] = len(x), и выполните ячейку снова.'; out.appendChild(p); }
    save_();
  }
  /* черновик хранится в этом браузере: после обновления страницы набранный код и текст не пропадают */
  const dkey = () => 'stat1w_m1_' + user.email + '_' + left;
  function save_() {
    if (!open) return; const t1 = $$('#t1tab select').map(x => x.value), cells = {}; $$('.cell').forEach(c => { cells[c.dataset.cell] = $('textarea', c).value; });
    try { localStorage.setItem(dkey(), JSON.stringify({ t1, cells, text: $('#t6').value, vals, lit, allCode, ranCode, typing })); } catch (e) { }
  }
  function restore() {
    let o = null; try { o = JSON.parse(localStorage.getItem(dkey()) || 'null'); } catch (e) { } if (!o) return;
    $$('#t1tab select').forEach((x, i) => { x.value = o.t1[i] || ''; }); $$('.cell').forEach(c => { if (o.cells[c.dataset.cell]) $('textarea', c).value = o.cells[c.dataset.cell]; });
    $('#t6').value = o.text || ''; Object.assign(vals, o.vals); lit.push(...o.lit); allCode = o.allCode; Object.assign(ranCode, o.ranCode); Object.assign(typing, o.typing);
    Object.keys(vals).forEach(k => { const e = field(k); if (e) e.textContent = show(vals[k]); });
  }
  function setOpen(on) {
    open = on; $('#work').classList.toggle('off', !on);
    $$('.cell textarea, .cell button, #t1tab select, #t6').forEach(e => { e.disabled = !on; }); $('#send').disabled = !on;
    $$('#dl-d,#dl-k,#dl-r').forEach(e => { e.disabled = on; });
  }
  function initGuard() {
    if (guard) return;
    guard = window.STAT1_GUARD.create({ module: 'm1', post, user: () => user, attempt: () => 4 - left, onClose: () => { setOpen(false); submit(true); }, onStale: () => { setOpen(false); STAT1_GUARD.dialog('Работа открыта в другом окне', '<p>Эта страница остановлена: работа продолжается там, где вы начали её позже.</p>', [['Понятно', 1]]); } });
    $('#work').addEventListener('input', save_); $('#work').addEventListener('change', save_);
    $('#begin').onclick = begin; $('#rules-ok').onchange = ready;
  }
  const ready = () => { $('#begin').disabled = !(py && $('#rules-ok').checked && !open && !busy && left > 0); };
  async function begin() {
    const m = $('#b-msg'); $('#begin').disabled = true; busy = true; m.className = 'k'; m.textContent = 'Открываем работу…';
    try { const st = await guard.begin(); $('#rules').hidden = true; $('#result').innerHTML = ''; $('#s-msg').textContent = ''; $$('#agrid output, #t1tab select').forEach(e => e.classList.remove('ok', 'bad')); m.textContent = ''; if (!st.closed) { setOpen(true); save_(); $('#task1').scrollIntoView({ behavior: 'smooth' }); } }
    catch (e) { m.textContent = 'Не удалось начать: ' + e.message; m.className = 'k msg-bad'; }
    busy = false; ready();
  }
  async function submit(closed) {
    const ans = { t1: {}, t2: {}, t3: {}, t4: {}, t5: {}, text: $('#t6').value.trim(), typing: { typed: typing.typed, pasteBlocked: typing.blocked, codeBlocked: typing.code }, code: {} };
    ['c2', 'c3', 'c5'].forEach(c => { ans.code[c] = stripC(ranCode[c]); });
    $$('#t1tab select').forEach(s => { (ans.t1[s.dataset.f] = ans.t1[s.dataset.f] || {})[s.dataset.k] = s.value; });
    const no = []; $$('#agrid output').forEach(i => { const v = vals[i.dataset.a]; ans[i.dataset.g][i.dataset.a] = v == null ? '' : String(v); if (v == null) no.push(i.dataset.a); });
    ans.guard = { sid: guard.st.sid, closed: !!closed, sec: guard.sec(), lit, code: allCode.join('\n\n').slice(-44000) };
    const sm = $('#s-msg');
    if (!closed) {
      if (Object.values(ans.t1).some(x => !x.type || !x.scale)) { sm.textContent = 'Заполните тип и шкалу для всех полей в задании 1.'; sm.className = 'k msg-bad'; return; }
      if (ans.text.length < 40) { sm.textContent = 'Напишите вывод (задание 6).'; sm.className = 'k msg-bad'; return; }
      if (!await guard.dialog('Отправить работу?', '<p>Это одна из ваших попыток.' + (no.length ? ' <b>Не рассчитано значений: ' + no.length + '</b> (' + no.join(', ') + '). За них баллов не будет.' : '') + '</p>', [['Отправить', true], ['Вернуться к работе', false]])) return;
      if (!guard.st.on) return;
    }
    const key = dkey(), again = () => { if (closed) { $('#send').textContent = 'Отправить ещё раз'; $('#send').disabled = false; $('#send').onclick = () => submit(true); } else $('#send').disabled = false; };
    $('#send').disabled = true; sm.textContent = (closed ? 'Третий выход: работа закрыта и отправляется в том виде, в каком есть. ' : '') + 'Проверяем расчёты и вывод. Это может занять до минуты, не закрывайте страницу.'; sm.className = 'k'; if (closed) $('#answers').scrollIntoView();
    try {
      await guard.flush(); const j = await post({ action: 'submit', email: user.email, code: user.code, answers: ans });
      if (!j.ok) { sm.textContent = j.msg || 'Не удалось отправить.'; sm.className = 'k msg-bad'; again(); return; }
      guard.stop(); $$('.gd-back').forEach(e => e.remove()); setOpen(false); try { localStorage.removeItem(key); } catch (e) { }
      sm.textContent = 'Принято. Попытка ' + j.attempt + '.' + (closed ? ' Работа закрыта на третьем выходе из окна.' : ''); sm.className = 'k msg-ok'; left = j.attemptsLeft; $('#send').textContent = 'Отправить на проверку'; $('#send').onclick = () => submit(false);
      showResult(j); $('#att').textContent = 'Осталось попыток: ' + left;
      allCode = []; lit.length = 0; typing.typed = $('#t6').value.length; typing.blocked = typing.code = 0; // следующая попытка: код и текст остаются на странице
      if (left > 0) { $('#rules').hidden = false; $('#rules-ok').checked = false; $('#begin').textContent = 'Начать попытку ' + (j.attempt + 1); ready(); }
    } catch (e) { sm.textContent = 'Ошибка отправки: ' + e.message + '. Проверьте интернет и отправьте ещё раз.'; sm.className = 'k msg-bad'; again(); }
  }
  function chartNote(j) {
    const it = j.items || {}, mk = (k, n) => it[k] === undefined ? '' : (it[k] > 0 ? '✓ ' : '✗ ') + n;
    const a = [mk('t2.bar', 'З2 столбики'), mk('t2.pie', 'З2 сектор'), mk('t3.hist', 'З3 гистограмма/столбики'), mk('t3.pie', 'З3 сектор'), mk('t3.box', 'З3 боксплот'), mk('t5.box', 'З5 боксплот')].filter(Boolean);
    return a.length ? '<br>Диаграммы в ячейках Python: ' + a.join(', ') + '. (Засчитываются диаграммы из успешно выполненных ячеек.)' : '';
  }
  function showResult(j) {
    const M = j.max, names = { t1: 'Задание 1', t2: 'Задание 2', t3: 'Задание 3', t4: 'Задание 4', t5: 'Задание 5', t6: 'Задание 6 (авто)' };
    $('#result').innerHTML = '<div class="res">' + Object.keys(names).map(k => `<div class="mt"><span>${names[k]}</span><b>${j.parts[k]} / ${M[k]}</b></div>`).join('') + `<div class="mt"><span>Итого за попытку</span><b>${j.total} / 100</b></div><div class="mt"><span>Лучший результат</span><b>${j.best} / 100</b></div></div><p class="k">Верные ответы подсвечены зелёным, неверные — розовым. Верные значения не показываются: исправьте и отправьте снова (если остались попытки). ${chartNote(j)}${j.t6note ? '<br><b>Вывод' + (j.t6text == null ? '' : ': ' + String(j.t6text).replace('.', ',') + ' из 20') + '.</b> ' + String(j.t6note).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) + '.' : ''}${j.flag === 'вставка' ? '<br><b class="msg-bad">Текст набран не вручную, автооценка вывода — 0. Наберите вывод самостоятельно.</b>' : ''}</p>`;
    $$('#agrid output').forEach(i => { const p = (j.items || {})[i.dataset.g + '.' + i.dataset.a]; i.classList.toggle('ok', p > 0); i.classList.toggle('bad', p === 0); });
    $$('#t1tab select').forEach(s => { const p = (j.items || {})['t1.' + s.dataset.f]; s.classList.toggle('ok', p === 2); s.classList.toggle('bad', p < 2); });
  }

  /* ---------- CSV для Excel ---------- */
  function csv(j, filter) { const rows = j.rows.filter(filter); const q = v => v == null ? '' : /[",\n;]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v; return '\ufeff' + [j.cols.join(',')].concat(rows.map(r => r.map(q).join(','))).join('\n'); }
  function save(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  function wireCsv() {
    const v = () => variant.variant, ix = (j, c) => j.cols.indexOf(c);
    $('#dl-d').onclick = () => save('variant' + v().no + '_districts.csv', csv(data.jd, r => r[ix(data.jd, 'region_code')] === v().regionCode && r[ix(data.jd, 'year')] === v().year));
    $('#dl-r').onclick = () => save('variant' + v().no + '_regions_' + v().year + '.csv', csv(data.jr, r => r[ix(data.jr, 'year')] === v().year));
    $('#dl-k').onclick = () => save('variant' + v().no + '_districts_kz_' + v().year + '.csv', csv(data.jd, r => r[ix(data.jd, 'year')] === v().year));
  }

  /* ---------- Python ---------- */
  function buildCells() {
    $$('.cell').forEach(c => {
      if (c.children.length) return;
      c.innerHTML = `<textarea class="code" spellcheck="false" aria-label="Код Python"></textarea><div class="bar"><button type="button" class="btn sm run" disabled>▶ Выполнить</button><span class="k">Shift+Enter — выполнить</span><span class="hbtns"></span></div><p class="k msg-bad pw" role="status"></p><pre class="hint" hidden></pre><div class="o"></div>`;
      const ta = $('textarea', c), run = $('.run', c); ta.value = CELLS[c.dataset.cell]; ta.rows = Math.max(12, ta.value.split('\n').length + 1);
      const H = HINTS[c.dataset.cell] || [], hp = $('.hint', c);
      H.forEach((t, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm ghost'; b.textContent = 'Подсказка ' + (k + 1); b.onclick = () => { if (!hp.hidden && hp.dataset.k == k) { hp.hidden = true; return; } hp.textContent = t; hp.dataset.k = k; hp.hidden = false; }; $('.hbtns', c).appendChild(b); });
      ta.addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); } if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); run.click(); } });
      wireCode(ta, $('.pw', c));
      run.onclick = () => runCell(ta.value, $('.o', c), run, c.dataset.cell);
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
      py.globals.set('_J_dist', data.dist); py.globals.set('_J_reg', data.reg);
      py.globals.set('REG', variant.variant.regionCode); py.globals.set('YEAR', variant.variant.year); py.globals.set('IND', variant.variant.indicator);
      await py.runPythonAsync(SETUP + '\n' + AUDIT);
      ready(); setStatus('Python готов. Прочитайте правила и нажмите «Начать работу». Доступны: d, dkz, r, REG, YEAR, IND, словарь ANS, pandas как pd, numpy как np, matplotlib как plt.');
    } catch (e) { setStatus('Не удалось запустить Python: ' + e.message + '. Подключитесь к другой сети, например к мобильному интернету, и повторите.'); b.disabled = false; }
  }
  async function runCell(code, out, btn, cid) {
    if (!py || !open) return; btn.disabled = true; out.innerHTML = '';
    const buf = []; py.setStdout({ batched: s => buf.push(s) }); py.setStderr({ batched: s => buf.push(s) });
    let err = null;
    try { py.runPython('_before()'); py.globals.set('_code', code); await py.runPythonAsync('_run(_code)'); } catch (e) { err = String(e.message || e).split('\n').slice(-6).join('\n'); if (/ellipsis|Ellipsis/.test(err)) err = 'Подсказка: в ячейке остались многоточия ... — замените каждое своим кодом или значением (шаблон нужно заполнить).\n\n' + err; }
    const pre = document.createElement('pre'); pre.className = 'out' + (err ? ' err' : ''); pre.textContent = (buf.join('\n') + (err ? '\n' + err : '')).trim() || (err ? '' : '(готово)'); out.appendChild(pre);
    try { JSON.parse(py.runPython('_figs()')).forEach(b64 => { const im = document.createElement('img'); im.alt = 'График'; im.src = 'data:image/png;base64,' + b64; out.appendChild(im); }); } catch (e) { }
    if (!err && cid) { ranCode[cid] = (ranCode[cid] || '') + '\n' + code; const t = '# [' + cid + ']\n' + stripC(code).split('\n').filter(l => l.trim()).join('\n'); if (allCode[allCode.length - 1] !== t) allCode.push(t); }
    try { take(JSON.parse(py.runPython('_audit(_code, ' + (err ? 'False' : 'True') + ')')), out); } catch (e) { }
    btn.disabled = !open;
  }

  document.addEventListener('DOMContentLoaded', () => {
    $('#py-start').onclick = startPy;
    $('#p-go').onclick = () => { const e = $('#p-email').value.trim().toLowerCase(), c = $('#p-code').value.trim().toUpperCase(); if (!/^[^\s@]+@almau\.edu\.kz$/.test(e) || c.length < 4) return msg('Введите e-mail @almau.edu.kz и код доступа.', true); start(e, c); };
    $('#p-code').addEventListener('keydown', e => { if (e.key === 'Enter') $('#p-go').click(); });
    try { const u = JSON.parse(sessionStorage.getItem('stat1u') || 'null'); if (u) { $('#p-email').value = u.email; $('#p-code').value = u.code; start(u.email, u.code); } } catch (e) { }
  });
})();
