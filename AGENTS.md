# Shared Ledger App

## Overview

Nuxt 4 SPA (static preset) with a Capacitor Android shell for a shared-ledger / personal-finance app. · Stack: Nuxt 4 · Vue 3 · TypeScript · Tailwind 4 · Pinia · Capacitor · Package manager: Bun
Commands: build `bun run build` · test `bun run test` (Vitest) · lint `bunx eslint` · dev `bun run dev`

## Skill governance

- `skill-policy.md` — allowed and excluded skills; check it before installing or invoking a skill.
- `skill-audit-report.md` — latest audit result; refresh with `/skill:project-skill-audit`.
- The `project-gate` skill verifies this foundation at session start.

## Read first

Before changing any frontend code, read **`FRONTEND.md`** — it holds the folder
structure, the test location rule, the design tokens, and the list of pitfalls
that already caused real bugs. The `frontend-guide` skill wraps it.

Before changing **behaviour**, read **`BUG-HISTORY.md`**. It records every bug
that has already happened with the guard that prevents it. Any behaviour change
must add a row there plus its guard (a test, or documented manual steps) in the
same commit.

Before changing or deleting a test, read **`TEST-CONTRACTS.md`** — one row per
test file with the invariant it guards and *why the code looks the way it does*.
A line that looks wrong is usually a fix for a real bug; that column says which.

Read the file you are about to edit in full, and the test that covers it, before
proposing a change.

## Mandatory before finishing (not optional)

```
bun run verify
```

Runs `check:contracts` → `test` → `vue-tsc`. It fails if a test file has no
contract row, no header explaining what it guards, or if the contracts file
points at a file that no longer exists. Skipping it is how a previous change
shipped a regression that looked correct in isolation.

Native/Android changes additionally require:

```
cd android && ./gradlew assembleStagingDebug
```

Typing valid Kotlin proves the code compiles, not that Android behaves as
expected. Say plainly in the commit what could **not** be verified without a
device.

## Rules

- Follow the stack's existing patterns; match file layout and naming of neighboring code.
- Service-layer convention is mandatory — see `ai-rules/structure.md`: API calls live in `app/services/*.service.ts` via `apiFetch`, orchestration in `app/composables/useX.ts`, no store/router calls inside services.
- `app/components/` is organized domain-first, one folder per page or feature it serves (`accounts/`, `pending/`, `planning/`, `transactions/`, `drawer/`, `layout/`, `dashboard/`, `ui/`). A component used by another page does **not** belong in `dashboard/`. See `app/components/README.md`.
- Tests live in `app/utils/tests/{components,lib}/`, never next to the component. Use `process.cwd()` for the project root and normalise CRLF when reading sources.
- Page chrome is shared: titles use `PageHeader`, header actions use `PageAction`. Do not hand-roll header buttons.
- Never add `yarn`/`npm`/`pnpm` lockfiles — Bun only.
- `NUXT_PUBLIC_API_BASE` is baked at build time; it cannot be changed after build. Pick the env file with the build script (see Environments below).

## Environments

- `bun run build:staging` → `.env.staging` · `bun run build:prod` → `.env.production` (both via `nuxt build --dotenv`, which beats the auto-loaded `.env`).
- `NUXT_PUBLIC_APP_ENV` decides debug tooling: `production` → **off** (`/debug-log` 404s, `useApiLogger` records nothing, `appLog` native toast disabled, `console.log`/`debugger` stripped via esbuild `pure`/`drop`); anything else → on.
- `app/utils/app-env.ts` is the single source of truth (`isDebugEnabled`, `isProductionBuild`). Import it — never re-derive from `import.meta.env` or `NODE_ENV` elsewhere.
- Android app name and id come from Gradle flavors in `android/app/build.gradle`: `production` (`com.example.app`, "Shared Ledger") and `staging` (`.staging` suffix, "Shared Ledger Staging"). Names live in `android/app/src/<flavor>/res/values/strings.xml` — **not** `resValue` (it collides with `main/strings.xml`).
- Mobile: `bun run mobile:sync:staging` / `bun run mobile:sync:prod`, then `./gradlew assembleStagingDebug` / `assembleProductionDebug`.

## Architecture

- Frontend is SPA-only (`ssr: false`, `nitro.preset: 'static'`), so `nuxt build` emits `.output/public` only — no Nitro server. Production serves it via `scripts/serve-static.mjs`.
- Backend is a separate NestJS repo with no global route prefix, so API base URLs carry **no** `/api` segment.
- Realtime uses Socket.IO against the same host; `app/composables/useApiBase.ts` caches the base URL for use outside Nuxt setup context.
