'use strict';

const express = require('express');
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const USERNAME_PATTERN = /^[A-Za-z0-9_.-]{3,30}$/;
const EMAIL_PATTERN = /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/;

function createApp({ dbPath = process.env.DB_PATH || path.join(__dirname, 'safevault.sqlite') } = {}) {
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const insertUser = db.prepare(
    'INSERT INTO users (username, email) VALUES (?, ?) ON CONFLICT DO NOTHING'
  );
  const findUser = db.prepare(
    'SELECT username FROM users WHERE username = ?'
  );

  const app = express();
  app.locals.db = db;
  app.use(express.json({ limit: '10kb' }));

  app.get('/', (_req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
  });

  app.post('/api/users', (req, res) => {
    const username = typeof req.body?.username === 'string'
      ? req.body.username.trim()
      : '';
    const email = typeof req.body?.email === 'string'
      ? req.body.email.trim()
      : '';

    if (!USERNAME_PATTERN.test(username)) {
      return res.status(400).json({
        error: 'Username must be 3–30 letters, numbers, dots, underscores, or hyphens.'
      });
    }

    if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return res.status(400).json({ error: 'Enter a valid email address.' });
    }

    const result = insertUser.run(username, email);
    if (result.changes === 0) {
      return res.status(409).json({ error: 'Username or email is already in use.' });
    }

    return res.status(201).json({
      user: { id: Number(result.lastInsertRowid), username }
    });
  });

  app.get('/api/users', (req, res) => {
    const username = req.query.username;
    if (typeof username !== 'string' || username.length > 100) {
      return res.status(400).json({ error: 'Provide a username of at most 100 characters.' });
    }

    const users = findUser.all(username);
    return res.json({ users });
  });

  app.use((error, _req, res, _next) => {
    console.error(error);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

module.exports = { createApp };
