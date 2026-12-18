'use strict';
const $ = (id) => document.getElementById(id);
function el(root, tag, text, cls) {
  const x = document.createElement(tag);
  if (text != null) x.textContent = text;
  if (cls) x.className = cls;
  root.appendChild(x);
  return x;
}
function status(text, bad = false, retry) {
  $('status').textContent = text;
  $('network').classList.toggle('bad', bad);
  $('retry').hidden = !retry;
  $('retry').onclick = retry || null;
}
function failure(e, retry) {
  status(e.message, true, retry);
  if ($('dialog').open) $('error').textContent = e.message;
}
function button(root, label, action, cls) {
  const x = el(root, 'button', label, cls);
  x.type = 'button';
  x.onclick = () =>
    Promise.resolve()
      .then(action)
      .catch((e) => failure(e));
  return x;
}

function field(root, label, value = '', length = 100, kind = 'text') {
  const box = el(root, 'label', label);
  const x = el(box, kind === 'area' ? 'textarea' : 'input');
  if (kind === 'area') x.rows = 3;
  else x.type = kind;
  if (kind === 'checkbox') {
    x.checked = !!value;
    box.prepend(x);
  } else {
    x.value = value;
    x.maxLength = length;
  }
  return x;
}
function options(x, map, value) {
  x.replaceChildren();
  for (const [id, title] of Object.entries(map)) el(x, 'option', title).value = id;
  if (value != null) x.value = value;
  return x;
}
function select(root, label, map, value) {
  const x = el(el(root, 'label', label), 'select');
  x.setAttribute('aria-label', label);
  return options(x, map, value);
}
function inputNumber(root, label, n, min, max) {
  const x = field(root, label, n, 6, 'number');
  x.min = min;
  x.max = max;
  x.required = true;
  return x;
}
function format(time) {
  return new Date(time).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
}
function row(root) {
  return el(root, 'div', null, 'line');
}
function hint(root, text) {
  return el(root, 'p', text, 'hint');
}
function dialog(title) {
  if (!$('dialog').open) seq++; // Reject a parallel refresh of the version being edited.
  $('dialog').dataset.report = '';
  $('dialogTitle').textContent = title;
  $('content').replaceChildren();
  $('error').textContent = '';
  if (!$('dialog').open) $('dialog').showModal();
  $('dialog').scrollTop = 0;
  return $('content');
}
function modal(title, action, label = 'Speichern') {
  const form = el(dialog(title), 'form');
  form.onsubmit = (event) => {
    event.preventDefault();
    Promise.resolve()
      .then(action)
      .catch((e) => failure(e));
  };
  return { form, submit: () => el(form, 'button', label, 'primary') };
}
$('close').onclick = () => $('dialog').close();
function only(id) {
  for (const k of ['login', 'dashboard', 'event']) $(k).hidden = k !== id;
}
const phases = { before: 'Vor dem Termin', live: 'Live', archive: 'Antwortarchiv' };
const states = { open: 'Offen', clarify: 'In Klärung', answered: 'Beantwortet', done: 'Umgesetzt' };
const visibility = {
  public: 'Freigegeben',
  pending: 'In Prüfung',
  hidden: 'Zurückgehalten',
  merged: 'Gebündelt'
};
const roles = {
  owner: 'Verwaltung',
  presenter: 'Vertretung',
  moderator: 'Moderation',
  answerer: 'Antwortredaktion'
};
const isFinal = (q) => ['answered', 'done'].includes(q.state);
const random = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
const initial = new URLSearchParams(location.hash.slice(1));
let mode = initial.has('event') ? 'view' : initial.has('stage') ? 'stage' : 'manage';
let id = initial.get(mode === 'view' ? 'event' : mode),
  room = initial.get('room') || 'main';
let secret = '',
  visitor = '',
  user = '',
  snapshot = null,
  busy = false,
  seq = 0,
  page = 0,
  stage = null,
  remembered = false;
let background = false,
  pendingGuest = false;
