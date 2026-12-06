// Fixed resort locations. No request parameter or visitor header is sent to MET Norway.
const cities = new Map([
  ['szczawno-zdroj', 'lat=50.803&lon=16.253'],
  ['walbrzych', 'lat=50.772&lon=16.271'],
]);
const hour = 3600000;
const refreshInterval = 3 * hour;
const maxForecastAge = 24 * hour;

function freshForecast(forecast, now) {
  const age = now - Date.parse(forecast?.properties?.meta?.updated_at);
  return age >= -5 * 60000 && age < maxForecastAge &&
    Array.isArray(forecast?.properties?.timeseries) && forecast.properties.timeseries.length > 0;
}

function reply(method, data, status, extraHeaders = {}) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex',
    ...extraHeaders,
  };
  return new Response(method === 'HEAD' ? null : JSON.stringify(data), {status, headers});
}

function retryTime(response, now) {
  const value = response.headers.get('Retry-After');
  const requested = /^\d+$/.test(value || '') ? now + Number(value) * 1000 : Date.parse(value);
  const pause = response.status === 403 || response.status === 429 ? refreshInterval : 15 * 60000;
  return Math.max(now + pause, Number.isFinite(requested) ? requested : 0);
}

async function refresh(coordinates, previous, now) {
  const headers = new Headers({
    Accept: 'application/json',
    'User-Agent': 'AdagoStayWeather/1.0 (+https://adagostay.pl/)',
  });
  const usable = freshForecast(previous?.forecast, now);
  if (usable && previous.lastModified) headers.set('If-Modified-Since', previous.lastModified);

  try {
    // Construct an independent server request. In particular do not clone request.headers
    // or forward browser IP, cookies, user agent, Origin or Referer.
    const upstream = await fetch('https://api.met.no/weatherapi/locationforecast/2.0/complete?' + coordinates, {
      headers, redirect: 'manual', signal: AbortSignal.timeout(7000),
    });
    const expires = Date.parse(upstream.headers.get('Expires'));
    const nextCheck = Math.max(now + refreshInterval, Number.isFinite(expires) ? expires : 0);
    if (upstream.status === 304 && usable) return {...previous, nextCheck};
    if (!upstream.ok) return {retryAt: retryTime(upstream, now)};
    if (upstream.status === 203) console.warn('MET Norway reports a deprecated Locationforecast endpoint.');
    const forecast = await upstream.json();
    if (!freshForecast(forecast, now)) return {retryAt: now + 15 * 60000};
    return {forecast, lastModified: upstream.headers.get('Last-Modified'), nextCheck};
  } catch {
    return {retryAt: now + 15 * 60000};
  }
}

async function readEntry(cache, key) {
  try {
    const response = await cache?.match(key);
    return response ? await response.json() : null;
  } catch {
    return null;
  }
}

async function storeEntry(cache, key, value, ttlMs) {
  if (!cache) return;
  const ttl = Math.max(1, Math.ceil(ttlMs / 1000));
  const stored = Response.json(value, {headers: {'Cache-Control': 'public, max-age=' + ttl}});
  try {
    await cache.put(key, stored);
  } catch {
    // Serve retrieved data even when the shared edge cache is temporarily unavailable.
  }
}

export async function onRequest({request, params}) {
  const method = request.method;
  if (method !== 'GET' && method !== 'HEAD') return reply(method, {error: 'Method not allowed'}, 405, {Allow: 'GET, HEAD'});
  const city = params.city;
  if (!cities.has(city)) return reply(method, {error: 'Unknown city'}, 404);

  const now = Date.now();
  // Only the deployment host and one of two city names determine the shared edge keys.
  const key = new Request(new URL('/api/weather/' + city, request.url));
  const cooldownKey = new Request(key.url + '?upstream-cooldown');
  const cache = await caches.open('adago-weather-v13').catch(() => null);
  let entry = await readEntry(cache, key);
  let nextCheck = entry?.nextCheck || 0;

  if (now >= nextCheck) {
    const cooldown = await readEntry(cache, cooldownKey);
    nextCheck = cooldown?.retryAt || 0;
    if (now >= nextCheck) {
      const result = await refresh(cities.get(city), entry, now);
      // A delayed failed request must never replace a newer good forecast from a parallel request.
      if (result.retryAt) {
        nextCheck = result.retryAt;
        await storeEntry(cache, cooldownKey, result, nextCheck - now);
        entry = await readEntry(cache, key) || entry;
      } else {
        const latest = await readEntry(cache, key);
        if (Date.parse(latest?.forecast?.properties?.meta?.updated_at) > Date.parse(result.forecast.properties.meta.updated_at)) {
          entry = latest;
        } else {
          entry = result;
          await storeEntry(cache, key, entry, Math.max(maxForecastAge, entry.nextCheck - now));
        }
        nextCheck = entry.nextCheck;
      }
    }
  }

  if (!freshForecast(entry?.forecast, now)) {
    const delay = Math.max(1, Math.ceil((nextCheck - now) / 1000));
    return reply(method, {error: 'Forecast temporarily unavailable'}, 503, {'Retry-After': String(delay)});
  }
  return reply(method, entry.forecast, 200);
}
