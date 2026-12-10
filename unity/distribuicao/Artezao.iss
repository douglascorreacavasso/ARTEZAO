; Compile only after a successful Unity Windows player build.
[Setup]
AppId=Artezao.Douglas.Unity
AppName=Artezão
AppVersion=35.0.0
AppPublisher=Douglas
AppSupportURL=mailto:douglas.cavasso@opet.edu.br
DefaultDirName={localappdata}\Programs\Artezao
DefaultGroupName=Artezão
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir=..\Builds\Installer
OutputBaseFilename=Artezao-Instalador-Windows-x64
SetupIconFile=Artezao.ico
UninstallDisplayIcon={app}\Artezao.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
LicenseFile=TERMOS-UNITY.txt
InfoBeforeFile=COMPONENTES-UNITY.txt
CloseApplications=yes
RestartApplications=no
[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"
[Files]
Source: "..\Builds\Windows\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{group}\Artezão"; Filename: "{app}\Artezao.exe"; IconFilename: "{app}\Artezao.exe"
Name: "{autodesktop}\Artezão"; Filename: "{app}\Artezao.exe"; IconFilename: "{app}\Artezao.exe"; Tasks: desktopicon
[Tasks]
Name: desktopicon; Description: "Criar atalho na área de trabalho"
[Run]
Filename: "{app}\Artezao.exe"; Description: "Abrir Artezão"; Flags: nowait postinstall skipifsilent
