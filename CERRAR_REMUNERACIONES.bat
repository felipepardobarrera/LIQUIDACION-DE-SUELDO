@echo off
setlocal
title Cerrar Remuneraciones Chile

echo.
echo Cerrando Remuneraciones Chile en el puerto 3000...
echo.

for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3000" ^| findstr "LISTENING"') do (
  taskkill /PID %%a /F >nul 2>nul
)

echo Listo. Si la aplicacion estaba abierta, ya no queda ocupando recursos.
echo Puedes cerrar esta ventana.
echo.
pause
