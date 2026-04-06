import {
  type DrivingRouteGeocodeCache,
  type DrivingRouteGeocoder,
  type DrivingRouteIssue,
  type DrivingRouteIssueCode,
  type DrivingRouteIssueLabel,
  type DrivingRouteMapLocation,
  type DrivingRouteMapViewModel,
  type DrivingRouteMarkerColor,
  type DrivingRouteRating,
  type DrivingRouteRequiredField,
  type DrivingRouteSourceRow,
  type DrivingRouteUrgencyStatus,
  type NormalizedDrivingRouteAddress,
  type NormalizedDrivingRouteRecord,
} from "@/application/driving-routes/contract";

type PrepareDrivingRouteMapViewOptions = {
  rows: DrivingRouteSourceRow[];
  geocoder: DrivingRouteGeocoder;
  geocodeCache: DrivingRouteGeocodeCache;
  urgencyThresholdDays: number;
  today?: Date;
};

const REQUIRED_FIELDS: Array<{
  key: DrivingRouteRequiredField;
  label: string;
}> = [
  { key: "locationName", label: "Location Name" },
  { key: "city", label: "City" },
  { key: "address", label: "Address" },
  { key: "stateCode", label: "State" },
];

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export async function prepareDrivingRouteMapView({
  rows,
  geocoder,
  geocodeCache,
  urgencyThresholdDays,
  today = new Date(),
}: PrepareDrivingRouteMapViewOptions): Promise<DrivingRouteMapViewModel> {
  const invalidRows: DrivingRouteIssue[] = [];
  const duplicateRows: DrivingRouteIssue[] = [];
  const resolvedLocations: DrivingRouteMapLocation[] = [];
  let normalizedRows = 0;

  for (const row of rows) {
    const normalizedRecord = normalizeDrivingRouteRow(row);
    normalizedRows += 1;

    const missingFieldIssues = validateRequiredFields(normalizedRecord);
    if (missingFieldIssues.length > 0) {
      invalidRows.push(...missingFieldIssues);
      continue;
    }

    const address = buildNormalizedAddress(normalizedRecord);
    const geocode = await loadGeocodeResult(address, geocoder, geocodeCache);

    if (geocode.status !== "resolved") {
      invalidRows.push(
        createIssue({
          rowNumber: row.rowNumber,
          locationName: normalizedRecord.locationName,
          addressText: address.addressText,
          code: "unmappable-address",
          message: `Address could not be mapped for row ${row.rowNumber}.`,
        }),
      );
      continue;
    }

    const urgencyStatus = deriveUrgencyStatus(
      normalizedRecord.lastServiceDate,
      urgencyThresholdDays,
      today,
    );

    resolvedLocations.push({
      id: normalizedRecord.id,
      businessName: normalizedRecord.locationName,
      addressSummary: address.addressText,
      rowNumber: row.rowNumber,
      coordinates: {
        latitude: geocode.latitude ?? 0,
        longitude: geocode.longitude ?? 0,
      },
      urgencyStatus,
      markerColor: deriveMarkerColor(urgencyStatus),
      duplicate: false,
      geocode,
      detailRecord: normalizedRecord,
    });
  }

  const duplicateKeys = findDuplicateKeys(resolvedLocations);
  const locations = resolvedLocations.map((location) => {
    const duplicateGroupKey = buildDuplicateGroupKey(location);
    const duplicate = duplicateKeys.has(duplicateGroupKey);

    if (duplicate) {
      duplicateRows.push(
        createIssue({
          rowNumber: location.rowNumber,
          locationName: location.businessName,
          addressText: location.addressSummary,
          code: "duplicate-location",
          message: `Duplicate geocoded location detected for row ${location.rowNumber}.`,
          duplicateGroupKey,
        }),
      );
    }

    return {
      ...location,
      duplicate,
    };
  });

  return {
    locations,
    issues: {
      invalidRows,
      duplicateRows,
    },
    metadata: {
      totalRows: rows.length,
      normalizedRows,
      mappableRows: locations.length,
      invalidRows: invalidRows.length,
      duplicateRows: duplicateRows.length,
      urgencyThresholdDays,
    },
  };
}

