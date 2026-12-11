# PHASE 6 — Intelligent Job Matching Engine

Act as a Senior AI Engineer, Data Scientist and Backend Architect.

Build a hybrid, explainable job matching engine.

## Inputs

- User-approved career profile.
- Parsed resume.
- Structured job description.

## Matching dimensions

1. Technical skill alignment.
2. Soft skill alignment.
3. Experience relevance.
4. Responsibility alignment.
5. Education and qualification alignment.
6. Project relevance.

## Matching techniques

Combine:
- Exact keyword matching.
- Normalized skill matching.
- Skill synonym mapping.
- Skill taxonomy.
- Semantic similarity.
- Evidence-based relevance analysis.

Do not use semantic similarity alone as proof of competence.

## Scoring

Create a configurable scoring engine.

Use an initial configurable weighting proposal:

- Skills: 40%.
- Experience: 25%.
- Responsibilities: 20%.
- Education and qualifications: 15%.

Treat these as experimental starting weights, not industry-standard ATS scores.

Handle missing data and non-applicable categories transparently.

## Match report

Return:
- Overall compatibility score.
- Category breakdown.
- Matched skills.
- Missing skills.
- Partially matched skills.
- Relevant experience.
- Relevant projects.
- Evidence references.
- Improvement recommendations.

## Explainability

Every important match should explain:
- What requirement was identified.
- What candidate evidence supports it.
- Which source contains that evidence.
- Why the match was assigned.
- What remains uncertain.

Distinguish:
- Skill absent.
- Skill present but not demonstrated.
- Skill demonstrated partially.
- Skill strongly supported.

## Frontend

Create a detailed match report dashboard with visual breakdowns and evidence panels.

Avoid claiming that the score guarantees ATS success or an interview.

## Testing

Create labeled evaluation examples.

Measure matching precision, recall, score stability and evidence accuracy.

Do not implement resume generation yet.