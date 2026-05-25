# ============================================================
#  IFAL DataHub — Iniciar Monitoramento local (Windows 11)
#  Instala Prometheus e Grafana via winget se necessário
#  Executa como: .\scripts\monitoring.ps1
# ============================================================

$ErrorActionPreference = "Stop"

function Write-Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }
function Write-Ok($msg)   { Write-Host "    OK: $msg" -ForegroundColor Green }

Write-Host "`n=== IFAL DataHub — Monitoramento ===" -ForegroundColor Green

# ── Prometheus ───────────────────────────────────────────────

Write-Step "Verificando Prometheus"

$promExe = Get-Command prometheus -ErrorAction SilentlyContinue
if (-not $promExe) {
    Write-Host "    Instalando Prometheus via winget..." -ForegroundColor Yellow
    winget install Prometheus.Prometheus --silent 2>$null
    if (-not $?) {
        Write-Host @"
    Não foi possível instalar automaticamente.
    Baixe manualmente em: https://prometheus.io/download/
    Extraia prometheus.exe e adicione ao PATH.
    Depois rode novamente este script.
"@ -ForegroundColor Yellow
        $manual = Read-Host "    Prometheus.exe está no PATH? [s/N]"
        if ($manual -ne "s") { exit 1 }
    }
}

Write-Ok "Prometheus encontrado"

Write-Step "Iniciando Prometheus"
$promConfig = Join-Path $PSScriptRoot "..\infra\prometheus.yml"
$promConfig = Resolve-Path $promConfig

Start-Process -FilePath "prometheus" `
    -ArgumentList "--config.file=`"$promConfig`" --storage.tsdb.path=`"$PSScriptRoot\..\infra\prometheus-data`" --web.listen-address=:9090" `
    -WindowStyle Minimized
Write-Ok "Prometheus iniciado em http://localhost:9090"

# ── Grafana ──────────────────────────────────────────────────

Write-Step "Verificando Grafana"

$grafanaExe = Get-Command grafana-server -ErrorAction SilentlyContinue
if (-not $grafanaExe) {
    Write-Host "    Instalando Grafana via winget..." -ForegroundColor Yellow
    winget install GrafanaLabs.Grafana --silent 2>$null
    if (-not $?) {
        Write-Host @"
    Não foi possível instalar automaticamente.
    Baixe manualmente em: https://grafana.com/grafana/download/
    Instale e certifique que grafana-server está no PATH.
"@ -ForegroundColor Yellow
        $manual = Read-Host "    Grafana está instalado? [s/N]"
        if ($manual -ne "s") { exit 1 }
    }
}

Write-Ok "Grafana encontrado"

# Copy provisioning files to Grafana config dir
$grafanaHome = $env:GRAFANA_HOME
if (-not $grafanaHome) {
    # Try common Windows install locations
    $possible = @(
        "C:\Program Files\GrafanaLabs\grafana",
        "C:\grafana",
        "$env:LOCALAPPDATA\Programs\grafana"
    )
    foreach ($p in $possible) {
        if (Test-Path $p) { $grafanaHome = $p; break }
    }
}

if ($grafanaHome) {
    $provDir = Join-Path $grafanaHome "conf\provisioning"
    $dashDir = Join-Path $grafanaHome "data\dashboards"

    New-Item -ItemType Directory -Force -Path $dashDir | Out-Null
    Copy-Item -Force "$PSScriptRoot\..\infra\grafana\provisioning\datasources\*" `
        "$provDir\datasources\" -ErrorAction SilentlyContinue
    Copy-Item -Force "$PSScriptRoot\..\infra\grafana\provisioning\dashboards\*" `
        "$provDir\dashboards\" -ErrorAction SilentlyContinue
    Copy-Item -Force "$PSScriptRoot\..\infra\grafana\dashboards\*.json" `
        "$dashDir\" -ErrorAction SilentlyContinue
    Write-Ok "Dashboards e datasources copiados para $grafanaHome"
} else {
    Write-Host "    Grafana home não encontrado. Configure manualmente." -ForegroundColor Yellow
    Write-Host "    Copie infra/grafana/ para a pasta de configuração do Grafana." -ForegroundColor Yellow
}

Write-Step "Iniciando Grafana"
if ($grafanaHome) {
    $grafanaExePath = Join-Path $grafanaHome "bin\grafana-server.exe"
    if (Test-Path $grafanaExePath) {
        Start-Process -FilePath $grafanaExePath `
            -WorkingDirectory $grafanaHome `
            -WindowStyle Minimized
    } else {
        Start-Process "grafana-server" -WindowStyle Minimized
    }
}
Write-Ok "Grafana iniciado em http://localhost:3001"

# ── Aguardar e abrir browser ─────────────────────────────────

Write-Host "`nAguardando serviços iniciarem..." -ForegroundColor Yellow
Start-Sleep -Seconds 3

Start-Process "http://localhost:3001"  # Grafana
Write-Host @"

  ✅ Monitoramento ativo!

  Prometheus  → http://localhost:9090
  Grafana     → http://localhost:3001

  Login Grafana: admin / admin (altere na primeira vez)

  O dashboard 'IFAL DataHub — Overview' carrega automaticamente.
  Certifique-se de que a API está rodando em localhost:4000
  para que as métricas sejam coletadas.

"@ -ForegroundColor Green
