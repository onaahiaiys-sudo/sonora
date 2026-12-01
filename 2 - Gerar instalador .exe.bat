@echo off
chcp 65001 >nul
title Gerar instalador do Sonora
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado. Instale a versao LTS em https://nodejs.org e rode este arquivo de novo.
  pause & exit /b
)
if not exist node_modules (
  call npm install || (echo Falha no npm install & pause & exit /b)
)
call npm run dist
echo.
echo Pronto! O executavel Sonora-Music.exe esta na pasta "release".
start "" release
pause
