/* Практическое задание M5: вход по коду, данные варианта с сервера, Python (Pyodide), отправка на проверку.
   Здесь нет ответов, ключей и способа построения вариантов: всё это на сервере (Google Apps Script). */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const cfg = window.STAT1 || {}, PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), ru = v => String(v).replace('.', ',');
  const DEC = ['отклоняется', 'не отклоняется'], N3 = ['наивный сезонный', 'наивный сезонный с ростом', 'тренд и сезонность'];
  const F = {
    t2: [['Годовые объёмы', [['yf', 'Объём за первый год, млрд тенге'], ['yl', 'Объём за последний год, млрд тенге'], ['dy', 'Средний абсолютный прирост за год, млрд тенге'], ['tb', 'Темп роста: последний год к первому, %'], ['tr', 'Средний темп прироста за год, %']]], ['Указанный квартал', [['qoq', 'Темп прироста к предыдущему кварталу, %'], ['yoy', 'Темп прироста к тому же кварталу прошлого года, %'], ['sel', 'Какой из двух темпов не искажён сезонностью', ['к предыдущему кварталу', 'к тому же кварталу прошлого года']]]]],
    t3: [['Сезонность', [['ma', 'Скользящая средняя для указанного квартала'], ['s1', 'Индекс сезонности, I квартал'], ['s2', 'II квартал'], ['s3', 'III квартал'], ['s4', 'IV квартал']]], ['Тренд и автокорреляция', [['g', 'Рост тренда за квартал, %'], ['des', 'Уровень последнего квартала без сезонности, y / S'], ['r4', 'Автокорреляция приростов на лаге 4, r₄']]]],
    t4: [['Прогнозы и MAPE', [['k', 'Коэффициент роста K'], ['f8', 'Прогноз с ростом на последний квартал теста'], ['msn', 'MAPE, наивный сезонный, %'], ['msg', 'MAPE, наивный сезонный с ростом, %'], ['mts', 'MAPE, тренд и сезонность, %']]], ['Сравнение', [['rmse', 'RMSE, метод с ростом'], ['mase', 'MASE, метод с ростом'], ['best', 'Самый точный на тесте', N3]]]],
    t5: [['Критерии', [['adf', 'ADF для ln y: H₀', DEC], ['adf2', 'ADF после двух разностей: H₀', DEC], ['pma', 'p-значение коэффициента MA(1)'], ['lb', 'Льюнг – Бокс для остатков: H₀', DEC]]], ['Прогноз для указанного квартала', [['f', 'Прогноз, млрд тенге'], ['lo', '95% интервал: нижняя граница'], ['hi', '95% интервал: верхняя граница'], ['inn', 'Сколько из 8 фактов теста внутри интервалов']]]],
    t6: [['Рост без роста цен', [['gr', 'Средний темп прироста в ценах 2010 года, %'], ['pr', 'Средний рост цен за год, %']]], ['Следующий год', [['fy', 'Прогноз объёма за год, млрд тенге'], ['gy', 'Прирост к последнему году ряда, %'], ['cvb', 'Точнее всех в кросс-валидации на 4-й квартал вперёд', [N3[0], N3[1], 'SARIMA']]]]]
  };
  const CELL = {
    "c2": [
        "# df — 48 кварталов: t, year, q, part, y (текущие цены), real (цены 2010 года).\n# Запишите в ANS: t2_yf, t2_yl, t2_dy, t2_tb, t2_tr, t2_qoq, t2_yoy\n\n",
        "Подсказка.\nГоды: Y = df.groupby(\"year\")[\"y\"].sum(); первый и последний — Y.iloc[0], Y.iloc[-1].\nСредний темп: (Y.iloc[-1] / Y.iloc[0]) ** (1 / 11).\nКвартал с t = 45 — это df[\"y\"].iloc[44]; предыдущий — iloc[43], год назад — iloc[40]."
    ],
    "c3": [
        "# tr — обучающая часть: первые 40 строк df. qd — номер квартала для скользящей средней.\n# Запишите в ANS: t3_ma, t3_s1, t3_s2, t3_s3, t3_s4, t3_g, t3_des, t3_r4\n\n",
        "Подсказка.\nmod = seasonal_decompose(tr[\"y\"], model=\"multiplicative\", period=4). mod.trend — скользящая средняя, mod.seasonal — индексы. В Python счёт с нуля: квартал qd стоит на месте qd - 1.\nТренд: b, a = np.polyfit(tr[\"t\"], np.log(tr[\"y\"] / mod.seasonal), 1).\nr₄: d = np.log(tr[\"y\"]).diff().dropna(); acf(d, nlags=4)[4]."
    ],
    "c4": [
        "# te — тестовая часть: последние 8 строк df. Индексы, a и b — из задания 3.\n# Запишите в ANS: t4_k, t4_f8, t4_msn, t4_msg, t4_mts, t4_rmse, t4_mase\n\n",
        "Подсказка.\nlast = tr[\"y\"].values[-4:]; K = last.sum() / tr[\"y\"].values[-8:-4].sum().\nНаивный: np.tile(last, 2). С ростом: np.r_[last * K, last * K**2].\nMAPE: np.mean(np.abs(te[\"y\"].values - p) / te[\"y\"].values) * 100.\nЗнаменатель MASE: tr[\"y\"].diff(4).abs().mean()."
    ],
    "c5": [
        "# sar — коэффициенты: sar.b, sar.se. p_adf, p_adf2, p_lb — p-значения критериев.\n# fc — прогноз для теста: t, m, se. h — номер квартала теста (от 1 до 8), te — факт.\n# Запишите в ANS: t5_pma, t5_f, t5_lo, t5_hi, t5_inn\n\n",
        "Подсказка.\np-значение: 2 * stats.norm.sf(abs(b / se)).\nГраницы: np.exp(fc[\"m\"] - 1.96 * fc[\"se\"]) и так же с плюсом.\nСколько внутри: ((te[\"y\"].values >= lo) & (te[\"y\"].values <= hi)).sum()."
    ],
    "c6": [
        "# df[\"real\"] — объём в ценах 2010 года. fut — прогноз ln y на следующий год, четыре квартала.\n# Запишите в ANS: t6_gr, t6_pr, t6_fy, t6_gy\n\n",
        "Подсказка.\nСредний темп в ценах 2010 года считается так же, как в задании 2, только по столбцу real.\nГодовой прогноз: np.exp(fut).sum()."
    ]
};
  const SETUP = 'import json, math, ast, io, base64\nimport numpy as np, pandas as pd\nimport matplotlib\nmatplotlib.use("agg")\nimport matplotlib.pyplot as plt\nimport warnings\nwarnings.filterwarnings("ignore")\nfrom scipy import stats\nfrom statsmodels.tsa.seasonal import seasonal_decompose\nfrom statsmodels.tsa.stattools import acf\n_v = json.loads(_J)\ndf = pd.DataFrame({"t": range(1, 49), "year": [_v["y0"] + i // 4 for i in range(48)], "q": [i % 4 + 1 for i in range(48)], "part": ["обучение"] * 40 + ["тест"] * 8, "y": _v["y"], "real": _v["x"]})\ntr, te = df.iloc[:40], df.iloc[40:]\nsar = pd.DataFrame({"b": _v["sar"]["b"], "se": _v["sar"]["se"]}, index=["MA(1)", "SMA(1)"])\np_adf, p_adf2, p_lb = _v["sar"]["adf"][0], _v["sar"]["adf"][1], _v["sar"]["lb"]\nfc = pd.DataFrame({"t": range(41, 49), "m": _v["sar"]["mu"], "se": _v["sar"]["s"]})\nfut = np.array(_v["fut"]); qd, h = _v["qd"], _v["h"]\nANS = {}\ndef _run(code):\n    tree = ast.parse(code); last = None\n    if tree.body and isinstance(tree.body[-1], ast.Expr): last = ast.Expression(tree.body.pop().value)\n    exec(compile(tree, "<cell>", "exec"), globals())\n    if last is not None:\n        v = eval(compile(last, "<cell>", "eval"), globals())\n        if v is not None: print(v.to_string() if hasattr(v, "to_string") else v)\ndef _figs():\n    out = []\n    for n in plt.get_fignums():\n        b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=110, bbox_inches="tight"); out.append(base64.b64encode(b.getvalue()).decode())\n    plt.close("all"); return json.dumps(out)\ndef _export():\n    o = {}\n    for k, v in ANS.items():\n        try:\n            f = float(v)\n            if f == f: o[k] = f\n        except Exception: pass\n    return json.dumps(o)\n';

  /* проверка, что число получено расчётом: код повторяется на таблицах с другими числами */
  const AUDIT = "import contextlib as _ctx, random as _rnd\nclass _Ans(dict):\n    def __init__(s, *a, **k):\n        dict.__init__(s); s.touched = set(); s.update(*a, **k)\n    def __setitem__(s, k, v):\n        s.touched.add(k); dict.__setitem__(s, k, v)\n    def update(s, *a, **k):\n        for q, v in dict(*a, **k).items(): s[q] = v\n    def setdefault(s, k, v=None):\n        if k not in s: s[k] = v\n        return s[k]\n    def __ior__(s, o):\n        s.update(o); return s\ndef _ans(g):\n    a = g.get(\"ANS\")\n    if not isinstance(a, _Ans): a = _Ans(a if isinstance(a, dict) else {}); g[\"ANS\"] = a\n    return a\ndef _val(v):\n    if v is None or v is Ellipsis: return None\n    if isinstance(v, str): return v.strip() or None\n    try:\n        f = float(v); return f if f == f and abs(f) != float(\"inf\") else None\n    except Exception: return None\ndef _same(a, b):\n    if isinstance(a, str) or isinstance(b, str): return a == b\n    return abs(a - b) <= 1e-9 * max(abs(a), abs(b))\ndef _literal(code, key):\n    hit = False\n    try: tree = ast.parse(code)\n    except Exception: return False\n    for n in ast.walk(tree):\n        if isinstance(n, ast.Assign):\n            for t in n.targets:\n                if isinstance(t, ast.Subscript) and isinstance(t.slice, ast.Constant) and t.slice.value == key:\n                    hit = not any(isinstance(x, ast.Name) and x.id not in (\"float\", \"int\", \"round\", \"str\") for x in ast.walk(n.value))\n    return hit\n_SH = None\n_SOFT = set()\ndef _before():\n    _ans(globals()).touched.clear()\ndef _audit(code, ok=True):\n    global _SH\n    if _SH is None: _SH = [_make_shadow(i) for i in range(3)]\n    main = _ans(globals()); keys = set(main.touched) if ok else set(); got = {k: [] for k in keys}\n    for g in _SH:\n        a = _ans(g); a.touched.clear()\n        try:\n            with _ctx.redirect_stdout(io.StringIO()), _ctx.redirect_stderr(io.StringIO()): exec(compile(ast.parse(code), \"<cell>\", \"exec\"), g)\n        except BaseException: pass\n        plt.close(\"all\"); a = _ans(g)\n        for k in keys:\n            if k in a.touched and _val(a[k]) is not None: got[k].append(_val(a[k]))\n    res = {\"ok\": {}, \"bad\": {}}\n    for k in keys:\n        v = _val(main[k])\n        if v is None: continue\n        s = got[k]\n        res[\"ok\" if (any(not _same(v, x) for x in s) or (not s or k in _SOFT) and not _literal(code, k)) else \"bad\"][str(k)] = v\n    return json.dumps(res)\ndef _nz(R, a, s=.1): return [round(float(v) * float(np.exp(R.normal(0, s))) + float(R.normal(0, s * .1)), 3) for v in a]\ndef _make_shadow(i):\n    # те же переменные, но с другими числами: настоящий расчёт даст другой ответ, вписанное число не изменится\n    g = {\"__name__\": \"__main__\", \"_J\": json.dumps(_mut(json.loads(_J), i, np.random.default_rng(100 + i)))}\n    exec(_SRC, g); g[\"ANS\"] = _Ans(); return g\ndef _mut(v, i, R):\n    s = np.exp(R.normal(0, .25, 4)); g = np.exp(np.arange(48) * R.normal(0, .01)); v[\"y\"] = [round(float(y * s[k % 4] * g[k] * np.exp(R.normal(0, .06))), 2) for k, y in enumerate(v[\"y\"])]; v[\"x\"] = [round(float(y * s[k % 4] * g[k] ** .5 * np.exp(R.normal(0, .06))), 2) for k, y in enumerate(v[\"x\"])]\n    a = v[\"sar\"]; a[\"b\"] = [round(b * [.7, .45, .9][i], 4) for b in a[\"b\"]]; a[\"se\"] = [round(b * 1.2, 4) for b in a[\"se\"]]; a[\"adf\"] = [round(R.random(), 3) for _ in a[\"adf\"]]; a[\"lb\"] = round(R.random(), 3)\n    te = np.log(v[\"y\"][40:]); a[\"s\"] = [round(z * (1 + .1 * i), 4) for z in a[\"s\"]]; a[\"mu\"] = [round(float(t + (.3 if k < [0, 3, 6][i] else 0) * 4 + R.normal(0, .02)), 4) for k, t in enumerate(te)]\n    v[\"fut\"] = [round(z + float(R.normal(0, .1)), 4) for z in v[\"fut\"]]; v[\"qd\"] = v[\"qd\"] % 30 + 4 + i; v[\"h\"] = v[\"h\"] % 8 + 1; v[\"y0\"] += 0\n    return v\n";

  let user = null, V = null, py = null, sent = false; const typing = { typed: 0, blocked: 0, code: 0 }; let clip = null;
  const msg = (t, bad) => { const m = $('#p-msg'); m.textContent = t; m.className = 'k ' + (bad ? 'msg-bad' : 'msg-ok'); };
  const post = async body => {
    if (window.STAT1_LOCAL) return window.STAT1_LOCAL(body);
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '')) throw new Error('Сервер заданий не подключён');
    const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }), t = await r.text();
    let j; try { j = JSON.parse(t); } catch (e) { throw new Error('сервер вернул не ответ, а страницу Google'); }
    if (j && j.msg === 'Неизвестное действие.' && body.action !== 'ctl') return { ok: false, msg: 'Приём заданий M5 ещё не открыт. Попробуйте позже.' };
    return j;
  };

  /* ---------- вход ---------- */
  async function start(email, code) {
    $('#p-go').disabled = true; msg('Проверяем…');
    try { const j = await post({ action: 'm5start', email, code }); if (!j.ok) msg(j.msg || 'Не удалось войти.', true); else { user = { email, code }; try { sessionStorage.setItem('stat1u', JSON.stringify(user)); } catch (e) { } show(j); } }
    catch (e) { msg('Ошибка: ' + e.message, true); }
    $('#p-go').disabled = false;
  }
  function show(j) {
    V = j.variant; msg('Здравствуйте, ' + (j.name || '') + '! Вариант назначен.'); $('#variant').hidden = false;
    $('#variant').innerHTML = [['Вариант', '№ ' + V.no], ['Попыток', j.attempts + ' из ' + (j.attempts + j.attemptsLeft)], ['Лучший результат', j.best == null ? '—' : ru(j.best) + ' / 100']].map(t => `<div class="mt"><span>${t[0]}</span><b style="font-size:16px">${t[1]}</b></div>`).join('');
    $$('[data-v]').forEach(e => { e.textContent = { name: V.name, per: V.y0 + '–' + (V.y0 + 11) + ' годы', q45: qn(45), q40: qn(40), q48: qn(48), qd: qn(V.qd), qh: qn(40 + V.h), ny: V.y0 + 12 + '-й' }[e.dataset.v]; });
    $('#work').hidden = false; $('#login-form').style.display = 'none'; left(j.attemptsLeft); build(); initGuard(); restore(); setOpen(false); count();
  }
  let rest = 0; const left = n => { rest = n; $('#att').textContent = 'Осталось попыток: ' + n; $('#py-start').disabled = !!py || n <= 0; };

  /* ---------- данные и поля ---------- */
  const qn = t => ['I', 'II', 'III', 'IV'][(t - 1) % 4] + ' кв. ' + (V.y0 + Math.floor((t - 1) / 4));
  function tables() { // лист Excel: [имя, строки, подпись на странице, задание, открыт]
    const s = V.sar, H = ['t', 'Год', 'Квартал', 'Часть ряда', 'Объём в текущих ценах, млрд тенге', 'Объём в ценах 2010 года, млрд тенге'], P = v => v < .001 ? '< 0,001' : v;
    return [
      ['Ряд', [H].concat(V.y.map((v, i) => [i + 1, V.y0 + Math.floor(i / 4), i % 4 + 1, i < 40 ? 'обучение' : 'тест', v, V.x[i]])), 'Ряд: 48 кварталов, 40 для обучения и 8 для теста', '2'],
      ['SARIMA', [['Показатель', 'Значение', 'SE'], ['Коэффициент MA(1)', s.b[0], s.se[0]], ['Коэффициент сезонного MA(1)', s.b[1], s.se[1]], ['ADF для ln y, p-значение', P(s.adf[0]), ''], ['ADF после двух разностей (обычной и сезонной), p-значение', P(s.adf[1]), ''], ['Льюнг – Бокс для остатков, 8 лагов, p-значение', P(s.lb), '']], 'Готовые результаты SARIMA по обучающей части', '5', 1],
      ['Прогноз на тест', [['t', 'Квартал', 'm: прогноз ln y', 'SE', 'Факт, млрд тенге']].concat(s.mu.map((m, i) => [41 + i, qn(41 + i), m, s.s[i], V.y[40 + i]])), 'Прогноз SARIMA для тестовой части', '5', 1],
      ['Следующий год', [['t', 'Квартал', 'm: прогноз ln y']].concat(V.fut.map((m, i) => [49 + i, qn(49 + i), m])), 'Прогноз SARIMA на следующий год', '6', 1],
      ['Кросс-валидация', [['Метод', 'MAPE на 1-й квартал вперёд, %', 'на 2-й', 'на 3-й', 'на 4-й']].concat([['Наивный сезонный', 'sn'], ['Наивный сезонный с ростом', 'sg'], ['SARIMA', 'ar']].map(q => [q[0]].concat(V.cv[q[1]]))), 'Кросс-валидация: ошибки методов', '6', 1]
    ];
  }
  function build() {
    const T = tables(), tb = $('#t1tab tbody'); $('#t1tab').classList.add('m2');
    const opt = a => '<option value="">— выберите —</option>' + a.map(x => `<option>${esc(x)}</option>`).join('');
    tb.innerHTML = V.situations.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s)}</td><td><select data-g="t1" data-a="s${i}.test" aria-label="Метод или показатель, ситуация ${i + 1}">${opt(V.tests)}</select></td><td><select data-g="t1" data-a="s${i}.h0" aria-label="Что показывает, ситуация ${i + 1}">${opt(V.h0)}</select></td></tr>`).join('');
    const tab = q => `<details${q[4] ? ' open' : ''}><summary>${q[2]}</summary><div class="tw"><table class="tb"><thead><tr>${q[1][0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${q[1].slice(1).map(r => `<tr>${r.map(c => `<td>${typeof c === 'number' ? ru(c) : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
    $$('.data').forEach(d => { d.innerHTML = T.filter(q => q[3] === d.dataset.d).map(tab).join(''); });
    $$('.agrid').forEach(h => { const g = h.dataset.g; h.innerHTML = F[g].map(f => `<fieldset><legend>${f[0]}</legend>${f[1].map(a => `<label>${a[1]}${a[2] ? `<select data-g="${g}" data-a="${a[0]}">${opt(a[2])}</select>` : `<output data-g="${g}" data-a="${a[0]}"></output>`}</label>`).join('')}</fieldset>`).join(''); });
    $$('.cell').forEach(c => {
      const q = CELL[c.dataset.cell]; c.innerHTML = `<textarea class="code" spellcheck="false" aria-label="Код Python"></textarea><div class="bar"><button type="button" class="btn sm run" disabled>▶ Выполнить</button><span class="k">Shift+Enter — выполнить</span><span class="hbtns"></span></div><p class="k msg-bad pw" role="status"></p><pre class="hint" hidden></pre><div class="o"></div>`;
      const ta = $('textarea', c), run = $('.run', c), hp = $('.hint', c); ta.value = q[0]; ta.rows = 9;
      q.slice(1).forEach((t, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm ghost'; b.textContent = 'Подсказка'; b.setAttribute('aria-expanded', 'false'); b.onclick = () => { const close = !hp.hidden && hp.dataset.k == k; hp.hidden = close; hp.textContent = t; hp.dataset.k = k; $$('.hbtns button', c).forEach((x, m) => x.setAttribute('aria-expanded', String(!close && m === k))); }; $('.hbtns', c).appendChild(b); });
      ta.addEventListener('keydown', e => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); } if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); run.click(); } });
      wireCode(ta, $('.pw', c)); ta.addEventListener('input', save);
      run.onclick = () => runCell(ta.value, $('.o', c), run, c.dataset.cell);
    });
    $('#work').addEventListener('input', save); $('#work').addEventListener('change', save);
  }
  const fields = () => $$('#work [data-g][data-a]');

  /* ---------- черновик в этом браузере ---------- */
  const dk = () => 'stat1_m5_' + user.email + '_' + V.no;
  function save() { if (!open) return; try { const o = {}; fields().forEach(f => { o[f.dataset.g + '|' + f.dataset.a] = f.value; }); localStorage.setItem(dk(), JSON.stringify({ o, text: $('#t6').value, typed: typing.typed, blocked: typing.blocked, cb: typing.code, lit, allCode, code: $$('.cell .code').map(x => x.value) })); } catch (e) { } }
  function restore() { try { const d = JSON.parse(localStorage.getItem(dk()) || 'null'); if (!d) return; fields().forEach(f => { const v = d.o[f.dataset.g + '|' + f.dataset.a]; if (v) f.value = v; }); $('#t6').value = d.text || ''; typing.typed = d.typed || 0; typing.blocked = d.blocked || 0; typing.code = d.cb || 0; if (d.allCode) { lit.push(...d.lit); allCode = d.allCode; } else fields().forEach(f => { if (f.tagName === 'OUTPUT') f.value = ''; }); $$('.cell .code').forEach((x, i) => { if (d.code && d.code[i]) x.value = d.code[i]; }); } catch (e) { } }

  /* ---------- код набирается вручную: вставить можно только то, что скопировано в этих же окнах ---------- */
  const flat = s => String(s || '').replace(/\r\n?/g, '\n');
  function wireCode(ta, note) {
    const no = e => { e.preventDefault(); typing.code++; note.textContent = 'Вставка отключена: наберите код вручную. Копировать и вставлять можно только внутри окон Python.'; save(); };
    ['copy', 'cut'].forEach(v => ta.addEventListener(v, () => { clip = flat(ta.value.slice(ta.selectionStart, ta.selectionEnd)); }));
    const mine = d => clip && flat(d && d.getData('text/plain')) === clip; let ok = false;
    ta.addEventListener('paste', e => { ok = mine(e.clipboardData); if (ok) note.textContent = ''; else no(e); });
    ['drop', 'dragover'].forEach(v => ta.addEventListener(v, e => { if (v === 'drop') no(e); else e.preventDefault(); }));
    ta.addEventListener('beforeinput', e => { if (/^insertFrom(Drop|Yank|PasteAsQuotation)$/.test(e.inputType) || e.inputType === 'insertFromPaste' && !ok || /^insert(Text|ReplacementText)$/.test(e.inputType) && (e.data || '').length > 30) no(e); if (e.inputType === 'insertFromPaste') ok = false; });
  }

  /* ---------- вывод набирается вручную ---------- */
  const count = () => { $('#t6n').textContent = $('#t6').value.split(/[.!?…]+(?:\s|$)/).filter(z => z.trim().split(/\s+/).length >= 3).length; };
  function wireText() {
    const ta = $('#t6'), block = e => { e.preventDefault(); typing.blocked++; $('#t6w').textContent = 'Вставка отключена: наберите текст вручную.'; }; let prev = 0;
    ['paste', 'drop', 'dragover'].forEach(v => ta.addEventListener(v, block));
    ta.addEventListener('beforeinput', e => { prev = ta.value.length; if (/^insertFrom(Paste|Drop|Yank|PasteAsQuotation)$/.test(e.inputType)) block(e); });
    ta.addEventListener('input', e => { const n = ta.value.length; if (!/^delete/.test(e.inputType || '') && n > prev) typing.typed += n - prev; prev = n; count(); });
  }

  /* ---------- отправка ---------- */
  function collect() { const a = { t1: {}, t2: {}, t3: {}, t4: {}, t5: {}, t6: {}, text: $('#t6').value.trim(), typing: { typed: typing.typed, pasteBlocked: typing.blocked, codeBlocked: typing.code }, code: $$('.cell .code').map((x, i) => x.value === CELL[x.closest('.cell').dataset.cell][0] ? '' : x.value.slice(0, 4000)) }; fields().forEach(f => { const g = f.dataset.g, k = f.dataset.a; if (g === 't1') { const q = k.split('.'); (a.t1[q[0]] = a.t1[q[0]] || {})[q[1]] = f.value; } else a[g][k] = f.value.trim(); }); return a; }
  /* ---------- числа попадают в ответы только из выполненного кода, выход из окна считается ---------- */
  const lit = []; let allCode = [], guard = null, open = false, busy = false;
  const num = v => ru(+(+v).toFixed(4)), field = k => fields().find(f => f.tagName === 'OUTPUT' && f.dataset.g + '_' + f.dataset.a === k);
  function take(res, out) {
    const bad = [];
    Object.keys(res.ok).forEach(k => { const e = field(k); if (!e || typeof res.ok[k] !== 'number') return; e.value = num(res.ok[k]); e.className = ''; });
    Object.keys(res.bad).forEach(k => { const e = field(k); if (!e) return; e.value = ''; e.className = 'lit'; bad.push(k); const t = k + ' = ' + (typeof res.bad[k] === 'number' ? num(res.bad[k]) : res.bad[k]); if (lit.indexOf(t) < 0) lit.push(t); });
    if (bad.length) { const p = document.createElement('p'); p.className = 'warn'; p.style.margin = '8px 0 0'; p.textContent = 'Не засчитано: ' + bad.join(', ') + '. Значение не зависит от данных, то есть вписано, а не рассчитано. Это записано. Возьмите данные из переменных, которые названы в ячейке, а не числа из условия, и выполните ячейку снова.'; out.appendChild(p); }
    save();
  }
  function setOpen(on) {
    open = on; $('#work').classList.toggle('off', !on);
    $$('.cell textarea, .cell button, #work select, #t6').forEach(e => { e.disabled = !on; }); $('#send').disabled = !on; $('#dl-x').disabled = on;
  }
  const ready = () => { $('#begin').disabled = !(py && $('#rules-ok').checked && !open && !busy && rest > 0); };
  function initGuard() {
    if (guard) return; const G = window.STAT1_GUARD;
    guard = G.create({ module: 'm5', post, user: () => user, attempt: () => 4 - rest, onClose: () => { setOpen(false); submit(true); }, onStale: () => { setOpen(false); G.dialog('Работа открыта в другом окне', '<p>Эта страница остановлена: работа продолжается там, где вы начали её позже.</p>', [['Понятно', 1]]); } });
    $('#begin').onclick = begin; $('#rules-ok').onchange = ready;
  }
  async function begin() {
    const m = $('#b-msg'); $('#begin').disabled = true; busy = true; m.className = 'k'; m.textContent = 'Открываем работу…';
    try { const s = await guard.begin(); $('#rules').hidden = true; $('#result').innerHTML = ''; $('#s-msg').textContent = ''; fields().forEach(e => e.classList.remove('ok', 'bad')); m.textContent = ''; if (!s.closed) { setOpen(true); save(); $('#task1').scrollIntoView({ behavior: 'smooth' }); } }
    catch (e) { m.textContent = 'Не удалось начать: ' + e.message; m.className = 'k msg-bad'; }
    busy = false; ready();
  }
  async function submit(closed) {
    const sm = $('#s-msg'), say = (t, c) => { sm.textContent = t; sm.className = 'k ' + (c || ''); }, a = collect();
    a.guard = { sid: guard.st.sid, closed: !!closed, sec: guard.sec(), lit, code: allCode.join('\n\n').slice(-44000) };
    if (!closed) {
      const sel = fields().filter(f => f.tagName === 'SELECT' && !f.value), no = fields().filter(f => f.tagName === 'OUTPUT' && !f.value).length;
      if (sel.length) { say('Не выбран ответ из списка: ' + sel.length + '. Первый из них в задании ' + sel[0].closest('.task').id.slice(4) + '.', 'msg-bad'); sel[0].focus(); return; }
      if (a.text.length < 40) { say('Напишите вывод для руководителя в задании 6.', 'msg-bad'); $('#t6').focus(); return; }
      if (!await guard.dialog('Отправить работу?', '<p>Это одна из ваших попыток.' + (no ? ' <b>Не рассчитано значений: ' + no + '.</b> За них баллов не будет.' : '') + '</p>', [['Отправить', true], ['Вернуться к работе', false]])) return;
      if (!guard.st.on) return;
    }
    const key = dk(), again = () => { $('#send').disabled = false; if (closed) { $('#send').textContent = 'Отправить ещё раз'; $('#send').onclick = () => submit(true); } };
    $('#send').disabled = true; say((closed ? 'Третий выход: работа закрыта и отправляется в том виде, в каком есть. ' : '') + 'Проверяем расчёты и вывод. Это может занять до минуты, не закрывайте страницу.'); if (closed) $('#answers').scrollIntoView();
    try {
      await guard.flush(); const j = await post({ action: 'm5submit', email: user.email, code: user.code, answers: a }); if (!j.ok) { say(j.msg || 'Не удалось отправить.', 'msg-bad'); again(); return; }
      guard.stop(); $$('.gd-back').forEach(e => e.remove()); allCode = []; lit.length = 0; typing.typed = $('#t6').value.length; typing.blocked = typing.code = 0; save(); setOpen(false);
      say('Принято. Попытка ' + j.attempt + '.' + (closed ? ' Работа закрыта на третьем выходе из окна.' : ''), 'msg-ok'); $('#send').textContent = 'Отправить на проверку'; $('#send').onclick = () => submit(false); result(j); left(j.attemptsLeft);
      if (rest > 0) { $('#rules').hidden = false; $('#rules-ok').checked = false; $('#begin').textContent = 'Начать попытку ' + (j.attempt + 1); ready(); }
    } catch (e) { say('Ошибка отправки: ' + e.message + '. Проверьте интернет и отправьте ещё раз.', 'msg-bad'); again(); }
  }
  function result(j) {
    const N = ['Задание 1', 'Задание 2', 'Задание 3', 'Задание 4', 'Задание 5', 'Задание 6'];
    $('#result').innerHTML = '<div class="res">' + N.map((n, i) => `<div class="mt"><span>${n}</span><b>${ru(Math.round(j.parts['t' + (i + 1)] * 10) / 10)} / ${j.max['t' + (i + 1)]}</b></div>`).join('') + `<div class="mt"><span>Итого за попытку</span><b>${ru(j.total)} / 100</b></div><div class="mt"><span>Лучший результат</span><b>${ru(j.best)} / 100</b></div></div><p class="k">Верные ответы подсвечены бирюзовым, неверные — розовым. Правильные значения не показываются: исправьте и отправьте снова, если остались попытки.</p><div class="key"><p><b>Вывод: ${ru(j.t6text)} из 12.</b> ${esc(j.t6note || '')}.</p></div>`;
    fields().forEach(f => { const p = j.items[f.dataset.g + '.' + f.dataset.a]; f.classList.toggle('ok', p > 0); f.classList.toggle('bad', p === 0); });
  }

  /* ---------- Excel: файл .xlsx без внешних библиотек ---------- */
  function xlsx(sheets) {
    const enc = new TextEncoder(), crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }), crc = b => { let c = -1; for (let i = 0; i < b.length; i++) c = crcT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
    const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', col = i => String.fromCharCode(65 + i);
    const ws = rows => X + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>' + [0, 1, 2, 3, 4, 5].map(i => `<col min="${i + 1}" max="${i + 1}" width="26" customWidth="1"/>`).join('') + '</cols><sheetData>' + rows.map((r, y) => `<row r="${y + 1}">` + r.map((c, x) => c === '' || c == null ? '' : typeof c === 'number' ? `<c r="${col(x)}${y + 1}"><v>${c}</v></c>` : `<c r="${col(x)}${y + 1}" t="inlineStr"${y ? '' : ' s="1"'}><is><t xml:space="preserve">${esc(c)}</t></is></c>`).join('') + '</row>').join('') + '</sheetData></worksheet>';
    const files = [
      ['[Content_Types].xml', X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>'],
      ['_rels/.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, i) => `<sheet name="${esc(s[0])}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', X + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>']
    ].concat(sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, ws(s[1])]));
    const parts = [], cen = []; let off = 0; const u = (n, b) => { const a = new Uint8Array(b); for (let i = 0; i < b; i++) a[i] = n >>> (8 * i) & 255; return a; };
    const cat = a => { const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0)); let p = 0; a.forEach(x => { o.set(x, p); p += x.length; }); return o; };
    files.forEach(f => { const n = enc.encode(f[0]), d = enc.encode(f[1]), h = cat([u(20, 2), u(0x800, 2), u(0, 2), u(0, 2), u(0x5A21, 2), u(crc(d), 4), u(d.length, 4), u(d.length, 4), u(n.length, 2), u(0, 2)]); parts.push(u(0x04034b50, 4), h, n, d); cen.push(cat([u(0x02014b50, 4), u(20, 2), h, u(0, 2), u(0, 2), u(0, 2), u(0, 4), u(off, 4), n])); off += 4 + h.length + n.length + d.length; });
    const c = cat(cen); return new Blob([cat(parts), c, cat([u(0x06054b50, 4), u(0, 2), u(0, 2), u(files.length, 2), u(files.length, 2), u(c.length, 4), u(off, 4), u(0, 2)])], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function download() {
    const sh = tables().map(q => [q[0], q[1]]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx(sh)); a.download = 'M5_variant_' + V.no + '.xlsx'; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Python ---------- */
  const st = t => { $('#py-status').textContent = t; };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('не удалось загрузить ' + src)); document.head.appendChild(s); });
  async function startPy() {
    const b = $('#py-start'); b.disabled = true;
    try { st('Загружаем Python…'); await script(PYODIDE + 'pyodide.js'); py = await loadPyodide({ indexURL: PYODIDE }); st('Загружаем pandas и statsmodels…'); await py.loadPackage(['numpy', 'pandas', 'matplotlib', 'scipy', 'statsmodels']); py.globals.set('_J', JSON.stringify(V)); await py.runPythonAsync(SETUP); py.globals.set('_SRC', SETUP.split('\nANS = {}')[0]); await py.runPythonAsync(AUDIT); ready(); st('Python готов. Прочитайте правила и нажмите «Начать работу».'); }
    catch (e) { py = null; st('Не удалось запустить Python: ' + e.message + '. Подключитесь к другой сети, например к мобильному интернету, и повторите.'); b.disabled = false; }
  }
  async function runCell(code, out, btn, cid) {
    if (!py || !open) return; btn.disabled = true; out.innerHTML = ''; const buf = []; let err = ''; py.setStdout({ batched: s => buf.push(s) }); py.setStderr({ batched: s => buf.push(s) });
    try { py.runPython('_before()'); py.globals.set('_code', code); await py.runPythonAsync('_run(_code)'); } catch (e) { err = String(e.message || e).split('\n').slice(-6).join('\n'); }
    const pre = document.createElement('pre'); pre.className = 'out' + (err ? ' err' : ''); pre.textContent = (buf.join('\n') + (err ? '\n' + err : '')).trim() || '(готово)'; out.appendChild(pre);
    try { JSON.parse(py.runPython('_figs()')).forEach(b => { const im = new Image(); im.alt = 'График'; im.src = 'data:image/png;base64,' + b; out.appendChild(im); }); } catch (e) { }
    if (!err) { const t = '# [' + cid + ']\n' + code.split('\n').filter(l => l.trim() && !/^\s*#/.test(l)).join('\n'); if (allCode[allCode.length - 1] !== t) allCode.push(t); }
    try { take(JSON.parse(py.runPython('_audit(_code, ' + (err ? 'False' : 'True') + ')')), out); } catch (e) { }
    btn.disabled = !open;
  }

  document.addEventListener('DOMContentLoaded', () => {
    wireText(); $('#py-start').onclick = startPy; $('#dl-x').onclick = download; $('#send').onclick = () => submit(false);
    $('#p-go').onclick = () => { const e = $('#p-email').value.trim().toLowerCase(), c = $('#p-code').value.trim().toUpperCase(); if (!/^[^\s@]+@almau\.edu\.kz$/.test(e) || c.length < 4) return msg('Введите e-mail @almau.edu.kz и код доступа.', true); start(e, c); };
    $('#p-code').addEventListener('keydown', e => { if (e.key === 'Enter') $('#p-go').click(); });
    try { const u = JSON.parse(sessionStorage.getItem('stat1u') || 'null'); if (u) { $('#p-email').value = u.email; $('#p-code').value = u.code; start(u.email, u.code); } } catch (e) { }
  });
})();
