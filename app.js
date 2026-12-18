// JINK.NET app: tema, pencarian, render artikel/kategori/shortcut, tools
(function(){
"use strict";
var D=window.JINK_DATA||{articles:[],tools:[],categories:[],shortcuts:[]};
var $=function(id){return document.getElementById(id)};
var esc=function(s){return String(s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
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
var prefix=location.pathname.indexOf('/kategori/')>=0?'../':'';
var CATCOLOR={'Teknologi':'linear-gradient(135deg,#1e90ff,#19d3da)','AI':'linear-gradient(135deg,#8b5cf6,#1e90ff)','Pendidikan':'linear-gradient(135deg,#0ea5a4,#1e90ff)','Gaming':'linear-gradient(135deg,#7c3aed,#db2777)','Tutorial':'linear-gradient(135deg,#0284c7,#19d3da)','Download':'linear-gradient(135deg,#2563eb,#8b5cf6)','Informasi':'linear-gradient(135deg,#0891b2,#2563eb)'};
var CATSLUG={'Teknologi':'teknologi','AI':'ai','Pendidikan':'pendidikan','Gaming':'gaming','Tutorial':'tutorial','Download':'download','Informasi':'informasi'};
var BULAN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
function fmtDate(d){var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(d||'');return m?parseInt(m[3],10)+' '+BULAN[parseInt(m[2],10)-1]+' '+m[1]:esc(d)}
function catLink(cat){var slug=CATSLUG[cat];return slug?'<a href="'+prefix+'kategori/'+slug+'.html">'+esc(cat)+'</a>':esc(cat)}
function artCard(a){return '<div class="card"><div class="thumb" style="background:'+(CATCOLOR[a.category]||CATCOLOR.Teknologi)+'" aria-hidden="true"><span>'+esc((a.category||'J')[0])+'</span></div><span class="tag">'+catLink(a.category)+'</span><h3><a href="'+prefix+'artikel.html?slug='+encodeURIComponent(a.slug)+'">'+esc(a.title)+'</a></h3><p class="excerpt">'+esc(a.excerpt)+'</p><p class="meta">'+esc(a.category)+' \u00b7 <time datetime="'+esc(a.date)+'">'+fmtDate(a.date)+'</time></p></div>'}
function toolCard(t){return '<div class="card"><h3><a href="'+prefix+'tools.html#'+t.id+'">'+esc(t.name)+'</a></h3><p>'+esc(t.desc)+'</p></div>'}
function fill(id,html){var el=$(id);if(el)el.innerHTML=html||'<p>Belum ada isi.</p>'}
fill('cats',D.categories.map(function(c){return '<div class="card"><h3><a href="kategori/'+c.slug+'.html">'+esc(c.name)+'</a></h3><p>'+esc(c.desc)+'</p></div>'}).join(''));
fill('toolsPick',D.tools.slice(0,6).map(toolCard).join(''));
fill('toolList',D.tools.map(toolCard).join(''));
fill('latest',D.articles.slice(0,6).map(artCard).join(''));
fill('popular',D.articles.filter(function(a){return a.popular}).slice(0,6).map(artCard).join(''));
fill('editor',(D.articles.filter(function(a){return a.popular}).slice(0,3).length?D.articles.filter(function(a){return a.popular}).slice(0,3):D.articles.slice(0,3)).map(artCard).join(''));
document.querySelectorAll('[data-category]').forEach(function(el){
  var cat=el.getAttribute('data-category');
  var list=D.articles.filter(function(a){return a.category===cat||(cat==='AI & Artificial Intelligence'&&a.category==='AI')});
  el.innerHTML=list.length?list.map(artCard).join(''):'<div class="card"><p>Artikel kategori ini segera hadir. Sementara itu buka <a href="'+prefix+'tools.html">Tools Gratis</a> atau <a href="'+prefix+'index.html">beranda</a>.</p></div>';
});
// pencarian
function search(q){
  q=(q||'').toLowerCase().trim();var box=$('results');if(!box)return;
  if(!q){box.innerHTML='';return}
  var arts=D.articles.filter(function(a){return (a.title+' '+a.category+' '+a.excerpt).toLowerCase().indexOf(q)>=0});
  var tls=D.tools.filter(function(t){return (t.name+' '+t.desc).toLowerCase().indexOf(q)>=0});
  box.innerHTML='<h2>Hasil pencarian "'+esc(q)+'"</h2>'+(arts.length||tls.length?
    '<div class="grid">'+tls.map(toolCard).join('')+arts.map(artCard).join('')+'</div>':
    '<p>Tidak ditemukan. Coba kata lain.</p>');
}
var hs=$('heroSearch');
if(hs)hs.onsubmit=function(e){e.preventDefault();search($('q').value)};
var qp=new URLSearchParams(location.search).get('q');
if(qp&&$('q')){$('q').value=qp;search(qp)}
// artikel
var ab=$('articleBox');
if(ab){
  var slug=new URLSearchParams(location.search).get('slug');
  var a=D.articles.filter(function(x){return x.slug===slug})[0];
  if(!a){ab.innerHTML='<article><h1>Artikel tidak ditemukan</h1><p><a href="index.html">Kembali ke beranda</a></p></article>'}
  else{
    var artUrl='https://jinknet.my.id/artikel.html?slug='+encodeURIComponent(a.slug);
    document.title=a.title+' — JINK.NET';
    function setMeta(sel,val){var el=document.querySelector(sel);if(el)el.setAttribute('content',val)}
    setMeta('meta[name=description]',a.metaDescription);
    setMeta('meta[property="og:title"]',a.title+' — JINK.NET');
    setMeta('meta[property="og:description"]',a.metaDescription);
    setMeta('meta[property="og:type"]','article');
    setMeta('meta[property="og:url"]',artUrl);
    setMeta('meta[name="twitter:title"]',a.title+' — JINK.NET');
    setMeta('meta[name="twitter:description"]',a.metaDescription);
    var canon=document.querySelector('link[rel=canonical]');if(canon)canon.href=artUrl;
    document.querySelectorAll('link[rel=alternate][hreflang]').forEach(function(l){l.href=artUrl});
    var faq=(a.faq&&a.faq.length)?'<h2>FAQ</h2>'+a.faq.map(function(f){return '<h3>'+esc(f.q)+'</h3><p>'+esc(f.a)+'</p>'}).join(''):'';
    var heads=[];var tmp=document.createElement('div');tmp.innerHTML=a.bodyHtml;
    tmp.querySelectorAll('h2').forEach(function(h,i){h.id='bagian-'+(i+1);heads.push({id:h.id,text:h.textContent})});
    var tocHtml=heads.length>1?'<nav class="toc" aria-label="Daftar isi"><b>Daftar Isi</b>'+heads.map(function(h){return '<a href="#'+h.id+'">'+esc(h.text)+'</a>'}).join('')+'</nav>':'';
    var sameCat=D.articles.filter(function(x){return x.category===a.category&&x.slug!==a.slug});
    var bacaJuga=sameCat.slice(0,3);
    if(bacaJuga.length<3)bacaJuga=bacaJuga.concat(D.articles.filter(function(x){return x.popular&&x.slug!==a.slug&&bacaJuga.indexOf(x)<0}).slice(0,3-bacaJuga.length));
    var bacaHtml=bacaJuga.length?'<nav class="baca-juga" aria-label="Baca juga"><b>Baca Juga</b>'+bacaJuga.map(function(x){return '<a href="artikel.html?slug='+encodeURIComponent(x.slug)+'">'+esc(x.title)+'</a>'}).join('')+'</nav>':'';
    ab.innerHTML='<nav class="crumb" aria-label="Breadcrumb"><a href="index.html">Beranda</a> / '+catLink(a.category)+' / '+esc(a.title)+'</nav><article><span class="tag">'+catLink(a.category)+'</span><h1>'+esc(a.title)+'</h1><p class="meta">Diterbitkan <time datetime="'+esc(a.date)+'">'+fmtDate(a.date)+'</time> \u00b7 Diperbarui <time datetime="'+esc(a.date)+'">'+fmtDate(a.date)+'</time></p>'+tocHtml+tmp.innerHTML+faq+bacaHtml+
    '<p><button type="button" id="shareBtn">Bagikan</button> <button type="button" class="ghost" id="copyBtn">Salin tautan</button></p></article>';
    var graph=[{'@type':'Article',headline:a.title,description:a.metaDescription,
      mainEntityOfPage:{'@type':'WebPage','@id':artUrl},url:artUrl,
      image:'https://jinknet.my.id/logo.png',inLanguage:'id-ID',articleSection:a.category,
      datePublished:a.date,dateModified:a.date,
      author:{'@type':'Organization',name:'JINK.NET',url:'https://jinknet.my.id/'},
      publisher:{'@type':'Organization',name:'JINK.NET',logo:{'@type':'ImageObject',url:'https://jinknet.my.id/logo.png',width:819,height:294}}}];
    if(a.faq&&a.faq.length)graph.push({'@type':'FAQPage',mainEntity:a.faq.map(function(f){
      return {'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}})});
    var catSlug=CATSLUG[a.category];
    graph.push({'@type':'BreadcrumbList',itemListElement:[
      {'@type':'ListItem',position:1,name:'Beranda',item:'https://jinknet.my.id/'},
      {'@type':'ListItem',position:2,name:a.category,item:catSlug?'https://jinknet.my.id/kategori/'+catSlug+'.html':'https://jinknet.my.id/'},
      {'@type':'ListItem',position:3,name:a.title,item:artUrl}]});
    var ld=document.createElement('script');ld.type='application/ld+json';
    ld.textContent=JSON.stringify({'@context':'https://schema.org','@graph':graph});
    document.head.appendChild(ld);
    var sb=$('shareBtn'),cb=$('copyBtn');
    if(sb)sb.onclick=function(){if(navigator.share)navigator.share({title:a.title,url:location.href});else if(navigator.clipboard)navigator.clipboard.writeText(location.href)};
    if(cb)cb.onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText(location.href);cb.textContent='Tersalin'};
    fill('related',bacaJuga.map(artCard).join(''));
  }
}
// shortcut
var scBox=$('shortcuts');
function scTile(s){return '<a class="card tile" href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(s.name)+' (buka di tab baru)"><div class="ic" style="background:'+esc(s.color||'#1e90ff')+'">'+esc(s.icon||s.name[0])+'</div><h3>'+esc(s.name)+'</h3><p>'+esc(s.note||'')+'</p></a>'}
function renderShortcuts(){
  if(!scBox)return;
  var mine=[];try{mine=JSON.parse(localStorage.getItem('jink-shortcuts')||'[]')}catch(e){}
  scBox.innerHTML=D.shortcuts.concat(mine).map(scTile).join('');
}
renderShortcuts();
var scAdd=$('scAdd');
if(scAdd)scAdd.onclick=function(){
  var name=$('scName').value.trim(),url=$('scUrl').value.trim();
  if(!name||!/^https?:\/\//.test(url)){alert('Isi nama dan alamat lengkap diawali https://');return}
  var mine=[];try{mine=JSON.parse(localStorage.getItem('jink-shortcuts')||'[]')}catch(e){}
  mine.push({name:name,url:url,note:'shortcut saya',icon:name[0].toUpperCase(),color:'#8b5cf6'});
  try{localStorage.setItem('jink-shortcuts',JSON.stringify(mine))}catch(e){}
  $('scName').value='';$('scUrl').value='';renderShortcuts();
};
// ===== tools =====
function download(name,blob){var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(a.href)},2000)}
function loadImg(file,cb){if(!file)return;var img=new Image();img.onload=function(){cb(img)};img.src=URL.createObjectURL(file)}
function canvasBlob(cv,type,q,cb){cv.toBlob(cb,type,q)}
var icGo=$('icGo');
if(icGo)icGo.onclick=function(){var f=$('icFile').files[0];if(!f)return;$('icOut').textContent='Memproses...';
  loadImg(f,function(img){var cv=$('icCanvas');cv.width=img.naturalWidth;cv.height=img.naturalHeight;
  cv.getContext('2d').drawImage(img,0,0);
  canvasBlob(cv,'image/jpeg',($('icQ').value||70)/100,function(b){
    $('icOut').innerHTML='Ukuran awal '+(f.size/1024).toFixed(1)+' KB → hasil '+(b.size/1024).toFixed(1)+' KB. ';
    var btn=document.createElement('button');btn.textContent='Unduh hasil';btn.onclick=function(){download('jinknet-kompres.jpg',b)};$('icOut').appendChild(btn);});});};
var irGo=$('irGo');
if(irGo)irGo.onclick=function(){var f=$('irFile').files[0];if(!f)return;loadImg(f,function(img){
  var w=Math.max(16,parseInt($('irW').value)||800),h=Math.round(img.naturalHeight*w/img.naturalWidth);
  var cv=$('irCanvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(img,0,0,w,h);
  canvasBlob(cv,'image/png',1,function(b){$('irOut').innerHTML='Hasil '+w+'×'+h+' px. ';
  var btn=document.createElement('button');btn.textContent='Unduh hasil';btn.onclick=function(){download('jinknet-resize.png',b)};$('irOut').appendChild(btn);});});};
var cvGo=$('cvGo');
if(cvGo)cvGo.onclick=function(){var f=$('cvFile').files[0];if(!f)return;loadImg(f,function(img){
  var cv=$('cvCanvas');cv.width=img.naturalWidth;cv.height=img.naturalHeight;var ctx=cv.getContext('2d');
  if($('cvFmt').value==='jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height)}
  ctx.drawImage(img,0,0);
  canvasBlob(cv,'image/'+$('cvFmt').value,0.92,function(b){$('cvOut').innerHTML='Selesai. ';
  var btn=document.createElement('button');btn.textContent='Unduh hasil';btn.onclick=function(){download('jinknet-konversi.'+($('cvFmt').value==='jpeg'?'jpg':'png'),b)};$('cvOut').appendChild(btn);});});};
var crGo=$('crGo');
if(crGo)crGo.onclick=function(){var f=$('crFile').files[0];if(!f)return;loadImg(f,function(img){
  var r=parseFloat($('crRatio').value),sw=img.naturalWidth,sh=img.naturalHeight,cw=sw,ch=sw/r;
  if(ch>sh){ch=sh;cw=sh*r}
  var cv=$('crCanvas');cv.width=Math.round(cw);cv.height=Math.round(ch);
  cv.getContext('2d').drawImage(img,(sw-cw)/2,(sh-ch)/2,cw,ch,0,0,cv.width,cv.height);
  canvasBlob(cv,'image/png',1,function(b){$('crOut').innerHTML='Hasil '+cv.width+'×'+cv.height+' px. ';
  var btn=document.createElement('button');btn.textContent='Unduh hasil';btn.onclick=function(){download('jinknet-crop.png',b)};$('crOut').appendChild(btn);});});};
var pdfGo=$('pdfGo');
if(pdfGo)pdfGo.onclick=function(){var f=$('pdfFile').files[0];if(!f)return;loadImg(f,function(img){
  var cv=$('pdfCanvas');cv.width=img.naturalWidth;cv.height=img.naturalHeight;
  var ctx=cv.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(img,0,0);
  canvasBlob(cv,'image/jpeg',0.92,function(b){b.arrayBuffer().then(function(buf){
    var pdf=window.JinkPdf&&window.JinkPdf.jpgToPdfBlob(buf,cv.width,cv.height);
    if(!pdf){$('pdfOut').textContent='Modul PDF belum termuat.';return}
    $('pdfOut').innerHTML='PDF selesai. ';var btn=document.createElement('button');btn.textContent='Unduh PDF';
    btn.onclick=function(){download('jinknet.pdf',pdf)};$('pdfOut').appendChild(btn);});});});};
var wc=$('wcText');
if(wc)wc.oninput=function(){var t=wc.value;
  var words=(t.trim().match(/\S+/g)||[]).length;
  var sent=(t.match(/[.!?]+/g)||[]).length;
  var para=t.trim()?t.trim().split(/\n\s*\n/).length:0;
  $('wcOut').textContent=words+' kata · '+t.length+' karakter · '+t.replace(/\s/g,'').length+' tanpa spasi · '+sent+' kalimat · '+para+' paragraf';};
document.querySelectorAll('[data-case]').forEach(function(b){b.onclick=function(){
  var t=$('ccText').value,m=b.getAttribute('data-case'),r=t;
  if(m==='upper')r=t.toUpperCase();else if(m==='lower')r=t.toLowerCase();
  else if(m==='title')r=t.toLowerCase().replace(/\b\w/g,function(c){return c.toUpperCase()});
  else r=t.toLowerCase().replace(/(^\s*\w|[.!?]\s*\w)/g,function(c){return c.toUpperCase()});
  $('ccOut').textContent=r;};});
var ccCopy=$('ccCopy');if(ccCopy)ccCopy.onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText($('ccOut').textContent)};
var dlGo=$('dlGo');
if(dlGo)dlGo.onclick=function(){var seen={},out=[];
  $('dlText').value.split('\n').forEach(function(l){if(!(l in seen)){seen[l]=1;out.push(l)}});
  $('dlOut').textContent=out.join('\n');};
var dlCopy=$('dlCopy');if(dlCopy)dlCopy.onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText($('dlOut').textContent)};
function num(id){return parseFloat(($(id)||{}).value)||0}
function fmt(n){return n.toLocaleString('id-ID',{maximumFractionDigits:2})}
var calcGo=$('calcGo');
if(calcGo)calcGo.onclick=function(){var e=$('calcExpr').value;
  if(!/^[0-9+\-*/(). %]+$/.test(e)){$('calcOut').textContent='Hanya angka dan + - * / ( ) %';return}
  try{$('calcOut').textContent=e+' = '+fmt(Function('"use strict";return('+e.replace(/%/g,'/100')+')')())}
  catch(err){$('calcOut').textContent='Ekspresi tidak valid.'}};
var dGo=$('dGo');if(dGo)dGo.onclick=function(){var p=num('dPrice'),d=num('dPct');
  $('dOut').textContent='Potongan Rp'+fmt(p*d/100)+' · Bayar Rp'+fmt(p-p*d/100)};
var pGo=$('pGo');if(pGo)pGo.onclick=function(){var w=num('pWhole');
  $('pOut').textContent=w?fmt(num('pPart')/w*100)+'%':'Total tidak boleh 0'};
var ageGo=$('ageGo');if(ageGo)ageGo.onclick=function(){var v=$('ageDate').value;if(!v)return;
  var b=new Date(v),n=new Date(),y=n.getFullYear()-b.getFullYear();
  if(n<new Date(n.getFullYear(),b.getMonth(),b.getDate()))y--;
  $('ageOut').textContent='Umur '+y+' tahun'};
var prGo=$('prGo');if(prGo)prGo.onclick=function(){var c=num('prCost'),s=num('prSell');
  $('prOut').textContent='Keuntungan Rp'+fmt(s-c)+(c?' · Margin '+fmt((s-c)/c*100)+'%':'')};
var netGo=$('netGo');if(netGo)netGo.onclick=function(){
  $('netOut').textContent='Perkiraan '+fmt(num('netHours')*3*(num('netDays')||30))+' GB untuk '+(num('netDays')||30)+' hari (video HD ±3 GB/jam).'};
var qrGo=$('qrGo');
if(qrGo)qrGo.onclick=function(){var t=$('qrText').value.trim()||'https://jinknet.my.id';
  try{window.JinkQR.toCanvas(t,$('qrCanvas'),256);$('qrOut').textContent='QR untuk: '+t}
  catch(e){$('qrOut').textContent='Teks terlalu panjang untuk QR ini, pendekkan.'}};
var qrDl=$('qrDl');if(qrDl)qrDl.onclick=function(){$('qrCanvas').toBlob(function(b){download('jinknet-qr.png',b)})};
var pwGo=$('pwGo');
if(pwGo)pwGo.onclick=function(){var len=Math.min(64,Math.max(8,parseInt($('pwLen').value)||16));
  var chars='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%^&*';
  var arr=new Uint32Array(len);crypto.getRandomValues(arr);
  $('pwOut').textContent=Array.from(arr,function(n){return chars[n%chars.length]}).join('')};
var pwCopy=$('pwCopy');if(pwCopy)pwCopy.onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText($('pwOut').textContent)};
var col=$('colPick');
function colShow(){if(!col)return;var h=col.value;
  var r=parseInt(h.slice(1,3),16),g=parseInt(h.slice(3,5),16),b=parseInt(h.slice(5,7),16);
  $('colOut').textContent='HEX '+h.toUpperCase()+' · RGB '+r+', '+g+', '+b}
if(col){col.oninput=colShow;colShow()}
var colCopy=$('colCopy');if(colCopy)colCopy.onclick=function(){if(navigator.clipboard)navigator.clipboard.writeText(col.value.toUpperCase())};
// barcode Code 39
var C39={'0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw','5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn','A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn','F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn','K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn','P':'nnwnwnnwn','Q':'nnnnnnwww','R':'wnnnnnwwn','S':'nnwnnnwwn','T':'nnnnwnwwn','U':'wwnnnnnnw','V':'nwwnnnnnw','W':'wwwnnnnnn','X':'nwnnwnnnw','Y':'wwnnwnnnn','Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnnwnn',' ':'nwwnnnwnn','*':'nwnnwnwnn'};
var bcGo=$('bcGo');
if(bcGo)bcGo.onclick=function(){var t=($('bcText').value||'JINKNET').toUpperCase().replace(/[^0-9A-Z\-. ]/g,'');
  var code='*'+t+'*',cv=$('bcCanvas'),ctx=cv.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.fillStyle='#000';
  var unit=2,x=20;
  for(var i=0;i<code.length;i++){var pat=C39[code[i]];if(!pat)continue;
    for(var j=0;j<9;j++){var wdt=pat[j]==='w'?3*unit:unit;
      if(j%2===0)ctx.fillRect(x,15,wdt,90);x+=wdt} x+=unit}
  ctx.font='16px monospace';ctx.textAlign='center';ctx.fillText(t,cv.width/2,130);
  $('bcOut').textContent='Barcode Code 39: '+t};
var bcDl=$('bcDl');if(bcDl)bcDl.onclick=function(){$('bcCanvas').toBlob(function(b){download('jinknet-barcode.png',b)})};
})();
