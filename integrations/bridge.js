const $ = (id) => document.getElementById(id);
const mode = new URLSearchParams(location.search).get('app');
// Keep each live element in place, especially form fields and paired Echo frames.
const echoUI = (() => {
  const language = $('language');
  const entries = new Map();
  try {
    if (sessionStorage.getItem('echo-ui-lang') === 'en') language.value = 'en';
  } catch {}
  const english = () => language.value === 'en';
  function show(el, de, en = de) {
    entries.set(el, { de, en });
    const text = english() ? en : de;
    if (el.dataset.attr) el.setAttribute(el.dataset.attr, text);
    else el.textContent = text;
  }
  document.documentElement.lang = language.value;
  for (const el of document.querySelectorAll('[data-en]')) {
    const de = el.dataset.attr ? el.getAttribute(el.dataset.attr) : el.textContent.trim();
    show(el, de, el.dataset.en);
  }
  function notify(frame) {
    if (!frame.hidden && frame.hasAttribute('src') && location.origin !== 'null')
      frame.contentWindow.postMessage({ type: 'echo-ui-lang', lang: language.value }, location.origin);
  }
  const frames = document.querySelectorAll('#controller5, #view');
  for (const frame of frames) frame.addEventListener('load', () => notify(frame));
  language.onchange = () => {
    document.documentElement.lang = language.value;
    try {
      sessionStorage.setItem('echo-ui-lang', language.value);
    } catch {}
    for (const [el, { de, en }] of entries) show(el, de, en);
    for (const frame of frames) notify(frame);
  };
  return { english, show };
})();
function warning(de, en) {
  return Object.assign(Error(de), { en });
}
function library(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => fail(warning('Bibliothek nicht verfügbar.', 'Library unavailable.'));
    document.head.append(s);
  });
}
const note = (de, en) => echoUI.show($('state'), de, en);
function getLink() {
  let u;
  try {
    u = new URL($('url').value.trim());
  } catch {
    throw warning(
      'Bitte gib einen gültigen öffentlichen Echo-Teilnahmelink ein.',
      'Enter a valid public Echo participant link.'
    );
  }
  const base = new URL('../', location.href);
  if (
    u.origin !== base.origin ||
    u.pathname !== base.pathname ||
    u.search ||
    u.username ||
    u.password ||
    !/^#(join|survey)=[a-f0-9]{32}$/.test(u.hash)
  )
    throw warning(
      'Nutze den öffentlichen Link dieser Echo-Installation.',
      'Use the public link for this Echo installation.'
    );
  return u.href;
}
function handle(id, fn) {
  $(id).onclick = async (e) => {
    e.preventDefault();
    try {
      await fn();
    } catch (err) {
      if (err.message) note(err.message, err.en);
      else note('Die App ist in diesem Fenster nicht verfügbar.', 'This app isn’t available in this window.');
    }
  };
}
async function startBridge() {
  if (mode === 'powerpoint') {
    await library('https://appsforoffice.microsoft.com/lib/1/hosted/office.js');
    await Office.onReady();
    $('office').hidden = false;
    controlPowerPoint5();
    handle('insert', async () => {
      const file = $('image').files[0];
      if (!file || file.type !== 'image/png' || file.size > 8000000)
        throw warning('Bitte eine PNG-Datei bis 8 MB wählen.', 'Choose a PNG file up to 8 MB.');
      const reader = new FileReader();
      reader.onload = () =>
        Office.context.document.setSelectedDataAsync(
          reader.result.split(',')[1],
          { coercionType: Office.CoercionType.Image },
          (result) =>
            result.status === Office.AsyncResultStatus.Succeeded
              ? note('Bild eingefügt.', 'Image inserted.')
              : note(result.error.message)
        );
      reader.readAsDataURL(file);
    });
    note('PowerPoint · Einfügen auf der aktuellen Folie', 'PowerPoint · Insert into the current slide');
    return;
  }
  if (mode === 'teams') {
    await library('https://res.cdn.office.net/teams-js/2.34.0/js/MicrosoftTeams.min.js');
    await microsoftTeams.app.initialize();
  }
  if (mode === 'webex') {
    await library(
      'https://binaries.webex.com/static-content-pipeline/webex-embedded-app/v1/webex-embedded-app-sdk.js'
    );
    const app = new Webex.Application();
    await app.onReady();
    $('share').hidden = false;
    handle('share', async () => {
      const link = getLink();
      await app.setShareUrl(link, link, 'Echo 5');
      note('Teilnahme für die Freigabe vorbereitet.', 'Participant link ready to share.');
    });
  }
  if (mode === 'zoom') {
    await library('https://appssdk.zoom.us/sdk.js');
    await zoomSdk.config({ version: '0.16', capabilities: ['openUrl', 'shareApp'] });
    $('share').hidden = false;
    echoUI.show($('share'), 'App-Ansicht im Meeting teilen', 'Share app view in meeting');
    handle('share', async () => {
      const link = getLink();
      if ($('view').src !== link) $('view').src = link;
      $('view').hidden = false;
      await zoomSdk.shareApp();
      note('Freigabe der App-Ansicht in Zoom angefordert.', 'Requested app view sharing in Zoom.');
    });
    $('launch').href = '../';
    handle('launch', () => zoomSdk.openUrl({ url: new URL('../', location.href).href }));
  }
  handle('enter', () => {
    $('view').src = getLink();
    $('view').hidden = false;
    $('join').hidden = mode !== 'zoom';
    note('Echo · Teilnahme', 'Echo · Participant view');
  });
  $('join').hidden = false;
  note(
    'Kopiere den Teilnahmelink aus „Teilen“ in dieses Feld.',
    'Paste the participant link from “Share” into this field.'
  );
}
if ($('join'))
  startBridge().catch((e) => {
    if (e.message) note(e.message, e.en);
    else note('Bitte in der registrierten Anwendung öffnen.', 'Open this page in the registered app.');
  });

