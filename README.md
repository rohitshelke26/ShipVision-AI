# ShipVision AI

ShipVision AI is a local maritime intelligence dashboard for running ship detection and classification with an existing Ultralytics YOLO model. It includes a React + TypeScript frontend and a FastAPI backend. Detection records and image files are stored locally in SQLite and the backend storage directory.

> **Model note:** The existing `best.pt` weights are stored in `models/` and loaded as-is; this application does not modify or retrain them. Outputs are experimental. The training dataset contains many full-image bounding boxes, so box placement is not guaranteed real-world ship localization accuracy.

## Features

- Drag-and-drop image detection for JPG, JPEG, PNG, and WEBP (maximum 15 MB).
- Confidence threshold control (0.10–0.90) applied to real model inference.
- Original and annotated image previews, class/confidence details, box coordinates, inference timing, and annotated image downloads.
- SQLite-backed detection records and saved images power recent activity and analytics.
- Overview and analytics built from saved detections only. Empty installations show zero/empty data rather than synthetic statistics.
- Model and API health reporting; CUDA is used when available, with automatic CPU fallback.
- Responsive editorial-style maritime dashboard, collapsible navigation, and a locally saved confidence preference.

## Technology

- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router, Axios, Recharts, Framer Motion, Lucide React.
- **Backend:** Python, FastAPI, Ultralytics YOLO, OpenCV, Pillow, NumPy, SQLite.

## Project structure

```text
.
├── backend/
│   ├── .env.example
│   ├── config.py
│   ├── database.py
│   ├── detection.py
│   ├── main.py
│   ├── model.py
│   ├── schemas.py
│   ├── requirements.txt
│   └── storage/              # Created at runtime; SQLite and saved images
├── datasets/
│   └── archive (1).zip       # Existing dataset archive; excluded from Git
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   └── types/
│   ├── package.json
│   └── package-lock.json
├── models/
│   └── best.pt               # Existing trained weights
├── notebooks/
│   └── ship_detection.ipynb  # Existing training notebook
├── README.md
└── render.yaml
```

## Requirements

- Python 3.10 or newer (Python 3.11 is recommended for broad PyTorch wheel availability).
- Node.js 20.19+ or 22.12+ and npm.
- The existing `models/best.pt`, or another compatible Ultralytics model configured using `MODEL_PATH`.

