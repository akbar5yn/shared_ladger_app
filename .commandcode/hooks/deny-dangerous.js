#!/usr/bin/env node
// PreToolUse guard for the shell tool — official hooks.md "block dangerous
// bash" pattern, implemented in Node for Windows/Git-Bash portability (no jq).
// Reads one JSON payload on stdin, emits a deny decision for dangerous
// commands, exits 0 with empty stdout ("no opinion") for everything else.
"use strict";

let raw = "";
process.stdin.on("data", (chunk) => (raw += chunk));
process.stdin.on("end", () => {
  let cmd = "";
  try {
    const input = JSON.parse(raw);
    cmd = (input.tool_input && input.tool_input.command) || "";
  } catch {
    process.exit(0); // unparseable payload -> no opinion (engine logs a warning)
  }

  const patterns = [
    /\brm\s+-[rR][fF]?\s+\//, // rm -rf /...
    /\brm\s+-[rR][fF]?\s+~/, // rm -rf ~
    /\brm\s+-[rR][fF]?\s+\$HOME/, // rm -rf $HOME
    /\bcurl[^|]*\|\s*(sh|bash)\b/, // curl ... | sh
    /\bsudo\s+rm\b/, // sudo rm
    /:\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;/, // fork bomb
  ];

  const hit = patterns.find((p) => p.test(cmd));
  if (!hit) process.exit(0);

  process.stdout.write(
    JSON.stringify({
      systemMessage: "blocked dangerous command",
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: "Policy forbids: " + cmd.slice(0, 120),
      },
    }),
  );
  process.exit(0);
});
