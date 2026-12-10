using UnityEditor;
using UnityEngine;
using System;
using System.Linq;

public static class ArtezaoSmoke {
 static void Check(bool ok,string message){if(!ok)throw new Exception("Artezão smoke: "+message);}
 [MenuItem("Artezão/05 • Testar malhas e pigmento")]
 public static void Run(){var set=JsonUtility.FromJson<GarmentSet>(Resources.Load<TextAsset>("Artezao/garments").text);Check(set.items.Length==5,"cinco peças");var mat=new Material(Resources.Load<Shader>("Artezao/ClothVertex"));int configs=0;try{
  foreach(var def in set.items)foreach(float scale in new[]{.85f,1f,1.15f}){var go=new GameObject("Smoke");try{var cloth=go.AddComponent<GarmentCloth>();cloth.Initialize(def,scale,mat);Check(cloth.Mesh.vertexCount==def.points.Length,"duas camadas de vértices");Check(cloth.Mesh.bounds.size.magnitude>0,"bounds não vazios");var flat=(Vector3[])cloth.Current.Clone();cloth.SetFold(1,true);Check(cloth.Current.All(v=>!float.IsNaN(v.x)&&!float.IsNaN(v.y)&&!float.IsNaN(v.z)&&v.y>=GarmentCloth.TableY),"deformação finita");Vector3 p=cloth.Current[cloth.SideCount/2];Check(cloth.Paint(p,Color.red,.8f,.16f)>0,"pigmento no tecido");Check(cloth.Paint(new Vector3(50,50,50),Color.blue,.8f,.16f)==0,"fora do tecido");var c=(Color[])cloth.Pigment.Clone();cloth.SetFold(0,true);Check(cloth.Current.Zip(flat,(a,b)=>(a-b).magnitude).Max()<.00001f,"retorno às coordenadas originais");Check(cloth.Pigment.SequenceEqual(c),"tinta permanece após abrir");configs++;}finally{UnityEngine.Object.DestroyImmediate(go);}}
  for(int i=0;i<17;i++)Check(Resources.Load<Texture2D>("Artezao/card_"+i.ToString("00"))!=null,"card "+i);Check(Resources.Load<Texture2D>("Artezao/icon")!=null,"ícone");Debug.Log("Artezão Smoke: "+configs+" configurações + 17 imagens + ícone.");
 }finally{UnityEngine.Object.DestroyImmediate(mat);}}
}
