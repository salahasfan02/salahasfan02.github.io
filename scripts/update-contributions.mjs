// Merges the public GitHub contribution calendars of both accounts into one
// file of daily totals. Uses only the public calendar pages: no token, and no
// repository names. Usage: node scripts/update-contributions.mjs <output.json>
import { writeFile } from "node:fs/promises";

const ACCOUNTS = ["salahasfan02", "asfan0"];
const output = process.argv[2] ?? "assets/contributions.json";

export function parseCalendar(html) {
  const heading = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/);
  if (!heading) throw new Error("yearly total not found");

  const counts = new Map();
  for (const [, attrs, text] of html.matchAll(/<tool-tip\b([^>]*)>([^<]*)<\/tool-tip>/g)) {
    const id = attrs.match(/\bfor="([^"]+)"/)?.[1];
    const count = text.trim().match(/^([\d,]+) contributions?\b/)?.[1];
    if (id) counts.set(id, count ? Number(count.replaceAll(",", "")) : 0);
  }

  const days = {};
  for (const [tag] of html.matchAll(/<td\b[^>]*\bdata-date="[^"]+"[^>]*>/g)) {
    const date = tag.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    if (!date || !counts.has(id)) throw new Error(`no count for ${date}`);
    days[date] = counts.get(id);
  }

  // If GitHub changes its page, fail and keep the last good data.
  const total = Number(heading[1].replaceAll(",", ""));
  const sum = Object.values(days).reduce((a, b) => a + b, 0);
  if (Object.keys(days).length < 360 || sum !== total) {
    throw new Error(`days add up to ${sum}, but the page says ${total}`);
  }
  return days;
}

const merged = {};
for (const account of ACCOUNTS) {
  const res = await fetch(`https://github.com/users/${account}/contributions`, {
    headers: { "X-Requested-With": "XMLHttpRequest" },
  });
  if (!res.ok) throw new Error(`${account}: HTTP ${res.status}`);
  for (const [date, count] of Object.entries(parseCalendar(await res.text()))) {
    merged[date] = (merged[date] ?? 0) + count;
  }
}

const dates = Object.keys(merged).sort();
const data = {
  updated: new Date().toISOString().slice(0, 10),
  total: dates.reduce((sum, d) => sum + merged[d], 0),
  start: dates[0],
  counts: dates.map((d) => merged[d]),
};
await writeFile(output, JSON.stringify(data) + "\n");
console.log(`${data.total} contributions, ${dates[0]} to ${dates.at(-1)}`);
