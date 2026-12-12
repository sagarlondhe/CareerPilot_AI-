# Dependency Security Audit and Remediation

**Audit date:** 2026-12-11  
**Runtime used:** Node.js 22.13.0, npm 11.10.1  
**Scope:** Root npm workspace and the client, server, and worker dependency trees. The Phase 1.1 findings and remediation below are historical baseline; the Phase 2 dependency follow-up is recorded at the end.

## Executive Summary

The initial `npm install` audit reported **29 findings: 4 critical, 2 high, and 23 moderate**. The production-only audit found **3 affected package entries: 2 critical and 1 high**.

After remediation, the full, production-only, client, server, and worker audits each report **0 vulnerabilities**. The server test suite now uses the already-approved Vitest 5 dependency instead of Jest, removing the remaining moderate Jest/glob/minimatch development dependency chain.

## Audit Method

Commands were run from the workspace root:

```powershell
npm audit
npm audit --omit=dev
npm audit --workspace=@careerpilot/client
npm audit --workspace=@careerpilot/server
npm audit --workspace=@careerpilot/worker
```

The JSON output was examined for affected package names, severity, dependency path, vulnerable range, advisories, and `fixAvailable`. `npm ls` confirmed the resolved installed versions. The initial `npm audit fix --dry-run` was non-mutating and proposed no changes. `npm audit fix --force` was not run.

## Original Findings

Initial full workspace audit:

| Scope | Critical | High | Moderate | Total |
|---|---:|---:|---:|---:|
| Root / all workspaces | 4 | 2 | 23 | 29 |
| Client workspace | 2 | 2 | 3 | 7 |
| Server workspace | 2 | 1 | 20 | 23 |
| Worker workspace | 0 | 0 | 0 | 0 |
| Production only (`--omit=dev`) | 2 | 1 | 0 | 3 |

These are npm audit's affected-package totals. Shared transitive dependencies and multiple paths can make workspace figures non-additive.

### Package Classification at Baseline

| Package(s) | Maximum severity | Direct/transitive | Production/development | Notes |
|---|---|---|---|---|
| `mongoose`, `mongodb` | Critical | Mongoose direct in server; MongoDB driver transitive | Production | Resolved driver was MongoDB 6.20.0. Advisories included SRV validation/traffic redirection, timeout-related database reply exposure, and OIDC environment confusion. |
| `zod` | High | Direct in client and server | Production | Memory exhaustion while validating oversized constrained collections. |
| `vitest`, `tinypool` | Critical | Vitest direct; Tinypool transitive | Development | Prototype-pollution/RCE conditions in worker options and Vitest UI server exposure. |
| `@vitest/mocker`, `vite-node`, nested `vite`, `esbuild` | High / moderate | Transitive | Development | Test tooling path traversal, development-server request exposure, and related advisories. The Vite 5.4.21 copies were brought in by the old Vitest tree; direct Vite 6.4.6 was not itself in the vulnerable range. |
| `jest`, `@jest/*`, `babel-jest`, `babel-plugin-istanbul`, `create-jest`, `glob`, `test-exclude`, `minimatch` | Moderate | Jest direct; rest transitive | Development | Test discovery, glob traversal/ignore handling, and minimatch DoS/escaping advisories; later removed with the Jest runner. |
| `nodemon`, nested `minimatch` | Moderate | Nodemon direct; minimatch transitive | Development | Watch-mode dependency path; replaced with Node's built-in watch mode. |

The full initial package list was: `@jest/core`, `@jest/expect`, `@jest/globals`, `@jest/reporters`, `@jest/transform`, `@vitest/mocker`, `babel-jest`, `babel-plugin-istanbul`, `create-jest`, `esbuild`, `glob`, `jest`, `jest-circus`, `jest-cli`, `jest-config`, `jest-resolve-dependencies`, `jest-runner`, `jest-runtime`, `jest-snapshot`, `minimatch`, `mongodb`, `mongoose`, `nodemon`, `test-exclude`, `tinypool`, `vite`, `vite-node`, `vitest`, and `zod`.

### Key Baseline Advisories

