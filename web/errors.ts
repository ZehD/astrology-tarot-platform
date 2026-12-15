import { escapeHtml, layout } from './html.js';

export function notFoundPage(message = 'That page does not exist.'): string {
  return layout({
    title: 'Not found',
    body: `<section><h1>Not found</h1><p>${escapeHtml(message)}</p><p><a href="/">Back to the home page</a></p></section>`,
  });
}
