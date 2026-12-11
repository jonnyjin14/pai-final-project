import requests
import pandas as pd
from pathlib import Path

url = "https://data.ny.gov/resource/7kct-peq7.json"


def download_mta_data(start_date, end_date, file_path):

    params = {
        "$select": "alert_id, event_id, update_number, "
                   "date, agency, affected, status_label, "
                   "header, description",

        "$where": f"date >= '{start_date}T00:00:00' "
                  f"AND date < '{end_date}T00:00:00' "
                  "AND agency = 'NYCT Subway' "
                  "AND affected = '7' "
                  "AND status_label IN ('delays', 'severe-delays')",

        "$order": "date ASC",
        "$limit": 50000
    }

    try:
        response = requests.get(
            url,
            params=params,
            timeout=30
        )

        response.raise_for_status()

        data = response.json()
        df = pd.DataFrame(data)

        # Create directory if it does not exist
        Path(file_path).parent.mkdir(
            parents=True,
            exist_ok=True
        )

        # Export data to CSV
        df.to_csv(file_path, index=False)

        print(f"Data saved to: {file_path}")

    except requests.exceptions.RequestException as e:
        print(f"Error fetching data: {e}")


# Training Set: March 2025
download_mta_data(
    "2025-03-01",
    "2025-04-01",
    "training_data/mta_train.csv"
)

# Locked Test Set: April 2025
download_mta_data(
    "2025-04-01",
    "2025-05-01",
    "locked_test_data/mta_test.csv"
)
