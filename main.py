import joblib
from fastapi import FastAPI
from pydantic import BaseModel
import pandas as pd

model = joblib.load('Mental_Health_Model.pkl')

app = FastAPI()

#A first Pydantic Model
class StudentData(BaseModel):
    age                     : int
    gender                  : str
    country                 : str
    academic_level          : str
    most_used_platform      : str
    purpose_of_use          : str
    avg_daily_usage_hours   : float
    daily_unlocks           : int
    study_hours             : float
    physical_activity_hours : float
    sleep_hours_per_night   : float
    stress_level            : str


@app.get('/')
def greet():
    return {'message': 'Welcome to the Mental Health Prediction API'}

top_countries = ['Other', 'India', 'USA', 'Canada', 'Australia', 'UK', 'Germany', 'Mexico', 'Turkey', 'France']

@app.post('/predict')
def predict(data: StudentData):


    country_group = data.country if data.country in top_countries else "Other"

    input_row = pd.DataFrame([{
        'Age'                     : data.age,
        'Gender'                  : data.gender,
        'Country'                 : data.country,
        'Academic_Level'          : data.academic_level,
        'Most_Used_Platform'      : data.most_used_platform,
        'Purpose_Of_Use'          : data.purpose_of_use,
        'Avg_Daily_Usage_Hours'   : data.avg_daily_usage_hours,
        'Daily_Unlocks'           : data.daily_unlocks,
        'Study_Hours'             : data.study_hours,
        'Physical_Activity_Hours' : data.physical_activity_hours,
        'Sleep_Hours_Per_Night'   : data.sleep_hours_per_night,
        'Stress_Level'            : data.stress_level,
        'Grouped_country'         : country_group
    }])