const api = 'https://api.tickettailor.com/v1/events';
const pageSize = 100;
const maxPages = 10;
const ticketHosts = ['www.tickettailor.com', 'tickettailor.com', 'buytickets.at', 'www.buytickets.at'];

function json(payload, status = 200) {
  return Response.json(payload, {
    status,
    headers: {
      'Cache-Control': status === 200 ? 'public, max-age=0, s-maxage=120' : 'no-store',
    },
  });
}

function publicUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function unix(time) {
  if (Number.isFinite(time?.unix) && time.unix > 0) return time.unix;
  return typeof time?.iso === 'string' ? Date.parse(time.iso) / 1000 : NaN;
}

function publicEvents(events, now) {
  const upcoming = [];
  for (const event of events) {
    if (!event || event.status !== 'published' || event.access_code) continue;
    if (![false, 'false'].includes(event.hidden) || ![false, 'false'].includes(event.private)) continue;

    const start = unix(event.start);
    const end = unix(event.end);
    if (!Number.isFinite(start) || (Number.isFinite(end) ? end : start) < now) continue;

    const name = typeof event.name === 'string' ? event.name.trim() : '';
    const day = event.start?.date;
    const date = typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)
      ? day : new Date(start * 1000).toISOString().slice(0, 10);
    const link = publicUrl(event.url);
    if (!name || !link || !ticketHosts.includes(link.host)) continue;
    link.search = '';
    link.hash = '';

    upcoming.push({
      start,
      series: event.event_series_id || event.id || link.href,
      card: {
        name,
        date,
        venue: [true, 'true'].includes(event.online_event) ? 'Online'
          : typeof event.venue?.name === 'string' ? event.venue.name.trim() : '',
        url: link.href,
        image: (publicUrl(event.images?.thumbnail) || publicUrl(event.images?.header))?.href || null,
      },
    });
  }

  upcoming.sort((a, b) => a.start - b.start);
  const seen = new Set();
  const cards = [];
  for (const event of upcoming) {
    if (seen.has(event.series)) continue;
    seen.add(event.series);
    cards.push(event.card);
    if (cards.length === 5) break;
  }
  return cards;
}

export default async function events(request) {
  if (request.method !== 'GET') {
    return new Response(null, { status: 405, headers: { Allow: 'GET' } });
  }

  const key = process.env.TICKET_TAILOR_API_KEY?.trim();
  if (!key) return json({ error: 'Ticket Tailor API key is missing from the deployment.' }, 503);

  const now = Math.floor(Date.now() / 1000);
  const signal = AbortSignal.timeout(8000);
  const headers = {
    Accept: 'application/json',
    Authorization: 'Basic ' + Buffer.from(key, 'utf8').toString('base64'),
  };
  const rows = [];
  let cursor;

  try {
    for (let page = 0; page < maxPages; page++) {
      const url = new URL(api);
      url.searchParams.set('end_at.gte', String(now));
      url.searchParams.set('limit', String(pageSize));
      if (cursor) url.searchParams.set('starting_after', cursor);

      const response = await fetch(url, { headers, signal, redirect: 'error' });
      if (response.status === 401 || response.status === 403) {
        return json({ error: 'Ticket Tailor rejected the key or its event permissions.' }, 502);
      }
      if (!response.ok) return json({ error: 'Ticket Tailor is temporarily unavailable.' }, 502);

      const result = await response.json();
      if (!Array.isArray(result?.data)) return json({ error: 'Unexpected Ticket Tailor response.' }, 502);
      rows.push(...result.data);
      if (result.data.length < pageSize) return json({ events: publicEvents(rows, now) });
      const lastId = result.data.at(-1)?.id;
      if (typeof lastId !== 'string' || lastId === cursor) break;
      cursor = lastId;
    }
    return json({ error: 'Unable to finish reading the Ticket Tailor event list.' }, 502);
  } catch {
    return json({ error: 'Unable to load Ticket Tailor events.' }, 502);
  }
}
