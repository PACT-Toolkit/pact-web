# AGENTS.md

Agent and AI-assistant guidance for PACT Web. For human onboarding, see [README.md](README.md).

> This file is the canonical source. `CLAUDE.md` is a symlink to it.

## Commands

```bash
# Development
pnpm run dev:mock       # Start dev server with MSW mocked data (most common)
pnpm run dev            # Start dev server against real backend

# Testing
pnpm run test           # Run unit tests (Vitest)
pnpm run test:watch     # Run unit tests in watch mode
pnpm run pw:open        # Open Playwright E2E UI
pnpm run pw:run         # Run E2E tests headless

# Linting & type-checking
pnpm run lint           # TypeScript check + ESLint (run both before committing)
pnpm run lint:typescript
pnpm run lint:eslint

# Code generation
pnpm api:update         # Fetch swagger specs + regenerate all REST hooks
pnpm rest:codegen       # Regenerate REST hooks only
```

To run a single Vitest test file: `vitest run src/app/my_feature/test/my_test.test.ts`

---

## Skills

Skills live in `.agents/skills/`. Each tool accesses them via its own symlink (e.g. `.cursor/skills/`, `.claude/skills/`).

When creating new skills, **always create them in `.agents/skills/{skill-name}/SKILL.md`**.

Available skills:

- `gitmoji` - pick the right gitmoji for a commit and write the subject in this repo's style (emoji + lowercase imperative); use when crafting commit messages
- `grill-me` - interview the user about an upcoming task until the spec is unambiguous; produces a confirmed plan, then stops (does not implement). Trigger with `/grill-me`
- `linear-plan` - scope and break down a feature into Linear tasks (planning, ticket creation, project setup)
- `next-best-practices` - Next.js conventions: file/route layout, RSC boundaries, data patterns, async APIs, metadata, error handling, route handlers, image/font optimization, bundling
- `pact-component-naming` - one component per file, feature-prefix naming (`TestLab*`, `Audit*`, etc.), sub-folder prefix concatenation, file-name ↔ export-name parity. Use when creating or renaming any component in pact-web.
- `pact-domain-layer` - what goes in `domain/` vs `ui/types.ts`: API payload types, business records, inference helpers, and domain constants belong in `domain/`; visual-state types stay in `ui/types.ts`. Use when adding any new type, helper, or constant to a feature.
- `pact-dev-mock` - how `pnpm run dev` and `pnpm run dev:mock` are separated: `isMock()` helper, MSW browser + Node bootstrap (`instrumentation.ts`), auto-login short-circuit, persona switching, OAuth bypass, `getApiBaseUrl()`, handler hygiene test. Use when touching auth, server-side fetch, mock plumbing, or anything env-conditional.
- `pact-mock-data` - per-feature mock layer conventions: `MockRepository<T>` + central `db`, `mock/data` vs `mock/handlers` split, feature-named files (`{feature}.ts` not `index.ts` in both directories), instantiator + `createXMockData(db)` seeder, `MSW_PACT_BASE` constant for proxy-routed handlers (`*/api/pact/...`), stateless data constants for read-only mock data, and glob-only handler URL patterns. Use when scaffolding a new feature mock, wiring a new MSW endpoint, or choosing between `*/v1/...` and `MSW_PACT_BASE` prefixes.
- `playwright-best-practices` - Playwright testing across E2E, component, API, visual, a11y, security, perf, Electron, and extensions; flaky-fix, POM, CI/CD, mocking, auth, tags
- `shadcn` - add, search, fix, style, and compose shadcn/ui components; registries, presets, project context, usage examples
- `swr-best-practices` - SWR for data fetching, mutations, revalidation, error handling, caching, subscriptions, middleware, Next.js integration
- `pact-react-patterns` - SWR-first data fetching (never fetch in `useEffect`), optimistic updates via SWR, derived state over `useEffect` sync, polling via `refreshInterval`. Use when writing or reviewing any component that fetches data or has effects.
- `pact-web-e2e-verification` - how to launch pact-web and drive it end-to-end for verification: `dev:mock` vs `dev` vs `dev:real`, the port it serves on, mock-mode auto-login and persona switching (as verified live), the E2E verification checklist, and the two Playwright setups available for automation. Use before opening any pact-web PR.
- `tailwind-design-system` - build scalable design systems with Tailwind CSS v4: design tokens, component libraries, responsive patterns
- `typescript-advanced-types` - generics, conditional types, mapped types, template literals, utility types
- `vercel-react-best-practices` - React/Next.js performance guidelines from Vercel Engineering: components, data fetching, bundle optimization
- `web-design-guidelines` - review UI code against the Web Interface Guidelines (a11y, UX, design polish)
- `writing-e2e-tests` - write Playwright E2E tests using standard APIs (no custom helpers); for `*.spec.ts` files
- `writing-unit-tests` - write Vitest unit tests using standard APIs (no custom helpers); for `*.test.ts` files

