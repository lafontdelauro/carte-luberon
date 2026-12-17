@echo off
REM Ouvre la Carte 3D du Luberon (relief 3D + carte oenotouristique plate).
REM Un petit serveur local est necessaire car le navigateur REFUSE de charger
REM height.bin (300 Mo) en double-clic simple : file:// bloque le fetch.
cd /d "%~dp0"
set PORT=8767

where python >nul 2>nul
if errorlevel 1 (
  echo Python est introuvable. Installez Python 3.10+ en cochant "Add to PATH".
  pause
  exit /b 1
)

REM Si un serveur tourne deja sur le port (double-clic precedent), on ouvre juste la page.
netstat -ano | findstr /c:":%PORT% " >nul 2>nul
if not errorlevel 1 (
  echo.
  echo  Le site est deja en marche : j'ouvre la page dans votre navigateur.
  start "" "http://localhost:%PORT%/carte-3d/"
  exit /b 0
)

echo.
echo  Carte 3D du Luberon ouverte dans votre navigateur (http://localhost:%PORT%)
echo  Pour fermer : fermez la page, puis cette fenetre (ou Ctrl+C ici).
echo.

start "" "http://localhost:%PORT%/carte-3d/"
python -m http.server %PORT% --bind 127.0.0.1