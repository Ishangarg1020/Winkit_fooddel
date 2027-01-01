async function extractOgImage(pageUrl) {
  try {
    // prefer global fetch (Node 18+); if not available, try dynamic require
    let fetchFn = globalThis.fetch;
    if (!fetchFn) {
      try {
        // eslint-disable-next-line global-require
        fetchFn = require('node-fetch');
      } catch (e) {
        return null;
      }
    }

    const res = await fetchFn(pageUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    const contentType = res.headers && (res.headers.get ? res.headers.get('content-type') : res.headers['content-type']) || '';
    if (contentType && contentType.startsWith && contentType.startsWith('image/')) return pageUrl;
    const html = await res.text();

    // Try to find og:image via regex
    const ogMatch = html.match(/<meta[^>]+property=["']og:image["'][^>]*content=["']([^"']+)["'][^>]*>/i) || html.match(/<meta[^>]+name=["']og:image["'][^>]*content=["']([^"']+)["'][^>]*>/i);
    if (ogMatch && ogMatch[1]) {
      try { return new URL(ogMatch[1], pageUrl).toString(); } catch (_) { return ogMatch[1]; }
    }

    // Fallback: first <img src="...">
    const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["'][^>]*>/i);
    if (imgMatch && imgMatch[1]) {
      try { return new URL(imgMatch[1], pageUrl).toString(); } catch (_) { return imgMatch[1]; }
    }
  } catch (err) {
    return null;
  }
  return null;
}

module.exports = { extractOgImage };
