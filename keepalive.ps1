# K-Telecom keep-alive: every 10 seconds make sure the voice agent and the recharge helper are running,
# and restart them when their code files changed (after a git pull / edit).
# Separate from the other project's tasks. Log: keepalive.log (next to this script).
$ErrorActionPreference = 'Continue'
$root = $PSScriptRoot
$log = Join-Path $root 'keepalive.log'

$created = $false
$mutex = New-Object System.Threading.Mutex($true, 'Global\KTelecomKeepAlive', [ref]$created)
if (-not $created) { exit 0 }  # already running

function Write-Log($m) { Add-Content $log ("{0} {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $m) -Encoding UTF8 }

$services = @(
    @{ Name = 'voice-agent'; Dir = Join-Path $root 'voice-agent'; Script = 'agent.py'; Args = '-u agent.py'; Watch = @('agent.py', 'knowledge.py', 'persona.py') },
    @{ Name = 'recharge-helper'; Dir = Join-Path $root 'recharge-helper'; Script = 'helper.py'; Args = '-u helper.py --auto'; Watch = @('helper.py') }
)

function Get-Svc($s) {
    $py = Join-Path $s.Dir '.venv\Scripts\python.exe'
    Get-CimInstance Win32_Process -Filter "Name='python.exe'" |
        Where-Object { $_.ExecutablePath -eq $py -and $_.CommandLine -match [regex]::Escape($s.Script) } |
        Select-Object -First 1
}

function Start-Svc($s) {
    $py = Join-Path $s.Dir '.venv\Scripts\python.exe'
    if (-not (Test-Path $py)) { Write-Log "$($s.Name): .venv python missing, skipped"; return }
    $out = Join-Path $s.Dir 'keepalive.out.log'
    $err = Join-Path $s.Dir 'keepalive.err.log'
    Start-Process -FilePath $py -ArgumentList $s.Args -WorkingDirectory $s.Dir -WindowStyle Hidden -RedirectStandardOutput $out -RedirectStandardError $err | Out-Null
    Write-Log "$($s.Name): started"
}

Write-Log 'keepalive started'
while ($true) {
    foreach ($s in $services) {
        try {
            $p = Get-Svc $s
            if (-not $p) { Start-Svc $s; continue }
            $started = $p.CreationDate
            $changed = $s.Watch | ForEach-Object { Get-Item (Join-Path $s.Dir $_) -ErrorAction SilentlyContinue } |
                Where-Object { $_.LastWriteTime -gt $started.AddSeconds(5) }
            if ($changed) {
                Write-Log "$($s.Name): code changed, restarting"
                & taskkill /PID $p.ProcessId /T /F | Out-Null
                Start-Sleep -Seconds 3
                Start-Svc $s
            }
        } catch { Write-Log "$($s.Name): error $($_.Exception.Message)" }
    }
    Start-Sleep -Seconds 10
}
