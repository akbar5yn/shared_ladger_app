# Frontend — read before changing anything

This file is the reference agents must read **before** editing frontend code. It
exists because the same mistakes kept reappearing: components filed under the
wrong domain, tests scattered next to components, the same bug reintroduced
because nobody knew where the contract was written down.

> Scope: `shared_ladger_app/`. The backend has its own `AGENTS.md`.

## 1. Order of work — do not skip

1. **Read this file.** At minimum sections 3 (structure), 5 (tests) and 7
   (pitfalls).
2. **Read the file you are about to change.** Never propose or apply an edit to
   a file you have not read in this session.
3. **Read the existing test that covers it**, if one exists. Tests are the
   written-down contract for behaviour that is easy to break silently.
4. **Then change code.** Smallest change that solves the problem.

If a change contradicts something written here, say so and update *this file*
in the same commit. Do not silently diverge.

## 2. Product direction

Shared Ledger is a personal-finance app for people whose bank sends
transaction notifications. It separates **protected money** from
**spendable money** and answers one question: how long will this money last
until payday.

Reference documents (read them when the task touches product behaviour):

| Document | Covers |
| --- | --- |
| `LEDGER-THE-MONEY-BUFFER.md` (repo root, one level up) | product vision, calculation rules |
| `AUDIT-MONEY-BUFFER.md` (repo root, one level up) | what was built, decisions, known traps |
| `app/components/README.md` | component layer rules |
| `README.md` | build, environments, deploy |

Character: **calm, exact, quietly reassuring**. Warm paper-and-ink palette
(`app/assets/css/_tokens.css`), one accent (`#f9ab26` brand amber), figures in
tabular numerals. Boring chrome, one rich moment per screen.

## 3. Folder structure — files go in the domain they serve

The rule: **a component lives with the page or feature that owns it.** Not
"everything the dashboard happens to import".

```
app/
  components/
    accounts/       ← Akun page: Create/Edit/Savings modals
    auth/           ← Login and register forms
    dashboard/      ← Beranda only: BalanceCard, BufferCard, MonthlyFlow,
                      PendingBanner, AdvisorInsight, DashboardSkeleton
    drawer/         ← Drawer shell + every drawer panel
    layout/         ← App shell: DashboardHeader, BottomNav, PageHeader,
                      PageAction
    pending/        ← Notifikasi masuk
    planning/       ← Dana page: Planning*, AllocateModal
    transactions/   ← Transaksi: Manual/Edit/Transfer modals
    ui/             ← primitives: modals/BaseModal, ConfirmModal, ToastModal
  utils/
    tests/
      components/   ← tests for .vue files (static source contracts)
      lib/          ← tests for pure logic in app/utils
```

**Do not** put a component used by another page inside `dashboard/`. If you are
about to, it belongs in its own domain folder.

**Do not** create a folder for a single file that belongs to an existing
domain. Growth is fine; one-file folders are not.

### Component imports

Use the `~/components/...` alias, always with the extension:

```ts
import PageHeader from '~/components/layout/PageHeader.vue'
```

Relative imports are fragile: the 2026-12 migration rewrote them and one file
ended up with `~/components/drawer/drawer/DrawerX.vue`. Nuxt auto-imports still
work (folder names become prefixes), but an explicit alias import survives a
move and tells the reader where the file lives.

## 4. Design rules

Full pass-by-pass guidance: the `unslop` skill. The non-negotiables:

- **Tokens only.** Every colour, radius, easing and duration comes from
  `app/assets/css/_tokens.css`. No `slate-*`/`gray-*` Tailwind colours in new
  work; the app is migrating off them.
- **Page chrome is one component.** Page titles use `PageHeader`, page actions
  use `PageAction`. Never hand-roll a header button: that is how Transaksi and
  Akun drifted apart.
- **Weights 400 and 500** (600 only for a primary button or one emphasis).
  No `font-black`, no 700/900 headings.
- **Sentence case.** No `NAVIGATION`-style tracked labels, no trailing periods
  on labels, buttons, subtitles.
- **Figures:** `font-variant-numeric: tabular-nums` via the `.figure` utility,
  one rupiah format everywhere.
- **Icons:** heroicons only, 16/18/20px, colour of the text role. No emoji.
- **Motion:** one easing curve (`--ease`), name the transitioned properties,
  never `transition-all`, never animate `width`/`height`/`top`.
- **No fabricated numbers.** Missing data reads "Belum ada …", never `0` or a
  guessed value.
- Minimum body text 12px, labels 11px only for badges and meta.

### Spacing scale

4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64. Cards use 16–20 padding,
page gutter 16, gap between sections 16, gap inside a group 4–12.

## 5. Tests — location and what to test

- **Location:** `app/utils/tests/{components,lib}/`. Never next to the
  component, never inside `app/components/`.
