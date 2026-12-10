using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEditor.Build.Reporting;
using UnityEditor.Build;
using UnityEngine;
using System;
using System.IO;
using System.Linq;

public static class ArtezaoBuild {
 const string ScenePath="Assets/Scenes/Oficina.unity";
 [MenuItem("Artezão/01 • Preparar projeto e abrir cena")]
 public static void Prepare() {
  Directory.CreateDirectory("Assets/Scenes");
  if(!File.Exists(ScenePath)) { var s=EditorSceneManager.NewScene(NewSceneSetup.EmptyScene,NewSceneMode.Single); EditorSceneManager.SaveScene(s,ScenePath); }
  EditorBuildSettings.scenes=new[]{new EditorBuildSettingsScene(ScenePath,true)};
  PlayerSettings.productName="Artezão"; PlayerSettings.companyName="Douglas";
  PlayerSettings.bundleVersion="33.0.0"; PlayerSettings.defaultScreenWidth=1440; PlayerSettings.defaultScreenHeight=900;
  PlayerSettings.fullScreenMode=FullScreenMode.Windowed; PlayerSettings.resizableWindow=true;
  PlayerSettings.runInBackground=false; PlayerSettings.defaultInterfaceOrientation=UIOrientation.AutoRotation;
  PlayerSettings.allowedAutorotateToPortrait=true; PlayerSettings.allowedAutorotateToPortraitUpsideDown=false;
  PlayerSettings.allowedAutorotateToLandscapeLeft=true; PlayerSettings.allowedAutorotateToLandscapeRight=true;
  var icon=AssetDatabase.LoadAssetAtPath<Texture2D>("Assets/Resources/Artezao/icon.png");
  if(icon!=null) { int[] sizes=PlayerSettings.GetIconSizes(NamedBuildTarget.Standalone, IconKind.Application); if(sizes.Length>0) PlayerSettings.SetIcons(NamedBuildTarget.Standalone,sizes.Select(_=>icon).ToArray(),IconKind.Application); try {int[] common=PlayerSettings.GetIconSizes(NamedBuildTarget.Unknown, IconKind.Any); if(common.Length>0) PlayerSettings.SetIcons(NamedBuildTarget.Unknown,common.Select(_=>icon).ToArray(),IconKind.Any);} catch(Exception e){Debug.LogWarning("Ícone genérico: "+e.Message);} }
  // Old Input Manager is needed by the IMGUI and touch controls. Preserve other project settings.
  var settings=AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset");
  if(settings.Length>0) { var so=new SerializedObject(settings[0]); var field=so.FindProperty("activeInputHandler"); if(field!=null&&field.intValue==1) { field.intValue=2; so.ApplyModifiedPropertiesWithoutUndo(); } }
  AssetDatabase.SaveAssets(); EditorSceneManager.OpenScene(ScenePath);
 }
 static void Build(BuildTarget target,string output) {
  if(!BuildPipeline.IsBuildTargetSupported(BuildPipeline.GetBuildTargetGroup(target),target)) throw new Exception("Instale o módulo de build correspondente pelo Unity Hub: "+target);
  Prepare(); ArtezaoSmoke.Run(); Directory.CreateDirectory(Path.GetDirectoryName(output));
  if(target==BuildTarget.WebGL){ PlayerSettings.WebGL.template="PROJECT:Artezao"; PlayerSettings.WebGL.compressionFormat=WebGLCompressionFormat.Disabled; }
  var report=BuildPipeline.BuildPlayer(new[]{ScenePath},output,target,BuildOptions.None);
  if(report.summary.result!=BuildResult.Succeeded) throw new Exception("Build falhou: "+report.summary.result);
  Debug.Log("Build concluído: "+output);
 }
 [MenuItem("Artezão/02 • Compilar Windows (.exe)")] public static void Windows()=>Build(BuildTarget.StandaloneWindows64,"Builds/Windows/Artezao.exe");
 [MenuItem("Artezão/03 • Compilar Web (celular)")] public static void Web()=>Build(BuildTarget.WebGL,"Builds/Web");
 // CI outputs follow GameCI target folder names. The same native Unity build is used.
 public static void CIWindows()=>Build(BuildTarget.StandaloneWindows64,"Builds/StandaloneWindows64/Artezao.exe");
 public static void CIWeb()=>Build(BuildTarget.WebGL,"Builds/WebGL");
 [MenuItem("Artezão/04 • Compilar Android (.apk)")] public static void Android()=>Build(BuildTarget.Android,"Builds/Android/Artezao.apk");
}
