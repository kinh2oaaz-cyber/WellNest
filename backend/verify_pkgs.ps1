param([switch]$Verbose)

$passlib = $env:PYTHONPATH = "C:\work station\WellNest\backend\.venv\Lib\site-packages"
& python -c "import passlib; import slowapi; Write-Output 'All packages installed OK'"