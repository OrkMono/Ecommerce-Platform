$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$frontendPath = Join-Path $root "frontend"
$backendPath = Join-Path $root "backend"
$pythonExe = Join-Path $root ".venv\Scripts\python.exe"

function Test-PortInUse {
  param([int]$Port)
  return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

function Stop-ProcessOnPort {
  param([int]$Port)

  $listeners = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  if (-not $listeners) {
    return
  }

  $listenerPids = $listeners | Select-Object -ExpandProperty OwningProcess -Unique
  foreach ($procId in $listenerPids) {
    try {
      $proc = Get-Process -Id $procId -ErrorAction Stop
      Stop-Process -Id $procId -Force -ErrorAction Stop
      Write-Host "Stopped $($proc.ProcessName) (PID $procId) on port $Port"
    } catch {
      Write-Host "Could not stop PID $procId on port $Port"
    }
  }
}

if (-not (Test-Path $frontendPath)) {
  throw "Frontend folder not found: $frontendPath"
}

if (-not (Test-Path $backendPath)) {
  throw "Backend folder not found: $backendPath"
}

if (-not (Test-Path $pythonExe)) {
  throw "Python executable not found: $pythonExe"
}

# Stop existing servers first so we can start from a clean state.
Stop-ProcessOnPort -Port 3000
Stop-ProcessOnPort -Port 8002

$nextCachePath = Join-Path $frontendPath ".next"
if (Test-Path $nextCachePath) {
  Remove-Item -Recurse -Force $nextCachePath
  Write-Host "Cleared frontend cache at $nextCachePath"
}

# Start frontend in a separate terminal window.
Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-Command",
  "cd '$frontendPath'; npm.cmd run dev -- -p 3000"
)

# Start backend in a separate terminal window.
Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-Command",
  "cd '$backendPath'; & '$pythonExe' -m uvicorn app.main:app --host 127.0.0.1 --port 8002 --reload"
)

Write-Host "Dev startup complete. Frontend: http://localhost:3000 | Backend: http://127.0.0.1:8002"
