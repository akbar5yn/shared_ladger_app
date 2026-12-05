# Skill Audit Report

Last audited: 2026-12-05 · by: project-gate / project-skill-audit

## Summary

- Installed: 51 (project: 2 · global: 42 · bundled: 7)
- Allowed: 36 (3 always-on + 33) · Excluded/disabled: 15 (all enforced in `.commandcode/settings.json`) · Unknown (not in policy): 0
- Load failures: 0 (both prior global issues fixed 2026-12-05: `agent-architect` frontmatter repaired; duplicate `unslop` junction replaced with a real install)
- Verdict: clean — enforcement strengthened this run (deny rules added), policy corrected (`unslop` now classified Allowed, stale `tdd`/`migrate-to-shoehorn` notes fixed), and the deploy pipeline now has a quality gate.

## Findings

| Skill | Scope | Status | Note |
| --- | --- | --- | --- |
| project-gate | user | allowed | Always on — foundation gate |
| project-skill-audit | project | allowed | Always on — refreshes this report |
| frontend-guide | project | allowed | Always on — read-first gate |
| code-review | user | allowed | Pre-merge review |
| codebase-design | user | allowed | Deep modules for services/composables |
| diagnosing-bugs | user | allowed | Hard-bug diagnosis loop |
| domain-modeling | user | allowed | Glossary / ADR |
| improve-codebase-architecture | user | allowed | Layer deepening |
| modern-web-guidance | user | allowed | HTML/CSS/client-JS first step (Vue+Tailwind) |
| design | bundled | allowed | Visual/a11y SPA work |
| agent-browser | bundled | allowed | Browser verification of SPA flows |
| unslop | user | allowed | Visual polish — mandated by frontend-guide |
| prototype | user | allowed | Throwaway prototype |
| tdd | user | allowed | Test-first (Vitest configured — `bun run test`) |
| pr | user | allowed | PR bodies |
| research | user | allowed | Primary-source research |
| grilling | user | allowed | Stress-test plans |
| writing-for-agents | user | allowed | Maintain AGENTS.md / skills |
| skill-builder | bundled | allowed | Author project skills |
| command-code-knowledge | bundled | allowed | Product/CLI knowledge |
| config | bundled | allowed | Validated settings changes |
| find-skills | user | allowed | Skill discovery |
| to-spec | user | allowed | Conversation → spec |
| to-tickets | user | allowed | Spec → sequential tickets |
| implement | user | allowed | Implement from spec/tickets |
| implement-spec | user | allowed | Implement /to-spec output |
| wayfinder | user | allowed | Multi-session planning |
| chief-of-staff | user | allowed | Long-running goal |
| handoff | user | allowed | Handoff document |
| retro | user | allowed | Session retrospective |
| triage | user | allowed | Issue/PR state machine |
| to-questionnaire | user | allowed | Decision → questionnaire |
| wizard | user | allowed | Interactive bash wizard |
| teach | user | allowed | Teach in-workspace |
| wait-what | user | allowed | Re-pitch last message |
| loop | bundled | allowed | Interval task re-run |
| scaffold-exercises | user | excluded | Exercise trees — enforced |
| migrate-to-shoehorn | user | excluded | Shoehorn not adopted; Vitest exists — enforced |
| setup-ts-deep-modules | user | excluded | dependency-cruiser unused — enforced |
| setup-matt-pocock-skills | user | excluded | Conflicts with governance — enforced |
| git-guardrails-claude-code | user | excluded | Claude hooks, not Command Code — enforced |
| writing-fragments | user | excluded | Prose, not code — enforced |
| writing-shape | user | excluded | Prose, not code — enforced |
| writing-beats | user | excluded | Prose, not code — enforced |
| ask-matt | user | excluded | Router redundant — enforced |
| claude-handoff | user | excluded | `handoff` covers it — enforced |
| grill-me | user | excluded | `grilling` is canonical — enforced |
| grill-with-docs | user | excluded | `grilling` is canonical — enforced |
| loop-me | user | excluded | `grilling` + `to-spec` cover it — enforced |
| setup-pre-commit | user | excluded | Husky + lint-staged already configured — enforced |
| mod-builder | bundled | excluded | No mods here — enforced |
| agent-architect | user | allowed | Fixed 2026-12-05 — frontmatter repaired, loads cleanly |
| unslop | user | allowed | Fixed 2026-12-05 — duplicate junction replaced with real install |

## Actions taken / recommended

**Applied this run (approved plan, Phases 2–3 + 5):**

- `.commandcode/settings.json`: added 4 `permissions.deny` rules (`git push --force`, `git reset --hard`, `git clean -*`, `Edit(.git/**)`); existing 15 `disabledSkills` unchanged and still synced with the Excluded table.
- `.github/workflows/frontend_deploy.yml`: new `quality` job (bun install --frozen-lockfile → `bun run test` → `vue-tsc --noEmit` → `eslint app`, all green on baseline verified 2026-12-05); `deploy_frontend` now declares `needs: quality`, so a red test/typecheck/lint blocks the production deploy; `appleboy/ssh-action` pinned `@master` → `@v1.2.5` (supply-chain fix).
- `skill-policy.md` corrections: `unslop` → Allowed (frontend-guide mandates it); `tdd` note fixed (Vitest **is** configured); `migrate-to-shoehorn` note fixed (test suite exists); added "Catalog note" (`disable-model-invocation` — workflow-suite skills are installed but hidden from the model catalog, not unknown) and "Resolved load issues" (global fixes applied).
- `project-skill-audit/SKILL.md` updated with step 7 (byte-identical cross-copy check); hash verified `12dcf225…` matching root and API copies.

**Applied 2026-12-05 (global fixes, approved):** `agent-architect` frontmatter repaired (`name` + quoted `description`); duplicate `unslop` junction replaced with a real 17-file install from the official repo (github.com/heydamir/unslop) — `cmdc skills list --debug` now reports 0 skipped.

**Operational note (M5, documented not changed):** `ai-reviewer.ts` stays fail-open (Ollama down → silent pass) — acceptable only because the CI quality job now gates deploys independently.

## Next audit

Run `/skill:project-skill-audit` after installing, removing, or updating skills, or after editing `skill-policy.md`.
