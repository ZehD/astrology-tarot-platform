/**
 * The WhatsApp simulator page: a phone-style thread for a made-up number.
 * Sending a message builds a webhook-style JSON payload and feeds it to the
 * same handler as POST /webhooks/whatsapp.
 */

import type { MessageRecord, UserRecord } from '../src/store/db.js';
import { escapeHtml, layout } from './html.js';
import { renderThread } from './thread.js';

export interface SimulatorView {
  phone: string | null;
  suggestedPhone: string;
  messages: readonly MessageRecord[];
  threads: readonly UserRecord[];
  lastPayload: string | null;
  error?: string;
}

export function simulatorPage(view: SimulatorView): string {
  const threadLinks = view.threads.length
    ? view.threads
        .map((u) => {
          const active = u.externalId === view.phone ? ' class="active"' : '';
          const label = u.displayName ? `${escapeHtml(u.externalId)} <span class="muted">${escapeHtml(u.displayName)}</span>` : escapeHtml(u.externalId);
          return `<li><a${active} href="/sim?phone=${encodeURIComponent(u.externalId)}#latest">${label}</a></li>`;
        })
        .join('')
    : '<li class="muted">No threads yet.</li>';

  const phonePanel = view.phone
    ? `<div class="phone">
        <div class="phone-bar"><span class="avatar">A&amp;T</span><div><strong>Astrology &amp; Tarot</strong><small>chatting with ${escapeHtml(view.phone)}</small></div></div>
        ${renderThread(view.messages, 'Send any message to start the conversation.')}
        <form class="composer phone-composer" method="post" action="/sim/send">
          <input type="hidden" name="phone" value="${escapeHtml(view.phone)}">
          <input name="text" type="text" maxlength="500" autocomplete="off" autofocus required placeholder="Message">
          <button type="submit">Send</button>
        </form>
      </div>`
    : `<div class="phone phone-empty"><p>Pick a thread on the left, or start a new one with a made-up number.</p></div>`;

  const payload = view.lastPayload
    ? `<details class="payload"><summary>Last inbound webhook payload</summary><pre>${escapeHtml(view.lastPayload)}</pre></details>`
    : '';

  const body = `
<section class="sim">
  <div class="sim-side">
    <h1>WhatsApp simulator</h1>
    <p class="muted">Everything here is local. Inbound messages go through <code>POST /webhooks/whatsapp</code>; replies are recorded by a local send function. Charts arrive as image messages.</p>
    ${view.error ? `<p class="error">${escapeHtml(view.error)}</p>` : ''}
    <form class="new-thread" method="get" action="/sim">
      <label>Phone number <input name="phone" value="${escapeHtml(view.suggestedPhone)}" pattern="\\+?[0-9]{6,15}" required></label>
      <button type="submit">Open thread</button>
    </form>
    <h2>Threads</h2>
    <ul class="threads">${threadLinks}</ul>
    ${payload}
  </div>
  ${phonePanel}
</section>`;
  return layout({ title: 'WhatsApp simulator', body, active: 'sim' });
}
