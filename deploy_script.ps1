Write-Host "Starting project folder init..."
$targetDir = "$HOME\VieNeuTTS"

New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
Set-Location $targetDir

Write-Host "Extracting archive..."
tar -xf "$HOME\deploy.tar"

Write-Host "Copying API Server script to repo_source folder..."
Copy-Item "nam_server_api.py" -Destination "repo_source\" -Force

Set-Location repo_source

Write-Host "Installing FastAPI and uvicorn dependencies..."
uv add fastapi uvicorn python-multipart scipy

Write-Host "Syncing libraries via UV..."
uv sync

Write-Host "Finished setup."
Write-Host "Run the following command to start:"
Write-Host "uv run uvicorn nam_server_api:app --host 0.0.0.0 --port 8000"
