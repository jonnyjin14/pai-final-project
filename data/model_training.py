import pandas as pd
import numpy as np


def calculate_mle(data):
    # Number of observations
    n = len(data)

    if n == 0:
        raise ValueError("No observations available")

    # Number of successes
    k = data.sum()

    # Maximum Likelihood Estimation
    p = k / n

    return p


def calculate_log_likelihood(data, p):
    # Avoid log(0)
    p = np.clip(p, 1e-10, 1 - 1e-10)

    log_likelihood = (
        data * np.log(p) +
        (1 - data) * np.log(1 - p)
    ).sum()

    return log_likelihood


def train_model(df):
    # Separate data by weather conditions
    rainy_days = df[df["rain"] == 1]
    non_rainy_days = df[df["rain"] == 0]

    # Calculate model parameters
    theta1 = calculate_mle(rainy_days["delay"])
    theta2 = calculate_mle(non_rainy_days["delay"])

    # Calculate log likelihood
    rain_score = calculate_log_likelihood(
        rainy_days["delay"], theta1
    )

    no_rain_score = calculate_log_likelihood(
        non_rainy_days["delay"], theta2
    )

    total_score = rain_score + no_rain_score

    # Display training results
    print("\nBernoulli Model Training Results")
    print("-" * 40)

    print("Rainy Days:", len(rainy_days))
    print("Rainy Days with Delay:",
          rainy_days["delay"].sum())

    print("Non-Rainy Days:", len(non_rainy_days))
    print("Non-Rainy Days with Delay:",
          non_rainy_days["delay"].sum())

    print("\nModel Parameters:")
    print(f"Theta1 (Rain): {theta1:.4f}")
    print(f"Theta2 (No Rain): {theta2:.4f}")

    print("\nLog Likelihood:")
    print(f"Rain Score: {rain_score:.4f}")
    print(f"No Rain Score: {no_rain_score:.4f}")
    print(f"Total Score: {total_score:.4f}")

    return theta1, theta2

def train_baseline(df):
    # Estimate the probability without considering rain
    theta0 = calculate_mle(df["delay"])

    # Calculate log likelihood
    baseline_score = calculate_log_likelihood(
        df["delay"], theta0
    )

    print("\nBaseline Model Training Results")
    print("-" * 40)

    print("Total Days:", len(df))
    print("Days with Delay:", df["delay"].sum())

    print(f"Theta0 (Baseline): {theta0:.4f}")
    print(f"Log Likelihood: {baseline_score:.4f}")

    return theta0

def main():
    df = pd.read_csv(
        "training_data/cleaned_train.csv"
    )

    # Weather-based Bernoulli Model
    theta1, theta2 = train_model(df)

    # Baseline Bernoulli Model
    theta0 = train_baseline(df)


if __name__ == "__main__":
    main()