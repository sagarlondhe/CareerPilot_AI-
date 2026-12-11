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
| /auth | register, login, logout, verify, reset, refresh |
| /users | current user/settings |
| /profile | career profile |
| /resumes | upload, list, get, update, processing, delete |
| /jobs | job description save/analyze |
| /matches | generate and retrieve match reports |
| /tailored-resumes | generation, suggestions, approval, export |
| /skills | gap and recommendations |
| /interviews | interview sessions and evaluations |
| /applications | tracker CRUD, filters and analytics |

## 3. Core Endpoints

### Authentication

- POST `/auth/register`
- POST `/auth/login`
- POST `/auth/logout`
- POST `/auth/refresh`
- POST `/auth/verify-email`
- POST `/auth/forgot-password`
- POST `/auth/reset-password`
- GET `/users/me`

### Profile and Resumes

- GET/PUT `/profile`
- PATCH `/profile/{section}`
- POST `/resumes`
- GET `/resumes`
- GET `/resumes/{id}`
- PATCH `/resumes/{id}/extracted`
- DELETE `/resumes/{id}`

### Jobs, Matching and Resume Studio

- POST `/jobs/analyze`
- GET/PATCH `/jobs/{id}`
- POST `/matches`
- GET `/matches/{id}`
- POST `/tailored-resumes`
- PATCH `/tailored-resumes/{id}/suggestions/{suggestionId}`
- POST `/tailored-resumes/{id}/approve`
- POST `/tailored-resumes/{id}/export`

### Other Modules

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
