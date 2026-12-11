# PHASE 7 — AI Resume Studio

Act as a Principal AI Engineer, Resume Specialist and Senior Full-Stack Engineer.

Build the AI Resume Studio using approved candidate evidence and job requirements.

## Inputs

- Original resume.
- Approved career profile.
- Target job description.
- Match report.
- Relevant candidate evidence.

## Core functionality

1. Generate job-specific resume summary.
2. Improve existing experience bullet points.
3. Prioritize relevant skills.
4. Highlight relevant projects.
5. Optimize keywords naturally.
6. Improve clarity and professional language.
7. Recommend section ordering.
8. Explain every important change.

## Evidence-grounded generation

Every generated factual statement must be supported by candidate evidence.

Never fabricate:
- Skills.
- Job titles.
- Employers.
- Employment dates.
- Responsibilities.
- Achievements.
- Metrics.
- Certifications.
- Education.
- Project results.

Do not manufacture numerical improvements or business impact.

If evidence is missing, request user input instead of inventing information.

## AI output

Use structured JSON with:
- Summary.
- Skills.
- Experience.
- Projects.
- Education.
- Certifications.
- Suggested changes.
- Evidence references.
- Reasoning summaries.
- Confidence and uncertainty indicators.

Validate output with Zod.

## Review system

Every generated change should have:
- Original content.
- Proposed content.
- Explanation.
- Supporting evidence.
- Status: pending, accepted, rejected or edited.

Require user approval before saving final content.

## Frontend

Build:
- Resume Studio workspace.
- Editable sections.
- Before/after comparison.
- Accept/reject suggestions.
- Evidence viewer.
- Generation loading state.
- Save draft.
- Version history placeholder.

## Engineering

Implement AI provider abstraction, prompt versioning, cost tracking, rate limiting and error handling.

Test factual consistency, unsupported claims and schema validity.

Do not implement PDF export yet.