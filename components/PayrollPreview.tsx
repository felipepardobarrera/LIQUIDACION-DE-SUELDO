"use client";

import type { PayrollResult } from "@/types/payroll";
import { formatCurrency } from "@/lib/format";
import { MoneyCell } from "@/components/ui";

export function PayrollPreview({ result }: { result: PayrollResult | null }) {
  if (!result) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        Complete empresa, trabajador, parametros y liquidacion para ver el resultado.
      </div>
    );
  }

  return (
    <article className="print-page rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <header className="border-b border-slate-200 pb-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row">
          <div>
            <h2 className="text-xl font-bold text-slate-950">Liquidacion de sueldo</h2>
            <p className="text-sm text-slate-600">Periodo remuneracional: {result.input.period}</p>
          </div>
          <div className="text-sm text-slate-600 sm:text-right">
            <p className="font-semibold text-slate-900">{result.company.legalName}</p>
            <p>RUT: {result.company.rut}</p>
            <p>{result.company.address}, {result.company.commune}</p>
          </div>
        </div>
      </header>

      {result.alerts.length > 0 ? (
        <div className="my-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>Alertas de validacion</strong>
          <ul className="mt-2 list-disc pl-5">
            {result.alerts.map((alert) => <li key={alert}>{alert}</li>)}
          </ul>
        </div>
      ) : null}

      <section className="grid gap-4 py-4 text-sm sm:grid-cols-2">
        <div>
          <h3 className="font-semibold text-slate-900">Trabajador</h3>
          <p>{result.worker.fullName}</p>
          <p>RUT: {result.worker.rut}</p>
          <p>Cargo: {result.worker.position}</p>
          <p>Fecha ingreso: {result.worker.startDate}</p>
        </div>
        <div>
          <h3 className="font-semibold text-slate-900">Contrato</h3>
          <p>Tipo: {result.worker.contractType.replace("_", " ")}</p>
          <p>Jornada semanal: {result.worker.weeklyHours} horas</p>
          <p>Dias trabajados: {result.input.workedDays}</p>
          <p>Ausencias: {result.input.absenceDays} | Licencias: {result.input.medicalLeaveDays}</p>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="mb-2 font-semibold text-slate-900">Haberes imponibles</h3>
          <MoneyCell label="Sueldo base contractual" value={formatCurrency(result.input.baseSalary)} />
          <MoneyCell label="Sueldo base pagado" value={formatCurrency(result.paidBaseSalary)} />
          <MoneyCell label="Gratificacion" value={formatCurrency(result.legalGratification)} />
          <MoneyCell label="Horas extras" value={formatCurrency(result.overtimeAmount)} />
          <MoneyCell label="Comisiones" value={formatCurrency(result.input.commissions)} />
          <MoneyCell label="Bonos imponibles" value={formatCurrency(result.input.taxableBonuses)} />
          <MoneyCell label="Semana corrida" value={formatCurrency(result.input.weekRun)} />
          <MoneyCell label="Total imponible" value={formatCurrency(result.taxableEarnings)} />
        </div>
        <div>
          <h3 className="mb-2 font-semibold text-slate-900">Descuentos</h3>
          <MoneyCell label="AFP" value={formatCurrency(result.afpContribution)} />
          <MoneyCell label="Salud" value={formatCurrency(result.healthContribution)} />
          <MoneyCell label="AFC" value={formatCurrency(result.afcContribution)} />
          <MoneyCell label="Impuesto Unico" value={formatCurrency(result.uniqueTax)} />
          <MoneyCell label="Otros descuentos" value={formatCurrency(result.otherDeductionsTotal)} />
          <MoneyCell label="Total descuentos" value={formatCurrency(result.totalDeductions)} />
        </div>
      </section>

      <section className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="mb-2 font-semibold text-slate-900">Haberes no imponibles</h3>
          <MoneyCell label="Colacion" value={formatCurrency(result.input.mealAllowance)} />
          <MoneyCell label="Movilizacion" value={formatCurrency(result.input.transportAllowance)} />
          <MoneyCell label="Viaticos" value={formatCurrency(result.input.travelAllowance)} />
          <MoneyCell label="Asignaciones" value={formatCurrency(result.input.nonTaxableAllowances)} />
          <MoneyCell label="Total no imponible" value={formatCurrency(result.nonTaxableEarnings)} />
        </div>
        <div>
          <h3 className="mb-2 font-semibold text-slate-900">Resumen</h3>
          <MoneyCell label="Total haberes" value={formatCurrency(result.totalEarnings)} />
          <MoneyCell label="Total descuentos" value={formatCurrency(result.totalDeductions)} />
          <div className="mt-3 rounded-md bg-brand-50 p-4">
            <p className="text-sm text-brand-900">Liquido a pagar</p>
            <p className="text-2xl font-bold text-brand-900">{formatCurrency(result.netPay)}</p>
          </div>
        </div>
      </section>

      <section className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
        <p>Valor dia: <strong>{formatCurrency(result.dayValue)}</strong></p>
        <p>Valor hora ordinaria: <strong>{formatCurrency(result.ordinaryHourValue)}</strong></p>
        <p>Valor hora extra: <strong>{formatCurrency(result.overtimeHourValue)}</strong></p>
        <p>Vacaciones proporcionales: <strong>{result.vacationProvisionDays} dias</strong></p>
        <p>Base finiquito referencial: <strong>{formatCurrency(result.severanceBase)}</strong></p>
      </section>

      <footer className="mt-8">
        <p className="mb-8 text-sm text-slate-600">Observaciones: {result.input.observations || "Sin observaciones."}</p>
        <div className="grid gap-8 text-center text-sm sm:grid-cols-2">
          <div className="border-t border-slate-400 pt-2">Firma empleador</div>
          <div className="border-t border-slate-400 pt-2">Firma trabajador</div>
        </div>
      </footer>
    </article>
  );
}
