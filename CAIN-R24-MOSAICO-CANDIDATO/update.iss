[Setup]
AppId=CAINR24-ARTEZAO-Update
AppName=Artezao - Atualizacao CAIN R24
AppVersion=37.0.2
DefaultDirName={localappdata}\Programs\Artezao-Web
DisableDirPage=yes
DisableProgramGroupPage=yes
Uninstallable=no
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=no
RestartApplications=no
SetupIconFile=installer-payload\setup.ico
OutputDir=installer
OutputBaseFilename=ARTEZAO-CAIN-R24-Atualizacao-37.0.2-Windows-x64
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
[Files]
Source: "installer-payload\sw.js"; DestDir: "{app}\web"; Flags: ignoreversion
Source: "installer-payload\js\app.js"; DestDir: "{app}\web\js"; Flags: ignoreversion
Source: "installer-payload\js\creative-mosaico-r24.mjs"; DestDir: "{app}\web\js"; Flags: ignoreversion
Source: "installer-payload\js\mosaic-r24-planner-pins.json"; DestDir: "{app}\web\js"; Flags: ignoreversion
Source: "installer-payload\js\mosaic-r24-planner.mjs"; DestDir: "{app}\web\js"; Flags: ignoreversion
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
  Service := Locator.ConnectServer('.', 'root\CIMV2');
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
 Root := ExpandConstant('{localappdata}\Programs\Artezao-Web');
 if Running then begin MsgBox('Feche normalmente o aplicativo; nenhum processo sera encerrado.', mbError, MB_OK); Exit; end;
 if not RegQueryStringValue(HKCU,'Software\Microsoft\Windows\CurrentVersion\Uninstall\ArtezaoWeb','DisplayVersion',Ver) or (Ver <> '37.0.1') then begin MsgBox('Esta atualizacao exige a versao 37.0.1 verificada.',mbError,MB_OK); Exit; end;
 if not Pin(Root + '\Artezao.exe','5569539f82830af79563a607dd88bd95f9631246560e495ed69a57630e41dde8') then begin MsgBox('Baseline alterado: Artezao.exe',mbError,MB_OK); Exit; end;
 if not Pin(Root + '\Artezao.ico','23138acc4214ed49b71dbd246f61f0f628e72f55e051226c197284b51773499d') then begin MsgBox('Baseline alterado: Artezao.ico',mbError,MB_OK); Exit; end;
 if not Pin(Root + '\web\js\creative-mosaico-r19.mjs','c5ecd278180f25ab500d7095ccb6c8ff376e01abd001713fb3e841df194a8811') then begin MsgBox('Baseline alterado: web/js/creative-mosaico-r19.mjs',mbError,MB_OK); Exit; end;
 if not Pin(Root + '\web\js\app.js','5c2d2ba951d843f203992a6d44efb8b2414c0436993593af104221c726de11e1') then begin MsgBox('Baseline alterado: web/js/app.js',mbError,MB_OK); Exit; end;
 if not Pin(Root + '\web\sw.js','43bcc58290438c6cd4f870c47a72792d4266d1fe67f658f3c573b776210fd864') then begin MsgBox('Baseline alterado: web/sw.js',mbError,MB_OK); Exit; end;
 if FileExists(Root + '\web\js\creative-mosaico-r24.mjs') then begin MsgBox('Conflito: js/creative-mosaico-r24.mjs',mbError,MB_OK); Exit; end;
 if FileExists(Root + '\web\js\mosaic-r24-planner-pins.json') then begin MsgBox('Conflito: js/mosaic-r24-planner-pins.json',mbError,MB_OK); Exit; end;
 if FileExists(Root + '\web\js\mosaic-r24-planner.mjs') then begin MsgBox('Conflito: js/mosaic-r24-planner.mjs',mbError,MB_OK); Exit; end;
 Result := True;
end;
function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
 Result := '';
 if CompareText(ExpandConstant('{app}'),ExpandConstant('{localappdata}\Programs\Artezao-Web'))<>0 then begin Result := 'Destino diferente da instalacao verificada.'; Exit; end;
 if Running then Result := 'Aplicativo ainda ativo. Feche normalmente.';
end;
procedure CurStepChanged(CurStep: TSetupStep);
var Root: String;
begin
 if CurStep=ssPostInstall then begin
  Root := ExpandConstant('{app}');
  if not Pin(Root + '\web\sw.js','87789017e0b04ee87e8ed29dd78851a7d0c7c63a4ea1d76121917c98fddde1d1') then RaiseException('SHA resultado invalido: sw.js');
  if not Pin(Root + '\web\js\app.js','bf4fee61a5c6a2c447d4e985221d4c6f59dffad8f13f9ed26c9715c734f04402') then RaiseException('SHA resultado invalido: js/app.js');
  if not Pin(Root + '\web\js\creative-mosaico-r24.mjs','ced9479b25d3f0ba1c753dd7b8ca05997d80ab9590f4d574f9112d32186e3dee') then RaiseException('SHA resultado invalido: js/creative-mosaico-r24.mjs');
  if not Pin(Root + '\web\js\mosaic-r24-planner-pins.json','20561d08aa184f191801ef0b12dbd7d5addbddf835e632c8558bc9e809964d5f') then RaiseException('SHA resultado invalido: js/mosaic-r24-planner-pins.json');
  if not Pin(Root + '\web\js\mosaic-r24-planner.mjs','322e6896d85db307c7cc30bf36ebcf1b584a1c1b8bf6c1d9cc315453a496c301') then RaiseException('SHA resultado invalido: js/mosaic-r24-planner.mjs');
  if not RegWriteStringValue(HKCU,'Software\Microsoft\Windows\CurrentVersion\Uninstall\ArtezaoWeb','DisplayVersion','37.0.2') then RaiseException('Falha ao registrar a versao.');
 end;
end;
