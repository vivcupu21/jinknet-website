// Jink.Net app: tema, pencarian, render artikel/kategori/shortcut, tools
(function(){
"use strict";
var D=window.JINK_DATA||{articles:[],tools:[],categories:[],shortcuts:[]};
var $=function(id){return document.getElementById(id)};
var esc=function(s){return String(s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
// status artikel: draft tidak tampil; scheduled tampil saat tanggalnya tiba; published tampil
var _now=new Date(),_today=_now.getFullYear()+'-'+String(_now.getMonth()+1).padStart(2,'0')+'-'+String(_now.getDate()).padStart(2,'0');
function isPublished(a){if(a.status==='draft')return false;if(a.status==='scheduled')return a.publishAt?new Date(a.publishAt)<=_now:(a.date||'')<=_today;return true}
D.articles=(D.articles||[]).filter(isPublished);
// meta verifikasi Search Console / Bing: hanya dipasang kalau Ade mengisi kodenya sendiri di data.js config
(function(){var c=D.config||{};
[['google-site-verification',c.googleSiteVerification],['msvalidate.01',c.bingSiteVerification]].forEach(function(pair){
  if(pair[1]){var m=document.createElement('meta');m.name=pair[0];m.content=pair[1];document.head.appendChild(m)}})})();
// bookmark artikel (localStorage, tanpa akun)
function getBookmarks(){try{var b=JSON.parse(localStorage.getItem('jink-bookmarks')||'[]');return Array.isArray(b)?b:[]}catch(e){return[]}}
function setBookmarks(b){try{localStorage.setItem('jink-bookmarks',JSON.stringify(b));return true}catch(e){return false}}
function isBookmarked(slug){return getBookmarks().indexOf(slug)>=0}
function toggleBookmark(slug){var b=getBookmarks(),i=b.indexOf(slug);
  if(i>=0)b.splice(i,1);else b.unshift(slug);return setBookmarks(b)?i<0:i>=0}
function bmBtn(a){var on=isBookmarked(a.slug);
  return '<button type="button" class="ghost bmbtn" data-bm="'+esc(a.slug)+'" aria-pressed="'+on+'" aria-label="'+(on?'Hapus bookmark ':'Bookmark ')+esc(a.title)+'">'+(on?'★ Tersimpan':'☆ Bookmark')+'</button>'}
// tema
try{if(localStorage.getItem('jink-theme')==='light'){document.documentElement.dataset.theme='light';document.body.classList.add('light')}}catch(e){}
var tb=$('themeBtn');
function isLight(){return document.documentElement.dataset.theme==='light'||document.body.classList.contains('light')}
function themeLabel(){if(tb){tb.textContent=isLight()?'Mode gelap':'Mode terang';tb.setAttribute('aria-pressed',isLight()?'true':'false')}}
if(tb){themeLabel();tb.onclick=function(){var light=!isLight();
  if(light){document.documentElement.dataset.theme='light';document.body.classList.add('light')}
  else{delete document.documentElement.dataset.theme;document.body.classList.remove('light')}
  try{localStorage.setItem('jink-theme',light?'light':'dark')}catch(e){}themeLabel()}}
var mb=$('menuBtn'),mn=$('mainNav');
function closeMenu(){if(mn)mn.classList.remove('open');if(mb){mb.setAttribute('aria-expanded','false');mb.setAttribute('aria-label','Buka menu')}}
if(mb&&mn){mb.onclick=function(){var open=mn.classList.toggle('open');mb.setAttribute('aria-expanded',open?'true':'false');mb.setAttribute('aria-label',open?'Tutup menu':'Buka menu')};
mn.querySelectorAll('a').forEach(function(a){a.onclick=closeMenu});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&mn.classList.contains('open')){closeMenu();mb.focus()}})}
var prefix=(location.pathname.indexOf('/kategori/')>=0||location.pathname.indexOf('/artikel/')>=0)?'../':(document.getElementById('notFoundPopular')?'/':'');
var CATCOLOR={'Teknologi':'linear-gradient(135deg,#1e90ff,#19d3da)','AI':'linear-gradient(135deg,#8b5cf6,#1e90ff)','Pendidikan':'linear-gradient(135deg,#0ea5a4,#1e90ff)','Gaming':'linear-gradient(135deg,#7c3aed,#db2777)','Tutorial':'linear-gradient(135deg,#0284c7,#19d3da)','Download':'linear-gradient(135deg,#2563eb,#8b5cf6)','Informasi':'linear-gradient(135deg,#0891b2,#2563eb)'};
var CATSLUG={'Teknologi':'teknologi','AI':'ai','Pendidikan':'pendidikan','Gaming':'gaming','Tutorial':'tutorial','Download':'download','Informasi':'informasi'};
var BULAN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
function fmtDate(d){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||'');return m?parseInt(m[3],10)+' '+BULAN[parseInt(m[2],10)-1]+' '+m[1]:esc(d)}
function catLink(cat){var slug=CATSLUG[cat];return slug?'<a href="'+prefix+'kategori/'+slug+'">'+esc(cat)+'</a>':esc(cat)}
function readMin(a){var w=(a.bodyHtml||a.excerpt||'').replace(/<[^>]+>/g,' ').split(/\s+/).filter(Boolean).length;return Math.max(1,Math.ceil(w/200))}
function artCard(a){return '<div class="card"><div class="thumb">'+(a.cover?'<img src="'+prefix+esc(a.cover)+'" alt="Ilustrasi sampul: '+esc(a.excerpt||a.title)+'" loading="lazy" width="800" height="450">':'<span>'+esc((a.category||'J')[0])+'</span>')+'</div><span class="tag">'+catLink(a.category)+'</span><h3><a class="stretch" href="'+prefix+'artikel/'+encodeURIComponent(a.slug)+'">'+esc(a.title)+'</a></h3><p class="excerpt">'+esc(a.excerpt)+'</p><p class="meta">'+esc(a.category)+' \u00b7 <time datetime="'+esc(a.date)+'">'+fmtDate(a.date)+'</time> \u00b7 '+readMin(a)+' menit baca</p><p class="cardact">'+bmBtn(a)+'</p></div>'}
function toolCard(t){if(t.id==='jpg-png')t=Object.assign({},t,{name:'File Converter Gambar',desc:'Konversi PNG, JPG, dan WebP dua arah tanpa unggah.',iconImg:'ikon/file-converter.svg'});return '<div class="card toolcard"><div class="tic">'+(t.iconImg?'<img src="'+prefix+esc(t.iconImg)+'" alt="Ikon '+esc(t.name)+'" loading="lazy" width="48" height="48">':esc(t.icon||t.name[0]))+'</div><span class="tag">'+esc(t.cat||'Tools')+'</span><h3><a class="stretch" href="'+prefix+'tools#'+t.id+'">'+esc(t.name)+'</a></h3><p>'+esc(t.desc)+'</p><p class="meta"><a class="btn" tabindex="-1" href="'+prefix+'tools#'+t.id+'">Gunakan</a></p></div>'}
function fill(id,html){var el=$(id);if(el&&html)el.innerHTML=html}
fill('cats',D.categories.map(function(c){return '<div class="card catcard">'+(c.image?'<div class="thumb"><img src="'+esc(c.image)+'" alt="Gambar kategori '+esc(c.name)+'" loading="lazy" width="800" height="450"></div>':'')+'<h3><a class="stretch" href="kategori/'+c.slug+'">'+esc(c.name)+'</a></h3><p>'+esc(c.desc)+'</p>'+(c.imageCredit?'<p class="meta">Foto: '+esc(c.imageCredit)+' ('+esc(c.imageLicense||'')+')</p>':'')+'</div>'}).join(''));
fill('toolsPick',D.tools.slice(0,6).map(toolCard).join(''));
(function(){var el=$('toolList');if(!el)return;var groups=['Image Tools','PDF Tools','Text Tools','Calculator Tools','Digital Tools'];
if(D.tools.length)el.innerHTML=groups.map(function(g){var list=D.tools.filter(function(t){return t.cat===g});return list.length?'<section class="block toolgroup" id="grup-'+g.toLowerCase().replace(/[^a-z]+/g,'-')+'"><h2>'+g+'</h2><div class="grid tools-grid">'+list.map(toolCard).join('')+'</div></section>':''}).join('')})();
(function(){var ed=D.articles.filter(function(a){return a.popular}).slice(0,3);if(!ed.length)ed=D.articles.slice(0,3);
var used={};ed.forEach(function(a){used[a.slug]=1});
var lat=D.articles.map(function(a,i){return{a:a,i:i}}).filter(function(x){return !used[x.a.slug]})
.sort(function(p,q){var d=(q.a.date||'').localeCompare(p.a.date||'');return d||p.i-q.i})
.slice(0,6).map(function(x){return x.a});lat.forEach(function(a){used[a.slug]=1});
var pop=D.articles.filter(function(a){return a.popular&&!used[a.slug]}).concat(D.articles.filter(function(a){return !used[a.slug]})).filter(function(a,i,arr){return arr.indexOf(a)===i}).slice(0,6);
pop.forEach(function(a){used[a.slug]=1});
var rec=D.articles.filter(function(a){return !used[a.slug]}).slice(0,6);
fill('editor',ed.map(artCard).join(''));fill('latest',lat.map(artCard).join(''));fill('popular',pop.map(artCard).join(''));fill('rekomendasi',rec.map(artCard).join(''))})();
document.querySelectorAll('[data-category]').forEach(function(el){
  var cat=el.getAttribute('data-category');
  var list=D.articles.filter(function(a){return a.category===cat||(cat==='AI & Artificial Intelligence'&&a.category==='AI')});
  if(!D.articles.length)return;
  if(!list.length){el.innerHTML='<div class="card"><p>Artikel kategori ini segera hadir. Sementara itu buka <a href="'+prefix+'tools">Tools Gratis</a> atau <a href="'+(prefix||'./')+'">beranda</a>.</p></div>';return}
  var per=12,page=0,pages=Math.ceil(list.length/per);
  function draw(){el.innerHTML=list.slice(page*per,page*per+per).map(artCard).join('')+
    (pages>1?'<nav class="pager" aria-label="Halaman daftar artikel"><button type="button" class="ghost" data-pg="-1"'+(page===0?' disabled':'')+'>Sebelumnya</button><span>Halaman '+(page+1)+' dari '+pages+'</span><button type="button" class="ghost" data-pg="1"'+(page>=pages-1?' disabled':'')+'>Berikutnya</button></nav>':'');
    el.querySelectorAll('[data-pg]').forEach(function(b){b.onclick=function(){page+=parseInt(b.getAttribute('data-pg'),10);draw()}})}
  draw();
});
// pencarian
function search(q){
  q=(q||'').toLowerCase().trim();var box=$('results');if(!box)return;
  if(!q){box.innerHTML='';return}
  var words=q.split(/\s+/).filter(Boolean);
  function matchAll(hay){hay=hay.toLowerCase();return words.every(function(w){return hay.indexOf(w)>=0})}
  var arts=D.articles.filter(function(a){return matchAll(a.title+' '+a.category+' '+a.excerpt+' '+((a.tags||[]).join(' ')))});
  var tls=D.tools.filter(function(t){return matchAll(t.name+' '+t.desc+' '+(t.cat||''))});
  var cats=D.categories.filter(function(c){return matchAll(c.name+' '+c.desc)});
  var catCards=cats.map(function(c){return '<div class="card catcard">'+(c.image?'<div class="thumb"><img src="'+prefix+esc(c.image)+'" alt="Gambar kategori '+esc(c.name)+'" loading="lazy" width="800" height="450"></div>':'')+'<span class="tag">Kategori</span><h3><a class="stretch" href="kategori/'+c.slug+'">'+esc(c.name)+'</a></h3><p>'+esc(c.desc)+'</p></div>'}).join('');
  box.innerHTML='<h2>Hasil pencarian "'+esc(q)+'"</h2>'+(arts.length||tls.length||cats.length?
    '<div class="grid">'+catCards+tls.map(toolCard).join('')+arts.map(artCard).join('')+'</div>':
    '<p>Tidak ditemukan. Coba kata lain.</p>');
}
var hs=$('heroSearch');
if(hs)hs.onsubmit=function(e){e.preventDefault();hideSug();search($('q').value)};
// autocomplete pencarian: saran artikel/tools/kategori/tag + navigasi keyboard
function suggestItems(q){
  var items=[],words=q.split(/\s+/).filter(Boolean);
  function matchAll(hay){hay=hay.toLowerCase();return words.every(function(w){return hay.indexOf(w)>=0})}
  D.articles.forEach(function(a){if(matchAll(a.title+' '+a.category+' '+((a.tags||[]).join(' '))))items.push({label:a.title,kind:'Artikel',href:prefix+'artikel/'+encodeURIComponent(a.slug)})});
  D.tools.forEach(function(t){if(matchAll(t.name+' '+t.desc))items.push({label:t.name,kind:'Tools',href:prefix+'tools#'+t.id})});
  D.categories.forEach(function(c){if(matchAll(c.name))items.push({label:c.name,kind:'Kategori',href:prefix+'kategori/'+c.slug+''})});
  var tagSeen={};
  D.articles.forEach(function(a){(a.tags||[]).forEach(function(t){if(matchAll(t)&&!tagSeen[t]){tagSeen[t]=1;items.push({label:'#'+t,kind:'Tag',href:prefix+'tag?tag='+encodeURIComponent(t)})}})});
  return items.slice(0,8);
}
function attachSuggest(input,box){
  if(!input||!box)return;
  var active=-1,items=[];
  function hide(){box.innerHTML='';box.hidden=true;active=-1;input.removeAttribute('aria-activedescendant');input.setAttribute('aria-expanded','false')}
  function draw(){
    box.innerHTML=items.map(function(it,idx){return '<a id="'+box.id+'-opt-'+idx+'" role="option" aria-selected="'+(idx===active)+'" class="'+(idx===active?'sug-on':'')+'" href="'+it.href+'"><span class="tag">'+it.kind+'</span> '+esc(it.label)+'</a>'}).join('');
    box.hidden=!items.length;
    input.setAttribute('aria-expanded',items.length?'true':'false');
    if(active>=0)input.setAttribute('aria-activedescendant',box.id+'-opt-'+active);else input.removeAttribute('aria-activedescendant');
  }
  input.setAttribute('role','combobox');input.setAttribute('aria-autocomplete','list');
  input.setAttribute('aria-controls',box.id);input.setAttribute('aria-expanded','false');
  box.setAttribute('role','listbox');box.setAttribute('aria-label','Saran pencarian');
  input.addEventListener('input',function(){
    var q=input.value.toLowerCase().trim();
    if(q.length<2){items=[];hide();return}
    items=suggestItems(q);active=-1;
    if(!items.length){hide();return}
    draw();
  });
  input.addEventListener('keydown',function(e){
    if(box.hidden||!items.length)return;
    if(e.key==='ArrowDown'){e.preventDefault();active=Math.min(items.length-1,active+1);draw()}
    else if(e.key==='ArrowUp'){e.preventDefault();active=Math.max(-1,active-1);draw()}
    else if(e.key==='Enter'&&active>=0){e.preventDefault();location.href=items[active].href}
    else if(e.key==='Escape'){hide()}
  });
  document.addEventListener('click',function(e){if(!box.contains(e.target)&&e.target!==input)hide()});
  return hide;
}
var hideSug=attachSuggest($('q'),$('suggest'))||function(){};
(function(){var hsInput=$('siteSearch');if(!hsInput||!D.articles.length&&!D.tools.length)return;
  var box=document.createElement('div');box.id='headSuggest';box.className='suggest head-sug';box.hidden=true;
  var form=hsInput.closest?hsInput.closest('form'):null;if(!form)return;form.appendChild(box);attachSuggest(hsInput,box);form.addEventListener('submit',function(ev){if(!hsInput.value.trim()){ev.preventDefault();hsInput.focus()}})})();
