# Full SDD workflow

## Configuration
- **Artifacts Path**: {@artifacts_path} → `.zenflow/tasks/{task_id}`

---

## Agent Instructions

---

## Workflow Steps

### [x] Step: Requirements
<!-- chat-id: 2cfd3045-7fe1-455d-8eff-4de8dc61afd9 -->

Create a Product Requirements Document (PRD) based on the feature description.

1. Review existing codebase to understand current architecture and patterns
2. Analyze the feature definition and identify unclear aspects
3. Ask the user for clarifications on aspects that significantly impact scope or user experience
4. Make reasonable decisions for minor details based on context and conventions
5. If user can't clarify, make a decision, state the assumption, and continue

Focus on **what** the feature should do and **why**, not **how** it should be built. Do not include technical implementation details, technology choices, or code-level decisions — those belong in the Technical Specification.

Save the PRD to `{@artifacts_path}/requirements.md`.

### [x] Step: Technical Specification

Create a technical specification based on the PRD in `{@artifacts_path}/requirements.md`.

1. Review existing codebase architecture and identify reusable components
2. Define the implementation approach

Do not include implementation steps, phases, or task breakdowns — those belong in the Planning step.

Save to `{@artifacts_path}/spec.md` with:
- Technical context (language, dependencies)
- Implementation approach referencing existing code patterns
- Source code structure changes
- Data model / API / interface changes
- Verification approach using project lint/test commands

### [x] Step: Planning

Create a detailed implementation plan based on `{@artifacts_path}/spec.md`.

1. Break down the work into concrete tasks
2. Each task should reference relevant contracts and include verification steps
3. Replace the Implementation step below with the planned tasks

Rule of thumb for step size: each step should represent a coherent unit of work (e.g., implement a component, add an API endpoint). Avoid steps that are too granular (single function) or too broad (entire feature).

Important: unit tests must be part of each implementation task, not separate tasks. Each task should implement the code and its tests together, if relevant.

If the feature is trivial and doesn't warrant full specification, update this workflow to remove unnecessary steps and explain the reasoning to the user.

Save to `{@artifacts_path}/plan.md`.

### [ ] Step: Confirm runtime inputs and integration choices

Implementation choices for this task:

- Google Sheet source: server-side fetch from a published Google Sheets CSV export URL provided through environment configuration
- Geocoding: server-side adapter behind an integration interface, with the concrete HTTP provider configured through environment values rather than embedded in application logic
- Map rendering: client-side interactive map component behind presentation components so provider details stay out of application logic
- Urgency threshold: configuration value with a default of 60 days
- Geocode caching: repository-managed JSON cache read through data-access helpers so page loads can reuse previously resolved addresses

Prerequisites to confirm before coding:

- define the environment variables needed for the sheet URL and geocoding provider
- confirm the repo will carry a JSON geocode cache file for the first implementation slice
- verify `.gitignore` remains appropriate before any dependency installation or generated-file workflow

Implementation work in later steps should stop and surface the gap if the sheet access configuration cannot be supplied.

Verification:

- document the chosen environment/config inputs in code or task notes as they are introduced
- confirm the chosen approach still respects the separation between data access, integrations, application logic, and presentation

### [ ] Step: Build the driving-route data pipeline

- Extend `application/driving-routes/contract.ts` or adjacent typed modules to model:
  - raw sheet rows
  - normalized driving-route records
  - geocoded locations
  - issue entries for invalid and duplicate rows
  - presentation view models for map points and read-only detail display
- Add server-side sheet-reading helpers under `lib/` that load the Google Sheet CSV source into raw row objects
- Add parsing and normalization helpers that convert raw rows into typed records without pushing source-shape logic into UI code
- Add urgency classification and issue-detection logic for:
  - missing required fields
  - unmappable addresses
  - duplicate coordinates from the same address string
- Add geocode-cache read helpers and geocoding integration seams so application logic receives resolved-or-unresolved addresses instead of provider-specific responses

Verification:

- run `npm run lint`
- run `npm run build`
- verify by inspection that UI files do not directly parse sheet rows, geocode addresses, or compute urgency
- verify duplicate and invalid-row outcomes are represented in typed outputs before presentation work begins

### [ ] Step: Implement the map view presentation

- Replace the scaffolded home page with the driving-route map workflow or route to a dedicated map page within `app/`
- Add presentation components under `components/` for:
  - the map shell
  - colored circle markers
  - tooltip content
  - read-only location detail modal
  - invalid-row and duplicate-row issue sections
- Ensure mobile layout places supporting details and issue sections below the map
- Keep the page read-only and focused on the owner’s operational workflow

Verification:

- run `npm run lint`
- run `npm run build`
- manually verify the page renders a map-oriented layout, tooltip trigger, modal trigger, and issue sections
- manually verify the mobile layout stacks the support content below the map

### [ ] Step: Connect data to the UI and handle edge cases

- Wire the server-side data pipeline into the page loader so mapped locations and issue entries flow from the application layer into presentation components
- Ensure urgent locations render red and non-urgent locations render blue according to the configurable threshold
- Ensure invalid rows do not render as map points and instead appear in the issue list
- Ensure duplicate rows remain visible on the map and also appear in the issue list with a short issue label
- Ensure tooltip and modal content use the normalized record and full-row display data rather than re-parsing raw sheet values in the UI

Verification:

- run `npm run lint`
- run `npm run build`
- manually verify:
  - urgent vs non-urgent color output
  - invalid rows excluded from the map
  - duplicate rows shown on the map and in the issue list
  - tooltip content shows business name and address
  - modal content shows the full read-only row

### [ ] Step: Final verification and capture

- Run the planned repo validation commands after the feature is integrated
- Review the implementation against `.zenflow/tasks/new-task-86ca/spec.md` and `docs/project/BOUNDARIES.md`
- Update this `plan.md` with completion status and concise verification notes for each implementation step
- If implementation introduces stable repo-specific conventions that are not already documented, update the relevant `docs/project/*` file in the same change set

Verification:

- run `npm run format:check`
- run `npm run lint`
- run `npm run build`
- perform a boundary check against `docs/project/BOUNDARIES.md`
- record what was verified and how it was verified before closing the task
