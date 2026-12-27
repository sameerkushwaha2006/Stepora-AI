# Working on Stepora AI

Read README.md and docs/architecture.md before changing behavior. Keep changes small and identify the user action that should work after each change.

## Extension boundaries

- Start recording only on explicit request and show a persistent stop control. Limit the first release to the demo origin.
- Record approved action types and reviewed target descriptors. Never store typed values, passwords, OTPs, file names, raw HTML, cookies or full URLs.
- Treat imported guides as untrusted data. Validate the version, origin and allowed actions. Render instructions as plain text.
- Let the learner perform every action. Pause on uncertain targets, changed origins and consequential actions. Never click, upload or submit on the learner's behalf.

## Verification

Use synthetic fixtures. For matching changes, cover a moved control, a renamed control, duplicate labels and a missing target. For recording changes, inspect both local storage and exported JSON for seeded private values.

No build or test scripts exist at this stage. Once tooling lands, document actual commands in README.md. Run relevant checks and report results, failures and skipped checks separately. Review the diff for secrets before committing.

Keep raw Codex transcripts private. Update the evidence index with verified work and links. Never estimate missing model, timing or usage data.
