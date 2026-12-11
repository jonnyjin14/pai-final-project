import React, { useState } from 'react';
import research from './research.json';
import { calibration, evaluate, prediction, summarize } from './model.js';
import type { Counts } from './model.js';
import { fixed, LikelihoodLab, pct, ReliabilityChart } from './Charts';
import { DailyExplorer, SavedPredictions, Table } from './DataViews';
import './Research.css';

const links = {
  mta: 'https://data.ny.gov/d/7kct-peq7',
  mtaApi: 'https://data.ny.gov/resource/7kct-peq7.json',
  metadata: 'https://data.ny.gov/api/views/7kct-peq7.json',
  noaa: 'https://www.ncei.noaa.gov/cdo-web/',
  noaaApi: 'https://www.ncei.noaa.gov/access/services/data/v1',
  course: 'https://pai.stanford.edu/',
};
const sections = [
  ['overview', 'Overview'], ['collection', 'Collection'], ['preparation', 'Preparation'],
  ['model', 'Model'], ['training', 'Likelihood'], ['testing', 'Test'],
  ['calibration', 'Calibration'], ['conclusion', 'Conclusion'], ['resources', 'Resources'],
];
const { march, april, parameters, rawCounts, snippets } = research;
const train = summarize(march);
const test = summarize(april);
const results = {
  trainWeather: evaluate(march, parameters, 'weather'),
  trainBaseline: evaluate(march, parameters, 'baseline'),
  testWeather: evaluate(april, parameters, 'weather'),
  testBaseline: evaluate(april, parameters, 'baseline'),
};
const points = calibration(april, parameters);
const gap = (value: number, digits = 2) => (100 * value).toFixed(digits) + ' pp';
const signedGap = (value: number) => (value > 0 ? '+' : '') + gap(value);
const frequency = ({ k, n }: Counts) => k / n;
const observation = ({ k, n }: Counts) => k + '/' + n + ' · ' + pct(k / n);

function Section({ id, tag, title, children }: {
  id: string; tag: string; title: string; children: React.ReactNode;
}) {
  return <section id={id} aria-labelledby={id + '-title'}>
    <p className="section-tag">{tag}</p>
    <h2 id={id + '-title'}>{title}</h2>
    {children}
  </section>;
}

function Code({ filename, children }: { filename: string; children: string }) {
  return <details className="code"><summary><code>{filename}</code></summary>
    <pre tabIndex={0} aria-label={filename + ' source excerpt'}>{children}</pre>
  </details>;
}

function ModelToggle() {
  const [rain, setRain] = useState(true);
  return <div className="panel">
    <fieldset>
      <legend>Compare fixed predictions for a day</legend>
      <label className="radio"><input type="radio" name="weather" checked={rain} onChange={() => setRain(true)} /> Rain</label>
      <label className="radio"><input type="radio" name="weather" checked={!rain} onChange={() => setRain(false)} /> No rain</label>
    </fieldset>
    <div className="grid two predictions" aria-live="polite">
      <div><span>Weather model</span><strong>{pct(prediction(parameters, 'weather', rain))}</strong></div>
      <div><span>Baseline model</span><strong>{pct(prediction(parameters, 'baseline', rain))}</strong></div>
    </div>
  </div>;
}