function controlPowerPoint5() {
  const frame = $('controller5'),
    link = $('control5'),
    slideNote = (de, en) => echoUI.show($('slide5'), de, en),
    mapped = new Map();
  let active = null,
    prior = '',
    busy = false,
    run = 0;
  const capable = !!(Office.CoercionType.SlideRange && Office.context.document.getSelectedDataAsync);
  function reset() {
    run++;
    active = null;
    prior = '';
    mapped.clear();
    frame.removeAttribute('src');
    frame.hidden = $('automation5').hidden = $('disconnect5').hidden = $('clear5').hidden = true;
    $('watch5').checked = false;
    slideNote('');
  }
  window.addEventListener('message', (e) => {
    if (e.source !== frame.contentWindow || e.origin !== location.origin || frame.hidden) return;
    if (e.data?.type === 'echo-remote-state5') {
      const revoked = e.data.state === 'revoked';
      if (revoked) reset();
      else {
        run++;
        active = null;
        $('watch5').checked = false;
        $('automation5').hidden = true;
        slideNote(
          'Verbindung unterbrochen. Nach erneuter Kopplung die Automatik wieder aktivieren.',
          'Connection lost. Turn automation back on after pairing again.'
        );
      }
      if (revoked)
        note(
          'Steuerung beendet. Verwende einen neuen Steuerlink.',
          'Remote control ended. Use a new control link.'
        );
      else note('Verbindung unterbrochen. Automatik pausiert.', 'Connection lost. Automation paused.');
      return;
    }
    if (e.data?.type !== 'echo-ready5') return;
    active = e.data;
    $('automation5').hidden = !capable;
    $('map5').disabled = !active.advance;
    if (active.advance)
      echoUI.show(
        $('map5'),
        'Ausgewählte Folie mit der nächsten Frage verknüpfen',
        'Link the selected slide to the next question'
      );
    else echoUI.show($('map5'), 'Keine nächste Frage verfügbar', 'No next question available');
    note(
      'Fernbedienung verbunden · Runde ' + active.round,
      'Remote control connected · Round ' + active.round
    );
  });
  handle('pair5', () => {
    let u;
    try {
      u = new URL(link.value.trim());
    } catch {}
    const home = new URL('../', location.href);
    if (
      !u ||
      u.origin !== home.origin ||
      u.pathname !== home.pathname ||
      u.username ||
      u.password ||
      u.search ||
      !/^#remote=[a-f0-9]{32}\.[a-f0-9]{32}$/.test(u.hash)
    )
      throw warning(
        'Steuerlink der zugehörigen Echo-Installation verwenden.',
        'Use the control link for this Echo installation.'
      );
    reset();
    frame.src = u.href;
    frame.hidden = $('disconnect5').hidden = false;
    link.value = '';
    note(
      'Verbindung wird hergestellt. Status im Steuerfenster.',
      'Connecting. See the remote control window for the status.'
    );
  });
  handle('disconnect5', () => {
    reset();
    note(
      'Steuerfenster getrennt. Zum Widerrufen nutze die Leitung.',
      'Remote control window disconnected. Revoke access in the host view.'
    );
  });
  if (!capable) return;
  function selection() {
    return new Promise((ok, fail) => {
      const timer = setTimeout(
        () =>
          fail(
            warning(
              'Keine Antwort von PowerPoint. Folie im Bearbeitungsmodus auswählen.',
              'PowerPoint didn’t respond. Select a slide in editing mode.'
            )
          ),
        4500
      );
      Office.context.document.getSelectedDataAsync(Office.CoercionType.SlideRange, (result) => {
        clearTimeout(timer);
        const slides = result.value?.slides;
        if (result.status !== Office.AsyncResultStatus.Succeeded || slides?.length !== 1 || !slides[0].id)
          return fail(
            warning(
              'Genau eine Folie mit eindeutiger ID auswählen. Die manuelle Steuerung bleibt verfügbar.',
              'Select exactly one slide with a unique ID. Manual control is still available.'
            )
          );
        ok(slides[0]);
      });
    });
  }
  handle('map5', async () => {
    const snapshot = active,
      epoch = run,
      slide = await selection();
    if (epoch !== run || !snapshot?.advance || snapshot.round !== active?.round)
      throw warning(
        'Zuerst eine nächste Frage im Echo-Plan vorbereiten.',
        'First, prepare the next question in your Echo plan.'
      );
    prior = String(slide.id);
    mapped.set(prior, snapshot.round + 1);
    $('clear5').hidden = false;
    const next = snapshot.round + 1;
    slideNote(
      'Folie ' +
        slide.index +
        ' öffnet beim nächsten Wechsel Runde ' +
        next +
        '. Verknüpfungen gelten für diese Kopplung.',
      'Switching to slide ' +
        slide.index +
        ' will start round ' +
        next +
        '. Links apply only to this pairing.'
    );
  });
  handle('clear5', () => {
    mapped.clear();
    $('watch5').checked = false;
    $('clear5').hidden = true;
    slideNote('Verknüpfungen entfernt.', 'Slide links removed.');
  });
  $('watch5').onchange = () => {
    if ($('watch5').checked && !mapped.size) {
      $('watch5').checked = false;
      slideNote('Zuerst eine Folie verknüpfen.', 'Link a slide first.');
      return;
    }
    if ($('watch5').checked) slideNote('Die Auswahl wird beobachtet.', 'Watching slide selection.');
    else slideNote('Automatik pausiert.', 'Automation paused.');
  };
  setInterval(async () => {
    if (busy || !$('watch5').checked || !active || !mapped.size) return;
    busy = true;
    const epoch = run;
    try {
      const slide = await selection();
      if (epoch !== run || !$('watch5').checked || String(slide.id) === prior) return;
      prior = String(slide.id);
      const target = mapped.get(prior);
      if (!target) return;
      if (active.advance && target === active.round + 1) {
        frame.contentWindow.postMessage({ type: 'echo-next-slide5', round: active.round }, location.origin);
        slideNote(
          'Wechsel zu Runde ' + target + ' angefordert.',
          'Requested a switch to round ' + target + '.'
        );
      } else
        slideNote(
          'Kein Wechsel. Echo überspringt keine Runde und setzt keine Stimmen zurück.',
          'No change. Echo never skips a round or resets votes.'
        );
    } catch (e) {
      if (epoch === run) {
        $('watch5').checked = false;
        slideNote(e.message, e.en);
      }
    } finally {
      busy = false;
    }
  }, 1050);
}
