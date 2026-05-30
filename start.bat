@echo off
title RTX 2080 Ti 3D Explorer - Servidor de Desarrollo
color 0B

echo =======================================================================
echo          RTX 2080 Ti 3D ARCHITECTURE EXPLORER - LIVE DEV
echo =======================================================================
echo.

:: Verificar si Node.js está instalado
where node >nul 2>nul
if %errorlevel% neq 0 (
    color 0C
    echo [ERROR] Node.js no esta instalado en este sistema.
    echo Por favor, descarga e instala Node.js desde: https://nodejs.org/
    echo Presiona cualquier tecla para salir...
    pause >nul
    exit
)

:: Instalar dependencias si no existe node_modules
if not exist "node_modules\" (
    echo [Setup] Detectando dependencias faltantes. Instalando express y ws...
    call npm install --no-audit --no-fund --silent
    echo [Setup] Instalacion completada con exito.
    echo.
)

:: Lanzar el navegador por defecto
echo [Server] Abriendo la aplicacion en el navegador...
start http://localhost:3000

:: Iniciar el servidor local
echo [Server] Levantando el servidor local...
call npm start

pause
