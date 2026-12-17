@echo off
REM Ouvre l'outil Rando (sentiers du coin sur relief 3D).
REM Un petit serveur local est necessaire car le navigateur REFUSE de charger
REM height.bin (300 Mo) en double-clic simple : file:// bloque le fetch.
cd /d "%~dp0"
set PORT=8766

where python >nul 2>nul
if errorlevel 1 (
  echo Python est introuvable. Installez Python 3.10+ en cochant "Add to PATH".
  pause
  exit /b 1
)

echo Verification des dependances Python (premier lancement = installation)...
python -m pip install -r requirements.txt --quiet --disable-pip-version-check
if errorlevel 1 (
  echo Echec de l'installation des dependances.
  pause
  exit /b 1
)

echo.
echo  Outil Rando ouvert dans votre navigateur (http://localhost:%PORT%)
echo  Pour fermer : fermez la page, puis cette fenetre (ou Ctrl+C ici).
echo.

start "" "http://localhost:%PORT%/viewer/rando.html"
python -m http.server %PORT% --bind 127.0.0.1