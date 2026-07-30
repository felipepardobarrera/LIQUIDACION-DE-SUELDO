export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0
  }).format(Math.round(value || 0));
}

export function formatNumber(value: number, fractionDigits = 2): string {
  return new Intl.NumberFormat("es-CL", {
    maximumFractionDigits: fractionDigits
  }).format(value || 0);
}

export function toNumber(value: FormDataEntryValue | null): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const units = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
const teens = ["diez", "once", "doce", "trece", "catorce", "quince", "dieciseis", "diecisiete", "dieciocho", "diecinueve"];
const tens = ["", "", "veinte", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const hundreds = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];

function underThousand(value: number): string {
  if (value === 0) return "";
  if (value === 100) return "cien";
  if (value < 10) return units[value];
  if (value < 20) return teens[value - 10];
  if (value < 30) return value === 20 ? "veinte" : `veinti${units[value - 20]}`;
  if (value < 100) {
    const ten = Math.floor(value / 10);
    const unit = value % 10;
    return unit ? `${tens[ten]} y ${units[unit]}` : tens[ten];
  }
  const hundred = Math.floor(value / 100);
  const rest = value % 100;
  return rest ? `${hundreds[hundred]} ${underThousand(rest)}` : hundreds[hundred];
}

export function numberToSpanishPesos(value: number): string {
  const amount = Math.max(0, Math.round(value || 0));
  if (amount === 0) return "cero pesos";

  const millions = Math.floor(amount / 1_000_000);
  const thousands = Math.floor((amount % 1_000_000) / 1_000);
  const rest = amount % 1_000;
  const parts: string[] = [];

  if (millions > 0) {
    parts.push(millions === 1 ? "un millon" : `${underThousand(millions)} millones`);
  }
  if (thousands > 0) {
    parts.push(thousands === 1 ? "mil" : `${underThousand(thousands)} mil`);
  }
  if (rest > 0) {
    parts.push(underThousand(rest));
  }

  return `${parts.join(" ")} pesos`;
}
