/* mz-auth-boot: يعرّف __mzAuthReady قبل تشغيل الصفحة، ولا يرفض أبداً */
(function(){
  var resolveFn, settled=false;
  window.__mzAuthReady=new Promise(function(r){ resolveFn=r; });
  function done(){ if(settled) return; settled=true; try{ resolveFn(); }catch(e){} }
  setTimeout(done,4000);
  function tryApp(n){
    if(settled) return;
    import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js').then(function(A){
      var app=(A.getApps()||[]).filter(function(x){return x.name==='[DEFAULT]';})[0];
      if(!app){ if(n<60) return setTimeout(function(){tryApp(n+1);},100); return done(); }
      return import('https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js').then(function(M){
        var auth=M.getAuth(app), hadUser=!!auth.currentUser;
        M.onAuthStateChanged(auth,function(u){
          if(u){ done(); return; }
          M.signInAnonymously(auth).then(function(){
            try{
              if(!hadUser && !sessionStorage.getItem('mz_auth_reloaded')){
                sessionStorage.setItem('mz_auth_reloaded','1');
                done(); location.reload(); return;
              }
            }catch(e){}
            done();
          }).catch(done);
        });
      });
    }).catch(done);
  }
  tryApp(0);

  /* 🪪 الهوية: تُسترجع فقط لو كانت غايبة، وتُفحص كل 3 ثوانٍ. أي خطأ هنا لا يوقف الصفحة. */
  try{
    var IDKEY='meezan_user_id', PKEY='meezan_persist_v1';
    function recId(){ try{ var r=JSON.parse(localStorage.getItem(PKEY)||'null'); if(!r||!r.exp||!(r.exp>Date.now()))return null; return (r.d&&r.d[IDKEY])||null; }catch(e){ return null; } }
    var startId=null; try{ startId=sessionStorage.getItem(IDKEY); }catch(e){}
    if(!startId){ var rid=recId(); if(rid){ try{ sessionStorage.setItem(IDKEY,rid); startId=rid; }catch(e){} } }
    if(startId){
      setInterval(function(){ try{
        var cur=null; try{ cur=sessionStorage.getItem(IDKEY); }catch(e){ return; }
        if(!cur){ var r2=recId(); if(r2){ try{ sessionStorage.setItem(IDKEY,r2); }catch(e){} } return; }
        if(cur!==startId){
          if(sessionStorage.getItem('mz_id_reloaded')==='1') return;
          try{ sessionStorage.setItem('mz_id_reloaded','1'); }catch(e){}
          location.reload();
        }
      }catch(e){} },3000);
    }
  }catch(e){}
})();
