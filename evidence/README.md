# Development evidence

Use this public index for sanitized summaries. Keep raw screenshots, prompts, responses and session exports in private storage. Review each item before publishing. Capture the original session while it is available.

| Date (IST) | Stage | Work and evidence | Verification |
| --- | --- | --- | --- |
| 2026-12-28 | Understand and plan | Reviewed initial commit b6428bb and defined the [scholarship walkthrough](../README.md) and [acceptance cases](../docs/architecture.md) | Design only. No runtime tests yet. |

## Entry template

- Date, stage and objective
- Codex capability used and why it fit the task
- Prompt summary, response summary and human decision
- Model, reasoning effort, duration and token usage when shown. Mark unavailable fields as unavailable.
- Commit or pull request, exact checks run, observed results and remaining limitations
- Private evidence reference and redaction review

Day 1 model, reasoning effort and token usage were not recorded here. Do not infer them from another session.

## Local walkthrough prototype

Implemented the fixed three-step walkthrough and layout fixtures using React and TypeScript. The recording stores only canonical step names, version and origin. A deterministic alias requires confirmation. This baseline allows later comparison with semantic matching.

- Verified locally with npm test, including TypeScript compilation, bundling and simulated DOM checks for playback, storage contents and layout changes.
- Playwright Chromium startup failed in the development environment with a socket permission error. The simulated checks do not establish Chrome compatibility. Check the CI run separately.
- No real applicant data, AI inference or remote sharing was used.

## Variable-length local guides

The user reported completing the initial demo. A renamed control was highlighted correctly but the prompt still said Preview. The [browser regression run](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52172398457) verified the prompt fix.

In v0.2 the recorder stores reviewed field identities in encounter order. The local suite checks optional fields, deduplication and the exact storage payload. A timing-sensitive pause assertion was changed to wait for the state transition. The browser suite also checks the exported file, malformed imports and translated prompts. See PR #2 checks for results. No model metrics are inferred.

## Local library, editor and narration

Introduced copy-on-edit paths, review before deletion and opt-in speech. Local checks passed for the legacy guide key, local voice selection, text fallback and repeat using simulated voices. The browser test exercises editor and voice controls. Audio quality on physical devices remains unverified.

## Toolbar button guide

Added an opt-in recorder for a narrow set of controls. The second fixture changes the page without a reload and lets us move from Settings to Appearance to Dark. Local npm test passed, including mocked tab eligibility checks. The test runner uses a disposable manifest for the second Chromium suite. Actual Chrome toolbar clicks and arbitrary sites require separate verification. See PR #2 checks for run status.

## Same-tab checkpoints

Added a two-page reading fixture, opt-in resume and a session worker. The local tests passed for message ordering, shape checks, origin changes, expiry, tab closure and explicit discard. The browser suite uses test-only injection to simulate reopening the panel on navigation. See the current PR checks for browser results.

## Dashboard and controlled sharing

