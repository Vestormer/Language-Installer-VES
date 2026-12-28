param(
    [string]$OutPath = ""
)

$ErrorActionPreference = "Stop"

$appDir = Split-Path -Parent $PSScriptRoot
$rootDir = Split-Path -Parent $appDir

if ([string]::IsNullOrWhiteSpace($OutPath)) {
    $OutPath = Join-Path $rootDir "Language Installer.exe"
}

$csPath = Join-Path $PSScriptRoot "launcher.cs"
$icoPath = Join-Path $appDir "public\assets\icon.ico"

if (-not (Test-Path -LiteralPath $csPath)) {
    throw "Missing source file: $csPath"
}

if (-not (Test-Path -LiteralPath $icoPath)) {
    throw "Missing icon file: $icoPath"
}

$cscCandidates = @(
    (Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"),
    (Join-Path $env:WINDIR "Microsoft.NET\Framework\v4.0.30319\csc.exe")
)

$cscPath = $cscCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $cscPath) {
    throw "Could not find csc.exe (.NET Framework 4.0) in Framework64 or Framework folders."
}

$outDir = Split-Path -Parent $OutPath
if ($outDir -and -not (Test-Path -LiteralPath $outDir)) {
    New-Item -ItemType Directory -Path $outDir -Force | Out-Null
}

Write-Host "Using compiler: $cscPath"
Write-Host "Source: $csPath"
Write-Host "Icon:   $icoPath"
Write-Host "Output: $OutPath"

& $cscPath /nologo /target:winexe /optimize+ /platform:anycpu /utf8output "/win32icon:$icoPath" "/out:$OutPath" "$csPath"

if ($LASTEXITCODE -ne 0) {
    throw "csc.exe compilation failed with exit code $LASTEXITCODE"
}

if (-not (Test-Path -LiteralPath $OutPath)) {
    throw "Expected output executable was not created: $OutPath"
}

$exeItem = Get-Item -LiteralPath $OutPath
Write-Host "Built successfully: $($exeItem.FullName) ($($exeItem.Length) bytes)"
