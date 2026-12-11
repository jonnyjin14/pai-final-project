import React, { useState } from 'react';
import { logLikelihood, slope } from './model.js';
import type { CalibrationPoint, Counts, Day } from './model.js';

export const pct = (value: number) => (value * 100).toFixed(2) + '%';
export const fixed = (value: number) => value === -Infinity ? '−∞' : value === Infinity ? '+∞' : value.toFixed(4);

export function DailyChart({ rows, field, selected }: {
  rows: Day[]; field: 'PRCP' | 'delay_count'; selected: number;
}) {
  const max = Math.max(...rows.map(row => row[field]), field === 'PRCP' ? 1 : 2);
  const step = 320 / rows.length;
  const x = (index: number) => 42 + index * step;
  const y = (value: number) => 120 - value / max * 96;
  const title = field === 'PRCP' ? 'Precipitation (mm)' : 'Qualifying events (count)';
  const marks = [...new Set([0, Math.round(max / 2), max])].sort((a, b) => a - b);
  return (
    <figure className="chart">
      <figcaption>{title}</figcaption>
      <svg viewBox="0 0 378 154" role="img" aria-label={title + ' by day. Exact values are in the daily table.'}>
        {marks.map(mark => <g key={mark}>
          <line x1="42" x2="362" y1={y(mark)} y2={y(mark)} className="gridline" />
          <text x="36" y={y(mark) + 5} textAnchor="end">{mark}</text>
        </g>)}
        <rect x={x(selected)} y="16" width={step} height="105" className="highlight" />
        {field === 'PRCP' && <line x1="42" x2="362" y1={y(1)} y2={y(1)} className="reference" />}
        {rows.map((row, index) => <rect key={row.date} x={x(index) + 1} y={y(row[field])}
          width={step - 2} height={120 - y(row[field])} className={row.rain ? 'rain-fill' : 'dry-fill'} />)}
        {[0, 9, 19, rows.length - 1].map(index =>
          <text key={index} x={x(index) + step / 2} y="144" textAnchor="middle">{index + 1}</text>)}
      </svg>
      <p className="axis-label">Day of month{field === 'PRCP' && ' · dashed line at 1 mm'}</p>
    </figure>
  );
}

export function LikelihoodLab({ rain, dry }: { rain: Counts; dry: Counts }) {
  const [group, setGroup] = useState<'rain' | 'dry'>('rain');
  const [p, setP] = useState(0.5);
  const { k, n } = group === 'rain' ? rain : dry;
  const mle = k / n;
  const ln = logLikelihood(p, k, n);
  const samples = Array.from({ length: 99 }, (_, index) => (index + 1) / 100);
  const floor = Math.floor(Math.min(...samples.map(value => logLikelihood(value, k, n))) / 20) * 20;
  const x = (value: number) => 46 + 322 * value;
  const y = (value: number) => 142 - 120 * Math.max(0, (value - floor) / -floor);
  const line = [...samples, mle].sort((a, b) => a - b)
    .map(value => x(value) + ',' + y(logLikelihood(value, k, n))).join(' ');
  return (
    <div className="panel lab">
      <div>
        <label htmlFor="likelihood-group">March group</label>
        <select id="likelihood-group" value={group} onChange={event => setGroup(event.target.value as 'rain' | 'dry')}>
          <option value="rain">Rain</option><option value="dry">No rain</option>
        </select>
        <p>{k} delay days out of {n}. The exact maximum is at <strong>{k}/{n} = {mle.toFixed(6)}</strong>.</p>
        <label htmlFor="parameter">Try a probability p</label>
        <input id="parameter" type="range" min="0" max="1" step="0.001" value={p}
          onChange={event => setP(Number(event.target.value))} />
        <button onClick={() => setP(mle)}>Use exact MLE</button>
        <div className="readout" aria-live="polite">
          <div>p = {p.toFixed(6)}</div>
          <div>Natural-log likelihood = {fixed(ln)}</div>
          <div>Score (log₁₀) = {fixed(ln / Math.LN10)}</div>
          <div>Slope of ln L = {fixed(slope(p, k, n))}</div>
        </div>
      </div>
      <figure className="chart">
        <figcaption>Natural-log likelihood</figcaption>
        <svg viewBox="0 0 390 180" role="img" aria-label="March log likelihood curve. The dashed line marks the maximum.">
          {[0, floor / 2, floor].map(mark => <g key={mark}>
            <line x1="46" x2="368" y1={y(mark)} y2={y(mark)} className="gridline" />
            <text x="40" y={y(mark) + 5} textAnchor="end">{mark}</text>
          </g>)}
          {[0, 0.5, 1].map(mark => <text key={mark} x={x(mark)} y="167" textAnchor="middle">{mark}</text>)}
          <line x1={x(mle)} x2={x(mle)} y1="22" y2="142" className="reference" />
          <polyline points={line} className="curve" />
          <circle cx={x(mle)} cy={y(logLikelihood(mle, k, n))} r="5" className="purple-fill" />
          {ln >= floor && <circle cx={x(p)} cy={y(ln)} r="7" className="selected-dot" />}
        </svg>
        <p className="axis-label">Probability p · dashed line at the MLE</p>
        {ln < floor && <p>The selected value falls below the plotted range.</p>}
      </figure>
    </div>
  );
}

export function ReliabilityChart({ points }: { points: CalibrationPoint[] }) {
  const x = (value: number) => 54 + 245 * value;
  const y = (value: number) => 270 - 245 * value;
  return (
    <figure className="chart reliability">
      <figcaption>Observed frequency vs. predicted probability</figcaption>
      <svg viewBox="0 0 326 305" role="img"
        aria-label="April reliability plot. Rain is above the calibration line. No rain is below it. Exact values follow in the table.">
        {[0, 0.25, 0.5, 0.75, 1].map(mark => <g key={mark}>
          <line x1={x(mark)} x2={x(mark)} y1={y(0)} y2={y(1)} className="gridline" />
          <line x1={x(0)} x2={x(1)} y1={y(mark)} y2={y(mark)} className="gridline" />
          <text x={x(mark)} y="292" textAnchor="middle">{mark}</text>
          <text x="44" y={y(mark) + 5} textAnchor="end">{mark}</text>
        </g>)}
        <line x1={x(0)} y1={y(0)} x2={x(1)} y2={y(1)} className="reference" />
        {points.map(point => {
          const cx = x(point.predicted), cy = y(point.observed);
          return <g key={String(point.rain)}>
            {point.rain ? <circle cx={cx} cy={cy} r="7" className="rain-fill" />
              : <rect x={cx - 6} y={cy - 6} width="12" height="12" className="dry-fill" />}
            <text x={cx} y={cy + (point.rain ? -12 : 24)} textAnchor="middle">
              {point.rain ? 'Rain' : 'No rain'}
            </text>
          </g>;
        })}
      </svg>
      <p className="axis-label">Predicted probability · dashed line at perfect calibration</p>
    </figure>
  );
}
