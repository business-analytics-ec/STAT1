/* Миниатюры модулей и диаграмма баллов. Данные генерируются с фиксированным зерном, поэтому картинка всегда одинакова. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const C = { blue: '#00BFFF', teal: '#00E5C0', pink: '#FF4F91', violet: '#8B7CFF', white: '#EAF2FF', mute: '#9DB2D6' };
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gauss(r) { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function svg(host, label) {
    const s = el('svg', { viewBox: '0 0 300 128', role: 'img', 'aria-label': label, preserveAspectRatio: 'xMidYMid meet' });
    const d = el('defs', {}, s), g = el('linearGradient', { id: 'g' + Math.random().toString(36).slice(2, 7), x1: 0, y1: 0, x2: 0, y2: 1 }, d);
    el('stop', { offset: '0', 'stop-color': C.teal, 'stop-opacity': .9 }, g); el('stop', { offset: '1', 'stop-color': C.blue, 'stop-opacity': .45 }, g);
    s._g = g.id; host.appendChild(s); return s;
  }
  const axis = s => el('line', { x1: 18, y1: 108, x2: 284, y2: 108, stroke: 'rgba(157,178,214,.45)' }, s);
  const path = (s, d, col, w, extra) => el('path', Object.assign({ d, fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, extra || {}), s);

  const draw = {
    // M1: гистограмма + боксплот с выбросами
    eda(s) {
      const r = rng(7), v = Array.from({ length: 160 }, () => 50 + 12 * gauss(r)); v.push(96, 101);
      const B = 16, lo = 20, hi = 110, w = (hi - lo) / B, c = Array(B).fill(0);
      v.forEach(x => c[Math.min(B - 1, Math.max(0, Math.floor((x - lo) / w)))]++);
      const m = Math.max(...c), bw = 250 / B;
      c.forEach((n, i) => el('rect', { x: 20 + i * bw + 1, y: 92 - n / m * 66, width: bw - 2, height: n / m * 66, rx: 2, fill: `url(#${s._g})` }, s));
      axis(s); const px = x => 20 + (x - lo) / (hi - lo) * 250;
      const q = [41, 50, 59]; el('line', { x1: px(25), y1: 18, x2: px(79), y2: 18, stroke: C.white, 'stroke-width': 1.5 }, s);
      el('rect', { x: px(q[0]), y: 11, width: px(q[2]) - px(q[0]), height: 14, fill: 'rgba(0,191,255,.25)', stroke: C.blue, rx: 2 }, s);
      el('line', { x1: px(q[1]), y1: 11, x2: px(q[1]), y2: 25, stroke: C.teal, 'stroke-width': 2.5 }, s);
      [96, 101].forEach(x => el('circle', { cx: px(x), cy: 18, r: 3.2, fill: C.pink }, s));
    },
    // M2: нормальная кривая и области отклонения H0
    inference(s) {
      const x = t => 150 + t * 40, y = t => 104 - Math.exp(-t * t / 2) * 78;
      let a = `M ${x(-3.2)} 104`, rr = `M ${x(1.645)} 104`;
      for (let t = 1.645; t <= 3.2; t += .05) rr += ` L ${x(t)} ${y(t)}`; rr += ` L ${x(3.2)} 104 Z`;
      let d = ''; for (let t = -3.2; t <= 3.2; t += .05) d += (d ? ' L ' : 'M ') + x(t) + ' ' + y(t);
      el('path', { d: rr, fill: 'rgba(255,79,145,.45)' }, s); path(s, d, C.blue, 2.5); axis(s);
      el('line', { x1: x(1.645), y1: 30, x2: x(1.645), y2: 108, stroke: C.pink, 'stroke-dasharray': '4 3' }, s);
      el('line', { x1: x(2.3), y1: 18, x2: x(2.3), y2: 108, stroke: C.teal, 'stroke-width': 2 }, s);
      const tx = el('text', { x: x(1.7), y: 24, fill: C.pink, 'font-size': 11, 'font-family': 'ui-monospace,monospace' }, s); tx.textContent = 'α = 0.05';
    },
    // M3: диаграмма рассеяния и линия регрессии
    regression(s) {
      const r = rng(3), pts = Array.from({ length: 34 }, (_, i) => { const x = 14 + i * 7.6 + r() * 4; return [x, 98 - (x - 14) * .27 - 8 + gauss(r) * 9]; });
      const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
      const b = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0), a0 = my - b * mx;
      axis(s); pts.forEach(p => { el('line', { x1: p[0], y1: p[1], x2: p[0], y2: a0 + b * p[0], stroke: 'rgba(255,79,145,.35)' }, s); });
      pts.forEach(p => el('circle', { cx: p[0], cy: p[1], r: 3.2, fill: C.blue, opacity: .9 }, s));
      path(s, `M 14 ${a0 + b * 14} L 282 ${a0 + b * 282}`, C.teal, 2.5);
    },
    // M4: логистическая кривая
    logit(s) {
      const r = rng(11), f = t => 1 / (1 + Math.exp(-t)), X = t => 150 + t * 21, Y = p => 104 - p * 84;
      let d = ''; for (let t = -6.5; t <= 6.5; t += .2) d += (d ? ' L ' : 'M ') + X(t) + ' ' + Y(f(t * .9));
      axis(s); el('line', { x1: 18, y1: Y(.5), x2: 284, y2: Y(.5), stroke: 'rgba(157,178,214,.3)', 'stroke-dasharray': '3 4' }, s);
      for (let i = 0; i < 46; i++) { const t = -6.2 + r() * 12.4, yv = r() < f(t * .9) ? 1 : 0; el('circle', { cx: X(t), cy: yv ? 14 : 108, r: 2.8, fill: yv ? C.teal : C.pink, opacity: .85 }, s); }
      path(s, d, C.violet, 2.8);
    },
    // M5: временной ряд с сезонностью, трендом и прогнозом
    timeseries(s) {
      const r = rng(5), f = i => 76 - i * .42 + Math.sin(i / 12 * 6.283) * 12 + gauss(r) * 2.4, n = 40, x = i => 16 + i * 5.2;
      let d = ''; for (let i = 0; i < n; i++) d += (i ? ' L ' : 'M ') + x(i) + ' ' + f(i);
      axis(s); let up = '', lo = '';
      for (let i = n - 1; i < n + 12; i++) { const m = 76 - i * .42 + Math.sin(i / 12 * 6.283) * 12, k = (i - n + 1) * 1.7 + 2; up += (up ? ' L ' : 'M ') + x(i) + ' ' + (m - k); lo = ' L ' + x(i) + ' ' + (m + k) + lo; }
      el('path', { d: up + lo + ' Z', fill: 'rgba(139,124,255,.28)' }, s); path(s, d, C.blue, 2.4);
      let fc = ''; for (let i = n - 1; i < n + 12; i++) fc += (fc ? ' L ' : 'M ') + x(i) + ' ' + (76 - i * .42 + Math.sin(i / 12 * 6.283) * 12);
      path(s, fc, C.pink, 2.4, { 'stroke-dasharray': '5 4' });
      el('line', { x1: x(n - 1), y1: 12, x2: x(n - 1), y2: 108, stroke: 'rgba(157,178,214,.4)', 'stroke-dasharray': '2 4' }, s);
    },
    // M6: три кластера
    ml(s) {
      const r = rng(9), cl = [[70, 44, C.blue], [150, 82, C.teal], [228, 40, C.pink]];
      axis(s); cl.forEach(([cx, cy, col]) => {
        el('ellipse', { cx, cy, rx: 38, ry: 24, fill: col, opacity: .12, stroke: col, 'stroke-opacity': .5 }, s);
        for (let i = 0; i < 20; i++) el('circle', { cx: cx + gauss(r) * 15, cy: cy + gauss(r) * 10, r: 2.7, fill: col, opacity: .9 }, s);
        el('path', { d: `M ${cx - 5} ${cy} h10 M ${cx} ${cy - 5} v10`, stroke: C.white, 'stroke-width': 2 }, s);
      });
    }
  };
  document.querySelectorAll('[data-viz]').forEach(h => { const k = h.dataset.viz; if (draw[k]) draw[k](svg(h, h.dataset.label || '')); });

  // Диаграмма баллов (из силлабуса): 4 модуля по 5, РК по 10, M5 и M6 по 10, экзамен 40
  const bar = document.getElementById('points-bar');
  if (bar) {
    const parts = [['M1', 5, C.blue, 'нед. 1–2'], ['M2', 5, C.teal, 'нед. 2–3'], ['M3', 5, C.violet, 'нед. 4–5'], ['M4', 5, C.pink, 'нед. 6–7'],
      ['РК1', 10, '#4CC9F0', 'нед. 8'], ['M5', 10, '#2BE7C8', 'нед. 9–11'], ['M6', 10, '#A89BFF', 'нед. 12–14'], ['РК2', 10, '#FF7BAA', 'нед. 15'], ['Экзамен', 40, '#EAF2FF', 'нед. 16–17']];
    parts.forEach(([n, v, col, wk]) => { const s = document.createElement('div'); s.className = 'seg'; s.style.flex = v; s.style.background = col; s.title = `${n}: ${v} баллов (${wk})`; s.innerHTML = `${v}<small>${n}</small>`; bar.appendChild(s); });
  }
})();