function blockWhileWaiting(value) {
  for (const name of ['event', 'nav', 'content', 'dashboard']) $(name).inert = value;
}
const selected = new Set();
function passForGuest() {
  const ticket = initial.get('ticket');
  if (ticket) return ticket;
  const name = 'echo5:questions:' + id;
  try {
    visitor = localStorage.getItem(name) || random();
    localStorage.setItem(name, visitor);
    remembered = true;
  } catch {
    visitor = random();
  }
  return visitor;
}
function url(route, options = {}) {
  const u = new URL('/events', location.origin);
  u.hash = new URLSearchParams({ [route]: id, room, ...options });
  return u.href;
}
async function request(body) {
  const headers = { 'Content-Type': 'application/json', 'X-Echo-Request': '5' };
  if (secret && mode === 'manage') headers.Authorization = 'Bearer ' + secret;
  let reply;
  try {
    reply = await fetch('/api/events', {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      redirect: 'error',
      signal: AbortSignal.timeout(12000)
    });
  } catch {
    throw Error('Keine Bestätigung vom Server. Verbindung prüfen und erneut versuchen.');
  }
  let value;
  try {
    value = await reply.json();
  } catch {
    throw Error('Keine gültige Antwort vom Echo-Teamserver.');
  }
  if (!reply.ok) {
    const message = {
      413: 'Die Eingabe ist zu groß.',
      429: 'Viele Zugriffe. Bitte in einer Minute erneut versuchen.'
    }[reply.status];
    throw Object.assign(Error(message || value.error || 'Die Anfrage ist fehlgeschlagen.'), {
      status: reply.status
    });
  }
  return value;
}
function clearEvent() {
  stopStage();
  snapshot = null;
  selected.clear();
  $('dialog').close();
  only(null);
  for (const key of [
    'content',
    'posts',
    'editor',
    'spot',
    'inbox',
    'suggest',
    'bulk',
    'pages',
    'tools',
    'title',
    'phase',
    'times',
    'room',
    'stats',
    'events'
  ])
    $(key).replaceChildren();
  $('question').value = $('search').value = '';
}
function adminNav() {
  $('nav').replaceChildren();
  if (id)
    button($('nav'), 'Übersicht', () => {
      clearEvent();
      id = null;
      room = 'main';
      seq++;
      history.replaceState(null, '', '/events');
      return dashboard();
    });
  button($('nav'), 'Abmelden', () => {
    secret = '';
    location.replace('/events?logout=1');
  });
}
async function dashboard() {
  const mine = ++seq;
  const { events, user: name } = await request({ op: 'list' });
  const metrics = (await request({ op: 'metrics' })).events;
  if (mine !== seq) return;
  user = name;
  $('who').textContent = user;
  if (id) return enter();
  only('dashboard');
  adminNav();
  $('events').replaceChildren();
  status(events.length + ' Veranstaltungen · ' + user);
  if (!events.length)
    hint(
      $('events'),
      'Lege deine erste Veranstaltung an. Für einen eingeladenen Zugang muss die Verwaltung dein Teamkonto freischalten.'
    );
  for (const e of events) {
    const x = el($('events'), 'div', null, 'card');
    el(x, 'small', phases[e.phase]);
    el(x, 'h3', e.title);
    hint(x, 'Erstellt am ' + format(e.created) + ' · ' + e.owner);
    const m = metrics.find((x) => x.id === e.id);
    if (m)
      el(
        x,
        'p',
        m.total +
          ' öffentlich · ' +
          m.open +
          ' offen · ' +
          m.answered +
          ' beantwortet · ' +
          m.done +
          ' umgesetzt · ' +
          m.votes +
          ' Stimmen'
      );
    button(x, 'Öffnen', () => {
      id = e.id;
      room = 'main';
      return enter();
    });
  }
}
async function authenticate(silent = false) {
  try {
    await dashboard();
  } catch (e) {
    only('login');
    secret = '';
    if (silent && e.status === 401) status('Bereit zur Anmeldung.');
    else failure(e);
  }
}
$('auth').onsubmit = (e) => {
  e.preventDefault();
  secret = $('key').value.trim();
  $('key').value = '';
  authenticate();
};
$('refreshList').onclick = () => dashboard().catch((e) => failure(e));
$('newEvent').onsubmit = async (e) => {
  e.preventDefault();
  if (busy) return;
  busy = true;
  try {
    const out = await request({
      op: 'create',
      title: $('name').value,
      restricted: $('access').value === 'restricted'
    });
    $('name').value = '';
    id = out.id;
    room = 'main';
    await enter();
  } catch (e) {
    failure(e);
  } finally {
    busy = false;
  }
};
function filterOptions() {
  const choices = {
    active: 'Offene Fragen',
    all: 'Alle öffentlichen',
    answered: 'Beantwortet und umgesetzt'
  };
  if (mode === 'manage')
    Object.assign(choices, {
      pending: 'In Prüfung',
      hidden: 'Zurückgehalten',
      everything: 'Alle inkl. Prüfung',
      late: 'Termin überschritten'
    });
  options(
    $('filter'),
    choices,
    mode === 'manage' ? 'everything' : snapshot.phase === 'archive' ? 'all' : 'active'
  );
}
async function enter() {
  snapshot = null;
  page = 0;
  selected.clear();
  $('search').value = '';
  $('question').value = '';
  if (mode === 'manage') {
    adminNav();
    history.replaceState(null, '', url('manage'));
  }
  if (mode === 'view')
    history.replaceState(null, '', url('event', initial.has('ticket') ? { ticket: visitor } : {}));
  only(null);
  status('Sitzung wird geladen …');
  await refresh(true);
}
async function refresh(force = false, notice = '') {
  if (!id || mode === 'stage') return;
  const current = ++seq;
  let next;
  try {
    next = await request({
      op: mode,
      id,
      room,
      visitor,
      revision: force ? undefined : snapshot?.revision,
      windowState: snapshot?.windowState
    });
  } catch (e) {
    if (current !== seq) return;
    if ([401, 403, 404].includes(e.status)) {
      clearEvent();
      if (mode === 'manage' && e.status === 401) only('login');
    }
    failure(e, () => refresh(true));
    return;
  }
  if (current !== seq) return;
  let redrawReport = false;
  if (!next.same && $('dialog').open && snapshot?.manage) {
    // Keep an editor's original control version for conflict detection. Never leave revoked
    // controls on screen, even if a private answer is currently being edited.
    const before = snapshot.manage,
      after = next.manage;
    if (before.role !== after.role || before.lead !== after.lead) {
      $('dialog').close();
      $('content').replaceChildren();
      notice = 'Deine Rolle oder die Leitung hat sich geändert. Bitte die neue Ansicht prüfen.';
    } else if ($('dialog').dataset.report) {
      redrawReport = true;
    } else {
      if (stage && !stage.closed) await publishStage();
      return;
    }
  }
  if (!next.same) {
    const first = !snapshot,
      archived = snapshot?.phase !== 'archive' && next.phase === 'archive';
    snapshot = next;
    if (first || archived) filterOptions();
    only('event');
    draw();
    if (redrawReport) {
      const top = $('dialog').scrollTop;
      report();
      $('dialog').scrollTop = top;
    }
  }
  if (notice || force || $('network').classList.contains('bad')) {
    status(notice || 'Verbunden · Der Stand wird automatisch aktualisiert.');
  }
  if (stage && !stage.closed)
    await publishStage().catch(() => status('Die Bühne konnte nicht aktualisiert werden.', true));
}
async function change(data, success, after) {
  const cmd = { id, room, visitor, ...data };
  if (mode === 'view') cmd.request = random();
  else cmd.control = snapshot.manage.control;
  const execute = async () => {
    if (busy) return;
    if (id !== cmd.id || room !== cmd.room) return;
    busy = true;
    seq++;
    pendingGuest = false;
    blockWhileWaiting(true);
    $('error').textContent = '';
    status('Bestätigung ausstehend …');
    try {
      const out = await request(cmd);
      $('dialog').close();
      selected.clear();
      if (data.op === 'erase') {
        clearEvent();
        id = null;
        room = 'main';
        history.replaceState(null, '', '/events');
        await dashboard();
        return;
      }
      if (out.room) {
        room = out.room;
        await enter();
      } else await refresh(true, success || 'Änderung bestätigt · ' + new Date().toLocaleTimeString('de-DE'));
      if (after && snapshot) after(out);
    } catch (e) {
      if ([401, 403, 404, 409].includes(e.status)) {
        $('dialog').close();
        await refresh(true);
      }
      pendingGuest = !e.status && mode === 'view';
      failure(e, pendingGuest ? execute : undefined);
    } finally {
      busy = false;
      blockWhileWaiting(pendingGuest);
    }
  };
  return execute();
}
$('room').onchange = () => {
  room = $('room').value;
  enter().catch((e) => failure(e));
};
$('ask').onsubmit = (e) => {
  e.preventDefault();
  if (!$('question').value.trim()) return status('Bitte eine Frage eingeben.', true);
  const text = $('question').value;
  change({ op: 'ask', text }, 'Frage empfangen. Den Status findest du unter „Meine Fragen“.', () => {
    if ($('question').value === text) $('question').value = '';
    suggest();
  });
};
$('question').oninput = suggest;
function suggest() {
  $('suggest').replaceChildren();
  function tokens(s) {
    return new Set(
      (s.toLowerCase().match(/[\p{L}\d]+/gu) || []).filter((w) => w.length >= 4 || /\d/.test(w))
    );
  }
  const input = tokens($('question').value);
  if (input.size < 2) return;
  const matches = snapshot.items
    .filter((x) => !isFinal(x) && !x.mine && !window.echoTopics.conflict5(x.text, $('question').value))
    .map((x) => [x, [...tokens(x.text)].filter((w) => input.has(w)).length])
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1]);
  if (matches.length) {
    const q = matches[0][0];
    hint($('suggest'), 'Ähnliches Thema · ' + q.text);
    if (!q.supported && snapshot.voteOpen)
      button($('suggest'), 'Diese Frage unterstützen', () =>
        change({ op: 'support', key: q.id, value: true }, 'Stimme bestätigt.')
      );
  }
}
function draw() {
  const s = snapshot,
    m = s.manage;
  $('who').textContent = m ? user + ' · ' + roles[m.role] : mode === 'stage' ? 'Bühne' : 'Teilnahme';
  $('phase').textContent = phases[s.phase] + ' · ' + s.rooms.find((r) => r.id === s.room).title;
  $('title').textContent = s.title;
  $('accessInfo').textContent = s.restricted ? 'Eine Stimme je Einladung' : 'Eine Stimme je Browserkennung';
  $('roomLine').hidden = s.rooms.length < 2 && !m;
  options($('room'), Object.fromEntries(s.rooms.map((r) => [r.id, r.title])), s.room);
  const timeline = [];
  for (const [kind, label] of [
    ['ask', 'Fragen'],
    ['vote', 'Abstimmung']
  ]) {
    const from = s.schedule?.[kind + 'Start'],
      to = s.schedule?.[kind + 'End'];
    if (from || to)
      timeline.push(label + (from ? ' ab ' + format(from) : '') + (to ? ' bis ' + format(to) : ''));
  }
  $('times').textContent = timeline.join(' · ');
  $('times').hidden = !timeline.length || s.phase === 'archive';
  $('tools').replaceChildren();
  $('editor').replaceChildren();
  $('guest').hidden = mode !== 'view';
  if (m) manageTools(m);
  if (mode === 'view') {
    $('ask').hidden = !s.askOpen;
    $('review').textContent = s.automatic
      ? 'Beiträge erscheinen sofort öffentlich.'
      : 'Vor Veröffentlichung prüft die Moderation deinen Beitrag.';
    const note =
      s.phase === 'archive'
        ? 'Lesemodus. '
        : (!s.askOpen ? 'Einreichung pausiert. ' : '') + (!s.voteOpen ? 'Abstimmung pausiert. ' : '');
    $('privacy').textContent =
      note +
      (s.restricted
        ? 'Wer den persönlichen Link besitzt, kann auch private Antworten lesen. Bitte vertraulich behandeln.'
        : remembered
          ? 'Echo merkt sich die Teilnahme auf diesem Gerät. Hier sind deine privaten Antworten sichtbar. Keine vertraulichen Angaben auf gemeinsam genutzten Geräten.'
          : 'Deine Teilnahme gilt nur für diese Seite. Nach dem Neuladen ist das private Postfach nicht mehr erreichbar.');
    $('mine').hidden = !s.inbox.length;
    const replies = s.inbox.filter((q) => q.private).length;
    $('mine').querySelector('summary').textContent =
      'Meine Fragen und privaten Antworten' + (replies ? ' · ' + replies + ' privat' : '');
    $('inbox').replaceChildren();
    for (const q of s.inbox) {
      const x = el($('inbox'), 'div', null, 'border');
      el(x, 'small', visibility[q.visibility]);
      el(x, 'p', q.text);
      if (q.private) el(x, 'p', 'Private Antwort · ' + q.private, 'private');
    }
    suggest();
  }
  $('spot').replaceChildren();
  const pin = s.items.find((q) => q.pinned && (!m || q.visibility === 'public'));
  if (pin) {
    const x = el($('spot'), 'div', null, 'card featured');
    el(x, 'small', 'Im Fokus der Leitung · ' + pin.votes + (pin.votes === 1 ? ' Stimme' : ' Stimmen'));
    el(x, 'p', pin.text);
    if (pin.reply) el(x, 'p', pin.reply, 'answer');
  }
  render();
}
for (const k of ['filter', 'sort', 'search'])
  $(k).oninput = () => {
    page = 0;
    selected.clear();
    render();
  };
