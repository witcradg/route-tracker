# Technical Specification

## Feature

Route Tracker map view for vending-machine locations.

## Guidance Context

- task type: technical specification for a new map-based driving-route feature
- primary project boundary: keep presentation, application logic, data access, and integrations separated
- relevant repository guidance files:
  - `docs/project/STACK.md`
  - `docs/project/ARCHITECTURE.md`
  - `docs/project/BOUNDARIES.md`
  - `.zenflow/tasks/requirements-0-1-route-tracker-90a7/requirements.md`
- existing pattern to follow: application-facing contracts live outside `app/`, as shown by `application/driving-routes/contract.ts`
- legacy pattern to avoid: page-level components directly reading Google Sheets data, running business rules, or calling third-party map/geocoding APIs

## Technical Context

### Current repo baseline

- Framework: Next.js 16 App Router
- Language: TypeScript
- Runtime: Node.js `24.14.1`
- Package manager: npm
- UI stack: React 19, Tailwind CSS v4
- Current scripts:
  - `npm run lint`
  - `npm run build`
  - `npm run format:check`

### Existing reusable pattern

- `application/driving-routes/contract.ts` already establishes an application-level contract module outside `app/`.
- `app/page.tsx` is intentionally thin and currently only renders presentation content.
- The project docs require server-first implementation unless client behavior is required, so data loading and normalization should start on the server side.

### New dependencies and integrations

The initial implementation will require new integration choices that are not yet present in `package.json`.

These should be introduced only during implementation, not assumed as already installed:

- a Google Maps rendering library for the client map
- a Google Maps or equivalent geocoding integration
- a Google Sheets read integration or equivalent fetch path

Because `docs/project/STACK.md` intentionally defers external integrations, this specification treats those as replaceable edge adapters rather than fixed architectural dependencies.

## Implementation Approach

### Overview

Implement the feature as a server-led read pipeline with a thin client map shell:

1. read source rows from a Google Sheet through a source adapter
2. normalize rows into an application-facing location record
3. evaluate service urgency and issue state in application logic
4. geocode address-based rows through an integration adapter with caching
5. return a map view model that the presentation layer renders as colored circles, tooltips, modal content, and issue lists

This keeps the PRD’s required separation of concerns:

- source reading remains replaceable
- urgency logic remains independent from Google Sheets column names
- map rendering remains independent from business rules

### Layer responsibilities

#### Presentation

Responsible for:

- page layout
- mobile-first map and supporting panels
- map marker rendering
- tooltip and read-only modal interaction
- issue-list display

Must not own:

- Google Sheet fetching
- urgency calculations
- duplicate detection
- address validation or geocoding rules

#### Application logic

Responsible for:

- canonical location record shape
- source-row normalization
- required-field validation
- urgency classification from `Last Service Date`
- duplicate detection based on resolved coordinates and normalized address identity
- issue typing for invalid and duplicate rows
- map-facing display model generation

Must not depend directly on:

- React
- Google Maps components
- Google Sheets SDK objects
- provider-specific geocoder responses outside integration adapter boundaries

#### Data access

Responsible for:

- reading raw rows from the initial Google Sheet source
- returning raw source-row objects in a source-specific contract
- reading and writing any cache artifact chosen for geocoding persistence

Must not own:

- urgency rules
- marker color decisions
- UI display labels beyond source field names

#### Integrations

Responsible for:

- map provider wiring
- geocoding provider calls
- Google Sheets API or fetch client wiring

Must return provider-neutral values back into application logic where practical.

## Source Code Structure Changes

The following structure is the intended implementation target. Exact filenames may vary slightly during implementation, but responsibilities should remain the same.

```text
app/
  page.tsx
  components/
    map-view.tsx
    location-details-modal.tsx
    location-issues-panel.tsx

application/
  driving-routes/
    contract.ts
    locations/
      contract.ts
      normalize-source-row.ts
      classify-service-urgency.ts
      detect-location-issues.ts
      build-map-view-model.ts

lib/
  data/
    google-sheets/
      read-location-rows.ts
      source-contract.ts
    geocoding/
      geocode-address.ts
      geocode-cache.ts
  integrations/
    maps/
      map-provider.ts
```

### Placement notes

- `app/page.tsx` should orchestrate loading and rendering, but not contain the transformation pipeline itself.
- Application logic should stay under `application/` to match the existing contract pattern.
- Provider-specific integrations should stay under `lib/` or another edge-oriented area, not under `application/`.
- If shared UI components are created, prefer `components/` at the repo root only when they are reusable beyond this single page. Feature-local view components may remain near `app/` while still keeping business logic out of them.

## Data Model and Interface Changes

### 1. Source row contract

Add a source-specific contract for the Google Sheet schema used in the PRD.

Purpose:

- preserve the raw sheet field names
- isolate source-coupling to one boundary
- allow later replacement with another source without changing application records

Suggested shape:

```ts
type GoogleSheetLocationRow = {
  locationName: string | null;
  city: string | null;
  address: string | null;
  state: string | null;
  lastServiceDate: string | null;
  rating: string | null;
  q1Coins: string | null;
  q2Coins: string | null;
  q3Coins: string | null;
  q4Coins: string | null;
  machineStyle: string | null;
  stickers: string | null;
  stickerCount: string | null;
  twoInchToys: string | null;
  oneInchToys: string | null;
  candyGumballs: string | null;
  notes: string | null;
  sourceRowNumber: number;
};
```

### 2. Canonical location record

Extend the existing application-facing driving-route contract with a location-oriented record suitable for the map workflow.

Purpose:

- keep domain naming stable even if the source schema changes
- support both address-based and future GPS-based placement
- separate raw fields from normalized values

Suggested shape:

