from pathlib import Path
import json,hashlib
p=Path(__file__).parent;m=json.loads((p/"SOURCE-PATCH.json").read_text());payload=p/"installer-payload"
sha=lambda b:hashlib.sha256(b).hexdigest()
for rel,h in m["package_files"].items():assert sha((payload/rel).read_bytes())==h,rel
files=[]
for rel in m["package_files"]:
 if rel=="setup.ico":continue
 win=rel.replace("/","\\");parent=win.rpartition("\\")[0];dest="{app}\\web"+("\\"+parent if parent else "")
 files.append('Source: "installer-payload\\'+win+'"; DestDir: "'+dest+'"; Flags: ignoreversion')
s="""[Setup]
AppId=CAINR24-ARTEZAO-Update
AppName=Artezao - Atualizacao CAIN R24
AppVersion=37.0.2
DefaultDirName={localappdata}\\Programs\\Artezao-Web
DisableDirPage=yes
DisableProgramGroupPage=yes
Uninstallable=no
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=no
RestartApplications=no
SetupIconFile=installer-payload\\setup.ico
OutputDir=installer
OutputBaseFilename=ARTEZAO-CAIN-R24-Atualizacao-37.0.2-Windows-x64
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
[Files]
"""+"\n".join(files)+"""
[Code]
function Pin(const FileName, Expected: String): Boolean;
begin
 Result := FileExists(FileName) and (CompareText(GetSHA256OfFile(FileName), Expected)=0);
end;
function Running: Boolean;
var Locator, Service, Items: Variant;
begin
 Result := True;
 try
  Locator := CreateOleObject('WbemScripting.SWbemLocator');
  Service := Locator.ConnectServer('.', 'root\\CIMV2');
  Items := Service.ExecQuery('SELECT ProcessID FROM Win32_Process WHERE Name="Artezao.exe" OR CommandLine LIKE "%Artezao-Web%servidor_v04.py%"');
  Result := Items.Count > 0;
 except
  Result := True;
 end;
end;
function InitializeSetup(): Boolean;
var Root, Ver: String;
begin
 Result := False;
 Root := ExpandConstant('{localappdata}\\Programs\\Artezao-Web');
 if Running then begin MsgBox('Feche normalmente o aplicativo; nenhum processo sera encerrado.', mbError, MB_OK); Exit; end;
 if not RegQueryStringValue(HKCU,'Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\ArtezaoWeb','DisplayVersion',Ver) or (Ver <> '37.0.1') then begin MsgBox('Esta atualizacao exige a versao 37.0.1 verificada.',mbError,MB_OK); Exit; end;
"""
pins={"Artezao.exe":m["launcher_sha"],"Artezao.ico":m["icon_sha"],"web/js/creative-mosaico-r19.mjs":m["r19_module_sha"]}
pins.update({"web/"+k:v["before_sha"] for k,v in m["changed"].items()})
for rel,h in pins.items():s+=" if not Pin(Root + '\\\\"+rel.replace("/","\\")+"','"+h+"') then begin MsgBox('Baseline alterado: "+rel+"',mbError,MB_OK); Exit; end;\n"
for rel in m["new_source"]:s+=" if FileExists(Root + '\\\\web\\\\"+rel.replace("/","\\")+"') then begin MsgBox('Conflito: "+rel+"',mbError,MB_OK); Exit; end;\n"
s+=""" Result := True;
end;
function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
 Result := '';
 if CompareText(ExpandConstant('{app}'),ExpandConstant('{localappdata}\\Programs\\Artezao-Web'))<>0 then begin Result := 'Destino diferente da instalacao verificada.'; Exit; end;
 if Running then Result := 'Aplicativo ainda ativo. Feche normalmente.';
end;
procedure CurStepChanged(CurStep: TSetupStep);
var Root: String;
begin
 if CurStep=ssPostInstall then begin
  Root := ExpandConstant('{app}');
"""
for rel,h in m["package_files"].items():
 if rel=="setup.ico":continue
 s+="  if not Pin(Root + '\\\\web\\\\"+rel.replace("/","\\")+"','"+h+"') then RaiseException('SHA resultado invalido: "+rel+"');\n"
s+="""  if not RegWriteStringValue(HKCU,'Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\ArtezaoWeb','DisplayVersion','37.0.2') then RaiseException('Falha ao registrar a versao.');
 end;
end;
"""
s=s.replace("\\\\","\\")
(p/"update.iss").write_text(s,encoding="utf-8");print("PASS package payload hashes",len(m["package_files"]))
