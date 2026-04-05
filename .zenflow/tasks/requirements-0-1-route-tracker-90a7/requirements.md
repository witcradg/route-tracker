# Product Requirements Document

## Feature

Route Tracker map view for vending-machine locations.

## Purpose

Give the owner a reliable tool for planning a drive that groups business addresses to be visited in a time- and distance-effective way, using business location data that comes from a Google Sheet and is shown on a map.

## Background

The project is an internal owner tool. The current repo state is still early and only includes a minimal application scaffold plus sample driving-route data. The next product step is to move from raw location records toward a map-based operational view that shows where machines are placed inside businesses not owned by the user.

This feature is intended to provide an operational map first. It should help the owner see which business locations need attention and use that visibility to plan efficient visits. Full driving-route generation may be added later, but it is not part of the initial release.

## Users

- Owner of the vending-machine business

## Goals

- Show all relevant vending-machine locations on one map
- Help the owner plan which business addresses to visit
- Make each location clearly distinguishable with a small colored circle
- Read source location data from a Google Sheet
- Support business-rule-based color assignment before locations are displayed
- Preserve a clear product boundary between source data, business interpretation, and visual display so later changes remain manageable

## Non-Goals

- Authentication or multi-user access
- Editing records inside the app
- Route optimization or turn-by-turn driving-route generation
- Complex permissions, roles, or approval workflows
- Public-facing product requirements

## Core User Story

As the owner, I want to open the tool and immediately see the business locations I may need to visit on a map with meaningful color cues so I can plan an efficient drive and identify locations that need attention.

## Functional Requirements

### 1. Map Display

- The system must provide a map view that displays the owner's vending-machine locations.
- Each displayed location must appear as a small colored circle rather than a large default marker.
- The map must support viewing many locations in the same session.
- The owner must be able to visually identify the approximate position of each location on the map.
- The initial map view must support the owner's need to review all business locations in one place before deciding visit order.
- The application must be usable on a phone for field workflow.
- On mobile, the supporting details and issue sections should appear below the map.

### 2. Location Source Data

- The system must use a Google Sheet as the initial source of location data.
- Each map point must represent one business location.
- The displayed data must include enough location information to place a point on the map.
- The initial release assumes street-address-based location data rather than GPS coordinates.
- The minimum identifying location fields are `Location Name`, `City`, `Address`, and `State`.
- The assumed Google Sheet schema for the first release is:
  - `Location Name`
  - `City`
  - `Address`
  - `State`
  - `Last Service Date`
  - `Rating`
  - `Q1 Coins`
  - `Q2 Coins`
  - `Q3 Coins`
  - `Q4 Coins`
  - `Machine Style`
  - `Stickers`
  - `# of Stickers`
  - `2" Toys`
  - `1" Toys`
  - `Candy/Gumballs`
  - `Notes`

### 3. Color-Coded Status

- Each location must be assigned a circle color based on business logic applied to the source data before display.
- The map must visually reflect the resulting color for each location.
- The product must support more than one status color.
- The owner must be able to use color as a quick operational signal rather than relying on raw spreadsheet fields.
- The meaning of color is service urgency.
- Urgent items must display as red.
- Non-urgent items must display as blue for the initial release.
- Service urgency must be derived from `Last Service Date`.
- The urgency threshold must be configurable, with `more than 60 days since last service` as the current example rule.
- Filtering by color is optional for the product direction and, if present, should be single-select.
- Color filtering may be deferred from the first implementation slice.

### 4. Basic Location Context

- For each mapped location, the owner must be able to identify which business the point refers to.
- The initial release should prioritize clear location recognition over detailed record management.
- On mouseover, a circle should show a tooltip with the business name and address.
- On click, a circle should open a read-only modal showing the full row data for that location.
- The modal should be dismissible with either an `OK` button or a close (`x`) control.
- The read-only modal should overlay the map.
- The app is read-only for this release and does not require editing actions on a location.
- If a location cannot be displayed reliably, the system should make that condition visible rather than silently omitting the problem.
- Invalid rows must be listed in a separate section instead of being displayed on the map.
- Invalid data means any row with a missing required field and any address string that cannot be mapped.
- Duplicate locations should still be shown on the map and also included in the separate issue list.
- Duplicate means the same geocoded coordinates are produced by the same address string.
- Invalid rows and duplicate rows should each have a short one- or two-word issue indicator.

### 5. Separation of Product Concerns

- The product must treat source reading, business-rule interpretation, and map presentation as separate concerns.
- Product behavior for color assignment must be definable independently from the Google Sheet layout.
- Future changes to data source or map behavior should not require redefining the user-facing purpose of the feature.

## UX Requirements

- The initial experience should be fast to understand for a single internal owner user.
- The map should emphasize clarity over dense controls.
- Visual status cues should be legible without requiring the owner to inspect each row manually.
- The product should remain useful even if full route generation is not yet available.
- Mobile-first field use is an explicit requirement.
- The popup and issue-list experience should be simple and fast to use during field work.
- “Easy to use” in this PRD means the owner can identify status from map color, identify a business from tooltip content, and inspect full row data from a single tap or click.

## Data and Content Assumptions

- A source row corresponds to one business location record.
- The first release assumes street address data is the primary location input.
- The spreadsheet fields listed in this document are expected to exist in the Google Sheet.
- Some rows may be incomplete, inconsistent, or not ready for display.
- Duplicate business locations may exist and should remain visible rather than being deduplicated away.
- Address resolution should geocode once and then use cached results for later loads.
- Data is expected to refresh on page load rather than by live updates.
- Source changes are expected to be infrequent.

## Assumptions Made For This PRD

- The initial release is read-only from the owner's perspective.
- The initial primary workflow is reviewing business locations and service urgency on a map to plan visits, not editing data.
- Address-based placement is the expected first-version behavior.
- Color meaning is tied to service urgency, with red for urgent and blue for non-urgent in the initial release.
- The initial map scope is a single-owner dataset, not shared team collaboration.

## Success Criteria

- The owner can load the map and see the business location set in one place.
- The owner can use the map as a reliable planning aid for deciding which addresses to visit.
- The owner can distinguish locations by service-urgency status at a glance.
- The owner can identify which business a mapped point represents.
- The owner can open a simple read-only popup with the full location record when needed.
- The feature gives the owner useful operational visibility before any full driving-route generation exists.

## Open Questions

- Are there any later planned GPS columns beyond the current address-based sheet schema?
- Will the configurable urgency threshold be owner-managed in the app or only adjusted in configuration outside the UI?
- If color filtering is included in the first implementation slice, where should the single-select control live?

## Future Considerations

- Add true driving-route generation as a separate feature after the map and status-display workflow is stable.
- Add authentication later without changing the core single-owner workflow assumptions of this initial release.
- Expand from simple map visibility into richer service-planning workflows if the owner proves that need.
- Nice-to-have items that are not part of the initial work may be deferred without blocking the first release.