- MongoDB driver: [GHSA-qmhq-mh7j-xr7c](https://github.com/advisories/GHSA-qmhq-mh7j-xr7c), [GHSA-77w5-j825-v4qm](https://github.com/advisories/GHSA-77w5-j825-v4qm), [GHSA-c5cf-gf4q-92vj](https://github.com/advisories/GHSA-c5cf-gf4q-92vj).
- Zod: [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).
- Vitest/Tinypool: [GHSA-5xrq-8626-4rwp](https://github.com/advisories/GHSA-5xrq-8626-4rwp), [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9), [GHSA-5gmw-xhrv-c9v3](https://github.com/advisories/GHSA-5gmw-xhrv-c9v3), [GHSA-85c8-ppgw-ccpr](https://github.com/advisories/GHSA-85c8-ppgw-ccpr).
- Vite/launch-editor: [GHSA-587h-7wmj-h5pm](https://github.com/advisories/GHSA-587h-7wmj-h5pm).

## Remediation Applied

| Dependency | Before (resolved) | After (resolved) | Change and rationale |
|---|---|---|---|
| `mongoose` / `mongodb` | Mongoose 8.24.13 / MongoDB driver 6.20.0 | Mongoose 9.13.4 / MongoDB driver 7.9.1 | Mongoose 9.13.4 is the audit-recommended patched release. The MongoDB driver now meets the audited 7.8+/7.9+ fixes, including the production SRV and timeout findings. Mongoose requires Node >=20.19; tested Node 22.13 satisfies this. |
| `zod` | 3.25.76 | 4.6.7 | Updated client and server to the patched major version required by the advisory. Current schema operations and server startup were validated. |
| `vitest` | 2.1.9 | 5.1.2 | Updated to the patched release, removing the vulnerable Tinypool and old nested Vite/Vite Node dependency chain. Vitest 5 supports Node ^22.12 and Vite ^6.4; the installed versions satisfy both. |
| `nodemon` | 3.1.14 | Removed | Replaced the server dev command with Node's built-in `--watch`, eliminating the vulnerable nested minimatch dependency without an override. |
| `jest` test runner | 29.7.0 | Removed | Replaced the backend Jest runner with Vitest 5.1.2, already used by the client. This removes the remaining moderate test-only Jest/glob/minimatch findings and avoids maintaining two test runners. |

The lockfile was regenerated using `npm install`; no dependency resolutions were suppressed or manually edited.

### Runtime Reachability

- **MongoDB/Mongoose:** Actual production runtime dependency. The critical SRV issue was potentially relevant when using MongoDB Atlas `mongodb+srv` URIs, and the resolved vulnerable driver was transitive through Mongoose. Upgraded and verified with the production-only audit and a live local database connection.
- **Zod:** Production dependency, but at the audited baseline the only current call site was environment configuration parsing; no request payload validators were yet implemented. The unsafe constrained-collection scenario was therefore not reached by current business/API inputs, but the library is intended for future request validation. Upgraded rather than relying on limited present reachability.
- **Vitest/Tinypool/Vite/esbuild:** Development/test tooling. The Vitest UI server is not configured or started; tests run through `vitest run`. The old dependency set was still avoided because CI/local tests execute the affected package chain.
- **Jest/glob/minimatch:** Development/test tooling only. These were present in the baseline test runner and are removed from the final dependency tree. Backend tests now run through Vitest.
- **Nodemon/minimatch:** Development-only watch mode; removed.

## Remaining Findings

Final audits:

| Scope | Critical | High | Moderate | Total | Result |
|---|---:|---:|---:|---:|---|
| Root / all workspaces | 0 | 0 | 0 | 0 | Clean |
| Client workspace | 0 | 0 | 0 | 0 | Clean |
| Server workspace | 0 | 0 | 0 | 0 | Clean |
| Worker workspace | 0 | 0 | 0 | 0 | Clean |
| Production only (`npm audit --omit=dev`) | 0 | 0 | 0 | 0 | Clean |

No vulnerable package entries remain in the final npm audit results.

## Compatibility Risks

- Mongoose 9 is a major version upgrade. Current use is limited to `connect`, `disconnect`, `set`, and connection state; server tests, live MongoDB connectivity, and the production Docker image passed.
- Zod 4 is a major upgrade. Existing environment schema and startup validation passed. Future request schemas should be tested for any changed parsing/error-format behavior.
- Vitest 5 is a major upgrade. Node 22.13 and Vite 6.4.6 meet its declared engine and peer requirements; frontend tests passed.
- The backend test runner now uses Vitest 5.1.2, matching the client. Both suites passed under Node 22.13.
- No React, Vite direct, Express, or worker production dependencies required an upgrade. React and Express behavior was unchanged; the client production build and all container builds passed.

## Validation Results

| Check | Result |
|---|---|
| Final `npm install` | Passed; lockfile regenerated and npm reported 0 vulnerabilities. |
| `npm audit` | Passed; 0 vulnerabilities. |
| `npm audit --omit=dev` | Passed; 0 vulnerabilities. |
| `npm audit --workspace=@careerpilot/client` | Passed; 0 vulnerabilities. |
| `npm audit --workspace=@careerpilot/server` | Passed; 0 vulnerabilities. |
| `npm audit --workspace=@careerpilot/worker` | Passed; 0 vulnerabilities. |
| `npm run lint` | Passed. |
| Frontend tests | Passed: 1 test. |
| Backend Vitest/Supertest tests | Passed: 1 test. |
| `npm run build` | Passed; Vite production build completed. |
| Docker image builds | Passed for client, server, and worker Dockerfiles. |
| Docker Compose local services | MongoDB and Redis started successfully. |
| MongoDB connectivity | Passed; `mongosh` admin ping returned `1`. |
| Redis connectivity | Passed; `redis-cli ping` returned `PONG`. |
| Container runtime smoke test | Client returned HTTP 200; API returned HTTP 200 with database healthy; worker startup logged successfully. Audit-only app containers were removed after verification. |

## Changed Files

- Root `package-lock.json`
- `client/package.json`
- `server/package.json`
- `server/src/routes/health.routes.test.js`
- `docs/DEPENDENCY_SECURITY_AUDIT.md` (this report)

The Phase 1.1 audit above was completed before Phase 2. See the follow-up below for authentication dependency changes.

## Phase 2 Dependency Follow-up

The authentication implementation added `argon2` for Argon2id password hashing, `jose` for JWT signing/verification, and `rate-limit-redis` to use the existing Redis dependency for shared production auth limits. Existing Phase 1.1 versions of Mongoose, Zod, Vitest, React, Vite and other dependencies were retained.

After updating the lockfile with `npm install` and then validating a clean install with `npm ci`, the following commands were executed on 2026-12-11:

| Command | Result |
|---|---|
| `npm audit` | 0 vulnerabilities |
| `npm audit --omit=dev` | 0 vulnerabilities |
| `npm audit --workspace=@careerpilot/client` | 0 vulnerabilities |
| `npm audit --workspace=@careerpilot/server` | 0 vulnerabilities |
| `npm audit --workspace=@careerpilot/worker` | 0 vulnerabilities |

These are registry audit results for the lockfile at the time of execution; repeat audits during deployment and dependency updates.
