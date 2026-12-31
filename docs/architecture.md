# Design for the first working guide

## Scope

The first user is helping a family member navigate a scholarship form. The learner needs to know where to click while keeping their personal details private. Start with a controlled demo page and a local guide. Add sharing only after export privacy tests pass.

## Proposed components

| Component | Responsibility |
| --- | --- |
| Manifest V3 extension, React and TypeScript | Creator controls, progress and editable instructions |
| Content script | Observe approved interactions and draw an accessible overlay on the demo page |
| Service worker and IndexedDB | Persist sanitized steps, cursor and session state across interruptions |
| Shared TypeScript matcher | Rank candidate elements and explain uncertain matches |
| Later Node.js API and MongoDB | Store explicitly published guide versions and handle link revocation |

## Current transfer format

The local extension reads and writes exactly three keys. It accepts only version 1 and the demo origin. Apply and Preview are mandatory endpoints. Inside them District must appear once and Programme and Year may each appear once. An imported guide requires confirmation. No instructions, selectors or answers come from the file.

```json
{"version":1,"origin":"http://127.0.0.1:4173","steps":["Apply","Year","District","Preview"]}
```

## Library and speech

Each distinct sequence has its own storage key derived from the allowlisted steps. The previous single-guide key stays readable. Identical paths reuse an entry. A separate pointer selects the most recently saved path. The editor requires Apply, District and Preview and only allows changing the order of intermediate fields.

Speech is off by default. It reads translated templates, never DOM text or answers. A local voice must match the instruction language. No matching voice means text only. Pausing, changing steps or leaving playback cancels active narration.

## Future step descriptor

```json
{
  "version": 1,
  "origin": "https://demo.example",
  "action": "click",
  "target": { "role": "button", "label": "Preview", "section": "Application" },
  "instruction": "Choose Preview to review your application."
}
```

The example origin is a placeholder. Use a local fixture during development. Allow only known static labels in the first recorder. Dynamic text can contain personal data even when input values are excluded.

## Playback decisions

1. Validate the guide and check the page origin before reading page controls.
2. Find visible, enabled candidates using role, accessible name and section. Ignore absolute coordinates.
3. Highlight one unambiguous exact match. For a renamed control, show a suggested match for confirmation. With no reliable match, pause and offer retry or exit.
4. Advance only after the expected user action. Re-evaluate after navigation. Remove overlays and listeners when stopped.
5. AI may draft instructions or suggest candidates from sanitized descriptions. It cannot execute page actions.

## Acceptance tests to implement

| Fixture | Required outcome |
| --- | --- |
| Original layout | Apply → District → Preview completes with mouse and keyboard |
| Reordered buttons and changed IDs | Correct Preview button highlighted |
| Two identical Preview buttons in the same section | Pauses without guessing |
| Renamed or removed button | Confirmation or recovery prompt |
| Seeded email, OTP and upload | No seeded values or filenames in storage or export |
| Different origin or malformed guide | Playback stops before any highlight |
| Voice unavailable | Written instruction remains usable |

Measure correct highlights, incorrect highlights and pauses separately on both layouts. Record actual counts before claiming improvements.

## Toolbar recorder

A single aria-labelledby reference can name a control when it resolves to one simple text element. Competing labels and duplicate reference IDs are rejected. The popup checks the active tab and requests injection of a separate content script on the top-level document. HTTPS and the local practice page are supported. The recorder is idle until the user starts recording. It stores up to 20 canonical action names per guide, scoped to the origin. The allowlist and fixed alias groups live in src/controls.ts. The recorder never reads input values or stores selectors. Exact unique buttons take precedence. A related label needs confirmation. Missing or ambiguous matches pause playback. The panel follows DOM changes within the document. A full navigation removes the panel; an explicitly opted-in same-tab session can reattach it. The content script sends a checkpoint during click capture before the site navigates. A Manifest V3 worker serializes operations and keeps one checkpoint per tab in chrome.storage.session. Tab identity and origin come from the message sender. A different origin cannot read the checkpoint. Opening the recorder there clears it. Expired checkpoints are discarded on access. Tab close clears the entry. No history or path permission is used.

