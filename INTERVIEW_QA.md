# Full-Stack CRUD Interview Questions and Answers

These questions use People Desk as the example: a browser-based account directory with HTML, CSS, JavaScript, Node.js, Express, and MySQL.

## Application and architecture

### 1. What does CRUD mean?

CRUD means **Create, Read, Update, and Delete**, the common operations for managing persistent data. In this app, they map to `POST /api/users`, `GET /api/users` (and `GET /api/users/:id`), `PUT /api/users/:id`, and `DELETE /api/users/:id`.

### 2. Describe the architecture.

The HTML and CSS render the interface in the browser. `script.js` captures and validates form values and calls the REST API with `fetch`. Express handles the HTTP request, validates it again, and invokes parameterized MySQL queries through mysql2. MySQL stores account records. Express returns JSON and an HTTP status; frontend JavaScript updates the page without a full navigation.

### 3. Where does the application run?

Node runs `server.js` on port `3000` by default, using ordinary HTTP locally at `http://localhost:3000`. MySQL runs separately, normally on port `3306`. The browser must use the Node server's URL, and the Node server must be able to connect to the configured MySQL database. The local HTTP setup should not be exposed publicly; production deployments should use HTTPS and suitable security configuration.

### 4. What is the role of Express?

Express is the Node.js web framework used to create the HTTP listener, parse JSON bodies, register routes, serve the HTML/CSS/JavaScript files, attach CORS middleware, and send status-coded responses.

### 5. What does `package.json` do?

It declares project metadata, dependencies (`express`, `cors`, `dotenv`, `mysql2`), module type, and npm scripts. `npm start` runs `node server.js`; `npm test` performs syntax checks. `package-lock.json` records resolved dependency versions for repeatable installs.

### 6. Why use environment variables and `.env`?

The database host, port, user, password, database, and HTTP port vary by environment. `dotenv` loads local `.env` values into `process.env`, so credentials don't need to be hard-coded in `server.js`. The real `.env` is ignored by Git; `.env.example` documents required keys without committing credentials.

## Frontend, validation, and APIs

### 7. How is user input captured?

Each HTML input has a `name`. When the form submits, JavaScript prevents the browser's default navigation and creates a `FormData` object from the form. It reads the named fields, trims names and email, creates a JavaScript object, then uses `JSON.stringify` to make the request body.

### 8. What validation runs in the browser?

The form uses `required`, `type="email"`, and `minlength`/`maxlength` attributes, and JavaScript calls `form.reportValidity()`. Custom checks also reject blank names after trimming and enforce password length. This provides fast feedback, but cannot be trusted as the only validation.

### 9. Why validate again on the backend?

Clients can be modified or bypassed, and API callers need not use the UI. The server is the trusted boundary, so it checks the request object, field types, lengths, email format, password rules, and IDs before using the database. Invalid values return an error rather than being stored.

### 10. How does the frontend communicate with the backend?

It calls `fetch()` with an HTTP method, URL, JSON content type, and a serialized JSON body. Form submit sends `POST /api/users` for create and `PUT /api/users/:id` for edit. After success, it reads the JSON message and calls `GET /api/users` to refresh the visible list.

### 11. What is REST, and how are HTTP methods used here?

REST is a style for exposing resources through URLs and standard HTTP methods. `/api/users` represents the user collection; `POST` creates, `GET` reads, `PUT` updates a user, and `DELETE` removes a user. Status codes communicate outcomes independently of the response body.

### 12. What is CORS?

Cross-Origin Resource Sharing is a browser-enforced mechanism controlled by HTTP response headers. The `cors` Express middleware sets these headers. The app serves its UI and API from one origin, so CORS is not needed for that same-origin flow, but it is enabled to permit other browser origins during development. For public deployment, allow only trusted origins rather than using a blanket policy.

### 13. How are API errors handled?

The client catches network failures, parses JSON, checks `response.ok`, and displays the server's `message` when available. The backend returns `400` for invalid requests, `404` for missing routes or records, `409` for duplicate email, and `500` for unexpected errors. A network connection refusal means the backend isn't reachable; it is different from an API validation response.

### 14. How does the UI stay on one page?

The form's submit handler calls `event.preventDefault()` and performs requests with `fetch`. The app creates or updates DOM nodes after API responses instead of submitting a traditional HTML form or navigating to another page.

## Conditions, loops, and database behavior

### 15. How does the app distinguish create and update?

The frontend keeps `editingId`. When it is `null`, form submission selects `POST /api/users`; when it contains a record ID, it selects `PUT /api/users/:id`. The same form changes its title and button text in edit mode.

### 16. How does deletion work?

The user clicks Delete and confirms a browser confirmation dialog. If confirmed, the frontend sends `DELETE /api/users/:id`. The server validates the ID and deletes the matching row with a parameterized query. A successful response refreshes the list; a missing record returns `404`.

### 17. How are conditions used in the code?

`if` statements guard invalid inputs, route errors, empty results, duplicate email handling, optional password updates, and confirmation cancellation. Early returns prevent invalid data from continuing through a handler. In the UI, the `editingId` condition selects the request method and URL.

### 18. How are loops used?

The API maps MySQL rows into public user objects with `rows.map(publicUser)`. The UI uses `users.forEach(...)` to render one card per account. Before the loop, it checks whether the array is empty and displays an empty-state message when appropriate.

### 19. What is a parameterized query and why is it important?

A parameterized query has placeholders for data, for example:

```js
await db.execute(
  "SELECT id, firstName, lastName, emailId FROM users WHERE id = ?",
  [id],
);
```

mysql2 binds `id` as a value instead of interpreting it as SQL syntax. This helps prevent SQL injection and avoids unsafe manual string concatenation.

### 20. How are passwords protected?

The raw password is sent over local HTTP in this development app, then hashed on the server with Node's `scrypt` and a cryptographically random salt before database storage. The database column and hash are not exposed in read responses. For production, HTTPS is essential because it encrypts credentials in transit. This app demonstrates registration and password storage; it does not implement login or password verification.

### 21. Why is email unique in both validation and the database?

The database's unique key is authoritative and protects against duplicates even if two requests arrive at the same time. The server catches MySQL's duplicate-key error and returns `409 Conflict`. Client-side checks alone cannot enforce uniqueness safely.

### 22. Why does update sometimes perform a second SELECT?

MySQL may report zero affected rows when an update matches a row but the new values are identical to the existing values. The API follows a zero-affected update with `SELECT id ... WHERE id = ?`. If that query finds no row, it returns `404`; otherwise the unchanged update still counts as a successful request.

### 23. Why are passwords omitted from SELECT queries?

List and detail views do not need a password hash. Omitting the column reduces exposure and ensures a public-user response contains only fields needed by the UI. Hashes should not be returned to browsers.

### 24. What do the database constraints accomplish?

`PRIMARY KEY` makes each ID unique and non-null. `AUTO_INCREMENT` generates IDs. `NOT NULL` requires values for account fields. A `UNIQUE` key on `emailId` prevents duplicate accounts. See [DATABASE.md](./DATABASE.md) for the full schema and exact query walkthrough.

### 25. What should be improved before production?

Use HTTPS, restrict CORS to known origins, use a least-privilege database account and strong secret management, add rate limiting and appropriate security headers, consider structured logging and migrations, and implement login/session or token handling only if authentication is required. Add automated integration tests against a controlled database. The current syntax-check npm script is not a full behavioral test suite.