/* Практическое задание M4: вход по коду, данные варианта с сервера, Python (Pyodide), отправка на проверку.
   Здесь нет ответов, ключей и способа построения вариантов: всё это на сервере (Google Apps Script). */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const cfg = window.STAT1 || {}, PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), ru = v => String(v).replace('.', ',');
  const DEC = ['отклоняется', 'не отклоняется'];
  const F = {
    t2: [['Доли и шансы', [['p1', 'Доля растущих среди городов'], ['p0', 'Доля растущих среди сельских районов'], ['o1', 'Шансы роста у городов'], ['or', 'Отношение шансов OR']]], ['Интервал и вывод', [['lo', '95% ДИ для OR: нижняя граница'], ['hi', '95% ДИ для OR: верхняя граница'], ['dec', 'H₀: OR = 1', DEC]]]],
    t3: [['Коэффициенты', [['or', 'OR города при прочих равных'], ['lo', '95% ДИ: нижняя граница'], ['hi', '95% ДИ: верхняя граница'], ['pch', 'p-значение для доли детей'], ['nsig', 'Сколько из трёх факторов значимы']]], ['Модель и прогноз', [['lr', 'Статистика LR'], ['r2', 'R² Макфаддена'], ['z', 'Логит z для указанного района'], ['ph', 'Вероятность роста p']]]],
    t4: [['Матрица ошибок', [['tn', 'TN'], ['fp', 'FP'], ['fn', 'FN'], ['tp', 'TP']]], ['Метрики', [['acc', 'Accuracy'], ['prec', 'Precision'], ['rec', 'Recall'], ['f1', 'F1'], ['maj', 'Accuracy правила большинства']]]],
    t5: [['ROC-кривая', [['auc', 'AUC'], ['tpr', 'TPR при указанном пороге'], ['fpr', 'FPR при указанном пороге']]], ['Цена ошибок', [['best', 'Самый дешёвый порог'], ['cost', 'Цена ошибок при нём'], ['ft', 'Порог по формуле 1 / (1 + c)']]]],
    t6: [['Обучение и тест, порог 0,5', [['acctr', 'Accuracy на обучающей'], ['gap', 'Разрыв: обучающая − тестовая, п. п.'], ['over', 'Обучающая завышает больше чем на 3 п. п.?', ['да', 'нет']]]], ['Тестовая, другой порог', [['reca', 'Recall'], ['preca', 'Precision']]]]
  };
  const CELL = {
    c2: ['# train — 120 районов: район, y, town, children, pop, log2pop.\n# Запишите в ANS: t2_p1, t2_p0, t2_o1, t2_or, t2_lo, t2_hi\n\n', 'Подсказка.\nt = pd.crosstab(train["town"], train["y"]).\na = t.loc[1, 1]; b = t.loc[1, 0]; c = t.loc[0, 1]; d = t.loc[0, 0].\nДальше — формулы над таблицей; np.log, np.exp, np.sqrt.'],
    c3: ['# B — коэффициенты, SE — их ошибки, L и L0 — логарифмы правдоподобия.\n# Порядок в B и SE: 0 — константа, 1 — город, 2 — дети, 3 — log2pop. x0 — район для прогноза.\n# Запишите в ANS: t3_or, t3_lo, t3_hi, t3_pch, t3_nsig, t3_lr, t3_r2, t3_z, t3_ph\n\n', 'Подсказка.\nПроверьте готовые числа: m = smf.logit("y ~ town + children + log2pop", train).fit(); print(m.summary()).\np-значение: 2 * stats.norm.sf(abs(B[2] / SE[2])).\nx0["town"], x0["children"], x0["log2pop"] — факторы района. p = 1 / (1 + np.exp(-z)).'],
    c4: ['# test — 108 других районов, столбцы те же, что в train. Коэффициенты B — из задания 3.\n# Запишите в ANS: t4_tn, t4_fp, t4_fn, t4_tp, t4_acc, t4_prec, t4_rec, t4_f1, t4_maj\n\n', 'Подсказка.\nz = B[0] + B[1]*test["town"] + B[2]*test["children"] + B[3]*test["log2pop"]; p = 1 / (1 + np.exp(-z)).\npred = (p >= 0.5).astype(int); metrics.confusion_matrix(test["y"], pred).ravel() даёт TN, FP, FN, TP.\nmetrics.precision_score, recall_score, f1_score.'],
    c5: ['# d5 — 20 клиентов: клиент, p, y (1 — не вернул). C — цена пропуска, t0 — порог для TPR и FPR.\n# Запишите в ANS: t5_auc, t5_tpr, t5_fpr, t5_best, t5_cost, t5_ft\n\n', 'Подсказка.\nAUC: metrics.roc_auc_score(d5["y"], d5["p"]).\nЦикл: for t in np.arange(1, 10) / 10 — посчитайте FP, FN и цену FP + C * FN, выберите наименьшую.'],
    c6: ['# train, test, B — как раньше. alt — другой порог.\n# Запишите в ANS: t6_acctr, t6_gap, t6_reca, t6_preca\n\n', 'Подсказка.\nПосчитайте вероятности для train так же, как для test в задании 4. Accuracy: metrics.accuracy_score(факт, прогноз).\nРазрыв: (accuracy обучающей − accuracy тестовой) * 100.\nДля второго порога замените 0.5 на alt.']
  };
  const SETUP = 'import json, math, ast, io, base64\nimport numpy as np, pandas as pd\nimport matplotlib\nmatplotlib.use("agg")\nimport matplotlib.pyplot as plt\nimport warnings\nwarnings.filterwarnings("ignore")\nfrom scipy import stats\nimport statsmodels.formula.api as smf\nfrom sklearn import metrics\n_v = json.loads(_J)\n_c = ["район", "y", "town", "children", "pop", "log2pop"]\ntrain = pd.DataFrame(_v["train"], columns=_c); test = pd.DataFrame(_v["test"], columns=_c)\nB, SE, L, L0 = _v["model"]["b"], _v["model"]["se"], _v["model"]["L"], _v["model"]["L0"]\nx0 = dict(zip(["район", "town", "children", "pop", "log2pop"], _v["pick"]))\nd5 = pd.DataFrame(_v["t5"]["rows"], columns=["p", "y"]); d5.insert(0, "клиент", range(1, len(d5) + 1))\nC, t0, alt = _v["t5"]["c"], _v["t5"]["t"], _v["alt"]\nANS = {}\ndef _run(code):\n    tree = ast.parse(code); last = None\n    if tree.body and isinstance(tree.body[-1], ast.Expr): last = ast.Expression(tree.body.pop().value)\n    exec(compile(tree, "<cell>", "exec"), globals())\n    if last is not None:\n        v = eval(compile(last, "<cell>", "eval"), globals())\n        if v is not None: print(v.to_string() if hasattr(v, "to_string") else v)\ndef _figs():\n    out = []\n    for n in plt.get_fignums():\n        b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=110, bbox_inches="tight"); out.append(base64.b64encode(b.getvalue()).decode())\n    plt.close("all"); return json.dumps(out)\ndef _export():\n    o = {}\n    for k, v in ANS.items():\n        try:\n            f = float(v)\n            if f == f: o[k] = f\n        except Exception: pass\n    return json.dumps(o)\n';

  /* проверка, что число получено расчётом: код повторяется на таблицах с другими числами */
  const AUDIT = "import contextlib as _ctx, random as _rnd\nclass _Ans(dict):\n    def __init__(s, *a, **k):\n        dict.__init__(s); s.touched = set(); s.update(*a, **k)\n    def __setitem__(s, k, v):\n        s.touched.add(k); dict.__setitem__(s, k, v)\n    def update(s, *a, **k):\n        for q, v in dict(*a, **k).items(): s[q] = v\n    def setdefault(s, k, v=None):\n        if k not in s: s[k] = v\n        return s[k]\n    def __ior__(s, o):\n        s.update(o); return s\ndef _ans(g):\n    a = g.get(\"ANS\")\n    if not isinstance(a, _Ans): a = _Ans(a if isinstance(a, dict) else {}); g[\"ANS\"] = a\n    return a\ndef _val(v):\n    if v is None or v is Ellipsis: return None\n    if isinstance(v, str): return v.strip() or None\n    try:\n        f = float(v); return f if f == f and abs(f) != float(\"inf\") else None\n    except Exception: return None\ndef _same(a, b):\n    if isinstance(a, str) or isinstance(b, str): return a == b\n    return abs(a - b) <= 1e-9 * max(abs(a), abs(b))\ndef _literal(code, key):\n    hit = False\n    try: tree = ast.parse(code)\n    except Exception: return False\n    for n in ast.walk(tree):\n        if isinstance(n, ast.Assign):\n            for t in n.targets:\n                if isinstance(t, ast.Subscript) and isinstance(t.slice, ast.Constant) and t.slice.value == key:\n                    hit = not any(isinstance(x, ast.Name) and x.id not in (\"float\", \"int\", \"round\", \"str\") for x in ast.walk(n.value))\n    return hit\n_SH = None\n_SOFT = set()\ndef _before():\n    _ans(globals()).touched.clear()\ndef _audit(code, ok=True):\n    global _SH\n    if _SH is None: _SH = [_make_shadow(i) for i in range(3)]\n    main = _ans(globals()); keys = set(main.touched) if ok else set(); got = {k: [] for k in keys}\n    for g in _SH:\n        a = _ans(g); a.touched.clear()\n        try:\n            with _ctx.redirect_stdout(io.StringIO()), _ctx.redirect_stderr(io.StringIO()): exec(compile(ast.parse(code), \"<cell>\", \"exec\"), g)\n        except BaseException: pass\n        plt.close(\"all\"); a = _ans(g)\n        for k in keys:\n            if k in a.touched and _val(a[k]) is not None: got[k].append(_val(a[k]))\n    res = {\"ok\": {}, \"bad\": {}}\n    for k in keys:\n        v = _val(main[k])\n        if v is None: continue\n        s = got[k]\n        res[\"ok\" if (any(not _same(v, x) for x in s) or (not s or k in _SOFT) and not _literal(code, k)) else \"bad\"][str(k)] = v\n    return json.dumps(res)\ndef _nz(R, a, s=.1): return [round(float(v) * float(np.exp(R.normal(0, s))) + float(R.normal(0, s * .1)), 3) for v in a]\ndef _make_shadow(i):\n    # те же переменные, но с другими числами: настоящий расчёт даст другой ответ, вписанное число не изменится\n    g = {\"__name__\": \"__main__\", \"_J\": json.dumps(_mut(json.loads(_J), i, np.random.default_rng(100 + i)))}\n    exec(_SRC, g); g[\"ANS\"] = _Ans(); return g\ndef _mut(v, i, R):\n    def smp(a, n):\n        o = [list(a[j]) for j in R.choice(len(a), n, replace=False)]\n        for q in o:\n            if R.random() < .14: q[1] = 1 - q[1]\n            q[3] = round(q[3] * float(np.exp(R.normal(0, .05))), 1); q[4] = round(q[4] * float(np.exp(R.normal(0, .15))), 1); q[5] = round(math.log2(max(q[4], .5)), 3)\n        return o\n    v[\"train\"], v[\"test\"] = smp(v[\"train\"], 105 - 4 * i), smp(v[\"test\"], 95 - 5 * i)\n    m = v[\"model\"]; k = [(1, 1, 1, 1), (1, 3, .2, 1), (1, .1, .1, .1)][i]; m[\"b\"] = [round(b * (1 + .04 * (i + 1)), 4) for b in m[\"b\"]]; m[\"se\"] = [round(abs(b) / (4 * w), 4) for b, w in zip(m[\"b\"], [1, 1.0, [1, .2, .1][i], [1, .3, .1][i]])]; m[\"L\"] = round(m[\"L\"] * 1.1 - i, 4); m[\"L0\"] = round(m[\"L0\"] * 1.05 - i, 4)\n    p = v[\"pick\"]; v[\"pick\"] = [p[0], 1 - p[1], round(p[2] * 1.07 + i, 1), round(p[3] * (1.1 + .1 * i), 1), round(math.log2(p[3] * (1.1 + .1 * i)), 3)]\n    t = v[\"t5\"]; ps = R.permutation(np.arange(3, 98))[:len(t[\"rows\"])] / 100; t[\"rows\"] = [[float(z), q[1]] for z, q in zip(ps, t[\"rows\"])]; ys = [q[1] for q in t[\"rows\"]]; t[\"rows\"][ys.index(1)][1] = 0\n    t[\"c\"] = [t[\"c\"] + 2, 1, t[\"c\"] + 9][i]; t[\"t\"] = round((t[\"t\"] * 10 + 1 + i) % 7 / 10 + .2, 1); v[\"alt\"] = [.2, .7, .3][i] if v[\"alt\"] != [.2, .7, .3][i] else .6\n    return v\n";

  let user = null, V = null, py = null, sent = false; const typing = { typed: 0, blocked: 0, code: 0 }; let clip = null;
  const msg = (t, bad) => { const m = $('#p-msg'); m.textContent = t; m.className = 'k ' + (bad ? 'msg-bad' : 'msg-ok'); };
  const post = async body => {
    if (window.STAT1_LOCAL) return window.STAT1_LOCAL(body);
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '')) throw new Error('Сервер заданий не подключён');
    const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }), t = await r.text();
    let j; try { j = JSON.parse(t); } catch (e) { throw new Error('сервер вернул не ответ, а страницу Google'); }
    if (j && j.msg === 'Неизвестное действие.' && body.action !== 'ctl') return { ok: false, msg: 'Приём заданий M4 ещё не открыт. Попробуйте позже.' };
    return j;
  };

  /* ---------- вход ---------- */
  async function start(email, code) {
    $('#p-go').disabled = true; msg('Проверяем…');
    try { const j = await post({ action: 'm4start', email, code }); if (!j.ok) msg(j.msg || 'Не удалось войти.', true); else { user = { email, code }; try { sessionStorage.setItem('stat1u', JSON.stringify(user)); } catch (e) { } show(j); } }
    catch (e) { msg('Ошибка: ' + e.message, true); }
    $('#p-go').disabled = false;
  }
  function show(j) {
    V = j.variant; msg('Здравствуйте, ' + (j.name || '') + '! Вариант назначен.'); $('#variant').hidden = false;
    $('#variant').innerHTML = [['Вариант', '№ ' + V.no], ['Попыток', j.attempts + ' из ' + (j.attempts + j.attemptsLeft)], ['Лучший результат', j.best == null ? '—' : ru(j.best) + ' / 100']].map(t => `<div class="mt"><span>${t[0]}</span><b style="font-size:16px">${t[1]}</b></div>`).join('');
    $$('[data-v]').forEach(e => { e.textContent = { pick: V.pick[0], c: V.t5.c + (V.t5.c < 5 ? ' раза' : ' раз'), t: ru(V.t5.t), alt: ru(V.alt) }[e.dataset.v]; });
    $('#work').hidden = false; $('#login-form').style.display = 'none'; left(j.attemptsLeft); build(); initGuard(); restore(); setOpen(false); count();
  }
  let rest = 0; const left = n => { rest = n; $('#att').textContent = 'Осталось попыток: ' + n; $('#py-start').disabled = !!py || n <= 0; };

  /* ---------- данные и поля ---------- */
  function tables() { // лист Excel: [имя, строки]
    const H = ['Район', 'y: население выросло', 'город (1) или село (0)', 'дети 0–14 лет, %', 'численность, тыс. чел.', 'log₂ численности'], m = V.model, N = ['Константа', 'Город', 'Доля детей, на 1 п. п.', 'log₂ численности'];
    return [
      ['Обучающая', [H].concat(V.train), 'Обучающая выборка: 120 районов', '2'],
      ['Тестовая', [H].concat(V.test), 'Тестовая выборка: 108 районов', '4'],
      ['Модель', [['Коэффициент', 'b', 'SE']].concat(N.map((n, i) => [n, m.b[i], m.se[i]]), [['ln L модели', m.L, ''], ['ln L₀ модели без факторов', m.L0, '']]), 'Готовая модель по обучающей выборке', '3', 1],
      ['Прогноз', [['Район', H[2], H[3], H[4], H[5]], V.pick], 'Район для прогноза', '3', 1],
      ['Банк', [['Клиент', 'p: вероятность невозврата', 'y: не вернул']].concat(V.t5.rows.map((q, i) => [i + 1, q[0], q[1]])), '20 клиентов', '5']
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
  const dk = () => 'stat1_m4_' + user.email + '_' + V.no;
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
    guard = G.create({ module: 'm4', post, user: () => user, attempt: () => 4 - rest, onClose: () => { setOpen(false); submit(true); }, onStale: () => { setOpen(false); G.dialog('Работа открыта в другом окне', '<p>Эта страница остановлена: работа продолжается там, где вы начали её позже.</p>', [['Понятно', 1]]); } });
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
      await guard.flush(); const j = await post({ action: 'm4submit', email: user.email, code: user.code, answers: a }); if (!j.ok) { say(j.msg || 'Не удалось отправить.', 'msg-bad'); again(); return; }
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
    const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx(sh)); a.download = 'M4_variant_' + V.no + '.xlsx'; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Python ---------- */
  const st = t => { $('#py-status').textContent = t; };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('не удалось загрузить ' + src)); document.head.appendChild(s); });
  async function startPy() {
    const b = $('#py-start'); b.disabled = true;
    try { st('Загружаем Python…'); await script(PYODIDE + 'pyodide.js'); py = await loadPyodide({ indexURL: PYODIDE }); st('Загружаем pandas, statsmodels и scikit-learn…'); await py.loadPackage(['numpy', 'pandas', 'matplotlib', 'scipy', 'statsmodels', 'scikit-learn']); py.globals.set('_J', JSON.stringify(V)); await py.runPythonAsync(SETUP); py.globals.set('_SRC', SETUP.split('\nANS = {}')[0]); await py.runPythonAsync(AUDIT); ready(); st('Python готов. Прочитайте правила и нажмите «Начать работу».'); }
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
