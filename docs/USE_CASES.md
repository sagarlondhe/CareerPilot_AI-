# Use Cases

## Actors

- Candidate (primary).
- System/worker (resume and PDF processing).
- AI provider (extraction, matching assistance, generation).
- Platform administrator (operations only; no normal access to candidate content).

```mermaid
flowchart LR
  Candidate((Candidate)) --> Auth[Authenticate]
  Candidate --> Profile[Manage Career Profile]
  Candidate --> Resume[Upload and Review Resume]
  Candidate --> Job[Analyze Job Description]
  Candidate --> Match[View Match Report]
  Candidate --> Studio[Generate and Approve Resume]
  Candidate --> Gap[Review Skill Gaps]
  Candidate --> Assistant[Ask Career Assistant]
  Candidate --> Interview[Practice Interviews]
  Candidate --> Apps[Track Applications]
  Worker((Worker)) --> Parse[Parse Resume]
  Worker --> PDF[Generate PDF]
  AI((AI Provider)) --> Analyze[AI Analysis]
```

## UC-01 Register

**Precondition:** Candidate has an email address.
**Main flow:** submit validated registration; credentials are hashed; account and verification are created; verification email is sent.
**Postcondition:** account is unverified until verification completes.

## UC-02 Authenticate

The candidate signs in with credentials. The server creates a short-lived access credential and rotating refresh session. Logout revokes the session.

## UC-03 Maintain Career Profile

The candidate creates or edits personal, headline, summary, skills, experience, education, projects, certifications, achievements, and links. Ownership is enforced.

## UC-04 Process Resume

1. Candidate uploads PDF/DOCX.
2. Server validates metadata and signature.
3. A private record and storage object are created.
4. Worker extracts, cleans, structures, and validates text.
5. Candidate reviews and corrects uncertain fields.
6. Approved evidence becomes available to downstream features.

## UC-05 Analyze Job Description

The candidate enters text or optional supported URL data. The system extracts structured requirements and classifications. The candidate can correct classifications.

## UC-06 Generate Match

Approved profile/resume evidence and analyzed job requirements are passed to the hybrid matcher. The report includes dimensions, matched/missing/partial states, evidence, and uncertainty.

## UC-07 Generate Tailored Resume

The Studio uses evidence and job requirements. Every proposed factual change is compared to evidence, validated as JSON, shown as before/after, and left pending until approval. User edits are audited.

## UC-08 Ask Career Assistant

The candidate sends a question. The system embeds it, retrieves user-filtered evidence, reranks optional results, generates a grounded answer, and returns source references. Insufficient evidence produces a limitation response.

## UC-09 Practice Interview

The candidate starts a role-specific session, receives questions, submits answers, and receives evaluated feedback. Sessions remain private.

## UC-10 Track Applications

The candidate creates an application, updates status, links a tailored resume, records interviews and follow-ups, and views secure analytics.
