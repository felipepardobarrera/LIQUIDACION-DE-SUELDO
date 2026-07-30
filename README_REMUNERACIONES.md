# Aplicacion de remuneraciones Chile

Proyecto Next.js para calcular remuneraciones y generar liquidaciones de sueldo parametrizables.

## Ejecutar

La forma mas facil es hacer doble clic en:

`ABRIR_REMUNERACIONES.bat`

Para cerrarla completamente, usa:

`CERRAR_REMUNERACIONES.bat`

Si prefieres hacerlo manualmente:

1. Instalar Node.js LTS.
2. Instalar dependencias:

```bash
npm install
```

3. Ejecutar en desarrollo:

```bash
npm run dev
```

4. Abrir `http://localhost:3000`.

## Validar

```bash
npm run typecheck
npm run build
```

## Importante

Los valores legales no estan fijos en el motor de calculo. Antes de calcular, ingresa los parametros mensuales vigentes:

- UF.
- UTM.
- IMM.
- Topes imponibles.
- Porcentajes AFP.
- Salud.
- AFC.
- Mutualidad.
- Tabla de Impuesto Unico de Segunda Categoria.

Las fuentes oficiales sugeridas para actualizar parametros son Direccion del Trabajo, SII, Superintendencia de Pensiones, AFC Chile, Previred, Fonasa, SUSESO y Biblioteca del Congreso Nacional.

## Referencias utiles

- Direccion del Trabajo: https://www.dt.gob.cl/
- SII, Impuesto Unico de Segunda Categoria: https://www.sii.cl/valores_y_fechas/impuesto_2da_categoria/
- Superintendencia de Pensiones: https://www.spensiones.cl/
- AFC Chile: https://www.afc.cl/
- Previred, indicadores previsionales: https://www.previred.com/indicadores-previsionales/
- Talana, indicadores previsionales y tributarios Previred/SII: https://web.talana.com/indicadores-previsionales-tributarios-actualizados-previred-sii

## Periodos

La aplicacion permite crear periodos mensuales, trabajar sobre uno activo y cerrarlo cuando el proceso de remuneraciones queda terminado. Un periodo cerrado bloquea la edicion de parametros y liquidaciones para evitar cambios accidentales.

## Actualizacion de indicadores

En la pantalla de parametros existe el boton `Actualizar indicadores`. La aplicacion intenta leer una fuente publica de indicadores Previred/SII y completar UF, UTM, IMM, topes, SIS y tasas AFP cuando esos datos son detectables. Si algun dato no aparece, queda igual para ingreso o revision manual.

## Tabla de Impuesto Unico SII

En `Parametros` puedes usar `Cargar tabla impuesto SII`. La app lee el archivo `data/sii-tax-AAAA.json`, cargado desde el SII, y convierte los tramos oficiales desde pesos a UTM para el motor de calculo.

GitHub ejecuta mensualmente el workflow `Update SII tax table` para actualizar ese archivo. Tambien se puede actualizar manualmente con:

```bash
npm run update:sii-tax -- 2026
```

## Link publico

Cuando GitHub Pages termina el despliegue, la aplicacion queda disponible en:

https://felipepardobarrera.github.io/LIQUIDACION-DE-SUELDO/
