# Software Requirements Specification

## 1. System Overview

CareerPilot AI is a web application with a React client, Express API, MongoDB persistence, Redis/BullMQ workers, private object storage, and an OpenAI-compatible AI integration. Initial deployment favors a modular monolith, with worker processes for expensive or asynchronous work.

## 2. Functional Requirements

### Authentication

- Register with validated name, email, and password.
- Verify email and reset forgotten passwords.
- Return current user and support logout.
- Rotate refresh sessions and revoke stolen/expired sessions.
- Apply rate limits and resource authorization.

### Career Profile

- Create, retrieve, and update a user-owned profile.
- Support section-level updates and collection add/remove operations.
- Track profile completion as derived metadata.

### Resume Processing

- Accept PDF/DOCX only.
- Validate size, MIME, signature, names, and archive/internal structure.
- Store private documents, enqueue processing, and expose status.
- Extract text and parse structured fields with confidence and uncertainty.
- Preserve source text and allow manual correction.

### Job and Matching

- Accept pasted text and optional supported URL input.
- Produce editable structured requirements.
- Classify skills mandatory, preferred, optional, or unclear.
- Match using exact, normalized, synonym, semantic, responsibility and experience evidence.
- Return overall/category scores and source references.

### Resume Studio

- Generate summary, prioritized skills, experience/project changes and change explanations.
- Validate provider JSON against Zod.
- Require user review and approval.
- Store versions and user edits.

### Skill Gaps and Assistant

- Classify missing evidence separately from absent proficiency.
- Rank learning recommendations with explanations.
- Retrieve RAG evidence with mandatory user filtering.
- Return grounded answers and missing-information notices.

### Interviews and Applications

- Generate text interview questions and evaluate submitted answers.
- Track application status, dates, resume links, notes, interviews and follow-ups.

## 3. External Interfaces

### Frontend

React, Vite, Tailwind, React Router, Redux Toolkit, RTK Query, React Hook Form, Zod.

### Backend

Node.js, Express.js, Mongoose, Zod, Helmet, CORS, cookie and rate-limit middleware.

### Integrations

- OpenAI API behind provider interface.
- MongoDB Atlas.
- Redis.
- Private storage provider.
- Email provider for verification/reset.
- Puppeteer for PDF export.

## 4. Data Requirements

The required collections are Users, RefreshSessions, CareerProfiles, Resumes, ResumeChunks, JobDescriptions, MatchReports, TailoredResumes, Applications, InterviewSessions, AuditLogs, and associated job/skill records only if normalization proves necessary.

Every user-owned collection carries userId and ownership indexes unless it is a derived user-specific collection that references the owning record through a non-bypassable owner relation.

## 5. Security Requirements

- Argon2id or bcrypt password hashing.
- Short-lived access credentials and rotating refresh credentials.
- HttpOnly, Secure, SameSite cookies; CSRF protection.
- Server-derived userId for ownership; client-supplied IDs are never accepted as authority.
- Private file storage and short-lived signed URLs.
- Prompt-injection boundaries and source-as-data treatment.
- No private resume content in logs.

- Private storage abstraction with production S3 compatibility and local development storage.
- Maximum resume upload size: 10 MB in the initial implementation; configurable by environment.
- Development email delivery is log-only; public verification/reset requires a configured production email provider.
- Retention periods and regional compliance controls are environment/configuration concerns and must be documented before production.

## 6. Reliability Requirements

- Transactions for multi-document state transitions where needed.
- Idempotency keys for retry-sensitive generation and PDF export operations.
- Retry with bounded exponential backoff for transient provider/storage failures.
- Dead-letter or explicit failed state after retry exhaustion.
- Graceful shutdown and health/readiness endpoints.

## 7. Quality Requirements

- Unit and integration tests.
- Playwright end-to-end tests.
- AI evaluation with a labeled, versioned dataset.
- Security tests for ownership, injection, uploads and RAG isolation.
- Performance tests for API latency and queue throughput.

## 8. Acceptance and Traceability

The detailed phase prompts 1-14 provide implementation sequence. Phase 0 documents define cross-phase architecture and quality gates. Any conflict is resolved in favor of explicit Phase 0 and security/evidence rules unless a reviewed ADR changes it.
