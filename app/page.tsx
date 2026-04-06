import { DrivingRouteDashboard } from "@/components/driving-routes/driving-route-dashboard";
import { loadDrivingRouteMapView } from "@/lib/driving-routes/load-driving-route-map-view";
import { createPreviewDrivingRouteMapView } from "@/lib/driving-routes/preview-map-view";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let viewModel = createPreviewDrivingRouteMapView();
  let sourceLabel = "Preview data";
  let statusMessage: string | null =
    "Showing preview data because the live spreadsheet-to-map pipeline has not been resolved in this runtime yet.";

  try {
    viewModel = await loadDrivingRouteMapView();
    sourceLabel = "Live sheet data";
    statusMessage = null;
  } catch (error) {
    statusMessage = buildFallbackStatusMessage(error);
  }

  return (
    <DrivingRouteDashboard
      apiKey={process.env.GOOGLE_MAPS_API_KEY}
      viewModel={viewModel}
      sourceLabel={sourceLabel}
      statusMessage={statusMessage}
    />
  );
}

function buildFallbackStatusMessage(error: unknown) {
  if (error instanceof Error) {
    return `Showing preview data because live loading failed: ${error.message}`;
  }

  return "Showing preview data because live loading failed for an unknown reason.";
}
