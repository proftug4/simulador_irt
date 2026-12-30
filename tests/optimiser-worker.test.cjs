const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { createContext, runInContext } = require('node:vm');

test('Cancelamento tardio e limpeza obsoleta preservam resultado e token da página', () => {
  const pending = [], messages = [];
  const context = createContext({
    self: {}, performance, setTimeout: fn => pending.push(fn),
    postMessage: message => messages.push(message),
    importScripts: (...files) => files.forEach(load)
  });
  function load(file) {
    runInContext(readFileSync(join(__dirname, '..', file), 'utf8'), context, { filename: file });
  }
  load('optimiser-worker.js');
  const send = data => context.self.onmessage({ data });
  const axis = value => ({ min: value, max: value });
  const domain = { b: axis(20000000), a: axis(0), t: axis(0) };
  const request = { mode: 'M1', confirmed: true, fixed_gross: 20000000,
    scenario: { contract: 'new' }, reference: { b: 20000000 }, domain };
  send({ type: 'start', id: 1, request });
  while (pending.length) pending.shift()();
  assert.equal(messages.at(-1).type, 'done');
  send({ type: 'cancel', id: 1 });
  send({ type: 'cancel', id: 0 });
  send({ type: 'clear', id: 0 });
  send({ type: 'page', id: 1, token: 51 });
  assert.equal(messages.at(-1).token, 51);
  assert.equal(messages.at(-1).rows[0].values.b, 20000000);
  send({ type: 'clear', id: 1 });
  send({ type: 'clear', id: 1 });
  assert.equal(messages.filter(msg => msg.type === 'cleared').length, 1);
  assert.ok(messages.every(msg => msg.type !== 'error'));
});
