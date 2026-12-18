'use strict';
const $ = (id) => document.getElementById(id);

// Only labels marked by the application are bilingual. Questions, names and poll
// options stay plain strings, even if a participant enters an exact UI label.
const languageKey = 'echo-ui-lang';
let language = 'de';
try {
  if (sessionStorage.getItem(languageKey) === 'en') language = 'en';
} catch {
  // The switch works in memory when storage is disabled.
}

const t =
  (de, en) =>
  (lang = language) =>
    lang === 'en' ? en : de;
const localized = (value, lang) => (typeof value === 'function' ? value(lang) : value);
const combine =
  (...parts) =>
  (lang = language) =>
    parts.map((p) => localized(p, lang)).join('');

// Bind the label's text node, never the surrounding form control. A WeakMap lets
// polling discard old results without retaining their content or listeners.
const updates = new WeakMap();
function bind(node, key, value) {
  if (typeof value === 'function')
    updates.set(node, () => {
      node[key] = value();
    });
  node[key] = localized(value);
}
function write(node, value) {
  const text = document.createTextNode('');
  bind(text, 'data', value);
  node.replaceChildren(text);
}
function applyLanguage() {
  document.documentElement.lang = language;
  const nodes = document.createTreeWalker(document, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) updates.get(nodes.currentNode)?.();
  for (const button of document.querySelectorAll('button.language')) {
    button.lang = language === 'de' ? 'en' : 'de';
    button.textContent = language === 'de' ? 'English' : 'Deutsch';
  }
}
for (const node of document.querySelectorAll('[data-en]'))
  bind(node.firstChild, 'data', t(node.firstChild.data.trim(), node.dataset.en));
for (const node of document.querySelectorAll('[data-placeholder-en]'))
  bind(node, 'placeholder', t(node.placeholder, node.dataset.placeholderEn));
for (const button of document.querySelectorAll('button.language'))
  button.onclick = () => {
    language = button.lang;
    try {
      sessionStorage.setItem(languageKey, language);
    } catch {
      // Keep the choice for the current page.
    }
    applyLanguage();
  };
applyLanguage();

function roomLabel(room) {
  return room.id === 'main' && room.title === 'Hauptraum' ? t('Hauptraum', 'Main room') : room.title;
}

const messages = new Map([
  ['Anfrage abgelehnt', 'Request rejected.'],
  ['Eingaben prüfen.', 'Check your entries.'],
  [
    'Zugriff fehlt oder wurde entzogen. Bitte die Einladung prüfen.',
    'Access is missing or has been revoked. Check your invitation.'
  ],
  [
    'Inzwischen hat sich etwas geändert. Bitte aktualisieren und die Auswahl erneut prüfen.',
    'Something has changed. Refresh and check your selection again.'
  ],
  ['Bitte gültige Zeiten angeben.', 'Enter valid times.'],
  ['Das Ende muss nach dem Beginn liegen.', 'The end must be after the start.'],
  ['Mit Teamschlüssel oder über SSO anmelden.', 'Sign in with a team key or SSO.'],
  ['Veranstaltung nicht gefunden oder abgelaufen.', 'Event not found or expired.'],
  ['Raum nicht gefunden.', 'Room not found.'],
  ['Bitte erneut anmelden.', 'Sign in again.'],
  ['Diese Veranstaltung ist bereits im Archiv.', 'This event is already archived.'],
  ['Die Fragensammlung ist pausiert.', 'Question submissions are paused.'],
  ['Das Beitragslimit für diesen Raum ist erreicht.', 'This room has reached its submission limit.'],
  ['Das Abstimmen ist pausiert.', 'Voting is paused.'],
  ['Maximal 30 Räume pro Veranstaltung.', 'An event can have up to 30 rooms.'],
  ['Der Raumname wird bereits verwendet.', 'That room name is already in use.'],
  ['Bitte ein bestehendes Teamkonto angeben.', 'Enter an existing team account.'],
  ['Bitte zuerst die laufende Nachfrage schließen.', 'Close the active follow-up poll first.'],
  ['Vor dem Bündeln die thematischen Verbindungen lösen.', 'Remove topic links before merging.'],
  [
    'Andere Begriffe oder Orte. Bitte einzeln prüfen.',
    'The terms or places differ. Review each question separately.'
  ],
  ['Ort oder Zeitpunkt prüfen.', 'Check the place or time.'],
  ...Object.entries({
    Verneinung: 'Negation',
    Richtung: 'Direction',
    'Zahl oder Zeitpunkt': 'Number or time',
    Frageziel: 'Question intent'
  }).map(([de, en]) => [
    de + ' unterscheidet sich. Wortlaut einzeln prüfen.',
    en + ' differs. Check each question’s wording.'
  ]),
  [
    'Keine Bestätigung vom Server. Verbindung prüfen und erneut versuchen.',
    'No confirmation from the server. Check your connection and try again.'
  ],
  ['Keine gültige Antwort vom Echo-Teamserver.', 'Invalid response from the Echo team server.'],
  ['Die Eingabe ist zu groß.', 'The input is too large.'],
  ['Viele Zugriffe. Bitte in einer Minute erneut versuchen.', 'Too many requests. Try again in a minute.'],
  ['Die Anfrage ist fehlgeschlagen.', 'The request failed.']
]);
const message = (text) => t(text, messages.get(text) || text);

function voteCount(n) {
  return combine(n, n === 1 ? t(' Stimme', ' vote') : t(' Stimmen', ' votes'));
}

