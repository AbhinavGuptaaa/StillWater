# Stillwater

Place the frontend folder next to main.py and Mental_Health_Model.pkl.
Use the existing Python 3.12 environment with scikit-learn 1.6.1.

From the project root, run the backend in one terminal.

```sh
source .venv/bin/activate
python -m uvicorn main:app --port 2200 --reload
```

In another terminal at the project root, serve only the frontend folder.

```sh
python3 -m http.server 5500 --bind 127.0.0.1 --directory frontend
```

Visit http://127.0.0.1:5500. No Node packages or build step are needed.

The form sends the 12 StudentData fields to POST /predict. FastAPI handles country grouping. The displayed score uses the 0–10 scale from the instructor’s demo. The score is an educational estimate and has no clinical interpretation.

For production, change API_BASE in script.js to your deployed API's HTTPS origin (without /predict), restrict FastAPI CORS to your frontend origin and review privacy protections before accepting real data. Only publish the frontend folder as static files.

Use the moon or sun in the header to switch themes. Light mode is the default. The browser remembers your choice when local storage is available.
