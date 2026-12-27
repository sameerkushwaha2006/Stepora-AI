# Stepora AI

**Teach once. Guide anyone.**

Stepora is a planned Chrome extension for people who keep asking “Where do I click next?” A creator demonstrates a task once. A learner follows the same steps on the live page, using their own information.

**Status — Day 1, design.** No installable extension yet. The first milestone is a local demonstration on a mock scholarship portal.

## First walkthrough

1. A creator starts recording and selects **Apply**, **District** and **Preview** on the demo site.
2. Stepora saves the actions and target descriptions locally. The creator reviews the instructions before sharing.
3. A learner opens the guide. Stepora highlights the next control and waits for the learner to act.
4. The site moves **Preview**. Stepora should still find it by its role and label. If two controls match, the guide pauses.
5. The learner checks their own details and decides whether to submit. Stepora never submits the form.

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
