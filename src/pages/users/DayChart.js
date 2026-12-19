import React, { useState } from 'react';
import { number } from './format';

const SLOT = 16;      // each day's column of the chart
const BAR = 12;       // the bar itself (the rest of the slot is air)
const HEIGHT = 110;   // the tallest bar
const TOP = 18;       // room above it for the value label
const AXIS = 18;      // room under the baseline for the dates

const dayName = (key, opts) => new Date(`${key}T12:00:00Z`).toLocaleDateString(undefined, { timeZone: 'UTC', ...opts });

// A bar with a 4px rounded top, square at the baseline
const barPath = (x, base, h) => {
    const r = Math.min(4, h, BAR / 2);
    return `M${x},${base} L${x},${base - h + r} Q${x},${base - h} ${x + r},${base - h} L${x + BAR - r},${base - h} Q${x + BAR},${base - h} ${x + BAR},${base - h + r} L${x + BAR},${base} Z`;
};

// One measure per day for the last 30 days, as columns from one baseline. Hovering (or focusing) a column
// shows its day and count; the table under it gives every day's number.
const DayChart = ({ title, days, valueKey, unit }) => {
    const [hover, setHover] = useState(null);
    const values = days.map(d => Number(d[valueKey]) || 0);
    const max = Math.max(1, ...values);
    const total = values.reduce((a, b) => a + b, 0);
    const width = days.length * SLOT;
    const base = TOP + HEIGHT;
    const peak = values.indexOf(Math.max(...values));
    const last = days.length - 1;
    const label = (i) => `${dayName(days[i].day, { weekday: 'short', day: 'numeric', month: 'short' })}: ${number(values[i])} ${unit}`;

    return (
        <figure className="day-chart">
            <figcaption>
                <strong>{title}</strong>
                <span>{number(total)} in 30 days · today {number(values[last])}</span>
            </figcaption>
            <div className="day-chart-plot">
                <svg viewBox={`0 0 ${width} ${base + AXIS}`} role="img" aria-label={`${title}, last 30 days`} onMouseLeave={() => setHover(null)}>
                    <line x1="0" x2={width} y1={base + 0.5} y2={base + 0.5} className="day-chart-axis" />
                    {values.map((v, i) => {
                        const h = Math.round((v / max) * HEIGHT);
                        const x = i * SLOT + (SLOT - BAR) / 2;
                        return (
                            <g key={days[i].day}>
                                {h > 0 && <path d={barPath(x, base, h)} className={`day-chart-bar${hover === i ? ' is-hover' : ''}`} />}
                                {/* Today's and the busiest day's numbers sit on their bars */}
                                {(i === last || (i === peak && v > 0)) && (
                                    <text x={x + BAR / 2} y={base - h - 5} textAnchor="middle" className="day-chart-value">{number(v)}</text>
                                )}
                                <rect
                                    x={i * SLOT} y={0} width={SLOT} height={base} fill="transparent"
                                    tabIndex={0} aria-label={label(i)}
                                    onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)}
                                />
                            </g>
                        );
                    })}
                    {[0, Math.floor(last / 2), last].map(i => (
                        <text key={i} x={i * SLOT + SLOT / 2} y={base + 13} textAnchor={i === 0 ? 'start' : i === last ? 'end' : 'middle'} className="day-chart-date">
                            {i === last ? 'Today' : dayName(days[i].day, { day: 'numeric', month: 'short' })}
                        </text>
                    ))}
                </svg>
                {hover !== null && (
                    <div className="day-chart-tip" style={{ left: `${((hover + 0.5) / days.length) * 100}%` }} role="status">
                        {label(hover)}
                    </div>
                )}
            </div>
            <details className="day-chart-table">
                <summary>Show as a table</summary>
                <table>
                    <thead><tr><th>Day</th><th>{unit[0].toUpperCase() + unit.slice(1)}</th></tr></thead>
                    <tbody>
                        {[...days].reverse().map(d => (
                            <tr key={d.day}><td>{dayName(d.day, { weekday: 'short', day: 'numeric', month: 'short' })}</td><td>{number(d[valueKey])}</td></tr>
                        ))}
                    </tbody>
                </table>
            </details>
        </figure>
    );
};

export default DayChart;
