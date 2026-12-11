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
  await page.locator('#of-opcoes input[aria-label="Nome da peça"]').fill('Rascunho V81');
  await page.waitForFunction(()=>Object.keys(localStorage).some(k=>k.startsWith('az-rascunho-v81:')&&localStorage.getItem(k).includes('Rascunho V81')));
  await page.reload();
  await page.locator('#rascunhos-v81').getByText(/Rascunho V81/).waitFor({timeout:60000});
  if(await splash.isVisible())await splash.click();
  await page.locator('#rascunhos-v81').getByRole('button',{name:'Recuperar cópia'}).first().click();
  await page.locator('#v-oficina').waitFor({state:'visible'});
  assert.equal(await page.locator('#of-opcoes input[aria-label="Nome da peça"]').inputValue(),'Rascunho V81');
  await page.screenshot({path:'v81-'+width+'x'+height+'.png'});
  await context.close();
  console.log('Recuperação real Chromium '+width+'x'+height+' aprovada');
 }
}finally{await browser.close();}