export function normalizeDrivingRouteRow(
  row: DrivingRouteSourceRow,
): NormalizedDrivingRouteRecord {
  const locationName = normalizeText(row.locationName) ?? "";
  const city = normalizeText(row.city) ?? "";
  const address = normalizeText(row.address) ?? "";
  const stateCode = normalizeStateCode(row.stateCode) ?? "";

  return {
    id: `driving-route-row-${row.rowNumber}`,
    rowNumber: row.rowNumber,
    locationName,
    city,
    address,
    addressKey: createAddressKey(address, city, stateCode),
    stateCode,
    lastServiceDate: normalizeDateString(row.lastServiceDate),
    rating: normalizeRating(row.rating),
    quarterlyCoinTotals: {
      q1: parseCurrencyNumber(row.q1Coins),
      q2: parseCurrencyNumber(row.q2Coins),
      q3: parseCurrencyNumber(row.q3Coins),
      q4: parseCurrencyNumber(row.q4Coins),
    },
    machineInventory: {
      style: normalizeText(row.machineStyle),
      hasStickers: parseBooleanFlag(row.stickers),
      stickerCount: parseInteger(row.stickerCount),
      twoInchToyMix: parseList(row.twoInchToys),
      oneInchToyMix: parseList(row.oneInchToys),
      candyGumballMix: parseList(row.candyGumballs),
    },
    notes: normalizeText(row.notes),
    sourceRow: row,
    fullRowData: row.rawValues,
  };
}

export function buildNormalizedAddress(
  record: NormalizedDrivingRouteRecord,
): NormalizedDrivingRouteAddress {
  return {
    streetAddress: record.address,
    city: record.city,
    stateCode: record.stateCode,
    addressText: [record.address, record.city, record.stateCode].join(", "),
    addressKey: record.addressKey,
  };
}

function validateRequiredFields(
  record: NormalizedDrivingRouteRecord,
): DrivingRouteIssue[] {
  return REQUIRED_FIELDS.flatMap(({ key, label }) => {
    const value = record[key];

    if (typeof value === "string" && value.trim().length > 0) {
      return [];
    }

    return [
      createIssue({
        rowNumber: record.rowNumber,
        locationName: record.sourceRow.locationName,
        addressText: record.sourceRow.address,
        code: "missing-required-field",
        message: `${label} is required for row ${record.rowNumber}.`,
        requiredField: key,
      }),
    ];
  });
}

async function loadGeocodeResult(
  address: NormalizedDrivingRouteAddress,
  geocoder: DrivingRouteGeocoder,
  geocodeCache: DrivingRouteGeocodeCache,
) {
  const cachedResult = await geocodeCache.get(address.addressKey);
  if (cachedResult) {
    return {
      ...cachedResult,
      cached: true,
    };
  }

  const result = await geocoder.geocodeAddress(address);

  if (result.status !== "error") {
    await geocodeCache.set(result);
  }

  return result;
}

