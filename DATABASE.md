# People Desk Database Guide

This guide covers the MySQL schema, how to create it, and the SQL the Node.js API uses for account CRUD. The database name configured by default is `crud_task`.

## Database setup

Run [`schema.sql`](./schema.sql) against your MySQL server. For example:

```bash
mysql -u root -p < schema.sql
```

In phpMyAdmin, select the SQL tab and run the contents of `schema.sql`. The MySQL server must be running and your account must have permission to create the database and table.

The schema is:

```sql
CREATE DATABASE IF NOT EXISTS crud_task
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE crud_task;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  firstName VARCHAR(50) NOT NULL,
  lastName VARCHAR(50) NOT NULL,
  emailId VARCHAR(254) NOT NULL,
  `password` VARCHAR(200) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY users_emailId_unique (emailId)
);
```

## Schema and constraints

| Column / rule | Meaning |
| --- | --- |
| `id INT UNSIGNED` | Positive integer row identifier; it cannot represent negative values. |
| `AUTO_INCREMENT` | MySQL assigns the next ID when a row is inserted without an explicit ID. |
| `firstName VARCHAR(50)` | Required first name with a maximum length of 50 characters. |
| `lastName VARCHAR(50)` | Required last name with a maximum length of 50 characters. |
| `emailId VARCHAR(254)` | Required email string with maximum length of 254 characters. |
| `` `password` VARCHAR(200) `` | Required password-hash storage. The backticks quote the column name. It stores a salted scrypt hash, not the user's original password. |
| `PRIMARY KEY (id)` | Enforces a unique, non-null identifier and indexes it for lookups. |
| `UNIQUE KEY users_emailId_unique (emailId)` | Prevents two rows from having the same email address. A duplicate insert/update is reported by MySQL and translated by the API to HTTP `409`. |
| `NOT NULL` | Prevents the database from storing a missing value in that column. |

`utf8mb4` supports the full range of Unicode characters. `utf8mb4_unicode_ci` uses a Unicode-aware, case-insensitive collation for comparisons. The API also lowercases email input before storing it.

## Database queries used by the API

The Node.js code uses `mysql2/promise` and `db.execute(sql, values)`. The array of values binds to the `?` markers in order. Never concatenate untrusted input into SQL text.

### Create: insert one user

```sql
INSERT INTO users (firstName, lastName, emailId, `password`)
VALUES (?, ?, ?, ?);
```

The values are `[firstName, lastName, emailId, passwordHash]`. The backend hashes the password before executing this query. MySQL returns `insertId`, which the API includes as the new user's ID in the response.

### Read: list users

```sql
SELECT id, firstName, lastName, emailId
FROM users
ORDER BY id DESC;
```

This returns newest/highest IDs first. The `password` column is deliberately excluded.

### Read: retrieve one user

```sql
SELECT id, firstName, lastName, emailId
FROM users
WHERE id = ?;
```

The bound value is the validated positive integer ID. If no row is returned, the API responds with HTTP `404`.

### Update: change fields and optionally the password

When the user leaves the password field empty, the backend updates only the profile columns:

```sql
UPDATE users
SET firstName = ?, lastName = ?, emailId = ?
WHERE id = ?;
```

When the user supplies a replacement password, the backend hashes it first and adds the hash assignment:

```sql
UPDATE users
SET firstName = ?, lastName = ?, emailId = ?, `password` = ?
WHERE id = ?;
```

The server checks `affectedRows`. Since MySQL may report zero changed rows when the values are unchanged, the API performs a separate `SELECT id FROM users WHERE id = ?` before deciding that the user is missing. A unique-email conflict is reported as HTTP `409`.

### Delete: remove a user

```sql
DELETE FROM users
WHERE id = ?;
```

The API responds with HTTP `404` if no row was deleted; otherwise, it returns a confirmation message.

## SQL keywords and operators in this project

- **`CREATE DATABASE IF NOT EXISTS`** creates the database only when it is absent; rerunning the setup does not fail merely because the database exists.
- **`USE crud_task`** selects the database for the following table definition and SQL statements in that session.
- **`CREATE TABLE IF NOT EXISTS`** creates the users table without replacing an existing table or its data.
- **`INSERT INTO ... VALUES`** adds a row.
- **`SELECT`** reads rows/columns.
- **`WHERE id = ?`** filters rows by equality. The ID is bound as a value rather than pasted into SQL.
- **`UPDATE ... SET`** changes selected column values.
- **`DELETE FROM ... WHERE`** removes only the matching row.
- **`ORDER BY id DESC`** sorts IDs in descending order (`DESC`); `ASC` would sort ascending.
- **`PRIMARY KEY`** and **`UNIQUE`** are constraints/index definitions, not comparison operators.
- **`?`** is a mysql2 placeholder for a parameter value. It is not a wildcard; it binds a value safely.
- **`NOT NULL`** is a column constraint requiring a value; it is not used as a query filter in this app.

## Password storage and data returned to the frontend

Before inserting or updating a password, the backend generates a cryptographically random salt and uses Node's `scrypt` password-derivation function. The stored string contains the salt and derived hash in `salt:hash` form. The API never selects or returns the `password` column. A blank password during profile update means that no password assignment is included in the `UPDATE`.

## Check the database in phpMyAdmin

1. Start the MySQL service and open phpMyAdmin.
2. Select the `crud_task` database in the left navigation.
3. Confirm the `users` table exists and has columns `id`, `firstName`, `lastName`, `emailId`, and `password`.
4. After a successful registration, browse `users` to see the inserted row. The `password` field should be a hash and should not match the entered password.

If your table was created with a different set of columns, compare it with `schema.sql`. `CREATE TABLE IF NOT EXISTS` does not alter a table that already exists; apply a deliberate migration or create the correct table rather than expecting this statement to retrofit existing columns.
