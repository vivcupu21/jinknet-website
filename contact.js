/* Formulir kontak JINK.NET via Formspree (persetujuan Ade 19 Des 2026) */
(function(){
  var form=document.getElementById('contactForm');
  if(!form) return;
  var status=document.getElementById('contactStatus');
  var btn=document.getElementById('contactSubmit');
  form.addEventListener('submit',function(e){
    e.preventDefault();
    if(!form.checkValidity()){ form.reportValidity(); return; }
    btn.disabled=true;
    status.textContent='Mengirim pesan...';
    fetch(form.action,{
      method:'POST',
      body:new FormData(form),
      headers:{'Accept':'application/json'}
    }).then(function(r){
      if(r.ok){
        form.reset();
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
