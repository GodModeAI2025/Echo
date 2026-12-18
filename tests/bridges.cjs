const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ['--disable-background-networking']
  });
  try {
    const c = await browser.newContext(),
      errors = [];
    c.setDefaultTimeout(5000);
    const base = 'https://echo.test/Echo/',
      link = base + '#join=' + 'a'.repeat(32);
    const sdk = {
      'res.cdn.office.net': 'window.microsoftTeams={app:{initialize:async()=>window.initialized=true}}',
      'appsforoffice.microsoft.com':
        'window.Office={onReady:async()=>{},CoercionType:{Image:"image",SlideRange:"slides"},AsyncResultStatus:{Succeeded:"ok"},context:{document:{getSelectedDataAsync:(x,f)=>{window.observed=window.fakeSlide;f({status:"ok",value:{slides:[{id:window.fakeSlide||1,index:1}]}})},setSelectedDataAsync:(x,o,fn)=>{window.inserted=[x.length,o.coercionType];fn({status:"ok"})}}}}',
      'binaries.webex.com':
        'window.Webex={Application:class{onReady(){}setShareUrl(...args){window.shared=args}}}',
      'appssdk.zoom.us':
        'window.zoomSdk={config:async x=>window.config=x,shareApp:async()=>window.shared=true}',
      'accounts.google.com':
        'window.google={accounts:{oauth2:{initTokenClient:({callback})=>({requestAccessToken:()=>callback({access_token:"test-only"})})}}}'
    };
    let sheet = null;
    await c.route('**/*', (r) => {
      const u = new URL(r.request().url()),
        leaf = u.pathname.split('/').pop();
      if (
        u.hostname === 'echo.test' &&
        ['index.html', 'bridge.html', 'bridge.js', 'sheets.html', 'Echo.html'].includes(leaf)
      )
        return r.fulfill({
          path: path.join(__dirname, '..', 'integrations', leaf),
          contentType: leaf.endsWith('.html') ? 'text/html' : 'text/javascript'
        });
      if (sdk[u.hostname]) return r.fulfill({ body: sdk[u.hostname], contentType: 'text/javascript' });
      if (u.hostname === 'sheets.googleapis.com') {
        if (r.request().method() === 'OPTIONS')
          return r.fulfill({
            status: 204,
            headers: {
              'access-control-allow-origin': '*',
              'access-control-allow-headers': 'authorization,content-type',
              'access-control-allow-methods': 'POST'
            }
          });
        sheet = r.request().postDataJSON();
        return r.fulfill({
          json: { spreadsheetId: 'test-only' },
          headers: { 'access-control-allow-origin': '*' }
        });
      }
      if (r.request().url() === base || r.request().url() === 'https://godmodeai2025.github.io/Echo/')
        return r.fulfill({
          body: `<!doctype html><title>Test</title><input id="draft"><script>
            window.onmessage=e=>{
              if(e.data.type==="echo-ui-lang") document.documentElement.lang=e.data.lang;
              else document.title=e.data.type;
            };
            window.parent.postMessage({type:"echo-ready5",round:1,advance:true},location.origin)
          </script>`
        });
      return r.abort();
    });
    c.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
    async function changeLanguage(page, lang) {
      await page.selectOption('#language', lang);
      assert.equal(await page.getAttribute('html', 'lang'), lang);
      const links = page.locator('footer a');
      assert.deepEqual(
        await links.allTextContents(),
        lang === 'en'
          ? ['Licenses', 'Privacy', 'Legal notice']
          : ['Lizenzen', 'Datenschutz', 'Impressum']
      );
      assert.equal(
        await links.nth(0).getAttribute('href'),
        page.url().endsWith('/Echo.html')
          ? 'https://godmodeai2025.github.io/Echo/#lizenzen'
          : '../#lizenzen'
      );
      assert.equal(
        await links.nth(1).getAttribute('href'),
        page.url().endsWith('/Echo.html')
          ? 'https://godmodeai2025.github.io/Echo/#datenschutz'
          : '../#datenschutz'
      );
      assert.equal(
        await links.nth(2).getAttribute('href'),
        'https://godmodeai2025.github.io/MarkZimmermann/'
      );
    }
    async function checkActiveFrame(page, selector) {
      const frame = page.frameLocator(selector);
      await frame.locator('#draft').fill('Antwort bleibt erhalten');
      for (const lang of ['en', 'de']) {
        await changeLanguage(page, lang);
        await frame.locator('html[lang="' + lang + '"]').waitFor({ state: 'attached' });
        assert.equal(await frame.locator('#draft').inputValue(), 'Antwort bleibt erhalten');
      }
    }
    const overview = await c.newPage();
    await overview.goto(base + 'integrations/index.html');
    assert.equal(await overview.getAttribute('html', 'lang'), 'de');
    await changeLanguage(overview, 'en');
    await overview.reload();
    assert.equal(await overview.title(), 'Echo 5 · Integrations');
    await overview.click('a[href="bridge.html"]');
    await overview.waitForSelector('#enter');
    assert.equal(await overview.textContent('#enter'), 'Join');
    await overview.close();
    const slides = await c.newPage();
    await slides.addInitScript(() =>
      Object.defineProperty(window, 'sessionStorage', {
        get() {
          throw new Error('Storage disabled');
        }
      })
    );
    await slides.goto(base + 'integrations/Echo.html');
    const remote = 'https://godmodeai2025.github.io/Echo/#remote=' + 'd'.repeat(32) + '.' + 'e'.repeat(32);
    await slides.fill('#control', remote);
    await changeLanguage(slides, 'en');
    assert.equal(await slides.inputValue('#control'), remote);
    await slides.click('#pair');
    assert.match(await slides.textContent('#pairStatus'), /connection status/);
    const draft = slides.frameLocator('#remote').locator('#draft');
    await draft.fill('Still paired');
    await changeLanguage(slides, 'de');
    assert.equal(await draft.inputValue(), 'Still paired');
    assert.match(await slides.textContent('#pairStatus'), /Verbindungsstatus/);
    await slides.close();
    for (const app of ['teams', 'powerpoint', 'webex', 'zoom']) {
      const page = await c.newPage();
      await page.goto(base + 'integrations/bridge.html?app=' + app);
      if (app === 'powerpoint') {
        await page.fill('#control5', link);
        await page.click('#pair5');
        assert(await page.isHidden('#controller5'));
        await page.fill('#control5', base + '#remote=' + 'b'.repeat(32) + '.' + 'c'.repeat(32));
        await page.click('#pair5');
        await page.waitForSelector('#map5');
        await page.evaluate(() => (window.fakeSlide = 3));
        await page.click('#map5');
        await page.check('#watch5');
        await checkActiveFrame(page, '#controller5');
        assert(await page.isChecked('#watch5'));
        await page.evaluate(() => (window.fakeSlide = 2));
        await page.waitForFunction(() => window.observed === 2, undefined, { timeout: 3500 });
        await page.evaluate(() => (window.fakeSlide = 3));
        await page.waitForFunction(
          () => document.querySelector('#controller5').contentDocument.title === 'echo-next-slide5'
        );
        const signal = async (state) =>
          page
            .frameLocator('#controller5')
            .locator('body')
            .evaluate((el, state) => {
              el.ownerDocument.defaultView.parent.postMessage(
                { type: 'echo-remote-state5', state },
                location.origin
              );
            }, state);
        await signal('offline');
        await page.waitForSelector('#automation5', { state: 'hidden' });
        assert(!(await page.isChecked('#watch5')));
        await signal('revoked');
        await page.waitForSelector('#controller5', { state: 'hidden' });
        assert.match(await page.textContent('#state'), /beendet/);
        await page.fill('#control5', base + '#remote=' + 'b'.repeat(32) + '.' + 'c'.repeat(32));
        await page.click('#pair5');
        await page.waitForSelector('#map5');
        await page.click('#disconnect5');
        assert(await page.isHidden('#controller5'));
        await page.setInputFiles('#image', path.join(__dirname, '..', 'integrations', 'logo.png'));
        await changeLanguage(page, 'en');
        await page.click('#insert');
        await page.waitForFunction(() => window.inserted?.[1] === 'image');
        assert.equal(await page.textContent('#state'), 'Image inserted.');
        await changeLanguage(page, 'de');
        assert.equal(await page.textContent('#state'), 'Bild eingefügt.');
      } else {
        await page.waitForSelector('#url');
        if (app === 'teams') assert(await page.evaluate(() => window.initialized));
        await page.fill('#url', base + '#moderate=' + 'a'.repeat(32));
        await page.click('#enter');
        assert(await page.isHidden('#view'));
        await changeLanguage(page, 'en');
        assert.match(await page.textContent('#state'), /public link/);
        await changeLanguage(page, 'de');
        if (app === 'zoom' || app === 'webex') {
          await page.click('#share');
          assert(!(await page.evaluate(() => window.shared)));
        }
        await page.fill('#url', link);
        if (app === 'webex' || app === 'zoom') {
          await page.click('#share');
          assert.deepEqual(
            await page.evaluate(() => window.shared),
            app === 'webex' ? [link, link, 'Echo 5'] : true
          );
        }
        await page.click('#enter');
        assert.equal(await page.getAttribute('#view', 'src'), link);
        await checkActiveFrame(page, '#view');
      }
      await page.close();
    }
    const host = await c.newPage();
    await host.goto(base);
    const [p] = await Promise.all([
      c.waitForEvent('page'),
      host.evaluate((url) => {
        addEventListener('message', (e) => {
          if (e.data === 'echo-sheet-ready')
            e.source.postMessage({ rows: [['Echo', '=1+1']] }, location.origin);
        });
        window.open(url, '_blank');
      }, base + 'integrations/sheets.html')
    ]);
    await p.fill('#client', 'demo-test.apps.googleusercontent.com');
    await p.waitForSelector('#send:enabled');
    await changeLanguage(p, 'en');
    assert.equal(await p.textContent('#stateMessage'), '1 row ready.');
    assert.equal(await p.inputValue('#client'), 'demo-test.apps.googleusercontent.com');
    await changeLanguage(p, 'de');
    await p.click('#send');
    await p.click('#send');
    await p.waitForSelector('#sheetLink');
    await changeLanguage(p, 'en');
    assert.equal(await p.textContent('#sheetLink'), 'Open spreadsheet');
    assert.equal(
      await p.getAttribute('#sheetLink', 'href'),
      'https://docs.google.com/spreadsheets/d/test-only'
    );
    assert.equal(sheet.properties.title, 'Echo 5 · Bericht');
    assert.equal(sheet.sheets[0].data[0].rowData[0].values[1].userEnteredValue.stringValue, '=1+1');
    assert.deepEqual(errors, []);
    console.log(
      'PASS DE/EN with simulated Teams, PowerPoint, Webex, Zoom, Slides & Sheets. External traffic blocked.'
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
