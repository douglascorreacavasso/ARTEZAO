// V48 — malha gerada a partir de 8 linhas radiais (pedido do Douglas, 09/12/2026).
//
// Em vez da triangulação livre, o pano nasce de 8 linhas que saem do centro (o ponto
// que o garfo prende) até a borda. Cada linha é uma costura; entre elas o pano é
// dividido em células que acompanham o contorno da roupa. Como as 8 linhas ficam com
// a MESMA quantidade de tecido entre si, ao girar as pregas caem sempre nos mesmos 8
// lugares e o rolo fecha redondo, em vez de virar estrela.
//
// O contorno externo continua sendo o contorno real da roupa: só as colunas internas
// seguem as linhas.
import {ESPESSURA} from './tecido-seguro-v37.mjs';

export const SETORES = 8;

// Contorno externo (arestas que aparecem uma vez só) em ordem.
function contorno(d) {
  const tri = d.indices.slice(0, (d.frontTriangles || d.indices.length / 3) * 3);
  const cnt = new Map();
  for (let i = 0; i < tri.length; i += 3) {
    const t = [tri[i], tri[i + 1], tri[i + 2]];
    for (let k = 0; k < 3; k++) {
      const a = t[k], b = t[(k + 1) % 3];
      const key = a < b ? a + ':' + b : b + ':' + a;
      cnt.set(key, (cnt.get(key) || 0) + 1);
    }
  }
  const adj = new Map();
  for (const [k, c] of cnt) {
    if (c !== 1) continue;
    const [a, b] = k.split(':').map(Number);
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push(b);
    adj.get(b).push(a);
  }
  if (!adj.size) throw Error('malha sem contorno');
  const vistos = new Set();
  const loop = [];
  let atual = adj.keys().next().value;
  while (atual !== undefined && !vistos.has(atual)) {
    vistos.add(atual);
    loop.push([d.points[2 * atual], d.points[2 * atual + 1]]);
    const ns = adj.get(atual) || [];
    atual = ns.find(v => !vistos.has(v));
  }
  return loop;
}

// Colunas por ângulo: cada coluna é um raio do centro até o contorno. Nunca cruza,
// mas as reentrâncias (cava) viram uma corda reta.
function porRaio(pol, C, K) {
  const out = [];
  for (let j = 0; j < K; j++) {
    const a = 2 * Math.PI * j / K, dx = Math.cos(a), dy = Math.sin(a);
    let t = 0;
    for (let i = 0; i < pol.length; i++) {
      const A = pol[i], B = pol[(i + 1) % pol.length];
      const ex = B[0] - A[0], ey = B[1] - A[1];
      const den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-12) continue;
      const ax = A[0] - C[0], ay = A[1] - C[1];
      const tt = (ax * ey - ay * ex) / den;
      const ss = (ax * dy - ay * dx) / den;
      if (tt > 0 && ss >= -.0001 && ss <= 1.0001) t = Math.max(t, tt);
    }
    out.push([C[0] + dx * (t || .01), C[1] + dy * (t || .01)]);
  }
  return out;
}

function centroide(pol) {
  let x = 0, y = 0;
  for (const p of pol) { x += p[0]; y += p[1]; }
  return [x / pol.length, y / pol.length];
}

// Reamostra o contorno em K pontos com o MESMO comprimento de tecido entre eles.
function reamostrar(pol, K) {
  const seg = [];
  let total = 0;
  for (let i = 0; i < pol.length; i++) {
    const a = pol[i], b = pol[(i + 1) % pol.length];
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    seg.push({ a, b, L });
    total += L;
  }
  const out = [];
  for (let j = 0; j < K; j++) {
    let d = total * j / K, i = 0;
    while (i < seg.length - 1 && d > seg[i].L) { d -= seg[i].L; i++; }
    const s = seg[i], t = s.L > 1e-9 ? d / s.L : 0;
    out.push([s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t]);
  }
  return out;
}

/**
 * Malha radial da roupa.
 * @param d item do garments.json (points/indices/frontTriangles/width/height)
 * @param size tamanho (0.85 P, 1 M, 1.15 G)
 * @param opcoes.setores quantas linhas (padrão 8)
 * @param opcoes.aneis quantos anéis do centro até a borda
 * @param opcoes.porSetor quantas células entre duas linhas
 * @param opcoes.centro ponto que o garfo prende (normalizado; padrão: centro do contorno)
 */
