/** Tarot pages: redraw any spread from its seed. */

import { renderSpread } from '../src/render/cards.js';
import { SPREADS, type SpreadReading } from '../src/tarot/spreads.js';
import { escapeHtml, layout } from './html.js';

function seedForm(seed = '', spread = 'three'): string {
  const options = Object.values(SPREADS)
    .map((s) => `<option value="${s.id}"${s.id === spread ? ' selected' : ''}>${s.name}</option>`)
    .join('');
  return `<form class="seed-form" method="get" action="/tarot/draw">
    <label>Spread <select name="spread">${options}</select></label>
    <label>Seed <input name="seed" value="${escapeHtml(seed)}" required maxlength="40" pattern="[a-z0-9][a-z0-9\\-]*" placeholder="for example 7f3a9c21"></label>
    <button type="submit">Draw</button>
  </form>`;
}

export function tarotIndexPage(error?: string): string {
  const body = `
<section>
  <h1>Tarot by seed</h1>
  <p>Every spread is drawn from a deck shuffled with a seed, so the same seed always gives the same cards in the same orientation. Seeds use lowercase letters, digits and hyphens.</p>
  ${error ? `<p class="error">${escapeHtml(error)}</p>` : ''}
  ${seedForm()}
</section>`;
  return layout({ title: 'Tarot by seed', body, active: 'tarot' });
}

export function tarotPage(reading: SpreadReading): string {
  const spread = SPREADS[reading.spread];
  const lines = reading.cards
    .map((c) => {
      const keywords = c.reversed ? c.card.reversed : c.card.upright;
      return `<li><strong>${escapeHtml(c.position)}:</strong> ${escapeHtml(c.card.name)}${c.reversed ? ' <em>(reversed)</em>' : ''} — ${escapeHtml(keywords.join(', '))}</li>`;
    })
    .join('');
  const body = `
<section>
  <h1>${escapeHtml(spread.name)}</h1>
  <p class="muted">Seed <code>${escapeHtml(reading.seed)}</code>. Open this page again, or reply <code>spread ${escapeHtml(reading.seed)}</code> in a chat, to get the same cards.</p>
  <div class="spread">${renderSpread(reading)}</div>
  <ul class="card-lines">${lines}</ul>
  <h2>Draw another</h2>
  ${seedForm(reading.seed, reading.spread)}
</section>`;
  return layout({ title: spread.name, body, active: 'tarot' });
}
