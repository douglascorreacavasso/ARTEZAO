// Artesão V1 · utilidades comuns (Claude, 02/12/2026).
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export function el(tag, attrs = {}, html) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'on') for (const [ev, f] of Object.entries(v)) e.addEventListener(ev, f);
    else if (k === 'class') e.className = v;
    else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? '' : v);
  }
  if (html != null) e.innerHTML = html;
  return e;
}
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const agora = () => new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

let avisoT = null;
export function aviso(txt, erro = false, ms = 3200) {
  const a = $('#aviso'); if (!a) return;
  a.textContent = txt; a.classList.toggle('erro', !!erro); a.classList.add('ver');
  clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('ver'), ms);
}

// ---------- armazenamento: servidor local (dados/projetos.json) com reserva no navegador
const LS = 'artezao:';
export const local = {
  ler(k, p) { try { const v = localStorage.getItem(LS + k); return v == null ? p : JSON.parse(v); } catch (e) { return p; } },
  gravar(k, v) { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch (e) { /* sem espaço: segue */ } },
};
export const servidor = { ok: false, gep: false, motivo: '' };
export async function verificarServidor() {
  try {
    const r = await fetch('/api/saude', { cache: 'no-store' });
    const j = await r.json(); servidor.ok = !!j.ok; servidor.gep = !!j.gep; servidor.gepArquivo = j.gep_arquivo; servidor.dados = j.dados;
  } catch (e) { servidor.ok = false; servidor.motivo = 'sem servidor local (aberto direto do arquivo?)'; }
  return servidor;
}

// modo aula: tudo vai para uma memória temporária, nada real é gravado
let emAula = false, memAula = { projetos: [], grafo: { nos: {}, arestas: {} } };
export function ligarAula(liga, ficticio) { emAula = liga; if (liga) memAula = ficticio; }
export const estaEmAula = () => emAula;

export async function lerProjetos() {
  if (emAula) return memAula.projetos;
  if (servidor.ok) { try { return await (await fetch('/api/projetos', { cache: 'no-store' })).json(); } catch (e) { } }
  return local.ler('projetos', []);
}
export async function gravarProjetos(lista) {
  if (emAula) { memAula.projetos = lista; return; }
  local.gravar('projetos', lista);
  if (servidor.ok) { try { await fetch('/api/projetos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lista) }); } catch (e) { aviso('Não consegui gravar no servidor; ficou guardado no navegador.', true); } }
}
export async function lerGrafo() {
  if (emAula) return memAula.grafo;
  if (servidor.ok) { try { return await (await fetch('/api/grafo', { cache: 'no-store' })).json(); } catch (e) { } }
  return local.ler('grafo', { nos: {}, arestas: {} });
}
export async function gravarGrafo(g) {
  if (emAula) { memAula.grafo = g; return; }
  local.gravar('grafo', g);
  if (servidor.ok) { try { await fetch('/api/grafo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(g) }); } catch (e) { } }
}
export async function enviarGep(ev) {
  if (emAula || !servidor.ok || !servidor.gep) return { ok: false };
  try { return await (await fetch('/api/gep', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ev) })).json(); }
  catch (e) { return { ok: false, motivo: String(e) }; }
}

export function baixar(nome, blob) {
  const a = el('a', { href: URL.createObjectURL(blob), download: nome }); document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
export function lerArquivoImagem(arq) {
  return new Promise((ok, erro) => {
    const r = new FileReader(); r.onerror = erro;
    r.onload = () => { const im = new Image(); im.onload = () => ok(im); im.onerror = erro; im.src = r.result; };
    r.readAsDataURL(arq);
  });
}
export function hexRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export function rgbHex(r, g, b) { return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
export function misturar(h1, h2, t) { const a = hexRgb(h1), b = hexRgb(h2); return rgbHex(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)); }
export function escurecer(h, f) { const a = hexRgb(h); return rgbHex(a[0] * f, a[1] * f, a[2] * f); }

// paleta de nomes de cores (para manuais de leigos)
const NOMES = [['branco', '#f4f1ec'], ['creme', '#efe3c8'], ['preto', '#22201e'], ['cinza', '#8a8a8a'], ['vermelho', '#d23b3b'], ['rosa', '#ea7fa0'],
  ['pink', '#e0408a'], ['laranja', '#f08a3c'], ['amarelo', '#f2cf3a'], ['verde', '#4caa5c'], ['verde-água', '#59c3b0'], ['azul', '#3a78d0'],
  ['azul-claro', '#7fbde8'], ['marinho', '#26365e'], ['lilás', '#b79ad6'], ['roxo', '#7b4aa8'], ['marrom', '#7a5232'], ['bege', '#d6bf9a'], ['dourado', '#c9a43c'], ['prata', '#c4c8cd'], ['cobre', '#b8703f']];
export function nomeCor(hex) {
  const [r, g, b] = hexRgb(hex); let m = 1e9, n = 'cor';
  for (const [nome, h] of NOMES) { const [R, G, B] = hexRgb(h); const d = (r - R) ** 2 * 2 + (g - G) ** 2 * 4 + (b - B) ** 2 * 3; if (d < m) { m = d; n = nome; } }
  return n;
}
export const espera = ms => new Promise(r => setTimeout(r, ms));