export function malhaRadial(d, size = 1, { setores = SETORES, aneis = 26, porSetor = 8, centro = null, afinar = .82, modo = 'raio' } = {}) {
  const pol = contorno(d);
  const C = centro || centroide(pol);
  const K = Math.max(setores, setores * Math.max(1, Math.round(porSetor)));
  const borda = modo === 'raio' ? porRaio(pol, C, K) : reamostrar(pol, K);
  const A = Math.max(4, Math.round(aneis));

  // anéis: o mais interno perto do centro, o último é o contorno real da roupa
  const aneisPts = [];
  for (let k = 1; k <= A; k++) {
    const u = Math.pow(k / A, afinar);
    aneisPts.push(borda.map(b => [C[0] + (b[0] - C[0]) * u, C[1] + (b[1] - C[1]) * u]));
  }
  // alisa os anéis de dentro: sem isso as partes côncavas (cava, gola) cruzam o anel seguinte
  for (let it = 0; it < 4; it++) {
    for (let k = 0; k < aneisPts.length - 1; k++) {
      const r = aneisPts[k];
      for (let j = 0; j < K; j++) {
        const a = r[(j - 1 + K) % K], b = r[(j + 1) % K];
        r[j] = [r[j][0] * .5 + (a[0] + b[0]) * .25, r[j][1] * .5 + (a[1] + b[1]) * .25];
      }
    }
  }
  const pts = [[C[0], C[1]]];
  for (const r of aneisPts) for (const q of r) pts.push(q);
  const ID = (k, j) => (k === 0 ? 0 : 1 + (k - 1) * K + (j % K));

  const tri = [];
  for (let j = 0; j < K; j++) tri.push(0, ID(1, j), ID(1, j + 1));
  for (let k = 1; k < A; k++) {
    for (let j = 0; j < K; j++) {
      const a = ID(k, j), b = ID(k, j + 1), c = ID(k + 1, j + 1), e = ID(k + 1, j);
      tri.push(a, b, c, a, c, e);
    }
  }

  // todos os triângulos da frente no mesmo sentido (o miolo em leque pode nascer ao contrário)
  const area2 = (a, b, c) => (pts[b][0] - pts[a][0]) * (pts[c][1] - pts[a][1]) - (pts[b][1] - pts[a][1]) * (pts[c][0] - pts[a][0]);
  let sinal = area2(tri[0], tri[1], tri[2]);
  if (Math.abs(sinal) < 1e-14) sinal = 1;
  for (let i = 0; i < tri.length; i += 3) {
    const s = area2(tri[i], tri[i + 1], tri[i + 2]);
    if (s * sinal < 0) { const t = tri[i + 1]; tri[i + 1] = tri[i + 2]; tri[i + 2] = t; }
  }

  // mesma construção sólida de malhaRoupa (frente + verso + borda)
  const n = pts.length, p = [], uv = [];
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < n; i++) {
      const x = pts[i][0], z = -pts[i][1];
      const ripple = .018 * Math.sin(x * 14 + z * 5) * Math.cos(z * 11) + .009 * Math.cos(x * 24 - z * 8);
      p.push(x * d.width * size / 100, .10 + (side ? -ESPESSURA / 2 : ESPESSURA / 2) + ripple, z * d.height * size / 100);
      uv.push(.02 + .46 * (x + 1) / 2 + .50 * side, .025 + .95 * (z + 1) / 2);
    }
  }
  const idx = tri.slice();
  for (let i = 0; i < tri.length; i += 3) idx.push(tri[i] + n, tri[i + 2] + n, tri[i + 1] + n);
  const cnt = new Map();
  for (let i = 0; i < tri.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      const a = tri[i + k], b = tri[i + (k + 1) % 3];
      const key = a < b ? a + ':' + b : b + ':' + a;
      cnt.set(key, (cnt.get(key) || 0) + 1);
    }
  }
  for (const [key, c] of cnt) {
    if (c !== 1) continue;
    const [a, b] = key.split(':').map(Number);
    idx.push(a, b, b + n, a, b + n, a + n);
  }
  const a0 = idx[0], b0 = idx[1], c0 = idx[2];
  if ((p[3 * b0] - p[3 * a0]) * (p[3 * c0 + 2] - p[3 * a0 + 2]) - (p[3 * b0 + 2] - p[3 * a0 + 2]) * (p[3 * c0] - p[3 * a0]) > 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
  }
  return { p, uv, idx, n, linhas: setores, colunas: K, aneis: A };
}
