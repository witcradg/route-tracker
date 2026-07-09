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

> **Historical note.** Earlier revisions of this document also proposed a local
> `pre-push` hook to block the first push until a CI plan existed. That guard was
> built on 2026-04-07 — two days *after* the repo was first pushed — so it never
> gated publication and instead silently blocked every push for three months. It
> was removed on 2026-07-09 (commit `1588238`). Do not rebuild it. The CI plan
> above stands on its own; Phase 1 is still unimplemented.
