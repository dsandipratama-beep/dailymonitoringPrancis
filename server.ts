import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Mendukung parsing JSON body
  app.use(express.json());

  // Database in-memory sederhana dengan fallback file db.json demi persistensi harian
  let documents: any[] = [];
  const dbPath = path.join(process.cwd(), "db.json");
  if (fs.existsSync(dbPath)) {
    try {
      documents = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
    } catch (e) {
      console.error("Gagal membaca db.json, menggunakan data kosong harian.");
    }
  }

  // API 1: Mendapatkan seluruh daftar dokumen ledger
  app.get("/api/documents", (req, res) => {
    res.json(documents);
  });

  // API 2: Menyimpan dokumen baru
  app.post("/api/documents", (req, res) => {
    const newDoc = req.body;
    if (!newDoc || !newDoc.id) {
      return res.status(400).json({ error: "Nomor ID dokumen diperlukan" });
    }
    
    // Cegah duplikasi ID Dokumen di backend
    if (documents.some((d) => d.id.toLowerCase() === newDoc.id.toLowerCase())) {
      return res.status(400).json({ error: "Nomor ID Dokumen sudah terdaftar di server database." });
    }
    
    documents.unshift(newDoc);
    try {
      fs.writeFileSync(dbPath, JSON.stringify(documents, null, 2));
    } catch (e) {
      console.error("Gagal menulis update dokumen ke db.json", e);
    }
    res.status(201).json(newDoc);
  });

  // API 3: Menghapus (Revoke/Delete) dokumen berasarkan ID
  app.delete("/api/documents/:id", (req, res) => {
    const { id } = req.params;
    documents = documents.filter((d) => d.id !== id);
    try {
      fs.writeFileSync(dbPath, JSON.stringify(documents, null, 2));
    } catch (e) {
      console.error("Gagal menyimpan penghapusan dokumen ke db.json", e);
    }
    res.json({ success: true, id });
  });

  // API 4: Menyelesaikan / rilis dokumen tunda (Resolve)
  app.post("/api/documents/:id/resolve", (req, res) => {
    const { id } = req.params;
    const { resolvedOn } = req.body;
    
    documents = documents.map((d) => 
      d.id === id ? { ...d, resolvedOn } : d
    );
    
    try {
      fs.writeFileSync(dbPath, JSON.stringify(documents, null, 2));
    } catch (e) {
      console.error("Gagal menyinkronkan status penyelesaian ke db.json", e);
    }
    res.json({ success: true, id });
  });

  // API 5: Factory Reset Database
  app.post("/api/documents/reset", (req, res) => {
    documents = [];
    try {
      if (fs.existsSync(dbPath)) {
        fs.unlinkSync(dbPath);
      }
    } catch (e) {
      console.error("Gagal menghapus file db.json", e);
    }
    res.json({ success: true });
  });

  // Integrasi Vite Middleware untuk menyajikan frontend
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SERVER_BACKEND] Server full-stack aktif di port ${PORT}`);
  });
}

startServer();