var qp=new URLSearchParams(location.search).get('q');
if(qp&&$('q')){$('q').value=qp;search(qp)}
function copyText(t,btn){var old=btn?btn.textContent:'';function ok(){if(btn){btn.textContent='Tersalin';setTimeout(function(){btn.textContent=old},1600)}}function fail(){if(btn){btn.textContent='Gagal menyalin';setTimeout(function(){btn.textContent=old},1600)}}
  function fb(){try{var ta=document.createElement('textarea');ta.value=t;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();var d=document.execCommand('copy');document.body.removeChild(ta);if(d)ok();else fail()}catch(e){fail()}}
  if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(ok,fb);else fb()}
// artikel: URL lama /artikel?slug=... diarahkan ke halaman statis /artikel/<slug>
var ab=$('articleBox');
if(ab){
  var slug=new URLSearchParams(location.search).get('slug');
  var a=D.articles.filter(function(x){return x.slug===slug})[0];
  if(a){location.replace('artikel/'+encodeURIComponent(a.slug))}
  else if(slug){ab.innerHTML='<article><h1>Artikel tidak ditemukan</h1><p>Artikel itu belum terbit atau alamatnya salah. <a href="./">Kembali ke beranda</a></p></article>'}
  else{ab.innerHTML='<article><h1>Artikel Jink.Net</h1><p>Pilih artikel dari <a href="./">beranda</a> atau kategori di menu atas.</p></article>'}
}
// halaman artikel statis: bagikan, salin, status bookmark
(function(){
  var sb=$('shareBtn'),cb=$('copyBtn');
  if(sb)sb.onclick=function(){if(navigator.share){navigator.share({title:document.title,url:location.href}).catch(function(){})}else copyText(location.href,sb)};
  if(cb)cb.onclick=function(){copyText(location.href,cb)};
  document.querySelectorAll('[data-bm]').forEach(function(x){
    var on=isBookmarked(x.getAttribute('data-bm'));
    x.setAttribute('aria-pressed',String(on));x.textContent=on?'\u2605 Tersimpan':'\u2606 Bookmark'});
})();
// shortcut: favorit + cari + kelola shortcut pribadi (localStorage)
var scBox=$('shortcuts');
function scMine(){var m=[];try{m=JSON.parse(localStorage.getItem('jink-shortcuts')||'[]')}catch(e){}if(!Array.isArray(m))m=[];
  return m.filter(function(x){if(!x||!x.name||!x.url)return false;try{var u=new URL(x.url);return u.protocol==='https:'&&u.hostname.indexOf('.')>0}catch(e){return false}})}
