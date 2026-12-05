# Skill Policy

Source of truth for which skills may be used in this project. Maintained manually; audited by `/skill:project-skill-audit`.

## Always on

| Skill | Scope | Purpose |
| --- | --- | --- |
| project-gate | user (global) | Foundation gate — runs first every session |
| project-skill-audit | project | Refreshes skill-audit-report.md |
| frontend-guide | project | Read `FRONTEND.md` before touching any frontend code |

## Allowed

| Skill | Scope | Purpose |
| --- | --- | --- |
| code-review | user | Review changes against repo standards before merge |
| codebase-design | user | Shape deep modules for `app/services` and `app/composables` |
| diagnosing-bugs | user | Diagnosis loop for hard UI/runtime bugs and regressions |
| domain-modeling | user | Ledger domain glossary and ADRs |
| improve-codebase-architecture | user | Find deepening opportunities in the component/service layers |
| modern-web-guidance | user | Mandatory first step for HTML/CSS/client-side JS work (Vue + Tailwind) |
| design | bundled | Visual, interaction, and accessibility work on the SPA |
| agent-browser | bundled | Drive a real browser to verify SPA flows |
| unslop | user | Visual polish audits — mandated by `frontend-guide` for full visual review |
| prototype | user | Throwaway prototype to answer a UI or state-model question |
| tdd | user | Test-first changes (Vitest configured — `bun run test`) |
| pr | user | Writing PR bodies |
| research | user | Primary-source research captured as a repo Markdown file |
| grilling | user | Stress-test a plan or design decision |
| writing-for-agents | user | Maintain `AGENTS.md` and project skills |
| skill-builder | bundled | Author project-scoped skills |
| command-code-knowledge | bundled | Slash commands, permissions, hooks, CLI options |
| config | bundled | Inspect or change validated Command Code settings |
| find-skills | user | Discover and install additional skills |
| to-spec | user | Turn a conversation into a written spec |
| to-tickets | user | Break a plan or spec into sequential tickets |
| implement | user | Implement a piece of work from a spec or tickets |
| implement-spec | user | Implement the output of `/to-spec` and `/to-tickets` |
| wayfinder | user | Plan work too large for a single agent session |
| chief-of-staff | user | Pursue a long-running goal across one session |
| handoff | user | Compact a conversation into a handoff document |
| retro | user | Retrospective on a coding session |
| triage | user | Move issues and external PRs through a state machine |
| to-questionnaire | user | Turn an unanswerable decision into a questionnaire |
| wizard | user | Generate an interactive bash setup wizard |
| teach | user | Explain a concept or technique in-workspace |
| wait-what | user | Re-pitch the last message when it did not land |
| loop | bundled | Re-run a task on an interval |

## Excluded

| Skill | Reason |
| --- | --- |
| scaffold-exercises | Builds exercise/problem directory trees — no such content here. |
| migrate-to-shoehorn | Migrates test-file type assertions — shoehorn not adopted; Vitest suite exists (`bun run test`). |
| setup-ts-deep-modules | Wires dependency-cruiser package boundaries — not used. |
| setup-matt-pocock-skills | Bootstraps a separate skill set — conflicts with this governance. |
| git-guardrails-claude-code | Claude Code hooks — this project runs Command Code. |
| writing-fragments | Prose exploration — not code work. |
| writing-shape | Prose drafting — not code work. |
| writing-beats | Prose assembly — not code work. |
| ask-matt | Skill router — redundant with the policy above and `find-skills`. |
| claude-handoff | Claude-specific handoff — `handoff` covers this here. |
| grill-me | Interview variant — `grilling` is the canonical form. |
| grill-with-docs | Interview variant — `grilling` is the canonical form. |
| loop-me | Spec-grilling variant — covered by `grilling` + `to-spec`. |
| setup-pre-commit | Redundant — Husky + lint-staged already configured. |
| mod-builder | Builds Command Code mods — this project ships no mods. |

## Catalog note (not policy drift)

`cmd skills list` is authoritative for installation status. Many installed skills carry `disable-model-invocation: true` (the workflow/writing suites: `to-spec`, `to-tickets`, `wayfinder`, `chief-of-staff`, `ask-matt`, `improve-codebase-architecture`, …) and therefore do **not** appear in the model-facing skill catalog. They are installed, not unknown, and remain user-invocable via `/skill:<name>`.

## Resolved load issues (fixed 2026-12-05)

- `agent-architect` frontmatter repaired (`name` + quoted `description` added) — loads cleanly and is invocable via `/skill:agent-architect`.
- Duplicate `unslop` eliminated: the `~/.commandcode` entry was a junction into `~/.agents`; the broken link was replaced with a real directory installed from the official repo (github.com/heydamir/unslop).

## How to update

1. Run `cmdc skills list --debug` (fallback: `cmd skills list --debug`).
2. Edit the Allowed / Excluded tables above.
3. Keep `disabledSkills` in `.commandcode/settings.json` in sync with the Excluded table — the policy documents, the setting enforces.
4. Run `/skill:project-skill-audit` to refresh the report.
