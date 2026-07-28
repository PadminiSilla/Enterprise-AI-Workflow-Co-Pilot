<#
.SYNOPSIS
  Restore the local development platform for Enterprise AI Workflow Copilot.

.DESCRIPTION
  Starts required local Docker infrastructure and launches the local platform preview
  using scripts/platform-start.js. Uses corepack pnpm on Windows and validates
  localhost endpoints after startup.

.PARAMETER SkipInfra
  Skip Docker infrastructure startup.

.PARAMETER SkipInstall
  Skip dependency installation when node_modules are missing.

.PARAMETER SkipBrowser
  Prevent the startup script from opening the browser.
#>

[CmdletBinding()]
param(
  [switch]$SkipInfra,
  [switch]$SkipInstall,
  [switch]$SkipBrowser
)

$ErrorActionPreference = 'Stop'
$ScriptRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$Root = Resolve-Path (Join-Path $ScriptRoot '..')

function Write-Info($message) {
  Write-Host "[INFO] $message" -ForegroundColor Cyan
}

function Write-Warn($message) {
  Write-Host "[WARN] $message" -ForegroundColor Yellow
}

function Write-ErrorExit($message) {
  Write-Host "[ERROR] $message" -ForegroundColor Red
  exit 1
}

function Test-CommandAvailable($name) {
  return [bool](Get-Command $name -ErrorAction SilentlyContinue)
}

Set-Location $Root

if (-not (Test-CommandAvailable 'node')) {
  Write-ErrorExit 'Node.js is not installed or not available on PATH.'
}

if (-not (Test-CommandAvailable 'corepack')) {
  Write-Warn 'corepack is not on PATH. Node.js v24 should include corepack. Ensure your Node installation is configured correctly.'
}

if (-not $env:POSTGRES_PASSWORD) {
  Write-Warn 'POSTGRES_PASSWORD is not defined. Setting default local value: postgres'
  $env:POSTGRES_PASSWORD = 'postgres'
}

if (-not $SkipInfra) {
  if (Test-CommandAvailable 'docker') {
    Write-Info 'Starting local Docker infrastructure...'
    docker compose -f infra/docker/docker-compose.dev.yml up -d
  } else {
    Write-Warn 'Docker is not installed or not available on PATH. Skipping infrastructure startup.'
  }
} else {
  Write-Info 'Skipping Docker infrastructure startup as requested.'
}

function Ensure-Dependencies() {
  if ($SkipInstall) {
    Write-Info 'Skipping dependency installation as requested.'
    return
  }

  $rootModules = Test-Path (Join-Path $Root 'node_modules')
  $frontendModules = Test-Path (Join-Path $Root 'frontend\apps\enterprise-console\node_modules')
  if (-not $rootModules -and -not $frontendModules) {
    Write-Info 'Workspace dependencies are not installed. Installing via corepack pnpm...'
    corepack pnpm install
  } else {
    Write-Info 'Workspace dependencies appear installed.'
  }
}

Ensure-Dependencies

$platformArgs = @('scripts/platform-start.js')
if ($SkipInfra) { $platformArgs += '--skip-infra' }
if ($SkipBrowser) { $platformArgs += '--no-open' }

$nodePath = (Get-Command node).Source
$startupCommand = "$nodePath $($platformArgs -join ' ')"
Write-Info "Launching local platform preview: $startupCommand"

$stdoutLog = Join-Path $Root 'test-results\recover-localhost.stdout.log'
$stderrLog = Join-Path $Root 'test-results\recover-localhost.stderr.log'

$env:SKIP_STARTUP_VALIDATION = 'true'
$process = Start-Process -FilePath $nodePath -ArgumentList $platformArgs -WorkingDirectory $Root -RedirectStandardOutput $stdoutLog -RedirectStandardError $stderrLog -PassThru
Write-Info "Started platform process with PID $($process.Id)."
Write-Info "Startup logs: $stdoutLog, $stderrLog"

$deadline = (Get-Date).AddSeconds(120)
while ((Get-Date) -lt $deadline) {
  try {
    $frontend = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 5
    $gateway = Invoke-WebRequest -Uri 'http://localhost:8080/health' -UseBasicParsing -TimeoutSec 5
    $frontendOk = $false
    if ($frontend -and $frontend.StatusCode) {
      if ($frontend.StatusCode -eq 200 -or $frontend.StatusCode -eq 307) { $frontendOk = $true }
    }
    $gatewayOk = ($gateway -and $gateway.StatusCode -eq 200)

    if ($frontendOk -and $gatewayOk) {
      Write-Host ''
      Write-Host '✅ Local platform is ready.' -ForegroundColor Green
      Write-Host '  Frontend: http://localhost:3000'
      Write-Host '  API Gateway health: http://localhost:8080/health'
      Write-Host ''
      Write-Host "Process PID $($process.Id) is running the local platform." -ForegroundColor Green
      Write-Host 'Use Ctrl+C in this shell or stop the process to terminate.'
      exit 0
    }
  } catch {
    Start-Sleep -Seconds 3
  }
}

Write-Warn 'Timed out waiting for localhost services. Check the startup logs for details.'
Write-Host "Process PID: $($process.Id)"
Write-Host "Review logs: $stdoutLog, $stderrLog"
exit 1
