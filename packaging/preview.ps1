# SciPlot is independent of the Electron build and its release manifests.
param(
    [string]$Python, [string]$NSIS, [switch]$ReuseEngine,
    [switch]$NativeTests, [switch]$DownloadModels
)
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
if (!$Python) { $Python = Join-Path $PWD '.venv\Scripts\python.exe' }
if (!$NSIS) {
    $NSIS = (Get-Command makensis.exe -ErrorAction SilentlyContinue).Source
    if (!$NSIS) {
        $NSIS = (Get-ChildItem "$env:LOCALAPPDATA\electron-builder\Cache\nsis" -Filter makensis.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1).FullName
    }
}
if (!$NSIS) { throw 'Install NSIS 3 or pass -NSIS pointing to makensis.exe.' }
function Invoke-PreviewPython {
    & $Python @args
    if ($LASTEXITCODE) { throw "Python failed: $args" }
}
function Build-PreviewHost {
    & cargo build --release --locked --manifest-path src-tauri/Cargo.toml @args
    if ($LASTEXITCODE) { throw 'Tauri compilation failed' }
}
if (!(Test-Path node_modules/pdfjs-dist/build/pdf.mjs)) { throw 'Run npm ci --omit=dev --ignore-scripts first.' }
[System.IO.Directory]::CreateDirectory((Join-Path $PWD '.build')) | Out-Null
$bootstrap = Join-Path $PWD '.build\MicrosoftEdgeWebview2Setup.exe'
if (!(Test-Path -LiteralPath $bootstrap)) {
    Invoke-WebRequest -UseBasicParsing 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile $bootstrap
}
$sig = Get-AuthenticodeSignature -LiteralPath $bootstrap
if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch '(^|, )O=Microsoft Corporation(,|$)') {
    throw 'Microsoft signature required for the WebView2 bootstrapper'
}
if ($DownloadModels) { Invoke-PreviewPython packaging/models.py --download }
if (!$ReuseEngine) {
    Invoke-PreviewPython -m PyInstaller --clean --distpath .build/frozen --workpath .build/temp --specpath .build --noconfirm --noupx --onedir -n SciPlotEngine --collect-all ctranslate2 --collect-all sentencepiece --exclude-module pytest desktop_engine.py
}
Invoke-PreviewPython packaging/preview.py ui
if ($NativeTests) {
    & cargo test --release --locked --manifest-path src-tauri/Cargo.toml
    if ($LASTEXITCODE) { throw 'Native unit tests failed' }
    $previous = $env:PYTHONPATH
    try {
        $env:PYTHONPATH = (Get-Location).Path
        Invoke-PreviewPython tests/prepare_desktop.py
    } finally { $env:PYTHONPATH = $previous }
    Build-PreviewHost --features native-qa
    Invoke-PreviewPython packaging/preview.py stage
    Invoke-PreviewPython tests/preview-smoke.py
}
# Always rebuild the production binary without QA hooks before staging the installer.
Build-PreviewHost
$previousRelease = $env:SCIPLOT_RELEASE_BUILD
try {
    $env:SCIPLOT_RELEASE_BUILD = '1'
    Invoke-PreviewPython packaging/preview.py stage
} finally { $env:SCIPLOT_RELEASE_BUILD = $previousRelease }
& $NSIS /V2 /INPUTCHARSET UTF8 "$PSScriptRoot\preview.nsi"
if ($LASTEXITCODE) { throw 'NSIS build failed' }
$package = Get-Item -LiteralPath "dist\SciPlot-Desktop-Setup-x64.exe"
$hash = (Get-FileHash -Algorithm SHA256 -LiteralPath $package.FullName).Hash.ToLowerInvariant()
Set-Content -LiteralPath ($package.FullName + '.sha256') -Encoding ascii -Value ($hash + '  ' + $package.Name)
$package | Select-Object FullName,Length
