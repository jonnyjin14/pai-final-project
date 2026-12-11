# Does Rainfall Affect NYC Subway 7 Train Delays?

This standalone React and TypeScript site presents the Probability for AI research from March and April 2025. Vite uses the repository's existing dependencies. The frontend uses a static JSON bundle, native form controls, and SVG charts with accompanying labels and tables.

## Run locally

From the repository root with Node 22.12+ (or a supported newer version):

```sh
npm ci
node node_modules/vite/bin/vite.js frontend
```

Open the URL printed by Vite. The root `npm run dev` serves the same study in its course-upload configuration. Both builds share the React app and the verified data in `app/`.

## Verify and build

```sh
python frontend/export_data.py --check
node --test frontend/tests/model.test.mjs
node node_modules/vite/bin/vite.js build frontend
node node_modules/vite/bin/vite.js preview frontend
node tools/check.mjs
```

The course checker validates `app/`. Upload the files in that folder to the course form. For independent static hosting, publish the contents of `frontend/dist/`. The relative Vite base supports a GitHub Pages project URL or a root URL. To deploy with GitHub Pages, select GitHub Actions as the Pages source, run the build commands on the branch you want to publish, upload `frontend/dist` with `actions/upload-pages-artifact`, then deploy it using `actions/deploy-pages`. Configure the deploy job with `pages: write` and `id-token: write` and the `github-pages` environment. Navigation uses page anchors, so it needs no route rewrites.

## Data and analysis

- March comes from `training_data/cleaned_train.csv`. April comes from `locked_test_data/cleaned_test.csv` and `locked_test_data/test_results.csv`.
- The exporter independently checks cleaned values against the archived MTA and NOAA CSVs, checks all saved April probabilities against the exact March fractions, and includes selected source excerpts. It never calls the downloaders or writes to the original CSVs. Run `python frontend/export_data.py` to regenerate the static JSON from the archived files.
- The fixed parameter values are θ₁ = 4/7, θ₂ = 22/24 and θ₀ = 26/31, as in `data/model_testing.py`. The report uses natural-log likelihood, and the course score uses log₁₀ likelihood. Display precision is applied after calculation.
- The site includes cleaned observations and saved predictions. Raw alert descriptions stay in the research workspace. Source and license information is in [SOURCES.md](../SOURCES.md).

## Assets and limitations

The requested filename `7_Train_Probability_Final_Report.pdf` was absent. The matching six-page `Final_Report.pdf` was reviewed and copied into static assets, including its embedded original calibration figure. The repository supplied no standalone calibration PNG. The site renders a reliability plot from the verified data. The course Toolbox is referenced by title and linked through the official course homepage because the report did not supply a direct Toolbox URL.

This is a retrospective display of the completed April test and uses the study's alert-based outcome. Its conclusions are limited to this route, these months, and the study's weather and alert definitions. The course uploader only consumes `app/`; this Vite site is deployed separately.

