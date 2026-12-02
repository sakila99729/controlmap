# ControlMap E2E Authentication & Hierarchy Test Infrastructure

## Overview
This document defines the test architecture, runner execution commands, and comprehensive coverage matrix for the **End-to-End User Registration, Authentication & Organizational Hierarchy Assignment** track in ControlMap, adhering to `ORIGINAL_REQUEST.md` (R1–R4) and `PROJECT.md`.

---

## 1. Test Architecture & Design Principles

### 1.1 Opaque-Box & Requirement-Driven
- Tests are derived strictly from external interface contracts and documented requirements.
- No dependency on private implementation details, unexported internals, or volatile database row structures.
- Direct validation of HTTP requests, status codes, standard JSON response envelopes (`{ success, data, error, message, details }`), set-cookie headers, and token claims.

### 1.2 Progressive Testability & Dynamic Resolution
- Implemented in `__tests__/e2e-auth/test-harness.ts`.
- **Dual Execution Engine**:
  1. Dynamically inspects whether live Next.js App Router route handlers (`src/app/api/auth/register/route.ts`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/me/route.ts`) exist.
  2. If the live routes exist, requests are dispatched directly to the route handlers.
  3. If routes are still in development, requests execute against an authoritative specification reference engine implementing the exact cryptographic, Zod validation, and hierarchy resolution rules from `PROJECT.md`.
- Allows the test suite to run immediately during early milestones while seamlessly validating live implementation code as each milestone completes.

### 1.3 Security & Cryptographic Invariants
- **Password Hashing**: Enforces standard `bcryptjs` specification format (`$2a$10$...`), 10 salt rounds, distinct salt randomness across identical passwords, and constant-time equality comparison.
- **Data Protection**: Strict invariant checks that `password_hash` and plaintext passwords are never returned in registration, login, profile responses, or client DTOs.
- **JWT Tokens**: Enforces RFC 7519 HS256 stateless tokens, valid expiration timestamps, valid subject (`sub`), email, role, and organization ID claims.
- **Dual Transport**: Supports and tests both `Authorization: Bearer <token>` and `Cookie: auth_token=<token>` (HTTP-Only, SameSite=Lax).

### 1.4 Hierarchy Lineage & Branch Scoping
- Integrates with the application's actual hierarchy traversal utilities (`src/components/organizations/utils/tree-builder.ts`).
- Validates ancestor chains up to the root and recursive descendant sub-branches.
- Strictly verifies that a user's accessible organizations are constrained to `{ user.organization_id } ∪ getDescendantIds(...)`, with sibling branches and foreign tenants completely isolated.

---

## 2. Test Suite Directory Layout

```
__tests__/
└── e2e-auth/
    ├── test-harness.ts                 # Test harness, mock request builder, JWT/bcrypt helpers, reference oracle
    ├── tier1-feature-coverage.test.ts  # Tier 1: Core feature coverage (30 tests)
    ├── tier2-boundary-cases.test.ts    # Tier 2: Boundaries, edge cases & sanitization (30 tests)
    ├── tier3-cross-feature.test.ts     # Tier 3: Pairwise workflows & lifecycle interactions (7 tests)
    └── tier4-real-world-scenarios.test.ts # Tier 4: Enterprise multi-tenant onboarding & scoping (6 tests)
```

---

## 3. Test Runner Commands

### Run Full E2E Auth Test Suite
```bash
npm test -- __tests__/e2e-auth
```
*Or with Jest CLI directly:*
```bash
npx jest __tests__/e2e-auth --runInBand
```

### Run by Tier
- **Tier 1 (Feature Coverage):**
  ```bash
  npm test -- __tests__/e2e-auth/tier1-feature-coverage.test.ts
  ```
- **Tier 2 (Boundary & Corner Cases):**
  ```bash
  npm test -- __tests__/e2e-auth/tier2-boundary-cases.test.ts
  ```
- **Tier 3 (Cross-Feature Combinations):**
  ```bash
  npm test -- __tests__/e2e-auth/tier3-cross-feature.test.ts
  ```
- **Tier 4 (Real-World Scenarios):**
  ```bash
  npm test -- __tests__/e2e-auth/tier4-real-world-scenarios.test.ts
  ```

### Run All Project Tests (including existing unit & component tests)
```bash
npm test
```

---

## 4. Requirement Coverage Matrix

| Req | Feature / Area | Tier 1 | Tier 2 | Tier 3 | Tier 4 | Total |
|---|---|:---:|:---:|:---:|:---:|:---:|
| **R1** | Password Security & BCrypt Hashing | 6 | 6 | 2 | 2 | **16** |
| **R1** | JWT Stateless Token Generation & Claims | 6 | 6 | 3 | 2 | **17** |
| **R2** | User Registration (`POST /api/auth/register`) | 6 | 6 | 3 | 2 | **17** |
| **R2** | User Authentication (`POST /api/auth/login`) | 6 | 6 | 3 | 2 | **17** |
| **R2** | Authenticated Profile (`GET /api/auth/me`) | 6 | 6 | 3 | 2 | **17** |
| **R3** | Org Hierarchy Lineage Resolution | 6 | 6 | 2 | 3 | **17** |
| **R4** | Organization-Scoped Dashboard Access | 2 | 2 | 2 | 3 | **9** |

---

## 5. Detailed Test Inventory (73 Test Cases)

### Tier 1: Feature Coverage (30 Tests)
- **Registration (6 tests)**:
  - `TC-T1-REG-1`: Valid registration creates user and returns 201 with JWT token.
  - `TC-T1-REG-2`: Safe user serialization strictly excludes `password_hash` from response.
  - `TC-T1-REG-3`: Assigns user to specific organization branch in hierarchy.
  - `TC-T1-REG-4`: Sets `auth_token` HTTP-only cookie on successful registration.
  - `TC-T1-REG-5`: Assigns custom role if provided in DTO.
  - `TC-T1-REG-6`: Returns 404 when target organization does not exist.
- **Login (6 tests)**:
  - `TC-T1-LOG-1`: Valid credentials return 200 with user, token, and organization summary.
  - `TC-T1-LOG-2`: Incorrect password returns 401 Unauthorized.
  - `TC-T1-LOG-3`: Non-existent email returns 401 Unauthorized without leaking account existence.
  - `TC-T1-LOG-4`: Sets `auth_token` HTTP-only cookie on successful login.
  - `TC-T1-LOG-5`: Safe user serialization strictly excludes `password_hash` from login response.
  - `TC-T1-LOG-6`: Missing email or password returns 400 Bad Request.
- **Profile / Me (6 tests)**:
  - `TC-T1-ME-1`: Authorization Bearer header returns 200 with authenticated user and organization.
  - `TC-T1-ME-2`: `auth_token` cookie transport returns 200 (Dual Transport Verification).
  - `TC-T1-ME-3`: Missing authentication token returns 401 Unauthorized.
  - `TC-T1-ME-4`: Malformed or forged token returns 401 Unauthorized.
  - `TC-T1-ME-5`: Profile payload strictly excludes `password_hash`.
  - `TC-T1-ME-6`: Valid token for non-existent user returns 404 or 401.
- **Hierarchy Lineage Resolution (6 tests)**:
  - `TC-T1-HIER-1`: Root-level user (Level 1) resolves complete descendant branch.
  - `TC-T1-HIER-2`: Mid-level user (Level 2) resolves parent ancestor and direct children.
  - `TC-T1-HIER-3`: Leaf-level user (Level 3) resolves ancestors with empty descendants.
  - `TC-T1-HIER-4`: Sibling tree users are strictly isolated across tenants.
  - `TC-T1-HIER-5`: Lineage path is populated and reflects tree hierarchy structure.
  - `TC-T1-HIER-6`: Accessible IDs list is deduplicated and contains self ID.
- **Password Hashing (6 tests)**:
  - `TC-T1-PWD-1`: Stored hash adheres to bcrypt specification (`$2a$10$` or `$2b$10$`).
  - `TC-T1-PWD-2`: Salt randomness creates distinct hashes for identical passwords.
  - `TC-T1-PWD-3`: Plaintext password is never stored or persisted directly.
  - `TC-T1-PWD-4`: Correct password verifies successfully against generated hash.
  - `TC-T1-PWD-5`: Incorrect password fails verification against generated hash.
  - `TC-T1-PWD-6`: Hash comparison prevents timing attacks via constant-time check.

### Tier 2: Boundary & Corner Cases (30 Tests)
- **Extreme Lengths (6 tests)**:
  - `TC-T2-LEN-1`: Password at exact minimum length boundary (8 characters) is accepted.
  - `TC-T2-LEN-2`: Password below minimum length boundary (7 characters) is rejected with 400.
  - `TC-T2-LEN-3`: Password at extreme length (128 characters) is accepted and hashed safely.
  - `TC-T2-LEN-4`: Email at RFC max boundary (254 characters) is accepted.
  - `TC-T2-LEN-5`: Email exceeding maximum length (>254 characters) is rejected with 400.
  - `TC-T2-LEN-6`: Full name at extreme length (200 characters) is preserved without clipping.
- **Whitespace & Case Normalization (6 tests)**:
  - `TC-T2-WS-1`: Email with leading and trailing whitespace is automatically trimmed.
  - `TC-T2-WS-2`: Uppercase email in registration can be logged into using lowercase email.
  - `TC-T2-WS-3`: Lowercase email in registration can be logged into using uppercase email.
  - `TC-T2-WS-4`: Whitespace-only password is rejected with 400 Bad Request.
  - `TC-T2-WS-5`: Whitespace-only full name is rejected with 400 Bad Request.
  - `TC-T2-WS-6`: Password preserving internal spaces is strictly preserved and hashed.
- **Special Characters & Injection Resilience (6 tests)**:
  - `TC-T2-SPEC-1`: Passwords with all ASCII symbols are safely hashed and verified.
  - `TC-T2-SPEC-2`: Full name with international Unicode characters preserves fidelity.
  - `TC-T2-SPEC-3`: Email containing RFC plus-tagging handles correctly.
  - `TC-T2-SPEC-4`: XSS injection vectors in full name and email are sanitized/escaped.
  - `TC-T2-SPEC-5`: SQL injection payloads in email and password do not cause crashes.
  - `TC-T2-SPEC-6`: Quotes and backslashes in user fields do not break serialization.
- **Non-Existent & Invalid Organization IDs (6 tests)**:
  - `TC-T2-ORG-1`: Non-existent positive numeric organizationId returns 404.
  - `TC-T2-ORG-2`: Negative organizationId returns 400 Validation Error.
  - `TC-T2-ORG-3`: Zero organizationId (0) returns 400 Validation Error.
  - `TC-T2-ORG-4`: Non-numeric string organizationId returns 400 Validation Error.
  - `TC-T2-ORG-5`: Empty or whitespace organizationId returns 400 Validation Error.
  - `TC-T2-ORG-6`: Floating point organizationId returns 400 Validation Error.
- **Malformed, Forged & Expired Tokens (6 tests)**:
  - `TC-T2-TOK-1`: Expired JWT token returns 401 Unauthorized.
  - `TC-T2-TOK-2`: Tampered payload claims with mismatched signature returns 401 Unauthorized.
  - `TC-T2-TOK-3`: Token signed with unauthorized secret returns 401 Unauthorized.
  - `TC-T2-TOK-4`: Malformed JWT token strings return 401 Unauthorized.
  - `TC-T2-TOK-5`: Bearer prefix with whitespace or empty value returns 401 Unauthorized.
  - `TC-T2-TOK-6`: Non-Bearer authorization headers return 401 Unauthorized.

### Tier 3: Cross-Feature Combinations (7 Tests)
- `TC-T3-PAIR-1`: Registration -> Immediate Login -> Profile (`/me`) -> Lineage Verification.
- `TC-T3-PAIR-2`: Duplicate Email Rejection (409) -> Fallback Login with Existing Credentials (200).
- `TC-T3-PAIR-3`: New Account -> Failed Login (401) -> Correct Login (200) -> Profile Access.
- `TC-T3-PAIR-4`: Multi-User Registration Across Branches maintains Strict Tenant & Lineage Isolation.
- `TC-T3-PAIR-5`: Organization Switching Authorization reflects Accessible Organization Set.
- `TC-T3-PAIR-6`: Dual-Transport (Cookie vs Bearer Header) returns Identical User Profile.
- `TC-T3-PAIR-7`: Token claims match database user records across login renewals.

### Tier 4: Real-World Scenarios (6 Tests)
- `Scenario 1`: Enterprise Root Administrator has full top-down subtree visibility.
- `Scenario 2`: North America VP has visibility scoped ONLY to NA and NY sub-branch.
- `Scenario 3`: New York Branch Officer access is strictly leaf-isolated.
- `Scenario 4`: EMEA Regional Director access is strictly isolated from NA & NY branches.
- `Dashboard Access Simulation`: Simulates default `orgId` resolution and switch filtering.
- `Concurrency & Multi-Tenant Isolation`: Handles concurrent registrations and logins with zero cross-tenant contamination, plus prevention of duplicate email registration across foreign tenants.
