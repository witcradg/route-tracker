# Product Requirements Document

## Feature

Route Tracker map view for vending-machine locations.

## Purpose

Give the owner a simple way to see vending-machine locations on a map, using business location data that comes from a Google Sheet, so location coverage and service planning are easier to review at a glance.

## Background

The project is an internal owner tool. The current repo state is still early and only includes a minimal application scaffold plus sample driving-route data. The next product step is to move from raw location records toward a map-based operational view that shows where machines are placed inside businesses not owned by the user.

This feature is intended to improve visibility first. Driving-route generation may be added later, but it is not part of the initial release.

## Users

- Owner of the vending-machine business

## Goals

- Show all relevant vending-machine locations on one map
- Make each location easy to distinguish with a small colored circle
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

As the owner, I want to open the tool and immediately see my vending-machine locations on a map with meaningful color cues so I can understand where machines are located and identify locations that need attention.

## Functional Requirements

### 1. Map Display

- The system must provide a map view that displays the owner's vending-machine locations.
- Each displayed location must appear as a small colored circle rather than a large default marker.
- The map must support viewing many locations in the same session.
- The owner must be able to visually identify the approximate position of each location on the map.

### 2. Location Source Data

- The system must use a Google Sheet as the initial source of location data.
- Each map record must represent a vending-machine placement at a business location.
- The displayed data must include enough location information to place a point on the map.
- The system must be able to handle source rows that contain addresses and may later contain GPS coordinates.

### 3. Color-Coded Status

- Each location must be assigned a circle color based on business logic applied to the source data before display.
- The map must visually reflect the resulting color for each location.
- The product must support more than one status color.
- The owner must be able to use color as a quick operational signal rather than relying on raw spreadsheet fields.

### 4. Basic Location Context

- For each mapped location, the owner must be able to identify which business the point refers to.
- The initial release should prioritize clear location recognition over detailed record management.
- If a location cannot be displayed reliably, the system should make that condition visible rather than silently omitting the problem.

### 5. Separation of Product Concerns

- The product must treat source reading, business-rule interpretation, and map presentation as separate concerns.
- Product behavior for color assignment must be definable independently from the Google Sheet layout.
- Future changes to data source or map behavior should not require redefining the user-facing purpose of the feature.

## UX Requirements

- The initial experience should be fast to understand for a single internal owner user.
- The map should emphasize clarity over dense controls.
- Visual status cues should be legible without requiring the owner to inspect each row manually.
- The product should remain useful even if route generation is not yet available.

## Data and Content Assumptions

- A source row corresponds to one mapped vending-machine business location.
- At least one usable location input will exist per mapped row, either as an address or as coordinates.
- The spreadsheet may contain additional business fields that influence circle color.
- Some rows may be incomplete, inconsistent, or not ready for display.

## Assumptions Made For This PRD

- The initial release is read-only from the owner's perspective.
- The initial primary workflow is reviewing machine coverage and status on a map, not editing data.
- Address-based placement is acceptable for the first version if coordinates are not yet available.
- Color meaning will be determined by business rules defined later, but the product must support those rules cleanly.
- The initial map scope is a single-owner dataset, not shared team collaboration.

## Success Criteria

- The owner can load the map and see the vending-machine location set in one place.
- The owner can distinguish locations by color-based status at a glance.
- The owner can identify which business a mapped point represents.
- The feature gives the owner useful operational visibility before any driving-route generation exists.

## Open Questions

- What exact business rule or source fields determine each marker color?
- Will the Google Sheet provide coordinates, addresses, or both?
- What minimum identifying details must be visible for each location on first release?
- How should invalid or unmappable rows be surfaced to the owner?
- What freshness expectation should the owner have for spreadsheet updates appearing in the app?

## Future Considerations

- Add driving-route generation as a separate feature after the map and status-display workflow is stable.
- Add authentication later without changing the core single-owner workflow assumptions of this initial release.
- Expand from simple map visibility into richer service-planning workflows if the owner proves that need.
