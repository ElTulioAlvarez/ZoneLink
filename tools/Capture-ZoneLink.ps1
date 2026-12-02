param([ValidateRange(10,300)][int]$Seconds = 75)
$ErrorActionPreference = 'Stop'
$Game = 'E:\GAMMA\Anomaly'
$Desktop = [Environment]::GetFolderPath('Desktop')
$Out = Join-Path $Desktop ('ZoneLink-Diag-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $Out | Out-Null
$Start = Get-Date
$Clock = [Diagnostics.Stopwatch]::StartNew()
$Status = Join-Path $Out 'bridge.ndjson'
Write-Host "Recording for $Seconds seconds. Switch to GAMMA now."
while ($Clock.Elapsed.TotalSeconds -lt $Seconds) {
    $row = [ordered]@{time = [DateTime]::UtcNow.ToString('o'); status = $null; error = $null; frames = @()}
    try { $row.status = Invoke-RestMethod -Uri 'http://127.0.0.1:7410/api/status' -TimeoutSec 2 } catch { $row.error = $_.Exception.Message }
    foreach ($letter in @('a','b')) {
        $file = Join-Path "$Game\appdata" "zonelink-telemetry-$letter.frame"
        try {
            $f = Get-Item -LiteralPath $file -ErrorAction Stop
            $row.frames += [ordered]@{name=$f.Name; bytes=$f.Length; mtime=$f.LastWriteTimeUtc.ToString('o')}
        } catch { $row.frames += [ordered]@{name="zonelink-telemetry-$letter.frame"; error=$_.Exception.Message} }
    }
    $row | ConvertTo-Json -Depth 8 -Compress | Add-Content -LiteralPath $Status -Encoding UTF8
    Start-Sleep -Milliseconds 450
}
$Log = Get-ChildItem -LiteralPath "$Game\appdata\logs" -Filter '*.log' -File | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if ($Log) {
    Select-String -LiteralPath $Log.FullName -SimpleMatch '[ZoneLink]' | ForEach-Object { $_.Line } | Set-Content -LiteralPath (Join-Path $Out 'game-zonelink.log.txt') -Encoding UTF8
}
"Capture start: $($Start.ToString('o'))`r`nCapture end: $((Get-Date).ToString('o'))`r`nLog: $($Log.FullName)`r`nIf log entries are missing, close GAMMA normally and run the log command from README." | Set-Content -LiteralPath (Join-Path $Out 'capture-info.txt') -Encoding UTF8
Compress-Archive -Path "$Out\*" -DestinationPath "$Out.zip" -CompressionLevel Optimal
Write-Host "ZIP: $Out.zip"
