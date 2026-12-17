import os
import sys

# Ensure backend folder and venv site-packages are on PYTHONPATH
base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
venv_site_pkgs = os.path.join(base_dir, "backend", "venv", "lib", "python3.9", "site-packages")
if os.path.exists(venv_site_pkgs) and venv_site_pkgs not in sys.path:
    sys.path.insert(0, venv_site_pkgs)
if base_dir not in sys.path:
    sys.path.insert(0, base_dir)

import uvicorn

if __name__ == "__main__":
    port = int(os.getenv("PORT", "8001"))
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=port, reload=False)

