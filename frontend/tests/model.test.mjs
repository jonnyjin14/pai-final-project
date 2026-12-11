import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { calibration, evaluate, logLikelihood, prediction, slope, summarize } from '../../app/model.js';

const { march, april, parameters, rawCounts } = JSON.parse(
  readFileSync(new URL('../../app/research.json', import.meta.url), 'utf8'),
);
const close = (actual, expected, tolerance = 1e-12) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected}`);

test('Bernoulli likelihood and slope handle boundaries and both March maxima', () => {
  assert.equal(logLikelihood(0, 0, 7), 0);
  assert.equal(logLikelihood(1, 7, 7), 0);
  assert.equal(logLikelihood(0, 4, 7), -Infinity);
  assert.equal(logLikelihood(1, 4, 7), -Infinity);
  assert.equal(slope(0, 4, 7), Infinity);
  assert.equal(slope(1, 4, 7), -Infinity);
  for (const [k, n] of [[4, 7], [22, 24]]) {
    close(slope(k / n, k, n), 0);
    for (const offset of [-0.01, 0.01]) {
      assert.ok(logLikelihood(k / n, k, n) > logLikelihood(k / n + offset, k, n));
    }
  }
});

test('all saved April predictions agree with frozen March probabilities', () => {
  assert.deepEqual(parameters, { rain: 4 / 7, dry: 22 / 24, baseline: 26 / 31 });
  for (const day of april) {
    assert.equal(prediction(parameters, 'weather', day.rain), day.weather_prediction);
    assert.equal(prediction(parameters, 'baseline', day.rain), day.baseline_prediction);
    assert.ok(day.weather_prediction > 0.5 && day.baseline_prediction > 0.5);
  }
});

test('raw counts and monthly observations match the report', () => {
  assert.deepEqual(rawCounts.march, { alerts: 157, eventIds: 82, dateEventPairs: 83 });
  assert.equal(rawCounts.april.dateEventPairs, 63);
  assert.deepEqual(summarize(march), {
    total: { n: 31, k: 26 }, rain: { n: 7, k: 4 }, dry: { n: 24, k: 22 }, events: 83, snowDays: 0,
  });
  assert.deepEqual(summarize(april), {
    total: { n: 30, k: 26 }, rain: { n: 10, k: 9 }, dry: { n: 20, k: 17 }, events: 63, snowDays: 0,
  });
});

test('reported natural-log likelihoods, course scores, differences and accuracy', () => {
  const mw = evaluate(march, parameters, 'weather');
  const mb = evaluate(march, parameters, 'baseline');
  const aw = evaluate(april, parameters, 'weather');
  const ab = evaluate(april, parameters, 'baseline');
  assert.deepEqual([mw, mb, aw, ab].map(row => row.ln.toFixed(4)),
    ['-11.6644', '-13.6959', '-14.8178', '-11.8714']);
  assert.deepEqual([mw, mb, aw, ab].map(row => row.score.toFixed(4)),
    ['-5.0658', '-5.9481', '-6.4353', '-5.1557']);
  assert.equal((mw.ln - mb.ln).toFixed(4), '2.0315');
  assert.equal((aw.ln - ab.ln).toFixed(4), '-2.9464');
  close(aw.accuracy, 26 / 30);
  close(ab.accuracy, 26 / 30);
});

test('April reliability uses the two saved weather groups', () => {
  const [rain, dry] = calibration(april, parameters);
  assert.equal(rain.n, 10);
  assert.equal(dry.n, 20);
  close(rain.predicted, 4 / 7);
  close(dry.predicted, 22 / 24);
  close(rain.observed, 0.9);
  close(dry.observed, 0.85);
  assert.equal((rain.gap * 100).toFixed(4), '32.8571');
  assert.equal((dry.gap * 100).toFixed(4), '6.6667');
});
