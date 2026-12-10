$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
$dest=Join-Path $env:LOCALAPPDATA 'Programs\Artezao-Web'
if([IO.Path]::GetFullPath($PSScriptRoot) -ne [IO.Path]::GetFullPath($dest)){throw 'Caminho de desinstalação inesperado'}
if([Windows.Forms.MessageBox]::Show('Remover Artezão Web? Seus projetos e aprendizado serão preservados. Feche o jogo antes de continuar.','Artezão','YesNo') -ne 'Yes'){return}
try{Remove-Item -LiteralPath $dest -Recurse -Force; $link=Join-Path ([Environment]::GetFolderPath('Programs')) 'Artezão Web.lnk';if(Test-Path $link){Remove-Item -LiteralPath $link -Force};Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\ArtezaoWeb' -ErrorAction SilentlyContinue;[Windows.Forms.MessageBox]::Show('Desinstalação concluída. Dados do jogo preservados.','Artezão')|Out-Null}catch{[Windows.Forms.MessageBox]::Show($_.Exception.Message,'Não foi possível remover')|Out-Null}
