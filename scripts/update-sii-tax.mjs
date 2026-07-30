import { mkdir, writeFile } from "node:fs/promises";

const year = Number(process.argv[2] ?? new Date().getFullYear());
const sourceUrl = `https://www.sii.cl/valores_y_fechas/impuesto_2da_categoria/impuesto${year}.htm`;

const monthMap = new Map([
  ["enero", "01"],
  ["febrero", "02"],
  ["marzo", "03"],
  ["abril", "04"],
  ["mayo", "05"],
  ["junio", "06"],
  ["julio", "07"],
  ["agosto", "08"],
  ["septiembre", "09"],
  ["octubre", "10"],
  ["noviembre", "11"],
  ["diciembre", "12"]
]);

function normalizeText(value) {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function toNumber(value) {
  if (!value || /exento|-\.|y\s+m[aá]s/i.test(value)) return undefined;
  const normalized = value
    .replace(/\$/g, "")
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.]/g, "");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseMonthlyTable(text, monthName, month) {
  const start = text.toLowerCase().indexOf(`${monthName} ${year}`);
  if (start < 0) return undefined;

  const nextStarts = [...monthMap.keys()]
    .map((name) => text.toLowerCase().indexOf(`${name} ${year}`, start + 1))
    .filter((index) => index > start);
  const end = nextStarts.length ? Math.min(...nextStarts) : text.length;
  const section = text.slice(start, end);
  const monthlyStart = section.toUpperCase().indexOf("MENSUAL");
  const monthlyEnd = section.toUpperCase().indexOf("QUINCENAL");
  const monthlySection = section.slice(monthlyStart, monthlyEnd > monthlyStart ? monthlyEnd : undefined);

  const rowPattern = /(?:MENSUAL\s+)?(?:-\.-|\$\s*[\d.]+,\d+)\s+\$\s*([\d.]+,\d+|Y\s+M[AÁ]S)\s+(Exento|[\d,]+)\s+(?:-\.-|\$\s*([\d.]+,\d+))\s+(?:Exento|[\d,]+%|M[AÁ]S\s+DE\s+[\d,]+%)/gi;
  const brackets = [];
  let previousTo = 0;
  let match;

  while ((match = rowPattern.exec(monthlySection)) !== null) {
    const to = toNumber(match[1]);
    const factor = /exento/i.test(match[2]) ? 0 : Number(match[2].replace(",", "."));
    const rebate = toNumber(match[3]) ?? 0;
    brackets.push({
      fromClp: previousTo === 0 ? 0 : previousTo + 0.01,
      toClp: to,
      factor,
      rebateClp: rebate
    });
    if (to !== undefined) previousTo = to;
  }

  if (brackets.length === 0) return undefined;
  const inferredUtm = brackets[0].toClp ? brackets[0].toClp / 13.5 : undefined;

  return {
    period: `${year}-${month}`,
    sourceUrl,
    updatedAt: new Date().toISOString(),
    inferredUtm,
    brackets
  };
}

const response = await fetch(sourceUrl);
if (!response.ok) {
  throw new Error(`SII responded ${response.status} for ${sourceUrl}`);
}

const html = await response.text();
const text = normalizeText(html);
const periods = {};

for (const [monthName, month] of monthMap) {
  const parsed = parseMonthlyTable(text, monthName, month);
  if (parsed) periods[parsed.period] = parsed;
}

const payload = `${JSON.stringify({ year, sourceUrl, updatedAt: new Date().toISOString(), periods }, null, 2)}\n`;

await mkdir("data", { recursive: true });
await mkdir("public/data", { recursive: true });
await writeFile(`data/sii-tax-${year}.json`, payload, "utf8");
await writeFile(`public/data/sii-tax-${year}.json`, payload, "utf8");

console.log(`Wrote SII tax data for ${Object.keys(periods).length} periods.`);
