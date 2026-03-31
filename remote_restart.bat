taskkill /F /IM python.exe
taskkill /F /IM uv.exe
taskkill /F /IM uvicorn.exe
cd "C:\Users\Admin\VieNeuTTS\repo_source"
start /MIN uv run uvicorn nam_server_api:app --host 0.0.0.0 --port 8000
