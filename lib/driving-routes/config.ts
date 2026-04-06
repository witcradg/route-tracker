import "server-only";

const DEFAULT_URGENCY_THRESHOLD_DAYS = 60;

export type DrivingRouteRuntimeConfig = {
  googleApiKey: string;
  spreadsheetId: string;
  spreadsheetRange: string;
  urgencyThresholdDays: number;
};

export function getDrivingRouteRuntimeConfig(): DrivingRouteRuntimeConfig {
  return {
    googleApiKey: readRequiredEnv("GOOGLE_MAPS_API_KEY"),
    spreadsheetId: readRequiredEnv("GOOGLE_SHEETS_SPREADSHEET_ID"),
    spreadsheetRange: readRequiredEnv("GOOGLE_SHEETS_RANGE"),
    urgencyThresholdDays: readUrgencyThresholdDays(),
  };
}

function readRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function readUrgencyThresholdDays(): number {
  const rawValue = process.env.DRIVING_ROUTE_URGENCY_THRESHOLD_DAYS;

  if (!rawValue) {
    return DEFAULT_URGENCY_THRESHOLD_DAYS;
  }

  const parsedValue = Number.parseInt(rawValue, 10);

  if (Number.isNaN(parsedValue) || parsedValue < 0) {
    return DEFAULT_URGENCY_THRESHOLD_DAYS;
  }

  return parsedValue;
}
