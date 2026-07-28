param(
  [Parameter(Mandatory = $true)]
  [string]$RepoUrl,

  [string]$WorkspaceRoot = "$HOME\rc1-validation",
  [string]$RepoDirectory = "enterprise-ai-workflow-copilot",
  [switch]$SkipPreview,
  [switch]$SkipGoldenPath
)

$ErrorActionPreference = "Stop"

function Run-Step {
  param(
    [string]$Name,
    [scriptblock]$Command
  )

  Write-Host ""
  Write-Host "==> $Name"
  & $Command
}

$repoPath = Join-Path $WorkspaceRoot $RepoDirectory
New-Item -ItemType Directory -Force -Path $WorkspaceRoot | Out-Null

if (-not (Test-Path $repoPath)) {
  Run-Step "Clone repository" { git clone $RepoUrl $repoPath }
} else {
  Write-Host "Repository already exists at $repoPath"
}

Set-Location $repoPath

Run-Step "Enable Corepack" { corepack enable }
Run-Step "Activate pnpm" { corepack prepare pnpm@11.5.0 --activate }
Run-Step "Environment validation" { corepack pnpm run rc1:env }
Run-Step "Install dependencies" { corepack pnpm install --frozen-lockfile }
Run-Step "Workspace validation" { corepack pnpm run repo:verify }
Run-Step "TypeScript validation" { corepack pnpm run typecheck }
Run-Step "Workspace build" { corepack pnpm run build:workspaces }
Run-Step "Workspace tests" { corepack pnpm run test:workspaces }
Run-Step "Deployment verification" { corepack pnpm run rc1:deploy }

if (-not $SkipGoldenPath) {
  Run-Step "Start platform" { corepack pnpm run platform:start }
  Run-Step "Golden Path" { corepack pnpm run demo:golden-path:verify }
}

Run-Step "E2E suite" { corepack pnpm run test:e2e:platform }

if (-not $SkipPreview) {
  Run-Step "Preview deployment validation" { corepack pnpm run rc1:deploy:preview }
}

Run-Step "RC-1 validation report" { corepack pnpm run rc1:report }
