"use client";

import type { DrivingRouteMapLocation } from "@/application/driving-routes/contract";

type LocationDetailModalProps = {
  location: DrivingRouteMapLocation | null;
  onClose: () => void;
};

export function LocationDetailModal({
  location,
  onClose,
}: LocationDetailModalProps) {
  if (!location) {
    return null;
  }

  return (
    <div className="route-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="route-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="route-detail-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="route-modal-close"
          aria-label="Close location details"
          onClick={onClose}
        >
          x
        </button>
        <p className="route-modal-label">Read-only location record</p>
        <h2 id="route-detail-title">{location.businessName}</h2>
        <p className="route-modal-address">{location.addressSummary}</p>

        <dl className="route-modal-grid">
          {Object.entries(location.detailRecord.fullRowData).map(
            ([label, value]) => (
              <div key={label} className="route-modal-row">
                <dt>{label}</dt>
                <dd>{value || "—"}</dd>
              </div>
            )
          )}
        </dl>

        <div className="route-modal-actions">
          <button type="button" className="route-modal-ok" onClick={onClose}>
            OK
          </button>
        </div>
      </div>
    </div>
  );
}