Reactivation normally requires a toolbar click and explicit resume, or the optional same-tab reattachment described below. Playback must still match the saved sequence. Matching is origin-scoped, so identical controls on two pages under one origin cannot be distinguished by URL. Browser back/forward cache and immediate page shutdown may interrupt recording.

## My guides

The options page reads validated local entries, filters in memory and listens for storage changes. A practice link encodes the version and a closed list of step names in a localhost fragment. It is neither a cloud upload nor an invitation token. Opening the practice page checks the full sequence and asks for review before saving. Use a fresh tab. Toolbar paths are never linked. Removing a saved guide does not stop an already active tab.

Button matching uses reviewed label groups including selected Hindi and Bengali equivalents. It prefers a unique exact label. Related labels require approval bound to both node and name. The panel explains the rule used. This is deterministic matching, not a trained model.

## Offline search

Literal substring matches take precedence in the selected category. On a miss, the dashboard compares the query with authored multilingual examples for thirteen goals using cosine similarity on binary term frequencies weighted by inverse document frequency. The best example per goal wins. Reject scores under 0.56 or margins below 0.14. These are heuristic cutoffs, not probabilities. A small exclusion list suppresses some negative requests. The nearest-neighbour index is built on device and queries stay in component state. Search never changes matching or recording. Toolbar paths must end at the requested label. A scholarship path must include the step. The system may miss unfamiliar phrases, complex negations or spelling variants.

## Multiple toolbar paths

A validated origin plus ordered canonical labels identifies a path. Older single-path records remain readable in place. Saving the same sequence reuses its key. A recent pointer selects the default, while a matching session takes precedence when resuming. Open panels keep their current snapshot until reopened. Different pages with identical sequences on the same origin share an entry.

Toolbar JSON transfer is opt-in and discloses the origin. Import accepts at most 8192 bytes, exactly version, origin and buttons, and 1–20 reviewed labels. Only canonical HTTPS origins or the practice origin pass. Review and save are separate. The extension never navigates to an imported origin. A valid label cannot establish that a website is safe. Use trusted sources only.

## Guided introduction and editing

The dashboard tour runs entirely inside a native modal dialog. Three practice buttons change component state. It neither opens a tab nor records clicks. Escape dismisses it. Toolbar edits use a bounded history of 50 snapshots and allow moving or dropping existing labels only. The last step cannot be removed. Saving calls the same validated path writer as recording, preserving the original and reusing existing sequences. Reordering steps cannot guarantee that a page will expose the next control. The learner should check the path before sharing it.

## Guided recovery and progress

The toolbar precomputes goals for reviewed labels using the existing multilingual nearest-neighbour model. Dark, Light, Grid, List, Language, Accessibility, Help and Filters are eligible. A toolbar label must also appear verbatim in the authored examples for semantic matching. A partial match such as Search cannot qualify as Search filters. No arbitrary DOM text enters the model. Unique exact matches take precedence. A unique nonliteral suggestion requires confirmation and a tie pauses. This small classifier cannot establish what a website button actually does. Review the action before clicking. The learner can move focus to a fresh, confirmed target. No site action is triggered by Stepora.

The meter reports completed actions, including after resuming a toolbar checkpoint. It does not store history or measure task success on the destination site. Previous step changes the cursor and checkpoint, never the page. The learner returns to the correct view manually. English, Hindi and Bengali recovery prompts use templates. Speech depends on a compatible local voice.

## Temporary reader

Local mode binds to 127.0.0.1:4173. The dashboard opens /share with the reviewed practice sequence in the fragment. A POST after confirmation creates a random reader ID and separate owner capability held in the creator page's memory. The reader passes the ID in a POST body. The service holds at most 500 allowlisted scholarship sequences for 30 minutes per process. Only the owner can retrieve counts or revoke. Counts are successful reads, including reloads, not unique people or completions. Revocation blocks new reads. Already rendered content and plain-text QR copies remain visible.

