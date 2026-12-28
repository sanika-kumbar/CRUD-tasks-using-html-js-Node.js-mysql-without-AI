const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const { promisify } = require("node:util");
const { randomBytes, scrypt: scryptCallback } = require("node:crypto");
const cors = require("cors");
const express = require("express");
const mysql = require("mysql2/promise");

const app = express();
const scrypt = promisify(scryptCallback);
const port = Number(process.env.PORT) || 3000;
const database = process.env.DB_NAME || "crud_task";
const db = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database,
  waitForConnections: true,
  connectionLimit: 10,
});

app.use(cors());
app.use(express.json({ limit: "10kb" }));

function validateUser(body, isUpdate = false) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "Request body must be a JSON object." };
  }
  if (body.password !== undefined && typeof body.password !== "string") {
    return { error: "Password must be a string." };
  }

  const firstName = typeof body.firstName === "string" ? body.firstName.trim() : "";
  const lastName = typeof body.lastName === "string" ? body.lastName.trim() : "";
  const emailId = typeof body.emailId === "string" ? body.emailId.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!firstName || firstName.length > 50) {
    return { error: "First name is required and must be 50 characters or fewer." };
  }
  if (!lastName || lastName.length > 50) {
    return { error: "Last name is required and must be 50 characters or fewer." };
  }
  if (emailId.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailId)) {
    return { error: "Enter a valid email address." };
  }
  if ((!isUpdate || password !== "") && (password.length < 8 || password.length > 128)) {
    return { error: "Password must be between 8 and 128 characters." };
  }

  return { user: { firstName, lastName, emailId, password } };
}

function validId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function publicUser(row) {
  return {
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    emailId: row.emailId,
  };
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scrypt(password, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

function handleDatabaseError(error, res, next) {
  if (error.code === "ER_DUP_ENTRY") {
    return res.status(409).json({ message: "An account with this email already exists." });
  }
  return next(error);
}

app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/index.html", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/script.js", (req, res) => res.sendFile(path.join(__dirname, "script.js")));
app.get("/styles.css", (req, res) => res.sendFile(path.join(__dirname, "styles.css")));

app.post("/api/users", async (req, res, next) => {
  const validation = validateUser(req.body);
  if (validation.error) return res.status(400).json({ message: validation.error });

  try {
    const { firstName, lastName, emailId, password } = validation.user;
    const passwordHash = await hashPassword(password);
    const [result] = await db.execute(
      "INSERT INTO users (firstName, lastName, emailId, `password`) VALUES (?, ?, ?, ?)",
      [firstName, lastName, emailId, passwordHash],
    );
    return res.status(201).json({
      message: "Account created successfully.",
      user: { id: result.insertId, firstName, lastName, emailId },
    });
  } catch (error) {
    return handleDatabaseError(error, res, next);
  }
});

app.get("/api/users", async (req, res, next) => {
  try {
    const [rows] = await db.execute(
      "SELECT id, firstName, lastName, emailId FROM users ORDER BY id DESC",
    );
    return res.json({ users: rows.map(publicUser) });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/users/:id", async (req, res, next) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "User ID must be a positive integer." });

  try {
    const [rows] = await db.execute(
      "SELECT id, firstName, lastName, emailId FROM users WHERE id = ?",
      [id],
    );
    if (rows.length === 0) return res.status(404).json({ message: "User not found." });
    return res.json({ user: publicUser(rows[0]) });
  } catch (error) {
    return next(error);
  }
});

app.put("/api/users/:id", async (req, res, next) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "User ID must be a positive integer." });

  const validation = validateUser(req.body, true);
  if (validation.error) return res.status(400).json({ message: validation.error });

  try {
    const { firstName, lastName, emailId, password } = validation.user;
    const values = [firstName, lastName, emailId];
    let query = "UPDATE users SET firstName = ?, lastName = ?, emailId = ?";
    if (password) {
      query += ", `password` = ?";
      values.push(await hashPassword(password));
    }
    query += " WHERE id = ?";
    values.push(id);
    const [result] = await db.execute(query, values);

    if (result.affectedRows === 0) {
      const [rows] = await db.execute("SELECT id FROM users WHERE id = ?", [id]);
      if (rows.length === 0) return res.status(404).json({ message: "User not found." });
    }

    return res.json({
      message: "Account updated successfully.",
      user: { id, firstName, lastName, emailId },
    });
  } catch (error) {
    return handleDatabaseError(error, res, next);
  }
});

app.delete("/api/users/:id", async (req, res, next) => {
  const id = validId(req.params.id);
  if (!id) return res.status(400).json({ message: "User ID must be a positive integer." });

  try {
    const [result] = await db.execute("DELETE FROM users WHERE id = ?", [id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: "User not found." });
    return res.json({ message: "Account deleted successfully." });
  } catch (error) {
    return next(error);
  }
});

app.use("/api", (req, res) => res.status(404).json({ message: "API endpoint not found." }));
app.use((req, res) => res.status(404).send("Page not found."));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    return res.status(400).json({ message: "Request body must contain valid JSON." });
  }
  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Request body is too large." });
  }
  console.error("Request failed:", error);
  return res.status(500).json({ message: "An unexpected server error occurred." });
});

async function startServer() {
  try {
    const connection = await db.getConnection();
    connection.release();
    app.listen(port, () => {
      console.log(`App is running at http://localhost:${port}`);
    });
  } catch (error) {
    if (error.code === "ER_BAD_DB_ERROR") {
      console.error(
        `MySQL database "${database}" does not exist. Run "mysql -u root -p < schema.sql" from the project directory, or create it with MySQL Workbench.`,
      );
    } else {
      console.error("Could not connect to MySQL. Check your database and DB_* settings.", error);
    }
    process.exitCode = 1;
    await db.end();
  }
}

startServer();
