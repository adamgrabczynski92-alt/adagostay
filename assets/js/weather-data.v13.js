/* Locationforecast data © MET Norway, CC BY 4.0. Hourly values grouped by Polish calendar day. */
(() => {
  'use strict';
  const cities = new Set(['szczawno-zdroj', 'walbrzych']);
  const formatter = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'});
  const hourMs = 3600000;
  const pending = new Map();

  function localDateHour(time) {
    const values = Object.fromEntries(formatter.formatToParts(time).map(({type,value}) => [type,value]));
    return {date: values.year + '-' + values.month + '-' + values.day, hour: Number(values.hour)};
  }

  function condition(rows) {
    const daytime = rows.filter(r => r.hour >= 8 && r.hour < 19);
    const visit = daytime.length ? daytime : rows;
    const count = regex => visit.filter(r => regex.test(r.symbol)).length;
    if (rows.some(r => r.symbol.includes('thunder'))) return 'storm';
    if (count(/snow|sleet/)) return 'snow';
    const wet = count(/rain|drizzle/);
    if (wet) return wet >= visit.length / 2 ? 'rain' : 'mixed';
    if (count(/fog/) > visit.length / 3) return 'fog';
    if (count(/clearsky|fair|partlycloudy/) >= visit.length / 2) return 'clear';
    return 'cloud';
  }

  function readRows(payload) {
    const series = payload?.properties?.timeseries;
    const issued = Date.parse(payload?.properties?.meta?.updated_at);
    if (!Array.isArray(series) || !Number.isFinite(issued) || Math.abs(Date.now()-issued)>24*hourMs) throw Error('Forecast unavailable');
    const rows = [];
    for (const point of series) {
      const time = Date.parse(point.time);
      const data = point.data;
      const temperature = data?.instant?.details?.air_temperature;
      const period = data?.next_1_hours || data?.next_6_hours;
      if (!Number.isFinite(time) || !Number.isFinite(temperature) || !period?.summary?.symbol_code) continue;
      const now = localDateHour(time);
      rows.push({...now, temperature, symbol: period.summary.symbol_code, mm: data.next_1_hours?.details?.precipitation_amount ?? null,
        chance: data.next_1_hours?.details?.probability_of_precipitation ?? null});
    }
    return {rows, updatedAt: new Date(issued).toISOString()};
  }

  function group(record) {
    const today = localDateHour(Date.now()).date;
    const dates = [...new Set(record.rows.map(x => x.date))].filter(date => date >= today).sort().slice(0,3);
    if (dates.length !== 3) throw Error('Incomplete forecast');
    const days = dates.map(date => {
      const rows = record.rows.filter(r => r.date === date);
      const temps = rows.map(r => r.temperature);
      const probability = rows.map(r => r.chance).filter(Number.isFinite);
      return {date, low: Math.round(Math.min(...temps)), high: Math.round(Math.max(...temps)), kind: condition(rows),
        precipMm: rows.every(r => Number.isFinite(r.mm)) ? Math.round(rows.reduce((sum,r) => sum+r.mm,0)*10)/10 : null,
        precipChance: probability.length === rows.length ? Math.round(Math.max(...probability)) : null};
    });
    return {days, updatedAt: record.updatedAt};
  }

  async function loadCity(city) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch('/api/weather/' + city, {
        signal: controller.signal,
        mode: 'same-origin',
        credentials: 'omit',
        cache: 'no-store',
        redirect: 'error',
        referrerPolicy: 'no-referrer'
      });
      if (!response.ok) throw Error('Forecast HTTP ' + response.status);
      return group(readRows(await response.json()));
    } finally {clearTimeout(timeout);}
  }

  function load(city) {
    if (!cities.has(city)) return Promise.reject(Error('Unknown forecast city'));
    if (!pending.has(city)) pending.set(city,loadCity(city).finally(() => pending.delete(city)));
    return pending.get(city);
  }
  window.AdagoWeather = {load,localDateHour};
})();
