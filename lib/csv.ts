type Cell = string | number | boolean | null | undefined;

/** Text starting with one of these can run as a formula in a spreadsheet. */
const FORMULA = /^[\s]*[=+\-@\t\r]/;

function cell(value: Cell): string {
  if (value === null || value === undefined) return "";
  if (typeof value !== "string") return String(value);
  const safe = FORMULA.test(value) || /^[\t\r\n]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export const csvLine = (cells: Cell[]) => `${cells.map(cell).join(",")}\r\n`;

export function toCsv(headers: string[], rows: Cell[][]): string {
  // The byte order mark makes Excel read accented characters correctly.
  return `\uFEFF${csvLine(headers)}${rows.map(csvLine).join("")}`;
}
