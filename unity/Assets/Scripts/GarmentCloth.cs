using System;
using System.Collections.Generic;
using UnityEngine;

[Serializable] public class GarmentDefinition { public string name; public float[] points; public int[] indices; public int frontTriangles,width,height; }
[Serializable] public class GarmentSet { public GarmentDefinition[] items; }
[Serializable] public class Binding { public Vector3 center, direction; public float radius,tightness; }
public sealed class GarmentCloth : MonoBehaviour {
 public Mesh Mesh { get; private set; } public MeshCollider Collider { get; private set; }
 public Vector3[] Flat { get; private set; } public Vector3[] Current { get; private set; }
 public Color[] Pigment { get; private set; } public readonly List<Binding> Bindings=new List<Binding>();
 public int SideCount {get;private set;} public float Fold {get;private set;} public Vector3 Center {get;private set;}
 bool colliderDirty; Texture2D dyeTexture; Material instanceMaterial; Color32[] dyePixels; int texSize; public const float TableY=.16f; public int Stains {get;private set;}
 public void Initialize(GarmentDefinition d,float scale,Material fabric) {
  if(d.points.Length%2!=0 || d.indices.Length%3!=0) throw new ArgumentException("Malha inválida");
  SideCount=d.points.Length/2; Flat=new Vector3[SideCount*2];Current=new Vector3[Flat.Length];Pigment=new Color[Flat.Length];var uv=new Vector2[Flat.Length];
  for(int i=0;i<Flat.Length;i++) {int j=i%SideCount;float x=d.points[j*2],z=d.points[j*2+1];Flat[i]=new Vector3(x*d.width*scale/100f*1.5f,TableY+(i<SideCount?.022f:.006f),z*d.height*scale/100f*1.5f);Pigment[i]=new Color(1f,1f,1f);uv[i]=new Vector2(.02f+.46f*(x+1)/2+(i<SideCount?0:.5f),.025f+.95f*(z+1)/2);}
  Mesh=new Mesh{name=d.name};Mesh.MarkDynamic();if(Flat.Length>65535)Mesh.indexFormat=UnityEngine.Rendering.IndexFormat.UInt32;
  Mesh.vertices=Flat;Mesh.triangles=d.indices;Mesh.uv=uv;Mesh.colors=Pigment;Mesh.RecalculateNormals();Mesh.RecalculateBounds();
  gameObject.AddComponent<MeshFilter>().sharedMesh=Mesh;instanceMaterial=new Material(fabric);texSize=(Application.isMobilePlatform||Application.platform==RuntimePlatform.WebGLPlayer)?1024:2048;dyeTexture=new Texture2D(texSize,texSize,TextureFormat.RGBA32,false);dyeTexture.wrapMode=TextureWrapMode.Clamp;dyeTexture.filterMode=FilterMode.Bilinear;dyePixels=new Color32[texSize*texSize];for(int k=0;k<dyePixels.Length;k++)dyePixels[k]=new Color32(255,255,255,255);dyeTexture.SetPixels32(dyePixels);dyeTexture.Apply(false);instanceMaterial.SetTexture("_MainTex",dyeTexture);instanceMaterial.SetFloat("_Legacy",0);gameObject.AddComponent<MeshRenderer>().sharedMaterial=instanceMaterial;Collider=gameObject.AddComponent<MeshCollider>();Collider.sharedMesh=Mesh;Center=new Vector3(0,TableY,0);SetFold(0,true);
 }
 public void PickCenter(Vector3 point) {if(Fold>.02f)return; Center=new Vector3(Mathf.Clamp(point.x,-.6f,.6f),TableY,Mathf.Clamp(point.z,-.8f,.8f));}
 // Controlled geometric rolling: no claim of a collision-resolved cloth simulation.
 public void SetFold(float value,bool refreshCollider) {Fold=Mathf.Clamp01(value);
  for(int i=0;i<Flat.Length;i++){Vector3 v=Flat[i],q=v-Center;float r=new Vector2(q.x,q.z).magnitude,a=Mathf.Atan2(q.z,q.x);float max=1.75f, rr=r*(1-.66f*Fold);float aa=a+Fold*(5.0f*(1-Mathf.Clamp01(r/max)));float wave=(.5f+.5f*Mathf.Cos(aa*7+r*10));float y=v.y+Fold*(.04f+.20f*wave+.025f*r);Vector3 p=new Vector3(Center.x+rr*Mathf.Cos(aa),Mathf.Max(TableY+.005f,y),Center.z+rr*Mathf.Sin(aa));
   foreach(var b in Bindings){Vector3 delta=p-b.center; float along=Vector3.Dot(delta,b.direction);Vector3 normal=delta-b.direction*along;float k=b.tightness*Fold*Mathf.Exp(-Mathf.Pow(normal.magnitude/.20f,2));p-=normal*k*.22f;p.y=Mathf.Max(TableY+.005f,p.y);}Current[i]=p;
  } Mesh.vertices=Current;Mesh.RecalculateNormals();Mesh.RecalculateBounds(); colliderDirty=true; if(refreshCollider) EnsureCollider();
 }
 public void EnsureCollider(){if(colliderDirty){Collider.sharedMesh=null;Collider.sharedMesh=Mesh;colliderDirty=false;}}
 public bool TryBind(Vector3 a,Vector3 b) {if(Fold<.80f||Bindings.Count>=32)return false;Vector3 d=b-a;d.y=0;float l=d.magnitude;if(l<.07f)return false;d/=l;
  Vector3 nearest=Vector3.zero;float min=float.PositiveInfinity; foreach(var p in Current){Vector3 v=new Vector3(p.x-a.x,0,p.z-a.z);float u=Mathf.Clamp(Vector3.Dot(v,d),0,l);float dist=(v-d*u).sqrMagnitude;if(dist<min){min=dist;nearest=new Vector3(p.x,TableY+.13f,p.z);}}
  if(min>.045f)return false; var center=new Vector3(nearest.x,TableY+.13f,nearest.z);float radius=.10f;foreach(var p in Current){Vector3 v=p-center;float z=Vector3.Dot(v,new Vector3(-d.z,0,d.x));if(Mathf.Abs(z)<.12f)radius=Mathf.Max(radius,Mathf.Abs(Vector3.Dot(v,d)));}
  Bindings.Add(new Binding{center=center,direction=d,radius=Mathf.Clamp(radius+.018f,.11f,.8f),tightness=.65f});SetFold(Fold,true);return true;
 }
 public bool RemoveBinding(){if(Bindings.Count==0)return false;Bindings.RemoveAt(Bindings.Count-1);SetFold(Fold,true);return true;}
 public int Paint(Vector3 p,Color c,float amount,float radius){int hits=0; radius=Mathf.Clamp(radius,.035f,.28f); amount=Mathf.Clamp01(amount);
  for(int i=0;i<Current.Length;i++){Vector3 delta=Current[i]-p;float d=delta.magnitude; if(d>=radius)continue;float mask=Mathf.Exp(-d*d/(radius*radius*.32f))*amount;foreach(var b in Bindings){var q=Current[i]-b.center;float dist=Mathf.Abs(Vector3.Dot(q,new Vector3(-b.direction.z,0,b.direction.x)));if(dist<.022f)mask*=.20f;} Pigment[i]=Color.Lerp(Pigment[i],c,mask);hits++;}
  if(hits>0){Stains++;Mesh.colors=Pigment;}return hits;
 }
 public int PaintUV(Vector2 uv,Color color,float amount,float radius){if(dyePixels==null||uv.x<0||uv.x>1||uv.y<0||uv.y>1)return 0;int x0=Mathf.RoundToInt(uv.x*(texSize-1)),y0=Mathf.RoundToInt(uv.y*(texSize-1)),r=Mathf.Max(2,Mathf.RoundToInt(Mathf.Clamp(radius,.01f,.07f)*texSize));int left=uv.x<.5f?0:texSize/2,right=uv.x<.5f?texSize/2-1:texSize-1,changes=0;int minX=Mathf.Max(left,x0-r),maxX=Mathf.Min(right,x0+r),minY=Mathf.Max(0,y0-r),maxY=Mathf.Min(texSize-1,y0+r);int w=maxX-minX+1,h=maxY-minY+1;var patch=new Color[w*h];for(int y=minY;y<=maxY;y++)for(int x=minX;x<=maxX;x++){float q=((x-x0)*(x-x0)+(y-y0)*(y-y0))/(float)(r*r);int index=y*texSize+x;Color old=dyePixels[index];if(q<1){float a=Mathf.Clamp01(amount)*Mathf.Pow(1-q,2);Color ink=new Color(old.r*color.r,old.g*color.g,old.b*color.b,1);old=Color.Lerp(old,ink,a);dyePixels[index]=old;changes++;}patch[(y-minY)*w+x-minX]=old;}dyeTexture.SetPixels(minX,minY,w,h,patch);dyeTexture.Apply(false);if(changes>0)Stains++;return changes;}
 public string ExportTexture(){if(dyeTexture==null)return null;var small=new Texture2D(512,512,TextureFormat.RGB24,false);var arr=new Color32[512*512];for(int y=0;y<512;y++)for(int x=0;x<512;x++)arr[y*512+x]=dyePixels[(y*texSize/512)*texSize+x*texSize/512];small.SetPixels32(arr);small.Apply(false);var result=Convert.ToBase64String(small.EncodeToJPG(90));Destroy(small);return result;}
 public void RestoreTexture(string data){if(string.IsNullOrEmpty(data))return;var img=new Texture2D(2,2);if(!img.LoadImage(Convert.FromBase64String(data))){Destroy(img);throw new ArgumentException("Textura inválida");}var src=img.GetPixels32();for(int y=0;y<texSize;y++)for(int x=0;x<texSize;x++)dyePixels[y*texSize+x]=src[(y*img.height/texSize)*img.width+x*img.width/texSize];dyeTexture.SetPixels32(dyePixels);dyeTexture.Apply(false);instanceMaterial.SetFloat("_Legacy",0);Destroy(img);}
 public void RestorePigment(Color[] c){if(c==null||c.Length!=Pigment.Length)throw new ArgumentException("Cores incompatíveis");Pigment=(Color[])c.Clone();Mesh.colors=Pigment;instanceMaterial.SetFloat("_Legacy",1);}
 void OnDestroy(){if(dyeTexture!=null)Destroy(dyeTexture);if(instanceMaterial!=null)Destroy(instanceMaterial);if(Mesh!=null){if(Application.isPlaying)Destroy(Mesh);else DestroyImmediate(Mesh);}}
}
