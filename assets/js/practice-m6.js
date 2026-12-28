/* Практическое задание M6: вход по коду, данные варианта с сервера, Python (Pyodide), отправка на проверку.
   Здесь нет ответов, ключей и способа построения вариантов: всё это на сервере (Google Apps Script). */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const cfg = window.STAT1 || {}, PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), ru = v => String(v).replace('.', ',');
  const DEC = ['отклоняется', 'не отклоняется'], MOD = [['LR', 'Логистическая регрессия'], ['DT', 'Дерево без ограничений'], ['RF', 'Случайный лес'], ['GB', 'Градиентный бустинг']], FN = { town: 'город (1 — да, 0 — нет)', ch: 'доля детей, 2022', lp: 'log₂ численности, 2022' };
  const F = {
    t2: [['Стандартизация', [['m', 'Среднее показателя 1'], ['s', 'σ показателя 1'], ['z', 'z показателя 1 для региона «{a}»']]], ['Расстояния', [['dr', 'd({a}, {b}) по исходным данным'], ['dz', 'd({a}, {b}) по z'], ['nn', 'Ближайший по z сосед региона «{a}»', 'R'], ['h', 'Одиночная связь: высота первого объединения']]]],
    t3: [['Шаги метода', [['n1', 'Регионов в кластере 1 после первого распределения'], ['c1', 'Новый центр кластера 1 по показателю 1 (z), после первого пересчёта'], ['nf', 'Регионов в кластере 1 в конце'], ['jf', 'Инерция J в конце']]], ['Силуэт и профиль', [['sa', 'a для региона «{a}»'], ['sb', 'b для региона «{a}»'], ['sl', 'Силуэт региона «{a}»'], ['pr', 'Среднее показателя 1 в кластере 1, исходные единицы'], ['kb', 'Лучшее k по готовой таблице «Силуэт»']]]],
    t4: [['Подходят ли данные', [['r', 'Корреляция r указанной пары'], ['chi', 'Критерий Бартлетта, χ²'], ['bh', 'Критерий Бартлетта: H₀', DEC], ['cum', 'Доля дисперсии двух первых компонент по собственным значениям, %']]], ['Нагрузки', [['h2', 'Общность h² указанного показателя'], ['pv', 'Доля дисперсии фактора 1, %'], ['rep', 'Корреляция пары по модели, r̂'], ['res', 'Остаток r − r̂'], ['fm', 'Главный фактор указанного показателя', ['фактор 1', 'фактор 2']]]]],
    t5: [['Вопрос А: численность', [['g0', 'Джини до разделения, 100 районов'], ['nl', 'Районов в левой ветке'], ['gl', 'Джини левой ветки'], ['gr', 'Джини правой ветки'], ['ga', 'Средняя Джини после вопроса А']]], ['Выбор вопроса и прогноз', [['gb', 'Средняя Джини после вопроса Б'], ['bet', 'Какой вопрос лучше', ['А: численность', 'Б: доля детей']], ['pp', 'Вероятность роста для указанного района, от 0 до 1']]]],
    t5b: [['Случайный лес на test', [['acc', 'Accuracy'], ['rec', 'Recall для выросших районов']]], ['Сравнение', [['gap', 'Дерево без ограничений: разрыв train − test, п. п.'], ['maj', 'Accuracy правила большинства на test'], ['es', 'Ранняя остановка бустинга: число деревьев']]]],
    t6: [['Регрессия и деревья', [['lr', 'Множественная регрессия: R² на test'], ['th', 'Дерево глубины 3: порог первого вопроса'], ['dt', 'Дерево глубины 3: R² на test'], ['rgap', 'Дерево без ограничений: R² train − R² test']]], ['Лес и бустинг', [['rf', 'Случайный лес: R² на test'], ['rmse', 'Случайный лес: RMSE на test, п. п.'], ['imp', 'Случайный лес: важность численности, от 0 до 1'], ['fc', 'Прогноз леса для района «{rp}», %'], ['gb', 'Бустинг: R² на test'], ['rbest', 'Самая точная из четырёх моделей на test', ['множественная регрессия', 'дерево глубины 3', 'случайный лес', 'градиентный бустинг']]]]]
  };
  const CELL = {
    "c2": [
        "# df — восемь регионов: name, x1, x2, x3 (показатели 1–3). A, B — номера двух регионов из условия.\n# Запишите в ANS: t2_m, t2_s, t2_z, t2_dr, t2_dz, t2_h. Ближайшего соседа выберите в списке.\n\n",
        "Подсказка.\nX = df[[\"x1\", \"x2\", \"x3\"]].to_numpy(); Z = (X - X.mean(0)) / X.std(0). В numpy .std() делит на n, а в pandas — на n − 1.\nВсе расстояния сразу: W = cdist(Z, Z), нужное — W[A, B].\nВысота первого объединения: linkage(Z, \"single\")[0, 2]."
    ],
    "c3": [
        "# Z — из задания 2. C1, C2 — номера регионов, с которых начинаются центры. A — регион для силуэта.\n# Запишите в ANS: t3_n1, t3_c1, t3_nf, t3_jf, t3_sa, t3_sb, t3_sl, t3_pr, t3_kb\n\n",
        "Подсказка.\nПервый шаг: g = cdist(Z, Z[[C1, C2]]).argmin(1). Кластер 1 — это g == 0. Новый центр: Z[g == 0].mean(0).\nДо конца: km = KMeans(2, init=Z[[C1, C2]], n_init=1).fit(Z); km.labels_, km.inertia_.\nВ среднее расстояние a сам регион A не входит.\nЛучшее k: sil.loc[sil.silhouette.idxmax(), \"k\"]."
    ],
    "c4": [
        "# dist — 150 районов, F — пять показателей 2025 года (таблица 150 × 5). L — нагрузки 5 × 2, ev — собственные значения.\n# P, Q — номера показателей пары, H — показатель для общности (счёт с нуля).\n# Запишите в ANS: t4_r, t4_chi, t4_cum, t4_h2, t4_pv, t4_rep, t4_res\n\n",
        "Подсказка.\nR = np.corrcoef(F.T); определитель — np.linalg.det(R), логарифм — np.log.\nВосстановленные корреляции сразу все: L @ L.T.\nСумма всех собственных значений равна числу показателей, то есть 5."
    ],
    "c5": [
        "# train — 100 районов: town, ch, lp, g (1 — население выросло). TA, TB — пороги вопросов А и Б.\n# Запишите в ANS: t5_g0, t5_nl, t5_gl, t5_gr, t5_ga, t5_gb, t5_pp\n\n",
        "Подсказка.\nG = lambda y: 2 * y.mean() * (1 - y.mean()).\nЛевая ветка вопроса А: left = train[train.lp <= TA], правая — train[train.lp > TA].\nСредняя Джини — взвешенная: len(left), len(right).\nЛист района: отберите строки train по тем же условиям, например leaf = train[(train.lp > 6) & (train.ch <= 30)], пороги возьмите из готового дерева. Вероятность: leaf.g.mean()."
    ],
    "c6": [
        "# test — 50 районов: fact и прогнозы LR, DT, RF, GB (1 — вырастет). models — train и кросс-валидация. stop — ранняя остановка.\n# Запишите в ANS: t5_acc, t5_rec, t5_gap, t5_maj, t5_es\n\n",
        "Подсказка.\nAccuracy: (test.RF == test.fact).mean().\nRecall: test.RF[test.fact == 1].mean().\nAccuracy дерева на train: models.loc[\"DT\", \"train_accuracy\"].\nЧисло деревьев: stop.loc[stop.cv.idxmin(), \"trees\"]."
    ],
    "c7": [
        "# reg_train, reg_test — таблицы: name, town, ch, old, lp и y (прирост населения, %).\n# NEW — номер строки района для прогноза в reg_test (счёт с нуля). Во всех моделях с деревьями random_state=1.\n# Запишите в ANS: t6_lr, t6_th, t6_dt, t6_rgap, t6_rf, t6_rmse, t6_imp, t6_fc, t6_gb\nX = [\"town\", \"ch\", \"old\", \"lp\"]\n\n",
        "Подсказка.\nМодель: m = LinearRegression().fit(reg_train[X], reg_train.y).\nR² на test: m.score(reg_test[X], reg_test.y). Остальные модели обучаются и оцениваются так же:\nDecisionTreeRegressor(max_depth=3, random_state=1);\nDecisionTreeRegressor(random_state=1) — без ограничений;\nRandomForestRegressor(n_estimators=200, random_state=1);\nGradientBoostingRegressor(n_estimators=200, max_depth=2, learning_rate=0.05, random_state=1).\nПорог первого вопроса: tree.tree_.threshold[0].\nПрогнозы: p = rf.predict(reg_test[X]); нужный район — p[NEW].\nRMSE: np.sqrt(np.mean((reg_test.y - p) ** 2)). Важность: rf.feature_importances_[3]."
    ]
};
  const SETUP = 'import json, math, ast, io, base64\nimport numpy as np, pandas as pd\nimport matplotlib\nmatplotlib.use("agg")\nimport matplotlib.pyplot as plt\nimport warnings\nwarnings.filterwarnings("ignore")\nfrom scipy import stats\nfrom scipy.spatial.distance import cdist\nfrom scipy.cluster.hierarchy import linkage, dendrogram\nfrom sklearn.cluster import KMeans\nfrom sklearn.linear_model import LinearRegression\nfrom sklearn.tree import DecisionTreeRegressor, plot_tree\nfrom sklearn.ensemble import RandomForestRegressor, GradientBoostingRegressor\n_v = json.loads(_J)\ndf = pd.DataFrame(_v["R"], columns=["name", "x1", "x2", "x3"])\nA, B, C1, C2 = _v["a"], _v["b"], _v["c1"], _v["c2"]\nsil = pd.DataFrame({"k": range(2, 7), "inertia": _v["iner"], "silhouette": _v["sil"]})\ndist = pd.DataFrame(_v["Q"], columns=["name", "test", "town", "ch", "lp", "g", "children", "old", "female", "log2_pop", "growth"])\nF = dist[["children", "old", "female", "log2_pop", "growth"]].to_numpy()\nL = np.array(_v["L"]); ev = np.array(_v["ev"]); (P, Q), H = _v["pq"], _v["hi"]\ntrain = dist.loc[dist.test == 0, ["name", "town", "ch", "lp", "g"]].reset_index(drop=True)\ntest = dist.loc[dist.test == 1, ["name", "town", "ch", "lp", "g"]].reset_index(drop=True).rename(columns={"g": "fact"})\nfor _m in _v["pr"]: test[_m] = _v["pr"][_m]\nTA, TB = _v["ta"], _v["tb"]\nmodels = pd.DataFrame(_v["tab"], index=["train_accuracy", "cv_accuracy", "cv_auc"]).T\nstop = pd.DataFrame({"trees": _v["grid"], "train": _v["lt"], "cv": _v["lv"]})\n_r = dist.assign(old=_v["o22"], y=dist.growth); _r = _r.loc[_r.y < 25, ["name", "test", "town", "ch", "old", "lp", "y"]]\nreg_train, reg_test = [_r[_r.test == k].drop(columns="test").reset_index(drop=True) for k in (0, 1)]\nNEW = _v["rp"]\nANS = {}\ndef _run(code):\n    tree = ast.parse(code); last = None\n    if tree.body and isinstance(tree.body[-1], ast.Expr): last = ast.Expression(tree.body.pop().value)\n    exec(compile(tree, "<cell>", "exec"), globals())\n    if last is not None:\n        v = eval(compile(last, "<cell>", "eval"), globals())\n        if v is not None: print(v.to_string() if hasattr(v, "to_string") else v)\ndef _figs():\n    out = []\n    for n in plt.get_fignums():\n        b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=110, bbox_inches="tight"); out.append(base64.b64encode(b.getvalue()).decode())\n    plt.close("all"); return json.dumps(out)\ndef _export():\n    o = {}\n    for k, v in ANS.items():\n        try:\n            f = float(v)\n            if f == f: o[k] = f\n        except Exception: pass\n    return json.dumps(o)\n';

  /* проверка, что число получено расчётом: код повторяется на таблицах с другими числами */
  const AUDIT = "import contextlib as _ctx, random as _rnd\nclass _Ans(dict):\n    def __init__(s, *a, **k):\n        dict.__init__(s); s.touched = set(); s.update(*a, **k)\n    def __setitem__(s, k, v):\n        s.touched.add(k); dict.__setitem__(s, k, v)\n    def update(s, *a, **k):\n        for q, v in dict(*a, **k).items(): s[q] = v\n    def setdefault(s, k, v=None):\n        if k not in s: s[k] = v\n        return s[k]\n    def __ior__(s, o):\n        s.update(o); return s\ndef _ans(g):\n    a = g.get(\"ANS\")\n    if not isinstance(a, _Ans): a = _Ans(a if isinstance(a, dict) else {}); g[\"ANS\"] = a\n    return a\ndef _val(v):\n    if v is None or v is Ellipsis: return None\n    if isinstance(v, str): return v.strip() or None\n    try:\n        f = float(v); return f if f == f and abs(f) != float(\"inf\") else None\n    except Exception: return None\ndef _same(a, b):\n    if isinstance(a, str) or isinstance(b, str): return a == b\n    return abs(a - b) <= 1e-9 * max(abs(a), abs(b))\ndef _literal(code, key):\n    hit = False\n    try: tree = ast.parse(code)\n    except Exception: return False\n    for n in ast.walk(tree):\n        if isinstance(n, ast.Assign):\n            for t in n.targets:\n                if isinstance(t, ast.Subscript) and isinstance(t.slice, ast.Constant) and t.slice.value == key:\n                    hit = not any(isinstance(x, ast.Name) and x.id not in (\"float\", \"int\", \"round\", \"str\") for x in ast.walk(n.value))\n    return hit\n_SH = None\n_SOFT = set()\ndef _before():\n    _ans(globals()).touched.clear()\ndef _audit(code, ok=True):\n    global _SH\n    if _SH is None: _SH = [_make_shadow(i) for i in range(3)]\n    main = _ans(globals()); keys = set(main.touched) if ok else set(); got = {k: [] for k in keys}\n    for g in _SH:\n        a = _ans(g); a.touched.clear()\n        try:\n            with _ctx.redirect_stdout(io.StringIO()), _ctx.redirect_stderr(io.StringIO()): exec(compile(ast.parse(code), \"<cell>\", \"exec\"), g)\n        except BaseException: pass\n        plt.close(\"all\"); a = _ans(g)\n        for k in keys:\n            if k in a.touched and _val(a[k]) is not None: got[k].append(_val(a[k]))\n    res = {\"ok\": {}, \"bad\": {}}\n    for k in keys:\n        v = _val(main[k])\n        if v is None: continue\n        s = got[k]\n        res[\"ok\" if (any(not _same(v, x) for x in s) or (not s or k in _SOFT) and not _literal(code, k)) else \"bad\"][str(k)] = v\n    return json.dumps(res)\ndef _nz(R, a, s=.1): return [round(float(v) * float(np.exp(R.normal(0, s))) + float(R.normal(0, s * .1)), 3) for v in a]\ndef _make_shadow(i):\n    # те же переменные, но с другими числами: настоящий расчёт даст другой ответ, вписанное число не изменится\n    g = {\"__name__\": \"__main__\", \"_J\": json.dumps(_mut(json.loads(_J), i, np.random.default_rng(100 + i)))}\n    exec(_SRC, g); g[\"ANS\"] = _Ans(); return g\ndef _mut(v, i, R):\n    n = len(v[\"R\"]); X = np.array([q[1:] for q in v[\"R\"]], float); o = R.permutation(n); X = X[o] * np.exp(R.normal(0, .2, X.shape)); v[\"R\"] = [[q[0]] + [round(float(z), 3) for z in x] for q, x in zip(v[\"R\"], X)]\n    Z = (X - X.mean(0)) / X.std(0); D = ((Z[:, None] - Z) ** 2).sum(2); far = np.unravel_index(D.argmax(), D.shape); v[\"c1\"], v[\"c2\"] = int(far[i % 2]), int(far[1 - i % 2]); w = [k for k in range(n) if k not in far and k != v[\"a\"]]; v[\"a\"], v[\"b\"] = int(w[0]), int(w[-1])\n    v[\"sil\"] = v[\"sil\"][i + 1:] + v[\"sil\"][:i + 1]; v[\"iner\"] = [round(z * 1.1, 2) for z in v[\"iner\"]]\n    for q in v[\"Q\"]:\n        if R.random() < .15: q[5] = 1 - q[5]\n        for k, s in ((3, .06), (4, .06), (6, .1), (7, .15), (8, .01), (9, .08)): q[k] = round(float(q[k] * np.exp(R.normal(0, s))), 3)\n        q[10] = round(float(q[10] * 1.1 + R.normal(0, 3)), 2)\n    v[\"L\"] = [[round(z * (.93 - .04 * i) + float(R.normal(0, .03)), 3) for z in q] for q in v[\"L\"]]; v[\"ev\"] = [round(z * (1 + .05 * (k - 2)), 3) for k, z in enumerate(v[\"ev\"])]; v[\"pq\"] = [(z + 1 + i) % 5 for z in v[\"pq\"]]; v[\"hi\"] = (v[\"hi\"] + 1 + i) % 5\n    v[\"ta\"] = round(v[\"ta\"] + .3 * (i - 1) + .15, 2); v[\"tb\"] = round(v[\"tb\"] + 1.5 * (i - 1) + .7, 1)\n    for m in v[\"pr\"]: v[\"pr\"][m] = [1 - z if R.random() < .12 else z for z in v[\"pr\"][m]]\n    v[\"tab\"] = {m: [round(z * (1 - .03 * (i + 1)), 3) for z in t] for m, t in v[\"tab\"].items()}; v[\"lv\"] = v[\"lv\"][i + 2:] + v[\"lv\"][:i + 2]\n    v[\"o22\"] = [round(float(z * np.exp(R.normal(0, .15))), 1) for z in v[\"o22\"]]; v[\"rp\"] = (v[\"rp\"] + 5 + i) % 40\n    return v\n";

  let user = null, V = null, W = {}, py = null, sent = false; const typing = { typed: 0, blocked: 0, code: 0 }; let clip = null;
  const msg = (t, bad) => { const m = $('#p-msg'); m.textContent = t; m.className = 'k ' + (bad ? 'msg-bad' : 'msg-ok'); };
  const post = async body => {
    if (window.STAT1_LOCAL) return window.STAT1_LOCAL(body);
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '')) throw new Error('Сервер заданий не подключён');
    const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }), t = await r.text();
    let j; try { j = JSON.parse(t); } catch (e) { throw new Error('сервер вернул не ответ, а страницу Google'); }
    if (j && j.msg === 'Неизвестное действие.' && body.action !== 'ctl') return { ok: false, msg: 'Приём заданий M6 ещё не открыт. Попробуйте позже.' };
    return j;
  };

  /* ---------- вход ---------- */
  async function start(email, code) {
    $('#p-go').disabled = true; msg('Проверяем…');
    try { const j = await post({ action: 'm6start', email, code }); if (!j.ok) msg(j.msg || 'Не удалось войти.', true); else { user = { email, code }; try { sessionStorage.setItem('stat1u', JSON.stringify(user)); } catch (e) { } show(j); } }
    catch (e) { msg('Ошибка: ' + e.message, true); }
    $('#p-go').disabled = false;
  }
  function show(j) {
    V = j.variant; msg('Здравствуйте, ' + (j.name || '') + '! Вариант назначен.'); $('#variant').hidden = false;
    $('#variant').innerHTML = [['Вариант', '№ ' + V.no], ['Попыток', j.attempts + ' из ' + (j.attempts + j.attemptsLeft)], ['Лучший результат', j.best == null ? '—' : ru(j.best) + ' / 100']].map(t => `<div class="mt"><span>${t[0]}</span><b style="font-size:16px">${t[1]}</b></div>`).join('');
    const te = V.Q.filter(q => q[1]); W = { i1: low(V.ind[0]), a: V.R[V.a][0], b: V.R[V.b][0], c1: V.R[V.c1][0], c2: V.R[V.c2][0], p1: '«' + V.f5[V.pq[0]] + '»', p2: '«' + V.f5[V.pq[1]] + '»', hi: '«' + V.f5[V.hi] + '»', fi: '«' + V.f5[V.fi] + '»', ta: ru(V.ta), tb: ru(V.tb), pd: te[V.pd][0], rp: te.filter(q => q[10] < 25)[V.rp][0] };
    $$('[data-v]').forEach(e => { e.textContent = W[e.dataset.v]; });
    $('#work').hidden = false; $('#login-form').style.display = 'none'; left(j.attemptsLeft); build(); initGuard(); restore(); setOpen(false); count();
  }
  let rest = 0; const left = n => { rest = n; $('#att').textContent = 'Осталось попыток: ' + n; $('#py-start').disabled = !!py || n <= 0; };

  /* ---------- данные и поля ---------- */
  const low = s => /^ВРП/.test(s) ? s : s[0].toLowerCase() + s.slice(1), sub = s => s.replace(/\{(\w+)\}/g, (m, k) => W[k]);
  const cond = (t, r) => t.f === 'town' ? (r ? 'город' : 'не город') : FN[t.f] + (r ? ' > ' : ' ≤ ') + ru(t.t);
  function rules(t, path) { return t.f ? rules(t.l, path.concat(cond(t, 0))).concat(rules(t.r, path.concat(cond(t, 1)))) : [[path[0] || '', path[1] || '', t.n, t.g]]; }
  function tables() { // лист Excel: [имя, строки, подпись на странице, задание, открыт]
    const D = V.Q.filter(q => !q[1]).concat(V.Q.filter(q => q[1])), te = V.Q.filter(q => q[1]), role = i => [i === V.c1 ? 'центр 1' : '', i === V.c2 ? 'центр 2' : '', i === V.a ? 'регион A' : '', i === V.b ? 'регион B' : ''].filter(Boolean).join(', ');
    return [
      ['Регионы', [['Регион'].concat(V.ind, 'Роль в заданиях')].concat(V.R.map((r, i) => r.concat(role(i)))), 'Восемь регионов, 2025 год', '2', 1],
      ['Силуэт', [['k', 'Инерция', 'Средний силуэт']].concat(V.sil.map((s, i) => [i + 2, V.iner[i], s])), 'Силуэт: все 20 регионов, готовые результаты', '3', 1],
      ['Районы', [['Район', 'Выборка', 'Город (1 — да)', 'Доля детей в 2022 году, %', 'log₂ численности в 2022 году', 'Рост 2022–2025 (1 — да)'].concat(V.f5.map(s => s + (/Прирост/.test(s) ? ', 2022–2025' : ', 2025')))].concat(D.map(q => [q[0], q[1] ? 'test' : 'train'].concat(q.slice(2)))), 'Районы: 150 строк, для заданий 4 и 5', '4'],
      ['Нагрузки', [['Показатель', 'Фактор 1', 'Фактор 2']].concat(V.f5.map((s, i) => [s, V.L[i][0], V.L[i][1]])), 'Нагрузки после вращения. KMO = ' + ru(V.kmo), '4', 1],
      ['Собственные значения', [['Номер', 'Собственное значение', 'Случайные данные (параллельный анализ)']].concat(V.ev.map((e, i) => [i + 1, e, V.pa[i]])), 'Собственные значения', '4', 1],
      ['Дерево', [['Первое условие', 'Второе условие', 'Районов в листе', 'Из них население выросло']].concat(rules(V.tree, [])), 'Готовое дерево глубины 2: четыре листа', '5', 1],
      ['Прогнозы на test', [['Район', 'Факт (1 — вырос)'].concat(MOD.map(m => m[1]))].concat(te.map((q, i) => [q[0], q[5]].concat(MOD.map(m => V.pr[m[0]][i])))), 'Прогнозы четырёх моделей для 50 районов test', '5b'],
      ['Модели', [['Модель', 'Accuracy, train', 'Accuracy, кросс-валидация', 'AUC, кросс-валидация']].concat(MOD.map(m => [m[1]].concat(V.tab[m[0]]))), 'Качество моделей', '5b', 1],
      ['Ранняя остановка', [['Число деревьев', 'Log loss, train', 'Log loss, кросс-валидация']].concat(V.grid.map((g, i) => [g, V.lt[i], V.lv[i]])), 'Бустинг: ошибка и число деревьев', '5b', 1],
      ['Регрессия', [['Район', 'Выборка', 'Город (1 — да)', 'Доля детей в 2022 году, %', 'Доля 65+ в 2022 году, %', 'log₂ численности в 2022 году', 'Прирост населения 2022–2025, %']].concat([0, 1].flatMap(k => V.Q.map((q, i) => [q, V.o22[i]]).filter(z => z[0][1] === k && z[0][10] < 25).map(z => [z[0][0], k ? 'test' : 'train', z[0][2], z[0][3], z[1], z[0][4], z[0][10]]))), 'Районы для регрессии: четыре фактора и прирост', '6']
    ];
  }
  function build() {
    const T = tables(), tb = $('#t1tab tbody'); $('#t1tab').classList.add('m2');
    const opt = a => '<option value="">— выберите —</option>' + a.map(x => `<option>${esc(x)}</option>`).join('');
    tb.innerHTML = V.situations.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s)}</td><td><select data-g="t1" data-a="s${i}.test" aria-label="Метод, ситуация ${i + 1}">${opt(V.tests)}</select></td><td><select data-g="t1" data-a="s${i}.h0" aria-label="Что он даёт, ситуация ${i + 1}">${opt(V.h0)}</select></td></tr>`).join('');
    const tab = q => `<details${q[4] ? ' open' : ''}><summary>${q[2]}</summary><div class="tw"><table class="tb"><thead><tr>${q[1][0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${q[1].slice(1).map(r => `<tr>${r.map(c => `<td>${typeof c === 'number' ? ru(c) : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
    $$('.data').forEach(d => { d.innerHTML = T.filter(q => q[3] === d.dataset.d).map(tab).join(''); });
    $$('.agrid').forEach(h => { const g = h.dataset.g; h.innerHTML = F[h.dataset.f || g].map(f => `<fieldset><legend>${f[0]}</legend>${f[1].map(a => `<label>${esc(sub(a[1]))}${a[2] ? `<select data-g="${g}" data-a="${a[0]}">${opt(a[2] === 'R' ? V.R.filter((r, i) => i !== V.a).map(r => r[0]) : a[2])}</select>` : `<output data-g="${g}" data-a="${a[0]}"></output>`}</label>`).join('')}</fieldset>`).join(''); });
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
  const dk = () => 'stat1_m6_' + user.email + '_' + V.no;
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
    guard = G.create({ module: 'm6', post, user: () => user, attempt: () => 4 - rest, onClose: () => { setOpen(false); submit(true); }, onStale: () => { setOpen(false); G.dialog('Работа открыта в другом окне', '<p>Эта страница остановлена: работа продолжается там, где вы начали её позже.</p>', [['Понятно', 1]]); } });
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
      await guard.flush(); const j = await post({ action: 'm6submit', email: user.email, code: user.code, answers: a }); if (!j.ok) { say(j.msg || 'Не удалось отправить.', 'msg-bad'); again(); return; }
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
    const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx(sh)); a.download = 'M6_variant_' + V.no + '.xlsx'; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Python ---------- */
  const st = t => { $('#py-status').textContent = t; };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('не удалось загрузить ' + src)); document.head.appendChild(s); });
  async function startPy() {
    const b = $('#py-start'); b.disabled = true;
    try { st('Загружаем Python…'); await script(PYODIDE + 'pyodide.js'); py = await loadPyodide({ indexURL: PYODIDE }); st('Загружаем pandas и scikit-learn…'); await py.loadPackage(['numpy', 'pandas', 'matplotlib', 'scipy', 'scikit-learn']); py.globals.set('_J', JSON.stringify(V)); await py.runPythonAsync(SETUP); py.globals.set('_SRC', SETUP.split('\nANS = {}')[0]); await py.runPythonAsync(AUDIT); ready(); st('Python готов. Прочитайте правила и нажмите «Начать работу».'); }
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
