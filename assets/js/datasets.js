(function(){'use strict';
var $=function(s){return document.querySelector(s)};
var esc=function(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var norm=function(s){return String(s).toLowerCase().replace(/ё/g,'е')};
var COL={kz:'#00E5C0',intl:'#00BFFF',econ:'#8B7CFF',repo:'#FF4F91',find:'#FFB84D',learn:'#A3E635',topic:'#4FD1FF',own:'#FF8FB8'};
var D,items=[],st={cat:'',q:'',acc:'',mod:'',code:''};
function host(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return ''}}
function toast(m){var t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='ds-toast';document.body.appendChild(t)}t.textContent=m;t.classList.add('on');clearTimeout(toast.h);toast.h=setTimeout(function(){t.classList.remove('on')},1800)}
function copy(x){function fb(){var a=document.createElement('textarea');a.value=x;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');toast('Скопировано')}catch(e){}document.body.removeChild(a)}
 if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(x).then(function(){toast('Скопировано')},fb);else fb()}
function stats(){var free=items.filter(function(e){return e.access==='Свободный'}).length,code=items.filter(function(e){return e.py||e.r}).length;
 $('#stats').innerHTML='<div><b>'+items.length+'</b><span>источников</span></div><div><b>'+D.cats.length+'</b><span>категорий</span></div><div><b>'+free+'</b><span>свободного доступа</span></div><div><b>'+code+'</b><span>с командой загрузки</span></div>'}
function cats(){var h='<button class="ds-cat" data-c="" aria-pressed="'+(st.cat==='')+'" style="--c:#00BFFF"><b>Все</b><span>'+items.length+'</span></button>';
 D.cats.forEach(function(c){var n=items.filter(function(e){return e.cat===c.id}).length;h+='<button class="ds-cat" data-c="'+c.id+'" aria-pressed="'+(st.cat===c.id)+'" style="--c:'+COL[c.id]+'"><b>'+esc(c.title)+'</b><span>'+n+'</span><i>'+esc(c.desc)+'</i></button>'});
 $('#cats').innerHTML=h}
function match(e){
 if(st.cat&&e.cat!==st.cat)return false;if(st.acc&&e.access!==st.acc)return false;
 if(st.mod&&(' '+e.mods+' ').indexOf(' '+st.mod+' ')<0)return false;if(st.code&&!(e.py||e.r))return false;
 var t=norm(st.q).split(/\s+/).filter(Boolean);for(var i=0;i<t.length;i++){if(e._h.indexOf(t[i])<0)return false}return true}
function card(e){var link=e.url?'<a class="ds-open" href="'+esc(e.url)+'" target="_blank" rel="noopener noreferrer">Открыть ↗</a>':'';
 var mods=e.mods?e.mods.split(' ').map(function(m){return '<span class="ds-m">'+m+'</span>'}).join(''):'';
 var code='';if(e.py||e.r){code='<div class="ds-code">'+(e.py?'<button data-copy="'+e.id+'py" title="Копировать">Py</button>':'')+(e.r?'<button data-copy="'+e.id+'r" title="Копировать">R</button>':'')+'</div>'}
 return '<article class="ds-card" style="--c:'+COL[e.cat]+'"><div class="ds-top"><span class="ds-acc a-'+(e.access==='Свободный'?'f':e.access==='Регистрация'?'r':'p')+'">'+esc(e.access)+'</span><span class="ds-sc">'+esc(e.scope)+'</span></div><h3>'+esc(e.name)+'</h3><p>'+esc(e.desc)+'</p>'+(e.py||e.r?'<pre class="ds-snip">'+esc(e.py||e.r)+'</pre>':'')+'<div class="ds-fmt">'+esc(e.fmt)+(e.url?' · '+esc(host(e.url)):'')+'</div><div class="ds-foot"><span>'+mods+'</span>'+code+link+'</div></article>'}
function render(){var f=items.filter(match),h='',seen={};
 if(!f.length){$('#list').innerHTML='<div class="ds-empty"><b>Ничего не найдено</b><p>Уберите фильтры или попробуйте другое слово.</p><button class="ds-btn" id="clr">Сбросить</button></div>';$('#clr').onclick=reset;$('#meta').textContent='';return}
 D.cats.forEach(function(c){var g=f.filter(function(e){return e.cat===c.id});if(!g.length)return;
  h+='<section class="ds-sec" style="--c:'+COL[c.id]+'"><h2>'+esc(c.title)+'<span class="ds-n">'+g.length+'</span></h2><p class="ds-d">'+esc(c.desc)+'</p><div class="ds-grid">'+g.map(card).join('')+'</div></section>'});
 $('#list').innerHTML=h;$('#meta').textContent='Показано '+f.length+' из '+items.length}
function reset(){st={cat:'',q:'',acc:'',mod:'',code:''};$('#q').value='';$('#f-acc').value='';$('#f-mod').value='';$('#f-code').value='';cats();render()}
function init(d){D=d;items=d.items;items.forEach(function(e){e._h=norm([e.name,e.desc,e.scope,e.fmt,e.url,e.mods,e.py,e.r].join(' '))});
 stats();cats();render();
 $('#cats').addEventListener('click',function(ev){var b=ev.target.closest('[data-c]');if(!b)return;st.cat=b.dataset.c;cats();render()});
 var t;$('#q').addEventListener('input',function(){clearTimeout(t);var v=this.value;t=setTimeout(function(){st.q=v;render()},80)});
 $('#f-acc').onchange=function(){st.acc=this.value;render()};$('#f-mod').onchange=function(){st.mod=this.value;render()};$('#f-code').onchange=function(){st.code=this.value;render()};
 $('#list').addEventListener('click',function(ev){var b=ev.target.closest('[data-copy]');if(!b)return;var id=parseInt(b.dataset.copy,10),k=/r$/.test(b.dataset.copy)?'r':'py';var e=items.filter(function(x){return x.id===id})[0];copy(e[k])})}
fetch('data/datasets.json').then(function(r){return r.json()}).then(init).catch(function(){$('#list').innerHTML='<p class="ds-empty">Не удалось загрузить список источников. Обновите страницу.</p>'})
})();
