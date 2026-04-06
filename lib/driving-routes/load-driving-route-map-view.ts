import "server-only";

import { prepareDrivingRouteMapView } from "@/application/driving-routes/prepare-map-view";
import { getSharedDrivingRouteGeocodeCache } from "@/lib/driving-routes/geocode-cache";
import { createGoogleDrivingRouteGeocoder } from "@/lib/driving-routes/google-geocoder";
import { loadDrivingRouteSourceRows } from "@/lib/driving-routes/google-sheets-source";
import { getDrivingRouteRuntimeConfig } from "@/lib/driving-routes/config";

export async function loadDrivingRouteMapView() {
  const rows = await loadDrivingRouteSourceRows();
  const { urgencyThresholdDays } = getDrivingRouteRuntimeConfig();

  return prepareDrivingRouteMapView({
    rows,
    geocoder: createGoogleDrivingRouteGeocoder(),
    geocodeCache: getSharedDrivingRouteGeocodeCache(),
    urgencyThresholdDays,
  });
}
