// Standalone stdio process. No HTTP listener and no generic API forwarding.
import { createHash } from 'node:crypto';
import { createInterface } from 'node:readline';

const modern = '2026-07-28', legacy = '2025-11-25';
const ns = 'io.modelcontextprotocol/';
const serverInfo = { name: 'echo-event-metrics', version: '5.0.0' };
const capabilities = { tools: {} };
const tool = {
  name: 'echo_event_metrics',
  description: 'Öffentliche Hauptfragen je zugänglicher Veranstaltung und insgesamt. total = open + answered + done. votes zählt Stimmen über alle Fragen, keine Personen. ref ist eine pseudonyme Kennung.',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
};
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const text = message => [{ type: 'text', text: message }];
const failure = message => ({ isError: true, content: text(message) });

function aggregate(data) {
  const totals = { total: 0, open: 0, answered: 0, done: 0, votes: 0 };
  if (!Array.isArray(data?.events)) throw Error();
  const events = data.events.map(row => {
    if (typeof row?.id !== 'string' || !/^[a-f0-9]{32}$/.test(row.id)) throw Error();
    // Event IDs can be invitation links. Never pass them or arbitrary server text to a model.
    const metrics = { ref: createHash('sha256').update(row.id).digest('hex').slice(0, 16) };
    for (const key of Object.keys(totals)) {
      const n = row[key];
      if (!Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(totals[key] + n)) throw Error();
      totals[key] += n;
      metrics[key] = n;
    }
    if (metrics.open + metrics.answered + metrics.done !== metrics.total) throw Error();
    return metrics;
  });
  return { totals, events };
}

export function adapter({ ECHO_MCP_URL, ECHO_MCP_BEARER }, request = fetch) {
  const origin = new URL(ECHO_MCP_URL);
  const local = ['127.0.0.1', '[::1]', 'localhost'].includes(origin.hostname);
  if (origin.href !== origin.origin + '/' ||
      !(origin.protocol === 'https:' || (local && origin.protocol === 'http:')) ||
      typeof ECHO_MCP_BEARER !== 'string' || !/^[!-~]{32,}$/.test(ECHO_MCP_BEARER)) throw Error();
  const endpoint = new URL('/api/events', origin).href;
  const pending = new Map();
  let initialized = false, windowStart = 0, count = 0;

  return async function handle(line) {
    const error = (code, message, id, data) => ({ jsonrpc: '2.0', id, error: { code, message, data } });
    let packet;
    try { packet = JSON.parse(line); } catch { return error(-32700, 'Parse error'); }
    const { jsonrpc, id, method, params = {} } = packet ?? {};
    if (jsonrpc !== '2.0' || typeof method !== 'string' ||
        (id !== undefined && typeof id !== 'string' && !Number.isSafeInteger(id))) {
      return error(-32600, 'Invalid request');
    }
    if (id === undefined) {
      if (method === 'notifications/cancelled') pending.get(params?.requestId)?.abort();
      return;
    }
    const invalid = () => error(-32602, 'Invalid params', id);
    if (!object(params) || pending.has(id)) return invalid();
    const meta = params._meta;
    const version = meta?.[ns + 'protocolVersion'];
    const reply = result => ({
      jsonrpc, id, result: version ? { resultType: 'complete', ...result } : result
    });
    if (method === 'initialize' && !version) {
      if (typeof params.protocolVersion !== 'string') return invalid();
      initialized = true;
      return reply({ protocolVersion: legacy, capabilities, serverInfo });
    }
    if (version !== undefined) {
      if (typeof version !== 'string') return invalid();
      if (version !== modern) return error(-32022, 'Unsupported protocol version', id,
        { supported: [modern, legacy], requested: version });
      if (!object(meta[ns + 'clientCapabilities'])) return invalid();
    } else if (!initialized && method !== 'ping') return invalid();

    if (method === 'server/discover' && version === modern) {
      return reply({ supportedVersions: [modern, legacy], capabilities, _meta: { [ns + 'serverInfo']: serverInfo } });
    }
    if (method === 'ping') return reply({});
    if (method === 'tools/list') return reply({ tools: [tool] });
    if (method !== 'tools/call') return error(-32601, 'Method not found', id);
    const args = params.arguments === undefined ? {} : params.arguments;
    if (params.name !== tool.name || !object(args)) return invalid();
    if (Object.keys(args).length) return reply(failure('Bitte ohne Argumente aufrufen.'));
    if (Date.now() - windowStart >= 60000) { windowStart = Date.now(); count = 0; }
    if (pending.size >= 2 || ++count > 30) return reply(failure('Bitte später erneut abrufen.'));
    const cancel = new AbortController();
    pending.set(id, cancel);
    try {
      const response = await request(endpoint, {
        method: 'POST', redirect: 'error',
        signal: AbortSignal.any([cancel.signal, AbortSignal.timeout(10000)]),
        headers: {
          'Content-Type': 'application/json', 'X-Echo-Request': '5',
          Authorization: 'Bearer ' + ECHO_MCP_BEARER
        },
        body: JSON.stringify({ op: 'metrics' })
      });
      if (!response.ok) throw Error();
      const structuredContent = aggregate(await response.json());
      if (!cancel.signal.aborted) return reply({ structuredContent, content: text(JSON.stringify(structuredContent)) });
    } catch {
      if (!cancel.signal.aborted) return reply(failure('Kennzahlen nicht verfügbar. Teamserver und Zugang prüfen.'));
    } finally {
      pending.delete(id);
    }
  };
}

if (import.meta.main) {
  try {
    const handle = adapter(process.env);
    const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
    input.on('line', async line => {
      const response = await handle(line);
      if (response) process.stdout.write(JSON.stringify(response) + '\n');
    });
  } catch {
    console.error('ECHO_MCP_URL und ECHO_MCP_BEARER prüfen.');
    process.exitCode = 1;
  }
}
