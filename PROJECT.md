# Project: ControlMap User Registration, Authentication & Organization Hierarchy Assignment

## Architecture
- **Framework & Runtime**: Next.js 16 (App Router) with React 19 and Node.js.
- **Database Layer**: Direct PostgreSQL pool via `pg` (`src/lib/db.ts`). DDL managed in `scripts/init-db.mjs` and model synchronization on startup via `src/instrumentation.ts`. Seed scripts in `scripts/seed.mjs`.
- **Backend Architecture**: Layered Architecture (`DTO/Zod` -> `Route Handler` -> `Controller` -> `Service` -> `Repository` -> `Database Pool`).
- **Security & Authentication**:
  - Password hashing with `bcryptjs` (10 salt rounds).
  - Stateless authentication tokens via `jsonwebtoken` (HS256 JWT, 7-day expiration).
  - Dual transport: Secure HTTP-Only cookie (`auth_token`) + `Authorization: Bearer <token>` header support.
  - Safe user serialization: `password_hash` strictly excluded from API outputs and client DTOs.
- **Frontend Architecture**:
  - Global `AuthContext` + `useAuth` hook providing authenticated user state, loading states, and login/register/logout actions.
  - Reusable UI components conforming to `frontend-development` and `dashboard-ui` design systems (`bg-blue-50` inputs, `bg-purple-700` buttons, brand purple highlights).
  - Interactive `OrganizationTreeSelector` component reusing hierarchy calculation from `src/components/organizations/utils/tree-builder.ts`.
  - Organization-scoped dashboard: defaults to `user.organization_id` if no `orgId` parameter is present in URL, and restricts `TopNavbar` organization selection to `{ user.organization_id } ∪ getDescendantIds(...)`.
- **E2E Testing Architecture**:
  - Independent, opaque-box testing harness covering API, database persistence, hierarchy traversal, and user authentication workflows across 5 rigorous tiers.

---

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| F1 | PostgreSQL Users Schema & Migration | Create `users` table with UUID id, email, password_hash, full_name, organization_id FK to organizations(id), role, status, timestamps, and indexes | M1 | R1, Survey |
| F2 | Model Synchronization & Seed Fixtures | Add `User.ts` model with `User.sync()`, wire into `src/instrumentation.ts`, update `scripts/init-db.mjs` and `scripts/seed.mjs` | M1 | R1, Survey |
| F3 | Password Security Utilities | Implement `hashPassword`, `comparePassword` using `bcryptjs` with 10 salt rounds and constant-time check | M1 | R1, Survey |
| F4 | JWT Token Utilities | Implement `signToken`, `verifyToken`, token extraction from cookies and Authorization headers using `jsonwebtoken` | M1 | R1, Survey |
| F5 | Auth DTOs & Zod Validation | Implement `RegisterRequestDto`, `LoginRequestDto`, `SafeUserDto`, and Zod validation schemas with email trimming/lowercasing and password complexity | M2 | R2, Survey |
| F6 | User Repository & Auth Service | Implement `UserRepository` and `AuthService` handling user persistence, credential verification, and organization lineage resolution | M2 | R2, Survey |
| F7 | POST /api/auth/register Route | Route handler validating inputs, verifying organization existence, hashing password, creating user, setting auth cookie, returning 201/400/404/409 | M2 | R2, Survey |
| F8 | POST /api/auth/login Route | Route handler validating credentials against password hash, generating session JWT, setting auth cookie, returning 200/400/401 | M2 | R2, Survey |
| F9 | GET /api/auth/me Route | Route handler resolving authenticated user, primary organization, ancestor chain, descendants, and accessible organization IDs | M2 | R2, Survey |
| F10 | Centralized Auth API Client Methods | Add `register`, `login`, `getMe`, `logout` methods to `src/lib/api-client.ts` with credential inclusion and typed responses | M3 | R2, R3, Survey |
| F11 | Frontend Auth Context & Hook | Create `src/types/auth.ts`, `src/context/AuthContext.tsx`, and `src/hooks/useAuth.ts` | M3 | R3, Survey |
| F12 | Interactive Organization Tree Selector | Develop `OrganizationTreeSelector.tsx` rendering parent-child hierarchy, depth indentation, collapsible nodes, and single-selection | M3 | R3, Survey |
| F13 | Registration Page & Form | Build `src/app/register/page.tsx` and `RegisterForm.tsx` incorporating tree selector, linking to login, handling validation and submit | M3 | R3, Survey |
| F14 | Login Form & Flow Update | Update `src/components/auth/LoginForm.tsx` to authenticate against `/api/auth/login`, display error alerts, link to register, and redirect to `/dashboard?orgId=<user_org_id>`; remove public `<OrganizationList />` bypass from `src/app/page.tsx` | M3 | R3, Survey |
| F15 | Organization-Scoped Dashboard Access | Restrict or default dashboard metrics, levels, and organization views to user's assigned organization branch; enforce `TopNavbar` filtering and default `orgId` | M4 | R4, Survey |
| F16 | Design System Alignment | Align `TopNavbar` and `Sidebar` tab borders, hover backgrounds, and avatar styling to brand purple tokens | M4 | R3, Survey |
| F17 | Requirement-Driven E2E Test Suite | Build automated test suite covering Tiers 1-4 (Feature Coverage, Boundary Cases, Cross-Feature Pairwise, Real-World Workflows) | E2E | Acceptance Criteria |
| F18 | 100% E2E Pass & Adversarial Hardening | Pass 100% of E2E tests and conduct Tier 5 adversarial hardening (SQL injection, XSS, token tampering, timing attacks) | M5 | Acceptance Criteria |