The backend dependencies include PyTorch through Ultralytics. On systems without a compatible prebuilt PyTorch wheel, install the appropriate CPU or CUDA PyTorch build for your operating system before installing `backend/requirements.txt`; see [PyTorch's installation selector](https://pytorch.org/get-started/locally/).

## Run locally

Open two terminals in the project directory.

### 1. Backend

**macOS / Linux**

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r backend/requirements.txt
cp backend/.env.example backend/.env
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

**Windows PowerShell**

```powershell
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r backend\requirements.txt
Copy-Item backend\.env.example backend\.env
python -m uvicorn backend.main:app --reload --host 127.0.0.1 --port 8000
```

The API is available at `http://localhost:8000`; interactive API documentation is at `http://localhost:8000/docs`. On startup, the backend creates `backend/storage/shipvision.db` and `backend/storage/images/`.

### 2. Frontend

**macOS / Linux**

```bash
cd frontend
npm install
npm run dev
```

**Windows PowerShell**

```powershell
Set-Location frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The frontend defaults to the API at `http://localhost:8000`.

To use a different API origin, create `frontend/.env.local`:

```dotenv
VITE_API_URL=http://localhost:8000
```

Restart Vite after changing environment variables.

## Configure the model path

By default, the backend resolves `models/best.pt`. To use a different existing Ultralytics weights file, set `MODEL_PATH` in `backend/.env` to its absolute path:

```dotenv
MODEL_PATH=/absolute/path/to/best.pt
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Windows example:

```dotenv
MODEL_PATH=C:\Users\you\models\best.pt
```

Restart the backend after changing the model path. The model is loaded once per backend startup. If the file is absent or cannot be loaded, `/api/health` reports a descriptive model error and detection requests return HTTP 503; the API still starts so that the error is visible in the dashboard.

## API

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | API service information and links to health and interactive documentation. |
| `GET` | `/api/health` | API status, model loaded state, model name, class names, inference device, and load error if present. |
| `POST` | `/api/detect` | Multipart fields: `image` and `confidence` (0.10–0.90; default 0.25). Returns detections, pixel `xyxy` boxes, inference time, and original/annotated image URLs. |
| `GET` | `/api/history?limit=100&offset=0` | Saved detection records, newest first. |
| `GET` | `/api/history/{id}` | A saved detection record. |
| `GET` | `/api/images/{id}/original` | Original uploaded image for a record. |
| `GET` | `/api/images/{id}/annotated` | Annotated JPEG image for a record. |
| `GET` | `/api/stats` | Real stored-image, detection, confidence, class-distribution, and activity statistics. |

Detection response includes `detection_count`, `detections` (`class_id`, `class_name`, `confidence`, and `bbox`), `average_confidence`, `inference_time_ms`, and the two image URLs. Class names are taken from the loaded model metadata.

## Troubleshooting

- **Model unavailable:** Check `backend/.env` and ensure `MODEL_PATH` points to a compatible `.pt` file. By default, `best.pt` must be at `models/best.pt`. Check `GET /api/health` for the startup error.
- **PyTorch installation errors:** Use a supported Python version and install the matching CPU/CUDA PyTorch build from the official selector, then install the backend requirements.
- **CORS/network error:** Start the backend on port 8000 and the frontend on port 5173. If using another frontend origin, add it to comma-separated `CORS_ORIGINS` in `backend/.env`, then restart the backend.
- **No detections:** Verify the model is loaded and the image is relevant to its training data. Lower the confidence threshold to include lower-scoring predictions.
- **Upload rejected:** Only JPG/JPEG, PNG, and WEBP images of at most 15 MB are accepted.
- **History or images missing:** Runtime data is stored in `backend/storage/`. Do not delete that directory if you want to keep history and saved images.
- **Port already in use:** Choose another Uvicorn/Vite port and update `CORS_ORIGINS` and `VITE_API_URL` accordingly.

## Deploy to Render

The root `render.yaml` defines a Render Blueprint with two services:

- **API:** FastAPI on Render's Python runtime, using the existing `models/best.pt` and serving the built dashboard at the API's root URL.
- **Frontend:** Vite static site. Its build-time `VITE_API_URL` is linked to the API's public URL.

The API uses a 1 GB persistent disk mounted at `/var/data` for SQLite and uploaded images. The backend is configured on the `1c-2g` plan (1 CPU, 2 GB RAM) and runs one worker so the YOLO model is loaded once per instance. The static frontend can use Render's free static-site plan. The API plan and persistent disk are paid; check [Render's current pricing](https://render.com/pricing) before deploying. A free API instance has only 512 MB RAM and no persistent disk, so it is not configured here for reliable YOLO inference or saved records.

### Deploy steps

1. Push this project to a GitHub repository connected to your Render account. Include `models/best.pt`; it is required by the API at startup. The dataset archive under `datasets/` is excluded from Git because it is not needed to run inference and exceeds GitHub's regular file-size limit.
2. In Render, choose **New → Blueprint**, select the repository, and apply `render.yaml`.
3. Wait for the API and static-site deploys to complete. Open the API service URL to load the dashboard, or open the static-site URL. The API health check is at `<API URL>/api/health`.
4. Confirm the health response has `"model_loaded": true` and the expected class names. A first request may take longer while the service starts.

If you change either service name, update the frontend's API reference and the API's `CORS_ORIGINS` in `render.yaml` to match the corresponding `*.onrender.com` URLs. For a different existing weights file, set `MODEL_PATH` on the API service to its deployed absolute path; do not put model weights in `frontend/public`.

The persistent disk protects SQLite history and uploaded images across deploys/restarts. Its 1 GB capacity is intentionally small for a demo; increase `sizeGB` in `render.yaml` if saved images require more space. Render persistent disks are attached to a single instance and prevent horizontal scaling.

### Render configuration

| Setting | Value |
|---|---|
| API runtime | Python 3.11.11 |
| API start command | `uvicorn backend.main:app --host 0.0.0.0 --port $PORT --workers 1` |
| API root | Serves the built dashboard; `/api/health` and `/docs` remain available. |
| API health check | `/api/health` |
| Model path | `models/best.pt` by default; override with `MODEL_PATH` |
| Persistent data | `STORAGE_DIR=/var/data` |
| Frontend build | `npm ci && npm run build` in `frontend/` |
| Frontend API origin | Injected at build time from the API service URL |

## Production considerations

This deployment is suitable for a demonstration, not an unrestricted public service. Before wider public use, add authentication and request rate limits, configure storage retention, and monitor disk usage. Model predictions are not a substitute for human review or maritime safety systems.
