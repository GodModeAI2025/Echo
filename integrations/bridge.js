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
  const u = new URL($('url').value);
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
  $(id).onclick = async () => {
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
              result.status === Office.AsyncResultStatus.Succeeded
                ? 'Bild eingefügt.'
                : result.error.message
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
      await app.setShareUrl(link, link, 'Echo 3');
      note('Teilnahme für die Freigabe vorbereitet.');
    });
  }
  if (mode === 'zoom') {
    await library('https://appssdk.zoom.us/sdk.js');
    await zoomSdk.config({ version: '0.16', capabilities: ['openUrl', 'shareApp'] });
    $('share').hidden = false;
    $('share').textContent = 'App-Ansicht im Meeting teilen';
    handle('share', async () => {
      await zoomSdk.shareApp();
    });
    $('launch').removeAttribute('href');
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