```ts
type DrivingRouteLocationRecord = {
  id: string;
  sourceRowNumber: number;
  locationName: string;
  address: string;
  city: string;
  stateCode: string;
  lastServiceDate: string | null;
  notes: string | null;
  rating: "high" | "mid" | "low" | null;
  quarterlyCoinTotals: {
    q1: number | null;
    q2: number | null;
    q3: number | null;
    q4: number | null;
  };
  machineInventory: {
    style: string | null;
    hasStickers: boolean | null;
    stickerCount: number | null;
    twoInchToyMix: string[];
    oneInchToyMix: string[];
    candyGumballMix: string[];
  };
};
```

This should either reuse or carefully extend `application/driving-routes/contract.ts` rather than creating a competing domain shape.

### 3. Geocoded placement model

Introduce a provider-neutral placement result used after geocoding.

Suggested shape:

```ts
type ResolvedLocationCoordinates = {
  latitude: number;
  longitude: number;
  precision: "rooftop" | "approximate" | "unknown";
  normalizedAddress: string;
};
```

### 4. Status and issue model

Service urgency and row issues should be explicit application-level enums or string unions, not raw UI colors.

Suggested shape:

```ts
type ServiceUrgency = "urgent" | "normal";

type LocationIssueCode =
  | "missing-field"
  | "unmapped-address"
  | "duplicate-location";
```

Map colors should be derived from status in presentation:

- `urgent` -> red circle
- `normal` -> blue circle

### 5. Map view model

Build a UI-facing model after normalization, classification, and geocoding are complete.

Suggested shape:

```ts
type MapLocationViewModel = {
  id: string;
  label: string;
  tooltipAddress: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  urgency: ServiceUrgency;
  issueCodes: LocationIssueCode[];
  detailRecord: DrivingRouteLocationRecord;
};

type MapPageData = {
  mappedLocations: MapLocationViewModel[];
  invalidLocations: Array<{
    sourceRowNumber: number;
    label: string;
    issueCodes: LocationIssueCode[];
  }>;
  duplicateLocations: Array<{
    id: string;
    label: string;
    issueCodes: LocationIssueCode[];
  }>;
  appliedRules: {
    urgentAfterDays: number;
  };
};
```

## Processing Rules

### Required field validation

Required for initial mapping:

- `Location Name`
- `Address`
- `City`
- `State`

Rows missing any required field should not be mapped and must appear in the issue list with `missing-field`.

### Urgency classification

- Default rule: `urgent` when `Last Service Date` is more than 60 days before the current evaluation date
- `Last Service Date` parsing should be normalized once in application logic
- The threshold should be configurable through a server-side config surface, not hard-coded in presentation

### Address geocoding

- Initial release uses address-based geocoding
- Geocoding should run behind an integration boundary
- Address resolution should be cached so repeated loads do not geocode every row on every request
- Rows that cannot be geocoded should be excluded from map markers and shown in the issue list with `unmapped-address`

### Duplicate detection

- Duplicates remain visible on the map
- Duplicate detection should occur after coordinates are resolved
- A duplicate is defined by the same normalized address string producing the same coordinates
- Duplicate rows should also appear in the issue list with `duplicate-location`

## Runtime and Delivery Shape

### Rendering strategy

- Use a server component for initial page data loading and transformation orchestration
- Introduce a client component only for the interactive map, tooltip, and modal behavior required by the map library
- Keep the map library boundary inside a dedicated client-side presentation component

### Data refresh model

- Initial release refreshes data on page load
- No live subscription or background sync is required
- The implementation may use request-time fetches or a short-lived server cache, but the spec does not require real-time updates

### Configuration surface

The following values should be configurable without changing presentation code:

- Google Sheet source identifier and access credentials
- geocoding credentials
- map rendering credentials
- urgency threshold in days

Configuration should remain server-side and be read by data-access or integration modules, not by client components.

## Open Technical Decisions

These items are intentionally not locked by current project docs and should remain replaceable during implementation:

- specific Google Maps client library
- specific Google Sheets access approach
- exact geocode cache storage format and location
- whether issue lists are rendered server-side only or partially hydrated on the client

The implementation plan should choose concrete libraries only after confirming they fit the stack and keep integrations isolated.

## Verification Approach

### Change classification

- Current step classification: `V1` because this task only creates a technical specification artifact
- Expected implementation classification: `V2`, potentially `V3` if implementation introduces multiple external integrations and shared abstractions at once

### Verification checks for this specification step

- Documentation check: confirm the spec aligns with the PRD and current `docs/project/*` truth
- Boundary check: confirm all responsibilities are separated across presentation, application logic, data access, and integrations
- Execution readiness check: confirm the current repo has the Next.js scaffold and baseline commands needed for later implementation planning

### Planned verification for implementation

When this spec is executed in later steps, use:

- `npm run format:check`
- `npm run lint`
- `npm run build`

Implementation should also include:

- targeted tests for normalization, urgency classification, and issue detection if a test framework is introduced during implementation planning
- manual functional verification of:
  - map rendering
  - tooltip content
  - modal detail display
  - invalid-row listing
  - duplicate-row listing
  - mobile stacked layout

### Test impact

- This specification step adds no runtime tests
- The implementation plan should decide whether to add a lightweight test framework for pure application logic modules or defer tests and rely on lint/build plus manual verification for the first slice

## Risks and Constraints

- The project docs do not yet declare a single approved external map or sheet integration, so implementation must avoid leaking provider-specific shapes into `application/`.
- Geocoding cache persistence is required by the PRD direction but its storage location is still an implementation decision.
- Because auth is deferred, all external-service credentials must stay on the server side from the start.
- Mobile usability is a functional requirement, so the implementation plan must treat responsive layout verification as required, not optional.
