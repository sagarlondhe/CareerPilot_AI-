# CareerPilot AI

CareerPilot AI is an AI-powered career intelligence platform. The repository includes the Phase 1 foundation and Phase 2 authentication foundation.

## Local development

Requirements:

- Node.js 22+
- Docker with Docker Compose
- No paid hosting service for local development

Start infrastructure:

```powershell
docker compose up -d
```

Configure and start:

```powershell
copy .env.example .env
npm ci
npm run dev
```

Services:

- Frontend: http://localhost:5173
- API: http://localhost:5000
- Health: http://localhost:5000/api/v1/health

MongoDB and Redis run locally through Docker Compose. The API loads the root `.env` in Node 22. Development auth cookies are not Secure on localhost; production requires HTTPS and Secure cookies. Development storage is local and development email delivery is log-only. AI keys are not required for authentication.

Authentication routes are documented in [docs/API_DESIGN.md](./docs/API_DESIGN.md); cookie, CSRF and session decisions are described in [docs/AUTHENTICATION_DESIGN.md](./docs/AUTHENTICATION_DESIGN.md). The web client uses HttpOnly auth cookies and does not persist tokens in browser storage.

The career profile module provides authenticated profile editing, nested repeated-entry management, preferences, skills, links, and derived completeness. Profile mutations preserve unrelated sections, and MongoDB auth/profile integration tests use separate disposable databases. See [docs/CAREER_PROFILE_DESIGN.md](./docs/CAREER_PROFILE_DESIGN.md) and [docs/TESTING_STRATEGY.md](./docs/TESTING_STRATEGY.md).

Phase 4 adds authenticated PDF/DOCX resume upload, private local storage, paginated resume management, secure download/delete, retryable BullMQ processing, text extraction and optional AI parsing. With `AI_PROVIDER=disabled`, uploads and extraction continue while parsing is reported as unavailable. The web UI is available at `/resumes`.

Outside development, configure unique access-token, refresh-token, and CSRF secrets of at least 32 characters. Staging, test, and production reject missing or known-placeholder values.

## Validation

```powershell
npm run lint
npm run test
npm run build
```
