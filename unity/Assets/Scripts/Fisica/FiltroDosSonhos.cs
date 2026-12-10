// Filtro dos sonhos interativo com a técnica real (meia-volta / half hitch):
// 1º clique: nó inicial no topo do aro. Depois:
//  • clicar PERTO DO ARO  → o fio passa por fora do aro, volta por dentro e sai pela laçada (meia-volta);
//  • clicar PERTO DE UM FIO → a agulha entra no meio daquele fio (de um lado, sai do outro) e puxa para baixo.
// Entre um clique e outro o fio fica PENDURADO (corda com gravidade) seguindo o mouse.
// A tensão é calculada de verdade: cada laçada nova vai para a posição de menor comprimento total
// do fio (mediana geométrica dos vizinhos, Weiszfeld); laçadas antigas ficam travadas pelo atrito,
// por isso só a última volta se acomoda — como quando a pessoa puxa o fio na mão.
using System.Collections.Generic;
using UnityEngine;

namespace Artezao.Fisica {
 public sealed class FiltroDosSonhos : MonoBehaviour {
  public float RaioAro = .5f, RaioTuboAro = .018f, RaioFio = .0055f;
  public Material MaterialAro, MaterialFio;
  public float DistanciaCliqueAro = .06f, DistanciaCliqueFio = .05f;
  public Camera Cam;
  [Tooltip("0 = círculo; 3 triângulo; 4 quadrado; 5 pentágono; 6 hexágono")] public int Lados = 0; public bool Retangulo;

  // ---------- forma do aro ----------
  Vector2[] Vertices() {
   if (Retangulo) return new[] { new Vector2(RaioAro, RaioAro * .68f), new Vector2(-RaioAro, RaioAro * .68f), new Vector2(-RaioAro, -RaioAro * .68f), new Vector2(RaioAro, -RaioAro * .68f) };
   if (Lados < 3) return null; var v = new Vector2[Lados]; float off = Lados == 4 ? Mathf.PI / 4 : Mathf.PI / 2;
   for (int i = 0; i < Lados; i++) { float a = off + i * Mathf.PI * 2 / Lados; v[i] = new Vector2(Mathf.Cos(a), Mathf.Sin(a)) * RaioAro; }
   return v;
  }
  // ponto do aro na direção ang + normal para fora
  public Vector2 PontoAro(float ang, out Vector2 normal) {
   Vector2 d = new Vector2(Mathf.Cos(ang), Mathf.Sin(ang)); var V = Vertices(); normal = d; if (V == null) return d * RaioAro;
   float best = float.MaxValue; Vector2 res = d * RaioAro;
   for (int i = 0; i < V.Length; i++) { Vector2 a = V[i], e = V[(i + 1) % V.Length] - a; float den = d.x * e.y - d.y * e.x; if (Mathf.Abs(den) < 1e-9f) continue;
    float t = (a.x * e.y - a.y * e.x) / den, u = (a.x * d.y - a.y * d.x) / den; if (t > 0 && u >= 0 && u <= 1 && t < best) { best = t; res = d * t; normal = new Vector2(e.y, -e.x).normalized; if (Vector2.Dot(normal, d) < 0) normal = -normal; } }
   return res;
  }
  public float DistanciaAro(Vector2 c, out float ang) {
   var V = Vertices(); if (V == null) { ang = Mathf.Atan2(c.y, c.x); return Mathf.Abs(c.magnitude - RaioAro); }
   float best = float.MaxValue; ang = 0;
   for (int i = 0; i < V.Length; i++) { Vector2 a = V[i], e = V[(i + 1) % V.Length] - a; float t = Mathf.Clamp01(Vector2.Dot(c - a, e) / e.sqrMagnitude); Vector2 q = a + e * t; float d = Vector2.Distance(c, q); if (d < best) { best = d; ang = Mathf.Atan2(q.y, q.x); } }
   return best;
  }

  public struct No { public bool noAro; public float ang; public int host; public float t; }
  public readonly List<No> Nos = new List<No>(); public readonly List<Vector2> Pos = new List<Vector2>();
  CordaPBD pendurado; TuboMalha tuboFio = new TuboMalha { Lados = 8 }, tuboPonta = new TuboMalha { Lados = 8 };
  readonly List<TuboMalha> lacadas = new List<TuboMalha>(); readonly List<MeshFilter> mfLacadas = new List<MeshFilter>();
  MeshFilter mfFio, mfPonta; Toro aro; Vector3 cursor;