Optional single-instance staging mode uses STEPORA_PUBLIC_ORIGIN set to a canonical HTTPS origin and PORT behind a trusted proxy preserving Host. Build first and start node demo/server.mjs. Open the hosted /share page manually and paste the practice link. Hosted QR codes encode the temporary reader URL. No hosted URL is configured in the extension. Do not expose this prototype to unrestricted public traffic. Creation has no accounts or per-user limits. Use a private staging environment with edge access controls. No durable database or cross-instance synchronization. QR generation runs locally using qrcode-generator under MIT.

## Public demo

Only demo/landing.html is deployed as index.html on the Stepora demo project. It is a standalone practice simulation. No recording, extension data, sharing API or secrets are deployed. Copy demo link includes the language selection only. The public deployment is a snapshot, independent of later branch pushes.

## Phase 7 cloud reader

The separate Stepora Guides deployment uses cloud/api/guide.mjs with a private Vercel Blob store. Stage it with npm ci, npm run build and node cloud/stage.mjs from the root. Deploy cloud/ with public/ as the static directory and the API as a Node function. Connect private storage server-side. Never put the storage credential in dist or Git. The local server remains independent.

The server accepts only the fixed scholarship vocabulary. It generates independent reader IDs and anonymous creator sessions, keeping a digest of the creator credential. Creator management is tied to a one-hour HttpOnly cookie. Reader IDs are carried in fragments. Read access expires after 30 minutes. Expired records are omitted on subsequent writes and the small shared storage object has a one-day TTL from its last write. Conditional writes retry conflicts. Read counts include reloads and cap at 500 per link. Six active links per session and 120 total limit prototype state. This is a demo with no user identity verification, distributed rate limiter or long-term analytics. Only public sample workflows belong here. The reader step finder uses the on-device index without posting the query.

## Web components

The toolbar discovers open shadow roots recursively during scans and checks clicks through the composed event path. Each playback scan refreshes observers for the current roots. A reference ID resolves in its own tree. An excluded host ancestor blocks its descendants, and Stepora ignores its own panel. Closed roots, slotted controls and frames are outside scope. A root attached later to an existing host without a visible DOM change may need Retry match. Full scans cost more on large documents.

## Goal builder

A small multilingual dictionary normalizes spelling variants before local TF-IDF ranking. Explicit conflicts, common negative terms and weak matches produce no suggestions. This heuristic can miss complex wording. Eight navigation goals, two accessibility preferences and reviewed language buttons are eligible. Paths come from visible controls, same-origin saved prefixes or known practice layouts. The planner never joins unrelated paths. It offers up to four deduplicated options, shortest first. The first control must resolve uniquely at suggestion time. Later steps are checked during replay, including confirmation of aliases. Review and save are separate. The goal input is part of an in-page panel and is visible to host scripts. Only validated guide descriptors go into extension storage.

### Optional form guidance

FormCoach runs in the toolbar panel on explicit request. It matches a fixed set of field labels and uses local instructions. It skips ambiguous targets and excludes forms with recognized sensitive controls. This heuristic cannot identify every custom control. The user chooses the form and moves through fields manually. The guide holds element references in memory and checks for changes before continuing. It neither submits nor stores answers. No additional host permission is required.

### State-aware steps

The toolbar guide stores reviewed open, close, enable and disable labels in the existing button array. Replay resolves the requested direction even when the control is already in that state. Continue rechecks the target before advancing. A trusted click starts a bounded check for a changed state on the same control and panel. Leaving the step cancels pending checks. Panel IDs, references and text stay out of the guide. The planner can suggest the recorded prefix ending in an enable action. A disable action cannot fulfill a positive preference goal.

### Draft rehearsal across navigation

The existing tab checkpoint also accepts try and review modes. A review cursor must be zero. During a trial the same capture handler as saved playback writes the next cursor before navigation. On completion the checkpoint returns to review, including when the last step navigates. The optional copy marker is a boolean for preserving editor controls. An unsaved trial can resume without a library match. Saved playback still requires a matching guide. Without keep-open, reopen the toolbar panel and explicitly resume. Unapplied edits and undo history remain in memory.

### Queue for separate saved guides

