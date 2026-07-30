import type { AfpRate, IndicatorImportResult, MonthlyParameters } from "@/types/payroll";

export const indicatorSources = [
  {
    name: "Talana - Indicadores previsionales y tributarios Previred/SII",
    url: "https://web.talana.com/indicadores-previsionales-tributarios-actualizados-previred-sii"
  },
  {
    name: "Previred",
    url: "https://www.previred.com/"
  },
  {
    name: "SII - Impuesto Unico de Segunda Categoria",
    url: "https://www.sii.cl/valores_y_fechas/impuesto_2da_categoria/"
  },
  {
    name: "Direccion del Trabajo - liquidacion de remuneraciones",
    url: "https://www.dt.gob.cl/legislacion/1624/w3-propertyvalue-154001.html"
  }
] as const;

function parseChileanNumber(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const normalized = value
    .replace(/\$/g, "")
    .replace(/%/g, "")
    .replace(/\s/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parsePercent(value: string | undefined): number | undefined {
  const parsed = parseChileanNumber(value);
  return parsed === undefined ? undefined : parsed / 100;
}

function findMoneyNear(text: string, label: RegExp): number | undefined {
  const labelMatch = label.exec(text);
  if (!labelMatch) return undefined;
  const slice = text.slice(labelMatch.index, labelMatch.index + 450);
  const money = /\$\s*([\d.]+(?:,\d+)?)/.exec(slice);
  return parseChileanNumber(money?.[1]);
}

function findUfCap(text: string, label: RegExp, uf: number | undefined): number | undefined {
  const labelMatch = label.exec(text);
  if (!labelMatch) return undefined;
  const slice = text.slice(labelMatch.index, labelMatch.index + 600);
  const ufMatch = /([\d.]+(?:,\d+)?)\s*UF/i.exec(slice);
  const parsedUf = parseChileanNumber(ufMatch?.[1]);
  if (parsedUf !== undefined) return parsedUf;

  const money = /\$\s*([\d.]+(?:,\d+)?)/.exec(slice);
  const parsedMoney = parseChileanNumber(money?.[1]);
  return parsedMoney !== undefined && uf ? parsedMoney / uf : undefined;
}

function findPercentNear(text: string, label: RegExp): number | undefined {
  const labelMatch = label.exec(text);
  if (!labelMatch) return undefined;
  const slice = text.slice(labelMatch.index, labelMatch.index + 350);
  const percent = /([\d.]+(?:,\d+)?)\s*%/.exec(slice);
  return parsePercent(percent?.[1]);
}

function parseAfpRates(text: string): AfpRate[] {
  const names = ["Capital", "Cuprum", "Habitat", "PlanVital", "Provida", "Modelo", "Uno"];
  return names.flatMap((name) => {
    const regex = new RegExp(`${name}[\\s\\S]{0,80}?([\\d.]+(?:,\\d+)?)\\s*%`, "i");
    const rate = parsePercent(regex.exec(text)?.[1]);
    return rate === undefined ? [] : [{ name, workerRate: rate }];
  });
}

export function parseIndicatorHtml(html: string, sourceUrl: string): IndicatorImportResult {
  const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
  const uf = findMoneyNear(text, /Valor\s+UF|UF\s+(?:Julio|Agosto|Septiembre|Octubre|Noviembre|Diciembre|Enero|Febrero|Marzo|Abril|Mayo|Junio)/i);
  const utm = findMoneyNear(text, /UTM/i);
  const imm = findMoneyNear(text, /Ingreso\s+M[ií]nimo|IMM|sueldo\s+m[ií]nimo/i);
  const sisRate = findPercentNear(text, /SIS|Seguro\s+de\s+Invalidez/i);
  const afpTaxableCapUf = findUfCap(text, /Tope\s+imponible[\s\S]{0,80}AFP|Afiliados\s+AFP/i, uf);
  const afcTaxableCapUf = findUfCap(text, /Seguro\s+de\s+Cesant[ií]a|AFC/i, uf);
  const afpRates = parseAfpRates(text);

  const parameters: Partial<MonthlyParameters> = {
    uf,
    utm,
    imm,
    sisRate,
    afpTaxableCapUf,
    healthTaxableCapUf: afpTaxableCapUf,
    afcTaxableCapUf,
    afpRates: afpRates.length > 0 ? afpRates : undefined,
    sourceName: indicatorSources[0].name,
    sourceUrl,
    sourceCheckedAt: new Date().toISOString()
  };

  const notes = [
    uf ? "UF detectada." : "No se pudo detectar UF.",
    utm ? "UTM detectada." : "No se pudo detectar UTM.",
    imm ? "IMM detectado." : "No se pudo detectar IMM.",
    afpTaxableCapUf ? "Tope AFP/salud detectado." : "No se pudo detectar tope AFP.",
    afcTaxableCapUf ? "Tope AFC detectado." : "No se pudo detectar tope AFC.",
    afpRates.length > 0 ? "Tasas AFP detectadas." : "No se pudieron detectar tasas AFP."
  ];

  return {
    ok: Object.values(parameters).some((value) => value !== undefined),
    sourceName: indicatorSources[0].name,
    sourceUrl,
    checkedAt: new Date().toISOString(),
    parameters,
    notes
  };
}
