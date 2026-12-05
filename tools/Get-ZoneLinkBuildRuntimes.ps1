[CmdletBinding()]
param([Parameter(Mandatory=$true)][string]$Destination)
$ErrorActionPreference = 'Stop'
$Destination = [IO.Path]::GetFullPath($Destination)
New-Item -ItemType Directory -Path $Destination -Force | Out-Null
$Files = @(
    @{Name='node-v24.23.0-win-x64.zip'; Url='https://nodejs.org/dist/v24.23.0/node-v24.23.0-win-x64.zip'; Sha='7f8cb5585b380e593928948c25f94dedea987f5f5a8d51fbbf3b2a1511cc8772'},
    @{Name='python-3.14.10-embed-amd64.zip'; Url='https://www.python.org/ftp/python/3.14.10/python-3.14.10-embed-amd64.zip'; Sha='90905e64a840557d8c1bc4f5b74db3d7ee85e3ffb217611cac1c7813acea4159'}
)
foreach ($File in $Files) {
    $Path = Join-Path $Destination $File.Name
    if (!(Test-Path -LiteralPath $Path)) {
        $Temp = $Path + '.download-' + [guid]::NewGuid().ToString('N')
        try {
            Invoke-WebRequest -Uri $File.Url -OutFile $Temp -UseBasicParsing
            if ((Get-FileHash -LiteralPath $Temp -Algorithm SHA256).Hash -ne $File.Sha) { throw "SHA-256 mismatch: $($File.Name)" }
            Move-Item -LiteralPath $Temp -Destination $Path
        } finally { if (Test-Path -LiteralPath $Temp) { Remove-Item -LiteralPath $Temp } }
    }
    if ((Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash -ne $File.Sha) { throw "Existing file SHA-256 mismatch: $Path" }
    Write-Host "[OK] $Path" -ForegroundColor Green
}
