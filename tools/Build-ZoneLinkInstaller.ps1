[CmdletBinding()]
param(
    [Parameter(Mandatory=$true)][string]$Portable,
    [Parameter(Mandatory=$true)][string]$NodeZip,
    [Parameter(Mandatory=$true)][string]$PythonZip,
    [Parameter(Mandatory=$true)][string]$Output,
    [string]$ISCC,
    [string]$Python = 'python',
    [string]$PillowVersion,
    [ValidateSet('Gamma','Anomaly')][string]$Target = 'Gamma'
)
$ErrorActionPreference = 'Stop'
$Root = Split-Path $PSScriptRoot -Parent
$Portable = (Resolve-Path -LiteralPath $Portable).Path
$NodeZip = (Resolve-Path -LiteralPath $NodeZip).Path
$PythonZip = (Resolve-Path -LiteralPath $PythonZip).Path
$Output = [IO.Path]::GetFullPath($Output)
function Run-Native([string]$Exe,[string[]]$Arguments) {
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Failed ($LASTEXITCODE): $Exe" }
}
if (!$ISCC) {
    $Found = Get-Command ISCC.exe -ErrorAction SilentlyContinue
    if ($Found) { $ISCC = $Found.Source }
    else {
        $Candidates = @("${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe", "$env:ProgramFiles\Inno Setup 6\ISCC.exe", "$env:ProgramFiles\Inno Setup 7\ISCC.exe", "${env:ProgramFiles(x86)}\Inno Setup 7\ISCC.exe", "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe", "$env:LOCALAPPDATA\Programs\Inno Setup 7\ISCC.exe")
        $ISCC = $Candidates | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
    }
}
if (!$ISCC -or !(Test-Path -LiteralPath $ISCC -PathType Leaf)) { throw 'Install Inno Setup 6.3 or newer or specify -ISCC.' }
if (Test-Path -LiteralPath $Output) { throw 'Output must be a new directory.' }
$Work = Join-Path ([IO.Path]::GetTempPath()) ('ZoneLink-setup-' + [guid]::NewGuid().ToString('N'))
$Payload = Join-Path $Work 'payload'
try {
    New-Item -ItemType Directory -Path $Payload -Force | Out-Null
    # Copy only allowlisted product components. Never copy data, config, backups, logs or the old runtime.
    foreach ($Name in @('ZoneLink.exe','start.mjs','Start-ZoneLink.cmd','bridge','web','addon','CREDITS.md','licenses')) {
        $Src = Join-Path $Portable $Name
        if (!(Test-Path -LiteralPath $Src)) { throw "Missing portable component: $Name" }
        Copy-Item -LiteralPath $Src -Destination $Payload -Recurse
    }
    foreach ($Forbidden in @('web\maps','web\game-assets','data','config','logs')) {
        if (Test-Path -LiteralPath (Join-Path $Payload $Forbidden)) { throw "Unexpected generated/private content: $Forbidden" }
    }
    $Addon = Join-Path $Payload 'addon'
    $AddonDirs = @(Get-ChildItem -LiteralPath $Addon -Force)
    if ($AddonDirs.Count -ne 1 -or $AddonDirs[0].Name -ne 'ZoneLink - AntimatterMX') { throw 'Unexpected addon directories.' }
    $ScriptDir = Join-Path $Addon 'ZoneLink - AntimatterMX\gamedata\scripts'
    $Expected = @('zonelink_capabilities.script','zonelink_data_link.script','zonelink_comms.script','zonelink_modules.script','zonelink_commands.script','zonelink_tactical.script','zonelink_spatial.script','zonelink_travel.script')
    $Actual = @(Get-ChildItem -LiteralPath $ScriptDir -File | Select-Object -ExpandProperty Name)
    if (@(Compare-Object $Expected $Actual).Count -ne 0) { throw 'Unexpected addon scripts.' }
    # Verify the staged addon was built from the current release source, not a stale portable build.
    $AddonHashes = [ordered]@{}
    foreach ($Name in $Expected) {
        $SourceScript = Join-Path $Root "addon\gamedata\scripts\$Name"
        $StagedScript = Join-Path $ScriptDir $Name
        $SourceHash = (Get-FileHash -LiteralPath $SourceScript -Algorithm SHA256).Hash
        $StagedHash = (Get-FileHash -LiteralPath $StagedScript -Algorithm SHA256).Hash
        if ($SourceHash -ne $StagedHash) { throw "Stale portable addon: $Name. Rebuild from current release source." }
        $AddonHashes[$Name] = $StagedHash
    }
    Write-Host "[OK] All $($Expected.Count) addon scripts match release source." -ForegroundColor Green
    $AllAddonFiles = @(Get-ChildItem -LiteralPath $Addon -Recurse -File -Force)
    if ($AllAddonFiles.Count -ne $Expected.Count) { throw 'Unexpected files in addon payload.' }
    Copy-Item -LiteralPath (Join-Path $Root 'apps\launcher\zonelink.ico') -Destination (Join-Path $Payload 'ZoneLink.ico')
    # Official Node Windows x64 ZIP (LTS); keep original license.
    $NodeExtract = Join-Path $Work 'node-zip'
    Expand-Archive -LiteralPath $NodeZip -DestinationPath $NodeExtract
    $Node = @(Get-ChildItem -LiteralPath $NodeExtract -Filter node.exe -Recurse -File)
    if ($Node.Count -ne 1) { throw 'Expected official Node binary archive.' }
    $NodeExe = $Node[0].FullName
    $NodeInfo = & $NodeExe -p 'JSON.stringify({version:process.versions.node,lts:process.release.lts,arch:process.arch,platform:process.platform})'
    if ($LASTEXITCODE -ne 0) { throw 'Node runtime check failed.' }
    $Info = $NodeInfo | ConvertFrom-Json
    if (!$Info.lts -or $Info.arch -ne 'x64' -or $Info.platform -ne 'win32' -or [version]$Info.version -lt [version]'22.12.0') { throw 'Node >=22.12 LTS Windows x64 required.' }
    $NodeDest = Join-Path $Payload 'runtime\node'
    New-Item -ItemType Directory -Path $NodeDest -Force | Out-Null
    Copy-Item -LiteralPath $NodeExe -Destination $NodeDest
    Copy-Item -LiteralPath (Join-Path (Split-Path $NodeExe -Parent) 'LICENSE') -Destination (Join-Path $NodeDest 'LICENSE.txt')
    # Official CPython embeddable x64 ZIP, with Pillow wheel installed by the build host, not by the player.
    $PyDest = Join-Path $Payload 'runtime\python'
    Expand-Archive -LiteralPath $PythonZip -DestinationPath $PyDest
    $Embedded = Join-Path $PyDest 'python.exe'
    $PyInfo = & $Embedded -c "import sys,struct; print(str(sys.version_info.major)+'.'+str(sys.version_info.minor)); print(struct.calcsize('P')*8)"
    if ($LASTEXITCODE -ne 0 -or $PyInfo[1] -ne '64') { throw 'Python embeddable x64 required.' }
    $PyVersion = $PyInfo[0]
    if (!$PillowVersion) {
        $PillowVersion = & $Python -c 'import PIL; print(PIL.__version__)'
        if ($LASTEXITCODE -ne 0) { throw 'Specify -PillowVersion or install Pillow on build host.' }
    }
    if ($PillowVersion -notmatch '^\d+\.\d+\.\d+$') { throw 'Use an exact stable Pillow version.' }
    $WheelDir = Join-Path $Work 'wheels'
    New-Item -ItemType Directory -Path $WheelDir | Out-Null
    Run-Native $Python @('-m','pip','download','--index-url','https://pypi.org/simple','--only-binary=:all:','--no-deps','--platform','win_amd64','--implementation','cp','--python-version',$PyVersion,'--abi',('cp'+$PyVersion.Replace('.','')),'--dest',$WheelDir,"Pillow==$PillowVersion")
    $Wheel = @(Get-ChildItem -LiteralPath $WheelDir -Filter '*.whl' -File)
    if ($Wheel.Count -ne 1) { throw 'Expected exactly one Pillow wheel.' }
    $WheelPath = $Wheel[0].FullName
    # Pin the standard Windows x64 stable-ABI wheel; no host-specific venv is shipped.
    $LzoDir = Join-Path $Work 'lzo-wheel'
    New-Item -ItemType Directory -Path $LzoDir | Out-Null
    Run-Native $Python @('-m','pip','download','--index-url','https://pypi.org/simple','--only-binary=:all:','--no-deps','--platform','win_amd64','--implementation','cp','--python-version',$PyVersion,'--abi','abi3','--dest',$LzoDir,'lzokay==2.1.0')
    $LzoWheel = @(Get-ChildItem -LiteralPath $LzoDir -Filter '*.whl' -File)
    if ($LzoWheel.Count -ne 1 -or $LzoWheel[0].Name -ne 'lzokay-2.1.0-cp310-abi3-win_amd64.whl') { throw 'Unexpected LZOkay wheel.' }
    $LzoPath = $LzoWheel[0].FullName
    $LzoHash = (Get-FileHash -LiteralPath $LzoPath -Algorithm SHA256).Hash
    if ($LzoHash -ne '928f33f3ff238f9326006a418100a32394847edfb664442e433025f919c4e2f7') { throw 'LZOkay wheel hash mismatch.' }
    $Site = Join-Path $PyDest 'Lib\site-packages'
    New-Item -ItemType Directory -Path $Site -Force | Out-Null
    Run-Native $Python @('-m','zipfile','-e',$WheelPath,$Site)
    Run-Native $Python @('-m','zipfile','-e',$LzoPath,$Site)
    $Pth = @(Get-ChildItem -LiteralPath $PyDest -Filter '*._pth' -File)
    if ($Pth.Count -ne 1) { throw 'Unexpected embeddable Python layout.' }
    [IO.File]::AppendAllText($Pth[0].FullName,"`r`nLib\site-packages`r`n..\..\tools\extractor`r`n..\..\tools\installer`r`n..\..\tools\comms`r`n",[Text.Encoding]::ASCII)
    if (!(Test-Path -LiteralPath (Join-Path $PyDest 'LICENSE.txt'))) { throw 'Python license missing.' }
    $Extractor = Join-Path $Payload 'tools\extractor'
    $Installer = Join-Path $Payload 'tools\installer'
    New-Item -ItemType Directory -Path $Extractor,$Installer -Force | Out-Null
    foreach ($Name in @('prepare_cartographer.py','prepare_atlas.py','prepare_mobile_maps.py','prepare_portraits.py')) {
        Copy-Item -LiteralPath (Join-Path $Root "tools\$Name") -Destination $Extractor
    }
    Copy-Item -LiteralPath (Join-Path $Root 'packaging\installer\install_assets.py') -Destination $Installer
    $Comms = Join-Path $Payload 'tools\comms'
    New-Item -ItemType Directory -Path $Comms | Out-Null
    foreach ($Name in @('parse_comms_archive.py','comms_save_probe.py','read_comms_save.py')) {
        Copy-Item -LiteralPath (Join-Path $Root "tools\$Name") -Destination $Comms
    }
    # Exercise the actual shipped CPython, not the build-host Python.
    Run-Native $Embedded @('-X','utf8','-B','-c',"import PIL,lzokay,read_comms_save,prepare_atlas,prepare_portraits,prepare_mobile_maps; from PIL import Image,features; assert features.check('webp'); assert '.dds' in Image.registered_extensions(); b=b'ZoneLink'*100; assert lzokay.decompress(lzokay.compress(b),len(b))==b; print(PIL.__version__)")
    Run-Native $Embedded @('-X','utf8','-B',(Join-Path $Comms 'comms_save_probe.py'),'--self-test')
    Run-Native $Embedded @('-X','utf8','-B',(Join-Path $Comms 'parse_comms_archive.py'),'--self-test')
    Run-Native $Embedded @('-X','utf8','-B',(Join-Path $Comms 'read_comms_save.py'),'--help')
    # Copy launcher notices collected by the release orchestrator, if supplied.
    # Wheel license metadata remains intact in Lib/site-packages.
    foreach ($File in @(Get-ChildItem -LiteralPath $Payload -Recurse -File -Force)) {
        if ($File.Extension -in @('.scop','.sav','.frame','.db0','.dds','.log') -or $File.Name -eq 'zonelink-journal.json') { throw "Unexpected private/game file: $($File.FullName)" }
    }
    Run-Native (Join-Path $NodeDest 'node.exe') @('--check',(Join-Path $Payload 'bridge\apps\bridge\src\index.js'))
    $BuildInfo = [ordered]@{version='1.0.0';target=$Target;lzokay='2.1.0';lzokayWheelSha256=$LzoHash;node=$Info.version;python=$PyVersion;pillow=$PillowVersion;nodeZipSha256=(Get-FileHash -LiteralPath $NodeZip).Hash;pythonZipSha256=(Get-FileHash -LiteralPath $PythonZip).Hash;pillowWheelSha256=(Get-FileHash -LiteralPath $WheelPath).Hash;assetsIncluded=$false;redistributable=$false;addonHashes=$AddonHashes;launcherSha256=(Get-FileHash -LiteralPath (Join-Path $Payload 'ZoneLink.exe') -Algorithm SHA256).Hash}
    [IO.File]::WriteAllText((Join-Path $Payload 'BUILD-INFO.json'),($BuildInfo | ConvertTo-Json),[Text.UTF8Encoding]::new($false))
    New-Item -ItemType Directory -Path $Output | Out-Null
    $InstallerScript = if ($Target -eq 'Anomaly') {'ZoneLink-Anomaly.iss'} else {'ZoneLink.iss'}
    $SetupName = if ($Target -eq 'Anomaly') {'ZoneLink-Anomaly-Setup-1.0.0-x64.exe'} else {'ZoneLink-Setup-1.0.0-x64.exe'}
    Run-Native $ISCC @("/DPayloadDir=$Payload","/DReleaseOutput=$Output",(Join-Path $Root "packaging\installer\$InstallerScript"))
    $Exe = Join-Path $Output $SetupName
    if (!(Test-Path -LiteralPath $Exe -PathType Leaf)) { throw 'Installer not generated.' }
    Get-FileHash -LiteralPath $Exe
    Write-Host "[OK] $Exe" -ForegroundColor Green
    Write-Host '[VALIDATION BUILD] Complete license audit and clean Windows testing before publishing.' -ForegroundColor Yellow
} finally {
    if (Test-Path -LiteralPath $Work) { Remove-Item -LiteralPath $Work -Recurse -Force }
}