function scSaveMine(m){try{localStorage.setItem('jink-shortcuts',JSON.stringify(m));return true}catch(e){return false}}
function scFavs(){var f=[];try{f=JSON.parse(localStorage.getItem('jink-sc-fav')||'[]')}catch(e){}return Array.isArray(f)?f:[]}
function scTile(s,mineIdx){
  var fav=scFavs().indexOf(s.url)>=0;
  return '<div class="sc-wrap"><a class="card tile tile-login" href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(s.name)+' (buka di tab baru)"><div class="ic'+(s.logo?' ic-logo':'')+'"'+(s.logo?'':' style="background:'+esc(s.color||'#1e90ff')+'"')+'>'+(s.logo?'<img src="'+prefix+esc(s.logo)+'" alt="Logo '+esc(s.name)+'" loading="lazy" width="64" height="64">':esc(s.icon||s.name[0]))+'</div><h3>'+esc(s.name)+'</h3></a>'
  +'<button type="button" class="sc-fav'+(fav?' on':'')+'" data-sc-fav="'+esc(s.url)+'" aria-pressed="'+fav+'" aria-label="'+(fav?'Hapus favorit ':'Jadikan favorit ')+esc(s.name)+'" title="Favorit">'+(fav?'\u2605':'\u2606')+'</button>'
  +(mineIdx>=0?'<span class="sc-manage"><button type="button" class="ghost sc-mini" data-sc-edit="'+mineIdx+'">Ubah</button><button type="button" class="ghost sc-mini" data-sc-del="'+mineIdx+'">Hapus</button></span>':'')
  +'</div>'}
function renderShortcuts(){
  if(!scBox)return;
  var mine=scMine();
  var all=D.shortcuts.map(function(s){return{s:s,mine:-1}}).concat(mine.map(function(m,i){return{s:Object.assign({},m,{group:m.group||'Shortcut Saya'}),mine:i}}));
  var favUrls=scFavs();
  var favs=all.filter(function(x){return favUrls.indexOf(x.s.url)>=0});
  var order=['Login Cepat','Produktivitas','AI Tools','Teknologi','Pendidikan','Gaming','Desain','Download','Bermanfaat','Shortcut Saya'];
  var seen={};order.forEach(function(g){seen[g]=1});
  all.forEach(function(x){if(!seen[x.s.group||'Shortcut']){order.push(x.s.group||'Shortcut');seen[x.s.group||'Shortcut']=1}});
  var html='';
  if(favs.length)html+='<section class="block sc-sec" data-group="Favorit"><h2>Favorit</h2><div class="grid sc-grid sc-login">'+favs.map(function(x){return scTile(x.s,x.mine)}).join('')+'</div></section>';
  html+=order.map(function(g){var list=all.filter(function(x){return (x.s.group||'Shortcut')===g});
    return list.length?'<section class="block sc-sec" data-group="'+esc(g)+'">'+(g==='Login Cepat'?'<div class="sc-head"><h2>'+esc(g)+'</h2><form class="gsearch" action="https://www.google.com/search" method="get" target="_blank" rel="noopener" role="search"><img src="'+prefix+'logo/google.png" alt="Logo Google" width="20" height="20"><label class="sr-only" for="googleSearch">Cari di Google</label><input id="googleSearch" type="search" name="q" placeholder="Cari di Google" autocomplete="off" required><button type="submit">Cari</button></form></div>':'<h2>'+esc(g)+'</h2>')+'<div class="grid sc-grid sc-login">'+list.map(function(x){return scTile(x.s,x.mine)}).join('')+'</div></section>':''}).join('');
  scBox.innerHTML=html;var lc=scBox.querySelector('[data-group="Login Cepat"]');if(lc)lc.insertAdjacentHTML('afterend','<section class="block"><h2>Status PC</h2><iframe src="https://aboy204.github.io/status-pc/" title="Status PC" loading="lazy" style="width:100%;height:640px;border:0;border-radius:16px;background:#0f172a"></iframe></section>');=html;
  scFilter();
}
function scFilter(){
  var inp=$('scSearch'),q=inp?inp.value.toLowerCase().trim():'',shown=0,total=0;
  document.querySelectorAll('.sc-sec').forEach(function(sec){
    var vis=0;
    sec.querySelectorAll('.sc-wrap').forEach(function(w){
      total++;var name=(w.querySelector('h3')||{}).textContent||'';
      var ok=!q||name.toLowerCase().indexOf(q)>=0||(sec.getAttribute('data-group')||'').toLowerCase().indexOf(q)>=0;
      w.hidden=!ok;if(ok){vis++;shown++}});
    sec.hidden=vis===0});
  var c=$('scCount');if(c)c.textContent=q?shown+' shortcut cocok':'';
}
var scEditIdx=-1;
function scMsg(t){var m=$('scMsg');if(m)m.textContent=t}
renderShortcuts();
var scSearch=$('scSearch');if(scSearch)scSearch.addEventListener('input',scFilter);
if(scBox)scBox.addEventListener('click',function(e){
  var fav=e.target.closest?e.target.closest('[data-sc-fav]'):null;
  var del=e.target.closest?e.target.closest('[data-sc-del]'):null;
  var ed=e.target.closest?e.target.closest('[data-sc-edit]'):null;
  if(fav){var url=fav.getAttribute('data-sc-fav'),f=scFavs(),i=f.indexOf(url);
    if(i>=0)f.splice(i,1);else f.push(url);
    try{localStorage.setItem('jink-sc-fav',JSON.stringify(f))}catch(err){}
    renderShortcuts();return}
  if(del){var mine=scMine(),idx=parseInt(del.getAttribute('data-sc-del'),10);
    var gone=mine.splice(idx,1)[0];
    if(scSaveMine(mine)){if(gone){var fv=scFavs().filter(function(u){return u!==gone.url});try{localStorage.setItem('jink-sc-fav',JSON.stringify(fv))}catch(e){}}scMsg('Shortcut "'+(gone?gone.name:'')+'" dihapus.');if(scEditIdx===idx)scEditIdx=-1;renderShortcuts()}
    else scMsg('Gagal menghapus, penyimpanan browser penuh.');return}
  if(ed){var m2=scMine(),j=parseInt(ed.getAttribute('data-sc-edit'),10),it=m2[j];if(!it)return;
    scEditIdx=j;$('scName').value=it.name;$('scUrl').value=it.url;
    if($('scGroup'))$('scGroup').value=it.group||'Shortcut Saya';
    $('scAdd').textContent='Simpan Perubahan';scMsg('Mengubah "'+it.name+'", lalu tekan Simpan Perubahan.');
    $('scName').focus()}
});
var scAdd=$('scAdd');
if(scAdd)scAdd.onclick=function(){
  var name=$('scName').value.trim(),url=$('scUrl').value.trim();
  var group=$('scGroup')?$('scGroup').value:'Shortcut Saya';
  var okUrl=false;try{var u=new URL(url);okUrl=u.protocol==='https:'&&!!u.hostname&&u.hostname.indexOf('.')>0}catch(e){}
  if(!name||!okUrl){scMsg('Isi nama dan alamat lengkap diawali https://');return}
  var mine=scMine();
  var dup=mine.some(function(m,i){return m&&m.url===url&&i!==scEditIdx})||D.shortcuts.some(function(s){return s.url===url});
  if(dup){scMsg('Shortcut dengan alamat itu sudah ada.');return}
  var scOldUrl=(scEditIdx>=0&&mine[scEditIdx])?mine[scEditIdx].url:null;
  if(scEditIdx>=0&&mine[scEditIdx]){mine[scEditIdx]={name:name,url:url,note:'shortcut saya',icon:name[0].toUpperCase(),color:'#8b5cf6',group:group};scEditIdx=-1;scAdd.textContent='Tambah';scMsg('Shortcut "'+name+'" diperbarui.')}
  else{mine.push({name:name,url:url,note:'shortcut saya',icon:name[0].toUpperCase(),color:'#8b5cf6',group:group});scMsg('Shortcut "'+name+'" ditambahkan ke grup '+group+'.')}
  if(!scSaveMine(mine)){scMsg('Gagal menyimpan, penyimpanan browser penuh.');return}
  if(scOldUrl&&scOldUrl!==url){var scFv=[],scSeen={};scFavs().forEach(function(u){var v=(u===scOldUrl?url:u);if(!scSeen[v]){scSeen[v]=1;scFv.push(v)}});try{localStorage.setItem('jink-sc-fav',JSON.stringify(scFv))}catch(e){}}
  $('scName').value='';$('scUrl').value='';renderShortcuts();
};
// direktori: cari + filter kategori
(function(){
  var inp=$('dirSearch'),sel=$('dirFilter');if(!inp&&!sel)return;
  function apply(){
    var q=inp?inp.value.toLowerCase().trim():'',cat=sel?sel.value:'',shown=0;
    document.querySelectorAll('section.toolgroup[id^="dir-"]').forEach(function(sec){
      var vis=0;
      sec.querySelectorAll('.card').forEach(function(card){
        var ok=(!cat||sec.id===cat)&&(!q||card.textContent.toLowerCase().indexOf(q)>=0);
        card.hidden=!ok;if(ok){vis++;shown++}});
      sec.hidden=vis===0});
    var c=$('dirCount');if(c)c.textContent=(q||cat)?shown+' situs ditampilkan':'';
  }
  if(inp)inp.addEventListener('input',apply);
  if(sel)sel.addEventListener('change',apply);
})();

