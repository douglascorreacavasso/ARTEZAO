// Constrói malha de tubo (fio, arame, cordão) ao longo de uma polilinha, com quadro de
// transporte paralelo (sem torção falsa) e tampas. Reaproveita buffers: chamar todo quadro é barato.
using System.Collections.Generic;
using UnityEngine;

namespace Artezao.Fisica {
 public sealed class TuboMalha {
  public readonly Mesh Malha = new Mesh { name = "Tubo" };
  readonly List<Vector3> v = new List<Vector3>(); readonly List<Vector3> nn = new List<Vector3>();
  readonly List<Vector2> uv = new List<Vector2>(); readonly List<int> t = new List<int>();
  public int Lados = 10;
  public TuboMalha() { Malha.MarkDynamic(); Malha.indexFormat = UnityEngine.Rendering.IndexFormat.UInt32; }
  public Mesh Construir(IList<Vector3> pts, float raio, int subdiv = 3, float torcaoFios = 0f) {
   v.Clear(); nn.Clear(); uv.Clear(); t.Clear();
   var c = Suavizar(pts, subdiv); int n = c.Count;
   if (n < 2) { Malha.Clear(); return Malha; }
   Vector3 T0 = (c[1] - c[0]).normalized, N = Vector3.Cross(T0, Mathf.Abs(T0.y) < .9f ? Vector3.up : Vector3.right).normalized;
   float s = 0;
   for (int i = 0; i < n; i++) {
    Vector3 T = (c[Mathf.Min(n - 1, i + 1)] - c[Mathf.Max(0, i - 1)]).normalized;
    if (i > 0) { N = Vector3.ProjectOnPlane(N, T).normalized; s += Vector3.Distance(c[i], c[i - 1]); }
    Vector3 B = Vector3.Cross(T, N);
    for (int k = 0; k <= Lados; k++) {
     float a = k * Mathf.PI * 2 / Lados + s * torcaoFios;
     // fio torcido de 3 cabos: raio ondula 3x por volta (aparência de cordão real)
     float rr = raio * (torcaoFios > 0 ? 1f + .12f * Mathf.Cos(3 * a) : 1f);
     Vector3 d = N * Mathf.Cos(a) + B * Mathf.Sin(a);
     v.Add(c[i] + d * rr); nn.Add(d); uv.Add(new Vector2(k / (float)Lados, s / (raio * 6.283f)));
    }
   }
   for (int i = 0; i < n - 1; i++) for (int k = 0; k < Lados; k++) {
    int a = i * (Lados + 1) + k, b = a + Lados + 1;
    t.Add(a); t.Add(b); t.Add(a + 1); t.Add(a + 1); t.Add(b); t.Add(b + 1);
   }
   Malha.Clear(); Malha.SetVertices(v); Malha.SetNormals(nn); Malha.SetUVs(0, uv); Malha.SetTriangles(t, 0); Malha.RecalculateBounds();
   return Malha;
  }
  static readonly List<Vector3> tmp = new List<Vector3>();
  static List<Vector3> Suavizar(IList<Vector3> p, int sub) {
   tmp.Clear(); int n = p.Count; if (n < 3 || sub <= 1) { for (int i = 0; i < n; i++) tmp.Add(p[i]); return tmp; }
   for (int i = 0; i < n - 1; i++) {
    Vector3 p0 = p[Mathf.Max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Mathf.Min(n - 1, i + 2)];
    for (int k = 0; k < sub; k++) { float u = k / (float)sub; tmp.Add(CatmullRom(p0, p1, p2, p3, u)); }
   }
   tmp.Add(p[n - 1]); return tmp;
  }
  static Vector3 CatmullRom(Vector3 a, Vector3 b, Vector3 c, Vector3 d, float u) {
   float u2 = u * u, u3 = u2 * u;
   return .5f * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
  }
 }
}
