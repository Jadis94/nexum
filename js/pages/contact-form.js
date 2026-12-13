/* Modulo contatti: controlla i campi e invia il messaggio via email in automatico (servizio Web3Forms).
   Se l'invio non riesce, propone di usare il programma di posta con un'email già strutturata. */
window.Nexum.ready(function (NL) {
  const form = document.getElementById('contact-form');
  const success = document.getElementById('form-success');
  const submitBtn = document.getElementById('contact-submit');
  const submitText = document.getElementById('contact-submit-text');
  const failure = document.getElementById('form-error');
  const fallback = document.getElementById('fallback-mail');
  const count = document.getElementById('message-count');
  const message = document.getElementById('contact-message');
  const roleSelect = document.getElementById('contact-role');
  const ENDPOINT = 'https://api.web3forms.com/submit';
  // Chiave pubblica di Web3Forms (pensata per stare nel codice del sito): collega il modulo alla casella di destinazione
  const ACCESS_KEY = '5b0ab1ec-8c5d-4faf-9693-9cdbc2a16ef3';
  const SEPARATOR = '━━━━━━━━━━━━━━━━━━━━━━━━━━';

  const value = id => document.getElementById(id).value.trim();

  // Messaggi di errore (italiano o inglese), uno per campo
  const checks = {
    'contact-firstname': el => !el.value.trim() ? NL.t('errFirstName') : '',
    'contact-lastname': el => !el.value.trim() ? NL.t('errLastName') : '',
    'contact-email': el => !el.value.trim() ? NL.t('errEmailEmpty')
      : !el.validity.valid ? NL.t('errEmailBad') : '',
    'contact-phone': el => el.value.trim() && !/^\+?[\d\s().-]{6,}$/.test(el.value.trim()) ? NL.t('errPhone') : '',
    'contact-message': el => !el.value.trim() ? NL.t('errMsgEmpty')
      : el.value.trim().length < 10 ? NL.t('errMsgShort') : '',
    'contact-consent': el => !el.checked ? NL.t('errConsent') : ''
  };

  function validate(id) {
    const el = document.getElementById(id);
    const text = checks[id](el);
    const err = document.getElementById('err-' + id);
    err.textContent = text;
    el.setAttribute('aria-invalid', text ? 'true' : 'false');
    el.closest('.field').classList.toggle('has-error', !!text);
    return !text;
  }

  Object.keys(checks).forEach(id => {
    const el = document.getElementById(id);
    // Dopo il primo errore si ricontrolla mentre scrivi; altrimenti alla fine del campo
    el.addEventListener('blur', () => { if (el.value || el.type === 'checkbox') validate(id); });
    el.addEventListener('input', () => { if (el.getAttribute('aria-invalid') === 'true') validate(id); });
    el.addEventListener('change', () => { if (el.getAttribute('aria-invalid') === 'true') validate(id); });
  });

  // Arrivando da "Sono…" o da una scheda di "Per te" (contatti.html?profilo=…) il modulo è già adattato
  const profilo = new URLSearchParams(location.search).get('profilo');
  const persona = profilo && Object.prototype.hasOwnProperty.call(NL.personas, profilo) ? NL.personas[profilo] : null;
  if (persona && Number.isInteger(persona.roleIndex)) {
    roleSelect.selectedIndex = persona.roleIndex;
    message.placeholder = persona.placeholder;
  }

  message.addEventListener('input', () => {
    count.textContent = message.value.length + ' / ' + message.maxLength;
  });

  function buildSubject({ name, role }) {
    return `[NEXUM] Nuova richiesta di contatto – ${name} (${role})`;
  }

  function buildBody({ name, email, phone, role, org, message }) {
    const sentAt = new Date().toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' });
    return [
      'NUOVA RICHIESTA DI CONTATTO',
      'Ricevuta dal sito NEXUM',
      '',
      SEPARATOR,
      'DATI DI CONTATTO',
      SEPARATOR,
      `Nome e cognome:  ${name}`,
      `Email:           ${email}`,
      ...(phone ? [`Telefono:        ${phone}`] : []),
      `Profilo:         ${role}`,
      ...(org ? [`Ente/settore:    ${org}`] : []),
      `Data invio:      ${sentAt}`,
      '',
      SEPARATOR,
      'MESSAGGIO',
      SEPARATOR,
      message,
      '',
      SEPARATOR,
      `Per rispondere scrivi a: ${email}`,
      "Consenso privacy: l'utente ha accettato l'informativa."
    ].join('\r\n');
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    // Campo trappola: gli utenti non lo vedono, i bot sì. Se è compilato si finge un invio riuscito senza inviare nulla.
    if (document.getElementById('contact-website').value) {
      form.reset();
      success.style.display = 'flex';
      return;
    }
    const results = Object.keys(checks).map(validate);
    if (results.includes(false)) {
      const first = form.querySelector('[aria-invalid="true"]');
      if (first) first.focus();
      return;
    }

    const data = {
      name: value('contact-firstname') + ' ' + value('contact-lastname'),
      firstName: value('contact-firstname'),
      lastName: value('contact-lastname'),
      email: value('contact-email'),
      phone: value('contact-phone'),
      role: value('contact-role'),
      org: value('contact-org'),
      message: value('contact-message')
    };
    fallback.href = `mailto:${NL.email}?subject=${encodeURIComponent(buildSubject(data))}&body=${encodeURIComponent(buildBody(data))}`;
    success.style.display = failure.style.display = 'none';

    submitBtn.disabled = true;
    submitText.textContent = NL.t('sending');
    send(data)
      .then(() => {
        form.reset();
        count.textContent = '0 / ' + message.maxLength;
        success.style.display = 'flex';
        success.focus();
      })
      .catch(() => {
        failure.style.display = 'block';
        failure.focus();
      })
      .finally(() => {
        submitBtn.disabled = false;
        submitText.textContent = NL.t('send');
      });
  });

  // Invia i dati a Web3Forms, che li inoltra per email all'indirizzo dell'associazione
  function send(data) {
    return fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        access_key: ACCESS_KEY,
        subject: buildSubject(data),
        from_name: data.name,
        botcheck: '',
        Nome: data.firstName,
        Cognome: data.lastName,
        email: data.email,
        Telefono: data.phone || '-',
        Profilo: data.role,
        'Ente/settore': data.org || '-',
        message: data.message,
        'Consenso privacy': "L'utente ha accettato l'informativa.",
        'Data invio': new Date().toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'short' })
      })
    }).then(res => res.json().then(body => {
      if (!res.ok || String(body.success) !== 'true') throw new Error(body.message || 'send failed');
    }));
  }

  // Pulsante "Copia indirizzo email" nel messaggio di conferma
  document.getElementById('copy-email').addEventListener('click', e => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(NL.email).then(() => {
      e.target.textContent = NL.t('copied');
    });
  });
});
