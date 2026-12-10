// Fio / arame / cordão como corda de dinâmica baseada em posição (PBD/XPBD):
// comprimento (não estica), dobra (arame resiste a dobrar, linha quase não), gravidade,
// pontos presos (nós), contato com sólidos e auto-colisão (o fio não atravessa ele mesmo).
// "Apertar" encurta o comprimento de repouso: o fio fica tenso e se molda à superfície do sólido.
using System.Collections.Generic;
using UnityEngine;

namespace Artezao.Fisica {
 public sealed class CordaPBD {
  public readonly List<Vector3> P = new List<Vector3>(), Ant = new List<Vector3>();
  public readonly List<float> Repouso = new List<float>();
  public readonly List<bool> Preso = new List<bool>();
  public float Raio = .01f, RigidezDobra = .02f, Amortecimento = .985f;
  public Vector3 Gravidade = new Vector3(0, -9.81f, 0);
  public int Iteracoes = 24; public bool AutoColisao = true;
  public readonly List<ISolido> Solidos = new List<ISolido>();
  public int Contatos { get; private set; }

  public static CordaPBD DeCaminho(IList<Vector3> pts, float raio, float folga = 1f) {
   var c = new CordaPBD { Raio = raio };
   for (int i = 0; i < pts.Count; i++) { c.P.Add(pts[i]); c.Ant.Add(pts[i]); c.Preso.Add(false); }
   for (int i = 1; i < pts.Count; i++) c.Repouso.Add(Vector3.Distance(pts[i - 1], pts[i]) * folga);
   return c;
  }
  public void Adicionar(Vector3 p) { if (P.Count > 0) Repouso.Add(Vector3.Distance(P[P.Count - 1], p)); P.Add(p); Ant.Add(p); Preso.Add(false); }
  public float Comprimento() { float s = 0; for (int i = 1; i < P.Count; i++) s += Vector3.Distance(P[i - 1], P[i]); return s; }
  public void Apertar(float fator, float minimo = .2f) {
   for (int i = 0; i < Repouso.Count; i++) Repouso[i] = Mathf.Max(Raio * minimo, Repouso[i] * fator);
  }

  public void Passo(float dt) {
   int n = P.Count; if (n == 0) return;
   for (int i = 0; i < n; i++) {
    if (Preso[i]) { Ant[i] = P[i]; continue; }
    Vector3 v = (P[i] - Ant[i]) * Amortecimento; Ant[i] = P[i]; P[i] += v + Gravidade * dt * dt;
   }
   Contatos = 0;
   for (int it = 0; it < Iteracoes; it++) {
    for (int i = 0; i < n - 1; i++) Distancia(i, i + 1, Repouso[i], 1f);
    if (RigidezDobra > 0) for (int i = 1; i < n - 1; i++) {
     // dobra: aproxima o ponto do meio da reta entre os vizinhos (arame de cobre ≈ .2–.5; linha ≈ .01)
     Vector3 m = (P[i - 1] + P[i + 1]) * .5f, d = (m - P[i]) * RigidezDobra;
     if (!Preso[i]) P[i] += d;
    }
    if (AutoColisao && (it & 3) == 0) AutoColidir();
    for (int i = 0; i < n; i++) { if (Preso[i]) continue; var p = P[i]; if (Contato.Resolver(ref p, Ant[i], Raio, Solidos)) { Contatos++; } P[i] = p; }
   }
  }
  void Distancia(int a, int b, float L, float k) {
   Vector3 d = P[b] - P[a]; float m = d.magnitude; if (m < 1e-7f) return;
   float wa = Preso[a] ? 0 : 1, wb = Preso[b] ? 0 : 1, w = wa + wb; if (w == 0) return;
   Vector3 c = d * ((m - L) / m * k / w); P[a] += c * wa; P[b] -= c * wb;
  }
  // Grade espacial simples: segmentos não-vizinhos não podem chegar a menos de 2·raio.
  readonly Dictionary<long, List<int>> grade = new Dictionary<long, List<int>>();
  void AutoColidir() {
   float h = Raio * 4; grade.Clear(); int n = P.Count;
   for (int i = 0; i < n; i++) { long k = Chave(P[i], h); if (!grade.TryGetValue(k, out var l)) grade[k] = l = new List<int>(4); l.Add(i); }
   float min = Raio * 2, min2 = min * min;
   for (int i = 0; i < n; i++) {
    Vector3 p = P[i]; int cx = Mathf.FloorToInt(p.x / h), cy = Mathf.FloorToInt(p.y / h), cz = Mathf.FloorToInt(p.z / h);
    for (int dx = -1; dx <= 1; dx++) for (int dy = -1; dy <= 1; dy++) for (int dz = -1; dz <= 1; dz++) {
     if (!grade.TryGetValue(Chave(cx + dx, cy + dy, cz + dz), out var l)) continue;
     foreach (int j in l) {
      if (j <= i + 2) continue; Vector3 d = P[j] - P[i]; float q = d.sqrMagnitude;
      if (q >= min2 || q < 1e-12f) continue; float m = Mathf.Sqrt(q); Vector3 c = d * ((m - min) / m * .5f);
      if (!Preso[i]) P[i] += c; if (!Preso[j]) P[j] -= c;
     }
    }
   }
  }
  static long Chave(Vector3 p, float h) => Chave(Mathf.FloorToInt(p.x / h), Mathf.FloorToInt(p.y / h), Mathf.FloorToInt(p.z / h));
  static long Chave(int x, int y, int z) => ((long)(x & 0x1FFFFF) << 42) | ((long)(y & 0x1FFFFF) << 21) | (long)(z & 0x1FFFFF);

  // Folga média até um sólido (0 = encostado). Usado para provar que o arame toca a pedra.
  public float FolgaMedia(ISolido s) { float soma = 0; for (int i = 0; i < P.Count; i++) soma += Mathf.Max(0, s.Distancia(P[i], out _) - Raio); return P.Count > 0 ? soma / P.Count : 0; }
 }
}
