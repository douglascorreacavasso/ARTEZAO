// Tecido de malha GROSSA simulado (PBD), substitui a dobra geométrica do GarmentCloth:
// • cada partícula ocupa a espessura do tecido (auto-colisão): camadas empilham, não se atravessam;
// • rigidez de dobra alta (malha grossa) → pregas largas e roliças, como na foto de referência;
// • TORCER = o garfo prende o centro e gira; o resto é arrastado e EMPURRADO para o centro ao mesmo
//   tempo (aperta enquanto gira), e o tecido enruga sozinho porque não pode encolher (comprimento fixo);
// • elásticos (2–8 na espiral, 2–16 no enroladinho) apertam de verdade a peça ao longo da linha;
// • a malha renderizada é sólida: frente + verso + borda, com a espessura real.
using System.Collections.Generic;
using UnityEngine;

namespace Artezao.Fisica {
 public sealed class TecidoGrossoPBD : MonoBehaviour {
  public float Espessura = .045f;            // ~3–4× a versão anterior (pedido do douglas, 08/12)
  public float RigidezDobra = .35f, Elasticidade = .08f, AtritoMesa = .8f;
  public int Iteracoes = 14, SubPassos = 2;
  public float MesaY = .16f;
  public Vector3[] P, Ant, P0; public bool[] Fixo; int n;
  int[] tri; readonly List<Vector3Int> arestas = new List<Vector3Int>(); readonly List<float> rep = new List<float>();
  readonly List<Vector2Int> dobras = new List<Vector2Int>(); readonly List<float> repDobra = new List<float>();
  readonly List<Vector2Int> borda = new List<Vector2Int>();
  readonly List<ISolido> solidos = new List<ISolido>();
  Mesh malha; Vector3[] vtx, nrm; Vector2[] uvBase; float[] repousoVizinho;

  // ---- garfo (torcer) ----
  public bool Torcendo; public Vector3 CentroGarfo; public float RaioGarfo = .06f;
  public float VelAngular;                    // rad/s, sinal = sentido do gesto
  public float Aperto = .9f;                  // quanto puxa para o centro enquanto gira
  public float AnguloTotal { get; private set; }

  public struct Elastico { public Vector3 a, b; public float aperto; }
  public readonly List<Elastico> Elasticos = new List<Elastico>();

  public void Inicializar(GarmentDefinition d, float escala, Material mat) {
   n = d.points.Length / 2; P = new Vector3[n]; Ant = new Vector3[n]; Fixo = new bool[n]; uvBase = new Vector2[n];
   for (int i = 0; i < n; i++) {
    float x = d.points[2 * i], z = d.points[2 * i + 1];
    P[i] = Ant[i] = new Vector3(x * d.width * escala / 100f * 1.5f, MesaY + Espessura * .5f, z * d.height * escala / 100f * 1.5f);
    uvBase[i] = new Vector2((x + 1) / 2, (z + 1) / 2);
   }
   P0 = (Vector3[])P.Clone();
   tri = new int[d.frontTriangles * 3]; System.Array.Copy(d.indices, tri, tri.Length);
   var conta = new Dictionary<long, Vector2Int>(); // aresta → (triângulo, oposto)
   for (int t = 0; t < tri.Length; t += 3) for (int k = 0; k < 3; k++) {
    int a = tri[t + k], b = tri[t + (k + 1) % 3], o = tri[t + (k + 2) % 3]; long key = a < b ? (long)a * n + b : (long)b * n + a;
    if (conta.TryGetValue(key, out var prev)) { conta[key] = new Vector2Int(-1, -1); dobras.Add(new Vector2Int(prev.y, o)); repDobra.Add(Vector3.Distance(P[prev.y], P[o])); }
    else { conta[key] = new Vector2Int(t, o); arestas.Add(new Vector3Int(a, b, 0)); rep.Add(Vector3.Distance(P[a], P[b])); }
   }
   foreach (var kv in conta) if (kv.Value.x >= 0) borda.Add(new Vector2Int((int)(kv.Key / n), (int)(kv.Key % n)));
   solidos.Add(new Mesa(MesaY) { Atrito = AtritoMesa });
   float soma = 0; foreach (var r in rep) soma += r; float medio = rep.Count > 0 ? soma / rep.Count : .02f;
   repousoVizinho = new[] { medio };
   // malha sólida: frente (n) + verso (n) + borda (2 por vértice de borda)
   malha = new Mesh { name = "TecidoGrosso" }; malha.MarkDynamic(); malha.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32;
   vtx = new Vector3[2 * n]; nrm = new Vector3[n]; var uv = new Vector2[2 * n];
   for (int i = 0; i < n; i++) { uv[i] = new Vector2(.02f + .46f * uvBase[i].x, .025f + .95f * uvBase[i].y); uv[i + n] = uv[i] + new Vector2(.5f, 0); }
   var idx = new List<int>(tri.Length * 2 + borda.Count * 6); idx.AddRange(tri);
   for (int t = 0; t < tri.Length; t += 3) { idx.Add(tri[t] + n); idx.Add(tri[t + 2] + n); idx.Add(tri[t + 1] + n); }
   foreach (var e in borda) { idx.Add(e.x); idx.Add(e.y + n); idx.Add(e.y); idx.Add(e.x); idx.Add(e.x + n); idx.Add(e.y + n); }
   AtualizarMalha(); malha.uv = uv; malha.SetTriangles(idx, 0); malha.RecalculateNormals();
   gameObject.AddComponent<MeshFilter>().sharedMesh = malha; gameObject.AddComponent<MeshRenderer>().sharedMaterial = mat;
  }

