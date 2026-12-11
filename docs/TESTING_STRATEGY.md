# Testing Strategy

## 1. Test Levels

### Unit

- Zod schemas.
- password/session utilities.
- matching and scoring logic.
- evidence classification.
- chunking and metadata.
- provider response validation.
- retry and error utilities.

### Integration

- API controllers and services.
- MongoDB repositories.
- authentication and ownership.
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
