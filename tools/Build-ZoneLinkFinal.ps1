[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$AppData,
    [Parameter(Mandatory=$true)][string]$BuildRoot,
    [string]$Python = 'python',
    [string]$ISCC,
    [string]$PillowVersion,
    [ValidateSet('Gamma','Anomaly')][string]$Target = 'Gamma'
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $Root
function Run-Native([string]$Exe,[string[]]$Arguments) {
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Failed ($LASTEXITCODE): $Exe $($Arguments -join ' ')" }
}
$dirty = @(git status --porcelain)
if ($LASTEXITCODE -ne 0 -or $dirty.Count) { throw 'Commit the reviewed release source before building.' }
$Commit = (git rev-parse HEAD).Trim()
if ($LASTEXITCODE -ne 0 -or $Commit -notmatch '^[a-f0-9]{40}$') { throw 'Cannot identify source commit.' }
$AppData = (Resolve-Path -LiteralPath $AppData).Path
$BuildRoot = [IO.Path]::GetFullPath($BuildRoot)
$RepoPrefix = $Root.TrimEnd('\','/') + [IO.Path]::DirectorySeparatorChar
if ($BuildRoot -eq $Root -or $BuildRoot.StartsWith($RepoPrefix,[StringComparison]::OrdinalIgnoreCase)) { throw 'Build outside the repository.' }
if (!(Test-Path -LiteralPath $AppData -PathType Container)) { throw 'Invalid Anomaly appdata.' }
New-Item -ItemType Directory -Path $BuildRoot -Force | Out-Null
$Run = Join-Path $BuildRoot ("1.0.0-" + $Target.ToLowerInvariant() + "-" + (Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
New-Item -ItemType Directory -Path $Run | Out-Null
$Runtimes = Join-Path $BuildRoot 'runtimes'
$Portable = Join-Path $Run 'portable'
$Launcher = Join-Path $Run 'launcher'
$Output = Join-Path $Run 'installer'
Write-Host "[SOURCE] $Commit ($Target)" -ForegroundColor Cyan
Run-Native 'npm' @('ci')
Run-Native 'npm' @('run','typecheck')
Run-Native 'npm' @('test')
Run-Native 'npm' @('run','build')
Run-Native $Python @('-B','-m','unittest','discover','-s','tools','-p','test_prepare_atlas.py','-v')
Run-Native $Python @('-B','-m','unittest','discover','-s','tests','-p','test_installer_assets.py','-v')
Run-Native $Python @('-B','tools/parse_comms_archive.py','--self-test')
Run-Native 'dotnet' @('run','--project','tests/launcher/Launcher.Tests.csproj','-c','Release')
& "$PSScriptRoot\Get-ZoneLinkBuildRuntimes.ps1" -Destination $Runtimes
$NodeZip = Join-Path $Runtimes 'node-v24.23.0-win-x64.zip'
$PythonZip = Join-Path $Runtimes 'python-3.14.10-embed-amd64.zip'
$NodeExtract = Join-Path $Run 'node-build'
Expand-Archive -LiteralPath $NodeZip -DestinationPath $NodeExtract
$Node = @(Get-ChildItem -LiteralPath $NodeExtract -Filter node.exe -Recurse -File)
if ($Node.Count -ne 1) { throw 'Invalid Node distribution.' }
Run-Native 'node' @('tools/build-release.mjs',$Portable,$AppData,$Node[0].FullName)
Run-Native 'dotnet' @('publish','apps/launcher/ZoneLink.Launcher.csproj','-c','Release','-r','win-x64','--self-contained','true','-p:PublishSingleFile=true','-p:IncludeNativeLibrariesForSelfExtract=true','-p:EnableCompressionInSingleFile=true','-o',$Launcher)
$Exe = Join-Path $Launcher 'ZoneLink.exe'
if (!(Test-Path -LiteralPath $Exe -PathType Leaf)) { throw 'Launcher missing.' }
$Version = (Get-Item -LiteralPath $Exe).VersionInfo.ProductVersion
if ($Version -notmatch '^1\.0\.0(?:\+|$)') { throw "Unexpected launcher version: $Version" }
Copy-Item -LiteralPath $Exe -Destination $Portable
# Preserve any notices supplied by the .NET publish output.
Get-ChildItem -LiteralPath $Launcher -File | Where-Object { $_.Name -match 'license|notice' } | ForEach-Object {
    Copy-Item -LiteralPath $_.FullName -Destination (Join-Path $Portable ('licenses\dotnet-' + $_.Name))
}
$Params = @{Portable=$Portable;NodeZip=$NodeZip;PythonZip=$PythonZip;Output=$Output;Python=$Python;Target=$Target}
if ($ISCC) { $Params.ISCC = $ISCC }
if ($PillowVersion) { $Params.PillowVersion = $PillowVersion }
& "$PSScriptRoot\Build-ZoneLinkInstaller.ps1" @Params
$SetupName = if ($Target -eq 'Anomaly') {'ZoneLink-Anomaly-Setup-1.0.0-x64.exe'} else {'ZoneLink-Setup-1.0.0-x64.exe'}
$Setup = Join-Path $Output $SetupName
$Hash = (Get-FileHash -LiteralPath $Setup -Algorithm SHA256).Hash.ToLowerInvariant()
"$Hash  $SetupName" | Set-Content -LiteralPath (Join-Path $Output 'SHA256SUMS.txt') -Encoding ascii
$Receipt = [ordered]@{version='1.0.0';target=$Target;sourceCommit=$Commit;installerSha256=$Hash;bytes=(Get-Item -LiteralPath $Setup).Length;builtUtc=[DateTime]::UtcNow.ToString('o');validationPending=$true}
$Receipt | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $Output 'build-receipt.json') -Encoding utf8
Write-Host "[BUILT] $Setup" -ForegroundColor Green
Write-Host "[SHA256] $Hash"
Write-Host '[NEXT] Validate the installed build before public release.' -ForegroundColor Yellow
