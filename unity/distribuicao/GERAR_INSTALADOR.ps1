# Compilação para desenvolvedor; não é instalador do jogador.
[CmdletBinding()]
param([string]$UnityExe,[string]$InnoExe,[ValidateSet('Todos','Windows','Web')][string]$Alvo='Todos')
$ErrorActionPreference='Stop'
& (Join-Path $PSScriptRoot 'Distribuicao/GERAR_RELEASE.ps1') @PSBoundParameters
