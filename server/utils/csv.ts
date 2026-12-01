import { createHash } from "node:crypto";

/**
 * CSV for the admin's exports. Every cell is quoted when needed, and a cell that starts like a
 * spreadsheet formula (= + - @, tab, carriage return) is prefixed with ' so Excel or Sheets shows
 * it as text instead of running it (CSV injection). Starts with a byte-order mark so Excel reads
 * the ₦ sign and accents correctly.
 */
export function toCsv(headers: string[], rows: unknown[][]): string {
  const cell = (v: unknown) => {
    let s =
      v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return `﻿${[headers, ...rows].map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`;
}

/** Reads a whole table in 1,000-row pages (the database answers at most 1,000 at a time). */
export async function readAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
  max = 20_000,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; from < max; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return rows;
}

/** A short, one-way fingerprint of an email for the activity log (the address itself isn't kept). */
export function hashEmail(email: string): string {
  return `email#${createHash("sha256").update(email.trim().toLowerCase()).digest("hex").slice(0, 12)}`;
}
