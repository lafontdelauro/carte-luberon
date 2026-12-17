@echo off
REM Re-telecharge les sentiers du coin (OpenStreetMap/Overpass, disque 15 km
REM autour de l'hotel) et met a jour viewer\sentiers.js avec les stats MNT.
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
  echo Python est introuvable. Installez Python 3.10+ en cochant "Add to PATH".
  pause
  exit /b 1
)

echo Installation des dependances si besoin (premier lancement = long)...
python -m pip install -r requirements.txt --quiet --disable-pip-version-check
if errorlevel 1 (
  echo Echec de l'installation des dependances.
  pause
  exit /b 1
)

echo.
echo Telechargement des sentiers (Overpass, ~1-2 minutes)...
python telecharger_sentiers.py
if errorlevel 1 (
  echo Echec du telechargement. Relancez (le miroir overpass-api.de peut etre sature).
  pause
  exit /b 1
)

echo.
echo Sentiers mis a jour : viewer\sentiers.js
echo Relancez lancer_rando.bat pour voir le nouveau tracé.
pause