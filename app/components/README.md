# Components — Atomic Design

> **Adopted tree, not scaffolded.** This project already organizes `app/components/` **domain-first**
> (`auth/`, `dashboard/`, `ui/`), so the gate documented that mapping instead of creating a parallel
> `atoms/molecules/organisms/templates/` tree. New components go into the domain folder they serve.

## Atomic layer mapping

| Atomic layer | Where it lives here | Examples |
| --- | --- | --- |
| atoms | `app/components/ui/` (leaf, no composition) | buttons, icons, inputs as they are extracted |
| molecules | `app/components/ui/modals/` + small `dashboard/` pieces | `BaseModal.vue`, `ToastModal.vue`, `DashboardNav.vue` |
| organisms | domain folders that compose molecules | `BalanceCard.vue`, `DashboardHeader.vue`, `CreateAccountModal.vue`, `LoginForm.vue` |
| templates | `app/layouts/` (framework-owned) | `default.vue`, `auth.vue`, `empty.vue` |
| pages | `app/pages/` (framework-owned) | `index.vue`, `dashboard/`, `history/`, `auth/`, `debug-log/` |

Dependency direction remains `atoms → molecules → organisms → templates → pages`: a component may
only import from layers to its left.

## Rules

- Import only downward (a layer may only use layers to its left).
- Promote a component to the right layer instead of importing across sibling domains.
- One component per file; PascalCase filenames; keep styles scoped in the same `.vue` file.
- Nuxt auto-imports components by path, so `<DashboardBalanceCard>` resolves from
  `app/components/dashboard/BalanceCard.vue` — keep folder names meaningful, they are part of the API.
- `app/layouts/` and `app/pages/` are framework-owned: do **not** create a `templates/` or `pages/`
  directory inside `app/components/`.
- Cross-cutting UI primitives (modal shell, toast, nav) belong in `app/components/ui/`.

## Domains

| Folder | Serves |
| --- | --- |
| `auth/` | Login and authentication UI |
| `dashboard/` | Balance, overview, drawer, account creation, skeletons |
| `ui/` | Shared primitives and modals reused across domains |
