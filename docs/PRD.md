# Product Requirements Document

## 1. Product Summary

CareerPilot AI is a MERN-based career intelligence SaaS for freshers, recent graduates, career changers, and experienced professionals. It combines approved candidate evidence, structured job analysis, explainable matching, resume customization, skill-gap guidance, interview practice, RAG answers, and application tracking.

## 2. Problem Statement

Job seekers reuse generic resumes and lack reliable explanations of role requirements, candidate evidence, skill gaps, and application priorities. AI must help present the user's true experience without inventing qualifications or achievements.

## 3. Target Users and Personas

- **Fresher:** limited experience, needs evidence-aware resume structure and skill recommendations.
- **Career changer:** needs transferable-skill analysis and role-specific positioning.
- **Experienced professional:** manages multiple job-specific resume versions and evidence-rich achievements.
- **Active applicant:** tracks deadlines, interviews, statuses, follow-ups, and documents.

## 4. Product Scope

### MVP / Must Have

- Registration, login, session lifecycle, profile, email verification, password reset.
- Career profile and resume upload for PDF/DOCX.
- Text extraction and reviewable structured parsing.
- Job description analysis and editable results.
- Explainable hybrid matching.
- Evidence-grounded resume Studio with human approval.
- Resume templates and private PDF export.
- Skill-gap analysis.
- User-isolated RAG assistant.
- Text interview practice.
- Job application tracking.
- Responsive, accessible web UI.

- Pasted job descriptions only; URL extraction is excluded from the initial MVP.
- Development email delivery by logging; production email provider required before public account verification/reset.

### Should Have

- Synonym/taxonomy expansion, semantic reranking, learning progress, follow-up reminders, analytics, version history.

### Could Have

- URL extraction, advanced dashboard analytics, interview answer voice mode, team or mentor features.

### Won't Have in the Initial Release

- Microservices, Kubernetes, real-time voice interviews, agentic autonomous actions, guaranteed ATS optimization claims, indiscriminate job scraping.

## 5. User Journeys

1. Register and verify an account.
2. Create an approved career profile and/or upload a resume.
3. Review extracted or entered evidence.
4. Paste or enter a target job description.
5. View an explainable match report.
6. Generate and review resume changes.
7. Export an approved, tailored resume privately.
8. Review skill gaps and prepare for interviews.
9. Ask questions of a user-isolated career assistant.
10. Track application status and follow-ups.

## 6. Functional Requirements

FR-01: authenticate and authorize every user-owned operation.
FR-02: create and update CareerProfile sections.
FR-03: upload PDF/DOCX only, validate MIME, extension and file signatures, and enforce limits.
FR-04: process resumes asynchronously and expose retryable status.
FR-05: preserve source text and processing versions.
FR-06: analyze job descriptions into a validated structured schema.
FR-07: produce category scores and evidence references.
FR-08: prevent AI factual fabrication and require acceptance/rejection/editing of changes.
FR-09: export only the authenticated user's tailored resume.
FR-10: retrieve RAG evidence only with an authenticated userId filter.
FR-11: support interview setup, answers, feedback, and session history.
FR-12: support application CRUD, filtering, pagination, statuses, timeline and reminders.

## 7. Non-Functional Requirements

- Availability target: 99.9% for the initial production service, excluding provider and platform dependencies.
- API P95 target: under 500 ms for simple CRUD endpoints, excluding AI work and file processing.
- Background processing: queued, retried, observable, and bounded.
- Privacy: private storage and no private candidate content in logs.
- Accessibility: WCAG 2.1 AA intent for core workflows.
- Security: OWASP controls, least privilege, user ownership checks, and audit trails.
- Data: MongoDB indexes for common ownership and filter patterns.
- Cost: provider budgets and quotas in all environments.

## 8. Acceptance Criteria

- A user cannot read or mutate another user's data or files.
- AI outputs conform to versioned Zod schemas.
- No generated factual claim survives as accepted without approved evidence or explicit user input.
- Resume parsing, matching and RAG results expose uncertainty and source references.
- Core workflows have loading, empty, error and success states.
- Critical workflows have automated tests and an executed test report.

## 9. Business Constraints

- Free or low-cost services are preferred before scale requires paid tiers.
- The initial release is a modular monolith.
- MongoDB is the primary operational and vector-search database.
- OpenAI is the initial AI provider behind an adapter and is replaceable.
- No legal/ATS guarantee is made.

## 10. Product Risks

- Hallucinated factual claims.
- Cross-user RAG retrieval.
- Resume parsing and scoring variance.
- Provider cost or outage.
- Untrusted document/prompt content.
- Scope growth beyond a maintainable MVP.

## 11. Future Enhancements

- Voice interview mode.
- Chrome/job-board integrations after platform terms are supported.
- Team or mentor access with explicit authorization.
- Fine-grained skill taxonomies and calibration datasets.
- Optional service extraction only where measured bottlenecks justify it.
