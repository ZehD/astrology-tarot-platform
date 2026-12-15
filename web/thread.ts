/** Renders a message thread for the web chat and the WhatsApp simulator. */

import type { MessageRecord } from '../src/store/db.js';
import { escapeHtml, formatTime } from './html.js';

function bubble(message: MessageRecord, isLast: boolean): string {
  const side = message.direction === 'in' ? 'from-user' : 'from-bot';
  const id = isLast ? ' id="latest"' : '';
  const time = `<time class="msg-time" datetime="${escapeHtml(message.createdAt)}">${formatTime(message.createdAt)}</time>`;

  if (message.kind === 'image' && message.mediaUrl) {
    const image = `<img class="msg-image" src="${escapeHtml(message.mediaUrl)}" alt="Image: ${escapeHtml(message.body.split('\n')[0] ?? '')}">`;
    const linked = message.linkUrl ? `<a href="${escapeHtml(message.linkUrl)}">${image}</a>` : image;
    const more = message.linkUrl ? `<a class="msg-link" href="${escapeHtml(message.linkUrl)}">Open full page</a>` : '';
    return `<div class="msg ${side} msg-image-wrap"${id}>${linked}<div class="msg-text">${escapeHtml(message.body)}</div>${more}${time}</div>`;
  }
  return `<div class="msg ${side}"${id}><div class="msg-text">${escapeHtml(message.body)}</div>${time}</div>`;
}

export function renderThread(messages: readonly MessageRecord[], emptyHint: string): string {
  if (messages.length === 0) {
    return `<div class="thread"><div class="msg from-bot hint" id="latest"><div class="msg-text">${escapeHtml(emptyHint)}</div></div></div>`;
  }
  return `<div class="thread">${messages.map((m, i) => bubble(m, i === messages.length - 1)).join('')}</div>`;
}
