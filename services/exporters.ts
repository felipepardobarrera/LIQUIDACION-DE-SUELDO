import type { PayrollResult } from "@/types/payroll";
import { formatCurrency, formatNumber, numberToSpanishPesos } from "@/lib/format";

type AutoTableDoc = {
  autoTable: (options: unknown) => void;
  save: (filename: string) => void;
  text: (text: string, x: number, y: number) => void;
  setFontSize: (size: number) => void;
};

export async function generarPDF(result: PayrollResult) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable")
  ]);
  const autoTable = autoTableModule.default;
  const doc = new jsPDF() as unknown as AutoTableDoc;

  const afpRate = result.taxableBasePension > 0 ? result.afpContribution / result.taxableBasePension : 0;
  const afcRate = result.taxableBaseAfc > 0 ? result.afcContribution / result.taxableBaseAfc : 0;
  const taxableTributary = Math.max(0, result.taxableEarnings - result.afpContribution - result.healthContribution - result.afcContribution - result.input.apv);

  doc.setFontSize(16);
  doc.text("LIQUIDACION MENSUAL REMUNERACIONES", 53, 16);
  doc.setFontSize(10);
  doc.text("Datos Empresa", 14, 28);
  doc.text(`Empresa: ${result.company.legalName}`, 14, 34);
  doc.text(`R.U.T.: ${result.company.rut}`, 14, 40);
  doc.text(`Periodo: ${result.input.period}`, 112, 34);
  doc.text(`Direccion: ${result.company.address} ${result.company.commune}`, 112, 40);
  doc.text("Datos Trabajador", 14, 52);
  doc.text(`Nombre: ${result.worker.fullName}`, 14, 58);
  doc.text(`Tipo Sueldo: Por Mes [Jornada ${result.worker.weeklyHours >= 40 ? "Completa" : "Parcial"}]`, 14, 64);
  doc.text(`Centro Costo: ${result.worker.costCenter}`, 14, 70);
  doc.text(`Labor: ${result.worker.position}`, 14, 76);
  doc.text(`R.U.T.: ${result.worker.rut}`, 112, 58);
  doc.text(`Fecha Ingreso: ${result.worker.startDate}`, 112, 64);
  doc.text(`Sueldo Base: ${formatCurrency(result.input.baseSalary)}`, 112, 70);
  doc.text(`U.F.: ${formatNumber(result.uf, 2)}`, 112, 76);
  doc.text(`H. Semanales: ${result.worker.weeklyHours} Horas`, 112, 82);
  doc.text(`Detalle Liquidacion (${result.input.id})`, 14, 94);

  autoTable(doc, {
    startY: 98,
    head: [["Concepto", "Monto"]],
    body: [
      ["Haberes - Imponibles", ""],
      [`Sueldo Base (${result.input.workedDays} dias)`, formatCurrency(result.paidBaseSalary)],
      ["Gratificacion", formatCurrency(result.legalGratification)],
      ["Horas extras", formatCurrency(result.overtimeAmount)],
      ["Comisiones y bonos", formatCurrency(result.input.commissions + result.input.taxableBonuses)],
      ["Total Imponibles", formatCurrency(result.taxableEarnings)],
      ["Haberes - No Imponibles", ""],
      ["Asignacion Colacion", formatCurrency(result.input.mealAllowance)],
      ["Asignacion Movilizacion", formatCurrency(result.input.transportAllowance)],
      ["Viaticos y asignaciones", formatCurrency(result.input.travelAllowance + result.input.nonTaxableAllowances)],
      ["Total No Imponibles", formatCurrency(result.nonTaxableEarnings)],
      ["Total Haberes", formatCurrency(result.totalEarnings)],
      ["Descuentos", ""],
      [`Prevision: ${result.worker.afp} ${formatNumber(afpRate * 100, 2)}% x ${formatCurrency(result.taxableBasePension)}`, formatCurrency(result.afpContribution)],
      [`${result.worker.healthSystem === "fonasa" ? "Fonasa" : "Isapre"}, Plan ${formatNumber(result.healthRate * 100, 2)}% x ${formatCurrency(result.taxableBaseHealth)}`, formatCurrency(result.healthContribution)],
      [`Impuesto a la Renta (Imponible Tributario ${formatCurrency(taxableTributary)})`, formatCurrency(result.uniqueTax)],
      [`Seguro Desempleo ${formatNumber(afcRate * 100, 2)}% x ${formatCurrency(result.taxableBaseAfc)}`, formatCurrency(result.afcContribution)],
      ["Otros descuentos", formatCurrency(result.otherDeductionsTotal)],
      ["Total Descuentos", formatCurrency(result.totalDeductions)],
      ["Alcance Liquido", formatCurrency(result.netPay)]
    ],
    theme: "grid",
    styles: { fontSize: 9, cellPadding: 1.5 },
    headStyles: { fillColor: [210, 210, 210], textColor: [0, 0, 0] },
    columnStyles: { 1: { halign: "right", cellWidth: 45 } }
  });

  doc.text(`Son: ${numberToSpanishPesos(result.netPay)}`, 14, 248);
  doc.text("Certifico que he recibido de mi empleador a mi total y entera satisfaccion el saldo liquido indicado.", 14, 256);
  doc.text("______________________________", 20, 276);
  doc.text("______________________________", 118, 276);
  doc.text(result.company.legalName || "Empleador", 30, 282);
  doc.text(result.worker.fullName || "Trabajador", 126, 282);
  doc.save(`liquidacion-${result.worker.rut}-${result.input.period}.pdf`);
}

export async function generarExcel(result: PayrollResult) {
  const XLSX = await import("xlsx");
  const rows = [
    ["Liquidacion de sueldo"],
    ["Periodo", result.input.period],
    ["Empresa", result.company.legalName],
    ["RUT empresa", result.company.rut],
    ["Trabajador", result.worker.fullName],
    ["RUT trabajador", result.worker.rut],
    ["Fecha ingreso", result.worker.startDate],
    ["Cargo", result.worker.position],
    ["Centro costo", result.worker.costCenter],
    ["Jornada semanal", result.worker.weeklyHours],
    [],
    ["Haberes imponibles", "Monto"],
    [`Sueldo Base (${result.input.workedDays} dias)`, result.paidBaseSalary],
    ["Gratificacion", result.legalGratification],
    ["Horas extras", result.overtimeAmount],
    ["Comisiones", result.input.commissions],
    ["Bonos imponibles", result.input.taxableBonuses],
    ["Total haberes imponibles", result.taxableEarnings],
    [],
    ["Haberes no imponibles", "Monto"],
    ["Colacion", result.input.mealAllowance],
    ["Movilizacion", result.input.transportAllowance],
    ["Viaticos", result.input.travelAllowance],
    ["Asignaciones no imponibles", result.input.nonTaxableAllowances],
    ["Total haberes no imponibles", result.nonTaxableEarnings],
    ["Total haberes", result.totalEarnings],
    [],
    ["Descuentos", "Monto"],
    ["AFP", result.afpContribution],
    ["Salud", result.healthContribution],
    ["AFC", result.afcContribution],
    ["Impuesto Unico", result.uniqueTax],
    ["Otros descuentos", result.otherDeductionsTotal],
    ["Total descuentos", result.totalDeductions],
    ["Alcance liquido", result.netPay],
    ["Son", numberToSpanishPesos(result.netPay)]
  ];
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, sheet, "Liquidacion");
  XLSX.writeFile(workbook, `liquidacion-${result.worker.rut}-${result.input.period}.xlsx`);
}
