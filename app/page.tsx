"use client";

import { useMemo, useState } from "react";
import type { ComponentProps } from "react";
import { Calculator, Download, FileSpreadsheet, Printer, Save } from "lucide-react";
import { emptyMonthlyParameters } from "@/data/empty-monthly-parameters";
import { calcularLiquidacionFinal } from "@/lib/payroll/calculations";
import { formatCurrency, uid } from "@/lib/format";
import { useLocalStorageState } from "@/lib/storage";
import { generarExcel, generarPDF } from "@/services/exporters";
import type { Company, MonthlyParameters, PayrollInput, PayrollResult, Worker } from "@/types/payroll";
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
  const [company, setCompany] = useLocalStorageState<Company>("payroll.company", emptyCompany);
  const [worker, setWorker] = useLocalStorageState<Worker>("payroll.worker", emptyWorker);
  const [payroll, setPayroll] = useLocalStorageState<PayrollInput>("payroll.draft", emptyPayroll);
  const [history, setHistory] = useLocalStorageState<PayrollResult[]>("payroll.history", []);

  const result = useMemo(() => {
    if (!company.legalName && !worker.fullName && !payroll.baseSalary) return null;
    return calcularLiquidacionFinal(payroll, worker, company, parameters);
  }, [company, parameters, payroll, worker]);

  const saveHistory = () => {
    if (!result) return;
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
            <Button disabled={!result} onClick={saveHistory}>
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
                  <Status label="Empresa" ok={Boolean(company.legalName && company.rut)} />
                  <Status label="Trabajador" ok={Boolean(worker.fullName && worker.rut && worker.afp)} />
                  <Status label="Liquidacion" ok={Boolean(payroll.period && payroll.baseSalary)} />
                </div>
              </Card>
            </div>
            <PayrollPreview result={result} />
          </div>
        ) : null}

        {activeTab === "Parametros" ? <ParametersForm parameters={parameters} setParameters={setParameters} /> : null}
        {activeTab === "Empresa" ? <CompanyForm company={company} setCompany={setCompany} /> : null}
        {activeTab === "Trabajador" ? <WorkerForm worker={worker} setWorker={setWorker} parameters={parameters} /> : null}
        {activeTab === "Liquidacion" ? (
          <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
            <PayrollForm payroll={payroll} setPayroll={setPayroll} />
            <PayrollPreview result={result} />
          </div>
        ) : null}
        {activeTab === "Historial" ? <History history={history} setHistory={setHistory} /> : null}
      </div>
    </main>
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
  setParameters
}: {
  parameters: MonthlyParameters;
  setParameters: (value: MonthlyParameters) => void;
}) {
  const set = (patch: Partial<MonthlyParameters>) => setParameters({ ...parameters, ...patch });
  const updateAfp = (index: number, patch: Partial<{ name: string; workerRate: number }>) => {
    const afpRates = parameters.afpRates.map((row, current) => current === index ? { ...row, ...patch } : row);
    set({ afpRates });
  };
  const updateTax = (index: number, patch: Partial<{ fromUtm: number; toUtm?: number; factor: number; rebateUtm: number }>) => {
    const taxBrackets = parameters.taxBrackets.map((row, current) => current === index ? { ...row, ...patch } : row);
    set({ taxBrackets });
  };

  return (
    <Card title="Configuracion de parametros mensuales">
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Periodo" value={parameters.period} placeholder="2026-06" onChange={(e) => set({ period: e.target.value })} />
        <NumberField label="UF" value={parameters.uf} onChange={(e) => set({ uf: Number(e.target.value) })} />
        <NumberField label="UTM" value={parameters.utm} onChange={(e) => set({ utm: Number(e.target.value) })} />
        <NumberField label="IMM" value={parameters.imm} onChange={(e) => set({ imm: Number(e.target.value) })} />
        <NumberField label="Dias base mes remuneracional" value={parameters.standardMonthlyDays} onChange={(e) => set({ standardMonthlyDays: Number(e.target.value) })} />
        <NumberField label="Tope AFP en UF" value={parameters.afpTaxableCapUf} onChange={(e) => set({ afpTaxableCapUf: Number(e.target.value) })} />
        <NumberField label="Tope salud en UF" value={parameters.healthTaxableCapUf} onChange={(e) => set({ healthTaxableCapUf: Number(e.target.value) })} />
        <NumberField label="Tope AFC en UF" value={parameters.afcTaxableCapUf} onChange={(e) => set({ afcTaxableCapUf: Number(e.target.value) })} />
        <NumberField label="Jornada maxima semanal" value={parameters.maxWeeklyHours} onChange={(e) => set({ maxWeeklyHours: Number(e.target.value) })} />
        <NumberField label="Salud trabajador" value={parameters.healthRate} onChange={(e) => set({ healthRate: Number(e.target.value) })} />
        <NumberField label="SIS" value={parameters.sisRate} onChange={(e) => set({ sisRate: Number(e.target.value) })} />
        <NumberField label="AFC trabajador indefinido" value={parameters.afcWorkerRateIndefinite} onChange={(e) => set({ afcWorkerRateIndefinite: Number(e.target.value) })} />
        <NumberField label="AFC trabajador plazo/obra" value={parameters.afcWorkerRateFixedTerm} onChange={(e) => set({ afcWorkerRateFixedTerm: Number(e.target.value) })} />
        <NumberField label="AFC empleador indefinido" value={parameters.afcEmployerRateIndefinite} onChange={(e) => set({ afcEmployerRateIndefinite: Number(e.target.value) })} />
        <NumberField label="AFC empleador plazo/obra" value={parameters.afcEmployerRateFixedTerm} onChange={(e) => set({ afcEmployerRateFixedTerm: Number(e.target.value) })} />
        <NumberField label="Mutualidad" value={parameters.mutualRate} onChange={(e) => set({ mutualRate: Number(e.target.value) })} />
        <NumberField label="Recargo hora extra" value={parameters.overtimeSurchargeRate} onChange={(e) => set({ overtimeSurchargeRate: Number(e.target.value) })} />
        <NumberField label="Gratificacion legal" value={parameters.legalGratificationRate} onChange={(e) => set({ legalGratificationRate: Number(e.target.value) })} />
        <NumberField label="Tope gratificacion en IMM mensual" value={parameters.legalGratificationMonthlyCapImm} onChange={(e) => set({ legalGratificationMonthlyCapImm: Number(e.target.value) })} />
        <Field label="Fecha vigencia" type="date" value={parameters.effectiveFrom} onChange={(e) => set({ effectiveFrom: e.target.value })} />
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Porcentajes AFP</h3>
            <Button variant="secondary" onClick={() => set({ afpRates: [...parameters.afpRates, { name: "", workerRate: 0 }] })}>Agregar AFP</Button>
          </div>
          <div className="space-y-2">
            {parameters.afpRates.map((rate, index) => (
              <div className="grid gap-2 sm:grid-cols-2" key={index}>
                <Field label="AFP" value={rate.name} onChange={(e) => updateAfp(index, { name: e.target.value })} />
                <NumberField label="Porcentaje trabajador" value={rate.workerRate} onChange={(e) => updateAfp(index, { workerRate: Number(e.target.value) })} />
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-semibold">Tabla Impuesto Unico</h3>
            <Button variant="secondary" onClick={() => set({ taxBrackets: [...parameters.taxBrackets, { fromUtm: 0, toUtm: undefined, factor: 0, rebateUtm: 0 }] })}>Agregar tramo</Button>
          </div>
          <div className="space-y-2">
            {parameters.taxBrackets.map((row, index) => (
              <div className="grid gap-2 sm:grid-cols-4" key={index}>
                <NumberField label="Desde UTM" value={row.fromUtm} onChange={(e) => updateTax(index, { fromUtm: Number(e.target.value) })} />
                <NumberField label="Hasta UTM" value={row.toUtm ?? ""} onChange={(e) => updateTax(index, { toUtm: e.target.value ? Number(e.target.value) : undefined })} />
                <NumberField label="Factor" value={row.factor} onChange={(e) => updateTax(index, { factor: Number(e.target.value) })} />
                <NumberField label="Rebaja UTM" value={row.rebateUtm} onChange={(e) => updateTax(index, { rebateUtm: Number(e.target.value) })} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function CompanyForm({ company, setCompany }: { company: Company; setCompany: (value: Company) => void }) {
  const set = (patch: Partial<Company>) => setCompany({ ...company, ...patch });
  return (
    <Card title="Mantenedor de empresa">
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

function PayrollForm({ payroll, setPayroll }: { payroll: PayrollInput; setPayroll: (value: PayrollInput) => void }) {
  const set = (patch: Partial<PayrollInput>) => setPayroll({ ...payroll, ...patch });
  return (
    <Card title="Formulario de liquidacion">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Periodo" value={payroll.period} placeholder="2026-06" onChange={(e) => set({ period: e.target.value })} />
        <NumberField label="Sueldo base" value={payroll.baseSalary} onChange={(e) => set({ baseSalary: Number(e.target.value) })} />
        <NumberField label="Gratificacion informada" value={payroll.gratification} onChange={(e) => set({ gratification: Number(e.target.value) })} />
        <NumberField label="Horas extras" value={payroll.overtimeHours} onChange={(e) => set({ overtimeHours: Number(e.target.value) })} />
        <NumberField label="Comisiones" value={payroll.commissions} onChange={(e) => set({ commissions: Number(e.target.value) })} />
        <NumberField label="Bonos imponibles" value={payroll.taxableBonuses} onChange={(e) => set({ taxableBonuses: Number(e.target.value) })} />
        <NumberField label="Semana corrida" value={payroll.weekRun} onChange={(e) => set({ weekRun: Number(e.target.value) })} />
        <NumberField label="Colacion" value={payroll.mealAllowance} onChange={(e) => set({ mealAllowance: Number(e.target.value) })} />
        <NumberField label="Movilizacion" value={payroll.transportAllowance} onChange={(e) => set({ transportAllowance: Number(e.target.value) })} />
        <NumberField label="Viaticos" value={payroll.travelAllowance} onChange={(e) => set({ travelAllowance: Number(e.target.value) })} />
        <NumberField label="Asignaciones no imponibles" value={payroll.nonTaxableAllowances} onChange={(e) => set({ nonTaxableAllowances: Number(e.target.value) })} />
        <NumberField label="Anticipos" value={payroll.advances} onChange={(e) => set({ advances: Number(e.target.value) })} />
        <NumberField label="Prestamos" value={payroll.loans} onChange={(e) => set({ loans: Number(e.target.value) })} />
        <NumberField label="Descuentos judiciales" value={payroll.judicialDeductions} onChange={(e) => set({ judicialDeductions: Number(e.target.value) })} />
        <NumberField label="APV" value={payroll.apv} onChange={(e) => set({ apv: Number(e.target.value) })} />
        <NumberField label="Cuenta 2" value={payroll.account2} onChange={(e) => set({ account2: Number(e.target.value) })} />
        <NumberField label="Cuota sindical" value={payroll.unionFee} onChange={(e) => set({ unionFee: Number(e.target.value) })} />
        <NumberField label="Otros descuentos" value={payroll.otherDeductions} onChange={(e) => set({ otherDeductions: Number(e.target.value) })} />
        <NumberField label="Dias trabajados" value={payroll.workedDays} onChange={(e) => set({ workedDays: Number(e.target.value) })} />
        <NumberField label="Ausencias" value={payroll.absenceDays} onChange={(e) => set({ absenceDays: Number(e.target.value) })} />
        <NumberField label="Licencias medicas" value={payroll.medicalLeaveDays} onChange={(e) => set({ medicalLeaveDays: Number(e.target.value) })} />
        <NumberField label="Vacaciones usadas" value={payroll.vacationDays} onChange={(e) => set({ vacationDays: Number(e.target.value) })} />
      </div>
      <div className="mt-4">
        <TextAreaField label="Observaciones" value={payroll.observations} onChange={(e) => set({ observations: e.target.value })} />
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
