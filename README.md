# IFAL DataHub

> Plataforma de coleta, processamento e visualização de dados públicos em tempo real para Maceió e Alagoas.

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue?logo=typescript)](https://typescriptlang.org)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker)](https://docker.com)
[![License](https://img.shields.io/badge/License-CC_BY_4.0-lightgrey)](https://creativecommons.org/licenses/by/4.0)

---

## Sumário

- [Visão Geral](#visão-geral)
- [Stack Tecnológica](#stack-tecnológica)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [APIs Públicas Integradas](#apis-públicas-integradas)
- [Início Rápido (Docker)](#início-rápido-docker)
- [Desenvolvimento Local](#desenvolvimento-local)
- [Variáveis de Ambiente](#variáveis-de-ambiente)
- [Arquitetura](#arquitetura)
- [Roadmap](#roadmap)
- [Contribuição](#contribuição)
- [Licença](#licença)

---

## Visão Geral

O **IFAL DataHub** é uma aplicação web *data-driven* voltada para estudantes do IFAL e
pesquisadores, que centraliza dados públicos de múltiplas fontes (clima, qualidade do ar,
trânsito, transporte público, eventos urbanos) em um único painel interativo.

### Funcionalidades principais

| Módulo | Descrição |
|---|---|
| **Dashboard** | KPIs em tempo real, gráficos de temperatura, umidade e IQA |
| **Clima** | Dados horários e previsão de 7 dias via Open-Meteo |
| **Qualidade do Ar** | Gauge de IQA, poluentes e recomendações de saúde |
| **Trânsito** | Incidentes ativos, congestionamentos e obras |
| **Transporte** | Status das linhas de ônibus da SMTT Maceió |
| **Mapa Urbano** | Ocorrências georreferenciadas com camadas filtráveis |
| **Alertas** | Central de alertas automáticos com severidade e fonte |
| **Insights IA** | Correlações, anomalias e tendências detectadas automaticamente |
| **Relatórios** | Exportação em PDF, Excel e CSV por período |
| **Fontes** | Monitoramento de status, latência e rate limit das APIs |

---

## Stack Tecnológica

### Frontend (`apps/web`)

| Tecnologia | Versão | Justificativa |
|---|---|---|
| **Next.js** | 15 | App Router, RSC, Turbopack, edge runtime |
| **TypeScript** | 5.5 | Tipagem estrita, `noUncheckedIndexedAccess` |
| **TailwindCSS** | 3.4 | Design system via CSS Custom Properties |
| **Recharts** | 2.12 | Gráficos SVG nativos, compostos, acessíveis |
| **Zustand** | 4.5 | Store global leve, com middleware persist/devtools |
| **SWR** | 2.2 | Cache e revalidação automática por endpoint |
| **Sonner** | 1.5 | Toast notifications com temas |
| **Radix UI** | latest | Componentes headless acessíveis (a11y) |
| **Lucide React** | 0.400 | Ícones consistentes, tree-shakeable |

### Backend (Fase 2 — `apps/api`)

| Tecnologia | Justificativa |
|---|---|
| **NestJS** | Modularidade, DI nativa, decorators, guards |
| **Prisma** | ORM type-safe com migrations declarativas |
| **PostgreSQL 16** | Extensões `uuid-ossp`, `pg_trgm`, particionamento |
| **Redis 7** | Cache de respostas, rate limiting distribuído |
| **BullMQ** | Filas para coleta assíncrona de dados |
| **JWT + Argon2** | Autenticação segura com refresh token |
| **Swagger/OpenAPI** | Documentação auto-gerada da API REST |

### Infra

| Tecnologia | Uso |
|---|---|
| **Docker + Compose** | Orquestração local e produção |
| **pnpm Workspaces** | Monorepo com Turborepo |

---

## Estrutura do Projeto

```
ifal-datahub/
├── apps/
│   ├── web/                        # Frontend Next.js 15
│   │   ├── src/
│   │   │   ├── app/                # App Router (pages, layouts, API routes)
│   │   │   │   ├── dashboard/      # Visão geral
│   │   │   │   ├── clima/          # Meteorologia
│   │   │   │   ├── qualidade-ar/   # IQA e poluentes
│   │   │   │   ├── transito/       # Incidentes de trânsito
│   │   │   │   ├── transporte/     # Linhas de ônibus
│   │   │   │   ├── mapa/           # Mapa urbano interativo
│   │   │   │   ├── alertas/        # Central de alertas
│   │   │   │   ├── insights/       # Insights por IA
│   │   │   │   ├── relatorios/     # Exportação de relatórios
│   │   │   │   └── fontes/         # Status das APIs
│   │   │   ├── components/
│   │   │   │   ├── ui/             # Primitivos (Card, Badge, KpiCard, Skeleton…)
│   │   │   │   ├── charts/         # WeatherChart, AqiGauge
│   │   │   │   ├── layout/         # Sidebar, Topbar
│   │   │   │   ├── alerts/         # AlertList, AlertItem
│   │   │   │   └── dashboard/      # DataSourcesGrid, InsightsList
│   │   │   ├── hooks/
│   │   │   │   └── useData.ts      # SWR hooks por domínio
│   │   │   ├── lib/
│   │   │   │   ├── mock/data.ts    # Dados mock realistas para dev
│   │   │   │   └── utils/index.ts  # cn, formatters, AQI, weather codes
│   │   │   ├── stores/
│   │   │   │   └── app.store.ts    # Zustand store global
│   │   │   ├── styles/
│   │   │   │   └── globals.css     # Design tokens, base, utilities
│   │   │   └── types/
│   │   │       └── index.ts        # Todos os tipos de domínio
│   │   ├── Dockerfile
│   │   ├── next.config.ts
│   │   ├── tailwind.config.ts
│   │   └── tsconfig.json
│   └── api/                        # Backend NestJS (Fase 2)
├── packages/
│   ├── ui/                         # Componentes compartilháveis (futuro)
│   ├── types/                      # Tipos compartilhados entre apps
│   └── config/                     # Config ESLint, TS base
├── infra/
│   └── postgres/
│       └── init.sql                # Schema completo + seed
├── docker-compose.yml
├── .env.example
├── turbo.json
├── pnpm-workspace.yaml
└── README.md
```

---

## APIs Públicas Integradas

| API | Categoria | Autenticação | Rate Limit | Cache |
|---|---|---|---|---|
| [Open-Meteo](https://open-meteo.com) | Clima | Nenhuma | 10.000/h | 15 min |
| [OpenAQ v3](https://docs.openaq.org) | Qualidade do ar | API Key (opcional) | 100/h grátis | 1h |
| [INMET Alertas](https://apitempo.inmet.gov.br) | Alertas climáticos | Nenhuma | Sem limite formal | 30 min |
| [IBGE API](https://servicodados.ibge.gov.br) | Dados geográficos | Nenhuma | Sem limite formal | 24h |
| [Nominatim OSM](https://nominatim.org) | Geocoding | User-Agent obrigatório | 1 req/s | 24h |
| [Waze for Cities](https://www.waze.com/en/business/waze-for-cities) | Trânsito | Cadastro institucional | — | 5 min |
| [ANA Telemetria](https://telemetriaws1.ana.gov.br) | Hidrologia | Nenhuma | Sem limite formal | 1h |
| [IQAir](https://www.iqair.com/us/air-pollution-data-api) | Ar (fallback) | API Key | 10.000/mês grátis | 1h |

> **Fallback strategy:** se uma fonte primária falhar, o sistema serve dados do cache Redis
> e sinaliza o degradamento no painel de fontes. Após 3 falhas consecutivas, a fonte é
> marcada como `offline` e o fallback alternativo é ativado automaticamente.

---

## Início Rápido (Docker)

### Pré-requisitos

- Docker ≥ 24
- Docker Compose ≥ 2.20

### 1. Clone e configure

```bash
git clone https://github.com/seu-usuario/ifal-datahub.git
cd ifal-datahub
cp .env.example .env.local
```

### 2. Suba os serviços

```bash
# Produção (web + api + postgres + redis)
docker compose up -d

# Com ferramentas de dev (+ Adminer na porta 8080)
docker compose --profile dev up -d
```

### 3. Acesse

| Serviço | URL |
|---|---|
| Frontend | http://localhost:3000 |
| API | http://localhost:4000 |
| Adminer (dev) | http://localhost:8080 |
| PostgreSQL | localhost:5432 |
| Redis | localhost:6379 |

---

## Desenvolvimento Local

### Pré-requisitos

- Node.js ≥ 20
- pnpm ≥ 9
- PostgreSQL 16 local ou via Docker

### Setup

```bash
# Instalar dependências
pnpm install

# Rodar apenas o banco via Docker
docker compose up postgres redis -d

# Variáveis de ambiente
cp .env.example apps/web/.env.local

# Servidor de desenvolvimento (Turbopack)
pnpm dev

# Type check
pnpm type-check

# Lint
pnpm lint
```

### Scripts disponíveis

| Comando | Ação |
|---|---|
| `pnpm dev` | Dev server com hot reload (Turbopack) |
| `pnpm build` | Build de produção de todos os apps |
| `pnpm type-check` | Verificação TypeScript sem emitir |
| `pnpm lint` | ESLint em todos os workspaces |
| `pnpm format` | Prettier em todos os arquivos |
| `pnpm clean` | Remove builds e node_modules |

---

## Variáveis de Ambiente

Veja `.env.example` para a documentação completa de cada variável.

Variáveis obrigatórias para rodar em produção:

```env
NEXT_PUBLIC_API_URL=https://api.seu-dominio.com
DATABASE_URL=postgresql://user:pass@host:5432/datahub
REDIS_URL=redis://host:6379
JWT_SECRET=<openssl rand -base64 64>
JWT_REFRESH_SECRET=<openssl rand -base64 64>
```

---

## Arquitetura

```
┌─────────────────────────────────────────────────────┐
│                     Browser / Client                 │
│              Next.js 15 · React 19 · SWR             │
└───────────────────────────┬─────────────────────────┘
                            │ HTTPS
┌───────────────────────────▼─────────────────────────┐
│                   Next.js Server                     │
│         App Router · RSC · Edge Runtime              │
│              API Routes /api/*                       │
└──────┬────────────────────────────────┬─────────────┘
       │ REST / JSON                    │ Server Components
┌──────▼──────────┐          ┌──────────▼──────────────┐
│   NestJS API    │          │   External APIs          │
│   (Fase 2)      │          │   Open-Meteo, OpenAQ,    │
│   :4000         │          │   INMET, IBGE, Waze…     │
└──────┬──────────┘          └─────────────────────────┘
       │
  ┌────┴──────────────┐
  │                   │
┌─▼──────────┐  ┌─────▼──────┐
│ PostgreSQL │  │   Redis     │
│   :5432    │  │   :6379     │
│ Dados hist.│  │ Cache + RL  │
└────────────┘  └────────────┘
```

### Fluxo de coleta

```
Scheduler (BullMQ) → Collector Service → External API
                                       ↓
                                  Normalizer
                                       ↓
                    ┌──────────────────┴──────────────┐
                    │ PostgreSQL (persist)  Redis (cache)│
                    └──────────────────────────────────┘
                                       ↓
                              REST API → Frontend
```

---

## Roadmap

### Fase 1 — Frontend MVP ✅ (atual)
- [x] Design system com dark mode
- [x] Sidebar + Topbar responsivos
- [x] Dashboard com KPIs, gráficos e alertas
- [x] Páginas: clima, qualidade do ar, trânsito, transporte
- [x] Mapa urbano interativo (SVG)
- [x] Sistema de alertas com severidade
- [x] Insights com card de confiança
- [x] Relatórios com gráfico e exportação simulada
- [x] Status de fontes em tempo real
- [x] Docker + docker-compose completo
- [x] Schema PostgreSQL completo

### Fase 2 — Backend Real 🔄
- [ ] NestJS API com módulos por domínio
- [ ] Prisma ORM + migrations
- [ ] Integração real com Open-Meteo e OpenAQ
- [ ] Scheduler de coleta (BullMQ)
- [ ] Autenticação JWT com refresh token
- [ ] Cache Redis por endpoint
- [ ] Swagger/OpenAPI auto-gerado
- [ ] Rate limiting por IP e por usuário

### Fase 3 — Inteligência e Escala 🔮
- [ ] Motor de insights com correlação de Pearson
- [ ] Detecção de anomalias (Z-score)
- [ ] Notificações push para alertas críticos
- [ ] Exportação real de PDF (Puppeteer) e Excel (ExcelJS)
- [ ] Autenticação SSO IFAL (OAuth2)
- [ ] Particionamento de tabelas por mês
- [ ] Deploy em VPS com Nginx + Let's Encrypt
- [ ] CI/CD com GitHub Actions
- [ ] Monitoring com Grafana + Prometheus

### Fase 4 — Evolução do Produto 🚀
- [ ] App mobile (React Native / Expo)
- [ ] API pública para terceiros
- [ ] Suporte a múltiplas cidades de AL
- [ ] Histórico de 2+ anos com visualizações comparativas
- [ ] Integração com Waze for Cities (institucional)
- [ ] Modelo preditivo com Prophet ou ARIMA

---

## Contribuição

```bash
# 1. Fork e clone
git clone https://github.com/seu-usuario/ifal-datahub.git

# 2. Branch por feature
git checkout -b feature/nome-da-feature

# 3. Commit convencional
git commit -m "feat(clima): adicionar gráfico de precipitação acumulada"

# 4. Push e Pull Request
git push origin feature/nome-da-feature
```

### Convenções de commit

| Prefixo | Uso |
|---|---|
| `feat` | Nova funcionalidade |
| `fix` | Correção de bug |
| `refactor` | Refatoração sem mudança de comportamento |
| `style` | Formatação, espaços, ponto-e-vírgula |
| `docs` | Documentação |
| `test` | Testes |
| `chore` | Configuração, deps, CI |

---

## Licença

Este projeto está licenciado sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0).
Você pode usar, adaptar e distribuir livremente, desde que dê crédito ao projeto original.

---

**IFAL DataHub** · Desenvolvido para fins educacionais e de portfólio.
Instituto Federal de Alagoas · Maceió, AL · 2026
