# Architecture Decision Records

## ADR-001 Modular Monolith

**Status:** Accepted.

Use one deployable Express application organized by modules, with a separate worker process sharing the same code and configuration. A monolith minimizes operational complexity and supports future extraction.

## ADR-002 Layered Module Structure

**Status:** Accepted.

Use route -> controller -> service -> repository -> model boundaries. External integrations use adapters. Controllers remain thin. Services own business rules.

## ADR-003 REST API

**Status:** Accepted.

Use versioned REST under `/api/v1`, Zod validation, standard success/error envelopes, pagination, and resource ownership middleware.

## ADR-004 MongoDB Operational Database

**Status:** Accepted.

Use MongoDB/Mongoose for operational data and MongoDB Atlas Vector Search for MVP RAG. Embeddings are stored by source chunk and filtered by userId.

## ADR-005 Provider Abstraction

**Status:** Accepted.

OpenAI is initial. An AI provider interface will support model configuration and future providers. Structured JSON is validated independently of provider response parsing.

## ADR-006 Storage Abstraction

**Status:** Accepted.

Use a private object-storage adapter. Production storage is AWS S3-compatible; development uses local private storage. The adapter contract must support private put/get/delete and short-lived signed access URLs. Resume files must never be public.

## ADR-007 Background Processing

**Status:** Accepted.

Use Redis/BullMQ for resume processing and PDF export. Workers retry transient failures, use bounded payload references rather than resume content, and quarantine repeated failures.

## ADR-008 Scoring

**Status:** Accepted.

Use weighted, configurable dimensions initially: skills 40%, experience 25%, responsibilities 20%, education/qualifications 15%. Exact and synonym matching feed evidence checks; semantic similarity assists rather than proves competency.

## ADR-009 Authentication

**Status:** Proposed.

Use short-lived access tokens and rotating refresh sessions stored in HttpOnly, Secure, SameSite cookies. CSRF protection is required unless the architecture proves it unnecessary. Refresh token hashes and device metadata are stored server-side.

## ADR-013 AI Configuration and Limits

**Status:** Accepted.

The AI provider remains replaceable through a provider abstraction. Model names and AI configuration are environment-driven and recorded with prompts and usage metadata. Development applies sensible request quotas and cost limits.

## ADR-014 Processing and Document Lifecycle

**Status:** Accepted.

Resume parsing and PDF export use separate BullMQ workers. Jobs carry resource references rather than private source content where practical. Processing operations are idempotent where practical. Deletion removes private storage objects, database records, chunks, and embeddings in a recoverable, auditable workflow.

## ADR-015 Development and Compliance Defaults

**Status:** Accepted.

The application must run locally without paid hosting. Development email uses logged delivery; a production email provider must be configured before public verification/reset features launch. Retention periods and regional compliance rules are configurable. The unresolved legal decisions are tracked as deployment requirements, not hard-coded assumptions.

## ADR-010 Security and Evidence Status

**Status:** Accepted.

Uploaded text is untrusted. User evidence and AI output have separate states. Candidate-facing factual statements require source evidence or explicit user input.

## ADR-011 Vector Data Lifecycle

**Status:** Accepted.

Chunks and embeddings are user-owned and deleted or invalidated with source updates/deletions. Re-indexing uses content and embedding model versions.

## ADR-012 MVP Scope

**Status:** Accepted.

Text interviews, URL extraction only after a safe implementation, and all voice/agentic features are out of scope until later phases or user approval.
