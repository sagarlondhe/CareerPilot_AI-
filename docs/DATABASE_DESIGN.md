# Database Design

## 1. Core Collections

Phase 2 currently implements `users` and `refreshSessions`. The remaining collections below are future-phase design targets, not implemented application functionality.

| Collection | Purpose | Key Ownership |
|---|---|---|
| users | Account, profile identity and verification | self |
| refreshSessions | Rotating auth sessions | userId |
| careerProfiles | Candidate source-of-truth profile | userId |
| resumes | Original and structured resume state | userId |
| resumeChunks | Source chunks and embeddings | userId |
| jobDescriptions | Structured job requirements | userId |
| matchReports | Matching result snapshots | userId |
| tailoredResumes | AI drafts, approvals and versions | userId |
| applications | Job application records | userId |
| interviewSessions | Questions, answers and feedback | userId |
| auditLogs | Security and material action history | actorUserId |

## 2. Entity Relationship Diagram

```mermaid
erDiagram
  USERS ||--|| CAREER_PROFILES : owns
  USERS ||--o{ REFRESH_SESSIONS : has
  USERS ||--o{ RESUMES : owns
  RESUMES ||--o{ RESUME_CHUNKS : creates
  USERS ||--o{ JOB_DESCRIPTIONS : owns
  USERS ||--o{ MATCH_REPORTS : owns
  USERS ||--o{ TAILORED_RESUMES : owns
  USERS ||--o{ APPLICATIONS : owns
  USERS ||--o{ INTERVIEW_SESSIONS : owns
  USERS ||--o{ AUDIT_LOGS : generates
  RESUMES o{--o{ TAILORED_RESUMES : evidence-for
  JOB_DESCRIPTIONS o{--o{ MATCH_REPORTS : target
  MATCH_REPORTS o{--o| TAILORED_RESUMES : informs
  TAILORED_RESUMES o{--o{ APPLICATIONS : linked-by
```

## 3. Schema Principles

- Use ObjectId references for cross-domain relationships.
- Embed profile subsections that are always read together and replace atomically.
- Reference large histories and independent lifecycle records.
- Avoid embedding unbounded arrays.
- Store evidence references separately or as bounded structured source links.
- Store enums for status fields and validate in Mongoose and Zod.
- Redact passwordHash and private file keys from API responses.
- Never accept userId from the client as an ownership field.

## 4. Users (Phase 2)

Fields: name, normalized email, passwordHash, role, isActive, timestamps.

Constraints: unique normalized email. PasswordHash is excluded by default and from JSON/object serialization. Registration assigns the `candidate` role on the server; clients cannot set roles or active state.

Indexes: unique `{ email: 1 }` lower-cased/normalized email index.

Roles: candidate for normal operation; optional admin with no unrestricted candidate data access; add roles only when a required operation needs it.

## 5. RefreshSession (Phase 2)

Fields: userId, session `_id` (also the session/token-family identifier), current HMAC refresh-secret hash, up to `MAX_REFRESH_ROTATIONS` rotated secret hashes, expiresAt, revokedAt, lastUsedAt, rotationCount, timestamps.

Indexes: `{ userId: 1, revokedAt: 1, expiresAt: 1 }`; TTL on `expiresAt` for eventual cleanup. Application queries enforce expiry and revocation immediately. No plaintext refresh token is stored. The active hash is changed with an atomic single-document compare/update; replay of any recorded rotated hash revokes that session.

## 6. CareerProfile

Fields: userId, headline, professional summary, current title/company, experience duration, personal information, career preferences and salary range, technicalSkills[], softSkills[], workExperience[], education[], projects[], certifications[], achievements[], links, derived completion metadata, timestamps.

Indexes: { userId: 1 } unique.

The Phase 3 implementation stores embedded education, experience, skill, project, certification, and achievement subdocuments in one unique profile per user. Nested subdocument IDs permit collection add/remove and section-level editing. Profile writes always filter by the authenticated `userId`; skill additions check normalized names atomically, and nested preference updates use dotted `$set` fields to preserve omitted siblings. Completion is derived from section presence and returned as derived metadata; partially completed profiles remain valid.

## 7. Resume

Phase 4 implements a `resumes` collection with:

- userId, originalName, storageKey, storageProvider, extension, verifiedMimeType, size and SHA-256 checksum.
- lifecycle status plus separate extractionStatus and parsingStatus.
- extracted text for the authenticated owner's detail response, parsedData, processing attempt/version, retry count and safe error metadata.
- processing timestamps and normal Mongoose timestamps.
- `pending` is the durable pending-dispatch state when Redis cannot accept a job; the worker also recognizes legacy `uploaded` records and enqueues both after reconnect. `deleting` is a recoverable deletion tombstone used until private storage cleanup succeeds.

No storage key or extracted text is emitted in logs. Extracted text is retained privately and the public API excludes storage keys/checksums.

Indexes: `{ userId: 1, createdAt: -1 }`, `{ userId: 1, status: 1, createdAt: -1 }`, `{ userId: 1, checksum: 1 }`, and sparse `{ processingAttemptId: 1 }`.

## 8. ResumeChunk

Fields: userId, sourceType, sourceId, section, chunkIndex, content, contentVersion, embeddingModel, embedding vector, timestamps.

Indexes: userId, sourceId, compound userId/sourceId/chunkIndex. Atlas vector index includes userId filter and embedding.

## 9. JobDescription

Fields: userId, title, company, location, employmentType, experience, required/preferred/optional/unclear skills, responsibilities, education, certifications, seniority, keywords, sourceTextRef, sourceMetadata, analysisVersion, timestamps.

Indexes: { userId: 1, createdAt: -1 }.

## 10. MatchReport

Fields: userId, profileId/resumeId, jobDescriptionId, overallScore, categoryScores, matches, missing, partial, evidence references, recommendations, scoringVersion, missingData, timestamps.

Indexes: { userId: 1, jobDescriptionId: 1, createdAt: -1 }.

## 11. TailoredResume

Fields: userId, sourceResumeId, jobDescriptionId, matchReportId, content, suggestions, evidence refs, approvalStates, status, prompt/model/processing versions, timestamps.

Indexes: { userId: 1, createdAt: -1 }, { userId: 1, sourceResumeId: 1 }.

## 12. Applications

Fields: userId, company, jobTitle, jobDescriptionId, applicationDate, status, URL, notes, interviewDates, tailoredResumeId, followUpDate, timeline, timestamps.

Index: compound userId/status/applicationDate and userId/followUpDate.

## 13. InterviewSession

Fields: userId, targetJobDescriptionId, matchReportId, type, status, questions, answers, evaluations, progress, timestamps.

## 14. AuditLog

Fields: actorUserId, action, resourceType, resourceId, result, metadata, IP/device class, timestamps.

Retain only necessary security metadata and redact candidate content. Define a retention policy before production.

## 15. Query and Scaling Strategy

- Avoid unbounded collections and API list scans.
- Use cursor or page-number pagination where clear; enforce limits.
- Use compound indexes matching ownership plus status/sort fields.
- Explain plans for key queries.
- Use transactions only for operations that must atomically commit.
- Pool and reuse MongoDB connections.
- Maintain backups and test restoration.

## 16. Ownership and Index Review

Every user-owned collection has a mandatory `userId` access rule or an enforced owner reference. Compound indexes prioritize user ownership before status, sort, or time fields. Cross-user access is tested for profile, resume, chunk, job, match, tailored resume, application, interview, refresh-session, and audit resources.
