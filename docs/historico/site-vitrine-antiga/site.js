'use strict';
(async()=>{
  const status=document.getElementById('status');
  try {
    const r=await fetch('release.json',{cache:'no-store'});if(!r.ok)return;
    const d=await r.json();if(d.status!=='preview'||typeof d.windows!=='string'||typeof d.web!=='string')return;
    const valid=new URL(d.windows);if(valid.protocol!=='https:'||valid.hostname!=='github.com')return;
    const windows=/Windows/i.test(navigator.userAgent)&&!/Android/i.test(navigator.userAgent);
    const primary=document.getElementById('primary'),other=document.getElementById('other'),releases=document.getElementById('releases');
    const download=windows?primary:other,play=windows?other:primary;
    download.textContent='Baixar instalador Windows x64';download.href=d.windows;download.hidden=false;
    play.textContent='Jogar prévia no navegador';play.href='./jogar/';play.hidden=false;
    releases.href=d.release;releases.hidden=false;
    status.textContent='Prévia '+d.tag+' · Migração Unity parcial. Windows: instalador sem assinatura digital própria. Celular: compatibilidade depende do navegador e do aparelho.';
  }catch(e){/* Não oferecer downloads inexistentes. */}
})();
