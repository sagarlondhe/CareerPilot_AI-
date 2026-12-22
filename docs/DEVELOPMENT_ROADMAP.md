# Development Roadmap

## Canonical Implementation Sequence

The detailed numbered phase prompts are canonical for implementation. Master prompt phase numbering is superseded where it differs.

| Phase | Deliverable | Key Approval Gate |
|---|---|---|
| 0 | Discovery and architecture | This document set is approved |
| 1 | Foundation shell and infrastructure | app/build/health/tests |
| 2 | Authentication and user management | auth/session/authorization tests (implemented; verify before phase approval) |
| 3 | Career profile | owned profile CRUD, nested section and repeated-entry editing, preferences, skill editing, completion metadata, frontend editors, and ownership tests |
| 3.1 | Career profile completion | completed repeated-entry editing, career preferences, skill editing, and duplicate-skill safeguards |
| 3.2 | Career profile hardening | atomic duplicate-skill prevention, safe partial updates, ownership-scoped deletion, secure logging/secrets, isolated MongoDB integration tests, and CI enforcement |
| 4 | Resume upload/parsing | private processing and review (implemented; pending review/approval) |
| 5 | Job description intelligence | validated structured analysis |
| 6 | Hybrid matching | explainable/evaluated reports |
| 7 | AI Resume Studio | grounded, approved generation |
| 8 | Templates/PDF | private preview/export |
| 9 | Skill gaps | explainable recommendations |
| 10 | RAG assistant | user isolation and groundedness |
| 11 | Interview intelligence | role-specific evaluation |
| 12 | Application tracker | CRUD/status/analytics |
| 13 | QA/security audit | critical findings resolved |
| 14 | Production deployment | validated deployment runbooks |

## Phase 0 Exit Criteria

- Existing repository inventory complete.
- Required planning documents created.
- Architecture and conflicts documented.
- Missing requirements identified.
- Assumptions and decisions explicit.
- User approval obtained before phase 1.

## Assumptions Requiring Later Confirmation

- Candidate-only MVP users; administrator role may remain minimal.
- Email provider choice is deferred.
- S3-compatible storage is the fallback, but Cloudinary private assets may be initial.
- MongoDB Atlas Vector Search is sufficient for MVP scale.
- OpenAI is initial and its exact model choice is environment/configuration-dependent.
- URL extraction is optional and will not ship unless safe extraction controls are implemented.
- Skill taxonomy seed data source is not specified; it needs an approved source/licensing decision.
- Data retention periods and PDF retention are not specified.

## Missing Requirements to Resolve

1. Email provider and sender domain.
2. Subscription/billing scope.
3. Verification email and account deletion behavior.
4. Admin support scope.
5. Privacy policy/terms/compliance jurisdiction.
6. Resume maximum size/page count.
7. Skill taxonomy provider/licensing.
8. Retention periods for source text, PDFs, logs, vectors and audit data.
9. Production region and budget.
10. Final AI models and provider fallback policy.
11. Cloudinary versus S3-compatible private storage for production.
12. Consent for URL extraction and supported domains.

## Recommended Approval Process

Approve Phase 0, confirm assumptions, then implement only Phase 1 and stop for review.

Phase 2 implementation is limited to authentication/session management, current-user access, authorization foundations, frontend auth integration, tests and documentation. Email verification, password recovery, profile management and all later product features remain future work.

After Phase 2 validation, stop for review and approval before starting Phase 3.