> Skills are kept in sync across tools by symlinking - `.cursor/skills` and `.claude/skills` both point at `.agents/skills`. To list what is actually installed locally, run `ls .agents/skills`.

---

## Rules

Coding rules (`*.mdc` files read by Cursor and Claude Code) live in `.agents/rules/` - that is the only copy to edit.
Cursor and Claude Code each require their own real directory (`.cursor/rules/`, `.claude/rules/`), so `pnpm run rules:sync` (`scripts/sync-rule-files.mjs`) mirrors `.agents/rules/` into both.
CI runs the same script and fails the build if the mirrors drift from the canonical copy ("Check mirrored rule files are in sync" in `.github/workflows/ci.yml`).

---

## Architecture

PACT Web is a Next.js 16 app (React 19) using **pnpm** as the package manager.

### Module Hierarchy (ESLint-enforced)

`eslint-plugin-boundaries` classifies every file under `src/` and the root
`app/` router into one of seven element types and enforces the allow-matrix
below (`boundaries/dependencies` in `eslint.config.mjs`).
`boundaries/no-unknown-files` additionally errors on any file that doesn't
match one of these element patterns or the ignore list, so new top-level
folders must be classified explicitly, not left to fall through silently.

| Type         | Location                    | Notes                                                                                                     |
| ------------ | --------------------------- | --------------------------------------------------------------------------------------------------------- |
| `router`     | `app/**` (repo root)        | The Next.js app router - route segments, layouts, route handlers. Distinct from the `feature` type below. |
| `feature`    | `src/app/{feature}/**`      | One instance per feature slice; captures `feature` so same-feature imports can be expressed generically.  |
| `components` | `src/components/**`         | Shared UI kit and sidebar composition, including `src/components/ui`.                                     |
| `framework`  | `src/framework/{module}/**` | Cross-cutting infrastructure (auth, http, msw, swr, theme, motion, hooks, helpers).                       |
| `lib`        | `src/lib/**`                | Framework-agnostic leaf utilities with no feature or UI knowledge.                                        |
| `codegen`    | `src/__codegen__/**`        | Orval/buf-generated REST, proto, and JSON-Schema clients. Never edit by hand.                             |
| `mocks`      | `mocks/**` (repo root)      | Central MSW wiring that aggregates each feature's `mock/` modules for `dev:mock`.                         |

| From         | Can import                                                                  |
| ------------ | --------------------------------------------------------------------------- |
| `router`     | `router`, `feature`, `components`, `framework`, `lib`                       |
| `feature`    | the same feature only, `components`, `framework`, `lib`, `codegen`, `mocks` |
| `components` | `components`, `lib`, `framework`, `codegen`                                 |
| `framework`  | `framework`, `components`, `lib`, `codegen`, `mocks`                        |
| `lib`        | `lib` only                                                                  |
| `mocks`      | `mocks`, `feature`, `codegen`, `framework`                                  |
| `codegen`    | nothing (leaf)                                                              |

**Same-feature rule:** a file in `src/app/audit/**` may import from anywhere
else in `src/app/audit/**`, but not from `src/app/policy/**` - each feature is
its own boundary.
Cross-feature imports are disallowed by default.

**Grandfathered cross-feature imports (tracked debt):** seven
cross-feature import pairs pre-date this enforcement and are explicitly
allow-listed rather than broken:

