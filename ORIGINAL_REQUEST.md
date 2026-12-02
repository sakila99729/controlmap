# Original User Request

## Initial Request — 2026-09-23T04:23:44Z

# Teamwork Project Prompt

Build a React/Next.js frontend UI for Organizations and Organization Levels, and connect them to the existing backend APIs using `api-client.ts`.

Working directory: c:\Users\sakila\Documents\ControlMap\Frontend
Integrity mode: development

## Requirements

### R1. Hierarchical UI View
Create a Tree/Hierarchical view component to display organizations, visually representing their parent-child relationships (`parent_id`) and organization levels.

### R2. CRUD Integration
Implement Create, Update, and Delete operations within the UI (e.g., via modals or inline forms). These must connect to the backend using the existing `api-client.ts` wrapper.

### R3. Automated Testing
Write automated tests (using React Testing Library, Jest, or Playwright) to verify that the UI correctly fetches and submits data to the API.

## Acceptance Criteria

### UI and Functionality
- [ ] Organizations are visually nested according to their `parent_id`.
- [ ] Users can add, edit, and delete organizations from the UI.
- [ ] API calls are exclusively made through the `api-client.ts` centralized config.

### Verification
- [ ] Automated tests are provided and pass successfully without errors.
- [ ] The build (`npm run build`) completes without type or linting errors.

## Follow-up — 2026-09-23T09:25:27Z

# Teamwork Project Prompt — Draft

> Status: Step 9 — Ready for launch — awaiting user approval
> Goal: Craft prompt → get user approval → delegate to teamwork_preview
> Requested team: [none — teamwork routes from the description]

Add a new field `url_connection_name` to the Organization entity across the entire full-stack application.

Working directory: c:\Users\sakila\Documents\ControlMap\Frontend
Integrity mode: development

## Requirements

### R1. Database & Model Updates
- Add `url_connection_name` (VARCHAR/string, nullable) to the `organizations` database schema.
- Update `src/models/Organization.ts` to include this field in the class properties, constructor, and the `sync()` table creation script.
- Ensure the database initialization/seed scripts are updated if applicable.

### R2. API & Data Layer Updates
- Update the Zod schemas in `src/dto/organization.dto.ts` to accept `url_connection_name`.
- Update `src/repositories/organization.repository.ts` to include the new field in `INSERT` and `UPDATE` SQL queries.
- Ensure `src/lib/api-client.ts` properly passes this field.

### R3. Frontend Types & UI Updates
- Update the frontend types in `src/types/organization.ts` (`Organization`, `CreateOrganizationInput`, `OrganizationFormData`).
- Update `src/components/organizations/OrganizationModal.tsx` to include a text input field for "URL Connection Name" in the form.

### R4. Test Suite Maintenance
- Update any affected unit tests in the `__tests__` directory to accommodate the new field (e.g., `organization.dto.test.ts`).

## Acceptance Criteria

### Implementation completeness
- [ ] The `url_connection_name` field exists in the PostgreSQL `organizations` table.
- [ ] The user can type a URL connection name in the Organization Modal on the frontend.
- [ ] The entered `url_connection_name` successfully saves to the database and can be retrieved via the API.

### Build & Tests
- [ ] `npm test` runs and all tests pass with code 0.
- [ ] `npm run build` completes with zero TypeScript errors.

## Follow-up — 2026-09-23T10:22:42Z

# Teamwork Project Prompt — Draft

> Status: Step 9 — Ready for launch — awaiting user approval
> Goal: Craft prompt → get user approval → delegate to teamwork_preview
> Requested team: [none — teamwork routes from the description]

Integrate the external ScalePad ControlMap API securely via a backend proxy to check the health/connection status of an Organization based on its `url_connection_name`.

Working directory: c:\Users\sakila\Documents\ControlMap\Frontend
Integrity mode: development

## Requirements

### R1. Secure Backend API Proxy
Create a Next.js backend API route (e.g., `/api/organizations/[id]/scalepad-health`) that:
- Retrieves the `url_connection_name` for the given organization ID from the database.
- Makes a server-side HTTP GET request to `https://api.scalepad.com/controlmap/v1/clients/health?filter[client.name]=in:{url_connection_name}`.
- Uses the `SCALEPAD_API_KEY` from environment variables for the `x-api-key` header.
- Returns the connection status/health data (e.g., whether the client was found and connected).

