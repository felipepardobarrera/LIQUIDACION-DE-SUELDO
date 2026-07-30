import type { MonthlyParameters, PayrollInput, Worker } from "@/types/payroll";

export function validateParameters(parameters: MonthlyParameters): string[] {
  const alerts: string[] = [];

  if (!parameters.period) alerts.push("No se ingresaron parametros mensuales.");
  if (parameters.uf <= 0) alerts.push("Se intenta calcular sin UF vigente.");
  if (parameters.utm <= 0) alerts.push("Se intenta calcular sin UTM vigente.");
  if (parameters.taxBrackets.length === 0 || parameters.taxBrackets.every((row) => row.factor === 0)) {
    alerts.push("Se intenta calcular sin tabla de Impuesto Unico.");
  }
  if (parameters.standardMonthlyDays <= 0) alerts.push("Falta dias base del mes remuneracional en parametros.");
  if (parameters.maxWeeklyHours <= 0) alerts.push("Falta jornada maxima legal en parametros.");
  if (parameters.healthRate <= 0) alerts.push("Falta porcentaje de salud en parametros.");
  if (parameters.afpRates.length === 0) alerts.push("Faltan porcentajes AFP en parametros.");

  return alerts;
}

export function validatePayrollInput(input: PayrollInput, worker: Worker, parameters: MonthlyParameters): string[] {
  const alerts: string[] = [];

  if (input.baseSalary <= 0) alerts.push("Falta sueldo base.");
  if (!worker.afp) alerts.push("Falta AFP.");
  if (!worker.healthSystem) alerts.push("Falta sistema de salud.");
  if (!worker.contractType) alerts.push("Falta tipo de contrato.");
  if (worker.weeklyHours > parameters.maxWeeklyHours && parameters.maxWeeklyHours > 0) {
    alerts.push("La jornada supera el maximo legal configurado.");
  }

  return alerts;
}
