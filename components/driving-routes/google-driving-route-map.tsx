"use client";

import { useEffect, useRef } from "react";

import type { DrivingRouteMapLocation } from "@/application/driving-routes/contract";

type GoogleDrivingRouteMapProps = {
  apiKey?: string;
  locations: DrivingRouteMapLocation[];
  hoveredLocationId: string | null;
  selectedLocationId: string | null;
  onHoverLocation: (locationId: string | null) => void;
  onSelectLocation: (locationId: string | null) => void;
};

type GoogleMapsLike = {
  Map: new (
    element: HTMLElement,
    options: Record<string, unknown>
  ) => GoogleMapInstance;
  Marker: new (options: Record<string, unknown>) => GoogleMarkerInstance;
  LatLngBounds: new () => {
    extend: (value: { lat: number; lng: number }) => void;
  };
  SymbolPath: {
    CIRCLE: unknown;
  };
};

type GoogleMapInstance = {
  fitBounds: (bounds: {
    extend: (value: { lat: number; lng: number }) => void;
  }) => void;
  setCenter: (position: { lat: number; lng: number }) => void;
  setZoom: (zoom: number) => void;
};

type GoogleMarkerInstance = {
  setMap: (map: GoogleMapInstance | null) => void;
  setIcon: (icon: Record<string, unknown>) => void;
  addListener: (eventName: string, callback: () => void) => void;
};

type GoogleWindow = Window & {
  google?: {
    maps: GoogleMapsLike;
  };
  __drivingRouteGoogleMapsPromise?: Promise<GoogleMapsLike>;
};

export function GoogleDrivingRouteMap({
  apiKey,
  locations,
  hoveredLocationId,
  selectedLocationId,
  onHoverLocation,
  onSelectLocation,
}: GoogleDrivingRouteMapProps) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<GoogleMapInstance | null>(null);
  const markersRef = useRef<Map<string, GoogleMarkerInstance>>(new Map());

  useEffect(() => {
    if (!apiKey || !mapRef.current) {
      return;
    }

    let cancelled = false;

    loadGoogleMapsScript(apiKey).then((maps) => {
      if (cancelled || !mapRef.current) {
        return;
      }

      if (!mapInstanceRef.current) {
        mapInstanceRef.current = new maps.Map(mapRef.current, {
          center: { lat: 47.6062, lng: -122.3321 },
          zoom: 7,
          disableDefaultUI: true,
          zoomControl: true,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: false,
          styles: mapStyles,
        });
      }

      syncMarkers({
        maps,
        map: mapInstanceRef.current,
        locations,
        hoveredLocationId,
        selectedLocationId,
        markers: markersRef.current,
        onHoverLocation,
        onSelectLocation,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [
    apiKey,
    locations,
    hoveredLocationId,
    selectedLocationId,
    onHoverLocation,
    onSelectLocation,
  ]);

  if (!apiKey) {
    return (
      <div className="route-map-empty-state">
        <p className="route-map-empty-eyebrow">Map unavailable</p>
        <p>
          Add <code>GOOGLE_MAPS_API_KEY</code> to render the live Google map in
          this workspace.
        </p>
      </div>
    );
  }

  if (locations.length === 0) {
    return (
      <div className="route-map-empty-state">
        <p className="route-map-empty-eyebrow">No locations yet</p>
        <p>
          The presentation shell is ready. Live locations will appear here once
          the data wiring step is complete.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={mapRef}
      className="route-google-map"
      aria-label="Driving-route map"
    />
  );
}

function syncMarkers({
  maps,
  map,
  locations,
  hoveredLocationId,
  selectedLocationId,
  markers,
  onHoverLocation,
  onSelectLocation,
}: {
  maps: GoogleMapsLike;
  map: GoogleMapInstance;
  locations: DrivingRouteMapLocation[];
  hoveredLocationId: string | null;
  selectedLocationId: string | null;
  markers: Map<string, GoogleMarkerInstance>;
  onHoverLocation: (locationId: string | null) => void;
  onSelectLocation: (locationId: string | null) => void;
}) {
  const activeIds = new Set(locations.map((location) => location.id));

  for (const [locationId, marker] of markers.entries()) {
    if (!activeIds.has(locationId)) {
      marker.setMap(null);
      markers.delete(locationId);
    }
  }

  const bounds = new maps.LatLngBounds();

  for (const location of locations) {
    const position = {
      lat: location.coordinates.latitude,
      lng: location.coordinates.longitude,
    };

    bounds.extend(position);

    let marker = markers.get(location.id);

    if (!marker) {
      marker = new maps.Marker({
        map,
        position,
        title: location.businessName,
      });

      marker.addListener("mouseover", () => onHoverLocation(location.id));
      marker.addListener("mouseout", () => onHoverLocation(null));
      marker.addListener("click", () => onSelectLocation(location.id));

      markers.set(location.id, marker);
    }

    marker.setIcon(
      buildMarkerIcon({
        maps,
        color: location.markerColor,
        emphasized:
          location.id === hoveredLocationId ||
          location.id === selectedLocationId,
      })
    );
  }

  if (locations.length === 1) {
    map.setCenter({
      lat: locations[0].coordinates.latitude,
      lng: locations[0].coordinates.longitude,
    });
    map.setZoom(10);
    return;
  }

  map.fitBounds(bounds);
}

function buildMarkerIcon({
  maps,
  color,
  emphasized,
}: {
  maps: GoogleMapsLike;
  color: "red" | "blue";
  emphasized: boolean;
}) {
  return {
    path: maps.SymbolPath.CIRCLE,
    fillColor: color === "red" ? "#c2410c" : "#0f766e",
    fillOpacity: 1,
    strokeColor: "#fffaf0",
    strokeWeight: emphasized ? 3 : 2,
    scale: emphasized ? 9 : 7,
  };
}

function loadGoogleMapsScript(apiKey: string): Promise<GoogleMapsLike> {
  const googleWindow = window as GoogleWindow;

  if (googleWindow.google?.maps) {
    return Promise.resolve(googleWindow.google.maps);
  }

  if (googleWindow.__drivingRouteGoogleMapsPromise) {
    return googleWindow.__drivingRouteGoogleMapsPromise;
  }

  googleWindow.__drivingRouteGoogleMapsPromise = new Promise(
    (resolve, reject) => {
      const script = document.createElement("script");
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}`;
      script.async = true;
      script.onload = () => {
        if (googleWindow.google?.maps) {
          resolve(googleWindow.google.maps);
          return;
        }

        reject(new Error("Google Maps failed to initialize."));
      };
      script.onerror = () =>
        reject(new Error("Google Maps script failed to load."));
      document.head.append(script);
    }
  );

  return googleWindow.__drivingRouteGoogleMapsPromise;
}

const mapStyles = [
  {
    elementType: "geometry",
    stylers: [{ color: "#ebe5d8" }],
  },
  {
    elementType: "labels.text.fill",
    stylers: [{ color: "#4b5563" }],
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#d6d3c7" }],
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#b2d6d1" }],
  },
];
