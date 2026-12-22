/* Formulir kontak Jink.Net via Formspree + reCAPTCHA (persetujuan Ade 19 Des 2026) */
(function(){
  var form=document.getElementById('contactForm');
  if(!form) return;
  var status=document.getElementById('contactStatus');
  var btn=document.getElementById('contactSubmit');
  var widget=document.getElementById('captchaWidget');
  var rendered=false;
  function doRender(){
    if(rendered||!widget||!window.grecaptcha||!grecaptcha.render) return;
    try{
      widget.innerHTML='';
      grecaptcha.render(widget,{
        sitekey:widget.getAttribute('data-sitekey'),
        callback:function(){ status.textContent=''; },
        'expired-callback':function(){ status.textContent='Verifikasi kedaluwarsa, centang lagi kotak verifikasi.'; },
        'error-callback':function(){ status.textContent='Verifikasi gagal dimuat. Periksa koneksi lalu muat ulang halaman.'; }
      });
      rendered=true;
    }catch(e){ /* sudah ter-render */ rendered=true; }
  }
  window.jinkCaptchaLoad=function(){
    if(window.grecaptcha&&grecaptcha.ready) grecaptcha.ready(doRender);
    else doRender();
  };
  setTimeout(function(){
    if(rendered) return;
    if(window.grecaptcha){ window.jinkCaptchaLoad(); return; }
    /* Script Google belum termuat (cache/pemblokir/jaringan): coba muat sekali lagi. */
    status.textContent='Kotak verifikasi belum termuat, mencoba lagi...';
    var s=document.createElement('script');
    s.src='https://www.google.com/recaptcha/api.js?hl=id&render=explicit&onload=jinkCaptchaLoad';
    s.async=true; s.defer=true;
    document.body.appendChild(s);
    setTimeout(function(){
      if(!rendered){
        status.textContent='Kotak verifikasi belum termuat. Muat ulang halaman, matikan pemblokir iklan untuk situs ini bila ada.';
      }
    },8000);
  },8000);
  form.addEventListener('submit',function(e){
    e.preventDefault();
    if(!form.checkValidity()){ form.reportValidity(); return; }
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
          var msg='';
          if(d.errors&&d.errors.length) msg=d.errors.map(function(x){return x.message||x.code||'';}).join(' ');
          else if(d.error) msg=(typeof d.error==='string')?d.error:(d.error.message||'');
          if(window.grecaptcha) grecaptcha.reset();
          status.textContent=msg?('Pesan gagal terkirim: '+msg):'Pesan gagal terkirim. Coba lagi sebentar lagi.';
        });
      }
    }).catch(function(){
      status.textContent='Pesan gagal terkirim. Periksa koneksi internet lalu coba lagi.';
    }).finally(function(){ btn.disabled=false; });
  });
})();
