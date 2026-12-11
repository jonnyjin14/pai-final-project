import pandas as pd
import matplotlib.pyplot as plt


def calculate_calibration(df):

    calibration = df.groupby("rain").agg(
        sample_size=("delay", "count"),
        predicted_probability=("weather_prediction", "mean"),
        observed_frequency=("delay", "mean")
    )

    # Calculate absolute calibration gap
    calibration["calibration_gap"] = (
        calibration["predicted_probability"] -
        calibration["observed_frequency"]
    ).abs()

    return calibration


def plot_calibration(calibration):

    # Perfect calibration reference line
    plt.plot(
        [0, 1],
        [0, 1],
        linestyle="--",
        label="Perfect Calibration"
    )

    # Model predictions vs observed frequencies
    plt.scatter(
        calibration["predicted_probability"],
        calibration["observed_frequency"],
        s=100,
        label="Weather Model"
    )

    for rain, row in calibration.iterrows():

        label = "Rain" if rain == 1 else "No Rain"

        plt.annotate(
            label,
            (
                row["predicted_probability"],
                row["observed_frequency"]
            ),
            xytext=(5, 10),
            textcoords="offset points"
        )

    plt.xlabel("Predicted Probability")
    plt.ylabel("Observed Frequency")
    plt.title("Weather Model Calibration")

    plt.xlim(0, 1)
    plt.ylim(0, 1)

    plt.legend()
    plt.grid(alpha=0.3)
    plt.tight_layout()
    plt.show()


def main():

    df = pd.read_csv(
        "locked_test_data/test_results.csv"
    )

    calibration = calculate_calibration(df)

    print("\nCalibration Results")
    print("-" * 40)
    print(calibration.to_string())

    plot_calibration(calibration)


if __name__ == "__main__":
    main()