  public void AdicionarSolido(ISolido s) => solidos.Add(s);
  public void IniciarTorcao(Vector3 centro, float velAngular) { CentroGarfo = centro; VelAngular = velAngular; Torcendo = true; }
  public void PararTorcao() { Torcendo = false; for (int i = 0; i < n; i++) Fixo[i] = false; }

  void FixedUpdate() { float dt = Time.fixedDeltaTime / SubPassos; for (int s = 0; s < SubPassos; s++) Passo(dt); }
  void LateUpdate() { if (malha != null) { AtualizarMalha(); malha.RecalculateBounds(); } }

  void Passo(float dt) {
   Vector3 g = new Vector3(0, -9.81f, 0) * dt * dt; float dAng = VelAngular * dt; Quaternion rot = Quaternion.AngleAxis(dAng * Mathf.Rad2Deg, Vector3.up);
   if (Torcendo) AnguloTotal += Mathf.Abs(dAng);
   for (int i = 0; i < n; i++) {
    Vector3 v = (P[i] - Ant[i]) * .97f; Ant[i] = P[i];
    if (Torcendo) {
     Vector3 q = P[i] - CentroGarfo; q.y = 0; float r = q.magnitude;
     if (r < RaioGarfo) { Fixo[i] = true; P[i] = CentroGarfo + rot * (P[i] - CentroGarfo); continue; } // preso nos dentes do garfo
     // arrasto da torção (cai com a distância) + empurrão para o centro (apertar girando)
     float arr = Mathf.Exp(-(r - RaioGarfo) / .35f);
     Vector3 alvo = CentroGarfo + rot * (P[i] - CentroGarfo);
     v += (alvo - P[i]) * arr - q / Mathf.Max(r, 1e-4f) * Aperto * Mathf.Abs(dAng) * .12f * (.3f + arr);
    }
    P[i] += v + g;
   }
   for (int it = 0; it < Iteracoes; it++) {
    // comprimento: estica pouco (malha), praticamente não encolhe → sobra tecido = rugas
    for (int k = 0; k < arestas.Count; k++) { var e = arestas[k]; float L = rep[k]; Restringir(e.x, e.y, L * (1 - .02f), L * (1 + Elasticidade), 1f); }
    for (int k = 0; k < dobras.Count; k++) { var e = dobras[k]; float L = repDobra[k]; Restringir(e.x, e.y, L * (1 - RigidezDobra), L * 1.1f, .5f); }
    if ((it & 1) == 0) AutoColisao();
    foreach (var el in Elasticos) AplicarElastico(el);
    for (int i = 0; i < n; i++) { if (Fixo[i]) continue; var p = P[i]; Contato.Resolver(ref p, Ant[i], Espessura * .5f, solidos); P[i] = p; }
   }
  }
  void Restringir(int a, int b, float min, float max, float k) {
   Vector3 d = P[b] - P[a]; float m = d.magnitude; if (m < 1e-8f) return; float alvo = Mathf.Clamp(m, min, max); if (alvo == m) return;
   float wa = Fixo[a] ? 0 : 1, wb = Fixo[b] ? 0 : 1, w = wa + wb; if (w == 0) return;
   Vector3 c = d * ((m - alvo) / m * k / w); P[a] += c * wa; P[b] -= c * wb;
  }
  // Camadas não se atravessam: partículas que não eram vizinhas no tecido plano mantêm ≥ espessura.
  readonly Dictionary<long, List<int>> grade = new Dictionary<long, List<int>>();
  void AutoColisao() {
   float h = Espessura * 1.2f, min = Espessura, min2 = min * min, vizinho = repousoVizinho[0] * 2.2f; grade.Clear();
   for (int i = 0; i < n; i++) { long k = Chave(P[i], h); if (!grade.TryGetValue(k, out var l)) grade[k] = l = new List<int>(6); l.Add(i); }
   for (int i = 0; i < n; i++) {
    int cx = Mathf.FloorToInt(P[i].x / h), cy = Mathf.FloorToInt(P[i].y / h), cz = Mathf.FloorToInt(P[i].z / h);
    for (int dx = -1; dx <= 1; dx++) for (int dy = -1; dy <= 1; dy++) for (int dz = -1; dz <= 1; dz++) {
     if (!grade.TryGetValue(Chave(cx + dx, cy + dy, cz + dz), out var l)) continue;
     foreach (int j in l) {
      if (j <= i) continue; Vector3 d = P[j] - P[i]; float q = d.sqrMagnitude; if (q >= min2) continue;
      // vizinhos na peça plana podem ficar perto (é o mesmo pano)
      if ((P0[i] - P0[j]).sqrMagnitude < vizinho * vizinho) continue;
      float m = Mathf.Max(1e-5f, Mathf.Sqrt(q)); Vector3 dir = q > 1e-10f ? d / m : Vector3.up; Vector3 c = dir * ((min - m) * .5f);
      // a camada de cima sobe (o tecido se empilha, engrossando o rolo)
      if (!Fixo[i]) P[i] -= c; if (!Fixo[j]) P[j] += c;
     }
    }
   }
  }
  static long Chave(Vector3 p, float h) => Chave(Mathf.FloorToInt(p.x / h), Mathf.FloorToInt(p.y / h), Mathf.FloorToInt(p.z / h));
  static long Chave(int x, int y, int z) => ((long)(x & 0x1FFFFF) << 42) | ((long)(y & 0x1FFFFF) << 21) | (long)(z & 0x1FFFFF);