// ===== UX tambahan: back to top, reading progress, bookmark, tag, 404 =====
(function(){
  var btn=document.createElement('button');
  btn.type='button';btn.id='backTop';btn.className='back-top';btn.hidden=true;
  btn.setAttribute('aria-label','Kembali ke atas');btn.textContent='\u2191 Atas';
  document.body.appendChild(btn);
  btn.onclick=function(){var rm=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;window.scrollTo({top:0,behavior:rm?'auto':'smooth'})};
  var bar=null;
  if($('articleBox')||$('articleStatic')){bar=document.createElement('div');bar.id='readProgress';
    bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Kemajuan membaca artikel');
    bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','100');bar.setAttribute('aria-valuenow','0');
    document.body.appendChild(bar)}
  function onScroll(){
    var y=window.scrollY||document.documentElement.scrollTop;
    btn.hidden=y<600;
    if(bar){var h=document.documentElement.scrollHeight-window.innerHeight;
      var pct=h>0?Math.min(100,Math.round(y/h*100)):0;
      bar.style.width=pct+'%';bar.setAttribute('aria-valuenow',String(pct))}
  }
  window.addEventListener('scroll',onScroll,{passive:true});onScroll();
})();
// klik bookmark di kartu/artikel (delegasi, kartu hasil render ulang tetap jalan)
document.addEventListener('click',function(e){
  var b=e.target.closest?e.target.closest('[data-bm]'):null;if(!b)return;
  var slug=b.getAttribute('data-bm'),on=toggleBookmark(slug);
  document.querySelectorAll('[data-bm="'+slug+'"]').forEach(function(x){
    x.setAttribute('aria-pressed',String(on));x.textContent=on?'\u2605 Tersimpan':'\u2606 Bookmark'});
  renderBookmarkPage();
});
// halaman bookmark: daftar tersimpan, bisa dibuka + dihapus
function renderBookmarkPage(){
  var box=$('bookmarkList');if(!box)return;
  var slugs=getBookmarks();
  var list=slugs.map(function(slug){return D.articles.filter(function(a){return a.slug===slug})[0]}).filter(Boolean);
  var clearBtn=$('bmClear');
  if(!list.length){box.innerHTML='<div class="card"><p>Belum ada artikel tersimpan. Tekan tombol Bookmark pada artikel untuk menyimpannya di browser ini.</p><p><a class="btn" href="./">Lihat Artikel</a></p></div>';
    if(clearBtn)clearBtn.hidden=true;return}
  if(clearBtn)clearBtn.hidden=false;
  box.innerHTML=list.map(function(a){
    return '<div class="card">'+artCard(a).replace(/^<div class="card">|<\/div>$/g,'')+
      '<p class="cardact"><button type="button" class="ghost" data-bm-del="'+esc(a.slug)+'">Hapus dari bookmark</button></p></div>'}).join('');
  box.querySelectorAll('[data-bm-del]').forEach(function(b){b.onclick=function(){
    setBookmarks(getBookmarks().filter(function(x){return x!==b.getAttribute('data-bm-del')}));
    renderBookmarkPage()}});
}
renderBookmarkPage();
var bmClear=$('bmClear');
if(bmClear)bmClear.onclick=function(){setBookmarks([]);renderBookmarkPage()};
// sistem tag: awan tag + halaman tag
function allTags(){var m={};D.articles.forEach(function(a){(a.tags||[]).forEach(function(t){m[t]=(m[t]||0)+1})});
  return Object.keys(m).sort().map(function(t){return {tag:t,count:m[t]}})}
(function(){var cloud=$('tagCloud');if(!cloud)return;
  cloud.innerHTML=allTags().map(function(x){return '<a class="tag taglink" href="'+prefix+'tag?tag='+encodeURIComponent(x.tag)+'">#'+esc(x.tag)+' ('+x.count+')</a>'}).join(' ')})();
(function(){var box=$('tagList');if(!box)return;
  var tag=(new URLSearchParams(location.search).get('tag')||'').toLowerCase();
  var head=$('tagHead');
  if(!tag){if(head)head.textContent='Semua Tag';
    box.innerHTML='<div class="card"><p>Pilih tag di bawah untuk melihat artikelnya.</p></div>';return}
  var list=D.articles.filter(function(a){return (a.tags||[]).indexOf(tag)>=0});
  document.title='Tag #'+tag+' — Jink.Net';
  var tc=document.querySelector('link[rel=canonical]');if(tc)tc.href='https://jinknet.my.id/tag?tag='+encodeURIComponent(tag);
  var tm=document.querySelector('meta[name=description]');if(tm)tm.setAttribute('content','Artikel Jink.Net dengan tag #'+tag+': '+list.length+' artikel.');
  if(head)head.textContent='Artikel dengan tag #'+tag+' ('+list.length+')';
  box.innerHTML=list.length?list.map(artCard).join(''):
    '<div class="card"><p>Tidak ada artikel dengan tag ini. <a href="./">Kembali ke beranda</a></p></div>';
})();
// 404: artikel populer + tools pilihan
(function(){var box=$('notFoundPopular');if(!box)return;
  var pop=D.articles.filter(function(a){return a.popular}).slice(0,3);
  box.innerHTML=pop.map(artCard).join('')+D.tools.slice(0,3).map(toolCard).join('')})();
