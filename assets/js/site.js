// Progressive enhancement only: the page works without this file.
(() => {
  const D = JSON.parse(document.getElementById('site-data').textContent);
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  /* ---------- open now (America/New_York), closed Tuesday ---------- */
  const fmt = (m) => { const h = Math.floor(m / 60) % 24, mm = m % 60; return `${h % 12 || 12}${mm ? ':' + String(mm).padStart(2, '0') : ''} ${h >= 12 ? 'pm' : 'am'}`; };
  const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  function nowNY() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).map((x) => [x.type, x.value]));
    return { d: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), m: (+p.hour % 24) * 60 + +p.minute };
  }
  const next = (d) => { for (let i = 1; i <= 7; i++) { const h = D.hours[(d + i) % 7]; if (h.open) return [i, h]; } };
  function status() {
    const { d, m } = nowNY();
    const h = D.hours[d];
    if (h.open) {
      const open = toMin(h.open), close = toMin(h.close);
      if (m >= open && m < close - 30) return ['open', 'Open now', `until ${fmt(close)}`];
      if (m >= close - 30 && m < close) return ['closing', 'Closing soon', `at ${fmt(close)}`];
      if (m < open) return ['soon', 'Opens today', `at ${fmt(open)}`];
    }
    const [i, n] = next(d);
    const when = i === 1 ? 'tomorrow' : DAY[(d + i) % 7];
    return ['closed', h.open ? 'Closed now' : 'Closed today', `opens ${when} at ${fmt(toMin(n.open))}`];
  }
  function paint() {
    const [state, main, sub] = status();
    $$('[data-status]').forEach((el) => { el.dataset.state = state; $('.s-main', el).textContent = main; $('.s-sub', el).textContent = sub; });
    const d = nowNY().d;
    $$('.hours tr').forEach((tr) => {
      const on = +tr.dataset.day === d;
      tr.classList.toggle('today', on);
      on ? tr.setAttribute('aria-current', 'date') : tr.removeAttribute('aria-current');
    });
  }
  paint(); setInterval(paint, 60000);

  /* ---------- header: shadow once scrolled ---------- */
  let ticking = false;
  const sc = () => { root.classList.toggle('scrolled', scrollY > 8); ticking = false; };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(sc); } }, { passive: true }); sc();

  /* ---------- pitch notes (?notes=1) ---------- */
  if (root.classList.contains('notes-on')) {
    let pop;
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.pn');
      if (!b) { pop?.remove(); pop = null; return; }
      e.preventDefault(); e.stopPropagation();
      if (pop && pop.dataset.for === b.dataset.note) { pop.remove(); pop = null; return; }
      const n = D.notes[b.dataset.note];
      pop?.remove();
      pop = document.createElement('div'); pop.className = 'note-pop'; pop.setAttribute('role', 'status'); pop.dataset.for = b.dataset.note;
      pop.innerHTML = '<b></b><span></span>'; pop.firstChild.textContent = `${n.n}. ${n.title}`; pop.lastChild.textContent = n.text;
      document.body.append(pop);
    }, true);
    $('.notes-off')?.addEventListener('click', () => { root.classList.remove('notes-on'); pop?.remove(); });
  }

  /* ---------- menu: search + chips ---------- */
  const menu = $('#menu-body');
  if (menu) {
    const q = $('#menu-q'), rows = $$('.mi', menu), cats = $$('.mcat', menu), out = $('#menu-result'), empty = $('#menu-empty');
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9$. ]/g, ' ');
    const run = () => {
      const terms = norm(q.value).split(/\s+/).filter(Boolean);
      let n = 0;
      rows.forEach((r) => { const ok = terms.every((w) => r.dataset.s.includes(w)); r.hidden = !ok; if (ok) n++; });
      cats.forEach((c) => { c.hidden = !$$('.mi', c).some((r) => !r.hidden); });
      out.textContent = terms.length ? `${n} of ${rows.length} items match “${q.value.trim()}”` : '';
      empty.classList.toggle('show', n === 0);
    };
    rows.forEach((r) => { const c = r.closest('.mcat'); r.dataset.s = norm(`${r.textContent} ${$('.mcat-h', c).textContent}`); });
    let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 120); });
    const tog = $('.s-toggle'), tool = $('#menu .tool');
    tog?.addEventListener('click', () => {
      const open = !tool.classList.contains('searching');
      tool.classList.toggle('searching', open); tog.setAttribute('aria-expanded', open);
      if (open) q.focus(); else if (q.value) { q.value = ''; run(); }
    });
    q.closest('form').addEventListener('submit', (e) => { e.preventDefault(); run(); q.blur(); });
    $('#menu-reset')?.addEventListener('click', () => { q.value = ''; run(); q.focus(); });
    const chips = $$('.chip'), rail = $('.chips');
    chips.forEach((a) => a.addEventListener('click', () => { if (q.value) { q.value = ''; run(); } }));
    const mark = (id) => chips.forEach((c) => {
      const hit = c.hash === '#' + id;
      c.classList.toggle('on', hit);
      if (hit) { c.setAttribute('aria-current', 'true'); rail.scrollTo({ left: c.offsetLeft - rail.clientWidth / 2 + c.clientWidth / 2, behavior: calm ? 'auto' : 'smooth' }); } else c.removeAttribute('aria-current');
    });
    const io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && mark(e.target.id)), { rootMargin: '-35% 0px -55% 0px' });
    cats.forEach((c) => io.observe(c));
  }

  /* ---------- click-to-load map ---------- */
  $('[data-map-load]')?.addEventListener('click', (e) => {
    e.preventDefault();
    const card = $('[data-map]');
    if (card.classList.contains('loaded')) return;
    const f = document.createElement('iframe');
    f.src = D.mapEmbed; f.title = D.mapTitle; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    card.classList.add('loaded'); card.prepend(f);
  });
})();
