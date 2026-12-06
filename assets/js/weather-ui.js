/* Progressive enhancement of the local forecast, with native controls. */
(() => {
  'use strict';
  const weather = window.AdagoWeather;
  const copies = window.AdagoWeatherCopy;
  if (!weather || !copies) return;

  const paths = {
    sun: 'M12 1.8v2.5m0 15.4v2.5M1.8 12h2.5m15.4 0h2.5M4.8 4.8l1.8 1.8m10.8 10.8 1.8 1.8m0-14.4-1.8 1.8M6.6 17.4l-1.8 1.8M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0Z',
    cloud: 'M6.3 17.8a4.4 4.4 0 1 1 1.1-8.6 6.1 6.1 0 0 1 11.6 1.4 3.7 3.7 0 0 1-.7 7.3H6.3Z',
    drops: 'M7 17.3l-1.1 2.4m5.9-2.4-1.1 2.4m5.9-2.4-1.1 2.4',
    lowCloud: 'M6.2 14a3.7 3.7 0 0 1 .8-7.3 5.2 5.2 0 0 1 9.9 1.2 3.2 3.2 0 1 1 .1 6.3H6.2Z'
  };
  const icons = {
    clear: paths.sun, cloud: paths.cloud, rain: paths.lowCloud + paths.drops,
    mixed: paths.lowCloud + 'M8 17.6l-1.3 2.5m7.2-2.5-1.3 2.5M18.5 2l-.6 2m4.5 1-1.6 1.2',
    storm: paths.lowCloud + 'M12.1 13.8l-3.4 5h3l-1.4 3.2 5.4-6.1h-3l1-2.1',
    snow: paths.lowCloud + 'M7 17.5v3m-1.3-2.3 2.6 1.5m-2.6 0 2.6-1.5m7.1 0v3m-1.3-2.3 2.6 1.5m-2.6 0 2.6-1.5',
    fog: paths.lowCloud + 'M3 17.5h15m-12 3.2h15'
  };

  function element(tag, className, value) {
    const node = document.createElement(tag);
    node.className = className;
    if (value !== undefined) node.textContent = value;
    return node;
  }
  function symbol(kind) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns,'svg');
    for (const [k,v] of Object.entries({viewBox:'0 0 24 24',width:'26',height:'26',fill:'none',stroke:'currentColor','stroke-width':'1.55','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'})) svg.setAttribute(k,v);
    const path = document.createElementNS(ns,'path');
    path.setAttribute('d',icons[kind] || paths.cloud);
    svg.append(path);
    return svg;
  }
  function link(label, href) {
    const a = element('a','wx-link',label);
    a.href = href;
    return a;
  }
  function mount(root) {
    const city = root.dataset.weatherCity;
    const words = copies[document.documentElement.lang];
    if (!words || !words.title[city]) return;
    const group = root.querySelector('.wx-days');
    const tip = root.querySelector('[data-weather-idea]');
    const status = root.querySelector('[data-weather-status]');
    const backup = status.cloneNode(true);
    const language = document.documentElement.lang;
    const chanceLabels = {pl:'Maks. szansa opadów w ciągu godziny', en:'Peak hourly rain chance', de:'Höchste stündliche Niederschlagswahrscheinlichkeit', cs:'Nejvyšší hodinová pravděpodobnost srážek', uk:'Найвища погодинна ймовірність опадів'};
    const locale = words.locale;
    const format = options => new Intl.DateTimeFormat(locale,{timeZone:'Europe/Warsaw',...options});
    const shortDate = format({day:'numeric', month:'short'});
    const weekday = format({weekday:'short'});
    const timestamp = format({day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
    const decimal = new Intl.NumberFormat(locale,{maximumFractionDigits:1});
    let lastCheck = 0;
    let selectedDate;
    let lastDay;
    let busy = false;
    group.setAttribute('role','group');
    group.setAttribute('aria-label',words.outlook);
    tip.setAttribute('aria-live','polite');
    tip.setAttribute('aria-atomic','true');
    function showIdea(day) {
      const plan = words.pick(city,day.kind);
      const links = element('div','wx-links');
      links.append(link(plan.linkLabel,plan.href));
      if (plan.routeHref) links.append(link(plan.routeLabel,plan.routeHref));
      tip.replaceChildren(element('p','wx-idea-label',words.idea),element('h3','wx-idea-title',plan.title),element('p','wx-idea-copy',plan.text),links);
      tip.hidden = false;
    }
    function render(record) {
      const now = new Date();
      const today = weather.localDateHour(now).date;
      lastDay=today;
      const tomorrow = new Date(Date.parse(today+'T12:00:00Z')+86400000).toISOString().slice(0,10);
      let selected = Math.max(0,record.days.findIndex(day=>day.date===selectedDate));
      const buttons = [];
      function select(i) {
        selected = i;
        selectedDate = record.days[i].date;
        buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
        showIdea(record.days[i]);
      }
      record.days.forEach((day,i)=>{
        const localNoon = new Date(day.date+'T12:00:00Z');
        const label = day.date===today ? words.today : day.date===tomorrow ? words.tomorrow : weekday.format(localNoon);
        const b = element('button','wx-day');
        b.type='button';
        b.dataset.weatherDay=String(i);
        const head = element('span','wx-day-head');
        head.append(element('strong','wx-relative',label),element('span','wx-date',shortDate.format(localNoon)));
        const line = element('span','wx-measure');
        line.append(symbol(day.kind),element('b','wx-maximum',day.high+'°'),element('span','wx-minimum',day.low+'°'));
        const condition = words.conditions[day.kind];
        b.setAttribute('aria-label',[label,shortDate.format(localNoon),condition,words.high+' '+day.high+' °C',words.low+' '+day.low+' °C'].join(', '));
        b.append(head,line,element('span','wx-kind',condition));
        b.addEventListener('click',()=>select(i));
        buttons.push(b);
      });
      group.replaceChildren(...buttons);
      select(selected);
      root.dataset.weatherReady = 'true';
      // Show the forecast issue time. "Today" only covers the hours supplied by the provider.
      const last = element('time','',timestamp.format(new Date(record.updatedAt)));
      last.dateTime = record.updatedAt;
      function updateStatus(i) {
        const d = record.days[i];
        status.replaceChildren();
        const measures = [];
        if (d.precipMm !== null) measures.push(words.rain+' '+decimal.format(d.precipMm)+' mm');
        if (Number.isFinite(d.precipChance)) measures.push(chanceLabels[language]+' '+d.precipChance+'%');
        if (measures.length) status.append(element('span','wx-amount',measures.join(' · ')));
        const issue = element('span','wx-issued',words.updated+' ');
        issue.append(last);
        status.append(issue);
      }
      buttons.forEach((b,i)=>b.addEventListener('click',()=>updateStatus(i)));
      updateStatus(selected);
    }
    async function refresh() {
      if (busy) return;
      busy=true;
      lastCheck=Date.now();
      if (!group.childElementCount) status.textContent=words.loading;
      try {render(await weather.load(city));}
      catch (_) {
        delete root.dataset.weatherReady;
        group.replaceChildren();
        tip.replaceChildren();
        tip.hidden=true;
        const retry=element('button','wx-retry',words.retry);
        retry.type='button';
        retry.addEventListener('click',refresh);
        const a=backup.querySelector('a');
        status.replaceChildren(document.createTextNode(words.unavailable+' '),retry);
        if (a) status.append(a.cloneNode(true));
      } finally {busy=false;}
    }
    if ('IntersectionObserver' in window) {
      const observer=new IntersectionObserver(entries=>{
        if (entries.some(e=>e.isIntersecting)) {
          observer.disconnect();
          refresh();
        }
      },{rootMargin:'250px'});
      observer.observe(root);
    } else refresh();
    function refreshWhenVisible() {
      if (lastCheck && !document.hidden && (Date.now()-lastCheck>=3*3600000 || (lastDay && Date.now()-lastCheck>60000 && lastDay!==weather.localDateHour(Date.now()).date))) {
        const box=root.getBoundingClientRect();
        if (box.top<window.innerHeight+250 && box.bottom> -250) refresh();
      }
    }
    document.addEventListener('visibilitychange',refreshWhenVisible);
    window.addEventListener('scroll',refreshWhenVisible,{passive:true});
    window.setInterval(refreshWhenVisible,300000);
  }
  document.querySelectorAll('[data-weather-city]').forEach(mount);
})();
