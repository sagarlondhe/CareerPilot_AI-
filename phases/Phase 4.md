# PHASE 4 — Resume Management and Intelligent Parsing

Act as a Senior Backend Engineer, Document Processing Engineer and AI Engineer.

Implement resume upload and processing.

## Supported formats

- PDF.
- DOCX.

Configure:
- File size limits.
- MIME validation.
- File signature validation.
- Safe file names.
- Secure storage.
- Upload authorization.

Use private object storage for production. Local development storage may be used initially.

## Processing workflow

1. User uploads resume.
2. Validate file.
3. Store privately.
4. Create resume database record.
5. Enqueue processing job.
6. Extract document text.
7. Clean extracted text.
8. Identify resume sections.
9. Parse structured information using an AI provider.
10. Validate the AI response with Zod.
11. Save structured output.
12. Update processing status.

## Extracted fields

- Name.
- Contact information.
- Summary.
- Skills.
- Experience.
- Education.
- Projects.
- Certifications.
- Achievements.

## Architecture

Implement:
- ResumeController.
- ResumeService.
- ResumeRepository.
- DocumentExtractionService.
- ResumeParsingService.
- ResumeProcessingWorker.

Use Redis and BullMQ if configured.

Handle retries and failed jobs safely.

## Frontend

Build:
- Resume upload.
- Drag-and-drop.
- Upload progress.
- Processing status.
- Resume listing.
- Parsed resume preview.
- Manual correction interface.
- Delete functionality.

## Important AI rules

- Do not invent missing fields.
- Preserve source text.
- Distinguish uncertain extraction from confirmed data.
- Track processing version.
- Require user review of extracted information.
- Never log resume content.

## Testing

Test PDF, DOCX, invalid formats, oversized files, malformed documents, extraction failures, AI schema failures, retry behavior and cross-user access.

Do not implement job matching yet.