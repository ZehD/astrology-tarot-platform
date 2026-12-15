/** Shared HTML helpers for the server-rendered pages. */

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export type NavKey = 'home' | 'chat' | 'sim' | 'tarot';

const NAV: [NavKey, string, string][] = [
  ['home', '/', 'Home'],
  ['chat', '/chat', 'Web chat'],
  ['sim', '/sim', 'WhatsApp simulator'],
  ['tarot', '/tarot', 'Tarot by seed'],
];

export function layout(options: { title: string; body: string; active?: NavKey; bodyClass?: string }): string {
  const nav = NAV.map(
    ([key, href, label]) => `<a href="${href}"${options.active === key ? ' class="active" aria-current="page"' : ''}>${label}</a>`,
  ).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(options.title)} · Astrology &amp; Tarot</title>
<link rel="stylesheet" href="/static/style.css">
</head>
<body${options.bodyClass ? ` class="${options.bodyClass}"` : ''}>
<header class="site-header">
  <a class="brand" href="/">Astrology &amp; Tarot</a>
  <nav>${nav}</nav>
</header>
<main>
${options.body}
</main>
<footer class="site-footer">Rule-based readings from a fixed content library. Low-precision positions: see the README for known limitations.</footer>
<script>
// Progressive enhancement only: every page works without it.
document.querySelectorAll('.thread').forEach(function (t) { t.scrollTop = t.scrollHeight; });
document.querySelectorAll('time[datetime]').forEach(function (el) {
  var d = new Date(el.getAttribute('datetime'));
  if (!isNaN(d.getTime())) el.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
});
</script>
</body>
</html>`;
}

/** HH:MM in UTC; the page script swaps in the viewer's local time. */
export function formatTime(iso: string): string {
  return `${iso.slice(11, 16)} UTC`;
}
