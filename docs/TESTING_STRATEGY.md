# Testing Strategy

## 1. Test Levels

### Unit

- Zod request/environment schemas.
- Argon2id password utilities.
- access-token signing/verification and refresh-secret hashing.
- session creation, refresh rotation/reuse detection and revocation.
- matching and scoring logic.
- evidence classification.
- chunking and metadata.
- provider response validation.
- retry and error utilities.

### Integration

- API auth routes/controllers, CSRF, cookies and rate limiting using Supertest.
- authentication service/session workflows and authenticated-user/role boundaries.
- MongoDB indexes and atomic session updates (requires MongoDB-backed integration environment).
- upload/storage integration.
- Redis/BullMQ jobs.
- AI adapters using mocks and recorded fixtures.
- email integration.

### Frontend

- components and forms.
- routing and protected routes.
- Redux/RTK Query state.
- loading, empty, error and success states.
- accessibility tests.
- auth form validation, in-memory state, bootstrap, guarded routes, logout and failed refresh handling.

### End-to-End

Use Playwright for registration, login, profile, resume upload, parsing, JD analysis, matching, approval, PDF export, interview practice and application tracking.

## 2. Test Data

- Synthetic and de-identified resumes.
- Labeled job descriptions.
- Gold match reports.
- Unsupported-claim fixtures.
- Malformed AI outputs.
- Cross-user isolation fixtures.
- PDF/DOCX valid and malicious samples.

No real candidate documents or personal data in test fixtures.

## 3. AI Evaluation

Maintain versioned evaluation datasets. Metrics:

- resume parsing field accuracy,
- skill extraction precision/recall,
- match precision/recall,
- evidence accuracy,
- unsupported claim rate,
- JSON schema validity,
- retrieval precision@K,
- groundedness,
- answer correctness,
- latency,
- cost.

Do not rely only on an LLM judging another LLM output.

## 4. Security Testing

- IDOR across every endpoint.
- auth/session replay.
- NoSQL injection.
- XSS/CSRF.
- malicious file formats and size limits.
- prompt injection.
- cross-user RAG.
- private storage URL authorization.
- dependency and secret scanning.

## 5. Performance

- API latency and DB query plans.
- concurrent upload and AI requests.
- queue throughput.
- worker retry behavior.
- PDF generation.
- RAG latency and cost.

## 6. Quality Gates

Phase completion requires:

- relevant tests executed,
- lint/build passing,
- no unresolved critical/high security test,
- no known cross-user isolation issue,
- AI schema/grounding test passing,
- actual command results reported.

MongoDB-backed auth, career-profile and resume integration tests use separate disposable databases and require `MONGO_URI_AUTH_TEST=mongodb://127.0.0.1:27017/careerpilot_auth_test`, `MONGO_URI_PROFILE_TEST=mongodb://127.0.0.1:27017/careerpilot_profile_test`, and `MONGO_URI_RESUME_TEST=mongodb://127.0.0.1:27017/careerpilot_resume_test`. Resume/BullMQ recovery tests use `REDIS_TEST_URL=redis://127.0.0.1:6379/15` and `REDIS_URL=redis://127.0.0.1:6379/15`; they generate unique queue names and never flush a Redis database. Test helpers reject non-local hosts and unexpected database names before cleanup. These suites may be skipped locally when variables are absent; CI supplies all URIs and fails if any is missing. Never point them at a shared development, staging, or production database.

PowerShell example:

```powershell
$env:MONGO_URI_AUTH_TEST = "mongodb://127.0.0.1:27017/careerpilot_auth_test"
$env:MONGO_URI_PROFILE_TEST = "mongodb://127.0.0.1:27017/careerpilot_profile_test"
$env:MONGO_URI_RESUME_TEST = "mongodb://127.0.0.1:27017/careerpilot_resume_test"
$env:REDIS_TEST_URL = "redis://127.0.0.1:6379/15"
$env:REDIS_URL = $env:REDIS_TEST_URL
npm run test -w server
npm run test:integration
npm run test -w worker
```

Auth and profile integration suites clear only their dedicated local test database collections before each test and after completion. They verify persistence, nested and compound updates, uniqueness under concurrent skill addition, cross-user isolation, mass-assignment rejection, and the unique owner index.

Resume integration tests verify durable upload when enqueueing fails, private storage cleanup, owner isolation, retry endpoint attempts, real BullMQ dispatch/worker processing, transient retries, stale-attempt rejection, pending-record recovery after dispatcher restart, repeated dispatch idempotency, deletion during processing and before recovery, metadata redaction, and resume index creation. Worker unit tests exercise PDF/DOCX extraction and AI parser validation with generated synthetic documents and mocked provider responses only.

Phase 3.1/3.2 profile coverage includes repeated-entry replacement and preservation, career preference updates, partial salary-range validation and sibling preservation, duplicate prevention across profile writes and concurrent skill additions, missing-entry deletion, authenticated ownership, and safe nested updates.
