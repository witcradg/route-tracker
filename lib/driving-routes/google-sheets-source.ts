import "server-only";

import type { DrivingRouteSourceRow } from "@/application/driving-routes/contract";
import { getDrivingRouteRuntimeConfig } from "@/lib/driving-routes/config";

type GoogleSheetsValuesResponse = {
  values?: string[][];
};

const SHEET_FIELD_MAP: Record<
  string,
  keyof Omit<DrivingRouteSourceRow, "rowNumber" | "rawValues">
> = {
  "Location Name": "locationName",
  City: "city",
  Address: "address",
  State: "stateCode",
  "Last Service Date": "lastServiceDate",
  Rating: "rating",
  "Q1 Coins": "q1Coins",
  "Q2 Coins": "q2Coins",
  "Q3 Coins": "q3Coins",
  "Q4 Coins": "q4Coins",
  "Machine Style": "machineStyle",
  Stickers: "stickers",
  "# of Stickers": "stickerCount",
  '2" Toys': "twoInchToys",
  '1" Toys': "oneInchToys",
  "Candy/Gumballs": "candyGumballs",
  Notes: "notes",
};

export async function loadDrivingRouteSourceRows(): Promise<
  DrivingRouteSourceRow[]
> {
  const { googleApiKey, spreadsheetId, spreadsheetRange } =
    getDrivingRouteRuntimeConfig();

  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(spreadsheetRange)}?key=${encodeURIComponent(
      googleApiKey
    )}`,
    {
      next: {
        revalidate: 0,
      },
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to load spreadsheet rows: ${response.status} ${response.statusText}`
    );
  }

  const payload = (await response.json()) as GoogleSheetsValuesResponse;
  const [headerRow = [], ...valueRows] = payload.values ?? [];

  if (headerRow.length === 0) {
    return [];
  }

  return valueRows.map((valueRow, index) =>
    mapSheetRowToSourceRow(headerRow, valueRow, index + 2)
  );
}

function mapSheetRowToSourceRow(
  headers: string[],
  values: string[],
  rowNumber: number
): DrivingRouteSourceRow {
  const baseRow: DrivingRouteSourceRow = {
    rowNumber,
    locationName: null,
    city: null,
    address: null,
    stateCode: null,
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
    rawValues: {},
  };

  headers.forEach((header, index) => {
    const value = values[index]?.trim() || null;
    baseRow.rawValues[header] = value;

    const field = SHEET_FIELD_MAP[header];
    if (field) {
      baseRow[field] = value;
    }
  });

  return baseRow;
}
