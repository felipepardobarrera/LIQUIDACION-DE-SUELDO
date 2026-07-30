@echo off
setlocal
title Remuneraciones Chile

cd /d "%~dp0"

echo.
echo ==========================================
echo   Remuneraciones Chile
echo ==========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo No encontre Node.js instalado en este equipo.
  echo.
  echo Para abrir esta aplicacion instala Node.js LTS desde:
  echo https://nodejs.org/
  echo.
  echo Luego vuelve a hacer doble clic en ABRIR_REMUNERACIONES.bat
  echo.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo No encontre npm instalado en este equipo.
  echo Reinstala Node.js LTS marcando la opcion de npm.
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias por primera vez...
  echo Esto puede tardar unos minutos.
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo No se pudieron instalar las dependencias.
    echo Revisa tu conexion a internet e intenta nuevamente.
    echo.
    pause
    exit /b 1
  )
)

echo.
echo Iniciando la aplicacion...
echo Se abrira en el navegador en unos segundos.
echo.

start "" "http://localhost:3000"
call npm run dev

pause
