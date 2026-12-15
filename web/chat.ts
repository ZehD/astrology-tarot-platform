/** The web chat page. Plain HTML forms: works without client-side JavaScript. */

import type { MessageRecord } from '../src/store/db.js';
import { escapeHtml, layout } from './html.js';
import { renderThread } from './thread.js';

export function chatPage(options: { messages: readonly MessageRecord[]; displayName: string | null }): string {
  const who = options.displayName ? `<p class="muted">Chatting as ${escapeHtml(options.displayName)}.</p>` : '';
  const body = `
<section class="chat">
  <div class="chat-head">
    <div>
      <h1>Web chat</h1>
      ${who}
    </div>
    <form method="post" action="/chat/new"><button class="secondary" type="submit">New session</button></form>
  </div>
  ${renderThread(options.messages, "Say hello to begin. I'll ask for your birth date, time and place, then you can see your chart or draw tarot cards.")}
  <form class="composer" method="post" action="/chat">
    <input name="text" type="text" maxlength="500" autocomplete="off" autofocus required placeholder="Type a message or a menu number">
    <button type="submit">Send</button>
  </form>
</section>`;
  return layout({ title: 'Web chat', body, active: 'chat' });
}
