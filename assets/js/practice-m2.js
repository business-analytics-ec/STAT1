/* Практическое задание M2: вход по коду, данные варианта с сервера, Excel или Python (Pyodide), отправка на проверку.
   Здесь нет ответов, ключей и способа построения вариантов: всё это на сервере (Google Apps Script). */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const cfg = window.STAT1 || {}, PYODIDE = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), ru = v => String(v).replace('.', ',');
  const DEC = ['отклоняется', 'не отклоняется'];
  const F = {
    t2: [['Оценка средней', [['mean', 'Выборочная средняя'], ['sd', 'Стандартное отклонение s'], ['se', 'Стандартная ошибка SE'], ['tcrit', 'Критическое t']]], ['Интервал 95%', [['lo', 'Нижняя граница'], ['hi', 'Верхняя граница']]]],
    t3: [['а) Среднее время', [['mean', 'Выборочная средняя'], ['sd', 'Стандартное отклонение s'], ['t', 'Статистика t'], ['p', 'p-значение'], ['dec', 'H₀', DEC]]], ['б) Доля жалоб', [['phat', 'Доля в выборке, %'], ['z', 'Статистика z'], ['pz', 'p-значение'], ['decz', 'H₀', DEC]]]],
    t4: [['а) Средний чек, B − A', [['diff', 'Разность средних'], ['t', 'Статистика t'], ['df', 'Степени свободы df'], ['p', 'p-значение'], ['dec', 'H₀', DEC]]], ['б) Тренинг, после − до', [['dbar', 'Средняя разность'], ['tp', 'Статистика t'], ['pp', 'p-значение'], ['decp', 'H₀', DEC]]]],
    t5: [['Таблица ANOVA', [['ssb', 'SS между группами'], ['ssw', 'SS внутри групп'], ['F', 'F'], ['p', 'p-значение']]], ['Вывод', [['eta', 'Размер эффекта η²'], ['dec', 'H₀', DEC], ['pairs', 'Значимо различных пар']]]],
    t6: [['Таблица ANOVA', [['Fa', 'F канала'], ['Fb', 'F типа клиента'], ['Fab', 'F взаимодействия'], ['pab', 'p взаимодействия']]], ['Вывод', [['type', 'Взаимодействие', ['не выявлено', 'порядковое', 'беспорядочное']]]]]
  };
  const CELL = {
    c2: ['# s2 — выборка из 30 районов (столбцы: район, регион, значение); N — число районов в совокупности.\n# Запишите в ANS: t2_mean, t2_sd, t2_se, t2_tcrit, t2_lo, t2_hi\nx = s2["значение"]\n\n', 'Подсказка 1 — Python.\nx.mean(), x.std() — средняя и s (ddof = 1).\nSE: s / n**0.5 * (1 - n / N)**0.5.\nКритическое t: stats.t.ppf(0.975, n - 1). Границы: средняя ± t · SE.', 'Подсказка 2 — Excel.\nСРЗНАЧ, СТАНДОТКЛОН.В, СТЬЮДЕНТ.ОБР.2Х(0,05; n − 1).'],
    c3: ['# x3 — время доставки, mu0 — обещанное время; k3 — жалоб, n3 — заказов, p0 — обещанная доля.\n# Запишите в ANS: t3_mean, t3_sd, t3_t, t3_p, t3_phat (в %), t3_z, t3_pz\n\n', 'Подсказка 1 — Python.\nа) stats.ttest_1samp(x3, mu0) даёт t и двустороннее p.\nб) z = (k3 / n3 - p0) / (p0 * (1 - p0) / n3)**0.5; p = 2 * stats.norm.sf(abs(z)).', 'Подсказка 2 — Excel.\nt = (x̄ − μ₀) / (s / КОРЕНЬ(n)); СТЬЮДЕНТ.РАСП.2Х(ABS(t); n − 1); 2 * (1 − НОРМ.СТ.РАСП(ABS(z); ИСТИНА)).'],
    c4: ['# a4, b4 — чеки версий A и B; pre4, post4 — продажи до и после тренинга.\n# Запишите в ANS: t4_diff, t4_t, t4_df, t4_p, t4_dbar, t4_tp, t4_pp\n\n', 'Подсказка 1 — Python.\nа) r = stats.ttest_ind(b4, a4, equal_var=False): порядок b4, a4 даёт разность B − A. Есть r.statistic, r.pvalue, r.df.\nб) stats.ttest_rel(post4, pre4).', 'Подсказка 2 — Excel.\n«Анализ данных» → «Двухвыборочный t-тест с различными дисперсиями» и «Парный двухвыборочный t-тест для средних». Проверьте знак разности.'],
    c5: ['# d5 — таблица: филиал, время.\n# Запишите в ANS: t5_ssb, t5_ssw, t5_F, t5_p, t5_eta, t5_pairs\n\n', 'Подсказка 1 — Python.\nm = smf.ols("время ~ C(филиал)", d5).fit(); anova_lm(m) даёт SS, F и p.\nη² = SS между / SS общая.\nТьюки: pairwise_tukeyhsd(d5["время"], d5["филиал"]) или HSD = 3.565 * (MS внутри / 8)**0.5.', 'Подсказка 2 — Excel.\n«Анализ данных» → «Однофакторный дисперсионный анализ».'],
    c6: ['# d6 — таблица: канал, клиент, сумма.\n# Запишите в ANS: t6_Fa, t6_Fb, t6_Fab, t6_pab\n\n', 'Подсказка 1 — Python.\nm = smf.ols("сумма ~ C(канал) * C(клиент)", d6).fit(); anova_lm(m).\nСредние групп: d6.groupby(["канал", "клиент"])["сумма"].mean().unstack().', 'Подсказка 2 — Excel.\n«Двухфакторный дисперсионный анализ с повторениями», число строк для выборки — 5. «Выборка» — канал, «Столбцы» — тип клиента.']
  };
  const SETUP = 'import json, math, ast, io, base64\nimport numpy as np, pandas as pd\nimport matplotlib\nmatplotlib.use("agg")\nimport matplotlib.pyplot as plt\nimport warnings\nwarnings.filterwarnings("ignore")\nfrom scipy import stats\nimport statsmodels.formula.api as smf\nfrom statsmodels.stats.anova import anova_lm\nfrom statsmodels.stats.multicomp import pairwise_tukeyhsd\n_v = json.loads(_J)\ns2 = pd.DataFrame(_v["t2"]["rows"], columns=["район", "регион", "значение"]); N = _v["t2"]["N"]\nx3 = pd.Series(_v["t3"]["x"]); mu0 = _v["t3"]["mu0"]; k3 = _v["t3"]["k"]; n3 = _v["t3"]["n"]; p0 = _v["t3"]["p0"]\na4 = pd.Series(_v["t4"]["a"]); b4 = pd.Series(_v["t4"]["b"]); pre4 = pd.Series(_v["t4"]["pre"]); post4 = pd.Series(_v["t4"]["post"])\nd5 = pd.DataFrame([(n, y) for n, g in zip(_v["t5"]["names"], _v["t5"]["g"]) for y in g], columns=["филиал", "время"])\nd6 = pd.DataFrame([(_v["t6"]["A"][i // 2], _v["t6"]["B"][i % 2], y) for i, g in enumerate(_v["t6"]["g"]) for y in g], columns=["канал", "клиент", "сумма"])\nANS = {}\ndef _run(code):\n    tree = ast.parse(code); last = None\n    if tree.body and isinstance(tree.body[-1], ast.Expr): last = ast.Expression(tree.body.pop().value)\n    exec(compile(tree, "<cell>", "exec"), globals())\n    if last is not None:\n        v = eval(compile(last, "<cell>", "eval"), globals())\n        if v is not None: print(v.to_string() if hasattr(v, "to_string") else v)\ndef _figs():\n    out = []\n    for n in plt.get_fignums():\n        b = io.BytesIO(); plt.figure(n).savefig(b, format="png", dpi=110, bbox_inches="tight"); out.append(base64.b64encode(b.getvalue()).decode())\n    plt.close("all"); return json.dumps(out)\ndef _export():\n    o = {}\n    for k, v in ANS.items():\n        try:\n            f = float(v)\n            if f == f: o[k] = f\n        except Exception: pass\n    return json.dumps(o)\n';

  let user = null, V = null, py = null, sent = false; const typing = { typed: 0, blocked: 0, code: 0 }; let clip = null;
  const msg = (t, bad) => { const m = $('#p-msg'); m.textContent = t; m.className = 'k ' + (bad ? 'msg-bad' : 'msg-ok'); };
  const post = async body => {
    if (window.STAT1_LOCAL) return window.STAT1_LOCAL(body);
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(cfg.REG_URL || '')) throw new Error('Сервер заданий не подключён');
    const r = await fetch(cfg.REG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }), t = await r.text();
    let j; try { j = JSON.parse(t); } catch (e) { throw new Error('сервер вернул не ответ, а страницу Google'); }
    if (j && j.msg === 'Неизвестное действие.') return { ok: false, msg: 'Приём заданий M2 ещё не открыт. Попробуйте позже.' };
    return j;
  };

  /* ---------- вход ---------- */
  async function start(email, code) {
    $('#p-go').disabled = true; msg('Проверяем…');
    try { const j = await post({ action: 'm2start', email, code }); if (!j.ok) msg(j.msg || 'Не удалось войти.', true); else { user = { email, code }; try { sessionStorage.setItem('stat1u', JSON.stringify(user)); } catch (e) { } show(j); } }
    catch (e) { msg('Ошибка: ' + e.message, true); }
    $('#p-go').disabled = false;
  }
  function show(j) {
    V = j.variant; msg('Здравствуйте, ' + (j.name || '') + '! Вариант назначен.'); $('#variant').hidden = false;
    $('#variant').innerHTML = [['Вариант', '№ ' + V.no], ['Попыток', j.attempts + ' из ' + (j.attempts + j.attemptsLeft)], ['Лучший результат', j.best == null ? '—' : ru(j.best) + ' / 100']].map(t => `<div class="mt"><span>${t[0]}</span><b style="font-size:16px">${t[1]}</b></div>`).join('');
    $('#t2l').textContent = V.t2.label + ', ' + V.t2.year + ' год'; $('#t3m').textContent = V.t3.mu0; $('#t3p').textContent = ru(Math.round(V.t3.p0 * 100)) + '%'; $('#t3n').textContent = V.t3.n; $('#t3k').textContent = V.t3.k;
    $('#work').hidden = false; $('#login-form').style.display = 'none'; left(j.attemptsLeft); build(); restore(); count();
  }
  const left = n => { $('#att').textContent = 'Осталось попыток: ' + n; $('#send').disabled = n <= 0; };

  /* ---------- данные и поля ---------- */
  function tables() { // лист Excel: [имя, строки]
    const t = V, pad = (cols, head) => { const n = Math.max(...cols.map(c => c.length)); return [head].concat(Array.from({ length: n }, (_, i) => cols.map(c => c[i] == null ? '' : c[i]))); };
    return [
      ['Задание 2', [['Район или город', 'Регион', t.t2.label]].concat(t.t2.rows), [['Районов в совокупности N', t.t2.N], ['Год', t.t2.year]]],
      ['Задание 3', pad([t.t3.x], ['Время доставки, мин']), [['Обещанное среднее, мин', t.t3.mu0], ['Заказов всего', t.t3.n], ['Из них с жалобами', t.t3.k], ['Обещанная доля жалоб', t.t3.p0]]],
      ['Задание 4а', pad([t.t4.a, t.t4.b], ['Версия A, чек, тг', 'Версия B, чек, тг'])],
      ['Задание 4б', [['Продавец', 'До тренинга', 'После тренинга']].concat(t.t4.pre.map((v, i) => [i + 1, v, t.t4.post[i]]))],
      ['Задание 5', pad(t.t5.g, t.t5.names)],
      ['Задание 6', [['Канал', 'Клиент: ' + t.t6.B[0], 'Клиент: ' + t.t6.B[1]]].concat(t.t6.A.flatMap((a, k) => t.t6.g[2 * k].map((v, i) => [i ? '' : a, v, t.t6.g[2 * k + 1][i]])))]
    ];
  }
  function build() {
    const T = tables(), tb = $('#t1tab tbody'); $('#t1tab').classList.add('m2');
    const opt = a => '<option value="">— выберите —</option>' + a.map(x => `<option>${esc(x)}</option>`).join('');
    tb.innerHTML = V.situations.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s)}</td><td><select data-g="t1" data-a="s${i}.test" aria-label="Критерий, ситуация ${i + 1}">${opt(V.tests)}</select></td><td><select data-g="t1" data-a="s${i}.h0" aria-label="Гипотеза, ситуация ${i + 1}">${opt(V.h0)}</select></td></tr>`).join('');
    const tab = q => `<details><summary>Данные: ${q[0].toLowerCase()}</summary>${q[2] ? '<p class="k">' + q[2].map(z => esc(z[0]) + ': <b>' + ru(z[1]) + '</b>').join(' · ') + '</p>' : ''}<div class="tw"><table class="tb"><thead><tr>${q[1][0].map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${q[1].slice(1).map(r => `<tr>${r.map(c => `<td>${typeof c === 'number' ? ru(c) : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
    $$('.data').forEach(d => { d.innerHTML = T.filter(q => q[0].indexOf('Задание ' + d.dataset.d) === 0).map(tab).join(''); });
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
  const dk = () => 'stat1_m2_' + user.email + '_' + V.no;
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
    try { const j = await post({ action: 'm2submit', email: user.email, code: user.code, answers: collect() }); if (!j.ok) { say(j.msg || 'Не удалось отправить.', 'msg-bad'); $('#send').disabled = false; return; } say('Принято. Попытка ' + j.attempt + '.', 'msg-ok'); result(j); left(j.attemptsLeft); }
    catch (e) { say('Ошибка отправки: ' + e.message + '. Ответы сохранены в этом браузере.', 'msg-bad'); $('#send').disabled = false; }
  }
  function result(j) {
    const N = ['Задание 1', 'Задание 2', 'Задание 3', 'Задание 4', 'Задание 5', 'Задание 6'];
    $('#result').innerHTML = '<div class="res">' + N.map((n, i) => `<div class="mt"><span>${n}</span><b>${ru(Math.round(j.parts['t' + (i + 1)] * 10) / 10)} / ${j.max['t' + (i + 1)]}</b></div>`).join('') + `<div class="mt"><span>Итого за попытку</span><b>${ru(j.total)} / 100</b></div><div class="mt"><span>Лучший результат</span><b>${ru(j.best)} / 100</b></div></div><p class="k">Верные ответы подсвечены бирюзовым, неверные — розовым. Правильные значения не показываются: исправьте и отправьте снова, если остались попытки.</p><div class="key"><p><b>Вывод${j.t6text == null ? '' : ': ' + ru(j.t6text) + ' из 12'}.</b> ${esc(j.t6note || '')}.</p></div>`;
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
    const sh = tables().map(q => { const r = q[1].map(x => x.slice()); if (q[2]) q[2].forEach((z, i) => { while (r[i].length < 4) r[i].push(''); r[i][4] = z[0]; r[i][5] = z[1]; }); return [q[0], r]; });
    const a = document.createElement('a'); a.href = URL.createObjectURL(xlsx(sh)); a.download = 'M2_variant_' + V.no + '.xlsx'; document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Python ---------- */
  const st = t => { $('#py-status').textContent = t; };
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('не удалось загрузить ' + src)); document.head.appendChild(s); });
  async function startPy() {
    const b = $('#py-start'); b.disabled = true;
    try { st('Загружаем Python…'); await script(PYODIDE + 'pyodide.js'); py = await loadPyodide({ indexURL: PYODIDE }); st('Загружаем pandas, scipy и statsmodels…'); await py.loadPackage(['numpy', 'pandas', 'matplotlib', 'scipy', 'statsmodels']); py.globals.set('_J', JSON.stringify(V)); await py.runPythonAsync(SETUP); st('Python готов. Пишите код в ячейках заданий.'); $$('.run').forEach(x => { x.disabled = false; }); }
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
    const o = JSON.parse(py.runPython('_export()')); let n = 0; fields().forEach(f => { const k = f.dataset.g + '_' + f.dataset.a; if (f.tagName === 'INPUT' && o[k] != null) { f.value = ru(+o[k].toFixed(4)); n++; } }); save(); m.textContent = 'Подставлено значений: ' + n + '. Решения по H₀ и тип взаимодействия выберите сами.'; m.className = 'k msg-ok';
  }

  document.addEventListener('DOMContentLoaded', () => {
    wireText(); $('#py-start').onclick = startPy; $('#dl-x').onclick = download; $('#fill').onclick = fill; $('#send').onclick = submit;
    $('#p-go').onclick = () => { const e = $('#p-email').value.trim().toLowerCase(), c = $('#p-code').value.trim().toUpperCase(); if (!/^[^\s@]+@almau\.edu\.kz$/.test(e) || c.length < 4) return msg('Введите e-mail @almau.edu.kz и код доступа.', true); start(e, c); };
    $('#p-code').addEventListener('keydown', e => { if (e.key === 'Enter') $('#p-go').click(); });
    try { const u = JSON.parse(sessionStorage.getItem('stat1u') || 'null'); if (u) { $('#p-email').value = u.email; $('#p-code').value = u.code; start(u.email, u.code); } } catch (e) { }
  });
})();
