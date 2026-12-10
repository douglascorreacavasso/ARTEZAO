// Servidor local mínimo (Node, sem dependências) para quem não tem Python. Uso: node tools/servidor.mjs [--porta 8876] [--lan] [--sem-navegador]
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {exec} from 'node:child_process';import {fileURLToPath} from 'node:url';
const raiz=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','web');const a=process.argv;
let porta=a.includes('--porta')?+a[a.indexOf('--porta')+1]:8876;const lan=a.includes('--lan');
const tipos={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.webmanifest':'application/manifest+json','.gif':'image/gif','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let u=decodeURIComponent(new URL(q.url,'http://x').pathname);if(u.endsWith('/'))u+='index.html';const f=path.join(raiz,path.normalize(u));if(!f.startsWith(raiz)){r.writeHead(403).end();return}
 fs.readFile(f,(e,d)=>{if(e){r.writeHead(404).end('não encontrado');return}r.writeHead(200,{'Content-Type':tipos[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'}).end(d)})});
srv.on('error',e=>{if(e.code==='EADDRINUSE'&&porta<8886){porta++;srv.listen(porta,lan?'0.0.0.0':'127.0.0.1')}else throw e});
srv.on('listening',()=>{const url=`http://127.0.0.1:${porta}/index.html`;console.log('Artezão rodando em',url,'(feche esta janela para parar)');
 if(lan)for(const l of Object.values(os.networkInterfaces()).flat())if(l.family==='IPv4'&&!l.internal)console.log(`No celular (mesmo Wi-Fi) abra: http://${l.address}:${porta}/`);
 if(!a.includes('--sem-navegador'))exec((process.platform==='win32'?'start ""':process.platform==='darwin'?'open':'xdg-open')+' '+url)});
srv.listen(porta,lan?'0.0.0.0':'127.0.0.1');
