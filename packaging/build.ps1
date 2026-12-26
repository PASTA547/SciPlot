param([switch]$EngineOnly, [switch]$ReuseEngine, [string]$NSIS)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$py=Join-Path $PWD '.venv/Scripts/python.exe'
[System.IO.Directory]::CreateDirectory((Join-Path $PWD '.build')) | Out-Null
if (!$ReuseEngine) {
  & $py -m PyInstaller --clean --distpath .build/frozen --workpath .build/temp --specpath .build --noconfirm --noupx --onedir -n SciPlotEngine --collect-all ctranslate2 --collect-all sentencepiece --exclude-module pytest desktop_engine.py
  if($LASTEXITCODE -ne 0){throw 'Worker build failed'}
}
if ($EngineOnly) {return}
if(!$NSIS) {
  $NSIS = (Get-Command makensis.exe -ErrorAction SilentlyContinue).Source
  if(!$NSIS){$NSIS = (Get-ChildItem "$env:LOCALAPPDATA/electron-builder/Cache/nsis" -Filter 'makensis.exe' -Recurse | Select-Object -First 1).FullName}
}
if(!$NSIS){throw 'Install NSIS 3 or pass -NSIS with a path to makensis.exe'}
& node -e "require('electron')"
if($LASTEXITCODE -ne 0){throw 'Electron runtime preparation failed'}
& $py packaging/stage.py
if($LASTEXITCODE -ne 0){throw 'Staging failed'}
& $NSIS /V2 /INPUTCHARSET UTF8 "$PSScriptRoot/desktop.nsi"
if($LASTEXITCODE -ne 0){throw 'Installer build failed'}
& $py -c "import sys; from pathlib import Path; sys.path.insert(0,'packaging'); from native import checksum; checksum(Path('dist/SciPlot-Desktop-Setup-x64.exe'))"
if($LASTEXITCODE -ne 0){throw 'Checksum generation failed'}
Get-ChildItem dist -Filter '*.exe*' | Select-Object Name,Length