- `consensus`, `dashboard`, `filter` → `audit` - each of these three
  features imports something from the `audit` slice unrelated to the shared
  decision vocabulary (`ConsensusRawPayloadToggle`'s `prettyPayload`,
  filter's `audit_decision_stats_access`, dashboard's `AuditRow` /
  `AuditDecisionInsights` / `audit_decision_stats_access`). `classifier` and
  `redactor` used to be in this list too, for the shared decision-vocabulary
  types (`DecisionPayload` and friends) - that vocabulary has been promoted
  to `src/lib/decisions`, which every feature may import
  unconditionally, so those two pairs are gone from this closed list.
- `dashboard` → `benchmark`, `dashboard` → `test_lab`
- `test_lab` → `gateway`, `test_lab` → `redactor`

Do not add new cross-feature imports beyond this closed list.
If two features need to share code, extract it into `components`, `lib`, or
a headless module - do not add another feature-to-feature edge.

**Framework → mocks:** `src/framework/msw/msw_provider.tsx` dynamically
imports the root `mocks/` entrypoint to bootstrap MSW in `dev:mock` mode
(guarded by `isMock()`, dynamic so mocks stay out of the production bundle).
This is the one `framework → mocks` edge and is allowed explicitly; do not
add a second one without equally strong justification.

**Tests are exempt.** `**/*.test.*`, `**/*.spec.*`, and `src/test/**` are in
`boundaries/ignore`, so unit and e2e-support files may cross any boundary
freely (fixtures, cross-feature test helpers, etc.).

### Path Aliases

Always use the `@/` alias for absolute imports (maps to repo root).
Example: `import { foo } from '@/src/app/feature/domain/foo'`

---

## Feature Folder Structure

Every feature lives in `src/app/{feature_name}/`:

```
src/app/{feature}/
├── domain/                  # Business logic - headless (see pact-domain-layer skill)
│   ├── *_validation_schema.ts
│   └── use_*.ts             # React hooks without JSX are allowed here
├── mock/                    # MSW mocking
│   ├── data/                # Mock data factories
│   └── handlers/            # MSW request handlers
├── test/                    # E2E tests (Playwright) & unit tests (Vitest) - canonical test-folder name
│   └── *.spec.ts / *.test.ts
├── ui/                      # React components
│   └── {sub_feature}/       # Nested by sub-feature
└── index.ts                 # Barrel exports (public API)
```

There is no per-feature `data/` or `__codegen__/` folder - generated REST hooks live centrally in `src/__codegen__/rest/{service}/` (see "Data Layer" below), not inside individual feature folders.

`test/` is the canonical test-folder name for both Playwright specs and Vitest unit tests.

`{feature_name}` is snake_case because it also names a TypeScript module and the eslint boundaries `feature` capture. The router segment for a feature (`app/{route}/`) uses kebab-case instead, per URL convention - `test_lab`'s route is `/test-lab`. These two names are expected to differ for any multi-word feature; `test_lab` is the one existing example: renaming its folder to kebab-case would also require updating the boundaries matrix in `eslint.config.mjs`, the grandfathered import list in this file and the Playwright `testDir` globs, so the two names deliberately differ.

---

## Data Layer

- **REST:** Hooks generated by Orval into `src/__codegen__/rest/{service}/`. Uses SWR. Import from there - never edit generated files.

### Adding a new REST service

