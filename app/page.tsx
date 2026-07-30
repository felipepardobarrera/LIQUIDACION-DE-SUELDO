"use client";

import { useMemo, useState } from "react";
import type { ComponentProps } from "react";
import { Calculator, Download, FileSpreadsheet, Printer, RefreshCw, Save } from "lucide-react";
import { emptyMonthlyParameters } from "@/data/empty-monthly-parameters";
import { indicatorSources } from "@/lib/indicators/previred";
import { calcularLiquidacionFinal } from "@/lib/payroll/calculations";
import { formatCurrency, uid } from "@/lib/format";
import { useLocalStorageState } from "@/lib/storage";
import { generarExcel, generarPDF } from "@/services/exporters";
import type { Company, MonthlyParameters, PayrollInput, PayrollPeriod, PayrollResult, Worker } from "@/types/payroll";
import { Button, Card, Field, SelectField, TextAreaField, cn } from "@/components/ui";
import { PayrollPreview } from "@/components/PayrollPreview";

const emptyCompany: Company = {
  id: "company-main",
  legalName: "",
  rut: "",
  address: "",
  commune: "",
  region: "",
  legalRepresentative: "",
  activity: "",
  mutualName: ""
};

const emptyWorker: Worker = {
  id: "worker-main",
  fullName: "",
  rut: "",
  birthDate: "",
  nationality: "Chilena",
  address: "",
  commune: "",
  region: "",
  email: "",
  phone: "",
  startDate: "",
  position: "",
  contractType: "indefinido",
  weeklyHours: 0,
  afp: "",
  healthSystem: "fonasa",
  isaprePlanUf: 0,
  unemploymentInsurance: true,
  mutual: "",
  costCenter: ""
};

const emptyPayroll: PayrollInput = {
  id: "payroll-draft",
  period: "",
  companyId: "company-main",
  workerId: "worker-main",
  baseSalary: 0,
  gratification: 0,
  overtimeHours: 0,
  commissions: 0,
  taxableBonuses: 0,
  weekRun: 0,
  mealAllowance: 0,
  transportAllowance: 0,
  travelAllowance: 0,
  nonTaxableAllowances: 0,
  advances: 0,
  loans: 0,
  judicialDeductions: 0,
  apv: 0,
  account2: 0,
  unionFee: 0,
  otherDeductions: 0,
  workedDays: 30,
  absenceDays: 0,
  medicalLeaveDays: 0,
  vacationDays: 0,
  observations: ""
};

const tabs = [
  "Dashboard",
  "Periodos",
  "Parametros",
  "Empresa",
  "Trabajador",
  "Liquidacion",
  "Historial"
] as const;

type Tab = (typeof tabs)[number];

