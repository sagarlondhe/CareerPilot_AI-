# PHASE 3 — Career Profile Management

Act as a Senior MERN Engineer and Product Engineer.

Build the complete Career Profile module.

## Profile sections

1. Personal information.
2. Professional headline.
3. Career summary.
4. Technical skills.
5. Soft skills.
6. Work experience.
7. Education.
8. Projects.
9. Certifications.
10. Achievements.
11. Portfolio and professional links.

## Database

Create a CareerProfile model linked to the authenticated user.

Design embedded and referenced structures deliberately.

Include validation, timestamps and appropriate indexes.

## Backend

Implement:
- Create profile.
- Get profile.
- Update profile.
- Update individual sections.
- Add/remove experience.
- Add/remove skills.
- Add/remove projects.
- Add/remove certifications.

Ensure every operation enforces ownership.

## Frontend

Build:
- Profile overview.
- Editable profile forms.
- Skills management.
- Experience editor.
- Education editor.
- Projects editor.
- Certification editor.
- Profile completion indicator.

Use React Hook Form and Zod.

## UX requirements

- Inline editing where appropriate.
- Clear validation messages.
- Loading and error states.
- Save indicators.
- Responsive layout.
- Confirmation before destructive actions.

## AI readiness

Structure profile information so that it can later be:
- Parsed into evidence.
- Chunked.
- Embedded.
- Retrieved by user-specific RAG.
- Used for resume generation.

Never treat an unverified profile statement as independently verified evidence.

## Testing

Write unit, integration and frontend tests.

Do not implement AI generation yet.