Shader "Artezao/Bench" {
 Properties { _Color("Color", Color)=(1,1,1,1) _Glossiness("Smoothness",Range(0,1))=.3 }
 SubShader { Tags { "RenderType"="Opaque" } LOD 150
 CGPROGRAM
 #pragma surface surf Standard fullforwardshadows
 #pragma target 3.0
 fixed4 _Color; half _Glossiness;
 struct Input { float3 worldPos; };
 void surf(Input IN,inout SurfaceOutputStandard o){o.Albedo=_Color.rgb; o.Smoothness=_Glossiness; o.Alpha=1;}
 ENDCG
 }
 Fallback "Diffuse"
}