const sorters = {
  popular: (a, b) => b.votes - a.votes || a.created - b.created,
  few: (a, b) => a.votes - b.votes || a.created - b.created,
  recent: (a, b) => b.created - a.created,
  first: (a, b) => a.created - b.created
};
function ordered() {
  const filter = $('filter').value,
    search = $('search').value.trim().toLocaleLowerCase('de');
  return snapshot.items
    .filter((q) => {
      if (
        search &&
        ![q.text, q.topic, q.reply, q.assignee].some((x) => x?.toLocaleLowerCase('de').includes(search))
      )
        return false;
      if (filter === 'everything') return true;
      if (filter === 'late') return !isFinal(q) && !!q.due && Date.parse(q.due) + 86400000 <= Date.now();
      if (filter === 'pending' || filter === 'hidden') return q.visibility === filter;
      if (q.visibility && q.visibility !== 'public') return false;
      return filter === 'all' || (filter === 'answered' ? isFinal(q) : !isFinal(q));
    })
    .sort(sorters[$('sort').value]);
}
function render() {
  const items = ordered(),
    s = snapshot,
    m = s.manage;
  const publicItems = s.items.filter((q) => !m || q.visibility === 'public');
  $('stats').textContent =
    publicItems.length +
    ' öffentlich · ' +
    publicItems.filter((q) => !isFinal(q)).length +
    ' offen' +
    (m ? ' · ' + s.items.filter((q) => q.visibility === 'pending').length + ' in Prüfung' : '');
  if (mode === 'stage' && !items.length && publicItems.length) {
    // Fallback for an all-answered room must not change the filter for the next new question.
    items.push(...publicItems.slice().sort(sorters.popular));
  }
  const limit = mode === 'stage' ? 5 : 20;
  const pages = Math.max(1, Math.ceil(items.length / limit));
  page = Math.min(page, pages - 1);
  const visible = items.slice(page * limit, (page + 1) * limit);
  $('posts').replaceChildren();
  $('bulk').replaceChildren();
  $('pages').replaceChildren();
  for (const key of selected) if (!visible.some((x) => x.id === key)) selected.delete(key);
  if (m?.moderate && visible.length) bulkTools(visible);
  for (const q of visible) post(q, m);
  if (!items.length)
    hint(
      $('posts'),
      s.items.length
        ? 'Keine Frage für diese Auswahl. Die Anzeige oder Suche ändern.'
        : 'Hier erscheinen die freigegebenen Fragen.'
    );
  if (pages > 1 && mode !== 'stage') {
    if (page > 0)
      button($('pages'), 'Zurück', () => {
        page--;
        render();
        $('heading').scrollIntoView();
      });
    el($('pages'), 'span', 'Seite ' + (page + 1) + ' von ' + pages);
    if (page + 1 < pages)
      button($('pages'), 'Weiter', () => {
        page++;
        render();
        $('heading').scrollIntoView();
      });
  }
}
function voteAllowed() {
  return mode === 'view' && snapshot.voteOpen;
}
function post(q, m) {
  const x = el($('posts'), 'article', null, 'card');
  x.id = 'q-' + q.id;
  const line = row(x);
  if (m?.moderate) {
    const cb = field(line, 'Auswählen', selected.has(q.id), 0, 'checkbox');
    cb.onchange = () => {
      if (cb.checked) selected.add(q.id);
      else selected.delete(q.id);
      bulkTools(ordered().slice(page * 20, page * 20 + 20));
    };
  }
  if (m) el(line, 'span', visibility[q.visibility], 'tag' + (q.visibility === 'public' ? '' : ' warning'));
  el(line, 'span', states[q.state], 'tag');
  if (q.topic) el(line, 'span', q.topic, 'tag');
  if (m && q.sources.length > 1) el(line, 'span', q.sources.length + ' Originale', 'tag');
  if (q.mine) el(line, 'span', 'Eigene Frage', 'tag');
  el(x, 'h3', q.text);
  const votes = row(x);
  el(votes, 'span', q.votes + (q.votes === 1 ? ' Stimme' : ' Stimmen'), 'votes');
  if (voteAllowed()) {
    const btn = button(votes, q.supported ? 'Stimme zurücknehmen' : 'Unterstützen', () =>
      change(
        { op: 'support', key: q.id, value: !q.supported },
        q.supported ? 'Stimme zurückgenommen.' : 'Stimme bestätigt.'
      )
    );
    btn.setAttribute('aria-pressed', String(q.supported));
  }
  el(votes, 'time', format(q.created));
  if (q.reply) el(x, 'p', q.reply, 'answer');
  for (const link of q.links) {
    const other = snapshot.items.find((x) => x.id === link.id);
    if (other) {
      hint(
        x,
        (link.kind === 'related' ? 'Verwandt' : 'Gegenposition') +
          ' · ' +
          other.text +
          ' · ' +
          other.votes +
          (other.votes === 1 ? ' Stimme' : ' Stimmen') +
          (m ? ' · ' + visibility[other.visibility] : '')
      );
      if (m?.moderate && (other.visibility !== 'public' || q.visibility !== 'public'))
        button(x, 'Verbindung lösen', () =>
          change({ op: 'link', key: q.id, other: other.id, kind: 'unlink' })
        );
    }
  }
  if (q.poll) poll(x, q);
  if (m) {
    if (q.assignee || q.due || q.note)
      el(x, 'p', 'Intern · ' + [q.assignee, q.due, q.note].filter(Boolean).join(' · '), 'private');
    if (q.sources.some((x) => x.private)) hint(x, 'Private Antwort hinterlegt');
    actions(x, q, m);
  }
}
function poll(x, q) {
  const p = q.poll,
    total = p.counts.reduce((a, b) => a + b, 0);
  const box = el(x, 'div', null, 'border');
  const paused = !snapshot.voteOpen || (q.visibility && q.visibility !== 'public');
  const state = !p.open ? 'beendet' : paused ? 'pausiert' : 'offen';
  el(box, 'small', 'Nachfrage · ' + total + (total === 1 ? ' Antwort · ' : ' Antworten · ') + state);
  el(box, 'p', p.title);
  p.options.forEach((v, i) => {
    const line = row(box);
    if (voteAllowed() && p.open) {
      const b = button(line, v, () =>
        change({ op: 'respond', key: q.id, poll: p.id, choice: i }, 'Antwort bestätigt.')
      );
      b.setAttribute('aria-pressed', String(p.choice === i));
    } else el(line, 'span', v);
    el(line, 'span', p.counts[i] + ' · ' + (total ? Math.round((p.counts[i] / total) * 100) : 0) + ' %');
    const bar = el(box, 'progress');
    bar.max = total || 1;
    bar.value = p.counts[i];
    bar.setAttribute('aria-label', v);
  });
}

