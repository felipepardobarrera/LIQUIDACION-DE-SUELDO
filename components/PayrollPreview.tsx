"use client";

import type { PayrollResult } from "@/types/payroll";
import { formatCurrency, formatNumber, numberToSpanishPesos } from "@/lib/format";

function moneyPlain(value: number): string {
  return new Intl.NumberFormat("es-CL", { maximumFractionDigits: 0 }).format(Math.round(value || 0));
}

function Row({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="grid grid-cols-[1fr_180px] border-x border-b border-black text-sm">
      <div className={`px-2 py-1 ${bold ? "font-bold" : ""}`}>{label}</div>
      <div className={`border-l border-black px-2 py-1 text-right ${bold ? "font-bold" : ""}`}>{value}</div>
    </div>
  );
}

function DataGrid({ rows }: { rows: Array<[string, string]> }) {
  return (
    <div className="border-t border-black">
      {rows.map(([label, value]) => (
        <div className="grid grid-cols-[150px_1fr] border-x border-b border-black text-sm" key={label}>
          <div className="border-r border-black px-1 py-1">{label}</div>
          <div className="px-1 py-1">{value || "-"}</div>
        </div>
      ))}
    </div>
  );
}

export function PayrollPreview({ result }: { result: PayrollResult | null }) {
  if (!result) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
        Complete empresa, trabajador, parametros y liquidacion para ver el resultado.
      </div>
    );
  }

  const taxableTributary = Math.max(
    0,
    result.taxableEarnings - result.afpContribution - result.healthContribution - result.afcContribution - result.input.apv
  );
  const afpRate = result.taxableBasePension > 0 ? result.afpContribution / result.taxableBasePension : 0;
  const afcRate = result.taxableBaseAfc > 0 ? result.afcContribution / result.taxableBaseAfc : 0;

  return (
    <article className="print-page bg-white p-8 font-serif text-black shadow-sm">
      <h2 className="mx-auto mb-4 w-fit border-y-4 border-black px-1 text-center text-2xl font-bold text-blue-950">
        LIQUIDACION MENSUAL REMUNERACIONES
      </h2>

      {result.alerts.length > 0 ? (
        <div className="no-print mb-4 rounded-md border border-amber-300 bg-amber-50 p-3 font-sans text-sm text-amber-900">
          <strong>Alertas de validacion</strong>
          <ul className="mt-2 list-disc pl-5">
            {result.alerts.map((alert) => <li key={alert}>{alert}</li>)}
          </ul>
        </div>
      ) : null}

      <section className="mb-3 grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="text-lg font-bold">Datos Empresa</h3>
          <DataGrid rows={[
            ["Empresa", result.company.legalName],
            ["R.U.T.", result.company.rut]
          ]} />
        </div>
        <div className="pt-8">
          <DataGrid rows={[
            ["Periodo", result.input.period],
            ["Direccion", `${result.company.address}${result.company.commune ? `, ${result.company.commune}` : ""}`]
          ]} />
        </div>
      </section>

      <section className="mb-3 grid gap-8 md:grid-cols-2">
        <div>
          <h3 className="text-lg font-bold">Datos Trabajador</h3>
          <DataGrid rows={[
            ["Nombre", result.worker.fullName],
            ["Tipo Sueldo", `Por Mes [Jornada ${result.worker.weeklyHours >= 40 ? "Completa" : "Parcial"}]`],
            ["Centro Costo", result.worker.costCenter],
            ["Tipo Empleado", "Activo"],
            ["Labor", result.worker.position]
          ]} />
        </div>
        <div className="pt-8">
          <DataGrid rows={[
            ["R.U.T.", result.worker.rut],
            ["Fecha Ingreso", result.worker.startDate],
            ["Sueldo Base", moneyPlain(result.input.baseSalary)],
            ["U.F.", formatNumber(result.uf, 2)],
            ["H. Semanales", `${result.worker.weeklyHours} Horas`]
          ]} />
        </div>
      </section>

      <section>
        <h3 className="border-b border-black text-lg font-bold">Detalle Liquidacion ({result.input.id})</h3>
        <div className="border-x border-b border-black px-1 py-1 text-lg font-bold">Haberes</div>
        <div className="border-x border-b border-black bg-slate-300 px-8 py-1 text-base font-bold">Imponibles</div>
        <Row label={`Sueldo Base (${result.input.workedDays} dias)`} value={moneyPlain(result.paidBaseSalary)} />
        <Row label="Gratificacion" value={moneyPlain(result.legalGratification)} />
        {result.overtimeAmount > 0 ? <Row label="Horas Extras" value={moneyPlain(result.overtimeAmount)} /> : null}
        {result.input.commissions > 0 ? <Row label="Comisiones" value={moneyPlain(result.input.commissions)} /> : null}
        {result.input.taxableBonuses > 0 ? <Row label="Bonos Imponibles" value={moneyPlain(result.input.taxableBonuses)} /> : null}
        {result.input.weekRun > 0 ? <Row label="Semana Corrida" value={moneyPlain(result.input.weekRun)} /> : null}
        <Row label="Total Imponibles" value={moneyPlain(result.taxableEarnings)} bold />

        <div className="border-x border-b border-black bg-slate-300 px-8 py-1 text-base font-bold">No Imponibles</div>
        <Row label="Asignacion Colacion" value={moneyPlain(result.input.mealAllowance)} />
        <Row label="Asignacion Movilizacion" value={moneyPlain(result.input.transportAllowance)} />
        {result.input.travelAllowance > 0 ? <Row label="Viaticos" value={moneyPlain(result.input.travelAllowance)} /> : null}
        {result.input.nonTaxableAllowances > 0 ? <Row label="Asignaciones No Imponibles" value={moneyPlain(result.input.nonTaxableAllowances)} /> : null}
        <Row label="Total No Imponibles" value={moneyPlain(result.nonTaxableEarnings)} bold />
        <Row label="Total Haberes" value={moneyPlain(result.totalEarnings)} bold />

        <div className="mt-3 border-x border-b border-t border-black bg-slate-300 px-1 py-1 text-lg font-bold">Descuentos</div>
        <Row label={`Prevision : ${result.worker.afp} ${formatNumber(afpRate * 100, 2)}% x ${formatCurrency(result.taxableBasePension)}`} value={moneyPlain(result.afpContribution)} />
        <Row label={`${result.worker.healthSystem === "fonasa" ? "Fonasa" : "Isapre"}, Plan ${formatNumber(result.healthRate * 100, 2)}% del imponible x ${formatCurrency(result.taxableBaseHealth)}`} value={moneyPlain(result.healthContribution)} />
        <Row label={`Impuesto a la Renta (Imponible Tributario ${formatCurrency(taxableTributary)})`} value={moneyPlain(result.uniqueTax)} />
        <Row label={`Seguro Desempleo ${formatNumber(afcRate * 100, 2)}% imponible x ${formatCurrency(result.taxableBaseAfc)}`} value={moneyPlain(result.afcContribution)} />
        {result.otherDeductionsTotal > 0 ? <Row label="Otros Descuentos" value={moneyPlain(result.otherDeductionsTotal)} /> : null}
        <Row label="Total Descuentos" value={moneyPlain(result.totalDeductions)} bold />
        <div className="mt-2" />
        <Row label="Alcance Liquido" value={moneyPlain(result.netPay)} bold />
      </section>

      <p className="mt-3 text-base">Son : {numberToSpanishPesos(result.netPay)}</p>
      <p className="mt-3 text-base">
        Certifico que he recibido de mi empleador a mi total y entera satisfaccion el saldo liquido indicado en la presente liquidacion,
        sin tener cargo ni cobro posterior alguno que hacer, por los conceptos contenidos en esta liquidacion.
      </p>

      <footer className="mt-20 grid gap-10 text-center text-base md:grid-cols-2">
        <div className="border-t border-black pt-1">
          <p className="font-bold">{result.company.legalName || "Empleador"}</p>
          <p>{result.company.rut}</p>
          <p>Empleador</p>
        </div>
        <div className="border-t border-black pt-1">
          <p className="font-bold">{result.worker.fullName || "Trabajador"}</p>
          <p>{result.worker.rut}</p>
          <p>Trabajador</p>
        </div>
      </footer>
    </article>
  );
}
