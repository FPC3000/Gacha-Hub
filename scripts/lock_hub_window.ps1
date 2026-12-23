param([Parameter(Mandatory = $true)][string]$PythonPath)

# Keep the local server alive only while the dashboard window is open.

$projectRoot = Split-Path -Parent $PSScriptRoot
$appPath = Join-Path $projectRoot '_build\app.py'
$server = Start-Process -FilePath $PythonPath `
    -ArgumentList @('-m', 'shiny', 'run', '--host', '127.0.0.1', '--port', '7115', $appPath) `
    -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru

try {
    # Wait until Shiny is listening before opening the dashboard.
    $deadline = (Get-Date).AddSeconds(30)
    $ready = $false
    while ((Get-Date) -lt $deadline -and -not $server.HasExited) {
        try {
            $client = [Net.Sockets.TcpClient]::new('127.0.0.1', 7115)
            $client.Dispose()
            $ready = $true
            break
        } catch {
            Start-Sleep -Milliseconds 400
        }
    }
    if (-not $ready) { exit 1 }

    Start-Process 'http://localhost:7115'

    # Wait for the dashboard window so the server watcher can follow it.
    $deadline = (Get-Date).AddSeconds(30)
    do {
        $window = Get-Process -ErrorAction SilentlyContinue |
            Where-Object {
                $_.ProcessName -match 'zen|firefox|msedge|chrome' -and
                $_.MainWindowTitle -like '*Gacha Hub*'
            } |
            Select-Object -First 1
        if ($window) { break }
        Start-Sleep -Milliseconds 400
    } while ((Get-Date) -lt $deadline)
    if (-not $window) { exit 1 }

    $browserId = $window.Id
    # Stop Shiny shortly after its dashboard window closes.
    $missingSince = $null
    while (-not $server.HasExited) {
        $dashboard = Get-Process -Id $browserId -ErrorAction SilentlyContinue |
            Where-Object { $_.MainWindowTitle -like '*Gacha Hub*' }
        if ($dashboard) {
            $missingSince = $null
        } elseif (-not $missingSince) {
            $missingSince = Get-Date
        } elseif ((Get-Date) - $missingSince -gt [TimeSpan]::FromSeconds(3)) {
            break
        }
        Start-Sleep -Seconds 1
    }
} finally {
    if ($server -and -not $server.HasExited) {
        Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue
    }
}
