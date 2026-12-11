# Rain & Rail

**Does rainfall affect reported delays on New York City's 7 train?**

This Probability for AI final project pairs 61 days of MTA service alerts with daily weather observations from LaGuardia Airport. It tests whether knowing if it rained improves the predicted probability of at least one qualifying delay alert.

![Rain & Rail project thumbnail showing the NYC Subway 7 route and the March–April 2025 study period](thumbnail/rain-and-rail.png)

[Read the research report](Final_Report.pdf) · [View data sources](SOURCES.md) · [Deploy the website](frontend/README.md)

## What the study found

**Rainfall alone did not improve probability predictions in the April test.** The weather model fit March better, but the baseline assigned better probabilities in April. Both models predicted a delay every day at the 0.5 probability cutoff, so they had the same classification accuracy.

| Model | March log likelihood (ln) | April log likelihood (ln) | April accuracy |
| --- | ---: | ---: | ---: |
| Weather | −11.6644 | −14.8178 | 86.67% |
| Baseline | −13.6959 | −11.8714 | 86.67% |

The observed difference also reversed. In March, 4 of 7 rainy days and 22 of 24 non-rainy days had a qualifying delay alert. In April, the counts were 9 of 10 and 17 of 20. The study covers one route, two months, and one weather station. Service alerts are a proxy for delays, and these observations cannot establish causality or a stable relationship.

## How it works

The analysis defines a rainy day as at least 1 mm of precipitation with zero snowfall. The outcome is whether the MTA recorded at least one qualifying delay alert that day. Both models use a Bernoulli outcome. The weather model estimates a separate probability for rainy and non-rainy days. The baseline estimates one probability for all days.

March 2025 was used to fit the parameters. The parameters were frozen before evaluating the locked April 2025 test set. The interactive website lets readers explore daily observations, fixed predictions, the March likelihood curve, and April calibration. It loads the study data from local JSON.

## Run locally

Use Node.js 22.12 or later. From the repository root, install dependencies and start the Vite preview.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The root preview serves the course website. For the standalone build with the report download and GitHub Pages instructions, see the [frontend guide](frontend/README.md).

## Verify the results

```sh
python frontend/export_data.py --check
node --test frontend/tests/model.test.mjs
npm run check
```

The Python check compares the website JSON with the archived CSVs and saved April predictions. The tests verify model probabilities, likelihoods, accuracy, and calibration gaps. The report uses natural-log likelihood, and the website also shows the course's base-10 scores.

| Path | Contents |
| --- | --- |
| [app/](app/) | React website, charts, and verified JSON |
| [data/](data/) | Python scripts for collection, cleaning, fitting, testing, and calibration |
| [training_data/](training_data/) | Archived March inputs and cleaned observations |
| [locked_test_data/](locked_test_data/) | Archived April inputs, cleaned observations, and saved predictions |
| [frontend/](frontend/) | Standalone site build, data exporter, tests, and deployment instructions |

## Data and AI disclosure

The study uses [MTA Service Alerts](https://data.ny.gov/d/7kct-peq7) and [NOAA Daily Summaries](https://www.ncei.noaa.gov/access/search/data-search/daily-summaries/). See [SOURCES.md](SOURCES.md) for provenance and reuse terms.

I chose the research question, hypothesis, model, and locked test set, and supplied the analysis and conclusions. I used Codex to build and test the website, verify it against the saved results, and help prepare presentation materials and repository documentation. See [AI-NOTES.md](AI-NOTES.md) for details.
