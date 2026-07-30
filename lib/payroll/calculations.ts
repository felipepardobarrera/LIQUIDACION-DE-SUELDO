import type { MonthlyParameters, PayrollInput, PayrollResult, Worker, Company } from "@/types/payroll";
import { validateParameters, validatePayrollInput } from "@/lib/validations";

function roundPeso(value: number): number {
  return Math.round(Number.isFinite(value) ? value : 0);
}

function roundDecimal(value: number, decimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function capByUf(amount: number, capUf: number, uf: number): number {
  const cap = capUf * uf;
  return cap > 0 ? Math.min(amount, cap) : amount;
}

export function calcularHorasExtras(
  baseSalary: number,
  weeklyHours: number,
  overtimeHours: number,
  surchargeRate: number,
  standardMonthlyDays: number
) {
  const dayValue = standardMonthlyDays > 0 ? baseSalary / standardMonthlyDays : 0;
  const ordinaryHourValue = weeklyHours > 0 ? (dayValue / (weeklyHours / 6)) : 0;
  const overtimeHourValue = ordinaryHourValue * (1 + surchargeRate);
  return {
    dayValue: roundPeso(dayValue),
    ordinaryHourValue: roundPeso(ordinaryHourValue),
    overtimeHourValue: roundPeso(overtimeHourValue),
    overtimeAmount: roundPeso(overtimeHourValue * overtimeHours)
  };
}

export function calcularGratificacion(input: PayrollInput, paidBaseSalary: number, parameters: MonthlyParameters): number {
  if (input.gratification > 0) return roundPeso(input.gratification);

  const base = paidBaseSalary + input.commissions + input.taxableBonuses + input.weekRun;
  const calculated = base * parameters.legalGratificationRate;
  const cap = parameters.imm * parameters.legalGratificationMonthlyCapImm;
  return roundPeso(cap > 0 ? Math.min(calculated, cap) : calculated);
}

export function calcularHaberesImponibles(input: PayrollInput, worker: Worker, parameters: MonthlyParameters) {
  const paidBaseSalary = parameters.standardMonthlyDays > 0
    ? input.baseSalary * (input.workedDays / parameters.standardMonthlyDays)
    : input.baseSalary;
  const overtime = calcularHorasExtras(
    input.baseSalary,
    worker.weeklyHours,
    input.overtimeHours,
    parameters.overtimeSurchargeRate,
    parameters.standardMonthlyDays
  );
  const legalGratification = calcularGratificacion(input, paidBaseSalary, parameters);
  const total = paidBaseSalary + legalGratification + overtime.overtimeAmount + input.commissions + input.taxableBonuses + input.weekRun;

  return {
    ...overtime,
    paidBaseSalary: roundPeso(paidBaseSalary),
    legalGratification,
    taxableEarnings: roundPeso(total)
  };
}

export function calcularHaberesNoImponibles(input: PayrollInput): number {
  return roundPeso(input.mealAllowance + input.transportAllowance + input.travelAllowance + input.nonTaxableAllowances);
}

export function calcularAFP(worker: Worker, taxableBase: number, parameters: MonthlyParameters): number {
  const afp = parameters.afpRates.find((rate) => rate.name.trim().toLowerCase() === worker.afp.trim().toLowerCase());
  return roundPeso(taxableBase * (afp?.workerRate ?? 0));
}

export function calcularSalud(worker: Worker, taxableBase: number, parameters: MonthlyParameters): number {
  const legalHealth = taxableBase * parameters.healthRate;
  if (worker.healthSystem === "isapre" && worker.isaprePlanUf > 0) {
    return roundPeso(Math.max(legalHealth, worker.isaprePlanUf * parameters.uf));
  }
  return roundPeso(legalHealth);
}

export function calcularAFC(worker: Worker, taxableBase: number, parameters: MonthlyParameters): number {
  if (!worker.unemploymentInsurance) return 0;
  const rate = worker.contractType === "indefinido"
    ? parameters.afcWorkerRateIndefinite
    : parameters.afcWorkerRateFixedTerm;
  return roundPeso(taxableBase * rate);
}

export function calcularImpuestoUnico(taxableAfterLegalDeductions: number, parameters: MonthlyParameters): number {
  if (parameters.utm <= 0) return 0;

  const taxableUtm = taxableAfterLegalDeductions / parameters.utm;
  const bracket = parameters.taxBrackets.find((row) => {
    const upperOk = row.toUtm === undefined || taxableUtm <= row.toUtm;
    return taxableUtm >= row.fromUtm && upperOk;
  });

  if (!bracket) return 0;
  const taxUtm = taxableUtm * bracket.factor - bracket.rebateUtm;
  return roundPeso(Math.max(0, taxUtm * parameters.utm));
}

export function calcularLiquidacionFinal(
  input: PayrollInput,
  worker: Worker,
  company: Company,
  parameters: MonthlyParameters
): PayrollResult {
  const earnings = calcularHaberesImponibles(input, worker, parameters);
  const nonTaxableEarnings = calcularHaberesNoImponibles(input);
  const taxableBasePension = roundPeso(capByUf(earnings.taxableEarnings, parameters.afpTaxableCapUf, parameters.uf));
  const taxableBaseHealth = roundPeso(capByUf(earnings.taxableEarnings, parameters.healthTaxableCapUf, parameters.uf));
  const taxableBaseAfc = roundPeso(capByUf(earnings.taxableEarnings, parameters.afcTaxableCapUf, parameters.uf));
  const afpContribution = calcularAFP(worker, taxableBasePension, parameters);
  const healthContribution = calcularSalud(worker, taxableBaseHealth, parameters);
  const afcContribution = calcularAFC(worker, taxableBaseAfc, parameters);
  const uniqueTax = calcularImpuestoUnico(
    earnings.taxableEarnings - afpContribution - healthContribution - afcContribution - input.apv,
    parameters
  );
  const legalDeductions = roundPeso(afpContribution + healthContribution + afcContribution + uniqueTax);
  const otherDeductionsTotal = roundPeso(
    input.advances + input.loans + input.judicialDeductions + input.apv + input.account2 + input.unionFee + input.otherDeductions
  );
  const totalEarnings = roundPeso(earnings.taxableEarnings + nonTaxableEarnings);
  const totalDeductions = roundPeso(legalDeductions + otherDeductionsTotal);
  const netPay = roundPeso(totalEarnings - totalDeductions);
  const alerts = [
    ...validateParameters(parameters),
    ...validatePayrollInput(input, worker, parameters)
  ];

  if (totalDeductions > totalEarnings) alerts.push("Los descuentos son mayores que los haberes.");
  if (netPay < 0) alerts.push("El liquido a pagar queda negativo.");

  return {
    input,
    company,
    worker,
    uf: parameters.uf,
    healthRate: parameters.healthRate,
    paidBaseSalary: earnings.paidBaseSalary,
    taxableEarnings: earnings.taxableEarnings,
    nonTaxableEarnings,
    totalEarnings,
    taxableBasePension,
    taxableBaseHealth,
    taxableBaseAfc,
    afpContribution,
    healthContribution,
    afcContribution,
    uniqueTax,
    legalDeductions,
    otherDeductionsTotal,
    totalDeductions,
    netPay,
    dayValue: earnings.dayValue,
    ordinaryHourValue: earnings.ordinaryHourValue,
    overtimeHourValue: earnings.overtimeHourValue,
    overtimeAmount: earnings.overtimeAmount,
    legalGratification: earnings.legalGratification,
    vacationProvisionDays: roundDecimal(parameters.standardMonthlyDays > 0 ? (input.workedDays / parameters.standardMonthlyDays) * 1.25 : 0),
    severanceBase: roundPeso(input.baseSalary + earnings.legalGratification + input.commissions + input.taxableBonuses),
    alerts
  };
}
