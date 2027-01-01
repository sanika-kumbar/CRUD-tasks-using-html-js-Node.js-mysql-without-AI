# People Desk: Full-Stack CRUD Application

People Desk is a single-page account directory built with HTML, CSS, browser JavaScript, Node.js, Express, and MySQL. It demonstrates CRUD operations: **Create**, **Read**, **Update**, and **Delete**. The registration form captures first name, last name, email, and password. The password is hashed before it is stored.

## Contents

- [Requirements](#requirements)
- [Project files](#project-files)
- [Installation and setup](#installation-and-setup)
- [Where and how the application runs](#where-and-how-the-application-runs)
- [How form data moves through the application](#how-form-data-moves-through-the-application)
- [Frontend capture and validation](#frontend-capture-and-validation)
- [API communication and backend validation](#api-communication-and-backend-validation)
- [Conditions, loops, and CRUD behavior](#conditions-loops-and-crud-behavior)
- [API reference](#api-reference)
- [What package.json does](#what-packagejson-does)
- [Test and troubleshoot](#test-and-troubleshoot)
- [More guides](#more-guides)

## Requirements

- Node.js 18 or newer and npm
- MySQL 8 or a compatible MySQL server
- A MySQL account that can create a database/table, or access to the project database

## Project files

| File | Purpose |
| --- | --- |
| `index.html` | Single-page account form and directory markup |
| `styles.css` | Responsive visual styles |
| `script.js` | Browser-side validation, API calls, and page rendering |
| `server.js` | Express server, REST API routes, database connection, and password hashing |
| `schema.sql` | Creates the database and `users` table |
| `.env` | Local database and port settings; ignored by Git |
| `.env.example` | Safe template for creating a local `.env` |
| `package.json` | Project metadata, dependencies, and npm scripts |
| `DATABASE.md` | Database schema, SQL query, and operator walkthrough |
| `INTERVIEW_QA.md` | Full-stack CRUD interview questions and answers |
| `CODING_STANDARDS.md` | Naming conventions and coding standards across common languages |

## Installation and setup

Run these commands from the project directory.

### 1. Install Node dependencies

```bash
npm install
```

`npm install` reads `package.json` and installs Express, CORS, dotenv, and mysql2. See [What package.json does](#what-packagejson-does).

### 2. Create the database and table

The schema creates database `crud_task` and table `users`. From Git Bash:

```bash
mysql -u root -p < schema.sql
```

From PowerShell:

```powershell
Get-Content .\schema.sql | mysql -u root -p
```

You may also run the contents of `schema.sql` in phpMyAdmin's SQL tab. The MySQL server must be running. Detailed schema and query explanations are in [DATABASE.md](./DATABASE.md).

### 3. Configure the environment

Copy the example file and edit the local settings:

```bash
cp .env.example .env
```

PowerShell equivalent:

```powershell
Copy-Item .env.example .env
```

Open `.env` and set `DB_PASSWORD` to the password for your MySQL account. Check that the database name matches the database created by `schema.sql` (`crud_task`). Example:

```dotenv
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your-local-mysql-password
DB_NAME=crud_task
PORT=3000
```

The real `.env` is local and Git-ignored; do not commit database credentials. `.env.example` contains only setup defaults.

### 4. Start the server and open the UI

```bash
node server.js
```

Or:

```bash
npm start
```

Wait for this startup message:

```text
App is running at http://localhost:3000
```

Then open **<http://localhost:3000>** in a browser. Keep the terminal running while you use the app. If the process stops, the browser cannot reach the page or API. Do not open `index.html` directly from disk or use a separate Live Server port: the frontend calls `/api/...` on the same origin as the Node server.

## Where and how the application runs

- **Node.js** runs `server.js` as the backend process on your computer.
- **Express** listens on the port in `.env` (`3000` by default).
- The browser UI and API share the same origin: `http://localhost:3000`.
- **HTTP** is the protocol used locally. `http://` sends requests without TLS encryption; this local development setup is not intended for public production hosting. A deployed app should use HTTPS, production secrets, and appropriate CORS restrictions.
- **MySQL** runs separately, normally on `localhost:3306`. The Node backend connects to it using the `DB_*` values in `.env`.
- `GET /` serves `index.html`; `GET /script.js` and `GET /styles.css` serve the frontend assets. The other routes are JSON APIs.
- Express's CORS middleware is enabled. It permits cross-origin browser clients; the current default `cors()` configuration is open, which is convenient for development but should be restricted to trusted origins in a public deployment.

At startup, `server.js` attempts to acquire a MySQL connection before opening the HTTP listener. If MySQL is unavailable or the configured database does not exist, the server logs the problem and exits instead of serving a page whose API cannot work.

## How form data moves through the application

The flow for registering an account is:

1. The user enters values in the form in `index.html`.
2. `script.js` listens for the form's `submit` event, prevents normal browser navigation, checks validity, and reads the fields with `FormData`.
3. The browser builds a JavaScript object and serializes it to JSON with `JSON.stringify`.
4. `fetch` sends an HTTP `POST` request to `/api/users` on the current origin.
5. Express middleware parses the JSON request body into `req.body`.
6. The API validates the values again on the server. Browser checks are useful for user experience but are not a security boundary.
7. Node hashes the password using a random salt and `scrypt`; it does not store or return the raw password.
8. mysql2 sends a parameterized `INSERT` query to MySQL.
9. Express returns a JSON response and an HTTP status code.
10. The frontend displays the response message and reloads the account list with `GET /api/users`; it does not navigate away from `index.html`.

The update and delete flows follow the same request/response pattern using `PUT` and `DELETE`. All display data is built with `textContent` and DOM nodes rather than inserting user input as HTML.

## Frontend capture and validation

### Capture and browser checks

`index.html` defines named controls such as `firstName`, `lastName`, `emailId`, and `password`. Their types and attributes provide basic browser checks:

```html
<input name="emailId" type="email" maxlength="254" required />
<input name="password" type="password" minlength="8" maxlength="128" required />
```

When submitted, the browser code prevents a page reload, asks the browser to check required/type/length constraints, then captures and trims the text fields:

```js
event.preventDefault();
if (!form.reportValidity()) return;

const formData = new FormData(form);
const user = {
  firstName: String(formData.get("firstName")).trim(),
  lastName: String(formData.get("lastName")).trim(),
  emailId: String(formData.get("emailId")).trim(),
};

const password = String(formData.get("password"));
if (password) user.password = password;
```

The UI also checks that names are not blank after trimming and that a supplied password has 8–128 characters. While editing, the password can be left blank to keep the current password; if a new password is entered, it must meet the length check.

### Send JSON and handle the response

The helper in `script.js` sends JSON with `fetch` and the `Content-Type: application/json` header:

```js
const result = await request(
  editingId ? `/api/users/${editingId}` : "/api/users",
  {
    method: editingId ? "PUT" : "POST",
    body: JSON.stringify(user),
  },
);
showNotice(result.message);
await loadUsers();
```

`request()` parses the JSON response and checks `response.ok`. A non-2xx response displays the server's `message`; a network failure reports that the backend cannot be reached. This avoids treating a failed request as a successful save.

## API communication and backend validation

### Parse JSON requests

The backend enables CORS and configures Express's JSON parser before registering API handlers:

```js
app.use(cors());
app.use(express.json({ limit: "10kb" }));
```

This makes valid JSON available as `req.body` and rejects overly large bodies. Malformed JSON and other unexpected errors are handled by the final error middleware.

### Validate again on the server

The `validateUser` function checks object shape, names, email, and password. For example:

```js
if (!firstName || firstName.length > 50) {
  return { error: "First name is required and must be 50 characters or fewer." };
}
if (emailId.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailId)) {
  return { error: "Enter a valid email address." };
}
if ((!isUpdate || password !== "") && (password.length < 8 || password.length > 128)) {
  return { error: "Password must be between 8 and 128 characters." };
}
```

The API responds with HTTP `400` for invalid input. It trims names, trims and lowercases email, and does not trim passwords. For updates, a blank or omitted password means “leave the existing password unchanged.”

### Hash passwords and query MySQL safely

The server generates a fresh random salt and derives a password hash:

```js
const salt = randomBytes(16).toString("hex");
const hash = await scrypt(password, salt, 64);
return `${salt}:${hash.toString("hex")}`;
```

The registration handler inserts the hash using placeholders:

```js
await db.execute(
  "INSERT INTO users (firstName, lastName, emailId, `password`) VALUES (?, ?, ?, ?)",
  [firstName, lastName, emailId, passwordHash],
);
```

The `?` markers keep user input separate from the SQL command. This is called a parameterized query and helps prevent SQL injection. API responses expose only `id`, `firstName`, `lastName`, and `emailId`; they never include the stored password hash.

## Conditions, loops, and CRUD behavior

### Conditions (`if`)

Conditions choose what the program does in response to data and state:

- The frontend checks `form.reportValidity()` and custom blank-name/password rules before sending a request.
- `editingId` determines whether form submission uses `POST` (create) or `PUT` (update).
- The backend rejects invalid fields with `400`; checks invalid IDs; returns `404` when a row is missing; and returns `409` when a unique email already exists.
- A blank password during update skips the password-column change.
- A delete request is sent only after the user confirms the action.
- After an update affects zero rows, the backend makes a follow-up `SELECT` to distinguish a missing account from a valid row whose submitted values were unchanged.

Example frontend decision:

```js
const isEditing = Boolean(editingId);
const method = isEditing ? "PUT" : "POST";
const url = isEditing ? `/api/users/${editingId}` : "/api/users";
```

### Loops and list rendering

The backend's `rows.map(publicUser)` converts every MySQL row into a safe public-user shape. In the browser, `users.forEach(...)` creates one card per account. If the returned array is empty, the page displays the empty-state message instead:

```js
if (users.length === 0) {
  addTextElement(userList, "p", "empty-state", "No accounts yet. Create the first one here.");
  return;
}

users.forEach((user) => {
  // Create DOM elements for this account and append the card.
});
```

No navigation occurs during CRUD. After successful create, update, or delete, the frontend calls `loadUsers()` and redraws the directory from the server's latest data.

## API reference

Every API response is JSON. The frontend and backend use these routes:

| Method | Route | CRUD action | Success |
| --- | --- | --- | --- |
| `POST` | `/api/users` | Create/register | `201` and the public user |
| `GET` | `/api/users` | Read all | `200` and `{ "users": [...] }` |
| `GET` | `/api/users/:id` | Read one | `200` and `{ "user": {...} }` |
| `PUT` | `/api/users/:id` | Update | `200` and the public user |
| `DELETE` | `/api/users/:id` | Delete | `200` and a message |

Create and update bodies contain `firstName`, `lastName`, `emailId`, and `password`. For an update, `password` may be left out or set to an empty string. Passwords must contain 8–128 characters when supplied. Names are required and limited to 50 characters; email is required, checked for a basic email format, and limited to 254 characters. Email is unique in the database.

Common error statuses:

| Status | Meaning |
| --- | --- |
| `400` | Invalid JSON, field values, or ID |
| `404` | API route or user ID does not exist |
| `409` | Email address is already registered |
| `413` | Request body exceeds the JSON body limit |
| `500` | Unexpected server/database error |

Example JSON registration body:

```json
{
  "firstName": "Alex",
  "lastName": "Morgan",
  "emailId": "alex@example.com",
  "password": "a-long-password"
}
```

## What package.json does

`package.json` is the project's npm manifest. It records the project name and version, CommonJS module type, runtime dependencies, and reusable commands:

```json
{
  "scripts": {
    "test": "node --check server.js && node --check script.js",
    "start": "node server.js"
  },
  "dependencies": {
    "cors": "^2.8.6",
    "dotenv": "^18.0.10",
    "express": "^5.3.0",
    "mysql2": "^3.27.0"
  }
}
```

- **Express** creates the HTTP server and API routes.
- **cors** adds CORS response headers for cross-origin requests.
- **dotenv** loads the local `.env` values into `process.env`.
- **mysql2** connects Node.js to MySQL and executes parameterized SQL.
- `npm start` runs the backend; `npm test` checks JavaScript syntax.
- `package-lock.json` records the exact resolved dependency tree to make installs repeatable. Commit it with `package.json`.

## Test and troubleshoot

Run the included syntax check:

```bash
npm test
```

If `http://localhost:3000` refuses the connection, verify that `node server.js` is still running in a terminal. If startup reports an unknown database, run `schema.sql` and confirm `DB_NAME` in `.env` is `crud_task`. If MySQL authentication fails, check `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT`. The Node server must be running and able to connect to MySQL before the browser CRUD operations can work.

## More guides

- [Database guide](./DATABASE.md): schema, column constraints, CRUD SQL, parameter binding, and SQL operators.
- [Full-stack interview questions and answers](./INTERVIEW_QA.md): how to explain this implementation and common CRUD topics.
- [Naming conventions and coding standards](./CODING_STANDARDS.md): naming, case sensitivity, typing concepts, and practical standards.
