# Technical Specification

## Input

- PRD: `.zenflow/tasks/new-task-86ca/requirements.md`

## Technical Context

- Framework: Next.js 16 App Router
- Language: TypeScript
- Runtime: Node.js 24.x, with the repo pinned to `24.14.1`
- Package manager: npm
- Styling: Tailwind CSS v4
- Current validation commands:
  - `npm run format:check`
  - `npm run lint`
  - `npm run build`

Current repo state relevant to this feature:

- The checked-in app is still a minimal scaffold under `app/`
- A typed domain contract already exists at `application/driving-routes/contract.ts`
- No Google Sheet reader, geocoding integration, or map presentation layer exists yet
- No automated test framework is currently documented or checked in

## Implementation Approach

The feature should be implemented as a server-first Next.js flow that assembles a read-only driving-route map view from clearly separated layers:

1. data access reads raw location rows from the initial Google Sheet source
2. integrations resolve addresses into map-display coordinates and expose geocoding results through a provider boundary
3. application logic validates rows, normalizes source values, derives service urgency, detects invalid and duplicate records, and prepares a presentation view model
4. presentation renders the map, colored circles, tooltip behavior, modal behavior, and issue sections using only prepared view data

This approach is required by the current repo boundaries:

- Google Sheet access must not live in UI files
- urgency and issue logic must not live in map components
- geocoding and map-provider details must stay at the integration edge
- source-shape parsing must remain independent from presentation behavior

The first implementation slice should stay read-only and optimized for the single-owner operational workflow described in the PRD.

## Source Code Structure Changes

Expected additions should stay within the documented root-level structure:

- `app/`
  - replace or extend the current home-page scaffold with the driving-route map workflow
  - keep route entry code focused on loading and composition, not on source parsing or business rules
- `components/`
  - add read-only presentation components for the map shell, colored markers, tooltip content, modal content, and issue sections
- `application/driving-routes/`
  - expand the existing contract area with normalized record types, issue types, urgency status types, and map view-model types
  - add application logic for row validation, normalization, urgency derivation, and duplicate detection
- `lib/`
  - add server-side data-access helpers for loading the Google Sheet source
  - add provider-facing integration helpers for geocoding and geocode-cache lookup
  - add any source parsing helpers needed to convert sheet rows into normalized records

Provider-specific modules should remain behind small interfaces so application logic is not coupled to one sheet, geocoding, or map provider implementation.

## Data Model and Interface Changes

The existing `DrivingRouteRecord` contract is a useful starting point but does not yet describe the full source-to-map workflow required by the PRD. The implementation should introduce typed structures for the following stages.

### Raw Source Row

Represents the Google Sheet row shape closely enough to preserve:

- identifying fields: `Location Name`, `City`, `Address`, `State`
- service fields: `Last Service Date`, `Rating`
- quarterly coin fields
- machine-related fields
- notes

This type should remain source-facing and should not be reused directly by the UI.

### Normalized Driving-Route Record

Represents a business location after source parsing and normalization. This is the correct layer for:

- canonical address-string construction
- normalized state and date handling
- required-field validation results
- conversion from source column labels to application-facing field names

The existing `DrivingRouteRecord` type can be extended or kept as the downstream normalized contract if that remains the clearest fit.

### Geocoded Location Result

Represents the result of attempting to resolve a normalized address. It should include:

- normalized address key
- latitude and longitude when available
- success/failure status for mapping
- enough metadata to support cached reuse on later loads

### Urgency and Issue Types

Application logic should derive:

- service urgency status from `Last Service Date`
- configurable urgency-threshold support, with the PRD’s current example default of more than 60 days
- issue entries for invalid rows and duplicate rows

Issue modeling should distinguish at least:

- missing required field
- unmappable address
- duplicate coordinates from the same address string

Each issue should include a short display label suitable for the issue section.

### Presentation View Model

Presentation should consume a map-oriented view model with separate collections for:

- mappable locations rendered as colored circles
- issue entries rendered outside the map

Each mappable location should include:

- stable identifier
- business display name
- address summary for tooltip use
- full row data for read-only modal display
- resolved coordinates
- urgency color
- duplicate indicator when applicable

## UI and Interaction Notes

The first implementation slice should support both desktop and mobile without moving business logic into layout components.

Required UI behaviors from the PRD:

- display business locations as small colored circles rather than large default markers
- show a tooltip on hover with business name and address
- open a read-only modal on click with the full row data
- list invalid rows and duplicate rows in separate issue sections
- place supporting details and issue sections below the map on mobile

Color filtering is explicitly optional and may be deferred from the first implementation slice. It should therefore not be treated as a prerequisite for the core map workflow.

## Integration Boundaries

### Google Sheet Source

Google Sheet access should be isolated behind a data-access interface that returns raw source rows. The rest of the application should not depend on sheet-specific retrieval details.

### Geocoding

Geocoding should be isolated behind an integration interface that accepts normalized addresses and returns resolved coordinates or mapping failures. Application logic should decide how failures are surfaced, not how the provider request is made.

### Map Rendering

The map provider should remain a presentation-edge dependency. Application logic should expose generic location data and urgency state, not provider-specific marker configuration.

### Geocode Caching

The PRD assumes cached address resolution. The cache mechanism should therefore live behind the geocoding/data-access seam so the rest of the system depends only on resolved-or-unresolved location results.

## Open Technical Decisions

These decisions remain open after the regenerated spec and must be made during the later Planning step:

- which Google Sheet access mechanism will be used
- which geocoding provider will be used
- which map rendering library/provider will be used
- where the configurable urgency threshold will live in the first release
- where geocode cache data will be stored in the first implementation slice

Those choices must preserve the documented separation between presentation, application logic, data access, and integrations.

## Verification Approach

Later implementation steps should verify the feature using the repo’s current commands:

- `npm run format:check`
- `npm run lint`
- `npm run build`

Implementation verification should also include:

- functional check for map rendering with mappable records
- functional check for tooltip and modal behavior
- functional check for urgency color assignment
- functional check for invalid-row and duplicate-row issue visibility
- boundary check confirming that UI files do not own sheet access, geocoding, or urgency logic
- regression check for the existing scaffold and route terminology rules

Because the repo currently has no documented automated test framework, automated tests are deferred unless the later Planning step explicitly introduces a repo-consistent test approach.
