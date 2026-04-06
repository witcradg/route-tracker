import "server-only";

import type {
  DrivingRouteGeocoder,
  GeocodedLocationResult,
  NormalizedDrivingRouteAddress,
} from "@/application/driving-routes/contract";
import { getDrivingRouteRuntimeConfig } from "@/lib/driving-routes/config";

type GoogleGeocodeResponse = {
  results?: Array<{
    formatted_address?: string;
    geometry?: {
      location?: {
        lat?: number;
        lng?: number;
      };
    };
    place_id?: string;
  }>;
  status?: string;
};

export function createGoogleDrivingRouteGeocoder(): DrivingRouteGeocoder {
  return {
    geocodeAddress(address) {
      return geocodeWithGoogleMaps(address);
    },
  };
}

async function geocodeWithGoogleMaps(
  address: NormalizedDrivingRouteAddress,
): Promise<GeocodedLocationResult> {
  const { googleApiKey } = getDrivingRouteRuntimeConfig();
  const response = await fetch(
    `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(
      address.addressText,
    )}&key=${encodeURIComponent(googleApiKey)}`,
    {
      cache: "no-store",
    },
  );

  if (!response.ok) {
    return createGeocodeResult(address, {
      status: "error",
    });
  }

  const payload = (await response.json()) as GoogleGeocodeResponse;
  const firstResult = payload.results?.[0];
  const status = payload.status ?? "error";

  if (status === "ZERO_RESULTS" || !firstResult?.geometry?.location) {
    return createGeocodeResult(address, {
      status: "not-found",
    });
  }

  if (status !== "OK") {
    return createGeocodeResult(address, {
      status: "error",
    });
  }

  return createGeocodeResult(address, {
    status: "resolved",
    latitude: firstResult.geometry.location.lat ?? null,
    longitude: firstResult.geometry.location.lng ?? null,
    formattedAddress: firstResult.formatted_address ?? null,
    providerPlaceId: firstResult.place_id ?? null,
  });
}

function createGeocodeResult(
  address: NormalizedDrivingRouteAddress,
  overrides: Partial<GeocodedLocationResult> & {
    status: GeocodedLocationResult["status"];
  },
): GeocodedLocationResult {
  return {
    addressKey: address.addressKey,
    addressText: address.addressText,
    latitude: overrides.latitude ?? null,
    longitude: overrides.longitude ?? null,
    status: overrides.status,
    provider: "google-geocoding",
    providerPlaceId: overrides.providerPlaceId ?? null,
    formattedAddress: overrides.formattedAddress ?? null,
    cached: false,
  };
}
