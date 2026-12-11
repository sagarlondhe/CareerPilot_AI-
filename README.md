# CareerPilot AI

CareerPilot AI is an AI-powered career intelligence platform. This repository is in the Phase 1 foundation stage.

## Local development

Requirements:

- Node.js 22+
- Docker with Docker Compose
- No paid hosting service for local development

Start infrastructure:

```powershell
docker compose up -d
```

Install and start:

```powershell
npm ci
copy .env.example .env
npm run dev
```

Services:

- Frontend: http://localhost:5173
- API: http://localhost:5000
- Health: http://localhost:5000/api/v1/health

MongoDB and Redis run locally through Docker Compose. Development storage is local and development email delivery is log-only. AI keys are not required for the foundation health and shell.

## Validation

```powershell
npm run lint
npm run test
npm run build
```
