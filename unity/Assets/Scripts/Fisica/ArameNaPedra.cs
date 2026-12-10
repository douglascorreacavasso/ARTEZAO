// Wire wrapping de verdade: o arame sai solto, é guiado pelo caminho do cesto e depois APERTADO
// (comprimento de repouso diminui a cada passo) até encostar e se moldar à superfície da pedra.
// Etapas como nos tutoriais: 4 fios cruzados por baixo → volta no equador com laçada em cada fio
// → mais voltas → topo torcido + argola. A folga medida aparece na tela (meta: < 10% do raio do arame).
using System.Collections.Generic;
using UnityEngine;

namespace Artezao.Fisica {
 public sealed class ArameNaPedra : MonoBehaviour {
  public Vector3 SemieixosPedra = new Vector3(.42f, .62f, .26f);
  public float RaioArame = .022f; public int Meridianos = 4;
  public Material MaterialPedra, MaterialCobre;
  public int Etapa { get; private set; }
  public float Folga { get; private set; } = float.NaN;
  Elipsoide pedra; Transform pedraT; readonly List<CordaPBD> fios = new List<CordaPBD>();
  readonly List<TuboMalha> tubos = new List<TuboMalha>(); readonly List<MeshFilter> filtros = new List<MeshFilter>();
  float apertoRestante;

  void Awake() {
   var go = GameObject.CreatePrimitive(PrimitiveType.Sphere); go.name = "Pedra"; go.transform.SetParent(transform, false);
   go.transform.localScale = SemieixosPedra * 2; Destroy(go.GetComponent<Collider>());
   if (MaterialPedra) go.GetComponent<MeshRenderer>().sharedMaterial = MaterialPedra;
   pedraT = go.transform; pedra = new Elipsoide(transform, SemieixosPedra) { Atrito = .5f };
  }

  Vector3 Dir(float lat, float lon) => new Vector3(Mathf.Cos(lat) * Mathf.Cos(lon), Mathf.Sin(lat), Mathf.Cos(lat) * Mathf.Sin(lon));
  Vector3 NaSuperficie(Vector3 dir, float af) => pedra.ProjetarNaSuperficie(transform.TransformPoint(Vector3.Scale(dir, SemieixosPedra)), af);

  // Avança uma etapa: cria os fios novos SOLTOS (25% afastados) e liga o aperto.
  public void ProximaEtapa() {
   Etapa++;
   if (Etapa == 1) for (int m = 0; m < Meridianos; m++) {
    float ph = (m + .5f) / Meridianos * Mathf.PI; var pts = new List<Vector3>();
    for (int i = 0; i <= 96; i++) { float t = -Mathf.PI / 2 + i / 96f * Mathf.PI * 2; pts.Add(NaSuperficie(new Vector3(Mathf.Cos(t) * Mathf.Cos(ph), Mathf.Sin(t), Mathf.Cos(t) * Mathf.Sin(ph)), RaioArame * 6)); }
    NovoFio(pts, true);
   }
   if (Etapa == 2 || Etapa == 3) {
    float[] lats = Etapa == 2 ? new[] { 0f } : new[] { -.45f, .45f };
    foreach (float la in lats) {
     var pts = new List<Vector3>(); int N = Meridianos * 2 * 40;
     for (int i = 0; i <= N; i++) {
      float t = i / (float)N * Mathf.PI * 2, perto = Mathf.Abs(Mathf.Repeat(t / (Mathf.PI / Meridianos) - .5f, 1f) - .5f);
      float w = perto < .1f ? .5f + .5f * Mathf.Cos(perto / .1f * Mathf.PI) : 0f; // laçada em volta de cada fio vertical
      Vector3 p = NaSuperficie(Dir(la, t), RaioArame * (6 + 2 * w));
      p += transform.up * Mathf.Sin(i * .9f) * RaioArame * 2 * w; pts.Add(p);
     }
     NovoFio(pts, false);
    }
   }
   if (Etapa == 4) {
    Vector3 topo = NaSuperficie(Vector3.up, RaioArame); var tw = new List<Vector3>(); var ar = new List<Vector3>();
    for (int i = 0; i <= 60; i++) { float t = i / 60f, a = t * Mathf.PI * 8; tw.Add(topo + transform.TransformVector(new Vector3(Mathf.Cos(a) * RaioArame * 1.4f, t * .22f, Mathf.Sin(a) * RaioArame * 1.4f))); }
    for (int i = 0; i <= 40; i++) { float a = i / 40f * Mathf.PI * 2; ar.Add(topo + transform.TransformVector(new Vector3(Mathf.Sin(a) * .09f, .31f - Mathf.Cos(a) * .09f, 0))); }
    NovoFio(tw, false).RigidezDobra = .5f; NovoFio(ar, false).RigidezDobra = .5f;
   }
   apertoRestante = 1.5f;
  }

