# PHASE 5 — Job Description Intelligence

Act as a Senior AI Engineer and Backend Architect.

Build the Job Description Intelligence module.

## Input methods

- Paste job description text.
- Enter company and job title.
- Provide job URL only if a safe and supported URL extraction process is implemented.

Do not scrape websites indiscriminately or bypass access restrictions.

## AI extraction

Extract:

- Job title.
- Company.
- Location.
- Employment type.
- Experience requirements.
- Required technical skills.
- Preferred technical skills.
- Soft skills.
- Responsibilities.
- Education requirements.
- Certifications.
- Seniority level.
- Keywords.

## Skill classification

Classify requirements into:

- Mandatory.
- Preferred.
- Optional.
- Unclear.

Store source text and confidence information where possible.

## Backend

Create:
- JobDescription model.
- JobDescriptionController.
- JobDescriptionService.
- JobDescriptionAnalyzer.
- SkillExtractionService.
- Validation schemas.

## Frontend

Create:
- Job description input form.
- Analysis progress.
- Extracted job overview.
- Required skills section.
- Preferred skills section.
- Responsibilities section.
- Editable extraction results.
- Saved job descriptions.

## AI architecture

Use structured outputs.

Validate every AI response.

Store prompt and analysis versions.

Handle malformed outputs, timeouts and provider errors.

## Testing

Test extraction accuracy with sample job descriptions, malformed inputs, missing requirements and ambiguous skill classifications.

Do not implement the matching engine yet.