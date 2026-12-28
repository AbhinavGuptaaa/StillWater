<div align="center">
  <img src="frontend/favicon.svg" alt="" width="68" />
  <h1>StillWater</h1>
  <p><strong>Student wellbeing · Digital habits · Machine learning</strong></p>
  <p>
    <a href="https://stillwaters-1rd4.onrender.com/"><strong>Open StillWater</strong></a> &nbsp; · &nbsp;
    <a href="https://stillwater-r5pq.onrender.com/docs">Explore the API</a> &nbsp; · &nbsp;
    <a href="MentalHealthProject.ipynb">Read the notebook</a>
  </p>
  <p>
    <img alt="Python 3.12" src="https://img.shields.io/badge/Python-3.12-5754AA?style=flat-square" />
    <img alt="scikit-learn 1.6.1" src="https://img.shields.io/badge/scikit--learn-1.6.1-474580?style=flat-square" />
    <img alt="FastAPI" src="https://img.shields.io/badge/API-FastAPI-5754AA?style=flat-square" />
    <img alt="Hosted on Render" src="https://img.shields.io/badge/Hosting-Render-474580?style=flat-square" />
  </p>
</div>

StillWater explores how students’ digital habits, daily routines and reported stress relate to a wellbeing score. Answer 12 questions across three screens, get a model estimate out of 10, then edit an answer to see how the estimate changes.

> [!IMPORTANT]
> This is an educational regression project. The score has no validated clinical thresholds. Use fictional inputs for the demo and avoid using the result to make health decisions.

<p align="center">
  <a href="docs/profile.png"><img src="docs/profile.png" width="49%" alt="Light theme showing the StillWater profile form and sunset lake" /></a>
  <a href="docs/result.png"><img src="docs/result.png" width="49%" alt="Dark theme showing a sample result of 5.94 and moonlit lake" /></a>
</p>

