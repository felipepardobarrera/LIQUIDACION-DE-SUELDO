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
