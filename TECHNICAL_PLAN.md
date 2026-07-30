# Plan tecnico

## Objetivo

Crear una aplicacion Next.js para calcular remuneraciones chilenas, generar liquidaciones mensuales y exportarlas a PDF y Excel. La aplicacion debe separar las formulas de la interfaz y mantener todos los valores legales como parametros mensuales editables.

## Enfoque

1. **Frontend profesional**
   - Next.js App Router, React, TypeScript estricto y Tailwind CSS.
   - Interfaz por modulos: dashboard, parametros, empresas, trabajadores, liquidacion, historial.
   - Persistencia inicial en `localStorage` para una primera version portable.

2. **Dominio de remuneraciones**
   - Tipos en `/types`.
   - Motor de calculo en `/lib/payroll`.
   - Validaciones en `/lib/validations`.
   - Sin UF, UTM, topes, tablas ni porcentajes legales fijos dentro de formulas.

3. **Parametros mensuales**
   - UF, UTM, IMM, topes imponibles.
   - Porcentajes AFP, SIS, AFC, mutualidad.
   - Tabla de Impuesto Unico de Segunda Categoria.
   - Vigencia mensual.

4. **Liquidacion**
   - Haberes imponibles y no imponibles.
   - Descuentos legales y otros descuentos.
   - Gratificacion, horas extras, salud, AFP, AFC e impuesto unico.
   - Vista previa imprimible con firmas y observaciones.

5. **Exportacion**
   - PDF con `jspdf` y `jspdf-autotable`.
   - Excel con `xlsx`.
   - Impresion usando la vista de liquidacion.

## Orden de implementacion

1. Configuracion de parametros mensuales.
2. Mantenedor de empresa.
3. Mantenedor de trabajador.
4. Formulario de liquidacion.
5. Motor de calculo.
6. Vista previa de liquidacion.
7. Exportacion PDF.
8. Exportacion Excel.
9. Historial.
10. Validaciones finales.

## Fuentes oficiales a revisar para actualizaciones

- Direccion del Trabajo.
- Servicio de Impuestos Internos.
- Superintendencia de Pensiones.
- AFC Chile.
- Previred.
- Fonasa.
- SUSESO.
- Biblioteca del Congreso Nacional.

La app queda preparada para cargar esos valores desde parametros mensuales, evitando cambios de codigo cuando varian UF, UTM, topes o tablas.
