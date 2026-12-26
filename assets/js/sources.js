(function(){
  var tiles=[].slice.call(document.querySelectorAll('.stile')),panels=[].slice.call(document.querySelectorAll('.spanel'));
  function show(id,push){
    if(!document.getElementById('s-'+id))id='main';
    tiles.forEach(function(t){var on=t.dataset.s===id;t.classList.toggle('on',on);t.setAttribute('aria-selected',on)});
    panels.forEach(function(p){p.classList.toggle('on',p.id==='s-'+id)});
    if(push)try{history.replaceState(null,'','#'+id)}catch(e){}
  }
  tiles.forEach(function(t){t.addEventListener('click',function(){show(t.dataset.s,true)})});
  show((location.hash||'').slice(1)||'main',false);
  window.addEventListener('hashchange',function(){show(location.hash.slice(1),false)});
})();
