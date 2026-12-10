// Artezão V42 — sólidos de verdade: tudo que encosta (tecido, arame, fio) consulta a distância
// assinada (SDF) até a superfície e é empurrado para FORA com a espessura do próprio material.
// Nada atravessa e nada fica "flutuando": o contato é resolvido a cada passo da simulação.
using System.Collections.Generic;
using UnityEngine;

namespace Artezao.Fisica {
 public interface ISolido {
  // Distância assinada até a superfície (negativa = dentro) e normal apontando para fora.
  float Distancia(Vector3 p, out Vector3 normal);
  float Atrito { get; }
 }

 public sealed class Mesa : ISolido {
  public float Altura; public float Atrito { get; set; } = .6f;
  public Mesa(float y) { Altura = y; }
  public float Distancia(Vector3 p, out Vector3 n) { n = Vector3.up; return p.y - Altura; }
 }

 // Pedra (cabochão/gota) como elipsoide orientado. A distância usa a aproximação de 1ª ordem
 // f/|∇f|, precisa perto da superfície, que é onde o contato acontece.
 public sealed class Elipsoide : ISolido {
  public Transform Pose; public Vector3 Semi; public float Atrito { get; set; } = .45f;
  public Elipsoide(Transform pose, Vector3 semieixos) { Pose = pose; Semi = semieixos; }
  public float Distancia(Vector3 pMundo, out Vector3 n) {
   Vector3 p = Pose ? Pose.InverseTransformPoint(pMundo) : pMundo;
   Vector3 q = new Vector3(p.x / Semi.x, p.y / Semi.y, p.z / Semi.z);
   float k0 = q.magnitude;
   Vector3 g = new Vector3(p.x / (Semi.x * Semi.x), p.y / (Semi.y * Semi.y), p.z / (Semi.z * Semi.z));
   float k1 = g.magnitude;
   n = k1 > 1e-6f ? g / k1 : Vector3.up;
   if (Pose) n = Pose.TransformDirection(n).normalized;
   return k1 > 1e-6f ? k0 * (k0 - 1f) / k1 : -Mathf.Min(Semi.x, Mathf.Min(Semi.y, Semi.z));
  }
  public Vector3 ProjetarNaSuperficie(Vector3 pMundo, float afastamento) {
   for (int i = 0; i < 4; i++) { float d = Distancia(pMundo, out var n); pMundo -= n * (d - afastamento); }
   return pMundo;
  }
 }

 // Aro do filtro dos sonhos: toro.
 public sealed class Toro : ISolido {
  public Transform Pose; public float R, r; public float Atrito { get; set; } = .7f;
  public Toro(Transform pose, float raioMaior, float raioTubo) { Pose = pose; R = raioMaior; r = raioTubo; }
  public float Distancia(Vector3 pMundo, out Vector3 n) {
   Vector3 p = Pose ? Pose.InverseTransformPoint(pMundo) : pMundo;
   Vector2 xy = new Vector2(p.x, p.y); float m = xy.magnitude;
   Vector3 c = m > 1e-6f ? new Vector3(p.x / m * R, p.y / m * R, 0) : new Vector3(R, 0, 0);
   Vector3 d = p - c; float L = d.magnitude; n = L > 1e-6f ? d / L : Vector3.forward;
   if (Pose) n = Pose.TransformDirection(n);
   return L - r;
  }
 }

 // Qualquer collider da cena (MeshCollider convexo, Box, Sphere, Capsule) via Physics.ClosestPoint.
 public sealed class SolidoCollider : ISolido {
  public Collider C; public float Atrito { get; set; } = .5f;
  public SolidoCollider(Collider c) { C = c; }
  public float Distancia(Vector3 p, out Vector3 n) {
   Vector3 q = C.ClosestPoint(p);
   Vector3 d = p - q; float L = d.magnitude;
   if (L > 1e-6f) { n = d / L; return L; }
   // ponto dentro: sai pelo lado mais próximo do centro dos limites
   Vector3 o = p - C.bounds.center; n = o.sqrMagnitude > 1e-8f ? o.normalized : Vector3.up;
   Vector3 fora = C.ClosestPoint(p + n * C.bounds.extents.magnitude * 2f);
   return -Vector3.Distance(fora, p) * .5f;
  }
 }

 public static class Contato {
  // Resolve contato de uma partícula com espessura "raio": empurra para fora e aplica atrito
  // de Coulomb no deslocamento tangencial do passo (sem escorregar sobre a pedra/mesa).
  public static bool Resolver(ref Vector3 p, Vector3 anterior, float raio, IList<ISolido> solidos) {
   bool tocou = false;
   for (int s = 0; s < solidos.Count; s++) {
    float d = solidos[s].Distancia(p, out var n);
    float pen = raio - d; if (pen <= 0) continue;
    p += n * pen; tocou = true;
    Vector3 mov = p - anterior, tang = mov - n * Vector3.Dot(mov, n);
    float lim = solidos[s].Atrito * pen;
    p -= tang.magnitude <= lim ? tang : tang.normalized * lim;
   }
   return tocou;
  }
 }
}
