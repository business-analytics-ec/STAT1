/* Общие скрипты: появление блоков, картинки плиток (png/jpg/jpeg/webp), видео YouTube по клику. */
(function () {
  // 1. Плавное появление. Если скрипт не сработал, блоки остаются видимыми (класс js ставится в <head>)
  const els = document.querySelectorAll('.reveal'), show = e => e.classList.add('in');
  if (!('IntersectionObserver' in window)) els.forEach(show);
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { threshold: .08 });
    els.forEach((e, i) => { e.style.transitionDelay = (i % 5) * 60 + 'ms'; if (e.getBoundingClientRect().top < window.innerHeight) show(e); else io.observe(e); });
    setTimeout(() => els.forEach(e => { if (!e.classList.contains('in') && e.getBoundingClientRect().top < window.innerHeight * 1.2) show(e); }), 1500);
  }

  // 3. Видео: превью, при нажатии загружается плеер YouTube (так страница быстрее и не шлёт данные до нажатия)
  const v = document.getElementById('vid');
  if (v) {
    const play = v.querySelector('.vplay'), id = v.dataset.id;
    if (play) play.addEventListener('click', () => {
      v.innerHTML = '<iframe src="https://www.youtube.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1" title="Приветственное видео курса" ' +
        'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>';
    });
    const th = v.querySelector('img');
    if (th) th.addEventListener('error', function f() { th.removeEventListener('error', f); th.addEventListener('error', () => th.remove(), { once: true }); th.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; });
  }
})();
