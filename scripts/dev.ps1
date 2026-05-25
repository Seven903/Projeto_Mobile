# ============================================================
#  IFAL DataHub — Iniciar em modo desenvolvimento
#  Executa como: .\scripts\dev.ps1
#  Ou via:       pnpm dev  (configurado no root package.json)
# ============================================================

$ErrorActionPreference = "Stop"

Write-Host "Iniciando IFAL DataHub em modo desenvolvimento..." -ForegroundColor Cyan
Write-Host "  API  → http://localhost:4000" -ForegroundColor Green
Write-Host "  Web  → http://localhost:3000" -ForegroundColor Green
Write-Host "  Docs → http://localhost:4000/api/docs" -ForegroundColor Green
Write-Host ""
Write-Host "Pressione Ctrl+C para encerrar ambos os processos." -ForegroundColor Yellow
Write-Host ""

# Inicia API e Web em janelas separadas do PowerShell
# Usa Start-Process para abrir terminais paralelos no Windows

$apiJob = Start-Job -ScriptBlock {
    Set-Location $using:PWD\apps\api
    $env:NODE_ENV = "development"
    pnpm dev
}

$webJob = Start-Job -ScriptBlock {
    Set-Location $using:PWD\apps\web
    $env:NODE_ENV = "development"
    pnpm dev
}

# Stream output de ambos
try {
    while ($true) {
        Receive-Job $apiJob | ForEach-Object { Write-Host "[API] $_" -ForegroundColor Blue }
        Receive-Job $webJob | ForEach-Object { Write-Host "[WEB] $_" -ForegroundColor Magenta }
        Start-Sleep -Milliseconds 200
    }
}
finally {
    Stop-Job $apiJob, $webJob -ErrorAction SilentlyContinue
    Remove-Job $apiJob, $webJob -ErrorAction SilentlyContinue
    Write-Host "`nProcessos encerrados." -ForegroundColor Yellow
}
