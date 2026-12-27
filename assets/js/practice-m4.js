/* Практическое задание M4: вход по коду, данные варианта с сервера, Excel или Python (Pyodide), отправка на проверку.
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
    c2: ['# train — 120 районов: район, y, town, children, pop, log2pop.\n# Запишите в ANS: t2_p1, t2_p0, t2_o1, t2_or, t2_lo, t2_hi\n\n', 'Подсказка 1 — Python.\nt = pd.crosstab(train["town"], train["y"]).\na = t.loc[1, 1]; b = t.loc[1, 0]; c = t.loc[0, 1]; d = t.loc[0, 0].\nДальше — формулы над таблицей; np.log, np.exp, np.sqrt.', 'Подсказка 2 — Excel.\nСЧЁТЕСЛИМН(город; 1; рост; 1) и ещё три таких счёта дают a, b, c, d.\nГраницы: EXP(LN(OR) − 1,96·SE) и EXP(LN(OR) + 1,96·SE).'],
    c3: ['# B — коэффициенты, SE — их ошибки, L и L0 — логарифмы правдоподобия.\n# Порядок в B и SE: 0 — константа, 1 — город, 2 — дети, 3 — log2pop. x0 — район для прогноза.\n# Запишите в ANS: t3_or, t3_lo, t3_hi, t3_pch, t3_nsig, t3_lr, t3_r2, t3_z, t3_ph\n\n', 'Подсказка 1 — Python.\nПроверьте готовые числа: m = smf.logit("y ~ town + children + log2pop", train).fit(); print(m.summary()).\np-значение: 2 * stats.norm.sf(abs(B[2] / SE[2])).\nx0["town"], x0["children"], x0["log2pop"] — факторы района. p = 1 / (1 + np.exp(-z)).', 'Подсказка 2 — Excel.\np-значение: 2 * (1 − НОРМ.СТ.РАСП(ABS(b / SE); ИСТИНА)).\nВероятность: 1 / (1 + EXP(−z)). Ничего, кроме готовых коэффициентов, для задания не нужно.'],
    c4: ['# test — 108 других районов, столбцы те же, что в train. Коэффициенты B — из задания 3.\n# Запишите в ANS: t4_tn, t4_fp, t4_fn, t4_tp, t4_acc, t4_prec, t4_rec, t4_f1, t4_maj\n\n', 'Подсказка 1 — Python.\nz = B[0] + B[1]*test["town"] + B[2]*test["children"] + B[3]*test["log2pop"]; p = 1 / (1 + np.exp(-z)).\npred = (p >= 0.5).astype(int); metrics.confusion_matrix(test["y"], pred).ravel() даёт TN, FP, FN, TP.\nmetrics.precision_score, recall_score, f1_score.', 'Подсказка 2 — Excel.\nВ соседних столбцах посчитайте z, p и прогноз: ЕСЛИ(p >= 0,5; 1; 0). Коэффициенты закрепите знаком $.\nМатрица: СЧЁТЕСЛИМН(факт; 1; прогноз; 1) — это TP, и так далее.'],
    c5: ['# d5 — 20 клиентов: клиент, p, y (1 — не вернул). C — цена пропуска, t0 — порог для TPR и FPR.\n# Запишите в ANS: t5_auc, t5_tpr, t5_fpr, t5_best, t5_cost, t5_ft\n\n', 'Подсказка 1 — Python.\nAUC: metrics.roc_auc_score(d5["y"], d5["p"]).\nЦикл: for t in np.arange(1, 10) / 10 — посчитайте FP, FN и цену FP + C * FN, выберите наименьшую.', 'Подсказка 2 — Excel.\nAUC: для каждого должника посчитайте, сколько вернувших имеют меньшую p: СЧЁТЕСЛИМН(y; 0; p; "<" & его p). Сумму разделите на 8 · 12.\nЦена: СЧЁТЕСЛИМН(y; 0; p; ">=" & порог) + c · СЧЁТЕСЛИМН(y; 1; p; "<" & порог).'],
    c6: ['# train, test, B — как раньше. alt — другой порог.\n# Запишите в ANS: t6_acctr, t6_gap, t6_reca, t6_preca\n\n', 'Подсказка 1 — Python.\nПосчитайте вероятности для train так же, как для test в задании 4. Accuracy: metrics.accuracy_score(факт, прогноз).\nРазрыв: (accuracy обучающей − accuracy тестовой) * 100.\nДля второго порога замените 0.5 на alt.', 'Подсказка 2 — Excel.\nСкопируйте столбцы z, p и прогноз на лист с обучающей выборкой.\nПорог держите в отдельной ячейке: тогда для второго порога достаточно изменить одно число.']
  };
  const SETUP = 'import json, math, ast, io, base64\nimport numpy as np, pandas as pd\nimport matplotlib\nmatplotlib.use("agg")\nimport matplotlib.pyplot as plt\nimport warnings\nwarnings.filterwarnings("ignore")\nfrom scipy import stats\nimport statsmodels.formula.api as smf\nfrom sklearn import metrics\n_v = json.loads(_J)\n_c = ["район", "y", "town", "children", "pop", "log2pop"]\ntrain = pd.DataFrame(_v["train"], columns=_c); test = pd.DataFrame(_v["test"], columns=_c)\nB, SE, L, L0 = _v["model"]["b"], _v["model"]["se"], _v["model"]["L"], _v["model"]["L0"]\nx0 = dict(zip(["район", "town", "children", "pop", "log2pop"], _v["pick"]))\nd5 = pd.DataFrame(_v["t5"]["rows"], columns=["p", "y"]); d5.insert(0, "клиент", range(1, len(d5) + 1))\nC, t0, alt = _v["t5"]["c"], _v["t5"]["t"], _v["alt"]\nANS = {}\ndef _run(code):\n    tree = ast.parse(code); last = None\n    if tree.body and isinstance(tree.body[-1], ast.Expr): last = ast.Expression(tree.body.pop().value)\n    exec(compile(tree, "<cell>", "exec"), globals())\n    if last is not None:\n        v = eval(compile(last, "<cell>", "eval"), globals())\n        if v is not None: print(v.to_string() if hasattr(v, "to_string") else v)\ndef _figs():\n    out = []\n    for n in plt.get_fignums():\n        b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=110, bbox_inches="tight"); out.append(base64.b64encode(b.getvalue()).decode())\n    plt.close("all"); return json.dumps(out)\ndef _export():\n    o = {}\n    for k, v in ANS.items():\n        try:\n            f = float(v)\n            if f == f: o[k] = f\n        except Exception: pass\n    return json.dumps(o)\n';

  let user = null, V = null, py = null, sent = false; const typing = { typed: 0, blocked: 0, code: 0 }; let clip = null;
  const msg = (t, bad) => { const m = $('#p-msg'); m.textContent = t; m.className = 'k ' + (bad ? 'msg-bad' : 'msg-ok'); };
  const post = async body => {
    if (window.STAT1_LOCAL) return window.STAT1_LOCAL(body);
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '')) throw new Error('Сервер заданий не подключён');
    const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }), t = await r.text();
    let j; try { j = JSON.parse(t); } catch (e) { throw new Error('сервер вернул не ответ, а страницу Google'); }
    if (j && j.msg === 'Неизвестное действие.') return { ok: false, msg: 'Приём заданий M4 ещё не открыт. Попробуйте позже.' };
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
    $('#work').hidden = false; $('#login-form').style.display = 'none'; left(j.attemptsLeft); build(); restore(); count();
  }
  const left = n => { $('#att').textContent = 'Осталось попыток: ' + n; $('#send').disabled = n <= 0; };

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
    $$('.agrid').forEach(h => { const g = h.dataset.g; h.innerHTML = F[g].map(f => `<fieldset><legend>${f[0]}</legend>${f[1].map(a => `<label>${a[1]}${a[2] ? `<select data-g="${g}" data-a="${a[0]}">${opt(a[2])}</select>` : `<input data-g="${g}" data-a="${a[0]}" type="text" inputmode="text" autocomplete="off">`}</label>`).join('')}</fieldset>`).join(''); });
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
  const dk = () => 'stat1_m4_' + user.email + '_' + V.no;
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
    try { const j = await post({ action: 'm4submit', email: user.email, code: user.code, answers: collect() }); if (!j.ok) { say(j.msg || 'Не удалось отправить.', 'msg-bad'); $('#send').disabled = false; return; } say('Принято. Попытка ' + j.attempt + '.', 'msg-ok'); result(j); left(j.attemptsLeft); }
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
    const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx(sh)); a.download = 'M4_variant_' + V.no + '.xlsx'; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Python ---------- */
  const st = t => { $('#py-status').textContent = t; };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('не удалось загрузить ' + src)); document.head.appendChild(s); });
  async function startPy() {
    const b = $('#py-start'); b.disabled = true;
    try { st('Загружаем Python…'); await script(PYODIDE + 'pyodide.js'); py = await loadPyodide({ indexURL: PYODIDE }); st('Загружаем pandas, statsmodels и scikit-learn…'); await py.loadPackage(['numpy', 'pandas', 'matplotlib', 'scipy', 'statsmodels', 'scikit-learn']); py.globals.set('_J', JSON.stringify(V)); await py.runPythonAsync(SETUP); st('Python готов. Пишите код в ячейках заданий.'); $$('.run').forEach(x => { x.disabled = false; }); }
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