// validasi file tools: jenis + ukuran, pesan Bahasa Indonesia
function checkFile(f,opts){
  if(!f){opts.out.textContent='Pilih file dulu.';return false}
  var isImg=/^image\/(jpeg|png|webp)$/.test(f.type||'')||(!f.type&&/\.(jpe?g|png|webp)$/i.test(f.name||'')),isPdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name||'');
  if(opts.img&&!isImg){opts.out.textContent='File "'+f.name+'" bukan gambar. Pilih file gambar JPG, PNG, atau WebP.';return false}
  if(opts.imgTypes&&opts.imgTypes.indexOf(f.type)<0&&!(f.type===''&&/\.(jpe?g|png)$/i.test(f.name||''))){opts.out.textContent='Gambar harus berformat JPG atau PNG.';return false}
  if(opts.pdf&&!isPdf){opts.out.textContent='File "'+f.name+'" bukan PDF. Pilih file berformat PDF.';return false}
  if(f.size>opts.maxMB*1024*1024){opts.out.textContent='Ukuran file '+(f.size/1048576).toFixed(1)+' MB melebihi batas '+opts.maxMB+' MB untuk tools ini. Kecilkan dulu file-nya.';return false}
  return true;
}

// ===== tools =====
function download(name,blob){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},2000)}
function loadImg(file,cb,out){if(!file)return;var img=new Image();img.onload=function(){if(img.naturalWidth>8000||img.naturalHeight>8000||img.naturalWidth*img.naturalHeight>40000000){if(out)out.textContent='Dimensi gambar terlalu besar ('+img.naturalWidth+'\u00d7'+img.naturalHeight+' px). Maksimal 8000 px per sisi dan 40 megapiksel.';return}cb(img)};img.onerror=function(){if(out)out.textContent='Gambar tidak bisa dibaca. Coba file JPG/PNG lain.'};img.src=URL.createObjectURL(file)}
function canvasBlob(cv,type,q,cb){cv.toBlob(cb,type,q)}
var icGo=$('icGo');
if(icGo)icGo.onclick=function(){var f=$('icFile').files[0];if(!checkFile(f,{img:true,maxMB:15,out:$('icOut')}))return;$('icOut').textContent='Memproses...';
  loadImg(f,function(img){var cv=$('icCanvas');cv.width=img.naturalWidth;cv.height=img.naturalHeight;
  var ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(img,0,0);
  canvasBlob(cv,'image/jpeg',($('icQ').value||70)/100,function(b){if(!b){$('icOut').textContent='Kompresi gagal di browser ini. Coba gambar lebih kecil.';return}
    $('icOut').innerHTML='Ukuran awal '+(f.size/1024).toFixed(1)+' KB → hasil '+(b.size/1024).toFixed(1)+' KB.'+(b.size>=f.size?' Hasil tidak lebih kecil dari awal — turunkan kualitas atau pakai file aslinya.':'')+' ';
    var btn=document.createElement('button');btn.textContent='Unduh hasil';btn.onclick=function(){download('jinknet-kompres.jpg',b)};$('icOut').appendChild(btn);});},$('icOut'));};
