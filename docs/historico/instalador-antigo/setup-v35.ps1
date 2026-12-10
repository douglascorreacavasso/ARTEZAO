$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.IO.Compression.FileSystem
[Windows.Forms.Application]::EnableVisualStyles()
$dest=Join-Path $env:LOCALAPPDATA 'Programs\Artezao-Web'
$data=Join-Path $env:LOCALAPPDATA 'Artezao-Web'
$form=New-Object Windows.Forms.Form
$form.Text='Artezão · Assistente de instalação';$form.StartPosition='CenterScreen';$form.ClientSize=New-Object Drawing.Size(650,565);$form.MinimumSize=$form.Size;$form.MaximizeBox=$false;$form.FormBorderStyle='FixedDialog';$form.BackColor=[Drawing.Color]::FromArgb(37,28,45);$form.ForeColor=[Drawing.Color]::White
function Label($txt,$x,$y,$w,$h,$size=11){$l=New-Object Windows.Forms.Label;$l.Text=$txt;$l.Location=New-Object Drawing.Point($x,$y);$l.Size=New-Object Drawing.Size($w,$h);$l.Font=New-Object Drawing.Font('Segoe UI',$size);$form.Controls.Add($l);return $l}
$null=Label 'ARTEZÃO' 20 15 600 38 23
$null=Label 'Instalação local • edição web V35 • por Douglas' 22 56 600 26 12
$null=Label "Destino: $dest" 22 86 610 40 9
$terms=New-Object Windows.Forms.TextBox;$terms.Multiline=$true;$terms.ReadOnly=$true;$terms.ScrollBars='Vertical';$terms.Location=New-Object Drawing.Point(22,130);$terms.Size=New-Object Drawing.Size(606,194);$terms.Font=New-Object Drawing.Font('Segoe UI',10);$terms.Text=[IO.File]::ReadAllText((Join-Path $base 'termos.txt'),[Text.Encoding]::UTF8);$form.Controls.Add($terms)
$agree=New-Object Windows.Forms.CheckBox;$agree.Text='Li e aceito os termos de uso e as informações da instalação.';$agree.Location=New-Object Drawing.Point(22,332);$agree.Size=New-Object Drawing.Size(606,28);$form.Controls.Add($agree)
$log=New-Object Windows.Forms.ListBox;$log.Location=New-Object Drawing.Point(22,370);$log.Size=New-Object Drawing.Size(606,102);$form.Controls.Add($log)
$progress=New-Object Windows.Forms.ProgressBar;$progress.Location=New-Object Drawing.Point(22,478);$progress.Size=New-Object Drawing.Size(536,20);$progress.Maximum=100;$form.Controls.Add($progress)
$pct=Label '0%' 567 477 60 25 10
$install=New-Object Windows.Forms.Button;$install.Text='Instalar';$install.Location=New-Object Drawing.Point(410,515);$install.Size=New-Object Drawing.Size(105,34);$install.BackColor=[Drawing.Color]::FromArgb(213,167,223);$install.ForeColor=[Drawing.Color]::Black;$install.Enabled=$false;$form.Controls.Add($install)
$close=New-Object Windows.Forms.Button;$close.Text='Cancelar';$close.Location=New-Object Drawing.Point(523,515);$close.Size=New-Object Drawing.Size(105,34);$close.ForeColor=[Drawing.Color]::Black;$close.BackColor=[Drawing.Color]::White;$form.Controls.Add($close)
$script:running=$false;$script:done=$false
$agree.Add_CheckedChanged({if(!$script:running -and !$script:done){$install.Enabled=$agree.Checked}})
$close.Add_Click({$form.Close()});$form.Add_FormClosing({param($s,$e)if($script:running){$e.Cancel=$true}})
function Log($s){$null=$log.Items.Add($s);$log.TopIndex=$log.Items.Count-1;[Windows.Forms.Application]::DoEvents()}
$install.Add_Click({
 if($script:done){Start-Process (Join-Path $dest 'Artezao.exe');$form.Close();return}
 if(!$agree.Checked){return};$edge=@("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe","$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe","$env:LOCALAPPDATA\Microsoft\Edge\Application\msedge.exe")|Where-Object {Test-Path $_ -PathType Leaf}|Select-Object -First 1
 if(!$edge){[Windows.Forms.MessageBox]::Show('Microsoft Edge não encontrado. Nada será instalado automaticamente.','Artezão');return}
 $script:running=$true;$install.Enabled=$false;$agree.Enabled=$false;$close.Enabled=$false;$stage=$dest+'.new-'+[Guid]::NewGuid().ToString('N');$backup=$dest+'.previous-'+[Guid]::NewGuid().ToString('N');$moved=$false;$placed=$false;$zip=$null
 try{
  Log 'Preparando instalação por usuário (sem administrador)...';[IO.Directory]::CreateDirectory($stage)|Out-Null
  $zip=[IO.Compression.ZipFile]::OpenRead((Join-Path $base 'payload.zip'));$entries=@($zip.Entries|Where-Object {$_.Name});$i=0
  foreach($entry in $entries){$target=[IO.Path]::GetFullPath((Join-Path $stage $entry.FullName));if(!$target.StartsWith($stage+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Caminho inválido no pacote'};[IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))|Out-Null;[IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$target,$false);$i++;$v=[int](90*$i/[Math]::Max(1,$entries.Count));$progress.Value=$v;$pct.Text="$v%";Log ('Instalando: '+$entry.FullName)}
  $zip.Dispose();$zip=$null
  if(!(Test-Path (Join-Path $stage 'Artezao.exe')) -or !(Test-Path (Join-Path $stage 'web\index.html'))){throw 'Pacote incompleto'}
  if(Test-Path $dest){if(!(Test-Path (Join-Path $dest 'Artezao.exe'))){throw 'Destino contém outra pasta. Nenhum arquivo será substituído.'};Move-Item -LiteralPath $dest -Destination $backup;$moved=$true}
  Move-Item -LiteralPath $stage -Destination $dest;$placed=$true
  Log 'Criando atalho no menu Iniciar...';$shell=New-Object -ComObject WScript.Shell;$link=Join-Path ([Environment]::GetFolderPath('Programs')) 'Artezão Web.lnk';$shortcut=$shell.CreateShortcut($link);$shortcut.TargetPath=Join-Path $dest 'Artezao.exe';$shortcut.WorkingDirectory=$dest;$shortcut.IconLocation=(Join-Path $dest 'Artezao.ico')+',0';$shortcut.Save()
  $reg='HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\ArtezaoWeb';New-Item -Path $reg -Force|Out-Null;New-ItemProperty $reg DisplayName -Value 'Artezão Web' -Force|Out-Null;New-ItemProperty $reg Publisher -Value 'Douglas' -Force|Out-Null;New-ItemProperty $reg DisplayVersion -Value '35.0.0' -Force|Out-Null;New-ItemProperty $reg InstallLocation -Value $dest -Force|Out-Null;New-ItemProperty $reg DisplayIcon -Value (Join-Path $dest 'Artezao.ico') -Force|Out-Null;New-ItemProperty $reg UninstallString -Value ('powershell.exe -NoProfile -File "'+(Join-Path $dest 'Desinstalar.ps1')+'"') -Force|Out-Null
  if($moved){Log ('Cópia anterior preservada: '+$backup)}
  $progress.Value=100;$pct.Text='100%';Log 'Instalação concluída. Dados de jogo serão armazenados no perfil do usuário.';$script:done=$true;$install.Text='Abrir jogo';$close.Text='Concluir'
 }catch{Log ('ERRO: '+$_.Exception.Message);if($zip){$zip.Dispose()};if($placed -and (Test-Path $dest)){Remove-Item -LiteralPath $dest -Recurse -Force -ErrorAction SilentlyContinue};if($moved -and (Test-Path $backup) -and !(Test-Path $dest)){Move-Item -LiteralPath $backup -Destination $dest -ErrorAction SilentlyContinue};if(Test-Path $stage){Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue};[Windows.Forms.MessageBox]::Show($_.Exception.Message,'Falha de instalação')|Out-Null;$agree.Enabled=$true}
 finally{$script:running=$false;$close.Enabled=$true;$install.Enabled=$true}
})
[void]$form.ShowDialog()
