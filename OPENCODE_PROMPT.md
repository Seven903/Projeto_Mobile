# IFAL DataHub v2 — Prompt para OpenCode CLI (React Native + Expo)

## O que e este projeto

Monorepo com:
- `apps/api/` — backend NestJS 10 + PostgreSQL 16 + Redis
- `apps/mobile/` — app React Native com Expo SDK 51 (roda via Expo Go)
- `packages/types/` — tipos TypeScript compartilhados

---

## Pre-requisitos no Windows 11

```powershell
node --version   # v20+
pnpm --version   # 9+
psql -U postgres -c "SELECT 1"   # PostgreSQL rodando
redis-cli ping   # PONG  (instale Memurai se nao tiver)
```

---

## Execucao completa

### PASSO 1 — Entrar na pasta

```powershell
cd "C:\Users\danie\Meus_Arquivos\steam verde\ifal-datahub"
```

### PASSO 2 — Setup automatico

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
.\scripts\setup.ps1
```

Faz tudo: banco, .env, deps, prisma generate, migrate, seed.

---

### Manual (se preferir passo a passo)

#### 3. Instalar deps
```powershell
pnpm install --no-frozen-lockfile
```

#### 4. Banco PostgreSQL
```powershell
psql -U postgres -c "CREATE USER datahub WITH PASSWORD 'datahub_secret';"
psql -U postgres -c "CREATE DATABASE datahub OWNER datahub;"
psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE datahub TO datahub;"
```

#### 5. apps/api/.env
```powershell
Copy-Item "apps\api\.env.example" "apps\api\.env"
```
Edite e preencha JWT_SECRET e JWT_REFRESH_SECRET (min 32 chars cada).
Gere automaticamente:
```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64'))"
```

#### 6. apps/mobile/.env — CRITICO: use IP real, nao localhost
```powershell
ipconfig
# Anote IPv4 Address (ex: 192.168.1.105)
"EXPO_PUBLIC_API_URL=http://192.168.1.105:4000" | Out-File "apps\mobile\.env" -Encoding UTF8
```

#### 7. Prisma + Seed
```powershell
cd apps\api
pnpm prisma generate
pnpm prisma migrate deploy
npx ts-node prisma/seed.ts
cd ..\..
```

#### 8. API (Terminal 1)
```powershell
pnpm dev:api
```
Aguarde: `API -> http://0.0.0.0:4000`

#### 9. App Mobile (Terminal 2)
```powershell
pnpm dev:mobile
```
Escaneie o QR Code com o Expo Go no celular (mesma rede Wi-Fi).

---

## Verificacao

```powershell
curl http://localhost:4000/health
curl http://localhost:4000/api/weather/forecast
curl http://localhost:4000/api/alerts
```

Login: admin@ifal.edu.br / datahub@2026

---

## Erros comuns

| Erro | Solucao |
|---|---|
| `Network request failed` no app | IP no mobile/.env errado — use IP real do PC |
| `Cannot find module '@prisma/client'` | `cd apps\api && pnpm prisma generate` |
| `P1001: Can't reach database` | PostgreSQL nao esta rodando |
| `ECONNREFUSED :6379` | Redis nao esta rodando — inicie Memurai |
| `Invalid env JWT_SECRET` | JWT_SECRET < 32 chars — corrija o .env |
| App tela branca | API nao esta rodando ou IP incorreto |
| Expo `Something went wrong` | `cd apps\mobile && npx expo start --clear` |
| Login 401 | Seed nao rodou: `cd apps\api && npx ts-node prisma/seed.ts` |
