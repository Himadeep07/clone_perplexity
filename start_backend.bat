@echo off
echo Installing required Python packages...
pip install -r requirements.txt
if %ERRORLEVEL% neq 0 (
    echo Failed to install dependencies. Make sure Python is installed.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo Starting the Flask Backend Server on Port 5000...
echo Keep this window open while you use the chatbot!
echo.
python app.py
pause
