import type { DrivingRouteMapLocation } from "@/application/driving-routes/contract";

type LocationTooltipContentProps = {
  location: DrivingRouteMapLocation;
};

export function LocationTooltipContent({
  location,
}: LocationTooltipContentProps) {
  return (
    <div className="route-tooltip-card">
      <p className="route-tooltip-label">
        {location.urgencyStatus === "urgent"
          ? "Urgent location"
          : "Normal location"}
      </p>
      <h3>{location.businessName}</h3>
      <p>{location.addressSummary}</p>
    </div>
  );
}