  void Awake() {
   if (!Cam) Cam = Camera.main;
   aro = new Toro(transform, RaioAro, RaioTuboAro);
   var g = new GameObject("Aro"); g.transform.SetParent(transform, false);
   var mf = g.AddComponent<MeshFilter>(); g.AddComponent<MeshRenderer>().sharedMaterial = MaterialAro;
   var pts = new List<Vector3>(); var VV = Vertices(); if (VV == null) for (int i = 0; i <= 160; i++) { float a = i / 160f * Mathf.PI * 2; pts.Add(new Vector3(Mathf.Cos(a), Mathf.Sin(a), 0) * RaioAro); } else for (int i = 0; i <= VV.Length; i++) pts.Add(VV[i % VV.Length]);
   mf.sharedMesh = new TuboMalha { Lados = 16 }.Construir(pts, RaioTuboAro, 1);
   mfFio = Filho("Fio"); mfPonta = Filho("Ponta pendurada");
  }
  MeshFilter Filho(string nome) { var g = new GameObject(nome); g.transform.SetParent(transform, false); g.AddComponent<MeshRenderer>().sharedMaterial = MaterialFio; return g.AddComponent<MeshFilter>(); }

  // ---------- regras da técnica ----------
  public bool LacadaNoAro(float ang) { Nos.Add(new No { noAro = true, ang = ang }); Acomodar(); return true; }
  public bool LacadaNoFio(int host, float t) {
   if (host < 0 || host >= Nos.Count - 1) return false;            // só em fio já esticado entre dois nós
   Nos.Add(new No { noAro = false, host = host, t = Mathf.Clamp(t, .15f, .85f) }); Acomodar(); return true;
  }
  public void Desfazer() { if (Nos.Count > 0) { Nos.RemoveAt(Nos.Count - 1); Pos.RemoveAt(Pos.Count - 1); Acomodar(); } }

  // Sequência física do fio: o segmento k (nó k → k+1) passa pelas laçadas que ele hospeda.
  public List<int> Sequencia() {
   var hosp = new Dictionary<int, List<int>>();
   for (int j = 0; j < Nos.Count; j++) if (!Nos[j].noAro) { if (!hosp.TryGetValue(Nos[j].host, out var l)) hosp[Nos[j].host] = l = new List<int>(); l.Add(j); }
   foreach (var l in hosp.Values) l.Sort((a, b) => Nos[a].t.CompareTo(Nos[b].t));
   var seq = new List<int>(); for (int k = 0; k < Nos.Count; k++) { seq.Add(k); if (hosp.TryGetValue(k, out var l)) seq.AddRange(l); }
   return seq;
  }
  void Acomodar(int iter = 80) {
   while (Pos.Count < Nos.Count) {
    var o = Nos[Pos.Count];
    if (o.noAro) Pos.Add(PontoAro(o.ang, out _));
    else { Vector2 a = Pos[o.host], b = o.host + 1 < Pos.Count ? Pos[o.host + 1] : a; Pos.Add(Vector2.Lerp(a, b, o.t)); }
   }
   int nAro = 0; foreach (var o in Nos) if (o.noAro) nAro++;
   int livresDesde = Nos.Count - Mathf.Max(4, nAro);
   var seq = Sequencia(); var viz = new Dictionary<int, List<int>>();
   for (int s = 0; s < seq.Count; s++) {
    int i = seq[s]; if (Nos[i].noAro || i < livresDesde) continue;
    if (!viz.TryGetValue(i, out var l)) viz[i] = l = new List<int>();
    if (s > 0) l.Add(seq[s - 1]); if (s < seq.Count - 1) l.Add(seq[s + 1]);
   }
   for (int it = 0; it < iter; it++) foreach (var kv in viz) {
    Vector2 p = Pos[kv.Key], soma = Vector2.zero; float sw = 0;
    foreach (int v in kv.Value) { float d = Mathf.Max(1e-4f, Vector2.Distance(Pos[v], p)); soma += Pos[v] / d; sw += 1 / d; }
    if (Vertices() != null) sw += .45f / Mathf.Max(1e-4f, p.magnitude); // mão puxando para o centro (aro reto)
    if (sw > 0) Pos[kv.Key] = soma / sw;
   }
  }

  // ---------- clique ----------
  void Update() {
   if (!Cam) return;
   var ray = Cam.ScreenPointToRay(Input.mousePosition); var plano = new Plane(transform.forward, transform.position);
   if (!plano.Raycast(ray, out float dist)) return;
   cursor = ray.GetPoint(dist); Vector3 l = transform.InverseTransformPoint(cursor); Vector2 c = new Vector2(l.x, l.y);
   if (Input.GetMouseButtonDown(1) || (Input.GetKey(KeyCode.LeftControl) && Input.GetKeyDown(KeyCode.Z))) Desfazer();
   if (Input.GetMouseButtonDown(0)) {
    float dAro = DistanciaAro(c, out float angAro);
    int host = -1; float tBest = .5f, best = DistanciaCliqueFio;
    for (int k = 0; k < Nos.Count - 1; k++) { Vector2 a = Pos[k], b = Pos[k + 1], ab = b - a; float t = Mathf.Clamp01(Vector2.Dot(c - a, ab) / Mathf.Max(1e-9f, ab.sqrMagnitude)); float d = Vector2.Distance(c, a + ab * t); if (d < best) { best = d; host = k; tBest = t; } }
    // perto de um fio (ou no meio de um fio que corre junto do aro reto) → passa no meio do fio
    if (Nos.Count == 0) LacadaNoAro(Mathf.PI / 2);
    else if (host >= 0 && (best < dAro || (best <= dAro + .005f && tBest > .25f && tBest < .75f))) LacadaNoFio(host, tBest);
    else if (dAro < DistanciaCliqueAro) LacadaNoAro(angAro);
   }
  }

