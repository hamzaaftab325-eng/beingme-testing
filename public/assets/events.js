(() => {
  'use strict';
  const list = document.querySelector('#live-event-cards');
  const status = document.querySelector('#live-event-status');
  const template = document.querySelector('#live-event-template');
  if (!list || !status || !template) return;

  const dateFormat = new Intl.DateTimeFormat('en-CA', {
    weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC',
  });
  const monthFormat = new Intl.DateTimeFormat('en-CA', { month: 'short', timeZone: 'UTC' });

  function makeCard(event) {
    if (!event?.name || !event.url) return null;
    const date = new Date(event.date + 'T00:00:00Z');
    if (Number.isNaN(date.getTime())) return null;
    const card = template.content.firstElementChild.cloneNode(true);
    card.querySelector('h3').textContent = event.name;
    card.querySelector('.upcoming-card__day').textContent = date.getUTCDate();
    card.querySelector('.upcoming-card__month').textContent = monthFormat.format(date).replace('.', '').toUpperCase();
    const dateLabel = card.querySelector('time');
    dateLabel.dateTime = event.date;
    dateLabel.textContent = dateFormat.format(date);
    card.querySelector('[data-venue]').textContent = event.venue ? event.venue + ' · ' : '';
    const link = card.querySelector('.upcoming-card__link');
    link.href = event.url;
    link.setAttribute('aria-label', event.name + ' — event details');

    const poster = card.querySelector('img');
    if (event.image) {
      const fallback = poster.getAttribute('src');
      poster.addEventListener('error', () => { poster.src = fallback; }, { once: true });
      poster.src = event.image;
    }
    return card;
  }

  async function loadEvents() {
    status.textContent = "Loading upcoming events…";
    try {
      const response = await fetch('/api/events', { signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error('Event feed unavailable');
      const result = await response.json();
      if (!Array.isArray(result.events)) throw new Error('Invalid event feed');
      const cards = result.events.map(makeCard).filter(Boolean);
      if (!cards.length) {
        status.textContent = 'No upcoming events are listed right now. Check the box office for updates.';
        return;
      }
      list.replaceChildren(...cards);
      status.hidden = true;
      list.dispatchEvent(new Event('beingme:events-loaded', { bubbles: true }));
    } catch {
      status.textContent = 'Events could not be loaded. Use View full listing or Open box office to see current events.';
    }
  }

  loadEvents();
})();
