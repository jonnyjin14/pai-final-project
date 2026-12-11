
import requests
import pandas as pd
from pathlib import Path
from io import StringIO

url = "https://www.ncei.noaa.gov/access/services/data/v1"


def download_weather_data(start_date, end_date, file_path):

    params = {
        "dataset": "daily-summaries",
        "stations": "USW00014732",
        "startDate": start_date,
        "endDate": end_date,
        "dataTypes": "PRCP,SNOW",
        "units": "metric",
        "format": "csv"
    }

    try:
        response = requests.get(
            url,
            params=params,
            timeout=60
        )

        response.raise_for_status()

        # Convert CSV response into DataFrame
        df = pd.read_csv(StringIO(response.text))

        # Create directory if it does not exist
        Path(file_path).parent.mkdir(
            parents=True,
            exist_ok=True
        )

        # Save DataFrame to CSV
        df.to_csv(file_path, index=False)

        print(f"Data saved to: {file_path}")

    except requests.exceptions.RequestException as e:
        print(f"Error fetching data: {e}")


# Training Set
download_weather_data(
    "2025-03-01",
    "2025-03-31",
    "training_data/weather_train.csv"
)

# Locked Test Set
download_weather_data(
    "2025-04-01",
    "2025-04-30",
    "locked_test_data/weather_test.csv"
)