[PR checks](https://github.com/sameerkushwaha2006/Stepora-AI/pull/2/checks) include tests for searching, removing and restoring a guide, rejecting malformed links, reviewing before saving, and asking again after the same button changes labels.

## Offline search evaluation

Run `node tests/search.mjs` after npm ci. On 14 hand-written paraphrases deliberately chosen to exercise nonliteral lookup, the local run returned the intended guide on 14, versus 0 with substring lookup alone. This is a regression fixture, not an independent estimate of accuracy. Nine ambiguity, exclusion and unrelated queries returned no result. Browser checks cover smart search, filtering, a seeded private query and dashboard network requests. [Earlier dashboard and sharing verification](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52175518327).

## Multiple toolbar paths

[Search CI](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52176036213) passed. Run `node tests/paths.mjs` for legacy records, parallel saves, malformed data, deduplication and origin isolation. The toolbar browser suite includes a file round trip and removal of one of two paths. Check [PR runs](https://github.com/sameerkushwaha2006/Stepora-AI/pull/2/checks) for status.

## Dashboard tour and editing

[Multiple-path verification](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52177013634) passed. The toolbar suite now checks a wrong choice, keyboard navigation, replay, cancellation, reorder, undo, save as copy, removal of that copy and a 360px dashboard overflow check. [Browser checks](https://github.com/sameerkushwaha2006/Stepora-AI/pull/2/checks).

## Guided recovery

[Tour and editor run](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52177719205) passed. Browser checks now include scholarship and toolbar progress, focus transfer, keyboard activation, two competing labels, Hindi hints, retry, rewind and a confirmed Night mode suggestion. [PR checks](https://github.com/sameerkushwaha2006/Stepora-AI/pull/2/checks).

## Sharing tests

[Guided recovery verification](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52178098994) passed. Run node tests/links.mjs for simulated time expiry, owner separation, malformed guides, open counts and revocation. Browser coverage opens the temporary link in a separate Chromium process without extensions. [PR checks](https://github.com/sameerkushwaha2006/Stepora-AI/pull/2/checks).

## Public demo

[Temporary reader verification](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52178771397) passed. [Landing page](https://stepora-ai-demo.vercel.app/) returned HTTP 200 via the deployment provider. tests/demo.mjs exercises the landing source through /welcome at 360, 768 and 1280 pixels and checks multilingual hints, wrong turns, keyboard completion and reset.

## Cloud reader

[Landing verification](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52179726423) passed. A live browser check at https://stepora-guides.vercel.app/ created a four-step sample, opened it in another tab, matched জেলা to step 3, observed one open and verified unavailability after revocation and reload. The live test used one browser. Separate simulated sessions, expiry, limits and concurrent access are covered by node tests/cloud.mjs. No private links or credentials are recorded here.

## Release review · 2026-12-28

Codex traced a stale step after District was cleared while Preview was missing. The [player](../src/guide.tsx) now rechecks prerequisites during a pause. The [browser suite](../tests/demo.mjs) includes this regression. Local npm test passed. A separate headless run with simulated extension storage exercised the bundled player, a Hindi replay, duplicate and renamed controls, Bengali reader search and local link revocation. The captured scholarship path contained step names and omitted the selected district value. See [CI](https://github.com/sameerkushwaha2006/Stepora-AI/pull/2/checks) for installed-extension checks.

## Replay corrections · v1.2.2

A local regression test first observed the renamed preview still highlighted after clearing District. With the fix, the learner returns to District and approves the renamed action again. Only step identities are tracked in memory. The local suite passed. [Browser tests](../tests/demo.mjs) also exercise switching languages during a pause and clearing two fields in a custom path.

## Toolbar and search · v1.3.0

Local tests checked site-specific popup counts and six extra multilingual or alias queries. The first matching review showed that Search and Options could pick up the Filters goal. Toolbar matches now require a complete authored example. The [regression cases](../tests/search.mjs) exclude both labels. The [browser suite](../tests/site.mjs) exercises a synthetic HTTPS menu item, conflicting references and Bengali confirmation. No new permissions were added.

## Toolbar v1.4.0

Local build and npm test passed. The [browser suite](../tests/site.mjs) exercises keyboard focus in the reading demo and a nested test component with scoped labels, a form boundary and live layout changes. See [GitHub checks](https://github.com/sameerkushwaha2006/Stepora-AI/actions) for the browser result.

## Compatibility · v1.4.1

A 320 × 568 viewport exposed a covered Settings button. Capping the compact toolbar height and letting Move switch edges fixed the local test. Chromium passed 36 page and viewport combinations with simulated extension storage. The loopback reader served 1,610 verified reads, with p95 of 396.2 ms at 100 concurrent clients in one run. This measures local requests, not production capacity. Public smoke results are reported separately in the Actions step logs.

## Goal builder · v1.5.0

Local tests passed for multilingual goals, selected spelling corrections, ambiguity, unsupported requests, origin isolation and saved prefixes. A Chromium walkthrough with simulated extension storage generated and replayed Settings → Appearance → Dark from a Hinglish prompt. The stored path omitted the query. The [installed-extension suite](../tests/site.mjs) covers discard, explicit save, playback and storage checks.

### 1.6 field guidance

[Form checks](../tests/forms.mjs) ran in headless Chromium against the [synthetic forms](../demo/forms.html) with simulated extension storage. Verified form selection, Hindi and Bengali prompts, focus, changed fields, exclusion of sensitive fixtures and zero submit events. [Installed extension suite](../tests/site.mjs) also checks storage for test markers in CI. No external form or real application was submitted.

### 1.6.1 form associations

[Browser fixtures](../tests/forms.mjs) cover a Hindi accessible label, ambiguous IDs, conflicting names, a select linked by form ID and a password control added outside the form. All passed locally with simulated extension APIs. [Layout checks](../tests/screens.mjs) now include the job search guide across nine viewport sizes. Public compatibility checks remain optional on QA branches prefixed with qa/public-.

### 1.6.2 label matching

[Form fixtures](../tests/forms.mjs) passed locally in Chromium with simulated storage. Cases include nested formatting, a decorative icon, a Bengali label with an English alias, a separate required marker, conflicting labels, an editable label and a change during guidance. Only reviewed names qualify. Unrecognized qualifiers such as “of birth” exclude the field.

### 1.7 resume after a form changes

[Form tests](../tests/forms.mjs) ran locally with simulated extension APIs in Chromium. The workshop retained the first two steps when a district control appeared and disappeared. Changing a previous required flag moved the proposed restart point back. A second change invalidated the pending confirmation. The sensitive-control fixture offered no resume action.

### 1.8 multilingual form controls

[Chromium checks](../tests/forms.mjs) with simulated extension APIs passed for Hindi form selection, a switch to Bengali after one step, a changed field, Bengali resume and Hindi completion. [Layout checks](../tests/screens.mjs) checked the active form panel in all three languages at nine viewport sizes. These checks do not assess voice quality or translation of external pages.

### 1.9 required fields

[Form tests](../tests/forms.mjs) passed in local Chromium with simulated extension APIs. The workshop retained two required steps after an optional field appeared. Full restart showed all four supported controls. Removing aria-required from City paused guidance and removed an obsolete resume option. Hindi selection and Bengali completion were exercised without a submission.

### 1.10 field review

[Local Chromium checks](../tests/forms.mjs) with simulated extension APIs verified direct focus, returning to review, editing a selection, reset, explicit recheck and manual handling of ARIA-only requirements. No submit or invalid event fired during the review tests. [Viewport tests](../tests/screens.mjs) include the review in English, Hindi and Bengali.

### 1.11 format review

[Form checks](../tests/forms.mjs) passed in local Chromium with simulated extension APIs. They covered minimum length, a reduced maximum, an optional pattern, Hindi and Bengali labels, a private custom message, a changed ARIA flag and correction. Neither the seeded private text nor the custom message appeared in the panel. No submit or invalid event was triggered in the fixture.

### 1.12 form panel positioning

The [placement test](../tests/placement.mjs) reproduced a covered bottom field at 360 × 640 in local headless Chromium before the fix. With simulated extension APIs the updated panel cleared the fixed field at the top and bottom, retained focus while the field moved, and passed resize, manual Move and cleanup checks. Additional sizes included 1024 × 600 and 360 × 340. These are browser viewports, not physical phone tests.

### 1.13 keyboard controls

[Keyboard tests](../tests/keyboard.mjs) passed locally in Chromium with simulated extension APIs. They exercised form choice, normal text editing, scoped arrow navigation, returning from a field, revisiting a missing answer, a changed form, exit focus and shortcut cleanup. The test used a synthetic field. Keyboard layouts and physical assistive devices were not exhaustively tested.

### 1.14 manual pause

[Local Chromium tests](../tests/pause.mjs) using simulated extension APIs verified highlight removal, inactive field shortcut, unchanged sample text, Hindi and Bengali controls, required-only progress, returning to review and exclusion of a form after a password input appeared. This test did not measure audio output.

### 1.15 same-origin navigation

[Local checks](../tests/navigation.mjs) passed for a same-name link and button, excluded destinations, forms and unsupported imported link labels. The [browser suite](../tests/site.mjs) covers a same-tab navigation, redacted export, removal, duplicate targets and a moved and renamed link.

### 1.16 native sections

[Local checks](../tests/navigation.mjs) verified distinct button and disclosure labels, form exclusions and import restrictions. [Chromium tests](../tests/sections.mjs) with simulated storage verified cancelled clicks, keyboard activation, duplicate and renamed summaries, moved sections and already satisfied steps. The [installed extension suite](../tests/site.mjs) also checks storage and exported JSON for a synthetic private marker.

### 1.17 custom sections, switches and goal planning

[Local tests](../tests/navigation.mjs) cover inconsistent state, excluded forms and unapproved labels. [Planner checks](../tests/planner.mjs) cover multilingual high contrast queries and reject a disable-only path. [Chromium coverage](../tests/sections.mjs) exercises a delayed expansion, duplicate panel IDs, keyboard activation, switch state and explicit continuation. The [installed extension test](../tests/site.mjs) checks stored data and the exact six exported labels against synthetic fixtures.

### 1.18 toolbar guide editing and rehearsal

[Chromium checks](../tests/sections.mjs) cover cancelling edits to a recording, moving steps in a copy, undo and redo, removal limits, a stopped trial and a completed trial. Saving and deleting the copy leaves the six original steps available. The [installed extension suite](../tests/site.mjs) exports that original for exact comparison and checks that a link sequence has no trial button.

### 1.19 temporary multi-page drafts

[Worker checks](../tests/session.mjs) cover expiry, tab isolation, origin changes and invalid draft cursors. [Trial checks](../tests/trial.mjs) follow the Settings link and Grid across two pages, restore Hindi instructions and return to review after reload. They compare persistent storage before and after the trial and check for a synthetic private URL marker in session storage.

### 1.20 cross-site guide queue

[Popup and worker checks](../tests/queue.mjs) cover wrong origins, sender restrictions, changed tabs, duplicate entries, live progress, unavailable guides, reordering, preparation and expiry. [Installed browser checks](../tests/site.mjs) exercise two synthetic sites and Hindi playback. The temporary test manifest simulates toolbar access on those two fixtures. The distribution manifest keeps its existing permissions.

### 1.21 pause and live queue refresh

[Trial checks](../tests/trial.mjs) exercise a paused click and resumed Hindi instruction on page two. [Browser checks](../tests/site.mjs) cover an empty recording, two queue starts without a page reload, manual pause and a checkpoint expired while the confirmation panel remains open.

The [extension test](../tests/demo.mjs) decodes every generated icon in Chromium and checks the manifest mappings. The build rejects a version mismatch between the manifest, package and lockfile.

### 1.22 completion after navigation

[Worker checks](../tests/session.mjs) passed for the final-link receipt, sanitization, tab/origin separation, expiry and dismissal. [Queue checks](../tests/queue.mjs) passed for replacing a completed receipt with the next guide. A local Chromium run with simulated extension APIs confirmed full progress after navigation and reload, no synthetic private URL marker, and dismissal. The [installed extension suite](../tests/site.mjs) now includes a final-link completion regression test. Toolbar activation is still explicit; the receipt does not verify destination content.

### 1.23 optional same-tab reattachment

[Worker tests](../tests/follow.mjs) exercise opt-in sender and tab validation, the checked document target, same-origin scope, expiry, explicit panel close, revoked access and private path exclusion. The [installed browser suite](../tests/site.mjs) adds two fixture pages without automatic content scripts to exercise the popup opt-in and reattachment after navigation and reload. This feature still requires Chrome temporary access; it does not store URLs or grant persistent host permissions.

### 1.24 reviewed appearance and empty-recording recovery

User screenshots on Wikipedia showed an existing Help link step but no additional Standard step; another screenshot showed completion of the one-step link guide. The change distinguishes reviewed Text, Width and Color radio selections, adds reviewed Wikipedia navigation labels, and preserves an explicitly started empty recording. The synthetic regression covers same-label groups, moved/unknown/duplicate/missing targets, keyboard and mouse state changes, already-selected replay, zero-step refresh, and private-value exclusion in storage/export. Live user-browser retest remains separate from automated fixtures.

### 1.25 reviewed Wiki menu and link capture

User confirmed 1.24's same-tab reattachment works but reported missing Main menu, Tools and navigation steps. Live DOM inspection verified checkbox-backed Vector dropdowns, visible labels, and separate Tools/top-tab link locations. New synthetic and installed browser checks cover explicit menu open/close, keyboard, navigation across Help/Contents/Tools, query restrictions, duplicate pause and storage/export exclusion. Optional live Wikipedia checks exercise anonymous menu and read-only navigation without accounts, edits or form submissions. See the linked PR and CI for measured outcomes.

### 1.26 semantic recorder

The [1.25 baseline](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52379403404) used a fresh Chromium profile with an action shortcut added to a disposable extension manifest. Opening MDN HTML, GitHub Products, Wikipedia's language picker and Playwright Search each left the counter at zero. The shortcut invoked the browser action. The harness then selected follow and Open on this page inside the real extension popup.

[PR 30](https://github.com/sameerkushwaha2006/Stepora-AI/pull/30) adds both public checks and a nine-step local browser fixture. The fixture covers opt-in search, nested controls, a client-side route, duplicate scopes, choices and export privacy. See the public step's individual ENTRY and COUNT lines for measured site coverage. Its optional workflow status alone does not establish a pass.

### 1.26.1 header and search coverage

The [desktop icon baseline](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52457066393) shows a menu opening with zero recorded steps. The [localized header baseline](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52455676566) exercises web.dev. [PR 31](https://github.com/sameerkushwaha2006/Stepora-AI/pull/31) extends the headed Chromium action test with seven public flows. Read MEASURE for observed counts and ENTRY PASS for completed replays in the final run. A green job alone is insufficient because the public step is optional. The profiles are anonymous. Test queries are synthetic and the harness never submits the search form.

### 1.27 dynamic field capture

[PR 32](https://github.com/sameerkushwaha2006/Stepora-AI/pull/32) extends the installed Chromium fixture with an in-page search launcher, two dynamically mounted query fields, a nested editable composer, Tab and Shift+Tab, repeated clicks, credential exclusions and storage/export checks. It represents a messaging screen without using a live personal account. Public tests exercise separate anonymous flows. Check individual ENTRY results in the latest run for external site availability.

### 1.27.1 nested menu navigation

The [baseline](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52504226751) captured header and filter focus but skipped both menu launchers. The [card probe](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52504649000) showed the prior count surviving a topic navigation without a new step. [PR 33](https://github.com/sameerkushwaha2006/Stepora-AI/pull/33) checks both menu launchers, close controls, search, filtering, topic selection and navigation through the real Chromium action. See the public step's MEASURE and ENTRY PASS lines for actual counts and replay results.

### 1.28.0 — Difficult public controls

[Before](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52517430393) shows the original 0/20 readings for MUI autocomplete, the embedded jQuery UI accordion and OpenStreetMap zoom. [PR 36](https://github.com/sameerkushwaha2006/Stepora-AI/pull/36) includes two actions on each, refresh, review, save and replay. Inspect MEASURE, ENTRY PASS and ENTRY checks in the public compatibility step. Its failures are advisory in the workflow. The fixture also checks for option text leakage into storage and exported JSON.

### 1.28.1 — Filter trigger regression

[Baseline run](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52553847339) showed zero steps on seven replaced triggers in the Chromium fixture. It subsequently failed during the transition to the next test. [PR 37](https://github.com/sameerkushwaha2006/Stepora-AI/pull/37) checks each caption and arrow, reload, save and playback. The fixture models job filters and does not certify the authenticated LinkedIn page.

### 1.29.0 — Recorder regression tests

The [1.28.1 audit](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52574465010) showed missed rapid clicks, confusion between distinct search fields, incorrect completion on a replacement field, focus markers on indirectly labelled verification fields, and a missed frame reveal. [PR 40](https://github.com/sameerkushwaha2006/Stepora-AI/pull/40) adds mandatory assertions for these cases. Look for PASS EDGE in the build and Chromium test logs.

### 1.30.0 — Recording transitions

The [1.29.0 baseline](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52583112462) showed lost actions during navigation, review and checkbox changes, a missing keyboard choice and a false completion in another named region. See tests/transitions.mjs and PASS TRANS in the Chromium job for the regression checks.

### 1.31.0 — Search pickers and application fields

[PR 43](https://github.com/sameerkushwaha2006/Stepora-AI/pull/43) adds a ten-step recording, export and replay check. The [public run](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/52604792725) verified the GitHub branch picker, paired job searches and four empty application fields. LinkedIn returned HTTP 429 in this run. Filtered author navigation was exercised with a synthetic fixture.

### 1.31.1 — Keep-open continuation

See PASS CONTINUE in tests/follow.mjs and tests/site.mjs. The opt-in browser test follows a link, reloads, saves and replays the guide without pressing Continue after navigation. Explicit pauses are checked separately on reload. Public toolbar tests now wait for the next count or step without automatically pressing resume on same-origin navigation.

### 1.31.2 — Tracked navigation

The local link classifier check reproduced three skipped navigation links and now returns Follow for all three. See [matching checks](../tests/navigation.mjs) and [Chromium fixture](../tests/trackedLinks.mjs) for rotation, duplicates, replay and export checks. The fixture uses synthetic data, with no signed-in session.

### 1.32.0 — Generic navigation capture

`tests/genericControls.mjs` tests candidate discovery, nested targets, count-independent notification identity, dynamic replacement, missing/renamed/duplicate targets, and excluded controls. `tests/dynamicControls.mjs` exercises actual Chromium record, saved JSON, privacy and replay. `tests/publicDynamic.mjs` tests real anonymous pages on GFG and a reproducibly sampled set of public documentation sites (Sphinx, Vite, Docusaurus, Kubernetes). Its PUBLIC COUNT, PUBLIC SAVED, PUBLIC PASS and PUBLIC FAIL lines are the evidence; a test script alone is not a successful run. The signed-in GFG notification panel is not exercised in an anonymous test profile.

First CI iteration: [run 53036898626](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/53036898626). The anonymous v1.31.2 baseline recorded 0/6 GFG dynamic controls and 1/1 ordinary link; trusted click paths confirmed the missing non-semantic targets. Initial v1.32.0 passed the complete two-step record/save/highlight/replay flow on Sphinx, Vite, Docusaurus and Kubernetes and captured both GFG header launchers; GFG Basics was still skipped. The existing browser suite passed through tracked link tests, then the new synthetic test's triangular SVG path was not hittable at its bounding-box centre. The next candidate reruns the whole suite with a hittable SVG, a stronger generic disclosure heading cue, and stricter notification-content exclusion.

Second CI iteration: [run 53037504133](https://github.com/sameerkushwaha2006/Stepora-AI/actions/runs/53037504133). The actual browser regression suite and viewport checks passed. Anonymous GFG notification bell was not visible. The public structural trace identified a responsive 928 × 48 px heading with pointer cursor and a real disclosure-state change, rejected by the prior 720 px width bound. Kubernetes also reached a saved two-step resume checkpoint before the test observed the panel's asynchronous resume state. The next candidate makes only structurally identified disclosure widths viewport-relative and waits for a settled resume prompt.
