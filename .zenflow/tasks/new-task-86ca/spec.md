# Technical Specification

## Input

- PRD: `.zenflow/tasks/new-task-86ca/requirements.md`

## Technical Context

- Framework: Next.js 16 App Router
- Language: TypeScript
- Runtime: Node.js 24.x
- Package manager: npm
- Styling: Tailwind CSS v4
- Current validation commands:
  - `npm run format:check`
  - `npm run lint`
  - `npm run build`

Current repo state relevant to this feature:

- The app is still a minimal scaffold under `app/`
- A typed domain contract already exists at `application/driving-routes/contract.ts`
- No Google Sheets, geocoding, or map integration layer exists yet
- No test framework is currently documented or checked in

## Implementation Approach

The feature should be implemented as a server-first Next.js page that assembles a read-only driving-route map view from separated layers:

1. data access reads raw rows from the initial Google Sheet source
2. integration services geocode street addresses and obtain map-display coordinates
3. application logic validates rows, detects duplicates, computes service urgency, and produces a view model
4. presentation renders the map, tooltip behavior, modal behavior, and issue lists from that prepared view model

This approach follows the documented architecture by keeping:

- Google Sheet reading outside presentation
- geocoding and map-provider details at the integration edge
- urgency and issue classification in application logic
- UI components focused on display and interaction only

The first implementation slice should remain read-only and optimized for the single-owner operational workflow described in the PRD.

## Source Code Structure Changes

Expected additions should stay within the documented root-level structure:

- `app/`
  - add the driving-route map page entry and any route-local loading/error presentation
- `components/`
  - add read-only presentation components for map rendering, location details modal, tooltip content, and issue sections
- `application/driving-routes/`
  - extend the existing contract area with transformation, validation, urgency, and issue-classification logic
  - define a stable view-model shape for mapped locations and unmappable or duplicate records
- `lib/`
  - add provider-agnostic data-access helpers for sheet row retrieval
  - add provider-agnostic coordination for geocoding result lookup and caching
  - add any shared parsing utilities needed to normalize sheet values

If implementation requires provider-specific modules, they should remain behind small interfaces so the application layer does not depend on a single Google Sheets, geocoding, or map vendor implementation.

## Data Model and Interface Changes

The existing `DrivingRouteRecord` contract is a partial fit for the PRD but does not yet cover the full sheet-driven map workflow. The implementation should introduce typed structures for the stages below without collapsing them into one UI-owned type.

### Raw Source Row

Represents the Google Sheet schema as imported data, including:

- identifying fields: location name, city, address, state
- service fields: last service date, rating
- quarterly coin totals
- machine details
- notes

This type should preserve the original source shape closely enough to support validation and read-only modal display.

### Normalized Driving-Route Record

Represents a validated business location after parsing and normalization from the raw sheet row. This is the correct layer for:

- canonical address string creation
- field normalization
- required-field validation results

The current `DrivingRouteRecord` can either be extended or kept as a downstream normalized type if that remains clearer.

### Geocoded Location

Represents the resolved coordinates for a normalized address and should include:

- normalized address key
- latitude and longitude
- geocode status metadata needed to distinguish successful and failed mapping
- enough metadata to support caching across page loads

### Urgency and Issue Classification

Application logic should derive:

- service urgency status from `Last Service Date`
- configurable urgency threshold, defaulting to the PRD example of more than 60 days
- issue classification for invalid rows and duplicate mapped rows

Issue outputs should distinguish at least:

- missing required field
- unmappable address
- duplicate coordinates from the same address string

Each issue should carry a short display label suitable for the issue list.

### Presentation View Model

Presentation should consume a map-oriented view model with two clear collections:

- mappable locations for circle rendering
- issue entries for invalid or duplicate rows shown outside the map

Each mappable location should include:

- stable identifier
- business display name
- address summary for tooltip use
- full row data for read-only modal display
- coordinates
- urgency color
- duplicate indicator when applicable

## UI and Interaction Notes

The page should support both desktop and mobile without splitting the business logic across layouts.

Required UI behaviors from the PRD:

- small colored circles on the map instead of large default markers
- tooltip on hover with business name and address
- read-only modal on click with full row details
- separate issue sections for invalid rows and duplicate rows
- on mobile, supporting details and issue sections should render below the map

Color filtering is optional and may be deferred from the first implementation slice. The specification should therefore treat it as a separable enhancement, not a core dependency of the first map view.

## Integration Boundaries

### Google Sheet Source

Google Sheet access should be isolated behind a data-access interface that returns raw source rows. The rest of the application should not depend on sheet-specific column retrieval mechanics.

### Geocoding

Geocoding should be isolated behind an integration interface that accepts normalized addresses and returns coordinates or mapping failures. Application logic should decide how failures are surfaced, but not how geocoding is performed.

### Map Rendering

The map provider should remain a presentation-edge dependency. Application logic should prepare generic location data and status fields, not provider-specific marker configuration.

### Geocode Caching

Caching geocode results is a stated product assumption. The cache mechanism should therefore be designed as an implementation detail behind the geocoding/data-access seam so the rest of the system only depends on resolved-or-unresolved location results.

## Open Technical Decisions

These decisions are required during implementation but are not resolved by current project docs:

- which Google Sheets access mechanism will be used
- which geocoding provider will be used
- which map rendering library/provider will be used
- where the configurable urgency threshold will live for the initial release
- where geocode cache data will be stored in the first implementation slice

The implementation plan should choose options that preserve the documented separation of concerns and do not hard-code those provider details into application logic or UI components.

## Verification Approach

For later implementation steps, verification should use the repo’s existing commands:

- `npm run format:check`
- `npm run lint`
- `npm run build`

Implementation verification should also include:

- functional check for map rendering with mappable records
- functional check for tooltip and modal behavior
- functional check for urgency color assignment
- functional check for invalid-row and duplicate-row issue visibility
- boundary check to confirm UI files do not own sheet access, geocoding, or urgency rules
- regression check for the existing app shell and route terminology

Because the repo currently has no documented automated test framework, tests are deferred unless the Planning step introduces a lightweight, repo-consistent test setup as part of a concrete implementation task.
