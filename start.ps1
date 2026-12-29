#Requires -Version 7

<#
.SYNOPSIS
Runs the API and the UI together. Press Ctrl+C to stop both.

.DESCRIPTION
UI:  http://localhost:4200
API: http://localhost:5204/swagger
#>

$ErrorActionPreference = 'Stop'

$api = Join-Path $PSScriptRoot 'exercise1/api'
$ui = Join-Path $PSScriptRoot 'exercise1/ui'
$database = Join-Path $api 'starbase.db'

# SQLite leaves an empty file behind if the API ever ran without a database.
if (-not (Test-Path $database) -or (Get-Item $database).Length -eq 0) {
    throw "There is no database yet. In $api, run 'dotnet restore', 'dotnet tool restore', then 'dotnet ef database update'."
}

if (-not (Test-Path (Join-Path $ui 'node_modules'))) {
    npm install --prefix $ui
    if ($LASTEXITCODE -ne 0) { throw 'npm install failed.' }
}

# Build first, so a compile error stops here instead of leaving the UI with no API.
dotnet build $api
if ($LASTEXITCODE -ne 0) { throw 'The API did not build.' }

$apiProcess = Start-Process dotnet 'run --no-build --launch-profile http' -WorkingDirectory $api -NoNewWindow -PassThru
try {
    Write-Host "`nUI:  http://localhost:4200`nAPI: http://localhost:5204/swagger`nPress Ctrl+C to stop both.`n"
    npm start --prefix $ui
}
finally {
    # 'dotnet run' starts the API as a child process, so stop the whole tree.
    if (-not $apiProcess.HasExited) { $apiProcess.Kill($true) }
}
