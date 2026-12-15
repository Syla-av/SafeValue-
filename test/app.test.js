'use strict';

const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const { createApp } = require('../app');

let app;
let server;
let baseUrl;

before(async () => {
  app = createApp({ dbPath: ':memory:' });
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  app.locals.db.close();
});

test('creates a valid user without returning the private email', async () => {
  const response = await fetch(`${baseUrl}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'safe.user', email: 'safe@example.com' })
  });

  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), {
    user: { id: 1, username: 'safe.user' }
  });
});

test('rejects SQL and script markup in user input', async () => {
  const attacks = [
    { username: "admin' OR 1=1 --", email: 'attacker@example.com' },
    { username: '<script>alert(1)</script>', email: 'attacker@example.com' },
    { username: 'safeuser', email: '<img src=x onerror=alert(1)>@example.com' }
  ];

  for (const input of attacks) {
    const response = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input)
    });
    assert.equal(response.status, 400);
  }
});

test('treats a SQL injection search as a literal username', async () => {
  const response = await fetch(
    `${baseUrl}/api/users?username=${encodeURIComponent("' OR 1=1 --")}`
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { users: [] });
});

test('does not expose email addresses in search results', async () => {
  const response = await fetch(
    `${baseUrl}/api/users?username=${encodeURIComponent('safe.user')}`
  );

  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { users: [{ username: 'safe.user' }] });
});
