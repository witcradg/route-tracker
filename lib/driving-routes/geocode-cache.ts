import "server-only";

import type {
  DrivingRouteGeocodeCache,
  GeocodedLocationResult,
} from "@/application/driving-routes/contract";

const sharedCache = new Map<string, GeocodedLocationResult>();

export function getSharedDrivingRouteGeocodeCache(): DrivingRouteGeocodeCache {
  return {
    async get(addressKey) {
      return sharedCache.get(addressKey) ?? null;
    },
    async set(result) {
      sharedCache.set(result.addressKey, result);
    },
  };
}
