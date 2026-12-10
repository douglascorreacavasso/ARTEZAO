// Cena de teste V42 (Unity): tecla 1 = camiseta grossa torcendo, 2 = wire wrapping (Espaço avança etapa),
// 3 = filtro dos sonhos (clique no aro / no fio; botão direito desfaz; P = padrão clássico).
// Adicione este componente a um GameObject vazio numa cena com câmera.
using UnityEngine;

namespace Artezao.Fisica {
 public sealed class BancadaFisicaV42 : MonoBehaviour {
  public Material Tecido, Cobre, Pedra, Aro, Fio;
  GameObject atual; TecidoGrossoPBD tecido; ArameNaPedra arame; FiltroDosSonhos filtro;
  void Start() { Abrir(1); }
  void Abrir(int k) {
   if (atual) Destroy(atual); tecido = null; arame = null; filtro = null;
   atual = new GameObject("Bancada " + k); var cam = Camera.main;
   if (k == 1) {
    var set = JsonUtility.FromJson<GarmentSet>(Resources.Load<TextAsset>("Artezao/garments").text);
    tecido = atual.AddComponent<TecidoGrossoPBD>(); tecido.Inicializar(set.items[0], 1f, Tecido ? Tecido : new Material(Shader.Find("Standard")));
    if (cam) { cam.transform.position = new Vector3(0, 1.6f, -.9f); cam.transform.LookAt(new Vector3(0, .16f, 0)); }
   } else if (k == 2) {
    arame = atual.AddComponent<ArameNaPedra>(); arame.MaterialCobre = Cobre; arame.MaterialPedra = Pedra;
    if (cam) { cam.transform.position = new Vector3(0, .3f, -2.4f); cam.transform.LookAt(Vector3.zero); }
   } else {
    filtro = atual.AddComponent<FiltroDosSonhos>(); filtro.MaterialAro = Aro; filtro.MaterialFio = Fio; filtro.Cam = cam;
    if (cam) { cam.transform.position = new Vector3(0, 0, -1.6f); cam.transform.LookAt(Vector3.zero); }
   }
  }
  void Update() {
   if (Input.GetKeyDown(KeyCode.Alpha1)) Abrir(1); if (Input.GetKeyDown(KeyCode.Alpha2)) Abrir(2); if (Input.GetKeyDown(KeyCode.Alpha3)) Abrir(3);
   if (tecido) { // arrastar em círculo = torcer; soltar = para
    if (Input.GetMouseButtonDown(0)) tecido.IniciarTorcao(new Vector3(0, tecido.MesaY, 0), 0);
    if (Input.GetMouseButton(0)) tecido.VelAngular = -Input.GetAxis("Mouse X") * 6f;
    if (Input.GetMouseButtonUp(0)) tecido.PararTorcao();
    if (Input.GetKeyDown(KeyCode.E)) { float a = tecido.Elasticos.Count * Mathf.PI / 3; var d = new Vector3(Mathf.Cos(a), 0, Mathf.Sin(a)); tecido.Elasticos.Add(new TecidoGrossoPBD.Elastico { a = -d + Vector3.up * tecido.MesaY, b = d + Vector3.up * tecido.MesaY, aperto = 1 }); }
   }
   if (arame && Input.GetKeyDown(KeyCode.Space) && arame.Etapa < 4) arame.ProximaEtapa();
   if (filtro && Input.GetKeyDown(KeyCode.P)) filtro.PadraoClassico();
  }
  void OnGUI() {
   if (tecido) { var m = tecido.Medidas(); GUI.Label(new Rect(12, 12, 640, 24), $"Camiseta grossa · altura {m.x * 100:0.0} cm · raio {m.y * 100:0.0} cm · girou {m.z * Mathf.Rad2Deg:0}° · E = elástico"); }
   if (filtro) GUI.Label(new Rect(12, 12, 640, 24), $"Filtro dos sonhos · laçadas: {filtro.Nos.Count} · clique no aro ou no meio de um fio · botão direito desfaz · P = padrão");
  }
 }
}
