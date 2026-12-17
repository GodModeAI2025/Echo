import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { adapter } from '../server/metrics-mcp.mjs';

const env = { ECHO_MCP_URL: 'https://echo.invalid', ECHO_MCP_BEARER: 'z'.repeat(32) };
const _meta = {
  'io.modelcontextprotocol/protocolVersion': '2026-07-28',
  'io.modelcontextprotocol/clientCapabilities': {}
};
const line = (method, params = { _meta }, id = 1) => JSON.stringify({ jsonrpc: '2.0', method, id, params });
const tool = { _meta, name: 'echo_event_metrics' };
const call = line('tools/call', tool);
const event = { id: 'a'.repeat(32), title: 'Private', total: 3, open: 1, answered: 0, done: 2, votes: 8 };

test('stdio dispatches discovery, legacy initialization and listing without Echo access', () => {
  const script = fileURLToPath(new URL('../server/metrics-mcp.mjs', import.meta.url));
  const input = [
    line('server/discover'),
    line('initialize', { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' } }, 2),
    JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    line('tools/list', {}, 3)
  ].join('\n') + '\n';
  const p = spawnSync(process.execPath, [script], { env, input, encoding: 'utf8' });
  assert.equal(p.status, 0, p.stderr);
  assert.equal(p.stderr, '');
  const rows = p.stdout.trim().split('\n').map(s => JSON.parse(s));
  assert.equal(rows.length, 3);
  assert.equal(rows[0].result.resultType, 'complete');
  assert.equal(rows[0].result.supportedVersions[0], '2026-07-28');
  assert.equal(rows[1].result.protocolVersion, '2025-11-25');
  assert.deepEqual(rows[2].result.tools.map(t => [t.name, t.annotations.readOnlyHint]), [[tool.name, true]]);
});

test('only calls metrics and projects numeric fields plus pseudonymous references', async () => {
  let recorded;
  const handle = adapter(env, async (url, opts) => {
    recorded = { url, ...opts };
    return Response.json({ events: [event, { ...event, id: 'b'.repeat(32), secret: 'Never' }] });
  });
  const reply = await handle(call);
  assert.equal(recorded.url, env.ECHO_MCP_URL + '/api/events');
  assert.equal(recorded.method, 'POST');
  assert.equal(recorded.redirect, 'error');
  assert.equal(recorded.headers.Authorization, 'Bearer ' + env.ECHO_MCP_BEARER);
  assert.equal(recorded.headers['X-Echo-Request'], '5');
  assert.deepEqual(JSON.parse(recorded.body), { op: 'metrics' });
  const result = reply.result.structuredContent;
  assert.deepEqual(result.totals, { total: 6, open: 2, answered: 0, done: 4, votes: 16 });
  assert.notEqual(result.events[0].ref, result.events[1].ref);
  assert.equal(result.events[0].votes, 8);
  assert.deepEqual(JSON.parse(reply.result.content[0].text), result);
  assert.doesNotMatch(JSON.stringify(reply), /a{32}|Private|Never|zzzzzz/);
});

test('rejects external HTTP, credentials in URL, missing config, mutations and unknown versions', async () => {
  for (const url of [undefined, 'http://example.org', 'https://a:b@example.org', 'https://a/api', 'https://a/?b=c']) {
    assert.throws(() => adapter({ ...env, ECHO_MCP_URL: url }));
  }
  assert.throws(() => adapter({ ECHO_MCP_URL: env.ECHO_MCP_URL }));
  let count = 0;
  const handle = adapter({ ...env, ECHO_MCP_URL: 'http://127.0.0.1:8787' }, () => count++);
  assert.equal((await handle('{')).error.code, -32700);
  assert.equal((await handle(line('tools/call', { ...tool, name: 'delete' }))).error.code, -32602);
  assert.equal((await handle(line('tools/call', { ...tool, arguments: { op: 'delete' } }))).result.isError, true);
  assert.equal((await handle(call.replace('2026-07-28', '2999-01-01'))).error.code, -32022);
  assert.equal((await handle(line('tools/call', { name: tool.name }))).error.code, -32602);
  assert.equal(count, 0);
});

test('rejects malformed or denied replies without exposing response bodies or errors', async () => {
  for (const request of [
    () => new Response('private', { status: 403 }),
    () => Response.json({ events: [{ ...event, total: 'private' }] }),
    () => { throw Error('private'); }
  ]) {
    const reply = await adapter(env, request)(call);
    assert.equal(reply.result.isError, true);
    assert.doesNotMatch(JSON.stringify(reply), /private/);
  }
});

test('cancellation aborts the upstream request and suppresses the response', async () => {
  const handle = adapter(env, (url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(Error()));
  }));
  const pending = handle(call);
  await handle(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 1 } }));
  assert.equal(await pending, undefined);
});
