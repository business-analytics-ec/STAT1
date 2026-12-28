/* Практическое задание M6: вход по коду, данные варианта с сервера, Excel или Python (Pyodide), отправка на проверку.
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
    t6: [['Случайный лес на test', [['acc', 'Accuracy'], ['rec', 'Recall для выросших районов']]], ['Сравнение', [['gap', 'Дерево без ограничений: разрыв train − test, п. п.'], ['maj', 'Accuracy правила большинства на test'], ['es', 'Ранняя остановка бустинга: число деревьев']]]]
  };
  const CELL = {
    "c2": [
        "# df — восемь регионов: name, x1, x2, x3 (показатели 1–3). A, B — номера двух регионов из условия.\n# Запишите в ANS: t2_m, t2_s, t2_z, t2_dr, t2_dz, t2_h. Ближайшего соседа выберите в списке.\n\n",
        "Подсказка 1 — Python.\nX = df[[\"x1\", \"x2\", \"x3\"]].to_numpy(); Z = (X - X.mean(0)) / X.std(0). В numpy .std() делит на n, а в pandas — на n − 1.\nВсе расстояния сразу: W = cdist(Z, Z), нужное — W[A, B].\nВысота первого объединения: linkage(Z, \"single\")[0, 2].",
        "Подсказка 2 — Excel.\nσ: СТАНДОТКЛОН.Г, а не СТАНДОТКЛОН.В.\nРасстояние: КОРЕНЬ(СУММКВРАЗН(строка A; строка B)).\nПостройте таблицу 8 × 8 всех расстояний по z: из неё видны и сосед, и самая близкая пара."
    ],
    "c3": [
        "# Z — из задания 2. C1, C2 — номера регионов, с которых начинаются центры. A — регион для силуэта.\n# Запишите в ANS: t3_n1, t3_c1, t3_nf, t3_jf, t3_sa, t3_sb, t3_sl, t3_pr, t3_kb\n\n",
        "Подсказка 1 — Python.\nПервый шаг: g = cdist(Z, Z[[C1, C2]]).argmin(1). Кластер 1 — это g == 0. Новый центр: Z[g == 0].mean(0).\nДо конца: km = KMeans(2, init=Z[[C1, C2]], n_init=1).fit(Z); km.labels_, km.inertia_.\nВ среднее расстояние a сам регион A не входит.",
        "Подсказка 2 — Excel.\nДва столбца расстояний до центров и столбец ЕСЛИ(d1<d2; 1; 2).\nНовые центры: СРЗНАЧЕСЛИ(номер кластера; 1; z).\nСкопируйте блок ниже для второго шага и сравните столбцы с номерами кластеров.\nИнерция: сумма КВАДРАТОВ расстояний до своего центра."
    ],
    "c4": [
        "# dist — 150 районов, F — пять показателей 2025 года (таблица 150 × 5). L — нагрузки 5 × 2, ev — собственные значения.\n# P, Q — номера показателей пары, H — показатель для общности (счёт с нуля).\n# Запишите в ANS: t4_r, t4_chi, t4_cum, t4_h2, t4_pv, t4_rep, t4_res\n\n",
        "Подсказка 1 — Python.\nR = np.corrcoef(F.T); определитель — np.linalg.det(R), логарифм — np.log.\nВосстановленные корреляции сразу все: L @ L.T.\nСумма всех собственных значений равна числу показателей, то есть 5.",
        "Подсказка 2 — Excel.\nКорреляционная матрица: «Анализ данных» → «Корреляция» или КОРРЕЛ для каждой пары. Заполните обе половины матрицы.\nОпределитель: МОПРЕД(матрица 5 × 5), логарифм: LN.\nОбщность: СУММКВ двух нагрузок показателя."
    ],
    "c5": [
        "# train — 100 районов: town, ch, lp, g (1 — население выросло). TA, TB — пороги вопросов А и Б.\n# Запишите в ANS: t5_g0, t5_nl, t5_gl, t5_gr, t5_ga, t5_gb, t5_pp\n\n",
        "Подсказка 1 — Python.\nG = lambda y: 2 * y.mean() * (1 - y.mean()).\nЛевая ветка вопроса А: left = train[train.lp <= TA], правая — train[train.lp > TA].\nСредняя Джини — взвешенная: len(left), len(right).",
        "Подсказка 2 — Excel.\nЧисло районов: СЧЁТЕСЛИМН(выборка; \"train\"; log₂; \"<=\"&порог).\nВыросшие: добавьте условие рост; 1.\nВ таблице сначала идут 100 районов train, затем 50 районов test."
    ],
    "c6": [
        "# test — 50 районов: fact и прогнозы LR, DT, RF, GB (1 — вырастет). models — train и кросс-валидация. stop — ранняя остановка.\n# Запишите в ANS: t6_acc, t6_rec, t6_gap, t6_maj, t6_es\n\n",
        "Подсказка 1 — Python.\nAccuracy: (test.RF == test.fact).mean().\nRecall: test.RF[test.fact == 1].mean().\nЧисло деревьев: stop.loc[stop.cv.idxmin(), \"trees\"].",
        "Подсказка 2 — Excel.\nВерные прогнозы: СУММПРОИЗВ(--(факт=прогноз)).\nRecall: СЧЁТЕСЛИМН(факт; 1; прогноз; 1) / СЧЁТЕСЛИ(факт; 1).\nНаименьшая ошибка: МИН, затем посмотрите, в какой она строке."
    ]
};
  const SETUP = 'import json, math, ast, io, base64\nimport numpy as np, pandas as pd\nimport matplotlib\nmatplotlib.use("agg")\nimport matplotlib.pyplot as plt\nimport warnings\nwarnings.filterwarnings("ignore")\nfrom scipy import stats\nfrom scipy.spatial.distance import cdist\nfrom scipy.cluster.hierarchy import linkage, dendrogram\nfrom sklearn.cluster import KMeans\n_v = json.loads(_J)\ndf = pd.DataFrame(_v["R"], columns=["name", "x1", "x2", "x3"])\nA, B, C1, C2 = _v["a"], _v["b"], _v["c1"], _v["c2"]\nsil = pd.DataFrame({"k": range(2, 7), "inertia": _v["iner"], "silhouette": _v["sil"]})\ndist = pd.DataFrame(_v["Q"], columns=["name", "test", "town", "ch", "lp", "g", "children", "old", "female", "log2_pop", "growth"])\nF = dist[["children", "old", "female", "log2_pop", "growth"]].to_numpy()\nL = np.array(_v["L"]); ev = np.array(_v["ev"]); (P, Q), H = _v["pq"], _v["hi"]\ntrain = dist.loc[dist.test == 0, ["name", "town", "ch", "lp", "g"]].reset_index(drop=True)\ntest = dist.loc[dist.test == 1, ["name", "town", "ch", "lp", "g"]].reset_index(drop=True).rename(columns={"g": "fact"})\nfor _m in _v["pr"]: test[_m] = _v["pr"][_m]\nTA, TB = _v["ta"], _v["tb"]\nmodels = pd.DataFrame(_v["tab"], index=["train_accuracy", "cv_accuracy", "cv_auc"]).T\nstop = pd.DataFrame({"trees": _v["grid"], "train": _v["lt"], "cv": _v["lv"]})\nANS = {}\ndef _run(code):\n    tree = ast.parse(code); last = None\n    if tree.body and isinstance(tree.body[-1], ast.Expr): last = ast.Expression(tree.body.pop().value)\n    exec(compile(tree, "<cell>", "exec"), globals())\n    if last is not None:\n        v = eval(compile(last, "<cell>", "eval"), globals())\n        if v is not None: print(v.to_string() if hasattr(v, "to_string") else v)\ndef _figs():\n    out = []\n    for n in plt.get_fignums():\n        b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=110, bbox_inches="tight"); out.append(base64.b64encode(b.getvalue()).decode())\n    plt.close("all"); return json.dumps(out)\ndef _export():\n    o = {}\n    for k, v in ANS.items():\n        try:\n            f = float(v)\n            if f == f: o[k] = f\n        except Exception: pass\n    return json.dumps(o)\n';

  let user = null, V = null, W = {}, py = null, sent = false; const typing = { typed: 0, blocked: 0, code: 0 }; let clip = null;
  const msg = (t, bad) => { const m = $('#p-msg'); m.textContent = t; m.className = 'k ' + (bad ? 'msg-bad' : 'msg-ok'); };
  const post = async body => {
    if (window.STAT1_LOCAL) return window.STAT1_LOCAL(body);
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '')) throw new Error('Сервер заданий не подключён');
    const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }), t = await r.text();
    let j; try { j = JSON.parse(t); } catch (e) { throw new Error('сервер вернул не ответ, а страницу Google'); }
    if (j && j.msg === 'Неизвестное действие.') return { ok: false, msg: 'Приём заданий M6 ещё не открыт. Попробуйте позже.' };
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
    const te = V.Q.filter(q => q[1]); W = { i1: low(V.ind[0]), a: V.R[V.a][0], b: V.R[V.b][0], c1: V.R[V.c1][0], c2: V.R[V.c2][0], p1: '«' + V.f5[V.pq[0]] + '»', p2: '«' + V.f5[V.pq[1]] + '»', hi: '«' + V.f5[V.hi] + '»', fi: '«' + V.f5[V.fi] + '»', ta: ru(V.ta), tb: ru(V.tb), pd: te[V.pd][0] };
    $$('[data-v]').forEach(e => { e.textContent = W[e.dataset.v]; });
    $('#work').hidden = false; $('#login-form').style.display = 'none'; left(j.attemptsLeft); build(); restore(); count();
  }
  const left = n => { $('#att').textContent = 'Осталось попыток: ' + n; $('#send').disabled = n <= 0; };

  /* ---------- данные и поля ---------- */
  const low = s => /^ВРП/.test(s) ? s : s[0].toLowerCase() + s.slice(1), sub = s => s.replace(/\{(\w)\}/g, (m, k) => W[k]);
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
      ['Прогнозы на test', [['Район', 'Факт (1 — вырос)'].concat(MOD.map(m => m[1]))].concat(te.map((q, i) => [q[0], q[5]].concat(MOD.map(m => V.pr[m[0]][i])))), 'Прогнозы четырёх моделей для 50 районов test', '6'],
      ['Модели', [['Модель', 'Accuracy, train', 'Accuracy, кросс-валидация', 'AUC, кросс-валидация']].concat(MOD.map(m => [m[1]].concat(V.tab[m[0]]))), 'Качество моделей', '6', 1],
      ['Ранняя остановка', [['Число деревьев', 'Log loss, train', 'Log loss, кросс-валидация']].concat(V.grid.map((g, i) => [g, V.lt[i], V.lv[i]])), 'Бустинг: ошибка и число деревьев', '6', 1]
    ];
  }
  function build() {
    const T = tables(), tb = $('#t1tab tbody'); $('#t1tab').classList.add('m2');
    const opt = a => '<option value="">— выберите —</option>' + a.map(x => `<option>${esc(x)}</option>`).join('');
    tb.innerHTML = V.situations.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s)}</td><td><select data-g="t1" data-a="s${i}.test" aria-label="Метод, ситуация ${i + 1}">${opt(V.tests)}</select></td><td><select data-g="t1" data-a="s${i}.h0" aria-label="Что он даёт, ситуация ${i + 1}">${opt(V.h0)}</select></td></tr>`).join('');
    const tab = q => `<details${q[4] ? ' open' : ''}><summary>${q[2]}</summary><div class="tw"><table class="tb"><thead><tr>${q[1][0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${q[1].slice(1).map(r => `<tr>${r.map(c => `<td>${typeof c === 'number' ? ru(c) : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
    $$('.data').forEach(d => { d.innerHTML = T.filter(q => q[3] === d.dataset.d).map(tab).join(''); });
    $$('.agrid').forEach(h => { const g = h.dataset.g; h.innerHTML = F[g].map(f => `<fieldset><legend>${f[0]}</legend>${f[1].map(a => `<label>${esc(sub(a[1]))}${a[2] ? `<select data-g="${g}" data-a="${a[0]}">${opt(a[2] === 'R' ? V.R.filter((r, i) => i !== V.a).map(r => r[0]) : a[2])}</select>` : `<input data-g="${g}" data-a="${a[0]}" type="text" inputmode="text" autocomplete="off">`}</label>`).join('')}</fieldset>`).join(''); });
    $$('.cell').forEach(c => {
      const q = CELL[c.dataset.cell]; c.innerHTML = `<textarea class="code" spellcheck="false" aria-label="Код Python"></textarea><div class="bar"><button type="button" class="btn sm run" disabled>▶ Выполнить</button><span class="k">Shift+Enter — выполнить</span><span class="hbtns"></span></div><p class="k msg-bad pw" role="status"></p><pre class="hint" hidden></pre><div class="o"></div>`;
      const ta = $('textarea', c), run = $('.run', c), hp = $('.hint', c); ta.value = q[0]; ta.rows = 9;
      q.slice(1).forEach((t, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm ghost'; b.textContent = 'Подсказка ' + (k + 1); b.setAttribute('aria-expanded', 'false'); b.onclick = () => { const close = !hp.hidden && hp.dataset.k == k; hp.hidden = close; hp.textContent = t; hp.dataset.k = k; $$('.hbtns button', c).forEach((x, m) => x.setAttribute('aria-expanded', String(!close && m === k))); }; $('.hbtns', c).appendChild(b); });
      ta.addEventListener('keydown', e => { if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); } if (e.key === 'Enter' && e.shiftKey) { e.preventDefault(); run.click(); } });
      wireCode(ta, $('.pw', c)); ta.addEventListener('input', save);
      run.onclick = () => runCell(ta.value, $('.o', c), run);
    });
    $('#work').addEventListener('input', save); $('#work').addEventListener('change', save);
  }
  const fields = () => $$('#work [data-g][data-a]');

  /* ---------- черновик в этом браузере ---------- */
  const dk = () => 'stat1_m6_' + user.email + '_' + V.no;
  function save() { try { const o = {}; fields().forEach(f => { o[f.dataset.g + '|' + f.dataset.a] = f.value; }); localStorage.setItem(dk(), JSON.stringify({ o, text: $('#t6').value, typed: typing.typed, blocked: typing.blocked, cb: typing.code, code: $$('.cell .code').map(x => x.value) })); } catch (e) { } }
  function restore() { try { const d = JSON.parse(localStorage.getItem(dk()) || 'null'); if (!d) return; fields().forEach(f => { const v = d.o[f.dataset.g + '|' + f.dataset.a]; if (v) f.value = v; }); $('#t6').value = d.text || ''; typing.typed = d.typed || 0; typing.blocked = d.blocked || 0; typing.code = d.cb || 0; $$('.cell .code').forEach((x, i) => { if (d.code && d.code[i]) x.value = d.code[i]; }); } catch (e) { } }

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
  function collect() { const a = { t1: {}, t2: {}, t3: {}, t4: {}, t5: {}, t6: {}, text: $('#t6').value.trim(), typing: { typed: typing.typed, pasteBlocked: typing.blocked, codeBlocked: typing.code }, code: $$('.cell .code').map((x, i) => x.value === CELL['c' + (i + 2)][0] ? '' : x.value.slice(0, 4000)) }; fields().forEach(f => { const g = f.dataset.g, k = f.dataset.a; if (g === 't1') { const q = k.split('.'); (a.t1[q[0]] = a.t1[q[0]] || {})[q[1]] = f.value; } else a[g][k] = f.value.trim(); }); return a; }
  async function submit() {
    const sm = $('#s-msg'), say = (t, c) => { sm.textContent = t; sm.className = 'k ' + (c || ''); };
    const empty = fields().filter(f => !f.value.trim()); if (empty.length) { say('Не заполнено полей: ' + empty.length + '. Первое из них — в задании ' + empty[0].dataset.g.slice(1) + '.', 'msg-bad'); empty[0].focus(); return; }
    const nn = fields().filter(f => f.tagName === 'INPUT' && !/^\s*[<≈]?\s*[-−–]?[\d\s]*[.,]?\d+\s*$/.test(f.value)); if (nn.length) { say('Проверьте число в задании ' + nn[0].dataset.g.slice(1) + ': «' + nn[0].value + '».', 'msg-bad'); nn[0].focus(); return; }
    if ($('#t6').value.trim().length < 40) { say('Напишите вывод для руководителя в задании 6.', 'msg-bad'); $('#t6').focus(); return; }
    if (!confirm('Отправить ответы на проверку? Это одна из ваших попыток.')) return;
    $('#send').disabled = true; say('Проверяем расчёты и вывод. Это может занять до минуты, не закрывайте страницу.');
    try { const j = await post({ action: 'm6submit', email: user.email, code: user.code, answers: collect() }); if (!j.ok) { say(j.msg || 'Не удалось отправить.', 'msg-bad'); $('#send').disabled = false; return; } say('Принято. Попытка ' + j.attempt + '.', 'msg-ok'); result(j); left(j.attemptsLeft); }
    catch (e) { say('Ошибка отправки: ' + e.message + '. Ответы сохранены в этом браузере.', 'msg-bad'); $('#send').disabled = false; }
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
    try { st('Загружаем Python…'); await script(PYODIDE + 'pyodide.js'); py = await loadPyodide({ indexURL: PYODIDE }); st('Загружаем pandas и scikit-learn…'); await py.loadPackage(['numpy', 'pandas', 'matplotlib', 'scipy', 'scikit-learn']); py.globals.set('_J', JSON.stringify(V)); await py.runPythonAsync(SETUP); st('Python готов. Пишите код в ячейках заданий.'); $$('.run').forEach(x => { x.disabled = false; }); }
    catch (e) { py = null; st('Не удалось запустить Python: ' + e.message + '. Проверьте интернет или считайте в Excel.'); b.disabled = false; }
  }
  async function runCell(code, out, btn) {
    if (!py) return; btn.disabled = true; out.innerHTML = ''; const buf = []; let err = ''; py.setStdout({ batched: s => buf.push(s) }); py.setStderr({ batched: s => buf.push(s) });
    try { py.globals.set('_code', code); await py.runPythonAsync('_run(_code)'); } catch (e) { err = String(e.message || e).split('\n').slice(-6).join('\n'); }
    const pre = document.createElement('pre'); pre.className = 'out' + (err ? ' err' : ''); pre.textContent = (buf.join('\n') + (err ? '\n' + err : '')).trim() || '(готово)'; out.appendChild(pre);
    try { JSON.parse(py.runPython('_figs()')).forEach(b => { const im = new Image(); im.alt = 'График'; im.src = 'data:image/png;base64,' + b; out.appendChild(im); }); } catch (e) { }
    btn.disabled = false;
  }
  function fill() {
    const m = $('#s-msg'); if (!py) { m.textContent = 'Сначала запустите Python и выполните ячейки.'; m.className = 'k msg-bad'; return; }
    const o = JSON.parse(py.runPython('_export()')); let n = 0; fields().forEach(f => { const k = f.dataset.g + '_' + f.dataset.a; if (f.tagName === 'INPUT' && o[k] != null) { f.value = ru(+o[k].toFixed(4)); n++; } }); save(); m.textContent = 'Подставлено значений: ' + n + '. Ответы из списков выберите сами.'; m.className = 'k msg-ok';
  }

  document.addEventListener('DOMContentLoaded', () => {
    wireText(); $('#py-start').onclick = startPy; $('#dl-x').onclick = download; $('#fill').onclick = fill; $('#send').onclick = submit;
    $('#p-go').onclick = () => { const e = $('#p-email').value.trim().toLowerCase(), c = $('#p-code').value.trim().toUpperCase(); if (!/^[^\s@]+@almau\.edu\.kz$/.test(e) || c.length < 4) return msg('Введите e-mail @almau.edu.kz и код доступа.', true); start(e, c); };
    $('#p-code').addEventListener('keydown', e => { if (e.key === 'Enter') $('#p-go').click(); });
    try { const u = JSON.parse(sessionStorage.getItem('stat1u') || 'null'); if (u) { $('#p-email').value = u.email; $('#p-code').value = u.code; start(u.email, u.code); } } catch (e) { }
  });
})();
