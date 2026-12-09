const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Range',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Expose-Headers': 'Content-Range, Accept-Ranges',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
};

function relayPlaylist(playlist, gateway, origin) {
  const lines = playlist.split(/\r?\n/);
  if (lines[0] !== '#EXTM3U') throw new Error('Invalid gateway playlist');
  return lines.map(line => {
    const value = line.trim();
    if (!value || value.startsWith('#')) return line;
    const stream = new URL(value, gateway);
    if (stream.origin !== gateway.origin || !stream.pathname.startsWith('/hls/')) {
      throw new Error('Unexpected gateway playlist URL');
    }
    return origin + stream.pathname + stream.search;
  }).join('\n');
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const playlist = url.pathname === '/playlist.m3u';
    if (!playlist && !url.pathname.startsWith('/hls/')) return env.ASSETS.fetch(request);
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers});
    if (!['GET', 'HEAD'].includes(request.method)) {
      return new Response('Method not allowed', {status: 405, headers});
    }
    const head = request.method === 'HEAD';

    try {
      const gateway = new URL(env.GATEWAY_ORIGIN);
      if (gateway.protocol !== 'https:' || gateway.href !== gateway.origin + '/' ||
          gateway.origin === url.origin || gateway.hostname === 'your-tfms-gateway.pages.dev') {
        return new Response(head ? null : 'Set GATEWAY_ORIGIN to the HTTPS address of your TFMS gateway.', {
          status: 503, headers
        });
      }

      const target = new URL(gateway);
      target.pathname = url.pathname;
      target.search = url.search;
      const outgoing = new Headers();
      const range = request.headers.get('Range');
      if (range && !playlist) outgoing.set('Range', range);
      const response = await fetch(target, {
        method: request.method,
        headers: outgoing,
        redirect: 'manual',
        signal: AbortSignal.timeout(25000)
      });
      if (!response.ok) {
        await response.body?.cancel();
        const status = response.status >= 400 ? response.status : 502;
        const errorHeaders = new Headers(headers);
        const contentRange = response.headers.get('Content-Range');
        if (status === 416 && contentRange) errorHeaders.set('Content-Range', contentRange);
        return new Response(head ? null : 'Gateway returned HTTP ' + status, {status, headers: errorHeaders});
      }

      const relayedHeaders = new Headers(headers);
      for (const name of ['Content-Type', 'Content-Disposition', 'Content-Range', 'Accept-Ranges']) {
        const value = response.headers.get(name);
        if (value) relayedHeaders.set(name, value);
      }
      let body = head ? null : response.body;
      if (playlist && !head) body = relayPlaylist(await response.text(), gateway, url.origin);
      return new Response(body, {status: response.status, headers: relayedHeaders});
    } catch {
      return new Response(head ? null : 'TFMS gateway unavailable', {status: 502, headers});
    }
  }
};
