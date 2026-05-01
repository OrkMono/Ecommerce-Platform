$ErrorActionPreference = "SilentlyContinue"

$ports = @(3000, 8002)

foreach ($port in $ports) {
  $connections = Get-NetTCPConnection -LocalPort $port -State Listen
  foreach ($connection in $connections) {
    if ($connection.OwningProcess -gt 0) {
      Stop-Process -Id $connection.OwningProcess -Force
      Write-Host "Stopped process $($connection.OwningProcess) on port $port"
    }
  }
}

Write-Host "Done."
