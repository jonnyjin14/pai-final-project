
import pandas as pd


def data_inspection(mta_path, weather_path):

    # Load datasets
    mta_df = pd.read_csv(mta_path)
    weather_df = pd.read_csv(weather_path)

    # Print basic information
    print("\nData Inspection")
    print("-" * 40)

    print("MTA Data Shape:", mta_df.shape)
    print("Weather Data Shape:", weather_df.shape)

    # Display the first five rows
    print("\nMTA Data:")
    print(mta_df.head())

    print("\nWeather Data:")
    print(weather_df.head())

    # Check missing values
    print("\nMTA Missing Values:")
    print(mta_df.isnull().sum())

    print("\nWeather Missing Values:")
    print(weather_df.isnull().sum())

    # Check duplicate rows
    print("\nMTA Duplicate Rows:")
    print(mta_df.duplicated().sum())

    print("\nWeather Duplicate Rows:")
    print(weather_df.duplicated().sum())

    # Check unique MTA events
    print("\nUnique MTA Events:")
    print(mta_df["event_id"].nunique())


def data_cleaning(mta_path, weather_path, output_path):

    print("\nData Cleaning")
    print("-" * 40)

    # 1. Select necessary columns
    mta_clean = pd.read_csv(mta_path)[
        ["alert_id", "event_id", "date", "status_label"]
    ].copy()

    weather_clean = pd.read_csv(weather_path)[
        ["DATE", "PRCP", "SNOW"]
    ].copy()

    # 2. Standardize date format
    mta_clean["date"] = pd.to_datetime(
        mta_clean["date"]
    ).dt.normalize()

    weather_clean["DATE"] = pd.to_datetime(
        weather_clean["DATE"]
    ).dt.normalize()

    # Standardize column name
    weather_clean.rename(
        columns={"DATE": "date"},
        inplace=True
    )

    # Validate missing values
    if weather_clean.isnull().any().any():
        raise ValueError("Missing weather observations")

    if mta_clean[["date", "event_id"]].isnull().any().any():
        raise ValueError("Missing MTA date or event ID")

    # 3. Handle repeated events
    mta_clean = mta_clean.drop_duplicates(
        subset=["date", "event_id"]
    )

    print("\nRecords after deduplication:")
    print(mta_clean.shape)

    # 4. Data Aggregation
    mta_daily = (
        mta_clean
        .groupby("date")["event_id"]
        .nunique()
        .reset_index(name="delay_count")
    )

    print("\nDaily Delay Count:")
    print(mta_daily.to_string(index=False))

    # 5. Data Merging
    merged_df = pd.merge(
        weather_clean,
        mta_daily,
        on="date",
        how="left",
        validate="one_to_one"
    )

    # Replace missing delay counts with zero
    merged_df["delay_count"] = (
        merged_df["delay_count"]
        .fillna(0)
        .astype(int)
    )

    # 6. Feature Engineering

    # R = 1: Rain
    # R = 0: No rain under the defined rule
    merged_df["rain"] = (
        (merged_df["PRCP"] >= 1.0) &
        (merged_df["SNOW"] == 0)
    ).astype(int)

    # D = 1: At least one delay alert
    # D = 0: No qualifying delay alert
    merged_df["delay"] = (
        merged_df["delay_count"] > 0
    ).astype(int)

    # Sort data by date
    merged_df = merged_df.sort_values(
        "date"
    ).reset_index(drop=True)

    # 7. Display cleaned data
    print("\nCleaned Data:")
    print(merged_df.to_string(index=False))

    print("\nDataset Shape:")
    print(merged_df.shape)

    # 8. Save cleaned data
    merged_df.to_csv(
        output_path,
        index=False
    )

    print(f"\nCleaned data saved to: {output_path}")

    # 9. Final Data Inspection
    print("\nRain Distribution:")
    print(merged_df["rain"].value_counts())

    print("\nDelay Distribution:")
    print(merged_df["delay"].value_counts())

    print("\nDaily Delay Count Statistics:")
    print(merged_df["delay_count"].describe())

    print("\nRain and Delay Crosstab:")
    print(pd.crosstab(
        merged_df["rain"],
        merged_df["delay"]
    ))

    print("\nSnow Days:")
    print(merged_df.loc[merged_df["SNOW"] > 0])

    # Return cleaned DataFrame
    return merged_df


def main():

    # Training dataset paths
    mta_path = "training_data/mta_train.csv"
    weather_path = "training_data/weather_train.csv"
    output_path = "training_data/cleaned_train.csv"

    # Inspect training data
    data_inspection(mta_path, weather_path)

    # Clean training data
    data_cleaning(
        mta_path,
        weather_path,
        output_path
    )


if __name__ == "__main__":
    main()
