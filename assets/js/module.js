/* Страница модуля: выбор раздела по плитке, адрес вида #lecture */
(function () {
  const tiles = Array.from(document.querySelectorAll('.stile')), panels = Array.from(document.querySelectorAll('.spanel'));
  function open(id) {
    const t = tiles.find(x => x.dataset.s === id) || tiles[0];
    tiles.forEach(x => x.classList.toggle('on', x === t));
    panels.forEach(p => p.classList.toggle('on', p.id === 's-' + t.dataset.s));
  }
  tiles.forEach(t => t.addEventListener('click', () => { open(t.dataset.s); history.replaceState(null, '', '#' + t.dataset.s); document.getElementById('s-' + t.dataset.s).scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }));
  open(location.hash.slice(1));
  window.addEventListener('hashchange', () => open(location.hash.slice(1)));
})();
