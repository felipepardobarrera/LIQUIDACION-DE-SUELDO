export type ContractType = "indefinido" | "plazo_fijo" | "obra_faena";
export type HealthSystem = "fonasa" | "isapre";

export type Company = {
  id: string;
  legalName: string;
  rut: string;
  address: string;
  commune: string;
  region: string;
  legalRepresentative: string;
  activity: string;
  mutualName: string;
};

export type Worker = {
  id: string;
  fullName: string;
  rut: string;
  birthDate: string;
  nationality: string;
  address: string;
  commune: string;
  region: string;
  email: string;
  phone: string;
  startDate: string;
  position: string;
  contractType: ContractType;
  weeklyHours: number;
  afp: string;
  healthSystem: HealthSystem;
  isaprePlanUf: number;
  unemploymentInsurance: boolean;
  mutual: string;
  costCenter: string;
};

export type AfpRate = {
  name: string;
  workerRate: number;
};

export type TaxBracket = {
  fromUtm: number;
  toUtm?: number;
  factor: number;
  rebateUtm: number;
};

export type PayrollPeriod = {
  id: string;
  period: string;
  label: string;
  status: "open" | "closed";
  openedAt: string;
  closedAt?: string;
  indicatorSourceUrl?: string;
  indicatorsReviewedAt?: string;
};

export type MonthlyParameters = {
  id: string;
  period: string;
  uf: number;
  utm: number;
  imm: number;
  standardMonthlyDays: number;
  maxWeeklyHours: number;
  afpTaxableCapUf: number;
  healthTaxableCapUf: number;
  afcTaxableCapUf: number;
  sisRate: number;
  afcWorkerRateIndefinite: number;
  afcWorkerRateFixedTerm: number;
  afcEmployerRateIndefinite: number;
  afcEmployerRateFixedTerm: number;
  healthRate: number;
  mutualRate: number;
  overtimeSurchargeRate: number;
  legalGratificationRate: number;
  legalGratificationMonthlyCapImm: number;
  afpRates: AfpRate[];
  taxBrackets: TaxBracket[];
  effectiveFrom: string;
  sourceName?: string;
  sourceUrl?: string;
  sourceCheckedAt?: string;
};

export type IndicatorImportResult = {
  ok: boolean;
  sourceName: string;
  sourceUrl: string;
  checkedAt: string;
  parameters: Partial<MonthlyParameters>;
  notes: string[];
};

export type PayrollInput = {
  id: string;
  period: string;
  companyId: string;
  workerId: string;
  baseSalary: number;
  gratification: number;
  overtimeHours: number;
  commissions: number;
  taxableBonuses: number;
  weekRun: number;
  mealAllowance: number;
  transportAllowance: number;
  travelAllowance: number;
  nonTaxableAllowances: number;
  advances: number;
  loans: number;
  judicialDeductions: number;
  apv: number;
  account2: number;
  unionFee: number;
  otherDeductions: number;
  workedDays: number;
  absenceDays: number;
  medicalLeaveDays: number;
  vacationDays: number;
  observations: string;
};

export type PayrollResult = {
  input: PayrollInput;
  company: Company;
  worker: Worker;
  uf: number;
  healthRate: number;
  paidBaseSalary: number;
  taxableEarnings: number;
  nonTaxableEarnings: number;
  totalEarnings: number;
  taxableBasePension: number;
  taxableBaseHealth: number;
  taxableBaseAfc: number;
  afpContribution: number;
  healthContribution: number;
  afcContribution: number;
  uniqueTax: number;
  legalDeductions: number;
  otherDeductionsTotal: number;
  totalDeductions: number;
  netPay: number;
  dayValue: number;
  ordinaryHourValue: number;
  overtimeHourValue: number;
  overtimeAmount: number;
  legalGratification: number;
  vacationProvisionDays: number;
  severanceBase: number;
  alerts: string[];
};
