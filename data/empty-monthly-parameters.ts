import type { MonthlyParameters } from "@/types/payroll";

export const emptyMonthlyParameters: MonthlyParameters = {
  id: "params-current",
  period: "",
  uf: 0,
  utm: 0,
  imm: 0,
  standardMonthlyDays: 0,
  maxWeeklyHours: 0,
  afpTaxableCapUf: 0,
  healthTaxableCapUf: 0,
  afcTaxableCapUf: 0,
  sisRate: 0,
  afcWorkerRateIndefinite: 0,
  afcWorkerRateFixedTerm: 0,
  afcEmployerRateIndefinite: 0,
  afcEmployerRateFixedTerm: 0,
  healthRate: 0,
  mutualRate: 0,
  overtimeSurchargeRate: 0,
  legalGratificationRate: 0,
  legalGratificationMonthlyCapImm: 0,
  afpRates: [{ name: "", workerRate: 0 }],
  taxBrackets: [{ fromUtm: 0, toUtm: undefined, factor: 0, rebateUtm: 0 }],
  effectiveFrom: ""
};