### R2. Frontend Integration
- Update the frontend API client (`src/lib/api-client.ts`) to call this new backend route.
- Update the UI (e.g., `OrganizationsTable` or `OrganizationTreeNode`) to display whether the organization is "Connected" or "Not Connected" based on the response from the API.

## Acceptance Criteria

### API Integration
- [ ] The `x-api-key` is never exposed to the browser or frontend client code.
- [ ] The backend API route successfully formats and sends the correct request to `api.scalepad.com`.
- [ ] If `url_connection_name` is missing or the API returns no client, the system gracefully handles it and reports "Not Connected".

### UI Updates
- [ ] The user can visually see the "Connected" or "Not Connected" status for an organization in the UI.

---
*Next: when approved → delegate via invoke_subagent (see Delegation Protocol)*

## 2026-09-27T08:46:32Z

# Teamwork Project Prompt — Draft

Update the Next.js Dashboard UI to visually display the newly integrated ScalePad data (Compliance Scores, Risk Scores, Framework Breakdowns, and Work Progress) widget by widget for the selected organization.

Use a very large team of agents. (Wait, the user requested "Full team", which maps to the default build team, not the "very large team of agents" used for math proofs. I will just say "Requested team: Full team").

Working directory: c:\Users\sakila\Documents\ControlMap\Frontend
Integrity mode: development

## Requirements

### R1. Backend API Data Integration
Create or update the Next.js API routes (or Server Actions) to fetch data directly from the newly created Postgres tables (`compliance_scores`, `risk_scores`, `organization_frameworks`, etc.) for the currently selected organization.

### R2. Dashboard UI Implementation
Update the Dashboard frontend components to display the fetched ScalePad data. The data should be organized widget by widget (e.g., separate visual sections for Risk, Compliance, Frameworks, and Work Progress). You have the freedom to decide the best layout, chart types, and whether to update existing widgets or create new ones.

## Acceptance Criteria

### API Integration
- [ ] The API successfully fetches data from the new Postgres tables without SQL errors or crashes.
- [ ] The fetched data accurately reflects the schema structure in the database.

### UI Rendering (Agent-as-Judge)
- [ ] An independent agent reviewer confirms that the Dashboard successfully renders the Risk, Compliance, Frameworks, and Work Progress widgets on the screen.
- [ ] The independent reviewer confirms that there are no React runtime errors, blank screens, or overlapping CSS layout issues on the Dashboard.


## Follow-up — 2026-10-08T14:50:28Z

# Teamwork Project Prompt — Draft

> Status: Ready for launch — awaiting user approval
> Goal: Craft prompt → get user approval → delegate to teamwork_preview
> Requested team: Full team

Implement end-to-end user registration and authentication with organizational hierarchy assignment in ControlMap, allowing users to register with secure password hashing, select their assigned organization/branch from the hierarchy tree, and securely authenticate to access their organization-scoped dashboard.

Working directory: c:/Users/sakila/Documents/ControlMap/Frontend
Integrity mode: benchmark

## Requirements

### R1. Backend Database Schema & Password Security
Create PostgreSQL tables and migrations for users (`users` table with `id`, `email`, `password_hash`, `full_name`, `organization_id`, `role`, `status`, `created_at`, `updated_at`) with foreign key linkage to `organizations(id)`. Implement secure password hashing using `bcryptjs` and session/JWT authentication token generation and verification.

### R2. Authentication API Endpoints
Implement robust Next.js API routes with Zod DTO validation:
- `POST /api/auth/register`: Validates user inputs, confirms organization exists, hashes password, inserts user, and returns auth response.
- `POST /api/auth/login`: Validates credentials against password hash, generates session/JWT token, and returns user data with associated organization details.
- `GET /api/auth/me`: Resolves the currently authenticated user and their assigned organization hierarchy branch.

### R3. Frontend Registration & Login UI with Organization Tree Selector
Develop a registration form linked from the login page allowing users to provide their credentials and select their organization from an interactive hierarchy selector (respecting parent-child tree levels). Update the existing login form to authenticate against `/api/auth/login` and automatically redirect to `/dashboard?orgId=<user_org_id>`.

