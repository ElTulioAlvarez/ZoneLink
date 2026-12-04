# ZoneLink MK.IX: collect installed PAW sources for native waypoint integration.
# Read-only with respect to MO2, GAMMA and saves. Windows PowerShell 5.1+.
param(
    [string]$Mo2Root = 'E:\GAMMA\GAMMA RC3',
    [string]$Profile = 'ZoneLink DEV',
    [string]$OutputRoot = 'E:\ZoneLink\research\logs'
)
$ErrorActionPreference = 'Stop'
$ProfileList = Join-Path (Join-Path (Join-Path $Mo2Root 'profiles') $Profile) 'modlist.txt'
$Mods = Join-Path $Mo2Root 'mods'
if (!(Test-Path -LiteralPath $ProfileList -PathType Leaf)) { throw "Profile missing: $ProfileList" }
if (!(Test-Path -LiteralPath $Mods -PathType Container)) { throw "Mods missing: $Mods" }
$Stamp = Get-Date -Format 'yyyyMMdd-HHmmss-fff'
$Stage = Join-Path $OutputRoot "waypoint-sources-$Stamp"
$Zip = "$Stage.zip"
New-Item -ItemType Directory -Path $Stage -Force | Out-Null
$Rows = @()
$Index = 0
$Order = 0
$Pattern = '(?i)^(catsy_paw.*|tasks_placeable_waypoints.*|.*waypoint.*|utils_catspaw_(mapspots|common).*|pda|task_manager|task_objects|game_fast_travel)\.(script|lua)$'
foreach ($Line in Get-Content -LiteralPath $ProfileList) {
    $Order++
    if (!$Line.StartsWith('+')) { continue }
    $Mod = $Line.Substring(1)
    if ([IO.Path]::GetFileName($Mod) -ne $Mod) { continue }
    $Folder = Join-Path (Join-Path $Mods $Mod) 'gamedata\scripts'
    if (!(Test-Path -LiteralPath $Folder -PathType Container)) { continue }
    foreach ($File in Get-ChildItem -LiteralPath $Folder -File -Recurse) {
        if ($File.Name -notmatch $Pattern) { continue }
        $Index++
        $DestName = ('{0:D4}_{1}' -f $Index, $File.Name)
        $Dest = Join-Path $Stage $DestName
        Copy-Item -LiteralPath $File.FullName -Destination $Dest
        $Rows += [PSCustomObject]@{ Mod = $Mod; ProfileLine = $Order; RelativePath = $File.FullName.Substring($Folder.Length).TrimStart('\'); ArchiveName = $DestName; SHA256 = (Get-FileHash -LiteralPath $Dest).Hash }
    }
}
if ($Rows.Count -eq 0) { throw 'No matching active scripts found. Check the MO2 root and profile.' }
$Rows | Export-Csv -LiteralPath (Join-Path $Stage 'manifest.csv') -NoTypeInformation -Encoding UTF8
$Rows | Format-Table Mod,RelativePath,ProfileLine -AutoSize
Compress-Archive -Path (Join-Path $Stage '*') -DestinationPath $Zip
Write-Host "[ OK ] $($Rows.Count) installed script copies collected" -ForegroundColor Green
Write-Host "[ OK ] $Zip" -ForegroundColor Green
Write-Host 'No game files were modified. Do not commit these third-party source copies.'
