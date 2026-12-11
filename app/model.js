export function logLikelihood(p, k, n) {
  if (p === 0) return k === 0 ? 0 : -Infinity;
  if (p === 1) return k === n ? 0 : -Infinity;
  return k * Math.log(p) + (n - k) * Math.log1p(-p);
}

export function slope(p, k, n) {
  if (p === 0) return k === 0 ? -n : Infinity;
  if (p === 1) return k === n ? n : -Infinity;
  return k / p - (n - k) / (1 - p);
}

export function prediction(parameters, model, rain) {
  return model === 'baseline' ? parameters.baseline : parameters[rain ? 'rain' : 'dry'];
}

export function summarize(rows) {
  const rain = rows.filter(row => row.rain === 1);
  const dry = rows.filter(row => row.rain === 0);
  const count = group => ({ n: group.length, k: group.reduce((sum, row) => sum + row.delay, 0) });
  return {
    total: count(rows), rain: count(rain), dry: count(dry),
    events: rows.reduce((sum, row) => sum + row.delay_count, 0),
    snowDays: rows.filter(row => row.SNOW > 0).length,
  };
}

export function evaluate(rows, parameters, model) {
  let ln = 0;
  let correct = 0;
  for (const row of rows) {
    const p = prediction(parameters, model, row.rain);
    ln += logLikelihood(p, row.delay, 1);
    correct += Number((p >= 0.5 ? 1 : 0) === row.delay);
  }
  return { ln, score: ln / Math.LN10, accuracy: correct / rows.length };
}

export function calibration(rows, parameters) {
  const summary = summarize(rows);
  return [true, false].map(rain => {
    const group = rain ? summary.rain : summary.dry;
    const predicted = prediction(parameters, 'weather', rain);
    const observed = group.k / group.n;
    return { rain, n: group.n, predicted, observed, gap: Math.abs(observed - predicted) };
  });
}