function findDuplicateKeys(locations: DrivingRouteMapLocation[]): Set<string> {
  const counts = new Map<string, number>();

  for (const location of locations) {
    const key = buildDuplicateGroupKey(location);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return new Set(
    Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .map(([key]) => key),
  );
}

function buildDuplicateGroupKey(location: DrivingRouteMapLocation) {
  return [
    location.detailRecord.addressKey,
    location.coordinates.latitude.toFixed(6),
    location.coordinates.longitude.toFixed(6),
  ].join("|");
}

function deriveUrgencyStatus(
  lastServiceDate: string | null,
  urgencyThresholdDays: number,
  today: Date,
): DrivingRouteUrgencyStatus {
  if (!lastServiceDate) {
    return "urgent";
  }

  const lastService = new Date(lastServiceDate);
  if (Number.isNaN(lastService.getTime())) {
    return "urgent";
  }

  const diffInDays = Math.floor(
    (today.getTime() - lastService.getTime()) / MS_PER_DAY,
  );

  return diffInDays > urgencyThresholdDays ? "urgent" : "normal";
}

function deriveMarkerColor(
  urgencyStatus: DrivingRouteUrgencyStatus,
): DrivingRouteMarkerColor {
  return urgencyStatus === "urgent" ? "red" : "blue";
}

function createIssue({
  rowNumber,
  locationName,
  addressText,
  code,
  message,
  requiredField = null,
  duplicateGroupKey = null,
}: {
  rowNumber: number;
  locationName: string | null;
  addressText: string | null;
  code: DrivingRouteIssueCode;
  message: string;
  requiredField?: DrivingRouteRequiredField | null;
  duplicateGroupKey?: string | null;
}): DrivingRouteIssue {
  return {
    id: `${code}-${rowNumber}-${requiredField ?? duplicateGroupKey ?? "issue"}`,
    code,
    label: issueLabelByCode(code),
    message,
    rowNumber,
    locationName,
    addressText,
    requiredField,
    duplicateGroupKey,
  };
}

function issueLabelByCode(code: DrivingRouteIssueCode): DrivingRouteIssueLabel {
  switch (code) {
    case "missing-required-field":
      return "Missing field";
    case "unmappable-address":
      return "Unmappable";
    case "duplicate-location":
      return "Duplicate";
  }
}

function normalizeText(value: string | null): string | null {
  if (!value) {
    return null;
  }

  const normalizedValue = value.replace(/\s+/g, " ").trim();
  return normalizedValue.length > 0 ? normalizedValue : null;
}

function normalizeStateCode(value: string | null): string | null {
  const normalizedValue = normalizeText(value);
  return normalizedValue ? normalizedValue.toUpperCase() : null;
}

function normalizeDateString(value: string | null): string | null {
  const normalizedValue = normalizeText(value);

  if (!normalizedValue) {
    return null;
  }

  const parts = normalizedValue.split("/");
  if (parts.length !== 3) {
    return null;
  }

  const [month, day, year] = parts.map((part) => Number.parseInt(part, 10));

  if ([month, day, year].some((part) => Number.isNaN(part))) {
    return null;
  }

  const parsedDate = new Date(Date.UTC(year, month - 1, day));

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return parsedDate.toISOString();
}

function normalizeRating(value: string | null): DrivingRouteRating | null {
  const normalizedValue = normalizeText(value)?.toLowerCase();

  switch (normalizedValue) {
    case "high":
    case "mid":
    case "low":
      return normalizedValue;
    default:
      return null;
  }
}

function parseCurrencyNumber(value: string | null): number | null {
  const normalizedValue = normalizeText(value);
  if (!normalizedValue) {
    return null;
  }

  const parsedValue = Number.parseFloat(
    normalizedValue.replace(/[^0-9.-]/g, ""),
  );

  return Number.isNaN(parsedValue) ? null : parsedValue;
}

function parseInteger(value: string | null): number | null {
  const normalizedValue = normalizeText(value);
  if (!normalizedValue) {
    return null;
  }

  const parsedValue = Number.parseInt(normalizedValue, 10);
  return Number.isNaN(parsedValue) ? null : parsedValue;
}

function parseBooleanFlag(value: string | null): boolean | null {
  const normalizedValue = normalizeText(value)?.toLowerCase();

  switch (normalizedValue) {
    case "yes":
      return true;
    case "no":
      return false;
    default:
      return null;
  }
}

function parseList(value: string | null): string[] {
  const normalizedValue = normalizeText(value);
  if (!normalizedValue) {
    return [];
  }

  return normalizedValue
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function createAddressKey(
  address: string,
  city: string,
  stateCode: string,
): string {
  return `${address}|${city}|${stateCode}`.toLowerCase();
}