Only the extension popup may list or change a tab's queue. A serialized worker checks its sender URL, current active tab and saved path. Preparation verifies the first entry against the current origin and refuses to replace live progress. A single session storage write installs a playback checkpoint and advances the queue. The content script receives only the normal origin-scoped checkpoint. The queue is a temporary list of saved guide IDs and a language. No browsing path or navigation history is required. The expiry check runs on access.

### Live panel and recovery

The popup asks the top frame about availability before preparing a queue item. Only idle and completed panels accept a refresh. The message includes the current origin and no queue entries. A panel validates the extension sender and reads its own checkpoint again. Starting playback writes cursor zero. Manual pause detaches click handling, clears highlights and drops temporary label approvals. Resume checks the stored mode, labels, cursor, language and copy flag against the displayed state. A changed checkpoint needs fresh confirmation and an expired one cannot be replayed from stale UI.

### Completion after a final navigation

A final approved link click creates a sanitized done checkpoint with cursor equal to the guide length. The existing origin, tab, expiry and saved-guide checks apply. On explicit toolbar reactivation a matching receipt shows completion without activating any page controls. Closing or returning to the library clears it; a queue preparation may replace a completed receipt. Non-link completion still clears progress. The receipt measures accepted clicks, not destination success. No paths or new permissions are stored.

### Opt-in panel reattachment

The popup arms a 15-minute session entry containing the current tab key and origin only. The service worker handles completed tab loads, rejects changed or inaccessible origins, and verifies the document origin before targeting its document ID. The normal content-script mount guard prevents duplicate panels. Existing activeTab access is required; no persistent host permissions are added. Only active record, play or trial writes can bind to the current follow expiry. A read can continue automatically only with the same unexpired tab, origin and follow window. The panel rechecks saved paths and restores the cursor without renewing either timer. Manual Pause writes an unbound checkpoint. Review, prepared queue entries and older progress require confirmation. A resumed panel never performs actions or restores permission to record search typing markers. Explicit panel close removes both the progress and reattachment entry. Tab closure removes all tab state.

### Semantic actions in 1.26

The legacy matching path still reads existing guides. The additional path uses a closed set of actions and strictly formatted origin-bound fingerprints. No selector from a page or imported JSON is evaluated. A scanner resolves live controls through open roots. It applies the same eligibility checks at capture and replay. When necessary, landmark context narrows duplicates. Missing and ambiguous matches pause. Fingerprints are deterministic matching hints with possible collisions, never authorization.

The window capture listener checks trusted events and their composed paths before a page router can replace a target. Native choices use change events. Stateful buttons verify the new state. Search records only focus and an optional insertion marker, without reading input data. The learner supplies their own choices. The page, permissions, popup follow opt-in, session expiry and tab checks retain their existing authority. No page control is activated by the recorder.

### Navigation controls in 1.26.1

For popup buttons that open on pointerdown, resolve the unique closed trigger before the page hides its background. Check the same connected element for an expanded state within 750 ms and suppress the related click. An unchanged control contributes no step. Compact glyph-only triggers use a constrained visual role and never evaluate a script destination. Scope lookup crosses open shadow hosts. The navigation matcher accepts bounded locale parameters and a static documentation chapter ending in install. Dangerous routes and unknown parameters stay excluded.

Text search detection checks form context, query semantics, credentials, method and destination. A delegated GET search can contribute field markers only. The extension does not call the provider or read the search term.

### Editor markers in 1.27

Field matching runs before ordinary button classification. It uses a fixed purpose, an origin-bound fingerprint and, when necessary, landmark scope. An editor is never named from its draft or rendered text. Trusted pointer and Tab gestures allow a focus event. A reference to the current editor coalesces pointer, focus and click until blur. Delegation handles newly mounted editors. A trusted insertion can contribute a Type marker only for recognized search and requires explicit opt-in while recording. The listener never reads InputEvent.data. Focus and Type remain compatible with existing search guides. Field is focus-only. No new permission, background listener or message submission is involved.

### Fragment buttons and tiles in 1.27.1

A button-role anchor with a same-document bare fragment is classified separately from navigation. It can use existing state verification when it exposes expanded state. A local filter gets a distinct matching key from the header search field. Neither stores its contents.

