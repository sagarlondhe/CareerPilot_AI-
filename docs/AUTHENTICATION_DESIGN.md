# Authentication Design

## Scope and architecture

Phase 2 provides registration, login, logout, logout-all, refresh, current-user lookup, authentication middleware and minimal role/permission middleware. Email verification, password recovery, account editing and product modules remain out of scope.

The API uses the existing ESM/Express/Mongoose/Zod stack. Auth routes validate inputs and call thin controllers; controllers call the auth service; the service applies credential and session policy through the auth repository and models. Errors flow through the existing centralized API error handler. The browser uses RTK Query and Redux state for the sanitized current user and in-memory CSRF token.

## Passwords and users

Passwords are hashed with Argon2id (19 MiB memory, two iterations, one lane). Hashes are excluded from normal User queries and serialization. Login returns the same 401 code/message for unknown email, incorrect password and inactive accounts. An Argon2id dummy verification is performed for an unknown account to reduce timing differences.

Registration allows only `name`, `email` and `password`; email is trimmed/lower-cased and the role is set server-side to `candidate`. MongoDB's unique normalized email index is the final duplicate constraint. Responses expose only user ID, name, email, role, active state and creation time.

## Access tokens and refresh sessions

The access credential is an HS256 JWT with a 10-minute default expiry, configured issuer and audience, and only `sub` (user ID), `sid` (session ID), and standard JWT time claims. Verification explicitly permits HS256 only. Authentication checks the referenced, unexpired, unrevoked RefreshSession and active User on every protected request, so logout revocation is immediate for API authorization.

Refresh credentials are random 256-bit opaque secrets formatted as session ID plus secret. MongoDB stores only an HMAC-SHA-256 hash of the secret. The session document retains the active hash and hashes of previously rotated secrets, with a configurable maximum of 1,000 rotations per session. A conditional single-document update atomically changes the active hash and records the old one; reuse of any recorded old credential revokes that session. At the rotation cap, the session is revoked rather than allowing an unbounded token-history array. There is no multi-document transaction requirement, so this works with the standalone MongoDB deployment used in development. Concurrent use of the same refresh credential is treated as replay: one request may rotate and a concurrent stale request revokes that session. Session expiry is absolute (30 days by default); application checks enforce expiry, while a MongoDB TTL index only performs eventual cleanup.

Logout revokes the presented current or previously issued credential's session and clears cookies. Logout-all revokes all active sessions for the authenticated user. All user/session ownership comes from the authenticated principal, not request-supplied IDs.

## Cookie and CSRF transport

| Cookie | HttpOnly | Path | Purpose |
|---|---|---|---|
| `cp_access` | Yes | `/api/v1` | Short-lived access JWT |
| `cp_refresh` | Yes | `/api/v1/auth` | Rotating refresh credential |
| `cp_csrf` | No | `/api/v1` | Signed double-submit CSRF value |

Cookies are host-only unless `COOKIE_DOMAIN` is explicitly configured. `COOKIE_SECURE`, `COOKIE_SAME_SITE` and domain are configurable. Production requires Secure cookies and HTTPS; `SameSite=None` is rejected unless Secure is true.

`GET /api/v1/auth/csrf` sets and returns a signed CSRF value. Every state-changing auth request (including register/login) sends that value in `X-CSRF-Token`. The API verifies its HMAC, constant-time equality with the CSRF cookie, and an exact allowed Origin (or same-origin Referer fallback). This protects cookie-setting login/register operations as well as authenticated mutations. Safe GET requests do not require a CSRF header. The CSRF value is held only in client memory; it is not an authentication credential.

Credentialed CORS accepts only the configured `CLIENT_URL`; wildcard origins are not used. Vite proxies `/api` to the local API. For a separate frontend/API origin, set `VITE_API_BASE_URL` to the API's `/api/v1` URL at client build time and set `CLIENT_URL` to the exact frontend origin on the API. A cross-site production deployment must use HTTPS and `SameSite=None; Secure`, configure the exact frontend origin, and retain the CSRF checks. Browser auth tokens are never written to localStorage or sessionStorage.

## Rate limits and proxy trust

Registration, login and refresh have independent limits. Production uses the existing Redis deployment as a shared rate-limit store; non-production uses the built-in in-memory store. `TRUST_PROXY_HOPS` must match the actual trusted reverse-proxy topology. The API does not trust arbitrary forwarded IP headers. Redis is required by production auth rate limiting.

## Configuration and local setup

Copy `.env.example` to `.env` and start MongoDB/Redis using `docker compose up -d`. The API workspace scripts load the root `.env` under Node 22. Production secrets must be independently generated; for example:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Generate separate values for `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` and `CSRF_SECRET`; do not use the example values in production. Production startup rejects those placeholders and requires secure cookies and an HTTPS `CLIENT_URL`.

| Variable | Purpose | Default |
|---|---|---|
| `ACCESS_TOKEN_SECRET` | HS256 access-token signing key | Development-only placeholder |
| `REFRESH_TOKEN_SECRET` | HMAC key for refresh-secret hashes | Development-only placeholder |
| `CSRF_SECRET` | HMAC key for signed double-submit CSRF tokens | Development-only placeholder |
| `ACCESS_TOKEN_TTL` | Access JWT and cookie lifetime | `10m` |
| `REFRESH_SESSION_TTL_DAYS` | Absolute refresh session lifetime | `30` |
| `MAX_REFRESH_ROTATIONS` | Maximum rotations before session revocation | `1000` |
| `JWT_ISSUER`, `JWT_AUDIENCE` | Required JWT claims | `careerpilot-api`, `careerpilot-client` |
| `COOKIE_SECURE`, `COOKIE_SAME_SITE`, `COOKIE_DOMAIN` | Cookie transport attributes | `false`, `lax`, unset (dev only) |
| `CLIENT_URL` | Exact allowed browser origin | `http://localhost:5173` |
| `VITE_API_BASE_URL` | Client API URL, set at build time for cross-origin deployments | `/api/v1` |
| `AUTH_RATE_LIMIT_WINDOW_MS` | Auth rate-limit interval | `900000` |
| `AUTH_REGISTER_LIMIT`, `AUTH_LOGIN_LIMIT`, `AUTH_REFRESH_LIMIT` | Per-IP auth request limits per interval | `5`, `10`, `30` |
| `TRUST_PROXY_HOPS` | Number of explicitly trusted proxy hops | `0` |

## Limitations and security decisions

- Session rotation history grows to a configured cap; reaching the cap revokes the session and requires login again.
- A concurrent legitimate refresh and stale retry can revoke the session. Clients must avoid parallel refreshes; the RTK Query base query shares a single in-flight refresh.
- In-memory rate limiting is suitable only for local/test single-process operation. Production uses Redis.
- Email verification and password reset are deliberately not implemented in Phase 2.
- Administrative roles are only a foundation; no admin UI or privileged business operations are provided.
