# Security Design

## 1. Threat Model

Primary assets: identity credentials, private resumes, career profile evidence, job applications, assistant conversations, refresh sessions, signed URLs, AI prompts, and provider credentials.

Primary threats: account takeover, IDOR, cross-user RAG retrieval, malicious uploads, prompt injection, CSRF, XSS, NoSQL injection, SSRF in optional URL retrieval, secret leakage, and provider abuse.

## 2. Authentication (Phase 2)

- Argon2id password hashing with 19 MiB memory, two iterations and one lane.
- Ten-minute default HS256 access JWT; explicit algorithm, issuer and audience validation.
- Opaque 256-bit refresh secret, HMAC-hashed at rest, rotated atomically and replay-detected.
- Session and active-user checks on every authenticated request; logout and logout-all revoke server sessions immediately.
- HttpOnly access/refresh cookies; configurable Secure/SameSite/domain settings and restricted cookie paths.
- Signed double-submit CSRF token plus exact Origin/Referer validation on state-changing auth requests, including registration/login.
- Generic login errors; dummy Argon2id verification for unknown accounts.
- Redis-backed production limits for register/login/refresh; development memory store.
- Email verification, password reset and device fingerprinting are not implemented.

## 3. Authorization

- Authenticate every protected route.
- Derive userId from the server-authenticated principal.
- Load resources only with both resourceId and userId.
- Reject mismatched ownership with 403 or neutral 404 according to abuse considerations.
- Keep admin roles separate and do not grant broad candidate-content access.
- Career profiles use strict Zod request schemas and derive ownership exclusively from the authenticated access credential.
- The career profile collection requires a unique userId index and exposes no client-controlled ownership fields.
- Profile collection mutations filter by both authenticated owner and subdocument ID; skill additions enforce duplicate checks in the atomic database update.

## 4. Input and Output

- Zod validation for every request body/query/params.
- Mongoose validation and schema constraints.
- Parameterized Mongoose queries; reject operator injection patterns.
- Encode React output; avoid dangerous HTML rendering.
- Standardized errors avoid internals and private content.

## 5. File Security

- PDF/DOCX allow-list.
- Request size, file size and page/size limits.
- Extension, MIME and file-signature checks.
- Safe storage keys and original names stored separately.
- Private storage and short-lived signed URLs.
- Malware scanning when a viable provider is available.
- Never execute or render user files in a privileged context.
- Delete storage objects and database records consistently.
- Owner-scope every resume lookup/download/retry/delete.
- Verify PDF/DOCX signatures and declared MIME types; reject malformed or protected documents.
- Store files under generated random keys outside public directories.
- Exclude the `private/` local storage root from Git and serve only owner-authorized downloads.
- Exclude private storage, environment files, and dependency/build output from Docker build contexts.

## 6. AI Security

- Treat resume/JD/RAG text as untrusted data.
- Use explicit system instructions and structured schemas.
- Bound context and provider timeouts.
- Factual support and evidence checks before candidate approval.
- Filter RAG by authenticated userId.
- Never expose provider keys or private prompts in logs.
- Track output validation and provider errors.

## 7. CORS and API Abuse

- Exact `CLIENT_URL` CORS allow-list with credentials; no wildcard credentialed CORS.
- Helmet and security headers.
- Rate limits for authentication, uploads, password reset, AI and assistant operations.
- Per-user AI budgets/quotas.
- Request ID and audit metadata.

## 8. Secrets and Storage

- Environment validation at startup.
- Secret manager in production.
- Separate dev/test/staging/prod credentials.
- No secrets in Git or build artifacts.
- Staging, test, and production reject missing or known-placeholder auth secrets; all supplied secrets must be distinct and at least 32 characters. Production also requires Secure cookies and HTTPS.
- Key rotation procedures.

## 9. Privacy and Logging

- Do not log passwords, tokens, resume text, user questions or provider prompts.
- HTTP request/response serializers use an allowlist (request ID, method, known route group, and response status); query strings and headers are excluded. Structured errors log only safe metadata.
- Redact sensitive fields centrally, including credentials and error messages/stacks.
- Audit authentication-sensitive and material approval/export/delete actions.
- Define retention/deletion and backup handling for personal data.

## 10. Security Test Matrix

- Authentication bypass and session fixation.
- Refresh rotation/replay.
- IDOR on every user-owned endpoint.
- NoSQL/XSS/CSRF/CORS.
- File MIME/signature/size/path attacks.
- Prompt injection and document instruction override.
- Cross-user RAG retrieval.
- Unauthorized private URL and PDF download.
- Rate-limit behavior.
