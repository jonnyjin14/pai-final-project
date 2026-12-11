import React, { useState } from 'react';
import { DailyChart, pct } from './Charts';
import type { Day, TestedDay } from './model.js';

export function Table({ caption, columns, rows }: {
  caption: string; columns: string[]; rows: React.ReactNode[][];
}) {
  return <div className="table-scroll" tabIndex={0} role="region" aria-label={caption}>
    <table>
      <caption>{caption}</caption>
      <thead><tr>{columns.map(column => <th key={column} scope="col">{column}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={index}>{row.map((value, cell) =>
        cell === 0 ? <th key={cell} scope="row">{value}</th> : <td key={cell}>{value}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

export function DailyExplorer({ march, april }: { march: Day[]; april: Day[] }) {
  const [month, setMonth] = useState<'march' | 'april'>('march');
  const [selected, setSelected] = useState(0);
  const rows = month === 'march' ? march : april;
  const day = rows[selected];
  return (
    <div className="panel">
      <div className="controls">
        <div><label htmlFor="month">Study month</label>
          <select id="month" value={month} onChange={event => {
            setMonth(event.target.value as 'march' | 'april');
            setSelected(0);
          }}>
            <option value="march">March · training</option><option value="april">April · locked test</option>
          </select>
        </div>
        <div><label htmlFor="day">Highlight a date</label>
          <select id="day" value={selected} onChange={event => setSelected(Number(event.target.value))}>
            {rows.map((row, index) => <option value={index} key={row.date}>{row.date}</option>)}
          </select>
        </div>
      </div>
      <p aria-live="polite"><strong>{day.date}</strong> · {day.PRCP} mm precipitation · {day.delay_count} qualifying events · {day.rain ? 'Rain' : 'No rain'}</p>
      <div className="grid two">
        <DailyChart rows={rows} selected={selected} field="PRCP" />
        <DailyChart rows={rows} selected={selected} field="delay_count" />
      </div>
      <p><span className="key rain" /> Rain under the study rule <span className="key dry" /> No rain under the study rule</p>
      <details><summary>View {month === 'march' ? 'March' : 'April'} daily data ({rows.length} rows)</summary>
        <Table caption="Cleaned daily observations" columns={['Date', 'PRCP (mm)', 'SNOW (mm)', 'Events', 'Rain (R)', 'Delay (D)']}
          rows={rows.map(row => [row.date, row.PRCP, row.SNOW, row.delay_count, row.rain, row.delay])} />
      </details>
    </div>
  );
}

export function SavedPredictions({ rows }: { rows: TestedDay[] }) {
  return <details className="panel"><summary>View all {rows.length} saved April predictions</summary>
    <Table caption="Saved April predictions and observed outcomes"
      columns={['Date', 'Rain (R)', 'Delay (D)', 'Weather probability', 'Baseline probability']}
      rows={rows.map(row => [row.date, row.rain, row.delay, pct(row.weather_prediction), pct(row.baseline_prediction)])} />
  </details>;
}