export default function App({ downloads }: { downloads?: React.ReactNode } = {}) {
  return <>
    <a className="skip" href="#main">Skip to research</a>
    <header className="site-header">
      <div className="wrap header-content">
        <a className="brand" href="#overview"><span className="route" aria-hidden="true">7</span> Rain &amp; Rail</a>
        <span>Probability for AI · Final project · @Jin</span>
      </div>
    </header>
    <nav aria-label="Research sections"><div className="wrap nav-links">
      {sections.map(([id, label]) => <a href={'#' + id} key={id}>{label}</a>)}
    </div></nav>
    <main id="main" className="wrap">
      <section id="overview" className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="section-tag">New York City · March–April 2025</p>
          <h1 id="hero-title">Does Rainfall Affect NYC Subway 7 Train Delays?</h1>
          <p className="lead">Are reported delays more likely on rainy days, and does knowing whether it rained improve probability predictions?</p>
          <a className="action" href="#testing">See the April results <span aria-hidden="true">↓</span></a>
        </div>
        <aside className="takeaway" aria-label="April finding">
          <p className="section-tag">April finding</p>
          <strong>The baseline predicted probabilities better.</strong>
          <p>Rainfall alone did not improve probability predictions in the April test. The evidence is insufficient to establish a stable rain–delay relationship.</p>
          <div className="track" aria-hidden="true"><i /><i /><i /></div>
        </aside>
      </section>
      <dl className="facts">
        <div><dt>Study period</dt><dd>Mar–Apr 2025</dd></div>
        <div><dt>Days observed</dt><dd>{march.length + april.length}</dd></div>
        <div><dt>Subway routes</dt><dd>1</dd></div>
        <div><dt>Fitted weather parameters</dt><dd>2</dd></div>
      </dl>
      <p className="intro"><strong>Original hypothesis.</strong> Rain would increase the probability of a reported delay. Part of the 7 runs on elevated outdoor tracks, exposing some infrastructure to weather.</p>

      <Section id="collection" tag="Data collection" title="Two sources, one observation per day">
        <div className="grid two">
          <article className="panel">
            <h3>MTA service alerts</h3>
            <p>The Python downloader used server-side SoQL to keep NYCT Subway alerts with <code>affected = '7'</code> and status <code>delays</code> or <code>severe-delays</code>. The start date was inclusive and the end date exclusive.</p>
            <p className="link-row"><a href={links.mtaApi}>Socrata endpoint</a><a href={links.metadata}>Dataset metadata</a></p>
            <Code filename="data/mta_data.py">{snippets.mta}</Code>
          </article>
          <article className="panel">
            <h3>NOAA daily weather</h3>
            <p>The NOAA downloader requested daily summaries for LaGuardia Airport, station <code>USW00014732</code>. It used metric precipitation (PRCP) and snowfall (SNOW) with inclusive start and end dates.</p>
            <p><a href={links.noaaApi}>NOAA Data Access API</a></p>
            <Code filename="data/weather_data.py">{snippets.weather}</Code>
          </article>
        </div>
        <p><strong>Data:</strong> <a href={links.mta}>MTA Service Alerts</a> and <a href={links.noaa}>NOAA Daily Summaries</a>, collected and archived for this study.</p>
      </Section>

      <Section id="preparation" tag="Data preparation" title="From alert updates to daily outcomes">
        <ol className="pipeline">
          <li>Normalize dates</li><li>Deduplicate date + event ID</li><li>Count distinct events per day</li>
          <li>Left join from weather dates</li><li>Fill missing counts with zero</li><li>Encode rain and delay</li>
        </ol>
        <p>March had {rawCounts.march.alerts} alert records and {rawCounts.march.eventIds} distinct event IDs, yielding {rawCounts.march.dateEventPairs} date–event pairs. April yielded {rawCounts.april.dateEventPairs} pairs. The same event can appear on multiple days. An alert count measures qualifying reported events and can include updates for ongoing incidents.</p>
        <p>Rain is 1 when precipitation is at least 1 mm and snowfall is zero. Delay is 1 when the daily count is greater than zero. Both months had zero snowfall days. The cleaned tables contain {march.length} × 6 and {april.length} × 6 rows and columns, respectively.</p>
        <p>Mean qualifying events per day were {(train.events / train.total.n).toFixed(6)} in March and {(test.events / test.total.n).toFixed(2)} in April.</p>
        <DailyExplorer march={march} april={april} />
        <Code filename="data/data_cleaning.py">{snippets.cleaning}</Code>
      </Section>

      <Section id="model" tag="Probability model" title="A Bernoulli outcome for each day">
        <p>Given the day’s known weather input <var>R</var>, the model assigns a probability <var>p</var> to at least one qualifying alert (<var>D</var> = 1). With probability 1 − <var>p</var>, no qualifying alert is recorded (<var>D</var> = 0). Given the weather inputs, the model assumes daily outcomes are independent and the probabilities stay stable across months.</p>
        <div className="formula" aria-label="Probability D equals d is p to the d times one minus p to the one minus d">
          P(D = d) = p<sup>d</sup>(1 − p)<sup>1−d</sup>, &nbsp;d ∈ {'{0, 1}'}
        </div>
        <p>The weather model uses θ₁ = P(D = 1 | R = 1) and θ₂ = P(D = 1 | R = 0). The baseline uses the same Bernoulli story with one constant parameter, θ₀ = P(D = 1), and ignores weather.</p>
        <ModelToggle />
      </Section>

      <Section id="training" tag="Likelihood and training" title="Fit probability parameters on March">
        <p>With <var>k</var> delay days among <var>n</var> observations, multiply the day-by-day probabilities to get the likelihood. The natural logarithm turns that product into a sum and preserves the location of the maximum.</p>
        <div className="formula">
          <div>L(p) = p<sup>k</sup>(1 − p)<sup>n−k</sup></div>
          <div>ln L(p) = k ln(p) + (n − k) ln(1 − p)</div>
          <div>d ln L / dp = k/p − (n − k)/(1 − p)</div>
        </div>
        <p>Setting the slope to zero gives <var>p̂</var> = <var>k</var>/<var>n</var>. When both outcomes occur, the curve bends downward throughout the interior, so this is the maximum. The formula gives the answer directly without gradient ascent.</p>
        <h3>Educational demonstration</h3>
        <p>Explore one March group at a time. These controls illustrate the likelihood and leave the saved parameters fixed.</p>
        <LikelihoodLab rain={train.rain} dry={train.dry} />
        <Table caption="Frozen March estimates" columns={['Parameter', 'Delay / days', 'Fitted probability']}
          rows={[
            ['θ₁ · Rain', train.rain.k + '/' + train.rain.n, parameters.rain.toFixed(6)],
            ['θ₂ · No rain', train.dry.k + '/' + train.dry.n, parameters.dry.toFixed(6)],
            ['θ₀ · Baseline', train.total.k + '/' + train.total.n, parameters.baseline.toFixed(6)],
          ]} />
        <Code filename="data/model_training.py">{snippets.training}</Code>
      </Section>

      <Section id="testing" tag="Locked testing" title="The baseline performed better in April">
        <ol className="pipeline timeline">
          <li><strong>March 1–31, 2025</strong><span>Fit both models</span></li>
          <li><strong>Freeze parameters</strong><span>Carry θ₀, θ₁ and θ₂ forward</span></li>
          <li><strong>April 1–30, 2025</strong><span>Open locked test set and evaluate</span></li>
        </ol>
        <p>This site presents the completed evaluation. April used identical cleaning rules and the frozen March parameters. The April frequencies below describe observed outcomes.</p>
        <Table caption="Observed delay frequency by group" columns={['Period', 'Rain', 'No rain', 'All days', 'Rain minus no rain']}
          rows={[
            ['March training', observation(train.rain), observation(train.dry), observation(train.total), signedGap(frequency(train.rain) - frequency(train.dry))],
            ['April test', observation(test.rain), observation(test.dry), observation(test.total), signedGap(frequency(test.rain) - frequency(test.dry))],
          ]} />
        <Table caption="Model comparison at fixed parameters" columns={['Metric', 'Weather', 'Baseline']}
          rows={[
            ['March natural-log likelihood', fixed(results.trainWeather.ln), fixed(results.trainBaseline.ln)],
            ['March score (log₁₀)', fixed(results.trainWeather.score), fixed(results.trainBaseline.score)],
            ['April natural-log likelihood', fixed(results.testWeather.ln), fixed(results.testBaseline.ln)],
            ['April score (log₁₀)', fixed(results.testWeather.score), fixed(results.testBaseline.score)],
            ['April accuracy (cutoff 0.5)', pct(results.testWeather.accuracy), pct(results.testBaseline.accuracy)],
          ]} />
        <p>Higher log likelihood is better on the same dataset. Weather minus baseline was +{fixed(results.trainWeather.ln - results.trainBaseline.ln)} in March and {fixed(results.testWeather.ln - results.testBaseline.ln)} in April in natural-log units. Course scores divide the same values by ln(10), preserving the ordering.</p>
        <p>The calculation adds dᵢ ln(pᵢ) + (1 − dᵢ) ln(1 − pᵢ) across days, using the observed outcome dᵢ and the model probability pᵢ for each day.</p>
        <p>Every assigned probability exceeds 0.5, so both models predict a delay every day at that cutoff. Both are correct on {test.total.k} of {test.total.n} days, even though the baseline assigns better probabilities overall.</p>
        <SavedPredictions rows={april} />
        <Code filename="data/model_testing.py">{snippets.testing}</Code>
      </Section>

      <Section id="calibration" tag="Calibration" title="Rainy days had the largest gap">
        <p>Calibration compares a predicted probability with the observed frequency for days assigned that probability. Above the diagonal the model underestimates alert risk. Below it the model overestimates it.</p>
        <div className="grid calibration">
          <div className="panel"><ReliabilityChart points={points} /></div>
          <div>
            <Table caption="April weather model reliability" columns={['Group', 'Days', 'Predicted', 'Observed', 'Absolute gap']}
              rows={points.map(point => [point.rain ? 'Rain' : 'No rain', point.n, pct(point.predicted), pct(point.observed), gap(point.gap, 4)])} />
            <p>On rainy days the model was overconfident in the no-delay outcome. On non-rainy days it was overconfident in a delay. Gaps are in percentage points.</p>
            <p>The baseline predicts {pct(parameters.baseline)} every day. The observed April frequency was {pct(frequency(test.total))}. The two weather groups have small samples, so these comparisons are descriptive.</p>
          </div>
        </div>
        <Code filename="data/model_calibration.py">{snippets.calibration}</Code>
      </Section>

      <Section id="conclusion" tag="Uncertainty and conclusion" title="The direction reversed across months">
        <p>Rainy days had a lower observed delay frequency in March and a higher frequency in April. The better March fit did not generalize to April. Overfitting, random variation, or changing operating conditions could explain the reversal.</p>
        <ul className="limits">
          <li><strong>Small sample.</strong> Seven rainy training days and ten rainy test days.</li>
          <li><strong>Weather measurement.</strong> One station and a binary threshold omit route-level variation, intensity and timing.</li>
          <li><strong>Other causes.</strong> Ridership, maintenance, and mechanical or signal failures were outside the model.</li>
          <li><strong>Outcome and timing.</strong> Alerts can miss delays, lag the incident start, or span several days, weakening the daily independence assumption.</li>
          <li><strong>Causality.</strong> This observational study cannot establish that rainfall caused delays. Daily data also leave the within-day order of rain and delays uncertain.</li>
        </ul>
        <div className="conclusion"><strong>Rainfall alone did not improve probability predictions in the April test.</strong> The evidence is insufficient to establish a stable rain–delay relationship.</div>
      </Section>

      <Section id="resources" tag="Resources" title="Inspect the evidence">
        <div className="grid two">
          <div className="panel">
            <h3>Research sources</h3>
            <ul>
              <li><a href={links.mta}>MTA Service Alerts: Beginning April 2020</a></li>
              <li><a href={links.noaa}>NOAA Climate Data Online</a></li>
              <li><a href={links.noaaApi}>NOAA Data Access API</a></li>
              <li><a href={links.course}>Stanford Probability for AI</a> · Toolbox course materials, lectures 1–13</li>
            </ul>
            {downloads}
          </div>
          <div className="panel">
            <h3>Reproduce this site</h3>
            <p>From the repository root, verify the static data against the archived MTA and NOAA tables and the saved April predictions.</p>
            <pre><code>python frontend/export_data.py --check</code></pre>
            <p>Run the verification tests and build the static site.</p>
            <pre><code>{'node --test frontend/tests/model.test.mjs\nnode node_modules/vite/bin/vite.js build frontend'}</code></pre>
          </div>
        </div>
        <Table caption="Data dictionary" columns={['Field', 'Meaning']} rows={[
          ['date', 'Calendar day in YYYY-MM-DD format'],
          ['PRCP', 'Daily precipitation in mm'],
          ['SNOW', 'Daily snowfall in mm'],
          ['delay_count', 'Distinct qualifying MTA event IDs on the day'],
          ['rain', '1 when PRCP ≥ 1 mm and SNOW = 0, otherwise 0'],
          ['delay', '1 when delay_count > 0, otherwise 0'],
          ['weather_prediction', 'Saved April probability from the weather model'],
          ['baseline_prediction', 'Saved April probability from the baseline model'],
        ]} />
      </Section>
    </main>
    <footer><div className="wrap">Rain &amp; Rail · Probability for AI final project <a href="#overview">Back to overview ↑</a></div></footer>
  </>;
}
