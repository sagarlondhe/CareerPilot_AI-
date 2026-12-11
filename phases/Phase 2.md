# PHASE 2 — Authentication and User Management

Act as a Senior Backend Engineer and Application Security Engineer.

Implement complete authentication and authorization for CareerPilot AI.

## Features

1. User registration.
2. User login.
3. User logout.
4. Current user endpoint.
5. Email verification.
6. Forgot password.
7. Password reset.
8. Refresh session.
9. Session revocation.
10. Account profile retrieval and updates.

## Database

Create appropriate User and Session models.

User:
- name
- email
- passwordHash
- role
- isVerified
- timestamps

Session:
- userId
- hashed refresh token or secure session identifier
- expiresAt
- revokedAt
- device metadata where appropriate

Add appropriate indexes and constraints.

## Security

- Use Argon2id or bcrypt for password hashing.
- Use short-lived access tokens.
- Use rotating refresh tokens.
- Store refresh credentials in HttpOnly, Secure, SameSite cookies.
- Implement CSRF protection where required by the chosen cookie architecture.
- Implement login rate limiting.
- Validate all request bodies.
- Prevent NoSQL injection.
- Avoid exposing password hashes.
- Implement resource-level authorization.
- Never trust userId supplied by the client for ownership.
- Protect authentication endpoints against abuse.

## Frontend

Create:
- Registration page.
- Login page.
- Forgot password page.
- Reset password page.
- Email verification UI.
- Protected routes.
- Authentication state management.
- Logout functionality.

## API

Implement endpoints under /api/v1/auth.

Use consistent response structures and appropriate HTTP status codes.

## Testing

Test:
- Successful registration.
- Duplicate registration.
- Invalid credentials.
- Password validation.
- Session expiration.
- Refresh token rotation.
- Logout and revocation.
- Unauthorized access.
- Cross-user access attempts.
- Rate limiting.

Run tests and report actual results.

Do not implement career profile or resume functionality in this phase.