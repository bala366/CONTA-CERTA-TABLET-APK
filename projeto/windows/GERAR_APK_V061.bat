@echo off
setlocal
cd /d "%~dp0"
title Conta Certa - V061
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0finalizar.ps1"
if errorlevel 1 (
 echo Nao concluido. Confira a mensagem acima.
) else (
 echo APK verificado. Copie Conta_Certa_V061.apk para o Android.
 explorer.exe /select,"%~dp0Conta_Certa_V061.apk"
)
pause
