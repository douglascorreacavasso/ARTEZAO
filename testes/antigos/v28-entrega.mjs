import assert from 'node:assert/strict';
import {lerBackup,empacotarBackup,restaurarBackup,manualPortatil} from '../web/js/entrega-v28.mjs';
import {catalogo,criarModelo} from '../web/js/academia-v24.mjs';
import {novo} from '../web/js/jogo.mjs';
import {iniciar} from '../web/js/conhecimento.mjs';
import {manual} from '../web/js/receitas.mjs';
import {orcamento} from '../web/js/jogo-v22.mjs';
import {readFileSync,existsSync} from 'node:fs';
const projetos=catalogo.map((c,i)=>{let m=criarModelo(c.id);return {id:i+1,tipo:c.tipo,config:m.config,passo:0}}),grafo=iniciar({},catalogo.map(c=>criarModelo(c.id).receita)),jogo=novo();
const b=empacotarBackup(projetos,grafo,jogo),text=JSON.stringify(b);assert.deepEqual(lerBackup(text),{projetos:JSON.parse(JSON.stringify(projetos)),grafo,jogo});
assert.equal(lerBackup(JSON.stringify({projetos,grafo,jogo})).projetos.length,51);
let rejeitados=0;for(let x of ['{}','null','{"__proto__":{}}',JSON.stringify({...b,versao:2}),JSON.stringify({...b,jogo:{...jogo,xp:-1}}),JSON.stringify({...b,projetos:[projetos[0],projetos[0]]}),JSON.stringify({...b,projetos:[{...projetos[0],passo:999999}]}),JSON.stringify({...b,projetos:[{...projetos[0],tipo:'desconhecido'}]})]){assert.throws(()=>lerBackup(x));rejeitados++;}
let d={projetos:[],grafo:{}},xp='antes';let api=async(k,v)=>v===undefined?d[k]:(d[k]=v);let storage={getItem:()=>xp,setItem:(k,v)=>xp=v};await restaurarBackup(b,{api,storage});assert.equal(d.projetos.length,51);assert.equal(JSON.parse(xp).xp,0);
let antigos={projetos:[],grafo:{}};let dest=structuredClone(antigos);let api2=async(k,v)=>{if(v===undefined)return dest[k];if(k==='grafo')throw Error('falha injetada');dest[k]=v;};await assert.rejects(restaurarBackup(b,{api:api2,storage}),/revertidas/);assert.deepEqual(dest,antigos);
let api3=async(k,v)=>v===undefined?dest[k]:(dest[k]=v);await assert.rejects(restaurarBackup(b,{api:api3,storage:{getItem:()=>null,setItem:()=>{throw Error('quota')}}}),/revertidas/);assert.deepEqual(dest,antigos);
for(let c of catalogo){let {receita:r}=criarModelo(c.id),m=manual(r),q=orcamento(r);let s=manualPortatil({nome:'<script>teste</script>',tipo:r.tipo,passos:m.passos,itens:q.itens,orcamento:q,registros:[],aviso:q.aviso});assert(!s.includes('<script>'));assert(s.includes('&lt;script&gt;'));assert.equal((s.match(/<article>/g)||[]).length,m.passos.length);assert(s.includes('previsto, não executado'));}
let sw=readFileSync(new URL('../web/sw.js',import.meta.url),'utf8'),assets=JSON.parse(sw.match(/const ASSETS=(\[.*?\]);/)[1]);for(let f of assets)assert(existsSync(new URL('../web/'+f,import.meta.url)),f);let manifest=JSON.parse(readFileSync(new URL('../web/manifest.webmanifest',import.meta.url)));for(let i of manifest.icons)assert(existsSync(new URL('../web/'+i.src,import.meta.url)));
console.log(JSON.stringify({projetos_backup:51,backups_incompativeis_rejeitados:rejeitados,restauracao:1,reversoes:2,manuais_html:51,arquivos_cache:assets.length,escopo:'testes de módulo e arquivos; não comprova PWA no celular'},null,2));
