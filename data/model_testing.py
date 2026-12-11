import pandas as pd
import numpy as np

from data_cleaning import data_cleaning


def calculate_log_likelihood(actual, predicted):

    # Avoid log(0)
    predicted = np.clip(
        predicted, 1e-10, 1 - 1e-10
    )

    # Bernoulli log likelihood
    score = (
        actual * np.log(predicted) +
        (1 - actual) * np.log(1 - predicted)
    ).sum()

    return score


def calculate_accuracy(actual, predicted):

    # Convert probability into binary prediction
    predicted_class = (predicted >= 0.5).astype(int)

    accuracy = (actual == predicted_class).mean()

    return accuracy


def test_model(df, theta0, theta1, theta2):

    df = df.copy()

    # 1. Weather Model Prediction
    df["weather_prediction"] = np.where(
        df["rain"] == 1,
        theta1,
        theta2
    )

    # 2. Baseline Model Prediction
    df["baseline_prediction"] = theta0

    # 3. Actual outcomes
    actual = df["delay"]

    # 4. Calculate Log Likelihood
    weather_score = calculate_log_likelihood(
        actual,
        df["weather_prediction"]
    )

    baseline_score = calculate_log_likelihood(
        actual,
        df["baseline_prediction"]
    )

    # 5. Calculate Accuracy
    weather_accuracy = calculate_accuracy(
        actual,
        df["weather_prediction"]
    )

    baseline_accuracy = calculate_accuracy(
        actual,
        df["baseline_prediction"]
    )

    # 6. Compare models
    score_difference = weather_score - baseline_score

    # 7. Display results
    print("\nModel Testing Results")
    print("-" * 40)

    print("Total Test Days:", len(df))
    print("Rainy Days:", df["rain"].sum())
    print("Non-Rainy Days:", (df["rain"] == 0).sum())
    print("Days with Delay:", df["delay"].sum())

    print("\nWeather Model:")
    print(f"Log Likelihood: {weather_score:.4f}")
    print(f"Accuracy: {weather_accuracy:.2%}")

    print("\nBaseline Model:")
    print(f"Log Likelihood: {baseline_score:.4f}")
    print(f"Accuracy: {baseline_accuracy:.2%}")

    print("\nModel Comparison:")
    print(f"Score Difference: {score_difference:.4f}")

    if score_difference > 0:
        print("Weather Model performs better.")

    elif score_difference < 0:
        print("Baseline Model performs better.")

    else:
        print("Both models perform equally.")

    # 8. Test data distribution
    print("\nRain and Delay Crosstab:")
    print(pd.crosstab(df["rain"], df["delay"]))

    # 9. Observed delay frequency
    print("\nObserved Delay Probability:")

    print(
        df.groupby("rain")["delay"].agg(
            ["count", "sum", "mean"]
        )
    )

    # 10. Display daily predictions
    print("\nDaily Prediction Results:")

    print(df[
        [
            "date",
            "rain",
            "delay",
            "weather_prediction",
            "baseline_prediction"
        ]
    ].to_string(index=False))

    # 11. Save results
    df.to_csv(
        "locked_test_data/test_results.csv",
        index=False
    )

    return df


def main():

    # Fixed parameters from March training data
    theta0 = 26 / 31
    theta1 = 4 / 7
    theta2 = 22 / 24

    # Open the locked April test dataset
    df = data_cleaning(
        "locked_test_data/mta_test.csv",
        "locked_test_data/weather_test.csv",
        "locked_test_data/cleaned_test.csv"
    )

    # Validate the test period
    expected_dates = pd.date_range(
        "2025-04-01",
        "2025-04-30"
    )

    if not pd.DatetimeIndex(df["date"]).equals(expected_dates):
        raise ValueError("Incomplete or incorrect test dates")

    # Evaluate both models
    test_model(df, theta0, theta1, theta2)


if __name__ == "__main__":
    main()
