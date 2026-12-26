@echo off
rem Double-click to play. Needs Node.js 23.6 or newer; the first run installs, and every run builds, so it always opens the latest version.
cd /d "%~dp0"
if not exist node_modules call npm install
node node_modules\vite\bin\vite.js build --logLevel error
node node_modules\vite\bin\vite.js preview --port 4630 --open
