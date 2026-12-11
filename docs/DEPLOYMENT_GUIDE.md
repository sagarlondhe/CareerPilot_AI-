# Deployment Guide

## 1. Proposed Initial Architecture

- Frontend: Vercel or another static/container host.
- API: Render/container host or low-cost managed Node host.
- Worker: separate container/process from the API.
- Database: MongoDB Atlas.
- Queue: managed Redis or an appropriately isolated Redis instance.
- Storage: S3-compatible private object storage in production; local private storage in development.
- AI: OpenAI API.
- Email: low-cost/provider account.
- CI/CD: GitHub Actions.

Provider choices remain provisional until account availability and pricing are approved.

## 2. Deployment Diagram

```mermaid
flowchart LR
  Browser --> CDN[Frontend CDN/Host]
  CDN --> API[Containerized Express API]
  API --> Mongo[(MongoDB Atlas)]
  API --> Redis[(Managed Redis)]
  Redis --> Worker[Containerized Worker]
  API --> Storage[(Private Object Storage)]
  Worker --> Storage
  API --> AI[AI Provider]
  Worker --> AI
  API --> Email[Email Provider]
  Monitor[Logs/Metrics/Error Tracking] -.-> API
  Monitor -.-> Worker
  Monitor -.-> Mongo
```

## 3. Environments

- development
- test
- staging
- production

Each environment gets separate database, storage, Redis, API keys, and secrets. Test/staging AI calls use quotas and synthetic data.

Local development must require no paid cloud hosting. MongoDB, Redis, storage, and email dependencies may use local or free-tier alternatives. Initial email verification/reset delivery logs messages in development instead of sending through a provider.

## 4. Containerization

- Frontend and API/worker Dockerfiles.
- Multi-stage builds.
- Non-root users.
- Pinned dependency versions.
- Health checks.
- Graceful shutdown and process signal handling.
- Minimal images.
- Local Docker Compose for MongoDB/Redis and application processes.

## 5. CI/CD

GitHub Actions should install dependencies, lint, test, build, scan secrets/dependencies, run container validation, and require checks before deployment.

## 6. Environment Variables

Required categories:

- `NODE_ENV`
- API URL/origin and port
- MongoDB URI
- Redis URL
- access/refresh/auth secrets
- cookie domain/security settings
- AI API key, model, embeddings model, timeout and budgets
- private storage credentials/bucket
- PDF worker concurrency
- email provider credentials
- CORS allow-list
- log level
- encryption key for any application-level encrypted fields
- maximum resume upload size
- private storage provider and credentials/endpoint
- email provider mode
- AI model and embedding model names
- AI request and usage limits
- retention period configuration

No secrets are committed.

## 7. Production Controls

- HTTPS and secure cookies.
- Strict CORS.
- rate limits.
- secrets manager.
- private storage and signed URLs.
- database network restrictions.
- sanitized logs.
- health/readiness endpoints.
- AI/user quotas.
- backups and restore tests.

## 8. Monitoring

- API availability and latency.
- error and 5xx rates.
- queue depth and job age.
- worker failures/dead letters.
- MongoDB metrics.
- storage usage.
- AI latency, usage and cost.
- authentication abuse.

## 9. Rollback

Versioned application images and database migrations must support rollback or forward-only recovery. Cloud provider rollback procedures and restoration tests are documented before production.
