// Mobile menu
const menuBtn = document.querySelector('.menu-btn');
const nav = document.querySelector('.nav');
menuBtn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.textContent = open ? 'Close' : 'Menu';
});

// Next weekly gathering: every Friday until March 26, 2027
document.querySelectorAll('[data-next-friday]').forEach(el => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + (5 - d.getDay() + 7) % 7);
  if (d <= new Date(2027, 2, 26)) {
    el.textContent = 'Next gathering: ' + d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  }
});

// Copy the Zelle number
document.querySelectorAll('[data-copy]').forEach(btn => {
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
      btn.textContent = 'Copied';
    } catch {
      btn.textContent = 'Press and hold the number to copy';
    }
    setTimeout(() => { btn.textContent = 'Copy number'; }, 2500);
  });
});

// Contact form: opens the visitor's email app with the message filled in
const form = document.querySelector('#contact-form');
if (form) form.addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(form);
  const body = `${f.get('message')}\n\n${f.get('name')}\n${f.get('email')}`;
  location.href = 'mailto:madinamasjidrosenberg@gmail.com?subject=' +
    encodeURIComponent('Website message from ' + f.get('name')) + '&body=' + encodeURIComponent(body);
});

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Hero slider
const slides = [...document.querySelectorAll('.slide')];
if (slides.length) {
  const dots = [...document.querySelectorAll('[data-go]')];
  const hero = document.querySelector('.hero');
  let at = 0, playing = !calm;
  const show = n => {
    at = (n + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('on', i === at));
    dots.forEach((d, i) => d.setAttribute('aria-current', i === at));
  };
  dots.forEach((d, i) => d.addEventListener('click', () => { playing = false; show(i); }));
  setInterval(() => { if (playing && !document.hidden && !hero.matches(':focus-within')) show(at + 1); }, 8000);
}

// Live prayer times from the masjid's Masjidal timetable
const board = document.querySelector('#times');
if (board || document.querySelector('[data-jumuah]')) {
  const names = { fajr: 'Fajr', sunrise: 'Sunrise', zuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
  const count = document.querySelector('#count');
  // Small drawings showing where the sun is at each prayer
  const horizon = '<path d="M4 34h40M12 40h24"/>';
  const icons = {
    fajr: horizon + '<path d="M16 34a8 8 0 0 1 16 0M24 20v-5M12.500 24.500l-3-3M35.500 24.500l3-3"/>',
    sunrise: horizon + '<path d="M14 34a10 10 0 0 1 20 0M24 19V7M19 12l5-5 5 5M10 23l-3-3M38 23l3-3"/>',
    zuhr: '<circle cx="24" cy="24" r="9"/><path d="M24 9V4M24 44v-5M9 24H4M44 24h-5M13.400 13.400l-3.500-3.500M38.100 38.100l-3.500-3.500M13.400 34.600l-3.500 3.500M38.100 9.900l-3.500 3.500"/>',
    asr: horizon + '<circle cx="28" cy="20" r="7"/><path d="M28 8V5M16 20h-3M43 20h-3M19.500 11.500l-2-2M36.500 11.500l2-2"/>',
    maghrib: horizon + '<path d="M14 34a10 10 0 0 1 20 0M24 7v12M19 14l5 5 5-5M10 23l-3-3M38 23l3-3"/>',
    isha: '<path d="M30 7a17.500 17.500 0 1 0 11 24A14.500 14.500 0 0 1 30 7z"/><path d="M37 11v6M34 14h6M42 20v4M40 22h4"/>'
  };
  const mins = t => {
    const [, h, m, ap] = t.match(/(\d+):(\d+)\s*(AM|PM)/i);
    return (h % 12 + (ap.toUpperCase() === 'PM' ? 12 : 0)) * 60 + +m;
  };
  const nowInRosenberg = () => {
    const [h, m, s] = new Date().toLocaleTimeString('en-GB', { timeZone: 'America/Chicago' }).split(':').map(Number);
    return h * 60 + m + s / 60;
  };
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
  const rest = ms => new Promise(done => setTimeout(done, ms));
  // Ask up to 4 times. If the service is still down, use today's times saved from an earlier visit.
  const getTimes = async () => {
    for (const pause of [0, 2000, 5000, 10000]) {
      await rest(pause);
      try {
        const res = await fetch('https://masjidal.com/api/v1/time?masjid_id=MA5ZGDdr');
        const { data } = await res.json();
        if (!data.salah.fajr || !data.iqama) throw new Error('No times');
        try { localStorage.setItem('prayer-times', JSON.stringify({ day: today(), data })); } catch {}
        return data;
      } catch {}
    }
    const saved = JSON.parse(localStorage.getItem('prayer-times'));
    if (saved && saved.day === today()) return saved.data;
    throw new Error('Prayer times unavailable');
  };
  let shownDay = '';
  const load = async () => {
    try {
      const data = await getTimes();
      shownDay = today();
      if (board) board.replaceChildren(...Object.keys(names).map(k => {
        const li = document.createElement('li');
        li.dataset.k = k;
        const add = (tag, text) => { const e = document.createElement(tag); e.textContent = text; li.append(e); };
        li.innerHTML = `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[k]}</svg>`;
        add('h3', names[k]);
        add('b', data.salah[k]);
        add('span', data.iqama[k] ? 'Iqamah ' + data.iqama[k] : '');
        return li;
      }));
      const [y, mo, d] = data.hijri.split('-');
      document.querySelectorAll('[data-hijri]').forEach(e => { e.textContent = `${d} ${mo} ${y}`; });
      const jumuah = [...document.querySelectorAll('[data-jumuah]')];
      jumuah.forEach(b => {
        const live = data.iqama['jummah' + b.dataset.jumuah];
        if (live) b.textContent = live;
      });
      const tick = () => {
        // Date of the coming Friday, in Rosenberg time
        const day = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Chicago' }));
        const wait = (5 - day.getDay() + 7) % 7;
        day.setDate(day.getDate() + wait);
        const date = day.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
        document.querySelector('#friday').textContent = wait ? date : 'Today, ' + date;
        const coming = wait ? null : jumuah.find(b => mins(b.textContent) > nowInRosenberg());
        jumuah.forEach(b => b.parentElement.classList.toggle('now', b === coming));
        if (!board) return;
        const now = nowInRosenberg();
        const keys = Object.keys(names).filter(k => k !== 'sunrise');
        const next = keys.find(k => mins(data.salah[k]) > now) || 'fajr';
        let left = mins(data.salah[next]) - now;
        if (left < 0) left += 1440;
        const total = Math.ceil(left);
        const h = Math.floor(total / 60), m = total % 60;
        count.textContent = `${names[next]} begins in ${h ? h + ' hr ' : ''}${m} min`;
        [...board.children].forEach(li => li.classList.toggle('now', li.dataset.k === next));
      };
      tick();
      clearInterval(load.timer);
      load.timer = setInterval(tick, 10000);
    } catch {
      if (count) count.textContent = 'Prayer times could not load. Please call +1 713-363-4786.';
    }
  };
  load();
  setInterval(load, 3600000);
  // Refresh straight after midnight, and when someone returns to an old tab
  const newDay = () => { if (shownDay && shownDay !== today()) { shownDay = ''; load(); } };
  setInterval(newDay, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) newDay(); });
}

