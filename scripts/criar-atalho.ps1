# Cria o atalho "Nexora" na área de trabalho, que abre o app de desktop (Electron) sem console nem navegador.
$root = Split-Path -Parent $PSScriptRoot
$exe = Join-Path $root "node_modules\electron\dist\electron.exe"
if (-not (Test-Path $exe)) { throw "Electron não encontrado. Rode 'npm install' e 'npx electron --version' antes." }

$lnk = Join-Path ([Environment]::GetFolderPath("Desktop")) "Nexora.lnk"
$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($lnk)
$shortcut.TargetPath = $exe
$shortcut.Arguments = "`"$root`""
$shortcut.WorkingDirectory = $root
$shortcut.Description = "Nexora — Criador de Aulas"
$icon = Join-Path $root "electron\icon.ico"
if (Test-Path $icon) { $shortcut.IconLocation = $icon }
$shortcut.Save()
Write-Host "Atalho criado em $lnk"
