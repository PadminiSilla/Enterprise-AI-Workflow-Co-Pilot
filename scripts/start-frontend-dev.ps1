$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$nextCache = Join-Path $repoRoot "frontend\apps\enterprise-console\.next"

Set-Location $repoRoot

$fnm = "$env:LOCALAPPDATA\Microsoft\WinGet\Packages\Schniz.fnm_Microsoft.Winget.Source_8wekyb3d8bbwe\fnm.exe"
if (Test-Path $fnm) {
  Invoke-Expression ((& $fnm env --shell powershell) -join "`n")
  & $fnm use 22 | Out-Null
}

if (Test-Path $nextCache) {
  Remove-Item -LiteralPath $nextCache -Recurse -Force
}

corepack pnpm --filter enterprise-console run dev
