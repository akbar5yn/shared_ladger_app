# Skill Audit Report

Last audited: 2026-11-27 · by: project-gate / project-skill-audit

## Summary

- Installed: 49 (project: 1 · global: 41 · bundled: 7)
- Allowed: 34 (2 always-on + 32 allowed) · Excluded: 15 (all enforced in `disabledSkills`) · Unknown (not in policy): 0
- Load failures: 0
- Verdict: clean — every installed skill is classified, and every exclusion is enforced

## Findings

| Skill | Scope | Status | Note |
| --- | --- | --- | --- |
| project-gate | user | allowed | Always on — foundation gate |
| project-skill-audit | project | allowed | Always on — created by this gate run |
| code-review | user | allowed | Pre-merge review |
| codebase-design | user | allowed | Module design for services/composables |
| diagnosing-bugs | user | allowed | Hard-bug diagnosis loop |
| domain-modeling | user | allowed | Ledger glossary / ADR |
| improve-codebase-architecture | user | allowed | Layering improvements |
| modern-web-guidance | user | allowed | Mandatory for HTML/CSS/client JS |
| find-skills | user | allowed | Skill discovery |
| grilling | user | allowed | Stress-test plans (canonical interview form) |
| pr | user | allowed | PR bodies |
| prototype | user | allowed | Throwaway prototypes |
| research | user | allowed | Primary-source research |
| tdd | user | allowed | Test-first; Vitest configured (`bun run test`) |
| writing-for-agents | user | allowed | Maintain AGENTS.md / skills |
| to-spec | user | allowed | Conversation → written spec |
| to-tickets | user | allowed | Plan → sequential tickets |
| implement | user | allowed | Implement from spec/tickets |
| implement-spec | user | allowed | Implement output of /to-spec + /to-tickets |
| wayfinder | user | allowed | Multi-session planning |
| chief-of-staff | user | allowed | Long-running goal in one session |
| handoff | user | allowed | Conversation handoff document |
| retro | user | allowed | Session retrospective |
| triage | user | allowed | Issue/PR state machine |
| to-questionnaire | user | allowed | Decision → questionnaire |
| wizard | user | allowed | Interactive bash setup wizard |
| teach | user | allowed | In-workspace concept teaching |
| wait-what | user | allowed | Re-pitch last message |
| agent-browser | bundled | allowed | Browser verification of SPA flows |
| command-code-knowledge | bundled | allowed | Product/CLI knowledge |
| config | bundled | allowed | Validated settings changes |
| design | bundled | allowed | Visual/UX/a11y work |
| skill-builder | bundled | allowed | Author project skills |
| loop | bundled | allowed | Interval task re-run |
| scaffold-exercises | user | excluded | Exercise trees — no such content |
| migrate-to-shoehorn | user | excluded | Test assertions — no test suite |
| setup-ts-deep-modules | user | excluded | dependency-cruiser — not used |
| setup-matt-pocock-skills | user | excluded | Conflicts with this governance |
| git-guardrails-claude-code | user | excluded | Claude Code hooks, not Command Code |
| writing-fragments | user | excluded | Prose work, not code |
| writing-shape | user | excluded | Prose work, not code |
| writing-beats | user | excluded | Prose work, not code |
| ask-matt | user | excluded | Skill router — redundant with policy + find-skills |
| claude-handoff | user | excluded | Claude-specific; `handoff` covers this |
| grill-me | user | excluded | Interview variant; `grilling` is canonical |
| grill-with-docs | user | excluded | Interview variant; `grilling` is canonical |
| loop-me | user | excluded | Spec-grilling variant; covered by grilling + to-spec |
| setup-pre-commit | user | excluded | Redundant — Husky + lint-staged already set up |
| mod-builder | bundled | excluded | Builds Command Code mods — none here |

## Actions taken / recommended

**Applied this session (user approved):**

- Added `disabledSkills` (15 skills) to `.commandcode/settings.json` so exclusions are enforced, not just documented.
- Classified all 21 previously-unknown skills in `skill-policy.md`: 14 → Allowed, 7 → Excluded.
- Caught and fixed two consistency errors before finalizing: `implement` was both allowed and disabled (removed from `disabledSkills` — it is core dev workflow), and `loop-me` was excluded in policy but not enforced (added).

**Recommended next:**

- `tdd` is now backed by a real runner: Vitest is configured (`vitest.config.ts`, `bun run test`). Add tests alongside new pure logic in `app/utils` and `app/services`.
- Re-check after `cap sync` / dependency changes; unrelated to skills but part of the same health pass.

## Next audit

Run `/skill:project-skill-audit` after installing, removing, or updating skills, or after editing `skill-policy.md`.
