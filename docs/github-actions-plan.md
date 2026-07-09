# Route Tracker — GitHub Actions Capture

## Why this matters

Route Tracker is a good low-risk repo for establishing an early GitHub Actions pattern.

The goal is **not** to start with deployment automation.
The goal is to make the repo reliably answer two questions:

1. **Did this change break the repo?**
2. **Did this change weaken the structure of the repo?**

GitHub Actions should be treated here as the repo's **automated verification and guardrail layer**.

---

## Recommended first role for GitHub Actions

For Route Tracker, GitHub Actions should serve as:

**the automated verification and guardrail layer for an early-stage spec-driven app**

Start with repo trust and structural discipline first.
Do not begin with release automation, issue bots, or heavy CI complexity.

---

## What to add first

### 1. PR Verification

Purpose:
Every pull request should answer, “does this change still meet the repo’s baseline quality bar?”

Suggested trigger:
- pull requests to `staging`
- later, possibly `main` if `main` becomes protected or release-oriented

Suggested checks:
- install dependencies
- lint
- typecheck
- tests
- optional build

Why this matters for Route Tracker:
The repo is still defining its seams around:
- spreadsheet ingestion
- parsing and normalization
- geocoding/data shaping
- map display boundaries

These are exactly the kinds of moving parts that benefit from immediate verification.

---

### 2. Architecture Guardrails

Purpose:
Prevent early structural drift while the app is still forming.

Suggested checks:
- required directory or file placement conventions
- banned imports across layers
- no integration logic leaking into UI files
- no direct external data access from presentation components
- optional checks for planning/docs artifacts on architecture-sensitive changes

For Route Tracker, the boundaries worth protecting early are:

- presentation
- application/data shaping
- integration/data access
- mapping/rendering layer

Even if those boundaries are still lightweight, this is the easiest stage to enforce them.

---

## What not to add yet

Do not start with:
- auto-deploy workflows
- release packaging
- issue triage bots
- scheduled jobs
- heavy matrix testing
- broad marketplace automation

The early win is not “more automation.”
It is **better repo discipline with low overhead**.

---

## Practical first-pass automation plan

### Phase 1 — Baseline repo trust

Goal:
Every PR answers, “does it still work at a basic level?”

Add:
- `pr-verification.yml`

Checks:
- install
- lint
- typecheck
- tests
- build

Exit condition:
- PRs cannot quietly break the basic dev contract

---

### Phase 2 — Structural protection

Goal:
Prevent the repo from turning into a mixed-concern prototype.

Add:
- `architecture-guardrails.yml`

Checks:
- custom boundary-check script
- forbidden import checks
- expected file-location checks
- optional checks around architecture-sensitive changes

Exit condition:
- data access, parsing, mapping, and UI concerns stay separated

---

### Phase 3 — Spec-driven reinforcement

Goal:
Align repo automation with the planning workflow.

Possible later checks:
- PR template enforcement
- require plan/work artifact updates for larger changes
- validate changed docs when architecture-related files are touched
- enforce lightweight summary or rationale blocks on sensitive changes

This is where Actions starts to reflect the system, not just the codebase.

---

## Route Tracker-specific truths to protect

1. **Spreadsheet access is an integration concern**
   - Reading from Google Sheets, public URLs, or other source access should stay isolated.

2. **Parsing and normalization are not UI concerns**
   - Raw sheet values should become coherent domain objects in a dedicated seam.

3. **Map rendering should consume prepared data**
   - The map should not become the place where business logic or parsing is improvised.

4. **Experimental ingestion paths should stay controlled**
   - Spike code should not quietly become permanent mixed architecture.

---

## Recommended workflow names

- **PR Verification**
- **Architecture Guardrails**

That is enough for the first stage.

---

## Resurfacing note — before publishing Route Tracker to GitHub

Before creating the GitHub repo or doing the first push, confirm:

- Is the repo ready for a minimal CI baseline?
- Is there at least a stub GitHub Actions plan or placeholder workflow strategy?
- Are the intended architectural seams named clearly enough to guard?

If not, create a lightweight stub before publishing.

---

## Local reminder / block strategy

### Best option

Use a **local Git `pre-push` hook** to stop the first push until a small stub file or marker exists.

Why:
- Git’s `pre-push` hook is specifically designed to run before `git push` and can block the push by exiting non-zero.
- `package.json` scripts are useful helpers, but they do **not** automatically intercept a raw `git push` by themselves.

### Practical pattern

Use `package.json` to support setup, not enforcement by itself.

Recommended split:
- **Git hook** = actual enforcement/block
- **package.json** = installs or re-installs the hook, and possibly runs the reminder script manually

### Example reminder conditions

Block push unless one of these exists:
- `docs/github-actions-plan.md`
- `.github/workflows/pr-verification.yml`
- `.repo-ready-for-github`
- another explicit marker you choose

### Suggested policy

For the first push only, block until one of the following is true:
- a stub GitHub Actions plan exists
- a placeholder workflow exists
- an explicit override marker exists saying the repo is intentionally being published before CI

This keeps the block intentional rather than annoying forever.

---

## Recommended implementation approach

### Option A — best fit
Use:
- `.githooks/pre-push`
- Git config pointing hooks to `.githooks`
- `package.json` script to install/setup hooks

This keeps the reminder versioned with the repo.

### Option B — lighter but less durable
Use:
- local `.git/hooks/pre-push` only

This works, but is easier to lose and less visible to future-you.

---

## Practical recommendation

For Route Tracker, use a versioned hook strategy:

1. Create `.githooks/pre-push`
2. Make it block the push when no CI-plan marker exists
3. Add a `package.json` script such as `setup:hooks` to wire Git to `.githooks`
4. Remove or soften the block after first publish if it becomes noisy

---

## Best concise decision

**Yes — introduce a first-push reminder/block.**
But do it with a **Git `pre-push` hook**, not with `package.json` alone.

Use `package.json` only to help install or maintain the hook.

---

## Resume prompt

When returning to this later, ask:

**“Before publishing Route Tracker to GitHub, set up the local first-push block/reminder and create the minimal GitHub Actions stub plan.”**
