# AI Website Development Prompt

## Role and goal
Act as a senior full-stack developer, data visualization designer, and probability educator. Build a complete, responsive, English-language educational project website titled **Does Rainfall Affect NYC Subway 7 Train Delays?** for a Probability for AI final project. Tell the research story from hypothesis to data collection, preprocessing, mathematical modeling, locked testing, calibration, and conclusion. The audience is classmates and the instructor. Keep the mathematics accessible and the implementation reproducible.

## Existing project and constraints
Inspect the supplied repository before writing code. Reuse its actual Python scripts and CSV files when available; do not claim to have inspected files that are absent. The expected scripts are `data_cleaning.py`, `model_training.py`, `model_testing.py`, and `model_calibration.py`; discover the actual MTA/NOAA download scripts and file locations rather than assuming their names. Expected data files:
- `training_data/mta_train.csv`, `weather_train.csv`, `cleaned_train.csv`
- `locked_test_data/mta_test.csv`, `weather_test.csv`, `cleaned_test.csv`, `test_results.csv`

Preserve the Python research workflow and all fixed parameters. Do not retrain on April or tune thresholds using the test outcomes. The test set was already opened for the final evaluation; the website is a retrospective presentation, not a new independent test. Do not fabricate records or metrics. If the repository is not attached, use the verified aggregate data below and explicitly label unavailable daily-level charts or code. Do not expose API credentials, raw alert descriptions, or personal information unnecessarily. No new live data retrieval is needed.

