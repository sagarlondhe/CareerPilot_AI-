# Business Requirements

## BR-01 Candidate Evidence Integrity

The system must distinguish:

- confirmed evidence,
- unverified profile statements,
- user-approved corrections,
- missing evidence,
- skills absent from available evidence.

Unconfirmed statements must never be promoted to confirmed achievements.

## BR-02 Human Approval

No AI-generated resume change becomes final until the user accepts, rejects, or edits it. Finalization must create an auditable tailored-resume version.

## BR-03 Privacy and Ownership

All profiles, documents, analyses, vectors, interview sessions, assistant answers, and applications belong to one authenticated user. Shared or referenced data is prohibited unless the authorization rule explicitly allows it.

## BR-04 Matching Explainability

Match reports must identify requirement, evidence, source, reasoning, and uncertainty. A score is a CareerPilot relevance estimate, not an ATS pass prediction or hiring probability.

## BR-05 Skill Gap Nuance

"No evidence found" is not equivalent to "candidate lacks skill." Gap results must classify demonstrated, partially demonstrated, missing evidence, and conflicting evidence separately.

## BR-06 Career Recommendations

Recommendations must rank by requirement importance, relevance, evidence strength, and learning priority. Learning and certification suggestions must not claim guaranteed career outcomes.

## BR-07 Document Handling

Only PDF/DOCX resume uploads are accepted in MVP. Document text is untrusted content and must not change system instructions.

## BR-08 Application Management

Applications support Saved, Applied, Assessment, Interview, Offer, and Rejected statuses. Status analytics must handle sparse data and must not imply causation.

## BR-09 Cost and Provider Use

Low-cost providers and local/free development services are preferred. Production AI usage requires model limits, quotas, caching only for safe deterministic outputs, and usage/cost monitoring.

## BR-10 Auditability

Authentication-sensitive actions, approval decisions, resume exports, deletions, and AI prompt/model versions must be traceable without logging private source content.

## BR-11 Market Validation and Deferred Features

Advanced URL extraction, voice interviews, and scraping integrations are deferred until terms, safety controls, and user demand are established.