function manageTools(m) {
  const box = el($('editor'), 'div', null, 'card');
  const controls = row(box);
  el(controls, 'strong', 'Leitung · ' + m.leader);
  if (!m.lead && m.present)
    button(controls, 'Leitung übernehmen', () => {
      if (confirm('Die bisherige Leitung verliert die Steuerung. Jetzt übernehmen?'))
        return change({ op: 'take' });
    });
  const stat =
    snapshot.phase === 'archive'
      ? 'Archiv · keine Einreichungen'
      : [
          snapshot.askOpen ? 'Einreichung offen' : 'Einreichung pausiert',
          snapshot.voteOpen ? 'Abstimmung offen' : 'Abstimmung pausiert',
          snapshot.automatic ? 'Direkte Veröffentlichung' : 'Mit Freigabe'
        ].join(' · ');
  hint(box, stat);
  if (m.expires) hint(box, 'Automatische Löschung am ' + format(m.expires));
  if (m.lead) button(controls, 'Ablauf & Räume', settingsDialog, 'primary');
  if (m.lead && !m.owner)
    button(controls, 'Leitung zurückgeben', () => {
      if (confirm('Leitung an ' + m.ownerName + ' zurückgeben?'))
        return change({ op: 'pass', name: m.ownerName });
    });
  if (m.owner) button(controls, 'Team & Aufbewahrung', accessDialog);
  if (!snapshot.restricted) button($('tools'), 'Link & QR-Code', () => share(url('event')));
  else if (m.owner) button($('tools'), 'Einladungen', inviteDialog);
  button($('tools'), 'Bühne öffnen', openStage);
  button($('tools'), 'Bericht', report);
}
function bulkTools(visible) {
  const parent = $('bulk');
  parent.replaceChildren();
  const all = visible.every((q) => selected.has(q.id));
  button(parent, all ? 'Auswahl aufheben' : 'Seite auswählen', () => {
    selected.clear();
    if (!all) for (const q of visible) selected.add(q.id);
    render();
  });
  if (!selected.size) return;
  button(
    parent,
    selected.size + ' gemeinsam bearbeiten',
    () => {
      const keys = [...selected];
      const { form, submit } = modal(
        'Auswahl bearbeiten',
        () => change({ op: 'bulk', keys, action: action.value, topic: topic.value }),
        'Auswahl bestätigen'
      );
      const action = select(form, 'Aktion', {
        public: 'Freigeben',
        pending: 'Erneut prüfen',
        hidden: 'Zurückhalten',
        topic: 'Thema setzen',
        answered: 'Als beantwortet markieren'
      });
      const topic = field(form, 'Thema · leer zum Entfernen', '', 50);
      topic.parentElement.hidden = true;
      action.onchange = () => (topic.parentElement.hidden = action.value !== 'topic');
      hint(
        form,
        'Die Aktion betrifft auch Beiträge mit anderem Freigabestatus. Beim Freigeben werden vorhandene öffentliche Antworten sichtbar.'
      );
      for (const k of keys) el(form, 'p', snapshot.items.find((q) => q.id === k).text, 'border');
      submit();
    },
    'primary'
  );
}
function actions(x, q, m) {
  const l = row(x);
  if (m.moderate) {
    const show = q.visibility === 'public';
    if (!show)
      button(l, 'Freigeben', () => change({ op: 'bulk', keys: [q.id], action: 'public' }), 'primary');
    if (q.visibility !== 'hidden')
      button(l, 'Zurückhalten', () => change({ op: 'bulk', keys: [q.id], action: 'hidden' }));
    if (q.visibility === 'hidden')
      button(l, 'Erneut prüfen', () => change({ op: 'bulk', keys: [q.id], action: 'pending' }));
    if (q.visibility !== 'hidden' && snapshot.items.some((o) => o.id !== q.id && o.visibility !== 'hidden'))
      button(l, 'Vergleichen', () => compare(q));
    if (q.undo)
      button(l, 'Trennen', () => {
        if (
          confirm(
            'Letzte Zusammenführung lösen? Frühere Stimmen kehren zu den Originalen zurück. Neue Gruppenstimmen bleiben an der Hauptfrage.'
          )
        )
          return change({ op: 'split', key: q.id, other: q.undo });
      });
    if (m.lead && show) {
      button(l, q.pinned ? 'Fokus lösen' : 'Hervorheben', () => change({ op: 'pin', key: q.id }));
      if (!q.poll && snapshot.phase !== 'archive') button(l, 'Nachfrage starten', () => startPoll(q));
    }
    if (m.lead && q.poll?.open) button(l, 'Nachfrage beenden', () => change({ op: 'pollClose', key: q.id }));
  }
  if (m.answer) {
    button(l, 'Antwort & Status', () => answer(q));
    button(l, q.sources.length > 1 ? 'Originale & privat antworten' : 'Privat antworten', () =>
      privateReply(q)
    );
  }
}
function settingsDialog() {
  const { form, submit } = modal('Ablauf der Veranstaltung', () =>
    change({
      op: 'settings',
      phase: phase.value,
      questions: questions.checked,
      voting: voting.checked,
      automatic: automatic.checked,
      schedule: Object.fromEntries(
        Object.entries(inputs).map(([k, x]) => [k, x.value ? new Date(x.value).getTime() : 0])
      )
    })
  );
  const phase = select(form, 'Phase', phases, snapshot.phase);
  const gates = el(form, 'div');
  const questions = field(gates, 'Neue Fragen erlauben', snapshot.questions, 0, 'checkbox');
  const voting = field(
    gates,
    'Unterstützung und Antworten auf Nachfragen erlauben',
    snapshot.voting,
    0,
    'checkbox'
  );
  const automatic = field(
    gates,
    'Neue Fragen ohne Prüfung veröffentlichen',
    snapshot.automatic,
    0,
    'checkbox'
  );
  const schedule = el(gates, 'details');
  el(schedule, 'summary', 'Zeitfenster für Fragen und Abstimmung');
  hint(
    schedule,
    'Alle Zeiten in ' +
      Intl.DateTimeFormat().resolvedOptions().timeZone +
      '. Leere Felder lassen die jeweilige Grenze offen. Manuelles Pausieren und das Archiv sperren auch innerhalb eines Zeitfensters.'
  );
  const inputs = {};
  for (const [k, label] of Object.entries({
    askStart: 'Fragen ab',
    askEnd: 'Fragen bis',
    voteStart: 'Abstimmung ab',
    voteEnd: 'Abstimmung bis'
  })) {
    const timestamp = snapshot.schedule?.[k];
    const value = timestamp
      ? new Date(timestamp - 60000 * new Date(timestamp).getTimezoneOffset()).toISOString().slice(0, 16)
      : '';
    inputs[k] = field(schedule, label, value, 32, 'datetime-local');
    inputs[k].max = '9999-12-31T23:59';
    inputs[k].min = '1970-01-02T00:00';
    if (value) schedule.open = true;
  }
  phase.onchange = () => (gates.hidden = phase.value === 'archive');
  phase.onchange();
  hint(
    form,
    'Gilt für alle Räume. Vor dem Termin und live gelten dieselben Stimmen. Das Archiv ist für Gäste schreibgeschützt. Die Redaktion kann weiter antworten.'
  );
  submit();
  const create = el($('content'), 'form', null, 'border');
  const title = field(create, 'Neuer Raum', '', 70);
  title.required = true;
  hint(
    create,
    'Alle Räume einer Veranstaltung sind für alle ihre Teilnehmenden erreichbar. Beim Anlegen werden ungespeicherte Ablaufänderungen verworfen.'
  );
  el(create, 'button', 'Raum anlegen');
  create.onsubmit = (e) => {
    e.preventDefault();
    change({ op: 'room', title: title.value });
  };
}
function accessDialog() {
  const m = snapshot.manage;
  const { form, submit } = modal(
    'Team & Aufbewahrung',
    () => change({ op: 'grant', name: name.value.trim(), role: role.value, days: +days.value }),
    'Zugriff erteilen oder aktualisieren'
  );
  const name = field(form, 'Teamkonto', '', 120);
  name.required = true;
  const role = select(form, 'Rolle', {
    moderator: 'Moderation',
    answerer: 'Antwortredaktion',
    presenter: 'Vertretung'
  });
  const days = inputNumber(form, 'Zugang für Tage', 7, 1, 365);
  hint(
    form,
    'Alle Rollen lesen auch interne Angaben und private Antworten. Die Redaktion beantwortet Fragen, die Moderation prüft und gruppiert zusätzlich. Die Vertretung kann auch die Leitung übernehmen.'
  );
  submit();
  for (const a of m.roles) {
    const item = el($('content'), 'div', null, 'border');
    el(item, 'strong', a.name + ' · ' + roles[a.role]);
    hint(item, 'Bis ' + format(a.untilTime));
    const actions = row(item);
    button(actions, 'Ändern', () => {
      name.value = a.name;
      role.value = a.role;
      name.focus();
    });
    if (m.lead && a.role === 'presenter')
      button(actions, 'Leitung übergeben', () => change({ op: 'pass', name: a.name }));
    button(actions, 'Zugang entziehen', () => change({ op: 'revoke', name: a.name }), 'danger');
  }
  const life = el($('content'), 'form', null, 'border');
  el(life, 'h3', 'Löschung');
  hint(life, m.expires ? 'Löschung am ' + format(m.expires) : 'Bis zur manuellen Löschung gespeichert.');
  const until = inputNumber(life, 'Tage ab jetzt · 0 hebt die Frist auf', 30, 0, 3650);
  el(life, 'button', 'Frist setzen');
  life.onsubmit = (e) => {
    e.preventDefault();
    if (confirm('Die Löschung betrifft alle Räume, Stimmen und Antworten. Frist übernehmen?'))
      change({ op: 'expire', days: +until.value });
  };
  const danger = el($('content'), 'div', null, 'border');
  button(
    danger,
    'Veranstaltung löschen',
    () => {
      if (
        confirm('Diese Veranstaltung mit allen Räumen, Stimmen, Antworten und Einladungen endgültig löschen?')
      )
        return change({ op: 'erase' });
    },
    'danger'
  );
}
function startPoll(q) {
  const { form, submit } = modal(
    'Nachfrage an alle',
    () =>
      change({
        op: 'poll',
        key: q.id,
        title: title.value,
        options: answers.value
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
      }),
    'Nachfrage veröffentlichen'
  );
  const title = field(form, 'Frage', q.text.slice(0, 200), 200, 'area');
  title.required = true;
  const answers = field(
    form,
    'Zwei bis zehn Möglichkeiten · eine pro Zeile',
    'Ja\nNein\nUnsicher',
    810,
    'area'
  );
  answers.required = true;
  hint(
    form,
    'Eine Nachfrage pro Frage. Der Stand ist sofort für alle sichtbar. Bei pausierter Abstimmung werden Antworten erst nach Freigabe angenommen.'
  );
  submit();
}
function answer(q) {
  const { form, submit } = modal('Antwort & Status', () =>
    change({
      op: 'answer',
      key: q.id,
      reply: reply.value,
      state: state.value,
      assignee: who.value,
      due: due.value,
      note: note.value
    })
  );
  el(form, 'p', q.text);
  const state = select(form, 'Öffentlicher Status', states, q.state);
  const reply = field(form, 'Öffentliche Antwort', q.reply, 1500, 'area');
  hint(form, 'Status und Antwort werden mit Freigabe der Frage öffentlich sichtbar.');
  const who = field(form, 'Intern · zuständige Stelle', q.assignee, 80);
  const due = field(form, 'Intern · Termin', q.due, 0, 'date');
  const note = field(form, 'Interne Notiz', q.note, 500, 'area');
  submit();
}
function privateReply(q) {
  const { form, submit } = modal(
    'Privat antworten',
    () => change({ op: 'private', key: q.id, source: source.value, reply: reply.value }),
    'Private Antwort speichern'
  );
  const source = select(
    form,
    'Originalfrage und Empfänger',
    Object.fromEntries(q.sources.map((s, i) => [s.id, i + 1 + ' · ' + s.text]))
  );
  const text = el(form, 'p');
  const reply = field(form, 'Private Antwort · leer zum Entfernen', '', 1000, 'area');
  source.onchange = () => {
    const original = q.sources.find((x) => x.id === source.value);
    text.textContent = original.text;
    reply.value = original.private;
  };
  source.onchange();
  hint(
    form,
    'Sichtbar nur für das Team und die ursprüngliche Browserkennung bzw. Einladung. Bei Wechsel des Empfängers gehen ungespeicherte Änderungen verloren.'
  );
  submit();
}
async function compare(q) {
  const box = dialog('Fragen vergleichen');
  el(box, 'small', 'Hauptfrage · ' + q.votes + ' Stimmen');
  el(box, 'p', q.text);
  const choices = snapshot.items.filter((x) => x.id !== q.id && x.visibility !== 'hidden');
  if (!choices.length) {
    hint(box, 'Keine weitere aktive Frage. Bitte einen zurückgehaltenen Beitrag zuerst erneut prüfen.');
    return;
  }
  const words = (t) => new Set(t.toLocaleLowerCase('de').match(/[\p{L}\d]+/gu) || []);
  const a = words(q.text);
  const score = (x) => [...words(x.text)].filter((w) => a.has(w)).length;
  choices.sort((x, y) => score(y) - score(x));
  const other = select(
    box,
    'Zweite Frage · nach gemeinsamen Wörtern',
    Object.fromEntries(choices.map((x) => [x.id, x.text]))
  );
  const result = el(box, 'div');
  let preview = 0;
  other.onchange = async () => {
    const requestId = ++preview;
    const b = choices.find((x) => x.id === other.value);
    result.replaceChildren();
    el(result, 'p', b.text);
    const buttons = row(result);
    for (const [kind, label] of [
      ['related', 'Verwandtes Thema'],
      ['opposite', 'Gegenposition']
    ]) {
      button(buttons, label, () => change({ op: 'link', key: q.id, other: b.id, kind }));
    }
    if (q.links.some((x) => x.id === b.id))
      button(buttons, 'Verbindung lösen', () =>
        change({ op: 'link', key: q.id, other: b.id, kind: 'unlink' })
      );
    hint(
      result,
      'Verknüpfungen behalten getrennte Stimmen. Sie erscheinen erst, wenn beide Fragen freigegeben sind.'
    );
    if (q.links.length || b.links.length || q.poll?.open || b.poll?.open) {
      hint(
        result,
        'Vor dem Zusammenführen bitte alle Verbindungen an beiden Fragen lösen und aktive Nachfragen beenden.'
      );
      return;
    }
    try {
      const data = await request({ op: 'preview', id, room, key: q.id, other: b.id });
      if (preview !== requestId || !result.isConnected) return;
      const details = el(result, 'div', null, 'border');
      el(details, 'strong', 'Gemeinsam ' + data.count + ' Stimmen · ' + data.overlap + ' Überschneidungen');
      if (data.caution) el(details, 'strong', data.caution, 'private');
      const tokensA = words(q.text),
        tokensB = words(b.text);
      const diff = [
        ...[...tokensA].filter((w) => !tokensB.has(w)),
        ...[...tokensB].filter((w) => !tokensA.has(w))
      ];
      if (diff.length) el(details, 'p', 'Unterschiedliche Wörter und Zahlen · ' + diff.join(', '), 'private');
      hint(
        details,
        'Nur bei identischer Bedeutung bündeln. Orte, Fristen, Zahlen und Verneinungen prüfen. Hauptfrage und deren Freigabe gelten fort. Zweiter Wortlaut und Antwort bleiben bei der Redaktion.'
      );
      button(
        details,
        'Gleiche Frage · zusammenführen',
        () => {
          if (data.caution && !confirm(data.caution + ' Wirklich Stimmen zusammenführen?')) return;
          return change({ op: 'join', key: q.id, other: b.id, count: data.count, overlap: data.overlap });
        },
        'primary'
      );
    } catch (e) {
      if (preview === requestId && result.isConnected) failure(e);
    }
  };
  return other.onchange();
}
function download(name, content, type = 'application/json') {
  const href = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}
