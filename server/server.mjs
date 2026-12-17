// Optional first-party persistence for Echo. The live WebRTC app does not depend on this process.
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { createHmac, createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
// Use the exact same type checks as the offline client. Only the repository's own static code runs.
const model = html.split('<script id="echo-model">')[1].split('</script>')[0];
const { accepts, validate, publicQuestion, groups, quiz, funnel } = Function(
  model + '\nreturn {accepts,validate,publicQuestion,groups,quiz,funnel}'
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
  requireThat(q && kinds.has(q.kind) && !quiz(q) && q.kind !== 'podium' && !validate(q));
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
  const quiz = input.mode === 'quiz' || input.mode === 'survey';
  const prompt =
    input.mode === 'survey'
      ? 'Entwirf auf Deutsch bis zu fünf Fragen als JSON mit items als Liste von {kind,title,required,opts}. kind ist rating, short, choice oder multi. required ist Boolean. Für choice oder multi gibt es 2 bis 8 kurze Optionen als Stringliste opts. Thema: '
      : quiz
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
  hook,
  hookSecret,
  hookUser,
  transport = fetch,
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
  // Outbound destinations come only from the operator. Store receipts, never answer content.
  if (hook) {
    const u = new URL(hook);
    requireThat(
      u.protocol === 'https:' &&
        !u.username &&
        !u.password &&
        !!hookSecret &&
        hookSecret.length >= 32 &&
        account(hookUser)
    );
  }
  db.exec(
    'CREATE TABLE IF NOT EXISTS receipt (id TEXT PRIMARY KEY, label TEXT, state TEXT, updated INTEGER, attempts INTEGER);' +
      'CREATE TABLE IF NOT EXISTS automation (item TEXT PRIMARY KEY REFERENCES item ON DELETE CASCADE, owner TEXT);' +
      'CREATE TABLE IF NOT EXISTS progress(item TEXT REFERENCES item ON DELETE CASCADE, visitor TEXT, slide INTEGER, field INTEGER, seen INTEGER, moved INTEGER, time INTEGER, PRIMARY KEY(item,visitor,slide,field));'
  );
  function canDeliver(user) {
    return !!hook && user === hookUser;
  }
  async function deliver(user, event) {
    requireThat(canDeliver(user), 403);
    const body = JSON.stringify(event);
    const key = digest(JSON.stringify([user, hook, body])).toString('hex');
    const old = get('SELECT * FROM receipt WHERE id=?', key);
    if (old && (old.state === 'sent' || (old.state === 'sending' && old.updated > Date.now() - 30000)))
      return { state: old.state, duplicate: true };
    run(
      "INSERT INTO receipt VALUES(?,?,'sending',?,1) ON CONFLICT(id) DO UPDATE SET state='sending',updated=excluded.updated,attempts=receipt.attempts+1",
      key,
      event.type,
      Date.now()
    );
    let state = 'failed';
    try {
      const result = await transport(hook, {
        method: 'POST',
        redirect: 'error',
        headers: {
          'content-type': 'application/json',
          'idempotency-key': key,
          'x-echo-signature': createHmac('sha256', hookSecret).update(body).digest('hex')
        },
        body,
        signal: AbortSignal.timeout(6000)
      });
      if (result.ok) state = 'sent';
      await result.body?.cancel();
    } catch {}
    run('UPDATE receipt SET state=?,updated=? WHERE id=?', state, Date.now(), key);
    return { state, duplicate: false };
  }
  function summaryEvent(b) {
    const valid = (x) => Number.isSafeInteger(x) && x >= 0 && x < 1e8;
    requireThat(/^[a-f0-9]{32}$/.test(b.session) && typeof b.session === 'string');
    const event = { type: 'live.report', session: b.session };
    if (b.counts != null) {
      requireThat(Array.isArray(b.counts) && b.counts.length <= 50 && b.counts.every(valid));
      event.counts = b.counts;
    }
    if (b.active != null) {
      requireThat(valid(b.active));
      event.active = b.active;
    }
    if (b.qa != null) {
      requireThat(valid(b.qa));
      event.qa = b.qa;
    }
    requireThat(Object.keys(event).length > 2);
    return event;
  }
  function closeEvent(id) {
    return {
      type: 'survey.closed',
      survey: id,
      submissions: get('SELECT COUNT(*) AS n FROM answer WHERE item=?', id).n
    };
  }
  function loadFunnel(id, k, q) {
    const visits = new Map();
    for (const x of all(
      'SELECT visitor,field,moved FROM progress WHERE item=? AND slide=? ORDER BY time,rowid',
      id,
      k
    )) {
      const v = visits.get(x.visitor) || { seen: [], forward: [] };
      v.seen.push(x.field);
      if (x.moved) v.forward.push(x.field);
      v.last = x.field;
      visits.set(x.visitor, v);
    }
    const answers = new Map(
      all('SELECT visitor,payload FROM answer WHERE item=?', id).map((x) => [
        x.visitor,
        JSON.parse(x.payload)[k]
      ])
    );
    return funnel(q, visits, answers);
  }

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
        if (/^\/vendor\/(?:pdf(?:\.worker|\.renderer)?\.min|fflate)\.mjs$/.test(path)) {
          res.writeHead(200, {
            'Content-Type': 'text/javascript; charset=utf-8',
            'Cache-Control': 'no-cache'
          });
          res.end(readFileSync(new URL('..' + path, import.meta.url)));
          return;
        }
        if (path === '/api/status') return send({ echo: 4, ai: !!model });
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
      requireThat(hdr['content-type'] === 'application/json' && hdr['x-echo-request'] === '4', 415);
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
      if (op === 'read' || op === 'submit' || op === 'visit') {
        requireThat(typeof b.id === 'string');
        const form = get(
          "SELECT title,payload FROM item WHERE id=? AND kind='survey' AND open=1",
          b.id
        );
        requireThat(form, 404);
        const payload = JSON.parse(form.payload);
        if (op === 'read') return send({ title: form.title, ...payload });
        requireThat(typeof b.visitor === 'string' && /^[a-f0-9]{32}$/.test(b.visitor));
        if (op === 'visit') {
          const q = payload.slides[b.k];
          requireThat(
            Number.isInteger(b.k) &&
              Number.isInteger(b.i) &&
              q?.flow &&
              q.parts?.[b.i] &&
              ['seen', 'forward'].includes(b.event)
          );
          run(
            'INSERT INTO progress VALUES(?,?,?,?,1,?,?) ON CONFLICT(item,visitor,slide,field) DO UPDATE SET moved=max(moved,excluded.moved),time=excluded.time',
            b.id,
            digest(b.visitor).toString('hex'),
            b.k,
            b.i,
            Number(b.event === 'forward'),
            now
          );
          return send({ ok: true });
        }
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
      if (op === 'dispatch') return send(await deliver(user, summaryEvent(b)));
      if (op === 'receipts') {
        requireThat(canDeliver(user), 403);
        return send({
          destination: new URL(hook).hostname,
          entries: all(
            'SELECT label,state,updated,attempts FROM receipt ORDER BY updated DESC LIMIT 10'
          )
        });
      }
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
          delivery: canDeliver(user) && space.owner === user,
          members: all('SELECT name FROM member WHERE space=?', b.space).map((m) => m.name),
          items: all(
            'SELECT id,title,kind,open,created,EXISTS(SELECT 1 FROM automation WHERE automation.item=item.id) AS automatic,(SELECT COUNT(*) FROM answer WHERE item=item.id) AS total FROM item WHERE space=? ORDER BY created DESC',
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
          funnels: JSON.parse(item.payload).slides?.map((q, i) =>
            q.flow ? loadFunnel(b.id, i, q) : null
          ),
          answers: all(
            'SELECT submitted,payload FROM answer WHERE item=? ORDER BY submitted',
            b.id
          ).map((a) => ({ when: a.submitted, values: JSON.parse(a.payload) }))
        });
      if (op === 'automation' || op === 'resend') {
        requireThat(canDeliver(user) && space.owner === user && item.kind === 'survey', 403);
        if (op === 'resend') {
          requireThat(!item.open);
          return send(await deliver(user, closeEvent(b.id)));
        }
        requireThat(typeof b.enabled === 'boolean' && item.open);
        if (b.enabled) run('INSERT OR REPLACE INTO automation VALUES(?,?)', b.id, user);
        else run('DELETE FROM automation WHERE item=?', b.id);
        return send({ ok: true });
      }
      if (op === 'toggle') {
        run('UPDATE item SET open=1-open WHERE id=? AND kind=?', b.id, 'survey');
        if (item.open) {
          const rule = get('SELECT owner FROM automation WHERE item=?', b.id);
          if (rule)
            return send({
              ok: true,
              delivery: canDeliver(rule.owner)
                ? await deliver(rule.owner, closeEvent(b.id))
                : { state: 'failed' }
            });
        }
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
    hook: env.ECHO_WEBHOOK,
    hookSecret: env.ECHO_WEBHOOK_SECRET,
    hookUser: env.ECHO_WEBHOOK_USER,
    requireSSO: env.ECHO_SSO_ONLY === '1'
  }).listen(Number(env.PORT || 8787), '127.0.0.1', () =>
    console.log('Echo 4 · http://127.0.0.1:' + (env.PORT || 8787))
  );
}
