param($WorkingDir = "C:\work station\WellNest\backend")
param($Command = "& 'C:\work station\WellNest\backend\.venv\Scripts\python.exe' -m uvicorn app.main:app --reload --port 8000")

Write-Host "Starting server in WorkingDir: $WorkingDir"
Write-Host "Command: $Command"

# Start the server process
$process = Start-Process -FilePath $Command -PassThru -NoNewWindow -Wait:$false

Write-Host "Server started with PID: $($process.Id)"
Start-Sleep -Seconds 3
Write-Host "Server should be running now"