$targetDir = "$HOME\VieNeuTTS"
$batPath = "$targetDir\start_server.bat"
$startupFolder = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Startup"
$shortcutPath = "$startupFolder\VieNeuTTS_AutoStart.lnk"

$batContent = @"
@echo off
title VieNeu-TTS Pro-Max Server Core
color 0b
echo ===================================================
echo        VieNeu-TTS Server API (FastAPI GPU)
echo ===================================================
echo Listening at http://0.0.0.0:8000
echo.
cd /d `"$targetDir\repo_source`"
uv run uvicorn nam_server_api:app --host 0.0.0.0 --port 8000
pause
"@
Set-Content -Path $batPath -Value $batContent -Encoding ASCII

# Create shortcut in user's Startup folder
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut($shortcutPath)
$Shortcut.TargetPath = $batPath
$Shortcut.WorkingDirectory = $targetDir
$Shortcut.WindowStyle = 7 
$Shortcut.IconLocation = "cmd.exe"
$Shortcut.Save()

Write-Host "Da tao Shortcut Auto-start vao thu muc: $startupFolder"

# Check if it's already running (python.exe or uvicorn)
$isRunning = Get-Process -Name "uvicorn" -ErrorAction SilentlyContinue
if (-not $isRunning) {
    Write-Host "Dang khoi chay Server luon..."
    Start-Process -FilePath $batPath -WindowStyle Minimized
    Write-Host "Server da duoc bat thanh cong!"
} else {
    Write-Host "Server dang chay roi, bo qua buoc start."
}
