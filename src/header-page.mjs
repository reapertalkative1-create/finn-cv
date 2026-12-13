/* Include the permanent header before sending HTML; no client-side artwork loader. */
const parts = [
  ['<!--NH103_LOGO-->', '/assets/noel-header/header-logo.html', '<span class="nh103-brand-fallback">FINNIE HR</span>'],
  ['<!--NH103_SCENE-->', '/assets/noel-header/header-scene.html', '']
];

export async function renderHeaderPage(response, assets, url) {
  if (!response.ok) return response;
  let html = await response.text();
  if (!parts.every(([marker]) => html.includes(marker))) {
    return new Response(html, {status: response.status, headers: response.headers});
  }
  const artwork = await Promise.all(parts.map(async ([, path, fallback]) => {
    try {
      const part = await assets.fetch(new Request(new URL(path, url)));
      if (!part.ok) throw Error('Missing header asset: ' + path);
      const svg = await part.text();
      if (!svg.startsWith('<svg') || !svg.trimEnd().endsWith('</svg>')) throw Error('Invalid header asset: ' + path);
      return svg;
    } catch (error) {
      console.warn('FINNIE static header:', error.message);
      return fallback;
    }
  }));
  for (let i = 0; i < parts.length; i++) {
    html = html.replace(parts[i][0], () => artwork[i]);
  }
  const headers = new Headers(response.headers);
  for (const name of ['content-length', 'content-encoding', 'etag', 'last-modified']) headers.delete(name);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  return new Response(html, {status: response.status, headers});
}
