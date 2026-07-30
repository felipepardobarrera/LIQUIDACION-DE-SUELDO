import type { PayrollResult } from "@/types/payroll";
import { formatCurrency } from "@/lib/format";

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

  doc.setFontSize(16);
  doc.text("Liquidacion de sueldo", 14, 18);
  doc.setFontSize(10);
  doc.text(`Periodo: ${result.input.period}`, 14, 26);
  doc.text(`Empresa: ${result.company.legalName} - ${result.company.rut}`, 14, 32);
  doc.text(`Trabajador: ${result.worker.fullName} - ${result.worker.rut}`, 14, 38);

  autoTable(doc, {
    startY: 46,
    head: [["Concepto", "Monto"]],
    body: [
      ["Sueldo base contractual", formatCurrency(result.input.baseSalary)],
      ["Sueldo base pagado", formatCurrency(result.paidBaseSalary)],
      ["Gratificacion", formatCurrency(result.legalGratification)],
      ["Horas extras", formatCurrency(result.overtimeAmount)],
      ["Comisiones y bonos", formatCurrency(result.input.commissions + result.input.taxableBonuses)],
      ["Haberes no imponibles", formatCurrency(result.nonTaxableEarnings)],
      ["AFP", formatCurrency(result.afpContribution)],
      ["Salud", formatCurrency(result.healthContribution)],
      ["AFC", formatCurrency(result.afcContribution)],
      ["Impuesto Unico", formatCurrency(result.uniqueTax)],
      ["Otros descuentos", formatCurrency(result.otherDeductionsTotal)],
      ["Liquido a pagar", formatCurrency(result.netPay)]
    ]
  });

  doc.text("Firma empleador: ____________________", 14, 270);
  doc.text("Firma trabajador: ____________________", 110, 270);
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
    [],
    ["Concepto", "Monto"],
    ["Total haberes imponibles", result.taxableEarnings],
    ["Total haberes no imponibles", result.nonTaxableEarnings],
    ["Total haberes", result.totalEarnings],
    ["AFP", result.afpContribution],
    ["Salud", result.healthContribution],
    ["AFC", result.afcContribution],
    ["Impuesto Unico", result.uniqueTax],
    ["Otros descuentos", result.otherDeductionsTotal],
    ["Total descuentos", result.totalDeductions],
    ["Liquido a pagar", result.netPay]
  ];
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, sheet, "Liquidacion");
  XLSX.writeFile(workbook, `liquidacion-${result.worker.rut}-${result.input.period}.xlsx`);
}
