const $ = (id) => document.getElementById(id);
const mode = new URLSearchParams(location.search).get('app');
function library(src) {
  return new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => fail(Error('Bibliothek nicht verfügbar.'));
    document.head.append(s);
  });
}
const note = (text) => ($('state').textContent = text);
function getLink() {
  let u;
  try {
    u = new URL($('url').value.trim());
  } catch {
    throw Error('Bitte gib einen gültigen öffentlichen Echo-Teilnahmelink ein.');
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
    throw Error('Nutze den öffentlichen Link dieser Echo-Installation.');
  return u.href;
}
function handle(id, fn) {
  $(id).onclick = async (e) => {
    e.preventDefault();
    try {
      await fn();
    } catch (err) {
      note(err.message || 'Die App ist in diesem Fenster nicht verfügbar.');
    }
  };
}
async function start() {
  if (mode === 'powerpoint') {
    await library('https://appsforoffice.microsoft.com/lib/1/hosted/office.js');
    await Office.onReady();
    $('office').hidden = false;
    controlPowerPoint5();
    handle('insert', async () => {
      const file = $('image').files[0];
      if (!file || file.type !== 'image/png' || file.size > 8000000)
        throw Error('Bitte eine PNG-Datei bis 8 MB wählen.');
      const reader = new FileReader();
      reader.onload = () =>
        Office.context.document.setSelectedDataAsync(
          reader.result.split(',')[1],
          { coercionType: Office.CoercionType.Image },
          (result) =>
            note(
              result.status === Office.AsyncResultStatus.Succeeded ? 'Bild eingefügt.' : result.error.message
            )
        );
      reader.readAsDataURL(file);
    });
    note('PowerPoint · Einfügen auf der aktuellen Folie');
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
      note('Teilnahme für die Freigabe vorbereitet.');
    });
  }
  if (mode === 'zoom') {
    await library('https://appssdk.zoom.us/sdk.js');
    await zoomSdk.config({ version: '0.16', capabilities: ['openUrl', 'shareApp'] });
    $('share').hidden = false;
    $('share').textContent = 'App-Ansicht im Meeting teilen';
    handle('share', async () => {
      const link = getLink();
      if ($('view').src !== link) $('view').src = link;
      $('view').hidden = false;
      await zoomSdk.shareApp();
      note('Freigabe der App-Ansicht in Zoom angefordert.');
    });
    $('launch').href = '../';
    handle('launch', () => zoomSdk.openUrl({ url: new URL('../', location.href).href }));
  }
  handle('enter', () => {
    $('view').src = getLink();
    $('view').hidden = false;
    $('join').hidden = mode !== 'zoom';
    note('Echo · Teilnahme');
  });
  $('join').hidden = false;
  note('Kopiere den Teilnahmelink aus „Teilen“ in dieses Feld.');
}
start().catch((e) => note(e.message || 'Bitte in der registrierten Anwendung öffnen.'));

function controlPowerPoint5() {
  const frame = $('controller5'),
    link = $('control5'),
    status = $('slide5'),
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
    status.textContent = '';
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
        status.textContent =
          'Verbindung unterbrochen. Nach erneuter Kopplung die Automatik wieder aktivieren.';
      }
      note(
        revoked
          ? 'Steuerung beendet. Verwende einen neuen Steuerlink.'
          : 'Verbindung unterbrochen. Automatik pausiert.'
      );
      return;
    }
    if (e.data?.type !== 'echo-ready5') return;
    active = e.data;
    $('automation5').hidden = !capable;
    $('map5').disabled = !active.advance;
    $('map5').textContent = active.advance
      ? 'Ausgewählte Folie mit der nächsten Frage verknüpfen'
      : 'Keine nächste Frage verfügbar';
    note('Fernbedienung verbunden · Runde ' + active.round);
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
      throw Error('Steuerlink der zugehörigen Echo-Installation verwenden.');
    reset();
    frame.src = u.href;
    frame.hidden = $('disconnect5').hidden = false;
    link.value = '';
    note('Verbindung wird hergestellt. Status im Steuerfenster.');
  });
  handle('disconnect5', () => {
    reset();
    note('Steuerfenster getrennt. Zum Widerrufen nutze die Leitung.');
  });
  if (!capable) return;
  function selection() {
    return new Promise((ok, fail) => {
      const timer = setTimeout(
        () => fail(Error('Keine Antwort von PowerPoint. Folie im Bearbeitungsmodus auswählen.')),
        4500
      );
      Office.context.document.getSelectedDataAsync(Office.CoercionType.SlideRange, (result) => {
        clearTimeout(timer);
        const slides = result.value?.slides;
        if (result.status !== Office.AsyncResultStatus.Succeeded || slides?.length !== 1 || !slides[0].id)
          return fail(
            Error('Genau eine Folie mit eindeutiger ID auswählen. Die manuelle Steuerung bleibt verfügbar.')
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
      throw Error('Zuerst eine nächste Frage im Echo-Plan vorbereiten.');
    prior = String(slide.id);
    mapped.set(prior, snapshot.round + 1);
    $('clear5').hidden = false;
    status.textContent =
      'Folie ' +
      slide.index +
      ' öffnet beim nächsten Wechsel Runde ' +
      (snapshot.round + 1) +
      '. Verknüpfungen gelten für diese Kopplung.';
  });
  handle('clear5', () => {
    mapped.clear();
    $('watch5').checked = false;
    $('clear5').hidden = true;
    status.textContent = 'Verknüpfungen entfernt.';
  });
  $('watch5').onchange = () => {
    if ($('watch5').checked && !mapped.size) {
      $('watch5').checked = false;
      status.textContent = 'Zuerst eine Folie verknüpfen.';
      return;
    }
    status.textContent = $('watch5').checked ? 'Die Auswahl wird beobachtet.' : 'Automatik pausiert.';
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
        status.textContent = 'Wechsel zu Runde ' + target + ' angefordert.';
      } else
        status.textContent = 'Kein Wechsel. Echo überspringt keine Runde und setzt keine Stimmen zurück.';
    } catch (e) {
      if (epoch === run) {
        $('watch5').checked = false;
        status.textContent = e.message;
      }
    } finally {
      busy = false;
    }
  }, 1050);
}
