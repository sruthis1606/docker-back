import express from "express";
import { randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = process.env.PORT || 3001;
const dataFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "data", "items.json");
const statuses = new Set(["open", "in-progress", "done"]);

app.use(express.json());
app.use((_, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  next();
});
app.options("*", (_, res) => res.sendStatus(204));

const readItems = async () => JSON.parse(await readFile(dataFile, "utf8"));
const writeItems = async (items) => writeFile(dataFile, `${JSON.stringify(items, null, 2)}\n`, "utf8");

function validate(body) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (!title || title.length > 120) return { error: "Title is required and must be <= 120 chars." };
  if (description.length > 500) return { error: "Description must be <= 500 chars." };
  if (!statuses.has(body.status)) return { error: "Invalid status." };
  return { value: { title, description, status: body.status } };
}

app.get("/api/items", async (_, res, next) => {
  try { res.json(await readItems()); } catch (e) { next(e); }
});

app.post("/api/items", async (req, res, next) => {
  const { error, value } = validate(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const items = await readItems();
    const item = { id: randomUUID(), ...value, createdAt: new Date().toISOString() };
    items.unshift(item);
    await writeItems(items);
    res.status(201).json(item);
  } catch (e) { next(e); }
});

app.put("/api/items/:id", async (req, res, next) => {
  const { error, value } = validate(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const items = await readItems();
    const idx = items.findIndex((i) => i.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: "Task not found." });
    items[idx] = { ...items[idx], ...value };
    await writeItems(items);
    res.json(items[idx]);
  } catch (e) { next(e); }
});

app.delete("/api/items/:id", async (req, res, next) => {
  try {
    const items = await readItems();
    const nextItems = items.filter((i) => i.id !== req.params.id);
    if (nextItems.length === items.length) return res.status(404).json({ error: "Task not found." });
    await writeItems(nextItems);
    res.status(204).end();
  } catch (e) { next(e); }
});

app.use((_, res) => res.status(404).json({ error: "Not found." }));
app.use((err, _, res, __) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error." });
});

app.listen(port, () => console.log(`API running on http://localhost:${port}`));
