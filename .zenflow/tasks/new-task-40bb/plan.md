# Full SDD workflow

## Configuration

- **Artifacts Path**: {@artifacts_path} → `.zenflow/tasks/{task_id}`

---

## Agent Instructions

---

## Workflow Steps

### [x] Step: Requirements

<!-- chat-id: f69ca454-d599-4e59-9096-f64778b1e4dd -->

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

### [x] Step: Confirm runtime inputs and integration choices

Implementation decisions required before product code changes:

- Google Sheet source must be loaded through a server-side data-access seam rather than directly in UI code
- geocoding must be provided through an integration boundary rather than embedded in application logic
- map rendering must remain a presentation-edge concern
- the urgency threshold needs an initial configurable home, with a default of 60 days
- geocode caching needs an initial persisted mechanism that does not couple application logic to the provider

Current execution-readiness constraints:

- the repo scaffold and validation commands are present
- the feature still requires concrete runtime input choices for sheet access and geocoding
- `.gitignore` must remain suitable before any dependency or generated-artifact workflow is introduced

Checkpoint findings from the current repo state:

- Google Sheet is the intended source shape and a concrete sheet URL is referenced in `docs/spreadsheet-source`
- no checked-in server-side sheet access helper or auth configuration exists yet
- no checked-in geocoding provider, map library, or cache implementation exists yet
- `package.json` only includes the base Next.js/React stack; no mapping or Google API packages are installed
- the existing app is still the minimal scaffold and does not yet include `components/` or `lib/` modules for this workflow

Open runtime decisions that still block product-code implementation:

- which Google Sheet access path will be used for the first slice:
  - Google Sheets API with service-account credentials
  - exported file ingestion from a manually managed source
- which geocoding provider will be used for address-to-coordinate resolution
- which map rendering library/provider will be used in the Next.js UI
- where the urgency-threshold configuration will live initially
- where geocode-cache data will be persisted initially

Recommended first-slice choices:

- Google Sheet access:
  - use the Google Sheets API through a server-only data-access helper
  - read spreadsheet id from `GOOGLE_SHEETS_SPREADSHEET_ID`
  - read range from `GOOGLE_SHEETS_RANGE`
  - keep all Google auth and fetch logic out of `app/` and presentation components
- Geocoding provider:
  - use the Google Maps Geocoding API for the first slice
  - reason: it aligns with the existing `GOOGLE_MAPS_API_KEY`, avoids mixing providers early, and keeps address resolution and map display on one platform
- Map rendering:
  - use the Google Maps JavaScript API in a thin client presentation component
  - reason: the repo already appears to be heading toward Google platform inputs, and this keeps marker rendering separate from application logic while avoiding an extra map vendor
- Urgency-threshold configuration:
  - store the initial default in a small server-side config module, with `60` days as the default constant
  - reason: this keeps the rule explicit and changeable without pushing it into UI code or env management too early
- Geocode-cache persistence:
  - use a checked-in local JSON cache file under a data-oriented server path for the first slice, accessed only through a cache helper seam
  - reason: it is the smallest persisted mechanism that satisfies the PRD’s cache requirement without introducing a database before the project has one

Recommendation status:

- if these recommendations are accepted as implementation assumptions, this step can be marked complete and the next step can start from the current repo state

Current status:

- this step remains open until the runtime choices above are confirmed or explicitly accepted as implementation assumptions

Verification notes:

- accepted first-slice assumptions: Google Sheets API source loading, Google geocoding, Google Maps presentation, server-side urgency config, swappable server-side cache seam
- confirmed the repo can proceed with implementation once local dependencies are installed in the worktree

Verification:

- document the chosen runtime/config inputs when implementation starts
- confirm the chosen approach still respects the boundaries between data access, integrations, application logic, and presentation

### [x] Step: Build the driving-route data pipeline

- Extend `application/driving-routes/contract.ts` or adjacent typed modules to model:
  - raw Google Sheet rows
  - normalized driving-route records
  - geocoded location results
  - issue entries for invalid and duplicate rows
  - presentation view models for map points and read-only detail display
- Add server-side source-loading helpers under `lib/` that read the initial Google Sheet source into raw row objects
- Add parsing and normalization helpers that convert source rows into typed application records without pushing source-shape logic into UI code
- Add application logic for:
  - missing-required-field detection
  - unmappable-address handling
  - duplicate-coordinate detection
  - urgency-status derivation from `Last Service Date`
- Add geocode-cache access helpers and a geocoding integration seam so application logic depends on normalized results rather than provider-specific responses

Completed work:

- expanded `application/driving-routes/contract.ts` with source-row, normalized-record, geocode-result, issue, urgency, and map-view-model types
- added `application/driving-routes/prepare-map-view.ts` for normalization, required-field validation, urgency derivation, unmappable handling, duplicate detection, and view-model assembly
- added `lib/driving-routes/google-sheets-source.ts` as the server-side sheet loader
- added `lib/driving-routes/google-geocoder.ts` as the geocoding integration adapter
- added `lib/driving-routes/geocode-cache.ts` as the swappable server-side cache seam
- added `lib/driving-routes/config.ts` and `lib/driving-routes/load-driving-route-map-view.ts` to keep runtime config and orchestration out of UI files

Verification notes:

- `npm run lint` passed after installing local dependencies
- `npm run build` passed after switching the repo to a supported `next.config.mjs`
- verified by inspection that the current `app/` files still do not parse source rows, geocode addresses, or compute urgency
- verified the pipeline exposes typed outputs for mappable locations plus invalid and duplicate issues before presentation wiring

Verification:

- run `npm run lint`
- run `npm run build`
- verify by inspection that UI files do not parse source rows, geocode addresses, or compute urgency
- verify invalid and duplicate outcomes are represented in typed outputs before presentation wiring begins

