"""Export verified daily research records for the static website."""
import argparse
import csv
from collections import Counter
from datetime import date
import json
import math
from pathlib import Path

FRONTEND = Path(__file__).resolve().parent
ROOT = FRONTEND.parent
PARAMETERS = {"rain": 4 / 7, "dry": 22 / 24, "baseline": 26 / 31}


def read_csv(folder, name):
    with (ROOT / folder / name).open(encoding="utf-8-sig", newline="") as source:
        return list(csv.DictReader(source))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def daily(row):
    return {
        "date": row["date"],
        "PRCP": float(row["PRCP"]),
        "SNOW": float(row["SNOW"]),
        "delay_count": int(row["delay_count"]),
        "rain": int(row["rain"]),
        "delay": int(row["delay"]),
    }


def verify_month(folder, suffix, month, days):
    alerts = read_csv(folder, f"mta_{suffix}.csv")
    weather = read_csv(folder, f"weather_{suffix}.csv")
    pairs = {(row["date"][:10], row["event_id"]) for row in alerts}
    counts = Counter(day for day, _ in pairs)
    dates = [date(2025, month, day).isoformat() for day in range(1, days + 1)]
    require(set(counts) <= set(dates), "Alert dates are outside their assigned month")
    require(all(
        row["event_id"] and row["agency"] == "NYCT Subway" and row["affected"] == "7"
        and row["status_label"] in {"delays", "severe-delays"}
        for row in alerts
    ), "Unexpected MTA filter values")
    require([row["DATE"] for row in weather] == dates, "Unexpected weather dates")
    expected = []
    for row in weather:
        day = row["DATE"]
        prcp, snow = float(row["PRCP"]), float(row["SNOW"])
        require(row["STATION"] == "USW00014732" and math.isfinite(prcp)
                and math.isfinite(snow) and min(prcp, snow) >= 0,
                "Unexpected station or weather values")
        expected.append({
            "date": day, "PRCP": prcp, "SNOW": snow, "delay_count": counts[day],
            "rain": int(prcp >= 1 and snow == 0), "delay": int(counts[day] > 0),
        })
    cleaned = [daily(row) for row in read_csv(folder, f"cleaned_{suffix}.csv")]
    require(cleaned == expected, f"{suffix}: cleaned rows differ from source CSVs")
    return cleaned, {
        "alerts": len(alerts),
        "eventIds": len({row["event_id"] for row in alerts}),
        "dateEventPairs": len(pairs),
    }


def export():
    march, march_counts = verify_month("training_data", "train", 3, 31)
    april, april_counts = verify_month("locked_test_data", "test", 4, 30)
    results = read_csv("locked_test_data", "test_results.csv")
    require([daily(row) for row in results] == april, "Saved predictions differ from April daily rows")
    for saved, row in zip(results, april):
        weather = float(saved["weather_prediction"])
        baseline = float(saved["baseline_prediction"])
        require(weather == PARAMETERS["rain" if row["rain"] else "dry"]
                and baseline == PARAMETERS["baseline"], "Prediction differs from fixed March parameters")
        row.update(weather_prediction=weather, baseline_prediction=baseline)

    return {
        "parameters": PARAMETERS,
        "march": march,
        "april": april,
        "rawCounts": {"march": march_counts, "april": april_counts},
        "snippets": {
            "mta": excerpt("mta_data.py", '        "$where":', '        "$order":'),
            "weather": excerpt("weather_data.py", '    params = {', '    try:'),
            "cleaning": excerpt("data_cleaning.py", '    # 6. Feature Engineering', '    # Sort data'),
            "training": excerpt("model_training.py", 'def calculate_mle', 'def calculate_log_likelihood'),
            "testing": excerpt("model_testing.py", '    # 1. Weather Model Prediction', '    # 3. Actual outcomes'),
            "calibration": excerpt("model_calibration.py", 'def calculate_calibration', 'def plot_calibration'),
        },
    }


def excerpt(filename, start, end):
    source = (ROOT / "data" / filename).read_text(encoding="utf-8")
    first = source.index(start)
    return source[first:source.index(end, first)].rstrip()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify the committed export")
    args = parser.parse_args()
    output = ROOT / "app" / "research.json"
    expected_json = json.dumps(export(), indent=2, allow_nan=False) + "\n"
    if args.check:
        require(output.read_text(encoding="utf-8") == expected_json, "Static JSON is stale")
    else:
        output.write_text(expected_json, encoding="utf-8")
    print("Verified March and April daily rows and frozen predictions against the saved CSVs.")