function NumberField(props: Omit<ComponentProps<typeof Field>, "type">) {
  return <Field {...props} type="number" step="0.0001" />;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("Dashboard");
  const [parameters, setParameters] = useLocalStorageState<MonthlyParameters>("payroll.parameters", emptyMonthlyParameters);
  const [companies, setCompanies] = useLocalStorageState<Company[]>("payroll.companies", [emptyCompany]);
  const [selectedCompanyId, setSelectedCompanyId] = useLocalStorageState<string>("payroll.selectedCompanyId", emptyCompany.id);
  const [worker, setWorker] = useLocalStorageState<Worker>("payroll.worker", emptyWorker);
  const [payroll, setPayroll] = useLocalStorageState<PayrollInput>("payroll.draft", emptyPayroll);
  const [history, setHistory] = useLocalStorageState<PayrollResult[]>("payroll.history", []);
  const [periods, setPeriods] = useLocalStorageState<PayrollPeriod[]>("payroll.periods", []);

  const activePeriod = periods.find((period) => period.period === payroll.period || period.period === parameters.period);
  const isPeriodClosed = activePeriod?.status === "closed";
  const company = companies.find((item) => item.id === selectedCompanyId) ?? companies[0] ?? emptyCompany;

  const result = useMemo(() => {
    if (!company.legalName && !worker.fullName && !payroll.baseSalary) return null;
    return calcularLiquidacionFinal(payroll, worker, company, parameters);
  }, [company, parameters, payroll, worker]);

  const saveHistory = () => {
    if (!result || isPeriodClosed) return;
    setHistory([{ ...result, input: { ...result.input, id: uid("payroll") } }, ...history]);
  };

  const metrics = [
    ["Liquido estimado", result ? formatCurrency(result.netPay) : "$0"],
    ["Haberes", result ? formatCurrency(result.totalEarnings) : "$0"],
    ["Descuentos", result ? formatCurrency(result.totalDeductions) : "$0"],
    ["Alertas", String(result?.alerts.length ?? 0)]
  ];

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <header className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Remuneraciones Chile</p>
            <h1 className="text-3xl font-bold text-slate-950">Calculo y liquidaciones de sueldo</h1>
            <p className="mt-1 max-w-3xl text-sm text-slate-600">
              Aplicacion parametrizable para calcular haberes, descuentos legales, impuesto unico, liquidacion mensual e historial.
            </p>
          </div>
          <div className="no-print flex flex-wrap gap-2">
            <Button variant="secondary" disabled={!result} onClick={() => result && generarPDF(result)}>
              <Download className="mr-2 h-4 w-4" /> PDF
            </Button>
            <Button variant="secondary" disabled={!result} onClick={() => result && generarExcel(result)}>
              <FileSpreadsheet className="mr-2 h-4 w-4" /> Excel
            </Button>
            <Button variant="secondary" disabled={!result} onClick={() => window.print()}>
              <Printer className="mr-2 h-4 w-4" /> Imprimir
            </Button>
            <Button disabled={!result || isPeriodClosed} onClick={saveHistory}>
              <Save className="mr-2 h-4 w-4" /> Guardar
            </Button>
          </div>
        </header>

        <nav className="no-print mb-6 flex gap-2 overflow-x-auto border-b border-slate-200">
          {tabs.map((tab) => (
            <button
              key={tab}
              className={cn(
                "border-b-2 px-3 py-3 text-sm font-semibold",
                activeTab === tab ? "border-brand-700 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800"
              )}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
            </button>
          ))}
        </nav>

        {activeTab === "Dashboard" ? (
          <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                {metrics.map(([label, value]) => (
                  <Card key={label}>
                    <p className="text-sm text-slate-500">{label}</p>
                    <p className="mt-2 text-2xl font-bold text-slate-950">{value}</p>
                  </Card>
                ))}
              </div>
              <Card title="Estado del flujo">
                <div className="space-y-3 text-sm">
                  <Status label="Parametros mensuales" ok={Boolean(parameters.period && parameters.uf && parameters.utm)} />
                  <Status label={`Periodo ${activePeriod?.label ?? "seleccionado"}`} ok={Boolean(activePeriod && !isPeriodClosed)} />
                  <Status label="Empresa" ok={Boolean(company.legalName && company.rut)} />
                  <Status label="Trabajador" ok={Boolean(worker.fullName && worker.rut && worker.afp)} />
                  <Status label="Liquidacion" ok={Boolean(payroll.period && payroll.baseSalary)} />
                </div>
              </Card>
            </div>
            <PayrollPreview result={result} />
          </div>
        ) : null}

        {activeTab === "Periodos" ? (
          <PeriodsForm
            periods={periods}
            setPeriods={setPeriods}
            activePeriod={activePeriod}
            onSelect={(period) => {
              setParameters({ ...parameters, period });
              setPayroll({ ...payroll, period });
            }}
          />
        ) : null}
        {activeTab === "Parametros" ? <ParametersForm parameters={parameters} setParameters={setParameters} disabled={isPeriodClosed} /> : null}
        {activeTab === "Empresa" ? (
          <CompanyForm
            companies={companies}
            selectedCompanyId={selectedCompanyId}
            setCompanies={setCompanies}
            setSelectedCompanyId={(id) => {
              setSelectedCompanyId(id);
              setPayroll({ ...payroll, companyId: id });
            }}
          />
        ) : null}
        {activeTab === "Trabajador" ? <WorkerForm worker={worker} setWorker={setWorker} parameters={parameters} /> : null}
        {activeTab === "Liquidacion" ? (
          <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
            <PayrollForm payroll={payroll} setPayroll={setPayroll} disabled={isPeriodClosed} />
            <PayrollPreview result={result} />
          </div>
        ) : null}
        {activeTab === "Historial" ? <History history={history} setHistory={setHistory} /> : null}
      </div>
    </main>
  );
}

function currentPeriodValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

type SiiTaxPeriod = {
  period: string;
  sourceUrl: string;
  inferredUtm?: number;
  brackets: Array<{
    fromClp: number;
    toClp?: number;
    factor: number;
    rebateClp: number;
  }>;
};

function buildYearPeriods(year: number): PayrollPeriod[] {
  return Array.from({ length: 12 }, (_, index) => {
    const period = `${year}-${String(index + 1).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric" }).format(new Date(year, index, 1));
    return {
      id: `period-${period}`,
      period,
      label: label.charAt(0).toUpperCase() + label.slice(1),
      status: "open",
      openedAt: new Date(year, index, 1).toISOString(),
      indicatorSourceUrl: indicatorSources[0].url
    };
  });
}

function PeriodsForm({
  periods,
  setPeriods,
  activePeriod,
  onSelect
}: {
  periods: PayrollPeriod[];
  setPeriods: (value: PayrollPeriod[]) => void;
  activePeriod?: PayrollPeriod;
  onSelect: (period: string) => void;
}) {
  const [newPeriod, setNewPeriod] = useState(currentPeriodValue());
  const [year, setYear] = useState(new Date().getFullYear());
  const displayedPeriods = buildYearPeriods(year).map((yearPeriod) => (
    periods.find((period) => period.period === yearPeriod.period) ?? yearPeriod
  ));

  const persistPeriodIfNeeded = (selected: PayrollPeriod) => {
    if (!periods.some((period) => period.id === selected.id)) {
      setPeriods([selected, ...periods]);
    }
  };

  const createPeriod = () => {
    if (!newPeriod || periods.some((period) => period.period === newPeriod)) return;
    const created: PayrollPeriod = {
      id: uid("period"),
      period: newPeriod,
      label: newPeriod,
      status: "open",
      openedAt: new Date().toISOString(),
      indicatorSourceUrl: indicatorSources[0].url
    };
    setPeriods([created, ...periods]);
    onSelect(created.period);
  };

  const updatePeriod = (target: PayrollPeriod, patch: Partial<PayrollPeriod>) => {
    const existingPeriods = periods.some((period) => period.id === target.id) ? periods : [target, ...periods];
    setPeriods(existingPeriods.map((period) => period.id === target.id ? { ...period, ...patch } : period));
  };

  return (
    <Card title="Periodos de trabajo">
      <div className="grid gap-4 md:grid-cols-[1fr_auto_auto]">
        <NumberField label="Año de indicadores" value={year} onChange={(event) => setYear(Number(event.target.value))} />
        <div className="flex items-end">
          <Button variant="secondary" onClick={() => setPeriods(buildYearPeriods(year))}>Crear año completo</Button>
        </div>
        <div className="hidden md:block" />
        <Field label="Nuevo periodo" type="month" value={newPeriod} onChange={(event) => setNewPeriod(event.target.value)} />
        <div className="flex items-end">
          <Button onClick={createPeriod}>Crear periodo</Button>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-2">Periodo</th>
              <th>Estado</th>
              <th>Indicadores previsionales</th>
              <th>Revision</th>
              <th className="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {displayedPeriods.map((period) => (
              <tr className="border-b border-slate-100" key={period.id}>
                <td className="py-3 font-semibold">{period.label}</td>
                <td>
                  <span className={cn("rounded-full px-2 py-1 text-xs font-semibold", period.status === "open" ? "bg-green-100 text-green-700" : "bg-slate-200 text-slate-700")}>
                    {period.status === "open" ? "Abierto" : "Cerrado"}
                  </span>
                </td>
                <td>
                  <a className="font-semibold text-brand-700 underline" href={period.indicatorSourceUrl ?? indicatorSources[0].url} target="_blank">
                    Abrir indicadores Previred/SII
                  </a>
                </td>
                <td>{period.indicatorsReviewedAt ? new Date(period.indicatorsReviewedAt).toLocaleString("es-CL") : "Pendiente"}</td>
                <td className="space-x-2 text-right">
                  <Button variant="secondary" onClick={() => {
                    persistPeriodIfNeeded(period);
                    onSelect(period.period);
                  }}>Trabajar</Button>
                  <Button variant="secondary" onClick={() => updatePeriod(period, { indicatorsReviewedAt: new Date().toISOString() })}>Marcar revisado</Button>
                  {period.status === "open" ? (
                    <Button variant="danger" onClick={() => updatePeriod(period, { status: "closed", closedAt: new Date().toISOString() })}>Cerrar</Button>
                  ) : (
                    <Button variant="secondary" onClick={() => updatePeriod(period, { status: "open", closedAt: undefined })}>Reabrir</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 rounded-md bg-slate-50 p-3 text-sm text-slate-600">
        Periodo activo: <strong>{activePeriod?.label ?? "sin seleccionar"}</strong>. Usa el enlace mensual para revisar indicadores Previred/SII y copiar UF, UTM, topes y tasas al formulario de parametros.
      </p>
    </Card>
  );
}

function Status({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2">
      <span>{label}</span>
      <span className={cn("rounded-full px-2 py-1 text-xs font-semibold", ok ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700")}>
        {ok ? "Listo" : "Pendiente"}
      </span>
    </div>
  );
}

function ParametersForm({
  parameters,
  setParameters,
  disabled
}: {
  parameters: MonthlyParameters;
  setParameters: (value: MonthlyParameters) => void;
  disabled: boolean;
}) {
  const [importNotes, setImportNotes] = useState<string[]>([]);
  const set = (patch: Partial<MonthlyParameters>) => setParameters({ ...parameters, ...patch });
  const updateAfp = (index: number, patch: Partial<{ name: string; workerRate: number }>) => {
    const afpRates = parameters.afpRates.map((row, current) => current === index ? { ...row, ...patch } : row);
    set({ afpRates });
  };
  const updateTax = (index: number, patch: Partial<{ fromUtm: number; toUtm?: number; factor: number; rebateUtm: number }>) => {
    const taxBrackets = parameters.taxBrackets.map((row, current) => current === index ? { ...row, ...patch } : row);
    set({ taxBrackets });
  };
  const openIndicators = () => {
    const source = indicatorSources[0];
    window.open(source.url, "_blank", "noopener,noreferrer");
    setParameters({
      ...parameters,
      sourceName: source.name,
      sourceUrl: source.url,
      sourceCheckedAt: new Date().toISOString()
    });
    setImportNotes([
      "Se abrio la fuente de indicadores previsionales y tributarios.",
      "Por seguridad del navegador, GitHub Pages no siempre puede leer sitios externos directamente.",
      "Copia desde la fuente los valores del periodo: UF, UTM, IMM, topes, AFP, AFC, SIS e impuesto unico."
    ]);
  };
  const loadSiiTaxTable = async () => {
    const period = parameters.period || currentPeriodValue();
    const year = period.slice(0, 4);
    try {
      const response = await fetch(`./data/sii-tax-${year}.json`, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`No encontre archivo SII para ${year}.`);
      }
      const file = await response.json() as { sourceUrl: string; periods: Record<string, SiiTaxPeriod> };
      const taxPeriod = file.periods[period];
      if (!taxPeriod) {
        throw new Error(`No encontre tabla SII para el periodo ${period}.`);
      }
      const utm = parameters.utm > 0 ? parameters.utm : taxPeriod.inferredUtm;
      if (!utm) {
        throw new Error("Falta UTM para convertir la tabla del SII a tramos UTM.");
      }
      setParameters({
        ...parameters,
        period,
        utm,
        taxBrackets: taxPeriod.brackets.map((bracket) => ({
          fromUtm: Number((bracket.fromClp / utm).toFixed(4)),
          toUtm: bracket.toClp === undefined ? undefined : Number((bracket.toClp / utm).toFixed(4)),
          factor: bracket.factor,
          rebateUtm: Number((bracket.rebateClp / utm).toFixed(4))
        })),
        sourceName: "SII - Impuesto Unico de Segunda Categoria",
        sourceUrl: taxPeriod.sourceUrl,
        sourceCheckedAt: new Date().toISOString()
      });
      setImportNotes([
        `Tabla de Impuesto Unico cargada para ${period}.`,
        "Los valores oficiales del SII vienen en pesos; la aplicacion los convirtio a UTM para el motor de calculo.",
        `Fuente: ${taxPeriod.sourceUrl}`
      ]);
    } catch (error) {
      setImportNotes([
        "No se pudo cargar automaticamente la tabla del SII para este periodo.",
        "Puedes abrir la fuente oficial y copiar los tramos manualmente.",
        error instanceof Error ? error.message : "Error desconocido."
      ]);
    }
  };

  return (
    <Card title="Configuracion de parametros mensuales">
      {disabled ? (
        <div className="mb-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
          Este periodo esta cerrado. Reabre el periodo para modificar parametros.
        </div>
      ) : null}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Button variant="secondary" disabled={disabled} onClick={openIndicators}>
          <RefreshCw className="mr-2 h-4 w-4" /> Abrir indicadores Previred/SII
        </Button>
        <Button variant="secondary" disabled={disabled} onClick={loadSiiTaxTable}>
          Cargar tabla impuesto SII
        </Button>
        {parameters.sourceUrl ? (
          <a className="text-sm font-semibold text-brand-700 underline" href={parameters.sourceUrl} target="_blank">
            Ver fuente usada
          </a>
        ) : null}
        {parameters.sourceCheckedAt ? <span className="text-sm text-slate-500">Ultima revision: {new Date(parameters.sourceCheckedAt).toLocaleString("es-CL")}</span> : null}
      </div>
      {importNotes.length > 0 ? (
        <div className="mb-5 rounded-md border border-brand-100 bg-brand-50 p-3 text-sm text-brand-900">
          {importNotes.map((note) => <p key={note}>{note}</p>)}
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        <Field disabled={disabled} label="Periodo" value={parameters.period} placeholder="2026-06" onChange={(e) => set({ period: e.target.value })} />
        <NumberField disabled={disabled} label="UF" value={parameters.uf} onChange={(e) => set({ uf: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="UTM" value={parameters.utm} onChange={(e) => set({ utm: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="IMM" value={parameters.imm} onChange={(e) => set({ imm: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Dias base mes remuneracional" value={parameters.standardMonthlyDays} onChange={(e) => set({ standardMonthlyDays: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Tope AFP en UF" value={parameters.afpTaxableCapUf} onChange={(e) => set({ afpTaxableCapUf: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Tope salud en UF" value={parameters.healthTaxableCapUf} onChange={(e) => set({ healthTaxableCapUf: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Tope AFC en UF" value={parameters.afcTaxableCapUf} onChange={(e) => set({ afcTaxableCapUf: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Jornada maxima semanal" value={parameters.maxWeeklyHours} onChange={(e) => set({ maxWeeklyHours: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Salud trabajador" value={parameters.healthRate} onChange={(e) => set({ healthRate: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="SIS" value={parameters.sisRate} onChange={(e) => set({ sisRate: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="AFC trabajador indefinido" value={parameters.afcWorkerRateIndefinite} onChange={(e) => set({ afcWorkerRateIndefinite: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="AFC trabajador plazo/obra" value={parameters.afcWorkerRateFixedTerm} onChange={(e) => set({ afcWorkerRateFixedTerm: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="AFC empleador indefinido" value={parameters.afcEmployerRateIndefinite} onChange={(e) => set({ afcEmployerRateIndefinite: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="AFC empleador plazo/obra" value={parameters.afcEmployerRateFixedTerm} onChange={(e) => set({ afcEmployerRateFixedTerm: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Mutualidad" value={parameters.mutualRate} onChange={(e) => set({ mutualRate: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Recargo hora extra" value={parameters.overtimeSurchargeRate} onChange={(e) => set({ overtimeSurchargeRate: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Gratificacion legal" value={parameters.legalGratificationRate} onChange={(e) => set({ legalGratificationRate: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Tope gratificacion en IMM mensual" value={parameters.legalGratificationMonthlyCapImm} onChange={(e) => set({ legalGratificationMonthlyCapImm: Number(e.target.value) })} />
        <Field disabled={disabled} label="Fecha vigencia" type="date" value={parameters.effectiveFrom} onChange={(e) => set({ effectiveFrom: e.target.value })} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Porcentajes AFP</h3>
            <Button variant="secondary" disabled={disabled} onClick={() => set({ afpRates: [...parameters.afpRates, { name: "", workerRate: 0 }] })}>Agregar AFP</Button>
          </div>
          <div className="space-y-2">
            {parameters.afpRates.map((rate, index) => (
              <div className="grid gap-2 sm:grid-cols-2" key={index}>
                <Field disabled={disabled} label="AFP" value={rate.name} onChange={(e) => updateAfp(index, { name: e.target.value })} />
                <NumberField disabled={disabled} label="Porcentaje trabajador" value={rate.workerRate} onChange={(e) => updateAfp(index, { workerRate: Number(e.target.value) })} />
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Tabla Impuesto Unico</h3>
            <Button variant="secondary" disabled={disabled} onClick={() => set({ taxBrackets: [...parameters.taxBrackets, { fromUtm: 0, toUtm: undefined, factor: 0, rebateUtm: 0 }] })}>Agregar tramo</Button>
          </div>
          <div className="space-y-2">
            {parameters.taxBrackets.map((row, index) => (
              <div className="grid gap-2 sm:grid-cols-4" key={index}>
                <NumberField disabled={disabled} label="Desde UTM" value={row.fromUtm} onChange={(e) => updateTax(index, { fromUtm: Number(e.target.value) })} />
                <NumberField disabled={disabled} label="Hasta UTM" value={row.toUtm ?? ""} onChange={(e) => updateTax(index, { toUtm: e.target.value ? Number(e.target.value) : undefined })} />
                <NumberField disabled={disabled} label="Factor" value={row.factor} onChange={(e) => updateTax(index, { factor: Number(e.target.value) })} />
                <NumberField disabled={disabled} label="Rebaja UTM" value={row.rebateUtm} onChange={(e) => updateTax(index, { rebateUtm: Number(e.target.value) })} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function CompanyForm({
  companies,
  selectedCompanyId,
  setCompanies,
  setSelectedCompanyId
}: {
  companies: Company[];
  selectedCompanyId: string;
  setCompanies: (value: Company[]) => void;
  setSelectedCompanyId: (id: string) => void;
}) {
  const company = companies.find((item) => item.id === selectedCompanyId) ?? companies[0] ?? emptyCompany;
  const set = (patch: Partial<Company>) => {
    const updatedCompany = { ...company, ...patch };
    const exists = companies.some((item) => item.id === updatedCompany.id);
    setCompanies(exists
      ? companies.map((item) => item.id === updatedCompany.id ? updatedCompany : item)
      : [updatedCompany, ...companies]
    );
  };
  const createCompany = () => {
    const created: Company = {
      ...emptyCompany,
      id: uid("company"),
      legalName: "Nueva empresa"
    };
    setCompanies([created, ...companies]);
    setSelectedCompanyId(created.id);
  };
  const deleteCompany = () => {
    if (companies.length <= 1) return;
    const remaining = companies.filter((item) => item.id !== company.id);
    setCompanies(remaining);
    setSelectedCompanyId(remaining[0]?.id ?? emptyCompany.id);
  };

  return (
    <Card title="Mantenedor de empresa">
      <div className="mb-5 grid gap-4 md:grid-cols-[1fr_auto_auto]">
        <SelectField label="Empresa activa" value={company.id} onChange={(event) => setSelectedCompanyId(event.target.value)}>
          {companies.map((item) => (
            <option key={item.id} value={item.id}>
              {item.legalName || item.rut || "Empresa sin nombre"}
            </option>
          ))}
        </SelectField>
        <div className="flex items-end">
          <Button variant="secondary" onClick={createCompany}>Crear empresa</Button>
        </div>
        <div className="flex items-end">
          <Button variant="danger" disabled={companies.length <= 1} onClick={deleteCompany}>Eliminar</Button>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Razon social" value={company.legalName} onChange={(e) => set({ legalName: e.target.value })} />
        <Field label="RUT" value={company.rut} onChange={(e) => set({ rut: e.target.value })} />
        <Field label="Direccion" value={company.address} onChange={(e) => set({ address: e.target.value })} />
        <Field label="Comuna" value={company.commune} onChange={(e) => set({ commune: e.target.value })} />
        <Field label="Region" value={company.region} onChange={(e) => set({ region: e.target.value })} />
        <Field label="Representante legal" value={company.legalRepresentative} onChange={(e) => set({ legalRepresentative: e.target.value })} />
        <Field label="Actividad economica" value={company.activity} onChange={(e) => set({ activity: e.target.value })} />
        <Field label="Mutualidad" value={company.mutualName} onChange={(e) => set({ mutualName: e.target.value })} />
      </div>
    </Card>
  );
}

function WorkerForm({
  worker,
  setWorker,
  parameters
}: {
  worker: Worker;
  setWorker: (value: Worker) => void;
  parameters: MonthlyParameters;
}) {
  const set = (patch: Partial<Worker>) => setWorker({ ...worker, ...patch });
  return (
    <Card title="Mantenedor de trabajador">
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Nombre completo" value={worker.fullName} onChange={(e) => set({ fullName: e.target.value })} />
        <Field label="RUT" value={worker.rut} onChange={(e) => set({ rut: e.target.value })} />
        <Field label="Fecha nacimiento" type="date" value={worker.birthDate} onChange={(e) => set({ birthDate: e.target.value })} />
        <Field label="Nacionalidad" value={worker.nationality} onChange={(e) => set({ nationality: e.target.value })} />
        <Field label="Direccion" value={worker.address} onChange={(e) => set({ address: e.target.value })} />
        <Field label="Comuna" value={worker.commune} onChange={(e) => set({ commune: e.target.value })} />
        <Field label="Region" value={worker.region} onChange={(e) => set({ region: e.target.value })} />
        <Field label="Correo" type="email" value={worker.email} onChange={(e) => set({ email: e.target.value })} />
        <Field label="Telefono" value={worker.phone} onChange={(e) => set({ phone: e.target.value })} />
        <Field label="Fecha ingreso" type="date" value={worker.startDate} onChange={(e) => set({ startDate: e.target.value })} />
        <Field label="Cargo" value={worker.position} onChange={(e) => set({ position: e.target.value })} />
        <SelectField label="Tipo contrato" value={worker.contractType} onChange={(e) => set({ contractType: e.target.value as Worker["contractType"] })}>
          <option value="indefinido">Indefinido</option>
          <option value="plazo_fijo">Plazo fijo</option>
          <option value="obra_faena">Obra/faena</option>
        </SelectField>
        <NumberField label="Jornada semanal" value={worker.weeklyHours} onChange={(e) => set({ weeklyHours: Number(e.target.value) })} />
        <SelectField label="AFP" value={worker.afp} onChange={(e) => set({ afp: e.target.value })}>
          <option value="">Seleccione AFP</option>
          {parameters.afpRates.filter((rate) => rate.name).map((rate) => <option key={rate.name}>{rate.name}</option>)}
        </SelectField>
        <SelectField label="Sistema salud" value={worker.healthSystem} onChange={(e) => set({ healthSystem: e.target.value as Worker["healthSystem"] })}>
          <option value="fonasa">Fonasa</option>
          <option value="isapre">Isapre</option>
        </SelectField>
        <NumberField label="Plan Isapre en UF" value={worker.isaprePlanUf} onChange={(e) => set({ isaprePlanUf: Number(e.target.value) })} />
        <SelectField label="Seguro cesantia" value={worker.unemploymentInsurance ? "si" : "no"} onChange={(e) => set({ unemploymentInsurance: e.target.value === "si" })}>
          <option value="si">Si</option>
          <option value="no">No</option>
        </SelectField>
        <Field label="Mutualidad" value={worker.mutual} onChange={(e) => set({ mutual: e.target.value })} />
        <Field label="Centro costo" value={worker.costCenter} onChange={(e) => set({ costCenter: e.target.value })} />
      </div>
    </Card>
  );
}

function PayrollForm({
  payroll,
  setPayroll,
  disabled
}: {
  payroll: PayrollInput;
  setPayroll: (value: PayrollInput) => void;
  disabled: boolean;
}) {
  const set = (patch: Partial<PayrollInput>) => setPayroll({ ...payroll, ...patch });
  return (
    <Card title="Formulario de liquidacion">
      {disabled ? (
        <div className="mb-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
          Este periodo esta cerrado. Reabre el periodo para modificar la liquidacion.
        </div>
      ) : null}
      <div className="grid gap-4 md:grid-cols-2">
        <Field disabled={disabled} label="Periodo" value={payroll.period} placeholder="2026-06" onChange={(e) => set({ period: e.target.value })} />
        <NumberField disabled={disabled} label="Sueldo base" value={payroll.baseSalary} onChange={(e) => set({ baseSalary: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Gratificacion informada" value={payroll.gratification} onChange={(e) => set({ gratification: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Horas extras" value={payroll.overtimeHours} onChange={(e) => set({ overtimeHours: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Comisiones" value={payroll.commissions} onChange={(e) => set({ commissions: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Bonos imponibles" value={payroll.taxableBonuses} onChange={(e) => set({ taxableBonuses: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Semana corrida" value={payroll.weekRun} onChange={(e) => set({ weekRun: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Colacion" value={payroll.mealAllowance} onChange={(e) => set({ mealAllowance: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Movilizacion" value={payroll.transportAllowance} onChange={(e) => set({ transportAllowance: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Viaticos" value={payroll.travelAllowance} onChange={(e) => set({ travelAllowance: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Asignaciones no imponibles" value={payroll.nonTaxableAllowances} onChange={(e) => set({ nonTaxableAllowances: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Anticipos" value={payroll.advances} onChange={(e) => set({ advances: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Prestamos" value={payroll.loans} onChange={(e) => set({ loans: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Descuentos judiciales" value={payroll.judicialDeductions} onChange={(e) => set({ judicialDeductions: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="APV" value={payroll.apv} onChange={(e) => set({ apv: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Cuenta 2" value={payroll.account2} onChange={(e) => set({ account2: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Cuota sindical" value={payroll.unionFee} onChange={(e) => set({ unionFee: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Otros descuentos" value={payroll.otherDeductions} onChange={(e) => set({ otherDeductions: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Dias trabajados" value={payroll.workedDays} onChange={(e) => set({ workedDays: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Ausencias" value={payroll.absenceDays} onChange={(e) => set({ absenceDays: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Licencias medicas" value={payroll.medicalLeaveDays} onChange={(e) => set({ medicalLeaveDays: Number(e.target.value) })} />
        <NumberField disabled={disabled} label="Vacaciones usadas" value={payroll.vacationDays} onChange={(e) => set({ vacationDays: Number(e.target.value) })} />
      </div>
      <div className="mt-4">
        <TextAreaField disabled={disabled} label="Observaciones" value={payroll.observations} onChange={(e) => set({ observations: e.target.value })} />
      </div>
      <p className="mt-4 rounded-md bg-slate-50 p-3 text-sm text-slate-600">
        La gratificacion se calcula automaticamente si el campo queda en cero. Los descuentos legales usan los parametros mensuales configurados.
      </p>
    </Card>
  );
}

function History({
  history,
  setHistory
}: {
  history: PayrollResult[];
  setHistory: (value: PayrollResult[]) => void;
}) {
  return (
    <Card title="Historial de liquidaciones">
      {history.length === 0 ? (
        <p className="text-sm text-slate-500">Aun no hay liquidaciones guardadas.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-slate-500">
              <tr>
                <th className="py-2">Periodo</th>
                <th>Trabajador</th>
                <th>Empresa</th>
                <th>Liquido</th>
                <th>Alertas</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr className="border-b border-slate-100" key={item.input.id}>
                  <td className="py-3">{item.input.period}</td>
                  <td>{item.worker.fullName}</td>
                  <td>{item.company.legalName}</td>
                  <td className="font-semibold">{formatCurrency(item.netPay)}</td>
                  <td>{item.alerts.length}</td>
                  <td className="text-right">
                    <Button variant="danger" onClick={() => setHistory(history.filter((row) => row.input.id !== item.input.id))}>Eliminar</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="mt-5 flex items-center gap-2 text-sm text-slate-500">
        <Calculator className="h-4 w-4" />
        <span>El historial se guarda localmente en este navegador.</span>
      </div>
    </Card>
  );
}