// Gentle reveal while scrolling
if (!calm && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(list => list.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('seen'); io.unobserve(e.target); }
  }), { threshold: 0.08 });
  document.querySelectorAll('.split>*, .focus li, .section .title, .appeal .grid>*, .points>div, .panel').forEach(e => {
    e.classList.add('rv');
    io.observe(e);
  });
}

// Keep the copyright year current
document.querySelectorAll('[data-year]').forEach(e => { e.textContent = new Date().getFullYear(); });

// When the site is opened by double-clicking a file (no web server), folders need index.html added
if (location.protocol === 'file:') {
  document.querySelectorAll('a[href]').forEach(a => {
    const u = new URL(a.href);
    if (u.protocol === 'file:' && u.pathname.endsWith('/')) { u.pathname += 'index.html'; a.href = u.href; }
  });
}

// Page loader: shown on every page change so the screen is never blank
const root = document.documentElement;
const cover = document.querySelector('.page-head>img, .slide.on>img, .slide>img');
const pause = ms => new Promise(done => setTimeout(done, ms));
Promise.all([
  pause(400),
  Promise.race([cover && cover.decode ? cover.decode().catch(() => {}) : null, pause(3000)])
]).then(() => root.classList.remove('loading'));

const pageLink = e => {
  const a = e.target.closest && e.target.closest('a[href]');
  if (!a || a.target === '_blank' || a.hasAttribute('download')) return null;
  const u = new URL(a.href);
  if (u.protocol !== location.protocol || u.host !== location.host) return null;
  if (u.pathname === location.pathname && u.hash) return null; // jump within this page
  return u;
};
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !pageLink(e)) return;
  root.classList.add('leaving');
  setTimeout(() => root.classList.remove('leaving'), 8000); // in case the page never opens
});
// Coming back with the Back button
addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('leaving', 'loading'); });

// Fetch a page as soon as someone points at its link, so it opens faster
const fetched = new Set();
const early = e => {
  const u = pageLink(e);
  if (!u || !u.protocol.startsWith('http') || fetched.has(u.pathname)) return;
  fetched.add(u.pathname);
  const l = document.createElement('link');
  l.rel = 'prefetch';
  l.href = u.pathname;
  document.head.append(l);
};
document.addEventListener('pointerover', early);
document.addEventListener('touchstart', early, { passive: true });