- **Naming:** `<Subject>.test.ts`, matching the file under test.
- **Every test file is registered in `TEST-CONTRACTS.md`** with the invariant it
  guards and why the code looks the way it does. `bun run check:contracts`
  fails if a file is missing its row or its header comment. Written-down
  contracts are not bureaucracy: a test nobody can interpret is a test nobody
  reads before breaking it.
- **Root path:** use `process.cwd()`, not `../../../` chains. Moving a test
  must not silently make it read the wrong folder (that is exactly what
  happened once).
- **Normalise line endings** when reading source files: the repo is checked out
  with CRLF on Windows, so `.replace(/\r\n/g, '\n')`.
- **Extract logic to test it.** If behaviour lives inside a `.vue` file and is
  worth testing, move the pure part into `app/utils/` and have the component
  call it. `spend-ratio.ts` and `transaction-time.ts` exist for this reason.
- **Prove the test catches the bug:** remove the fix, watch it fail, restore.
  A test that passes both before and after guarantees nothing.
- **Typecheck the tests, not just the app.** `noUncheckedIndexedAccess` is on,
  so `m[1]` from `matchAll` is `string | undefined`. Parse captures through a
  helper that filters undefined once. The root `tsconfig.json` skips test files,
  so only `.nuxt/tsconfig.json` (or `bun run build`) will catch it — see §8.

Currently no DOM test environment (`@vue/test-utils`/`happy-dom`) is installed.
Component tests therefore assert on source text. When adding one, state the
reason in the test header and describe the browser verification steps at the
bottom of the file.

Static tests are slow to read. Keep the assertion on the *contract* (the thing
that breaks), not on formatting.

### Tests cannot prove native behaviour

A source-reading test can prove "the code no longer calls `startForeground`".
It cannot prove "the listener stays connected after Clear All". When a change
touches Android background behaviour, **say in the commit exactly what remains
unverified**, and do not describe it as working.

Removing a platform guard because it "looks wrong" is how a working background
service became a broken one: `startForeground` was correctly removed from the
listener, but nothing replaced the resulting loss of process priority, and no
test could catch that. Before removing a platform mechanism, write down what it
was providing — then decide whether something else must take over.

## 6. Data and API

- Backend is a separate repo, no `/api` route prefix. Base URL comes from
  `NUXT_PUBLIC_API_BASE`, baked at build time.
- **Money is integer rupiah.** Never floats, never formatted strings in a
  payload.
- **Balance is derived, never stored.** It comes from the server
  (`BalanceService`); the client does not compute it.
- Services live in `app/services/*.service.ts` and use `apiFetch`; orchestration
  in `app/composables/useX.ts`. No store or router calls inside services.
- Responses are envelopes `{ success, data }`; unwrap with `unwrap()`.
- When a timestamp matters, send the **event time**, not "now". See the
  notification key mismatch in `app/utils/transaction-time.ts`.

## 7. Pitfalls that already cost us real bugs

Each of these was found from real data, not from reading code.

1. **`<input type="date">` has no time.** Appending `T12:00:00` to every date
   made all manual transactions record at 12:00. Use
   `manualTransactionDate()` — today means now, past dates mean noon.
2. **Android writes `"time"`, the client read `"timestamp"`.** The local queue
   lost the notification's real time, so transactions were stamped with the
   upload/confirm time. Use `notificationTime()`; it reads all three keys.
3. **A `flex: 1 1 auto` child without a flex parent** grows to content height
   and never scrolls. This silently broke header-on-scroll for weeks. If a
   scroll pane seems inert, check that its parent is still `display: flex;
   flex-direction: column; height: 100%`.
4. **`USelect` popups are portalled without a z-index.** Inside a modal with a
   `z-440` overlay the options are visible but unclickable. Pass
   `:ui="{ content: 'z-[460]' }"`.
5. **A single unrenderable component takes the whole page down** with no
   console error. If a page renders blank, bisect by reverting components.
6. **Global CSS overrides Tailwind.** `.text-base { color: black }` once made
   dark-mode figures invisible. Never add a global utility with the same name
   as a Tailwind class.

## 8. Before you finish

Run, from `shared_ladger_app/`:

```bash
bun run test                                    # vitest, must be green
bunx vue-tsc --noEmit -p .nuxt/tsconfig.json    # typecheck, no output = pass
bunx eslint app                                 # lint, no output = pass
bun run build                                   # the only check that matches CI
```

**Use `.nuxt/tsconfig.json`, not the root `tsconfig.json`.** The build
typechecks `app/**` including `app/utils/tests/**`; the root config does not.
That gap once let two type errors in a test file pass locally and fail the
deploy build. If `bun run build` fails while the other checks pass, this is why.

Then verify in a browser when the change is visual: use a real account against
staging (`NUXT_PUBLIC_API_BASE=https://stg-ledger-api.akbarsyn.my.id`) rather
than inventing data, and check both themes.

Do not commit a change that leaves any of the three commands failing.
