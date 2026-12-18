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
      if (u.hostname === 'echo.test' && ['bridge.html', 'bridge.js', 'sheets.html'].includes(leaf))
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
      if (r.request().url() === base)
        return r.fulfill({
          body: '<!doctype html><title>Test</title><script>window.onmessage=e=>document.title=e.data.type;window.parent.postMessage({type:"echo-ready5",round:1,advance:true},location.origin)</script>'
        });
      return r.abort();
    });
    c.on('page', (p) => p.on('pageerror', (e) => errors.push(e.message)));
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
        await page.click('#insert');
        await page.waitForFunction(() => window.inserted?.[1] === 'image');
      } else {
        await page.waitForSelector('#url');
        if (app === 'teams') assert(await page.evaluate(() => window.initialized));
        await page.fill('#url', base + '#moderate=' + 'a'.repeat(32));
        await page.click('#enter');
        assert(await page.isHidden('#view'));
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
    await p.click('#send');
    await p.click('#send');
    await p.waitForSelector('a');
    assert.equal(sheet.sheets[0].data[0].rowData[0].values[1].userEnteredValue.stringValue, '=1+1');
    assert.deepEqual(errors, []);
    console.log(
      'PASS simulated Teams, PowerPoint, Webex, Zoom & Sheets interfaces. External traffic blocked.'
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
