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
})();
