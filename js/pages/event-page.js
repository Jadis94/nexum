/* Pagina di dettaglio di un evento: evento.html?id=<id> (dati in js/data/events.js) */
window.Nexum.ready(function (NL) {
  const t = NL.t;
  const container = document.getElementById('event-detail');
  const id = new URLSearchParams(location.search).get('id');
  const event = NL.events.find(e => e.id === id);

  if (!event) {
    document.title = t('notFoundTitle') + ' – NEXUM Relazioni e Competenze';
    container.innerHTML = `
      <div class="container">
        <h1>${t('notFoundTitle')}</h1>
        <p>${t('notFoundText')}</p>
        <a class="btn btn-primary" href="../index.html#eventi">${t('toEvents')}</a>
      </div>`;
    return;
  }

  const past = NL.isPast(event);
  document.title = `${event.title} – NEXUM Relazioni e Competenze`;

  const facts = event.facts.map(f => `
    <div>
      <dt>${f.label}</dt>
      <dd>${f.value}${f.url ? ` <a href="${f.url}" target="_blank" rel="noopener noreferrer">${f.urlLabel || f.url}</a>` : ''}</dd>
    </div>`).join('');

  const recap = past && event.recap ? `<h2>${t('recap')}</h2>${event.recap.map(p => `<p>${p}</p>`).join('')}` : '';
  const gallery = past && event.gallery && event.gallery.length
    ? `<h2>${t('gallery')}</h2><div class="event-gallery">${event.gallery.map((src, i) => `<button type="button" class="event-photo" data-src="${NL.url(src)}"><img src="${NL.url(src)}" alt="${event.title} – ${i + 1}/${event.gallery.length}" loading="lazy"></button>`).join('')}</div>` : '';
  const slides = past && event.slides && event.slides.length
    ? `<h2>${t('slides')}</h2><ul class="event-slides">${event.slides.map(s => `<li><a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.label}</a></li>`).join('')}</ul>` : '';

  const actions = past
    ? `<p class="event-ended">${t('ended')}</p>`
    : `<a class="btn btn-primary" href="${NL.registrationUrl(event)}" target="_blank" rel="noopener noreferrer">${t('registerEvent')} <span class="btn-arrow" aria-hidden="true">→</span></a>
       <button type="button" class="btn btn-outline" id="event-calendar">${t('addToCalendar')}</button>`;

  container.innerHTML = `
    <section class="page-hero">
      <div class="container">
        <a class="back-link" href="../index.html#eventi">${t('allEvents')}</a>
        <span class="eyebrow">${t('event')} · ${event.tag}</span>
        <h1>${event.title}</h1>
        <p class="event-when">📅 ${event.date}</p>
      </div>
    </section>

    <section class="event-detail">
      <div class="container event-layout">
        <div class="event-main">
          ${event.image ? `<img class="event-banner" src="${NL.url(event.image)}" alt="${event.title}">` : ''}
          <h2>${t('about')}</h2>
          ${event.description.map(p => `<p>${p}</p>`).join('')}
          ${recap}${gallery}${slides}
        </div>
        <aside class="event-aside">
          <h2>${t('info')}</h2>
          <dl>${facts}</dl>
          <div class="event-actions">
            ${actions}
            <a class="btn btn-outline" href="${NL.pages.contact}">${t('askInfo')}</a>
          </div>
        </aside>
      </div>
    </section>`;

  /* Lightbox: clic su una foto della galleria per ingrandirla */
  const photos = Array.from(container.querySelectorAll('.event-photo'));
  if (photos.length) {
    const dlg = document.createElement('dialog');
    dlg.className = 'photo-lightbox';
    dlg.innerHTML = '<button type="button" class="photo-close" aria-label="Chiudi">×</button>' +
      '<button type="button" class="photo-nav photo-prev" aria-label="Precedente">‹</button><img alt="">' +
      '<button type="button" class="photo-nav photo-next" aria-label="Successiva">›</button>';
    document.body.appendChild(dlg);
    const big = dlg.querySelector('img');
    let cur = 0;
    const show = i => { cur = (i + photos.length) % photos.length; big.src = photos[cur].dataset.src; };
    photos.forEach((b, i) => b.addEventListener('click', () => { show(i); dlg.showModal(); }));
    dlg.querySelector('.photo-prev').addEventListener('click', e => { e.stopPropagation(); show(cur - 1); });
    dlg.querySelector('.photo-next').addEventListener('click', e => { e.stopPropagation(); show(cur + 1); });
    dlg.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') show(cur - 1);
      if (e.key === 'ArrowRight') show(cur + 1);
    });
    let x0 = null;
    dlg.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', e => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
    });
    dlg.addEventListener('click', () => dlg.close());
  }

  // Dati strutturati per i motori di ricerca (Event di schema.org)
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: event.summary,
    startDate: event.start,
    endDate: event.end || new Date(new Date(event.start).getTime() + 2 * 3600 * 1000).toISOString(),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: event.where, address: { '@type': 'PostalAddress', addressLocality: 'Roma', addressCountry: 'IT' } },
    organizer: { '@type': 'Organization', name: 'NEXUM Relazioni e Competenze', url: 'https://associazionenexum.it/' },
    url: 'https://associazionenexum.it/pages/evento.html?id=' + encodeURIComponent(event.id)
  };
  if (event.image) ld.image = NL.url(event.image);
  if (!past) ld.offers = { '@type': 'Offer', url: NL.registrationUrl(event), availability: 'https://schema.org/InStock' };
  const ldTag = document.createElement('script');
  ldTag.type = 'application/ld+json';
  ldTag.textContent = JSON.stringify(ld);
  document.head.appendChild(ldTag);

  const calendar = document.getElementById('event-calendar');
  if (calendar) calendar.addEventListener('click', () => NL.downloadIcs(event));
});
