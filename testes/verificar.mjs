// Verificação rápida sem dependências: sintaxe de todos os módulos, imports relativos existentes, JSON válido e lista offline do sw.js.
import fs from 'node:fs';import path from 'node:path';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const raiz=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');let erros=0,n=0;const falha=m=>{erros++;console.log('ERRO',m)};
const todos=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?todos(path.join(d,e.name)):[path.join(d,e.name)]);
for(const f of todos(path.join(raiz,'web')).filter(f=>/\.(m?js)$/.test(f)&&!f.includes('vendor'))){n++;
 try{execFileSync(process.execPath,['--check',f],{stdio:'pipe'})}catch(e){falha(path.relative(raiz,f)+': '+String(e.stderr).split('\n').slice(0,4).join(' '))}
 const s=fs.readFileSync(f,'utf8');for(const m of s.matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)){if(!fs.existsSync(path.resolve(path.dirname(f),m[1])))falha(`${path.relative(raiz,f)} importa ${m[1]} que não existe`)}}
for(const f of todos(raiz).filter(f=>/\.(json|webmanifest)$/.test(f)&&!f.includes('node_modules')&&!f.includes(path.sep+'unity'+path.sep))){try{JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){falha('JSON inválido '+path.relative(raiz,f))}}
const sw=fs.readFileSync(path.join(raiz,'web/sw.js'),'utf8');for(const a of JSON.parse(sw.match(/const ASSETS=(\[.*?\]);/s)[1]))if(a!=='./'&&!fs.existsSync(path.join(raiz,'web',a)))falha('sw.js lista arquivo inexistente '+a);
for(const f of ['index.html','web/index.html','web/manifest.webmanifest','web/icons/icon-512.png'])if(!fs.existsSync(path.join(raiz,f)))falha('falta '+f);
console.log(`${n} módulos verificados, ${erros} erro(s).`);process.exit(erros?1:0);