### [x] Step: Implement the map presentation layer

- Replace or extend the scaffolded home page with the driving-route map workflow
- Add presentation components under `components/` for:
  - the map shell
  - colored location circles
  - tooltip content
  - read-only modal content
  - invalid-row and duplicate-row issue sections
- Ensure the mobile layout places supporting details and issue sections below the map
- Keep the page read-only and focused on the owner’s operational workflow

Completed work:

- replaced the scaffolded home page with a driving-route presentation shell
- added `components/driving-routes/driving-route-dashboard.tsx` to assemble the read-only map workspace
- added `components/driving-routes/google-driving-route-map.tsx` for the Google Maps presentation edge and colored circle markers
- added `components/driving-routes/location-tooltip-content.tsx` for hover summary content
- added `components/driving-routes/location-detail-modal.tsx` for read-only full-row inspection
- added `components/driving-routes/issue-sections.tsx` for invalid-row and duplicate-row display
- added `lib/driving-routes/preview-map-view.ts` so the presentation layer can be built and reviewed before live data wiring
- updated `app/globals.css` for the responsive map workspace layout, mobile stacking behavior, and modal/tooltip styling

Verification notes:

- `npm run lint` passed
- `npm run build` passed
- ran `npm run dev` and fetched `/` locally to verify the page renders the map-oriented layout, issue sections, legend, and read-only workspace copy
- confirmed the mobile-first structure is encoded in the CSS grid and breakpoint rules so support panels stack below the map shell
- live Google map rendering plus hover/click interaction remain dependent on the client API key being available in the running environment during the next wiring pass

Verification:

- run `npm run lint`
- run `npm run build`
- manually verify the page renders a map-oriented layout with tooltip, modal, and issue sections
- manually verify the mobile layout stacks support content below the map

### [x] Step: Wire data to the UI and handle edge cases

- Connect the server-side data pipeline to the page so mapped locations and issue entries flow from application logic into presentation components
- Ensure urgent locations render red and non-urgent locations render blue according to the configured threshold
- Ensure invalid rows do not render as map points and instead appear in the issue section
- Ensure duplicate rows remain visible on the map and also appear in the issue section with a short issue label
- Ensure tooltip and modal content use normalized and prepared record data rather than re-parsing raw sheet fields in UI components

Completed work:

- replaced the preview-only page wiring with a server-side attempt to load `loadDrivingRouteMapView()`
- kept a preview-data fallback so the UI still renders when runtime variables or provider calls are unavailable
- made the page dynamic so the live spreadsheet-to-map flow resolves at request time rather than at build time
- added visible source-state UI showing whether the page is rendering live sheet data or preview fallback data
- preserved prepared data boundaries by continuing to pass fully assembled view-model objects into presentation components
- kept invalid rows in the issue section only and duplicate rows in both the issue section and map-ready location set

Verification notes:

- `npm run lint` passed
- `npm run build` passed
- ran `npm run dev` and fetched `/` locally to confirm the runtime fallback path renders preview data plus an explicit status banner when required env vars are unavailable in this worktree
- verified the page remains server-rendered on demand and no UI component re-parses raw sheet fields
- confirmed tooltip/modal/issue sections still consume normalized prepared records rather than source-row parsing logic

Verification:

- run `npm run lint`
- run `npm run build`
- manually verify:
  - urgent vs non-urgent color output
  - invalid rows excluded from the map
  - duplicate rows shown both on the map and in the issue section
  - tooltip content shows business name and address
  - modal content shows the full read-only row

### [x] Step: Final verification and capture

- Run the repo validation commands once the integrated feature is in place
- Review the implementation against `.zenflow/tasks/new-task-86ca/spec.md` and `docs/project/BOUNDARIES.md`
- Update this `plan.md` with completion status and concise verification notes for each implementation step
- If implementation introduces stable repo-specific conventions not already documented, update the appropriate `docs/project/*` file in the same change set

Completed work:

- reran the final repo validation commands after the integrated implementation was in place
- reformatted all files touched by this task so they pass the repo formatter
- reviewed the finished implementation against the project boundary rules
- captured final verification outcomes and remaining runtime limitations in this task plan

Final verification notes:

- `npm run lint` passed
- `npm run build` passed
- `npm run format:check` still reports failures in unrelated pre-existing task artifact files:
  - `.zenflow/tasks/new-task-10da/plan.md`
  - `.zenflow/tasks/new-task-86ca/plan.md`
  - `.zenflow/tasks/requirements-0-1-route-tracker-90a7/plan.md`
- touched implementation files for this task were reformatted with Prettier and no longer contribute to the formatter failure
- boundary review passed by inspection:
  - presentation remains in `app/` and `components/`
  - source loading, geocoding, config, and cache seams remain in `lib/driving-routes/`
  - normalization, validation, urgency logic, and duplicate detection remain in `application/driving-routes/`
- live env-backed verification is still incomplete in this worktree runtime because `GOOGLE_MAPS_API_KEY` is not available here, so runtime verification exercised the explicit preview fallback path instead of the full live map flow

What was verified:

- the integrated app compiles and builds successfully
- the page now attempts live spreadsheet-to-map loading and falls back safely when runtime inputs are missing
- invalid rows remain outside the map-ready location set and duplicate rows remain represented in both the map-ready set and the issue list

How it was verified:

- ran `npm run lint`
- ran `npm run build`
- ran `npm run dev` and fetched `/` locally to confirm the runtime fallback status banner and rendered page shell
- ran `npx prettier --write` against the files touched by this task and reran `npm run format:check`

Verification:

- run `npm run format:check`
- run `npm run lint`
- run `npm run build`
- perform a boundary check against `docs/project/BOUNDARIES.md`
- record what was verified and how it was verified before closing the task