function report() {
  const box = dialog('Öffentlicher Bericht');
  $('dialog').dataset.report = 'yes';
  const qs = snapshot.items.filter((q) => q.visibility === 'public').sort(sorters.popular);
  const rows = qs.map(({ text, votes, state, topic, reply, poll }) => ({
    Frage: text,
    Stimmen: votes,
    Status: states[state],
    Thema: topic,
    Antwort: reply,
    Nachfrage: poll ? { Frage: poll.title, Optionen: poll.options, Stimmen: poll.counts } : undefined
  }));
  const top = qs.slice(0, 10),
    answered = top.filter(isFinal);
  el(box, 'h3', answered.length + ' von ' + top.length + ' Topfragen beantwortet oder umgesetzt');
  for (const [k, v] of Object.entries(states)) hint(box, v + ' · ' + qs.filter((x) => x.state === k).length);
  hint(box, 'Nur öffentliche Beiträge dieses Raums. Prüfe Inhalte vor dem Weitergeben.');
  if (rows.length) {
    const actions = row(box);
    button(actions, 'Als JSON', () => download('Echo-Antworten.json', JSON.stringify(rows, null, 2)));
    button(actions, 'Als Text', () =>
      download(
        'Echo-Antworten.txt',
        rows.map((x) => x.Stimmen + ' · ' + x.Frage + '\n' + x.Status + ' · ' + x.Antwort).join('\n\n'),
        'text/plain'
      )
    );
  }
  for (const q of rows)
    el(box, 'p', q.Stimmen + ' · ' + q.Frage + '\n' + q.Status + ' · ' + q.Antwort, 'border');
}
function share(link) {
  const box = dialog('Link für Teilnehmende');
  const input = field(box, 'Teilnahmelink', link, 2000);
  input.readOnly = true;
  const note = hint(box, 'Derselbe Link gilt vor, während und nach dem Termin.');
  button(box, 'Link kopieren', async () => {
    try {
      await navigator.clipboard.writeText(link);
      note.textContent = 'Link kopiert.';
    } catch {
      input.select();
      note.textContent = 'Link markiert. Bitte über das Gerätemenü kopieren.';
    }
  });
  const qr = qrcode(0, 'M');
  qr.addData(link);
  qr.make();
  const url = qr.createDataURL(7, 28);
  const image = el(box, 'img');
  image.src = url;
  image.alt = 'QR-Code für den Teilnahmelink';
  const a = el(box, 'a', 'QR-Code speichern');
  a.href = url;
  a.download = 'Echo-Teilnahme.gif';
}
function inviteDialog() {
  const { form, submit } = modal(
    'Persönliche Einladungen',
    () => change({ op: 'invite', n: +n.value }, 'Einladungen angelegt.', showTickets),
    'Einladungen erzeugen'
  );
  const n = inputNumber(form, 'Anzahl', 1, 1, 100);
  hint(
    form,
    'Eine Stimme je Link und Frage. Bei Weitergabe ist auch das private Postfach für weitere Personen sichtbar. Kopiere oder sichere die Links direkt nach dem Erzeugen.'
  );
  submit();
  for (const a of snapshot.manage.invites) {
    const line = row($('content'));
    el(line, 'span', 'Einladung ' + a.receipt.slice(0, 10));
    button(line, 'Widerrufen', () => {
      if (confirm('Zugang sofort sperren? Bereits abgegebene Stimmen bleiben erhalten.'))
        return change({ op: 'uninvite', receipt: a.receipt });
    });
  }
}
function showTickets(out) {
  const box = dialog('Einladungen jetzt sichern');
  const links = out.passes.map((x) => [x.receipt.slice(0, 10), url('event', { ticket: x.ticket })]);
  hint(
    box,
    'Nach Schließen des Fensters sind die Links nicht wieder abrufbar. Je Link eine Person einladen.'
  );
  button(box, 'Links speichern', () =>
    download('Echo-Einladungen.txt', links.map((x) => x.join(' ')).join('\n'), 'text/plain')
  );
  for (const [name, href] of links) {
    const input = field(box, 'Einladung ' + name, href, 2000);
    input.readOnly = true;
    input.onfocus = () => input.select();
  }
}

