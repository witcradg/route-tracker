"use client";

import { useState } from "react";

import type {
  DrivingRouteMapLocation,
  DrivingRouteMapViewModel,
} from "@/application/driving-routes/contract";
import { GoogleDrivingRouteMap } from "@/components/driving-routes/google-driving-route-map";
import { DrivingRouteIssueSections } from "@/components/driving-routes/issue-sections";
import { LocationDetailModal } from "@/components/driving-routes/location-detail-modal";
import { LocationTooltipContent } from "@/components/driving-routes/location-tooltip-content";

type DrivingRouteDashboardProps = {
  apiKey?: string;
  viewModel: DrivingRouteMapViewModel;
  sourceLabel?: string;
  statusMessage?: string | null;
};

export function DrivingRouteDashboard({
  apiKey,
  viewModel,
  sourceLabel = "Preview data",
  statusMessage = null,
}: DrivingRouteDashboardProps) {
  const [hoveredLocationId, setHoveredLocationId] = useState<string | null>(
    null
  );
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(
    null
  );

  const hoveredLocation =
    viewModel.locations.find((location) => location.id === hoveredLocationId) ??
    null;
  const selectedLocation =
    viewModel.locations.find(
      (location) => location.id === selectedLocationId
    ) ?? null;

  return (
    <main className="route-page">
      <section className="route-hero">
        <p className="eyebrow">Internal Tool</p>
        <div className="route-hero-copy">
          <div>
            <span className="route-source-pill">{sourceLabel}</span>
            <h1>Driving-route map</h1>
            <p className="body route-lead">
              Review service urgency, inspect store details, and prepare the
              next field run from one read-only map workspace.
            </p>
            {statusMessage ? (
              <p className="route-status-banner" role="status">
                {statusMessage}
              </p>
            ) : null}
          </div>
          <dl className="route-metrics">
            <div>
              <dt>Mappable</dt>
              <dd>{viewModel.metadata.mappableRows}</dd>
            </div>
            <div>
              <dt>Invalid</dt>
              <dd>{viewModel.metadata.invalidRows}</dd>
            </div>
            <div>
              <dt>Duplicates</dt>
              <dd>{viewModel.metadata.duplicateRows}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="route-workspace">
        <div className="route-map-panel">
          <header className="route-panel-header">
            <div>
              <h2>Map view</h2>
              <p>
                Hover a circle for a quick address check. Click a circle to open
                the full record.
              </p>
            </div>
            <div className="route-legend" aria-label="Urgency legend">
              <span>
                <i className="route-legend-dot route-legend-dot-urgent" />
                Urgent
              </span>
              <span>
                <i className="route-legend-dot route-legend-dot-normal" />
                Normal
              </span>
            </div>
          </header>

          <div className="route-map-shell">
            <GoogleDrivingRouteMap
              apiKey={apiKey}
              locations={viewModel.locations}
              hoveredLocationId={hoveredLocationId}
              selectedLocationId={selectedLocationId}
              onHoverLocation={setHoveredLocationId}
              onSelectLocation={setSelectedLocationId}
            />
            {hoveredLocation ? (
              <div className="route-tooltip-overlay">
                <LocationTooltipContent location={hoveredLocation} />
              </div>
            ) : null}
          </div>
        </div>

        <aside className="route-side-panel">
          <section className="route-support-card">
            <h2>Field notes</h2>
            {selectedLocation ? (
              <SelectedLocationSummary location={selectedLocation} />
            ) : (
              <p className="route-muted">
                Select a map circle to inspect the full store record in a modal.
              </p>
            )}
          </section>

          <DrivingRouteIssueSections
            invalidRows={viewModel.issues.invalidRows}
            duplicateRows={viewModel.issues.duplicateRows}
          />
        </aside>
      </section>

      <LocationDetailModal
        location={selectedLocation}
        onClose={() => setSelectedLocationId(null)}
      />
    </main>
  );
}

function SelectedLocationSummary({
  location,
}: {
  location: DrivingRouteMapLocation;
}) {
  return (
    <div className="route-selected-summary">
      <p className="route-selected-label">Selected location</p>
      <h3>{location.businessName}</h3>
      <p>{location.addressSummary}</p>
      <dl>
        <div>
          <dt>Status</dt>
          <dd>{location.urgencyStatus === "urgent" ? "Urgent" : "Normal"}</dd>
        </div>
        <div>
          <dt>Marker</dt>
          <dd>{location.markerColor}</dd>
        </div>
        <div>
          <dt>Row</dt>
          <dd>{location.rowNumber}</dd>
        </div>
      </dl>
    </div>
  );
}
