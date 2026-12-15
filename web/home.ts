/** The landing page, with links to every channel and the seeded demo users. */

import { formatLongitude } from '../src/chart/zodiac.js';
import type { UserRecord } from '../src/store/db.js';
import { escapeHtml, layout } from './html.js';

export interface HomeUser {
  user: UserRecord;
  chartId: number | null;
  sunAndRising: string | null;
}

function threadLink(user: UserRecord): string {
  if (user.channel === 'whatsapp') return `/sim?phone=${encodeURIComponent(user.externalId)}#latest`;
  return user.externalId.startsWith('seed-') ? `/chat/as/${encodeURIComponent(user.externalId)}` : '';
}

export function homePage(users: readonly HomeUser[]): string {
  const rows = users
    .map(({ user, chartId, sunAndRising }) => {
      const birth = user.birth ? `${user.birth.date} ${user.birth.time}, ${escapeHtml(user.birth.place.name)}` : '<span class="muted">not set</span>';
      const thread = threadLink(user);
      return `<tr>
        <td>${escapeHtml(user.displayName ?? `User ${user.id}`)}</td>
        <td>${user.channel === 'web' ? 'Web' : 'WhatsApp'}</td>
        <td>${birth}</td>
        <td>${sunAndRising ? escapeHtml(sunAndRising) : ''}</td>
        <td>${chartId ? `<a href="/chart/${chartId}">Chart</a>` : ''}</td>
        <td>${thread ? `<a href="${thread}">Thread</a>` : ''}</td>
      </tr>`;
    })
    .join('');

  const body = `
<section class="hero">
  <h1>Natal charts and tarot, over web and WhatsApp</h1>
  <p>Give a birth date, time and place to get a chart wheel, a short reading and tarot spreads. Positions are computed in this repository from mean orbital elements; every interpretation is looked up from a fixed content library.</p>
  <div class="tiles">
    <a class="tile" href="/chat"><strong>Web chat</strong><span>Talk to the conversation core in the browser.</span></a>
    <a class="tile" href="/sim"><strong>WhatsApp simulator</strong><span>A local phone thread backed by a webhook endpoint.</span></a>
    <a class="tile" href="/tarot"><strong>Tarot by seed</strong><span>Redraw any spread from its seed.</span></a>
  </div>
</section>
<section>
  <h2>Demo users</h2>
  ${
    users.length
      ? `<p class="muted">Made-up users created by <code>npm run seed</code>.</p>
  <table class="data">
    <thead><tr><th>Name</th><th>Channel</th><th>Birth</th><th>Sun / rising</th><th></th><th></th></tr></thead>
    <tbody>${rows}</tbody>
  </table>`
      : '<p class="muted">No users yet. Run <code>npm run seed</code> to create demo users, or start a chat.</p>'
  }
</section>`;
  return layout({ title: 'Home', body, active: 'home' });
}

export function sunAndRising(sunLongitude: number, ascendant: number): string {
  return `Sun ${formatLongitude(sunLongitude)} · ASC ${formatLongitude(ascendant)}`;
}
