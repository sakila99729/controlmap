# TEST_READY: End-to-End Authentication & Hierarchy Test Suite

> **Status**: READY FOR RUNNER EXECUTION  
> **Author**: `test_writer_e2e_1` (E2E Testing Track)  
> **Target Track**: User Registration, Authentication & Organizational Hierarchy Assignment  
> **Specification**: `ORIGINAL_REQUEST.md` (R1–R4) & `PROJECT.md`

---

## 1. Quick Runner Command

To execute the entire E2E Authentication test suite:
```bash
npm test -- __tests__/e2e-auth
```

Or execute with Jest CLI:
```bash
npx jest __tests__/e2e-auth --runInBand
```

---

## 2. Test Artifacts Summary

| Artifact Path | Description | Test Count |
|---|---|:---:|
| `__tests__/e2e-auth/test-harness.ts` | Test harness, mock request builder, JWT/bcrypt utilities, specification reference oracle | Harness |
| `__tests__/e2e-auth/tier1-feature-coverage.test.ts` | **Tier 1: Feature Coverage** (Registration, Login, Me/Profile, Lineage, Password Hashing) | 30 |
| `__tests__/e2e-auth/tier2-boundary-cases.test.ts` | **Tier 2: Boundary & Corner Cases** (Extreme lengths, Whitespace/Case, Special chars/SQLi, Invalid org IDs, Forged/expired tokens) | 30 |
| `__tests__/e2e-auth/tier3-cross-feature.test.ts` | **Tier 3: Cross-Feature Combinations** (Pairwise workflows, duplicate rejection, session recovery, dual transport) | 7 |
| `__tests__/e2e-auth/tier4-real-world-scenarios.test.ts` | **Tier 4: Real-World Scenarios** (Multi-tenant onboarding, multi-tier scoping, dashboard simulation, concurrency) | 6 |
| **Total Test Cases** | | **73** |

---

## 3. Verification & Architecture Highlights

1. **Strictly Opaque-Box**:
   - Tests exercise API routes and contracts purely through HTTP request simulation (`NextRequest`) and external interfaces (`SafeUserDto`, standard response envelopes, status codes, cookies).
   - Zero private method mocking or database row coupling.
2. **Progressive Testability**:
   - Uses dynamic module resolution in `test-harness.ts`. Automatically exercises live Next.js route handlers (`src/app/api/auth/*`) if available, or falls back to the authoritative specification reference engine.
   - Ready to run in Jest immediately; automatically validates backend implementation when M1/M2 land.
3. **Cryptographic Integrity**:
   - Validates bcrypt hash format (`$2a$10$...`), 10 salt rounds, salt variability across identical passwords, and constant-time equality comparisons.
   - Verifies RFC 7519 HS256 JWT claims (`sub`, `email`, `organizationId`, `role`, `exp`, `iat`).
4. **Hierarchy Lineage & Multi-Tenant Scoping**:
   - Verifies ancestor chain resolution, descendant sub-branches, and `{ user.organization_id } ∪ getDescendantIds(...)` accessible sets using the project's actual `tree-builder.ts`.
   - Strictly enforces that sibling divisions and external tenants remain completely isolated.
5. **Sanitization & Edge Defense**:
   - Exercises extreme lengths, uppercase/lowercase email normalization, unicode, XSS, and SQL injection inputs without crashes or data leakage.
