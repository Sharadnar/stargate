<#
.SYNOPSIS
Runs the API. Press Ctrl+C to stop it.

.DESCRIPTION
Swagger: http://localhost:5204/swagger
#>

$ErrorActionPreference = 'Stop'

$api = Join-Path $PSScriptRoot 'exercise1/api'
$database = Join-Path $api 'starbase.db'

# SQLite leaves an empty file behind if the API ever ran without a database.
if (-not (Test-Path $database) -or (Get-Item $database).Length -eq 0) {
    throw "There is no database yet. In $api, run 'dotnet tool restore', then 'dotnet ef database update'."
}

Write-Host "`nSwagger: http://localhost:5204/swagger`nPress Ctrl+C to stop.`n"

# The database path is relative, so the API has to run from its own folder.
Push-Location $api
try { dotnet run --launch-profile http }
finally { Pop-Location }