1. Create `schema/{service}/services.config.json`:

   ```json
   {
     "repo": "{github-repo-name}",
     "path": "/api/swagger.yaml",
     "branch": "master",
     "production": false
   }
   ```

   Where `repo` is the repo name in the [PACT-Toolkit](https://github.com/PACT-Toolkit) GitHub org.

   **`production` flag** marks whether the service's generated client ships in production builds:
   - `false` (default) - excluded from production client builds. Safe while the backend service is still in early development or the schema isn't stable.
   - `true` - included in production client builds. Set this once the service is stable.

   This flag no longer affects `pnpm api:update`'s failure behaviour: a fetch failure for **any** configured service - `production: true` or `false` - fails the whole run. Every failing service is named individually (with its unreachable repo/path/branch), all failures are reported together, then the process exits non-zero. A silently stale vendored spec is worse than a loud CI failure, so there is no "safe to skip" mode.

   Flip to `true` when the service ships to production.

2. Run `pnpm api:update` - downloads `swagger.yaml` from GitHub and generates hooks in `src/__codegen__/rest/{service}/`.

**Requires** `GITHUB_TOKEN` (or `GIT_TOKEN`) in env with read access to the PACT-Toolkit GitHub org.

**Schema folder naming:** The folder name is used verbatim as the proxy path segment - `/api/pact/{folder-name}/...` - so it must match the **backend URL path**. Confirm the correct name via the swagger `basePath` or a real network request.

**Generated files are committed** - after running `api:update`, commit both `schema/{service}/swagger.yaml` and the updated `src/__codegen__/rest/{service}/`.

### Vendored non-OpenAPI contracts (JSON Schema)

Some backend contracts are not REST/OpenAPI-shaped - e.g. the `pact.decisions`
Kafka payload, whose canonical shape is a JSON Schema (draft 2020-12) file in
pact-contracts (`decisions/pact.decisions.schema.json`). These use
`schema/{name}/services.config.json` with a `files` array (each entry a
`path` + `schemaFile` pair) so `pnpm api:update` vendors the raw files
(instead of `swagger.yaml`) without pulling them into the orval/swagger2openapi
REST pipeline. One `services.config.json` may vendor more than one file from
the same repo, as `pact-decisions` does for its schema and its companion
benign-label vocabulary:

```json
{
  "repo": "pact-contracts",
  "branch": "master",
  "production": false,
  "files": [
    {
      "path": "/decisions/pact.decisions.schema.json",
      "schemaFile": "pact.decisions.schema.json"
    },
    {
      "path": "/decisions/benign_labels.json",
      "schemaFile": "benign_labels.json"
    }
  ]
}
```

Types are generated from the vendored file by `pnpm schema:codegen`
(json-schema-to-typescript) into `src/__codegen__/schema/{name}/` - never edit
that output by hand. `pnpm api:update` runs `schema:codegen` after downloading,
so the vendored schema and its generated types are always regenerated
together. CI regenerates from the committed vendored schema file (no network
access) and fails the build on any diff, catching the case where the schema
file changed but the generated types weren't regenerated. It does not
independently re-fetch from pact-contracts in CI - that only happens locally via
`pnpm api:update`, same as every other vendored spec in `schema/`.

---

## Conventions

### Naming

| Type         | Convention                     | Example                 |
| ------------ | ------------------------------ | ----------------------- |
| Components   | PascalCase with feature prefix | `PolicyDetailSideSheet` |
| Hook files   | snake*case with `use*` prefix  | `use_get_policy.ts`     |
| Hook exports | camelCase                      | `useGetPolicy`          |
| Test files   | snake_case with `.spec.ts`     | `policy_detail.spec.ts` |

Use `uuidv4()` from the `uuid` package for all UUID generation. Import as: `import { v4 as uuidv4 } from 'uuid'`.

### Comments

Code carries no comments.
Only tool directives (`eslint-disable`, `@ts-expect-error`, `'use client'`) and generated files keep them.
Put the reasoning in names, tests, the commit message, the PR body or the docs instead.

### Styling

Use **Tailwind CSS** utility classes for all styling. Avoid inline styles and CSS modules unless Tailwind cannot express the style.

### UI Components

Use **shadcn/ui** for all UI components. Components live in `src/components/ui/` and are owned by the project - edit them freely to match product requirements.

Use Radix primitives directly for anything shadcn/ui does not cover.

---

## Worktrees

- **Naming:** `../pact-web-{identifier}` (e.g., `../pact-web-pact-123`)
- **After creating:** run `pnpm install` and `pnpm run msw:init` in the new worktree
- **Parallel Playwright:** Set `PLAYWRIGHT_PORT=<unique-port>` (e.g., `PLAYWRIGHT_PORT=3001 pnpm pw:run`) to avoid port conflicts when running E2E tests in multiple worktrees simultaneously

---

## Gotchas

- **Never edit** `__codegen__/` directories - regenerate with `pnpm rest:codegen`
- Always use `@/` alias for absolute imports - ESLint boundaries will fail on incorrect cross-module imports
- **Never replace `<>` fragments** with wrapper elements (e.g., `<div>`) - grid and flex layouts depend on direct child relationships, and adding a wrapper breaks them
- After cloning or creating a worktree, run `pnpm run msw:init` once to initialize the MSW service worker