  CordaPBD NovoFio(List<Vector3> pts, bool fechado) {
   var c = CordaPBD.DeCaminho(pts, RaioArame, 1f);
   c.RigidezDobra = .25f; c.Gravidade = Vector3.zero; c.Iteracoes = 20; c.Solidos.Add(pedra);
   foreach (var outro in fios) c.Solidos.Add(new SolidoCorda(outro)); // arame novo passa POR CIMA do anterior
   c.Preso[0] = true; c.Preso[c.P.Count - 1] = true; // pontas seguradas pelo alicate
   fios.Add(c);
   var go = new GameObject("Arame " + fios.Count); go.transform.SetParent(transform, false);
   var mf = go.AddComponent<MeshFilter>(); var mr = go.AddComponent<MeshRenderer>(); if (MaterialCobre) mr.sharedMaterial = MaterialCobre;
   go.transform.localPosition = Vector3.zero; go.transform.localRotation = Quaternion.identity; go.transform.localScale = Vector3.one;
   var tb = new TuboMalha { Lados = 10 }; tubos.Add(tb); filtros.Add(mf); mf.sharedMesh = tb.Malha;
   return c;
  }

  void FixedUpdate() {
   float dt = Time.fixedDeltaTime;
   for (int k = 0; k < fios.Count; k++) {
    var c = fios[k];
    if (apertoRestante > 0 && k >= fios.Count - (Etapa == 3 ? 2 : Etapa == 1 ? Meridianos : 1)) c.Apertar(.985f, .5f);
    c.Passo(dt);
   }
   apertoRestante -= dt;
   float s = 0; int n = 0; for (int k = 0; k < Mathf.Min(Meridianos, fios.Count); k++) { s += fios[k].FolgaMedia(pedra); n++; }
   Folga = n > 0 ? s / n : float.NaN;
  }
  void LateUpdate() {
   for (int k = 0; k < fios.Count; k++) {
    var loc = new List<Vector3>(fios[k].P.Count); foreach (var p in fios[k].P) loc.Add(transform.InverseTransformPoint(p));
    tubos[k].Construir(loc, RaioArame, 2);
   }
  }
  void OnGUI() { if (Etapa > 0) GUI.Label(new Rect(12, 12, 420, 24), $"Etapa {Etapa}/4 · folga média arame↔pedra: {Folga * 1000:0.0} mm (raio do arame {RaioArame * 1000:0} mm)"); }

  // Arame já colocado vira sólido para o próximo (cápsulas ao longo do fio).
  sealed class SolidoCorda : ISolido {
   readonly CordaPBD c; public float Atrito => .4f; public SolidoCorda(CordaPBD c) { this.c = c; }
   public float Distancia(Vector3 p, out Vector3 n) {
    float best = float.MaxValue; n = Vector3.up;
    for (int i = 1; i < c.P.Count; i++) {
     Vector3 a = c.P[i - 1], b = c.P[i], ab = b - a; float t = Mathf.Clamp01(Vector3.Dot(p - a, ab) / Mathf.Max(1e-9f, ab.sqrMagnitude));
     Vector3 d = p - (a + ab * t); float L = d.magnitude - c.Raio; if (L < best) { best = L; n = d.sqrMagnitude > 1e-12f ? d.normalized : Vector3.up; }
    }
    return best;
   }
  }
 }
}
