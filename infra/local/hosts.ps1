param(
  [switch]$Apply
)

$entries = @(
  "127.0.0.1 platform.local",
  "127.0.0.1 copilot.local",
  "127.0.0.1 marketplace.local",
  "127.0.0.1 observability.local",
  "127.0.0.1 api.platform.local"
)

if (-not $Apply) {
  Write-Host "Add these entries to C:\Windows\System32\drivers\etc\hosts from an elevated PowerShell:"
  $entries | ForEach-Object { Write-Host $_ }
  exit 0
}

$hostsPath = "$env:SystemRoot\System32\drivers\etc\hosts"
$existing = Get-Content $hostsPath -ErrorAction Stop
foreach ($entry in $entries) {
  if ($existing -notcontains $entry) {
    Add-Content -Path $hostsPath -Value $entry
  }
}

Write-Host "Local platform hostnames configured."
