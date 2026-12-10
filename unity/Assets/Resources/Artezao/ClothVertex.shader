Shader "Artezao/ClothVertex" {
 Properties { _MainTex ("Dynamic dye UV atlas", 2D) = "white" {} _Weave ("Weave detail", Range(0,1)) = 0.14 _Legacy ("Legacy vertex color",Float)=0 }
 SubShader {
 Tags { "RenderType"="Opaque" "Queue"="Geometry" }
 Cull Off
 CGPROGRAM
 #pragma surface surf Standard fullforwardshadows vertex:vert
 #pragma target 3.0
 sampler2D _MainTex;float _Weave;float _Legacy;
 struct Input { float2 uv_MainTex; float4 color:COLOR; };
 void vert(inout appdata_full v,out Input o){UNITY_INITIALIZE_OUTPUT(Input,o);o.color=v.color;}
 void surf(Input i,inout SurfaceOutputStandard o){float2 a=i.uv_MainTex*190;float2 s=sin(a*6.283185);float w=1-_Weave*(.5+.5*s.x*s.y);float3 baseColor=lerp(tex2D(_MainTex,i.uv_MainTex).rgb,i.color.rgb,saturate(_Legacy));o.Albedo=baseColor*w;o.Normal=normalize(float3(.14*s.x,.14*s.y,1));o.Metallic=0;o.Smoothness=.13;o.Occlusion=.92+.08*w;o.Alpha=1;}
 ENDCG
 }
 Fallback "Diffuse"
}
