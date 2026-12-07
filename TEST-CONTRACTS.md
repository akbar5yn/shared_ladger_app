# Test contracts — what every test file guards

One row per test file. **Read the row before changing the behaviour it guards.**

This file exists because the same class of mistake kept happening: a change
looked correct in isolation, broke a contract that was never written down, and
the only trace of the previous decision was a test nobody read.

## How to use this file

1. **Before editing**, find the row for the area you are touching. Read the
   contract and the "jangan diubah karena" column. That column is the reason a
   wrong-looking line is correct.
2. **Before changing a test**, check which bug row in `BUG-HISTORY.md` it guards.
   If the change makes that bug possible again, you are breaking a fix, not
   improving a test.
3. **When adding a test file**, add its row here in the same commit, with the
   invariant and the failure it prevents.
4. **When a contract changes on purpose**, update both this file **and**
   `BUG-HISTORY.md`, and say why in the commit body.

## Format

| Column | Meaning |
| --- | --- |
| File | Path under `app/utils/tests/` |
| Guards | The invariant, in one sentence |
| Jangan diubah karena | Why the code looks this way — the reason to preserve |
| Bug | Row in `BUG-HISTORY.md`, if any |

## Library contracts (`lib/`)

| File | Guards | Jangan diubah karena | Bug |
| --- | --- | --- | --- |
| `lib/amount` | Digits survive formatting; thousands separators are idempotent; empty stays empty (not `0`). | Input is a string, never a number. `parseAmount('')` returning `0` is what made "set balance to 0" impossible (bug 19) — emptiness must stay distinguishable. | 19 |
| `lib/transaction-time` | Event time comes from the notification, never from "now"; manual transactions use now for today and 12:00 for past dates. | Reading only one key name lost the real time (bug 4), and appending `T12:00:00` to a date input stamped everything at noon (bug 5). | 4, 5 |
| `lib/spend-ratio` | Ratio divides expenses by **income**, not by balance, and is never clamped. | Dividing by remaining balance produced a misleading 100% (bug 6). Clamping hides overspending instead of showing it. | 6 |
| `lib/period` | Calendar bounds are Jakarta-local, not UTC. | `getUTCMonth()` read 1 December 00:00–06:59 WIB as November (bug 25). The backend uses the same boundaries; both must agree. | 25 |
| `lib/categories` | One source for label and icon; no duplicate labels or icons; every icon exists in heroicons. | Metadata used to live in six files with contradictory values (bug 27), and one icon did not exist in the set at all. | 27 |
| `lib/styles` | No project `@keyframes` collides with a Tailwind name; spinner utilities still exist. | A duplicate `spin` from `login_style.css` won on order, so the loading icon never rotated (bug 23). | 23 |
| `lib/app-env` | Debug tooling is off only in a production build. | `NUXT_PUBLIC_APP_ENV` is the single source; re-deriving from `NODE_ENV` disagrees between SSR and client. | — |
| `lib/format-helper` | Date and time format as id-ID, date without time, time without date. | Locale is fixed so output is stable across devices. | — |
| `lib/bankAppOptions` | The Add-Account modal mirrors installed apps; account matching never matches a fragment shorter than 3 chars. | A 2-char match made "bc" hit "bca" (bug 15 follow-up). `hasAccount` must not change when a link is released. | 15 |
| `lib/notification-sources` | Package identity is the raw package, matched exactly (or with a `.` flavour suffix), never `contains`. | `contains("bca")` collapsed `com.bca` and `com.bcadigital.blu` into one source (bug 9, 24). | 9, 24 |
| `lib/notification-allowlist` | The native listener reads its allowlist from storage; no hardcoded bank list; no capture when nothing is linked. | Three hardcoded lists meant "link any app" could never work (bug 14). Capturing everything without consent is not acceptable. | 2, 14 |
| `lib/notification-ingest` | Queue is never cleared on read; items are removed only after the server confirms; the listener must not be a foreground service; a **separate** guard service holds process priority; `POST_NOTIFICATIONS` is requested at launch; the allowlist is synced at boot. | Clearing on read destroyed the only copy when upload failed (bug 52). `startForeground` inside a listener that was never started as a foreground service got it killed on "Clear All" (bug 56). Removing it without replacement lost process priority entirely (bug 58), so `NotificationGuardService` now provides it — **do not move `startForeground` back into the listener, and do not remove the guard service**. `allowed_packages` used to be written only from Settings, so a fresh install captured nothing (bug 58). | 52, 53, 56, 58 |
| `lib/notification-separation` | The Add-Account modal is a mirror of installed apps; creating an account does not write a mapping; **linking is per account**, via the bell on each account card. | Two screens reading one source made them silently change each other (bug 15). A global list in Settings separated "which app" from "which account", so muting one app meant hunting for its account elsewhere (bug 59). Unlink must never delete the account. | 15, 59 |
| `lib/notification-settings` | `catalogApps` = only sources with an account; `unlinkedApps` = catalogue minus linked; picker callbacks are module scope, not `useState`. | Listing everything showed deleted accounts as "not connected" (bug 55). Hiding released sources made re-linking impossible (bug 57). A function in `useState` is dropped by hydration (bug 54). The list itself moved to the Accounts page (bug 59); these helpers remain for the Add-Account modal. | 54, 55, 57, 59 |