function el(root, tag, text, cls) {
  const x = document.createElement(tag);
  if (text != null) write(x, text);
  if (cls) x.className = cls;
  root.appendChild(x);
  return x;
}
function status(text, bad = false, retry) {
  write($('status'), text);
  $('network').classList.toggle('bad', bad);
  $('retry').hidden = !retry;
  $('retry').onclick = retry || null;
}
function failure(e, retry) {
  const notice = message(e.message);
  status(notice, true, retry);
  if ($('dialog').open) write($('error'), notice);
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
  bind(x, 'ariaLabel', label);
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
  return (lang = language) =>
    new Date(time).toLocaleString(lang === 'en' ? 'en-GB' : 'de-DE', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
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
  write($('dialogTitle'), title);
  $('content').replaceChildren();
  $('error').textContent = '';
  if (!$('dialog').open) $('dialog').showModal();
  $('dialog').scrollTop = 0;
  return $('content');
}
function modal(title, action, label = t('Speichern', 'Save')) {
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
const phases = {
  before: t('Vor dem Termin', 'Before the event'),
  live: 'Live',
  archive: t('Antwortarchiv', 'Answer archive')
};
const states = {
  open: t('Offen', 'Open'),
  clarify: t('In Klärung', 'Under review'),
  answered: t('Beantwortet', 'Answered'),
  done: t('Umgesetzt', 'Implemented')
};
const visibility = {
  public: t('Freigegeben', 'Approved'),
  pending: t('In Prüfung', 'Pending approval'),
  hidden: t('Zurückgehalten', 'Withheld'),
  merged: t('Gebündelt', 'Merged')
};
const roles = {
  owner: t('Verwaltung', 'Administrator'),
  presenter: t('Vertretung', 'Deputy host'),
  moderator: t('Moderation', 'Moderator'),
  answerer: t('Antwortredaktion', 'Answer editor')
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
    button($('nav'), t('Übersicht', 'Overview'), () => {
      clearEvent();
      id = null;
      room = 'main';
      seq++;
      history.replaceState(null, '', '/events');
      return dashboard();
    });
  button($('nav'), t('Abmelden', 'Sign out'), () => {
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
  status(
    combine(
      events.length,
      events.length === 1 ? t(' Veranstaltung · ', ' event · ') : t(' Veranstaltungen · ', ' events · '),
      user
    )
  );
  if (!events.length)
    hint(
      $('events'),
      t(
        'Lege deine erste Veranstaltung an. Für einen eingeladenen Zugang muss die Verwaltung dein Teamkonto freischalten.',
        'Create your first event. For guest access to the team, ask an administrator to enable your team account.'
      )
    );
  for (const e of events) {
    const x = el($('events'), 'div', null, 'card');
    el(x, 'small', phases[e.phase]);
    el(x, 'h3', e.title);
    hint(x, combine(t('Erstellt am ', 'Created on '), format(e.created), ' · ', e.owner));
    const m = metrics.find((x) => x.id === e.id);
    if (m)
      el(
        x,
        'p',
        combine(
          m.total,
          t(' öffentlich · ', ' public · '),
          m.open,
          t(' offen · ', ' open · '),
          m.answered,
          t(' beantwortet · ', ' answered · '),
          m.done,
          t(' umgesetzt · ', ' implemented · '),
          voteCount(m.votes)
        )
      );
    button(x, t('Öffnen', 'Open'), () => {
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
    if (silent && e.status === 401) status(t('Bereit zur Anmeldung.', 'Ready to sign in.'));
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
    active: t('Offene Fragen', 'Open questions'),
    all: t('Alle öffentlichen', 'All public questions'),
    answered: t('Beantwortet und umgesetzt', 'Answered and implemented')
  };
  if (mode === 'manage')
    Object.assign(choices, {
      pending: t('In Prüfung', 'Pending approval'),
      hidden: t('Zurückgehalten', 'Withheld'),
      everything: t('Alle inkl. Prüfung', 'All, including pending'),
      late: t('Termin überschritten', 'Overdue')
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
  status(t('Sitzung wird geladen …', 'Loading session …'));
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
      notice = t(
        'Deine Rolle oder die Leitung hat sich geändert. Bitte die neue Ansicht prüfen.',
        'Your role or the host has changed. Check the updated view.'
      );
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
    status(
      notice ||
        t('Verbunden · Der Stand wird automatisch aktualisiert.', 'Connected · Updates appear automatically.')
    );
  }
  if (stage && !stage.closed)
    await publishStage().catch(() =>
      status(t('Die Bühne konnte nicht aktualisiert werden.', 'Couldn’t update the stage.'), true)
    );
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
    status(t('Bestätigung ausstehend …', 'Awaiting confirmation …'));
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
      } else {
        const now = new Date();
        await refresh(
          true,
          success ||
            combine(t('Änderung bestätigt · ', 'Change confirmed · '), (lang) =>
              now.toLocaleTimeString(lang === 'en' ? 'en-GB' : 'de-DE')
            )
        );
      }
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
  if (!$('question').value.trim()) return status(t('Bitte eine Frage eingeben.', 'Enter a question.'), true);
  const text = $('question').value;
  change(
    { op: 'ask', text },
    t(
      'Frage empfangen. Den Status findest du unter „Meine Fragen“.',
      'Question received. Check its status under “My questions”.'
    ),
    () => {
      if ($('question').value === text) $('question').value = '';
      suggest();
    }
  );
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
    hint($('suggest'), combine(t('Ähnliches Thema · ', 'Similar topic · '), q.text));
    if (!q.supported && snapshot.voteOpen)
      button($('suggest'), t('Diese Frage unterstützen', 'Upvote this question'), () =>
        change({ op: 'support', key: q.id, value: true }, t('Stimme bestätigt.', 'Vote confirmed.'))
      );
  }
}
function draw() {
  const s = snapshot,
    m = s.manage;
  write(
    $('who'),
    m
      ? combine(user, ' · ', roles[m.role])
      : mode === 'stage'
        ? t('Bühne', 'Stage')
        : t('Teilnahme', 'Participant')
  );
  write($('phase'), combine(phases[s.phase], ' · ', roomLabel(s.rooms.find((r) => r.id === s.room))));
  $('title').textContent = s.title;
  write(
    $('accessInfo'),
    s.restricted
      ? t('Eine Stimme je Einladung', 'One vote per invitation')
      : t('Eine Stimme je Browserkennung', 'One vote per browser ID')
  );
  $('roomLine').hidden = s.rooms.length < 2 && !m;
  options($('room'), Object.fromEntries(s.rooms.map((r) => [r.id, roomLabel(r)])), s.room);
  const timeline = [];
  for (const [kind, label] of [
    ['ask', t('Fragen', 'Questions')],
    ['vote', t('Abstimmung', 'Voting')]
  ]) {
    const from = s.schedule?.[kind + 'Start'],
      to = s.schedule?.[kind + 'End'];
    if (from || to)
      timeline.push(
        combine(
          label,
          from ? combine(t(' ab ', ' from '), format(from)) : '',
          to ? combine(t(' bis ', ' until '), format(to)) : ''
        )
      );
  }
  write($('times'), (lang) => timeline.map((part) => part(lang)).join(' · '));
  $('times').hidden = !timeline.length || s.phase === 'archive';
  $('tools').replaceChildren();
  $('editor').replaceChildren();
  $('guest').hidden = mode !== 'view';
  if (m) manageTools(m);
  if (mode === 'view') {
    $('ask').hidden = !s.askOpen;
    write(
      $('review'),
      s.automatic
        ? t('Beiträge erscheinen sofort öffentlich.', 'Submissions are public immediately.')
        : t(
            'Vor Veröffentlichung prüft die Moderation deinen Beitrag.',
            'A moderator reviews your submission before it appears.'
          )
    );
    const note =
      s.phase === 'archive'
        ? t('Lesemodus. ', 'Read-only. ')
        : combine(
            !s.askOpen ? t('Einreichung pausiert. ', 'Submissions paused. ') : '',
            !s.voteOpen ? t('Abstimmung pausiert. ', 'Voting paused. ') : ''
          );
    write(
      $('privacy'),
      combine(
        note,
        s.restricted
          ? t(
              'Wer den persönlichen Link besitzt, kann auch private Antworten lesen. Bitte vertraulich behandeln.',
              'Anyone with the personal link can also read private replies. Keep the link confidential.'
            )
          : remembered
            ? t(
                'Echo merkt sich die Teilnahme auf diesem Gerät. Hier sind deine privaten Antworten sichtbar. Keine vertraulichen Angaben auf gemeinsam genutzten Geräten.',
                'Echo remembers your participation on this device. Your private replies are visible here. Avoid sharing confidential information on shared devices.'
              )
            : t(
                'Deine Teilnahme gilt nur für diese Seite. Nach dem Neuladen ist das private Postfach nicht mehr erreichbar.',
                'Your access lasts only while this page stays open. Reloading will disconnect you from your private inbox.'
              )
      )
    );
    $('mine').hidden = !s.inbox.length;
    const replies = s.inbox.filter((q) => q.private).length;
    write(
      $('mine').querySelector('summary'),
      combine(
        t('Meine Fragen und privaten Antworten', 'My questions and private replies'),
        replies ? combine(' · ', replies, t(' privat', ' private')) : ''
      )
    );
    $('inbox').replaceChildren();
    for (const q of s.inbox) {
      const x = el($('inbox'), 'div', null, 'border');
      el(x, 'small', visibility[q.visibility]);
      el(x, 'p', q.text);
      if (q.private) el(x, 'p', combine(t('Private Antwort · ', 'Private reply · '), q.private), 'private');
    }
    suggest();
  }
  $('spot').replaceChildren();
  const pin = s.items.find((q) => q.pinned && (!m || q.visibility === 'public'));
  if (pin) {
    const x = el($('spot'), 'div', null, 'card featured');
    el(x, 'small', combine(t('Im Fokus der Leitung · ', 'Pinned by the host · '), voteCount(pin.votes)));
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
  write(
    $('stats'),
    combine(
      publicItems.length,
      t(' öffentlich · ', ' public · '),
      publicItems.filter((q) => !isFinal(q)).length,
      t(' offen', ' open'),
      m
        ? combine(
            ' · ',
            s.items.filter((q) => q.visibility === 'pending').length,
            t(' in Prüfung', ' pending approval')
          )
        : ''
    )
  );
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
        ? t(
            'Keine Frage für diese Auswahl. Die Anzeige oder Suche ändern.',
            'No matching questions. Change the filter or search.'
          )
        : t('Hier erscheinen die freigegebenen Fragen.', 'Approved questions will appear here.')
    );
  if (pages > 1 && mode !== 'stage') {
    if (page > 0)
      button($('pages'), t('Zurück', 'Back'), () => {
        page--;
        render();
        $('heading').scrollIntoView();
      });
    el($('pages'), 'span', combine(t('Seite ', 'Page '), page + 1, t(' von ', ' of '), pages));
    if (page + 1 < pages)
      button($('pages'), t('Weiter', 'Next'), () => {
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
    const cb = field(line, t('Auswählen', 'Select'), selected.has(q.id), 0, 'checkbox');
    cb.onchange = () => {
      if (cb.checked) selected.add(q.id);
      else selected.delete(q.id);
      bulkTools(ordered().slice(page * 20, page * 20 + 20));
    };
  }
  if (m) el(line, 'span', visibility[q.visibility], 'tag' + (q.visibility === 'public' ? '' : ' warning'));
  el(line, 'span', states[q.state], 'tag');
  if (q.topic) el(line, 'span', q.topic, 'tag');
  if (m && q.sources.length > 1)
    el(line, 'span', combine(q.sources.length, t(' Originale', ' originals')), 'tag');
  if (q.mine) el(line, 'span', t('Eigene Frage', 'Your question'), 'tag');
  el(x, 'h3', q.text);
  const votes = row(x);
  el(votes, 'span', voteCount(q.votes), 'votes');
  if (voteAllowed()) {
    const btn = button(
      votes,
      q.supported ? t('Stimme zurücknehmen', 'Remove vote') : t('Unterstützen', 'Upvote'),
      () =>
        change(
          { op: 'support', key: q.id, value: !q.supported },
          q.supported
            ? t('Stimme zurückgenommen.', 'Vote removed.')
            : t('Stimme bestätigt.', 'Vote confirmed.')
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
        combine(
          link.kind === 'related' ? t('Verwandt', 'Related') : t('Gegenposition', 'Opposing view'),
          ' · ',
          other.text,
          ' · ',
          voteCount(other.votes),
          m ? combine(' · ', visibility[other.visibility]) : ''
        )
      );
      if (m?.moderate && (other.visibility !== 'public' || q.visibility !== 'public'))
        button(x, t('Verbindung lösen', 'Unlink'), () =>
          change({ op: 'link', key: q.id, other: other.id, kind: 'unlink' })
        );
    }
  }
  if (q.poll) poll(x, q);
  if (m) {
    if (q.assignee || q.due || q.note)
      el(
        x,
        'p',
        combine(t('Intern · ', 'Internal · '), [q.assignee, q.due, q.note].filter(Boolean).join(' · ')),
        'private'
      );
    if (q.sources.some((x) => x.private)) hint(x, t('Private Antwort hinterlegt', 'Private reply saved'));
    actions(x, q, m);
  }
}
function poll(x, q) {
  const p = q.poll,
    total = p.counts.reduce((a, b) => a + b, 0);
  const box = el(x, 'div', null, 'border');
  const paused = !snapshot.voteOpen || (q.visibility && q.visibility !== 'public');
  const state = !p.open ? t('beendet', 'closed') : paused ? t('pausiert', 'paused') : t('offen', 'open');
  el(
    box,
    'small',
    combine(
      t('Nachfrage · ', 'Follow-up poll · '),
      total,
      total === 1 ? t(' Antwort · ', ' response · ') : t(' Antworten · ', ' responses · '),
      state
    )
  );
  el(box, 'p', p.title);
  p.options.forEach((v, i) => {
    const line = row(box);
    if (voteAllowed() && p.open) {
      const b = button(line, v, () =>
        change(
          { op: 'respond', key: q.id, poll: p.id, choice: i },
          t('Antwort bestätigt.', 'Response confirmed.')
        )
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
  el(controls, 'strong', combine(t('Leitung · ', 'Host · '), m.leader));
  if (!m.lead && m.present)
    button(controls, t('Leitung übernehmen', 'Take over as host'), () => {
      if (
        confirm(
          t(
            'Die bisherige Leitung verliert die Steuerung. Jetzt übernehmen?',
            'The current host will lose control. Take over now?'
          )()
        )
      )
        return change({ op: 'take' });
    });
  const stat =
    snapshot.phase === 'archive'
      ? t('Archiv · keine Einreichungen', 'Archive · no submissions')
      : combine(
          snapshot.askOpen
            ? t('Einreichung offen', 'Submissions open')
            : t('Einreichung pausiert', 'Submissions paused'),
          ' · ',
          snapshot.voteOpen
            ? t('Abstimmung offen', 'Voting open')
            : t('Abstimmung pausiert', 'Voting paused'),
          ' · ',
          snapshot.automatic
            ? t('Direkte Veröffentlichung', 'Publish immediately')
            : t('Mit Freigabe', 'Approval required')
        );
  hint(box, stat);
  if (m.expires)
    hint(box, combine(t('Automatische Löschung am ', 'Automatic deletion on '), format(m.expires)));
  if (m.lead) button(controls, t('Ablauf & Räume', 'Schedule & rooms'), settingsDialog, 'primary');
  if (m.lead && !m.owner)
    button(controls, t('Leitung zurückgeben', 'Return host controls'), () => {
      if (
        confirm(combine(t('Leitung an ', 'Return host controls to '), m.ownerName, t(' zurückgeben?', '?'))())
      )
        return change({ op: 'pass', name: m.ownerName });
    });
  if (m.owner) button(controls, t('Team & Aufbewahrung', 'Team & retention'), accessDialog);
  if (!snapshot.restricted)
    button($('tools'), t('Link & QR-Code', 'Link & QR code'), () => share(url('event')));
  else if (m.owner) button($('tools'), t('Einladungen', 'Invitations'), inviteDialog);
  button($('tools'), t('Bühne öffnen', 'Open stage'), openStage);
  button($('tools'), t('Bericht', 'Report'), report);
}
function bulkTools(visible) {
  const parent = $('bulk');
  parent.replaceChildren();
  const all = visible.every((q) => selected.has(q.id));
  button(parent, all ? t('Auswahl aufheben', 'Clear selection') : t('Seite auswählen', 'Select page'), () => {
    selected.clear();
    if (!all) for (const q of visible) selected.add(q.id);
    render();
  });
  if (!selected.size) return;
  button(
    parent,
    combine(selected.size, t(' gemeinsam bearbeiten', ' selected · edit together')),
    () => {
      const keys = [...selected];
      const { form, submit } = modal(
        t('Auswahl bearbeiten', 'Edit selection'),
        () => change({ op: 'bulk', keys, action: action.value, topic: topic.value }),
        t('Auswahl bestätigen', 'Confirm selection')
      );
      const action = select(form, t('Aktion', 'Action'), {
        public: t('Freigeben', 'Approve'),
        pending: t('Erneut prüfen', 'Review again'),
        hidden: t('Zurückhalten', 'Withhold'),
        topic: t('Thema setzen', 'Set topic'),
        answered: t('Als beantwortet markieren', 'Mark as answered')
      });
      const topic = field(form, t('Thema · leer zum Entfernen', 'Topic · leave blank to remove'), '', 50);
      topic.parentElement.hidden = true;
      action.onchange = () => (topic.parentElement.hidden = action.value !== 'topic');
      hint(
        form,
        t(
          'Die Aktion betrifft auch Beiträge mit anderem Freigabestatus. Beim Freigeben werden vorhandene öffentliche Antworten sichtbar.',
          'This also affects submissions with a different approval status. Approving a question makes existing public answers visible.'
        )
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
      button(
        l,
        t('Freigeben', 'Approve'),
        () => change({ op: 'bulk', keys: [q.id], action: 'public' }),
        'primary'
      );
    if (q.visibility !== 'hidden')
      button(l, t('Zurückhalten', 'Withhold'), () => change({ op: 'bulk', keys: [q.id], action: 'hidden' }));
    if (q.visibility === 'hidden')
      button(l, t('Erneut prüfen', 'Review again'), () =>
        change({ op: 'bulk', keys: [q.id], action: 'pending' })
      );
    if (q.visibility !== 'hidden' && snapshot.items.some((o) => o.id !== q.id && o.visibility !== 'hidden'))
      button(l, t('Vergleichen', 'Compare'), () => compare(q));
    if (q.undo)
      button(l, t('Trennen', 'Separate'), () => {
        if (
          confirm(
            t(
              'Letzte Zusammenführung lösen? Frühere Stimmen kehren zu den Originalen zurück. Neue Gruppenstimmen bleiben an der Hauptfrage.',
              'Undo the last merge? Earlier votes will return to the original questions. New group votes stay with the main question.'
            )()
          )
        )
          return change({ op: 'split', key: q.id, other: q.undo });
      });
    if (m.lead && show) {
      button(l, q.pinned ? t('Fokus lösen', 'Unpin') : t('Hervorheben', 'Pin'), () =>
        change({ op: 'pin', key: q.id })
      );
      if (!q.poll && snapshot.phase !== 'archive')
        button(l, t('Nachfrage starten', 'Start follow-up poll'), () => startPoll(q));
    }
    if (m.lead && q.poll?.open)
      button(l, t('Nachfrage beenden', 'End follow-up poll'), () => change({ op: 'pollClose', key: q.id }));
  }
  if (m.answer) {
    button(l, t('Antwort & Status', 'Answer & status'), () => answer(q));
    button(
      l,
      q.sources.length > 1
        ? t('Originale & privat antworten', 'Originals & private replies')
        : t('Privat antworten', 'Reply privately'),
      () => privateReply(q)
    );
  }
}
function settingsDialog() {
  const { form, submit } = modal(t('Ablauf der Veranstaltung', 'Event schedule'), () =>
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
  const questions = field(
    gates,
    t('Neue Fragen erlauben', 'Allow new questions'),
    snapshot.questions,
    0,
    'checkbox'
  );
  const voting = field(
    gates,
    t(
      'Unterstützung und Antworten auf Nachfragen erlauben',
      'Allow upvotes and responses to follow-up polls'
    ),
    snapshot.voting,
    0,
    'checkbox'
  );
  const automatic = field(
    gates,
    t('Neue Fragen ohne Prüfung veröffentlichen', 'Publish new questions without review'),
    snapshot.automatic,
    0,
    'checkbox'
  );
  const schedule = el(gates, 'details');
  el(schedule, 'summary', t('Zeitfenster für Fragen und Abstimmung', 'Question and voting periods'));
  hint(
    schedule,
    combine(
      t('Alle Zeiten in ', 'All times are in '),
      Intl.DateTimeFormat().resolvedOptions().timeZone,
      t(
        '. Leere Felder lassen die jeweilige Grenze offen. Manuelles Pausieren und das Archiv sperren auch innerhalb eines Zeitfensters.',
        '. Leave a field blank for no time limit at that end. Pausing or archiving the event overrides these times.'
      )
    )
  );
  const inputs = {};
  for (const [k, label] of Object.entries({
    askStart: t('Fragen ab', 'Questions from'),
    askEnd: t('Fragen bis', 'Questions until'),
    voteStart: t('Abstimmung ab', 'Voting from'),
    voteEnd: t('Abstimmung bis', 'Voting until')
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
    t(
      'Gilt für alle Räume. Vor dem Termin und live gelten dieselben Stimmen. Das Archiv ist für Gäste schreibgeschützt. Die Redaktion kann weiter antworten.',
      'Applies to all rooms. Votes carry over when the event goes live. Guests can only read the archive. Editors can still answer questions.'
    )
  );
  submit();
  const create = el($('content'), 'form', null, 'border');
  const title = field(create, t('Neuer Raum', 'New room'), '', 70);
  title.required = true;
  hint(
    create,
    t(
      'Alle Räume einer Veranstaltung sind für alle ihre Teilnehmenden erreichbar. Beim Anlegen werden ungespeicherte Ablaufänderungen verworfen.',
      'Participants can access every room in this event. Creating a room discards unsaved schedule changes.'
    )
  );
  el(create, 'button', t('Raum anlegen', 'Create room'));
  create.onsubmit = (e) => {
    e.preventDefault();
    change({ op: 'room', title: title.value });
  };
}
function accessDialog() {
  const m = snapshot.manage;
  const { form, submit } = modal(
    t('Team & Aufbewahrung', 'Team & retention'),
    () => change({ op: 'grant', name: name.value.trim(), role: role.value, days: +days.value }),
    t('Zugriff erteilen oder aktualisieren', 'Grant or update access')
  );
  const name = field(form, t('Teamkonto', 'Team account'), '', 120);
  name.required = true;
  const role = select(form, t('Rolle', 'Role'), {
    moderator: t('Moderation', 'Moderator'),
    answerer: t('Antwortredaktion', 'Answer editor'),
    presenter: t('Vertretung', 'Deputy host')
  });
  const days = inputNumber(form, t('Zugang für Tage', 'Days of access'), 7, 1, 365);
  hint(
    form,
    t(
      'Alle Rollen lesen auch interne Angaben und private Antworten. Die Redaktion beantwortet Fragen, die Moderation prüft und gruppiert zusätzlich. Die Vertretung kann auch die Leitung übernehmen.',
      'All roles can read internal details and private replies. Editors answer questions. Moderators also review and group them. Deputy hosts can also take over as host.'
    )
  );
  submit();
  for (const a of m.roles) {
    const item = el($('content'), 'div', null, 'border');
    el(item, 'strong', combine(a.name, ' · ', roles[a.role]));
    hint(item, combine(t('Bis ', 'Until '), format(a.untilTime)));
    const actions = row(item);
    button(actions, t('Ändern', 'Edit'), () => {
      name.value = a.name;
      role.value = a.role;
      name.focus();
    });
    if (m.lead && a.role === 'presenter')
      button(actions, t('Leitung übergeben', 'Transfer host controls'), () =>
        change({ op: 'pass', name: a.name })
      );
    button(
      actions,
      t('Zugang entziehen', 'Revoke access'),
      () => change({ op: 'revoke', name: a.name }),
      'danger'
    );
  }
  const life = el($('content'), 'form', null, 'border');
  el(life, 'h3', t('Löschung', 'Deletion'));
  hint(
    life,
    m.expires
      ? combine(t('Löschung am ', 'Deletion on '), format(m.expires))
      : t('Bis zur manuellen Löschung gespeichert.', 'Stored until manually deleted.')
  );
  const until = inputNumber(
    life,
    t('Tage ab jetzt · 0 hebt die Frist auf', 'Days from now · 0 cancels the deadline'),
    30,
    0,
    3650
  );
  el(life, 'button', t('Frist setzen', 'Set deadline'));
  life.onsubmit = (e) => {
    e.preventDefault();
    if (
      confirm(
        t(
          'Die Löschung betrifft alle Räume, Stimmen und Antworten. Frist übernehmen?',
          'Deletion affects all rooms, votes and answers. Apply this deadline?'
        )()
      )
    )
      change({ op: 'expire', days: +until.value });
  };
  const danger = el($('content'), 'div', null, 'border');
  button(
    danger,
    t('Veranstaltung löschen', 'Delete event'),
    () => {
      if (
        confirm(
          t(
            'Diese Veranstaltung mit allen Räumen, Stimmen, Antworten und Einladungen endgültig löschen?',
            'Permanently delete this event and all its rooms, votes, answers and invitations?'
          )()
        )
      )
        return change({ op: 'erase' });
    },
    'danger'
  );
}
function startPoll(q) {
  const { form, submit } = modal(
    t('Nachfrage an alle', 'Follow-up poll for everyone'),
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
    t('Nachfrage veröffentlichen', 'Publish follow-up poll')
  );
  const title = field(form, t('Frage', 'Question'), q.text.slice(0, 200), 200, 'area');
  title.required = true;
  const answers = field(
    form,
    t('Zwei bis zehn Möglichkeiten · eine pro Zeile', 'Two to ten options · one per line'),
    t('Ja\nNein\nUnsicher', 'Yes\nNo\nUnsure')(),
    810,
    'area'
  );
  answers.required = true;
  hint(
    form,
    t(
      'Eine Nachfrage pro Frage. Der Stand ist sofort für alle sichtbar. Bei pausierter Abstimmung werden Antworten erst nach Freigabe angenommen.',
      'One follow-up poll per question. Everyone sees results immediately. While voting is paused, responses must wait until voting reopens.'
    )
  );
  submit();
}
function answer(q) {
  const { form, submit } = modal(t('Antwort & Status', 'Answer & status'), () =>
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
  const state = select(form, t('Öffentlicher Status', 'Public status'), states, q.state);
  const reply = field(form, t('Öffentliche Antwort', 'Public answer'), q.reply, 1500, 'area');
  hint(
    form,
    t(
      'Status und Antwort werden mit Freigabe der Frage öffentlich sichtbar.',
      'The status and answer become public when the question is approved.'
    )
  );
  const who = field(form, t('Intern · zuständige Stelle', 'Internal · assigned to'), q.assignee, 80);
  const due = field(form, t('Intern · Termin', 'Internal · due date'), q.due, 0, 'date');
  const note = field(form, t('Interne Notiz', 'Internal note'), q.note, 500, 'area');
  submit();
}
function privateReply(q) {
  const { form, submit } = modal(
    t('Privat antworten', 'Reply privately'),
    () => change({ op: 'private', key: q.id, source: source.value, reply: reply.value }),
    t('Private Antwort speichern', 'Save private reply')
  );
  const source = select(
    form,
    t('Originalfrage und Empfänger', 'Original question and recipient'),
    Object.fromEntries(q.sources.map((s, i) => [s.id, i + 1 + ' · ' + s.text]))
  );
  const text = el(form, 'p');
  const reply = field(
    form,
    t('Private Antwort · leer zum Entfernen', 'Private reply · leave blank to remove'),
    '',
    1000,
    'area'
  );
  source.onchange = () => {
    const original = q.sources.find((x) => x.id === source.value);
    text.textContent = original.text;
    reply.value = original.private;
  };
  source.onchange();
  hint(
    form,
    t(
      'Sichtbar nur für das Team und die ursprüngliche Browserkennung bzw. Einladung. Bei Wechsel des Empfängers gehen ungespeicherte Änderungen verloren.',
      'Only the team and the original browser ID or invitation holder can see this reply. Changing recipients discards unsaved changes.'
    )
  );
  submit();
}
async function compare(q) {
  const box = dialog(t('Fragen vergleichen', 'Compare questions'));
  el(box, 'small', combine(t('Hauptfrage · ', 'Main question · '), voteCount(q.votes)));
  el(box, 'p', q.text);
  const choices = snapshot.items.filter((x) => x.id !== q.id && x.visibility !== 'hidden');
  if (!choices.length) {
    hint(
      box,
      t(
        'Keine weitere aktive Frage. Bitte einen zurückgehaltenen Beitrag zuerst erneut prüfen.',
        'No other active questions. Review a withheld submission first.'
      )
    );
    return;
  }
  const words = (t) => new Set(t.toLocaleLowerCase('de').match(/[\p{L}\d]+/gu) || []);
  const a = words(q.text);
  const score = (x) => [...words(x.text)].filter((w) => a.has(w)).length;
  choices.sort((x, y) => score(y) - score(x));
  const other = select(
    box,
    t('Zweite Frage · nach gemeinsamen Wörtern', 'Second question · sorted by words in common'),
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
      ['related', t('Verwandtes Thema', 'Related topic')],
      ['opposite', t('Gegenposition', 'Opposing view')]
    ]) {
      button(buttons, label, () => change({ op: 'link', key: q.id, other: b.id, kind }));
    }
    if (q.links.some((x) => x.id === b.id))
      button(buttons, t('Verbindung lösen', 'Unlink'), () =>
        change({ op: 'link', key: q.id, other: b.id, kind: 'unlink' })
      );
    hint(
      result,
      t(
        'Verknüpfungen behalten getrennte Stimmen. Sie erscheinen erst, wenn beide Fragen freigegeben sind.',
        'Linked questions keep separate votes. Links appear only when both questions are approved.'
      )
    );
    if (q.links.length || b.links.length || q.poll?.open || b.poll?.open) {
      hint(
        result,
        t(
          'Vor dem Zusammenführen bitte alle Verbindungen an beiden Fragen lösen und aktive Nachfragen beenden.',
          'Before merging, remove all links from both questions and close any active follow-up polls.'
        )
      );
      return;
    }
    try {
      const data = await request({ op: 'preview', id, room, key: q.id, other: b.id });
      if (preview !== requestId || !result.isConnected) return;
      const details = el(result, 'div', null, 'border');
      el(
        details,
        'strong',
        combine(
          t('Gemeinsam ', 'Combined '),
          voteCount(data.count),
          ' · ',
          data.overlap,
          data.overlap === 1 ? t(' Überschneidung', ' overlap') : t(' Überschneidungen', ' overlaps')
        )
      );
      if (data.caution) el(details, 'strong', message(data.caution), 'private');
      const tokensA = words(q.text),
        tokensB = words(b.text);
      const diff = [
        ...[...tokensA].filter((w) => !tokensB.has(w)),
        ...[...tokensB].filter((w) => !tokensA.has(w))
      ];
      if (diff.length)
        el(
          details,
          'p',
          combine(
            t('Unterschiedliche Wörter und Zahlen · ', 'Different words and numbers · '),
            diff.join(', ')
          ),
          'private'
        );
      hint(
        details,
        t(
          'Nur bei identischer Bedeutung bündeln. Orte, Fristen, Zahlen und Verneinungen prüfen. Hauptfrage und deren Freigabe gelten fort. Zweiter Wortlaut und Antwort bleiben bei der Redaktion.',
          'Only merge questions that mean the same thing. Check locations, deadlines, numbers and negations. The main question keeps its approval status. Only the editorial team can see the second question and its answer.'
        )
      );
      button(
        details,
        t('Gleiche Frage · zusammenführen', 'Same question · merge'),
        () => {
          if (
            data.caution &&
            !confirm(
              combine(
                message(data.caution),
                t(' Wirklich Stimmen zusammenführen?', ' Merge the votes anyway?')
              )()
            )
          )
            return;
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
  const box = dialog(t('Öffentlicher Bericht', 'Public report'));
  $('dialog').dataset.report = 'yes';
  const qs = snapshot.items.filter((q) => q.visibility === 'public').sort(sorters.popular);
  const exportRows = () =>
    qs.map(({ text, votes, state, topic, reply, poll }) =>
      language === 'en'
        ? {
            Question: text,
            Votes: votes,
            Status: states[state](),
            Topic: topic,
            Answer: reply,
            FollowUp: poll ? { Question: poll.title, Options: poll.options, Votes: poll.counts } : undefined
          }
        : {
            Frage: text,
            Stimmen: votes,
            Status: states[state](),
            Thema: topic,
            Antwort: reply,
            Nachfrage: poll ? { Frage: poll.title, Optionen: poll.options, Stimmen: poll.counts } : undefined
          }
    );
  const summary = (q) => combine(q.votes, ' · ', q.text, '\n', states[q.state], ' · ', q.reply);
  const top = qs.slice(0, 10),
    answered = top.filter(isFinal);
  el(
    box,
    'h3',
    combine(
      answered.length,
      t(' von ', ' of '),
      top.length,
      t(' Topfragen beantwortet oder umgesetzt', ' top questions answered or implemented')
    )
  );
  for (const [k, v] of Object.entries(states))
    hint(box, combine(v, ' · ', qs.filter((x) => x.state === k).length));
  hint(
    box,
    t(
      'Nur öffentliche Beiträge dieses Raums. Prüfe Inhalte vor dem Weitergeben.',
      'Only public submissions from this room are included. Review the content before sharing.'
    )
  );
  if (qs.length) {
    const actions = row(box);
    button(actions, t('Als JSON', 'As JSON'), () =>
      download(t('Echo-Antworten.json', 'Echo-Answers.json')(), JSON.stringify(exportRows(), null, 2))
    );
    button(actions, t('Als Text', 'As text'), () =>
      download(
        t('Echo-Antworten.txt', 'Echo-Answers.txt')(),
        qs.map((q) => summary(q)()).join('\n\n'),
        'text/plain'
      )
    );
  }
  for (const q of qs) el(box, 'p', summary(q), 'border');
}
function share(link) {
  const box = dialog(t('Link für Teilnehmende', 'Participant link'));
  const input = field(box, t('Teilnahmelink', 'Join link'), link, 2000);
  input.readOnly = true;
  const note = hint(
    box,
    t(
      'Derselbe Link gilt vor, während und nach dem Termin.',
      'The same link works before, during and after the event.'
    )
  );
  button(box, t('Link kopieren', 'Copy link'), async () => {
    try {
      await navigator.clipboard.writeText(link);
      write(note, t('Link kopiert.', 'Link copied.'));
    } catch {
      input.select();
      write(
        note,
        t(
          'Link markiert. Bitte über das Gerätemenü kopieren.',
          'Link selected. Copy it using your device’s menu.'
        )
      );
    }
  });
  const qr = qrcode(0, 'M');
  qr.addData(link);
  qr.make();
  const url = qr.createDataURL(7, 28);
  const image = el(box, 'img');
  image.src = url;
  bind(image, 'alt', t('QR-Code für den Teilnahmelink', 'QR code for the join link'));
  const a = el(box, 'a', t('QR-Code speichern', 'Save QR code'));
  a.href = url;
  bind(a, 'download', t('Echo-Teilnahme.gif', 'Echo-Join.gif'));
}
function inviteDialog() {
  const { form, submit } = modal(
    t('Persönliche Einladungen', 'Personal invitations'),
    () =>
      change({ op: 'invite', n: +n.value }, t('Einladungen angelegt.', 'Invitations created.'), showTickets),
    t('Einladungen erzeugen', 'Generate invitations')
  );
  const n = inputNumber(form, t('Anzahl', 'Quantity'), 1, 1, 100);
  hint(
    form,
    t(
      'Eine Stimme je Link und Frage. Bei Weitergabe ist auch das private Postfach für weitere Personen sichtbar. Kopiere oder sichere die Links direkt nach dem Erzeugen.',
      'One vote per link per question. Forwarding a link gives others access to the private inbox too. Copy or save links as soon as you generate them.'
    )
  );
  submit();
  for (const a of snapshot.manage.invites) {
    const line = row($('content'));
    el(line, 'span', combine(t('Einladung ', 'Invitation '), a.receipt.slice(0, 10)));
    button(line, t('Widerrufen', 'Revoke'), () => {
      if (
        confirm(
          t(
            'Zugang sofort sperren? Bereits abgegebene Stimmen bleiben erhalten.',
            'Revoke access now? Existing votes will be kept.'
          )()
        )
      )
        return change({ op: 'uninvite', receipt: a.receipt });
    });
  }
}
function showTickets(out) {
  const box = dialog(t('Einladungen jetzt sichern', 'Save invitations now'));
  const links = out.passes.map((x) => [x.receipt.slice(0, 10), url('event', { ticket: x.ticket })]);
  hint(
    box,
    t(
      'Nach Schließen des Fensters sind die Links nicht wieder abrufbar. Je Link eine Person einladen.',
      'You can’t retrieve these links after closing this window. Invite one person per link.'
    )
  );
  button(box, t('Links speichern', 'Save links'), () =>
    download(
      t('Echo-Einladungen.txt', 'Echo-Invitations.txt')(),
      links.map((x) => x.join(' ')).join('\n'),
      'text/plain'
    )
  );
  for (const [name, href] of links) {
    const input = field(box, combine(t('Einladung ', 'Invitation '), name), href, 2000);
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
  if (!stage)
    status(t('Bitte das Öffnen des Bühnenfensters erlauben.', 'Allow the stage window to open.'), true);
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
    status(t('Bühne beendet.', 'Stage closed.'));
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
  status(t('Bühne · Top 5 nach Stimmen', 'Stage · Top 5 by votes'));
});
function launch() {
  if (location.pathname !== '/events') {
    status(
      t(
        'Für dauerhafte Veranstaltungen bitte den Echo-Teamserver starten und /events öffnen.',
        'For persistent events, start the Echo team server and open /events.'
      ),
      true
    );
    return;
  }
  if (mode !== 'manage' && !/^[a-f0-9]{32}$/.test(id || '')) {
    status(
      t(
        'Unvollständiger Link. Bitte die Einladung erneut öffnen.',
        'Incomplete link. Open the invitation again.'
      ),
      true
    );
    return;
  }
  if (mode === 'stage') {
    document.body.classList.add('stage');
    if (!window.opener) {
      status(
        t('Die Bühne über die Veranstaltungsverwaltung öffnen.', 'Open the stage from the event dashboard.'),
        true
      );
      return;
    }
    window.opener.postMessage({ type: 'echo5-ready' }, location.origin);
    setInterval(() => {
      if (snapshot && Date.now() - lastStage > 15000)
        status(
          t(
            'Verbindung zur Leitung unterbrochen. Letzten Stand prüfen.',
            'Lost connection to the host. Check the latest update.'
          ),
          true
        );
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
      status(
        t(
          'Teamschlüssel entfernt. Eine vorgeschaltete SSO-Sitzung bleibt bestehen.',
          'Team key removed. Any existing SSO session stays active.'
        )
      );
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
