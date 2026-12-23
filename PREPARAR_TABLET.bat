@echo off
setlocal
cd /d "%~dp0"
echo Feche o Conta Certa do computador e pressione uma tecla.
pause
set "PY=%LOCALAPPDATA%\ContaCertaV051_Atualizacao\.venv\Scripts\python.exe"
if exist "%PY%" goto ok
set "PY=%LOCALAPPDATA%\ContaCertaV052_Atualizacao\.venv\Scripts\python.exe"
if exist "%PY%" goto ok
set "PY=%LOCALAPPDATA%\ContaCertaRuntime\Python312\python.exe"
if exist "%PY%" goto ok
echo Nao encontrei o ambiente da V052. Use o mesmo computador e usuario da instalacao.
pause
exit /b 1
:ok
"%PY%" -I -B "%~dp0windows\preparar.py"
pause
