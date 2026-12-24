const test = require('node:test');
const assert = require('node:assert');
const createApp = require('../createApp');
const { parseTodo } = require('../validate');

test('validasi tugas', () => {
  assert.ok(parseTodo({ title: '  ' }).message);
  assert.ok(parseTodo({ title: 'a', due_date: '2026-02-30' }).message);
  assert.deepStrictEqual(parseTodo({ completed: false }, true).value, { completed: false });
  assert.strictEqual(parseTodo({ title: 'a', user_id: 'x' }).value.user_id, undefined);
});

test('API menolak request tanpa token', async () => {
  const server = createApp(() => ({})).listen(0);
  const res = await fetch(`http://localhost:${server.address().port}/api/todos`);
  server.close();
  assert.strictEqual(res.status, 401);
});
