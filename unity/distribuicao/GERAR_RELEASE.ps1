# Requer Unity 6000.3.0f1 ativado (Windows e Web) e Inno Setup 6/7.
# Este script é somente para o desenvolvedor. O jogador recebe o instalador .exe.
[CmdletBinding()]
param([string]$UnityExe, [string]$InnoExe, [ValidateSet('Todos','Windows','Web')][string]$Alvo='Todos')
$ErrorActionPreference='Stop'
$root=(Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$version=(Get-Content (Join-Path $root 'ProjectSettings/ProjectVersion.txt') | Where-Object {$_ -match '^m_EditorVersion:'} | Select-Object -First 1) -replace '^m_EditorVersion:\s*',''
if (!$UnityExe) {$UnityExe=Join-Path $env:ProgramFiles "Unity/Hub/Editor/$version/Editor/Unity.exe"}
if (!(Test-Path -LiteralPath $UnityExe -PathType Leaf)) {throw "Unity $version não encontrado. Instale e ative no Unity Hub, com Windows e Web Build Support, ou forneça -UnityExe."}
if($Alvo -ne 'Web' -and !$InnoExe) {
  $bases=@($env:ProgramFiles,${env:ProgramFiles(x86)},(Join-Path $env:LOCALAPPDATA 'Programs')) | Where-Object {$_}
  $InnoExe=foreach($base in $bases){foreach($name in @('Inno Setup 7','Inno Setup 6')){$p=Join-Path $base "$name/ISCC.exe"; if(Test-Path -LiteralPath $p){$p}}}
  $InnoExe=$InnoExe | Select-Object -First 1
}
if($Alvo -ne 'Web' -and (!$InnoExe -or !(Test-Path -LiteralPath $InnoExe -PathType Leaf))) {throw 'Inno Setup não encontrado. Instale pelo site oficial e informe -InnoExe se necessário.'}
$logs=Join-Path $root 'Builds/Logs'; New-Item -ItemType Directory -Force $logs | Out-Null
function Invoke-UnityBuild([string]$Target,[string]$Method) {
  $log=Join-Path $logs "$Target.log"
  $argsList=@('-batchmode','-quit','-projectPath',('"'+$root+'"'),'-buildTarget',$Target,'-executeMethod',$Method,'-logFile',('"'+$log+'"'))
  $process=Start-Process -FilePath $UnityExe -ArgumentList $argsList -Wait -PassThru
  if($process.ExitCode -ne 0){throw "Unity falhou ($($process.ExitCode)). Consulte $log"}
}
function Remove-Build([string]$relative) {
  $path=Join-Path $root $relative
  if(Test-Path -LiteralPath $path){Remove-Item -LiteralPath $path -Recurse -Force}
}
if($Alvo -ne 'Web') {
  Remove-Build 'Builds/Windows'; Remove-Build 'Builds/Installer'
  Invoke-UnityBuild 'StandaloneWindows64' 'ArtezaoBuild.Windows'
  foreach($file in @('Artezao.exe','UnityPlayer.dll','Artezao_Data')) {if(!(Test-Path -LiteralPath (Join-Path $root "Builds/Windows/$file"))){throw "Build Windows incompleto: $file"}}
  & $InnoExe (Join-Path $PSScriptRoot 'Artezao.iss'); if($LASTEXITCODE -ne 0){throw 'Inno Setup falhou.'}
  $installer=Join-Path $root 'Builds/Installer/Artezao-Instalador-Windows-x64.exe'
  if(!(Test-Path -LiteralPath $installer -PathType Leaf)){throw 'Instalador não produzido.'}
  Write-Host "Instalador gerado: $installer"
  Get-FileHash -Algorithm SHA256 $installer
}
if($Alvo -ne 'Windows') {
  Remove-Build 'Builds/Web'
  Invoke-UnityBuild 'WebGL' 'ArtezaoBuild.Web'
  $index=Join-Path $root 'Builds/Web/index.html'; if(!(Test-Path -LiteralPath $index -PathType Leaf)){throw 'Build Web incompleto.'}
  Write-Host "Web gerado: $(Split-Path $index)"
}
Write-Host 'Compilação concluída. Execute os testes de aceitação antes de publicar.'
