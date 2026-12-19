/* Formulir kontak JINK.NET via Formspree (persetujuan Ade 19 Des 2026) */
(function(){
  var form=document.getElementById('contactForm');
  if(!form) return;
  var status=document.getElementById('contactStatus');
  var btn=document.getElementById('contactSubmit');
  form.addEventListener('submit',function(e){
    e.preventDefault();
    if(!form.checkValidity()){ form.reportValidity(); return; }
    var widget=form.querySelector('.g-recaptcha');
    if(widget&&widget.getAttribute('data-sitekey')==='SITE_KEY_DARI_ADE'){ status.textContent='Verifikasi captcha belum aktif. Coba lagi nanti.'; return; }
    var token=form.querySelector('[name="g-recaptcha-response"]');
    if(!token||!token.value){ status.textContent='Centang kotak verifikasi dulu sebelum mengirim.'; return; }
    btn.disabled=true;
    status.textContent='Mengirim pesan...';
    fetch(form.action,{
      method:'POST',
      body:new FormData(form),
      headers:{'Accept':'application/json'}
    }).then(function(r){
      if(r.ok){
        form.reset();
        if(window.grecaptcha) grecaptcha.reset();
        status.textContent='Pesan terkirim. Terima kasih, kami akan membalas lewat email yang Anda tulis.';
      }else{
        return r.json().catch(function(){return {};}).then(function(d){
          var msg=(d.errors&&d.errors.length)?d.errors.map(function(x){return x.message;}).join(' '):'Pesan gagal terkirim. Coba lagi sebentar lagi.';
          status.textContent=msg;
        });
      }
    }).catch(function(){
      status.textContent='Pesan gagal terkirim. Periksa koneksi internet lalu coba lagi.';
    }).finally(function(){ btn.disabled=false; });
  });
})();
