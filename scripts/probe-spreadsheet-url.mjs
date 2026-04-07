import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const PREVIEW_LIMIT = 500;
const CSV_PREVIEW_ROWS = 5;
const ENV_FILE = ".env.local";
const REQUIRED_FLAG = "ENABLE_SPREADSHEET_URL_PROBE";
const REQUIRED_URL = "SPREADSHEET_PROBE_URL";

function parseEnvFile(fileContent) {
  const entries = {};

  for (const rawLine of fileContent.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    let value = line.slice(separatorIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    entries[key] = value;
  }

  return entries;
}

function loadProbeEnv() {
  const envPath = path.resolve(process.cwd(), ENV_FILE);

  if (!existsSync(envPath)) {
    return {
      envPath,
      values: {},
      exists: false,
    };
  }

  return {
    envPath,
    values: parseEnvFile(readFileSync(envPath, "utf8")),
    exists: true,
  };
}

function summarizeHeaders(headers) {
  const summary = {};
  for (const key of [
    "content-type",
    "content-length",
    "content-disposition",
    "cache-control",
    "location",
  ]) {
    const value = headers.get(key);
    if (value) {
      summary[key] = value;
    }
  }
  return summary;
}

function sanitizePreview(text) {
  return text.replace(/\s+/g, " ").trim().slice(0, PREVIEW_LIMIT);
}

function inferDelimiter(headerLine) {
  if (headerLine.includes("\t")) {
    return "\t";
  }
  if (headerLine.includes(",")) {
    return ",";
  }
  return null;
}

function splitRow(row, delimiter) {
  return row.split(delimiter).map((cell) => cell.trim());
}

function summarizeJson(value) {
  if (Array.isArray(value)) {
    const first = value[0];
    return {
      kind: "json",
      rootType: "array",
      itemCount: value.length,
      firstItemType: first === null ? "null" : typeof first,
      firstItemKeys:
        first && typeof first === "object" && !Array.isArray(first)
          ? Object.keys(first).slice(0, 10)
          : undefined,
    };
  }

  if (value && typeof value === "object") {
    return {
      kind: "json",
      rootType: "object",
      topLevelKeys: Object.keys(value).slice(0, 20),
    };
  }

  return {
    kind: "json",
    rootType: typeof value,
  };
}

function summarizeDelimited(text, delimiter) {
  const rows = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (rows.length === 0) {
    return {
      kind: delimiter === "\t" ? "tsv" : "csv",
      rowCount: 0,
      columns: [],
    };
  }

  const columns = splitRow(rows[0], delimiter);
  return {
    kind: delimiter === "\t" ? "tsv" : "csv",
    rowCount: rows.length,
    columnCount: columns.length,
    columns,
    sampleRows: rows.slice(1, 1 + CSV_PREVIEW_ROWS).map((row) => splitRow(row, delimiter)),
  };
}

function discoverHtmlExports(text) {
  const exportLinks = [...text.matchAll(/https:\/\/docs\.google\.com\/[^\s"'<>]*export[^\s"'<>]*/gi)]
    .map((match) => match[0])
    .slice(0, 5);

  const downloadLinks = [
    ...text.matchAll(/https:\/\/docs\.google\.com\/[^\s"'<>]*(?:download|gviz)[^\s"'<>]*/gi),
  ]
    .map((match) => match[0])
    .slice(0, 5);

  return {
    exportLinks,
    downloadLinks,
  };
}

function summarizeHtml(text) {
  const titleMatch = text.match(/<title[^>]*>(.*?)<\/title>/is);
  const firstFormMatch = text.match(/<form\b[^>]*action="([^"]*)"/i);
  const exportHints = discoverHtmlExports(text);

  return {
    kind: "html",
    title: titleMatch ? titleMatch[1].trim() : null,
    containsGoogleSignIn: /accounts\.google\.com|ServiceLogin/i.test(text),
    containsSpreadsheetUi: /docs\.google\.com\/spreadsheets/i.test(text),
    firstFormAction: firstFormMatch ? firstFormMatch[1] : null,
    exportLinkCount: exportHints.exportLinks.length,
    downloadLinkCount: exportHints.downloadLinks.length,
    sampleExportLinks: exportHints.exportLinks,
    sampleDownloadLinks: exportHints.downloadLinks,
  };
}

function inferStructure(body, contentType) {
  const normalizedType = contentType.toLowerCase();

  if (normalizedType.includes("application/json") || normalizedType.includes("+json")) {
    try {
      return summarizeJson(JSON.parse(body));
    } catch (error) {
      return {
        kind: "json",
        parseError: error instanceof Error ? error.message : String(error),
      };
    }
  }

  if (
    normalizedType.includes("text/csv") ||
    normalizedType.includes("application/csv") ||
    normalizedType.includes("text/tab-separated-values")
  ) {
    const delimiter = normalizedType.includes("tab-separated") ? "\t" : ",";
    return summarizeDelimited(body, delimiter);
  }

  if (normalizedType.includes("text/html")) {
    return summarizeHtml(body);
  }

  const firstLine = body.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = inferDelimiter(firstLine);

  if (/^\s*[\[{]/.test(body)) {
    try {
      return summarizeJson(JSON.parse(body));
    } catch {
      // fall through to text summary
    }
  }

  if (delimiter) {
    return summarizeDelimited(body, delimiter);
  }

  if (/<!doctype html|<html\b/i.test(body)) {
    return summarizeHtml(body);
  }

  return {
    kind: "text",
    lineCount: body.split(/\r?\n/).length,
  };
}

function assessViability(requestedUrl, response, structure) {
  const looksLikeGoogleSheetsEditUrl =
    /docs\.google\.com\/spreadsheets\/d\/[^/]+\/edit/i.test(requestedUrl);

  if (!response.ok) {
    return {
      usable: false,
      viableForIntegration: false,
      brittleness: "high",
      reason: "Request did not return a successful HTTP response.",
    };
  }

  if (structure.kind === "json" || structure.kind === "csv" || structure.kind === "tsv") {
    return {
      usable: true,
      viableForIntegration: true,
      brittleness: "low",
      reason: `Response is directly parseable as ${structure.kind}.`,
    };
  }

  if (structure.kind === "html" && looksLikeGoogleSheetsEditUrl) {
    return {
      usable: false,
      viableForIntegration: false,
      brittleness: "high",
      reason:
        "The spreadsheet edit URL returns the Google Sheets HTML interface, not structured sheet data.",
      nextStep:
        "If a direct export URL exists, probe that separately; otherwise the non-API approach looks brittle compared with the current Sheets API path.",
    };
  }

  if (structure.kind === "html") {
    return {
      usable: false,
      viableForIntegration: false,
      brittleness: "high",
      reason: "Response is HTML rather than structured data.",
    };
  }

  return {
    usable: false,
    viableForIntegration: false,
    brittleness: "medium",
    reason: `Response format (${structure.kind}) is not directly parseable for spreadsheet ingestion.`,
  };
}

function fail(message, details) {
  console.error(message);
  if (details) {
    console.error(JSON.stringify(details, null, 2));
  }
  process.exitCode = 1;
}

async function main() {
  const probeEnv = loadProbeEnv();

  if (!probeEnv.exists) {
    fail(`Missing ${ENV_FILE}.`, {
      expectedKeys: [REQUIRED_FLAG, REQUIRED_URL],
      envPath: probeEnv.envPath,
    });
    return;
  }

  if (probeEnv.values[REQUIRED_FLAG] !== "true") {
    fail("Spreadsheet URL probe is disabled.", {
      requiredFlag: `${REQUIRED_FLAG}=true`,
      envPath: probeEnv.envPath,
    });
    return;
  }

  const spreadsheetUrl = probeEnv.values[REQUIRED_URL];

  if (!spreadsheetUrl) {
    fail(`Missing ${REQUIRED_URL} in ${ENV_FILE}.`, {
      envPath: probeEnv.envPath,
    });
    return;
  }

  console.log("Spreadsheet URL probe starting...");
  console.log(
    JSON.stringify(
      {
        envFile: probeEnv.envPath,
        enabled: true,
        urlPreview: spreadsheetUrl.slice(0, 120),
      },
      null,
      2,
    ),
  );

  const response = await fetch(spreadsheetUrl, {
    headers: {
      "user-agent": "route-tracker-spreadsheet-probe/1.0",
    },
    redirect: "follow",
  });

  const contentType = response.headers.get("content-type") ?? "unknown";
  const body = await response.text();
  const structure = inferStructure(body, contentType);
  const assessment = assessViability(spreadsheetUrl, response, structure);

  console.log("\nResponse summary:");
  console.log(
    JSON.stringify(
      {
        ok: response.ok,
        status: response.status,
        statusText: response.statusText,
        url: response.url,
        redirected: response.redirected,
        headers: summarizeHeaders(response.headers),
      },
      null,
      2,
    ),
  );

  console.log("\nBody preview:");
  console.log(
    JSON.stringify(
      {
        preview: sanitizePreview(body),
        previewLength: Math.min(body.length, PREVIEW_LIMIT),
        totalLength: body.length,
      },
      null,
      2,
    ),
  );

  console.log("\nInferred structure:");
  console.log(JSON.stringify(structure, null, 2));

  console.log("\nAssessment:");
  console.log(JSON.stringify(assessment, null, 2));
}

main().catch((error) => {
  console.error("Spreadsheet URL probe failed.");
  console.error(error);
  process.exitCode = 1;
});