let lastStage = 0;
function openStage() {
  if (stage && !stage.closed) {
    stage.focus();
    return publishStage();
  }
  stage = window.open(url('stage'), '_blank');
  if (!stage) status('Bitte das Öffnen des Bühnenfensters erlauben.', true);
}
async function publishStage() {
  if (!stage || stage.closed || !id || mode !== 'manage' || !snapshot) return;
  const target = stage,
    current = id,
    currentRoom = room;
  const data = await request({ op: 'stage', id, room });
  if (target === stage && id === current && room === currentRoom && !target.closed)
    target.postMessage({ type: 'echo5-stage', data }, location.origin);
}
function stopStage() {
  if (stage && !stage.closed) stage.postMessage({ type: 'echo5-stop' }, location.origin);
  stage = null;
}
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin) return;
  if (mode === 'manage' && e.source === stage && e.data?.type === 'echo5-ready')
    publishStage().catch((e) => failure(e));
  if (mode !== 'stage' || e.source !== window.opener) return;
  if (e.data?.type === 'echo5-stop') {
    clearEvent();
    status('Bühne beendet.');
    return;
  }
  if (e.data?.type !== 'echo5-stage') return;
  if (snapshot && e.data.data.revision < snapshot.revision) return;
  const first = !snapshot || e.data.data.room !== snapshot.room || e.data.data.phase !== snapshot.phase;
  lastStage = Date.now();
  snapshot = e.data.data;
  if (first) filterOptions();
  only('event');
  draw();
  status('Bühne · Top 5 nach Stimmen');
});
function launch() {
  if (location.pathname !== '/events') {
    status('Für dauerhafte Veranstaltungen bitte den Echo-Teamserver starten und /events öffnen.', true);
    return;
  }
  if (mode !== 'manage' && !/^[a-f0-9]{32}$/.test(id || '')) {
    status('Unvollständiger Link. Bitte die Einladung erneut öffnen.', true);
    return;
  }
  if (mode === 'stage') {
    document.body.classList.add('stage');
    if (!window.opener) {
      status('Die Bühne über die Veranstaltungsverwaltung öffnen.', true);
      return;
    }
    window.opener.postMessage({ type: 'echo5-ready' }, location.origin);
    setInterval(() => {
      if (snapshot && Date.now() - lastStage > 15000)
        status('Verbindung zur Leitung unterbrochen. Letzten Stand prüfen.', true);
    }, 5000);
    return;
  }
  if (mode === 'view') {
    visitor = passForGuest();
    enter().catch((e) => failure(e));
  } else {
    if (new URLSearchParams(location.search).has('logout')) {
      history.replaceState(null, '', '/events');
      only('login');
      status('Teamschlüssel entfernt. Eine vorgeschaltete SSO-Sitzung bleibt bestehen.');
    } else authenticate(true);
  }
  window.addEventListener('pagehide', stopStage);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && snapshot && !busy && !pendingGuest) refresh().catch((e) => failure(e));
  });
  setInterval(async () => {
    if (!snapshot || busy || pendingGuest || background) return;
    background = true;
    try {
      await refresh();
    } catch (e) {
      failure(e);
    } finally {
      background = false;
    }
  }, 3000);
}
launch();
