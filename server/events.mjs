// Event Q&A is independent of the optional WebRTC fast path. All changes commit before a reply.
import { readFileSync } from 'node:fs';
import { randomBytes, createHash } from 'node:crypto';
const random = () => randomBytes(16).toString('hex');
const hash = (s) => createHash('sha256').update(s).digest('hex');
const isKey = (s) => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s);
const final = (q) => q.state === 'answered' || q.state === 'done';
function guard(ok, status = 400, eventHint = 'Eingaben prüfen.') {
  if (!ok) throw Object.assign(Error(eventHint), { status, eventHint });
}
function clean(s, length, required = false) {
  guard(typeof s === 'string' && s.length <= length && (!required || s.trim()));
  return s.trim();
}
function date(s) {
  if (s === '') return '';
  guard(
    typeof s === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(s) &&
      Number.isFinite(Date.parse(s)) &&
      new Date(s).toISOString().slice(0, 10) === s
  );
  return s;
}
function access(ok) {
  guard(ok, 403, 'Zugriff fehlt oder wurde entzogen. Bitte die Einladung prüfen.');
}
function checkVersion(ok) {
  guard(ok, 409, 'Inzwischen hat sich etwas geändert. Bitte aktualisieren und die Auswahl erneut prüfen.');
}

// Client times are display hints. Only server time grants the write at a boundary.
function windows(value) {
  guard(value && typeof value === 'object' && !Array.isArray(value));
  const result = {};
  for (const kind of ['ask', 'vote']) {
    const start = value[kind + 'Start'],
      end = value[kind + 'End'];
    guard(
      [start, end].every((t) => Number.isSafeInteger(t) && t >= 0 && t < 253402300800000),
      400,
      'Bitte gültige Zeiten angeben.'
    );
    guard(!start || !end || start < end, 400, 'Das Ende muss nach dem Beginn liegen.');
    result[kind + 'Start'] = start;
    result[kind + 'End'] = end;
  }
  return result;
}
function availability(settings, time) {
  const schedule = settings.schedule || {};
  const inside = (kind) =>
    (!schedule[kind + 'Start'] || time >= schedule[kind + 'Start']) &&
    (!schedule[kind + 'End'] || time < schedule[kind + 'End']);
  const enabled = settings.phase !== 'archive';
  const askOpen = enabled && settings.questions && inside('ask');
  const voteOpen = enabled && settings.voting && inside('vote');
  return { askOpen, voteOpen, windowState: Number(askOpen) + 2 * Number(voteOpen) };
}
function resources(html, qa) {
  const load = (name) => readFileSync(new URL(name, import.meta.url));
  const qrHeader = html.indexOf('// QR Code Generator for JavaScript');
  guard(qrHeader > 0);
  const qr = html.slice(
    html.lastIndexOf('<script>', qrHeader) + '<script>'.length,
    html.indexOf('</script>', qrHeader)
  );
  const assets = new Map([
    ['/events', ['text/html', load('events.html')]],
    ['/events.js', ['text/javascript', load('events.js')]],
    ['/events-qa.js', ['text/javascript', 'window.echoTopics = (()=>{' + qa + '})();']],
    ['/events.css', ['text/css', load('events.css')]],
    ['/events-qr.js', ['text/javascript', qr]]
  ]);
  return function serve(path, res) {
    if (!assets.has(path)) return false;
    const [mime, body] = assets.get(path);
    res.writeHead(200, {
      'Content-Type': mime + '; charset=utf-8',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy':
        "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; frame-ancestors 'none'; form-action 'none'; base-uri 'none'"
    });
    res.end(body);
    return true;
  };
}

