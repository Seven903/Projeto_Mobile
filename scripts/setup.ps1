# ============================================================
#  IFAL DataHub v2 — Setup local Windows 11
#  Executa: .\scripts\setup.ps1
# ============================================================
$ErrorActionPreference = "Stop"
function Step($m) { Write-Host "`n==> $m" -ForegroundColor Cyan }
function Ok($m)   { Write-Host "    OK: $m" -ForegroundColor Green }
function Warn($m) { Write-Host "    AVISO: $m" -ForegroundColor Yellow }

Write-Host "IFAL DataHub v2 — React Native + Expo Setup" -ForegroundColor Green

# 1. Pre-requisitos
Step "Verificando pre-requisitos"
$node = node --version 2>$null
if (-not $node) { Write-Error "Node.js nao encontrado. Instale em https://nodejs.org (v20+)" }
Ok "Node.js $node"
$pnpmV = pnpm --version 2>$null
if (-not $pnpmV) { npm install -g pnpm@9.1.0 }
Ok "pnpm $(pnpm --version)"
$pgReady = psql -U postgres -c "SELECT 1" 2>$null
if (-not $pgReady) { Write-Error "PostgreSQL nao esta rodando. Inicie pelo services.msc" }
Ok "PostgreSQL conectado"
$redis = redis-cli ping 2>$null
if ($redis -ne "PONG") { Warn "Redis nao respondeu. Instale Memurai: https://www.memurai.com/get-memurai" }
else { Ok "Redis PONG" }

# 2. Banco
Step "Configurando banco de dados"
$exists = psql -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='datahub'" 2>$null
if ($exists -ne "1") {
    psql -U postgres -c "CREATE USER datahub WITH PASSWORD 'datahub_secret';" 2>$null
    psql -U postgres -c "CREATE DATABASE datahub OWNER datahub;" 2>$null
    psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE datahub TO datahub;" 2>$null
    Ok "Banco 'datahub' criado"
} else { Ok "Banco 'datahub' ja existe" }

# 3. .env
Step "Configurando variaveis de ambiente"
if (-not (Test-Path "apps\api\.env")) {
    Copy-Item "apps\api\.env.example" "apps\api\.env"
    $jwt1 = node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
    $jwt2 = node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
    (Get-Content "apps\api\.env") -replace "CHANGE_ME_MIN_32_CHARS", $jwt1 | Set-Content "apps\api\.env"
    (Get-Content "apps\api\.env") -replace "CHANGE_ME_REFRESH_MIN_32_CHARS", $jwt2 | Set-Content "apps\api\.env"
    Ok "apps/api/.env criado com JWT secrets"
} else { Ok "apps/api/.env ja existe" }

$localIp = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.*" } | Select-Object -First 1).IPAddress
if (-not (Test-Path "apps\mobile\.env")) {
    "EXPO_PUBLIC_API_URL=http://${localIp}:4000" | Out-File -FilePath "apps\mobile\.env" -Encoding UTF8
    Ok "apps/mobile/.env criado com IP: $localIp"
} else { Ok "apps/mobile/.env ja existe" }

# 4. Instalar deps
Step "Instalando dependencias"
pnpm install --no-frozen-lockfile
Ok "Dependencias instaladas"

# 5. Prisma
Step "Gerando Prisma client"
Set-Location apps\api
pnpm prisma generate
Ok "Prisma client gerado"
Step "Rodando migrations"
pnpm prisma migrate deploy
Ok "Migrations aplicadas"
Step "Rodando seed"
npx ts-node prisma/seed.ts
Ok "Seed executado"
Set-Location ..\..

Write-Host @"

  Setup concluido!

  Terminal 1: pnpm dev:api       (API em localhost:4000)
  Terminal 2: pnpm dev:mobile    (Expo QR Code)

  No celular:
    1. Instale Expo Go (App Store / Play Store)
    2. Escaneie o QR Code
    3. Celular e PC na mesma rede Wi-Fi

  IP detectado: $localIp
  Login: admin@ifal.edu.br / datahub@2026

"@ -ForegroundColor Green
