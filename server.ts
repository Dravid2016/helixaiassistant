import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import archiver from "archiver";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Database setup
  const db = new Database("helix.db");
  db.exec(`
    CREATE TABLE IF NOT EXISTS folders (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      folder_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE SET NULL
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );
  `);

  try {
    db.prepare("ALTER TABLE projects ADD COLUMN folder_id TEXT").run();
  } catch (e) {
    // Column might already exist
  }

  app.use(express.json());

  // API Routes
  app.get("/api/projects", (req, res) => {
    const projects = db.prepare("SELECT id, name, folder_id as folderId, created_at FROM projects ORDER BY created_at DESC").all();
    res.json(projects);
  });

  app.post("/api/projects", (req, res) => {
    const { id, name, folderId } = req.body;
    db.prepare("INSERT INTO projects (id, name, folder_id) VALUES (?, ?, ?)").run(id, name, folderId || null);
    res.json({ success: true });
  });

  app.patch("/api/projects/:id", (req, res) => {
    const { folderId } = req.body;
    db.prepare("UPDATE projects SET folder_id = ? WHERE id = ?").run(folderId || null, req.params.id);
    res.json({ success: true });
  });

  app.get("/api/folders", (req, res) => {
    const folders = db.prepare("SELECT * FROM folders ORDER BY created_at DESC").all();
    res.json(folders);
  });

  app.post("/api/folders", (req, res) => {
    const { id, name } = req.body;
    db.prepare("INSERT INTO folders (id, name) VALUES (?, ?)").run(id, name);
    res.json({ success: true });
  });

  app.patch("/api/folders/:id", (req, res) => {
    const { name } = req.body;
    db.prepare("UPDATE folders SET name = ? WHERE id = ?").run(name, req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/folders/:id", (req, res) => {
    db.prepare("DELETE FROM folders WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.delete("/api/projects/:id", (req, res) => {
    db.prepare("DELETE FROM projects WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/projects/:id/messages", (req, res) => {
    const messages = db.prepare("SELECT * FROM messages WHERE project_id = ? ORDER BY created_at ASC").all(req.params.id);
    res.json(messages);
  });

  app.post("/api/messages", (req, res) => {
    const { id, project_id, role, content } = req.body;
    db.prepare("INSERT INTO messages (id, project_id, role, content) VALUES (?, ?, ?, ?)").run(id, project_id, role, content);
    res.json({ success: true });
  });

  // Download Project Route
  app.get("/api/download", (req, res) => {
    const archive = archiver("zip", {
      zlib: { level: 9 }, // Sets the compression level.
    });

    res.attachment("helix-ai-assistant.zip");

    archive.on("error", (err) => {
      res.status(500).send({ error: err.message });
    });

    archive.pipe(res);

    // Add files to the archive
    const rootDir = process.cwd();
    const filesToInclude = [
      "src",
      "public",
      "package.json",
      "tsconfig.json",
      "vite.config.ts",
      "server.ts",
      "mcp-server.ts",
      "mcp-config.json",
      "Dockerfile",
      "docker-compose.yml",
      ".env.example",
      "metadata.json",
      "index.html",
      "postcss.config.js",
      "tailwind.config.js"
    ];

    filesToInclude.forEach(fileOrDir => {
      const fullPath = path.join(rootDir, fileOrDir);
      if (fs.existsSync(fullPath)) {
        const stats = fs.statSync(fullPath);
        if (stats.isDirectory()) {
          archive.directory(fullPath, fileOrDir);
        } else {
          archive.file(fullPath, { name: fileOrDir });
        }
      }
    });

    archive.finalize();
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`HELIX Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