export function createEvents(db, html, { validUser }) {
  const qa =
    html.split('<script id="echo-qa">')[1].split('</script>')[0] + '\nreturn {similarity, conflict5};';
  const { similarity, conflict5 } = Function(qa)();
  const serve = resources(html, qa);
  db.exec(
    'CREATE TABLE IF NOT EXISTS event5 (id TEXT PRIMARY KEY, title TEXT NOT NULL, owner TEXT NOT NULL, leader TEXT NOT NULL, created INTEGER, expires INTEGER, revision INTEGER, control INTEGER, settings TEXT NOT NULL);' +
      'CREATE TABLE IF NOT EXISTS event5_role (event TEXT REFERENCES event5 ON DELETE CASCADE, name TEXT, role TEXT, untilTime INTEGER, PRIMARY KEY(event,name));' +
      'CREATE TABLE IF NOT EXISTS event5_invitation (event TEXT REFERENCES event5 ON DELETE CASCADE, receipt TEXT, secret TEXT, PRIMARY KEY(event,receipt), UNIQUE(event,secret));' +
      'CREATE TABLE IF NOT EXISTS event5_question (event TEXT REFERENCES event5 ON DELETE CASCADE, id TEXT, room TEXT, author TEXT, created INTEGER, data TEXT, PRIMARY KEY(event,id));' +
      'CREATE INDEX IF NOT EXISTS event5_byroom ON event5_question(event,room);' +
      'CREATE TABLE IF NOT EXISTS event5_vote (event TEXT, question TEXT, voter TEXT, PRIMARY KEY(event,question,voter), FOREIGN KEY(event,question) REFERENCES event5_question(event,id) ON DELETE CASCADE);' +
      'CREATE TABLE IF NOT EXISTS event5_choice (event TEXT, question TEXT, voter TEXT, choice INTEGER, PRIMARY KEY(event,question,voter), FOREIGN KEY(event,question) REFERENCES event5_question(event,id) ON DELETE CASCADE);' +
      'CREATE TABLE IF NOT EXISTS event5_receipt (event TEXT REFERENCES event5 ON DELETE CASCADE, actor TEXT, request TEXT, action TEXT, PRIMARY KEY(event,actor,request));'
  );
  const get = (s, ...a) => db.prepare(s).get(...a);
  const all = (s, ...a) => db.prepare(s).all(...a);
  const run = (s, ...a) => db.prepare(s).run(...a);
  const purge = () => run('DELETE FROM event5 WHERE expires>0 AND expires<=?', Date.now());
  purge();
  const timer = setInterval(() => {
    try {
      purge();
    } catch {
      /* Retry during the next sweep. */
    }
  }, 60000);
  timer.unref();

  function readRoom(e, room) {
    const questions = all(
      'SELECT id,author,created,data FROM event5_question WHERE event=? AND room=? ORDER BY rowid',
      e.id,
      room
    ).map(({ id, author, created, data }) => ({
      id,
      author,
      created,
      ...JSON.parse(data),
      voters: new Set(),
      children: []
    }));
    const byId = new Map(questions.map((q) => [q.id, q]));
    for (const q of questions) if (q.parent) byId.get(q.parent).children.push(q);
    const votes = all(
      'SELECT v.question,v.voter FROM event5_vote v JOIN event5_question q ON v.event=q.event AND v.question=q.id WHERE q.event=? AND q.room=?',
      e.id,
      room
    );
    for (const { question, voter } of votes) {
      let q = byId.get(question);
      while (q) {
        q.voters.add(voter);
        q = byId.get(q.parent);
      }
    }
    const choices = all(
      'SELECT c.* FROM event5_choice c JOIN event5_question q ON c.event=q.event AND c.question=q.id WHERE q.event=? AND q.room=?',
      e.id,
      room
    );
    for (const q of questions)
      if (q.poll) {
        q.counts = q.poll.options.map(() => 0);
        q.picks = new Map();
      }
    for (const c of choices) {
      const q = byId.get(c.question);
      q.picks.set(c.voter, c.choice);
      q.counts[c.choice]++;
    }
    const roots = questions.filter((q) => !q.parent);
    const root = (key) => {
      const q = byId.get(key);
      checkVersion(q && !q.parent);
      return q;
    };
    return { questions, roots, root };
  }
  function save(e, q) {
    const { id, author, created, children, voters, picks, counts, ...data } = q;
    run('UPDATE event5_question SET data=? WHERE event=? AND id=?', JSON.stringify(data), e.id, id);
  }
  // Votes belong to their original questions. A merge creates an edge only, a split deletes
  // the newest edge. A withdrawal removes this voter on every descendant, including nested groups.
  function family(q) {
    const list = [q];
    for (const x of list) list.push(...x.children);
    return list;
  }
  function preview(a, b) {
    guard(a !== b && a.visibility !== 'hidden' && b.visibility !== 'hidden');
    const count = new Set([...a.voters, ...b.voters]).size;
    return {
      count,
      overlap: a.voters.size + b.voters.size - count,
      similarity: similarity(a.text, b.text),
      caution: conflict5(a.text, b.text)
    };
  }
  function permissions(e, user, now) {
    const r = get(
      'SELECT role,untilTime FROM event5_role WHERE event=? AND name=? AND untilTime>?',
      e.id,
      user,
      now
    );
    const role = e.owner === user ? 'owner' : r?.role;
    access(role);
    const owner = role === 'owner',
      present = owner || role === 'presenter';
    const moderate = present || role === 'moderator';
    return {
      role,
      owner,
      present,
      lead: present && e.leader === user,
      moderate,
      answer: moderate || role === 'answerer'
    };
  }
  function snapshot(e, room, visitor, rights, who) {
    const { questions, roots } = readRoom(e, room);
    const visible = (q) => !q.parent && q.visibility === 'public';
    const approved = new Set(roots.filter(visible).map((q) => q.id));
    const data = {
      title: e.title,
      revision: e.revision,
      room,
      ...e.settings,
      items: roots
        .filter((q) => rights || visible(q))
        .map((q) => {
          const item = {
            id: q.id,
            created: q.created,
            text: q.text,
            votes: q.voters.size,
            state: q.state,
            reply: q.reply,
            topic: q.topic,
            pinned: !!q.pinned,
            // The team must be able to unlink withheld questions without publishing them again.
            links: rights ? q.links : q.links.filter((x) => approved.has(x.id)),
            mine: false,
            supported: q.voters.has(visitor)
          };
          if (q.poll) item.poll = { ...q.poll, counts: q.counts, choice: q.picks.get(visitor) };
          if (visitor) item.mine = family(q).some((x) => x.author === visitor);
          if (rights) {
            item.visibility = q.visibility;
            item.assignee = q.assignee;
            item.due = q.due;
            item.note = q.note;
            item.sources = family(q).map((x) => ({
              id: x.id,
              text: x.text,
              private: x.private,
              visibility: x.visibility,
              reply: x.reply
            }));
            item.undo = q.children.sort((a, b) => b.joined - a.joined)[0]?.id;
          }
          return item;
        })
    };
    if (visitor)
      data.inbox = questions
        .filter((q) => q.author === visitor)
        .map((q) => ({ text: q.text, visibility: q.parent ? 'merged' : q.visibility, private: q.private }));
    if (rights) {
      data.manage = {
        ...rights,
        who,
        control: e.control,
        leader: e.leader,
        ownerName: e.owner,
        expires: e.expires
      };
      if (rights.owner) {
        data.manage.roles = all(
          'SELECT name,role,untilTime FROM event5_role WHERE event=? AND untilTime>?',
          e.id,
          Date.now()
        );
        if (e.settings.restricted)
          data.manage.invites = all('SELECT receipt FROM event5_invitation WHERE event=?', e.id);
      }
    }
    return data;
  }

  function perform(user, b) {
    const now = Date.now(),
      { op, id } = b;
    if (op === 'metrics') {
      const { events } = perform(user, { op: 'list' });
      return {
        events: events.map(({ id, title }) => {
          const { settings } = get('SELECT settings FROM event5 WHERE id=?', id);
          const qs = JSON.parse(settings)
            .rooms.flatMap((r) => readRoom({ id }, r.id).roots)
            .filter((q) => q.visibility === 'public');
          return {
            id,
            title,
            total: qs.length,
            open: qs.filter((q) => !final(q)).length,
            answered: qs.filter((q) => q.state === 'answered').length,
            done: qs.filter((q) => q.state === 'done').length,
            votes: qs.reduce((n, q) => n + q.voters.size, 0)
          };
        })
      };
    }
    if (op === 'list' || op === 'create') {
      guard(user, 401, 'Mit Teamschlüssel oder über SSO anmelden.');
      if (op === 'list')
        return {
          user,
          events: all(
            'SELECT e.id,e.title,e.created,e.owner,e.expires,e.settings FROM event5 e WHERE (e.owner=? OR e.id IN (SELECT event FROM event5_role WHERE name=? AND untilTime>?)) AND (e.expires=0 OR e.expires>?) ORDER BY e.created DESC',
            user,
            user,
            now,
            now
          ).map(({ settings, ...row }) => ({ ...row, phase: JSON.parse(settings).phase }))
        };
      const key = random();
      const settings = {
        phase: 'before',
        questions: true,
        voting: true,
        automatic: false,
        restricted: b.restricted === true,
        rooms: [{ id: 'main', title: 'Hauptraum' }]
      };
      run(
        'INSERT INTO event5 VALUES(?,?,?,?,?,?,?,?,?)',
        key,
        clean(b.title, 100, true),
        user,
        user,
        now,
        0,
        1,
        1,
        JSON.stringify(settings)
      );
      return { id: key };
    }
    guard(isKey(id));
    const e = get('SELECT * FROM event5 WHERE id=? AND (expires=0 OR expires>?)', id, now);
    guard(e, 404, 'Veranstaltung nicht gefunden oder abgelaufen.');
    e.settings = JSON.parse(e.settings);
    const s = e.settings,
      room = b.room || 'main';
    guard(
      s.rooms.some((r) => r.id === room),
      404,
      'Raum nicht gefunden.'
    );
    const guest = ['view', 'ask', 'support', 'respond'].includes(op);
    let visitor = null,
      rights;
    if (guest) {
      guard(isKey(b.visitor));
      visitor = hash(id + ':' + b.visitor);
      if (s.restricted)
        access(get('SELECT 1 FROM event5_invitation WHERE event=? AND secret=?', id, visitor));
    } else {
      guard(user, 401, 'Bitte erneut anmelden.');
      rights = permissions(e, user, now);
    }
    const limits = availability(s, now);
    if (op === 'view' || op === 'manage' || op === 'stage') {
      // A time boundary does not change the stored revision.
      if (b.revision === e.revision && b.windowState === limits.windowState) return { same: true };
      return { ...snapshot(e, room, visitor, op === 'manage' ? rights : null, user), ...limits };
    }
    if (op === 'preview') {
      access(rights.moderate);
      const { root } = readRoom(e, room);
      return preview(root(b.key), root(b.other));
    }
    const actor = visitor || user;
    if (guest) {
      guard(isKey(b.request));
      const prior = get(
        'SELECT action FROM event5_receipt WHERE event=? AND actor=? AND request=?',
        id,
        actor,
        b.request
      );
      if (prior) {
        checkVersion(prior.action === hash(JSON.stringify(b)));
        return { ok: true, duplicate: true };
      }
      guard(s.phase !== 'archive', 409, 'Diese Veranstaltung ist bereits im Archiv.');
      run('INSERT INTO event5_receipt VALUES(?,?,?,?)', id, actor, b.request, hash(JSON.stringify(b)));
    } else {
      checkVersion(b.control === e.control);
      e.control++;
    }
    const result = { ok: true };
    if (op === 'ask') {
      guard(limits.askOpen, 409, 'Die Fragensammlung ist pausiert.');
      const text = clean(b.text, 500, true);
      const stats = get(
        'SELECT COUNT(*) AS n, sum(author=?) AS own FROM event5_question WHERE event=? AND room=?',
        visitor,
        id,
        room
      );
      guard(stats.n < 2000 && stats.own < 30, 409, 'Das Beitragslimit für diesen Raum ist erreicht.');
      const q = {
        text,
        visibility: s.automatic ? 'public' : 'pending',
        parent: null,
        state: 'open',
        topic: '',
        reply: '',
        assignee: '',
        due: '',
        note: '',
        private: '',
        links: []
      };
      run(
        'INSERT INTO event5_question VALUES(?,?,?,?,?,?)',
        id,
        random(),
        room,
        visitor,
        now,
        JSON.stringify(q)
      );
    } else if (op === 'support' || op === 'respond') {
      guard(limits.voteOpen, 409, 'Das Abstimmen ist pausiert.');
      const { root } = readRoom(e, room);
      const q = root(b.key);
      // A stale ballot is a room update, not a revoked invitation.
      checkVersion(q.visibility === 'public');
      if (op === 'respond') {
        checkVersion(q.poll?.open && b.poll === q.poll.id);
        guard(Number.isInteger(b.choice) && q.poll.options[b.choice] != null);
        run('INSERT OR REPLACE INTO event5_choice VALUES(?,?,?,?)', id, q.id, visitor, b.choice);
      } else {
        guard(typeof b.value === 'boolean');
        if (b.value) {
          // A repeat on an already supported group must not create another vote on split.
          if (!q.voters.has(visitor)) run('INSERT INTO event5_vote VALUES(?,?,?)', id, q.id, visitor);
        } else {
          const del = db.prepare('DELETE FROM event5_vote WHERE event=? AND question=? AND voter=?');
          for (const x of family(q)) del.run(id, x.id, visitor);
        }
      }
    } else if (op === 'settings') {
      access(rights.lead);
      guard(['before', 'live', 'archive'].includes(b.phase));
      for (const k of ['questions', 'voting', 'automatic']) {
        guard(typeof b[k] === 'boolean');
        s[k] = b[k];
      }
      if (b.schedule !== undefined) s.schedule = windows(b.schedule);
      s.phase = b.phase;
    } else if (op === 'room') {
      access(rights.lead);
      guard(s.rooms.length < 30, 400, 'Maximal 30 Räume pro Veranstaltung.');
      const title = clean(b.title, 70, true);
      guard(!s.rooms.some((x) => x.title === title), 409, 'Der Raumname wird bereits verwendet.');
      result.room = random();
      s.rooms.push({ id: result.room, title });
    } else if (op === 'grant' || op === 'revoke') {
      access(rights.owner);
      guard(typeof b.name === 'string' && b.name !== e.owner);
      if (op === 'grant') {
        guard(validUser(b.name), 400, 'Bitte ein bestehendes Teamkonto angeben.');
        guard(['moderator', 'presenter', 'answerer'].includes(b.role));
        guard(Number.isInteger(b.days) && b.days > 0 && b.days <= 365);
        run(
          'INSERT OR REPLACE INTO event5_role VALUES(?,?,?,?)',
          id,
          b.name,
          b.role,
          now + b.days * 86400000
        );
      } else run('DELETE FROM event5_role WHERE event=? AND name=?', id, b.name);
      if (e.leader === b.name && (op === 'revoke' || b.role !== 'presenter')) e.leader = e.owner;
    } else if (op === 'take') {
      access(rights.present);
      e.leader = user;
    } else if (op === 'pass') {
      access(rights.lead);
      guard(typeof b.name === 'string');
      access(permissions(e, b.name, now).present);
      e.leader = b.name;
    } else if (op === 'expire') {
      access(rights.owner);
      guard(Number.isInteger(b.days) && b.days >= 0 && b.days <= 3650);
      e.expires = b.days ? now + b.days * 86400000 : 0;
    } else if (op === 'erase') {
      access(rights.owner);
      run('DELETE FROM event5 WHERE id=?', id);
      return result;
    } else if (op === 'invite' || op === 'uninvite') {
      access(rights.owner && s.restricted);
      if (op === 'invite') {
        guard(Number.isInteger(b.n) && b.n > 0 && b.n <= 100);
        result.passes = [];
        for (let i = 0; i < b.n; i++) {
          const receipt = random(),
            ticket = random();
          run('INSERT INTO event5_invitation VALUES(?,?,?)', id, receipt, hash(id + ':' + ticket));
          result.passes.push({ receipt, ticket });
        }
      } else {
        guard(isKey(b.receipt));
        run('DELETE FROM event5_invitation WHERE event=? AND receipt=?', id, b.receipt);
      }
    } else {
      modify({ e, b, rights, room });
    }
    run(
      'UPDATE event5 SET leader=?,settings=?,revision=revision+1,control=?,expires=? WHERE id=?',
      e.leader,
      JSON.stringify(s),
      e.control,
      e.expires,
      id
    );
    return result;
  }

  function modify({ e, b, rights, room }) {
    const { root, roots } = readRoom(e, room);
    if (b.op === 'bulk') {
      access(rights.moderate);
      guard(Array.isArray(b.keys) && b.keys.length > 0 && b.keys.length <= 100);
      const posts = b.keys.map(root);
      guard(['public', 'pending', 'hidden', 'topic', 'answered'].includes(b.action));
      for (const q of posts) {
        if (b.action === 'topic') q.topic = clean(b.topic, 50);
        else if (b.action === 'answered') q.state = 'answered';
        else {
          q.visibility = b.action;
          if (q.visibility !== 'public') q.pinned = false;
        }
        save(e, q);
      }
      return;
    }
    const q = root(b.key);
    if (b.op === 'answer') {
      access(rights.answer);
      guard(['open', 'clarify', 'answered', 'done'].includes(b.state));
      q.state = b.state;
      q.reply = clean(b.reply, 1500);
      q.assignee = clean(b.assignee, 80);
      q.note = clean(b.note, 500);
      q.due = date(b.due);
    } else if (b.op === 'private') {
      access(rights.answer);
      const source = family(q).find((x) => x.id === b.source);
      checkVersion(source);
      source.private = clean(b.reply, 1000);
      save(e, source);
      return;
    } else {
      access(rights.moderate);
      if (b.op === 'join') {
        const other = root(b.other);
        const summary = preview(q, other);
        checkVersion(b.count === summary.count && b.overlap === summary.overlap);
        guard(!other.poll?.open && !q.poll?.open, 409, 'Bitte zuerst die laufende Nachfrage schließen.');
        guard(
          !other.links.length && !q.links.length,
          409,
          'Vor dem Bündeln die thematischen Verbindungen lösen.'
        );
        // Keep both question records intact. In particular do not promote a private/pending answer.
        other.parent = q.id;
        other.pinned = false;
        other.joined = e.control;
        save(e, other);
        return;
      } else if (b.op === 'split') {
        const other = q.children.sort((a, b) => b.joined - a.joined)[0];
        checkVersion(other && other.id === b.other);
        other.parent = null;
        delete other.joined;
        save(e, other);
        return;
      } else if (b.op === 'link') {
        const other = root(b.other);
        guard(q !== other && ['related', 'opposite', 'unlink'].includes(b.kind));
        for (const [x, y] of [
          [q, other],
          [other, q]
        ]) {
          x.links = x.links.filter((t) => t.id !== y.id);
          if (b.kind !== 'unlink') x.links.push({ id: y.id, kind: b.kind });
          save(e, x);
        }
        return;
      } else if (b.op === 'pin') {
        access(rights.lead);
        guard(q.visibility === 'public');
        for (const r of roots)
          if (r.pinned && r !== q) {
            r.pinned = false;
            save(e, r);
          }
        q.pinned = !q.pinned;
      } else if (b.op === 'poll') {
        access(rights.lead);
        guard(q.visibility === 'public' && !q.poll && e.settings.phase !== 'archive');
        guard(Array.isArray(b.options) && b.options.length >= 2 && b.options.length <= 10);
        const options = b.options.map((x) => clean(x, 80, true));
        guard(new Set(options.map((x) => x.toLocaleLowerCase('de'))).size === options.length);
        q.poll = { id: random(), title: clean(b.title, 200, true), options, open: true };
      } else if (b.op === 'pollClose') {
        access(rights.lead);
        checkVersion(q.poll?.open);
        q.poll.open = false;
      } else guard(false);
    }
    save(e, q);
  }
  // A role can lapse while the session is idle. Retire it before reading the revision
  // so a former presenter never regains control merely by receiving a new invitation.
  function expireRoles(id, now) {
    if (!get('SELECT 1 FROM event5_role WHERE event=? AND untilTime<=?', id, now)) return;
    db.exec('BEGIN IMMEDIATE');
    try {
      const removed = all('DELETE FROM event5_role WHERE event=? AND untilTime<=? RETURNING name', id, now);
      if (removed.length) {
        run(
          "UPDATE event5 SET leader=CASE WHEN leader=owner OR EXISTS (SELECT 1 FROM event5_role WHERE event=? AND name=event5.leader AND role='presenter') THEN leader ELSE owner END, control=control+1, revision=revision+1 WHERE id=?",
          id,
          id
        );
      }
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  function request(user, b) {
    if (user && isKey(b.id)) expireRoles(b.id, Date.now());
    // All operations are synchronous. Writes serialize across connections too.
    if (['view', 'manage', 'stage', 'preview', 'list', 'metrics'].includes(b.op)) return perform(user, b);
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = perform(user, b);
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  return { serve, request, close: () => clearInterval(timer) };
}
