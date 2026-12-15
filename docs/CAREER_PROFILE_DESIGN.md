# Career Profile Design

## Ownership

Each career profile has a unique `userId` reference to the authenticated user. Every profile route uses the access-cookie authentication middleware and derives the owner from `req.auth.user.id`. Client-supplied `userId`, roles, and authentication fields are rejected by strict Zod schemas.

## Data model

The profile is one MongoDB document with embedded:

- Professional basic information
- Career preferences
- Personal location/contact information
- Education
- Work experience
- Technical and soft skills
- Projects
- Certifications
- Achievements
- Portfolio and professional links

The `careerProfiles` collection has a unique `{ userId: 1 }` index.

## API behavior

- `GET /profile` returns the owner's profile or `null`.
- `POST /profile` creates one profile and rejects duplicates.
- `PUT /profile` creates or updates the owner's profile.
- Section `PATCH` operations update only the named section.
- `PATCH /profile/details` atomically updates any supplied personal-information, preference, and link sections.
- Collection `POST` operations append an entry.
- Collection `DELETE` operations remove an entry by subdocument ID and return `404 ENTRY_NOT_FOUND` when it does not belong to the authenticated profile or does not exist.

Repeated entries are edited through section-level `PATCH` operations. The existing subdocument `_id` may be included in the edited entry; it is not an ownership field and is never used to identify or trust a profile owner. A section replacement preserves all entries supplied by the authenticated caller and validates the complete array before persistence.

Basic profile form updates use `PATCH /profile/basic`, so an edit cannot replace stale cached profile sections. Career preferences use `PATCH /profile/preferences` or the compound `PATCH /profile/details` endpoint. Nested fields, including individual salary-range values, use dotted MongoDB updates so omitted siblings and unrelated profile sections are preserved. Omitted salary values are unchanged; an explicit `null` clears only that salary field. The compound details operation is one atomic update to the profile document, avoiding partial success across multiple requests. Salary minimum and maximum are validated against each other and against saved sibling values.

Skill names are trimmed and compared case-insensitively within each skill section. Create, replace, and section-update requests reject duplicates; individual skill additions use an atomic owner-scoped database update to prevent concurrent duplicates.

Mutation routes require authentication and CSRF validation.

## Validation

Zod prevents unknown fields and validates nested objects, dates, URLs, lengths, and array limits. The service additionally prevents contradictory current-date states, reversed date ranges, and non-expiring certifications with expiration dates. Mongoose validates required fields and nested limits at persistence.

Repeating entry schemas accept only recognized fields plus an optional existing subdocument `_id`. Skill updates reject duplicate names case-insensitively within the same skill section. Existing subdocument IDs only select entries within the authenticated user's profile.

## Completeness

Completeness is derived, never stored as authoritative user input. Eleven equal sections are evaluated:

1. Basic professional information
2. Career preferences
3. Personal information
4. Education
5. Work experience
6. Technical skills
7. Soft skills
8. Projects
9. Certifications
10. Achievements
11. Links

Each meaningful section contributes approximately 9.09 percentage points. Collection entries count only when they contain a relevant primary field, such as an institution, company/job title, skill name, project name, certification name, or achievement title. The result is clamped to 0 through 100.
