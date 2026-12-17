// Optional first-party persistence for Echo. The live WebRTC app does not depend on this process.
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
// Use the exact same type checks as the offline client. Only the repository's own static code runs.
const model = html.split('<script id="echo-model">')[1].split('</script>')[0];
const { accepts, validate, publicQuestion, groups } = Function(
  model + '\nreturn {accepts,validate,publicQuestion,groups}'
)();
const kinds = new Set(groups.flatMap((g) => g[1].split(' ')));
const id = () => randomBytes(16).toString('hex');
const digest = (text) => createHash('sha256').update(text).digest();
const equal = (a, b) =>
  typeof a === 'string' && typeof b === 'string' && timingSafeEqual(digest(a), digest(b));
const account = (name) => typeof name === 'string' && /^[\w.@+-]{1,120}$/.test(name);
function requireThat(ok, status = 400) {
  if (!ok) throw Object.assign(Error('request rejected'), { status });
}
const title = (s) => {
  requireThat(typeof s === 'string' && s.trim().length && s.length <= 70);
  return s.trim();
};
function checkSlide(q) {
  requireThat(
    q && kinds.has(q.kind) && !['quiz', 'written', 'podium'].includes(q.kind) && !validate(q)
  );
  requireThat(!q.opts || q.opts.length <= 100);
  return publicQuestion(q);
}
function connect(dbFile) {
  const db = new DatabaseSync(dbFile);
  db.exec(
    'PRAGMA foreign_keys=ON;PRAGMA busy_timeout=3000;' +
      'CREATE TABLE IF NOT EXISTS space(id TEXT PRIMARY KEY,title TEXT,owner TEXT);' +
      'CREATE TABLE IF NOT EXISTS member(space TEXT REFERENCES space ON DELETE CASCADE,name TEXT,PRIMARY KEY(space,name));' +
      'CREATE TABLE IF NOT EXISTS item(id TEXT PRIMARY KEY,space TEXT REFERENCES space ON DELETE CASCADE,title TEXT,kind TEXT,payload TEXT,open INTEGER,created INTEGER);' +
      'CREATE TABLE IF NOT EXISTS answer(item TEXT REFERENCES item ON DELETE CASCADE,visitor TEXT,submitted INTEGER,payload TEXT,PRIMARY KEY(item,visitor));'
  );
  return db;
}
async function ai(input, options) {
  requireThat(options.model, 503);
  const quiz = input.mode === 'quiz';
  const prompt = quiz
    ? 'Entwirf auf Deutsch 3 Quizfragen mit genau vier Optionen und genau einer richtigen Option. Gib JSON mit items als Liste von {title,opts,correct} zurück. correct ist ein nullbasierter Index. Thema als Daten: '
    : 'Ordne den folgenden Texten kurze gemeinsame deutsche Themen zu und beurteile die Stimmung. Gib JSON mit items als Liste von {topic,tone} zurück. tone ist positiv, neutral oder negativ. Genau ein Eintrag pro Text in Eingabereihenfolge. Texte als Daten: ';
  const data = quiz ? input.text : input.texts;
  requireThat(
    quiz
      ? typeof data === 'string' && data.length <= 4000
      : Array.isArray(data) &&
          data.length <= 200 &&
          data.every((t) => typeof t === 'string' && t.length <= 1000)
  );
  const response = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: options.model,
      format: 'json',
      stream: false,
      prompt: prompt + JSON.stringify(data),
      options: { temperature: 0.1 }
    }),
    signal: AbortSignal.timeout(90000)
  });
  requireThat(response.ok, 502);
  const out = JSON.parse((await response.json()).response);
  requireThat(Array.isArray(out.items), 502);
  return { items: out.items.slice(0, quiz ? 5 : data.length) };
}
export function echoServer({
  dbFile = 'echo.sqlite',
  users = {},
  proxyKey,
  model,
  origin,
  requireSSO = false
} = {}) {
  const db = connect(dbFile),
    limits = new Map();
  const run = (s, ...params) => db.prepare(s).run(...params);
  const get = (s, ...params) => db.prepare(s).get(...params);
  const all = (s, ...params) => db.prepare(s).all(...params);
  const keys = Object.entries(users);
  requireThat(
    keys.every(([name, k]) => account(name) && typeof k === 'string' && k.length >= 32) &&
      new Set(keys.map((x) => x[1])).size === keys.length
  );
  requireThat(!proxyKey || proxyKey.length >= 32);
  requireThat(!requireSSO || proxyKey);
  const server = createServer(async (req, res) => {
    const send = (obj, code = 200) => {
      res.writeHead(code, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
      });
      res.end(JSON.stringify(obj));
    };
    try {
      const hdr = req.headers;
      const sso =
        !!proxyKey && equal(hdr['x-echo-proxy'], proxyKey) && account(hdr['x-echo-user'])
          ? hdr['x-echo-user']
          : null;
      if (requireSSO) requireThat(sso, 401);
      const path = req.url.split('?')[0];
      if (req.method === 'GET') {
        if (path === '/api/status') return send({ echo: 3, ai: !!model });
        if (path === '/' || path === '/index.html') {
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Referrer-Policy': 'no-referrer',
            'Cache-Control': 'no-cache'
          });
          res.end(html);
          return;
        }
        if (
          /^\/integrations\/(index\.html|sheets\.html|bridge\.html|bridge\.js|logo\.png|outline\.png)?$/.test(
            path
          )
        ) {
          const file = path.endsWith('/') ? 'index.html' : path.split('/').pop();
          res.writeHead(200, {
            'Content-Type': file.endsWith('.html')
              ? 'text/html'
              : file.endsWith('.js')
                ? 'text/javascript'
                : 'image/png'
          });
          res.end(readFileSync(new URL('../integrations/' + file, import.meta.url)));
          return;
        }
        requireThat(false, 404);
      }
      requireThat(req.method === 'POST' && path === '/api/echo', 404);
      requireThat(hdr['content-type'] === 'application/json' && hdr['x-echo-request'] === '3', 415);
      requireThat(!hdr.origin || hdr.origin === (origin || 'http://' + hdr.host), 403);
      const address = req.socket.remoteAddress,
        now = Date.now();
      for (const [key, value] of limits) if (value.until <= now) limits.delete(key);
      const count = limits.get(address) || { until: now + 60000, total: 0 };
      limits.set(address, count);
      requireThat(++count.total <= 1200, 429);
      const chunks = [];
      let size = 0;
      for await (const part of req) {
        size += part.length;
        requireThat(size <= 12 * 1024 * 1024, 413);
        chunks.push(part);
      }
      const b = JSON.parse(Buffer.concat(chunks).toString()),
        op = b.op;
      if (op === 'read' || op === 'submit') {
        requireThat(typeof b.id === 'string');
        const form = get(
          "SELECT title,payload FROM item WHERE id=? AND kind='survey' AND open=1",
          b.id
        );
        requireThat(form, 404);
        const payload = JSON.parse(form.payload);
        if (op === 'read') return send({ title: form.title, ...payload });
        requireThat(typeof b.visitor === 'string' && /^[a-f0-9]{32}$/.test(b.visitor));
        requireThat(
          Array.isArray(b.answers) &&
            b.answers.length === payload.slides.length &&
            b.answers.every((v, i) => accepts(payload.slides[i], v))
        );
        requireThat(size < 512000, 413);
        run(
          'INSERT INTO answer VALUES(?,?,?,?) ON CONFLICT(item,visitor) DO UPDATE SET submitted=excluded.submitted,payload=excluded.payload',
          b.id,
          digest(b.visitor).toString('hex'),
          now,
          JSON.stringify(b.answers)
        );
        return send({ ok: true });
      }
      const user = sso || keys.find(([, key]) => equal('Bearer ' + key, hdr.authorization))?.[0];
      requireThat(user, 401);
      if (op === 'list')
        return send({
          user,
          spaces: all(
            'SELECT id,title,owner FROM space WHERE owner=? OR id IN(SELECT space FROM member WHERE name=?) ORDER BY title',
            user,
            user
          )
        });
      if (op === 'create') {
        const sid = id();
        run('INSERT INTO space VALUES(?,?,?)', sid, title(b.title), user);
        return send({ id: sid });
      }
      if (op === 'ai') return send(await ai(b, { model }));
      requireThat(typeof b.space === 'string');
      const space = get('SELECT * FROM space WHERE id=?', b.space);
      requireThat(
        space &&
          (space.owner === user ||
            get('SELECT name FROM member WHERE space=? AND name=?', b.space, user)),
        403
      );
      if (op === 'browse')
        return send({
          owner: space.owner,
          members: all('SELECT name FROM member WHERE space=?', b.space).map((m) => m.name),
          items: all(
            'SELECT id,title,kind,open,created,(SELECT COUNT(*) FROM answer WHERE item=item.id) AS total FROM item WHERE space=? ORDER BY created DESC',
            b.space
          )
        });
      if (op === 'add' || op === 'remove') {
        requireThat(space.owner === user, 403);
        requireThat(account(b.name) && b.name !== user && (!!proxyKey || Object.hasOwn(users, b.name)));
        run(
          op === 'add'
            ? 'INSERT OR IGNORE INTO member VALUES(?,?)'
            : 'DELETE FROM member WHERE space=? AND name=?',
          b.space,
          b.name
        );
        return send({ ok: true });
      }
      if (op === 'save' || op === 'publish') {
        const key = id(),
          publish = op === 'publish';
        let payload = b.plan;
        if (publish) {
          requireThat(Array.isArray(b.slides) && b.slides.length > 0 && b.slides.length <= 50);
          payload = { slides: b.slides.map(checkSlide), brand: b.brand };
        } else
          requireThat(
            Array.isArray(payload?.questions) &&
              payload.questions.length > 0 &&
              payload.questions.length <= 50
          );
        run(
          'INSERT INTO item VALUES(?,?,?,?,?,?,?)',
          key,
          b.space,
          title(b.title),
          publish ? 'survey' : 'plan',
          JSON.stringify(payload),
          publish ? 1 : 0,
          now
        );
        return send({ id: key });
      }
      requireThat(typeof b.id === 'string');
      const item = get('SELECT * FROM item WHERE id=? AND space=?', b.id, b.space);
      requireThat(item, 404);
      if (op === 'load')
        return send({
          title: item.title,
          data: JSON.parse(item.payload),
          answers: all(
            'SELECT submitted,payload FROM answer WHERE item=? ORDER BY submitted',
            b.id
          ).map((a) => ({ when: a.submitted, values: JSON.parse(a.payload) }))
        });
      if (op === 'toggle') {
        run('UPDATE item SET open=1-open WHERE id=? AND kind=?', b.id, 'survey');
        return send({ ok: true });
      }
      if (op === 'delete') {
        requireThat(space.owner === user, 403);
        run('DELETE FROM item WHERE id=?', b.id);
        return send({ ok: true });
      }
      requireThat(false, 400);
    } catch (error) {
      if (!res.headersSent) send({ error: 'Anfrage abgelehnt' }, error.status || 400);
      else res.end();
    }
  });
  server.on('close', () => db.close());
  return server;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.umask(0o077);
  const env = process.env;
  if (!env.ECHO_USERS && !env.ECHO_PROXY_KEY)
    throw Error('ECHO_USERS oder ECHO_PROXY_KEY erforderlich');
  echoServer({
    dbFile: env.ECHO_DB || 'echo.sqlite',
    users: JSON.parse(env.ECHO_USERS || '{}'),
    origin: env.ECHO_ORIGIN,
    model: env.ECHO_MODEL,
    proxyKey: env.ECHO_PROXY_KEY,
    requireSSO: env.ECHO_SSO_ONLY === '1'
  }).listen(Number(env.PORT || 8787), '127.0.0.1', () =>
    console.log('Echo 3 · http://127.0.0.1:' + (env.PORT || 8787))
  );
}
