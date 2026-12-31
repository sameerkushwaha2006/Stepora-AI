# Stepora AI

**Teach once. Guide anyone.**

[Try the interactive demo](https://stepora-ai-demo.vercel.app/) · [हिन्दी](https://stepora-ai-demo.vercel.app/?lang=hi#demo) · [বাংলা](https://stepora-ai-demo.vercel.app/?lang=bn#demo)

The public page simulates a three-step walkthrough without installing anything. Try a wrong button, switch the instruction language and follow the outline. Recording and saved guides require the extension. Run npm run demo and visit http://127.0.0.1:4173/welcome for the same page locally.

Stepora is a prototype Chrome extension for people who keep asking “Where do I click next?” A creator demonstrates a task once. A learner follows the same steps on the live page, using their own information.

## The 90-second tour

[Presenter notes](docs/judges.md) · [Development evidence](evidence/README.md) · [Browser checks](https://github.com/sameerkushwaha2006/Stepora-AI/actions)

| Try | What to look for |
| --- | --- |
| Record a scholarship guide using Kolkata, then replay in Hindi | The next learner chooses their own district. The guide stores the step name. |
| Change the layout to Duplicate | The guide pauses when both buttons say Preview. |
| Switch to Renamed | Check the proposed label. Confirm it and click Review application yourself. |
| [Open the cloud reader](https://stepora-guides.vercel.app/) | Create a sample link, search for জেলা in the reader, then revoke and refresh. |

## Install from source

```sh
git clone --branch main https://github.com/sameerkushwaha2006/Stepora-AI.git
cd Stepora-AI
```

## Run the demo

Use desktop Chrome and Node.js 22 or 24. From this directory run:

```sh
npm ci
npm run build
npm run demo
```

1. In Chrome, open `chrome://extensions`, turn on Developer mode and choose **Load unpacked**. Select the generated **dist** folder.
2. Open http://127.0.0.1:4173/ using that exact address. Keep the terminal running.
3. Choose **Record walkthrough**, **Apply**, a district and **Preview**. Use sample data. The name field is optional.
4. Choose **Reload demo**, change the layout to **Moved**, then **Start guide**. Repeat the steps. Try **Duplicate**, **Missing** and **Renamed** to see pause and confirmation behavior.
5. Reload the demo to start again or delete the saved guide. The guide lives in extension storage on this Chrome profile. Stopping discards an unfinished recording. Reload the demo after stopping mid-form.

The scholarship walkthrough loads automatically on the local demo only. Matching uses explicit roles and labels, with one known alias. There is no external API. Guide playback never fills the form.

## Build a guide from a goal

Open Stepora on the local /practice page. Choose **Build from a goal**, type “dark mode kaise lagaye” and select **Suggest steps**. Review Settings → Appearance → Dark, save, then start the guide. Each click stays with the learner.

The planner understands selected phrases for dark/light mode, grid/list view, language, accessibility, help and filters. It uses visible approved controls or prefixes of saved paths on the same origin. Only /practice has built-in multi-step templates. The prompt stays out of extension storage. The host page may observe text in the panel, so keep private data out.

## Guide another page

On the local /practice page, record Settings → Appearance → Dark. Reload, set Button layout to Web component and replay. The same guide now reaches buttons inside open shadow roots. Closed roots and iframes remain unsupported. Visible controls assigned to open slots can use semantic matching.


The popup shows the current host and its saved button guide count. Open Stepora on a trusted page to try a button, tab or non-link menu item. A simple text label referenced by aria-labelledby can identify an icon button. Conflicting names and duplicate references are skipped. For search and low-risk choice controls see the 1.26 section below.

On /practice, record just Language settings, save and reload. Switch Button layout to Hindi labels and confirm भाषा when prompted during replay. Choose Hindi to read the story. Search My guides for “bhasha kaise badle”. The offline search can also match accessibility, help and filter guides. Review a suggested replacement before choosing it.


1. Open http://127.0.0.1:4173/practice or a trusted HTTPS page with supported buttons.
2. Click Stepora in the Chrome toolbar and choose **Open on this page**. The panel starts idle. Choose **Record buttons** to begin.
3. In the practice page choose **Settings → Appearance → Dark**. Review the steps, undo any unwanted step and save locally.
4. Reload, reopen Stepora, choose the Renamed layout and start the guide. Confirm Preferences only if it means Settings. Perform each action yourself.

The extension uses activeTab and scripting for user-requested injection. No permanent access to all sites is requested. An optional 15-minute same-tab reattachment is available in the popup. The recorder preserves [existing labels](src/controls.ts) and uses [semantic matching](src/semantic.ts) for unfamiliar controls. Clicks still perform the page’s own actions. Use only trusted, non-sensitive pages. A guide stores the origin and canonical labels or action fingerprints in this browser profile. Distinct paths are saved separately. Reopen on the intended page after navigation, or opt in to keeping the panel open in that tab. This mode has no iframe support or automatic clicking.

## Continue after navigation

1. Open http://127.0.0.1:4173/reading and activate Stepora from the toolbar. Choose Record buttons and click Settings. This navigates to a new page.
2. Reopen Stepora on page two in the same tab. Choose Continue recording, then Grid → Review steps → Save guide. This adds a second path for the same origin.
3. Return to page one and reopen Stepora. Choose Start guide, then Settings. On page two reopen Stepora and choose Resume guide. Check that Grid is highlighted as step two.

A checkpoint is eligible for 15 minutes after an accepted step or resume, scoped to one tab and origin. Without the keep-open opt-in, the next page needs your confirmation. Stepora does not store paths, so check the page yourself. Starting over, stopping, discarding or closing the panel clears progress. Completing a non-link step clears progress, while a final navigation link retains a short-lived completion receipt. A full browser restart loses temporary progress. Saved guides remain.

## One end-to-end check

- **Create.** On Original, record Apply → Year → Programme → District → Preview. Optional fields can be skipped or reordered. Changes to an answer do not add duplicate steps. Preview saves each distinct order as a separate guide. Repeated paths reuse their existing entry.
- **Transfer.** Reload and export JSON. Check the file contains only origin, version and step names. A second Chrome profile with the same extension and demo can import this file, review the steps and confirm saving. Each profile has a local library. Exports contain one path at a time.
- **Learn.** Choose Hindi or Bengali, switch to Moved and start the guide. Use different answers. Check each instruction and highlight follows the recorded order. The control labels remain in English.
- **Recover.** Before Preview, switch to Duplicate or Missing. Expect a pause. Switch to Renamed and confirm the alternative only if correct. The prompt must name Review application. Complete the guide.
- **Edit.** Reload, select a saved path and choose Edit steps. Move fields, add or remove optional steps and save a copy. Identical paths are deduplicated. Switch between saved guides to compare their order.
- **Listen.** During playback, click Voice off to enable speech or Repeat to hear the current step. Only installed local voices matching the selected language are used. A written hint appears if none is available. Audio stops on pause or exit.
- **Clean up.** Reload and confirm deletion of the selected guide. The exported file remains on disk until deleted separately.

## Checks

- `npm test` builds the extension and runs the simulated DOM suite. The suite mocks Chrome storage, visibility and trusted events.
- `npx playwright install chromium` and `npm run test:browser` run the extension in a fresh Chromium profile. The second suite injects the recorder into local fixtures and a mocked second origin using a disposable manifest. Toolbar activation is mocked in the local suite. Stop the demo server first to free port 4173.
- After source changes, rebuild, reload the extension and refresh the demo page.

## Search, recovery and sharing

During scholarship playback, clearing a completed selection takes you back to the earliest incomplete step. Other completed selections keep their checkmarks. A renamed action needs fresh confirmation. Pause instructions follow the selected language.

Local search ranks a small set of known goals using TF-IDF similarity. It can decline weak matches. Target resolution uses a separate set of supported roles, labels and aliases. Instructions use translated templates. No model API key is required.

**Optional · [Cloud reader](https://stepora-guides.vercel.app/)** — Choose Try a sample guide → Create 30-minute link. Open the QR or link on another device. In Find a step, enter জেলা. Refresh opens on the creator page and try Revoke link. Reopen the cloud reader in the same browser to manage active links. The extension also offers My guides → Share link → Review for cloud sharing for saved scholarship paths. Creating a cloud link is optional. Toolbar JSON and private answers stay out of cloud storage.

The creator session uses a one-hour browser cookie. No email account or cross-device login is included. Opens include reloads and stop counting at 500. A copied guide may outlive revocation. The reader matches a limited vocabulary locally and cannot answer general questions.

**Local temporary reader** — Build the project, run npm run demo and choose My guides → Share link → Temporary link & QR on a scholarship card. Review the steps before creating a link. Open the reader without an extension on the same computer, switch languages and refresh the open count. Keep the creator tab open to revoke. Links last up to 30 minutes and disappear on restart. The offline phone QR contains plain step names. Copies of text cannot be revoked.

**Guided recovery** — On /practice, record Settings → Appearance → Dark with the Original layout. Reload and choose Night mode before starting the saved guide. Check the offline suggestion, then confirm if appropriate. Focus target moves keyboard focus. Press Enter yourself. Two alternatives demonstrates a deliberate pause. Retry match rescans the page. Previous step moves the guide back without undoing a page action. The progress bar counts completed steps in the current run.

**Try a guide** — Open My guides → Try a 3-step tour. Follow the outline to change the sample workspace theme. You can replay the tour without running a server. For a saved toolbar guide, choose Edit steps, reorder or remove a step and save a copy. Check that the shortened sequence still works on the original site. The editor cannot check the live page from the dashboard.

**Multiple guides per site** — Save both practice workflows. Reopen the toolbar and select a saved path by its last button and sequence. To transfer one, choose My guides → Export toolbar JSON. The file shows the site origin and button names. Review these before sharing. On another device, use Import toolbar JSON and check every step before saving. Open the starting page yourself and launch Stepora. No local demo server is needed for a supported HTTPS site.

**Offline smart search** — Record Settings → Appearance → Dark in the practice portal and save. In My guides, try “dark mode kaise lagaye” or “কালো থিম চাই”. Check the suggested step. Switch Smart search off to compare literal results. With a saved scholarship path, try “छात्रवृत्ति”. Search only retrieves saved paths and never starts one. No API key required.

**My guides** — Open the extension popup and choose My guides. Search saved steps, filter by guide type or remove a guide after confirmation. Share a scholarship path with another Stepora user who has the practice server running. Open the link in a new tab and review before saving. The link carries step names only. Toolbar guides stay local unless you export a file.

**Resume across pages** — Record three to five steps on a practice scholarship form, share a small JSON file and follow the guide in English, Hindi or Bengali. Translated step instructions are written templates. Edit step order, keep multiple paths locally and optionally hear instructions with an installed local voice. Scholarship matching uses rules. No remote AI or public hosting is involved.

## 30-day roadmap

| Days | Deliverable |
| --- | --- |
| 1–3 | Define the problem, architecture, privacy boundaries and demo cases |
| 4–7 | Build the desktop Chrome extension and a mock portal with two layouts |
| 8–11 | Record actions locally and test that typed values stay private |
| 12–15 | Highlight targets, support keyboard navigation and recover from a wrong turn |
| 16–19 | Evaluate adaptive matching and AI-assisted instructions against a deterministic baseline |
| 20–22 | Build the guide editor, dashboard and revocable sharing links |
| 23–25 | Add Hindi, English and Bengali guidance with text fallback |
| 26–28 | Run end-to-end tests, review permissions and ship a runnable build |
| 29–30 | Verify the release, documentation and development evidence |

Live assistance and community publishing are stretch goals. The first demo should work without a paid API.

[Architecture and acceptance tests](docs/architecture.md) · [Contributor guide](AGENTS.md) · [Development evidence](evidence/README.md)

## Compatibility checks

After building, stop the running demo and install Chromium as described above.

- `node tests/screens.mjs` checks five pages at nine viewport sizes with simulated extension APIs.
- `node tests/load.mjs` checks the loopback reader at 1, 10, 50 and 100 concurrent clients.
- `node tests/public.mjs` contacts four fixed public pages using a disposable test manifest. The hosted walkthrough exercises recording and playback. The other checks open and dismiss the panel without acting on the underlying page. External availability can vary.

## Try form guidance in 1.6

Start the demo and visit http://127.0.0.1:4173/forms. Open Stepora from the toolbar, enable it on this page and choose **Guide form fields**. Pick the workshop or job search form. Try a different instruction language, focus the highlighted field and use Next or Previous. Finish ends the guide without submitting. Use sample data only.

Guidance covers ten recognized labels on supported text, search and select fields. Instructions are available in English, Hindi and Bengali. An unrecognized field may be skipped, so finishing does not certify that the form is valid or complete. This feature does not record answers or save a replay.

## Resume after a change in 1.7

On /forms, guide the workshop form. Choose Next field twice to reach Language. Click **Add district field** on the practice page. Review the updated order, then select **Resume at District** or **Restart form 1**. Remove the field to try the reverse transition.

Stepora remembers which instructions you passed during this guide. It does not check whether an answer is complete. Only consecutive unchanged steps from the beginning carry over. Closing the guide or reloading clears this progress.

## Choose a language before starting in 1.8

Open **Guide form fields**. Select English, हिन्दी or বাংলা above the list. The field list, instructions, voice controls, pause messages and completion screen follow that choice. Switching language during guidance keeps the current step. The choice lasts for this guide. The website itself stays in its original language. Audio depends on a compatible local voice.

## Required fields only in 1.9

Choose **Guide form fields** on /forms. Under Workshop, **Required fields only · 2/3** covers Workshop and Time slot. **Restart with all supported fields** brings Language back. The shorter option appears when recognized fields include both required and optional controls. The count only includes supported fields marked with HTML required or aria-required="true". Visual stars alone do not qualify. Finishing guidance does not validate answers or submit the form.

## Review missing fields in 1.10

Finish the workshop guide with a blank topic. Choose **Missing · Workshop** to return directly to that field. Pick a sample topic and choose **Back to review**. The list updates on edits and resets. Use **Check again** if the site changes a selection silently.

The review uses the browser's missing-value signal for supported native required controls. **Check manually** means the browser cannot reliably check that field, including fields marked only with aria-required. The review cannot verify accuracy, custom requirements or eligibility. It never submits the form.

## Review length and format in 1.11

On /forms, start the job search guide with **Required fields only**. Type X in Job title and finish. Choose **Too short · Job title** to see the minimum length. Replace X with Developer and choose **Back to review**.

The full guide also checks supported optional controls. The review reads browser validity flags for length and format errors. A custom error or aria-invalid="true" can show **Flagged by site**. Stepora does not read answers, copy validation messages or trigger submission. Check the original site for details. **Check again** refreshes changes made without an input event. A clear list cannot establish that the server will accept an answer.

## Keep the field in view in 1.12

When the guide overlaps a highlighted form field, Stepora moves the panel to the side or above or below the field when space permits. Use **Move** to choose the position for the current step. Automatic placement resumes at the next field. Very small viewports or oversized controls can still require scrolling.

## Keyboard navigation in 1.13

Open **Guide form fields**. Choose a language and use Tab and Enter to select a form. On **Focus field**, use Left and Right to move between steps. Right on the last step opens review. Enter focuses the highlighted field. Use Ctrl + Shift + Space in that field to return to the guide. When revisiting an issue, Right on **Focus field** returns to review. Stop guidance returns focus to **Guide form fields**.

Arrow keys inside website inputs keep their normal editing behavior. The return shortcut is attached only to the current control. Some operating systems and input methods reserve shortcuts. Tab navigation remains available.

## Pause guidance in 1.14

Choose **Pause guidance** during a step or correction. Esc also works while **Focus field** has keyboard focus. Stepora removes the highlight and the field shortcut. You can switch language or keep using the form. Audio stops when paused and can be turned back on after resuming.

**Resume guidance** checks the form before returning to your step. If supported fields changed, review the updated list. A form with detected sensitive controls is excluded. Progress stays in this open guide only. Stop, close or reload to discard it.

## Record a navigation link in 1.15

On the local /reading page choose **Record buttons**. Follow the underlined Settings link. On the next page reopen Stepora, continue recording and choose Grid. Review and save. On the starting page replay the guide. The link and the Settings button are separate targets.

Only a small set of approved link names is supported. The destination must initially have the same origin and open in the current tab. External destinations, downloads and modified clicks are skipped. Stepora stores the origin and a label such as **Link · Settings**, without a destination path, fragment or query. Check the destination yourself before clicking. Matching a label cannot verify a destination, redirects or site scripts.

## Open and close sections in 1.16

At /reading, start recording and choose the triangular Settings disclosure below the Settings link. Open it and close it. Review and save the two steps, then replay. Try opening the section before replay. Choose Continue to keep it open for the first step.

In 1.16 only native details elements with an approved first summary label are supported. The recorder checks for a state change after the click. Section text is excluded from saved steps. A renamed or duplicate summary pauses playback. The next version extends this behavior to selected custom controls.

## Guide a setting change in 1.17

1. On /reading, choose **Record buttons**, expand **Advanced** and turn **High contrast** on. Turn it off again and close Advanced. Review and save the guide.
2. Pick **Build from a goal** and choose **High contrast**. The suggested saved path stops at the first enable step. Review the suggestion before saving. Try हाई कॉन्ट्रास्ट or হাই কনট্রাস্ট in the goal box.
3. Replay with the setting already enabled. Use **Continue** to keep it on when the enable step appears.

The extension checks approved controls with a single aria-controls panel and aria-expanded, or a switch with aria-checked. It allows up to 750 ms for a state update. A missing panel, conflicting state, duplicated label or replaced target can interrupt the guide. Only the approved action and name are saved for each step. Switches report the site's declared state. Stepora cannot verify the site's visual effect or whether a preference persists after reload.

## Edit and try toolbar guides in 1.18

From **Review steps**, choose **Edit steps**. Select a step by number, move it up or down, or remove it. Keep at least one step. Undo and redo are available during the edit. **Apply to draft** returns to review. **Save guide** stores the resulting sequence. An identical sequence reuses its existing entry.

For a saved path choose **Edit a copy**. Cancel to keep the original selection. Saving a changed sequence leaves the original available under Saved paths.

**Try draft** lets you follow a draft on the current page. Use **Back to draft** to stop early. Completing the trial returns to review. The trial does not save a new guide or roll back your actions on the site. Use trusted practice pages. Version 1.19 extends this to same-origin navigation.

## Try a multi-page draft in 1.19

1. In /reading, record the Settings link, reopen Stepora on page two and continue recording. Choose Grid and Review steps.
2. Choose **Try draft**. Return to page one in this tab. Reopen Stepora and choose **Resume trial**. Follow Settings and reopen Stepora on page two. Confirm that Grid is next, then resume and choose Grid.
3. Review the draft. Reloading and reopening Stepora offers **Review draft**. Only **Save guide** adds the sequence to the guide library.

Keep the same origin and tab. Each checkpoint is available for 15 minutes from its last write. Explicitly closing the panel, discarding progress or closing the tab clears progress. Opening Stepora on another origin in that tab drops the checkpoint. Unapplied editor changes are temporary. To return to review early use **Back to draft**. Page actions are real and Stepora cannot undo them.

## Follow guides across sites in 1.20

In the Stepora popup, expand **Guide queue**. Add up to five different saved toolbar guides in order. Move a guide up or remove it to adjust the plan. Visit the first site in the same tab. Check the exact origin and starting page. Choose a language and **Prepare next guide**, then **Open on this page** and **Resume guide**. An idle panel refreshes automatically. Finish or discard any active work before preparing another guide. Once finished, visit the next site yourself and repeat.

Preparation removes that entry from the queue. A pending guide or draft in the tab blocks preparation. The remaining queue expires 15 minutes after its last change and is removed on tab close. Clear queue leaves saved guides and prepared progress alone. Removed guides become unavailable. The popup displays site names and guide labels, so avoid sharing your screen while reviewing private guides. No automatic visits, cross-site draft transfer or new persistent host permissions are involved.

## Pause and resume in 1.21

Use **Pause guide** or **Pause trial** to stop watching clicks without closing the panel. The current step and instruction language are kept in this tab for up to 15 minutes. Resume rechecks progress and the saved guide before highlighting anything. If the checkpoint expires, restart the guide. Save important drafts before taking a longer break. The close button discards progress.

When a queue entry is ready, an open idle panel offers **Resume guide** immediately. With no panel, use **Open on this page** first. A recording with zero steps also blocks preparation. Finish or discard it to continue.

The build verifies that the npm package, lockfile and manifest versions agree. It generates four PNG sizes from the Stepora stair logo for the Chrome toolbar and extensions page. Reload the unpacked extension after rebuilding to pick up new code and icons.

## Restore completion after a link in 1.22

Record a single Settings link on /reading, save the guide and replay it from the starting page. When the final link navigates, reopen Stepora in the same tab and origin. The panel shows Guide complete with the full progress count for up to 15 minutes from the last click. Back to guide or closing the panel dismisses the receipt. A completed receipt does not block preparing the next queued guide. This confirms the expected click, not the destination content or success of the underlying task. Toolbar activation and the reviewed-label vocabulary are unchanged.

## Keep the panel on the current site in 1.23

Open the toolbar popup and check **Keep Stepora open in this tab for 15 minutes**, then choose Open on this page. On a normal full reload or same-origin navigation, Stepora reattaches to the same tab if Chrome still grants temporary access. Active recordings, guides and trials continue automatically during this window. Pause recording or Pause guide keeps progress for manual resume. Review drafts and prepared queue entries still need confirmation. Completed final links show their receipt. Closing the panel, changing origin, losing access, expiry or closing the tab ends reattachment. No new host permission or URL history is requested. The guide never performs the learner’s action. If Chrome prevents reattachment, open the panel manually.

## Reviewed Wikipedia appearance preferences in 1.24

On English Wikipedia, Stepora recognizes the native Text, Width and Color appearance radio groups (plus a local regression fixture). Record a different option to create a step; clicking an already selected radio does not count as a change. The saved descriptor contains only the reviewed group and option, never the radio value, DOM identifier or page path. On replay, an already selected preference offers Continue rather than changing it. Missing, ambiguous, unknown and unrelated form controls remain excluded. The reviewed same-site navigation labels now also include Contents, Main page, Talk and Help page on English Wikipedia; cross-origin and edit-query links remain excluded for these additions.

An explicitly started recording now preserves its zero-step state across permitted same-tab reloads. Resume is explicit outside a live keep-open session. Use the 15-minute reattachment opt-in from 1.23; if access ends, reopen manually. The original page panel is destroyed on full navigation and a new one is attached, so a brief disappearance is expected.

## Wikipedia menus and safe navigation in 1.25

On English Wikipedia, the two reviewed Vector dropdowns (Main menu and Tools) now record an explicit open or close action. Clicking their visible label or activating their native checkbox changes the menu state; Stepora verifies the state and never toggles the menu for the user. An already-correct menu state offers Continue. Implicit dismissal by clicking elsewhere is not recorded.

Main menu supports Help, Contents, Main page, Contact us, Current events, Random article, About Wikipedia, Learn to edit, Community portal, Recent changes and Special pages at their reviewed destinations. Main page in the menu is distinct from the top page tab. Tools supports Read, View source, View history, What links here, Related changes, Permanent link and Page information, with separate names for Tools versus the top tabs. The protected View source link uses MediaWiki's action=edit URL; this is accepted only for the explicit protected-source portlet and its exact two query keys. Normal Edit, account/login, upload, download, donation, link-shortening, external projects, unreviewed queries and arbitrary page links remain outside scope. No URL, title parameter, revision ID, DOM ID or checkbox value is saved. Duplicates in the same context pause; no guessing. Random article may lead to a different page each time.

See the keep-open option above for the current navigation behavior. Older saved guides remain valid; record a new guide if a previously uncounted menu opening must be included.

## Cross-site recording in 1.26

Open Stepora on a trusted HTTPS page. Optionally enable **Keep Stepora open in this tab for 15 minutes**, choose **Open on this page** and start **Record buttons**. After a full same-origin load choose **Continue recording** or **Resume guide**. Without the opt-in, reopen Stepora first.

- Use a visible, named button, icon, menu, section, safe same-origin link or choice control. For menus that expose state, open and close are separate steps. A selected state can be acknowledged with **Continue**.
- Click a recognized search field or tab into it. To add a typing marker, choose **Allow search typing step** before typing a non-sensitive example. Permission resets when leaving recording or reloading. Stepora never reads the query. The page itself can send searches as you type.
- Native dropdowns record a selection change. Learners choose their own value. Ordinary text, credentials, submission, workflow execution, destructive actions, unknown query parameters and ambiguous controls are outside this path. A site can change behavior behind a button. Inspect each destination before clicking.
- The extension stores an action and a matching fingerprint for new controls. The current label appears during replay. Saved lists show action captions. Fingerprints can reveal likely controls by guessing, so treat exported guides as private.
- To run the optional public checks on Linux, install Playwright Chromium, Xvfb, xauth and libXtst, build, then run `node tests/public.mjs`. The headed test adds a keyboard shortcut for the extension action to a temporary copy, opens the popup and uses its existing controls. It grants no new host permissions. A skipped or failed public check is not a pass.

## Public navigation in 1.26.1

A compact menu, search or close glyph can be a step even when the site uses a wrapper instead of a native button. Use a named control when the glyph is ambiguous. The recorder can distinguish matching controls in separate component or landmark contexts. Identical controls in the same context still pause.

Recognized GET search fields include query comboboxes and a single search box backed by an external provider. Only focus and the optional typing marker qualify. Do not enter private information. Submitting a search, selecting a personalized suggestion or following an unreviewed external result is outside this guide. The optional 15-minute follow setting still applies to the same tab and origin. Choose **Continue recording** after reload.

## Text field focus in 1.27

Click or Tab into a supported text field during recording. Leaving the field and returning creates another focus step. Clicking inside the same focused editor or typing a message does not add steps. On replay, **Focus text field** asks the learner to focus the highlighted field. Stepora never sends a message.

For searches, enable **Allow search typing step** and enter a non-sensitive example. **Type your own search** represents an insertion, not the search term. The learner provides their own query. Ordinary editors remain focus-only. Recheck the highlighted field before entering anything. Unsupported, sensitive or indistinguishable targets can be skipped. Use **Guide form fields** for dedicated form walkthroughs.

## Menu and topic navigation in 1.27.1

Links with button semantics and a bare fragment can open menus. Search and filter fields now use separate matching identities. On eligible heading-based tiles in a grid, Stepora can record **Choose card** even when a site attaches the handler separately. Check the destination yourself. The extension cannot verify a route hidden in a page handler. It does not run the handler or select the card on your behalf.

A recorded header search and a menu filter may both display **Focus search**. With the optional typing step enabled, enter your own filter on replay to reveal the same topic. Continue recording or resume the guide when prompted after navigation.

## Embedded sections and pickers in 1.28.0

When a text combobox exposes a unique ID and an expanded list, Stepora can guide focus and then prompt **Choose your own option**. Select an option yourself. The choice is not stored. If the ID changes, replay may pause. Search suggestions and form-owned choices are excluded from this feature.

A visible same-origin iframe can expose expandable tabs and disclosure buttons. The guide checks that the expanded state changed. This does not grant access to other sites. Named icon buttons implemented as bare fragment links can also be matched, including map zoom controls. The existing opt-in 15-minute follow setting is unchanged.

## Filter dropdowns in 1.28.1

A filter can show that a selection is applied while its menu is closed. Stepora follows the expanded state for dropdowns. If a popup button only exposes its applied state, the guide can record a press. It does not select or apply a filter for you. A filter opener inside a search form must be an explicit non-submit button in an eligible same-origin GET form. Replaced triggers must still match uniquely.

## Recorder changes in 1.29.0

New search steps distinguish named search boxes. A renamed field or an older guide without enough identifying information can pause. Record that search step again if necessary. Identical fields that cannot be distinguished still pause. The typing marker asks the learner to supply their own query.

A quick follow-up button press can now be retained while a popup opens. Direct same-origin disclosure frames are checked again when revealed. Password and verification labels associated with fields are checked before recording focus.

## Recorder changes in 1.30.0

Review waits briefly for a pending menu. Native choices made while it opens stay in order. If a link loads another page before confirmation, a trusted launcher click can appear as “Press menu button”. Continue recording in the same tab. The optional 15-minute panel setting is unchanged.

For supported list comboboxes, select your own option with the mouse or highlight it and press Enter. No option value is saved. A button moved to a differently named section may pause the guide. Re-record that step if an older guide lacks the section context.

## Focus and navigation in 1.31.0

Record buttons can mark focus on distinct contact fields when a name and email group is identifiable. Paired job and location searches can be recorded separately. A focus step never requires filling the field. Only search supports an optional typing marker. Do not leave a page with unsaved changes just to finish a guide.

A search picker's icon-only Cancel button and same-origin navigation with a simple author filter can now be matched. A generic Cancel action, a standalone login email, and a Leave Page confirmation remain excluded. Use Move if the panel covers a field.

### 1.31.2 navigation

Same-origin header and navigation links can carry a validated page impression. The guide ignores its rotating ID when matching. You still choose each link yourself.

## 1.32.0 — Generic navigation controls

The recorder and matcher recognise compact, pointer-enabled navigation widgets without native button markup when their navigation context and label/glyph supply sufficient evidence. Nested icons map to a single enclosing control. The new `Activate control` action stores only an origin-bound fingerprint; it does not store the notification count, text, selector or destination. Activation is learner-performed and does not assert that a custom widget actually opened. Explicit stateful controls still require a verified state change. Unknown, sensitive and ambiguous controls pause or are skipped.

Run `node tests/publicDynamic.mjs` after the build to check the actual extension bundles on anonymous public pages. See the evidence index for actual results and limitations.