The composed event path and replay scanner share tile eligibility. Pointer-styled card or tile containers in a list or grid require one visible bounded heading and no nested interactive fields. Exposed destination attributes must pass same-origin link checks. An opaque JavaScript destination cannot be predicted. Stepora stores a heading fingerprint, never handler code. As with final links, a final card activation can leave a short-lived completion receipt for the current origin and tab. This acknowledges the click only.

### Bounded embedded and picker controls

The parent listens for trusted clicks on disclosures in direct, visible, same-origin frame documents and rechecks ownership before matching. Sandbox, srcdoc, query-bearing child documents and nested frames are excluded. The action uses a path and name fingerprint with the existing Open/Close state check. No extra host access or child script injection is used.

Editable list comboboxes use a fingerprint of component scope and ID for focus. A Pick marker identifies the single expanded non-search owner through aria-controls. Replay targets the live list and accepts a learner click on an eligible option. The key does not depend on the value, option text or index. Changing IDs can interrupt replay. Icon-only fragment anchors with an accessible label and button class must still pass destination and risk checks.

### Filter trigger replacement

On a trusted pointer gesture, a detached popup launcher can be replaced by a single matching expanded control within the original verification window. Active filter state (aria-pressed) does not establish popup visibility. A bounded, matching visible caption may stand in for verbose popup instructions after checking both strings for risk. Inside a same-origin GET form only explicit, non-submitting filter disclosure buttons with a boolean expanded state qualify for this exception. Sensitive fields, POST and external destinations disqualify the form. This change requires no additional host access.

### Recorder verification in 1.29.0

Search focus and typing share a fingerprint derived from field metadata. Native and ARIA label inspection skips editable descendants. Input values are never used for matching. Legacy generic descriptors cannot establish the identity of a newly named search box.

While a popup is being verified, the active recording effect buffers independently matched immediate actions in order up to the guide limit. It commits the verified opener first. On timeout only the later actions are kept. Playback continues to require the current step. Frame visibility changes trigger the same document and origin eligibility checks used on load.

### Pending menus and keyboard choices in 1.30.0

Before a navigation action can unload the page, the recording session receives a bounded snapshot of the ordered batch. Launch represents a trusted click on an eligible closed popup trigger. It cannot assert expansion. On a surviving page the normal verification replaces the snapshot. Review waits for this verification and Discard cancels it.

Press, Launch, Open and Close include an explicit enclosing section or dialog name fingerprint when available. Keyboard Pick requires the focused list owner, a unique visible active option, the same eligibility checks as pointer selection and a subsequent collapse or selected state. The learner performs the action.

### Reviewed field purposes and picker dismissal in 1.31.0

Contact focus requires a recognizable name and email group without credential indicators. Form destinations must stay on the current origin. Native, referenced and adjacent static labels resolve to coarse purpose identifiers. An adjacent label must precede the field wrapper and cannot contain an editor. The fingerprint uses purpose only, so duplicate purposes in indistinguishable scopes pause. Paired keyword and location inputs use separate search identities. Contact fields never qualify for a Type marker.

A Cancel icon needs search picker context and no surrounding form. Author query parameters are limited to a single simple identifier in same-origin navigation, subject to route checks. Only the origin and matching descriptors persist. All activation remains manual.

### Page impressions

Only one bounded lipi page URN is accepted in same-origin navigation regions. Validate the entire link before removing that parameter from the matching key. Preserve other query components, path and fragment. Never rewrite the live target.

### Generic navigation controls in 1.32.0

The composed event path first resolves native and role-based controls, then bounded inferred navigation controls. A shared inference function requires explicit disclosure semantics or a compact visible pointer control within a navigation region with menu, tab, dropdown, search or notification evidence. Decorative glyphs and notification counts do not become identity. Equally named nested wrappers are canonicalised and independent duplicates still fail closed. A new validated Activate descriptor marks a learner action on a custom control without pretending to infer unspecified state. It can carry a same-origin completion receipt. Private containers, form controls, unsafe action metadata and unnamed arbitrary content remain excluded. The recorder appends accepted labels to a live draft reference and buffers immediate actions across deferred semantic state verification; the saved format remains version 1.
