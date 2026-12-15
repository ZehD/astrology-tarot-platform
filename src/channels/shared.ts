import type { ConversationCore, OutboundMessage } from '../conversation/runner.js';
import type { Channel, NewMessage, Store } from '../store/db.js';

export interface ChannelDeps {
  store: Store;
  core: ConversationCore;
}

/** Map an outbound message from the core onto a stored message row. */
export function toStoredMessage(userId: number, channel: Channel, message: OutboundMessage): NewMessage {
  if (message.kind === 'text') {
    return { userId, channel, direction: 'out', kind: 'text', body: message.text };
  }
  return {
    userId,
    channel,
    direction: 'out',
    kind: 'image',
    body: message.caption,
    mediaUrl: message.mediaUrl,
    linkUrl: message.linkUrl ?? null,
  };
}

/** Read a string field from a parsed form body. */
export function formField(body: unknown, name: string): string {
  if (body && typeof body === 'object' && name in body) {
    const value = (body as Record<string, unknown>)[name];
    return typeof value === 'string' ? value : '';
  }
  return '';
}