### R4. Organization-Scoped Dashboard Access
Ensure the authenticated user's session restricts or defaults dashboard metrics, levels, and organization views to their assigned organization branch within the hierarchy.

## Acceptance Criteria

### API & Data Persistence
- [ ] User registration endpoint stores password hashes safely (no plaintext passwords) and correctly associates the selected `organization_id`.
- [ ] Login endpoint validates correct and incorrect credentials, returning appropriate HTTP status codes (200 on success, 401 on invalid credentials, 400 on validation failure).
- [ ] Authenticated user profile endpoint correctly resolves user details and organization lineage.

### UI & Flow Verification (Agent-as-Judge)
- [ ] An independent reviewer confirms that the registration UI allows selecting organizations from the hierarchy without layout or dropdown issues.
- [ ] An independent reviewer confirms successful registration transitions to login, and login redirects to the dashboard with the user's assigned organization selected.

### Build & Code Health
- [ ] Next.js production build (`npm run build`) succeeds with zero TypeScript errors and zero linter warnings.
- [ ] Automated integration/unit tests pass covering registration, password hashing verification, and login flows.

---
*Next: when approved → delegate via invoke_subagent (see Delegation Protocol)*

## 2026-10-21T08:23:50Z

# Teamwork Project Prompt — Draft

> Status: Launched
> Goal: Craft prompt → get user approval → delegate to teamwork_preview
> Requested team: Full team

Implement a dedicated `user_roles` database table to manage and assign system roles (Admin, User) to users. Additionally, remove the public registration link from the login page and integrate a "Users" management and registration page directly into the dashboard Sidebar navigation.

Working directory: c:/Users/sakila/Documents/ControlMap/Frontend
Integrity mode: demo

## Requirements

### R1. Dedicated `user_roles` Database Table & Role Assignment
Create a `user_roles` table in PostgreSQL with `id`, `name`, `description`, and `created_at` timestamps. Seed it with two primary roles: `Admin` and `User`. Update the `users` table to link each user to their assigned role via a foreign key reference (`role_id` referencing `user_roles.id`). Ensure existing users are migrated safely to valid roles.

### R2. Remove Public Registration Link from Login
Remove the "Don't have an account? Register" link and section from the login page (`src/components/auth/LoginForm.tsx`). Unauthenticated visitors must only be presented with the login form.

### R3. Dashboard Sidebar "Users" Navigation & Page
Add a new navigation item named **"Users"** with a user-group icon to the dashboard Sidebar (`src/components/layout/Sidebar.tsx`) pointing to `/dashboard/users`. Create the `/dashboard/users` page within the dashboard layout showing:
- A list/table of registered users displaying their Full Name, Email, Organization, and assigned Role from `user_roles`.
- An "Add User" (or Register User) button and form that allows creating a new user with their name, email, password, organization, and role selection dynamically populated from `user_roles`.

### R4. Backend API Endpoints for Roles & User Management
Update or create API routes (`/api/roles`, `/api/users`) to:
- Retrieve available roles from `user_roles`.
- Register/create new users referencing valid `role_id`s from `user_roles`.
- Query user lists including their joined role details from `user_roles`.

## Acceptance Criteria

### Database & APIs
- [ ] `user_roles` table exists in PostgreSQL and contains `Admin` and `User` records.
- [ ] `users` table references `user_roles.id`.
- [ ] Creating a user via API requires and validates a valid role from `user_roles`.
- [ ] `GET /api/roles` returns the list of roles from `user_roles`.

### UI Verification (Agent-as-Judge)
- [ ] An independent reviewer verifies that the login page (`/` or `/login`) has NO "Register" or "Sign up" link.
- [ ] An independent reviewer verifies that the dashboard Sidebar contains a "Users" link that navigates to `/dashboard/users`.
- [ ] An independent reviewer verifies that `/dashboard/users` displays the user list and includes a form/modal to register new users with a role selector.

### Code & Build Health
- [ ] Next.js production build (`npm run build`) completes successfully with zero TypeScript compilation errors.
- [ ] No React hydration mismatches or runtime console errors.
