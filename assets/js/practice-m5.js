/* Практическое задание M5: вход по коду, данные варианта с сервера, Excel или Python (Pyodide), отправка на проверку.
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
        "Подсказка 1 — Python.\nГоды: Y = df.groupby(\"year\")[\"y\"].sum(); первый и последний — Y.iloc[0], Y.iloc[-1].\nСредний темп: (Y.iloc[-1] / Y.iloc[0]) ** (1 / 11).\nКвартал с t = 45 — это df[\"y\"].iloc[44]; предыдущий — iloc[43], год назад — iloc[40].",
        "Подсказка 2 — Excel.\nГодовой объём: СУММЕСЛИ(год; 2015; объём), год подставьте свой.\nСредний темп роста: СТЕПЕНЬ(Yₙ/Y₁; 1/11)."
    ],
    "c3": [
        "# tr — обучающая часть: первые 40 строк df. qd — номер квартала для скользящей средней.\n# Запишите в ANS: t3_ma, t3_s1, t3_s2, t3_s3, t3_s4, t3_g, t3_des, t3_r4\n\n",
        "Подсказка 1 — Python.\nmod = seasonal_decompose(tr[\"y\"], model=\"multiplicative\", period=4). mod.trend — скользящая средняя, mod.seasonal — индексы. В Python счёт с нуля: квартал qd стоит на месте qd - 1.\nТренд: b, a = np.polyfit(tr[\"t\"], np.log(tr[\"y\"] / mod.seasonal), 1).\nr₄: d = np.log(tr[\"y\"]).diff().dropna(); acf(d, nlags=4)[4].",
        "Подсказка 2 — Excel.\nСкользящая средняя начинается с третьего квартала: =(B3/2+СУММ(B4:B6)+B7/2)/4, номера ячеек подставьте свои.\nИндексы: СРЗНАЧЕСЛИ по номеру квартала, затем умножить на 4 / сумма.\nНаклон: НАКЛОН(ln(y/S); t). r₄: числитель — СУММПРОИЗВ двух сдвинутых на 4 строки столбцов отклонений, знаменатель — КВАДРОТКЛ."
    ],
    "c4": [
        "# te — тестовая часть: последние 8 строк df. Индексы, a и b — из задания 3.\n# Запишите в ANS: t4_k, t4_f8, t4_msn, t4_msg, t4_mts, t4_rmse, t4_mase\n\n",
        "Подсказка 1 — Python.\nlast = tr[\"y\"].values[-4:]; K = last.sum() / tr[\"y\"].values[-8:-4].sum().\nНаивный: np.tile(last, 2). С ростом: np.r_[last * K, last * K**2].\nMAPE: np.mean(np.abs(te[\"y\"].values - p) / te[\"y\"].values) * 100.\nЗнаменатель MASE: tr[\"y\"].diff(4).abs().mean().",
        "Подсказка 2 — Excel.\nРядом с фактом теста сделайте три столбца прогнозов и три столбца ABS(факт − прогноз) / факт.\nТренд и сезонность: EXP(a + b * t) * индекс, a = ОТРЕЗОК, b = НАКЛОН.\nRMSE: КОРЕНЬ(СУММКВРАЗН(факт; прогноз) / 8)."
    ],
    "c5": [
        "# sar — коэффициенты: sar.b, sar.se. p_adf, p_adf2, p_lb — p-значения критериев.\n# fc — прогноз для теста: t, m, se. h — номер квартала теста (от 1 до 8), te — факт.\n# Запишите в ANS: t5_pma, t5_f, t5_lo, t5_hi, t5_inn\n\n",
        "Подсказка 1 — Python.\np-значение: 2 * stats.norm.sf(abs(b / se)).\nГраницы: np.exp(fc[\"m\"] - 1.96 * fc[\"se\"]) и так же с плюсом.\nСколько внутри: ((te[\"y\"].values >= lo) & (te[\"y\"].values <= hi)).sum().",
        "Подсказка 2 — Excel.\np-значение: 2 * (1 − НОРМ.СТ.РАСП(ABS(b / SE); ИСТИНА)).\nПрогноз: EXP(m). Рядом с фактом поставьте обе границы и проверьте: ЕСЛИ(И(факт >= нижняя; факт <= верхняя); 1; 0)."
    ],
    "c6": [
        "# df[\"real\"] — объём в ценах 2010 года. fut — прогноз ln y на следующий год, четыре квартала.\n# Запишите в ANS: t6_gr, t6_pr, t6_fy, t6_gy\n\n",
        "Подсказка 1 — Python.\nСредний темп в ценах 2010 года считается так же, как в задании 2, только по столбцу real.\nГодовой прогноз: np.exp(fut).sum().",
        "Подсказка 2 — Excel.\nСложите четыре значения EXP(m). Складывать сами m нельзя: сумма логарифмов — это логарифм произведения."
    ]
};
  const SETUP = 'import json, math, ast, io, base64\nimport numpy as np, pandas as pd\nimport matplotlib\nmatplotlib.use("agg")\nimport matplotlib.pyplot as plt\nimport warnings\nwarnings.filterwarnings("ignore")\nfrom scipy import stats\nfrom statsmodels.tsa.seasonal import seasonal_decompose\nfrom statsmodels.tsa.stattools import acf\n_v = json.loads(_J)\ndf = pd.DataFrame({"t": range(1, 49), "year": [_v["y0"] + i // 4 for i in range(48)], "q": [i % 4 + 1 for i in range(48)], "part": ["обучение"] * 40 + ["тест"] * 8, "y": _v["y"], "real": _v["x"]})\ntr, te = df.iloc[:40], df.iloc[40:]\nsar = pd.DataFrame({"b": _v["sar"]["b"], "se": _v["sar"]["se"]}, index=["MA(1)", "SMA(1)"])\np_adf, p_adf2, p_lb = _v["sar"]["adf"][0], _v["sar"]["adf"][1], _v["sar"]["lb"]\nfc = pd.DataFrame({"t": range(41, 49), "m": _v["sar"]["mu"], "se": _v["sar"]["s"]})\nfut = np.array(_v["fut"]); qd, h = _v["qd"], _v["h"]\nANS = {}\ndef _run(code):\n    tree = ast.parse(code); last = None\n    if tree.body and isinstance(tree.body[-1], ast.Expr): last = ast.Expression(tree.body.pop().value)\n    exec(compile(tree, "<cell>", "exec"), globals())\n    if last is not None:\n        v = eval(compile(last, "<cell>", "eval"), globals())\n        if v is not None: print(v.to_string() if hasattr(v, "to_string") else v)\ndef _figs():\n    out = []\n    for n in plt.get_fignums():\n        b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=110, bbox_inches="tight"); out.append(base64.b64encode(b.getvalue()).decode())\n    plt.close("all"); return json.dumps(out)\ndef _export():\n    o = {}\n    for k, v in ANS.items():\n        try:\n            f = float(v)\n            if f == f: o[k] = f\n        except Exception: pass\n    return json.dumps(o)\n';

  let user = null, V = null, py = null, sent = false; const typing = { typed: 0, blocked: 0, code: 0 }; let clip = null;
  const msg = (t, bad) => { const m = $('#p-msg'); m.textContent = t; m.className = 'k ' + (bad ? 'msg-bad' : 'msg-ok'); };
  const post = async body => {
    if (window.STAT1_LOCAL) return window.STAT1_LOCAL(body);
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '')) throw new Error('Сервер заданий не подключён');
    const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }), t = await r.text();
    let j; try { j = JSON.parse(t); } catch (e) { throw new Error('сервер вернул не ответ, а страницу Google'); }
    if (j && j.msg === 'Неизвестное действие.') return { ok: false, msg: 'Приём заданий M5 ещё не открыт. Попробуйте позже.' };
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
    $('#work').hidden = false; $('#login-form').style.display = 'none'; left(j.attemptsLeft); build(); restore(); count();
  }
  const left = n => { $('#att').textContent = 'Осталось попыток: ' + n; $('#send').disabled = n <= 0; };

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
  const dk = () => 'stat1_m5_' + user.email + '_' + V.no;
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
    try { const j = await post({ action: 'm5submit', email: user.email, code: user.code, answers: collect() }); if (!j.ok) { say(j.msg || 'Не удалось отправить.', 'msg-bad'); $('#send').disabled = false; return; } say('Принято. Попытка ' + j.attempt + '.', 'msg-ok'); result(j); left(j.attemptsLeft); }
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
    const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx(sh)); a.download = 'M5_variant_' + V.no + '.xlsx'; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Python ---------- */
  const st = t => { $('#py-status').textContent = t; };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('не удалось загрузить ' + src)); document.head.appendChild(s); });
  async function startPy() {
    const b = $('#py-start'); b.disabled = true;
    try { st('Загружаем Python…'); await script(PYODIDE + 'pyodide.js'); py = await loadPyodide({ indexURL: PYODIDE }); st('Загружаем pandas и statsmodels…'); await py.loadPackage(['numpy', 'pandas', 'matplotlib', 'scipy', 'statsmodels']); py.globals.set('_J', JSON.stringify(V)); await py.runPythonAsync(SETUP); st('Python готов. Пишите код в ячейках заданий.'); $$('.run').forEach(x => { x.disabled = false; }); }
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
