(function () {
  var box = document.getElementById('vgrid'); if (!box || !window.VIDEOS) return;
  var imgs = document.currentScript.src.replace(/js\/videos\.js.*$/, 'img/modules/');   // обложки плейлистов
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var only = box.getAttribute('data-module');   // на странице модуля: показать только его видео
  function url(v) { return v.type === 'playlist' ? 'https://www.youtube.com/playlist?list=' + v.list : 'https://youtu.be/' + v.id; }
  function embed(v) { return v.type === 'playlist' ? 'https://www.youtube.com/embed/videoseries?list=' + v.list + '&autoplay=1' : 'https://www.youtube.com/embed/' + v.id + '?autoplay=1&rel=0'; }
  function render(filter) {
    var list = window.VIDEOS.filter(function (v) { return filter === 'all' || v.module === filter; });
    box.innerHTML = list.map(function (v, i) {
      var th = v.id ? 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg' : v.cover ? imgs + v.cover : '';
      return '<article class="vcard"><button class="vthumb" type="button" data-i="' + i + '" aria-label="Смотреть: ' + esc(v.title) + '"><img src="' + th + '" alt="" loading="lazy" onerror="this.style.opacity=0"><span class="play" aria-hidden="true"></span></button>' +
        '<div class="vbody"><div class="vmeta">' + (only ? (i + 1) + '. ' + esc(v.topic) : esc(window.MODULE_NAMES[v.module] || '')) + (v.type === 'playlist' ? ' · плейлист' : '') + (v.dur ? ' · ' + esc(v.dur) : '') + '</div><h3>' + esc(v.title) + '</h3><p>' + esc(v.desc) + '</p>' +
        '<a class="vlink" href="' + url(v) + '" target="_blank" rel="noopener noreferrer">' + (v.type === 'playlist' ? 'Открыть плейлист' : 'Смотреть на YouTube') + '<span aria-hidden="true">→</span></a></div></article>';
    }).join('') || '<div class="stub"><p>Для этого модуля видео пока нет.</p></div>';
    Array.prototype.forEach.call(box.querySelectorAll('.vthumb'), function (b) {
      b.addEventListener('click', function () {
        var v = list[+b.dataset.i];
        b.outerHTML = '<iframe class="vframe" src="' + embed(v) + '" title="' + esc(v.title) + '" allowfullscreen allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>';
      });
    });
  }
  if (only) { render(only); return; }
  var f = document.getElementById('vfilter');
  var mods = {}; window.VIDEOS.forEach(function (v) { mods[v.module] = 1; });
  f.innerHTML = '<button class="chip on" data-f="all" type="button">Все</button>' + Object.keys(mods).sort().map(function (m) { return '<button class="chip" data-f="' + m + '" type="button">' + m.toUpperCase() + '</button>'; }).join('');
  f.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; Array.prototype.forEach.call(f.children, function (c) { c.classList.toggle('on', c === b); }); render(b.dataset.f); });
  render('all');
})();