[How it works](#how-it-works) · [Model results](#model-results) · [Local setup](#local-setup) · [API example](#api-example) · [Deployment](#deployment) · [Credits](#credits)

## How it works

| Screen | What the student enters |
| --- | --- |
| **01 · Profile** | Age, gender, country and academic level |
| **02 · Habits** | Most-used platform, purpose of use, daily usage hours and phone unlocks |
| **03 · Routine** | Study time, physical activity, sleep and stress level |

The interface supports mobile and desktop layouts, light and dark themes, and a retry option if the API is unavailable. Switching themes keeps the current answers. The page saves only the theme preference in local storage.

```mermaid
flowchart TD
    A["Student form"] -->|POST /predict| B["FastAPI · StudentData"]
    B -->|Invalid input| C["422 · Validation details"]
    B -->|Valid input| D["Group countries and build a pandas row"]
    D --> E["Saved preprocessing pipeline"]
    E --> F["Random Forest · 100 trees"]
    F --> G["PredictionResponse · Score rounded to two decimals"]
    G --> H["Show score or edit answers"]
```

The [frontend](frontend/script.js) sends JSON to [FastAPI](main.py). The server derives `Grouped_country`, maps the request fields to the column names used in training and passes one row to the saved pipeline. The browser never downloads the model to run a prediction.

## Model results

The [notebook](MentalHealthProject.ipynb) compares three regressors on the same 70/30 split with `random_state=42`. Training used **3,498 rows** and testing used **1,500**.

| Model | Train R² | Test R² ↑ | MAE ↓ | RMSE ↓ |
| --- | ---: | ---: | ---: | ---: |
| Linear regression | 0.7237 | 0.7398 | 0.5362 | 0.6760 |
| **Random Forest · deployed** | 0.9808 | **0.8776** | **0.3472** | **0.4637** |
| Random Forest · tuned | 0.9547 | 0.8650 | 0.3689 | 0.4869 |

The **default Random Forest** had the lowest error on this split. Its predictions differed from the recorded scores by **0.35 points on average** in absolute terms. The notebook saves this model as `rf_pipeline` together with its fitted preprocessing steps.

The tuned forest had a smaller gap between training and test R², but its test MAE increased to 0.3689. The training gap and reliance on one split are reasons to check performance on new data before drawing wider conclusions.

<details>
<summary>Hyperparameter search</summary>

`RandomizedSearchCV` sampled 15 configurations using five-fold cross-validation on the training set. It ranked configurations by mean validation R² with a random seed of 42.

| Parameter | Candidates | Selected |
| --- | --- | ---: |
| Trees | 100, 200, 300 | 200 |
| Maximum depth | 5, 10, 15 | 15 |
| Minimum samples to split | 2, 5, 10 | 5 |
| Minimum samples per leaf | 1, 2, 4 | 2 |

</details>

## Data and preprocessing

The [included CSV](Student%20Social%20Media%20And%20Mental%20Health%20Impact.csv) contains **5,000 rows**, 12 input columns and one numeric target, `Mental_Health_Score`. There are no missing values. The notebook removes two duplicate rows and clips negative physical activity hours to zero.

One pattern in the cleaned data is the difference in mean recorded scores by stress level.

| Reported stress | Rows | Mean score |
| --- | ---: | ---: |
| Low | 643 | 7.84 |
| Medium | 1,295 | 7.14 |
| High | 1,439 | 6.03 |
| Very High | 1,621 | 5.05 |

These are descriptive averages. Changing a field in the app changes the model input and cannot establish what would happen to a person in real life.

### From 12 inputs to 38 model features

| Inputs | Transformation |
| --- | --- |
| Study hours | `log1p`, then standard scaling |
| Age, usage hours, unlocks, activity and sleep | Standard scaling |
| Stress level | Ordinal encoding from Low (0) to Very High (3) |
| Gender, academic level, platform, purpose and grouped country | One-hot encoding with unknown categories ignored |

The raw country field has 111 values. The ten most frequent labels already include `Other`, leaving nine named countries and one fallback category. The API keeps India, USA, Canada, Australia, UK, Germany, Mexico, Turkey and France. All other names map to `Other`.

### Limits of the data

- The observed ages are **18–24**. The API accepts ages 10–100, so some valid requests fall outside the training population.
- The dataset and form offer only two gender categories. Country grouping also removes geographic detail.
- The notebook chooses frequent countries before splitting the data. A stronger evaluation would learn that mapping inside each training fold and reserve a fresh test set for final evaluation.
- The included files do not establish how the target score was validated or how representative the sample is.

## Local setup

Use Python 3.12 and [uv](https://docs.astral.sh/uv/). The commands below are for macOS or Linux. Run them from the repository root so the API can find the saved model.

### 1. Start the API

```bash
git clone https://github.com/AbhinavGuptaaa/StillWater.git
cd StillWater
uv venv --python 3.12
source .venv/bin/activate
uv pip install -r requirements.txt
python -m uvicorn main:app --reload --port 2200
```

Open [local Swagger UI](http://127.0.0.1:2200/docs) to test requests. The [API homepage](http://127.0.0.1:2200/) returns a welcome message.

> [!NOTE]
> The saved model uses **scikit-learn 1.6.1**. Keep the version in `requirements.txt` when loading it. Only load joblib files from a trusted source.

### 2. Connect the frontend

The checked-in JavaScript points to the hosted API. For a fully local test, temporarily replace the `API_BASE` line in [frontend/script.js](frontend/script.js) with the following.

```js
const API_BASE = 'http://127.0.0.1:2200';
```

Open a second terminal in the repository root and run the static server.

```bash
python3 -m http.server 5500 --bind 127.0.0.1 --directory frontend
```

Visit **[http://127.0.0.1:5500](http://127.0.0.1:5500)**. The frontend uses plain HTML, CSS and JavaScript and needs no build step. Restore the hosted API address before deploying.

### 3. Reproduce the notebook experiments (optional)

With the virtual environment active, install the extra analysis packages and launch Jupyter.

```bash
uv pip install jupyterlab matplotlib seaborn
jupyter lab MentalHealthProject.ipynb
```

Keep the CSV beside the notebook. Skip the final Google Colab download cell when running locally. The export cell overwrites `Mental_Health_Model.pkl`, so change the filename if you want to preserve the bundled model.

## API example

| Method | Route | Purpose |
| --- | --- | --- |
| GET | [`/`](https://stillwater-r5pq.onrender.com/) | Welcome message |
| POST | `/predict` | Validate a student profile and return a score |
| GET | [`/docs`](https://stillwater-r5pq.onrender.com/docs) | Interactive API documentation |

Try this fictional profile with the local server running.

```bash
curl -X POST http://127.0.0.1:2200/predict \
  -H 'Content-Type: application/json' \
  -d '{
      "age": 20,
      "gender": "Male",
      "country": "India",
      "academic_level": "Undergraduate",
      "most_used_platform": "Instagram",
      "purpose_of_use": "Entertainment",
      "avg_daily_usage_hours": 4.5,
      "daily_unlocks": 65,
      "study_hours": 5,
      "physical_activity_hours": 1.5,
      "sleep_hours_per_night": 7,
      "stress_level": "Medium"
    }'
```

The bundled pipeline returns **HTTP 200** with the following JSON.

```json
{
  "predicted_mental_health_score": 5.94
}
```

Missing fields, unsupported categories and out-of-range values return **HTTP 422**. Check the response’s `detail` array for the field that failed validation.

<details>
<summary>Accepted values for all 12 required fields</summary>

| Field | Accepted input |
| --- | --- |
| `age` | Integer from 10 to 100 |
| `gender` | Male, Female |
| `country` | String. Use the exact country labels listed above for a named group. |
| `academic_level` | High School, Undergraduate, Graduate |
| `most_used_platform` | Facebook, LinkedIn, Instagram, Snapchat, Twitter, YouTube, TikTok, LINE, KakaoTalk, VKontakte, WhatsApp, WeChat |
| `purpose_of_use` | Networking, Education, Entertainment, News |
| `avg_daily_usage_hours` | Number from 0 to 24 |
| `daily_unlocks` | Non-negative integer |
| `study_hours` | Number from 0 to 24 |
| `physical_activity_hours` | Number from 0 to 24 |
| `sleep_hours_per_night` | Number from 0 to 24 |
| `stress_level` | Low, Medium, High, Very High |

</details>

## Deployment

StillWater uses two Render services connected to the same repository.

| Setting | Static site · frontend | Web service · API |
| --- | --- | --- |
| Root directory | Leave blank | Leave blank |
| Build command | Leave blank | `pip install -r requirements.txt` |
| Publish directory | `frontend` | — |
| Start command | — | `uvicorn main:app --host 0.0.0.0 --port $PORT` |

Set `API_BASE` to the backend’s HTTPS origin without a trailing slash or `/predict`. The frontend adds the endpoint itself. The current configuration uses `https://stillwater-r5pq.onrender.com`.

**Before collecting real information**, review server logging and retention, restrict the current wildcard CORS policy to trusted frontend origins and establish appropriate privacy safeguards. The demo has no account system or application database.

### Troubleshooting

| Symptom | What to check |
| --- | --- |
| The homepage shows “Not Found” | Confirm the publish directory contains `index.html` directly. With a blank root directory, publish only `frontend`. |
| The first prediction times out | The browser stops waiting after 60 seconds. Open the API homepage, let the service start and retry. |
| Loading fails with `_RemainderColsList` | Activate the project environment and reinstall the pinned scikit-learn version. |
| Local form still sends data to Render | Check `API_BASE` in `frontend/script.js` and refresh the page. |

## Credits

**[Abhinav Gupta](https://github.com/AbhinavGuptaaa)** · [StillWater repository](https://github.com/AbhinavGuptaaa/StillWater)

The project brings the notebook experiments, saved model and FastAPI service together in a three-step interface.
