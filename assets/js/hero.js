/* Интерактивная диаграмма: наблюдения падают в корзины и образуют гистограмму выбранного распределения.
   Можно менять распределение и объём выборки, наводить курсор на столбцы, нажимать «Заново».
   Показано: выборочные x̄ и s приближаются к параметрам распределения по мере роста n. */
(function () {
  const cv = document.getElementById('hero-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const kindEl = $('d-kind'), nEl = $('d-n'), nOut = $('d-nv'), goEl = $('d-go'), curveEl = $('d-curve');
  const C = { blue: '#00BFFF', teal: '#00E5C0', pink: '#FF4F91', violet: '#8B7CFF', white: '#EAF2FF', mute: '#9DB2D6' };

  function randn() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  const sg = x => (x > 0 ? '+' : '−') + Math.abs(x) + 'σ';
  const DISTS = {
    normal: { label: 'N(0; 1)', lo: -3.6, hi: 3.6, bw: 0.24, mu: 0, sd: 1, pmax: 0.3989, pdf: x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI), draw: randn, ticks: [-3, -2, -1, 0, 1, 2, 3], tl: x => x === 0 ? 'μ' : sg(x) },
    uniform: { label: 'U(0; 1)', lo: -0.1, hi: 1.1, bw: 0.05, mu: 0.5, sd: Math.sqrt(1 / 12), pmax: 1, pdf: x => (x >= 0 && x <= 1 ? 1 : 0), draw: Math.random, ticks: [0, 0.25, 0.5, 0.75, 1], tl: x => String(x) },
    expo: { label: 'Exp(1)', lo: 0, hi: 6, bw: 0.2, mu: 1, sd: 1, pmax: 1, pdf: x => (x >= 0 ? Math.exp(-x) : 0), draw: () => -Math.log(1 - Math.random()), ticks: [0, 1, 2, 3, 4, 5, 6], tl: x => String(x) }
  };

  let D, N, BINS, W, H, dpr, left, right, base, unit, counts, parts, total, sum, sumSq, state, stateT, last, hover = -1, idle = 0;

  const xPx = x => left + (x - D.lo) / (D.hi - D.lo) * (right - left);
  const fmt = v => (Math.abs(v) < 10 ? v.toFixed(3) : v.toFixed(1));

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    left = 26; right = W - 26; base = H - 34;
    unit = (base - 66) / (N * D.bw * D.pmax * 1.28);
  }
  function reset() {
    D = DISTS[kindEl ? kindEl.value : 'normal']; N = nEl ? +nEl.value : 800; BINS = Math.round((D.hi - D.lo) / D.bw);
    counts = new Array(BINS).fill(0); parts = []; total = 0; sum = 0; sumSq = 0; state = 'run'; stateT = 0; hover = -1; idle = 0;
    if (nOut) nOut.textContent = N;
    layout();
  }
  function draw1() { let x; do { x = D.draw(); } while (x < D.lo + 0.001 || x >= D.hi - 0.001); return x; }
  function land(x) { const b = Math.min(BINS - 1, Math.max(0, Math.floor((x - D.lo) / D.bw))); counts[b]++; total++; sum += x; sumSq += x * x; }
  function instant() { while (total < N) land(draw1()); parts = []; state = 'hold'; }

  function grid() {
    ctx.lineWidth = 1; ctx.font = '11px ui-monospace,Menlo,monospace'; ctx.textAlign = 'center';
    D.ticks.forEach(t => {
      const x = xPx(t); ctx.strokeStyle = t === D.mu ? 'rgba(157,178,214,.30)' : 'rgba(157,178,214,.10)';
      ctx.beginPath(); ctx.moveTo(x, 36); ctx.lineTo(x, base); ctx.stroke();
      ctx.fillStyle = C.mute; ctx.fillText(D.tl(t), x, base + 17);
    });
    ctx.strokeStyle = 'rgba(157,178,214,.45)'; ctx.beginPath(); ctx.moveTo(left, base); ctx.lineTo(right, base); ctx.stroke();
    // теоретическое среднее μ: розовый маркер на оси
    const mx = xPx(D.mu); ctx.fillStyle = C.pink; ctx.beginPath(); ctx.moveTo(mx, base + 1); ctx.lineTo(mx - 5, base + 9); ctx.lineTo(mx + 5, base + 9); ctx.closePath(); ctx.fill();
  }
  function bars(a) {
    for (let i = 0; i < BINS; i++) {
      const x0 = xPx(D.lo + i * D.bw), x1 = xPx(D.lo + (i + 1) * D.bw), h = counts[i] * unit; if (!h) continue;
      const g = ctx.createLinearGradient(0, base - h, 0, base);
      const hot = i === hover; g.addColorStop(0, `rgba(${hot ? '255,255,255' : '0,229,192'},${.9 * a})`); g.addColorStop(1, `rgba(0,191,255,${(hot ? .8 : .55) * a})`);
      ctx.fillStyle = g; ctx.fillRect(x0 + 1, base - h, Math.max(1, x1 - x0 - 2), h);
      ctx.fillStyle = `rgba(234,242,255,${.9 * a})`; ctx.fillRect(x0 + 1, base - h, Math.max(1, x1 - x0 - 2), 2);
    }
  }
  function curve(a) {
    if (curveEl && !curveEl.checked) return;
    ctx.save(); ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.strokeStyle = `rgba(255,79,145,${.95 * a})`; ctx.shadowColor = C.pink; ctx.shadowBlur = 12; ctx.beginPath();
    let first = true;
    for (let k = 0; k <= 160; k++) {
      const x = D.lo + (D.hi - D.lo) * k / 160, y = base - N * D.bw * D.pdf(x) * unit;
      first ? ctx.moveTo(xPx(x), y) : ctx.lineTo(xPx(x), y); first = false;
    }
    ctx.stroke(); ctx.restore();
  }
  function meanLine(a) {
    if (total < 2) return; const x = xPx(sum / total);
    ctx.save(); ctx.strokeStyle = `rgba(139,124,255,${a})`; ctx.lineWidth = 2; ctx.shadowColor = C.violet; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(x, 42); ctx.lineTo(x, base); ctx.stroke(); ctx.restore();
  }
  function hud(a) {
    const m = total ? sum / total : 0, s = total > 1 ? Math.sqrt(Math.max(0, (sumSq - total * m * m) / (total - 1))) : 0;
    ctx.textAlign = 'left'; ctx.font = '600 13px ui-monospace,Menlo,monospace';
    const t1 = `n = ${total}`, t2 = `x̄ = ${fmt(m)}`, t3 = `s = ${fmt(s)}`; let x = left;
    [[t1, C.white], [t2, C.violet], [t3, C.teal]].forEach(([t, c]) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillText(t, x, 24); x += ctx.measureText(t).width + 16; });
    ctx.globalAlpha = a; ctx.textAlign = 'right'; ctx.font = '600 12px ui-monospace,Menlo,monospace'; ctx.fillStyle = C.pink;
    ctx.fillText(`${D.label}: μ = ${D.mu}, σ = ${D.sd.toFixed(3)}`, right, 44); ctx.globalAlpha = 1;
  }
  function tip() {
    if (hover < 0 || !counts[hover]) return;
    const lo = D.lo + hover * D.bw, hi = lo + D.bw, exp = N * D.bw * D.pdf(lo + D.bw / 2);
    const t1 = `[${(+lo.toFixed(2))}; ${(+hi.toFixed(2))})`, t2 = `наблюдений: ${counts[hover]}`, t3 = `ожидается ≈ ${exp.toFixed(1)}`;
    ctx.font = '12px ui-monospace,Menlo,monospace'; const w = Math.max(ctx.measureText(t1).width, ctx.measureText(t2).width, ctx.measureText(t3).width) + 20;
    let x = (xPx(lo) + xPx(hi)) / 2 - w / 2; x = Math.max(8, Math.min(W - w - 8, x));
    const y = Math.max(34, base - counts[hover] * unit - 74);
    ctx.fillStyle = 'rgba(3,14,36,.92)'; ctx.strokeStyle = 'rgba(0,191,255,.7)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, 58, 8) : ctx.rect(x, y, w, 58); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = C.white; ctx.fillText(t1, x + 10, y + 17); ctx.fillStyle = C.teal; ctx.fillText(t2, x + 10, y + 33); ctx.fillStyle = C.pink; ctx.fillText(t3, x + 10, y + 49);
  }
  function render(a) {
    ctx.clearRect(0, 0, W, H); grid(); bars(a); curve(a); meanLine(a); hud(a);
    parts.forEach(p => { ctx.beginPath(); ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 8; ctx.arc(xPx(p.x), p.y, 2.6, 0, 6.283); ctx.fill(); });
    ctx.shadowBlur = 0; tip();
  }

  function frame(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t; stateT += dt; let a = 1;
    if (state === 'run') {
      const rate = Math.max(2, Math.round(N / 140));
      for (let k = 0; k < rate && total + parts.length < N; k++) parts.push({ x: draw1(), y: 36 + Math.random() * 10, vy: 40 + Math.random() * 60, c: Math.random() < .6 ? C.blue : C.pink });
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i], b = Math.min(BINS - 1, Math.floor((p.x - D.lo) / D.bw)), top = base - (counts[b] + 1) * unit;
        p.vy += 900 * dt; p.y += p.vy * dt; if (p.y >= top) { land(p.x); parts.splice(i, 1); }
      }
      if (total >= N) { state = 'hold'; stateT = 0; }
    } else if (state === 'hold') {
      idle += dt; if (idle > 12) { state = 'fade'; stateT = 0; }      // без взаимодействия: плавный перезапуск
    } else { a = Math.max(0, 1 - stateT / 0.8); if (stateT > 0.8) reset(); }
    render(a); requestAnimationFrame(frame);
  }

  function restart() { reset(); if (reduce) { instant(); render(1); } }
  [kindEl, nEl, goEl, curveEl].forEach(e => e && e.addEventListener(e === goEl ? 'click' : 'input', () => { if (e === curveEl) { idle = 0; if (reduce) render(1); } else restart(); }));
  function pointer(ev) {
    const r = cv.getBoundingClientRect(), px = (ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left; idle = 0;
    const b = Math.floor(((px - left) / (right - left)) * (D.hi - D.lo) / D.bw); hover = b >= 0 && b < BINS ? b : -1; if (reduce) render(1);
  }
  cv.addEventListener('pointermove', pointer); cv.addEventListener('pointerdown', pointer);
  cv.addEventListener('pointerleave', () => { hover = -1; if (reduce) render(1); });
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); if (reduce) render(1); }, 120); });

  reset();
  if (reduce) { instant(); render(1); } else requestAnimationFrame(frame);
})();