  void FixedUpdate() {
   if (Nos.Count == 0) return;
   Vector3 ultimo = transform.TransformPoint(Pos[Nos.Count - 1]);
   if (pendurado == null) { pendurado = new CordaPBD { Raio = RaioFio, RigidezDobra = .005f, Iteracoes = 12 }; pendurado.Solidos.Add(aro); for (int i = 0; i < 24; i++) pendurado.Adicionar(ultimo + Vector3.down * i * .02f); }
   pendurado.P[0] = ultimo; pendurado.Preso[0] = true;
   // a agulha segue o cursor com folga: o fio cai em catenária entre o último nó e a agulha
   int f = pendurado.P.Count - 1; pendurado.P[f] = Vector3.Lerp(pendurado.P[f], cursor, .5f); pendurado.Preso[f] = true;
   pendurado.Passo(Time.fixedDeltaTime);
  }

  void LateUpdate() {
   var seq = Sequencia(); var pts = new List<Vector3>(seq.Count * 4);
   for (int s = 0; s < seq.Count; s++) {
    int i = seq[s]; Vector3 p = Pos[i]; p.z = Nos[i].noAro ? 0 : ((s & 1) == 0 ? RaioFio : -RaioFio); // passa por cima/por baixo
    if (pts.Count > 0) { Vector3 a = pts[pts.Count - 1]; for (int u = 1; u < 4; u++) pts.Add(Vector3.Lerp(a, p, u / 4f)); }
    pts.Add(p);
   }
   mfFio.sharedMesh = tuboFio.Construir(pts, RaioFio, 1, 9f);
   if (pendurado != null) { var loc = new List<Vector3>(); foreach (var p in pendurado.P) loc.Add(transform.InverseTransformPoint(p)); mfPonta.sharedMesh = tuboPonta.Construir(loc, RaioFio, 2, 9f); }
   // laçadas (meia-volta) desenhadas em volta do aro ou do fio hospedeiro
   while (lacadas.Count < Nos.Count) { lacadas.Add(new TuboMalha { Lados = 6 }); mfLacadas.Add(Filho("Laçada " + lacadas.Count)); }
   for (int j = 0; j < Nos.Count; j++) mfLacadas[j].sharedMesh = lacadas[j].Construir(Lacada(j), RaioFio, 1);
  }
  List<Vector3> Lacada(int j) {
   var l = new List<Vector3>(34); var o = Nos[j];
   if (o.noAro) { // por fora do aro → volta por dentro → sai pela laçada
    Vector2 P0 = PontoAro(o.ang, out Vector2 u), tg = new Vector2(-u.y, u.x); float rr = RaioTuboAro + RaioFio;
    for (int i = 0; i <= 32; i++) { float a = i / 32f * Mathf.PI * 2.15f - Mathf.PI / 2, off = (i / 32f - .5f) * RaioFio * 5; Vector2 q = P0 + u * (rr * Mathf.Cos(a)) + tg * off; l.Add(new Vector3(q.x, q.y, rr * Mathf.Sin(a))); }
   } else { // em volta do fio hospedeiro, no meio dele
    Vector2 a0 = Pos[o.host], b0 = o.host + 1 < Pos.Count ? Pos[o.host + 1] : Pos[j], d = (b0 - a0).normalized, nn = new Vector2(-d.y, d.x); float rr = RaioFio * 2.4f;
    for (int i = 0; i <= 28; i++) { float a = i / 28f * Mathf.PI * 2.1f; Vector2 q = Pos[j] + nn * Mathf.Cos(a) * rr + d * (i / 28f - .5f) * RaioFio * 3; l.Add(new Vector3(q.x, q.y, Mathf.Sin(a) * rr)); }
   }
   return l;
  }
  // Padrão clássico automático (para a lição): N meias-voltas no aro, depois uma no meio de cada fio anterior.
  public void PadraoClassico(int N = 8, int voltas = 6) {
   Nos.Clear(); Pos.Clear(); for (int i = 0; i < N; i++) LacadaNoAro(Mathf.PI / 2 - i * Mathf.PI * 2 / N);
   for (int j = N; j < N * (1 + voltas); j++) { if (Vector2.Distance(Pos[j - N], Pos[j - N + 1]) < RaioAro * .06f) break; LacadaNoFio(j - N, .5f); }
  }
 }
}
