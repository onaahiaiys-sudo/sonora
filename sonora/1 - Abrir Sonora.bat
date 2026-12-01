@echo off
chcp 65001 >nul
title Sonora Music
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado. Instale a versao LTS em https://nodejs.org e rode este arquivo de novo.
  pause & exit /b
)
if not exist node_modules (
  echo Instalando dependencias, isso leva alguns minutos na primeira vez...
  call npm install || (echo Falha no npm install & pause & exit /b)
)
if not exist node_modules\electron\path.txt (
  echo Baixando o Electron...
  call node node_modules\electron\install.js || (echo Falha ao baixar o Electron. Verifique a internet/antivirus & pause & exit /b)
)
echo Abrindo o Sonora Music...
call npm run start
pause
