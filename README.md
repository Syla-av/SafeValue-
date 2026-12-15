# SafeVault

A small Node.js web app demonstrating server-side input validation, prepared
SQLite statements, and safe rendering in the browser.

## Requirements

- Node.js 22.13 or newer (uses the built-in `node:sqlite` module)
- npm

## Run

```sh
npm install
npm start
```

Open <http://localhost:3000>. Set `PORT` or `DB_PATH` to override the defaults.

## Test

```sh
npm test
```

The API validates usernames and emails before storage. SQL statements bind
user-supplied values as parameters; search results expose usernames only, not
email addresses. The browser renders results with `textContent`, never
`innerHTML`.

This is an educational example, not a production authentication system. It
does not implement login, authorization, CSRF protection, or financial-record
storage.