  // Elástico: tudo que está a menos de "largura" do plano vertical da linha é puxado para ele e
  // comprimido para baixo — faz o sulco que aparece na foto quando a peça é amarrada.
  void AplicarElastico(Elastico el) {
   Vector3 d = el.b - el.a; d.y = 0; float L = d.magnitude; if (L < 1e-4f) return; d /= L; Vector3 nPl = new Vector3(-d.z, 0, d.x);
   float larg = Espessura * 1.2f;
   for (int i = 0; i < n; i++) {
    if (Fixo[i]) continue; Vector3 q = P[i] - el.a; float u = Vector3.Dot(q, d); if (u < 0 || u > L) continue;
    float s = Vector3.Dot(q, nPl); if (Mathf.Abs(s) > larg * 2) continue;
    float w = 1 - Mathf.Abs(s) / (larg * 2); P[i] -= nPl * s * w * .15f * el.aperto;
    float alturaMax = MesaY + Espessura * .5f + (P[i].y - MesaY) * (1 - .25f * el.aperto * w); P[i].y = Mathf.Min(P[i].y, alturaMax);
   }
  }

  void AtualizarMalha() {
   System.Array.Clear(nrm, 0, n);
   for (int t = 0; t < tri.Length; t += 3) { Vector3 c = Vector3.Cross(P[tri[t + 1]] - P[tri[t]], P[tri[t + 2]] - P[tri[t]]); nrm[tri[t]] += c; nrm[tri[t + 1]] += c; nrm[tri[t + 2]] += c; }
   float h = Espessura * .5f;
   for (int i = 0; i < n; i++) {
    Vector3 m = nrm[i].sqrMagnitude > 1e-14f ? nrm[i].normalized : Vector3.up; if (m.y < 0) m = -m;
    vtx[i] = transform.InverseTransformPoint(P[i] + m * h); vtx[i + n] = transform.InverseTransformPoint(P[i] - m * h);
   }
   malha.vertices = vtx; malha.RecalculateNormals();
  }

  // Medidas para o relatório: altura do rolo, raio ocupado e espessura média empilhada.
  public Vector3 Medidas() {
   float ymax = MesaY, rmax = 0; Vector3 c = Vector3.zero; for (int i = 0; i < n; i++) c += P[i]; c /= Mathf.Max(1, n);
   for (int i = 0; i < n; i++) { ymax = Mathf.Max(ymax, P[i].y); rmax = Mathf.Max(rmax, new Vector2(P[i].x - c.x, P[i].z - c.z).magnitude); }
   return new Vector3(ymax - MesaY + Espessura * .5f, rmax, AnguloTotal);
  }
 }
}
