export type DrivingRouteRating = "high" | "mid" | "low";

export type QuarterKey = "q1" | "q2" | "q3" | "q4";

export type QuarterlyCoinTotals = Record<QuarterKey, number | null>;

export type DrivingRouteMachineInventory = {
  style: string | null;
  hasStickers: boolean | null;
  stickerCount: number | null;
  twoInchToyMix: string[];
  oneInchToyMix: string[];
  candyGumballMix: string[];
};

export type DrivingRouteRecord = {
  id: string;
  locationName: string;
  city: string;
  address: string;
  stateCode: string;
  lastServiceDate: string | null;
  rating: DrivingRouteRating | null;
  quarterlyCoinTotals: QuarterlyCoinTotals;
  machineInventory: DrivingRouteMachineInventory;
  notes: string | null;
};

export type DrivingRouteSourceRow = {
  rowNumber: number;
  locationName: string | null;
  city: string | null;
  address: string | null;
  stateCode: string | null;
  lastServiceDate: string | null;
  rating: string | null;
  q1Coins: string | null;
  q2Coins: string | null;
  q3Coins: string | null;
  q4Coins: string | null;
  machineStyle: string | null;
  stickers: string | null;
  stickerCount: string | null;
  twoInchToys: string | null;
  oneInchToys: string | null;
  candyGumballs: string | null;
  notes: string | null;
  rawValues: Record<string, string | null>;
};

export type DrivingRouteRequiredField =
  | "locationName"
  | "city"
  | "address"
  | "stateCode";

export type NormalizedDrivingRouteAddress = {
  streetAddress: string;
  city: string;
  stateCode: string;
  addressText: string;
  addressKey: string;
};

export type NormalizedDrivingRouteRecord = DrivingRouteRecord & {
  rowNumber: number;
  address: string;
  addressKey: string;
  sourceRow: DrivingRouteSourceRow;
  fullRowData: Record<string, string | null>;
};

export type GeocodedLocationResultStatus = "resolved" | "not-found" | "error";

export type GeocodedLocationResult = {
  addressKey: string;
  addressText: string;
  latitude: number | null;
  longitude: number | null;
  status: GeocodedLocationResultStatus;
  provider: "google-geocoding";
  providerPlaceId: string | null;
  formattedAddress: string | null;
  cached: boolean;
};

export type DrivingRouteIssueCode =
  | "missing-required-field"
  | "unmappable-address"
  | "duplicate-location";

export type DrivingRouteIssueLabel =
  | "Missing field"
  | "Unmappable"
  | "Duplicate";

export type DrivingRouteIssue = {
  id: string;
  code: DrivingRouteIssueCode;
  label: DrivingRouteIssueLabel;
  message: string;
  rowNumber: number;
  locationName: string | null;
  addressText: string | null;
  requiredField: DrivingRouteRequiredField | null;
  duplicateGroupKey: string | null;
};

export type DrivingRouteUrgencyStatus = "urgent" | "normal";

export type DrivingRouteMarkerColor = "red" | "blue";

export type DrivingRouteMapLocation = {
  id: string;
  businessName: string;
  addressSummary: string;
  rowNumber: number;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  urgencyStatus: DrivingRouteUrgencyStatus;
  markerColor: DrivingRouteMarkerColor;
  duplicate: boolean;
  geocode: GeocodedLocationResult;
  detailRecord: NormalizedDrivingRouteRecord;
};

export type DrivingRouteMapViewModel = {
  locations: DrivingRouteMapLocation[];
  issues: {
    invalidRows: DrivingRouteIssue[];
    duplicateRows: DrivingRouteIssue[];
  };
  metadata: {
    totalRows: number;
    normalizedRows: number;
    mappableRows: number;
    invalidRows: number;
    duplicateRows: number;
    urgencyThresholdDays: number;
  };
};

export interface DrivingRouteGeocoder {
  geocodeAddress(
    address: NormalizedDrivingRouteAddress,
  ): Promise<GeocodedLocationResult>;
}

export interface DrivingRouteGeocodeCache {
  get(addressKey: string): Promise<GeocodedLocationResult | null>;
  set(result: GeocodedLocationResult): Promise<void>;
}
