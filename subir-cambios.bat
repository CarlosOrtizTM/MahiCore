@echo off
chcp 65001 >NUL
cd /d "%~dp0"
title MahiCore - Subir cambios a GitHub

echo ============================================
echo  Subir cambios de MahiCore a GitHub
echo ============================================
echo.

REM Identidad de Git (solo se pide si aun no esta configurada)
for /f "delims=" %%a in ('git config --global user.name') do set "GN=%%a"
if not defined GN (
  set /p GN=Tu nombre para los commits: 
  git config --global user.name "%GN%"
)
for /f "delims=" %%a in ('git config --global user.email') do set "GE=%%a"
if not defined GE (
  set /p GE=Tu correo de GitHub: 
  git config --global user.email "%GE%"
)

echo Cambios detectados:
git status --short
echo.

if exist ".env" (
  git ls-files --error-unmatch .env >NUL 2>&1
  if not errorlevel 1 (
    echo ALERTA: el archivo .env esta siendo rastreado por Git. NO se sube nada.
    echo Avisa antes de continuar.
    pause
    exit /b 1
  )
)

set "MSG="
set /p MSG=Describe el cambio en pocas palabras: 
if not defined MSG set "MSG=Actualizacion de MahiCore"

git add .
git commit -m "%MSG%"
git push
if errorlevel 1 (
  echo.
  echo No se pudo subir. Si pide iniciar sesion, hazlo en la ventana del navegador y vuelve a ejecutar este archivo.
  pause
  exit /b 1
)

echo.
echo ============================================
echo  LISTO. Cambios subidos a GitHub.
echo  En la empresa: ejecuta actualizar-mahicore.bat
echo ============================================
pause