## Component contracts (`components/`)

| File | Guards | Jangan diubah karena | Bug |
| --- | --- | --- | --- |
| `components/AllocateModal` | Allocation is edited on the **Accounts** page, one account at a time; the Dana modal is read-only; Living is never editable. | The pick-a-rekening modal moved money between accounts invisibly and made the same cash claimable twice (bug 49, 50). Living is a remainder, not a stored allocation (bug 47). | 47, 49, 50 |
| `components/BalanceCard` | Both figures (protected, spendable) render regardless of account count. | A `v-if="accountCount > 1"` collapsed the card to one sentence with a single account (bug 21). | 21 |
| `components/DashboardHeader` | Header derives its state from whichever element actually scrolls, and re-attaches on route change. | The header lives in the layout (never remounts); the scroller belongs to the page (new node per route) (bug 18). `.dashboard-page` must stay `display:flex; flex-direction:column; height:100%` (bug 7). | 7, 18 |
| `components/TransferModal` | Picker popup sits above the modal overlay (z-460, below toast 600); save is disabled for same-account and empty/zero amounts. | A portalled `USelect` without z-index was visible but unclickable under the `z-440` overlay (bug 8). | 8 |
| `components/EditAccountModal` | Balance may be set to 0; delete is always available and reports how many transactions go with it. | `value > 0` blocked zero balances (bug 19). Blocking deletion left orphaned history (bug 16). | 16, 19 |
| `components/CreateAccountModal` | One form, two entry points; failures are shown, not swallowed; device is re-queried on open. | Swallowing every error and clearing the name field made "create" look broken (bug 22). | 20, 22 |
| `components/PlanningFunds` | Living has no target and no lock toggle, and is listed first. | Living is spendable money measured by time, not a savings goal (bug 38, 48). | 38, 48 |
| `components/PlanningCrudModal` | Budget period follows the month on screen, not the wall clock; Living has no amount/date field. | `currentMonthBounds()` used the wall clock, so adding a budget while viewing November created a December one (bug 33). | 33, 34, 35 |
| `components/PlanningBudgets` | Period label comes from `budgets/usage`, bars render for every row, delete is available. | Two period sources in one component disagreed (bug 26). | 26, 30, 31, 32, 36 |
| `components/AccountNotificationBell` | One bell per account card: lit when at least one source links to that account, slashed when none. Tapping opens a sheet, it does not toggle directly. An app already pointing at another account cannot be taken over silently. | Notification linking used to be a global list on the Settings page, so "which app" and "which account" were separate decisions — muting one app meant finding its account elsewhere (bug 59). A one-tap toggle would drop a link by accident. | 59 |

## Rules for a new test file

1. Put the contract in the header comment: **what breaks if this changes**.
2. Assert on the contract, not on formatting. A test that fails when someone
   renames a variable teaches nothing about the bug.
3. If the test would pass with the fix removed, it guards nothing. Remove the
   fix, watch it fail, restore it — `FRONTEND.md` §5.
4. Add the row above before opening the PR, not after.