---

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| E2E | E2E Testing Track | Independent requirement-driven test suite (Tiers 1-4) producing `TEST_READY.md` | none | DONE |
| M1 | Database Schema & Password Security (R1) | PostgreSQL `users` table DDL, migrations, `User.ts` model, `src/instrumentation.ts`, `scripts/init-db.mjs`, `scripts/seed.mjs`, `bcryptjs` hashing, and JWT token utilities (`src/lib/auth.ts`) | none | PLANNED |
| M2 | Authentication API Endpoints (R2) | Zod DTOs (`src/dto/auth.dto.ts`), `UserRepository`, `AuthService`, `AuthController`, and Next.js Route Handlers (`/api/auth/register`, `/api/auth/login`, `/api/auth/me`) | M1 | PLANNED |
| M3 | Frontend Registration & Login UI (R3) | `src/types/auth.ts`, `AuthContext.tsx`, `useAuth.ts`, `OrganizationTreeSelector.tsx`, `RegisterForm.tsx`, `src/app/register/page.tsx`, `LoginForm.tsx` update with redirect to `/dashboard?orgId=<orgId>`, remove public org bypass | M2 | PLANNED |
| M4 | Organization-Scoped Dashboard Access (R4) | Branch scoping in `DashboardContent.tsx`, `TopNavbar.tsx`, default `orgId` resolution, and design system color token refinement | M3 | PLANNED |
| M5 | Final Milestone: 100% E2E Pass & Hardening | Phase 1: Pass 100% of E2E test suite (Tiers 1-4). Phase 2: Tier 5 adversarial coverage hardening with Challengers and Workers. | E2E, M4 | PLANNED |

---

## Interface Contracts

### Auth Service ↔ API Routes
- **`AuthService.register(dto: RegisterRequestDto): Promise<{ user: SafeUser; token: string }>`**
  - Input: `{ email: string, password: string, fullName: string, organizationId: string | number, role?: string }`
  - Output: Safe user object (no password_hash) + signed JWT token string.
  - Errors: 400 Validation, 404 Organization Not Found, 409 Email Already Registered.
- **`AuthService.login(dto: LoginRequestDto): Promise<{ user: SafeUser; token: string; organization: OrganizationSummary }>`**
  - Input: `{ email: string, password: string }`
  - Output: Safe user object + signed JWT token + associated organization details.
  - Errors: 400 Validation, 401 Invalid Credentials.
- **`AuthService.getMe(token: string): Promise<UserMeResponse>`**
  - Input: JWT token string from Cookie or Bearer header.
  - Output: Safe user details, assigned primary organization, ancestor lineage array, descendant sub-branches, accessible organization IDs.
  - Errors: 401 Missing/Expired Token, 404 User Not Found.

### Frontend API Client (`src/lib/api-client.ts`)
- `register(data: RegisterRequestData): Promise<ApiResponse<AuthResponseData>>`
- `login(data: LoginRequestData): Promise<ApiResponse<AuthResponseData>>`
- `getMe(): Promise<ApiResponse<UserMeData>>`
- `logout(): Promise<ApiResponse<void>>`

### Standard Response Envelope
All API endpoints return:
```typescript
{
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  details?: any;
}
```

---

## Code Layout
```
src/
├── app/
│   ├── api/
│   │   └── auth/
│   │       ├── register/route.ts   # POST /api/auth/register
│   │       ├── login/route.ts      # POST /api/auth/login
│   │       └── me/route.ts         # GET /api/auth/me
│   ├── register/
│   │   └── page.tsx                # User Registration Page
│   ├── page.tsx                    # Login Page (root)
│   └── dashboard/
│       ├── page.tsx
│       └── DashboardContent.tsx    # Scoped Dashboard
├── components/
│   ├── auth/
│   │   ├── LoginForm.tsx           # Updated with /api/auth/login
│   │   ├── RegisterForm.tsx        # New Registration Form
│   │   └── OrganizationTreeSelector.tsx # Hierarchical Tree Selector
│   └── layout/
│       ├── TopNavbar.tsx           # Branch-filtered Org Selector
│       └── Sidebar.tsx
├── context/
│   └── AuthContext.tsx             # React Auth State Provider
├── hooks/
│   └── useAuth.ts                  # useAuth hook
├── lib/
│   ├── auth.ts                     # Password Hashing & JWT Utils
│   ├── db.ts                       # PostgreSQL Connection Pool
│   └── api-client.ts               # Centralized API client methods
├── models/
│   ├── User.ts                     # User DB Model & sync()
│   └── Organization.ts
├── repositories/
│   └── user.repository.ts          # SQL Parameterized Queries
├── services/
│   └── auth.service.ts             # Auth Business Logic
├── controllers/
│   └── auth.controller.ts          # Auth Controller
├── dto/
│   └── auth.dto.ts                 # Zod Schemas & TypeScript DTOs
└── types/
    └── auth.ts                     # Auth Types & Interfaces
scripts/
├── init-db.mjs                     # DDL Table Definitions
└── seed.mjs                        # Seed Fixtures (Users & Orgs)
__tests__/
└── e2e-auth/                       # E2E Test Suite (Tiers 1-5)
```
