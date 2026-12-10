// Fundo animado do Artesão: linhas soltas flutuando, carretéis, agulhas, tesoura, contas, alicate, agulha de crochê.
// Tudo bem suave (opacidade baixa, movimento lento, nada pisca). Desliga em Configurações.
const TAU = Math.PI * 2;
let cv, ctx, W, H, itens = [], fios = [], ligado = true, raf = 0, ultimo = 0;

function desenharItem(c, it) {
  c.save(); c.translate(it.x, it.y); c.rotate(it.a); c.globalAlpha = it.alfa;
  const s = it.s; c.lineWidth = 2; c.strokeStyle = '#8f8880'; c.fillStyle = '#8f8880';
  switch (it.tipo) {
    case 'carretel':
      c.fillStyle = '#6e5f52'; c.fillRect(-14 * s, -18 * s, 28 * s, 5 * s); c.fillRect(-14 * s, 13 * s, 28 * s, 5 * s);
      c.fillStyle = it.cor; c.fillRect(-10 * s, -13 * s, 20 * s, 26 * s);
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1;
      for (let k = -10; k < 13; k += 4) { c.beginPath(); c.moveTo(-10 * s, k * s); c.lineTo(10 * s, k * s + 2 * s); c.stroke(); }
      break;
    case 'agulha':
      c.strokeStyle = '#b9b5ae'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(-26 * s, 0); c.lineTo(24 * s, 0); c.stroke();
      c.lineWidth = 1; c.beginPath(); c.ellipse(-20 * s, 0, 3.5 * s, 1.5 * s, 0, 0, TAU); c.stroke();
      break;
    case 'tesoura':
      c.strokeStyle = '#a9a39b'; c.lineWidth = 2.2 * s;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(28 * s, -6 * s); c.moveTo(0, 0); c.lineTo(28 * s, 6 * s); c.stroke();
      c.strokeStyle = it.cor; c.beginPath(); c.arc(-9 * s, -6 * s, 6 * s, 0, TAU); c.moveTo(-3 * s + 3 * s, 6 * s); c.arc(-9 * s, 6 * s, 6 * s, 0, TAU); c.stroke();
      break;
    case 'conta':
      for (let k = 0; k < 5; k++) { c.fillStyle = it.cores[k % it.cores.length]; c.beginPath(); c.arc((k - 2) * 9 * s, Math.sin(k) * 3 * s, 4 * s, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(200,190,180,.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-26 * s, 0); c.quadraticCurveTo(0, 8 * s, 26 * s, 0); c.stroke();
      break;
    case 'alicate':
      c.strokeStyle = '#a39d95'; c.lineWidth = 2.4 * s;
      c.beginPath(); c.moveTo(-4 * s, 0); c.lineTo(22 * s, -2 * s); c.moveTo(-4 * s, 0); c.lineTo(22 * s, 2 * s); c.stroke();
      c.strokeStyle = it.cor; c.lineWidth = 4 * s; c.beginPath(); c.moveTo(-4 * s, 0); c.quadraticCurveTo(-18 * s, -6 * s, -30 * s, -10 * s); c.moveTo(-4 * s, 0); c.quadraticCurveTo(-18 * s, 6 * s, -30 * s, 10 * s); c.stroke();
      break;
    case 'croche':
      c.strokeStyle = it.cor; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(-28 * s, 0); c.lineTo(22 * s, 0); c.stroke();
      c.lineWidth = 1.6 * s; c.beginPath(); c.arc(24 * s, -2 * s, 3 * s, Math.PI * .5, Math.PI * 1.6); c.stroke();
      break;
    case 'botao':
      c.strokeStyle = it.cor; c.lineWidth = 2 * s; c.beginPath(); c.arc(0, 0, 9 * s, 0, TAU); c.stroke();
      c.fillStyle = it.cor; for (const [dx, dy] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { c.beginPath(); c.arc(dx * s, dy * s, 1.3 * s, 0, TAU); c.fill(); }
      break;
  }
  c.restore();
}

function novoFio() {
  const cores = ['#e8718d', '#d9534f', '#ef8a4c', '#c9b8a6', '#9aa3ad'];
  return { y0: Math.random() * H, fase: Math.random() * TAU, amp: 18 + Math.random() * 40, comp: 260 + Math.random() * 420, vel: 0.06 + Math.random() * 0.08,
    cor: cores[Math.floor(Math.random() * cores.length)], larg: 1 + Math.random() * 1.4, x: Math.random() * W, alfa: .08 + Math.random() * .08 };
}
function novoItem(i) {
  const tipos = ['carretel', 'agulha', 'tesoura', 'conta', 'alicate', 'croche', 'botao'];
  const cores = ['#c55b6c', '#c76a3c', '#b8495a', '#a5826b', '#c98a5a'];
  return { tipo: tipos[i % tipos.length], x: Math.random() * W, y: Math.random() * H, a: Math.random() * TAU, va: (Math.random() - .5) * .05,
    vx: (Math.random() - .5) * 6, vy: -3 - Math.random() * 5, s: .9 + Math.random() * .9, alfa: .1 + Math.random() * .08,
    cor: cores[i % cores.length], cores: ['#e8718d', '#ef8a4c', '#efe3c8', '#d9534f'] };
}
function quadro(t) {
  raf = requestAnimationFrame(quadro);
  if (!ligado || document.hidden) return;
  const dt = Math.min(.05, (t - ultimo) / 1000 || 0); ultimo = t;
  ctx.clearRect(0, 0, W, H);
  for (const f of fios) {
    f.x += f.vel * 30 * dt; if (f.x - f.comp > W) { Object.assign(f, novoFio()); f.x = -f.comp * Math.random(); }
    ctx.globalAlpha = f.alfa; ctx.strokeStyle = f.cor; ctx.lineWidth = f.larg; ctx.beginPath();
    for (let k = 0; k <= 40; k++) { const u = k / 40, x = f.x - f.comp * u, y = f.y0 + Math.sin(u * 5 + f.fase + t / 4000) * f.amp; k ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  for (const it of itens) {
    it.x += it.vx * dt; it.y += it.vy * dt; it.a += it.va * dt;
    if (it.y < -60) { it.y = H + 50; it.x = Math.random() * W; }
    if (it.x < -60) it.x = W + 50; if (it.x > W + 60) it.x = -50;
    desenharItem(ctx, it);
  }
}
function medir() { const r = devicePixelRatio || 1; W = innerWidth; H = innerHeight; cv.width = W * r; cv.height = H * r; ctx.setTransform(r, 0, 0, r, 0, 0); }
export function iniciarFundo() {
  cv = document.getElementById('fundo'); ctx = cv.getContext('2d'); medir(); addEventListener('resize', medir);
  itens = Array.from({ length: 16 }, (_, i) => novoItem(i)); fios = Array.from({ length: 9 }, novoFio);
  raf = requestAnimationFrame(quadro);
}
export function fundoLigado(v) { ligado = v; if (!v && ctx) ctx.clearRect(0, 0, W, H); }
export { desenharItem };