var irGo=$('irGo');
if(irGo)irGo.onclick=function(){var f=$('irFile').files[0];if(!checkFile(f,{img:true,maxMB:15,out:$('irOut')}))return;loadImg(f,function(img){
  var wReq=parseInt($('irW').value);var w=Math.min(4000,Math.max(16,wReq||800)),h=Math.round(img.naturalHeight*w/img.naturalWidth);
  if(h>4000){h=4000;w=Math.max(16,Math.round(img.naturalWidth*h/img.naturalHeight))}
  if(w*h>16000000){var sc=Math.sqrt(16000000/(w*h));w=Math.max(16,Math.floor(w*sc));h=Math.max(16,Math.floor(h*sc))}
  var cv=$('irCanvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(img,0,0,w,h);
  canvasBlob(cv,'image/png',1,function(b){if(!b){$('irOut').textContent='Resize gagal, hasil terlalu besar. Pakai lebar lebih kecil.';return}$('irOut').innerHTML='Hasil '+w+'×'+h+' px.'+((!wReq||wReq!==w)?' Lebar disesuaikan ke '+w+' px (batas 16–4000 px).':'')+' ';
  var btn=document.createElement('button');btn.textContent='Unduh hasil';btn.onclick=function(){download('jinknet-resize.png',b)};$('irOut').appendChild(btn);});},$('irOut'));};
var cvGo=$('cvGo');
if(cvGo)cvGo.onclick=function(){var f=$('cvFile').files[0];var out=$('cvOut');
  if(!checkFile(f,{img:true,maxMB:15,out:out}))return;
  if(['image/png','image/jpeg','image/webp'].indexOf(f.type)<0&&!(f.type===''&&/\.(png|jpe?g|webp)$/i.test(f.name||''))){out.textContent='Format "'+f.name+'" tidak didukung converter ini. Pilih gambar PNG, JPG, atau WebP.';return}
  var fmt=$('cvFmt').value;
  if(['png','jpeg','webp'].indexOf(fmt)<0){out.textContent='Format hasil tidak dikenal. Pilih PNG, JPG, atau WebP.';return}
  var qEl=$('cvQ'),q=qEl?Math.min(100,Math.max(10,parseInt(qEl.value)||92))/100:0.92;
  out.textContent='Memproses...';
  loadImg(f,function(img){
  var cv=$('cvCanvas');cv.width=img.naturalWidth;cv.height=img.naturalHeight;var ctx=cv.getContext('2d');
  if(fmt==='jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height)}
  ctx.drawImage(img,0,0);
  canvasBlob(cv,'image/'+fmt,q,function(b){
    if(!b){out.textContent='Konversi gagal di browser ini. Coba format hasil lain.';return}
    if(fmt==='webp'&&b.type!=='image/webp'){out.textContent='Browser ini tidak mendukung ekspor WebP, jadi hasil WebP tidak dibuat. Pilih Ke PNG atau Ke JPG, atau coba browser yang lebih baru.';return}
    var ext=fmt==='jpeg'?'jpg':fmt;
    out.innerHTML='Selesai: '+cv.width+'\u00d7'+cv.height+' px, '+(b.size/1024).toFixed(1)+' KB ('+ext.toUpperCase()+'). ';
    var btn=document.createElement('button');btn.textContent='Unduh hasil';btn.onclick=function(){download('jinknet-konversi.'+ext,b)};out.appendChild(btn);});},out);};
var crGo=$('crGo');
if(crGo)crGo.onclick=function(){var f=$('crFile').files[0];if(!checkFile(f,{img:true,maxMB:15,out:$('crOut')}))return;loadImg(f,function(img){
  var r=parseFloat($('crRatio').value),sw=img.naturalWidth,sh=img.naturalHeight,cw=sw,ch=sw/r;
  if(ch>sh){ch=sh;cw=sh*r}
  var cv=$('crCanvas');cv.width=Math.round(cw);cv.height=Math.round(ch);
  cv.getContext('2d').drawImage(img,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,cv.width,cv.height);
  canvasBlob(cv,'image/png',1,function(b){if(!b){$('crOut').textContent='Crop gagal di browser ini. Coba gambar lebih kecil.';return}$('crOut').innerHTML='Hasil '+cv.width+'×'+cv.height+' px. ';
  var btn=document.createElement('button');btn.textContent='Unduh hasil';btn.onclick=function(){download('jinknet-crop.png',b)};$('crOut').appendChild(btn);});},$('crOut'));};
var pdfGo=$('pdfGo');
if(pdfGo)pdfGo.onclick=function(){var f=$('pdfFile').files[0];if(!checkFile(f,{img:true,imgTypes:['image/jpeg','image/png'],maxMB:15,out:$('pdfOut')}))return;loadImg(f,function(img){
  var cv=$('pdfCanvas');cv.width=img.naturalWidth;cv.height=img.naturalHeight;
  var ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(img,0,0);
  canvasBlob(cv,'image/jpeg',0.92,function(b){if(!b){$('pdfOut').textContent='Konversi gambar gagal di browser ini.';return}b.arrayBuffer().then(function(buf){try{
    var pdf=window.JinkPdf&&window.JinkPdf.jpgToPdfBlob(buf,cv.width,cv.height);
    if(!pdf){$('pdfOut').textContent='Modul PDF belum termuat.';return}
    $('pdfOut').innerHTML='PDF selesai. ';var btn=document.createElement('button');btn.textContent='Unduh PDF';
    btn.onclick=function(){download('jinknet.pdf',pdf)};$('pdfOut').appendChild(btn);}catch(e){$('pdfOut').textContent='Gagal membuat PDF dari gambar ini. Coba gambar JPG/PNG lain.'}}).catch(function(){$('pdfOut').textContent='Gagal membaca gambar. Coba file lain.'});});},$('pdfOut'));};
var wc=$('wcText');
if(wc)wc.oninput=function(){var t=wc.value;
  var words=(t.trim().match(/\S+/g)||[]).length;
  var sent=(t.replace(/\d\.\d/g,'00').match(/[.!?]+/g)||[]).length;
  var para=t.trim()?t.trim().split(/\n\s*\n/).length:0;
  $('wcOut').textContent=words+' kata · '+t.length+' karakter · '+t.replace(/\s/g,'').length+' tanpa spasi · '+sent+' kalimat · '+para+' paragraf';};
document.querySelectorAll('[data-case]').forEach(function(b){b.onclick=function(){
  var t=$('ccText').value,m=b.getAttribute('data-case'),r=t;
  if(m==='upper')r=t.toUpperCase();else if(m==='lower')r=t.toLowerCase();
  else if(m==='title')r=t.toLowerCase().replace(/[A-Za-zÀ-ÖØ-öø-ÿĀ-ſƀ-ɏ]+(?:['’][A-Za-zÀ-ÖØ-öø-ÿĀ-ſƀ-ɏ]+)*/g,function(w,off,str){
    return off>0&&/[0-9]/.test(str[off-1])?w:w[0].toUpperCase()+w.slice(1)});
  else r=t.toLowerCase().replace(/(^\s*[a-zà-öø-ÿā-ſƀ-ɏ]|[.!?]\s*[a-zà-öø-ÿā-ſƀ-ɏ])/g,function(c){return c.toUpperCase()});
  $('ccOut').textContent=r;};});
function copyOut(id,btn){var t=$(id).textContent;if(!t){var old=btn.textContent;btn.textContent='Belum ada hasil';setTimeout(function(){btn.textContent=old},1600);return}copyText(t,btn)}
[['ccText','ccOut'],['dlText','dlOut'],['tfText','tfOut']].forEach(function(pair){var el=$(pair[0]);if(el)el.addEventListener('input',function(){$(pair[1]).textContent=''})});
var ccCopy=$('ccCopy');if(ccCopy)ccCopy.onclick=function(){copyOut('ccOut',ccCopy)};
var dlGo=$('dlGo');
if(dlGo)dlGo.onclick=function(){var seen=new Set(),out=[];
  $('dlText').value.split('\n').forEach(function(l){if(!seen.has(l)){seen.add(l);out.push(l)}});
  $('dlOut').textContent=out.join('\n');};
var dlCopy=$('dlCopy');if(dlCopy)dlCopy.onclick=function(){copyOut('dlOut',dlCopy)};
function num(id){return parseFloat(($(id)||{}).value)||0}
function fmt(n){return n.toLocaleString('id-ID',{maximumFractionDigits:2})}
function calcEval(e){var i=0;function ws(){while(e[i]===' ')i++}
  function expr(){var v=term();for(;;){ws();if(e[i]==='+'){i++;v+=term()}else if(e[i]==='-'){i++;v-=term()}else return v}}
  function term(){var v=factor();for(;;){ws();if(e[i]==='*'){i++;v*=factor()}else if(e[i]==='/'){i++;v/=factor()}else return v}}
  function factor(){ws();var v;
    if(e[i]==='-'){i++;v=-factor()}else if(e[i]==='+'){i++;v=factor()}
    else if(e[i]==='('){i++;v=expr();ws();if(e[i]!==')')throw 0;i++}
    else{var m=/^(\d+(?:\.\d*)?|\.\d+)/.exec(e.slice(i));if(!m)throw 0;v=parseFloat(m[0]);i+=m[0].length}
    for(;;){ws();if(e[i]==='%'){i++;v/=100}else return v}}
  var r=expr();ws();if(i<e.length)throw 0;return r}
var calcGo=$('calcGo');
if(calcGo)calcGo.onclick=function(){var raw=$('calcExpr').value.trim();var e=raw.replace(/(\d)\.(\d{3})(?![0-9])/g,'$1$2').replace(/(\d)\.(\d{3})(?![0-9])/g,'$1$2').replace(/,/g,'.');
  if(!/^[0-9+\-*/(). %]+$/.test(e)){$('calcOut').textContent='Hanya angka dan + - * / ( ) %';return}
  try{var r=calcEval(e);$('calcOut').textContent=isFinite(r)?raw+' = '+fmt(r):(/\/\s*0(?![0-9.])/.test(e)?'Hasil tidak terdefinisi (pembagian dengan nol).':'Hasil terlalu besar untuk dihitung.')}
  catch(err){$('calcOut').textContent='Ekspresi tidak valid.'}};
var dGo=$('dGo');if(dGo)dGo.onclick=function(){if($('dPrice').value===''||$('dPct').value===''){$('dOut').textContent='Isi harga dan persen diskon dulu.';return}var p=num('dPrice'),d=num('dPct');if(p<0||d<0||d>100){$('dOut').textContent='Harga tidak boleh negatif dan diskon harus 0\u2013100%.';return}
  $('dOut').textContent='Potongan Rp'+fmt(p*d/100)+' · Bayar Rp'+fmt(p-p*d/100)};
var pGo=$('pGo');if(pGo)pGo.onclick=function(){var w=num('pWhole');
  $('pOut').textContent=w?fmt(num('pPart')/w*100)+'%':'Total tidak boleh 0'};
var ageGo=$('ageGo');if(ageGo)ageGo.onclick=function(){var v=$('ageDate').value;if(!v){$('ageOut').textContent='Pilih tanggal lahir dulu.';return}
  var b=new Date(v),n=new Date();if(isNaN(b)||b>n){$('ageOut').textContent='Tanggal lahir tidak valid atau di masa depan.';return}var y=n.getFullYear()-b.getFullYear();
  if(n<new Date(n.getFullYear(),b.getMonth(),b.getDate()))y--;
  $('ageOut').textContent='Umur '+y+' tahun'};
var prGo=$('prGo');if(prGo)prGo.onclick=function(){var c=num('prCost'),s=num('prSell');
  $('prOut').textContent=(s-c<0?'Kerugian Rp'+fmt(c-s):'Keuntungan Rp'+fmt(s-c))+(c?' · Margin '+fmt((s-c)/c*100)+'%':'')};
var netGo=$('netGo');if(netGo)netGo.onclick=function(){if(num('netHours')<0||num('netDays')<0){$('netOut').textContent='Jam dan hari tidak boleh negatif.';return}
  if(num('netHours')>24){$('netOut').textContent='Jam video per hari maksimal 24 jam.';return}
  var nd=$('netDays').value===''?30:num('netDays');$('netOut').textContent='Perkiraan '+fmt(num('netHours')*3*nd)+' GB untuk '+nd+' hari (video HD ±3 GB/jam).'};
var qrGo=$('qrGo');
function qrReset(){var cv=$('qrCanvas');if(!cv)return;delete cv.dataset.done;
  var ctx=cv.getContext('2d');if(ctx)ctx.clearRect(0,0,cv.width,cv.height)}
if($('qrText'))$('qrText').addEventListener('input',function(){qrReset();if($('qrOut'))$('qrOut').textContent=''})
if(qrGo)qrGo.onclick=function(){var t=$('qrText').value.trim()||'https://jinknet.my.id';
  try{window.JinkQR.toCanvas(t,$('qrCanvas'),256);$('qrOut').textContent='QR untuk: '+t;$('qrCanvas').dataset.done='1'}
  catch(e){qrReset();$('qrOut').textContent='Teks terlalu panjang untuk QR ini, pendekkan.'}};
var qrDl=$('qrDl');if(qrDl)qrDl.onclick=function(){if(!$('qrCanvas').dataset.done){$('qrOut').textContent='Buat QR dulu, baru unduh.';return}$('qrCanvas').toBlob(function(b){download('jinknet-qr.png',b)})};
var pwGo=$('pwGo');
if(pwGo)pwGo.onclick=function(){var len=Math.min(64,Math.max(8,parseInt($('pwLen').value)||16));
  var chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*';
  var arr=new Uint32Array(len);crypto.getRandomValues(arr);
  $('pwOut').textContent=Array.from(arr,function(n){return chars[n%chars.length]}).join('')};
var pwCopy=$('pwCopy');if(pwCopy)pwCopy.onclick=function(){if(!$('pwOut').textContent||$('pwOut').textContent==='Buat password dulu.'){$('pwOut').textContent='Buat password dulu.';return}copyText($('pwOut').textContent,pwCopy)};
var col=$('colPick');
function colShow(){if(!col)return;var h=col.value;
  var r=parseInt(h.slice(1,3),16),g=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16);
  var mx=Math.max(r,g,b)/255,mn=Math.min(r,g,b)/255,l=(mx+mn)/2,hh=0,ss=0;
  if(mx!==mn){var dd=mx-mn;ss=l>0.5?dd/(2-mx-mn):dd/(mx+mn);
    if(mx===r/255)hh=((g-b)/255/dd+(g<b?6:0));else if(mx===g/255)hh=(b-r)/255/dd+2;else hh=(r-g)/255/dd+4;hh*=60}
  $('colOut').textContent='HEX '+h.toUpperCase()+' · RGB '+r+', '+g+', '+b+' · HSL '+Math.round(hh)+', '+Math.round(ss*100)+'%, '+Math.round(l*100)+'%'}
if(col){col.oninput=colShow;colShow()}
var colCopy=$('colCopy');if(colCopy)colCopy.onclick=function(){copyText(col.value.toUpperCase(),colCopy)};
// barcode Code 39
var C39={'0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw','5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn','A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn','F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn','K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn','P':'nnwnwnnwn','Q':'nnnnnnwww','R':'wnnnnnwwn','S':'nnwnnnwwn','T':'nnnnwnwwn','U':'wwnnnnnnw','V':'nwwnnnnnw','W':'wwwnnnnnn','X':'nwnnwnnnw','Y':'wwnnwnnnn','Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnnwnn',' ':'nwwnnnwnn','*':'nwnnwnwnn'};
var bcGo=$('bcGo');
if(bcGo)bcGo.onclick=function(){var raw=$('bcText').value,t=raw.toUpperCase(),cv=$('bcCanvas');
  function bcFail(msg){delete cv.dataset.done;var c=cv.getContext('2d');if(c)c.clearRect(0,0,cv.width,cv.height);$('bcOut').textContent=msg}
  var bad=[];t.split('').forEach(function(ch){if(!C39[ch]||ch==='*'){if(bad.indexOf(ch)<0)bad.push(ch)}});
  if(bad.length){bcFail('Karakter tidak didukung barcode Code 39: '+bad.join(' ')+'. Pakai huruf, angka, spasi, - atau . saja.');return}
  if(!t.trim()){bcFail('Isi teks barcode dulu (huruf atau angka).');return}
  if(t.length>100){bcFail('Teks barcode maksimal 100 karakter, pendekkan.');return}
  var code='*'+t+'*';cv.width=Math.max(520,40+code.length*32);var ctx=cv.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.fillStyle='#000';
  var unit=2,x=20;
  for(var i=0;i<code.length;i++){var pat=C39[code[i]];if(!pat)continue;
    for(var j=0;j<9;j++){var wdt=pat[j]==='w'?3*unit:unit;
      if(j%2===0)ctx.fillRect(x,15,wdt,90);x+=wdt} x+=unit}
  ctx.font='16px monospace';ctx.textAlign='center';ctx.fillText(t,cv.width/2,130);
  $('bcOut').textContent='Barcode Code 39: '+t;cv.dataset.done='1'};
if($('bcText'))$('bcText').addEventListener('input',function(){var cv=$('bcCanvas');if(cv){delete cv.dataset.done;var c=cv.getContext('2d');if(c)c.clearRect(0,0,cv.width,cv.height)}if($('bcOut'))$('bcOut').textContent=''});
var bcDl=$('bcDl');if(bcDl)bcDl.onclick=function(){if(!$('bcCanvas').dataset.done){$('bcOut').textContent='Buat barcode dulu, baru unduh.';return}$('bcCanvas').toBlob(function(b){download('jinknet-barcode.png',b)})};

// PDF merger/splitter/compressor + text formatter
function pdfErr(el,e){el.textContent='Gagal: '+((e&&e.message)||e)}
var pmGo=$('pmGo');
if(pmGo)pmGo.onclick=function(){var fs=$('pmFiles').files;if(fs.length<2){$('pmOut').textContent='Pilih minimal 2 file PDF.';return}
  if(fs.length>20){$('pmOut').textContent='Maksimal 20 file PDF sekali gabung.';return}
  var total=0;for(var i=0;i<fs.length;i++){if(!checkFile(fs[i],{pdf:true,maxMB:25,out:$('pmOut')}))return;total+=fs[i].size}
  if(total>50*1024*1024){$('pmOut').textContent='Total ukuran '+(total/1048576).toFixed(1)+' MB melebihi batas 50 MB. Gabung sebagian dulu.';return}
  $('pmOut').textContent='Menggabungkan...';
  Promise.all(Array.from(fs,function(f){return f.arrayBuffer()})).then(function(bufs){return window.JinkPdf.mergePdfs(bufs)})
  .then(function(blob){$('pmOut').innerHTML='Selesai, '+(blob.size/1024).toFixed(1)+' KB. ';
    var b=document.createElement('button');b.textContent='Unduh PDF gabungan';b.onclick=function(){download('jinknet-gabungan.pdf',blob)};$('pmOut').appendChild(b)})
  .catch(function(e){pdfErr($('pmOut'),e)})};
var psGo=$('psGo');
if(psGo)psGo.onclick=function(){var f=$('psFile').files[0];if(!checkFile(f,{pdf:true,maxMB:25,out:$('psOut')}))return;
  $('psOut').textContent='Memproses...';
  (function(){var pv=$('psPages').value.trim();
  if(pv&&!/^[0-9,\-\s]+$/.test(pv)){$('psOut').textContent='Format halaman tidak valid. Contoh: 1-3,5';return}
  f.arrayBuffer().then(function(buf){return window.JinkPdf.splitPdf(buf,pv)})
  .then(function(blob){$('psOut').innerHTML='Selesai, '+(blob.size/1024).toFixed(1)+' KB. ';
    var b=document.createElement('button');b.textContent='Unduh hasil split';b.onclick=function(){download('jinknet-split.pdf',blob)};$('psOut').appendChild(b)})
  .catch(function(e){pdfErr($('psOut'),e)})})()};
var pcGo=$('pcGo');
if(pcGo)pcGo.onclick=function(){var f=$('pcFile').files[0];if(!checkFile(f,{pdf:true,maxMB:25,out:$('pcOut')}))return;
  $('pcOut').textContent='Memproses...';
  f.arrayBuffer().then(function(buf){return window.JinkPdf.compressPdf(buf)})
  .then(function(r){$('pcOut').innerHTML='Ukuran awal '+(r.before/1024).toFixed(1)+' KB → hasil '+(r.after/1024).toFixed(1)+' KB'+(r.after>=r.before?' (sudah padat, tidak bisa lebih kecil dengan cara ini)':'')+'. ';
    var b=document.createElement('button');b.textContent='Unduh PDF hasil';b.onclick=function(){download('jinknet-kompres.pdf',r.blob)};$('pcOut').appendChild(b)})
  .catch(function(e){pdfErr($('pcOut'),e)})};
var tfGo=$('tfGo');
if(tfGo)tfGo.onclick=function(){var lines=$('tfText').value.split('\n');
  if($('tfSpace').checked)lines=lines.map(function(l){return l.replace(/[ \t]+/g,' ').trim()});
  if($('tfBlank').checked)lines=lines.filter(function(l){return l.trim()!==''});
  if($('tfSort').checked)lines=lines.slice().sort(function(a,b){return a.localeCompare(b,'id')});
  if($('tfNum').checked)lines=lines.map(function(l,i){return (i+1)+'. '+l});
  $('tfOut').textContent=lines.join('\n')};
var tfCopy=$('tfCopy');if(tfCopy)tfCopy.onclick=function(){copyOut('tfOut',tfCopy)};
var tfDl=$('tfDl');if(tfDl)tfDl.onclick=function(){
  if(!$('tfOut').textContent&&tfGo)tfGo.onclick();
  if(!$('tfOut').textContent){$('tfOut').textContent='Tulis teks dulu, lalu rapikan sebelum unduh.';return}
  download('jinknet-teks.txt',new Blob([$('tfOut').textContent],{type:'text/plain'}))};
// halaman penulis: artikel terbaru Tim Jink.Net dari data.js
(function(){var box=$('authorArticles');if(!box)return;
  var list=D.articles.slice().sort(function(a,b){return (b.date||'').localeCompare(a.date||'')});
  var cnt=$('authorCount');
  if(cnt)cnt.textContent=list.length?('Total '+list.length+' artikel diterbitkan. Berikut 12 artikel terbaru:'):'Belum ada artikel terbit.';
  if(list.length)box.innerHTML=list.slice(0,12).map(artCard).join('');
})();
// kartu Text to Speech di daftar tools bila data.js belum memuatnya (tidak dobel setelah data digabung)
(function(){var el=$('toolList');if(!el)return;
  if(D.tools.some(function(t){return t.id==='text-to-speech'}))return;
  var grp=document.getElementById('grup-text-tools');if(!grp)return;
  var grid=grp.querySelector('.grid');if(!grid)return;
  var d=document.createElement('div');d.className='card toolcard';
  d.innerHTML='<div class="tic"><img src="'+prefix+'ikon/text-to-speech.svg" alt="Ikon Text to Speech" loading="lazy" width="48" height="48"></div><span class="tag">Text Tools</span><h3><a class="stretch" href="'+prefix+'tools#text-to-speech">Text to Speech</a></h3><p>Bacakan teks dengan suara bawaan browser.</p><p class="meta"><a class="btn" tabindex="-1" href="'+prefix+'tools#text-to-speech">Gunakan</a></p>';
  grid.appendChild(d);
})();
// Text to Speech: speechSynthesis bawaan browser, tanpa unduh audio
(function(){var play=$('ttsPlay');if(!play)return;
  var out=$('ttsOut'),voiceSel=$('ttsVoice'),langSel=$('ttsLang'),rateEl=$('ttsRate'),rateVal=$('ttsRateVal');
  if(!('speechSynthesis' in window)||typeof SpeechSynthesisUtterance==='undefined'){
    out.textContent='Browser ini tidak mendukung Text to Speech (speechSynthesis tidak tersedia). Coba browser yang lebih baru.';
    ['ttsPlay','ttsPause','ttsStop'].forEach(function(id){var b=$(id);if(b)b.disabled=true});
    return;
  }
  var voices=[];
  function fillVoices(){
    voices=window.speechSynthesis.getVoices()||[];
    var lang=langSel?langSel.value:'id-ID';
    var sorted=voices.slice().sort(function(a,b){
      var am=(a.lang||'').toLowerCase().indexOf(lang.slice(0,2).toLowerCase())===0?0:1;
      var bm=(b.lang||'').toLowerCase().indexOf(lang.slice(0,2).toLowerCase())===0?0:1;
      return am-bm||String(a.name).localeCompare(String(b.name));});
    voiceSel.innerHTML='';
    if(!sorted.length){var o=document.createElement('option');o.value='';o.textContent='Suara bawaan browser';voiceSel.appendChild(o);return}
    sorted.forEach(function(v){var o=document.createElement('option');
      o.value=v.name;o.textContent=v.name+' ('+(v.lang||'?')+')';voiceSel.appendChild(o)});
    var match=sorted.filter(function(v){return (v.lang||'').toLowerCase()===lang.toLowerCase()})[0]
      ||sorted.filter(function(v){return (v.lang||'').toLowerCase().indexOf(lang.slice(0,2).toLowerCase())===0})[0];
    if(match)voiceSel.value=match.name;
  }
  fillVoices();
  if(typeof window.speechSynthesis.addEventListener==='function')window.speechSynthesis.addEventListener('voiceschanged',fillVoices);
  else window.speechSynthesis.onvoiceschanged=fillVoices;
  if(langSel)langSel.onchange=fillVoices;
  function showRate(){if(rateVal&&rateEl)rateVal.textContent=Number(rateEl.value).toFixed(1)+'x'}
  if(rateEl){rateEl.oninput=showRate;showRate()}
  var stopped=false;
  function chunks(text){
    var parts=text.replace(/\s+/g,' ').match(/[^.!?\n]+[.!?]?/g)||[text],out2=[],cur='';
    parts.forEach(function(p){p=p.trim();if(!p)return;
      while(p.length>180){if(cur){out2.push(cur);cur=''}out2.push(p.slice(0,180));p=p.slice(180)}
      if((cur+' '+p).trim().length>180){out2.push(cur);cur=p}else cur=(cur+' '+p).trim();});
    if(cur)out2.push(cur);
    return out2;
  }
  play.onclick=function(){
    var synth=window.speechSynthesis;
    if(synth.paused&&synth.speaking){synth.resume();out.textContent='Melanjutkan bacaan...';return}
    var text=($('ttsText').value||'').trim();
    if(!text){out.textContent='Tulis teks dulu, lalu tekan Play.';return}
    synth.cancel();stopped=false;
    var list=chunks(text),i=0;
    var voice=voices.filter(function(v){return v.name===voiceSel.value})[0]||null;
    out.textContent='Membaca '+list.length+' bagian teks...';
    function next(){
      if(stopped||i>=list.length){if(!stopped)out.textContent='Selesai membaca.';return}
      var u=new SpeechSynthesisUtterance(list[i++]);
      u.lang=langSel?langSel.value:'id-ID';
      if(voice){u.voice=voice;if(voice.lang)u.lang=voice.lang}
      u.rate=rateEl?Math.min(2,Math.max(0.5,parseFloat(rateEl.value)||1)):1;
      u.onend=next;
      u.onerror=function(e){if(!stopped&&e.error!=='interrupted'&&e.error!=='canceled')out.textContent='Bacaan berhenti: '+(e.error||'kesalahan suara browser')};
      synth.speak(u);
    }
    next();
  };
  var pause=$('ttsPause');
  if(pause)pause.onclick=function(){var synth=window.speechSynthesis;
    if(synth.speaking&&!synth.paused){synth.pause();out.textContent='Dijeda. Tekan Play untuk melanjutkan.'}
    else if(synth.paused){synth.resume();out.textContent='Melanjutkan bacaan...'}
    else out.textContent='Belum ada bacaan berjalan.'};
  var stop=$('ttsStop');
  if(stop)stop.onclick=function(){stopped=true;window.speechSynthesis.cancel();out.textContent='Bacaan dihentikan.'};
})();
})();
// dashboard: ciutkan sidebar + scrim drawer
(function(){var g=function(id){return document.getElementById(id)};var c=g('sbCollapse'),sc=g('sbScrim'),sb=g('mainNav'),mb2=g('menuBtn');
function syncSb(){var mini=document.documentElement.classList.contains('sb-mini');if(c){c.setAttribute('aria-pressed',mini?'true':'false');c.setAttribute('aria-label',mini?'Lebarkan menu':'Ciutkan menu')}}
if(c){syncSb();c.onclick=function(){if(window.innerWidth<=900)return;var mini=document.documentElement.classList.toggle('sb-mini');try{localStorage.setItem('jink-sb',mini?'mini':'full')}catch(e){}syncSb()}}
if(sb&&sc){new MutationObserver(function(){sc.hidden=!sb.classList.contains('open')}).observe(sb,{attributes:true,attributeFilter:['class']});
sc.onclick=function(){sb.classList.remove('open');sc.hidden=true;if(mb2){mb2.setAttribute('aria-expanded','false');mb2.focus()}}}})();
