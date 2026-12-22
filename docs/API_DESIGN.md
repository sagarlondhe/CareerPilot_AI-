# API Design

## 1. Conventions

- Base: `/api/v1`
- JSON content type.
- Zod validation on every mutation.
- Authentication from secure cookies/access credentials.
- Authorization derives userId from the authenticated principal.
- Standard success:

```json
{
  "success": true,
  "data": {},
  "meta": {}
}
```

Standard error:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable safe message",
    "details": []
  }
}
```

## 2. Route Groups

| Group | Purpose |
|---|---|
| /auth | implemented: CSRF bootstrap, register, login, logout, logout-all, refresh and current user |
| /users | current user/settings |
| /profile | career profile |
| /resumes | upload, list, get, update, processing, delete |
| /jobs | job description save/analyze |
| /matches | generate and retrieve match reports |
| /tailored-resumes | generation, suggestions, approval, export |
| /skills | gap and recommendations |
| /interviews | interview sessions and evaluations |
| /applications | tracker CRUD, filters and analytics |

Only the `/auth` endpoints in the Phase 2 section below are implemented; other route groups are future-phase design.

## 3. Implemented Phase 2 Endpoints

### Authentication

- GET `/auth/csrf` — set/return a signed double-submit CSRF token.
- POST `/auth/register` — accepts only `{ "name", "email", "password" }`; returns 201 and a sanitized user. Does not create a session.
- POST `/auth/login` — accepts `{ "email", "password" }`; sets access and refresh cookies and returns a sanitized user. Invalid credentials are generic.
- POST `/auth/refresh` — rotates the refresh cookie and sets a new access cookie.
- POST `/auth/logout` — revokes the presented current session where valid and clears auth cookies; idempotent.
- POST `/auth/logout-all` — requires authentication, revokes all active sessions and clears auth cookies.
- GET `/auth/me` — requires authentication and returns a sanitized user.

All paths are prefixed with `/api/v1`. State-changing auth requests require the CSRF cookie, matching `X-CSRF-Token`, and an approved Origin/Referer. Cookie tokens are not included in JSON responses.

The success envelope is `{ "success": true, "data": ..., "meta": {} }`. `user` contains only `{ id, name, email, role, isActive, createdAt }`.

| Endpoint | Request | Success response |
|---|---|---|
| `GET /auth/csrf` | No body | `200` with `data.csrfToken`; also sets `cp_csrf`. |
| `POST /auth/register` | `{ "name": "...", "email": "...", "password": "..." }` | `201` with `data.user`; no auth cookies/session. |
| `POST /auth/login` | `{ "email": "...", "password": "..." }` | `200` with `data.user`; sets `cp_access` and `cp_refresh`. |
| `POST /auth/refresh` | No body; refresh cookie and CSRF header | `200` with `data.user`; rotates both auth cookies. |
| `POST /auth/logout` | No body; CSRF header | `200` with `data.loggedOut`; revokes current session if valid and clears auth cookies. |
| `POST /auth/logout-all` | No body; access cookie and CSRF header | `200` with `data.loggedOut`; revokes user sessions and clears auth cookies. |
| `GET /auth/me` | Access cookie | `200` with `data.user`. |

Errors use the standard error envelope. Invalid credentials return `401 INVALID_CREDENTIALS`; missing/invalid/revoked access returns `401`; invalid CSRF or origin returns `403 CSRF_VALIDATION_FAILED`; duplicate email returns `409 EMAIL_ALREADY_REGISTERED`; malformed or extra fields return `400 VALIDATION_ERROR`; throttling returns `429 RATE_LIMITED`.

Email verification, forgot/reset password and profile modification are not implemented.

### Career Profile (Phase 3)

- `GET /profile` — authenticated user's profile; `null` profile data if none exists.
- `POST /profile` — create the profile for the authenticated principal.
- `PUT /profile` — create or replace the authenticated user's profile.
- `PATCH /profile/basic` — update headline and professional information.
- `PATCH /profile/preferences` — update career preferences.
- `PATCH /profile/personal` — update personal location/contact fields.
- `PATCH /profile/links` — update links and preferred locations.
- `PATCH /profile/details` — atomically update any provided personal information, career preferences, and links.
- `PATCH /profile/education`, `/experience`, `/technical-skills`, `/soft-skills`, `/projects`, `/certifications`, `/achievements` — replace a section array.
- `POST /profile/{collection}` — add an education, experience, skill, project, certification, or achievement entry.
- `DELETE /profile/{collection}/{entryId}` — remove an entry owned by the authenticated profile.

Section-level `PATCH` operations are the supported interface for editing existing repeated entries. Clients may preserve an existing subdocument `_id` for stable entry identity, but ownership remains derived only from the authenticated principal. Preference patches update nested salary fields without replacing omitted siblings, allow explicit `null` to clear one value, and validate partial changes against the saved range. The compound details patch uses one atomic MongoDB document update. Deleting a missing or non-owned entry returns `404 ENTRY_NOT_FOUND`.

Profile mutations require authentication, CSRF validation, and exact Origin/Referer validation. Ownership is derived from `req.auth.user.id`; client-supplied user IDs are rejected or ignored. Collection entries support Mongoose subdocument IDs and date-range validation.

### Resumes

Phase 4 implements authenticated, owner-scoped resume management:

- `POST /resumes` — multipart upload field `resume`; accepts PDF/DOCX only and returns `202` with the saved resume and `processingQueued`. If Redis is unavailable, the file remains privately stored as `pending` and the worker dispatches it after Redis returns.
- `GET /resumes?page=&limit=` — owner-paginated metadata.
- `GET /resumes/{id}` — owner metadata, status, private text preview and parsed data.
- `GET /resumes/{id}/download` — owner-only private file stream.
- `POST /resumes/{id}/retry` — idempotent retry for an eligible failed resume.
- `DELETE /resumes/{id}` — owner-only database/storage deletion.

### Future Jobs, Matching and Resume Studio (not implemented)

- POST `/jobs/analyze`
- GET/PATCH `/jobs/{id}`
- POST `/matches`
- GET `/matches/{id}`
- POST `/tailored-resumes`
- PATCH `/tailored-resumes/{id}/suggestions/{suggestionId}`
- POST `/tailored-resumes/{id}/approve`
- POST `/tailored-resumes/{id}/export`

### Other Future Modules (not implemented)

- GET `/skills/gaps`
- POST `/interviews/sessions`
- POST `/interviews/sessions/{id}/answers`
- GET/POST/PATCH/DELETE `/applications`
- GET `/applications/analytics`
- POST `/assistant/questions`

## 4. Status and Codes

- 200 successful read/update
- 201 created
- 202 accepted asynchronous operation
- 400 malformed or unsupported operation
- 401 not authenticated
- 403 forbidden/cross-user operation
- 404 resource absent or inaccessible
- 409 conflict/state transition
- 422 AI or domain validation failure
- 429 rate limit
- 500 internal error

## 5. Pagination and Filtering

List endpoints support `page`, `limit`, sort, and documented filters. Limits are capped. Cursor pagination may replace page pagination for high-volume data.

## 6. Idempotency

Generation and export operations support `Idempotency-Key`. Duplicate requests reuse the same operation result where state permits. Upload duplicate detection uses file hash and storage key.

## 7. Security

- CSRF token for cookie-mutating requests if cookie architecture requires it.
- Rate limits for login, password reset, uploads, AI generation, and assistant queries.
- CORS allow-list.
- No mass-assignment.
- Signed private-storage URLs expire quickly.
- Errors omit provider secrets and candidate content.
