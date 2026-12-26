/* Симулятор M1: запуск, глобальные фильтры (регион, год, отрасль), вкладки сцен, ссылки с параметрами */
(function () {
  const { S, D, $, $$ } = SIM;
  const ORDER = ['dist', 'struct', 'dyn', 'rel', 'pyr'];
  function sync() {
    $('#g-region').value = S.region; $('#g-year').value = S.year; $('#g-ind').value = S.industry;
    const p = new URLSearchParams({ scene: S.scene, region: S.region, year: S.year, ind: S.industry });
    try { history.replaceState(null, '', '#' + p.toString()); } catch (e) { }
    $$('.stab').forEach(b => { const on = b.dataset.sc === S.scene; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    $$('.scene').forEach(s => s.classList.toggle('on', s.id === 'sc-' + S.scene));
    $('#g-ind').closest('label').classList.toggle('dim', S.scene === 'dist' || S.scene === 'pyr');
  }
  function render() { sync(); if (S.scene !== 'pyr' && SIM.scenes.pyr.stop) SIM.scenes.pyr.stop(); SIM.scenes[S.scene].update(); }
  SIM.setRegion = c => { S.region = c; render(); };
  SIM.setYear = y => { S.year = +y; render(); };
  SIM.setIndustry = i => { S.industry = i; render(); };

  async function start() {
    SIM.tipInit();
    try { await SIM.load('../../data/'); } catch (e) {
      $('#sim-error').hidden = false; $('#sim-error').textContent = 'Не удалось загрузить данные (' + e.message + '). Откройте страницу с сайта, а не как локальный файл.'; return;
    }
    D.regions.forEach(r => $('#g-region').add(new Option(r.code === '00' ? 'Казахстан (вся республика)' : r.name, r.code)));
    D.regYears.forEach(y => $('#g-year').add(new Option(y, y)));
    $('#g-ind').add(new Option('Все виды деятельности (итого)', 'ALL'));
    D.industries.filter(i => i.code !== 'T').forEach(i => $('#g-ind').add(new Option(i.code + ' · ' + i.name, i.code)));
    const q = new URLSearchParams(location.hash.slice(1));
    if (ORDER.includes(q.get('scene'))) S.scene = q.get('scene');
    if (D.rname[q.get('region')]) S.region = q.get('region');
    if (D.regYears.includes(+q.get('year'))) S.year = +q.get('year');
    if (q.get('ind') && ($$('#g-ind option').some(o => o.value === q.get('ind')))) S.industry = q.get('ind');
    ORDER.forEach(k => SIM.scenes[k].init());
    $('#g-region').onchange = e => SIM.setRegion(e.target.value);
    $('#g-year').onchange = e => SIM.setYear(e.target.value);
    $('#g-ind').onchange = e => SIM.setIndustry(e.target.value);
    $('#g-reset').onclick = () => { Object.assign(S, { region: '00', year: 2025, industry: 'ALL' }); render(); };
    $$('.stab').forEach(b => b.onclick = () => { S.scene = b.dataset.sc; render(); });
    document.addEventListener('keydown', e => { if (e.target.closest('input,select,textarea')) return; const i = ORDER.indexOf(S.scene); if (e.key === 'ArrowRight' && e.altKey) { S.scene = ORDER[(i + 1) % 5]; render(); } if (e.key === 'ArrowLeft' && e.altKey) { S.scene = ORDER[(i + 4) % 5]; render(); } });
    $('#sim-loading').hidden = true; $('#sim-app').hidden = false;
    render();
  }
  document.addEventListener('DOMContentLoaded', start);
})();
