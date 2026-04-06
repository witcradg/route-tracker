import type {
  DrivingRouteMapLocation,
  DrivingRouteMapViewModel,
  DrivingRouteIssue,
  NormalizedDrivingRouteRecord,
} from "@/application/driving-routes/contract";

export function createPreviewDrivingRouteMapView(): DrivingRouteMapViewModel {
  const locations = [
    createPreviewLocation({
      id: "preview-aberdeen",
      locationName: "Dollar Tree at Simpson Avenue",
      address: "2600 Simpson Avenue",
      city: "Aberdeen",
      stateCode: "WA",
      latitude: 46.9754,
      longitude: -123.8157,
      markerColor: "red",
      urgencyStatus: "urgent",
      rowNumber: 2,
    }),
    createPreviewLocation({
      id: "preview-bellingham",
      locationName: "Dollar Tree at Meridian Village",
      address: "300 Telegraph Rd",
      city: "Bellingham",
      stateCode: "WA",
      latitude: 48.7932,
      longitude: -122.4882,
      markerColor: "blue",
      urgencyStatus: "normal",
      rowNumber: 11,
    }),
    createPreviewLocation({
      id: "preview-auburn",
      locationName: "Dollar Tree at Auburn North Shopping Center",
      address: "1241 Auburn Way North",
      city: "Auburn",
      stateCode: "WA",
      latitude: 47.3207,
      longitude: -122.2219,
      markerColor: "red",
      urgencyStatus: "urgent",
      rowNumber: 8,
      duplicate: true,
    }),
  ];

  const invalidRows: DrivingRouteIssue[] = [
    {
      id: "issue-invalid-preview",
      code: "missing-required-field",
      label: "Missing field",
      message: "Address is required for row 24.",
      rowNumber: 24,
      locationName: "Dollar Tree at Former Food Pavilion",
      addressText: null,
      requiredField: "address",
      duplicateGroupKey: null,
    },
  ];

  const duplicateRows: DrivingRouteIssue[] = [
    {
      id: "issue-duplicate-preview",
      code: "duplicate-location",
      label: "Duplicate",
      message: "Duplicate geocoded location detected for row 8.",
      rowNumber: 8,
      locationName: "Dollar Tree at Auburn North Shopping Center",
      addressText: "1241 Auburn Way North, Auburn, WA",
      requiredField: null,
      duplicateGroupKey: "preview-auburn",
    },
  ];

  return {
    locations,
    issues: {
      invalidRows,
      duplicateRows,
    },
    metadata: {
      totalRows: 3,
      normalizedRows: 3,
      mappableRows: locations.length,
      invalidRows: invalidRows.length,
      duplicateRows: duplicateRows.length,
      urgencyThresholdDays: 60,
    },
  };
}

function createPreviewLocation({
  id,
  locationName,
  address,
  city,
  stateCode,
  latitude,
  longitude,
  markerColor,
  urgencyStatus,
  rowNumber,
  duplicate = false,
}: {
  id: string;
  locationName: string;
  address: string;
  city: string;
  stateCode: string;
  latitude: number;
  longitude: number;
  markerColor: "red" | "blue";
  urgencyStatus: "urgent" | "normal";
  rowNumber: number;
  duplicate?: boolean;
}): DrivingRouteMapLocation {
  const detailRecord: NormalizedDrivingRouteRecord = {
    id,
    rowNumber,
    locationName,
    city,
    address,
    addressKey: `${address}|${city}|${stateCode}`.toLowerCase(),
    stateCode,
    lastServiceDate:
      urgencyStatus === "urgent"
        ? "2025-01-10T00:00:00.000Z"
        : "2025-03-20T00:00:00.000Z",
    rating: null,
    quarterlyCoinTotals: {
      q1: null,
      q2: null,
      q3: null,
      q4: null,
    },
    machineInventory: {
      style: null,
      hasStickers: null,
      stickerCount: null,
      twoInchToyMix: [],
      oneInchToyMix: [],
      candyGumballMix: [],
    },
    notes: null,
    sourceRow: {
      rowNumber,
      locationName,
      city,
      address,
      stateCode,
      lastServiceDate: null,
      rating: null,
      q1Coins: null,
      q2Coins: null,
      q3Coins: null,
      q4Coins: null,
      machineStyle: null,
      stickers: null,
      stickerCount: null,
      twoInchToys: null,
      oneInchToys: null,
      candyGumballs: null,
      notes: null,
      rawValues: {
        "Location Name": locationName,
        City: city,
        Address: address,
        State: stateCode,
      },
    },
    fullRowData: {
      "Location Name": locationName,
      City: city,
      Address: address,
      State: stateCode,
      "Last Service Date":
        urgencyStatus === "urgent" ? "1/10/2025" : "3/20/2025",
      Notes: duplicate ? "Duplicate preview item" : "Preview item",
    },
  };

  return {
    id,
    businessName: locationName,
    addressSummary: `${address}, ${city}, ${stateCode}`,
    rowNumber,
    coordinates: {
      latitude,
      longitude,
    },
    urgencyStatus,
    markerColor,
    duplicate,
    geocode: {
      addressKey: detailRecord.addressKey,
      addressText: `${address}, ${city}, ${stateCode}`,
      latitude,
      longitude,
      status: "resolved",
      provider: "google-geocoding",
      providerPlaceId: null,
      formattedAddress: `${address}, ${city}, ${stateCode}`,
      cached: true,
    },
    detailRecord,
  };
}
