/** The chart page: SVG wheel, positions table and the full reading. */

import { BODY_NAMES } from '../src/astro/bodies.js';
import { ASPECT_TYPES } from '../src/chart/aspects.js';
import { formatLongitude } from '../src/chart/zodiac.js';
import { formatUtcOffset } from '../src/content/cities.js';
import { natalReading, ordinal } from '../src/content/reading.js';
import { chartImageUrl } from '../src/conversation/runner.js';
import { renderWheel } from '../src/render/wheel.js';
import type { ChartRecord } from '../src/store/db.js';
import { escapeHtml, layout } from './html.js';

export function chartPage(record: ChartRecord): string {
  const { chart } = record;
  const { birth } = chart;
  const reading = natalReading(chart);

  const positions = chart.bodies
    .map(
      (b) =>
        `<tr><td>${escapeHtml(b.name)}</td><td>${escapeHtml(formatLongitude(b.longitude))}</td><td class="num">${b.longitude.toFixed(2)}°</td><td>${ordinal(b.house)}</td></tr>`,
    )
    .join('');
  const angles = [
    ['Ascendant', chart.ascendant.longitude],
    ['Midheaven', chart.midheaven.longitude],
  ] as const;
  const angleRows = angles
    .map(([name, lon]) => `<tr class="angle-row"><td>${name}</td><td>${escapeHtml(formatLongitude(lon))}</td><td class="num">${lon.toFixed(2)}°</td><td></td></tr>`)
    .join('');

  const aspectRows = chart.aspects
    .map((a) => {
      const name = ASPECT_TYPES.find((t) => t.type === a.type)?.name ?? a.type;
      return `<tr><td>${BODY_NAMES[a.a]} – ${BODY_NAMES[a.b]}</td><td><span class="aspect aspect-${a.type}">${name}</span></td><td class="num">${a.orb.toFixed(1)}°</td></tr>`;
    })
    .join('');

  const sections = reading.bodies.map((s) => `<article><h3>${escapeHtml(s.title)}</h3><p>${escapeHtml(s.text)}</p></article>`).join('');
  const aspectText = reading.aspects.map((line) => `<li>${escapeHtml(line)}</li>`).join('');

  const body = `
<section class="chart-page">
  <h1>Natal chart</h1>
  <p class="muted">Born ${escapeHtml(birth.date)} at ${escapeHtml(birth.time)} (${formatUtcOffset(birth.place.utcOffsetMinutes)}) in ${escapeHtml(birth.place.name)}, ${escapeHtml(birth.place.country)} · UTC ${escapeHtml(chart.utc)} · Julian day ${chart.julianDay.toFixed(4)} · Whole Sign houses</p>
  <p class="lead">${escapeHtml(reading.headline)}</p>
  <div class="chart-grid">
    <figure class="wheel">${renderWheel(chart)}<figcaption><a href="${chartImageUrl(record.id)}">Open the SVG on its own</a></figcaption></figure>
    <div>
      <h2>Positions</h2>
      <table class="data">
        <thead><tr><th>Body</th><th>Position</th><th class="num">Longitude</th><th>House</th></tr></thead>
        <tbody>${positions}${angleRows}</tbody>
      </table>
      <h2>Aspects</h2>
      ${chart.aspects.length ? `<table class="data"><thead><tr><th>Pair</th><th>Aspect</th><th class="num">Orb</th></tr></thead><tbody>${aspectRows}</tbody></table>` : '<p class="muted">No major aspects within the orbs.</p>'}
      <p class="muted small">Positions are low precision: about 1° for the planets and 2° for the Moon.</p>
    </div>
  </div>
  <h2>Reading</h2>
  <div class="reading">${sections}</div>
  ${aspectText ? `<h2>Aspects in your chart</h2><ul class="aspect-lines">${aspectText}</ul>` : ''}
</section>`;
  return layout({ title: 'Natal chart', body });
}
