# Components — domain-first

> **Adopted tree, not scaffolded.** `app/components/` is organized by the page
> or feature a component serves, not by atomic size. A component lives with the
> screen that owns it.
>
> Read `../../FRONTEND.md` before adding or moving a component.

## The rule

A new component goes into the folder of the **page that renders it**. If two
pages need it, it belongs either in its own domain folder or in `ui/` when it is
a primitive.

`dashboard/` means *Beranda only*. It is not a bucket for everything the
dashboard imports — that is how planning, account and transaction modals once
ended up there.

## Current tree

| Folder | Serves | Contents |
| --- | --- | --- |
| `accounts/` | Akun page | `CreateAccountModal`, `EditAccountModal`, `SavingsAccountModal` |
| `auth/` | Login / register | `LoginForm`, `RegisterForm` |
| `dashboard/` | Beranda only | `BalanceCard`, `BufferCard`, `MonthlyFlow`, `PendingBanner`, `AdvisorInsight`, `DashboardSkeleton` |
| `drawer/` | Drawer shell + panels | `Drawer`, `DrawerAccountPicker`, `DrawerQuickActions`, `DrawerHistory`, `DrawerNetWorth`, … |
| `layout/` | App shell, every page | `DashboardHeader`, `BottomNav`, `PageHeader`, `PageAction` |
| `pending/` | Notifikasi masuk | `NotificationRow` |
| `planning/` | Dana page | `PlanningBudgets`, `PlanningFunds`, `PlanningGoals`, `PlanningCategories`, `PlanningCrudModal`, `AllocateModal` |
| `transactions/` | Transaksi | `ManualTransactionModal`, `EditTransactionModal`, `TransferModal` |
| `ui/` | Shared primitives | `modals/BaseModal`, `modals/ConfirmModal`, `modals/ToastModal` |

## Rules

- One component per file; PascalCase filenames; scoped styles in the same file.
- Import with the alias and extension: `~/components/layout/PageHeader.vue`.
  Auto-import works too (folder names become prefixes), but an explicit import
  survives a file move and tells the reader where the component lives.
- Page chrome is not re-implemented per page. Titles use `PageHeader`, header
  actions use `PageAction`.
- Cross-page primitives belong in `ui/`.
- `app/layouts/` and `app/pages/` are framework-owned; do not mirror them
  inside `components/`.
- Tests for components live in `app/utils/tests/components/`, never here.

## Why this changed

Before the 2026-12 reorganisation, `dashboard/` held `planning/*`, the account
modals, the transaction modals and the drawer panels — 27 files, only 6 of
which Beranda actually used. The drawer shell also had its panels one level
deep inside `dashboard/drawer/`, so the drawer domain was split across two
places. Tests sat beside the components they tested, and one lived inside
`app/pages/`.

That is the slop this tree prevents: when a folder's meaning is "everything",
nobody can tell where a new file belongs.
