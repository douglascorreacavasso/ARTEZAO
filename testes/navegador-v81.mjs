import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({args:['--no-sandbox']});
try{
 for(const [width,height] of [[1440,900],[390,844],[844,390]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:width!==1440,hasTouch:width!==1440,serviceWorkers:'block'});
  const page=await context.newPage();
  await page.goto('http://127.0.0.1:8765/');
  await page.locator('#grade-atelies .atelie-v35').first().waitFor({timeout:60000});
  const splash=page.locator('#splash-pular');if(await splash.isVisible())await splash.click();
  await page.locator('#grade-atelies .atelie-v35').nth(1).getByRole('button',{name:'Criação livre'}).click();
  const nome=page.locator('#of-opcoes input[aria-label="Nome da peça"]');
  if(!await nome.isVisible())await page.locator('#of-toggle-op').click();
  await nome.fill('Rascunho V81');
  if(width!==1440){await page.locator('#of-opcoes .fechar-gaveta').click();assert.equal(await page.locator('#of-toggle-op').getAttribute('aria-expanded'),'false');}
  await page.waitForFunction(()=>Object.keys(localStorage).some(k=>k.startsWith('az-rascunho-v81:')&&localStorage.getItem(k).includes('Rascunho V81')));
  await page.reload();
  await page.locator('#rascunhos-v81').getByText(/Rascunho V81/).waitFor({timeout:60000});
  if(await splash.isVisible())await splash.click();
  await page.locator('#rascunhos-v81').getByRole('button',{name:'Recuperar cópia'}).first().click();
  await page.locator('#v-oficina').waitFor({state:'visible'});
  if(!await nome.isVisible())await page.locator('#of-toggle-op').click();
  assert.equal(await nome.inputValue(),'Rascunho V81');
  if(width!==1440){await page.locator('#of-opcoes .fechar-gaveta').click();await page.locator('#of-toggle-lado').click();assert.equal(await page.locator('#of-toggle-lado').getAttribute('aria-expanded'),'true');assert.equal(await page.locator('#of-toggle-op').getAttribute('aria-expanded'),'false');}
  await page.screenshot({path:'v81-'+width+'x'+height+'.png'});
  await context.close();
  console.log('Recuperação real Chromium '+width+'x'+height+' aprovada');
 }
 const context=await browser.newContext({serviceWorkers:'block'});try{const p=await context.newPage(),q=await context.newPage();await Promise.all([p.goto('http://127.0.0.1:8765/'),q.goto('http://127.0.0.1:8765/')]);for(const page of [p,q])await page.evaluate(async()=>{const {criarProgressoV83}=await import('/js/progresso-v83.mjs');window.testeXP=criarProgressoV83(localStorage,()=>({xp:0,feitos:{},premios:{}}));window.testeXP.iniciar();});await p.evaluate(()=>window.testeXP.salvar({xp:12,feitos:{},premios:{}}));assert.equal(await q.evaluate(()=>{try{window.testeXP.salvar({xp:3,feitos:{},premios:{}});return false;}catch(e){return /Conflito/.test(e.message);}}),true);assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('az-jogo')).xp),12);console.log('Conflito XP entre duas abas Chromium bloqueado');}finally{await context.close();}
}finally{await browser.close();}
