import express from "express";
import { DatabaseSync } from "node:sqlite";

const PORT = process.env.PORT ?? 3000;
const DB_PATH = process.env.DB_PATH ?? "todos.db";

const db = new DatabaseSync(DB_PATH);
db.exec("CREATE TABLE IF NOT EXISTS todos (id INTEGER PRIMARY KEY, title TEXT NOT NULL)");

const escapeHtml = (text) =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const app = express();
app.use(express.urlencoded({ extended: false }));

app.get("/", (_req, res) => {
  const todos = db.prepare("SELECT id, title FROM todos").all();
  const items = todos
    .map(
      (todo) =>
        `<li>${escapeHtml(todo.title)} <form method="post" action="/todos/${todo.id}/delete" style="display:inline"><button>x</button></form></li>`,
    )
    .join("");

  res.send(
    `<h1>Todos</h1><form method="post" action="/todos"><input name="title" required><button>Add</button></form><ul>${items}</ul>`,
  );
});

app.post("/todos", (req, res) => {
  db.prepare("INSERT INTO todos (title) VALUES (?)").run(String(req.body.title ?? ""));
  res.redirect("/");
});

app.post("/todos/:id/delete", (req, res) => {
  db.prepare("DELETE FROM todos WHERE id = ?").run(Number(req.params.id));
  res.redirect("/");
});

// Stage 5 load balancer and Stage 6 probes check this.
app.get("/health", (_req, res) => res.send("ok"));

const server = app.listen(PORT, () => console.log(`todo listening on :${PORT}, db ${DB_PATH}`));

// Docker and Kubernetes stop a container with SIGTERM. As PID 1, Node ignores it unless we handle it.
process.on("SIGTERM", () => {
  console.log("SIGTERM: closing server");
  server.close(() => db.close());
});
