/* Глоссарий курса: поиск, фильтры, карточки, ящик с подробностями, тренажёр, расчёты, источники */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var norm = function (s) { return String(s).toLowerCase().replace(/ё/g, 'е'); };
  var COL = { 1: '#00E5C0', 2: '#00BFFF', 3: '#8B7CFF', 4: '#FF4F91', 5: '#FFB84D', 6: '#A3E635' };
  var LS = 'stat1.gloss.v1';
  var D, T = [], byId = {}, rev = {}, known = {}, lang = 'py';
  var st = { q: '', mod: 0, tools: {}, adv: 'all', kn: 'all', sort: 'num', src: 0 };
  var shown = [];      // термины текущей выборки (для навигации в ящике)
  var hist = [];       // история переходов по ссылкам в ящике
  var lastFocus = null;

  /* ---------- хранилище ---------- */
  function load() {
    try {
      var j = JSON.parse(localStorage.getItem(LS) || '{}');
      (j.known || []).forEach(function (id) { known[id] = 1; });
      if (j.lang) lang = j.lang;
    } catch (e) { }
  }
  function save() {
    try { localStorage.setItem(LS, JSON.stringify({ known: Object.keys(known), lang: lang })); } catch (e) { }
  }
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.h); toast.h = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }
  function copy(text) {
    function fb() {
      var a = document.createElement('textarea'); a.value = text; a.style.position = 'fixed'; a.style.opacity = '0';
      document.body.appendChild(a); a.select(); try { document.execCommand('copy'); toast('Скопировано'); } catch (e) { toast('Не удалось скопировать'); }
      document.body.removeChild(a);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { toast('Скопировано'); }, fb); else fb();
  }

  /* ---------- вспомогательные ---------- */
  function plain(s) { return s.replace(/⟦[^|⟧]+\|([^⟧]*)⟧/g, '$1'); }
  function linkify(s) {
    return esc(s).replace(/⟦([^|⟧]+)\|([^⟧]*)⟧/g, '<a href="#t=$1" class="tl" data-id="$1">$2</a>');
  }
  function tokens(q) { return norm(q).split(/\s+/).filter(Boolean); }
  function hl(text, toks) {
    var h = esc(text);
    if (!toks || !toks.length) return h;
    var re = new RegExp('(' + toks.map(function (t) { return esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/е/g, '[её]'); }).join('|') + ')', 'gi');
    return h.replace(re, '<mark>$1</mark>');
  }
  function hlCode(src, l) {
    var re = l === 'x'
      ? /("(?:[^"\n]|"")*")|(\b\d+(?:[.,]\d+)?\b)|([A-Za-zА-Яа-я][A-Za-zА-Яа-я.\d_]*(?=\())/g
      : /(#[^\n]*)|('(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")|(\b\d+(?:\.\d+)?\b)|(\b(?:import|from|as|def|return|for|in|if|else|lambda|with|True|False|None|function|library|NULL|TRUE|FALSE|NA|print|cat)\b)/g;
    var out = '', pos = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(pos, m.index));
      var cls;
      if (l === 'x') cls = m[1] ? 's' : m[2] ? 'n' : 'f';
      else cls = m[1] ? 'c' : m[2] ? 's' : m[3] ? 'n' : 'k';
      out += '<i class="' + cls + '">' + esc(m[0]) + '</i>';
      pos = m.index + m[0].length;
    }
    return out + esc(src.slice(pos));
  }
  function toolBadges(t) {
    return ['Excel', 'R', 'Python'].filter(function (k) { return t.tools[k]; }).map(function (k) {
      return '<span class="tp tp-' + k[0].toLowerCase() + '" title="' + k + '">' + (k === 'Python' ? 'Py' : k === 'Excel' ? 'X' : 'R') + '</span>';
    }).join('');
  }
  function knownCount() { return Object.keys(known).length; }

  /* ---------- шапка: счётчики и термин дня ---------- */
  function renderStats() {
    var k = knownCount(), n = T.length, p = Math.round(k / n * 100);
    $('#stats').innerHTML =
      '<div class="gs"><b>' + n + '</b><span>терминов</span></div>' +
      '<div class="gs"><b>6</b><span>модулей</span></div>' +
      '<div class="gs"><b>' + T.filter(function (t) { return t.tools.Python || t.tools.R || t.tools.Excel; }).length + '</b><span>с командами</span></div>' +
      '<div class="gs prog"><div class="pb" role="progressbar" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + k + '"><i style="width:' + p + '%"></i></div><span>Изучено <b>' + k + '</b> из ' + n + (k ? ' · <button class="lnk" id="reset">сбросить</button>' : '') + '</span></div>';
    var r = $('#reset');
    if (r) r.onclick = function () { if (confirm('Сбросить отметки «изучено»?')) { known = {}; save(); refresh(); } };
  }
  function renderTod() {
    var d = new Date(), day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    var t = T[(day * 7) % T.length];
    $('#tod').style.setProperty('--mc', COL[t.m]);
    $('#tod').innerHTML = '<span class="tod-k">Термин дня</span><h2>' + esc(t.ru) + '</h2><p class="en">' + esc(t.en) + '</p><p class="tod-d">' + esc(plain(t.def)) + '</p><button class="btn-s" data-open="' + t.id + '">Открыть термин</button>';
  }

  /* ---------- модули ---------- */
  function renderMods() {
    var h = '<button class="mt all" data-m="0" aria-pressed="' + (st.mod === 0) + '"><b>Все</b><span>' + T.length + ' терминов</span></button>';
    D.mods.forEach(function (m) {
      var ts = T.filter(function (t) { return t.m === m.id; }), k = ts.filter(function (t) { return known[t.id]; }).length, p = Math.round(k / ts.length * 100);
      h += '<button class="mt" data-m="' + m.id + '" style="--mc:' + COL[m.id] + ';--p:' + p + '" aria-pressed="' + (st.mod === m.id) + '"><span class="ring" aria-hidden="true"><em>' + p + '%</em></span><b>M' + m.id + '</b><span class="mt-n">' + esc(m.short) + '</span><span class="mt-c">' + ts.length + ' терминов</span></button>';
    });
    $('#mods').innerHTML = h;
  }

  /* ---------- список ---------- */
  function filtered() {
    var toks = tokens(st.q), res = [];
    T.forEach(function (t) {
      if (st.mod && t.m !== st.mod) return;
      if (st.adv === 'base' && t.adv) return;
      if (st.adv === 'adv' && !t.adv) return;
      if (st.kn === 'known' && !known[t.id]) return;
      if (st.kn === 'new' && known[t.id]) return;
      if (st.src && t.src.indexOf(String(st.src)) < 0) return;
      for (var k in st.tools) if (st.tools[k] && !t.tools[k]) return;
      var sc = 0;
      if (toks.length) {
        for (var i = 0; i < toks.length; i++) {
          var w = toks[i];
          if (t._ru.indexOf(w) === 0) sc += 100;
          else if (t._ru.indexOf(w) > 0) sc += 60;
          else if (t._en.indexOf(w) >= 0) sc += 50;
          else if (t.id === w) sc += 80;
          else if (t._h.indexOf(w) >= 0) sc += 10;
          else return;
        }
      }
      res.push({ t: t, s: sc });
    });
    if (toks.length) res.sort(function (a, b) { return b.s - a.s || a.t._n - b.t._n; });
    else if (st.sort === 'ru') res.sort(function (a, b) { return a.t._ru.localeCompare(b.t._ru, 'ru'); });
    else if (st.sort === 'en') res.sort(function (a, b) { return a.t._en.localeCompare(b.t._en, 'en'); });
    else res.sort(function (a, b) { return a.t._n - b.t._n; });
    return res.map(function (r) { return r.t; });
  }
  function letterOf(t) { var s = st.sort === 'en' ? t.en : t.ru; var c = s.replace(/^[^A-Za-zА-Яа-яЁё]+/, '').charAt(0).toUpperCase(); return c || '#'; }
  function card(t, toks) {
    var rel = (rev[t.id] || []).length;
    return '<article class="tc' + (known[t.id] ? ' kn' : '') + '" data-id="' + t.id + '" style="--mc:' + COL[t.m] + '">' +
      '<div class="tc-h"><span class="tid">' + t.id + '</span>' + (t.adv ? '<span class="adv" title="Углублённый материал">◆</span>' : '') +
      '<button class="star" data-star="' + t.id + '" aria-pressed="' + !!known[t.id] + '" aria-label="Отметить изученным" title="Изучено">★</button></div>' +
      '<h3><button class="tc-open" data-open="' + t.id + '">' + hl(t.ru, toks) + '</button></h3>' +
      '<p class="en">' + hl(t.en, toks) + '</p>' +
      '<p class="tc-d">' + hl(plain(t.def), toks) + '</p>' +
      '<div class="tc-f">' + toolBadges(t) + (rel ? '<span class="rl" title="Связанные термины">⇄ ' + rel + '</span>' : '') + '</div></article>';
  }
  function renderList() {
    shown = filtered();
    var toks = tokens(st.q), grid = $('#grid'), alpha = $('#alpha');
    var h = '', letters = {}, lastL = '';
    var grouped = !toks.length && st.sort !== 'num';
    shown.forEach(function (t) {
      if (grouped) { var L = letterOf(t); if (L !== lastL) { h += '<h2 class="lh" id="L-' + L + '">' + L + '</h2>'; lastL = L; } letters[L] = (letters[L] || 0) + 1; }
      h += card(t, toks);
    });
    if (!shown.length) h = '<div class="gl-empty"><b>Ничего не найдено</b><p>Попробуйте другое слово, уберите фильтры или поищите по-английски.</p><button class="btn-s" id="clr">Сбросить фильтры</button></div>';
    grid.innerHTML = h;
    alpha.hidden = !grouped;
    if (grouped) alpha.innerHTML = Object.keys(letters).map(function (L) { return '<a href="#L-' + L + '" data-l="' + L + '">' + L + '<sup>' + letters[L] + '</sup></a>'; }).join('');
    $('#meta').textContent = 'Показано ' + shown.length + ' из ' + T.length;
    var act = [];
    if (st.src) act.push('<button class="tag" data-clr="src">Источник [' + st.src + '] ✕</button>');
    $('#active').innerHTML = act.join('');
    var c = $('#clr'); if (c) c.onclick = resetFilters;
  }
  function resetFilters() {
    st = { q: '', mod: 0, tools: {}, adv: 'all', kn: 'all', sort: 'num', src: 0 };
    $('#q').value = ''; $('#f-adv').value = 'all'; $('#f-known').value = 'all'; $('#f-sort').value = 'num';
    $$('[data-tool]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    refresh();
  }
  function refresh() { renderStats(); renderMods(); renderList(); }

  /* ---------- ящик с подробностями ---------- */
  function openTerm(id, push) {
    var t = byId[id]; if (!t) return;
    var dr = $('#drawer');
    if (dr.hidden) { lastFocus = document.activeElement; hist = []; }
    if (push !== false && !dr.hidden && hist.length < 30 && dr.dataset.id) hist.push(dr.dataset.id);
    dr.dataset.id = id; dr.hidden = false; $('#scrim').hidden = false;
    document.body.classList.add('lock');
    dr.style.setProperty('--mc', COL[t.m]);
    var mod = D.mods[t.m - 1];
    var tools = ['Excel', 'R', 'Python'].filter(function (k) { return t.tools[k]; });
    var curTool = dr._tool && tools.indexOf(dr._tool) >= 0 ? dr._tool : (tools.indexOf(lang === 'r' ? 'R' : 'Python') >= 0 ? (lang === 'r' ? 'R' : 'Python') : tools[0]);
    var lc = t.lec, lcHref = lc ? 'modules/' + lc.p + '.html#' + lc.s : '';
    var h = (lc ? '<a class="dr-mod" href="' + lcHref + '" title="Открыть раздел лекции"><span class="dm-top">M' + t.m + ' · ' + esc(mod.title) + '</span><span class="dm-lec">' + (lc.x ? 'Близкий раздел лекции' : 'Раздел лекции') + ' «' + esc(D.lecs[lc.p]) + '» · ' + esc(lc.t) + ' <b aria-hidden="true">→</b></span></a>' : '<span class="dr-mod"><span class="dm-top">M' + t.m + ' · ' + esc(mod.title) + '</span></span>') +
      '<div class="dr-id"><span class="tid">' + t.id + '</span>' + (t.adv ? '<span class="advb">◆ Углублённый материал</span>' : '') + '</div>' +
      '<h2 id="dr-title">' + esc(t.ru) + '</h2><p class="en">' + esc(t.en) + '</p>' +
      '<p class="dr-def">' + linkify(t.def) + '</p>';
    if (t.ex) h += '<div class="co co-ex"><b>Пример</b><p>' + esc(t.ex) + '</p></div>';
    if (t.when) h += '<div class="co co-wh"><b>Когда применять</b><p>' + esc(t.when) + '</p></div>';
    if (tools.length) {
      h += '<div class="dr-tools"><div class="gseg" role="tablist" aria-label="Инструмент">' + tools.map(function (k) { return '<button role="tab" data-tool-tab="' + k + '" aria-selected="' + (k === curTool) + '" class="' + (k === curTool ? 'on' : '') + '">' + k + '</button>'; }).join('') + '</div>' +
        '<div class="codewrap"><pre class="code" id="dr-code"></pre><button class="cp" data-copy="code">Копировать</button></div></div>';
    } else if (t.note) { h += '<p class="small">' + esc(t.note) + '</p>'; }
    else h += '<p class="small nocode">Для этого термина нет отдельной команды: это понятие.</p>';
    var out = (t.rel || []).filter(function (i) { return byId[i]; }), inn = (rev[t.id] || []).filter(function (i) { return byId[i]; });
    if (out.length || inn.length) {
      h += '<div class="dr-rel">';
      if (out.length) h += '<h4>В определении упоминаются</h4><div class="chips">' + out.map(function (i) { return '<button class="rc" data-open="' + i + '" style="--mc:' + COL[byId[i].m] + '">' + esc(byId[i].ru) + '</button>'; }).join('') + '</div>';
      if (inn.length) h += '<h4>Где упоминается</h4><div class="chips">' + inn.slice(0, 12).map(function (i) { return '<button class="rc" data-open="' + i + '" style="--mc:' + COL[byId[i].m] + '">' + esc(byId[i].ru) + '</button>'; }).join('') + (inn.length > 12 ? '<span class="small">и ещё ' + (inn.length - 12) + '</span>' : '') + '</div>';
      h += '</div>';
    }
    if (t.src.length) {
      h += '<div class="dr-src"><h4>Источники</h4><ol>' + t.src.map(function (n) {
        var s = D.src.filter(function (x) { return String(x.n) === n; })[0];
        return s ? '<li value="' + s.n + '">' + esc(s.text) + (s.url ? ' <a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">открыть ↗</a>' : '') + '</li>' : '';
      }).join('') + '</ol></div>';
    }
    h += '<div class="dr-act"><button class="btn-s' + (known[t.id] ? ' on' : '') + '" id="dr-known">' + (known[t.id] ? '★ Изучено' : '☆ Отметить изученным') + '</button><button class="btn-s ghost" id="dr-link">Ссылка на термин</button></div>';
    $('#dr-body').innerHTML = h;
    $('#dr-body').scrollTop = 0;
    dr._cur = curTool;
    if (curTool) setCode(t, curTool);
    $('#dr-back').hidden = !hist.length;
    var i = shown.indexOf(t); $('#dr-prev').disabled = i <= 0; $('#dr-next').disabled = i < 0 || i >= shown.length - 1;
    try { history.replaceState(null, '', '#t=' + id); } catch (e) { }
    setTimeout(function () { $('#dr-close').focus(); }, 30);
  }
  function setCode(t, k) {
    var el = $('#dr-code'); if (!el) return;
    el.innerHTML = hlCode(t.tools[k], k === 'Excel' ? 'x' : k === 'R' ? 'r' : 'py');
    el.dataset.raw = t.tools[k];
    $$('[data-tool-tab]').forEach(function (b) { var on = b.dataset.toolTab === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    $('#drawer')._tool = k;
    if (k === 'R') lang = 'r'; else if (k === 'Python') lang = 'py';
  }
  function closeDrawer() {
    var dr = $('#drawer'); if (dr.hidden) return;
    dr.hidden = true; $('#scrim').hidden = true; dr.dataset.id = ''; hist = [];
    document.body.classList.remove('lock');
    try { history.replaceState(null, '', location.pathname + location.search + (curView !== 'terms' ? '#v=' + curView : '')); } catch (e) { }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function stepDrawer(d) {
    var id = $('#drawer').dataset.id, i = shown.indexOf(byId[id]), n = shown[i + d];
    if (n) { hist = []; openTerm(n.id, false); }
  }
  function toggleKnown(id) {
    if (known[id]) delete known[id]; else known[id] = 1;
    save(); renderStats(); renderMods();
    var c = $('.tc[data-id="' + id + '"]');
    if (c) { c.classList.toggle('kn', !!known[id]); var b = $('.star', c); if (b) b.setAttribute('aria-pressed', !!known[id]); }
    if (st.kn !== 'all') renderList();
    var dr = $('#drawer'); if (!dr.hidden && dr.dataset.id === id) { var b2 = $('#dr-known'); if (b2) { b2.className = 'btn-s' + (known[id] ? ' on' : ''); b2.textContent = known[id] ? '★ Изучено' : '☆ Отметить изученным'; } }
  }

  /* ---------- вкладки ---------- */
  var curView = 'terms';
  function showView(v, noHash) {
    curView = v;
    $$('.gl-tabs button').forEach(function (b) { var on = b.dataset.v === v; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    $$('.gl-view').forEach(function (s) { var on = s.id === 'v-' + v; s.hidden = !on; s.classList.toggle('on', on); });
    if (v === 'train' && !$('#trainer').dataset.ready) { renderTrainSetup(); $('#trainer').dataset.ready = 1; }
    if (v === 'calc' && !$('#calc').dataset.ready) { renderCalc(); $('#calc').dataset.ready = 1; }
    if (v === 'src' && !$('#srcs').dataset.ready) { renderSrc(); $('#srcs').dataset.ready = 1; }
    if (!noHash) { try { history.replaceState(null, '', v === 'terms' ? location.pathname + location.search : '#v=' + v); } catch (e) { } }
  }

  /* ---------- тренажёр ---------- */
  var tr = null;
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function mask(t) {
    var txt = plain(t.def), base = t.ru.replace(/\s*\([^)]*\)/g, '');
    (base.match(/[А-Яа-яЁё]{5,}/g) || []).forEach(function (w) {
      txt = txt.replace(new RegExp(w.slice(0, Math.max(4, w.length - 2)) + '[а-яё]*', 'gi'), '…');
    });
    return txt;
  }
  function renderTrainSetup(opts) {
    opts = opts || {};
    var h = '<div class="tr-set"><div class="tr-modes" role="tablist"><button role="tab" class="on" data-trm="card"><b>Карточки</b><span>Переверните карточку и оцените себя</span></button><button role="tab" data-trm="quiz"><b>Тест</b><span>Выберите термин по определению</span></button></div>' +
      '<div class="tr-opts"><label>Модуль<select id="tr-mod"><option value="0">Все модули</option>' + D.mods.map(function (m) { return '<option value="' + m.id + '">M' + m.id + ' · ' + esc(m.short) + '</option>'; }).join('') + '</select></label>' +
      '<label class="tr-dir">Показывать<select id="tr-dir"><option value="term">Термин → определение</option><option value="def">Определение → термин</option></select></label>' +
      '<label class="tr-len" hidden>Вопросов<select id="tr-len"><option value="10">10</option><option value="20">20</option><option value="0">Все</option></select></label>' +
      '<label class="ck"><input type="checkbox" id="tr-new"> Только неизученные</label><label class="ck"><input type="checkbox" id="tr-adv" checked> Включая ◆ углублённые</label>' +
      '<button class="btn-p" id="tr-go">Начать</button></div><p class="small" id="tr-info"></p></div><div id="tr-play"></div>';
    $('#trainer').innerHTML = h;
    var mode = 'card';
    function info() {
      var n = pool().length; $('#tr-info').textContent = 'В колоде ' + n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'термин' : 'терминов') + (mode === 'card' ? '. «Знаю» отмечает термин изученным: прогресс виден в разделе «Термины».' : '. Правильный ответ засчитывается в результат теста, но изученным термин не помечается.');
    }
    function pool() {
      var m = +$('#tr-mod').value, nw = $('#tr-new').checked, ad = $('#tr-adv').checked;
      return T.filter(function (t) { return (!m || t.m === m) && (!nw || !known[t.id]) && (ad || !t.adv); });
    }
    $$('[data-trm]').forEach(function (b) {
      b.onclick = function () { mode = b.dataset.trm; $$('[data-trm]').forEach(function (x) { x.classList.toggle('on', x === b); }); $('.tr-dir').hidden = mode !== 'card'; $('.tr-len').hidden = mode !== 'quiz'; info(); };
    });
    $('.tr-dir').hidden = false; $('.tr-len').hidden = true;
    ['tr-mod', 'tr-new', 'tr-adv'].forEach(function (i) { $('#' + i).onchange = info; });
    $('#tr-go').onclick = function () {
      var p = pool();
      if (p.length < (mode === 'quiz' ? 4 : 1)) { $('#tr-info').textContent = mode === 'quiz' ? 'Для теста нужно минимум 4 термина в колоде.' : 'В колоде нет терминов.'; return; }
      var len = +$('#tr-len').value; p = shuffle(p); if (mode === 'quiz' && len) p = p.slice(0, len);
      tr = { mode: mode, deck: p, i: 0, flip: false, ok: 0, bad: [], dir: $('#tr-dir').value, answered: false, streak: 0, best: 0, mod: +$('#tr-mod').value, all: T };
      playStep();
    };
    info();
  }
  function playStep() {
    var box = $('#tr-play'), t = tr.deck[tr.i];
    if (!t) return renderTrainEnd();
    var pct = Math.round(tr.i / tr.deck.length * 100);
    var head = '<div class="tr-head"><span>' + (tr.i + 1) + ' / ' + tr.deck.length + '</span><div class="pb"><i style="width:' + pct + '%"></i></div><span class="ok">✓ ' + tr.ok + '</span>' + (tr.mode === 'quiz' ? '<span class="stk" title="Серия правильных ответов">🔥 ' + tr.streak + '</span>' : '') + '</div>';
    if (tr.mode === 'card') {
      var front = tr.dir === 'term' ? '<span class="cl">Термин</span><h2>' + esc(t.ru) + '</h2><p class="en">' + esc(t.en) + '</p>' : '<span class="cl">Определение</span><p class="big">' + esc(mask(t)) + '</p>';
      var back = tr.dir === 'term' ? '<span class="cl">Определение</span><p class="big">' + esc(plain(t.def)) + '</p>' + (t.ex ? '<p class="small"><b>Пример:</b> ' + esc(t.ex) + '</p>' : '') : '<span class="cl">Термин</span><h2>' + esc(t.ru) + '</h2><p class="en">' + esc(t.en) + '</p><p class="small">' + esc(plain(t.def)) + '</p>';
      box.innerHTML = head + '<div class="flip' + (tr.flip ? ' on' : '') + '" id="flip" style="--mc:' + COL[t.m] + '" tabindex="0" role="button" aria-label="Перевернуть карточку"><div class="face f-front">' + front + '<span class="ghint">Нажмите, чтобы перевернуть · пробел</span></div><div class="face f-back">' + back + '<button class="lnk open-t" data-open="' + t.id + '">Открыть термин ' + t.id + '</button></div></div>' +
        '<div class="tr-btns"><button class="btn-bad" id="tr-bad">Ещё раз <kbd>1</kbd></button><button class="btn-good" id="tr-good">Знаю <kbd>2</kbd></button></div>';
      $('#flip').onclick = function (e) { if (e.target.closest('[data-open]')) return; tr.flip = !tr.flip; this.classList.toggle('on', tr.flip); };
      $('#tr-bad').onclick = function () { tr.bad.push(t); tr.i++; tr.flip = false; playStep(); };
      $('#tr-good').onclick = function () { tr.ok++; known[t.id] = 1; save(); renderStats(); renderMods(); tr.i++; tr.flip = false; playStep(); };
      $('#flip').focus({ preventScroll: true });
    } else {
      var same = shuffle(T.filter(function (x) { return x.m === t.m && x.id !== t.id; })).slice(0, 3);
      if (same.length < 3) same = same.concat(shuffle(T.filter(function (x) { return x.m !== t.m; })).slice(0, 3 - same.length));
      var opts = shuffle(same.concat([t]));
      box.innerHTML = head + '<div class="qz" style="--mc:' + COL[t.m] + '"><span class="cl">Какой это термин?</span><p class="big">' + esc(mask(t)) + '</p><div class="qo">' + opts.map(function (o, k) { return '<button data-q="' + o.id + '"><kbd>' + (k + 1) + '</kbd>' + esc(o.ru) + '</button>'; }).join('') + '</div><div id="qfb"></div></div>';
      tr.answered = false;
    }
  }
  function answerQuiz(id) {
    if (tr.answered) return; tr.answered = true;
    var t = tr.deck[tr.i], ok = id === t.id;
    $$('.qo button').forEach(function (b) { b.disabled = true; if (b.dataset.q === t.id) b.classList.add('right'); else if (b.dataset.q === id) b.classList.add('wrong'); });
    if (ok) { tr.ok++; tr.streak++; tr.best = Math.max(tr.best, tr.streak); } else { tr.bad.push(t); tr.streak = 0; }
    $('#qfb').innerHTML = '<div class="qfb ' + (ok ? 'g' : 'b') + '"><b>' + (ok ? 'Верно!' : 'Правильный ответ: ' + esc(t.ru)) + '</b><p class="en">' + esc(t.en) + '</p><p>' + esc(plain(t.def)) + '</p><div class="qfb-a"><button class="btn-p" id="qnext">Дальше <kbd>Enter</kbd></button><button class="lnk" data-open="' + t.id + '">Открыть термин</button></div></div>';
    $('#qnext').focus();
    $('#qnext').onclick = function () { tr.i++; playStep(); };
  }
  function renderTrainEnd() {
    var n = tr.deck.length, p = Math.round(tr.ok / n * 100);
    var msg = p === 100 ? 'Безупречно!' : p >= 80 ? 'Отличный результат' : p >= 50 ? 'Хорошо, но есть что повторить' : 'Стоит повторить термины';
    var h = '<div class="tr-end"><div class="ring big" style="--p:' + p + ';--mc:' + (p >= 80 ? '#00E5C0' : p >= 50 ? '#FFB84D' : '#FF4F91') + '"><em>' + p + '%</em></div><h2>' + msg + '</h2><p>Верно: ' + tr.ok + ' из ' + n + (tr.mode === 'quiz' && tr.best > 1 ? ' · лучшая серия: ' + tr.best : '') + '</p>';
    if (tr.bad.length) h += '<h4>Повторите</h4><div class="chips">' + tr.bad.map(function (t) { return '<button class="rc" data-open="' + t.id + '" style="--mc:' + COL[t.m] + '">' + esc(t.ru) + '</button>'; }).join('') + '</div>';
    h += '<div class="tr-btns">' + (tr.bad.length ? '<button class="btn-p" id="tr-again">Повторить ошибки (' + tr.bad.length + ')</button>' : '') + '<button class="btn-s" id="tr-new2">Новая колода</button></div></div>';
    $('#tr-play').innerHTML = h;
    var a = $('#tr-again');
    if (a) a.onclick = function () { tr.deck = shuffle(tr.bad); tr.bad = []; tr.i = 0; tr.ok = 0; tr.streak = 0; tr.flip = false; playStep(); };
    $('#tr-new2').onclick = function () { $('#tr-play').innerHTML = ''; tr = null; window.scrollTo({ top: $('#trainer').offsetTop - 20, behavior: 'smooth' }); };
  }

  /* ---------- готовые расчёты ---------- */
  function renderCalc() {
    var A = D.app, h = '<p class="lead calc-i">' + esc(A.intro) + '</p>' +
      '<div class="calc-bar"><div class="gseg" id="langseg" role="tablist" aria-label="Язык"><button data-l="py" role="tab">Python</button><button data-l="r" role="tab">R</button></div><span class="small">Данные: файл <code>stat_data.xlsx</code> (условные, учебные).</span></div>' +
      '<details class="prep"><summary>Подготовка: загрузка данных и библиотек</summary><div class="codewrap"><pre class="code" id="prep-code"></pre><button class="cp" data-copy="prep">Копировать</button></div></details><div class="exs">';
    A.ex.forEach(function (e, i) {
      h += '<article class="ex" style="--mc:' + COL[e.m] + '" id="ex' + i + '"><header><span class="chip-m">M' + e.m + '</span><h3>' + esc(e.title.replace(/^M[\d.]+\.\s*/, '')) + '</h3><button class="lnk" data-modfilter="' + e.m + '">Термины модуля →</button></header><p>' + esc(e.desc) + '</p>' +
        '<div class="codewrap"><pre class="code" id="ec' + i + '"></pre><button class="cp" data-copy="ec' + i + '">Копировать</button></div><h4>Результат</h4><pre class="out" id="eo' + i + '"></pre></article>';
    });
    $('#calc').innerHTML = h + '</div>';
    $$('#langseg button').forEach(function (b) { b.onclick = function () { lang = b.dataset.l; save(); fillCalc(); }; });
    fillCalc();
  }
  function fillCalc() {
    var A = D.app;
    $$('#langseg button').forEach(function (b) { var on = b.dataset.l === lang; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    var pc = $('#prep-code'); pc.dataset.raw = A.prep[lang]; pc.innerHTML = hlCode(A.prep[lang], lang);
    A.ex.forEach(function (e, i) {
      var c = $('#ec' + i); c.dataset.raw = e[lang].code; c.innerHTML = hlCode(e[lang].code, lang);
      $('#eo' + i).textContent = e[lang].out;
    });
  }

  /* ---------- источники ---------- */
  function renderSrc() {
    var cnt = {}; T.forEach(function (t) { t.src.forEach(function (n) { cnt[n] = (cnt[n] || 0) + 1; }); });
    var h = '<h2 class="sh">Источники глоссария <span class="cnt">' + D.src.length + '</span></h2><p class="small">Номер в карточке термина («См.») соответствует номеру в этом списке.</p><ol class="gsrc">';
    D.src.forEach(function (s) {
      h += '<li id="src-' + s.n + '" value="' + s.n + '"><div class="sx"><span class="sn">' + s.n + '</span><div><p>' + esc(s.text) + '</p><div class="sa">' + (s.url ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener noreferrer">Открыть источник ↗</a>' : '') + (cnt[s.n] ? '<button class="lnk" data-srcf="' + s.n + '">Термины с этим источником (' + cnt[s.n] + ')</button>' : '') + '</div></div></div></li>';
    });
    h += '</ol><h2 class="sh">Литература по силлабусу</h2><ol class="gsrc lit">' + D.lit.map(function (l) { return '<li><div class="sx"><div><p>' + esc(l) + '</p></div></div></li>'; }).join('') + '</ol>';
    $('#srcs').innerHTML = h;
  }

  /* ---------- события ---------- */
  function bind() {
    var q = $('#q'), qt;
    q.addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(function () { st.q = q.value.trim(); renderList(); }, 90); });
    $('#bar').addEventListener('click', function (e) {
      var b = e.target.closest('[data-tool]'); if (b) { var k = b.dataset.tool; st.tools[k] = !st.tools[k]; b.setAttribute('aria-pressed', !!st.tools[k]); renderList(); }
    });
    $('#f-adv').onchange = function () { st.adv = this.value; renderList(); };
    $('#f-known').onchange = function () { st.kn = this.value; renderList(); };
    $('#f-sort').onchange = function () { st.sort = this.value; renderList(); };
    $('#rnd').onclick = function () { var t = T[Math.floor(Math.random() * T.length)]; openTerm(t.id); };
    $('#mods').addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]'); if (!b) return; var m = +b.dataset.m; st.mod = st.mod === m ? 0 : m; renderMods(); renderList();
    });
    $('#active').addEventListener('click', function (e) { if (e.target.closest('[data-clr="src"]')) { st.src = 0; renderList(); } });
    $('#alpha').addEventListener('click', function (e) {
      var a = e.target.closest('a'); if (!a) return; e.preventDefault(); var h = document.getElementById('L-' + a.dataset.l); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    $('.gl-tabs').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) showView(b.dataset.v); });
    $('#grid').addEventListener('click', function (e) {
      var s = e.target.closest('[data-star]'); if (s) { toggleKnown(s.dataset.star); return; }
      var o = e.target.closest('[data-open]'); if (o) openTerm(o.dataset.open);
    });
    document.addEventListener('click', function (e) {
      var o = e.target.closest('[data-open]');
      if (o && !e.target.closest('#grid')) { e.preventDefault(); openTerm(o.dataset.open); return; }
      var a = e.target.closest('a.tl'); if (a) { e.preventDefault(); openTerm(a.dataset.id); return; }
      var tt = e.target.closest('[data-tool-tab]'); if (tt) { var t = byId[$('#drawer').dataset.id]; setCode(t, tt.dataset.toolTab); return; }
      var cp = e.target.closest('[data-copy]');
      if (cp) { var tgt = cp.dataset.copy === 'code' ? $('#dr-code') : cp.dataset.copy === 'prep' ? $('#prep-code') : document.getElementById(cp.dataset.copy); copy(tgt.dataset.raw || tgt.textContent); return; }
      var mf = e.target.closest('[data-modfilter]');
      if (mf) { st.mod = +mf.dataset.modfilter; showView('terms'); renderMods(); renderList(); window.scrollTo({ top: $('#mods').offsetTop - 10, behavior: 'smooth' }); return; }
      var sf = e.target.closest('[data-srcf]'); if (sf) { st.src = +sf.dataset.srcf; showView('terms'); renderList(); window.scrollTo({ top: $('#bar').offsetTop - 10, behavior: 'smooth' }); return; }
      var qb = e.target.closest('[data-q]'); if (qb) { answerQuiz(qb.dataset.q); return; }
    });
    $('#scrim').onclick = closeDrawer; $('#dr-close').onclick = closeDrawer;
    $('#dr-prev').onclick = function () { stepDrawer(-1); }; $('#dr-next').onclick = function () { stepDrawer(1); };
    $('#dr-back').onclick = function () { var id = hist.pop(); if (id) openTerm(id, false); };
    $('#drawer').addEventListener('click', function (e) {
      if (e.target.closest('#dr-known')) toggleKnown($('#drawer').dataset.id);
      if (e.target.closest('#dr-link')) copy(location.origin + location.pathname + '#t=' + $('#drawer').dataset.id);
    });
    document.addEventListener('keydown', function (e) {
      var tag = (e.target.tagName || '').toLowerCase(), typing = tag === 'input' || tag === 'select' || tag === 'textarea';
      var dr = $('#drawer');
      if (e.key === 'Escape') { if (!dr.hidden) closeDrawer(); return; }
      if (!dr.hidden) {
        if (e.key === 'ArrowRight' && !typing) stepDrawer(1);
        if (e.key === 'ArrowLeft' && !typing) stepDrawer(-1);
        if (e.key === 'Tab') { var f = $$('button:not([disabled]),a[href]', dr).filter(function (x) { return x.offsetParent !== null; }); if (f.length) { var first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } } }
        return;
      }
      if (e.key === '/' && !typing && curView === 'terms') { e.preventDefault(); $('#q').focus(); return; }
      if (curView === 'train' && tr && !typing) {
        if (tr.mode === 'card') {
          if (e.key === ' ') { e.preventDefault(); var fl = $('#flip'); if (fl) { tr.flip = !tr.flip; fl.classList.toggle('on', tr.flip); } }
          if (e.key === '1' && $('#tr-bad')) $('#tr-bad').click();
          if (e.key === '2' && $('#tr-good')) $('#tr-good').click();
        } else {
          if (/^[1-4]$/.test(e.key) && !tr.answered) { var bs = $$('.qo button'); if (bs[+e.key - 1]) bs[+e.key - 1].click(); }
          if (e.key === 'Enter' && tr.answered && $('#qnext')) { e.preventDefault(); $('#qnext').click(); }
        }
      }
    });
    window.addEventListener('hashchange', route);
  }
  function route() {
    var h = location.hash, m;
    if ((m = h.match(/^#t=([\d.]+)$/)) && byId[m[1]]) { openTerm(m[1], false); return; }
    if ((m = h.match(/^#v=(\w+)$/))) { if (['terms', 'train', 'calc', 'src'].indexOf(m[1]) >= 0) showView(m[1], true); return; }
    if ((m = h.match(/^#src-(\d+)$/))) { showView('src', true); setTimeout(function () { var el = document.getElementById('src-' + m[1]); if (el) el.scrollIntoView({ block: 'center' }); }, 60); }
  }

  /* ---------- старт ---------- */
  function init(d) {
    D = d; T = d.terms;
    T.forEach(function (t, i) {
      byId[t.id] = t; t._n = i;
      t._ru = norm(t.ru); t._en = norm(t.en);
      t._h = norm([t.id, plain(t.def), t.ex, t.when, t.note, t.tools.Excel || '', t.tools.R || '', t.tools.Python || ''].join(' '));
      (t.rel || []).forEach(function (r) { (rev[r] = rev[r] || []).push(t.id); });
    });
    load();
    $('#howto').innerHTML = D.howto.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '<p class="glegend"><span class="advb">◆</span> углублённый материал &nbsp; <span class="star on">★</span> термин изучен &nbsp; <span class="rl">⇄ N</span> число связанных терминов &nbsp; <span class="tp tp-x">X</span><span class="tp tp-r">R</span><span class="tp tp-p">Py</span> есть команды Excel, R, Python</p>';
    renderTod(); bind(); refresh(); route();
  }
  fetch('data/glossary.json').then(function (r) { return r.json(); }).then(init).catch(function () {
    $('#grid').innerHTML = '<div class="gl-empty"><b>Не удалось загрузить глоссарий</b><p>Обновите страницу или откройте её через сайт курса.</p></div>';
  });
})();
