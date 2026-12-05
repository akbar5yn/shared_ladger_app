---
name: project-skill-audit
description: Audit installed skills in this project against skill-policy.md and refresh skill-audit-report.md. Use after skills are added, removed, or updated, after skill-policy.md changes, or whenever the audit report needs refreshing.
---

# Project Skill Audit

Idempotent procedure — safe to run any time; only `skill-audit-report.md` is written.

1. Run `cmdc skills list --debug` (fallback: `cmd skills list --debug`). Note the project, global, and bundled groups plus any load failures reported by `--debug`.
2. Read `skill-policy.md` at the project root. If it is missing, stop and run `/skill:project-gate` first.
3. Read `disabledSkills` in `.commandcode/settings.json` (if present) — those are enforced exclusions.
4. Classify every installed skill:
   - **allowed** — listed under Always on or Allowed in the policy
   - **excluded** — listed under Excluded (and present in `disabledSkills` if enforcement was added)
   - **unknown** — installed but not in the policy
   - **load-failed** — reported by `--debug`
5. Rewrite `skill-audit-report.md` following the shape of the template in `${COMMANDCODE_SKILL_DIR}/assets/skill-audit-report.template.md` (project-gate's template when available, otherwise keep: date, summary counts, findings table, verdict, actions). Use the project root's own report as the shape when the template path does not resolve.
6. Report to the user: verdict, unknown skills, load failures, and recommended policy edits. For every skill marked Excluded that is not yet in `disabledSkills`, propose the exact JSON addition — that is what makes an irrelevant skill actually unusable rather than merely documented. Do NOT edit `skill-policy.md` or `settings.json` yourself — propose changes and wait for approval.
7. Verify that all copies of this skill (workspace root, `shared-ledger-api/`, `shared_ladger_app/`) are byte-identical (hash them, e.g. `certutil -hashfile <path> SHA256`). If they differ, report which copy drifted and propose re-syncing — do not silently pick a winner.
