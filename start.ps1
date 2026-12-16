Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "   CAP MATE - Admissions Portal Launcher" -ForegroundColor Blue
Write-Host "   Your Smart Companion for CAP Admissions" -ForegroundColor White
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

$CurrentDir = Get-Location

# 1. Start Backend in separate process
Write-Host "[1/2] Starting Python FastAPI backend on http://127.0.0.1:8000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$CurrentDir\backend'; .\venv\Scripts\Activate.ps1; uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

# 2. Start Frontend in separate process
Write-Host "[2/2] Starting Vite React frontend on http://localhost:3000..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$CurrentDir\frontend'; npm run dev"

Start-Sleep -Seconds 3

Write-Host ""
Write-Host "CAP Mate is running!" -ForegroundColor Green
Write-Host "Frontend Portal: http://localhost:3000" -ForegroundColor Cyan
Write-Host "Backend API:     http://127.0.0.1:8000" -ForegroundColor Cyan
Write-Host "API Swagger:     http://127.0.0.1:8000/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "Initial Administrator Credentials:" -ForegroundColor Yellow
Write-Host "  User ID:  9322092791" -ForegroundColor White
Write-Host "  Password: 11042006 (Will prompt to change on first login)" -ForegroundColor White
Write-Host ""
