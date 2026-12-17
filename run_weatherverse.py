import subprocess
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent

backend = subprocess.Popen(
    [
        str(ROOT / "backend" / ".venv" / "Scripts" / "python.exe"),
        "manage.py",
        "runserver"
    ],
    cwd=ROOT / "backend"
)

frontend = subprocess.Popen(
    "npm run dev",
    cwd=ROOT / "frontend",
    shell=True
)

print("\nWeatherVerse is starting!")
print("Frontend: http://localhost:5173")
print("Backend:  http://127.0.0.1:8000")
print("\nPress Ctrl+C to stop.\n")

try:
    while backend.poll() is None and frontend.poll() is None:
        time.sleep(1)

finally:
    backend.terminate()
    frontend.terminate()
    print("\nWeatherVerse servers stopped.")