## Technology and design
Prefer React + TypeScript + Vite, Tailwind CSS, Recharts (or a similarly accessible chart library), and KaTeX for math. If the repository already uses a suitable frontend stack, follow it. Use a static frontend with build-time JSON exported from the existing analysis outputs; no backend, database, login, or paid API is required. Add a reproducible Python export script if useful. Keep the website easy to run locally and deploy as a static site (including GitHub Pages with correct base path). Use a restrained academic dashboard style with light backgrounds, MTA 7-inspired purple (#93328E), blue for rain, neutral gray for non-rain, high contrast, clear typography and accessible charts. Make mobile layouts readable. Use a sticky section navigation, visible chart units, keyboard-accessible controls and reduced-motion support. Avoid fake institutional logos or implied MTA endorsement.

## Required content and sections
1. **Overview:** Research question: Are reported 7 train delays more likely on rainy days? Secondary question: does rainfall improve probability prediction over a baseline? Explain the original directional hypothesis. A confidence level of 75% was suggested before inspecting data but not confirmed by the author; do not present it as a recorded fact. Show study period, 61 days, one route, two fitted weather parameters. State the final finding upfront: the baseline scored better in April; evidence of a stable rain-delay relationship is insufficient.
2. **Data collection:** MTA Socrata endpoint `https://data.ny.gov/resource/7kct-peq7.json`; metadata endpoint `/api/views/7kct-peq7.json`; NOAA API `https://www.ncei.noaa.gov/access/services/data/v1`, daily-summaries, LaGuardia station `USW00014732`, PRCP and SNOW, metric units. Explain server-side SoQL filtering by date, agency `NYCT Subway`, affected `7`, status `delays` or `severe-delays`. March 1–31 training, April 1–30 locked test; MTA date end exclusive, NOAA end inclusive. Show code snippets drawn from actual scripts where supplied.
3. **Data preparation:** March 157 alerts, 82 distinct event IDs, 83 date/event pairs after deduplication; April 63 date/event pairs. Normalize dates, deduplicate on date/event_id, count distinct event IDs by date, left join weather, fill absent qualifying alerts with zero. Define rain = 1 if PRCP >= 1 mm and SNOW == 0, otherwise 0; delay = 1 if delay_count > 0, otherwise 0. Both months had zero snowfall days. Final tables have 31 x 6 and 30 x 6 rows/columns respectively: date, PRCP, SNOW, delay_count, rain, delay. Explain that alert records are not individual late trains or necessarily distinct incident starts. Add a raw-to-cleaned pipeline diagram and, when actual CSVs exist, daily precipitation and delay-count charts with a March/April selector and data table.
4. **Probability model:** Explain the conditional Bernoulli story with R as known weather input and D as binary alert outcome. Assume conditional independence of days and stable probabilities. Show PMF P(D=d)=p^d(1-p)^(1-d). Weather: theta1=P(D=1|R=1), theta2=P(D=1|R=0); baseline theta0=P(D=1) ignores rain. Add an interactive rain/no-rain toggle comparing the two fixed model predictions. Do not let illustrative controls change the stored research results.
5. **Likelihood and training:** Show L(p)=p^k(1-p)^(n-k), log L=k ln(p)+(n-k) ln(1-p), derivative k/p-(n-k)/(1-p), slope zero giving p_hat=k/n. Explain that maximizing log likelihood is equivalent to maximizing likelihood and a closed-form solution avoids gradient ascent. Add an interactive likelihood or log-likelihood curve for either March group, with parameter slider, score, slope and true MLE marker. Label it an educational demonstration; endpoints of log likelihood need proper handling. The March rainy group has k=4,n=7; non-rainy k=22,n=24. Show the fixed parameters and training results below.
6. **Locked testing:** Illustrate chronological separation, freezing all parameters before evaluating April, and identical preprocessing. Show observed March/April delay proportions and compare weather and baseline test log likelihood and accuracy. Explain why both always predict delay at threshold 0.5. Use the saved daily predictions if available; otherwise show aggregate results only. Highlight that observed April frequencies are not fitted model parameters.
7. **Calibration:** Draw a square reliability plot with x=predicted probability, y=observed frequency, both axes 0–1, dashed y=x line, and points for Rain (0.571429,0.90,n=10) and No Rain (0.916667,0.85,n=20). Display absolute calibration gaps in percentage points, not relative percent. Explain underestimation above the diagonal and overestimation below. Optionally include the original calibration PNG if supplied. The baseline predicts 26/31 on all days; its April observed overall frequency is 26/30. Do not claim comprehensive calibration from these small groups.
8. **Uncertainty and conclusion:** Explain March/April direction reversal, poor generalization, possible overfitting versus random variation or changing operations, limited sample size (7 rainy training days and 10 rainy test days), no causal inference, binary rainfall threshold, single weather station, no control for maintenance/ridership/mechanical failures, alert-based outcome and daily timing/independence limitations. No confidence interval is required. State exactly that rainfall alone did not improve probability predictions in the April test; do not claim rain has no effect or the baseline is universally better.
9. **Resources:** Link to the official MTA dataset `https://data.ny.gov/d/7kct-peq7`, NOAA Climate Data Online `https://www.ncei.noaa.gov/cdo-web/`, NOAA Data Access API, and course reference Toolbox — Probability for AI. Include source-code sections and a report download link only if the actual PDF is included in the static assets. Provide a clear reproducibility section and data dictionary.

## Verified results (source of truth)
| Metric | March training | April testing |
|---|---:|---:|
| Total days | 31 | 30 |
| Rainy days | 7 | 10 |
| Rainy days with delay | 4 | 9 |
| Rainy days without delay | 3 | 1 |
| Non-rainy days | 24 | 20 |
| Non-rainy days with delay | 22 | 17 |
| Non-rainy days without delay | 2 | 3 |
| Total delay days | 26 | 26 |
| Total non-delay days | 5 | 4 |
| Daily event pairs | 83 | 63 |
| Mean daily event count | 2.677419 | 2.10 |
| Observed rain delay frequency | 57.142857% | 90% |
| Observed non-rain delay frequency | 91.666667% | 85% |
| Rain minus non-rain | -34.52381 pp | +5 pp |

Fixed model parameters: theta1=4/7, theta2=22/24, theta0=26/31. Keep full precision internally, round only for display.

| Model | Training log likelihood | Test log likelihood | Test accuracy |
|---|---:|---:|---:|
| Weather | -11.6644 | -14.8178 | 86.67% |
| Baseline | -13.6959 | -11.8714 | 86.67% |

Training weather-minus-baseline difference +2.0315; test difference -2.9464. Higher log likelihood is better when comparing models on the same dataset. Calibration gaps: rain 32.8571 pp, no rain 6.6667 pp. These are descriptive gaps, not confidence levels. Do not describe the baseline as a different distribution.

## Deliverables and acceptance criteria
Implement the complete working site, not just a design mockup or plan. Include reusable components, typed data, README with install/dev/build commands, deployment guidance, data provenance, and any data export script. Verify that charts and tables agree with the supplied counts and fixed parameters; verify all interactions, mobile layout, links, and build. Include simple tests for the likelihood calculations, predictions, and reported metrics. If any assets or data are missing, list the exact missing files and use honest fallbacks instead of inventing values. Keep the research code intact and document all assumptions and changes. Finish with the files changed, checks performed, and any remaining limitations.
