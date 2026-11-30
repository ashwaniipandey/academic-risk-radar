import Papa from "papaparse";
import ExcelJS from "exceljs";
import { IMPORT_FIELDS, type ImportType, type ParsedTable } from "@/lib/import/types";

export function parseCsvString(csvText: string): ParsedTable {
  const result = Papa.parse<Record<string, unknown>>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
  });

  const headers = (result.meta.fields ?? []).filter((h) => h.length > 0);
  const rows = result.data.map((raw) => {
    const row: Record<string, string> = {};
    for (const h of headers) {
      const val = raw[h];
      row[h] = val === undefined || val === null ? "" : String(val).trim();
    }
    return row;
  });

  return { headers, rows };
}

export async function parseXlsxBuffer(buffer: ArrayBuffer): Promise<ParsedTable> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    return { headers: [], rows: [] };
  }

  const headers: string[] = [];
  const headerRow = sheet.getRow(1);
  headerRow.eachCell({ includeEmpty: false }, (cell, colNumber) => {
    headers[colNumber - 1] = String(cell.value ?? "").trim();
  });

  const cleanHeaders = headers.filter((h) => h && h.length > 0);
  const rows: Record<string, string>[] = [];

  sheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
    if (rowNumber === 1) return;
    const record: Record<string, string> = {};
    let hasValue = false;
    headers.forEach((h, idx) => {
      if (!h) return;
      const cell = row.getCell(idx + 1);
      const raw = cell.value;
      const str =
        raw && typeof raw === "object" && "text" in raw
          ? String(raw.text ?? "").trim()
          : String(raw ?? "").trim();
      if (str.length > 0) hasValue = true;
      record[h] = str;
    });
    if (hasValue) rows.push(record);
  });

  return { headers: cleanHeaders, rows };
}

export function autoGuessMapping(
  type: ImportType,
  headers: string[]
): Record<string, string> {
  const fields = IMPORT_FIELDS[type];
  const normalizedHeaders = headers.map((h) => ({
    raw: h,
    norm: h.trim().toLowerCase().replace(/[\s_-]+/g, ""),
  }));

  const mapping: Record<string, string> = {};
  for (const field of fields) {
    const match = normalizedHeaders.find((h) =>
      field.aliases.some(
        (a) => a.toLowerCase().replace(/[\s_-]+/g, "") === h.norm
      )
    );
    if (match) {
      mapping[field.key] = match.raw;
    }
  }
  return mapping;
}
