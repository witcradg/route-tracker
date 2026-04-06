import { DrivingRouteDashboard } from "@/components/driving-routes/driving-route-dashboard";
import { createPreviewDrivingRouteMapView } from "@/lib/driving-routes/preview-map-view";

export default function HomePage() {
  const previewMapView = createPreviewDrivingRouteMapView();

  return (
    <DrivingRouteDashboard
      apiKey={process.env.GOOGLE_MAPS_API_KEY}
      viewModel={previewMapView}
    />
  );
}
